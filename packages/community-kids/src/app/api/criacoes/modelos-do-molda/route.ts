import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// Os modelos do Molda (galeria "Meus modelos" da Faísca, 19/12/2026): as marcas abertas (tirados e nomes novos do responsável).
export const { GET } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
  tool: 'molda',
}).list
