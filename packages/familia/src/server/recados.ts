import 'server-only'
import {
  type GuardianConversation,
  GuardianConversationSchema,
  GuardianConversationSummarySchema,
  HelpRequestViewSchema,
} from '@sistemazero/core/support-routing'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { z } from 'zod'
import { parentDirectoryGroups } from '@/app/(app)/minha-familia/parent-directory-presentation'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { canViewParentArea } from '@/lib/parent-view-session'
import {
  type CriancaDosRecados,
  ESTADOS_GUARDADOS,
  type FalhasDosRecados,
  lerPedido,
  ordenarRecados,
  type PedidoDeRecados,
  type RecadoItem,
  type RecadosLeitura,
  type RespostaDosRecados,
} from '@/lib/recados'
import type { TeacherThreadSummaryView } from '@/lib/types'
import { readFrameChildren } from '@/server/family-children'
import { homeRequest } from '@/server/home'
import { getTeacherThreadsUnreadReadonly, listTeacherThreadsReadonly } from '@/server/members'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { lerRota, type RotaDaCrianca } from '@/server/pending-decisions'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { guardianHelp } from '@/server/support-routing'

/**
 * Recados (Mesa da família, lote 6, 16/12/2026): as conversas do adulto com a equipe e as de cada
 * criança que ele acompanha (`communicate`), lidas em paralelo. Cada fonte que falha vira um aviso
 * só da parte dela (`FalhasDosRecados`). Tipos e regras puras em `lib/recados.ts`.
 */

type Pagina = { status: number; body?: unknown }
/** A página das conversas do adulto: `null` = a primeira (Server Component), texto = o `before`. */
export type LerAdulto = (before: string | null) => Promise<Pagina>

const AdultPageSchema = z.object({
  threads: z.array(z.custom<TeacherThreadSummaryView>((value) => isThread(value))),
  nextCursor: z.string().min(1).nullable(),
})
function isThread(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false
  const thread = value as Record<string, unknown>
  return (
    typeof thread.id === 'string' &&
    typeof thread.lastMessageAt === 'string' &&
    typeof thread.contextType === 'string' &&
    typeof thread.workflowStatus === 'string'
  )
}
const ConversasSchema = z.object({
  conversations: z.array(GuardianConversationSummarySchema),
  hasMore: z.boolean(),
})
const PedidosSchema = z.object({ requests: z.array(HelpRequestViewSchema) })

const conversasDaRota: RotaDaCrianca = (request, context) =>
  guardianHelp.conversations.GET(request, context)
const pedidosDaRota: RotaDaCrianca = (request, context) =>
  guardianHelp.requests.GET(request, context)

/**
 * Lê as fontes que o pedido traz, em paralelo: a página do adulto, a página de cada criança e os
 * pedidos guardados das crianças pedidas. Serve à página (`readRecados`) e à rota de "Carregar
 * mais" (`/api/familia/recados`); só muda de onde vem a página do adulto.
 */
