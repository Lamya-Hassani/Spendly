#!/bin/bash
# Safe to run several times: each step first checks whether it is already done.
set -e
for port in 27117 27118 27119; do
  until mongosh --quiet --port "$port" --eval 'db.hello().ok' >/dev/null 2>&1; do sleep 1; done
done
# mongo1 restarts once after creating its admin user, so wait for a real login
admin() { mongosh --quiet -u mongo_admin -p "$MONGO_ADMIN_PASSWORD" --authenticationDatabase admin "$@"; }
until admin --port 27117 --eval 'db.hello().ok' >/dev/null 2>&1; do sleep 1; done

admin --port 27117 --eval '
try { rs.status(); print("replica set already initialised"); }
catch (e) {
  if (e.codeName !== "NotYetInitialized") throw e;
  rs.initiate({ _id: "rs0", members: [
    { _id: 0, host: "127.0.0.1:27117" },
    { _id: 1, host: "127.0.0.1:27118" },
    { _id: 2, host: "127.0.0.1:27119" } ] });
}'

URI='mongodb://127.0.0.1:27117,127.0.0.1:27118,127.0.0.1:27119/?replicaSet=rs0&serverSelectionTimeoutMS=30000'
mongosh --quiet "$URI" -u mongo_admin -p "$MONGO_ADMIN_PASSWORD" --authenticationDatabase admin --eval '
const app = db.getSiblingDB("spendly");
if (app.getUser("spendly_app")) print("spendly_app already exists");
else {
  // Least privilege: read and write documents of "spendly", nothing else
  app.createUser({ user: "spendly_app", pwd: process.env.MONGO_APP_PASSWORD,
    roles: [{ role: "readWrite", db: "spendly" }] });
  print("spendly_app created");
}'
