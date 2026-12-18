#!/usr/bin/env bash
# User-service entry point for a host with tmux and no service manager.
set -eu
cd "$(dirname "$0")"
umask 077
unset TMUX
[[ ! -f maintenance ]] || exit 0
if ! tmux -L reliefmatch has-session -t "=guard" 2>/dev/null; then
    tmux -L reliefmatch new-session -d -s guard "bash guard.sh"
fi
