"use client"

import { useQuery } from "@tanstack/react-query"

// ── Time Usage Tree ──────────────────────────────────────────────────

export interface TimeUsageTreeNode {
  id: string
  name: string
  hours: number
  color: string
  parentId: string | null
  isLeaf: boolean
  events: {
    area: string
    equipment: string | null
    reason: string | null
    reasonLabel: string | null
    durationHours: number
    from: string
    to: string
  }[]
  children: TimeUsageTreeNode[]
}

export interface TimeUsageTreeResponse {
  meta: { calendarHours: number; start: string; end: string }
  tree: TimeUsageTreeNode
}

// ── Pareto ───────────────────────────────────────────────────────────

export interface ParetoItem {
  reason: string
  label: string
  hours: number
  count: number
  percentage: number
  cumulativePercentage: number
}

export interface ParetoResponse {
  totalHours: number
  items: ParetoItem[]
}

// ── Equipment Leaderboard ────────────────────────────────────────────

export interface EquipmentLeaderboardItem {
  equipmentId: number
  equipmentName: string
  areaName: string
  downtimeHours: number
  breakdownCount: number
  eventCount: number
  mttr: number | null
}

export interface EquipmentLeaderboardResponse {
  items: EquipmentLeaderboardItem[]
}

// ── Shared filter type ───────────────────────────────────────────────

export interface AnalyticsExtraFilters {
  start: Date
  end: Date
  areaId?: number
}

function buildParams(f: AnalyticsExtraFilters & { limit?: number }) {
  const p = new URLSearchParams({
    start: f.start.toISOString(),
    end: f.end.toISOString(),
  })
  if (f.areaId !== undefined) p.set("areaId", String(f.areaId))
  if (f.limit !== undefined) p.set("limit", String(f.limit))
  return p.toString()
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) throw new Error(`Request failed: ${res.status}`)
  return res.json()
}

// ── Hooks ────────────────────────────────────────────────────────────

export function useTimeUsageTree(filters: AnalyticsExtraFilters) {
  return useQuery({
    queryKey: ["time-usage-tree", filters.start.toISOString(), filters.end.toISOString(), filters.areaId],
    queryFn: () =>
      fetchJson<TimeUsageTreeResponse>(`/api/analytics/time-usage-tree?${buildParams(filters)}`),
  })
}

export function usePareto(filters: AnalyticsExtraFilters) {
  return useQuery({
    queryKey: ["pareto", filters.start.toISOString(), filters.end.toISOString(), filters.areaId],
    queryFn: () =>
      fetchJson<ParetoResponse>(`/api/analytics/pareto?${buildParams(filters)}`),
  })
}

export function useEquipmentLeaderboard(filters: AnalyticsExtraFilters & { limit?: number }) {
  return useQuery({
    queryKey: ["eq-leaderboard", filters.start.toISOString(), filters.end.toISOString(), filters.areaId, filters.limit],
    queryFn: () =>
      fetchJson<EquipmentLeaderboardResponse>(`/api/analytics/equipment?${buildParams(filters)}`),
  })
}

// ── Equipment History ────────────────────────────────────────────────

export interface EquipmentHistoryResponse {
  equipment: { id: string; name: string; areaId: string | null; areaName: string | null } | null
  meta: { start: string; end: string; calendarHours: number }
  kpis: {
    downtimeHours: number
    breakdownCount: number
    eventCount: number
    mttr: number | null
    mtbf: number | null
    availability: number
  }
  reasons: { reason: string; label: string; hours: number; count: number }[]
  timeSeries: { date: string; downtimeHours: number; breakdowns: number }[]
  recentEvents: {
    id: number
    from: string
    to: string
    reason: string | null
    reasonLabel: string | null
    timeUsage: string | null
    durationHours: number
  }[]
}

export function useEquipmentHistory(id: string | null, filters: { start: Date; end: Date }) {
  return useQuery({
    enabled: id !== null,
    queryKey: ["eq-history", id, filters.start.toISOString(), filters.end.toISOString()],
    queryFn: () => {
      const p = new URLSearchParams({
        start: filters.start.toISOString(),
        end: filters.end.toISOString(),
      })
      return fetchJson<EquipmentHistoryResponse>(`/api/analytics/equipment/${id}?${p.toString()}`)
    },
  })
}
