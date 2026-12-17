# CALIBREX CORE

**Central Operations, Reliability & Enterprise Console**

A standalone owner-only control plane for the Calibrex ecosystem. This project lives in its own directory and deploys independently from every existing product. It has no imports, runtime dependencies, database connections or deployment hooks into product applications.

## Safety contract
- Read-only monitoring first. No product code or configuration is changed.
- Cloudflare Access identity is required at the Worker edge; application authorization also checks an explicit owner allowlist.
- Integrations are disconnected until explicitly configured with least-privilege credentials.
- No fabricated telemetry. Unconnected sources are labelled as such.
- CORE remains non-critical: if it is down, product applications continue normally.

## Local development
```sh
npm install
npm run dev
```

## Deployment
Create a dedicated Cloudflare Worker and D1 database for CORE only. Configure the Worker custom domain as `core.calibrex.org` after reviewing the deployment and DNS settings. Never reuse product databases, secrets or Worker bindings.

Required Worker variables:
- `OWNER_EMAILS`: comma-separated owner email allowlist.
- `ENVIRONMENT`: environment label.

Required Cloudflare Access configuration:
- Protect the CORE hostname with an Access application.
- Allow only owner identities.
- Configure the Access JWT audience as `CF_ACCESS_AUD`.
- Set `CF_ACCESS_TEAM_DOMAIN` to the Access team domain.
- Configure `CORE_SESSION_SECRET` as a secret for signing the app session cookie.

Optional:
- `APP_REGISTRY_JSON`: JSON array of registered apps. Entries require slug, name, url; provider/repository may be included.
- D1 binding named `DB` for persistent audit/registry data (schema in migrations).

Cloudflare Access is the primary MFA boundary. Require an authenticator-based MFA method in the Access identity provider policy. The app additionally requires an owner allowlist. Do not expose the Worker publicly without Access.

## Current release
Foundation scaffold: protected owner shell, app registry, health-check endpoint, integration status, security/audit overview. Provider-specific telemetry is deliberately shown as not connected until configured. This is not yet a production monitoring service until real connectors, D1 migrations, tests and deployment verification are completed.
