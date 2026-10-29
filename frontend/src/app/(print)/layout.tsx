// (print) route group has no shared layout — Puppeteer renders these pages
// without a session, so we explicitly avoid the dashboard auth wrapper.
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
