#!/bin/sh
# What the container on Liara runs. If a step fails, the app does not start.
set -e

# What the next step would refuse to do by itself, see the file.
npx prisma db execute --file prisma/before-push.sql

# Brings the database's tables up to date with prisma/schema.prisma. It stops instead of
# making a change that would lose data.
npx prisma db push

# Categories, settings and the admin account, in a new database only.
npx tsx prisma/seed.ts --first-time

exec node_modules/.bin/next start -H 0.0.0.0
