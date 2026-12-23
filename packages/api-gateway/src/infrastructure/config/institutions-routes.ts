import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { SCHOOL_PLAY_SESSION_PATH } from '@sistemazero/core/multiplayer/school-rooms'
import type { GatewayConfigInput } from './gateway-config.schema'
import {
  PROFILE_MERGE_CONSUMER_ROUTE_IDS,
  profileMergeInstitutionsRoutes,
} from './profile-merge-routes'
import { schoolLessonAssignmentGatewayRoutes } from './school-lesson-assignment-routes'
import {
  SCHOOL_LICENSES_CONSUMER_ROUTE_IDS,
  schoolLicensesGatewayRoutes,
} from './school-licenses-routes'
import { SCHOOL_WALL_CONSUMER_ROUTE_IDS, schoolWallGatewayRoutes } from './school-wall-routes'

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
 * O que o consumidor HMAC `institutions` alcança, e nada mais (`allowedRouteIds`): as rotas
 * internas de vínculo do auth, a do dono do perfil (a família escolhe a criança da conta), o envio
 * de e-mail do Messaging, desde o lote 17 a sincronização do mural no hub
 * (`hub-internal-institution-wall-sync`, daqui) e, desde o lote 18, as três leituras do members
 * para a tarefa (os conjuntos usáveis, um conjunto e as evidências). Sem a lista, uma assinatura
 * válida dele alcançaria qualquer rota HMAC sem `allowedConsumers` (ensure-buyer,
 * password-tokens…). E1 (04/12/2026): saíram criar o perfil da criança inscrita pelo código, a
 * liberação da cortesia (`members-webhook-grant-manual`), a contagem dos pagantes, as idades e os
 * postos da área. E4 (Sistema Zero Escola): as duas leituras do conteúdo da atividade da escola e
 * das tentativas da biblioteca no members.
 */
export const INSTITUTIONS_CONSUMER_ROUTE_IDS = [
  'auth-internal-institution-link-sources-apply',
  'auth-internal-institution-links-check',
  'auth-internal-profiles-ownership',
  'messaging-send',
  // Lote 17: o estado inteiro da instituição empurrado ao mural do hub.
  'hub-internal-institution-wall-sync',
  // Lote 18: os conjuntos de aulas usáveis e as evidências de vários perfis (só leitura).
  'members-internal-lesson-sets-list',
  'members-internal-lesson-set-get',
  'members-internal-lesson-evidence',
  // Trilhas por faixa (G1): o ranking do mês dos alunos de uma turma (só leitura).
  'members-internal-class-ranking',
  // E4: o conteúdo da atividade da escola (a revisão publicada) e as tentativas da biblioteca.
  'members-internal-school-content-resolve',
  'members-internal-school-content-attempts',
  // Oficinas da escola E-3: os cursos ao vivo que a escola pode escolher (só leitura).
  'members-internal-school-workshop-courses',
  'members-internal-school-workshop-course',
  // Oficinas da escola E-5: a turma do live materializada da agenda (e o cancelamento).
  'members-internal-school-workshops-materialize',
  'members-internal-school-workshops-cancel',
  // E5: o acesso do aluno da escola no Auth (perfil provisório, bilhete, crachá e tablet).
  'auth-internal-school-profiles',
  'auth-internal-school-profiles-resolve',
  'auth-internal-school-tickets',
  'auth-internal-school-badges',
  'auth-internal-school-learners-revoke',
  'auth-internal-school-device-codes',
  'auth-internal-school-devices-list',
  'auth-internal-school-devices-revoke',
  // Multiplayer na escola (23/12/2026): a sessão do crachá ainda aberta e o tempo do tablet.
  'auth-internal-school-session-standing',
  // E6: as vagas e as licenças da escola no Members (contrato, vagas e Jornada do professor).
  ...SCHOOL_LICENSES_CONSUMER_ROUTE_IDS,
  // Revisão do lote F: a guarda de agora de quem acompanha o perfil (a escola do filho e a correção
  // depois do bilhete), a mesma consulta do Members e do resgate no Auth.
  'auth-internal-guardian-authorization',
  // C4: o mural da escola (o envio e a decisão no hub; a fonte do jogo no Members).
  ...SCHOOL_WALL_CONSUMER_ROUTE_IDS,
  // Lote M: o propósito da junção do perfil da escola no da família, relido no Auth.
  ...PROFILE_MERGE_CONSUMER_ROUTE_IDS,
] as const

