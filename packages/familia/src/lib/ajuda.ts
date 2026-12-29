import type { ParentConsentOverview, ParentSupportView } from '@sistemazero/core/consents'
import {
  HELP_TUTORIAL_KIND_LABEL,
  type HelpCollectionView,
  type HelpTutorialEntry,
  helpTutorialKindOf,
} from '@sistemazero/core/help'
import {
  CUSTOMER_TICKET_QUEUE_LABEL,
  CUSTOMER_TICKET_QUEUES,
  type CustomerTicketPage,
  type CustomerTicketQueue,
  type CustomerTicketStatus,
  type CustomerTicketView,
  queueOfTicket,
} from '@sistemazero/member-shell/lib/customer-helpdesk'
import { FERRAMENTA } from '@/lib/criar'
import type { FrameChild } from '@/lib/frame-child'
import type { Read } from '@/lib/home-data'

/**
 * Ajuda (Mesa da família, lote 6, 16/12/2026, prancha `Ajuda.dc.html`): os tipos e as regras puras.
 * O servidor (`server/ajuda.ts`) lê; a tela (`components/familia/ajuda/`) importa daqui.
 */

/** A chave "A equipe pode ver a tela" de cada criança (`support_access`). */
export type EstadoDoSuporte = 'ligado' | 'desligado' | 'sem-permissao' | 'falhou'

export interface SuporteDaCrianca {
  crianca: FrameChild
  estado: EstadoDoSuporte
  /** A entrada mais recente da equipe; `null` sem entrada ou sem a leitura. */
  ultimaVisita: ParentSupportView | null
}

export interface AjudaLeitura {
  lidoEm: string
  chamados: Read<CustomerTicketPage>
  colecoes: Read<HelpCollectionView[]>
  tutoriais: Read<HelpTutorialEntry[]>
  /** `falhou` = o diretório da família não veio; lista vazia = sem criança. */
  criancas: Read<SuporteDaCrianca[]>
}

/**
 * O ponto de cada coleção do Como fazer adulto (os slugs de `docs/como-fazer-adulto`), nas cores
 * da prancha: as ferramentas com a cor delas no Criar (`FERRAMENTA`), o resto com a cor da parte.
 * Coleção nova sem cor cai no tom dela (`tone`).
 */
const COR_POR_SLUG: Readonly<Record<string, string>> = {
  'primeiros-passos': 'var(--topo)',
  aulas: 'var(--parte-aprender)',
  estudio: FERRAMENTA.estudio.cor,
  pinta: FERRAMENTA.pinta.cor,
  pensa: FERRAMENTA.pensa.cor,
  molda: FERRAMENTA.molda.cor,
  comunidade: 'var(--parte-comunidade)',
  conta: 'var(--parte-familia)',
}
const COR_POR_TOM: Readonly<Record<HelpCollectionView['tone'], string>> = {
  marca: 'var(--parte-conta)',
  estudio: FERRAMENTA.estudio.cor,
  pinta: FERRAMENTA.pinta.cor,
  pensa: FERRAMENTA.pensa.cor,
  molda: FERRAMENTA.molda.cor,
}

export function corDaColecao(collection: Pick<HelpCollectionView, 'slug' | 'tone'>): string {
  return COR_POR_SLUG[collection.slug] ?? COR_POR_TOM[collection.tone] ?? 'var(--parte-conta)'
}

/** Quantas coleções "Passo a passo em destaque" mostra (a prancha tem oito). */
export const COLECOES_EM_DESTAQUE = 8

/** As coleções com passo a passo publicado, na ordem da biblioteca, até oito. */
export function colecoesEmDestaque(
  collections: readonly HelpCollectionView[],
): HelpCollectionView[] {
  return [...collections]
    .filter((collection) => collection.publishedCount > 0)
    .sort((a, b) => a.position - b.position)
    .slice(0, COLECOES_EM_DESTAQUE)
}

/** A coleção pode ter tanto perguntas como tutoriais. */
export function contagemDaColecao(collection: Pick<HelpCollectionView, 'publishedCount'>): string {
  return collection.publishedCount === 1 ? '1 guia' : `${collection.publishedCount} guias`
}

/** "Passo a passo · Primeiros passos" ou "Pergunta · Conta e acesso" (o resultado da busca). */
export function rotuloDoResultado(
  tutorial: Pick<HelpTutorialEntry, 'kind' | 'collectionId' | 'collectionSlug'>,
  collections: readonly Pick<HelpCollectionView, 'id' | 'slug' | 'title'>[],
): string {
  const tipo = HELP_TUTORIAL_KIND_LABEL[helpTutorialKindOf(tutorial)]
  const colecao = collections.find(
    (item) => item.id === tutorial.collectionId || item.slug === tutorial.collectionSlug,
  )
  return colecao ? `${tipo} · ${colecao.title}` : tipo
}

