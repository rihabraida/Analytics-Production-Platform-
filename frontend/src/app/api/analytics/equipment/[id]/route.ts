import { auth } from '@/lib/auth'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const { searchParams } = new URL(req.url)
  const session = await auth()

  const url = `${process.env.API_URL}/api/analytics/equipment/${id}?${searchParams.toString()}`

  const res = await fetch(url, {
    cache: 'no-store',
    headers: session?.accessToken
      ? { Authorization: `Bearer ${session.accessToken}` }
      : undefined,
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
