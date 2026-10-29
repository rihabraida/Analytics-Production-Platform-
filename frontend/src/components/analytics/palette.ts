// Shared analytics palette — anchored to the platform's OCP design tokens
// (see frontend/src/components/production/tokens.ts).
// Do not introduce additional hues; everything should resolve back to
// primary green / mint accents / neutrals / error / warning.

export const A = {
  // surfaces
  surface:        "#f8faf6",
  surfaceLow:     "#f2f4f1",
  surfaceMid:     "#edeeeb",
  card:           "#ffffff",
  border:         "rgba(190,202,188,0.30)",
  borderSoft:     "rgba(190,202,188,0.18)",
  hairline:       "#edeeeb",

  // text
  ink:            "#191c1a",
  inkMuted:       "#3f493f",
  inkDim:         "#6f7a6e",
  inkFaint:       "#9ca3af",

  // brand
  primary:        "#00612c",
  primaryDeep:    "#1a7c3e",
  primaryMid:     "#7eda91",
  primaryLight:   "#99f7ab",

  // semantic
  error:          "#ba1a1a",
  errorSoft:      "#ffdad6",
  warn:           "#7a5200",
  warnSoft:       "#ffddb3",
} as const

// ── Time usage / loss categories (Waterfall + Treemap) ─────────────
// Greens for running levels and operating; mint dim for sched maint,
// red for unscheduled, amber for delays, neutral for standby.
export const TIME_USAGE = {
  // "running level" totals along the waterfall (Calendar/Sched-Av/Available/Utilised)
  level:                    A.inkMuted,
  // operating (final, healthy)
  operating:                A.primary,
  // losses
  scheduledMaintenance:     A.primaryMid,
  unscheduledMaintenance:   A.error,
  operationalDelays:        A.warn,
  standby:                  A.inkDim,
} as const

// Map tree node IDs → color
export const TREE_ID_COLOR: Record<string, string> = {
  // levels
  "calendar":                TIME_USAGE.level,
  "scheduled-available":     TIME_USAGE.level,
  "available":               TIME_USAGE.level,
  "utilised":                TIME_USAGE.level,
  // leaves
  "operating":               TIME_USAGE.operating,
  "scheduled-maintenance":   TIME_USAGE.scheduledMaintenance,
  "unscheduled-maintenance": TIME_USAGE.unscheduledMaintenance,
  "operational-delays":      TIME_USAGE.operationalDelays,
  "standby":                 TIME_USAGE.standby,
}

// ── Downtime reasons (Pareto + Area chart) ─────────────────────────
// Hard reasons in red, planned in mint, soft delays in amber/warm neutrals.
export const REASON_COLOR: Record<string, string> = {
  BREAKDOWN:           A.error,
  PLANNED_MAINTENANCE: A.primaryMid,
  CHANGEOVER:          A.warn,
  QUALITY_ISSUE:       A.primaryDeep,
  WAITING_MATERIAL:    A.warnSoft,
  WAITING_OPERATOR:    A.inkDim,
  NO_DEMAND:           A.inkFaint,
  OTHER:               A.inkMuted,
  UNKNOWN:             "#cbd5d1",
}

export const REASON_LABEL: Record<string, string> = {
  BREAKDOWN:           "Breakdown",
  PLANNED_MAINTENANCE: "Planned Maint.",
  CHANGEOVER:          "Changeover",
  QUALITY_ISSUE:       "Quality Issue",
  WAITING_MATERIAL:    "Waiting Material",
  WAITING_OPERATOR:    "Waiting Operator",
  NO_DEMAND:           "No Demand",
  OTHER:               "Other",
  UNKNOWN:             "Unknown",
}

// ── Product types (stock log) ──────────────────────────────────────
// Family of greens to stay on-brand.
export const PRODUCT_COLOR: Record<string, string> = {
  TBT: A.primary,
  TBH: A.primaryDeep,
  TBS: A.primaryMid,
  MIX: A.inkDim,
}
