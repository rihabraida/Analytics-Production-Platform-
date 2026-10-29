import { EquipmentNode, EquipmentStatus } from "./PlantSchema"

export type InstrumentKind =
  | "particle"   // P - Particle Size Analyzer
  | "bpl"        // B - BPL Analyzer
  | "flow"       // F - Flowrate Measurement
  | "density"    // D - Density Measurement
  | "turbidity"  // T - Turbidity Analyzer
  | "humidity"   // H - Humidity Analyzer
  | "sampler"    // S - Sampling Device

export type StreamType =
  | "slurry"       // mineral slurry
  | "water"        // process / fresh water
  | "reagent"      // collector / frother / pH
  | "concentrate"  // final product
  | "tailings"     // reject stream
  | "filtrate"     // recovered water from filtration
  | "feed"         // dry solids, conveyors
  | "process"      // generic / unspecified

export interface InstrumentTag {
  kind:    InstrumentKind
  offset?: number   // 0..1 along the polyline (default = auto-distributed)
}

export interface Connection {
  from:         string
  to:           string
  fromSide?:    "right" | "bottom"
  toSide?:      "left" | "top"
  via?:         { x: number; y: number }
  pipeSize?:    string         // e.g. "DN150", "DN1200"
  instruments?: InstrumentTag[]
  streamType?:  StreamType
  label?:       string         // short tag near the start, e.g. "FEED", "CONC"
}

export interface AreaLayout {
  slug:        string
  name:        string
  description: string
  icon:        string             // Material Symbols name
  viewBox:     [number, number]   // width, height
  equipment:   Omit<EquipmentNode, "status">[]
  connections: Connection[]
}

// ─────────────────────────────────────────────────────────────────────
// HANDLING — Phosphate ore intake, screening, attrition, surge buffering
// ─────────────────────────────────────────────────────────────────────
const HANDLING: AreaLayout = {
  slug: "handling",
  name: "Handling",
  description: "Phosphate ore intake, primary screening, attrition mills and surge buffering",
  icon: "inventory_2",
  viewBox: [1000, 540],
  equipment: [
    { id: "ore-01",   tag: "ORE-01",   label: "Phosphate Ore Intake", type: "feed",     x:  40, y: 170, w: 130, h: 70 },
    { id: "scr-01",   tag: "SCR-01",   label: "Primary Screen",       type: "screen",   x: 220, y: 160, w: 140, h: 90 },
    { id: "bs-01",    tag: "BS-01",    label: "Belt Scale",           type: "screen",   x: 410, y: 185, w: 90,  h: 40 },
    { id: "conv-01",  tag: "CONV-01",  label: "Main Conveyor",        type: "screen",   x: 540, y: 185, w: 140, h: 40 },
    { id: "stock-01", tag: "STOCK-01", label: "Stockpile",            type: "feed",     x: 730, y: 160, w: 130, h: 90 },
    { id: "att-01",   tag: "ATT-01",   label: "Attrition Mill 1",     type: "attritor", x: 240, y: 380, w: 100, h: 90 },
    { id: "att-02",   tag: "ATT-02",   label: "Attrition Mill 2",     type: "attritor", x: 390, y: 380, w: 100, h: 90 },
    { id: "conv-02",  tag: "CONV-02",  label: "Discharge Conveyor",   type: "screen",   x: 540, y: 405, w: 140, h: 40 },
    { id: "bin-01",   tag: "BIN-01",   label: "Feed Bin",             type: "feed",     x: 730, y: 370, w: 130, h: 100 },
  ],
  connections: [
    { from: "ore-01",   to: "scr-01",   streamType: "feed", label: "ORE",  instruments: [{ kind: "sampler" }] },
    { from: "scr-01",   to: "bs-01",    streamType: "feed", instruments: [{ kind: "particle" }] },
    { from: "bs-01",    to: "conv-01",  streamType: "feed", instruments: [{ kind: "flow" }] },
    { from: "conv-01",  to: "stock-01", streamType: "feed" },
    { from: "stock-01", to: "att-01",   streamType: "feed", fromSide: "bottom", toSide: "left", via: { x: 190, y: 425 }, instruments: [{ kind: "humidity" }] },
    { from: "att-01",   to: "att-02",   streamType: "slurry", pipeSize: "DN300" },
    { from: "att-02",   to: "conv-02",  streamType: "slurry", pipeSize: "DN300", instruments: [{ kind: "particle" }] },
    { from: "conv-02",  to: "bin-01",   streamType: "slurry", instruments: [{ kind: "humidity" }] },
  ],
}

