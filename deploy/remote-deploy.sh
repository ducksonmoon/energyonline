#!/usr/bin/env bash
# Runs on the server (via the "Deploy" GitHub Actions workflow) after the app
# files and .env have already been synced into APP_DIR. Idempotent: safe to
# run on every deploy, including the very first one.
set -euo pipefail

APP_DIR="${APP_DIR:?APP_DIR must be set}"
APP_NAME="${APP_NAME:-energyonline}"
cd "$APP_DIR"

# This script arrives on bash's standard input, so nothing in here may read from
# it: a command that did would swallow the rest of the script.
compose() { sudo docker compose "$@" </dev/null; }
run_in_app() { compose run --rm -T --no-deps app "$@"; }

if ! command -v docker >/dev/null 2>&1 || ! sudo docker compose version >/dev/null 2>&1; then
  echo "Installing Docker..."
  sudo apt-get update </dev/null
  sudo apt-get install -y docker.io docker-compose-v2 docker-buildx </dev/null
fi

# Docker Hub is unreliable from Iran, so images come through ArvanCloud's registry.
if [ ! -f /etc/docker/daemon.json ]; then
  sudo mkdir -p /etc/docker
  echo '{ "registry-mirrors": ["https://docker.arvancloud.ir"] }' | sudo tee /etc/docker/daemon.json >/dev/null
  sudo systemctl restart docker
fi
sudo systemctl enable --now docker >/dev/null 2>&1

if [ "$(swapon --show=NAME --noheadings 2>/dev/null | wc -l)" -eq 0 ] && [ ! -f /swapfile ]; then
  echo "No swap configured; adding a 2G swapfile (the build needs more memory than this server has as RAM)..."
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

# The running version keeps serving visitors meanwhile. Dependencies are only
# installed again when the lockfile has changed.
compose build

# Before Docker, the app ran under pm2 with its database next to the code. While
# that app is still registered it is the live one, so its data is what counts.
FROM_PM2=
if command -v pm2 >/dev/null 2>&1 && pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  FROM_PM2=1
  echo "Moving from pm2 to Docker..."
  back_to_pm2() {
    echo "The move to Docker failed; starting the pm2 version again."
    compose down || true
    pm2 start "$APP_NAME"
  }
  # On EXIT, not ERR: bash does not run an ERR trap for a command that fails
  # inside a function, which is how everything to do with Docker runs here.
  trap back_to_pm2 EXIT
  # Stopped first, so that no sale is written to the old file after the copy.
  pm2 stop "$APP_NAME"
  sudo mkdir -p data uploads
  sudo rm -f data/dev.db data/dev.db-*
  for file in dev.db dev.db-journal dev.db-wal dev.db-shm .seeded; do
    if [ -f "$file" ]; then sudo cp -p "$file" data/; fi
  done
  if [ -d backups ]; then sudo cp -a backups data/; fi
  if [ -d public/uploads ]; then sudo cp -a public/uploads/. uploads/; fi
fi

# uid 1000 is the image's `node` user, which the app runs as.
sudo mkdir -p data uploads
sudo chown -R 1000:1000 data uploads

run_in_app npx prisma db push

if [ ! -f data/.seeded ]; then
  echo "First deploy: seeding database..."
  run_in_app npx prisma db seed
  sudo touch data/.seeded
fi

# Starts the new container and waits until it answers. It is only reachable from
# this server itself: nginx (below) is the public entry point and adds TLS.
compose up -d --wait --wait-timeout 180

if [ -n "$FROM_PM2" ]; then
  trap - EXIT
  pm2 delete "$APP_NAME"
  pm2 save --force
  # Both are inside the image now. The old dev.db stays where it was.
  rm -rf node_modules .next .lockfile-hash
fi

# Remove the image this deploy replaced.
sudo docker image prune -f --filter label=app=energyonline >/dev/null

# --- nginx reverse proxy + TLS ---------------------------------------------
# The app's session cookie is Secure-only in production, which browsers will
# not store/send over plain HTTP on a public (non-loopback) host — so TLS
# termination here isn't optional, it's what makes admin login work at all.
if ! command -v nginx >/dev/null 2>&1; then
  echo "Installing nginx..."
  sudo apt-get update
  sudo apt-get install -y nginx openssl
fi

SSL_DIR=/etc/nginx/ssl-energyonline
sudo mkdir -p "$SSL_DIR"
if [ ! -f "$SSL_DIR/selfsigned.crt" ]; then
  echo "Generating a self-signed TLS certificate (fallback so HTTPS works immediately; replace with a real cert once a domain points here — see PUBLIC_DOMAIN below)..."
  sudo openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
    -keyout "$SSL_DIR/selfsigned.key" -out "$SSL_DIR/selfsigned.crt" \
    -subj "/CN=${PUBLIC_DOMAIN:-$APP_NAME}"
fi

# Static page nginx serves directly (no Node involved) if the app becomes
# unreachable or too slow to respond — so an overloaded backend shows
# visitors a calm "back in a moment" message instead of a broken connection.
MAINTENANCE_DIR=/var/www/energyonline-maintenance
sudo mkdir -p "$MAINTENANCE_DIR"
sudo tee "$MAINTENANCE_DIR/maintenance.html" >/dev/null <<'HTML'
<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>انرژی</title>
<style>
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
    background:#f6f2ec; color:#141311; font-family:Tahoma,Arial,sans-serif; text-align:center; padding:24px; }
  .box { max-width:420px; }
  h1 { font-size:22px; margin:0 0 12px; }
  p { font-size:14px; line-height:1.9; color:rgba(20,19,17,.65); margin:0; }
</style>
</head>
<body>
  <div class="box">
    <h1>انرژی</h1>
    <p>سایت الان شلوغه، چند لحظه دیگه دوباره امتحان کن.</p>
  </div>
