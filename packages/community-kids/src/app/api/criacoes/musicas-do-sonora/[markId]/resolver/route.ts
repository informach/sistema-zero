import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// As músicas do Sonora (29/12/2026): o aparelho apagou a tirada vencida ou a criança trouxe de volta.
export const { POST } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
  tool: 'sonora',
}).resolve
