import type { EventStatus } from "./DowntimeTable"

interface ApiEventLike {
  to:         string | null
  isFullStop: boolean
  reason:     string | null
  timeUsage:  string | null
}

// Derive a UI status from the raw event fields.
// Closed events → "completed". Open events branch by reason + timeUsage.
export function deriveEventStatus(ev: ApiEventLike): EventStatus {
  if (ev.to) return "completed"

  if (ev.reason === "BREAKDOWN") {
    return ev.isFullStop ? "urgent" : "unscheduled-maintenance"
  }

  if (ev.reason === "PLANNED_MAINTENANCE" || ev.timeUsage === "PLANNED_DOWNTIME") {
    return "scheduled-maintenance"
  }

  if (ev.reason === "WAITING_MATERIAL" || ev.reason === "WAITING_OPERATOR") {
    return "waiting"
  }

  if (ev.reason === "NO_DEMAND" || ev.timeUsage === "IDLE" || ev.timeUsage === "NO_DEMAND") {
    return "idle"
  }

  // CHANGEOVER / QUALITY_ISSUE / OTHER, or no reason but unplanned downtime.
  return "in-progress"
}
