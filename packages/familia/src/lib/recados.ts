import type {
  GuardianConversationSummary,
  HelpRequestView,
} from '@sistemazero/core/support-routing'
import { z } from 'zod'
import type { FrameChild } from '@/lib/frame-child'
import { plainPreview } from '@/lib/plain-preview'
import type { TeacherThreadSummaryView } from '@/lib/types'

/**
 * Recados (Mesa da família, lote 6, 16/12/2026, prancha `Recados.dc.html`): as conversas do adulto
 * com a equipe e as de cada criança, numa lista só. Tipos e regras puras: o servidor
 * (`server/recados.ts`), a rota de "Carregar mais" (`/api/familia/recados`) e a tela usam os
 * mesmos. O Client Component importa daqui, nunca de `server/*`.
 */

/** O assunto de uma conversa, o mesmo para o adulto e para a criança (`contextType`). */
export type AssuntoDoRecado = TeacherThreadSummaryView['contextType']

/** Os seis assuntos, na ordem dos filtros. */
export const ASSUNTOS: readonly AssuntoDoRecado[] = [
  'lesson_section',
  'studio_submission',
  'mural_publication',
  'pinta_recovery',
  'workshop_occurrence',
  'general',
]

/**
 * Um rótulo por assunto, igual para o adulto e para a criança. A prancha tinha dois para a mesma
 * coisa: "Entrega" e "Projeto enviado" (`studio_submission`) viraram "Projeto enviado"; "Comunidade"
 * e "Jogo no Mural" (`mural_publication`) viraram "Jogo no Mural" ("Comunidade" é o fórum dos
 * adultos). `general` fica "Preciso de ajuda", o nome da prancha (o botão da criança e o do
 * adulto têm esse nome).
 */
export const ROTULO_DO_ASSUNTO: Readonly<Record<AssuntoDoRecado, string>> = {
  lesson_section: 'Dúvida na aula',
  studio_submission: 'Projeto enviado',
  mural_publication: 'Jogo no Mural',
  pinta_recovery: 'Ajuda do Pinta',
  workshop_occurrence: 'Oficina ao vivo',
  general: 'Preciso de ajuda',
}

/** Uma criança que o responsável acompanha nos Recados (tem `communicate`), com a cor da faixa. */
export type CriancaDosRecados = FrameChild

/** Um pedido de ajuda da criança que ainda não chegou à equipe (guardado ou sendo entregue). */
export const ESTADOS_GUARDADOS: readonly HelpRequestView['state'][] = [
  'route_pending',
  'delivering',
]

/** Um item da lista: uma conversa do adulto, uma conversa da criança ou um pedido guardado. */
export type RecadoItem =
  | { kind: 'adulto'; thread: TeacherThreadSummaryView }
  | { kind: 'crianca'; childId: string; conversa: GuardianConversationSummary }
  | { kind: 'guardado'; childId: string; pedido: HelpRequestView }

/** A fonte de um item: `voce` (o adulto) ou o id da criança. */
export type FonteDoRecado = 'voce' | string

export function fonteDoRecado(item: RecadoItem): FonteDoRecado {
  return item.kind === 'adulto' ? 'voce' : item.childId
}

/** A chave única do item (a mesma conversa nunca aparece duas vezes). */
export function chaveDoRecado(item: RecadoItem): string {
  if (item.kind === 'adulto') return `adulto:${item.thread.id}`
  if (item.kind === 'crianca') return `crianca:${item.childId}:${item.conversa.id}`
  return `guardado:${item.childId}:${item.pedido.id}`
}

/** Quando o item mexeu por último (a ordem da lista). */
export function quandoFoi(item: RecadoItem): string {
  if (item.kind === 'adulto') return item.thread.lastMessageAt
  if (item.kind === 'crianca') return item.conversa.lastMessageAt
  return item.pedido.updatedAt
}

