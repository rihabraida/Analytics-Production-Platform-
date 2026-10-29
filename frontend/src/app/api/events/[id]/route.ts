import { auth } from '@/lib/auth'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth()
  if (!session?.accessToken) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()

  const res = await fetch(`${process.env.API_URL}/api/events/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.accessToken}`,
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const res = await fetch(`${process.env.API_URL}/api/events/${id}`, { cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
