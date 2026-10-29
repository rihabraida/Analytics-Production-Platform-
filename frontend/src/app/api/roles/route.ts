import { auth } from '@/lib/auth'

async function token() {
  const session = await auth()
  return session?.accessToken
}

export async function GET() {
  const t = await token()
  if (!t) return Response.json([], { status: 401 })

  const res = await fetch(`${process.env.API_URL}/api/roles`, {
    headers: { 'Authorization': `Bearer ${t}` },
    cache: 'no-store',
  })
  if (!res.ok) return Response.json([], { status: res.status })

  const data = await res.json()
  const normalized = (Array.isArray(data) ? data : []).map((r: any) => ({
    id:                 String(r.id),
    value:              r.name?.toUpperCase() ?? '',
    label:              (r.name?.[0]?.toUpperCase() ?? '') + (r.name?.slice(1) ?? ''),
    description:        r.description,
    defaultPermissions: (r.permissionIds ?? []).map(String),
  }))

  return Response.json(normalized)
}

export async function POST(req: Request) {
  const t = await token()
  if (!t) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const res = await fetch(`${process.env.API_URL}/api/roles`, {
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
