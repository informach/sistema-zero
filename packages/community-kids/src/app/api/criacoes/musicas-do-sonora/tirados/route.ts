import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// As músicas do Sonora (29/12/2026): o "Tirar daqui" da galeria (depois do Desfazer).
export const { POST } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
  tool: 'sonora',
}).remove
