/**
 * Proves RBAC, replication and failover on the Docker stack.
 * Run from backend/:  node scripts/verify-databases.js
 * Uses the least-privilege "spendly_app" accounts, exactly like the API does.
 */
const path = require('path');
const { execFileSync } = require('child_process');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { Client } = require('pg');
const { createClient } = require('redis');

const env = process.env;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failures = 0;

const check = async (label, fn) => {
  try {
    const detail = await fn();
    console.log(`  PASS  ${label}${detail ? ` (${detail})` : ''}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL  ${label}: ${error.message}`);
  }
};

// Passes only when the database refuses for a permission reason, not for any other error
const mustBeRefused = (label, pattern, fn) =>
  check(`refused: ${label}`, async () => {
    let refusal;
    try {
      await fn();
    } catch (error) {
      refusal = error.message;
    }
    if (!refusal) throw new Error('the operation was ALLOWED');
    if (!pattern.test(refusal)) throw new Error(`unexpected error: ${refusal}`);
    return refusal.split('\n')[0].slice(0, 80);
  });

const waitFor = async (what, fn, seconds = 40) => {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) {
      // not ready yet
    }
    await sleep(500);
  }
  throw new Error(`timeout waiting for ${what}`);
};

const mongoChecks = async () => {
  console.log('\nMongoDB (replica set rs0)');
  const hosts = '127.0.0.1:27117,127.0.0.1:27118,127.0.0.1:27119';
  await mongoose.connect(
    `mongodb://spendly_app:${env.MONGO_APP_PASSWORD}@${hosts}/spendly?replicaSet=rs0&authSource=spendly&serverSelectionTimeoutMS=30000`
  );
  const { db } = mongoose.connection;
  const probe = db.collection('_verify');
  const majority = { writeConcern: { w: 'majority', wtimeout: 20000 } };
  const primary = async () => (await db.command({ hello: 1 })).primary;

  await check('app user can write (acknowledged by a majority of nodes)', async () => {
    await probe.insertOne({ step: 'before' }, majority);
  });
  await check('write is readable on a secondary', () =>
    waitFor('secondary read', async () =>
      (await probe.findOne({ step: 'before' }, { readPreference: 'secondary' })) && 'read from a secondary'
    )
  );
  await mustBeRefused('list all databases', /not authorized|insufficient permissions/i, () =>
    db.admin().command({ listDatabases: 1, authorizedDatabases: false })
  );
  await mustBeRefused('write in another database', /not authorized/i, () =>
    mongoose.connection.getClient().db('other').collection('x').insertOne({ a: 1 })
  );

  await check('failover: a new primary is elected and writes continue', async () => {
    const before = await primary();
    const container = `spendly-mongo${Number(before.split(':')[1]) - 27116}`;
    const started = Date.now();
    execFileSync('docker', ['stop', container], { stdio: 'ignore' });
    try {
      await waitFor('a write on the new primary', async () => {
        await probe.insertOne({ step: 'during' }, majority);
        return true;
      });
      const after = await primary();
      if (after === before) throw new Error('the primary did not change');
      return `${before} -> ${after} in ${((Date.now() - started) / 1000).toFixed(1)}s, stop included`;
    } finally {
      execFileSync('docker', ['start', container], { stdio: 'ignore' });
    }
  });
  await check('stopped node comes back and all 3 nodes have the data', async () => {
    await waitFor('3-node acknowledgement', async () => {
      await probe.insertOne({ step: 'after' }, { writeConcern: { w: 3, wtimeout: 3000 } });
      return true;
    });
  });
  await probe.drop();
  await mongoose.disconnect();
};

const pgChecks = async () => {
  console.log('\nPostgreSQL (primary + streaming replica)');
  const connect = async (port) => {
    const client = new Client({
      host: '127.0.0.1', port, user: 'spendly_app', password: env.PG_APP_PASSWORD, database: 'spendly_sql',
    });
    await client.connect();
    return client;
  };
  const primary = await connect(55432);
  const replica = await connect(55433);
  let id;
  await check('app user can insert an audit log', async () => {
    const result = await primary.query(
      "INSERT INTO audit_logs (user_mongo_id, action, entity, amount_minor) VALUES ('000000000000000000000000', 'VERIFY', 'transaction', 6000) RETURNING id"
    );
    id = result.rows[0].id;
  });
  await check('row is replicated', () =>
    waitFor('row on replica', async () => {
      const result = await replica.query('SELECT 1 FROM audit_logs WHERE id = $1', [id]);
      return result.rowCount === 1 && `row ${id} read on the replica`;
    })
  );
  await mustBeRefused('DROP TABLE', /must be owner/i, () => primary.query('DROP TABLE audit_logs'));
  await mustBeRefused('DELETE audit logs', /permission denied/i, () => primary.query('DELETE FROM audit_logs'));
  await mustBeRefused('write on the replica', /read-only/i, () =>
    replica.query("INSERT INTO audit_logs (user_mongo_id, action, entity) VALUES ('x', 'x', 'x')")
  );
  await primary.end();
  await replica.end();
};

const redisChecks = async () => {
  console.log('\nRedis (master + replica)');
  const connect = async (port) => {
    const client = createClient({ url: `redis://spendly_app:${env.REDIS_APP_PASSWORD}@127.0.0.1:${port}` });
    client.on('error', () => {});
    await client.connect();
    return client;
  };
  const master = await connect(6379);
  const replica = await connect(6380);
  await check('app user can cache with an expiry', () => master.set('spendly:verify', 'ok', { EX: 60 }).then(() => ''));
  await check('key is replicated', () =>
    waitFor('key on replica', async () => (await replica.get('spendly:verify')) === 'ok' && 'read on the replica')
  );
  await mustBeRefused('FLUSHALL', /NOPERM|permissions/i, () => master.sendCommand(['FLUSHALL']));
  await mustBeRefused('key outside spendly:*', /NOPERM|permissions/i, () => master.get('other:key'));
  await mustBeRefused('write on the replica', /READONLY/i, () => replica.set('spendly:verify', 'no'));
  await master.del('spendly:verify');
  await master.quit();
  await replica.quit();
};

(async () => {
  for (const run of [mongoChecks, pgChecks, redisChecks]) {
    try {
      await run();
    } catch (error) {
      failures += 1;
      console.log(`  FAIL  ${run.name}: ${error.message}`);
    }
  }
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})();
