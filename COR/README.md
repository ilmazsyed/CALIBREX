# Calibrex COR — Core Operations & Reliability Console

COR is a separate owner-only control plane for the Calibrex product ecosystem. It provides fleet inventory, observability, tenant/customer administration, security posture, operational cost attribution, incident response and governed controls through explicit integrations.

## Non-negotiable isolation rules

1. COR is a separate application and deployment. It must not be embedded into, imported by, or become a runtime dependency of any existing Calibrex application.
2. No edits to existing application repositories, production databases, DNS records, worker routes, deployment settings, secrets, or customer environments.
3. Integrations are opt-in and read-only by default. A product remains operational if COR is unavailable or removed.
4. Control actions, when later enabled, use documented provider APIs, least-privilege credentials, explicit confirmation, policy checks, audit records and rollback plans. Destructive actions remain disabled until separately reviewed.
5. Never scrape secrets, browser sessions, customer data, or application databases. Collect only approved operational metadata and tenant data required for administration.
6. No fabricated metrics. Every telemetry point carries source, observation time, freshness, and confidence/status. Missing integration means "Not connected", not zero/healthy.
7. Credentials remain in Cloudflare secrets or an approved secret manager, never in source control or client bundles.

## COR modules

- Owner Overview: fleet health, alerts, incidents, uptime, latency, action queue.
- Application Registry: products, environments, domains, deployment provider, owner, version, health checks, dependencies.
- Infrastructure: Cloudflare account/Workers, zones, DNS, routing, deployments, analytics, bandwidth, errors, resource limits.
- AI Usage: provider/model, requests, tokens, rate limits, quota, failures, estimated and invoiced cost. Provider adapters only; no key exposure.
- Customer & Tenant Registry: organisations, users/memberships, subscriptions, seat counts, deployments, status, contract and support metadata.
- Security Centre: MFA state, owner/admin sessions, access changes, exposed endpoints inventory, dependency advisories, TLS/DNS posture, WAF/security events where supported.
- Reliability: synthetic checks, response time percentiles, availability windows, incident timelines, maintenance windows, SLA/SLO/error budgets.
- Cost Meter: provider/category/product/customer allocation, daily/monthly trend, budgets, anomaly detection, invoice reconciliation.
- Audit & Governance: append-only audit trail, approvals, access review, export, retention policies.
- Incident Room: severity, affected apps/tenants, timeline, runbooks, owners, communications, postmortems.
- Change Control: staged proposals, blast-radius analysis, dry-run, approval, execution record and rollback status. Initially disabled.
- Integration Hub: connection health, permission scopes, last sync, rate-limit status, credential rotation reminders.
- Backup & Recovery: COR data backups, restore drills and retention status; does not back up or change product data unless expressly integrated.
- Notifications: email/webhook alert routing, deduplication, escalation and quiet hours.

## Owner authentication

- Dedicated owner identity allowlist; email/password plus TOTP authenticator.
- Prefer Cloudflare Access in front of COR as an additional identity perimeter, but still enforce application-level authorization.
- Password hashing using Argon2id (or platform-supported equivalent), secure HttpOnly/Secure/SameSite cookies, CSRF protection, strict origin checks, rate limiting and login lockout/backoff.
- TOTP enrollment with recovery codes shown once; recovery requires a strong owner recovery procedure.
- Short-lived sessions, session revocation, device/session list, re-authentication for sensitive actions.
- Do not implement a custom home-grown cryptographic protocol. Never store TOTP seeds or password values in plaintext.

## Proposed architecture

- Dedicated Cloudflare Worker: API, auth, RBAC, provider adapters and scheduled telemetry collection.
- Separate static UI hosted through Cloudflare Pages or static assets, routed only to a new COR subdomain.
- Dedicated D1 database for COR metadata, identity, tenant registry, telemetry summaries, incidents and audit events; use R2 for reports/exports if needed.
- Cloudflare Queues for ingestion and alert processing; Cron Triggers for scheduled checks; Analytics Engine for high-volume event metrics where appropriate.
- External provider APIs (Cloudflare, AI vendors, GitHub, Render, payment/subscription platform, uptime probes) through isolated adapters and read-only scopes initially.
- No direct network path or shared database with existing apps. Existing apps may optionally send signed, minimal telemetry to COR later, but no agent or code change is required for baseline uptime checks.

## Integration model

Each connector declares: provider, account/resource scope, permission set, endpoints/data fields, polling cadence, rate-limit policy, data retention, last successful sync, freshness, and failure state.

Telemetry record fields: `resource_id`, `metric`, `value`, `unit`, `observed_at`, `source`, `freshness_seconds`, `status`, optional `cost_period`.

Customer/tenant records are COR's own registry initially. Product-specific customer/member data can only be synchronised through a documented supported API or explicit webhook integration, scoped to minimum required fields. No assumptions that existing apps share a common user database.

## Safe control philosophy

Phase 1 is read-only: inventory, probes, sync status, costs, alerts, audit. Phase 2 adds constrained non-destructive controls (e.g. suspend a tenant through a supported application API) only after each product has a documented adapter and tested authorization. Phase 3 may add deployment or infrastructure actions behind dual confirmation and a change window. No arbitrary code execution, shell access, secrets display, direct SQL, bulk deletion, or one-click fleet shutdown.

## Delivery phases

1. Discovery and baseline: confirm repository/product inventory, hosting, domains, account scopes, data sources and API feasibility.
2. COR foundation: new isolated Worker/UI/D1, owner sign-in and TOTP, audit log, app registry, integration health.
3. Observability: uptime/latency probes, Cloudflare metrics, deployment signals, AI usage and cost attribution.
4. Customer operations: organisation/member/seat registry, subscription metadata, controlled product adapters.
5. Security and incidents: posture checks, incident workflows, notifications, SLOs and recovery validation.
6. Governed control actions: reviewed per-action permissions, approvals, dry-run, rollback and staged enablement.

## Initial product inventory (unverified registry candidates)

The GitHub account currently exposes repositories named:
- CALIBREX
- CALIBREX-OSINT_SUITE
- CALIBREX-OSINT-PLATFORM
- CalibrexOSINT
- rashtrix-nrcs
- rashtrix-nrcs-commandcentre
- Calibrex-HRMS
- calibrex-academy
- CALIBREX-NEWSROOM-STUDIO-
- calibrex-onair

A repository does not prove a live deployment. COR must verify canonical product identity, production URL, hosting, environment, owner and telemetry source before marking any app as monitored.

## Acceptance criteria

- No files or settings in any existing product repository are changed by COR implementation.
- COR runs independently and has no runtime dependency on product services.
- Owner authentication requires password and TOTP; all privileged routes enforce authorization server-side.
- Metrics visibly identify source and freshness; unavailable integrations are labelled unconnected/stale.
- No secrets are sent to the browser, logged, or committed.
- Tenant data is isolated by organisation; every privileged read/write is audited.
- Read-only mode is default; control actions are disabled absent a reviewed adapter and approval policy.
- Failure of COR causes no customer-facing product outage.
