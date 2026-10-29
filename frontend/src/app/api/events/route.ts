import { auth } from '@/lib/auth'

export async function GET() {
  const res = await fetch(`${process.env.API_URL}/api/events`, {
    cache: 'no-store',
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}

export async function POST(req: Request) {
  const session = await auth()
  const body = await req.json()

  if (!session?.accessToken) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const res = await fetch(`${process.env.API_URL}/api/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.accessToken}`,
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
