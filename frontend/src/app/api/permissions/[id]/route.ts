import { auth } from '@/lib/auth'

type Ctx = { params: Promise<{ id: string }> }

async function token() {
  const session = await auth()
  return session?.accessToken
}

export async function PATCH(req: Request, { params }: Ctx) {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()

  const res = await fetch(`${process.env.API_URL}/api/permissions/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${t}`,
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function GET(_req: Request, { params }: Ctx) {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const res = await fetch(`${process.env.API_URL}/api/permissions/${id}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${t}`,
    },
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const res = await fetch(`${process.env.API_URL}/api/permissions/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${t}`,
    },
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
