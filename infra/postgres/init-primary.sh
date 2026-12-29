#!/bin/bash
# Runs once, when the primary's data volume is empty.
set -e
psql -v ON_ERROR_STOP=1 -v repl_pw="$PG_REPL_PASSWORD" -v app_pw="$PG_APP_PASSWORD" \
  -U "$POSTGRES_USER" -d "$POSTGRES_DB" <<'SQL'
CREATE ROLE repl_user WITH REPLICATION LOGIN PASSWORD :'repl_pw';
SELECT pg_create_physical_replication_slot('replica1');

CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_mongo_id VARCHAR(24) NOT NULL,
  action VARCHAR(50) NOT NULL,
  entity VARCHAR(30) NOT NULL,
  amount_minor INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE monthly_statements (
  id SERIAL PRIMARY KEY,
  user_mongo_id VARCHAR(24) NOT NULL,
  month CHAR(7) NOT NULL CHECK (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  total_minor BIGINT NOT NULL CHECK (total_minor >= 0),
  budget_minor BIGINT CHECK (budget_minor > 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_mongo_id, month)
);

-- Least privilege: no DROP, no DELETE, no access to other databases
CREATE ROLE spendly_app WITH LOGIN PASSWORD :'app_pw' NOSUPERUSER NOCREATEDB NOCREATEROLE;
REVOKE ALL ON DATABASE spendly_sql FROM PUBLIC;
GRANT CONNECT ON DATABASE spendly_sql TO spendly_app;
GRANT USAGE ON SCHEMA public TO spendly_app;
GRANT SELECT, INSERT, UPDATE ON audit_logs, monthly_statements TO spendly_app;
GRANT USAGE, SELECT ON SEQUENCE audit_logs_id_seq, monthly_statements_id_seq TO spendly_app;
SQL
echo "host replication repl_user all scram-sha-256" >> "$PGDATA/pg_hba.conf"
