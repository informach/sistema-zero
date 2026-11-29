import { classicShellHostResponse } from '@sistemazero/member-shell/lib/studio-classic-shell-host'

export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  return classicShellHostResponse(request, process.env)
}

export { GET as HEAD, GET as POST, GET as PUT, GET as PATCH, GET as DELETE, GET as OPTIONS }
