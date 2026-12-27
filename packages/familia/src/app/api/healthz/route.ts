import { shell } from '@/server/shell'
import { createLoginWarmup } from '@/server/warm-login'

export const dynamic = 'force-dynamic'

// A imagem escuta em ::. O Railway consulta esta rota antes de trocar a réplica.
const warmLogin =
  process.env.NODE_ENV === 'production' && process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'
    ? createLoginWarmup(process.env.PORT)
    : null

export async function GET() {
  if (warmLogin) await warmLogin()
  return shell.routes.healthz.GET()
}
