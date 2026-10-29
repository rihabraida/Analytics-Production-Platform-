// Shared types for the downtime event log.
// These mirror the backend DowntimeReason / TimeUsage enums and the CreateEventDto.

export enum DowntimeReason {
  BREAKDOWN            = "BREAKDOWN",
  PLANNED_MAINTENANCE  = "PLANNED_MAINTENANCE",
  NO_DEMAND            = "NO_DEMAND",
  CHANGEOVER           = "CHANGEOVER",
  QUALITY_ISSUE        = "QUALITY_ISSUE",
  WAITING_MATERIAL     = "WAITING_MATERIAL",
  WAITING_OPERATOR     = "WAITING_OPERATOR",
  OTHER                = "OTHER",
}

export enum TimeUsage {
  PRODUCTIVE         = "PRODUCTIVE",
  PLANNED_DOWNTIME   = "PLANNED_DOWNTIME",
  UNPLANNED_DOWNTIME = "UNPLANNED_DOWNTIME",
  IDLE               = "IDLE",
  NO_DEMAND          = "NO_DEMAND",
}

export interface LogEventForm {
  area:        string
  department:  string
  equipmentId: string
  isFullStop:  boolean
  reason:      DowntimeReason | ""
  timeUsage:   TimeUsage | ""
  from:        string
  to:          string
  description: string
}

export const EMPTY_LOG_EVENT: LogEventForm = {
  area: "", department: "", equipmentId: "",
  isFullStop: true,
  reason: "", timeUsage: "",
  from: "", to: "",
  description: "",
}

export interface AreaOption {
  id:    string
  label: string
  sub:   string
}

export interface EquipmentOption {
  id:     string
  label:  string
  areaId: string
}

export const REASON_LABELS: Record<DowntimeReason, string> = {
  [DowntimeReason.BREAKDOWN]:           "Breakdown",
  [DowntimeReason.PLANNED_MAINTENANCE]: "Planned Maintenance",
  [DowntimeReason.NO_DEMAND]:           "No Demand",
  [DowntimeReason.CHANGEOVER]:          "Changeover",
  [DowntimeReason.QUALITY_ISSUE]:       "Quality Issue",
  [DowntimeReason.WAITING_MATERIAL]:    "Waiting Material",
  [DowntimeReason.WAITING_OPERATOR]:    "Waiting Operator",
  [DowntimeReason.OTHER]:               "Other",
}

export const TIME_USAGE_LABELS: Record<TimeUsage, string> = {
  [TimeUsage.PRODUCTIVE]:         "Productive",
  [TimeUsage.PLANNED_DOWNTIME]:   "Planned Downtime",
  [TimeUsage.UNPLANNED_DOWNTIME]: "Unplanned Downtime",
  [TimeUsage.IDLE]:               "Idle",
  [TimeUsage.NO_DEMAND]:          "No Demand",
}
