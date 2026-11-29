import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Consumer = NonNullable<GatewayConfigInput['consumers']>[number]

const MIN_TOKEN_LENGTH = 16

/** localhost, 127.0.0.1 ou ::1: em produção apontaria o proxy para o próprio gateway. */
function isLoopbackHost(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return (
    host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost')
  )
}
type Service = GatewayConfigInput['services'][string]

/**
 * O que o consumidor HMAC `institutions` alcança, e nada mais (`allowedRouteIds`): as três rotas
 * internas de vínculo do auth, as duas de perfil do lote 14 (criar o perfil da criança inscrita e
 * conferir o dono), o envio de e-mail do Messaging e, desde o lote 16, a liberação de cada mês da
 * cortesia (`members-webhook-grant-manual`, da config real) e a contagem das famílias pagantes
 * pelo código (`members-internal-code-plan-payers`, daqui), desde o lote 17, a sincronização do
 * mural no hub (`hub-internal-institution-wall-sync`, daqui) e, desde o lote 18, as três leituras
 * do members para a tarefa e o plano (os conjuntos usáveis, um conjunto e as evidências). Sem a
 * lista, uma assinatura válida dele alcançaria qualquer rota HMAC sem `allowedConsumers`
 * (ensure-buyer, password-tokens…).
 */
export const INSTITUTIONS_CONSUMER_ROUTE_IDS = [
  'auth-internal-institution-links-save',
  'auth-internal-institution-links-end',
  'auth-internal-institution-links-check',
  'auth-internal-profiles-create',
  'auth-internal-profiles-ownership',
  'messaging-send',
  'members-webhook-grant-manual',
  'members-internal-code-plan-payers',
  // Lote 17: o estado inteiro da instituição empurrado ao mural do hub.
  'hub-internal-institution-wall-sync',
  // Lote 18: os conjuntos de aulas usáveis e as evidências de vários perfis (só leitura).
  'members-internal-lesson-sets-list',
  'members-internal-lesson-set-get',
  'members-internal-lesson-evidence',
  // Lote 19: a idade em anos (auth) e o posto guardado (members) para a área da instituição.
  'auth-internal-profiles-ages',
  'members-internal-journey-levels',
] as const

