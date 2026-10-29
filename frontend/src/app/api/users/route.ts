import { auth } from '@/lib/auth'

async function token() {
  const session = await auth()
  return session?.accessToken
}

export async function GET() {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const res = await fetch(`${process.env.API_URL}/api/users`, {
    headers: { 'Authorization': `Bearer ${t}` },
    cache: 'no-store',
  })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function POST(req: Request) {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const res = await fetch(`${process.env.API_URL}/api/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${t}`,
    },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function PATCH(req: Request) {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const res = await fetch(`${process.env.API_URL}/api/users`, {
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

export async function DELETE(req: Request) {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const res = await fetch(`${process.env.API_URL}/api/users`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${t}`,
    },
  })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
