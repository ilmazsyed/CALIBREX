# COR Delivery Roadmap

## Release 0 — Design contract (created)
- Standalone COR architecture and isolation rules.
- Security, authentication and integration plan.
- Candidate product registry clearly marked unverified.
- No existing product repositories or deployments modified.

## Release 1 — Secure owner shell
- Dedicated Cloudflare Worker project and UI.
- Cloudflare Access / OIDC perimeter plus owner allowlist and TOTP step-up.
- D1 schema and migration framework owned only by COR.
- Audit log, app registry, integration catalog and status freshness.
- No provider write scopes.

## Release 2 — Read-only operations visibility
- Cloudflare account/zone/Worker usage and deployment signals where API supports them.
- Synthetic probes, uptime history, DNS/TLS and latency.
- GitHub build/release status and hosting provider deployment metadata.
- AI usage/limits and provider billing sources where exposed.
- Cost ledger with estimates separated from invoiced totals.

## Release 3 — Customers and organisations
- COR-owned organisation and customer registry.
- Product-specific membership adapters only where documented APIs exist.
- Seat/subscription entitlements and lifecycle status.
- Tenant isolation, privacy controls and access reviews.

## Release 4 — Security and incident operations
- Security events, posture findings, dependency alerts and access anomaly monitoring.
- Incident timeline, runbooks, notifications, SLOs and postmortems.
- Backup/restore evidence for COR.

## Release 5 — Controlled operational actions
- Individually scoped actions with supported provider/product APIs.
- Dry-run, blast-radius preview, explicit owner confirmation, optional second approver.
- Immutable audit, outcome verification and rollback path.
- Destructive and broad fleet actions remain prohibited by default.

## Release gates

A release is not "complete" merely because UI screens exist. Each feature must have a working integration, documented permission scope, tests, error/freshness states, audit behaviour, and an operational runbook. Unknown/unavailable telemetry must never display as healthy or zero.
