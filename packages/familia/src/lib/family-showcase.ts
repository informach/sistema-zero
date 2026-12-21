import {
  type FamilyShowcaseItem,
  type FamilyShowcaseView,
  FamilyShowcaseViewSchema,
} from '@sistemazero/core/family-membership'

/**
 * Mural "Da minha família" (proposta Família, tela "Criar jogos: Mural"). Regras puras da tela:
 * o que a leitura do Hub virou, a legenda de cada cartão, o destino do jogo e o recado do cadeado.
 * Quem decide quem é da família é o Hub (com o Auth); aqui nada amplia o que veio.
 */

export type FamilyShowcaseState =
  | { kind: 'ready'; view: FamilyShowcaseView }
  /** 403: a sessão não é a regular de um adulto (suporte, perfil). */
  | { kind: 'refused' }
  | { kind: 'classification' }
  /** Hub ou Auth fora do ar, resposta fora do contrato, rede. */
  | { kind: 'unavailable' }

export function readFamilyShowcase(
  response: { status: number; body: unknown } | null,
): FamilyShowcaseState {
  if (!response) return { kind: 'unavailable' }
  const { body } = response
  if (
    response.status === 409 &&
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof body.error === 'object' &&
    body.error !== null &&
    'code' in body.error &&
    body.error.code === 'HUB_SUBJECT_CLASSIFICATION_REQUIRED'
  )
    return { kind: 'classification' }
  if (response.status === 403) return { kind: 'refused' }
  if (response.status !== 200) return { kind: 'unavailable' }
  const parsed = FamilyShowcaseViewSchema.safeParse(response.body)
  return parsed.success ? { kind: 'ready', view: parsed.data } : { kind: 'unavailable' }
}

const TIME_ZONE = 'America/Sao_Paulo'

/** "3 de dez." no ano corrente; "3 de dez. de 2025" fora dele (dia civil de São Paulo). */
export function publishedDayText(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const year = (d: Date) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, year: 'numeric' }).format(d)
  const sameYear = year(date) === year(now)
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date)
}

/** "Mariana · seu projeto" para o próprio adulto; senão "Theo · publicado em 3 de dez.". */
export function familyShowcaseCaption(item: FamilyShowcaseItem, now: Date = new Date()): string {
  return item.isViewer
    ? `${item.displayName} · seu projeto`
    : `${item.displayName} · publicado em ${publishedDayText(item.createdAt, now)}`
}

/**
 * O jogo do adulto abre no próprio Família (`/jogar`); o da criança abre no Kids, onde ele foi
 * publicado. Sem o endereço do Kids configurado, o cartão da criança fica sem link (nunca um
 * link quebrado).
 */
export function familyShowcaseHref(
  item: FamilyShowcaseItem,
  kidsBase: string | null,
): string | null {
  const path = `/jogar/${encodeURIComponent(item.playId)}`
  if (item.authorKind === 'adult') return path
  if (!kidsBase) return null
  return new URL(path, kidsBase).toString()
}

const NEUTRAL = 'Criador(a)'

/**
 * "Só os adultos da sua família veem esta aba. Os projetos de Theo e Lia não aparecem para
 * outros pais." Os nomes são os apelidos das crianças que já aparecem no Mural; sem nenhum, a
 * frase fala das crianças da família.
 */
export function familyShowcaseLockNote(items: readonly FamilyShowcaseItem[]): string {
  const names = [
    ...new Set(
      items
        .filter((item) => item.authorKind === 'child' && item.displayName !== NEUTRAL)
        .map((item) => item.displayName),
    ),
  ]
  const whose =
    names.length > 0
      ? `Os projetos de ${new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(names)}`
      : 'Os projetos das crianças da família'
  return `Só os adultos da sua família veem esta aba. ${whose} não aparecem para outras famílias.`
}

/** A capa sem imagem: um degradê estável por jogo (decorativo, nunca diz o que o jogo é). */
export const FAMILY_SHOWCASE_GRADIENTS = [
  'from-[#1b5cf3] to-[#0f2f8f]',
  'from-[#0e9f6e] to-[#07664a]',
  'from-[#e08a00] to-[#a65c00]',
  'from-[#7b52d6] to-[#4b2bb3]',
  'from-[#c23b78] to-[#8a1d55]',
  'from-[#121a30] to-[#2d3a66]',
] as const

export function familyShowcaseGradient(playId: string): string {
  let sum = 0
  for (const char of playId) sum = (sum + char.charCodeAt(0)) % 997
  return FAMILY_SHOWCASE_GRADIENTS[sum % FAMILY_SHOWCASE_GRADIENTS.length] as string
}

// ── Mesa da família, lote 5 (16/12/2026, prancha Mural) ──────────────────────────────────

/** Quantos jogos dos adultos da comunidade aparecem embaixo da aba "Da minha família". */
export const MURAL_ADULTOS_NA_FAMILIA = 4

/** Um pedido do Mural esperando o responsável (das decisões da família). */
export interface MuralPedido {
  profileId: string
  name: string
  pedidoId: string
  titulo: string
}

