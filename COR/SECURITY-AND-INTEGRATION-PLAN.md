# COR Security and Integration Plan

## Trust boundaries

1. Browser to COR Worker: authenticated session only; all authorization on the server.
2. COR Worker to COR D1/R2/Queues: dedicated resources, separate from product environments.
3. COR Worker to provider APIs: outbound-only, scoped tokens, allowlisted hosts, strict timeouts and response validation.
4. Product to COR (optional future telemetry): signed HTTPS ingestion endpoint, replay protection, schema validation and per-product credentials. This is not required for external synthetic monitoring.
5. COR administrators: owner identity allowlist; no ordinary customer login path.

## Authentication / authorization controls

- Use a proven identity provider (Cloudflare Access / OIDC) where possible, with app-level owner allowlist and mandatory TOTP step-up for sensitive operations.
- If local credentials are required: Argon2id password hashing, TOTP RFC 6238 implementation from a vetted library, secure session cookies, CSRF tokens, rate limiting, generic login errors, breached-password checks, and recovery codes stored as hashes.
- Do not permit self-registration. Bootstrap the initial owner through a one-time deployment secret or Access identity allowlist; remove bootstrap capability immediately.
- Roles: Owner, Security Auditor (read-only), Operations Admin (future limited scope). Owner role should not be assignable from the public UI.
- Sensitive operations require fresh re-authentication, explicit resource scope, typed confirmation and audit record.
- Use per-connector secrets, never a shared super-token. Rotate and revoke credentials independently.

## Provider integration checklist

### Cloudflare
Read-only scope should cover only the necessary account, zone, Worker/deployment, analytics, DNS/TLS and security event metadata. Verify exact API token permissions in the Cloudflare account before connecting. Avoid account-wide edit permissions. Track account usage, Worker requests/errors/duration and plan limits only where APIs expose them.

### Uptime and performance
Use independent synthetic probes from at least two regions for important public endpoints. Record DNS, TLS, TTFB, total response time, status code and probe region. Define availability windows and maintenance suppression. Do not interpret a single failed probe as a confirmed outage; correlate and retry.

### AI providers
Use provider-specific usage/billing APIs and per-project identifiers. Collect request/token usage, model, limit headers, errors and available billing totals. If a provider does not expose usage or quota, label it unavailable and allow manual invoice import. Never infer actual cost from token volume without a dated pricing table and clear estimate label.

### GitHub / build / deploy
Read repository metadata, workflow status, release and commit identity via least-privilege access. Do not install a bot with write permissions solely for monitoring. Deployment provider adapters should read deployment state, logs metadata and rollback availability; do not trigger deploys in the initial release.

### Render / other hosting
Use read-only API keys and only enumerate services explicitly registered to COR. Never assume that a Git repository maps to production.

### Customer and billing data
Start with a COR-owned customer/organisation registry. Integrate billing/customer sources only through explicitly approved provider APIs. Keep personal data minimal and tenant-scoped. Mask email addresses in broad fleet views; full details require a deliberate authorised view.

## Data model (initial)

- apps(id, slug, display_name, category, production_url, hosting_provider, repository_url, environment, criticality, owner_team, enabled, created_at)
- integrations(id, provider, account_label, credential_ref, scopes_json, status, last_success_at, last_error_code, enabled)
- resources(id, app_id, provider_resource_id, resource_type, region, metadata_json)
- telemetry(id, resource_id, metric, value_num, value_text, unit, source, observed_at, received_at, status)
- organisations(id, name, external_ref, lifecycle_status, created_at)
- customers(id, organisation_id, display_name, primary_contact_ref, status)
- memberships(id, organisation_id, app_id, external_user_ref, role_label, status)
- deployments(id, app_id, environment, provider_deployment_id, version, status, started_at, finished_at)
- cost_entries(id, provider, app_id, organisation_id, category, amount, currency, period_start, period_end, source, is_estimate)
- incidents(id, severity, status, title, summary, started_at, resolved_at)
- incident_events(id, incident_id, event_type, detail_json, created_at)
- audit_events(id, actor_id, action, resource_type, resource_id, outcome, request_id, ip_hash, created_at)
- owner_accounts(id, email, password_hash, totp_secret_ciphertext, recovery_codes_hash, status)
- sessions(id, owner_id, session_hash, created_at, expires_at, last_seen_at, revoked_at)

Sensitive values such as credential references and TOTP secrets must use encryption at rest and separate secret management. Audit records should be append-only from application code and periodically exported to immutable storage.

## Cost model

Report three separate numbers: provider-reported invoice/billing total, provider usage-based estimate, and COR allocation estimate. Never blend them into a single unlabeled amount. Attribute shared infrastructure by a documented rule (requests, CPU/duration, storage, seats or fixed allocation) and show unallocated costs separately. Support currency and tax treatment; preserve source invoice references.

## Operational alerts

- Endpoint unreachable across configured independent probes.
- Latency percentile or error rate exceeds configured threshold for a sustained window.
- Provider quota/rate-limit nearing threshold.
- Cost budget forecast exceeds configured threshold.
- TLS certificate approaching expiry, DNS mismatch, unexpected Worker route or deployment drift.
- Dependency/security advisory affecting a registered product.
- Integration token expired, scopes changed, data stale or connector rate-limited.
- Unusual owner sign-in, repeated failures, new device/session or privilege change.

Each alert has severity, evidence, first/last observed time, affected apps/tenants, recommended next action, and acknowledgement/owner.

## Rollout gates

Before production deployment:
- Threat model and architecture review.
- Separate Cloudflare Worker, D1 and secrets; separate COR subdomain.
- Test that COR outage cannot affect product applications.
- Test auth, TOTP, session revocation, CSRF, origin validation, rate limits and recovery.
- Verify each provider scope with a read-only test account/token.
- Verify data freshness and error paths; no synthetic values in production.
- Tenant isolation and audit-event tests.
- Backup restore test and documented incident runbook.
- Human review before enabling any write-capable integration.

This file is a design contract, not proof that the above controls or integrations have already been deployed.
