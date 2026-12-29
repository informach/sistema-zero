import { createStudioGameMarksRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { shell } from '@/server/shell-context'

// As ideias do Pensa (galeria "Minhas ideias" da Faísca, 19/12/2026): as marcas abertas (tirados e nomes novos do responsável).
export const { GET } = createStudioGameMarksRoutes({
  session: shell.session,
  gateway: shell.gateway,
  tool: 'pensa',
}).list
