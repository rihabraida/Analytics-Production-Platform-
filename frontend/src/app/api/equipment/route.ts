import { auth } from '@/lib/auth'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const areaId = searchParams.get('areaId')
  const query = areaId ? `?areaId=${encodeURIComponent(areaId)}` : ''

  const res = await fetch(`${process.env.API_URL}/api/equipment${query}`, {
    cache: 'no-store',
  })

  const data = await res.json()
  return Response.json(data, { status: res.status })
}

export async function POST(req: Request) {
  const session = await auth()
  const body = await req.json()

  const res = await fetch(`${process.env.API_URL}/api/equipment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(session?.accessToken && { Authorization: `Bearer ${session.accessToken}` }),
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))
  return Response.json(data, { status: res.status })
}
