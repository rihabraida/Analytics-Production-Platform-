import { auth } from '@/lib/auth'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const date = url.searchParams.get('date')
  const target = `${process.env.API_URL}/api/reagent-entries${date ? `?date=${encodeURIComponent(date)}` : ''}`

  const res = await fetch(target, { cache: 'no-store' })
  const data = await res.json().catch(() => (date ? null : []))
  return Response.json(data, { status: res.status })
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.accessToken) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const res = await fetch(`${process.env.API_URL}/api/reagent-entries`, {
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

export async function PUT(req: Request) {
  const session = await auth()
  if (!session?.accessToken) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const res = await fetch(`${process.env.API_URL}/api/reagent-entries`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.accessToken}`,
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
