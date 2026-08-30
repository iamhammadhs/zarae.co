#!/usr/bin/env bash
# Runs once on the GCE VM (as its startup-script, so it runs as root on first boot —
# or run it manually over SSH with sudo). Installs Docker + hardens the box.
# Does NOT deploy the app — that's a manual `docker compose up -d --build` after
# you clone the repo and fill in .env, so secrets never touch a startup-script log.

set -euo pipefail

echo "Installing Docker..."
apt-get update
apt-get install -y ca-certificates curl gnupg ufw unattended-upgrades

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

echo "Enabling unattended security upgrades..."
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "Configuring firewall (deny all inbound except SSH/HTTP/HTTPS)..."
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "Done. Docker: $(docker --version)"
echo "Next: clone the repo, cp .env.example .env, fill in secrets, then:"
echo "  docker compose up -d --build"
