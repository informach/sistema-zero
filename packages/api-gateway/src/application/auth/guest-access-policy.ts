import { normalizePolicyPath } from '@sistemazero/core/security'

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'

/**
 * O que o token do CONVIDADO gratuito do Multiplayer alcança (Etapa 5.4, claim `guest`): só o
 * próprio perfil, o convite (consultar e pedir a entrada, e ver o próprio pedido) e a sala em que
 * tem lugar (lugar, conexão, o jogo da sala e a denúncia). Caminho a caminho, cada um com o seu
 * método. Fica de fora TODO o resto: curso, editor, publicação, recompensas, compras, Hub,
 * Arquipélago, área dos pais, abrir ou fechar sala, gerar convite, decidir pedidos, expulsar e as
 * rotas do responsável. O socket não passa por aqui: entra pelo bilhete curto que o `connect` dá.
 *
 * ⚠️ Compara o caminho CANÔNICO (`normalizePolicyPath`), antes da reescrita de prefixo da rota.
 * Caminho ambíguo nega. Os serviços ainda conferem posse, pedido aprovado e lugar.
 */
const GUEST_ROUTES: readonly { method: string; pattern: RegExp }[] = [
  { method: 'GET', pattern: /^\/auth\/guest\/me$/ },
  { method: 'POST', pattern: /^\/multiplayer\/v1\/invitations\/(resolve|request)$/ },
  { method: 'GET', pattern: new RegExp(`^/multiplayer/v1/admissions/${UUID}$`) },
  // MP-46: cancelar o próprio pedido e ver os lugares da sala em que tem lugar.
  { method: 'POST', pattern: new RegExp(`^/multiplayer/v1/admissions/${UUID}/cancel$`) },
  // MP-63: como a sala acabou (a tela de fim), na sala em que teve lugar.
  { method: 'GET', pattern: new RegExp(`^/multiplayer/v1/rooms/${UUID}/(roster|outcome)$`) },
  {
    method: 'POST',
    pattern: new RegExp(`^/multiplayer/v1/rooms/${UUID}/(seats|connect|reports)$`),
  },
  { method: 'GET', pattern: new RegExp(`^/multiplayer/v1/rooms/${UUID}/artifact$`) },
]

export function guestMayAccess(rawPath: string, method: string): boolean {
  const pathname = normalizePolicyPath(rawPath)
  if (!pathname) return false
  return GUEST_ROUTES.some((route) => route.method === method && route.pattern.test(pathname))
}
