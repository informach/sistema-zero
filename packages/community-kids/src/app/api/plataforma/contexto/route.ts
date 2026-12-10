import { NextResponse } from 'next/server'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!(await getSession()))
    return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401, headers })
  const context = await getKidsPlatformContext()
  return NextResponse.json(context, { headers })
}
