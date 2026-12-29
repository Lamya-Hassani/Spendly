const { Pool } = require('pg');

const pgPool = new Pool({ connectionString: process.env.PG_URI });

// Without this listener, losing an idle connection would crash the whole API
pgPool.on('error', (err) => console.error('PostgreSQL error:', err.message));

module.exports = pgPool;