/** "Publicado hoje", "Publicado ontem" ou "Publicado em 9 de dezembro" (dia civil de São Paulo). */
export function publicadoTexto(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return 'Publicado'
  const dia = (d: Date) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d)
  const dias = Math.round(
    (Date.parse(`${dia(now)}T00:00:00Z`) - Date.parse(`${dia(date)}T00:00:00Z`)) / 86_400_000,
  )
  if (dias <= 0) return 'Publicado hoje'
  if (dias === 1) return 'Publicado ontem'
  const ano = (d: Date) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, year: 'numeric' }).format(d)
  return `Publicado em ${new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'long',
    ...(ano(date) === ano(now) ? {} : { year: 'numeric' }),
  }).format(date)}`
}

/** "14 jogadas" (só com o número vindo do Hub; o Hub de antes não manda e a frase some). */
export function jogadasTexto(playsCount: number | undefined): string | null {
  if (typeof playsCount !== 'number') return null
  return `${playsCount} ${playsCount === 1 ? 'jogada' : 'jogadas'}`
}

/**
 * A linha de baixo do cartão da família: "Publicado hoje · abre no Kids" (criança) ou
 * "Publicado em 2 de dezembro · 31 jogadas" (adulto, com as jogadas quando o Hub as manda).
 */
export function legendaDoCartao(item: FamilyShowcaseItem, now: Date = new Date()): string {
  const quando = publicadoTexto(item.createdAt, now)
  if (item.authorKind === 'child') return `${quando} · abre no Kids`
  const jogadas = jogadasTexto(item.playsCount)
  return jogadas ? `${quando} · ${jogadas}` : quando
}

/** Uma pessoa da casa no filtro do Mural (só quem tem jogo na página lida). */
export interface PessoaDoMural {
  /** `adult:<id>` ou `child:<id>`: o valor de `?pessoa=`. */
  chave: string
  nome: string
  kind: FamilyShowcaseItem['authorKind']
  /** A criança da moldura com o mesmo id (a cor da faixa); `null` para adulto ou sem par. */
  crianca: { id: string; band: import('@sistemazero/core/age-bands').AgeBand | null } | null
}

export const chaveDaPessoa = (item: Pick<FamilyShowcaseItem, 'authorKind' | 'authorId'>) =>
  `${item.authorKind}:${item.authorId}`

/**
 * As pessoas do filtro, na ordem em que aparecem: os adultos primeiro (a própria pessoa antes),
 * depois as crianças. O nome da criança é o da moldura (a família já o conhece); sem par, o
 * apelido público que veio com o jogo. Nunca inventa ninguém: só quem tem jogo na página.
 */
export function pessoasDoMural(
  items: readonly FamilyShowcaseItem[],
  criancas: readonly {
    id: string
    name: string
    band: import('@sistemazero/core/age-bands').AgeBand | null
  }[],
): PessoaDoMural[] {
  const porChave = new Map<string, PessoaDoMural & { voce: boolean }>()
  for (const item of items) {
    const chave = chaveDaPessoa(item)
    if (porChave.has(chave)) continue
    const crianca =
      item.authorKind === 'child' ? (criancas.find((c) => c.id === item.authorId) ?? null) : null
    porChave.set(chave, {
      chave,
      nome: crianca?.name ?? item.displayName,
      kind: item.authorKind,
      crianca: crianca ? { id: crianca.id, band: crianca.band } : null,
      voce: item.isViewer,
    })
  }
  // Você primeiro, depois os outros adultos e as crianças na ordem do trilho (a de `criancas`).
  const ordem = (p: { kind: string; voce: boolean }) => (p.kind === 'adult' ? (p.voce ? 0 : 1) : 2)
  const posicao = (p: PessoaDoMural, index: number) => {
    const daCrianca = p.crianca ? criancas.findIndex((c) => c.id === p.crianca?.id) : -1
    return daCrianca >= 0 ? daCrianca : criancas.length + index
  }
  return [...porChave.values()]
    .map((pessoa, index) => ({ pessoa, index: posicao(pessoa, index) }))
    .sort((a, b) => ordem(a.pessoa) - ordem(b.pessoa) || a.index - b.index)
    .map(({ pessoa: { voce: _voce, ...pessoa } }) => pessoa)
}

/** "1 pedido esperando você" / "2 pedidos esperando você"; nenhum, nada. */
export function pedidosTexto(total: number): string | null {
  if (total <= 0) return null
  return `${total} ${total === 1 ? 'pedido esperando' : 'pedidos esperando'} você`
}

/**
 * A capa do jogo sem imagem, no Mural: um tom suave por jogo, estável pelo id (prancha Mural:
 * verde, rosa, laranja, azul). Devolve as classes do fundo e do ícone.
 */
const CAPAS_DOS_JOGOS = [
  'bg-(--parte-comunidade-suave) text-(--parte-comunidade)',
  'bg-(--parte-criar-suave) text-(--parte-criar)',
  'bg-(--parte-familia-suave) text-(--parte-familia)',
  'bg-(--parte-aprender-suave) text-(--parte-aprender)',
] as const

export function capaDoJogo(id: string): string {
  let soma = 0
  for (const letra of id) soma = (soma + letra.charCodeAt(0)) % 997
  return CAPAS_DOS_JOGOS[soma % CAPAS_DOS_JOGOS.length] ?? CAPAS_DOS_JOGOS[0]
}
