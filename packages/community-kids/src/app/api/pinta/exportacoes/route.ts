import { createCreationExportsRoutes } from '@sistemazero/member-shell/routes/creation-exports'
import { shell } from '@/server/shell-context'

// O selo "Imagem" do Meu acervo do Construtor: a imagem que a criança baixou do Pinta (só o formato
// e a data vão para a conta).
export const { POST } = createCreationExportsRoutes({
  session: shell.session,
  gateway: shell.gateway,
})
