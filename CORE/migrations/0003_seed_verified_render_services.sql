ALTER TABLE app_registry ADD COLUMN external_service_id TEXT;
ALTER TABLE app_registry ADD COLUMN deployment_type TEXT;
ALTER TABLE app_registry ADD COLUMN deployment_plan TEXT;
ALTER TABLE app_registry ADD COLUMN deployment_region TEXT;
ALTER TABLE app_registry ADD COLUMN health_check_path TEXT;
ALTER TABLE app_registry ADD COLUMN deployment_status TEXT;
ALTER TABLE app_registry ADD COLUMN deployment_branch TEXT;

INSERT OR IGNORE INTO app_registry(slug,name,url,provider,repository,criticality,enabled,created_at,external_service_id,deployment_type,deployment_plan,deployment_region,health_check_path,deployment_status,deployment_branch)
VALUES
('calibrex-osint-studio','Calibrex OSINT Studio','https://calibrex-osint-studio.onrender.com','Render','https://github.com/ilmazsyed/CALIBREX-OSINT_SUITE','critical',1,'2026-12-18T00:00:00Z','srv-dat4akvpn0mc73argjdg','web_service','starter','oregon','/api/health','active','main'),
('calibrex-osint-staging','Calibrex OSINT Staging','https://calibrex-osint-staging.onrender.com','Render','https://github.com/ilmazsyed/CALIBREX-OSINT_SUITE','high',1,'2026-12-18T00:00:00Z','srv-dbu7ujgu01pc73dad0m0','web_service','0.5c-512mb','oregon','/api/health','active','hardening/enterprise-readiness'),
('calibrex-nrcs-newsroom','Calibrex NRCS Newsroom','https://rashtrix-nrcs-newsroom.onrender.com','Render','https://github.com/ilmazsyed/rashtrix-nrcs-commandcentre','high',1,'2026-12-18T00:00:00Z','srv-da90kdp42hec73ebl25g','web_service','0.5c-512mb','oregon',NULL,'active','main'),
('rashtrix-nrcs-commandcentre','NRCS Command Centre','https://rashtrix-nrcs-commandcentre.onrender.com','Render','https://github.com/ilmazsyed/rashtrix-nrcs','medium',1,'2026-12-18T00:00:00Z','srv-da90ap942hec73ear5q0','web_service','free','oregon',NULL,'suspended','main'),
('calibrex-newsroom-studio-pro','Calibrex Newsroom Studio Pro','https://calibrex-newsroom-studio-pro.onrender.com','Render','https://github.com/ilmazsyed/CALIBREX-NEWSROOM-STUDIO-','medium',1,'2026-12-18T00:00:00Z','srv-d4udviili9vc73d3lqj0','web_service','free','oregon',NULL,'suspended','main'),
('calibrex-newsroom-studio-ai','Calibrex Newsroom Studio AI','https://calibrex-newsroom-studio-ai.onrender.com','Render','https://github.com/ilmazsyed/CALIBREX-NEWSROOM-STUDIO-','medium',1,'2026-12-18T00:00:00Z','srv-d4udg0mmcj7s73d2k03g','static_site','starter',NULL,NULL,'suspended','main'),
('calibrex-newsroom-studio','Calibrex Newsroom Studio','https://calibrex-newsroom-studio.onrender.com','Render','https://github.com/ilmazsyed/CALIBREX-NEWSROOM-STUDIO-','medium',1,'2026-12-18T00:00:00Z','srv-d4uddaili9vc73d3c38g','static_site','starter',NULL,NULL,'active','main');
