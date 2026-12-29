#!/bin/sh
# Builds the ACL file from environment variables, so no password is stored in Git.
set -e
ROLE=$1
umask 077
cat > /tmp/users.acl <<ACL
user default on >$REDIS_ADMIN_PASSWORD ~* &* +@all
user repl_user on >$REDIS_REPL_PASSWORD +psync +replconf +ping
user spendly_app on >$REDIS_APP_PASSWORD ~spendly:* +@read +@write +@connection -@admin -@dangerous +acl|whoami
ACL
chown redis:redis /tmp/users.acl /data
set -- redis-server --aclfile /tmp/users.acl --appendonly yes --dir /data
if [ "$ROLE" = replica ]; then
  set -- "$@" --replicaof redis-master 6379 --masteruser repl_user --masterauth "$REDIS_REPL_PASSWORD"
fi
exec docker-entrypoint.sh "$@"