// ─────────────────────────────────────────────────────────────────────
// CLASSIFICATION & FILTRATION — 3 FBC hydrosizers in parallel + cyclones
// ─────────────────────────────────────────────────────────────────────
const CLASSIFICATION: AreaLayout = {
  slug: "classification",
  name: "Classification & Filtration",
  description: "Particle size classification — 3 FBC hydrosizers in parallel and hydrocyclone banks",
  icon: "filter_alt",
  viewBox: [1100, 720],
  equipment: [
    { id: "tank-fd",  tag: "TANK-FD",  label: "Classification Feed Tank", type: "tank",       x:  40, y: 290, w: 100, h: 130 },
    { id: "pmp-fd",   tag: "PMP-FD",   label: "Feed Pump",                type: "pump",       x: 180, y: 330, w: 70,  h: 50 },
    { id: "dist-cl",  tag: "DIST-CL",  label: "Distributor",              type: "screen",     x: 290, y: 335, w: 100, h: 40 },
    { id: "hs-01",    tag: "HS-01",    label: "Hydrosizer 1",             type: "hydrosizer", x: 440, y:  80, w: 130, h: 90 },
    { id: "hs-02",    tag: "HS-02",    label: "Hydrosizer 2",             type: "hydrosizer", x: 440, y: 310, w: 130, h: 90 },
    { id: "hs-03",    tag: "HS-03",    label: "Hydrosizer 3",             type: "hydrosizer", x: 440, y: 540, w: 130, h: 90 },
    { id: "tank-uf",  tag: "TANK-UF",  label: "Underflow Tank",           type: "tank",       x: 640, y: 165, w: 100, h: 130 },
    { id: "tank-of",  tag: "TANK-OF",  label: "Overflow Tank",            type: "tank",       x: 640, y: 425, w: 100, h: 130 },
    { id: "cyc-01",   tag: "CYC-01",   label: "Cyclone Bank 1",           type: "cyclone",    x: 800, y: 160, w: 140, h: 130 },
    { id: "cyc-02",   tag: "CYC-02",   label: "Cyclone Bank 2",           type: "cyclone",    x: 800, y: 420, w: 140, h: 130 },
  ],
  connections: [
    { from: "tank-fd", to: "pmp-fd",  streamType: "slurry", pipeSize: "DN450" },
    { from: "pmp-fd",  to: "dist-cl", streamType: "slurry", pipeSize: "DN450", label: "FEED", instruments: [{ kind: "flow" }, { kind: "density" }] },
    { from: "dist-cl", to: "hs-01",   streamType: "slurry", pipeSize: "DN300", via: { x: 415, y: 125 } },
    { from: "dist-cl", to: "hs-02",   streamType: "slurry", pipeSize: "DN300" },
    { from: "dist-cl", to: "hs-03",   streamType: "slurry", pipeSize: "DN300", via: { x: 415, y: 585 } },
    { from: "hs-01",   to: "tank-uf", streamType: "slurry", pipeSize: "DN300", via: { x: 615, y: 230 }, instruments: [{ kind: "particle" }] },
    { from: "hs-02",   to: "tank-uf", streamType: "slurry", pipeSize: "DN300", via: { x: 615, y: 230 } },
    { from: "hs-03",   to: "tank-of", streamType: "slurry", pipeSize: "DN300", via: { x: 615, y: 490 } },
    { from: "tank-uf", to: "cyc-01",  streamType: "slurry", pipeSize: "DN350", label: "U/F", via: { x: 780, y: 225 }, instruments: [{ kind: "flow" }, { kind: "density" }] },
    { from: "tank-of", to: "cyc-02",  streamType: "slurry", pipeSize: "DN300", label: "O/F", via: { x: 780, y: 485 }, instruments: [{ kind: "particle" }] },
  ],
}

