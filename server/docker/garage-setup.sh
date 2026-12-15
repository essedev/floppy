#!/usr/bin/env bash
# Sets up the local Garage of server/docker-compose.yml (profile s3) for development and the
# integration tests: one node, a bucket, a key that may use it and a key that may not. With
# --node it stops once the node has its layout: what `make server-up` needs, since the dev
# organization's storage is managed by this Garage and the bootstrap creates a key in it.
# Idempotent; keys and the RPC secret go where the other development secrets are, never on
# screen: server/.env when there is one (outside git), Infisical (environment dev) otherwise,
# in which case the script runs itself again under `infisical run` so Compose can interpolate.
#
#   make garage-setup           # from the root; make server-up runs it with --node
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077

if [ -f .env ]; then
  store=server/.env
elif [ "${GARAGE_SETUP_IN_INFISICAL:-}" != 1 ]; then
  command -v infisical >/dev/null || { echo "no server/.env and no infisical: copy .env.example to server/.env" >&2; exit 1; }
  GARAGE_SETUP_IN_INFISICAL=1 exec infisical run --silent --env=dev -- docker/garage-setup.sh "$@"
else
  store=Infisical
fi

# set_env NAME VALUE: adds or replaces NAME in the store, and exports it for Compose.
set_env() {
  local tmp
  tmp=$(mktemp)
  if [ "$store" = Infisical ]; then
    printf '%s=%s\n' "$1" "$2" > "$tmp"
    # The output lists the secrets: masked, but it goes nowhere all the same.
    if ! infisical secrets set --silent --env=dev --file="$tmp" >/dev/null; then
      rm -f "$tmp"
      echo "could not write $1 to Infisical" >&2
      exit 1
    fi
    rm -f "$tmp"
  else
    grep -v "^$1=" .env > "$tmp" || true  # no previous line is fine
    printf '%s=%s\n' "$1" "$2" >> "$tmp"
    mv "$tmp" .env
  fi
  export "$1=$2"
}
# env_value NAME: the value in the store; under `infisical run` the environment is the store.
env_value() {
  if [ "$store" = Infisical ]; then
    printenv "$1" || true
  else
    grep "^$1=" .env | tail -1 | cut -d= -f2- || true
  fi
}

if [ -z "$(env_value FLOPPY_GARAGE_RPC_SECRET)" ]; then
  set_env FLOPPY_GARAGE_RPC_SECRET "$(openssl rand -hex 32)"
fi
if [ -z "$(env_value FLOPPY_GARAGE_ADMIN_TOKEN)" ]; then
  set_env FLOPPY_GARAGE_ADMIN_TOKEN "$(openssl rand -hex 32)"
fi
docker compose --profile s3 up -d --wait garage

garage() { docker compose exec -T garage /garage "$@"; }

for _ in $(seq 1 30); do garage status >/dev/null 2>&1 && break; sleep 1; done
if garage layout show | grep -q "No nodes currently have a role"; then
  node_id=$(garage status | awk '/NO ROLE ASSIGNED/ {print $1; exit}')
  garage layout assign -z local -c 10G "$node_id" >/dev/null
  garage layout apply --version 1 >/dev/null
fi
if [ "${1:-}" = --node ]; then
  echo "Garage ready: S3 http://127.0.0.1:4509, admin http://127.0.0.1:4540"
  exit 0
fi

bucket=floppy-dev
garage bucket info "$bucket" >/dev/null 2>&1 || garage bucket create "$bucket" >/dev/null

# make_key NAME PREFIX: creates the key once and stores its id and secret as PREFIX_*.
make_key() {
  local id out
  id=$(env_value "$2_ACCESS_KEY_ID")
  if [ -n "$id" ] && garage key info "$id" >/dev/null 2>&1; then return; fi
  out=$(garage key create "$1")
  set_env "$2_ACCESS_KEY_ID" "$(awk '/Key ID:/ {print $3}' <<<"$out")"
  set_env "$2_SECRET_KEY" "$(awk '/Secret key:/ {print $3}' <<<"$out")"
}
make_key floppy-dev FLOPPY_TEST_S3
make_key floppy-dev-second FLOPPY_TEST_S3_SECOND
make_key floppy-dev-denied FLOPPY_TEST_S3_DENIED
for prefix in FLOPPY_TEST_S3 FLOPPY_TEST_S3_SECOND; do
  garage bucket allow --read --write --owner "$bucket" --key "$(env_value "${prefix}_ACCESS_KEY_ID")" >/dev/null
done

[ "$(env_value FLOPPY_TEST_S3_BUCKET)" = "$bucket" ] || set_env FLOPPY_TEST_S3_BUCKET "$bucket"
echo "Garage ready: S3 http://127.0.0.1:4509, admin http://127.0.0.1:4540 (bucket $bucket; keys in $store)"
