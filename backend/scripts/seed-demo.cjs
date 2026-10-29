// Local demonstration data. Existing rows and passwords are preserved.
// First: node ../frontend/scripts/seed-flowsheet.mjs
// Then, from backend/: node scripts/seed-demo.cjs
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

const zone = 'Africa/Casablanca';
const now = new Date();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(now);
const dayMs = 86400000;
const dateOffset = (day, offset) => new Date(Date.parse(`${day}T12:00:00Z`) + offset * dayMs).toISOString().slice(0, 10);
function localAt(day, hour) {
  const utc = new Date(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
  const label = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' })
    .formatToParts(utc).find(p => p.type === 'timeZoneName').value;
  return new Date(`${day}T${String(hour).padStart(2, '0')}:00:00${label === 'GMT' ? 'Z' : label.slice(3)}`);
}
let state = 20261029;
function random() { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; }
const number = (min, max, decimals = 2) => (min + random() * (max - min)).toFixed(decimals);
const reasons = [
  ['BREAKDOWN', 'UNPLANNED_DOWNTIME', 'Maintenance', 'Drive bearing vibration; bearing replaced and alignment checked.'],
  ['PLANNED_MAINTENANCE', 'PLANNED_DOWNTIME', 'Maintenance', 'Scheduled inspection and lubrication completed.'],
  ['CHANGEOVER', 'UNPLANNED_DOWNTIME', 'Operations', 'Product grade changeover and circuit flush.'],
  ['QUALITY_ISSUE', 'UNPLANNED_DOWNTIME', 'Quality Lab', 'Concentrate below target; process settings adjusted after lab confirmation.'],
  ['WAITING_MATERIAL', 'IDLE', 'Operations', 'Upstream feed delivery delayed; material supply restored.'],
  ['WAITING_OPERATOR', 'IDLE', 'Operations', 'Operator handover and equipment isolation checks.'],
  ['NO_DEMAND', 'NO_DEMAND', 'Operations', 'Downstream storage full; reduced production demand.'],
  ['OTHER', 'UNPLANNED_DOWNTIME', 'Process Engineering', 'Density meter calibration and PLC signal verification.'],
];
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query("SET LOCAL TIME ZONE 'UTC'");
    await db.query("SELECT pg_advisory_xact_lock(hashtext('production-platform-demo-seed'))");
    const areas = (await db.query('SELECT * FROM areas ORDER BY id')).rows;
    const equipment = (await db.query('SELECT * FROM equipment ORDER BY id')).rows;
    const departments = (await db.query('SELECT * FROM departments ORDER BY id')).rows;
    const roles = (await db.query('SELECT * FROM roles')).rows;
    const admin = (await db.query('SELECT id FROM users WHERE email = $1', ['admin@ocp.ma'])).rows[0];
    if (!admin || !areas.length || !equipment.length || !departments.length) {
      throw new Error('Create the admin and run seed-flowsheet.mjs before this script.');
    }

    // Demo profiles have random passwords; the existing admin login is unchanged.
    const demoPassword = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
    for (const [first, last, role, site, zoneName] of [
      ['Demo', 'Manager', 'manager', 'Jorf Lasfar', 'Global'],
      ['Demo', 'Day Operator', 'operator', 'Jorf Lasfar', 'Flotation'],
      ['Demo', 'Night Operator', 'operator', 'Khouribga', 'Milling'],
      ['Demo', 'Process Engineer', 'manager', 'Safi', 'Global'],
    ]) {
      const email = `${last.toLowerCase().replaceAll(' ', '.')}@demo.example`;
      const roleId = roles.find(r => r.name === role)?.id;
      if (!roleId) throw new Error(`Missing role: ${role}`);
      await db.query(`INSERT INTO users (first_name,last_name,email,password,phone_number,role_id,primary_site,zone)
        VALUES ($1,$2,$3,$4,'',$5,$6,$7) ON CONFLICT (email) DO NOTHING`,
      [first, last, email, demoPassword, roleId, site, zoneName]);
    }
    const authors = (await db.query("SELECT id FROM users WHERE email LIKE '%@demo.example' ORDER BY id")).rows;

    for (let age = 89; age >= 0; age--) {
      const day = dateOffset(today, -age);
      const author = authors[age % authors.length].id;
      const dailyTons = [Number(number(150, 240)), Number(number(160, 250)), Number(number(140, 230))];
      const productTypes = ['TBT', 'TBS', 'TBH', 'MIX'];
      for (const [index, hour] of [7, 13, 19, 23].entries()) {
        const at = localAt(day, hour);
        if (at > now) continue;
        const time = `${String(hour).padStart(2, '0')}:00`;
        const readings = Object.fromEntries(['ST110', 'SL130', 'RL2'].map((key, k) => [key, {
          type: productTypes[(Math.floor(age / 3) + k) % productTypes.length],
          totalizer: (dailyTons[k] * [0, 0.36, 0.73, 1][index]).toFixed(1),
        }]));
        await db.query(`INSERT INTO stock_entries (reading_date,reading_time,readings,created_by,created_at,updated_at)
          SELECT $1::date,$2::varchar(5),$3::jsonb,$4::integer,$5::timestamp,$5::timestamp WHERE NOT EXISTS
          (SELECT 1 FROM stock_entries WHERE reading_date=$1 AND reading_time=$2)`,
        [day, time, JSON.stringify(readings), author, at]);
      }

      // Include today's partial production even before the next scheduled reading.
      if (age === 0) {
        const time = new Intl.DateTimeFormat('en-GB', {
          timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        }).format(now);
        const [hour, minute] = time.split(':').map(Number);
        if (hour >= 7) {
          const fraction = Math.min(1, Math.max(0, (hour + minute / 60 - 7) / 16));
          const readings = Object.fromEntries(['ST110', 'SL130', 'RL2'].map((key, k) => [key, {
            type: productTypes[k % productTypes.length], totalizer: (dailyTons[k] * fraction).toFixed(1),
          }]));
          await db.query(`INSERT INTO stock_entries (reading_date,reading_time,readings,created_by,created_at,updated_at)
            SELECT $1::date,$2::varchar(5),$3::jsonb,$4::integer,$5::timestamp,$5::timestamp
            WHERE NOT EXISTS (SELECT 1 FROM stock_entries WHERE reading_date=$1 AND reading_time=$2)`,
          [day, time, JSON.stringify(readings), author, now]);
        }
      }

      const raw = { bpl: number(49, 55), co2: number(6, 9), sio2: number(10, 15), mgo: number(1, 2), cd: number(15, 24), h2o: number(8, 12) };
      const final = { bpl: number(65, 71), co2: number(2, 4), sio2: number(3, 6), mgo: number(0.3, 0.8), cd: number(8, 14), h2o: number(3, 6) };
      const target = { bpl: '68', co2: '3', sio2: '4', mgo: '0.5', cd: '10', h2o: '4' };
      const recorded = new Date(Math.min(localAt(day, 11).getTime(), now.getTime()));
      await db.query(`INSERT INTO quality_entries
        (reading_date,raw_feed,final_product,expected_final,gain_bpl,notes,created_by,created_at,updated_at)
        VALUES ($1,$2::jsonb,$3::jsonb,$4::jsonb,$5,$6,$7,$8,$8) ON CONFLICT (reading_date) DO NOTHING`,
      [day, JSON.stringify(raw), JSON.stringify(final), JSON.stringify(target), (Number(final.bpl) - Number(raw.bpl)).toFixed(2),
        'Demo data: daily composite lab sample; monitor BPL against target.', author, recorded]);
      const dosages = Object.fromEntries(Object.entries({ amine: 120, acide: 400, ester: 120, floccuent: 20 })
        .map(([key, target]) => [key, { value: number(target * 0.85, target * 1.12), target: String(target) }]));
      await db.query(`INSERT INTO reagent_entries (reading_date,dosages,notes,created_by,created_at,updated_at)
        VALUES ($1,$2::jsonb,$3,$4,$5,$5) ON CONFLICT (reading_date) DO NOTHING`,
      [day, JSON.stringify(dosages), 'Demo data: reagent consumption adjusted to feed grade.', author, recorded]);

      for (const [index, area] of areas.entries()) {
        const assets = equipment.filter(e => e.area_id === area.id);
        if (!assets.length) continue;
        const asset = assets[(age + index) % assets.length];
        const [reason, usage, department, description] = reasons[(age + index) % reasons.length];
        // Today's completed events finish before now, so default live filters show them.
        const start = age === 0
          ? new Date(now.getTime() - (4 + index / 3) * 3600000)
          : localAt(day, 8 + index);
        const duration = reason === 'BREAKDOWN' ? 130 + random() * 90 : 25 + random() * 80;
        const end = new Date(start.getTime() + duration * 60000);
        const label = `Demo data: ${day} ${area.name} — ${description}`;
        await db.query(`INSERT INTO events
          (area_id,equipment_id,department_id,created_by,is_full_stop,reason,time_usage,"from","to",description,created_at,updated_at)
          SELECT $1::integer,$2::integer,$3::integer,$4::integer,$5::boolean,$6::downtime_reason,$7::time_usage,
          $8::timestamp,$9::timestamp,$10::varchar(1000),$8::timestamp,$9::timestamp
          WHERE NOT EXISTS (SELECT 1 FROM events WHERE description=$10)`,
        [area.id, asset.id, departments.find(d => d.name.toLowerCase() === department.toLowerCase())?.id ?? departments[0].id,
          author, reason === 'BREAKDOWN' || reason === 'PLANNED_MAINTENANCE', reason, usage, start, end, label]);

        for (const [period, hour] of [['DAY', 7], ['NIGHT', 19]]) {
          const startAt = localAt(day, hour);
          const endAt = new Date(startAt.getTime() + 12 * 3600000);
          if (endAt > now) continue;
          await db.query(`INSERT INTO shift_logs
            (shift_date,period,area_id,start_at,end_at,notes,instructions,created_by,created_at,updated_at)
            SELECT $1::date,$2::shift_period,$3::integer,$4::timestamp,$5::timestamp,
            $6::varchar(2000),$7::varchar(2000),$8::integer,$5::timestamp,$5::timestamp WHERE NOT EXISTS
            (SELECT 1 FROM shift_logs WHERE shift_date=$1 AND period=$2 AND area_id=$3)`,
          [day, period, area.id, startAt, endAt, `Demo data: ${area.name} ${period.toLowerCase()} shift. Feed stable; routine inspection completed.`,
            'Check pump vibration, confirm feed density and follow up pending maintenance.', author]);
        }
      }
    }

    for (const [index, area] of areas.slice(0, 3).entries()) {
      const asset = equipment.find(e => e.area_id === area.id);
      const label = `Demo data: active ${today} ${area.name} inspection`;
      await db.query(`INSERT INTO events
        (area_id,equipment_id,department_id,created_by,is_full_stop,reason,time_usage,"from",description,created_at,updated_at)
        SELECT $1::integer,$2::integer,$3::integer,$4::integer,$5::boolean,$6::downtime_reason,$7::time_usage,
        $8::timestamp,$9::varchar(1000),$8::timestamp,$8::timestamp
        WHERE NOT EXISTS (SELECT 1 FROM events WHERE description=$9)`,
      [area.id, asset.id, departments.find(d => d.name.toLowerCase() === 'maintenance').id, authors[index % authors.length].id,
        index === 0, index === 0 ? 'BREAKDOWN' : 'PLANNED_MAINTENANCE', index === 0 ? 'UNPLANNED_DOWNTIME' : 'PLANNED_DOWNTIME',
        new Date(now.getTime() - (35 + index * 15) * 60000), label]);
    }

    for (const days of [1, 7, 30, 90]) {
      const title = `Demo — ${days}-day operating review — ${today}`;
      await db.query(`INSERT INTO reports
        (title,site,range_start,range_end,day_shift_engineer,night_shift_engineer,sections,filters,status,created_by)
        SELECT $1::varchar(200),'BBP',$2::timestamp,$3::timestamp,'Demo Day Operator','Demo Night Operator',
        $4::jsonb,'{}'::jsonb,'DRAFT',$5::integer
        WHERE NOT EXISTS (SELECT 1 FROM reports WHERE title=$1)`,
      [title, new Date(now.getTime() - days * dayMs), now,
        JSON.stringify(['quality', 'production', 'events', 'time-allocation'].map(id => ({ id, enabled: true }))), admin.id]);
    }
    await db.query('COMMIT');
    const counts = {};
    for (const table of ['users', 'areas', 'equipment', 'departments', 'events', 'stock_entries', 'quality_entries', 'reagent_entries', 'shift_logs', 'reports']) {
      counts[table] = Number((await db.query(`SELECT count(*) FROM ${table}`)).rows[0].count);
    }
    console.log(JSON.stringify({ from: dateOffset(today, -89), through: today, counts }, null, 2));
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

main().catch(error => { console.error(error.stack); process.exitCode = 1; }).finally(() => pool.end());
