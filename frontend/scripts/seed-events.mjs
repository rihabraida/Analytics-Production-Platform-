
// Seeds ~100 diverse downtime events spanning the last 90 days, weighted
// toward recent activity so every analytics dashboard window has realistic
// data: dense in the last 24h/7d, tapering off through the 30d/90d range.
// Requires login (events POST is JWT-protected).
//
// Usage:
//   SEED_EMAIL=admin@ocp.ma SEED_PASSWORD=<your-pw> node scripts/seed-events.mjs
//
// Env:
//   API_URL          (default http://localhost:3001)
//   SEED_EMAIL       (required)
//   SEED_PASSWORD    (required)
//   SEED_COUNT       (default 100)

const API   = process.env.API_URL || "http://localhost:3001"
const EMAIL = process.env.SEED_EMAIL
const PWD   = process.env.SEED_PASSWORD
const COUNT = Number(process.env.SEED_COUNT || 100)

if (!EMAIL || !PWD) {
  console.error("✗ SEED_EMAIL and SEED_PASSWORD env vars are required.")
  console.error("  Example: SEED_EMAIL=admin@ocp.ma SEED_PASSWORD=xxx node scripts/seed-events.mjs")
  process.exit(1)
}

const REASONS = {
  BREAKDOWN:           "UNPLANNED_DOWNTIME",
  PLANNED_MAINTENANCE: "PLANNED_DOWNTIME",
  CHANGEOVER:          "UNPLANNED_DOWNTIME",
  QUALITY_ISSUE:       "UNPLANNED_DOWNTIME",
  WAITING_MATERIAL:    "IDLE",
  WAITING_OPERATOR:    "IDLE",
  NO_DEMAND:           "NO_DEMAND",
  OTHER:               "UNPLANNED_DOWNTIME",
}

// Reason-specific description templates so the data feels realistic.
const DESCRIPTIONS = {
  BREAKDOWN: [
    "Drive motor tripped on overload — replaced thermal relay.",
    "Bearing failure on the discharge conveyor pulley, vibration alarm at 8.2mm/s.",
    "Hydraulic line burst on the feed gate, ~80L of oil reclaimed.",
    "VFD fault F0042 — communication loss with main PLC.",
    "Rougher impeller seized; full motor replacement scheduled.",
    "Belt mistracking caused emergency stop on conveyor.",
    "Electrical fault in cyclone bank distribution panel.",
    "Pump cavitation alarm; suction strainer blocked with foreign material.",
  ],
  PLANNED_MAINTENANCE: [
    "Scheduled monthly hydrosizer rake gearbox inspection.",
    "Quarterly thickener rake torque calibration.",
    "Filter cloth replacement on belt filter — preventive cycle.",
    "Reagent dosing pump diaphragm replacement (12-month cycle).",
    "PM-04 mechanical inspection of feed conveyor rollers.",
    "Cyclone apex inspection and rotation per maintenance plan.",
  ],
  CHANGEOVER: [
    "Product type changeover from TBT to TBH — line flush in progress.",
    "Feed grade switch; recalibrating density set-points.",
    "Cleaning circuit drained for product transition.",
  ],
  QUALITY_ISSUE: [
    "Concentrate BPL below spec; rougher froth depth being adjusted.",
    "Tailings %solids out of band — flocculant dosage increase needed.",
    "Particle size distribution drift detected by online analyzer.",
    "Sample mismatch flagged by lab — investigating sampler port.",
  ],
  WAITING_MATERIAL: [
    "Awaiting feed material from upstream stockpile.",
    "Reagent tank low — collector delivery delayed.",
    "Process water return line under maintenance, holding feed.",
  ],
  WAITING_OPERATOR: [
    "Awaiting authorized operator for high-voltage isolation.",
    "Shift change — handover briefing in progress.",
    "Quality lab confirmation pending before resuming.",
  ],
  NO_DEMAND: [
    "No production demand from downstream — line idled.",
    "Tailings pond capacity reached, holding flotation.",
  ],
  OTHER: [
    "Compressed air pressure dropped below threshold; investigating utilities.",
    "Network outage prevented PLC access; switched to manual mode.",
    "Routine instrument calibration on density meter.",
  ],
}

// Probability weights — most events are operational interruptions, fewer urgents.
const REASON_WEIGHTS = [
  ["BREAKDOWN",           0.18],
  ["PLANNED_MAINTENANCE", 0.16],
  ["CHANGEOVER",          0.10],
  ["QUALITY_ISSUE",       0.12],
  ["WAITING_MATERIAL",    0.14],
  ["WAITING_OPERATOR",    0.08],
  ["NO_DEMAND",           0.07],
  ["OTHER",               0.15],
]

function pickWeighted(weights) {
  const total = weights.reduce((s, [, w]) => s + w, 0)
  let r = Math.random() * total
  for (const [v, w] of weights) {
    if ((r -= w) <= 0) return v
  }
  return weights[0][0]
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }

async function login() {
  const res = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PWD }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Login failed (${res.status}): ${text}`)
  }
  const data = await res.json()
  if (!data.accessToken) throw new Error("Login response missing accessToken")
  return data.accessToken
}

async function getAreas() {
  const res = await fetch(`${API}/api/areas`)
  return res.json()
}

async function getEquipment() {
  const res = await fetch(`${API}/api/equipment`)
  return res.json()
}

async function getDepartments() {
  const res = await fetch(`${API}/api/departments`)
  return res.json()
}

async function postEvent(token, payload) {
  const res = await fetch(`${API}/api/events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`POST event failed (${res.status}): ${text}`)
  }
  return res.json()
}

