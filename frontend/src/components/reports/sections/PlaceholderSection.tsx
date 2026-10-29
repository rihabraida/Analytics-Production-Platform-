"use client"

import { useEffect } from "react"
import Frame, { SectionBanner } from "./Frame"
import type { SectionProps } from "./types"

interface Props extends SectionProps {
  sectionId: string
}

// Renders for any section id we don't have a component for yet — keeps the
// print page from blowing up on a forward-compat addition to the catalog.
export default function PlaceholderSection({ ctx, sectionId, onReady }: Props) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { onReady() }, [])
  const date = new Date(ctx.report.rangeEnd).toLocaleDateString("fr-FR")

  return (
    <Frame title={`Daily Report ${ctx.report.site || "BBP"} : ${date}`} date={date}>
      <SectionBanner>{sectionId}</SectionBanner>
      <div style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        flexDirection: "column", gap: 12, color: "#3f493f",
      }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>Component not found for &quot;{sectionId}&quot;</div>
        <div style={{ fontSize: 11, color: "#6f7a6e" }}>Add a component and register it in the print page to render this section.</div>
      </div>
    </Frame>
  )
}