export async function lerFontes(
  request: Request,
  pedido: PedidoDeRecados,
  lerAdulto: LerAdulto,
): Promise<RespostaDosRecados> {
  const criancas = Object.entries(pedido.criancas ?? {})
  const pedidos = pedido.pedidos ?? []
  const [adulto, conversas, guardados] = await Promise.all([
    pedido.adulto === undefined
      ? Promise.resolve(undefined)
      : lerAdulto(pedido.adulto)
          .then((reply) => {
            const parsed = reply.status === 200 ? AdultPageSchema.safeParse(reply.body) : null
            return parsed?.success ? lido(parsed.data) : FALHOU
          })
          .catch(() => FALHOU),
    Promise.all(
      criancas.map(async ([id, pagina]) => {
        const body = await lerRota(
          request,
          conversasDaRota,
          { id },
          pagina > 0 ? `recados?page=${pagina}` : 'recados',
        )
        const parsed = ConversasSchema.safeParse(body)
        return { id, pagina, read: parsed.success ? lido(parsed.data) : FALHOU }
      }),
    ),
    Promise.all(
      pedidos.map(async (id) => {
        const parsed = PedidosSchema.safeParse(
          await lerRota(request, pedidosDaRota, { id }, 'pedidos-de-ajuda'),
        )
        return { id, read: parsed.success ? lido(parsed.data.requests) : FALHOU }
      }),
    ),
  ])
  const itens: RecadoItem[] = []
  const seguinte: RespostaDosRecados['seguinte'] = { criancas: {} }
  const falhas: RespostaDosRecados['falhas'] = { adulto: false, criancas: [], pedidos: [] }
  if (adulto) {
    if (adulto.state === 'ok') {
      for (const thread of adulto.value.threads) itens.push({ kind: 'adulto', thread })
      seguinte.adulto = adulto.value.nextCursor
    } else {
      falhas.adulto = true
      // A fonte que falhou para: "Carregar mais" não insiste nela, o aviso oferece ler de novo.
      seguinte.adulto = null
    }
  }
  const criancasQueFalharam: string[] = []
  for (const { id, pagina, read } of conversas) {
    if (read.state === 'ok') {
      for (const conversa of read.value.conversations)
        itens.push({ kind: 'crianca', childId: id, conversa })
      seguinte.criancas[id] = read.value.hasMore ? pagina + 1 : null
    } else {
      criancasQueFalharam.push(id)
      seguinte.criancas[id] = null
    }
  }
  const pedidosQueFalharam: string[] = []
  for (const { id, read } of guardados) {
    if (read.state !== 'ok') {
      pedidosQueFalharam.push(id)
      continue
    }
    for (const item of read.value)
      if (ESTADOS_GUARDADOS.includes(item.state))
        itens.push({ kind: 'guardado', childId: id, pedido: item })
  }
  falhas.criancas = criancasQueFalharam
  falhas.pedidos = pedidosQueFalharam
  return { itens: ordenarRecados(itens), seguinte, falhas }
}

/**
 * As crianças dos Recados: as que o responsável acompanha com `communicate` (o perfil de antes
 * tem tudo), com a cor da faixa. A faixa é melhor esforço (sem ela, a bolinha fica no marinho).
 */
export async function readCriancasDosRecados(
  session: SessionUser,
): Promise<Read<CriancaDosRecados[]>> {
  if (!canViewParentArea(session)) return lido([])
  const [directory, frame] = await Promise.all([
    readParentLearnerDirectory().catch(() => null),
    readFrameChildren(session).catch(() => null),
  ])
  if (directory?.kind !== 'ok') return FALHOU
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  const bands = new Map(
    (frame?.criancas ?? []).map((child) => [child.id.toLowerCase(), child.band] as const),
  )
  return lido(
    [
      ...legacy.map((profile) => ({ id: profile.id, name: profile.name })),
      ...guarded
        .filter((profile) => profile.guardian.permissions.includes('communicate'))
        .map((profile) => ({ id: profile.profileId, name: profile.label })),
    ].map((child) => ({ ...child, band: bands.get(child.id.toLowerCase()) ?? null })),
  )
}

const adultoNoServidor: LerAdulto = (before) =>
  before === null ? listTeacherThreadsReadonly() : Promise.resolve({ status: 400 })

