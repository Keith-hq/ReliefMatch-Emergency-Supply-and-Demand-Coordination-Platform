#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
umask 077
. ./env.sh
exec 9>receiver.lock
flock -n 9 || exit 1
while true; do
    python3 -I delivery.py receive 9>&- >>delivery.log 2>&1 || true
    sleep 15 9>&-
done