// ─────────────────────────────────────────────────────────────────────
// FLOTATION — Conditioning + rougher → cleaner → scavenger circuits
// ─────────────────────────────────────────────────────────────────────
const FLOTATION: AreaLayout = {
  slug: "flotation",
  name: "Flotation",
  description: "Conditioning, rougher → cleaner → scavenger circuits with concentrate and tailings handling",
  icon: "bubble_chart",
  viewBox: [1300, 580],
  equipment: [
    { id: "cond-01", tag: "COND-01", label: "Conditioner 1",    type: "conditioner", x:  40, y: 230, w: 100, h: 90 },
    { id: "cond-02", tag: "COND-02", label: "Conditioner 2",    type: "conditioner", x: 170, y: 230, w: 100, h: 90 },
    // Rougher row
    { id: "flot-r1", tag: "FLOT-R1", label: "Rougher 1",        type: "flotation",   x: 320, y: 110, w: 70, h: 130 },
    { id: "flot-r2", tag: "FLOT-R2", label: "Rougher 2",        type: "flotation",   x: 410, y: 110, w: 70, h: 130 },
    { id: "flot-r3", tag: "FLOT-R3", label: "Rougher 3",        type: "flotation",   x: 500, y: 110, w: 70, h: 130 },
    { id: "flot-r4", tag: "FLOT-R4", label: "Rougher 4",        type: "flotation",   x: 590, y: 110, w: 70, h: 130 },
    // Cleaner row
    { id: "flot-c1", tag: "FLOT-C1", label: "Cleaner 1",        type: "flotation",   x: 720, y: 110, w: 70, h: 130 },
    { id: "flot-c2", tag: "FLOT-C2", label: "Cleaner 2",        type: "flotation",   x: 810, y: 110, w: 70, h: 130 },
    // Scavenger row
    { id: "flot-s1", tag: "FLOT-S1", label: "Scavenger 1",      type: "flotation",   x: 320, y: 390, w: 70, h: 130 },
    { id: "flot-s2", tag: "FLOT-S2", label: "Scavenger 2",      type: "flotation",   x: 410, y: 390, w: 70, h: 130 },
    // Output tanks
    { id: "tank-cc", tag: "TANK-CC", label: "Concentrate Tank", type: "tank",        x: 950, y: 130, w: 100, h: 130 },
    { id: "tank-tl", tag: "TANK-TL", label: "Tailings Tank",    type: "tank",        x: 950, y: 390, w: 100, h: 130 },
  ],
  connections: [
    { from: "cond-01", to: "cond-02", streamType: "slurry", pipeSize: "DN300", instruments: [{ kind: "bpl" }] },
    { from: "cond-02", to: "flot-r1", streamType: "slurry", pipeSize: "DN300", label: "FEED", via: { x: 295, y: 175 } },
    { from: "flot-r1", to: "flot-r2", streamType: "slurry", pipeSize: "DN300" },
    { from: "flot-r2", to: "flot-r3", streamType: "slurry", pipeSize: "DN250" },
    { from: "flot-r3", to: "flot-r4", streamType: "slurry", pipeSize: "DN250" },
    { from: "flot-r4", to: "flot-c1", streamType: "concentrate", pipeSize: "DN250", instruments: [{ kind: "bpl" }] },
    { from: "flot-c1", to: "flot-c2", streamType: "concentrate", pipeSize: "DN200" },
    { from: "flot-c2", to: "tank-cc", streamType: "concentrate", pipeSize: "DN200", label: "CONC", via: { x: 925, y: 195 }, instruments: [{ kind: "bpl" }, { kind: "flow" }] },
    { from: "flot-r4", to: "flot-s1", streamType: "tailings", pipeSize: "DN250", fromSide: "bottom", toSide: "top", via: { x: 295, y: 390 } },
    { from: "flot-s1", to: "flot-s2", streamType: "tailings", pipeSize: "DN250" },
    { from: "flot-s2", to: "tank-tl", streamType: "tailings", pipeSize: "DN250", label: "TAIL", via: { x: 925, y: 455 }, instruments: [{ kind: "bpl" }] },
  ],
}

