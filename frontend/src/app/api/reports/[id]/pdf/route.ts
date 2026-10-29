// Proxies the generated PDF from the backend so the iframe can stay on the
// same origin as the frontend (no NEXT_PUBLIC_API_URL needed). We re-fetch
// the report row to discover the current pdfPath rather than trusting
// query params from the client.

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const reportRes = await fetch(`${process.env.API_URL}/api/reports/${id}`, { cache: 'no-store' })
  if (!reportRes.ok) {
    return new Response('Report not found', { status: reportRes.status })
  }

  const report = await reportRes.json().catch(() => null) as { pdfUrl?: string | null } | null
  if (!report?.pdfUrl) {
    return new Response('PDF not generated yet', { status: 404 })
  }

  const pdfRes = await fetch(`${process.env.API_URL}${report.pdfUrl}`, { cache: 'no-store' })
  if (!pdfRes.ok || !pdfRes.body) {
    return new Response('PDF unavailable', { status: pdfRes.status || 502 })
  }

  return new Response(pdfRes.body, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="report-${id}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
