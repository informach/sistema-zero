import { createLoginWarmup } from '@sistemazero/member-shell/server/warm-login'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

const warmLogin = createLoginWarmup('familia', process.env)

export async function GET() {
  if (warmLogin) await warmLogin()
  return shell.routes.healthz.GET()
}
