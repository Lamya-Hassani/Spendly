#!/bin/bash
# First start: copy the primary. -R writes the standby configuration.
set -e
chmod 700 "$PGDATA"
if [ ! -s "$PGDATA/PG_VERSION" ]; then
  # A copy interrupted halfway leaves files that would block the next attempt
  find "$PGDATA" -mindepth 1 -delete
  pg_basebackup -h pg-primary -U repl_user -D "$PGDATA" -R -X stream -S replica1
fi
exec postgres
