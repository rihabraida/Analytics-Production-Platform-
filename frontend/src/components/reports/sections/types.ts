import type { ReportEntity } from "../types"

export interface SectionContext {
  report:      ReportEntity
  rangeStart:  Date
  rangeEnd:    Date
}

// Every section receives this. `onReady` MUST be called exactly once (after
// data loads, or immediately on mount for static sections). The print page
// waits for every section to fire this before flagging itself ready, which
// is what Puppeteer keys off when capturing the PDF.
export interface SectionProps {
  ctx:     SectionContext
  onReady: () => void
}
