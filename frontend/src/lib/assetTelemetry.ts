export type Severity = "ok" | "warn" | "critical"

export interface SensorDef {
  key: "vibration" | "temperature"
  label: string
  unit: string
  axisMin: number
  axisMax: number
  warn: number
  critical: number
  base: number
  variance: number
  direction: "high" | "low"
  icon: string
}

// Two sensors per equipment type — both tuned for what's normal for that asset.
// vibration is always direction:'high' (low = fine, high = bad)
// temperature varies in base but always direction:'high'
const VIBRATION: Record<string, SensorDef> = {
  pump:        { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 5,  warn: 2.8,  critical: 4.0, base: 1.2, variance: 0.45, direction: "high", icon: "graphic_eq" },
  motor:       { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 5,  warn: 2.8,  critical: 4.0, base: 1.0, variance: 0.40, direction: "high", icon: "graphic_eq" },
  attritor:    { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 8,  warn: 4.5,  critical: 6.5, base: 2.4, variance: 0.80, direction: "high", icon: "graphic_eq" },
  conveyor:    { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 4,  warn: 2.2,  critical: 3.2, base: 0.8, variance: 0.30, direction: "high", icon: "graphic_eq" },
  screen:      { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 12, warn: 9.5,  critical: 11.0,base: 6.5, variance: 0.60, direction: "high", icon: "graphic_eq" },
  hydrosizer:  { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 3,  warn: 1.6,  critical: 2.4, base: 0.4, variance: 0.18, direction: "high", icon: "graphic_eq" },
  cyclone:     { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 3,  warn: 1.8,  critical: 2.5, base: 0.6, variance: 0.22, direction: "high", icon: "graphic_eq" },
  conditioner: { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 4,  warn: 2.4,  critical: 3.4, base: 1.4, variance: 0.40, direction: "high", icon: "graphic_eq" },
  flotation:   { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 3,  warn: 1.6,  critical: 2.4, base: 0.5, variance: 0.18, direction: "high", icon: "graphic_eq" },
  thickener:   { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 3,  warn: 1.8,  critical: 2.6, base: 0.7, variance: 0.20, direction: "high", icon: "graphic_eq" },
  filter:      { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 4,  warn: 2.4,  critical: 3.4, base: 0.9, variance: 0.30, direction: "high", icon: "graphic_eq" },
  tank:        { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 2,  warn: 1.2,  critical: 1.8, base: 0.3, variance: 0.12, direction: "high", icon: "graphic_eq" },
  feed:        { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 4,  warn: 2.4,  critical: 3.4, base: 1.1, variance: 0.35, direction: "high", icon: "graphic_eq" },
  generic:     { key: "vibration", label: "Vibration", unit: "mm/s", axisMin: 0, axisMax: 5,  warn: 2.8,  critical: 4.0, base: 1.4, variance: 0.50, direction: "high", icon: "graphic_eq" },
}

