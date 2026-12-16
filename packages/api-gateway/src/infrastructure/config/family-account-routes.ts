import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * A conta do Família cuidando das crianças extras da mensalidade (proposta Família: "Remover um
 * extra interrompe a renovação daquele componente e mantém o período pago") e da autorização do
 * crédito do curso avulso para o outro adulto (passo 7), e da assinatura do pacote pela conta
 * ("Um único pacote, vendido por duas portas": a cotação, o pedido e o estado) e da biblioteca
 * avulsa para quem não assina (a vitrine e a cotação). JWT de conta ativa,
 * sem papel: o funil exige a sessão regular própria do adulto (recusa perfil, Kids, suporte e
 * desktop), lê a família pelo Auth e pede login recente para retirar a extra e para mudar a autorização. Token Kids nunca chega
 * (o segmento `internal` é negado pela política Kids). Token interno do funil injetado e caminho
 * reescrito para `/api/internal/family-account/:action`.
 */
export function familyAccountGatewayRoutes(input: { funnelInternalToken: string }): Route[] {
  const transforms: Route['transforms'] = [
    {
      type: 'header-inject',
      options: { headers: { 'x-internal-token': input.funnelInternalToken } },
    },
    { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
  ]
  const route = (action: string, max: number, extra: Partial<Route> = {}): Route => ({
    id: `funnel-family-account-${action}`,
    methods: ['POST'],
    pathPattern: `/funnel/internal/family-account/${action}`,
    service: 'funnel',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms,
    maxBodyBytes: 2048,
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
    ...extra,
  })
  return [
    route('recurring-riders', 120),
    // Retirar pede ao Payments o valor novo depois: a resposta só grava o pedido.
    route('recurring-rider-leave', 20, { audit: {} }),
    // Crédito do curso avulso, passo 7: o titular autoriza o outro adulto da família.
    route('course-credits', 120),
    route('course-credit-authorize', 20, { audit: {} }),
    route('course-credit-authorization-revoke', 20, { audit: {} }),
    // Assinatura do pacote pela conta: a cotação (Auth, Members e Catalog na mesma chamada).
    route('subscribe-quote', 30, { timeoutMs: 20_000 }),
    // O pedido: Catalog (reservar a cotação), Members, Auth e Payments (crédito e cobrança) na
    // mesma chamada; pagador e cartão tokenizado passam de 2 KiB. A mesma chave retoma o pedido.
    route('subscribe-order', 10, { maxBodyBytes: 8192, timeoutMs: 45_000, audit: {} }),
    // Acompanhar o pedido e mostrar o Pix enquanto a família paga (a tela consulta seguido).
    route('subscribe-status', 120),
    // Biblioteca avulsa para quem não assina: a vitrine (Auth, Members e Catalog) e a cotação.
    // O pedido e o acompanhamento são o `subscribe-order`/`subscribe-status` acima.
    route('library-offers', 120, { timeoutMs: 20_000 }),
    route('library-quote', 30, { timeoutMs: 20_000 }),
    // Ingresso da oficina oficial (Etapa 4): a cotação reserva a vaga no Members (Auth antes); o
    // pedido relê a reserva e cobra no Payments. O estado é o `subscribe-status`.
    route('workshop-quote', 30, { timeoutMs: 20_000 }),
    route('workshop-order', 10, { maxBodyBytes: 8192, timeoutMs: 45_000, audit: {} }),
    // A turma exclusiva: a cotação reserva a turma inteira; o pedido cobra.
    route('workshop-group-quote', 30, { timeoutMs: 20_000 }),
    route('workshop-group-order', 10, { maxBodyBytes: 8192, timeoutMs: 45_000, audit: {} }),
    // A desistência da turma exclusiva em até 7 dias: o Members libera e o Payments devolve na
    // mesma chamada (a fila retoma o que ficar pendente).
    route('workshop-group-withdraw', 5, { timeoutMs: 45_000, audit: {} }),
    // Criança extra depois de assinar (Mesa da família, lote 6): só quem paga a assinatura, com
    // login recente (o funil confere). A cotação lê Auth, Members, o banco do funil e o Catalog;
    // o pedido reserva a cotação e cobra uma vez. O estado é o `subscribe-status`.
    route('extra-quote', 30, { timeoutMs: 20_000, audit: {} }),
    route('extra-order', 10, { maxBodyBytes: 8192, timeoutMs: 45_000, audit: {} }),
  ]
}
