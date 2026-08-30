# Zarae Partners Ledger

Internal dashboard for the 3 zarae.co partners: expense reporting, a partner
ledger tracking who's owed what, and (optionally) synced Shopify sales data.
Runs at `dashboard.zarae.co`.

**Stack:** FastAPI + SQLite (backend) · Next.js 16 App Router (frontend) ·
Caddy (reverse proxy + automatic HTTPS) — all in Docker, on a single GCE VM.

## How the ledger works

Each partner's balance starts **negative**, equal to what they invested — the
business owes them that back:

| Partner | Equity | Initial investment | Starting balance |
|---|---|---|---|
| Muhammad Hammad | 40% | 400,000 PKR | −400,000 |
| Subhan | 40% | 400,000 PKR | −400,000 |
| Moeez Rehan | 20% | 200,000 PKR | −200,000 |

Every expense has a `paid_by` field:
- **Paid by the company** (pooled funds) — recorded as a plain expense, doesn't
  touch anyone's balance.
- **Paid by a partner personally** — the same amount is added back to that
  partner's balance (moves it toward zero), because the business now owes them
  less. Deleting that expense reverses the ledger entry.

Every table (`users`, `partners`, `expenses`, `ledger_entries`,
`shopify_orders`) carries `id`, `created_at`, `updated_at`, `created_by`, and
`is_deleted` (soft delete — nothing is ever hard-deleted).

## Local development

Requires Docker. Everything runs in containers, including for dev — no local
Python/Node setup needed.

```bash
cp .env.example .env
# fill in SECRET_KEY (openssl rand -hex 32) at minimum; leave SEED_*_PASSWORD
# blank to get random passwords printed in the backend logs on first boot
docker compose -f docker-compose.dev.yml up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000/api/v1/health
- First boot runs Alembic migrations + seeds the 3 partners/users automatically.
  Watch the logs for the generated passwords:
  `docker compose -f docker-compose.dev.yml logs backend | grep -A5 Generated`

To run the backend outside Docker (e.g. for quick iteration):
```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export SECRET_KEY=dev-only-secret DATABASE_URL=sqlite:///./dev.db COOKIE_SECURE=false
alembic upgrade head && python -m app.seed
uvicorn app.main:app --reload
```

## Deploying to GCP

Nothing has been provisioned yet — these are reference scripts to run
yourself once you're ready (they were deliberately not executed while
building this).

1. **Provision the VM** — review and run `./provision-gcp.sh`. It creates a
   *new* GCP project (does not touch any existing project), reserves a static
   IP, opens only ports 22/80/443, and boots a Debian VM that runs
   `setup-vm.sh` on first boot (installs Docker, enables unattended security
   upgrades, turns on `ufw`).
2. **Point DNS** — once you have the static IP, add an `A` record:
   `dashboard.zarae.co -> <STATIC_IP>`.
3. **Ship the code** — SSH into the VM, clone this repo, `cp .env.example .env`
   and fill in real values (`SECRET_KEY`, `SEED_*_PASSWORD` for the 3 partners,
   Shopify credentials if using that).
4. **Run it**:
   ```bash
   docker compose up -d --build
   ```
   Caddy automatically requests and renews a Let's Encrypt certificate for
   `dashboard.zarae.co` the moment DNS resolves to the VM — no manual cert
   management.

Only Caddy's ports (80/443) are exposed to the host; the backend and frontend
containers are reachable only on the internal Docker network.

### Updating a deployment

```bash
git pull
docker compose up -d --build
```
Alembic migrations run automatically on backend container start.

## Shopify sales sync

Optional. In the Shopify admin: **Settings → Apps → Develop apps** → create a
custom app with `read_orders`, `read_products`, `read_customers` scopes →
install it → copy the Admin API access token.

Set in `.env`:
```
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_ADMIN_TOKEN=shpat_...
```

Then hit **Sync from Shopify** on the Sales page (or `POST /api/v1/sales/sync`).
There's no automatic schedule — sync is manual/on-demand by design, to keep
this light. If you want it automatic later, the natural place is a cron
hitting that endpoint (e.g. via GCE's `cron` or a scheduled GitHub Action).

## Project layout

```
backend/          FastAPI — app/{models,schemas,services,api/v1/endpoints,core,db}
                   alembic/ for migrations, app/seed.py for the 3 partners
frontend/          Next.js App Router — app/(app)/ is the authenticated shell,
                   app/login/ is public, proxy.ts does optimistic auth redirects
docker-compose.yml         production — Caddy fronts backend+frontend, only it is exposed
docker-compose.dev.yml     local dev — hot reload, ports exposed directly, no Caddy
Caddyfile                  reverse proxy + auto HTTPS config
provision-gcp.sh            reference script — creates the GCE VM (not yet run)
setup-vm.sh                 runs on the VM on first boot — installs Docker, hardens firewall
```

## Auth model

Login issues a JWT in an `httpOnly` cookie, scoped to `dashboard.zarae.co`.
The Next.js `proxy.ts` (Next 16 renamed Middleware → Proxy) only does an
**optimistic** check — cookie present or not — and redirects accordingly.
The actual verification happens on every single API request, independently,
inside FastAPI (`app/core/deps.py`). The frontend never decodes or trusts the
cookie itself; it's just relaying it. So even if the proxy check were bypassed
somehow, every data-touching request still gets re-checked server-side.

## What's deliberately left out (for later, if you need it)

- No password-reset flow — change your password via `/api/v1/auth/change-password`,
  or a partner reseeds by asking someone to update the DB.
- No automatic Shopify sync schedule (see above).
- No multi-tenant/roles — all 3 logins have identical access, matching that
  all 3 are equal partners in this ledger.
- No profit-distribution feature yet — the ledger has an `adjustment` and
  `distribution` entry type ready for when you want to record profit payouts
  back to partners, but there's no UI for it yet; add one when you need it.