/** "3 resultados", "1 resultado", "Nenhum resultado". */
export function contagemDaBusca(total: number): string {
  if (total === 0) return 'Nenhum resultado'
  return total === 1 ? '1 resultado' : `${total} resultados`
}

/** A situação do chamado com os nomes da prancha ("Aguardando você"). */
export const SITUACAO_DO_CHAMADO: Readonly<
  Record<CustomerTicketStatus, { rotulo: string; tag: string }>
> = {
  new: { rotulo: 'Recebido', tag: 'sz-tag-azul' },
  open: { rotulo: 'Em atendimento', tag: 'sz-tag-azul' },
  waiting: { rotulo: 'Aguardando você', tag: 'sz-tag-atencao' },
  resolved: { rotulo: 'Resolvido', tag: 'sz-tag-ok' },
  closed: { rotulo: 'Encerrado', tag: '' },
}

/** O tipo do chamado: a fila dele ("Acesso, conta e compra"), ou "Outro" fora das filas. */
export function tipoDoChamado(
  ticket: Pick<CustomerTicketView, 'queue' | 'purpose' | 'category'>,
): string {
  if (ticket.purpose === 'financial') return 'Pagamento e assinatura'
  const queue = ticket.queue === undefined ? queueOfTicket(ticket) : ticket.queue
  if (queue) return CUSTOMER_TICKET_QUEUE_LABEL[queue]
  return ticket.purpose === 'privacy' ? 'Seus dados' : 'Outro'
}

/** A chave `support_access` da plataforma na visão das autorizações: ligada só com `allowed`. */
export function estadoDoSuporte(overview: Pick<ParentConsentOverview, 'items'>): EstadoDoSuporte {
  const item = overview.items.find(
    (row) => row.purpose === 'support_access' && row.context.kind === 'platform',
  )
  if (!item) return 'desligado'
  if (item.state === 'temporarily_unavailable') return 'falhou'
  return item.state === 'allowed' ? 'ligado' : 'desligado'
}

export const ROTULO_DO_SUPORTE: Readonly<Record<EstadoDoSuporte, string>> = {
  ligado: 'Ligado',
  desligado: 'Desligado',
  'sem-permissao': 'Sem permissão',
  falhou: 'Não deu para ler',
}

const DIA = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })
const DIA_MES = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
})

/**
 * "Ana consultou o perfil em 12/12." (o primeiro nome que o Auth tem; sem ele, só o dia). Hoje e
 * ontem pelo dia civil de São Paulo.
 */
export function fraseDaVisita(
  visita: Pick<ParentSupportView, 'at' | 'staffName'>,
  agora: Date = new Date(),
): string {
  const at = new Date(visita.at)
  if (Number.isNaN(at.getTime())) return ''
  const ontem = new Date(agora.getTime() - 86_400_000)
  const quando =
    DIA.format(at) === DIA.format(agora)
      ? 'hoje'
      : DIA.format(at) === DIA.format(ontem)
        ? 'ontem'
        : `em ${DIA_MES.format(at)}`
  return `${visita.staffName || 'A equipe'} consultou o perfil ${quando}.`
}

/** O que "Falar com a equipe" abre: um assunto, o pedido sobre os dados ou um chamado. */
export type AbertoNaAjuda =
  | { kind: 'fila'; fila: CustomerTicketQueue }
  | { kind: 'dados' }
  | { kind: 'financeiro' }
  | { kind: 'chamado'; id: string }
  | null

const TICKET_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** O endereço que abre cada coisa também sem o JavaScript (`?fila=`, `?canal=`, `?chamado=`). */
export function hrefDoAberto(aberto: Exclude<AbertoNaAjuda, null>): string {
  const params = new URLSearchParams(
    aberto.kind === 'fila'
      ? { fila: aberto.fila }
      : aberto.kind === 'financeiro'
        ? { canal: 'financeiro' }
        : aberto.kind === 'dados'
          ? { canal: 'privacidade' }
          : { chamado: aberto.id },
  )
  return `/ajuda?${params}#falar`
}

/** O que a página abre pelo endereço; o resto (fila desconhecida, id torto) não abre nada. */
export function abertoDoEndereco(query: {
  fila?: string | string[]
  canal?: string | string[]
  chamado?: string | string[]
}): AbertoNaAjuda {
  const um = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)
  const fila = um(query.fila)
  const queue = CUSTOMER_TICKET_QUEUES.find((item) => item === fila)
  if (queue) return { kind: 'fila', fila: queue }
  if (um(query.canal) === 'financeiro') return { kind: 'financeiro' }
  if (um(query.canal) === 'privacidade') return { kind: 'dados' }
  const chamado = um(query.chamado)
  return chamado && TICKET_ID.test(chamado) ? { kind: 'chamado', id: chamado } : null
}
