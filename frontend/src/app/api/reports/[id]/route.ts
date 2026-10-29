import { auth } from '@/lib/auth'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const res = await fetch(`${process.env.API_URL}/api/reports/${id}`, { cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth()
  if (!session?.accessToken) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const res = await fetch(`${process.env.API_URL}/api/reports/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${session.accessToken}` },
  })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
