import {
  CONSENT_PURPOSES,
  type ConsentPurpose,
  type ParentConsentOverviewItem,
} from '@sistemazero/core/consents'

/**
 * A aba Autorizações da criança (Mesa da família, lote 3; prancha CriancaAutorizacoes), pura: a
 * ordem das linhas, os filtros Todas / Oficinas / Escola, "onde vale", o estado em palavras e o que
 * cada finalidade quer dizer. As linhas vêm da leitura agregada do Auth (`consents/overview`).
 */
export type FiltroDasAutorizacoes = 'todas' | 'oficinas' | 'escola'

const GRUPO: Record<ParentConsentOverviewItem['context']['kind'], number> = {
  platform: 0,
  workshop_session: 1,
  institution: 2,
}

/** Plataforma, depois oficinas, depois escolas; dentro de cada uma, a ordem das finalidades. */
export function ordenarAutorizacoes<
  T extends Pick<ParentConsentOverviewItem, 'purpose' | 'context'>,
>(items: readonly T[]): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        GRUPO[a.item.context.kind] - GRUPO[b.item.context.kind] ||
        CONSENT_PURPOSES.indexOf(a.item.purpose) - CONSENT_PURPOSES.indexOf(b.item.purpose) ||
        a.index - b.index,
    )
    .map(({ item }) => item)
}

export function filtrarAutorizacoes<T extends Pick<ParentConsentOverviewItem, 'context'>>(
  items: readonly T[],
  filtro: FiltroDasAutorizacoes,
): T[] {
  if (filtro === 'oficinas') return items.filter((item) => item.context.kind === 'workshop_session')
  if (filtro === 'escola') return items.filter((item) => item.context.kind === 'institution')
  return [...items]
}

/** Os filtros que fazem sentido: "Todas" sempre; Oficinas e Escola só quando há linha delas. */
export function filtrosDisponiveis(
  items: readonly Pick<ParentConsentOverviewItem, 'context'>[],
): FiltroDasAutorizacoes[] {
  return [
    'todas',
    ...(items.some((item) => item.context.kind === 'workshop_session')
      ? ['oficinas' as const]
      : []),
    ...(items.some((item) => item.context.kind === 'institution') ? ['escola' as const] : []),
  ]
}

export const FILTRO_ROTULO: Record<FiltroDasAutorizacoes, string> = {
  todas: 'Todas',
  oficinas: 'Oficinas',
  escola: 'Escola',
}

/**
 * Onde a linha vale. A oficina chega sem nome (o Auth não o conhece): a tela diz "Oficina" e
 * nunca inventa um. A escola, com o nome quando o Auth o manda.
 */
export function ondeVale(item: Pick<ParentConsentOverviewItem, 'context' | 'contextName'>): string {
  if (item.context.kind === 'platform') return 'Para toda a plataforma'
  if (item.context.kind === 'workshop_session') return 'Oficina'
  return item.contextName ? `Escola: ${item.contextName}` : 'Escola'
}

export type TomDaEtiqueta = 'ok' | 'atencao' | 'erro' | 'neutro'

/** O estado em palavras (a etiqueta nunca é só cor). */
export function estadoDaAutorizacao(
  item: Pick<ParentConsentOverviewItem, 'state' | 'versionChanged'>,
): { rotulo: string; tom: TomDaEtiqueta } {
  switch (item.state) {
    case 'allowed':
      return { rotulo: 'Autorizado', tom: 'ok' }
    case 'denied':
      return { rotulo: 'Não autorizado', tom: 'erro' }
    case 'pending':
      return { rotulo: 'Aguardando sua decisão', tom: 'atencao' }
    case 'withdrawn':
      return { rotulo: 'Retirada', tom: 'neutro' }
    default:
      return { rotulo: 'Texto indisponível', tom: 'neutro' }
  }
}

/** Para que serve cada finalidade, em uma frase, com o nome da criança (sem gênero). */
export function paraQueServe(purpose: ConsentPurpose, name: string): string {
  switch (purpose) {
    case 'learning_followup':
      return `Você vê o que ${name} pratica, conta e cria nas aulas.`
    case 'community_participation':
      return `${name} comenta e reage no Clube dos Criadores, com o apelido.`
    case 'social_publication':
      return `${name} pode enviar projetos para moderação no Mural. Antes dos 13 anos, você também aprova cada projeto.`
    case 'voice_messages':
      return `${name} pode ditar dúvidas e recados para a equipe, inclusive ao enviar projetos. A gravação vira texto para conferir antes de enviar.`
    case 'conversational_ai':
      return `${name} conversa com o Zappy no Estúdio e no Pensa. As falas prontas das aulas não dependem desta autorização.`
    case 'live_microphone':
      return `${name} fala com a turma quando a pessoa que conduz libera.`
    case 'live_camera':
      return `A turma vê o rosto de ${name} durante o encontro.`
    case 'live_transmission':
      return `${name} assiste ao encontro transmitido pela equipe.`
    case 'live_recording':
      return 'O encontro fica gravado para a turma rever depois.'
    case 'support_access':
      return `Quando você pede ajuda, o suporte pode ver o que ${name} vê. O suporte só olha, por no máximo 30 minutos a cada entrada, registrada com o nome de quem entrou. Você desliga quando quiser.`
  }
}

/** A primeira autorização da plataforma que mudou depois que você permitiu ("Precisa de você"). */
export function autorizacaoQueMudou<
  T extends Pick<ParentConsentOverviewItem, 'versionChanged' | 'context'>,
>(items: readonly T[]): T | null {
  return (
    items.find((item) => item.versionChanged && item.context.kind === 'platform') ??
    items.find((item) => item.versionChanged) ??
    null
  )
}

/** Quantas linhas esperam a sua decisão porque mudaram de versão (o número na aba). */
export function autorizacoesQueMudaram(
  items: readonly Pick<ParentConsentOverviewItem, 'versionChanged'>[],
): number {
  return items.filter((item) => item.versionChanged).length
}

const MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'America/Sao_Paulo' })
const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
})

/** "versão de agosto" pela data de publicação; sem data, "versão 3". */
export function versaoRotulo(publishedAt: string | null | undefined, textVersion: string): string {
  if (publishedAt) return `versão de ${MES.format(new Date(publishedAt))}`
  return `versão ${textVersion}`
}

/** A data curta de uma decisão ("12 de dez. de 2026"). */
export function dataDaDecisao(iso: string): string {
  return DATA.format(new Date(iso))
}

/**
 * "Antes e agora": os parágrafos do texto novo, marcando os que não estavam no de antes (a prancha
 * põe em negrito o que mudou). Compara parágrafo a parágrafo, com os espaços normalizados.
 */
export function paragrafosNovos(
  antes: string | null | undefined,
  agora: string,
): { texto: string; novo: boolean }[] {
  const partes = (texto: string) =>
    texto
      .replace(/\r\n?/g, '\n')
      .split(/\n\s*\n/)
      .map((parte) => parte.trim())
      .filter(Boolean)
  const normal = (texto: string) => texto.replace(/\s+/g, ' ')
  const vistos = new Set(antes ? partes(antes).map(normal) : [])
  return partes(agora).map((texto) => ({ texto, novo: antes ? !vistos.has(normal(texto)) : false }))
}

/** Os parágrafos de um texto (o "Antes"). */
export function paragrafos(texto: string): string[] {
  return paragrafosNovos(null, texto).map((parte) => parte.texto)
}
