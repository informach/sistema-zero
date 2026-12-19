import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// Os modelos do Molda (galeria "Meus modelos" da Faísca, 19/12/2026): o aparelho apagou o tirado vencido ou aplicou o nome novo.
export const { POST } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
  tool: 'molda',
}).resolve
