#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
bash ensure.sh
for attempt in {1..55}; do
    if curl --noproxy '*' -fsS --max-time 4 http://127.0.0.1:28763/api/health 2>/dev/null &&
       curl --noproxy '*' -fsS --max-time 4 http://127.0.0.1:28763/reliefmatch/api/health/ready 2>/dev/null; then
        echo
        tmux -L reliefmatch list-sessions
        exit 0
    fi
    sleep 3
done
exit 1
