import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/**
 * "Confirme que é você" (Mesa da família, lote 7, 17/12/2026, prancha `Confirmar`): a ação
 * sensível que recebe `PARENT_REAUTH_REQUIRED` abre o diálogo por cima da tela
 * (`components/familia/confirmar/confirmar-dialogo.tsx`); a página `/minha-familia/confirmar` fica
 * como reserva, com o mesmo desenho. Só regras puras: os Client Components importam daqui.
 *
 * A lista é FECHADA: a página lê `?acao=` por ela (fora da lista, a frase geral) e o nome da criança
 * nunca vai no endereço (só o diálogo, que já está na tela que tem o nome, diz a criança).
 */
const FRASES = {
  'convidar-adulto': {
    com: (nome: string) => `convidar um adulto para acompanhar ${nome}`,
    sem: 'convidar um adulto para acompanhar as crianças',
  },
  'mudar-permissoes': {
    com: (nome: string) => `mudar o que um adulto da casa pode fazer por ${nome}`,
    sem: 'mudar o que um adulto da casa pode fazer',
  },
  'encerrar-acesso-adulto': {
    com: (nome: string) => `encerrar o acesso de um adulto ao perfil de ${nome}`,
    sem: 'encerrar o acesso de um adulto da casa',
  },
  'retirar-convite': {
    com: (nome: string) => `retirar um convite para acompanhar ${nome}`,
    sem: 'retirar um convite para acompanhar as crianças',
  },
  'excluir-perfil': {
    com: (nome: string) => `excluir o perfil de ${nome}`,
    sem: 'excluir o perfil de uma criança',
  },
  'desistir-exclusao': {
    com: (nome: string) => `desistir da exclusão do perfil de ${nome}`,
    sem: 'desistir da exclusão de um perfil',
  },
  'mudar-perfil': {
    com: (nome: string) => `salvar uma mudança no perfil de ${nome}`,
    sem: 'salvar uma mudança no perfil de uma criança',
  },
  'ligar-fala': {
    com: (nome: string) => `ligar a fala no perfil de ${nome}`,
    sem: 'ligar a fala no perfil de uma criança',
  },
  'declarar-idade': {
    com: (nome: string) => `registrar a data de nascimento de ${nome}`,
    sem: 'registrar a data de nascimento de uma criança',
  },
  'mudar-assinatura': { sem: 'mudar a assinatura da família' },
  'incluir-extra': { sem: 'incluir uma criança extra na mensalidade' },
  'retirar-extra': { sem: 'retirar uma criança extra da mensalidade' },
  'credito-curso': { sem: 'mudar quem pode usar o crédito de um curso' },
  'autorizar-aparelho': {
    com: (nome: string) => `autorizar um aparelho para ${nome}`,
    sem: 'autorizar um aparelho para uma criança',
  },
  'mudar-aparelho': {
    com: (nome: string) => `mudar o acesso de um aparelho de ${nome}`,
    sem: 'mudar o acesso de um aparelho',
  },
  'mudar-autorizacao': {
    com: (nome: string) => `mudar uma autorização de ${nome}`,
    sem: 'mudar uma autorização de uma criança',
  },
  'turma-oficina': { sem: 'desistir de uma turma de oficina' },
  'cadastrar-crianca': { sem: 'cadastrar o perfil de uma criança' },
} as const satisfies Record<string, { com?: (nome: string) => string; sem: string }>

export type AcaoDeConfirmar = keyof typeof FRASES

/** As ações que pedem a confirmação, na ordem da lista. */
export const ACOES_DE_CONFIRMAR = Object.keys(FRASES) as AcaoDeConfirmar[]

/** O que a tela pede: a ação (ou `null`, a frase geral) e a criança pelo nome, quando a tela tem. */
export type PedidoDeConfirmacao = { tipo: AcaoDeConfirmar | null; crianca?: string | null }

/** A frase de quando a ação não é conhecida (`?acao=` torto ou ausente). */
export const PEDIDO_GERAL = 'Você pediu uma mudança que precisa desta confirmação.'

