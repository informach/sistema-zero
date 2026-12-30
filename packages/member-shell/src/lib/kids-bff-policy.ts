import { type KidsSessionClaim, normalizePolicyPath } from '@sistemazero/core/security'

/**
 * Rotas que dispensam a prova da sessão do documento (`x-sz-session`) e valem para os DOIS
 * públicos. O beacon de erro de cliente sai também do `global-error` e de páginas sem a meta
 * da sessão; recusado, o erro da área dos pais nunca chegava ao Sentry. A mesma origem
 * continua obrigatória (anti-CSRF do proxy).
 */
export function kidsBffRouteSkipsSessionProof(rawPath: string, method: string): boolean {
  return method === 'POST' && normalizePolicyPath(rawPath) === '/api/client-error'
}

/**
 * MP-45: as rotas da sala de jogo que a criança (sessão de aluno) usa, caminho a caminho, cada uma
 * com o método. Abrir a sala do próprio jogo, convidar, decidir e tirar (quem hospeda), pedir para
 * entrar, ver e cancelar o pedido, os lugares, o jogo da sala, denunciar e sair. As rotas do
 * responsável (`/api/multiplayer/responsavel/*`) nunca. Quem pode abrir ou jogar continua sendo só a
 * regra do serviço (`HostingPolicy`): este filtro só limita o que a sessão da criança alcança.
 */
const MP_UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
const KIDS_MULTIPLAYER_ROUTES: readonly { method: string; pattern: RegExp }[] = [
  { method: 'POST', pattern: /^\/api\/multiplayer\/salas$/ },
  {
    method: 'POST',
    pattern: new RegExp(
      `^/api/multiplayer/salas/${MP_UUID}/(entrada|fim|convite|denuncia|ambiente-python|jogo-pro)$`,
    ),
  },
  {
    method: 'GET',
    // MP-63: `como-acabou` é a tela de fim de quem teve lugar (a borda já deixa o `outcome`).
    pattern: new RegExp(
      `^/api/multiplayer/salas/${MP_UUID}/(jogo|pedidos|participantes|lugares|como-acabou)$`,
    ),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/api/multiplayer/salas/${MP_UUID}/pedidos/${MP_UUID}/(aprovar|recusar)$`),
  },
  {
    method: 'POST',
    pattern: new RegExp(`^/api/multiplayer/salas/${MP_UUID}/participantes/${MP_UUID}/expulsar$`),
  },
  { method: 'POST', pattern: /^\/api\/multiplayer\/convites\/(consulta|pedido)$/ },
  { method: 'GET', pattern: new RegExp(`^/api/multiplayer/pedidos/${MP_UUID}$`) },
  { method: 'POST', pattern: new RegExp(`^/api/multiplayer/pedidos/${MP_UUID}/cancelar$`) },
]

/**
 * Superfície HTTP do app. Também cobre handlers que usam serviços por HMAC. O contexto Kids é sempre
 * da criança (aluno ou crachá) desde a camada 3 do corte; ele fica na assinatura para quem chama.
 */
export function kidsMayUseBff(
  kids: KidsSessionClaim,
  rawPath: string,
  method: string,
  subject: string,
): boolean {
  // Caminho canônico, como no Gateway: `//` e `%xx` não podem mudar de área.
  const pathname = normalizePolicyPath(rawPath)
  if (!pathname) return false
  if (kidsBffRouteSkipsSessionProof(pathname, method)) return true
  // Lote K: o tablet da escola (`/api/escola/*`) não usa a sessão do Kids: cada handler confere o
  // aparelho e a sessão do crachá nos cookies próprios. Uma sessão do Kids esquecida no navegador
  // não abre nem fecha nada lá.
  if (
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/api/study/') ||
    pathname.startsWith('/api/escola/') ||
    // MP-46: as rotas do convidado usam só o cookie próprio dele; a sessão da criança esquecida
    // no navegador não passa por elas (o handler nunca a lê).
    pathname.startsWith('/api/convidado/') ||
    pathname === '/api/onboarding/events'
  )
    return true
  // Corte da área dos pais (camada 3, 06/12/2026): o responsável não tem mais sessão no Kids; só a
  // criança (aluno) usa o BFF com contexto Kids.
  if (pathname.startsWith('/api/profiles'))
    return method === 'PATCH' && pathname === `/api/profiles/${subject}`
  if (pathname.startsWith('/api/multiplayer/'))
    return (
      kids.kind === 'student' &&
      KIDS_MULTIPLAYER_ROUTES.some(
        (route) => route.method === method && route.pattern.test(pathname),
      )
    )
  const adultOnly =
    pathname.startsWith('/api/parents/') ||
    pathname.startsWith('/api/payments/') ||
    pathname === '/api/commerce' ||
    pathname.startsWith('/api/commerce/') ||
    pathname.startsWith('/api/helpdesk/portal/')
  return !adultOnly
}