// ─────────────────────────────────────────────────────────────────────
// REAGENTS — Reagent prep tanks and dosing pumps (collector, frother, depressant, pH)
// ─────────────────────────────────────────────────────────────────────
const REAGENT: AreaLayout = {
  slug: "reagent",
  name: "Reagents",
  description: "Reagent preparation tanks and dosing pumps — collector, frother, depressant, pH modifier",
  icon: "science",
  viewBox: [950, 540],
  equipment: [
    { id: "tank-col", tag: "TANK-COL", label: "Collector",   type: "tank",   x:  60, y:  40, w: 100, h: 140 },
    { id: "tank-fro", tag: "TANK-FRO", label: "Frother",     type: "tank",   x: 200, y:  40, w: 100, h: 140 },
    { id: "tank-dep", tag: "TANK-DEP", label: "Depressant",  type: "tank",   x: 340, y:  40, w: 100, h: 140 },
    { id: "tank-ph",  tag: "TANK-PH",  label: "pH Modifier", type: "tank",   x: 480, y:  40, w: 100, h: 140 },
    { id: "pmp-col",  tag: "PMP-COL",  label: "Collector Pump",  type: "pump", x:  80, y: 250, w: 60, h: 50 },
    { id: "pmp-fro",  tag: "PMP-FRO",  label: "Frother Pump",    type: "pump", x: 220, y: 250, w: 60, h: 50 },
    { id: "pmp-dep",  tag: "PMP-DEP",  label: "Depressant Pump", type: "pump", x: 360, y: 250, w: 60, h: 50 },
    { id: "pmp-ph",   tag: "PMP-PH",   label: "pH Pump",         type: "pump", x: 500, y: 250, w: 60, h: 50 },
    { id: "manifold", tag: "DIST-RG",  label: "Reagent Manifold", type: "screen", x: 80, y: 410, w: 480, h: 40 },
    { id: "to-cond",  tag: "TO-COND",  label: "→ To Conditioners", type: "output", x: 660, y: 415, w: 200, h: 60 },
  ],
  connections: [
    { from: "tank-col", to: "pmp-col",  streamType: "reagent", pipeSize: "DN80",  fromSide: "bottom", toSide: "top" },
    { from: "tank-fro", to: "pmp-fro",  streamType: "reagent", pipeSize: "DN50",  fromSide: "bottom", toSide: "top" },
    { from: "tank-dep", to: "pmp-dep",  streamType: "reagent", pipeSize: "DN80",  fromSide: "bottom", toSide: "top" },
    { from: "tank-ph",  to: "pmp-ph",   streamType: "reagent", pipeSize: "DN100", fromSide: "bottom", toSide: "top" },
    { from: "pmp-col",  to: "manifold", streamType: "reagent", pipeSize: "DN50",  fromSide: "bottom", toSide: "top", instruments: [{ kind: "flow" }] },
    { from: "pmp-fro",  to: "manifold", streamType: "reagent", pipeSize: "DN40",  fromSide: "bottom", toSide: "top", instruments: [{ kind: "flow" }] },
    { from: "pmp-dep",  to: "manifold", streamType: "reagent", pipeSize: "DN50",  fromSide: "bottom", toSide: "top", instruments: [{ kind: "flow" }] },
    { from: "pmp-ph",   to: "manifold", streamType: "reagent", pipeSize: "DN65",  fromSide: "bottom", toSide: "top", instruments: [{ kind: "flow" }] },
    { from: "manifold", to: "to-cond",  streamType: "reagent", pipeSize: "DN100", label: "REAG" },
  ],
}

