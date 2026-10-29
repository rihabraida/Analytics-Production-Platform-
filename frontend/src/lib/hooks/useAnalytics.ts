"use client"

import { useQuery } from "@tanstack/react-query"

export type TimeUsageKey =
  | "PRODUCTIVE"
  | "PLANNED_DOWNTIME"
  | "UNPLANNED_DOWNTIME"
  | "IDLE"
  | "NO_DEMAND"

export interface AnalyticsResponse {
  meta: {
    calendarHours: number
    start: string
    end: string
    groupBy: "day" | "week" | "month"
  }
  kpis: {
    mtbf: number | null
    mttr: number | null
    availability: number
    totalDowntimeHours: number
    failureCount: number
  }
  timeUsageBreakdown: {
    label: string
    timeUsage: TimeUsageKey | string
    hours: number
    percentage: number
    events: {
      area: string
      equipment: string | null
      reason: string | null
      durationHours: number
      from: string
      to: string | null
    }[]
  }[]
  timeSeries: {
    period: string
    PRODUCTIVE: number
    PLANNED_DOWNTIME: number
    UNPLANNED_DOWNTIME: number
    IDLE: number
    NO_DEMAND: number
  }[]
}

export interface AnalyticsFilters {
  start: Date
  end: Date
  groupBy?: "day" | "week" | "month"
  areaId?: number
}

async function fetchAnalytics(filters: AnalyticsFilters): Promise<AnalyticsResponse> {
  const params = new URLSearchParams({
    start: filters.start.toISOString(),
    end: filters.end.toISOString(),
    groupBy: filters.groupBy ?? "day",
  })
  if (filters.areaId !== undefined) params.set("areaId", String(filters.areaId))

  const res = await fetch(`/api/analytics?${params.toString()}`, { cache: "no-store" })
  if (!res.ok) throw new Error(`Analytics request failed: ${res.status}`)
  return res.json()
}

export function useAnalytics(filters: AnalyticsFilters) {
  return useQuery({
    queryKey: ["analytics", filters.start.toISOString(), filters.end.toISOString(), filters.groupBy, filters.areaId],
    queryFn: () => fetchAnalytics(filters),
  })
}
