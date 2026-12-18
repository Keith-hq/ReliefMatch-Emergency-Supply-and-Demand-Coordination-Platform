#!/bin/bash
set -eu
cd "$(dirname "$0")"
umask 077
unset TMUX
start_session() {
    if ! tmux -L reliefmatch has-session -t "=$1" 2>/dev/null; then
        tmux -L reliefmatch new-session -d -s "$1" "bash $2" || true
    fi
}
while true; do
    if [ ! -f maintenance ]; then
        start_session app run.sh
        start_session delivery receiver.sh
        start_session link link.sh
    fi
    sleep 10
done