const TEMPERATURE: Record<string, SensorDef> = {
  pump:        { key: "temperature", label: "Bearing Temp", unit: "°C", axisMin: 25, axisMax: 95,  warn: 75,  critical: 88,  base: 60, variance: 5, direction: "high", icon: "device_thermostat" },
  motor:       { key: "temperature", label: "Winding Temp", unit: "°C", axisMin: 30, axisMax: 130, warn: 100, critical: 118, base: 78, variance: 8, direction: "high", icon: "device_thermostat" },
  attritor:    { key: "temperature", label: "Gearbox Temp", unit: "°C", axisMin: 20, axisMax: 90,  warn: 70,  critical: 82,  base: 52, variance: 6, direction: "high", icon: "device_thermostat" },
  conveyor:    { key: "temperature", label: "Idler Temp",   unit: "°C", axisMin: 20, axisMax: 85,  warn: 65,  critical: 78,  base: 48, variance: 5, direction: "high", icon: "device_thermostat" },
  screen:      { key: "temperature", label: "Bearing Temp", unit: "°C", axisMin: 20, axisMax: 85,  warn: 65,  critical: 78,  base: 46, variance: 4, direction: "high", icon: "device_thermostat" },
  hydrosizer:  { key: "temperature", label: "Process Temp", unit: "°C", axisMin: 15, axisMax: 50,  warn: 38,  critical: 45,  base: 28, variance: 2.5, direction: "high", icon: "device_thermostat" },
  cyclone:     { key: "temperature", label: "Slurry Temp",  unit: "°C", axisMin: 15, axisMax: 55,  warn: 42,  critical: 50,  base: 30, variance: 2.5, direction: "high", icon: "device_thermostat" },
  conditioner: { key: "temperature", label: "Slurry Temp",  unit: "°C", axisMin: 10, axisMax: 55,  warn: 42,  critical: 50,  base: 28, variance: 2.5, direction: "high", icon: "device_thermostat" },
  flotation:   { key: "temperature", label: "Pulp Temp",    unit: "°C", axisMin: 12, axisMax: 50,  warn: 40,  critical: 46,  base: 26, variance: 2.0, direction: "high", icon: "device_thermostat" },
  thickener:   { key: "temperature", label: "Process Temp", unit: "°C", axisMin: 10, axisMax: 45,  warn: 35,  critical: 40,  base: 25, variance: 2.0, direction: "high", icon: "device_thermostat" },
  filter:      { key: "temperature", label: "Cake Temp",    unit: "°C", axisMin: 15, axisMax: 55,  warn: 42,  critical: 50,  base: 32, variance: 2.5, direction: "high", icon: "device_thermostat" },
  tank:        { key: "temperature", label: "Process Temp", unit: "°C", axisMin: 10, axisMax: 55,  warn: 42,  critical: 50,  base: 28, variance: 2.0, direction: "high", icon: "device_thermostat" },
  feed:        { key: "temperature", label: "Ambient Temp", unit: "°C", axisMin: 5,  axisMax: 50,  warn: 38,  critical: 45,  base: 22, variance: 3.0, direction: "high", icon: "device_thermostat" },
  generic:     { key: "temperature", label: "Process Temp", unit: "°C", axisMin: 20, axisMax: 90,  warn: 70,  critical: 82,  base: 55, variance: 5, direction: "high", icon: "device_thermostat" },
}

export const TELEMETRY_BY_TYPE: Record<string, SensorDef[]> = Object.fromEntries(
  Object.keys(VIBRATION).map(t => [t, [VIBRATION[t], TEMPERATURE[t]]]),
)

export const TYPE_LABEL: Record<string, string> = {
  pump:        "Centrifugal Pump",
  motor:       "Electric Motor",
  attritor:    "Attrition Cell",
  conveyor:    "Belt Conveyor",
  screen:      "Vibrating Screen",
  hydrosizer:  "Hydrosizer",
  cyclone:     "Hydrocyclone",
  conditioner: "Conditioning Tank",
  flotation:   "Flotation Cell",
  thickener:   "Thickener",
  filter:      "Belt Filter",
  tank:        "Process Tank",
  feed:        "Feed Bin",
  generic:     "Process Equipment",
}

const ROTATING_TYPES = new Set(["pump", "motor", "attritor", "conveyor", "screen", "conditioner", "thickener"])

export function isRotating(type: string): boolean {
  return ROTATING_TYPES.has(type)
}

export function resolveEquipmentType(name: string): string {
  const l = name.toLowerCase()
  if (l.includes("pump"))                                                            return "pump"
  if (l.includes("motor") || l.includes("generator") || l.includes("turbine"))       return "motor"
  if (l.includes("attrition") || l.includes("scrubber"))                             return "attritor"
  if (l.includes("conveyor") || l.includes("belt scale"))                            return "conveyor"
  if (l.includes("hydrosizer"))                                                      return "hydrosizer"
  if (l.includes("cyclone"))                                                         return "cyclone"
  if (l.includes("conditioner") || l.includes("agitator") || l.includes("mixmaster"))return "conditioner"
  if (l.includes("rougher") || l.includes("scavenger") || l.includes("cleaner") || l.includes("flotation") || l.includes("cell")) return "flotation"
  if (l.includes("thickener") || l.includes("pond"))                                 return "thickener"
  if (l.includes("filter") || l.includes("hex") || l.includes("heat exchanger"))     return "filter"
  if (l.includes("screen") || l.includes("distributor") || l.includes("manifold"))   return "screen"
  if (l.includes("intake") || l.includes("bin") || l.includes("stockpile") || l.includes("silo") || l.includes("feed")) return "feed"
  if (l.includes("tank"))                                                            return "tank"
  return "generic"
}

