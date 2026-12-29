#!/bin/bash
# The keyfile is written inside the container: a file mounted from Windows is
# world-readable, and mongod refuses it ("permissions too open").
set -e
printf '%s' "$MONGO_REPLICA_KEY" > /tmp/mongo-keyfile
chown mongodb:mongodb /tmp/mongo-keyfile
chmod 400 /tmp/mongo-keyfile
exec docker-entrypoint.sh mongod --replSet rs0 --bind_ip_all --port "$MONGO_PORT" \
  --keyFile /tmp/mongo-keyfile --wiredTigerCacheSizeGB 0.25
