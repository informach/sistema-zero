import { createCreationDropsRoutes } from '@sistemazero/member-shell/routes/guardian-creations'
import { shell } from '@/server/shell-context'

// "Trazer arquivo para a criança" (16/12/2026): os arquivos que o responsável mandou e esperam.
export const { GET } = createCreationDropsRoutes({
  session: shell.session,
  gateway: shell.gateway,
}).list