/**
 * Instituições (@sistemazero/institutions): escolas, clínicas e projetos parceiros. Só entra na
 * config quando `INSTITUTIONS_URL` existe: o serviço nasce só no staging, então o gateway de
 * produção (sem a variável) segue idêntico ao de hoje. Quem é a pessoa vem do JWT (x-auth-*
 * injetados); o serviço exige o token interno (`x-internal-token`).
 *
 * - Equipe do Sistema Zero (`/institutions/admin/...`): o escopo do Kids nega o segmento `admin`.
 * - Quem foi convidado (lote 11): a consulta pública do convite (POST com o token no corpo, sem
 *   auth, limite baixo por IP: o log de acesso grava o caminho, então o token nunca vai na URL) e
 *   o aceite (JWT de conta ativa, qualquer papel, com trilha de auditoria). O Kids também não alcança: o `kidsMayAccess`
 *   não libera `/institutions/*` nem ao responsável nem ao aluno, e o serviço recusa a sessão de
 *   perfil, a do Kids e a de suporte pelos cabeçalhos de identidade.
 * - As rotas internas de vínculo do auth (`/auth/internal/institution-links*`), por HMAC só do
 *   consumidor `institutions`, com o token interno do auth (`authTransforms`).
 * - A inscrição pelo código (lote 14): a consulta pública do código (POST, limite por IP) e a
 *   interna do SSR do funil (HMAC `funnel`); as rotas da família (JWT de conta ativa; o responsável
 *   do Kids alcança só estas pelo `kidsMayAccess`, o aluno nenhuma) e as internas do funil
 *   (conferir e confirmar, HMAC `funnel`). As de perfil do auth (`/auth/internal/profiles` e
 *   `/ownership`), por HMAC só do consumidor `institutions`.
 * - O plano de cortesia (lote 16): o bloco da equipe (leitura da equipe, escrita só admin, com
 *   trilha), as rotas do espaço da instituição (`/institutions/space/:institutionId/*`: JWT de
 *   conta ativa; quem confere o vínculo de gestão ou coordenação, pelo `x-auth-institutions` que a
 *   borda injeta do token, é o serviço; o Kids não alcança), o aceite da família
 *   (`/institutions/enrollments/:id/courtesy`, o responsável do Kids alcança) e a rota interna do
 *   members que conta as famílias pagantes pelo código (HMAC só do `institutions`, o token interno
 *   do members; mora aqui porque só existe com o serviço).
 * - O mural de cada instituição (lote 17): o interruptor da equipe e do espaço, a autorização da
 *   família (`/institutions/enrollments/:id/mural`), a sincronização com o hub
 *   (`PUT /hub/internal/institution-walls/:institutionId`, HMAC só do `institutions`, o token
 *   interno do hub) e a moderação da instituição no hub (`/hub/institution/:institutionId/...`,
 *   JWT de conta ativa sem papel: o hub confere o vínculo do `x-auth-institutions`; o aluno do
 *   Kids não alcança pelo `kidsMayAccess`). As do hub moram aqui porque só existem com o serviço.
 * - A tarefa e o plano combinado (lote 18): as rotas do espaço
 *   (`/institutions/space/:institutionId/assignments*`: JWT de conta ativa, sem papel na borda; o
 *   serviço confere o vínculo do `x-auth-institutions` e, nas escritas, de novo no auth), a lista da
 *   equipe (`/institutions/admin/institutions/:id/assignments`, só leitura) e as leituras internas
 *   do members (`/members/internal/lesson-sets[/:id]` e `POST /members/internal/lesson-evidence`,
 *   HMAC só do `institutions`, o token interno do members; moram aqui porque só existem com o
 *   serviço). O Kids não alcança nada disso: `/institutions/space/*` fica fechado aos dois e os
 *   segmentos `admin` e `internal` são sempre negados.
 * - A área da instituição (lote 19): as leituras e escritas do espaço
 *   (`/institutions/space[/:institutionId[/overview|children[/:profileId]|professionals]]`, os
 *   convites, quem atende e tirar do espaço: JWT de conta ativa, sem papel na borda; o serviço
 *   confere o vínculo do `x-auth-institutions`, o convite aceito no banco e, nas escritas, o vínculo
 *   de novo no auth), o cartão do plano da criança (`GET /institutions/me/plans`, o aluno do Kids
 *   alcança) e o acompanhamento que a família vê (`GET /institutions/enrollments/:id/follow-up`, o
 *   responsável alcança), e as leituras internas da idade (`POST /auth/internal/profiles/ages`) e
 *   do posto (`POST /members/internal/journey-levels`), HMAC só do `institutions`.
 */
