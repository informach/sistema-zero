import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// O aparelho apagou o jogo tirado de vez ou aplicou o nome novo que o responsável escolheu.
export const { POST } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
}).resolve
