# Spendly databases (Docker)

From the project root, in PowerShell:

```powershell
Copy-Item .env.example .env      # first time only
docker compose up -d
docker compose ps -a             # spendly-mongo-init must be "Exited (0)"
cd backend; npm install; node scripts/verify-databases.js
```

`verify-databases.js` tests RBAC, replication and a MongoDB failover.
It leaves one `VERIFY` row in `audit_logs`, because the app account cannot delete audit logs.

| Engine | Ports on Windows | App account |
|---|---|---|
| MongoDB 7, replica set `rs0` | 27117, 27118, 27119 | `spendly_app`: readWrite on `spendly` |
| PostgreSQL 16, primary / replica | 55432 / 55433 | `spendly_app`: SELECT, INSERT, UPDATE on 2 tables |
| Redis 7, master / replica | 6379 / 6380 | `spendly_app`: `spendly:*` keys, no admin commands |

## Differences from the PDF guide, and why

- **Ports**: 27017 and 5432 are often taken by MongoDB/PostgreSQL installed on Windows.
- **PostgreSQL image**: `bitnami/postgresql:16` is no longer on Docker Hub; we use the official `postgres:16`.
- **PostgreSQL administrator**: `spendly_admin`; PostgreSQL forbids role names starting with `pg_`.
- **MongoDB addresses**: a driver reconnects using the addresses stored in the replica set. Windows cannot
  resolve `mongo1`, so the 3 nodes share one network (`mongo-net`) and use `127.0.0.1:2711x`, valid everywhere.
- **Keyfile and Redis ACL**: generated inside the containers from `.env`, so no secret file is committed.
- **Redis ACL**: `ACL WHOAMI` is allowed (the guide's rule blocks it). `KEYS` stays blocked; use `SCAN`.
- **Redis replication** uses its own `repl_user`, not the administrator.

MongoDB fails over automatically. PostgreSQL and Redis replicate, but promoting their replica is manual.

`docker compose stop` pauses. `docker compose down -v` **deletes all data**.
