-- Register the six canonical public CALIBREX products in CORE.
-- Preserve the existing Render service records for infrastructure visibility and history.
INSERT OR IGNORE INTO app_registry
(slug,name,url,provider,repository,criticality,enabled,created_at,health_check_path,deployment_status)
VALUES
('calibrex-intelligence','Calibrex Intelligence','https://app.calibrex.org','External HTTPS',NULL,'critical',1,'2026-12-18T00:00:00Z','/','active'),
('calibrex-nrcs','Calibrex NRCS','https://nrcs.calibrex.org','External HTTPS',NULL,'critical',1,'2026-12-18T00:00:00Z','/','active'),
('calibrex-onair','Calibrex OnAir','https://onair.calibrex.org','External HTTPS',NULL,'high',1,'2026-12-18T00:00:00Z','/','active'),
('calibrex-academy','Calibrex Academy','https://calibrex.org/academy/','External HTTPS',NULL,'high',1,'2026-12-18T00:00:00Z','/academy/','active'),
('calibrexhr','CalibrexHR','https://hrms.calibrex.org','External HTTPS',NULL,'high',1,'2026-12-18T00:00:00Z','/','active'),
('calibrex-career','Calibrex Career','https://calibrex.org/career/','External HTTPS',NULL,'high',1,'2026-12-18T00:00:00Z','/career/','active');
