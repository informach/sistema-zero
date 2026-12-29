import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// As músicas do Sonora (29/12/2026): as marcas abertas (as tiradas).
export const { GET } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
  tool: 'sonora',
}).list
