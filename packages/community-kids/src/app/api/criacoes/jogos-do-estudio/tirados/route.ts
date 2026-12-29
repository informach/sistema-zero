import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// "Tirar daqui" na galeria do Estúdio da Faísca: o jogo fica guardado 30 dias para o responsável.
export const { POST } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
}).remove
