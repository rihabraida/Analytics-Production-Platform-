-- Seed sample production + quality data for analytics visualisation.
-- Covers 2026-05-02 → 2026-05-16. Skips conflicting times on 2026-05-09.
-- Idempotent: deletes rows for that window before re-inserting.

BEGIN;

DELETE FROM stock_entries   WHERE reading_date BETWEEN '2026-05-02' AND '2026-05-16';
DELETE FROM quality_entries WHERE reading_date BETWEEN '2026-05-02' AND '2026-05-16';

-- ── stock_entries ────────────────────────────────────────────────────
-- 4 readings per day (07:00, 13:00, 19:00, 23:00). Totalizer resets at start of day,
-- climbing through the day per equipment. Product types vary per day.
INSERT INTO stock_entries (reading_date, reading_time, readings, created_by, created_at, updated_at)
VALUES
-- 2026-05-02  TBT/TBH/MIX
('2026-05-02','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBH","totalizer":"0"},  "RL2":{"type":"MIX","totalizer":"0"}}'::jsonb,2,NOW(),NOW()),
('2026-05-02','13:00','{"ST110":{"type":"TBT","totalizer":"68"}, "SL130":{"type":"TBH","totalizer":"54"}, "RL2":{"type":"MIX","totalizer":"48"}}'::jsonb,2,NOW(),NOW()),
('2026-05-02','19:00','{"ST110":{"type":"TBT","totalizer":"142"},"SL130":{"type":"TBH","totalizer":"118"},"RL2":{"type":"MIX","totalizer":"108"}}'::jsonb,2,NOW(),NOW()),
('2026-05-02','23:00','{"ST110":{"type":"TBT","totalizer":"196"},"SL130":{"type":"TBH","totalizer":"168"},"RL2":{"type":"MIX","totalizer":"152"}}'::jsonb,2,NOW(),NOW()),
-- 2026-05-03  TBT/TBH/TBS
('2026-05-03','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBH","totalizer":"0"},  "RL2":{"type":"TBS","totalizer":"0"}}'::jsonb,2,NOW(),NOW()),
('2026-05-03','13:00','{"ST110":{"type":"TBT","totalizer":"62"}, "SL130":{"type":"TBH","totalizer":"58"}, "RL2":{"type":"TBS","totalizer":"42"}}'::jsonb,2,NOW(),NOW()),
('2026-05-03','19:00','{"ST110":{"type":"TBT","totalizer":"136"},"SL130":{"type":"TBH","totalizer":"124"},"RL2":{"type":"TBS","totalizer":"96"}}'::jsonb,2,NOW(),NOW()),
('2026-05-03','23:00','{"ST110":{"type":"TBT","totalizer":"188"},"SL130":{"type":"TBH","totalizer":"176"},"RL2":{"type":"TBS","totalizer":"138"}}'::jsonb,2,NOW(),NOW()),
-- 2026-05-04  TBH/TBT/MIX
('2026-05-04','07:00','{"ST110":{"type":"TBH","totalizer":"0"},  "SL130":{"type":"TBT","totalizer":"0"},  "RL2":{"type":"MIX","totalizer":"0"}}'::jsonb,2,NOW(),NOW()),
('2026-05-04','13:00','{"ST110":{"type":"TBH","totalizer":"58"}, "SL130":{"type":"TBT","totalizer":"66"}, "RL2":{"type":"MIX","totalizer":"50"}}'::jsonb,2,NOW(),NOW()),
('2026-05-04','19:00','{"ST110":{"type":"TBH","totalizer":"126"},"SL130":{"type":"TBT","totalizer":"138"},"RL2":{"type":"MIX","totalizer":"112"}}'::jsonb,2,NOW(),NOW()),
('2026-05-04','23:00','{"ST110":{"type":"TBH","totalizer":"172"},"SL130":{"type":"TBT","totalizer":"194"},"RL2":{"type":"MIX","totalizer":"156"}}'::jsonb,2,NOW(),NOW()),
-- 2026-05-05  TBS/TBH/TBT
('2026-05-05','07:00','{"ST110":{"type":"TBS","totalizer":"0"},  "SL130":{"type":"TBH","totalizer":"0"},  "RL2":{"type":"TBT","totalizer":"0"}}'::jsonb,2,NOW(),NOW()),
('2026-05-05','13:00','{"ST110":{"type":"TBS","totalizer":"54"}, "SL130":{"type":"TBH","totalizer":"60"}, "RL2":{"type":"TBT","totalizer":"46"}}'::jsonb,2,NOW(),NOW()),
('2026-05-05','19:00','{"ST110":{"type":"TBS","totalizer":"116"},"SL130":{"type":"TBH","totalizer":"128"},"RL2":{"type":"TBT","totalizer":"104"}}'::jsonb,2,NOW(),NOW()),
('2026-05-05','23:00','{"ST110":{"type":"TBS","totalizer":"162"},"SL130":{"type":"TBH","totalizer":"182"},"RL2":{"type":"TBT","totalizer":"148"}}'::jsonb,2,NOW(),NOW()),
-- 2026-05-06  TBT/TBT/MIX  (high day)
('2026-05-06','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBT","totalizer":"0"},  "RL2":{"type":"MIX","totalizer":"0"}}'::jsonb,2,NOW(),NOW()),
('2026-05-06','13:00','{"ST110":{"type":"TBT","totalizer":"78"}, "SL130":{"type":"TBT","totalizer":"72"}, "RL2":{"type":"MIX","totalizer":"60"}}'::jsonb,2,NOW(),NOW()),
('2026-05-06','19:00','{"ST110":{"type":"TBT","totalizer":"158"},"SL130":{"type":"TBT","totalizer":"148"},"RL2":{"type":"MIX","totalizer":"124"}}'::jsonb,2,NOW(),NOW()),
('2026-05-06','23:00','{"ST110":{"type":"TBT","totalizer":"218"},"SL130":{"type":"TBT","totalizer":"206"},"RL2":{"type":"MIX","totalizer":"172"}}'::jsonb,2,NOW(),NOW()),
-- 2026-05-07  TBH/TBH/TBS  (low day)
('2026-05-07','07:00','{"ST110":{"type":"TBH","totalizer":"0"},  "SL130":{"type":"TBH","totalizer":"0"},  "RL2":{"type":"TBS","totalizer":"0"}}'::jsonb,3,NOW(),NOW()),
('2026-05-07','13:00','{"ST110":{"type":"TBH","totalizer":"48"}, "SL130":{"type":"TBH","totalizer":"42"}, "RL2":{"type":"TBS","totalizer":"36"}}'::jsonb,3,NOW(),NOW()),
('2026-05-07','19:00','{"ST110":{"type":"TBH","totalizer":"104"},"SL130":{"type":"TBH","totalizer":"94"}, "RL2":{"type":"TBS","totalizer":"82"}}'::jsonb,3,NOW(),NOW()),
('2026-05-07','23:00','{"ST110":{"type":"TBH","totalizer":"144"},"SL130":{"type":"TBH","totalizer":"132"},"RL2":{"type":"TBS","totalizer":"118"}}'::jsonb,3,NOW(),NOW()),
-- 2026-05-08  TBT/TBS/MIX
('2026-05-08','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBS","totalizer":"0"},  "RL2":{"type":"MIX","totalizer":"0"}}'::jsonb,3,NOW(),NOW()),
('2026-05-08','13:00','{"ST110":{"type":"TBT","totalizer":"66"}, "SL130":{"type":"TBS","totalizer":"56"}, "RL2":{"type":"MIX","totalizer":"50"}}'::jsonb,3,NOW(),NOW()),
('2026-05-08','19:00','{"ST110":{"type":"TBT","totalizer":"140"},"SL130":{"type":"TBS","totalizer":"122"},"RL2":{"type":"MIX","totalizer":"112"}}'::jsonb,3,NOW(),NOW()),
('2026-05-08','23:00','{"ST110":{"type":"TBT","totalizer":"194"},"SL130":{"type":"TBS","totalizer":"172"},"RL2":{"type":"MIX","totalizer":"160"}}'::jsonb,3,NOW(),NOW()),
-- 2026-05-09 (existing rows at 16:26 and 18:26 — add new times that don't conflict)
('2026-05-09','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBH","totalizer":"0"},  "RL2":{"type":"TBS","totalizer":"0"}}'::jsonb,3,NOW(),NOW()),
('2026-05-09','13:00','{"ST110":{"type":"TBT","totalizer":"60"}, "SL130":{"type":"TBH","totalizer":"56"}, "RL2":{"type":"TBS","totalizer":"44"}}'::jsonb,3,NOW(),NOW()),
('2026-05-09','19:00','{"ST110":{"type":"TBT","totalizer":"128"},"SL130":{"type":"TBH","totalizer":"122"},"RL2":{"type":"TBS","totalizer":"100"}}'::jsonb,3,NOW(),NOW()),
('2026-05-09','23:00','{"ST110":{"type":"TBT","totalizer":"180"},"SL130":{"type":"TBH","totalizer":"170"},"RL2":{"type":"TBS","totalizer":"142"}}'::jsonb,3,NOW(),NOW()),
-- 2026-05-10  TBH/TBT/MIX
('2026-05-10','07:00','{"ST110":{"type":"TBH","totalizer":"0"},  "SL130":{"type":"TBT","totalizer":"0"},  "RL2":{"type":"MIX","totalizer":"0"}}'::jsonb,3,NOW(),NOW()),
('2026-05-10','13:00','{"ST110":{"type":"TBH","totalizer":"54"}, "SL130":{"type":"TBT","totalizer":"68"}, "RL2":{"type":"MIX","totalizer":"54"}}'::jsonb,3,NOW(),NOW()),
('2026-05-10','19:00','{"ST110":{"type":"TBH","totalizer":"118"},"SL130":{"type":"TBT","totalizer":"144"},"RL2":{"type":"MIX","totalizer":"118"}}'::jsonb,3,NOW(),NOW()),
('2026-05-10','23:00','{"ST110":{"type":"TBH","totalizer":"166"},"SL130":{"type":"TBT","totalizer":"202"},"RL2":{"type":"MIX","totalizer":"166"}}'::jsonb,3,NOW(),NOW()),
-- 2026-05-11  TBT/TBT/TBS
('2026-05-11','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBT","totalizer":"0"},  "RL2":{"type":"TBS","totalizer":"0"}}'::jsonb,4,NOW(),NOW()),
('2026-05-11','13:00','{"ST110":{"type":"TBT","totalizer":"72"}, "SL130":{"type":"TBT","totalizer":"66"}, "RL2":{"type":"TBS","totalizer":"50"}}'::jsonb,4,NOW(),NOW()),
('2026-05-11','19:00','{"ST110":{"type":"TBT","totalizer":"148"},"SL130":{"type":"TBT","totalizer":"138"},"RL2":{"type":"TBS","totalizer":"112"}}'::jsonb,4,NOW(),NOW()),
('2026-05-11','23:00','{"ST110":{"type":"TBT","totalizer":"206"},"SL130":{"type":"TBT","totalizer":"192"},"RL2":{"type":"TBS","totalizer":"160"}}'::jsonb,4,NOW(),NOW()),
-- 2026-05-12  TBH/TBH/MIX
('2026-05-12','07:00','{"ST110":{"type":"TBH","totalizer":"0"},  "SL130":{"type":"TBH","totalizer":"0"},  "RL2":{"type":"MIX","totalizer":"0"}}'::jsonb,4,NOW(),NOW()),
('2026-05-12','13:00','{"ST110":{"type":"TBH","totalizer":"60"}, "SL130":{"type":"TBH","totalizer":"58"}, "RL2":{"type":"MIX","totalizer":"46"}}'::jsonb,4,NOW(),NOW()),
('2026-05-12','19:00','{"ST110":{"type":"TBH","totalizer":"128"},"SL130":{"type":"TBH","totalizer":"122"},"RL2":{"type":"MIX","totalizer":"104"}}'::jsonb,4,NOW(),NOW()),
('2026-05-12','23:00','{"ST110":{"type":"TBH","totalizer":"180"},"SL130":{"type":"TBH","totalizer":"170"},"RL2":{"type":"MIX","totalizer":"146"}}'::jsonb,4,NOW(),NOW()),
-- 2026-05-13  TBT/TBS/TBT
('2026-05-13','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBS","totalizer":"0"},  "RL2":{"type":"TBT","totalizer":"0"}}'::jsonb,4,NOW(),NOW()),
('2026-05-13','13:00','{"ST110":{"type":"TBT","totalizer":"70"}, "SL130":{"type":"TBS","totalizer":"54"}, "RL2":{"type":"TBT","totalizer":"58"}}'::jsonb,4,NOW(),NOW()),
('2026-05-13','19:00','{"ST110":{"type":"TBT","totalizer":"152"},"SL130":{"type":"TBS","totalizer":"118"},"RL2":{"type":"TBT","totalizer":"126"}}'::jsonb,4,NOW(),NOW()),
('2026-05-13','23:00','{"ST110":{"type":"TBT","totalizer":"212"},"SL130":{"type":"TBS","totalizer":"166"},"RL2":{"type":"TBT","totalizer":"178"}}'::jsonb,4,NOW(),NOW()),
-- 2026-05-14  TBH/TBT/MIX
('2026-05-14','07:00','{"ST110":{"type":"TBH","totalizer":"0"},  "SL130":{"type":"TBT","totalizer":"0"},  "RL2":{"type":"MIX","totalizer":"0"}}'::jsonb,4,NOW(),NOW()),
('2026-05-14','13:00','{"ST110":{"type":"TBH","totalizer":"56"}, "SL130":{"type":"TBT","totalizer":"68"}, "RL2":{"type":"MIX","totalizer":"50"}}'::jsonb,4,NOW(),NOW()),
('2026-05-14','19:00','{"ST110":{"type":"TBH","totalizer":"122"},"SL130":{"type":"TBT","totalizer":"144"},"RL2":{"type":"MIX","totalizer":"114"}}'::jsonb,4,NOW(),NOW()),
('2026-05-14','23:00','{"ST110":{"type":"TBH","totalizer":"170"},"SL130":{"type":"TBT","totalizer":"200"},"RL2":{"type":"MIX","totalizer":"160"}}'::jsonb,4,NOW(),NOW()),
-- 2026-05-15  TBT/TBH/TBS  (strong day)
('2026-05-15','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBH","totalizer":"0"},  "RL2":{"type":"TBS","totalizer":"0"}}'::jsonb,4,NOW(),NOW()),
('2026-05-15','13:00','{"ST110":{"type":"TBT","totalizer":"76"}, "SL130":{"type":"TBH","totalizer":"64"}, "RL2":{"type":"TBS","totalizer":"56"}}'::jsonb,4,NOW(),NOW()),
('2026-05-15','19:00','{"ST110":{"type":"TBT","totalizer":"158"},"SL130":{"type":"TBH","totalizer":"136"},"RL2":{"type":"TBS","totalizer":"122"}}'::jsonb,4,NOW(),NOW()),
('2026-05-15','23:00','{"ST110":{"type":"TBT","totalizer":"222"},"SL130":{"type":"TBH","totalizer":"192"},"RL2":{"type":"TBS","totalizer":"172"}}'::jsonb,4,NOW(),NOW()),
-- 2026-05-16  (today; partial)
('2026-05-16','07:00','{"ST110":{"type":"TBT","totalizer":"0"},  "SL130":{"type":"TBH","totalizer":"0"},  "RL2":{"type":"MIX","totalizer":"0"}}'::jsonb,4,NOW(),NOW()),
('2026-05-16','13:00','{"ST110":{"type":"TBT","totalizer":"64"}, "SL130":{"type":"TBH","totalizer":"58"}, "RL2":{"type":"MIX","totalizer":"48"}}'::jsonb,4,NOW(),NOW());

-- ── quality_entries ──────────────────────────────────────────────────
-- One sample per day. rawFeed BPL ~21-24, finalProduct BPL ~32-37, expected ~35.
-- Other elements: CO2 5-7%, SiO2 4-7%, MgO 0.9-1.3%, Cd 30-55 ppm, H2O 11-14%.
INSERT INTO quality_entries (reading_date, raw_feed, final_product, expected_final, gain_bpl, notes, created_by, created_at, updated_at)
VALUES
('2026-05-02','{"bpl":"22.4","co2":"6.8","sio2":"5.9","mgo":"1.18","cd":"42","h2o":"13.1"}'::jsonb,'{"bpl":"33.6","co2":"5.8","sio2":"4.7","mgo":"1.02","cd":"38","h2o":"12.0"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.20','Stable shift', 2, NOW(), NOW()),
('2026-05-03','{"bpl":"21.8","co2":"7.0","sio2":"6.2","mgo":"1.22","cd":"45","h2o":"13.4"}'::jsonb,'{"bpl":"32.4","co2":"5.9","sio2":"4.9","mgo":"1.05","cd":"40","h2o":"12.4"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'10.60','SiO2 above target', 2, NOW(), NOW()),
('2026-05-04','{"bpl":"22.9","co2":"6.6","sio2":"5.7","mgo":"1.14","cd":"40","h2o":"12.8"}'::jsonb,'{"bpl":"34.2","co2":"5.6","sio2":"4.5","mgo":"0.98","cd":"36","h2o":"11.8"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.30','Good run', 2, NOW(), NOW()),
('2026-05-05','{"bpl":"23.4","co2":"6.4","sio2":"5.5","mgo":"1.10","cd":"38","h2o":"12.6"}'::jsonb,'{"bpl":"35.1","co2":"5.4","sio2":"4.3","mgo":"0.95","cd":"34","h2o":"11.6"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.70','On spec', 2, NOW(), NOW()),
('2026-05-06','{"bpl":"23.8","co2":"6.2","sio2":"5.2","mgo":"1.08","cd":"36","h2o":"12.3"}'::jsonb,'{"bpl":"36.0","co2":"5.3","sio2":"4.2","mgo":"0.92","cd":"32","h2o":"11.4"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'12.20','Best of week', 2, NOW(), NOW()),
('2026-05-07','{"bpl":"21.2","co2":"7.2","sio2":"6.5","mgo":"1.28","cd":"50","h2o":"13.6"}'::jsonb,'{"bpl":"31.4","co2":"6.2","sio2":"5.2","mgo":"1.10","cd":"44","h2o":"12.6"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'10.20','Off-spec Cd', 3, NOW(), NOW()),
('2026-05-08','{"bpl":"22.6","co2":"6.7","sio2":"5.8","mgo":"1.16","cd":"42","h2o":"12.9"}'::jsonb,'{"bpl":"33.8","co2":"5.7","sio2":"4.6","mgo":"1.00","cd":"37","h2o":"11.9"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.20','Recovering', 3, NOW(), NOW()),
('2026-05-09','{"bpl":"22.1","co2":"6.9","sio2":"6.0","mgo":"1.20","cd":"44","h2o":"13.2"}'::jsonb,'{"bpl":"32.8","co2":"5.9","sio2":"4.8","mgo":"1.04","cd":"39","h2o":"12.2"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'10.70','', 3, NOW(), NOW()),
('2026-05-10','{"bpl":"23.0","co2":"6.5","sio2":"5.6","mgo":"1.12","cd":"39","h2o":"12.7"}'::jsonb,'{"bpl":"34.6","co2":"5.5","sio2":"4.4","mgo":"0.96","cd":"35","h2o":"11.7"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.60','Solid', 3, NOW(), NOW()),
('2026-05-11','{"bpl":"23.5","co2":"6.3","sio2":"5.3","mgo":"1.08","cd":"36","h2o":"12.4"}'::jsonb,'{"bpl":"35.4","co2":"5.4","sio2":"4.3","mgo":"0.94","cd":"33","h2o":"11.5"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.90','Above target BPL', 4, NOW(), NOW()),
('2026-05-12','{"bpl":"22.0","co2":"7.0","sio2":"6.1","mgo":"1.22","cd":"46","h2o":"13.3"}'::jsonb,'{"bpl":"32.6","co2":"5.9","sio2":"4.9","mgo":"1.06","cd":"40","h2o":"12.3"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'10.60','', 4, NOW(), NOW()),
('2026-05-13','{"bpl":"23.2","co2":"6.4","sio2":"5.5","mgo":"1.10","cd":"38","h2o":"12.5"}'::jsonb,'{"bpl":"34.9","co2":"5.4","sio2":"4.3","mgo":"0.95","cd":"34","h2o":"11.6"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.70','', 4, NOW(), NOW()),
('2026-05-14','{"bpl":"22.7","co2":"6.6","sio2":"5.7","mgo":"1.14","cd":"41","h2o":"12.8"}'::jsonb,'{"bpl":"33.9","co2":"5.6","sio2":"4.6","mgo":"1.00","cd":"37","h2o":"11.9"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.20','', 4, NOW(), NOW()),
('2026-05-15','{"bpl":"23.6","co2":"6.2","sio2":"5.3","mgo":"1.06","cd":"35","h2o":"12.2"}'::jsonb,'{"bpl":"35.7","co2":"5.3","sio2":"4.2","mgo":"0.92","cd":"32","h2o":"11.4"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'12.10','Excellent', 4, NOW(), NOW()),
('2026-05-16','{"bpl":"23.0","co2":"6.5","sio2":"5.5","mgo":"1.12","cd":"39","h2o":"12.6"}'::jsonb,'{"bpl":"34.4","co2":"5.5","sio2":"4.4","mgo":"0.97","cd":"35","h2o":"11.8"}'::jsonb,'{"bpl":"35.0","co2":"5.5","sio2":"4.5","mgo":"1.00","cd":"35","h2o":"12.0"}'::jsonb,'11.40','', 4, NOW(), NOW());

COMMIT;
