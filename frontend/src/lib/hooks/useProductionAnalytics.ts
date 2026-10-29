"use client"

import { useQuery } from "@tanstack/react-query"

// ── Stock entries (production) ───────────────────────────────────────

export interface StockEntry {
  id:       string
  date:     string
  time:     string
  readings: Record<string, { type: string; totalizer: string }>
}

async function fetchRecentStock(): Promise<StockEntry[]> {
  const res = await fetch("/api/stock-entries", { cache: "no-store" })
  if (!res.ok) throw new Error(`Stock request failed: ${res.status}`)
  return res.json()
}

export function useRecentStock() {
  return useQuery({
    queryKey: ["stock-entries", "recent"],
    queryFn:  fetchRecentStock,
    staleTime: 60_000,
  })
}

// ── Quality entries ──────────────────────────────────────────────────

export type ChemRow = {
  bpl:  string
  co2:  string
  sio2: string
  mgo:  string
  cd:   string
  h2o:  string
}

export interface QualityEntry {
  id:            string
  date:          string
  rawFeed:       ChemRow
  finalProduct:  ChemRow
  expectedFinal: ChemRow
  gainBpl:       string
  notes:         string
  createdByName?: string | null
  updatedAt:     string
}

async function fetchRecentQuality(): Promise<QualityEntry[]> {
  const res = await fetch("/api/quality-entries", { cache: "no-store" })
  if (!res.ok) throw new Error(`Quality request failed: ${res.status}`)
  return res.json()
}

export function useRecentQuality() {
  return useQuery({
    queryKey: ["quality-entries", "recent"],
    queryFn:  fetchRecentQuality,
    staleTime: 60_000,
  })
}