// Time buckets aligned with the dashboard's period filters (24h/7d/30d/90d).
// Weights skew toward recency: per-day density is highest in the last 24h
// and decreases as we go further back, while still guaranteeing every
// window has meaningful data.
const TIME_BUCKETS = [
  { label: "0–24h",  minDays: 0,  maxDays: 1,  weight: 0.15 },
  { label: "1–7d",   minDays: 1,  maxDays: 7,  weight: 0.25 },
  { label: "7–30d",  minDays: 7,  maxDays: 30, weight: 0.35 },
  { label: "30–90d", minDays: 30, maxDays: 90, weight: 0.25 },
]

function pickTimeBucket() {
  const total = TIME_BUCKETS.reduce((s, b) => s + b.weight, 0)
  let r = Math.random() * total
  for (const b of TIME_BUCKETS) {
    if ((r -= b.weight) <= 0) return b
  }
  return TIME_BUCKETS[0]
}

function randomDateOffset(bucket) {
  // Random moment within the given bucket's day range. Returns a Date.
  const now = Date.now()
  const offset = (bucket.minDays + Math.random() * (bucket.maxDays - bucket.minDays)) * 24 * 60 * 60 * 1000
  return new Date(now - offset)
}

function durationMinutes(reason) {
  // Realistic durations per reason
  switch (reason) {
    case "BREAKDOWN":           return 60 + Math.floor(Math.random() * 240)  // 1–5h
    case "PLANNED_MAINTENANCE": return 90 + Math.floor(Math.random() * 270)  // 1.5–6h
    case "CHANGEOVER":          return 20 + Math.floor(Math.random() * 60)   // 20–80m
    case "QUALITY_ISSUE":       return 30 + Math.floor(Math.random() * 90)   // 30m–2h
    case "WAITING_MATERIAL":    return 15 + Math.floor(Math.random() * 60)   // 15–75m
    case "WAITING_OPERATOR":    return 10 + Math.floor(Math.random() * 40)   // 10–50m
    case "NO_DEMAND":           return 30 + Math.floor(Math.random() * 180)  // 30m–3.5h
    default:                    return 20 + Math.floor(Math.random() * 100)
  }
}

async function main() {
  console.log(`→ Seeding ${COUNT} events to ${API}`)

  const token = await login()
  console.log(`✓ Logged in as ${EMAIL}`)

  const [areas, equipment, departments] = await Promise.all([
    getAreas(), getEquipment(), getDepartments(),
  ])

  if (!areas.length) {
    console.error("✗ No areas found. Run seed-flowsheet.mjs first.")
    process.exit(1)
  }
  if (!equipment.length) {
    console.error("✗ No equipment found. Run seed-flowsheet.mjs first.")
    process.exit(1)
  }

  console.log(`  · ${areas.length} areas, ${equipment.length} equipment, ${departments.length} departments`)

  let ok = 0, fail = 0
  const bucketCounts = {}

  for (let i = 0; i < COUNT; i++) {
    const reason    = pickWeighted(REASON_WEIGHTS)
    const timeUsage = REASONS[reason]
    const area      = pick(areas)
    const areaEq    = equipment.filter(e => e.areaId === area.id)
    const eq        = areaEq.length && Math.random() > 0.15 ? pick(areaEq) : null
    const dept      = departments.length && Math.random() > 0.2 ? pick(departments) : null
    const isFullStop = reason === "BREAKDOWN" ? Math.random() > 0.5 : Math.random() > 0.78
    const description = pick(DESCRIPTIONS[reason] || DESCRIPTIONS.OTHER)

    // ~75% closed (have `to`), 25% open. Recent events more likely open.
    const bucket = pickTimeBucket()
    bucketCounts[bucket.label] = (bucketCounts[bucket.label] || 0) + 1
    const start = randomDateOffset(bucket)
    const isOpen = Math.random() < 0.25 && (Date.now() - start.getTime()) < 4 * 24 * 60 * 60 * 1000
    const dur   = durationMinutes(reason)
    const end   = isOpen ? null : new Date(start.getTime() + dur * 60_000)

    const payload = {
      areaId:       Number(area.id),
      departmentId: dept ? Number(dept.id) : undefined,
      equipmentId:  eq   ? Number(eq.id)   : undefined,
      isFullStop,
      reason,
      timeUsage,
      from:         start.toISOString(),
      to:           end ? end.toISOString() : undefined,
      description,
    }

    try {
      await postEvent(token, payload)
      ok++
      const tag = isOpen ? "OPEN" : "CLOSED"
      process.stdout.write(`  + [${String(i+1).padStart(2," ")}/${COUNT}] ${tag.padEnd(6)} ${area.name.padEnd(22)} ${reason}\n`)
    } catch (err) {
      fail++
      console.error(`  ✗ [${i+1}/${COUNT}] ${reason}: ${err.message}`)
    }
  }

  console.log(`\n✓ Done: ${ok} created, ${fail} failed.`)
  console.log(`  Distribution: ${TIME_BUCKETS.map(b => `${b.label}=${bucketCounts[b.label] || 0}`).join("  ")}`)
}

main().catch(err => {
  console.error("Seed failed:", err.message)
  process.exit(1)
})