// ─────────────────────────────────────────────────────────────────────
// DECANTATION — Concentrate + tailings thickeners with belt filtration
// ─────────────────────────────────────────────────────────────────────
const DECANTATION: AreaLayout = {
  slug: "decantation",
  name: "Decantation",
  description: "Concentrate and tailings thickening, belt filtration and final product silo",
  icon: "water_drop",
  viewBox: [1100, 480],
  equipment: [
    { id: "thick-01",  tag: "THICK-01", label: "Concentrate Thickener",  type: "thickener", x:  40, y:  80, w: 160, h: 110 },
    { id: "thick-02",  tag: "THICK-02", label: "Tailings Thickener",     type: "thickener", x:  40, y: 290, w: 160, h: 110 },
    { id: "pmp-t1",    tag: "PMP-T1",   label: "Concentrate UF Pump",    type: "pump",      x: 250, y: 110, w: 80,  h: 50 },
    { id: "pmp-t2",    tag: "PMP-T2",   label: "Tailings UF Pump",       type: "pump",      x: 250, y: 320, w: 80,  h: 50 },
    { id: "filt-01",   tag: "FILT-01",  label: "Belt Filter",            type: "filter",    x: 380, y: 100, w: 160, h: 80 },
    { id: "conv-fk",   tag: "CONV-FK",  label: "Filter Cake Conveyor",   type: "screen",    x: 590, y: 120, w: 130, h: 40 },
    { id: "silo-fp",   tag: "SILO-FP",  label: "Flotation Product Silo", type: "feed",      x: 760, y:  80, w: 130, h: 130 },
    { id: "to-basin",  tag: "TO-BASIN", label: "→ Process Water Basin",  type: "output",    x: 380, y: 220, w: 200, h: 60 },
    { id: "tail-pond", tag: "POND-TL",  label: "Tailings Pond",          type: "thickener", x: 760, y: 310, w: 220, h: 90 },
  ],
  connections: [
    { from: "thick-01", to: "pmp-t1",    streamType: "concentrate", pipeSize: "DN500" },
    { from: "thick-02", to: "pmp-t2",    streamType: "tailings",    pipeSize: "DN550" },
    { from: "pmp-t1",   to: "filt-01",   streamType: "concentrate", pipeSize: "DN300", label: "CONC", instruments: [{ kind: "density" }, { kind: "turbidity" }] },
    { from: "pmp-t2",   to: "tail-pond", streamType: "tailings",    pipeSize: "DN550", label: "TAIL", instruments: [{ kind: "turbidity" }] },
    { from: "filt-01",  to: "conv-fk",   streamType: "feed" },
    { from: "conv-fk",  to: "silo-fp",   streamType: "feed", instruments: [{ kind: "humidity" }] },
    { from: "filt-01",  to: "to-basin",  streamType: "filtrate",    pipeSize: "DN300", label: "FILT", fromSide: "bottom", toSide: "top" },
  ],
}

// ─────────────────────────────────────────────────────────────────────
// PROCESS WATER BASIN — Water tank, fresh water makeup, plant distribution
// ─────────────────────────────────────────────────────────────────────
const BASIN: AreaLayout = {
  slug: "basin",
  name: "Process Water Basin",
  description: "Process water tank, fresh water makeup and distribution to plant",
  icon: "pool",
  viewBox: [950, 460],
  equipment: [
    { id: "tank-pw",  tag: "TANK-PW",  label: "Process Water Tank",   type: "tank",   x:  40, y:  60, w: 200, h: 200 },
    { id: "tank-fw",  tag: "TANK-FW",  label: "Fresh Water Makeup",   type: "tank",   x:  40, y: 290, w: 200, h: 110 },
    { id: "pmp-pw",   tag: "PMP-PW",   label: "PW Distribution Pump", type: "pump",   x: 290, y: 145, w: 80,  h: 50 },
    { id: "pmp-fw",   tag: "PMP-FW",   label: "Fresh Water Pump",     type: "pump",   x: 290, y: 320, w: 80,  h: 50 },
    { id: "manifold", tag: "DIST-PW",  label: "Plant Distribution",   type: "screen", x: 430, y: 180, w: 140, h: 110 },
    { id: "to-class", tag: "TO-CLASS", label: "→ Classification",     type: "output", x: 640, y: 100, w: 170, h: 60 },
    { id: "to-flot",  tag: "TO-FLOT",  label: "→ Flotation",          type: "output", x: 640, y: 200, w: 170, h: 60 },
    { id: "to-dec",   tag: "TO-DEC",   label: "→ Decantation",        type: "output", x: 640, y: 300, w: 170, h: 60 },
  ],
  connections: [
    { from: "tank-pw",  to: "pmp-pw",   streamType: "water", pipeSize: "DN1200" },
    { from: "tank-fw",  to: "pmp-fw",   streamType: "water", pipeSize: "DN500" },
    { from: "pmp-pw",   to: "manifold", streamType: "water", pipeSize: "DN1200", label: "PW", instruments: [{ kind: "flow" }] },
    { from: "pmp-fw",   to: "manifold", streamType: "water", pipeSize: "DN500",  label: "FW", via: { x: 410, y: 235 }, instruments: [{ kind: "flow" }] },
    { from: "manifold", to: "to-class", streamType: "water", pipeSize: "DN700",  via: { x: 620, y: 130 } },
    { from: "manifold", to: "to-flot",  streamType: "water", pipeSize: "DN500" },
    { from: "manifold", to: "to-dec",   streamType: "water", pipeSize: "DN350",  via: { x: 620, y: 330 } },
  ],
}

