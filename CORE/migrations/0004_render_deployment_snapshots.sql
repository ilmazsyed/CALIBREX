ALTER TABLE app_registry ADD COLUMN last_deploy_status TEXT;
ALTER TABLE app_registry ADD COLUMN last_deploy_at TEXT;
ALTER TABLE app_registry ADD COLUMN last_deploy_id TEXT;

UPDATE app_registry SET last_deploy_status='live',last_deploy_at='2026-12-17T14:48:19.866564Z',last_deploy_id='dep-dchvbv7f3r2c73bb3ogg' WHERE slug='calibrex-osint-studio';
UPDATE app_registry SET last_deploy_status='live',last_deploy_at='2026-12-01T05:40:01.556786Z',last_deploy_id='dep-dc75r1utlv9c73f3ggt0' WHERE slug='calibrex-osint-staging';
UPDATE app_registry SET last_deploy_status='live',last_deploy_at='2026-12-17T14:37:58.645918Z',last_deploy_id='dep-dchv77flk1mc7394kn90' WHERE slug='calibrex-nrcs-newsroom';
UPDATE app_registry SET last_deploy_status='build_failed',last_deploy_at='2026-12-01T05:39:44.872095Z',last_deploy_id='dep-dc75r1mtlv9c73f3ggl0' WHERE slug='calibrex-newsroom-studio';
UPDATE app_registry SET last_deploy_status='build_failed',last_deploy_at='2026-08-28T22:13:43.566974Z',last_deploy_id='dep-da90g32jnfac73ca0fbg' WHERE slug='rashtrix-nrcs-commandcentre';
UPDATE app_registry SET last_deploy_status='update_failed',last_deploy_at='2025-12-13T03:39:49.086405Z',last_deploy_id='dep-d4udvj2li9vc73d3lqu0' WHERE slug='calibrex-newsroom-studio-pro';
UPDATE app_registry SET last_deploy_status='build_failed',last_deploy_at='2026-09-05T13:01:42.126351Z',last_deploy_id='dep-dae150u7bikc73fn25q0' WHERE slug='calibrex-newsroom-studio-ai';