// ── Equipment image (used as card visual and hero background) ─────────

const ASSET_IMAGE = {
  pump:        "/assets/heavy_duty_centrifugal_slurry_pump_with_rubber_lined_volute_casing_large.png",
  feed:        "/assets/industrial_ore_feed_bin_and_apron_feeder_for_a_phosphate_beneficiation_plant.png",
  screen:      "/assets/double_deck_inclined_vibrating_screen_for_mineral_processing_yellow_painted.png",
  hydrosizer:  "/assets/hydrosizer_teeter_bed_separator_tall_cylindrical_conical_steel_tank_with.png",
  cyclone:     "/assets/polyurethane_lined_hydrocyclone_cluster_on_a_circular_manifold_glossy_red_and.png",
  conditioner: "/assets/cylindrical_agitated_conditioning_tank_with_top_mounted_gearbox_and_vertical.png",
  thickener:   "/assets/large_circular_high_rate_thickener_tank_with_central_drive_bridge_and_rake.png",
  filter:      "/assets/horizontal_vacuum_belt_filter_for_mineral_dewatering_long_rubber_belt_vacuum.png",
  attritor:    "/assets/attrition_scrubbing_cell_twin_shaft_paddle_scrubber_with_open_top_rectangular.png",
  conveyor:    "/assets/conveyor_discharge_stockpile_of_dewatered_phosphate_concentrate_head_pulley.png",
  tank:        "/assets/vertical_cylindrical_process_storage_tank_flat_top_with_manway_and_vent_side.png",
  flotation:   "/assets/unnamed%20(2).png",
  motor:       "/assets/unnamed%20(1).png",
  generic:     "/assets/vertical_cylindrical_process_storage_tank_flat_top_with_manway_and_vent_side.png",
} as const

export function pickAssetImage(name: string): string {
  const t = resolveEquipmentType(name)
  return ASSET_IMAGE[t as keyof typeof ASSET_IMAGE] ?? ASSET_IMAGE.generic
}

// ── Sample generator ─────────────────────────────────────────────────

function hashSeed(s: string): number {
  let h = 5381 >>> 0
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0
  return h
}

export function generateSensorSamples(
  equipmentId: string,
  sensor: SensorDef,
  count: number,
  epochBucket = 0,
): number[] {
  let s = hashSeed(`${equipmentId}:${sensor.key}:${epochBucket}`)
  let v = sensor.base
  const out: number[] = []
  const noise = sensor.variance * 1.4
  for (let i = 0; i < count; i++) {
    s = (s * 1664525 + 1013904223) >>> 0
    const r = (s / 0xffffffff) - 0.5
    v = v * 0.82 + sensor.base * 0.18 + r * noise
    if (v < sensor.axisMin) v = sensor.axisMin + (sensor.axisMin - v) * 0.4
    if (v > sensor.axisMax) v = sensor.axisMax - (v - sensor.axisMax) * 0.4
    out.push(v)
  }
  return out
}

export function severityFor(sensor: SensorDef, value: number): Severity {
  if (sensor.direction === "low") {
    if (value <= sensor.critical) return "critical"
    if (value <= sensor.warn) return "warn"
    return "ok"
  }
  if (value >= sensor.critical) return "critical"
  if (value >= sensor.warn) return "warn"
  return "ok"
}

export function severityColor(sev: Severity): string {
  if (sev === "critical") return "#ba1a1a"
  if (sev === "warn")     return "#f59e0b"
  return "#00612c"
}