// ─────────────────────────────────────────────────────────────────────

export const AREA_LAYOUTS: AreaLayout[] = [
  HANDLING, CLASSIFICATION, FLOTATION, REAGENT, DECANTATION, BASIN,
]

export const getAreaBySlug = (slug: string): AreaLayout | undefined =>
  AREA_LAYOUTS.find(a => a.slug === slug)

// Mock initial statuses keyed by `${areaSlug}/${equipmentId}`.
// Replace with /api/equipment/status once the backend endpoint exists.
export const MOCK_STATUS: Record<string, EquipmentStatus> = {
  // Handling
  "handling/ore-01":   "running",
  "handling/scr-01":   "running",
  "handling/bs-01":    "running",
  "handling/conv-01":  "running",
  "handling/stock-01": "running",
  "handling/att-01":   "running",
  "handling/att-02":   "maintenance",
  "handling/conv-02":  "running",
  "handling/bin-01":   "running",
  // Classification
  "classification/tank-fd": "running",
  "classification/pmp-fd":  "running",
  "classification/dist-cl": "running",
  "classification/hs-01":   "running",
  "classification/hs-02":   "running",
  "classification/hs-03":   "stopped",
  "classification/tank-uf": "running",
  "classification/tank-of": "running",
  "classification/cyc-01":  "running",
  "classification/cyc-02":  "running",
  // Flotation
  "flotation/cond-01": "running",
  "flotation/cond-02": "running",
  "flotation/flot-r1": "running",
  "flotation/flot-r2": "running",
  "flotation/flot-r3": "stopped",
  "flotation/flot-r4": "running",
  "flotation/flot-c1": "running",
  "flotation/flot-c2": "running",
  "flotation/flot-s1": "running",
  "flotation/flot-s2": "running",
  "flotation/tank-cc": "running",
  "flotation/tank-tl": "running",
  // Reagent
  "reagent/tank-col": "running",
  "reagent/tank-fro": "running",
  "reagent/tank-dep": "maintenance",
  "reagent/tank-ph":  "running",
  "reagent/pmp-col":  "running",
  "reagent/pmp-fro":  "running",
  "reagent/pmp-dep":  "running",
  "reagent/pmp-ph":   "running",
  "reagent/manifold": "running",
  "reagent/to-cond":  "running",
  // Decantation
  "decantation/thick-01":  "running",
  "decantation/thick-02":  "running",
  "decantation/pmp-t1":    "running",
  "decantation/pmp-t2":    "running",
  "decantation/filt-01":   "running",
  "decantation/conv-fk":   "running",
  "decantation/silo-fp":   "running",
  "decantation/to-basin":  "running",
  "decantation/tail-pond": "running",
  // Basin
  "basin/tank-pw":  "running",
  "basin/tank-fw":  "running",
  "basin/pmp-pw":   "running",
  "basin/pmp-fw":   "idle",
  "basin/manifold": "running",
  "basin/to-class": "running",
  "basin/to-flot":  "running",
  "basin/to-dec":   "running",
}

export function statusForArea(slug: string): Record<string, EquipmentStatus> {
  const result: Record<string, EquipmentStatus> = {}
  Object.entries(MOCK_STATUS).forEach(([key, value]) => {
    if (key.startsWith(`${slug}/`)) {
      result[key.slice(slug.length + 1)] = value
    }
  })
  return result
}