</body>
</html>
HTML

# ArvanCloud's CDN stands between the visitors and this server when the domain's
# cloud icon is on. They then all arrive from its few addresses, and the rate
# limit below would count them as one visitor. nginx therefore takes the visitor's
# address from the header the CDN sends, from those addresses only: anyone else
# could write whatever they like in it.
CDN_CONF=/etc/nginx/energyonline-cdn.conf
CDN_RANGES="$(curl -fsSL -m 20 https://www.arvancloud.ir/fa/ips.txt | grep -oE '^[0-9.]+/[0-9]+' || true)"
if [ -n "$CDN_RANGES" ]; then
  { echo "$CDN_RANGES" | sed 's/.*/set_real_ip_from &;/'; echo "real_ip_header X-Real-IP;"; } | sudo tee "$CDN_CONF" >/dev/null
elif [ ! -f "$CDN_CONF" ]; then
  echo "Could not fetch ArvanCloud's address list; the next deploy tries again."
  sudo touch "$CDN_CONF"
fi

sudo tee /etc/nginx/sites-available/energyonline >/dev/null <<NGINX
limit_req_zone \$binary_remote_addr zone=energyonline:10m rate=30r/s;

server {
    listen 80;
    server_name ${PUBLIC_DOMAIN:-_};
    return 301 https://\$host\$request_uri;
}

server {
    listen 443 ssl;
    server_name ${PUBLIC_DOMAIN:-_};
    include $CDN_CONF;

    ssl_certificate     $SSL_DIR/selfsigned.crt;
    ssl_certificate_key $SSL_DIR/selfsigned.key;

    # The app allows up to 5MB per product photo with no cap on how many
    # can be attached at once, so a handful of phone photos in one save
    # can add up past a low limit here — nginx would hard-reject the whole
    # request (413) before it even reaches the app.
    client_max_body_size 25m;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;

    error_page 502 503 504 /maintenance.html;
    location = /maintenance.html {
        root $MAINTENANCE_DIR;
        internal;
    }

    # Admin routes get a longer read timeout than the public site: saving a
    # product uploads its photos to object storage as part of the same
    # request, which is one or more real network round trips (parallelized
    # in app code, but still bounded by the slowest one) and can run past
    # the public site's fail-fast window on a slow connection. This is
    # low-traffic, owner-only usage, so a longer timeout here doesn't trade
    # away the public site's protection against a genuinely stuck backend.
    # The pattern takes in /admin itself: with a plain /admin/ here, nginx sends
    # /admin to /admin/ and the app sends it back, without end.
    location ~ ^/admin(/|\$) {
        limit_req zone=energyonline burst=100 nodelay;
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_connect_timeout 5s;
        proxy_read_timeout 60s;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    location / {
        # Generous on purpose: this only guards against one source hammering
        # the server (bots, refresh-spam), not real visitors — Next.js
        # prefetches every product link that scrolls into view, so a single
        # real page load can easily fire dozens of requests in a couple of
        # seconds. Overall traffic from many different visitors at once
        # isn't something per-IP limits address at all (see README).
        limit_req zone=energyonline burst=100 nodelay;
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_connect_timeout 5s;
        proxy_read_timeout 15s;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
NGINX

sudo ln -sf /etc/nginx/sites-available/energyonline /etc/nginx/sites-enabled/energyonline
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable nginx >/dev/null 2>&1 || true
sudo systemctl reload nginx 2>/dev/null || sudo systemctl restart nginx

# Optional: if a real domain is set (repo variable PUBLIC_DOMAIN), visitors need
# a certificate their browser trusts. Behind ArvanCloud's CDN they get the CDN's
# own, and the self-signed one above only encrypts the way from there to here.
# Without the CDN, swap the self-signed one for a Let's Encrypt one. Best-effort:
# never fails the deploy, since HTTPS already works with the self-signed one.
if [ -n "${PUBLIC_DOMAIN:-}" ]; then
  DOMAIN_HEADERS="$(curl -sI -m 15 "http://$PUBLIC_DOMAIN/" || true)"
  if grep -qi '^server: arvancloud' <<<"$DOMAIN_HEADERS"; then
    echo "$PUBLIC_DOMAIN goes through ArvanCloud's CDN, which has the certificate for visitors."
  else
    if ! command -v certbot >/dev/null 2>&1; then
      sudo apt-get install -y certbot python3-certbot-nginx </dev/null
    fi
    sudo certbot --nginx -d "$PUBLIC_DOMAIN" --non-interactive --agree-tos \
      -m "${CERTBOT_EMAIL:-admin@$PUBLIC_DOMAIN}" --redirect </dev/null \
      || echo "certbot failed (domain may not point here yet) — continuing with the self-signed cert"
  fi
fi

# --- daily database backup ---------------------------------------------
# Everything (products, sales history) lives in this one SQLite file with
# no redundancy — back it up daily so a disk failure doesn't lose it all.
# Uses better-sqlite3's online backup API (safe with the app live), gzips
# the result, and keeps the last 14 days in data/backups (see
# scripts/backup-db.mjs). Read its log with `journalctl -t energyonline-backup`.
CRON_CMD="cd $APP_DIR && sudo docker compose exec -T app node scripts/backup-db.mjs 2>&1 | logger -t energyonline-backup"
CRON_LINE="0 4 * * * $CRON_CMD"
# `crontab -l` exits non-zero when the user has no crontab yet (a fresh
# server), and grep -v exits non-zero when nothing matches (also true on a
# fresh server) — either would abort the whole deploy under `set -euo
# pipefail` without the `|| true` here.
{ crontab -l 2>/dev/null | grep -vF "scripts/backup-db.mjs" || true; echo "$CRON_LINE"; } | crontab -
