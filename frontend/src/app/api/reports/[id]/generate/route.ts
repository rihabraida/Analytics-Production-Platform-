import { auth } from '@/lib/auth'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth()
  if (!session?.accessToken) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }

  // PDF generation is synchronous on the backend — give it a generous timeout.
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 90_000)

  try {
    const res = await fetch(`${process.env.API_URL}/api/reports/${id}/generate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.accessToken}` },
      signal: controller.signal,
    })
    const data = await res.json().catch(() => ({}))
    return Response.json(data, { status: res.status })
  } catch (err) {
    return Response.json(
      { message: err instanceof Error ? err.message : 'Generation failed' },
      { status: 500 },
    )
  } finally {
    clearTimeout(timeout)
  }
}