/**
 * Instituições (@sistemazero/institutions): o serviço das escolas (E1, 04/12/2026: a clínica, a
 * parceira, o código, a cortesia e a área saíram; o nome técnico continua). Só entra na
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
 * - A inscrição que existe (lote 14): ler, listar, escolher a criança e encerrar (JWT de conta
 *   ativa; o Kids não alcança: `/institutions/*` fica fechado ao responsável e ao aluno) e a rota
 *   do dono do perfil no auth (`/auth/internal/profiles/ownership`), por HMAC só do `institutions`.
 * - O mural de cada instituição (lote 17): o interruptor da equipe e do espaço, a autorização da
 *   família (`/institutions/enrollments/:id/mural`), a sincronização com o hub
 *   (`PUT /hub/internal/institution-walls/:institutionId`, HMAC só do `institutions`, o token
 *   interno do hub) e a moderação da instituição no hub (`/hub/institution/:institutionId/...`,
 *   JWT de conta ativa sem papel: o hub confere o vínculo do `x-auth-institutions`; o aluno do
 *   Kids não alcança pelo `kidsMayAccess`). As do hub moram aqui porque só existem com o serviço.
 * - A tarefa (lote 18): as rotas do espaço
 *   (`/institutions/space/:institutionId/assignments*`: JWT de conta ativa, sem papel na borda; o
 *   serviço confere o vínculo do `x-auth-institutions` e, nas escritas, de novo no auth), a lista da
 *   equipe (`/institutions/admin/institutions/:id/assignments`, só leitura) e as leituras internas
 *   do members (`/members/internal/lesson-sets[/:id]` e `POST /members/internal/lesson-evidence`,
 *   HMAC só do `institutions`, o token interno do members; moram aqui porque só existem com o
 *   serviço). O Kids não alcança nada disso: `/institutions/space/*` fica fechado aos dois e os
 *   segmentos `admin` e `internal` são sempre negados.
 * - A escola (E2 do Sistema Zero Escola, 04/12/2026): o bloco da escola, o contrato, as bibliotecas,
 *   as cobranças e a implantação pela equipe (`/institutions/admin/institutions/:id/school`,
 *   `…/contracts*`, `…/charges/*` e `…/steps/*`: leitura da equipe, escrita só admin, com trilha) e
 *   o espaço da escola (`/institutions/space/:institutionId/school*`: JWT de conta ativa, sem papel
 *   na borda; o serviço confere o vínculo de escola do `x-auth-institutions`, o convite aceito no
 *   banco e, nas escritas, o vínculo de novo no auth).
 * - Os alunos, a planilha e a matrícula na turma (E3, 04/12/2026), no mesmo espaço da escola e com
 *   a mesma regra: a planilha da secretaria (`…/school/imports*`: o corpo leva o CSV, até 512 KB, e
 *   salvar grava até 500 alunos numa transação, por isso o prazo maior), os alunos
 *   (`…/school/students`), a matrícula (`…/school/enrollments/:enrollmentId/activate|end|move`) e a
 *   planilha das turmas do ano para baixar (`…/school/years/:yearId/export`, CSV). Só a gestão e a
 *   coordenação (o serviço confere). O Kids não alcança: `/institutions/space/*` fica fechado.
 * - A atividade da escola, o resultado, os recados e a aula em sala (E4, 04/12/2026), no mesmo
 *   espaço e com a mesma regra (a professora da turma, a gestão e a coordenação; o serviço confere):
 *   `…/school/activities*`, `…/school/classes/:classId/session` e `…/school/sessions/:sessionId*`.
 *   Criar, mudar e atribuir leem o conteúdo no members (o prazo maior); o resultado lê as evidências
 *   ou as tentativas. A rota interna da regra do Zappy (`POST /institutions/internal/class-sessions/status`)
 *   é só do consumidor HMAC `members`, com o token interno do serviço. A família lê os recados
 *   (`GET /institutions/family/children/:profileId/school-messages`, JWT de conta ativa; o serviço
 *   confere no auth que o perfil é da conta). Lote F: a escola do filho (`…/school`, só leitura) e a
 *   correção das matrículas depois do resgate do bilhete (`POST …/school-sync`, com trilha). As leituras do members para a atividade
 *   (`/members/internal/school-content/*`) são só do consumidor `institutions`. O Kids não alcança
 *   nada disso: `/institutions/*` fica fechado ao responsável e ao aluno, e o segmento `internal` é
 *   sempre negado.
 * - A equipe da escola pelo app Escola (A2, 05/12/2026), no mesmo espaço e com a mesma regra:
 *   `…/school/people` (gestão e coordenação) e `…/school/invitations*` (convidar, reenviar e tirar,
 *   só a gestão; o serviço confere).
 * - A delegação de educador das oficinas da escola (oficinas E-2, 06/12/2026), no mesmo espaço:
 *   `…/school/educator-delegations*` (gestão e coordenação). A autoridade atual
 *   (`POST /institutions/internal/school-workshops/authority`) é só do consumidor HMAC `members`.
 * - Trilhas por faixa (T3, 07/12/2026): `POST /institutions/internal/profile-class-bands` (a turma
 *   vigente e a faixa da última turma terminada de cada perfil) é só do consumidor HMAC `members`.
 * - O aluno da escola, o bilhete, o tablet e o crachá (E5, 04/12/2026): no espaço, os bilhetes e os
 *   crachás da turma (`…/school/classes/:classId/tickets|badges`) e os tablets (`…/school/devices`,
 *   `…/devices/codes`, `…/devices/:deviceId/revoke`); as rotas do aluno no tablet
 *   (`/institutions/school-student/*`: JWT da sessão do crachá, a única sessão Kids que o
 *   `kidsMayAccess` deixa chegar aqui, e só a estas); o tablet no Auth (`/auth/school/device*`,
 *   `/badge`, `/enter`, `/session/renew|exit`: públicas com o Bearer e o token do aparelho
 *   repassados, o Auth confere e limita 10 crachás errados por tablet); o resgate do bilhete pelo
 *   Família (`/auth/school/tickets/check|redeem`: o Bearer repassado, o Auth confere a sessão
 *   regular e limita por conta); e as internas do Auth (`/auth/internal/school/*`, HMAC só do
 *   `institutions`, o token interno do auth).
 */
