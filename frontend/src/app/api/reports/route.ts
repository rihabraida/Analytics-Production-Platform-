import { auth } from '@/lib/auth'

export async function GET() {
  const res = await fetch(`${process.env.API_URL}/api/reports`, { cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.accessToken) {
    console.error('[api/reports POST] no session — user is not logged in or cookie is stale')
    return Response.json(
      { message: 'Unauthorized — no session. Try logging out and back in.' },
      { status: 401 },
    )
  }

  const body = await req.json()
  const res = await fetch(`${process.env.API_URL}/api/reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.accessToken}`,
    },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error(`[api/reports POST] backend ${res.status}:`, data)
  }
  return Response.json(data, { status: res.status })
}