/** O texto fixo do diálogo e da página. */
export const CONFIRMAR_TEXTOS = {
  titulo: 'Confirme que é você',
  porque:
    'Para excluir um perfil, mudar a assinatura ou convidar um adulto, a gente confirma que é você.',
  validade: 'A confirmação vale por 15 minutos neste aparelho.',
  pronto: 'Pronto, pode continuar.',
  agoraNao: 'Agora não',
  abrir: 'Confirmar que é você',
} as const

/**
 * "Agora não": botão no diálogo, link de volta na página reserva. Mora aqui (e não no componente
 * cliente) porque a página do servidor também usa: constante de módulo cliente vira referência.
 */
export const AGORA_NAO_CLASSE = 'sz-btn-quiet min-h-11 w-full'

/** `?acao=` pela lista fechada: o resto (vazio, outro texto, outro tipo) é `null`. */
export function readAcao(value: unknown): AcaoDeConfirmar | null {
  if (typeof value !== 'string') return null
  return Object.hasOwn(FRASES, value) ? (value as AcaoDeConfirmar) : null
}

/** O nome como a tela o tem, sem espaços sobrando; vazio ou comprido demais não entra. */
function nomeDaCrianca(value: string | null | undefined): string | null {
  const nome = value?.replace(/\s+/g, ' ').trim() ?? ''
  return nome && nome.length <= 60 ? nome : null
}

/** A parte em destaque ("convidar um adulto para acompanhar Theo"); `null` sem ação conhecida. */
export function oQueFoiPedido(pedido: PedidoDeConfirmacao): string | null {
  const tipo = readAcao(pedido.tipo)
  if (!tipo) return null
  const frase: { com?: (nome: string) => string; sem: string } = FRASES[tipo]
  const nome = nomeDaCrianca(pedido.crianca)
  return nome && frase.com ? frase.com(nome) : frase.sem
}

/** A frase inteira: "Você pediu: convidar um adulto para acompanhar Theo." ou a geral. */
export function fraseDoPedido(pedido: PedidoDeConfirmacao): string {
  const acao = oQueFoiPedido(pedido)
  return acao ? `Você pediu: ${acao}.` : PEDIDO_GERAL
}

/** Áreas que pedem a confirmação: Minha família e a Conta (a mensalidade, em Compras). */
const CONFIRM_ROOTS = [FAMILIA_ROUTES.minhaFamilia, FAMILIA_ROUTES.conta] as const

/**
 * Para onde voltar depois de confirmar: só caminhos internos de Minha família ou da Conta (nada
 * de outro site, `//`, barra invertida ou da própria página de confirmar). O resto volta ao Resumo.
 */
export function safeConfirmNext(value: unknown): string {
  const fallback = FAMILIA_ROUTES.minhaFamilia
  if (
    typeof value !== 'string' ||
    value.length > 512 ||
    value.includes('\\') ||
    value.startsWith('//')
  )
    return fallback
  if (/[\r\n\t]/.test(value)) return fallback
  const path = value.split(/[?#]/, 1)[0] ?? ''
  if (/%(?:2e|2f|5c)/i.test(path) || path.split('/').some((part) => part === '.' || part === '..'))
    return fallback
  const root = CONFIRM_ROOTS.find((item) => value.startsWith(item))
  if (!root) return fallback
  const rest = value.slice(root.length)
  if (rest && !/^[/?#]/.test(rest)) return fallback
  if (root === fallback && /^\/confirmar(?:[/?#]|$)/.test(rest)) return fallback
  return value
}

/**
 * O endereço da página reserva (sem JavaScript, ou aberta por um link antigo): `next` passa por
 * `safeConfirmNext` e a ação, pela lista. O nome da criança não vai no endereço.
 */
export function confirmarHref(next: string, acao?: AcaoDeConfirmar | null): string {
  const query = new URLSearchParams({ next: safeConfirmNext(next) })
  const tipo = readAcao(acao)
  if (tipo) query.set('acao', tipo)
  return `${FAMILIA_ROUTES.confirmar}?${query}`
}

/** Onde a pessoa está agora (caminho e busca), para voltar a ela depois da página reserva. */
export function aquiAgora(fallback: string = FAMILIA_ROUTES.minhaFamilia): string {
  if (typeof window === 'undefined') return fallback
  return `${window.location.pathname}${window.location.search}`
}