/** O assunto do item; o pedido guardado vem da origem dele (aula, oficina ou ajuda geral). */
export function assuntoDoRecado(item: RecadoItem): AssuntoDoRecado {
  if (item.kind === 'adulto') return item.thread.contextType
  if (item.kind === 'crianca') return item.conversa.contextType
  if (item.pedido.originKind === 'lesson_section') return 'lesson_section'
  if (item.pedido.originKind === 'workshop_occurrence') return 'workshop_occurrence'
  return 'general'
}

const tempo = (iso: string) => {
  const value = Date.parse(iso)
  return Number.isNaN(value) ? 0 : value
}

/** Os mais recentes primeiro; no empate, pela chave (a ordem não pula entre servidor e navegador). */
export function ordenarRecados(itens: readonly RecadoItem[]): RecadoItem[] {
  return [...itens].sort(
    (a, b) =>
      tempo(quandoFoi(b)) - tempo(quandoFoi(a)) || chaveDoRecado(a).localeCompare(chaveDoRecado(b)),
  )
}

/**
 * Junta itens novos aos que já estão na tela: o mesmo item (mesma chave) é trocado pela versão nova.
 * `guardadosDe`: as crianças cujos pedidos guardados foram relidos agora; os guardados antigos delas
 * saem (o cancelado e o que já virou conversa somem da lista).
 */
export function juntarRecados(
  atuais: readonly RecadoItem[],
  novos: readonly RecadoItem[],
  guardadosDe: readonly string[] = [],
): RecadoItem[] {
  const porChave = new Map<string, RecadoItem>()
  for (const item of atuais) {
    if (item.kind === 'guardado' && guardadosDe.includes(item.childId)) continue
    porChave.set(chaveDoRecado(item), item)
  }
  for (const item of novos) porChave.set(chaveDoRecado(item), item)
  return ordenarRecados([...porChave.values()])
}

/**
 * O que ainda falta ler de cada fonte: o cursor `before` do adulto e a próxima página de cada
 * criança. `null` = a fonte acabou (ou falhou: aí quem diz é `FalhasDosRecados`).
 */
export interface RecadosCursor {
  adulto: string | null
  criancas: Readonly<Record<string, number | null>>
}

/** As fontes que não responderam: cada uma vira um aviso só da parte dela. */
export interface FalhasDosRecados {
  /** As conversas do adulto. */
  adulto: boolean
  /** As crianças cujas conversas não vieram. */
  criancas: readonly string[]
  /** As crianças cujos pedidos guardados não vieram. */
  pedidos: readonly string[]
  /** O diretório das crianças (sem ele, não se sabe quem são). */
  diretorio: boolean
}

export const SEM_FALHAS: FalhasDosRecados = Object.freeze({
  adulto: false,
  criancas: [],
  pedidos: [],
  diretorio: false,
})

/** O que o servidor leu para a página (layout de `/recados`). */
export interface RecadosLeitura {
  /** Quando foi lido (a tela junta de novo o que veio depois de um `router.refresh()`). */
  lidoEm: string
  criancas: readonly CriancaDosRecados[]
  /** "N novos": só os do adulto. `null` sem a leitura. */
  novos: number | null
  itens: readonly RecadoItem[]
  cursor: RecadosCursor
  falhas: FalhasDosRecados
}

/**
 * O pedido da rota de "Carregar mais" (`GET /api/familia/recados?cursor=`), o cursor composto: o
 * adulto (`null` = a primeira página; texto = o `before`), a página de cada criança e as crianças
 * cujos pedidos guardados devem ser relidos. Fonte ausente = não lê.
 */
export interface PedidoDeRecados {
  adulto?: string | null
  criancas?: Readonly<Record<string, number>>
  pedidos?: readonly string[]
}