export function institutionsGateway(opts: {
  url: string
  transforms: Route['transforms']
  resilience: Omit<Service, 'name' | 'upstreamGroups'>
  /** O mesmo transform das outras rotas internas do auth (`authInternalTransforms`). */
  authTransforms?: Route['transforms']
  /**
   * Lotes 16 e 18: o token interno do members (`membersInternalTransforms` da config real), nas
   * rotas internas dos pagantes, dos conjuntos e das evidências.
   */
  membersTransforms?: Route['transforms']
  /** Lote 17: o token interno do hub (`hubInternalTransforms` da config real). */
  hubTransforms?: Route['transforms']
}): { service: Service; routes: Route[] } {
  const leituraDaEquipe = {
    service: 'institutions',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
    transforms: opts.transforms,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  // A equipe registra que entrou no espaço de uma instituição (com o motivo): toda a equipe,
  // com trilha de auditoria.
  const registroDaEquipe = {
    ...leituraDaEquipe,
    // Cadastro, código ou motivo de entrada: JSON pequeno.
    maxBodyBytes: 16 * 1024,
    audit: {},
    rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const escritaDaEquipe = {
    ...registroDaEquipe,
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
  } satisfies Partial<Route>
  // Rotas internas de vínculo no auth: só o consumidor `institutions`, corpo pequeno.
  const vinculoNoAuth = {
    service: 'auth',
    auth: {
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['institutions'],
    },
    transforms: opts.authTransforms ?? [],
    maxBodyBytes: 4 * 1024,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  // A família na inscrição pelo código (lote 14): qualquer conta ativa (o serviço recusa a sessão de
  // perfil, o aluno do Kids, o computador e, nas escritas, o suporte).
  const familia = {
    service: 'institutions',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms: opts.transforms,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const escritaDaFamilia = {
    ...familia,
    maxBodyBytes: 4 * 1024,
    audit: {},
    // A escrita pode chamar o auth duas vezes (dono do perfil e vínculo) antes de responder.
    timeoutMs: 15_000,
    rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  // O funil (SSR da página do código e o mini checkout): HMAC só do consumidor `funnel`.
  const doFunil = {
    service: 'institutions',
    auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
    transforms: opts.transforms,
    maxBodyBytes: 4 * 1024,
  } satisfies Partial<Route>
  // O espaço da instituição (lote 16): qualquer conta ativa chega; o serviço confere o vínculo de
  // gestão ou coordenação do cabeçalho e, nas escritas, de novo no auth (por isso o prazo maior).
  const espaco = {
    service: 'institutions',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms: opts.transforms,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const escritaDoEspaco = {
    ...espaco,
    maxBodyBytes: 4 * 1024,
    audit: {},
    timeoutMs: 15_000,
    rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  // A moderação do mural da instituição no hub (lote 17): qualquer conta ativa chega; o hub confere
  // o vínculo do cabeçalho. Corpo `{reason?}` pequeno, com trilha.
  const moderacaoDoMural = {
    service: 'hub',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms: opts.hubTransforms ?? [],
    maxBodyBytes: 4 * 1024,
    audit: {},
    rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  // As leituras internas do members para a tarefa e o plano (lote 18): só o consumidor
  // `institutions`, com o token interno do members. O teto é o disjuntor do agregado (o serviço é
  // um principal só).
  const leituraDoMembers = {
    service: 'members',
    auth: {
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['institutions'],
    },
    transforms: opts.membersTransforms ?? [],
    rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const base = '/institutions/admin/institutions'
  const convites = '/institutions/invitations'
  const vinculos = '/auth/internal/institution-links'
  const inscricoes = '/institutions/enrollments'
  const espacoBase = '/institutions/space/:institutionId'
  return {
    service: {
      name: 'institutions',
      upstreamGroups: { default: [{ url: opts.url, healthCheckPath: '/readyz' }] },
      ...opts.resilience,
    },
    routes: [
      { ...leituraDaEquipe, id: 'institutions-admin-list', methods: ['GET'], pathPattern: base },
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-get',
        methods: ['GET'],
        pathPattern: `${base}/:id`,
      },
      { ...escritaDaEquipe, id: 'institutions-admin-create', methods: ['POST'], pathPattern: base },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-update',
        methods: ['PATCH'],
        pathPattern: `${base}/:id`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-codes-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/codes`,
      },
      {
        ...registroDaEquipe,
        id: 'institutions-admin-entries-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/entries`,
      },
      // ── Pessoas (lote 11): a lista é da equipe; convidar, reenviar e cancelar, do admin ──
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-people-list',
        methods: ['GET'],
        pathPattern: `${base}/:id/people`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-invitations-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/invitations`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-invitations-resend',
        methods: ['POST'],
        pathPattern: `${base}/:id/invitations/:invitationId/resend`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-invitations-revoke',
        methods: ['POST'],
        pathPattern: `${base}/:id/invitations/:invitationId/revoke`,
      },
      // ── Quem foi convidado (lote 11) ─────────────────────────────────────────────────────
      // A página pública do convite: o token é o segredo e vai no CORPO (o log de acesso grava o
      // caminho). Limite por IP baixo: quem abre o link lê poucas vezes, e adivinhar um token de 32
      // bytes não tem chance.
      {
        id: 'institutions-invitation-lookup',
        methods: ['POST'],
        pathPattern: `${convites}/lookup`,
        service: 'institutions',
        auth: 'public',
        transforms: opts.transforms,
        maxBodyBytes: 4 * 1024,
        rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
      },
      // O aceite: qualquer conta ativa (o serviço confere o e-mail do convite e recusa as sessões
      // de perfil, Kids e suporte), poucas tentativas por pessoa e trilha de auditoria (dá
      // acesso ao espaço de uma instituição).
      {
        id: 'institutions-invitation-accept',
        methods: ['POST'],
        pathPattern: `${convites}/accept`,
        service: 'institutions',
        auth: { required: true, mode: 'any', strategies: ['jwt'] },
        authorize: { statuses: ['active'] },
        transforms: opts.transforms,
        maxBodyBytes: 4 * 1024,
        audit: {},
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      // ── Vínculos no auth (lote 10 no auth, borda no lote 11) ─────────────────────────────
      {
        ...vinculoNoAuth,
        id: 'auth-internal-institution-links-save',
        methods: ['POST'],
        pathPattern: vinculos,
      },
      {
        ...vinculoNoAuth,
        id: 'auth-internal-institution-links-end',
        methods: ['POST'],
        pathPattern: `${vinculos}/:id/end`,
      },
      {
        ...vinculoNoAuth,
        id: 'auth-internal-institution-links-check',
        methods: ['GET'],
        pathPattern: `${vinculos}/check`,
      },
      // ── A inscrição pelo código (lote 14) ──────────────────────────────────────────────────
      // A consulta do código: pública (a família abre o link sem sessão), POST com o código no
      // corpo, limite por IP. Nunca devolve ids nem pessoas.
      {
        id: 'institutions-code-lookup',
        methods: ['POST'],
        pathPattern: '/institutions/codes/lookup',
        service: 'institutions',
        auth: 'public',
        transforms: opts.transforms,
        maxBodyBytes: 4 * 1024,
        rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
      },
      // A mesma consulta para o SSR do funil: o limite por visitante é o do funil; aqui só o
      // disjuntor do agregado.
      {
        ...doFunil,
        id: 'institutions-internal-code-lookup',
        methods: ['POST'],
        pathPattern: '/institutions/internal/codes/lookup',
        rateLimit: { max: 3000, windowMs: 60_000, by: 'principal' },
      },
      // A família. ⚠️ O literal `options` (GET) vem antes de `/:id` (GET) no registro.
      {
        ...familia,
        id: 'institutions-enrollment-options',
        methods: ['GET'],
        pathPattern: `${inscricoes}/options`,
      },
      {
        ...familia,
        id: 'institutions-enrollment-list',
        methods: ['GET'],
        pathPattern: inscricoes,
      },
      {
        ...escritaDaFamilia,
        id: 'institutions-enrollment-create',
        methods: ['POST'],
        pathPattern: inscricoes,
        maxBodyBytes: 8 * 1024,
      },
      {
        ...familia,
        id: 'institutions-enrollment-get',
        methods: ['GET'],
        pathPattern: `${inscricoes}/:id`,
      },
      {
        ...escritaDaFamilia,
        id: 'institutions-enrollment-child',
        methods: ['POST'],
        pathPattern: `${inscricoes}/:id/child`,
      },
      {
        ...escritaDaFamilia,
        id: 'institutions-enrollment-end',
        methods: ['POST'],
        pathPattern: `${inscricoes}/:id/end`,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      // O funil confere antes de cobrar e confirma depois do plano (a confirmação pode criar o
      // perfil e o vínculo no auth: prazo maior).
      {
        ...doFunil,
        id: 'institutions-internal-enrollment-check',
        methods: ['POST'],
        pathPattern: '/institutions/internal/enrollments/check',
        rateLimit: { max: 1200, windowMs: 60_000, by: 'principal' },
      },
      {
        ...doFunil,
        id: 'institutions-internal-enrollment-confirm',
        methods: ['POST'],
        pathPattern: '/institutions/internal/enrollments/confirm',
        timeoutMs: 20_000,
        rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
      },
      // Lote 15: o preço do código da conta (tela Planos e a cobrança pela origem `family-plan`).
      // O funil lê a cada `plan-options` e confere de novo antes de cobrar: o teto é o disjuntor do
      // agregado (o funil é um principal só).
      {
        ...doFunil,
        id: 'institutions-internal-code-plan-eligibility',
        methods: ['POST'],
        pathPattern: '/institutions/internal/families/code-plan-eligibility',
        rateLimit: { max: 1200, windowMs: 60_000, by: 'principal' },
      },
      // Os perfis no auth (lote 14): criar o da criança inscrita (dentro do teto do plano) e
      // conferir o dono. Só o consumidor `institutions`, com o token interno do auth.
      {
        ...vinculoNoAuth,
        id: 'auth-internal-profiles-create',
        methods: ['POST'],
        pathPattern: '/auth/internal/profiles',
      },
      {
        ...vinculoNoAuth,
        id: 'auth-internal-profiles-ownership',
        methods: ['POST'],
        pathPattern: '/auth/internal/profiles/ownership',
        rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      },
      // ── O plano de cortesia (lote 16) ──────────────────────────────────────────────────────
      // A equipe: o bloco da página da instituição no Admin.
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-courtesy-get',
        methods: ['GET'],
        pathPattern: `${base}/:id/courtesy`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-courtesy-indicate',
        methods: ['POST'],
        pathPattern: `${base}/:id/courtesies`,
        // A indicação manda o e-mail pela borda antes de responder.
        timeoutMs: 15_000,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-courtesy-cancel',
        methods: ['POST'],
        pathPattern: `${base}/:id/courtesies/:courtesyId/cancel`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-courtesy-stop',
        methods: ['POST'],
        pathPattern: `${base}/:id/courtesies/:courtesyId/stop`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-courtesy-recount',
        methods: ['POST'],
        pathPattern: `${base}/:id/courtesy/recount`,
        // "Contar de novo agora" pergunta ao members em páginas de 500 contas.
        timeoutMs: 30_000,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      // O espaço da instituição (a E6 do lote 19 desenha a tela sobre estas rotas).
      {
        ...espaco,
        id: 'institutions-space-courtesy-get',
        methods: ['GET'],
        pathPattern: `${espacoBase}/courtesy`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-courtesy-indicate',
        methods: ['POST'],
        pathPattern: `${espacoBase}/courtesies`,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-courtesy-cancel',
        methods: ['POST'],
        pathPattern: `${espacoBase}/courtesies/:courtesyId/cancel`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-courtesy-stop',
        methods: ['POST'],
        pathPattern: `${espacoBase}/courtesies/:courtesyId/stop`,
      },
      // O aceite da família: libera o mês no members, cria o perfil e grava o vínculo no auth.
      {
        ...escritaDaFamilia,
        id: 'institutions-enrollment-courtesy',
        methods: ['POST'],
        pathPattern: `${inscricoes}/:id/courtesy`,
        timeoutMs: 25_000,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      // A contagem das famílias pagantes pelo código: HMAC só do consumidor `institutions`, com o
      // token interno do members. A lista de até 500 contas cabe em 32 KB.
      {
        id: 'members-internal-code-plan-payers',
        methods: ['POST'],
        pathPattern: '/members/internal/families/code-plan-payers',
        service: 'members',
        auth: {
          required: true,
          mode: 'any',
          strategies: ['hmac'],
          allowedConsumers: ['institutions'],
        },
        transforms: opts.membersTransforms ?? [],
        maxBodyBytes: 32 * 1024,
        rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      },
      // ── O mural de cada instituição (lote 17) ──────────────────────────────────────────────
      // A família autoriza a criança no mural da clínica (a escrita de sempre da família).
      {
        ...escritaDaFamilia,
        id: 'institutions-enrollment-mural',
        methods: ['POST'],
        pathPattern: `${inscricoes}/:id/mural`,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      // A equipe lê o bloco "Mural" da instituição; liga e desliga o da clínica só o admin, com o
      // motivo e a trilha.
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-mural-get',
        methods: ['GET'],
        pathPattern: `${base}/:id/mural`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-mural-set',
        methods: ['POST'],
        pathPattern: `${base}/:id/mural`,
        maxBodyBytes: 4 * 1024,
      },
      // A coordenação da clínica liga o mural pelo espaço (o serviço confere o vínculo na hora no
      // auth, por isso o prazo maior).
      {
        ...espaco,
        id: 'institutions-space-mural-get',
        methods: ['GET'],
        pathPattern: `${espacoBase}/mural`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-mural-set',
        methods: ['POST'],
        pathPattern: `${espacoBase}/mural`,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      // A sincronização com o hub: o `institutions` empurra o estado inteiro da instituição (até
      // 1000 perfis autorizados na clínica cabem em 64 KB). HMAC só do consumidor `institutions`,
      // com o token interno do hub. O ciclo empurra cada instituição pendente: o teto é o
      // disjuntor do agregado (o serviço é um principal só).
      {
        id: 'hub-internal-institution-wall-sync',
        methods: ['PUT'],
        pathPattern: '/hub/internal/institution-walls/:institutionId',
        service: 'hub',
        auth: {
          required: true,
          mode: 'any',
          strategies: ['hmac'],
          allowedConsumers: ['institutions'],
        },
        transforms: opts.hubTransforms ?? [],
        maxBodyBytes: 64 * 1024,
        rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
      },
      // Quem cuida do mural da instituição tira do ar um post ou um comentário dele. JWT de conta
      // ativa, sem papel na borda: o hub confere o vínculo (gestão, coordenação ou professor na
      // escola; coordenação na clínica e na parceira) no `x-auth-institutions` e recusa a sessão de
      // perfil, o Kids e o suporte. Trilha de auditoria (tirar do ar é moderação).
      {
        ...moderacaoDoMural,
        id: 'hub-institution-thread-hide',
        methods: ['POST'],
        pathPattern: '/hub/institution/:institutionId/threads/:id/hide',
      },
      {
        ...moderacaoDoMural,
        id: 'hub-institution-comment-hide',
        methods: ['POST'],
        pathPattern: '/hub/institution/:institutionId/comments/:id/hide',
      },
      // ── A tarefa e o plano combinado (lote 18) ─────────────────────────────────────────────
      // O espaço: quem passa a tarefa ou combina o plano (o vínculo vem do cabeçalho). ⚠️ O literal
      // `options` (GET) vence o `:assignmentId` (GET) no registro. As opções e o detalhe chamam o
      // members (os conjuntos e as evidências), por isso o prazo maior.
      {
        ...espaco,
        id: 'institutions-space-assignments-options',
        methods: ['GET'],
        pathPattern: `${espacoBase}/assignments/options`,
        timeoutMs: 15_000,
      },
      {
        ...espaco,
        id: 'institutions-space-assignments-list',
        methods: ['GET'],
        pathPattern: `${espacoBase}/assignments`,
      },
      {
        ...espaco,
        id: 'institutions-space-assignment-get',
        methods: ['GET'],
        pathPattern: `${espacoBase}/assignments/:assignmentId`,
        timeoutMs: 15_000,
      },
      // Criar confere o vínculo no auth e lê o conjunto no members antes de gravar: 20 s. O corpo
      // leva até 60 crianças (uuids), por isso 8 KB.
      {
        ...escritaDoEspaco,
        id: 'institutions-space-assignment-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/assignments`,
        maxBodyBytes: 8 * 1024,
        timeoutMs: 20_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-assignment-update',
        methods: ['PATCH'],
        pathPattern: `${espacoBase}/assignments/:assignmentId`,
        // Mudar o rascunho pode encadear o vínculo no auth, o conjunto e as evidências no members
        // (três chamadas de até 5 s cada no serviço): o mesmo prazo do criar.
        timeoutMs: 20_000,
      },
      // Passar relê o conjunto e tira o retrato de novo; encerrar grava o resultado do instante.
      {
        ...escritaDoEspaco,
        id: 'institutions-space-assignment-pass',
        methods: ['POST'],
        pathPattern: `${espacoBase}/assignments/:assignmentId/pass`,
        timeoutMs: 20_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-assignment-end',
        methods: ['POST'],
        pathPattern: `${espacoBase}/assignments/:assignmentId/end`,
        timeoutMs: 20_000,
      },
      // A equipe: o bloco "Tarefas e planos" da página da instituição (sem nomes nem fatos).
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-assignments-get',
        methods: ['GET'],
        pathPattern: `${base}/:id/assignments`,
      },
      // As leituras internas do members: os conjuntos usáveis, um conjunto (o retrato da tarefa) e
      // as evidências de vários perfis (POST: a lista de perfis não cabe numa query). A de
      // evidências tem o teto do agregado do serviço (o detalhe e o ciclo) e até 60 perfis e 12
      // aulas no corpo (16 KB).
      {
        ...leituraDoMembers,
        id: 'members-internal-lesson-sets-list',
        methods: ['GET'],
        pathPattern: '/members/internal/lesson-sets',
      },
      {
        ...leituraDoMembers,
        id: 'members-internal-lesson-set-get',
        methods: ['GET'],
        pathPattern: '/members/internal/lesson-sets/:id',
      },
      {
        ...leituraDoMembers,
        id: 'members-internal-lesson-evidence',
        methods: ['POST'],
        pathPattern: '/members/internal/lesson-evidence',
        maxBodyBytes: 16 * 1024,
        timeoutMs: 10_000,
        rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
      },
      // ── A área da instituição (lote 19) ───────────────────────────────────────────────────
      // As leituras: a lista das áreas (o GET exato), o espaço, o Início da coordenação, as
      // crianças, a ficha e os profissionais. O início, as crianças e a ficha chamam o auth (as
      // idades) e o members (o posto e as evidências): 15 s.
      {
        ...espaco,
        id: 'institutions-space-list',
        methods: ['GET'],
        pathPattern: '/institutions/space',
      },
      {
        ...espaco,
        id: 'institutions-space-get',
        methods: ['GET'],
        pathPattern: espacoBase,
      },
      {
        ...espaco,
        id: 'institutions-space-overview',
        methods: ['GET'],
        pathPattern: `${espacoBase}/overview`,
        timeoutMs: 15_000,
      },
      {
        ...espaco,
        id: 'institutions-space-children',
        methods: ['GET'],
        pathPattern: `${espacoBase}/children`,
        timeoutMs: 15_000,
      },
      {
        ...espaco,
        id: 'institutions-space-child-get',
        methods: ['GET'],
        pathPattern: `${espacoBase}/children/:profileId`,
        timeoutMs: 15_000,
      },
      {
        ...espaco,
        id: 'institutions-space-professionals',
        methods: ['GET'],
        pathPattern: `${espacoBase}/professionals`,
      },
      // As escritas da coordenação (o vínculo de novo no auth antes de gravar; convidar e reenviar
      // mandam o e-mail).
      {
        ...escritaDoEspaco,
        id: 'institutions-space-invitations-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/invitations`,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-invitations-resend',
        methods: ['POST'],
        pathPattern: `${espacoBase}/invitations/:invitationId/resend`,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-invitations-revoke',
        methods: ['POST'],
        pathPattern: `${espacoBase}/invitations/:invitationId/revoke`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-enrollment-professional',
        methods: ['POST'],
        pathPattern: `${espacoBase}/enrollments/:enrollmentId/professional`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-enrollment-end',
        methods: ['POST'],
        pathPattern: `${espacoBase}/enrollments/:enrollmentId/end`,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      // O cartão do plano no Início da criança (a sessão de perfil; o aluno do Kids alcança) e o
      // acompanhamento que a família vê (o responsável alcança). As duas leem as evidências.
      {
        ...familia,
        id: 'institutions-child-plans',
        methods: ['GET'],
        pathPattern: '/institutions/me/plans',
        timeoutMs: 10_000,
      },
      {
        ...familia,
        id: 'institutions-enrollment-follow-up',
        methods: ['GET'],
        pathPattern: `${inscricoes}/:id/follow-up`,
        timeoutMs: 10_000,
      },
      // As leituras internas da idade (auth) e do posto (members): HMAC só do `institutions`.
      {
        ...vinculoNoAuth,
        id: 'auth-internal-profiles-ages',
        methods: ['POST'],
        pathPattern: '/auth/internal/profiles/ages',
        rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      },
      {
        ...leituraDoMembers,
        id: 'members-internal-journey-levels',
        methods: ['POST'],
        pathPattern: '/members/internal/journey-levels',
        maxBodyBytes: 4 * 1024,
      },
    ],
  }
}

/** O consumidor HMAC `institutions`, ou `undefined` (sem o segredo, ou segredo curto). */
function institutionsConsumer(
  env: Record<string, string | undefined>,
  warn: (message: string) => void,
): Consumer | undefined {
  const secret = env.INSTITUTIONS_HMAC_SECRET?.trim() ?? ''
  if (!secret) {
    if (env.NODE_ENV === 'production') {
      warn(
        '[gateway] INSTITUTIONS_HMAC_SECRET ausente: o aceite do convite, o retirar e o e-mail do convite ficam sem a borda',
      )
    }
    return undefined
  }
  if (secret.length < MIN_TOKEN_LENGTH) {
    warn(
      '[gateway] INSTITUTIONS_HMAC_SECRET curto demais: o consumidor institutions fica desligado',
    )
    return undefined
  }
  return {
    id: 'institutions',
    hmacSecret: secret,
    allowedCidrs: (env.INSTITUTIONS_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
      .split(',')
      .map((cidr) => cidr.trim())
      .filter(Boolean),
    allowedRouteIds: [...INSTITUTIONS_CONSUMER_ROUTE_IDS],
  }
}

/**
 * Lê `INSTITUTIONS_URL`, `INSTITUTIONS_INTERNAL_TOKEN` e `INSTITUTIONS_HMAC_SECRET` e monta o
 * serviço, as rotas e o consumidor, ou devolve `undefined` (o gateway fica como hoje). Uma variável
 * do serviço novo nunca derruba a borda: URL ausente ou inválida, loopback em produção, token com
 * menos de 16 caracteres, ou produção sem o token interno desligam só estas rotas, com aviso no
 * boot (o serviço recusaria tudo sem o token). Segredo HMAC ausente ou curto desliga só o
 * consumidor (as rotas continuam). O token tem o MESMO valor do `INTERNAL_API_TOKEN` do serviço, e
 * o segredo o MESMO `INSTITUTIONS_HMAC_SECRET` do serviço; os dois lados aparam.
 */
export function institutionsGatewayFromEnv(
  env: Record<string, string | undefined>,
  resilience: Omit<Service, 'name' | 'upstreamGroups'>,
  warn: (message: string) => void = console.warn,
  extra: {
    authTransforms?: Route['transforms']
    membersTransforms?: Route['transforms']
    /** Lote 17: o token interno do hub (a sincronização do mural e a moderação da instituição). */
    hubTransforms?: Route['transforms']
  } = {},
): { service: Service; routes: Route[]; consumer?: Consumer } | undefined {
  const url = env.INSTITUTIONS_URL?.trim() ?? ''
  if (!url) return undefined
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    warn('[gateway] INSTITUTIONS_URL inválida: as rotas /institutions/* ficam desligadas')
    return undefined
  }
  const production = env.NODE_ENV === 'production'
  if (production && isLoopbackHost(parsed)) {
    warn(
      '[gateway] INSTITUTIONS_URL aponta para localhost: as rotas /institutions/* ficam desligadas',
    )
    return undefined
  }
  const token = env.INSTITUTIONS_INTERNAL_TOKEN?.trim() ?? ''
  if (token && token.length < MIN_TOKEN_LENGTH) {
    warn(
      '[gateway] INSTITUTIONS_INTERNAL_TOKEN curto demais: as rotas /institutions/* ficam desligadas',
    )
    return undefined
  }
  if (!token && production) {
    warn('[gateway] INSTITUTIONS_INTERNAL_TOKEN ausente: as rotas /institutions/* ficam desligadas')
    return undefined
  }
  const montado = institutionsGateway({
    url,
    transforms: token
      ? [{ type: 'header-inject', options: { headers: { 'x-internal-token': token } } }]
      : [],
    resilience,
    authTransforms: extra.authTransforms,
    membersTransforms: extra.membersTransforms,
    hubTransforms: extra.hubTransforms,
  })
  const consumer = institutionsConsumer(env, warn)
  return consumer ? { ...montado, consumer } : montado
}
