# CALIBREX CORE

**Central Operations, Reliability & Enterprise Console**

An independent owner-only control plane for the Calibrex ecosystem. CORE has its own Worker, UI, D1 database and deployment. It must never become a dependency of existing product apps.

## Implemented in this branch

- Native owner authentication: PBKDF2 password verification, signed HttpOnly/Secure/SameSite session cookies, login throttling, and TOTP MFA enforcement when `CORE_TOTP_SECRET` is provisioned. MFA is not active until that encrypted Worker secret is configured.
- Responsive owner dashboard.
- Application registry with owner-created app records.
- Scheduled public HTTPS endpoint probes every five minutes, with status, HTTP code and latency history.
- Organisation, customer and app membership registries.
- Manual cost ledger that distinguishes estimate entries from invoice-backed actuals.
- Incident creation and listing.
- Owner audit events for privileged reads and writes.
- Read APIs for all registries.
- GitHub Actions TypeScript validation.

## Canonical product fleet

Migration `0006_seed_canonical_product_fleet.sql` registers the six public product entry points: Intelligence, NRCS, OnAir, Academy, CalibrexHR and Career. Existing Render service records are retained for infrastructure visibility and history; they are not substitutes for the six customer-facing product URLs. Product health probes are public HTTPS availability checks only.

## Important integration status

The console does not yet have live Cloudflare account analytics, Render deployment data, GitHub build/deploy status, AI-provider usage/billing, subscription billing, or product-native tenant synchronization. These are explicitly shown as NOT CONNECTED. Uptime probes check only the public HTTPS endpoint; they do not validate authenticated workflows, databases, background jobs or application correctness.

## Safety contract

1. Separate repository directory and separate Cloudflare Worker deployment.
2. No changes to existing product repositories, databases, secrets, DNS routes, workers or customer environments.
3. Read-only against existing applications. The only writes in this release are to CORE's own D1 registry, cost ledger, incident log and audit tables.
4. CORE outage must not affect product availability.
5. No fabricated metrics. Unknown integrations stay disconnected.
6. App URLs must be authorised public HTTPS endpoints. IP literals, local hostnames and redirects are not followed by the probe.
7. Do not place credentials in Git or browser code.

## Deploy prerequisites

Cloudflare account access is not available through the connected GitHub integration. Deployment must be performed in the Calibrex Cloudflare account after reviewing this configuration.

1. Use the already-created dedicated D1 database named `calibrex-core-db`. Never select a product database.
2. Replace `REPLACE_WITH_NEW_CORE_ONLY_D1_ID` in `wrangler.toml` with the newly created database ID.
3. Create the `core-production` GitHub environment and add the required deployment and owner-auth secrets. Install dependencies: `npm install`.
4. Apply migrations: `npx wrangler d1 migrations apply calibrex-core-db --remote`.
5. Configure the owner credentials as encrypted GitHub environment secrets: `CORE_OWNER_EMAILS`, `CORE_OWNER_PASSWORD_HASH`, `CORE_TOTP_SECRET`, and `CORE_SESSION_SECRET`. The app uses its own password + TOTP authentication; Cloudflare Zero Trust is not required.
6. Set `CF_ACCOUNT_ID` as a Worker secret. Set `CF_API_TOKEN` as a separate Worker secret with Cloudflare **Account Analytics: Read** only. Set `GITHUB_TOKEN` as a Worker secret with read-only repository metadata and Actions read access. These optional credentials power provider visibility; CORE does not trigger product deployments.
7. Add app records through the owner UI after verifying their public URLs.
8. Deploy the new Worker and bind only the new CORE D1 database.
9. Add the custom domain `core.calibrex.org` to this Worker and verify the native owner login before opening the console.
10. Verify owner login, rejected non-owner login, D1 writes, five-minute scheduled probes, audit entries and product isolation.

## Development

```sh
npm install
npm run typecheck
npm run dev
```

## Current API

All routes except `/healthz` and the login/logout endpoints require a valid signed CORE session for the owner email. Login requires password plus a time-based authenticator code.

- `GET /api/overview`
- `GET /api/apps`, `POST /api/apps`
- `GET /api/health`
- `GET /api/organisations`, `POST /api/organisations`
- `GET /api/customers`, `POST /api/customers`
- `GET /api/members`, `POST /api/members`
- `GET /api/costs`, `POST /api/costs`
- `GET /api/incidents`, `POST /api/incidents`
- `GET /api/integrations`

The current release has no deletion, suspension, deployment, secret, DNS or production configuration controls. Those require separate reviewed adapters, approval policies and rollback plans.

## One-click gated deployment

A manual GitHub Actions workflow is provided at `.github/workflows/core-deploy.yml`. It will only run when manually dispatched with the exact confirmation `DEPLOY-CORE`. Before using it:

1. Create a NEW Cloudflare D1 database named `calibrex-core-db` and copy its database ID.
2. Create a Cloudflare API token for deployment with only the required account permissions for Workers Scripts, D1 and the custom domain/zone route; restrict it to the Calibrex account and `calibrex.org` zone.
3. Create a separate Cloudflare Analytics token with **Account Analytics: Read**. Do not reuse the deployment token for runtime analytics.
4. In GitHub, create the `core-production` environment and add these environment secrets:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CORE_D1_DATABASE_ID`
   - `CORE_OWNER_EMAILS`
   - `CORE_OWNER_PASSWORD_HASH`
   - `CORE_TOTP_SECRET`
   - `CORE_SESSION_SECRET`
   - Optional `CF_ANALYTICS_TOKEN`
   - Optional `CORE_GITHUB_READ_TOKEN`
5. Configure `CORE_OWNER_EMAILS`, `CORE_OWNER_PASSWORD_HASH`, `CORE_TOTP_SECRET`, and `CORE_SESSION_SECRET` as encrypted secrets in the `core-production` GitHub environment. Password hashes use PBKDF2-HMAC-SHA256 (310,000+ iterations); TOTP uses RFC 6238. Do not commit credentials or secrets.
6. Review the workflow file and run **Deploy CALIBREX CORE** manually with `DEPLOY-CORE`.

The workflow applies only the CORE D1 migrations, writes the supplied values as encrypted Worker secrets, deploys the separate CORE Worker and attaches the declared custom domain. It does not deploy, restart or modify any product service. Cloudflare Zero Trust is not required.

The deployment token is powerful enough to deploy Worker code and alter the CORE D1 schema. Keep it in the protected GitHub environment, require an environment reviewer, and rotate it after use if desired.
