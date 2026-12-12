import 'server-only'
import { createShellContext } from '@sistemazero/member-shell/server/shell-context'

/**
 * Instância ÚNICA do shell deste app (community = vitrine ADULTA, cookies
 * `sz_member_*`). Os módulos em `src/server/*` e `src/lib/cookies.ts` são shims
 * que re-exportam daqui — páginas/handlers seguem importando `@/server/...`.
 * O Turbopack re-executa este wrapper em cada bundle com a MESMA config
 * (determinístico); estado compartilhado real vive em `globalThis` no shell.
 */
export const shell = createShellContext({
  cookieBase: 'sz_member',
  audience: 'adult',
  serviceName: '@sistemazero/familia',
  // Os cursos para pais (produto do Kids) são vendidos aqui pela oferta de cada curso (#32).
  parentCourseSales: true,
  // A conexão do Estúdio com o OpenRouter mora na Conta do Família (#32).
  studioOpenRouterPaths: { callback: '/api/familia/openrouter/callback', returnTo: '/conta' },
})
