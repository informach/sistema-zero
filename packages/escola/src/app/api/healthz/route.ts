// Atalho: a lógica vive no @sistemazero/member-shell (createShellRoutes). Healthcheck do Railway.
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

export const { GET } = shell.routes.healthz
