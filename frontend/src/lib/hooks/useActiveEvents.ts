"use client"

import { useQuery } from "@tanstack/react-query"

export interface ActiveEvent {
  id:              string
  areaId:          string
  areaName:        string
  equipmentId:     string | null
  equipmentName:   string | null
  departmentName:  string | null
  createdByName:   string | null
  isFullStop:      boolean
  reason:          string | null
  timeUsage:       string | null
  status:          "running" | "stopped" | "maintenance"
  from:            string
  to:              string | null
  durationMinutes: number | null
  description:     string
}

/**
 * Returns all events with `to === null` (i.e. still in progress).
 * Polls every 30 s so the plant synoptic stays close to live.
 */
export function useActiveEvents() {
  return useQuery({
    queryKey: ["events", "active"],
    queryFn: async (): Promise<ActiveEvent[]> => {
      const res = await fetch("/api/events", { cache: "no-store" })
      if (!res.ok) throw new Error(`Events fetch failed (${res.status})`)
      const all: ActiveEvent[] = await res.json()
      return all.filter(e => e.to === null)
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
  })
}

/**
 * Build a map of `${areaSlug}/${equipmentId}` → ActiveEvent. The match is
 * strict on equipment identity — the event's `equipmentName` must start with
 * the equipment's tag or id followed by a separator (space, dash, en-dash) or
 * end of string. No area-level fallback: if the event has no equipment_id
 * resolvable to a plant tag, the event is *not* projected onto random
 * equipment in the same area. (That was the previous bug — painting every
 * piece of equipment in an area red whenever any single event was open there.)
 */
export function buildEventIndex(
  events: ActiveEvent[],
  areas: { slug: string; equipment: { id: string; tag: string }[] }[],
): Map<string, ActiveEvent> {
  const idx = new Map<string, ActiveEvent>()
  if (events.length === 0) return idx

  const normalized = events.map(e => ({
    event: e,
    needle: (e.equipmentName ?? "").trim().toLowerCase(),
  }))

  // A token followed by either nothing, whitespace, or a separator char counts
  // as a clean identifier match — "pmp-dep — depressant pump" matches "pmp-dep"
  // but "pmp" alone does NOT match "pmp-dep" (avoids over-matching).
  const matchesIdentifier = (haystack: string, token: string): boolean => {
    if (!token || !haystack) return false
    if (haystack === token) return true
    if (haystack.startsWith(token)) {
      const next = haystack.charAt(token.length)
      if (next === "" || next === " " || next === "—" || next === "-" || next === ":" || next === "_") {
        return true
      }
    }
    return false
  }

  for (const area of areas) {
    for (const eq of area.equipment) {
      const tagL = eq.tag.toLowerCase()
      const idL  = eq.id.toLowerCase()
      const match = normalized.find(({ needle }) =>
        matchesIdentifier(needle, tagL) || matchesIdentifier(needle, idL),
      )
      if (match) idx.set(`${area.slug}/${eq.id}`, match.event)
    }
  }
  return idx
}
