import { auth } from '@/lib/auth'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const res = await fetch(`${process.env.API_URL}/api/shifts/${id}`, { cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.accessToken) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  const body = await req.json()

  const res = await fetch(`${process.env.API_URL}/api/shifts/${id}`, {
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

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.accessToken) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params

  const res = await fetch(`${process.env.API_URL}/api/shifts/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${session.accessToken}` },
  })

  if (res.status === 204) return new Response(null, { status: 204 })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
