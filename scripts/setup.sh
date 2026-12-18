#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
if [ -e .env ]; then
    for name in BUSINESS_DB_PASSWORD DEMO_PASSWORD; do
        if ! grep -q "^$name=" .env; then
            value=$(openssl rand -hex 18)
            printf '\n%s=%s\n' "$name" "$value" >> .env
        fi
    done
    echo 'Using existing .env'
    exit 0
fi
file=$(mktemp .env.XXXXXXXX)
trap 'rm -f "$file"' EXIT
for name in POSTGRES_PASSWORD DB_PASSWORD PROVIDER_PASSWORD PARTNER_PASSWORD COORDINATOR_PASSWORD SITE_PASSWORD BUSINESS_DB_PASSWORD DEMO_PASSWORD; do
    value=$(openssl rand -hex 18)
    printf '%s=%s\n' "$name" "$value" >> "$file"
done
ln "$file" .env
echo 'Created .env with local database and demo credentials.'