/** O que a página de Recados lê: a primeira página de cada fonte, os pedidos e o "N novos". */
export async function readRecados(session: SessionUser): Promise<RecadosLeitura> {
  const request = await homeRequest(session)
  const adultoPromise = lerFontes(request, { adulto: null }, adultoNoServidor)
  const novosPromise = getTeacherThreadsUnreadReadonly()
    .then((reply) =>
      reply.status === 200 && typeof reply.body?.count === 'number' ? reply.body.count : null,
    )
    .catch(() => null)
  const criancas = await readCriancasDosRecados(session)
  const lista = criancas.state === 'ok' ? criancas.value : []
  const [adulto, dasCriancas, novos] = await Promise.all([
    adultoPromise,
    lista.length
      ? lerFontes(
          request,
          {
            criancas: Object.fromEntries(lista.map((child) => [child.id, 0])),
            pedidos: lista.map((child) => child.id),
          },
          adultoNoServidor,
        )
      : Promise.resolve(null),
    novosPromise,
  ])
  const falhas: FalhasDosRecados = {
    adulto: adulto.falhas.adulto,
    criancas: dasCriancas?.falhas.criancas ?? [],
    pedidos: dasCriancas?.falhas.pedidos ?? [],
    diretorio: criancas.state !== 'ok',
  }
  return {
    lidoEm: new Date().toISOString(),
    criancas: lista,
    novos: adulto.falhas.adulto ? null : novos,
    itens: ordenarRecados([...adulto.itens, ...(dasCriancas?.itens ?? [])]),
    cursor: {
      adulto: adulto.seguinte.adulto ?? null,
      criancas: dasCriancas?.seguinte.criancas ?? {},
    },
    falhas,
  }
}

/** A conversa de uma criança, só para ler (`/recados/crianca/<criança>/<conversa>`). */
export type ConversaDaCriancaLida =
  | { state: 'ok'; crianca: CriancaDosRecados; conversa: GuardianConversation }
  | { state: 'nao-encontrada' }
  | { state: 'falhou' }

export async function readConversaDaCrianca(
  session: SessionUser,
  childId: string,
  conversaId: string,
): Promise<ConversaDaCriancaLida> {
  const criancas = await readCriancasDosRecados(session)
  if (criancas.state !== 'ok') return { state: 'falhou' }
  const crianca = criancas.value.find((child) => child.id.toLowerCase() === childId.toLowerCase())
  if (!crianca) return { state: 'nao-encontrada' }
  const request = await homeRequest(session)
  const url = new URL(
    `/api/familia/children/${encodeURIComponent(crianca.id)}/recados/${encodeURIComponent(conversaId)}`,
    request.url,
  )
  const response = await Promise.resolve()
    .then(() =>
      guardianHelp.conversation.GET(
        new Request(url, { headers: request.headers, signal: request.signal }),
        { params: Promise.resolve({ id: crianca.id, threadId: conversaId }) },
      ),
    )
    .catch(() => null)
  if (!response) return { state: 'falhou' }
  if (response.status === 404 || response.status === 400) return { state: 'nao-encontrada' }
  if (!response.ok) return { state: 'falhou' }
  const parsed = GuardianConversationSchema.safeParse(await response.json().catch(() => null))
  return parsed.success ? { state: 'ok', crianca, conversa: parsed.data } : { state: 'falhou' }
}

const NO_STORE = { 'cache-control': 'private, no-store' }

/**
 * `GET /api/familia/recados?cursor=<pedido>`: o "Carregar mais" dos Recados e a releitura de uma
 * fonte que falhou. O cursor é o pedido composto (`codificarPedido`): o `before` do adulto, a
 * página de cada criança e as crianças cujos pedidos guardados devem ser relidos. A guarda de cada
 * criança é a da rota dela (o Auth e o members decidem); a página do adulto é a da própria conta.
 */
export async function recadosMais(request: Request): Promise<Response> {
  const session = await getSession()
  if (!session)
    return Response.json(
      { error: { code: 'UNAUTHORIZED', message: 'Entre novamente.' } },
      { status: 401, headers: NO_STORE },
    )
  const pedido = lerPedido(new URL(request.url).searchParams.get('cursor'))
  if (!pedido)
    return Response.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Pedido inválido.' } },
      { status: 400, headers: NO_STORE },
    )
  const resposta = await lerFontes(request, pedido, (before) =>
    shell.members.listTeacherThreads(before ? { before } : {}),
  )
  return Response.json(resposta, { headers: NO_STORE })
}
