// Seeds areas + equipment from the BBP flowsheet (AREA_LAYOUTS).
// Skips entries that already exist (server returns 400 on duplicate).
//
// Usage:  node scripts/seed-flowsheet.mjs
// Env:    API_URL (default http://localhost:3001)

const API = process.env.API_URL || "http://localhost:3001"

const AREAS = [
  {
    name: "Handling",
    equipment: [
      "ORE-01 — Phosphate Ore Intake",
      "SCR-01 — Primary Screen",
      "BS-01 — Belt Scale",
      "CONV-01 — Main Conveyor",
      "STOCK-01 — Stockpile",
      "ATT-01 — Attrition Mill 1",
      "ATT-02 — Attrition Mill 2",
      "CONV-02 — Discharge Conveyor",
      "BIN-01 — Feed Bin",
    ],
  },
  {
    name: "Classification",
    equipment: [
      "TANK-FD — Classification Feed Tank",
      "PMP-FD — Feed Pump",
      "DIST-CL — Classification Distributor",
      "HS-01 — Hydrosizer 1",
      "HS-02 — Hydrosizer 2",
      "HS-03 — Hydrosizer 3",
      "TANK-UF — Underflow Tank",
      "TANK-OF — Overflow Tank",
      "CYC-01 — Cyclone Bank 1",
      "CYC-02 — Cyclone Bank 2",
    ],
  },
  {
    name: "Flotation",
    equipment: [
      "COND-01 — Conditioner 1",
      "COND-02 — Conditioner 2",
      "FLOT-R1 — Rougher 1",
      "FLOT-R2 — Rougher 2",
      "FLOT-R3 — Rougher 3",
      "FLOT-R4 — Rougher 4",
      "FLOT-C1 — Cleaner 1",
      "FLOT-C2 — Cleaner 2",
      "FLOT-S1 — Scavenger 1",
      "FLOT-S2 — Scavenger 2",
      "TANK-CC — Concentrate Tank",
      "TANK-TL — Tailings Tank",
    ],
  },
  {
    name: "Reagents",
    equipment: [
      "TANK-COL — Collector Tank",
      "TANK-FRO — Frother Tank",
      "TANK-DEP — Depressant Tank",
      "TANK-PH — pH Modifier Tank",
      "PMP-COL — Collector Pump",
      "PMP-FRO — Frother Pump",
      "PMP-DEP — Depressant Pump",
      "PMP-PH — pH Pump",
      "DIST-RG — Reagent Manifold",
    ],
  },
  {
    name: "Decantation",
    equipment: [
      "THICK-01 — Concentrate Thickener",
      "THICK-02 — Tailings Thickener",
      "PMP-T1 — Concentrate UF Pump",
      "PMP-T2 — Tailings UF Pump",
      "FILT-01 — Belt Filter",
      "CONV-FK — Filter Cake Conveyor",
      "SILO-FP — Flotation Product Silo",
      "POND-TL — Tailings Pond",
    ],
  },
  {
    name: "Process Water Basin",
    equipment: [
      "TANK-PW — Process Water Tank",
      "TANK-FW — Fresh Water Makeup",
      "PMP-PW — PW Distribution Pump",
      "PMP-FW — Fresh Water Pump",
      "DIST-PW — Plant Distribution",
    ],
  },
]

const DEPARTMENTS = ["Operations", "Maintenance", "Process Engineering", "Quality Lab", "HSE"]

async function ensureArea(name) {
  const res = await fetch(`${API}/api/areas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  })
  if (res.ok) {
    const a = await res.json()
    console.log(`  + area "${name}" created (id ${a.id})`)
    return a.id
  }
  if (res.status === 400) {
    // already exists — fetch the id
    const all = await fetch(`${API}/api/areas`).then(r => r.json())
    const found = all.find(a => a.name.toLowerCase() === name.trim().toLowerCase())
    if (found) {
      console.log(`  · area "${name}" already exists (id ${found.id})`)
      return found.id
    }
  }
  const text = await res.text()
  throw new Error(`Failed to ensure area "${name}": ${res.status} ${text}`)
}

async function ensureEquipment(name, areaId) {
  const res = await fetch(`${API}/api/equipment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, areaId: Number(areaId) }),
  })
  if (res.ok) {
    console.log(`     + ${name}`)
    return
  }
  if (res.status === 400) {
    console.log(`     · ${name} (already exists)`)
    return
  }
  const text = await res.text()
  console.error(`     ✗ ${name} — ${res.status} ${text}`)
}

async function ensureDepartment(name) {
  const res = await fetch(`${API}/api/departments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  })
  if (res.ok) console.log(`  + dept "${name}"`)
  else console.log(`  · dept "${name}" (skipped: ${res.status})`)
}

async function main() {
  console.log(`→ Seeding flowsheet data to ${API}`)

  console.log("\nDepartments:")
  for (const d of DEPARTMENTS) await ensureDepartment(d)

  console.log("\nAreas + Equipment:")
  for (const a of AREAS) {
    const areaId = await ensureArea(a.name)
    for (const eq of a.equipment) await ensureEquipment(eq, areaId)
  }

  console.log("\n✓ Done.")
}

main().catch(err => {
  console.error("Seed failed:", err)
  process.exit(1)
})
