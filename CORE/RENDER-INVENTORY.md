# Render inventory imported into CORE

Read-only discovery from the connected Render workspace on 2026-12-18. No Render configuration, service, deployment, environment variable or database was changed.

Workspace: My Workspace (`tea-d4udb2mr433s73di0plg`).

## Active services
- Calibrex OSINT Studio — `srv-dat4akvpn0mc73argjdg` — https://calibrex-osint-studio.onrender.com — repo `ilmazsyed/CALIBREX-OSINT_SUITE` — branch `main` — health path `/api/health`.
- Calibrex OSINT Staging — `srv-dbu7ujgu01pc73dad0m0` — https://calibrex-osint-staging.onrender.com — repo `ilmazsyed/CALIBREX-OSINT_SUITE` — branch `hardening/enterprise-readiness` — health path `/api/health`.
- Calibrex NRCS Newsroom — `srv-da90kdp42hec73ebl25g` — https://rashtrix-nrcs-newsroom.onrender.com — repo `ilmazsyed/rashtrix-nrcs-commandcentre`.
- Calibrex Newsroom Studio — `srv-d4uddaili9vc73d3c38g` — https://calibrex-newsroom-studio.onrender.com — repo `ilmazsyed/CALIBREX-NEWSROOM-STUDIO-`.

## Suspended services (excluded from scheduled probes)
- NRCS Command Centre — `srv-da90ap942hec73ear5q0` — https://rashtrix-nrcs-commandcentre.onrender.com — reported suspended in Render.
- Calibrex Newsroom Studio Pro — `srv-d4udviili9vc73d3lqj0` — https://calibrex-newsroom-studio-pro.onrender.com — reported suspended in Render.
- Calibrex Newsroom Studio AI — `srv-d4udg0mmcj7s73d2k03g` — https://calibrex-newsroom-studio-ai.onrender.com — reported suspended in Render.

## Notes
- Status is a snapshot at discovery time; CORE must refresh it through the Render connector when configured.
- Suspended services remain in the inventory for visibility but are excluded from external uptime probes to avoid false incidents.
- The active NRCS Newsroom service and the suspended NRCS Command Centre are separate Render service IDs and separate URLs; do not assume they are the same deployment.
- No environment values, secrets, private logs, or customer data were read.

## Latest deployment snapshots
The following latest deployment records were also read from Render. These are historical snapshots, not live state; the CORE Render API connector must refresh them after deployment.

| Service | Latest deployment result | Finished |
|---|---|---|
| Calibrex OSINT Studio | live | 2026-12-17 14:48 UTC |
| Calibrex OSINT Staging | live | 2026-12-01 05:40 UTC |
| Calibrex NRCS Newsroom | live | 2026-12-17 14:37 UTC |
| Calibrex Newsroom Studio | build_failed | 2026-12-01 05:39 UTC |
| NRCS Command Centre | build_failed | 2026-08-28 22:13 UTC |
| Calibrex Newsroom Studio Pro | update_failed | 2025-12-13 03:39 UTC |
| Calibrex Newsroom Studio AI | build_failed | 2026-09-05 13:01 UTC |