export function institutionsGateway(opts: {
  url: string
  transforms: Route['transforms']
  resilience: Omit<Service, 'name' | 'upstreamGroups'>
  /** O mesmo transform das outras rotas internas do auth (`authInternalTransforms`). */
  authTransforms?: Route['transforms']
  /**
   * Lote 18: o token interno do members (`membersInternalTransforms` da config real), nas rotas
   * internas dos conjuntos e das evidências.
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
  // A família na inscrição (lote 14): qualquer conta ativa (o serviço recusa a sessão de perfil, o
  // aluno do Kids, o computador e, nas escritas, o suporte).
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
  // O espaço da instituição: qualquer conta ativa chega; o serviço confere o vínculo do cabeçalho
  // e, nas escritas, de novo no auth (por isso o prazo maior).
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
  // As leituras internas do members para a tarefa (lote 18): só o consumidor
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
  // E5: as internas do acesso da escola no Auth (só o consumidor `institutions`).
  const acessoNoAuth = {
    ...vinculoNoAuth,
    rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  // E5: o tablet da escola no Auth. Público com o Bearer e o token do aparelho repassados: o Auth
  // confere tudo. A sala inteira usa a mesma internet, então o teto por IP é alto (o limite que vale
  // é o do Auth: 10 crachás errados a cada 10 minutos em cada tablet).
  const tabletNoAuth = {
    service: 'auth',
    auth: 'public',
    upstreamAuth: 'passthrough',
    // Sem token interno: as rotas do tablet e do bilhete conferem a credencial no próprio Auth.
    transforms: [],
    maxBodyBytes: 4 * 1024,
    rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
  } satisfies Partial<Route>
  // E5: o aluno no tablet da escola, pela sessão do crachá (o serviço lê a escola da claim).
  const alunoDoTablet = {
    service: 'institutions',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms: opts.transforms,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const base = '/institutions/admin/institutions'
  const convites = '/institutions/invitations'
  const vinculos = '/auth/internal/institution-links'
  const inscricoes = '/institutions/enrollments'
  const espacoBase = '/institutions/space/:institutionId'
  // E1 (04/12/2026): saíram o código da instituição, a inscrição pelo código e as rotas do funil,
  // o plano de cortesia (equipe, espaço e o aceite da família), a contagem dos pagantes, a área de
  // clínica e parceira (o espaço, as crianças, a ficha, os profissionais, os convites pelo espaço,
  // quem atende, tirar do espaço, o cartão do plano e o acompanhamento) e as idades e os postos.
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
        id: 'auth-internal-institution-link-sources-apply',
        methods: ['POST'],
        pathPattern: '/auth/internal/institution-link-sources/apply',
      },
      {
        ...vinculoNoAuth,
        id: 'auth-internal-institution-links-check',
        methods: ['GET'],
        pathPattern: `${vinculos}/check`,
      },
      // ── A inscrição que existe (lote 14) ────────────────────────────────────────────────────
      {
        ...familia,
        id: 'institutions-enrollment-list',
        methods: ['GET'],
        pathPattern: inscricoes,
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
      // O dono do perfil no auth (lote 14): a família escolhe a criança da conta. Só o consumidor
      // `institutions`, com o token interno do auth.
      {
        ...vinculoNoAuth,
        id: 'auth-internal-profiles-ownership',
        methods: ['POST'],
        pathPattern: '/auth/internal/profiles/ownership',
        rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      },
      // Revisão do lote F: quem acompanha um perfil sem ser a dona lê a escola do filho com
      // `read_progress` e corrige a matrícula com `organize_activities`, pela guarda de agora no auth
      // (a sessão de responsável vem dos `x-auth-*` da família; aqui o HMAC não injeta identidade, e
      // a rota do auth recusa qualquer `x-auth-*`). Só o consumidor `institutions`.
      {
        ...vinculoNoAuth,
        id: 'auth-internal-guardian-authorization',
        methods: ['POST'],
        pathPattern: '/auth/internal/guardian-authorization',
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
      // ── A tarefa (lote 18) ──────────────────────────────────────────────────────────────────
      // O espaço: quem passa a tarefa (o vínculo vem do cabeçalho). ⚠️ O literal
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
      // A equipe: o bloco "Tarefas" da página da instituição (sem nomes nem fatos).
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-assignments-get',
        methods: ['GET'],
        pathPattern: `${base}/:id/assignments`,
      },
      // ── A escola (E2 do Sistema Zero Escola) ────────────────────────────────────────────────
      // A equipe: o bloco da escola (leitura da equipe); o contrato, as bibliotecas, as cobranças
      // (o texto do Pix e a chave do arquivo da nota gravados à mão) e a implantação, só o admin,
      // com trilha. O nome da unidade muda pelo `PATCH ${base}/:id` de sempre.
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-school-get',
        methods: ['GET'],
        pathPattern: `${base}/:id/school`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-contract-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/contracts`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-contract-update',
        methods: ['PATCH'],
        pathPattern: `${base}/:id/contracts/:contractId`,
      },
      // Descartar o rascunho (apaga o contrato com as bibliotecas e os passos); o que já entrou em
      // vigor não se descarta, se encerra.
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-contract-discard',
        methods: ['DELETE'],
        pathPattern: `${base}/:id/contracts/:contractId`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-contract-activate',
        methods: ['POST'],
        pathPattern: `${base}/:id/contracts/:contractId/activate`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-contract-notice',
        methods: ['POST'],
        pathPattern: `${base}/:id/contracts/:contractId/notice`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-contract-end',
        methods: ['POST'],
        pathPattern: `${base}/:id/contracts/:contractId/end`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-contract-modules',
        methods: ['PUT'],
        pathPattern: `${base}/:id/contracts/:contractId/modules`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-charge-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/contracts/:contractId/charges`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-charge-update',
        methods: ['PATCH'],
        pathPattern: `${base}/:id/charges/:chargeId`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-charge-paid',
        methods: ['POST'],
        pathPattern: `${base}/:id/charges/:chargeId/paid`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-charge-cancel',
        methods: ['POST'],
        pathPattern: `${base}/:id/charges/:chargeId/cancel`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-step-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/contracts/:contractId/steps`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-step-update',
        methods: ['PATCH'],
        pathPattern: `${base}/:id/steps/:stepId`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-step-delete',
        methods: ['DELETE'],
        pathPattern: `${base}/:id/steps/:stepId`,
      },
      // O espaço da escola: quem trabalha nela (o vínculo vem do cabeçalho; o papel e o convite
      // aceito, o serviço confere). As escritas conferem o vínculo no auth (o prazo maior).
      {
        ...espaco,
        id: 'institutions-space-school-get',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-contract',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/contract`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-charges',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/charges`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-implantation',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/implantation`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-years-list',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/years`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-year-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/years`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-year-update',
        methods: ['PATCH'],
        pathPattern: `${espacoBase}/school/years/:yearId`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-classes-list',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/classes`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-class-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/classes`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-class-update',
        methods: ['PATCH'],
        pathPattern: `${espacoBase}/school/classes/:classId`,
      },
      // Trilhas por faixa (U3): o ranking da turma nos tablets (também quem dá aula na turma; o
      // serviço confere a turma da professora).
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-class-ranking-set',
        methods: ['PUT'],
        pathPattern: `${espacoBase}/school/classes/:classId/ranking`,
      },
      // Multiplayer na escola (23/12/2026): o combinado "Os alunos jogam juntos online", encerrar a
      // sala e tirar o aluno (com motivo). O professor só nas turmas dele e a coordenação; a gestão
      // não age (o serviço confere). Trilha de auditoria (a Auditoria do Admin).
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-game-rooms-switch',
        methods: ['PUT'],
        pathPattern: `${espacoBase}/school/classes/:classId/game-rooms/switch`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-game-room-close',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/classes/:classId/game-rooms/:roomId/close`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-game-room-remove',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/classes/:classId/game-rooms/:roomId/players/:profileId/remove`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-class-close',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/classes/:classId/close`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-teacher-add',
        methods: ['PUT'],
        pathPattern: `${espacoBase}/school/classes/:classId/teachers/:userId`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-teacher-remove',
        methods: ['DELETE'],
        pathPattern: `${espacoBase}/school/classes/:classId/teachers/:userId`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-my-classes',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/my-classes`,
      },
      // ── O relatório da turma no app Escola (A2, G12) ──────────────────────────────────────────
      // As referências da BNCC das aulas atribuídas (até 60 uuids no corpo). Qualquer conta ativa
      // chega; o Members só responde à sessão do app Escola com vínculo de equipe com uma escola
      // (`x-auth-app` e `x-auth-institutions`, que só a borda injeta). Só leitura, sem trilha.
      {
        id: 'members-school-curriculum-refs',
        methods: ['POST'],
        pathPattern: '/members/school/curriculum-refs',
        service: 'members',
        auth: { required: true, mode: 'any', strategies: ['jwt'] },
        authorize: { statuses: ['active'] },
        transforms: opts.membersTransforms ?? [],
        maxBodyBytes: 4 * 1024,
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      // ── A equipe da escola pelo app Escola (A2, G6) ─────────────────────────────────────────
      // A gestão e a coordenação leem; só a gestão convida, reenvia e tira (o serviço confere). O
      // convite manda o e-mail do Messaging depois de gravar (o prazo da escrita do espaço basta).
      {
        ...espaco,
        id: 'institutions-space-school-people',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/people`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-invitation-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/invitations`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-invitation-resend',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/invitations/:invitationId/resend`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-invitation-revoke',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/invitations/:invitationId/revoke`,
      },
      // ── A delegação de educador das oficinas da escola (oficinas E-2) ──────────────────────
      // A gestão e a coordenação leem, concedem e revogam (o serviço confere). A régua é do Core.
      {
        ...espaco,
        id: 'institutions-space-school-educator-delegations',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/educator-delegations`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-educator-delegation-grant',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/educator-delegations`,
        maxBodyBytes: 8 * 1024,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-educator-delegation-revoke',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/educator-delegations/:delegationId/revoke`,
      },
      // ── A escolha do conteúdo das oficinas (oficinas E-3) ──────────────────────────────────
      // Os cursos aptos e as ofertas leem o Members fora da transação (o prazo maior da leitura).
      {
        ...espaco,
        id: 'institutions-space-school-workshop-courses',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/workshop-courses`,
        timeoutMs: 15_000,
      },
      {
        ...espaco,
        id: 'institutions-space-school-workshop-offerings',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/workshop-offerings`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-workshop-offering-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/workshop-offerings`,
        maxBodyBytes: 8 * 1024,
        timeoutMs: 15_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-workshop-offering-update',
        methods: ['PATCH'],
        pathPattern: `${espacoBase}/school/workshop-offerings/:offeringId`,
        maxBodyBytes: 8 * 1024,
        timeoutMs: 15_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-workshop-offering-archive',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/workshop-offerings/:offeringId/archive`,
      },
      // ── A agenda das oficinas (oficinas E-4) ──────────────────────────────────────────────
      // Até 24 encontros no corpo; a reserva corre sob a trava da escola (sem chamada fora).
      {
        ...espaco,
        id: 'institutions-space-school-workshop-schedules',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/workshop-schedules`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-workshop-schedule-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/workshop-schedules`,
        maxBodyBytes: 16 * 1024,
        // A agenda vai ao Members depois de gravar (a turma do live).
        timeoutMs: 20_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-workshop-schedule-reschedule',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/workshop-schedules/:scheduleId/reschedule`,
        maxBodyBytes: 16 * 1024,
        // A agenda vai ao Members depois de gravar (a turma do live).
        timeoutMs: 20_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-workshop-schedule-cancel',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/workshop-schedules/:scheduleId/cancel`,
        timeoutMs: 20_000,
      },
      // E-5: a agenda vai ao Members depois de gravar (a turma do live); tentar de novo.
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-workshop-schedule-sync',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/workshop-schedules/:scheduleId/sync`,
        timeoutMs: 20_000,
      },
      // ── Os alunos, a planilha e a matrícula na turma (E3) ──────────────────────────────────
      // A prévia leva o CSV da secretaria no corpo (até 500 alunos; o serviço tem o mesmo teto) e
      // lê a escola inteira para decidir cada linha.
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-import-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/imports`,
        maxBodyBytes: 512 * 1024,
        timeoutMs: 20_000,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...espaco,
        id: 'institutions-space-school-import-get',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/imports/:batchId`,
      },
      // Salvar grava até 500 cadastros e matrículas numa transação, com a trava das vagas.
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-import-apply',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/imports/:batchId/apply`,
        timeoutMs: 30_000,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-import-discard',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/imports/:batchId/discard`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-students-list',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/students`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-enrollment-activate',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/enrollments/:enrollmentId/activate`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-enrollment-end',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/enrollments/:enrollmentId/end`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-enrollment-move',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/enrollments/:enrollmentId/move`,
      },
      // A planilha das turmas do ano (CSV para baixar): leitura, como as outras do espaço.
      {
        ...espaco,
        id: 'institutions-space-school-year-export',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/years/:yearId/export`,
      },
      // ── A atividade da escola, os recados e a aula em sala (E4) ──────────────────────────────
      // Criar, mudar e atribuir conferem o vínculo no auth e leem o conteúdo no members antes de
      // gravar: 20 s. O corpo leva a instrução (até 2.000 caracteres) e até 40 alunos: 16 KB.
      {
        ...espaco,
        id: 'institutions-space-school-activities-list',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/activities`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-activity-create',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/activities`,
        maxBodyBytes: 64 * 1024,
        timeoutMs: 20_000,
      },
      {
        ...espaco,
        id: 'institutions-space-school-activity-get',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/activities/:activityId`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-activity-update',
        methods: ['PATCH'],
        pathPattern: `${espacoBase}/school/activities/:activityId`,
        maxBodyBytes: 16 * 1024,
        timeoutMs: 20_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-activity-open',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/activities/:activityId/open`,
        timeoutMs: 20_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-activity-close',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/activities/:activityId/close`,
      },
      // "Enviar para quem entrou depois": até 40 alunos (uuids).
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-activity-students',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/activities/:activityId/students`,
        maxBodyBytes: 8 * 1024,
      },
      {
        ...espaco,
        id: 'institutions-space-school-pedagogical-contents',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/classes/:classId/pedagogical-contents`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-pedagogical-indicators',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/classes/:classId/pedagogical-indicators`,
      },
      {
        ...espaco,
        id: 'institutions-space-school-activity-planning-read',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/activities/:activityId/pedagogical-plan`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-activity-planning-save',
        methods: ['PUT'],
        pathPattern: `${espacoBase}/school/activities/:activityId/pedagogical-plan`,
        maxBodyBytes: 64 * 1024,
      },
      {
        ...espaco,
        id: 'institutions-space-school-observations-read',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/activities/:activityId/threads/:enrollmentId/observations`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-observations-write',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/activities/:activityId/threads/:enrollmentId/observations`,
        maxBodyBytes: 64 * 1024,
      },
      // O resultado lê as evidências ou as tentativas no members (uma leitura por página).
      {
        ...espaco,
        id: 'institutions-space-school-activity-results',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/activities/:activityId/results`,
        timeoutMs: 15_000,
      },
      {
        ...espaco,
        id: 'institutions-space-school-activity-thread',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/activities/:activityId/threads/:enrollmentId`,
      },
      // O recado (até 2.000 caracteres): a professora responde mais de um por minuto na aula.
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-activity-message',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/activities/:activityId/threads/:enrollmentId/messages`,
        maxBodyBytes: 16 * 1024,
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-activity-thread-read',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/activities/:activityId/threads/:enrollmentId/read`,
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...espaco,
        id: 'institutions-space-school-class-session-get',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/classes/:classId/session`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-class-session-open',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/classes/:classId/session`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-session-update',
        methods: ['PATCH'],
        pathPattern: `${espacoBase}/school/sessions/:sessionId`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-session-close',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/sessions/:sessionId/close`,
      },
      // ── As telas do professor no app Escola (A3) ──────────────────────────────────────────────
      // Os alunos da turma para quem dá aula nela (P2 e P5): o serviço confere a turma da pessoa.
      {
        ...espaco,
        id: 'institutions-space-school-class-students',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/classes/:classId/students`,
      },
      // Trilhas por faixa (G1b): o ranking do mês da turma, pela régua das telas de turma (a
      // professora só nas turmas dela). Lê o XP no members depois da transação (o prazo dele).
      {
        ...espaco,
        id: 'institutions-space-school-class-ranking',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/classes/:classId/ranking`,
        timeoutMs: 15_000,
      },
      // Multiplayer na escola: a aba "Salas de jogo" da turma (o professor só nas turmas dele, a
      // coordenação em todas) e o cartão da Visão da unidade (gestão e coordenação). Leem o serviço
      // de salas depois da transação.
      {
        ...espaco,
        id: 'institutions-space-school-class-game-rooms',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/classes/:classId/game-rooms`,
        timeoutMs: 15_000,
      },
      {
        ...espaco,
        id: 'institutions-space-school-class-game-rooms-log',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/classes/:classId/game-rooms/log`,
        timeoutMs: 15_000,
      },
      {
        ...espaco,
        id: 'institutions-space-school-game-rooms',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/game-rooms`,
        timeoutMs: 15_000,
      },
      // Revisão da A3: o que pede a atenção de quem dá aula (P1), só nas turmas da pessoa. Lê as
      // tentativas da biblioteca no members (uma leitura por atividade, juntas), como o resultado.
      {
        ...espaco,
        id: 'institutions-space-school-attention',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/attention`,
        timeoutMs: 15_000,
      },
      // O que quem dá aula lê do Members (P1, P3, P7, P9 e as Trilhas): as trilhas da faixa, o cartão da aula,
      // a Biblioteca Escolar e as trilhas da formação. Qualquer conta ativa chega; o Members só
      // responde à sessão do app Escola com vínculo de equipe (`x-auth-app` e
      // `x-auth-institutions`, que só a borda injeta), sem a sessão de suporte. Só leitura, menos a
      // resposta à ajuda das oficinas (E-7), que grava o recado da educadora na conversa da criança.
      ...(
        [
          ['members-school-band-tracks', 'GET', '/members/school/band-tracks'],
          ['members-school-lessons', 'POST', '/members/school/lessons'],
          ['members-school-library', 'GET', '/members/school/library'],
          ['members-school-formation', 'GET', '/members/school/formation'],
          // E-7: a ajuda das oficinas da escola (ler, responder e marcar como lida). O Members só
          // mostra as conversas das turmas em que a educadora pode conduzir ou ajudar agora.
          ['members-school-workshop-help', 'GET', '/members/school/workshop-help'],
          ['members-school-workshop-help-conversation', 'GET', '/members/school/workshop-help/:id'],
          ['members-school-workshop-help-reply', 'POST', '/members/school/workshop-help/:id/reply'],
          ['members-school-workshop-help-read', 'POST', '/members/school/workshop-help/:id/read'],
        ] as const
      ).map(
        ([id, method, pathPattern]): Route => ({
          id,
          methods: [method],
          pathPattern,
          service: 'members',
          auth: { required: true, mode: 'any', strategies: ['jwt'] },
          authorize: { statuses: ['active'] },
          transforms: opts.membersTransforms ?? [],
          // A resposta da educadora vai até 8.000 caracteres (até 32 KB em UTF-8).
          ...(method === 'POST'
            ? { maxBodyBytes: id === 'members-school-workshop-help-reply' ? 32 * 1024 : 4 * 1024 }
            : {}),
          timeoutMs: 15_000,
          rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
        }),
      ),
      // A regra do Zappy (E6): o members pergunta se há aula em sala aberta na turma. HMAC só do
      // consumidor `members`, com o token interno do serviço; o teto é o disjuntor do agregado.
      {
        id: 'institutions-internal-class-session-status',
        methods: ['POST'],
        pathPattern: '/institutions/internal/class-sessions/status',
        service: 'institutions',
        auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
        transforms: opts.transforms,
        maxBodyBytes: 4 * 1024,
        rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
      },
      // Lote K: o Members confirma quem recebeu a atividade da biblioteca antes de gravar a tentativa
      // da escola no tablet (a matrícula ativa, o `recipientId` e a revisão presa). Só o HMAC do
      // members, com o token interno do serviço.
      {
        id: 'institutions-internal-school-student-recipient',
        methods: ['POST'],
        pathPattern: '/institutions/internal/school-student/recipient',
        service: 'institutions',
        auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
        transforms: opts.transforms,
        maxBodyBytes: 4 * 1024,
        rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
      },
      // Oficinas da escola E-2: o Members confere a autoridade atual do educador a cada operação de
      // uma oficina da escola (a delegação ativa hoje, na turma e no formato). Só o HMAC do members.
      {
        id: 'institutions-internal-school-workshops-authority',
        methods: ['POST'],
        pathPattern: '/institutions/internal/school-workshops/authority',
        service: 'institutions',
        auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
        transforms: opts.transforms,
        maxBodyBytes: 4 * 1024,
        rateLimit: { max: 1200, windowMs: 60_000, by: 'principal' },
      },
      // Trilhas por faixa (T3): a turma vigente e o piso de cada perfil (até 100 uuids), em todas as
      // escolas, para o members compor a faixa efetiva. Só o HMAC do members.
      {
        id: 'institutions-internal-profile-class-bands',
        methods: ['POST'],
        pathPattern: '/institutions/internal/profile-class-bands',
        service: 'institutions',
        auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
        transforms: opts.transforms,
        maxBodyBytes: 8 * 1024,
        rateLimit: { max: 1200, windowMs: 60_000, by: 'principal' },
      },
      // Revisão do C2: a aula da Jornada que a professora mandou abre fora da sequência no tablet
      // (o Members pergunta antes de manter a trava). Só o HMAC do members.
      ...schoolLessonAssignmentGatewayRoutes(opts.transforms),
      // ── O aluno da escola, o bilhete, o tablet e o crachá (E5) ────────────────────────────────
      // Bilhetes e crachás da turma: até 40 alunos (uuids); o serviço confere o vínculo, pede ao Auth
      // os perfis que faltam e a emissão. Os códigos voltam só nesta resposta.
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-class-tickets',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/classes/:classId/tickets`,
        maxBodyBytes: 8 * 1024,
        timeoutMs: 30_000,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-class-badges',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/classes/:classId/badges`,
        maxBodyBytes: 8 * 1024,
        timeoutMs: 30_000,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...espaco,
        id: 'institutions-space-school-devices-list',
        methods: ['GET'],
        pathPattern: `${espacoBase}/school/devices`,
        timeoutMs: 10_000,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-device-code',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/devices/codes`,
      },
      {
        ...escritaDoEspaco,
        id: 'institutions-space-school-device-revoke',
        methods: ['POST'],
        pathPattern: `${espacoBase}/school/devices/:deviceId/revoke`,
      },
      // O aluno no tablet: a lista "Da escola", abrir, os recados e mandar um recado.
      {
        ...alunoDoTablet,
        id: 'institutions-school-student-activities',
        methods: ['GET'],
        pathPattern: '/institutions/school-student/activities',
      },
      {
        ...alunoDoTablet,
        id: 'institutions-school-student-activity-open',
        methods: ['POST'],
        pathPattern: '/institutions/school-student/activities/:activityId/open',
        maxBodyBytes: 1024,
      },
      {
        ...alunoDoTablet,
        id: 'institutions-school-student-activity-thread',
        methods: ['GET'],
        pathPattern: '/institutions/school-student/activities/:activityId/thread',
      },
      {
        ...alunoDoTablet,
        id: 'institutions-school-student-activity-message',
        methods: ['POST'],
        pathPattern: '/institutions/school-student/activities/:activityId/messages',
        maxBodyBytes: 16 * 1024,
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
      // G1b: o ranking da turma do aluno (a da matrícula ativa), sem id de ninguém. Lê o members.
      {
        ...alunoDoTablet,
        id: 'institutions-school-student-class-ranking',
        methods: ['GET'],
        pathPattern: '/institutions/school-student/class-ranking',
        timeoutMs: 15_000,
      },
      // Marco B (B3): o "Para fazer" de casa. A criança pela sessão do perfil no Kids (ou o suporte
      // em modo leitura) lê as atividades abertas da escola que recebeu; o serviço recusa qualquer
      // outra sessão e confere no Auth que o perfil é da conta. A política do Kids libera só o GET.
      {
        ...alunoDoTablet,
        id: 'institutions-learner-school-activities',
        methods: ['GET'],
        pathPattern: '/institutions/learner/school-activities',
        // O serviço pergunta ao Auth (dono do perfil) antes de ler.
        timeoutMs: 10_000,
      },
      // O tablet no Auth: preparar (poucas por IP: o código é de uso único), reconhecer, desligar, o
      // "É você?", entrar, renovar a sessão parada e sair.
      {
        ...tabletNoAuth,
        id: 'auth-school-device-register',
        methods: ['POST'],
        pathPattern: '/auth/school/device/register',
        rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
      },
      {
        ...tabletNoAuth,
        id: 'auth-school-device',
        methods: ['POST'],
        pathPattern: '/auth/school/device',
      },
      {
        ...tabletNoAuth,
        id: 'auth-school-device-disconnect',
        methods: ['POST'],
        pathPattern: '/auth/school/device/disconnect',
        rateLimit: { max: 60, windowMs: 60_000, by: 'ip' },
      },
      {
        ...tabletNoAuth,
        id: 'auth-school-badge',
        methods: ['POST'],
        pathPattern: '/auth/school/badge',
      },
      {
        ...tabletNoAuth,
        id: 'auth-school-enter',
        methods: ['POST'],
        pathPattern: '/auth/school/enter',
      },
      {
        ...tabletNoAuth,
        id: 'auth-school-session-renew',
        methods: ['POST'],
        pathPattern: '/auth/school/session/renew',
      },
      {
        ...tabletNoAuth,
        id: 'auth-school-session-exit',
        methods: ['POST'],
        pathPattern: '/auth/school/session/exit',
      },
      // O bilhete no Família: conferir e resgatar (o Auth confere a sessão regular e limita por conta).
      // Lote M: o resgate com o perfil da escola que tem trabalho começa a junção e espera a prévia
      // dos três pares por até 8 s no Auth: mais folga que o padrão de 15 s.
      ...(['check', 'redeem'] as const).map((step) => ({
        ...tabletNoAuth,
        id: `auth-school-tickets-${step}`,
        methods: ['POST' as const],
        pathPattern: `/auth/school/tickets/${step}`,
        rateLimit: { max: 30, windowMs: 60_000, by: 'ip' as const },
        ...(step === 'redeem' ? { timeoutMs: 30_000 } : {}),
      })),
      // As internas do Auth: o perfil pela matrícula, o perfil de agora, os bilhetes e os crachás (até
      // 40 alunos), o fim do acesso, o código do tablet, a lista e o desligar dos tablets.
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-profiles',
        methods: ['POST'],
        pathPattern: '/auth/internal/school/profiles',
      },
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-profiles-resolve',
        methods: ['POST'],
        pathPattern: '/auth/internal/school/profiles/resolve',
        maxBodyBytes: 16 * 1024,
      },
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-tickets',
        methods: ['POST'],
        pathPattern: '/auth/internal/school/tickets',
        maxBodyBytes: 16 * 1024,
      },
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-badges',
        methods: ['POST'],
        pathPattern: '/auth/internal/school/badges',
        maxBodyBytes: 16 * 1024,
      },
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-learners-revoke',
        methods: ['POST'],
        pathPattern: '/auth/internal/school/learners/revoke',
      },
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-device-codes',
        methods: ['POST'],
        pathPattern: '/auth/internal/school/device-codes',
      },
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-devices-list',
        methods: ['POST'],
        pathPattern: '/auth/internal/school/devices/list',
      },
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-devices-revoke',
        methods: ['POST'],
        pathPattern: '/auth/internal/school/devices/revoke',
      },
      // Multiplayer na escola: a sessão do crachá ainda aberta (o serviço de salas pergunta ao
      // serviço das escolas, que pergunta aqui).
      {
        ...acessoNoAuth,
        id: 'auth-internal-school-session-standing',
        methods: ['POST'],
        pathPattern: SCHOOL_PLAY_SESSION_PATH,
      },
      // A família lê os recados da escola do filho (o serviço confere no auth que o perfil é da conta).
      {
        ...familia,
        id: 'institutions-family-school-messages',
        methods: ['GET'],
        pathPattern: '/institutions/family/children/:profileId/school-messages',
      },
      // Lote F: a escola do filho (as matrículas ativas e as atividades que ele recebeu), só leitura,
      // e a correção das matrículas depois do resgate do bilhete (o perfil da família no lugar do
      // provisório; o serviço confere no auth que o perfil é da conta e recusa a sessão de suporte).
      {
        ...familia,
        id: 'institutions-family-school',
        methods: ['GET'],
        pathPattern: '/institutions/family/children/:profileId/school',
      },
      {
        ...escritaDaFamilia,
        id: 'institutions-family-school-sync',
        methods: ['POST'],
        pathPattern: '/institutions/family/children/:profileId/school-sync',
        maxBodyBytes: 1024,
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
      // Trilhas por faixa (G1): o ranking do mês da turma (até 60 alunos no corpo).
      {
        ...leituraDoMembers,
        id: 'members-internal-class-ranking',
        methods: ['POST'],
        pathPattern: '/members/internal/class-ranking',
        maxBodyBytes: 8 * 1024,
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
      // E4: o conteúdo da atividade da escola (a aula da Jornada lê as estruturas do curso para a
      // revisão publicada) e as tentativas de até 60 perfis.
      {
        ...leituraDoMembers,
        id: 'members-internal-school-content-resolve',
        methods: ['POST'],
        pathPattern: '/members/internal/school-content/resolve',
        maxBodyBytes: 4 * 1024,
        timeoutMs: 10_000,
      },
      // Oficinas da escola E-3: os cursos ao vivo que a escola pode escolher (só leitura).
      {
        ...leituraDoMembers,
        id: 'members-internal-school-workshop-courses',
        methods: ['GET'],
        pathPattern: '/members/internal/school-content/workshop-courses',
        timeoutMs: 10_000,
      },
      {
        ...leituraDoMembers,
        id: 'members-internal-school-workshop-course',
        methods: ['GET'],
        pathPattern: '/members/internal/school-content/workshop-courses/:courseId',
        timeoutMs: 10_000,
      },
      // Oficinas da escola E-5: a agenda vira a turma do live (até 24 encontros e 40 alunos).
      {
        ...leituraDoMembers,
        id: 'members-internal-school-workshops-materialize',
        methods: ['POST'],
        pathPattern: '/members/internal/school-workshops/materialize',
        maxBodyBytes: 32 * 1024,
        timeoutMs: 15_000,
      },
      {
        ...leituraDoMembers,
        id: 'members-internal-school-workshops-cancel',
        methods: ['POST'],
        pathPattern: '/members/internal/school-workshops/cancel',
        maxBodyBytes: 4 * 1024,
      },
      {
        ...leituraDoMembers,
        id: 'members-internal-school-content-attempts',
        methods: ['POST'],
        pathPattern: '/members/internal/school-content/attempts',
        maxBodyBytes: 16 * 1024,
        timeoutMs: 10_000,
        rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
      },
      // E6: as vagas e as licenças no Members (HMAC do `institutions`) e a aula da Jornada no
      // tablet da escola (sessão do crachá). Só existem com o serviço das escolas.
      ...schoolLicensesGatewayRoutes(opts.membersTransforms ?? []),
      // C4: o mural da escola (o aluno no tablet, a equipe no app Escola, o hub e o Members).
      ...schoolWallGatewayRoutes({
        transforms: opts.transforms,
        hubTransforms: opts.hubTransforms ?? [],
        membersTransforms: opts.membersTransforms ?? [],
      }),
      // Lote M: o propósito da junção, relido pelo serviço das escolas.
      ...profileMergeInstitutionsRoutes(opts.authTransforms ?? []),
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
