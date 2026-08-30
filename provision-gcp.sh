#!/usr/bin/env bash
# Reference script — review every value below, then run it yourself.
# Not executed as part of building this repo. Uses the nexlsolutions.main@gmail.com
# gcloud account; does NOT touch the existing `adopt-not-shop` project.
#
# Usage: ./provision-gcp.sh

set -euo pipefail

# ---- Edit these ------------------------------------------------------
PROJECT_ID="zarae-dashboard"          # must be globally unique; gcloud will error if taken
PROJECT_NAME="Zarae Dashboard"
BILLING_ACCOUNT_ID=""                  # run: gcloud billing accounts list
REGION="asia-south1"                   # Mumbai — closest region with a free-tier-eligible zone to PK
ZONE="asia-south1-a"
VM_NAME="zarae-dashboard-vm"
MACHINE_TYPE="e2-small"                # 2 vCPU / 2GB — enough for 3 users + SQLite; bump to e2-medium if needed
DISK_SIZE_GB="20"
SSH_USER="$(whoami)"
ACCOUNT="nexlsolutions.main@gmail.com"
# ------------------------------------------------------------------------

echo "Using gcloud account: $ACCOUNT"
gcloud config set account "$ACCOUNT"

echo "Creating project $PROJECT_ID..."
gcloud projects create "$PROJECT_ID" --name="$PROJECT_NAME"
gcloud config set project "$PROJECT_ID"

if [ -n "$BILLING_ACCOUNT_ID" ]; then
  gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT_ID"
else
  echo "No BILLING_ACCOUNT_ID set — link billing manually before continuing:"
  echo "  gcloud billing accounts list"
  echo "  gcloud billing projects link $PROJECT_ID --billing-account=<ID>"
  read -rp "Press enter once billing is linked..."
fi

echo "Enabling Compute Engine API..."
gcloud services enable compute.googleapis.com

echo "Reserving a static external IP..."
gcloud compute addresses create "${VM_NAME}-ip" --region="$REGION"
STATIC_IP=$(gcloud compute addresses describe "${VM_NAME}-ip" --region="$REGION" --format="get(address)")
echo "Static IP: $STATIC_IP  ->  point dashboard.zarae.co's A record here"

echo "Creating firewall rules (22, 80, 443 only)..."
gcloud compute firewall-rules create allow-ssh \
  --network=default --direction=INGRESS --action=ALLOW --rules=tcp:22 --source-ranges=0.0.0.0/0 || true
gcloud compute firewall-rules create allow-web \
  --network=default --direction=INGRESS --action=ALLOW --rules=tcp:80,tcp:443 --source-ranges=0.0.0.0/0 || true

echo "Creating VM ($MACHINE_TYPE, Debian 12, Docker preinstalled via startup script)..."
gcloud compute instances create "$VM_NAME" \
  --zone="$ZONE" \
  --machine-type="$MACHINE_TYPE" \
  --image-family=debian-12 \
  --image-project=debian-cloud \
  --boot-disk-size="${DISK_SIZE_GB}GB" \
  --address="${VM_NAME}-ip" \
  --tags=http-server,https-server \
  --metadata-from-file=startup-script=setup-vm.sh

echo
echo "Done. Next steps:"
echo "  1. Point dashboard.zarae.co's DNS A record to $STATIC_IP"
echo "  2. SSH in:  gcloud compute ssh $SSH_USER@$VM_NAME --zone=$ZONE"
echo "  3. Clone this repo onto the VM, copy .env (from .env.example), fill in secrets"
echo "  4. docker compose up -d --build"
echo "  Caddy will auto-provision a Let's Encrypt cert once DNS resolves to this IP."
