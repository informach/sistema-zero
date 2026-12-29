import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// Os desenhos do Pinta (galeria do Pinta da Faísca, 19/12/2026): o aparelho apagou o tirado vencido ou aplicou o nome novo.
export const { POST } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
  tool: 'pinta',
}).resolve
