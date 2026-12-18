#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
umask 077
. ./gateway.env
exec 9>link.lock
flock -n 9 || exit 1
while true; do
    if [[ -s link.log && $(stat -c %s link.log) -gt 262144 ]]; then mv link.log link.log.old; fi
    ssh -NT -F /dev/null -i "$PWD/gateway_key" -o UserKnownHostsFile="$PWD/pinned_host" \
        -o StrictHostKeyChecking=yes -o BatchMode=yes -o IdentitiesOnly=yes -o ExitOnForwardFailure=yes \
        -o ServerAliveInterval=15 -o ServerAliveCountMax=3 -o ConnectTimeout=15 \
        -R "$GATEWAY_BIND:28763:127.0.0.1:28763" -R 127.0.0.1:28764:127.0.0.1:28764 \
        "reliefmatch-link@$GATEWAY_HOST" 9>&- >>link.log 2>&1 || true
    sleep 12 9>&-
done