/** A resposta da rota: os itens lidos, o que falta de cada fonte lida e o que falhou. */
export interface RespostaDosRecados {
  itens: RecadoItem[]
  seguinte: { adulto?: string | null; criancas: Record<string, number | null> }
  falhas: Pick<FalhasDosRecados, 'adulto' | 'criancas' | 'pedidos'>
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_CRIANCAS = 20

const PedidoSchema = z
  .strictObject({
    adulto: z.string().min(1).max(200).nullable().optional(),
    criancas: z
      .record(z.string().regex(UUID), z.number().int().min(0).max(1000))
      .refine((value) => Object.keys(value).length <= MAX_CRIANCAS)
      .optional(),
    pedidos: z.array(z.string().regex(UUID)).max(MAX_CRIANCAS).optional(),
  })
  .refine(
    (value) =>
      value.adulto !== undefined ||
      Object.keys(value.criancas ?? {}).length > 0 ||
      (value.pedidos?.length ?? 0) > 0,
  )

/** O cursor composto no endereço: JSON em base64url (só letras, números, `-` e `_`). */
export function codificarPedido(pedido: PedidoDeRecados): string {
  const json = JSON.stringify(pedido)
  const bytes = new TextEncoder().encode(json)
  let binario = ''
  for (const byte of bytes) binario += String.fromCharCode(byte)
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** O cursor composto lido do endereço; `null` quando não é um pedido válido. */
export function lerPedido(raw: string | null | undefined): PedidoDeRecados | null {
  if (!raw || raw.length > 4000 || !/^[A-Za-z0-9_-]+$/.test(raw)) return null
  try {
    const base64 = raw.replace(/-/g, '+').replace(/_/g, '/')
    const binario = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
    const json = new TextDecoder().decode(Uint8Array.from(binario, (char) => char.charCodeAt(0)))
    const parsed = PedidoSchema.safeParse(JSON.parse(json))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/** O filtro da lista: de quem (`null` = todos, `voce` ou o id da criança) e o assunto. */
export interface FiltroDosRecados {
  de: FonteDoRecado | null
  assunto: AssuntoDoRecado | null
}

/** O filtro pedido no endereço (`?de=` ou o `?child=` dos links antigos do Kids, `?assunto=`). */
export function filtroDoEndereco(
  params: { get(name: string): string | null },
  criancas: readonly Pick<CriancaDosRecados, 'id'>[],
): FiltroDosRecados {
  const de = params.get('de') ?? params.get('child')
  const crianca = de ? criancas.find((item) => item.id.toLowerCase() === de.toLowerCase()) : null
  const assunto = params.get('assunto')
  return {
    de: de === 'voce' ? 'voce' : (crianca?.id ?? null),
    assunto: ASSUNTOS.find((item) => item === assunto) ?? null,
  }
}

/** As fontes que o filtro alcança. */
export function fontesDoFiltro(
  filtro: Pick<FiltroDosRecados, 'de'>,
  criancas: readonly Pick<CriancaDosRecados, 'id'>[],
): FonteDoRecado[] {
  if (filtro.de) return [filtro.de]
  return ['voce', ...criancas.map((item) => item.id)]
}

function temMaisNaFonte(cursor: RecadosCursor, fonte: FonteDoRecado): boolean {
  return fonte === 'voce' ? cursor.adulto !== null : (cursor.criancas[fonte] ?? null) !== null
}

/**
 * O que a lista mostra. As fontes vêm em páginas, cada uma com o seu passo: mostrar tudo o que foi
 * lido poria um recado de outubro (de uma criança que tem poucos) acima de um de novembro (do
 * adulto, que ainda tem página). Por isso a lista para na FRONTEIRA: o mais antigo já lido entre as
 * fontes do filtro que ainda têm página. O que está abaixo dela fica guardado até "Carregar mais".
 */
export function recadosVisiveis(
  itens: readonly RecadoItem[],
  cursor: RecadosCursor,
  filtro: FiltroDosRecados,
  criancas: readonly Pick<CriancaDosRecados, 'id'>[],
): { itens: RecadoItem[]; temMais: boolean; carregar: FonteDoRecado[] } {
  const fontes = fontesDoFiltro(filtro, criancas)
  const doFiltro = itens.filter(
    (item) =>
      fontes.includes(fonteDoRecado(item)) &&
      (filtro.assunto === null || assuntoDoRecado(item) === filtro.assunto),
  )
  const carregar = fontes.filter((fonte) => temMaisNaFonte(cursor, fonte))
  let fronteira = Number.NEGATIVE_INFINITY
  for (const fonte of carregar) {
    // Só as conversas contam: os pedidos guardados não vêm em páginas.
    const datas = itens
      .filter((item) => item.kind !== 'guardado' && fonteDoRecado(item) === fonte)
      .map((item) => tempo(quandoFoi(item)))
    if (datas.length) fronteira = Math.max(fronteira, Math.min(...datas))
  }
  return {
    itens: ordenarRecados(doFiltro.filter((item) => tempo(quandoFoi(item)) >= fronteira)),
    temMais: carregar.length > 0,
    carregar,
  }
}

/** O pedido de "Carregar mais" para as fontes que o filtro alcança e que ainda têm página. */
export function pedidoDeMais(
  cursor: RecadosCursor,
  fontes: readonly FonteDoRecado[],
): PedidoDeRecados | null {
  const pedido: { adulto?: string | null; criancas?: Record<string, number> } = {}
  for (const fonte of fontes) {
    if (fonte === 'voce') {
      if (cursor.adulto !== null) pedido.adulto = cursor.adulto
      continue
    }
    const pagina = cursor.criancas[fonte] ?? null
    if (pagina !== null) pedido.criancas = { ...pedido.criancas, [fonte]: pagina }
  }
  return pedido.adulto !== undefined || pedido.criancas ? pedido : null
}

/** O cursor depois de uma resposta: só as fontes lidas mudam. */
export function avancarCursor(
  cursor: RecadosCursor,
  seguinte: RespostaDosRecados['seguinte'],
): RecadosCursor {
  return {
    adulto: seguinte.adulto === undefined ? cursor.adulto : seguinte.adulto,
    criancas: { ...cursor.criancas, ...seguinte.criancas },
  }
}

/** "N novo(s)" do adulto; nada com zero ou sem a leitura. */
export function rotuloDeNovos(novos: number | null): string | null {
  if (!novos || novos < 1) return null
  return novos === 1 ? '1 novo' : `${novos} novos`
}

const DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const SEMANA_CURTA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const

/** O dia civil de São Paulo: `[ano, mês, dia]` e os dias desde 1970 (mesma conta no servidor). */
function diaCivil(date: Date): { ano: number; mes: number; dia: number; numero: number } | null {
  if (Number.isNaN(date.getTime())) return null
  const [ano, mes, dia] = DIA.format(date).split('-').map(Number)
  if (!ano || !mes || !dia) return null
  return { ano, mes, dia, numero: Date.UTC(ano, mes - 1, dia) / 86_400_000 }
}

type Dia =
  | { kind: 'hoje' }
  | { kind: 'ontem' }
  | { kind: 'semana'; diaDaSemana: number }
  | { kind: 'data'; texto: string }

function qualDia(iso: string, now: Date): Dia | null {
  const dia = diaCivil(new Date(iso))
  const hoje = diaCivil(now)
  if (!dia || !hoje) return null
  const diferenca = hoje.numero - dia.numero
  if (diferenca === 0) return { kind: 'hoje' }
  if (diferenca === 1) return { kind: 'ontem' }
  // O dia da semana só nesta semana (de segunda a hoje), como na prancha; antes dela, a data.
  const desdeSegunda = (new Date(hoje.numero * 86_400_000).getUTCDay() + 6) % 7
  if (diferenca > 1 && diferenca <= desdeSegunda)
    return { kind: 'semana', diaDaSemana: new Date(dia.numero * 86_400_000).getUTCDay() }
  const dd = String(dia.dia).padStart(2, '0')
  const mm = String(dia.mes).padStart(2, '0')
  return { kind: 'data', texto: dia.ano === hoje.ano ? `${dd}/${mm}` : `${dd}/${mm}/${dia.ano}` }
}

/**
 * A data do item na lista ("Hoje", "Ontem", o dia da semana nesta semana, senão "12/12"), no
 * dia civil de São Paulo: o mesmo texto no servidor e no navegador.
 */
export function diaDoRecado(iso: string, now: Date = new Date()): string {
  const dia = qualDia(iso, now)
  if (!dia) return ''
  if (dia.kind === 'hoje') return 'Hoje'
  if (dia.kind === 'ontem') return 'Ontem'
  if (dia.kind === 'semana') return SEMANA_CURTA[dia.diaDaSemana] ?? ''
  return dia.texto
}

/** "Pedido de hoje", "Pedido de ontem", "Pedido de segunda" (na semana) ou "Pedido de 12/12". */
export function pedidoDoDia(iso: string, now: Date = new Date()): string {
  const dia = qualDia(iso, now)
  if (!dia) return 'Pedido de ajuda'
  if (dia.kind === 'hoje') return 'Pedido de hoje'
  if (dia.kind === 'ontem') return 'Pedido de ontem'
  if (dia.kind === 'semana') return `Pedido de ${SEMANA[dia.diaDaSemana] ?? ''}`
  return `Pedido de ${dia.texto}`
}

/** "Theo" para a criança, "você" para o adulto (o "assunto · quem" do item). */
export function quemDoRecado(
  item: RecadoItem,
  criancas: readonly Pick<CriancaDosRecados, 'id' | 'name'>[],
): string {
  if (item.kind === 'adulto') return 'você'
  return criancas.find((crianca) => crianca.id === item.childId)?.name ?? 'Criança'
}

/** O título do item; sem título, o assunto. */
export function tituloDoRecado(item: RecadoItem): string {
  if (item.kind === 'adulto') return item.thread.title ?? ROTULO_DO_ASSUNTO[assuntoDoRecado(item)]
  if (item.kind === 'crianca')
    return item.conversa.title ?? ROTULO_DO_ASSUNTO[assuntoDoRecado(item)]
  return item.pedido.title
}

const PREVIA_MAX = 140

/** A prévia da última fala, com quem falou quando não foi a equipe. `null` sem prévia. */
export function previaDoRecado(item: RecadoItem, quem: string): string | null {
  const texto =
    item.kind === 'adulto'
      ? item.thread.lastMessagePreview
      : item.kind === 'crianca'
        ? (item.conversa.lastMessagePreview ?? null)
        : item.pedido.body
  if (!texto) return null
  const limpo = plainPreview(texto)
  const curto = limpo.length > PREVIA_MAX ? `${limpo.slice(0, PREVIA_MAX - 1).trimEnd()}…` : limpo
  if (!curto) return null
  const papel =
    item.kind === 'adulto'
      ? item.thread.lastMessageRole
      : item.kind === 'crianca'
        ? (item.conversa.lastMessageRole ?? null)
        : 'student'
  if (papel !== 'student') return curto
  return item.kind === 'adulto' ? `Você: ${curto}` : `${quem}: ${curto}`
}

/** "Na aula 3 de Desafio do Primeiro Jogo" (só o que veio; nada sem a aula nem o curso). */
export function aulaDoRecado(item: RecadoItem): string | null {
  if (item.kind === 'guardado') return null
  const fonte = item.kind === 'adulto' ? item.thread : item.conversa
  const aula = fonte.lessonLabel ?? null
  const curso = fonte.courseTitle ?? null
  if (aula && curso) return `Na ${aula} de ${curso}`
  if (aula) return `Na ${aula}`
  return curso
}

/** O pedido da criança que espera a equipe ("Aguardando a equipe"). */
export function aguardaEquipe(item: RecadoItem): boolean {
  if (item.kind === 'guardado') return false
  return (item.kind === 'adulto' ? item.thread : item.conversa).workflowStatus === 'waiting_teacher'
}

/** O pedido já entregue que o responsável ainda pode cancelar (a equipe não respondeu). */
export function podeCancelar(item: RecadoItem): boolean {
  return (
    item.kind === 'crianca' &&
    item.conversa.withdrawable === true &&
    item.conversa.workflowStatus === 'waiting_teacher' &&
    typeof item.conversa.lastMessageSequence === 'number'
  )
}

/**
 * Um cartão por criança ao lado da conversa aberta (a prancha): o pedido guardado mais recente; sem
 * ele, o pedido entregue que ainda espera e pode ser cancelado; sem ele, a conversa mais recente.
 */
export function cartoesDasCriancas(
  itens: readonly RecadoItem[],
  criancas: readonly CriancaDosRecados[],
  filtro: Pick<FiltroDosRecados, 'de'>,
): { crianca: CriancaDosRecados; item: RecadoItem }[] {
  if (filtro.de === 'voce') return []
  const ordenados = ordenarRecados(itens)
  return criancas
    .filter((crianca) => filtro.de === null || filtro.de === crianca.id)
    .flatMap((crianca) => {
      const dela = ordenados.filter((item) => item.kind !== 'adulto' && item.childId === crianca.id)
      const item =
        dela.find((candidato) => candidato.kind === 'guardado') ??
        dela.find(podeCancelar) ??
        dela.find((candidato) => candidato.kind === 'crianca')
      return item ? [{ crianca, item }] : []
    })
}

/** Quem responde a conversa da criança: a escola (a oficina da turma) ou a equipe. */
export function quemAtende(item: RecadoItem): 'a equipe' | 'a escola' {
  return item.kind === 'crianca' && item.conversa.owner?.kind === 'institution'
    ? 'a escola'
    : 'a equipe'
}

/** "Você acompanha, só a equipe e Theo escrevem." (a conversa da criança é só para ler). */
export function notaDeQuemEscreve(item: RecadoItem, nome: string): string {
  return `Conversa de ${nome} com ${quemAtende(item)}. Você acompanha, só ${quemAtende(item)} e ${nome} escrevem.`
}

/** A frase do pedido que espera: "Theo pediu ajuda na aula 3 de Desafio do Primeiro Jogo." */
export function fraseDoPedido(item: RecadoItem, nome: string): string {
  if (item.kind === 'guardado')
    return item.pedido.state === 'route_pending'
      ? `${nome} pediu ajuda, mas o pedido ainda não foi para a equipe: quem atende a ajuda geral desta criança ainda não pode ser escolhido. Ele fica só com a família.`
      : `${nome} pediu ajuda. O pedido está indo para a equipe, e a conversa aparece aqui assim que ela receber.`
  const fonte = item.kind === 'adulto' ? item.thread : item.conversa
  const aula = fonte.lessonLabel ?? null
  const curso = fonte.courseTitle ?? null
  const onde = aula ? ` na ${aula}${curso ? ` de ${curso}` : ''}` : curso ? ` em ${curso}` : ''
  const fez =
    assuntoDoRecado(item) === 'studio_submission'
      ? `${nome} enviou um projeto${onde}.`
      : `${nome} pediu ajuda${onde}.`
  return `${fez} ${quemAtende(item) === 'a escola' ? 'A escola' : 'A equipe'} responde aqui e no Kids.`
}

/** A etiqueta do pedido guardado (a cor nunca é a única pista: o texto vem junto). */
export function etiquetaDoGuardado(pedido: Pick<HelpRequestView, 'state'>): string {
  return pedido.state === 'route_pending' ? 'Guardado com a família' : 'Indo para a equipe'
}
