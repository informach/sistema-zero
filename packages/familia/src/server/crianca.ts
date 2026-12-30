import 'server-only'
import { ParentConsentOverviewSchema, ParentConsentReviewSchema } from '@sistemazero/core/consents'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { GuardianManagementViewSchema } from '@sistemazero/core/family-identity/guardian-management'
import {
  ParentChildBandsSchema,
  type ParentDashboard,
  ParentDashboardSchema,
} from '@sistemazero/core/family-identity/parent-dashboard'
import { ParentGamesSchema } from '@sistemazero/core/family-identity/parent-games'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { parseParentChildSchool } from '@sistemazero/core/institutions'
import { ParentLessonInvestigationsSchema } from '@sistemazero/core/learning/lesson-learner-investigations'
import {
  ParentLessonDrawingsSchema,
  ParentLessonNotesSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { PedidosMuralDoResponsavelSchema } from '@sistemazero/core/mural/pedidos'
import {
  isParentDailyLimit,
  type ParentControls,
  parentPintaPaperSize,
} from '@sistemazero/core/parent-controls'
import {
  GuardianCreationDropsSchema,
  GuardianCreationsSchema,
  type GuardianCreationTool,
} from '@sistemazero/core/parent-controls/guardian-creations'
import {
  type GuardianGameTool,
  GuardianStudioGamesSchema,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  LeituraDoLimiteDaFamiliaSchema,
  PermissoesDaFamiliaPorCriancaSchema,
  permissoesDaCrianca,
} from '@sistemazero/member-shell/lib/arquipelago-contracts'
import { studyGrantSchema } from '@sistemazero/member-shell/lib/study-access'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { z } from 'zod'
import { parentDirectoryGroups } from '@/app/(app)/minha-familia/parent-directory-presentation'
import {
  type ChildPlace,
  type ChildTab,
  childPlaceOf,
  childTabOf,
} from '@/app/(app)/minha-familia/parent-routes'
import { autorizacaoQueMudou, autorizacoesQueMudaram } from '@/lib/crianca-autorizacoes'
import {
  type ArquipelagoDaCrianca,
  type AutorizacoesDaCrianca,
  abaPermitida,
  abasPermitidas,
  type ControlesDaCrianca,
  type CriacoesDaCrianca,
  type CriancaInfo,
  type CriancaOrigem,
  type CriancaPagina,
  type CriancaPermissoes,
  type JogosDaCrianca,
  juntarTextosEDesenhos,
  type LimitesDaCrianca,
  type OutroResponsavel,
  type PainelDaCrianca,
  type PerfilDaCrianca,
  permissoesDaGuarda,
  type SemanaDaCrianca,
  TODAS_AS_PERMISSOES,
} from '@/lib/crianca-data'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { canViewParentArea } from '@/lib/parent-view-session'
import type { ParentReportPrefsView, ProfileView } from '@/lib/types'
import {
  familyConsentOverview,
  familyConsents,
  guardianManagement,
  parentCreations,
  parentGames,
  parentLessonDrawings,
  parentLessonInvestigations,
  parentLessonNotes,
  parentMoldaModels,
  parentMuralPedidos,
  parentPensaIdeas,
  parentPintaDrawings,
  parentSonoraSongs,
  parentStudioGames,
} from '@/server/guardian-management'
import { listChildAvatarsReadonly } from '@/server/members'
import { multiplayerControlsOffered } from '@/server/multiplayer-controls'
import { readParentDashboard } from '@/server/parent-dashboard'
import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { readParentLearner, readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { lerRota } from '@/server/pending-decisions'
import { listReadonly } from '@/server/profiles'
import { readChildSchoolReadonly } from '@/server/school-routes'
import { shell } from '@/server/shell-context'

/** Onde moram as marcas de cada ferramenta no BFF do Família (19/12/2026). */
const MARCAS_DA_FERRAMENTA = {
  studio: { pasta: 'studio-games', rotas: parentStudioGames },
  pinta: { pasta: 'pinta-drawings', rotas: parentPintaDrawings },
  molda: { pasta: 'molda-models', rotas: parentMoldaModels },
  pensa: { pasta: 'pensa-ideas', rotas: parentPensaIdeas },
  sonora: { pasta: 'sonora-songs', rotas: parentSonoraSongs },
} as const

/**
 * A página da criança (Mesa da família, lote 3, 16/12/2026): o cabeçalho e as leituras da aba
 * aberta, no servidor e em paralelo, para o primeiro quadro sair pronto. Cada leitura é em melhor
 * esforço (`Read<T>`): a que falha vira `falhou` sozinha, sem derrubar as outras e sem virar zero.
 *
 * As leituras da criança chamam as rotas BFF de sempre aqui mesmo (`lerRota`), com a sessão do
 * documento (`x-sz-session`) que `homeRequest` sintetiza: a guarda e a recusa são as das rotas.
 * O que escreve (chaves, aparelhos, autorizações, perfil) continua no navegador, pelas mesmas rotas.
 */

type Rotas = typeof import('@/server/shell')['shell']['routes']

export type CriancaRead =
  | { kind: 'ok'; pagina: CriancaPagina }
  /** Sem sessão (ou sessão que não vê a área da família): o login. */
  | { kind: 'login' }
  /** Criança de outra família, removida ou fora da guarda: de volta a Minha família. */
  | { kind: 'fora' }
  /** O diretório não respondeu: a tela de perfis indisponíveis. */
  | { kind: 'indisponivel' }

export interface CriancaQuery {
  aba?: string
  onde?: string
  aluno?: string
  pedido?: string
}

/** O corpo JSON de uma resposta 2xx de rota BFF; `null` no resto. */
async function corpoDaRota(call: () => Response | Promise<Response>): Promise<unknown> {
  const response = await Promise.resolve()
    .then(call)
    .catch(() => null)
  if (!response?.ok) return null
  return response.json().catch(() => null)
}

/** Uma rota da criança, com o status (o 404 de "ainda sem chaves" não é falha passageira). */
async function respostaDaRota(
  request: Request,
  handler: (request: Request, context: { params: Promise<{ id: string }> }) => unknown,
  id: string,
  caminho: string,
): Promise<{ status: number; body: unknown } | null> {
  const url = new URL(`/api/familia/children/${encodeURIComponent(id)}/${caminho}`, request.url)
  const response = (await Promise.resolve()
    .then(() =>
      handler(new Request(url, { headers: request.headers, signal: request.signal }), {
        params: Promise.resolve({ id }),
      }),
    )
    .catch(() => null)) as Response | null
  if (!response) return null
  return { status: response.status, body: await response.json().catch(() => null) }
}

/** Um pedido BFF para outro caminho (as rotas da conta: resumo por e-mail, jogo, aparelhos). */
function pedidoPara(request: Request, caminho: string): Request {
  return new Request(new URL(caminho, request.url), {
    headers: request.headers,
    signal: request.signal,
  })
}

const UsageSchema = z.object({
  usage: z.object({
    todaySeconds: z.number().nonnegative(),
    days: z.array(z.object({ day: z.string(), seconds: z.number().nonnegative() })).max(31),
    weekSeconds: z.number().nonnegative(),
    activeDays: z.number().int().nonnegative(),
  }),
})

const ReportPrefsSchema = z.object({
  disabled: z.boolean(),
  nextSendAt: z.string().nullable().optional(),
})

const ChildrenStatsSchema = z
  .object({
    children: z.array(ParentDashboardSchema),
    pendingProfileIds: z.array(IdentityUuidSchema).optional(),
  })
  .strict()

const GrantsSchema = z.object({
  grants: z.array(studyGrantSchema),
  pinRequired: z.boolean().optional(),
})

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** O resumo: o perfil de antes pelo `children-stats`, a guarda nova pela leitura dela. */
async function lerPainel(
  request: Request,
  routes: Rotas,
  origem: CriancaOrigem,
  id: string,
): Promise<PainelDaCrianca> {
  if (origem.kind === 'guarda') {
    const read = await readParentDashboard(id).catch(() => null)
    if (read?.kind === 'ok') return lido(read.value)
    return read?.kind === 'pending' ? { state: 'pendente' } : FALHOU
  }
  const response = await Promise.resolve()
    .then(() => requireParentGateAccountOnly(routes.childrenStats.GET)(request, undefined))
    .catch(() => null)
  if (!response) return FALHOU
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const code = (body as { error?: { code?: unknown } } | null)?.error?.code
    return code === 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' ? { state: 'pendente' } : FALHOU
  }
  const parsed = ChildrenStatsSchema.safeParse(body)
  if (!parsed.success) return FALHOU
  const found = parsed.data.children.find((child) => same(child.profileId, id))
  if (found) return lido(found)
  return parsed.data.pendingProfileIds?.some((item) => same(item, id))
    ? { state: 'pendente' }
    : FALHOU
}

async function lerUso(request: Request, routes: Rotas, id: string) {
  const body = await lerRota(
    request,
    requireParentGateAccountOnly(routes.parentChildUsage.GET),
    { id },
    'usage',
  )
  const parsed = UsageSchema.safeParse(body)
  return parsed.success ? lido(parsed.data.usage) : FALHOU
}

async function lerControles(
  request: Request,
  routes: Rotas,
  id: string,
): Promise<Read<ControlesDaCrianca> | { state: 'ausente' }> {
  const reply = await respostaDaRota(
    request,
    requireParentGateAccountOnly(routes.parentChildControls.GET),
    id,
    'controls',
  )
  if (reply?.status === 404) return { state: 'ausente' }
  if (reply?.status !== 200) return FALHOU
  const body = reply.body as {
    controls?: unknown
    rankingDefault?: unknown
    zappyInTools?: unknown
    school?: unknown
  } | null
  const controls = body?.controls
  if (
    typeof controls !== 'object' ||
    controls === null ||
    !('dailyLimitMinutes' in controls) ||
    !isParentDailyLimit(controls.dailyLimitMinutes)
  )
    return FALHOU
  return lido({
    controls: controls as ParentControls,
    rankingDefault: body?.rankingDefault === true,
    zappyInTools: typeof body?.zappyInTools === 'boolean' ? body.zappyInTools : null,
    school: parseParentChildSchool(body?.school),
  })
}

async function lerSemana(
  request: Request,
  routes: Rotas,
  origem: CriancaOrigem,
  id: string,
  permissoes: CriancaPermissoes,
): Promise<SemanaDaCrianca> {
  const decide = permissoes.decide
  const [painel, notas, desenhos, jogos, testes, uso, controles, resumo, pedidos] =
    await Promise.all([
      lerPainel(request, routes, origem, id),
      lerRota(request, parentLessonNotes.GET, { id }, 'lesson-notes'),
      lerRota(request, parentLessonDrawings.GET, { id }, 'lesson-drawings'),
      lerRota(request, parentGames.GET, { id }, 'games'),
      lerRota(request, parentLessonInvestigations.GET, { id }, 'investigations'),
      lerUso(request, routes, id),
      decide ? lerControles(request, routes, id) : Promise.resolve(null),
      corpoDaRota(() =>
        requireParentGateAccountOnly(routes.parentReportPrefs.GET)(
          pedidoPara(request, '/api/familia/report-prefs'),
          undefined,
        ),
      ),
      decide ? lerRota(request, parentMuralPedidos.lista.GET, { id }, 'mural-pedidos') : null,
    ])
  const notes = ParentLessonNotesSchema.safeParse(notas)
  // Os desenhos são um acréscimo: sem eles (fora do ar), a linha mostra só os textos.
  const drawings = ParentLessonDrawingsSchema.safeParse(desenhos)
  const games = ParentGamesSchema.safeParse(jogos)
  const investigations = ParentLessonInvestigationsSchema.safeParse(testes)
  const prefs = ReportPrefsSchema.safeParse(resumo)
  const mural = PedidosMuralDoResponsavelSchema.safeParse(pedidos)
  return {
    painel,
    notas:
      notes.success && same(notes.data.profileId, id)
        ? lido(
            juntarTextosEDesenhos(
              notes.data.notes,
              drawings.success && same(drawings.data.profileId, id) ? drawings.data.drawings : [],
            ),
          )
        : FALHOU,
    jogos:
      games.success && same(games.data.profileId, id) && games.data.state !== 'unavailable'
        ? lido(games.data as JogosDaCrianca)
        : FALHOU,
    testes:
      investigations.success && same(investigations.data.profileId, id)
        ? lido(investigations.data.investigations)
        : FALHOU,
    uso,
    limite:
      controles === null
        ? null
        : controles.state === 'ok'
          ? lido(controles.value.controls.dailyLimitMinutes)
          : FALHOU,
    resumo: prefs.success ? lido(prefs.data as ParentReportPrefsView) : FALHOU,
    pedidos: !decide
      ? null
      : mural.success && same(mural.data.profileId, id)
        ? lido(mural.data)
        : FALHOU,
  }
}

async function lerAparelhos(request: Request, routes: Rotas, id: string) {
  const body = await corpoDaRota(() =>
    routes.studyGrants.GET(
      pedidoPara(request, `/api/study/grants?${new URLSearchParams({ profileId: id })}`),
    ),
  )
  const parsed = GrantsSchema.safeParse(body)
  return parsed.success
    ? lido({ grants: parsed.data.grants, pinRequired: parsed.data.pinRequired ?? null })
    : FALHOU
}

/** "No Arquipélago": o tempo livre da família e a regra de visitas e fotos desta criança. */
async function lerArquipelago(
  request: Request,
  routes: Rotas,
  id: string,
): Promise<Read<ArquipelagoDaCrianca> | { state: 'fechado' }> {
  const limite = LeituraDoLimiteDaFamiliaSchema.safeParse(
    await corpoDaRota(() =>
      requireParentGateAccountOnly(routes.arquipelagoLimiteDaFamilia.GET)(
        pedidoPara(request, '/api/familia/arquipelago/limite'),
        undefined,
      ),
    ),
  )
  if (!limite.success) return FALHOU
  if (!limite.data.algumaCriancaVe) return { state: 'fechado' }
  const permissoes = PermissoesDaFamiliaPorCriancaSchema.safeParse(
    await corpoDaRota(() =>
      requireParentGateAccountOnly(routes.arquipelagoPermissoesDaFamilia.GET)(
        pedidoPara(request, '/api/familia/arquipelago/permissoes?porCrianca=1'),
        undefined,
      ),
    ),
  )
  if (!permissoes.success) return FALHOU
  return lido({
    limiteDiarioMinutos: limite.data.limiteDiarioMinutos,
    permissoes: permissoesDaCrianca(permissoes.data, id),
    porCrianca: permissoes.data.porCrianca !== undefined,
  })
}

async function lerLimites(
  request: Request,
  routes: Rotas,
  id: string,
  permissoes: CriancaPermissoes,
  irmaos: readonly { id: string; name: string }[],
  pendente: boolean,
): Promise<LimitesDaCrianca> {
  const [controles, uso, aparelhos, arquipelago] = await Promise.all([
    permissoes.decide ? lerControles(request, routes, id) : null,
    permissoes.decide && permissoes.semana ? lerUso(request, routes, id) : null,
    permissoes.organiza && !pendente ? lerAparelhos(request, routes, id) : null,
    permissoes.decide ? lerArquipelago(request, routes, id) : null,
  ])
  return {
    controles,
    uso,
    aparelhos,
    arquipelago,
    irmaos: irmaos.map((irmao) => irmao.name),
    irmaosComId: irmaos,
  }
}

/** Uma rota das criações (`/creations/<ferramenta>[/drops]`), com a ferramenta nos parâmetros. */
async function lerCriacaoDaFerramenta(
  request: Request,
  handler: (
    request: Request,
    context: { params: Promise<{ id: string; tool: string }> },
  ) => Promise<Response>,
  id: string,
  tool: GuardianCreationTool,
  caminho: string,
): Promise<unknown> {
  const url = new URL(`/api/familia/children/${encodeURIComponent(id)}/${caminho}`, request.url)
  const response = await Promise.resolve()
    .then(() =>
      handler(new Request(url, { headers: request.headers, signal: request.signal }), {
        params: Promise.resolve({ id, tool }),
      }),
    )
    .catch(() => null)
  if (!response?.ok) return null
  return response.json().catch(() => null)
}

/**
 * A aba Criações (16/12/2026): as criações do Pinta e do Molda (quem acompanha) e, para quem decide
 * pela criança, os arquivos que esperam por ela e o tamanho da folha nova do Pinta.
 */
async function lerCriacoes(
  request: Request,
  routes: Rotas,
  id: string,
  permissoes: CriancaPermissoes,
): Promise<CriacoesDaCrianca> {
  const lista = async (tool: GuardianCreationTool) => {
    const parsed = GuardianCreationsSchema.safeParse(
      await lerCriacaoDaFerramenta(
        request,
        parentCreations.list.GET,
        id,
        tool,
        `creations/${tool}`,
      ),
    )
    return parsed.success && same(parsed.data.profileId, id) ? lido(parsed.data) : FALHOU
  }
  const envios = async (tool: GuardianCreationTool) => {
    const parsed = GuardianCreationDropsSchema.safeParse(
      await lerCriacaoDaFerramenta(
        request,
        parentCreations.drops.GET,
        id,
        tool,
        `creations/${tool}/drops`,
      ),
    )
    return parsed.success && same(parsed.data.profileId, id) ? lido(parsed.data) : FALHOU
  }
  // Os jogos do Estúdio (18/12/2026): os vivos com o nome novo que espera e os tirados que voltam.
  const jogos = async (ferramenta: GuardianGameTool = 'studio') => {
    const { pasta, rotas } = MARCAS_DA_FERRAMENTA[ferramenta]
    const url = new URL(`/api/familia/children/${encodeURIComponent(id)}/${pasta}`, request.url)
    const response = await Promise.resolve()
      .then(() =>
        rotas.list.GET(new Request(url, { headers: request.headers, signal: request.signal }), {
          params: Promise.resolve({ id }),
        }),
      )
      .catch(() => null)
    const body = response?.ok ? await response.json().catch(() => null) : null
    const parsed = GuardianStudioGamesSchema.safeParse(body)
    return parsed.success && same(parsed.data.profileId, id) ? lido(parsed.data) : FALHOU
  }
  const decide = permissoes.decide
  const [
    pinta,
    molda,
    estudio,
    pintaGaleria,
    moldaGaleria,
    pensaGaleria,
    sonoraGaleria,
    enviosPinta,
    enviosMolda,
    controles,
  ] = await Promise.all([
    lista('pinta'),
    lista('molda'),
    jogos(),
    jogos('pinta'),
    jogos('molda'),
    jogos('pensa'),
    jogos('sonora'),
    decide ? envios('pinta') : null,
    decide ? envios('molda') : null,
    decide ? lerControles(request, routes, id) : null,
  ])
  return {
    pinta,
    molda,
    estudio,
    pintaGaleria,
    moldaGaleria,
    pensaGaleria,
    sonoraGaleria,
    envios: enviosPinta && enviosMolda ? { pinta: enviosPinta, molda: enviosMolda } : null,
    folha:
      controles === null || controles.state === 'ausente'
        ? null
        : controles.state === 'ok'
          ? lido(parentPintaPaperSize(controles.value.controls))
          : FALHOU,
  }
}

const OverviewRoute = (request: Request, context: { params: Promise<{ id: string }> }) =>
  familyConsentOverview.GET(request, context)

async function lerAutorizacoes(
  request: Request,
  id: string,
  permissoes: CriancaPermissoes,
  visaoBody: unknown,
): Promise<AutorizacoesDaCrianca> {
  const guardas = permissoes.principal
    ? await lerRota(request, guardianManagement.management.GET, { id }, 'guardians?limit=50')
    : undefined
  const visao = ParentConsentOverviewSchema.safeParse(visaoBody)
  const overview = visao.success && same(visao.data.profileId, id) ? visao.data : null
  const mudou = overview ? autorizacaoQueMudou(overview.items) : null
  let revisao: AutorizacoesDaCrianca['revisao'] = null
  if (mudou) {
    const query = new URLSearchParams({ purpose: mudou.purpose, contextKind: mudou.context.kind })
    if (mudou.context.kind === 'workshop_session') query.set('contextId', mudou.context.sessionId)
    if (mudou.context.kind === 'institution') query.set('contextId', mudou.context.institutionId)
    const review = ParentConsentReviewSchema.safeParse(
      await lerRota(request, familyConsents.GET, { id }, `consents?${query}`),
    )
    revisao =
      review.success && same(review.data.selection.profileId, id) ? lido(review.data) : FALHOU
  }
  let responsaveis: AutorizacoesDaCrianca['responsaveis'] = null
  if (guardas !== undefined) {
    const parsed = GuardianManagementViewSchema.safeParse(guardas)
    responsaveis =
      parsed.success && same(parsed.data.profileId, id)
        ? lido(
            parsed.data.guardians
              .filter((guardian) => guardian.state === 'active' && !guardian.current)
              .map(
                (guardian): OutroResponsavel => ({
                  label: guardian.label,
                  role: guardian.role,
                  permissions: guardian.permissions,
                }),
              ),
          )
        : FALHOU
  }
  return { visao: overview ? lido(overview) : FALHOU, revisao, responsaveis }
}

async function lerBanda(id: string) {
  const bands = await shell.members
    .getChildBandsReadonly([id])
    .then((response) =>
      response.status === 200 ? ParentChildBandsSchema.safeParse(response.body) : null,
    )
    .catch(() => null)
  return bands?.success
    ? (bands.data.bands.find((fact) => same(fact.profileId, id))?.band ?? null)
    : null
}

/** Os nomes dos irmãos na conta (o diretório que falha deixa a lista vazia). */
async function lerIrmaos(id: string): Promise<{ id: string; name: string }[]> {
  const directory = await readParentLearnerDirectory().catch(() => null)
  if (directory?.kind !== 'ok') return []
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  return [
    ...legacy
      .filter((item) => !same(item.id, id))
      .map((item) => ({ id: item.id.toLowerCase(), name: item.name })),
    ...guarded
      .filter((item) => !same(item.profileId, id))
      .map((item) => ({ id: item.profileId.toLowerCase(), name: item.label })),
  ]
}

/** A criança pedida e a origem dela (o perfil de antes ou a guarda nova). */
async function lerOrigem(
  id: string,
): Promise<
  | { kind: 'ok'; origem: CriancaOrigem; photoUrl: string | null }
  | Exclude<CriancaRead, { kind: 'ok' }>
> {
  const entry = await readParentLearner(id)
  if (entry.kind === 'unauthorized') return { kind: 'login' }
  if (entry.kind === 'not_found' || entry.kind === 'forbidden') return { kind: 'fora' }
  if (entry.kind !== 'ok') return { kind: 'indisponivel' }
  if (entry.value.kind === 'guarded_profile') {
    const profile: GuardedProfileSummary = entry.value.profile
    return { kind: 'ok', origem: { kind: 'guarda', profile }, photoUrl: profile.avatarUrl }
  }
  const profiles = await listReadonly()
  if (profiles.status !== 200) return { kind: 'indisponivel' }
  const profile = (profiles.body?.profiles ?? []).find((item: ProfileView) => item.id === id)
  // Criança de outra família (ou removida): de volta a Minha família, sem dizer se o perfil existe.
  if (!profile) return { kind: 'fora' }
  const avatars = await listChildAvatarsReadonly([profile.id]).catch(() => null)
  const photoUrl =
    avatars?.status === 200 ? (avatars.body?.avatars?.[profile.id]?.photoUrl ?? null) : null
  return { kind: 'ok', origem: { kind: 'legado', profile }, photoUrl }
}

/**
 * A página da criança. `requestOf` é o pedido das rotas da criança (`homeRequest`), montado só
 * depois de saber que a criança é da família.
 */
export async function readChildPage(
  requestOf: Request | (() => Promise<Request>),
  session: SessionUser | null,
  profileId: string,
  query: CriancaQuery = {},
  options: { voiceAvailable?: boolean } = {},
): Promise<CriancaRead> {
  if (!session || !canViewParentArea(session)) return { kind: 'login' }
  const found = await lerOrigem(profileId)
  if (found.kind !== 'ok') return found
  const { origem, photoUrl } = found
  const permissoes =
    origem.kind === 'guarda' ? permissoesDaGuarda(origem.profile) : TODAS_AS_PERMISSOES
  const request = typeof requestOf === 'function' ? await requestOf() : requestOf
  const routes: Rotas = (await import('@/server/shell')).shell.routes
  const [school, band, irmaos, visaoDoSelo] = await Promise.all([
    readChildSchoolReadonly(profileId).catch(() => null),
    lerBanda(profileId),
    lerIrmaos(profileId),
    // O número da aba Autorizações vem da leitura agregada (só quem decide), a mesma da aba.
    permissoes.decide
      ? lerRota(request, OverviewRoute, { id: profileId }, 'consents/overview')
      : Promise.resolve(null),
  ])
  const escola = school?.enrollments.length ? school : null
  const abas = abasPermitidas(permissoes, escola !== null)
  const aba: ChildTab = abaPermitida(childTabOf(query.aba), abas)
  const onde: ChildPlace =
    escola && (childPlaceOf(query.aba, query.onde) === 'escola' || !permissoes.semana)
      ? 'escola'
      : 'casa'
  const selo = ParentConsentOverviewSchema.safeParse(visaoDoSelo)
  const crianca: CriancaInfo =
    origem.kind === 'guarda'
      ? {
          id: profileId,
          name: origem.profile.label,
          photoUrl,
          band,
          birthDate: null,
          pendente: origem.profile.admission === 'pending',
        }
      : {
          id: profileId,
          name: origem.profile.name,
          photoUrl,
          band,
          birthDate: origem.profile.birthDate ?? null,
          pendente: origem.profile.admissionState === 'pending',
        }
  // Links antigos das duas abas passam pela mesma tela. Os dados só são lidos
  // para quem já tinha cada permissão e a consulta do selo é reaproveitada.
  const gerencia = aba === 'limites' || aba === 'autorizacoes'
  const [semana, limites, autorizacoes, perfil, criacoes] = await Promise.all([
    aba === 'semana' && permissoes.semana
      ? lerSemana(request, routes, origem, profileId, permissoes)
      : null,
    gerencia ? lerLimites(request, routes, profileId, permissoes, irmaos, crianca.pendente) : null,
    gerencia && permissoes.decide
      ? lerAutorizacoes(request, profileId, permissoes, visaoDoSelo)
      : null,
    aba === 'perfil'
      ? permissoes.semana
        ? lerPainel(request, routes, origem, profileId).then(
            (painel): PerfilDaCrianca => ({ painel }),
          )
        : Promise.resolve<PerfilDaCrianca>({ painel: null })
      : null,
    aba === 'criacoes' && permissoes.semana
      ? lerCriacoes(request, routes, profileId, permissoes)
      : null,
  ])
  // Sem a leitura do selo, a faixa vem do resumo da Semana (quando ela foi lida).
  const painel = semana?.painel ?? perfil?.painel
  const bandaDoPainel = painel?.state === 'ok' ? (painel.value as ParentDashboard).band.band : null
  return {
    kind: 'ok',
    pagina: {
      aba,
      onde,
      hoje: saoPauloDayKey(),
      contaId: session.id,
      crianca: { ...crianca, band: crianca.band ?? bandaDoPainel },
      origem,
      permissoes,
      abas,
      escola,
      autorizacoesPendentes:
        selo.success && same(selo.data.profileId, profileId)
          ? autorizacoesQueMudaram(selo.data.items)
          : null,
      ...(query.aluno ? { aluno: query.aluno } : {}),
      ...(query.pedido && IdentityUuidSchema.safeParse(query.pedido).success
        ? { pedido: query.pedido }
        : {}),
      voiceAvailable: options.voiceAvailable ?? false,
      multiplayerControls: multiplayerControlsOffered(),
      semana,
      limites,
      autorizacoes,
      perfil,
      criacoes,
    },
  }
}
