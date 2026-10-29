import { auth } from '@/lib/auth'

async function token() {
  const session = await auth()
  return session?.accessToken
}

export async function POST(req: Request) {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const res = await fetch(`${process.env.API_URL}/api/permissions`, {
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

export async function GET() {
  const t = await token()
  if (!t) return Response.json([], { status: 401 })

  const res = await fetch(`${process.env.API_URL}/api/permissions`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${t}`,
    },
    cache: 'no-store',
  })
  if (!res.ok) return Response.json([], { status: res.status })

  const data = await res.json()
  const normalized = (Array.isArray(data) ? data : []).map((p: any) => ({
    id:          String(p.id),
    action:      p.action,
    label:       p.action.replace(/[_:]/g, ' '),
    description: p.description,
    group:       p.action.split(':')[1] ?? 'General',
  }))

  return Response.json(normalized)
}
