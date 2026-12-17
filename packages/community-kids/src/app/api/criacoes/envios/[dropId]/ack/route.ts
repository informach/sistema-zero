import { createCreationDropsRoutes } from '@sistemazero/member-shell/routes/guardian-creations'
import { shell } from '@/server/shell-context'

// A ferramenta trouxe o arquivo do responsável: confirma e o BFF apaga o arquivo guardado.
export const { POST } = createCreationDropsRoutes({
  session: shell.session,
  gateway: shell.gateway,
}).ack
