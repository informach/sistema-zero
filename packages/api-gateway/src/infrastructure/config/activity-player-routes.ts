import { ACTIVITY_INTERACTION_REQUEST_MAX_BYTES } from '@sistemazero/core/activity-interactions'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

const JWT: Route['auth'] = { required: true, mode: 'any', strategies: ['jwt'] }
/** Comandos pequenos (versão, declaração); a conferência leva o texto do projeto salvo. */
const COMMAND_BYTES = 8 * 1024
const PROJECT_BYTES = 2 * 1024 * 1024 + 64 * 1024
/** A nota do item c: `{"points":10}`. */
const GRADE_BYTES = 1024

/**
 * Player de atividades, dupla e execução da Jornada (P1-11).
 * - Criança: bibliotecas, fichas, tentativas, projeto, conferência, declaração e conclusão. O
 *   Members exige a sessão de estudo atestada pelo Auth e a licença atual (P1-03); o corpo nunca
 *   escolhe perfil, família, resultado ou autoria.
 * - Responsável: monta e acompanha a dupla dos filhos e, nas bibliotecas do Família, vê o
 *   catálogo de um filho, lê o guia de mediação, sugere atividades e experimenta a atividade
 *   como adulto (demonstração própria, sem tentativa nem conclusão), com a autorização atual
 *   do Auth.
 */
export function activityPlayerGatewayRoutes(transforms: Route['transforms']): Route[] {
  const read = (id: string, pathPattern: string, max = 120): Route => ({
    id,
    methods: ['GET'],
    pathPattern,
    service: 'members',
    auth: JWT,
    authorize: { statuses: ['active'] },
    transforms,
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
  })
  const write = (id: string, pathPattern: string, max: number, maxBodyBytes: number): Route => ({
    id,
    methods: ['POST'],
    pathPattern,
    service: 'members',
    auth: JWT,
    authorize: { statuses: ['active'] },
    transforms,
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
    maxBodyBytes,
  })
  return [
    read('members-parents-family-trial', '/members/parents/family-trial', 30),
    {
      ...write('members-parents-family-trial-action', '/members/parents/family-trial', 10, 1024),
      audit: {},
    },
    read('members-activity-learning', '/members/activity-learning', 60),
    read('members-activity-assessments', '/members/activity-assessments', 60),
    read(
      'members-parents-child-activity-learning',
      '/members/parents/children/:profileId/activity-learning',
      60,
    ),
    // A nota do responsável no item c da 2ª fase da OBMEP do Inventor (10, 6, 2 ou 0; trocar
    // substitui). Só a sessão do responsável (a política Kids fecha `/members/parents/*`); o
    // Members confere `read_progress` no Auth, a tentativa, o passo e a resposta.
    {
      id: 'members-parents-child-activity-assessment-grade',
      methods: ['PUT'],
      pathPattern:
        '/members/parents/children/:profileId/activity-assessments/:attemptId/grades/:stepId',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: GRADE_BYTES,
      audit: {},
    },
    read('members-activity-libraries', '/members/activity-libraries'),
    read('members-activity-library-access', '/members/activity-libraries/:libraryId/access'),
    read('members-activity-library-progress', '/members/activity-libraries/:libraryId/progress'),
    read(
      'members-activity-library-activities',
      '/members/activity-libraries/:libraryId/activities',
    ),
    read('members-activity-revision', '/members/activities/:activityId/revisions/:revisionId'),
    read('members-activity-attempts-list', '/members/activity-attempts'),
    write('members-activity-attempts-start', '/members/activity-attempts', 20, COMMAND_BYTES),
    read('members-activity-attempt', '/members/activity-attempts/:attemptId', 240),
    // O plano da prova do Arquiteto (a estratégia, a meta e mostrar o processo ao responsável). A
    // gravação vai pela ação `assessment-plan` da rota de ações; a leitura, aqui (o suporte lê).
    read(
      'members-activity-attempt-assessment-plan',
      '/members/activity-attempts/:attemptId/assessment-plan',
      120,
    ),
    // O Simulado do Realizador (19/12/2026): o resumo é só da pessoa. Ela lê o completo, gera e
    // desfaz o link para quem acompanha (as escritas auditadas) e grava a sondagem. O Members
    // confere a dona da tentativa, encerrada e do Realizador.
    read('members-activity-attempt-summary', '/members/activity-attempts/:attemptId/summary', 60),
    read(
      'members-activity-attempt-share-links',
      '/members/activity-attempts/:attemptId/share-links',
      60,
    ),
    {
      ...write(
        'members-activity-attempt-share-link-create',
        '/members/activity-attempts/:attemptId/share-links',
        20,
        1024,
      ),
      audit: {},
    },
    {
      id: 'members-activity-attempt-share-link-revoke',
      methods: ['DELETE'],
      pathPattern: '/members/activity-attempts/:attemptId/share-links/:linkId',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    read('members-realizador-placement', '/members/realizador/placement', 60),
    {
      id: 'members-realizador-placement-save',
      methods: ['PUT'],
      pathPattern: '/members/realizador/placement',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    // O endereço de saída vem assinado. Só o botão na página faz o POST.
    {
      id: 'members-public-plan-stop',
      methods: ['POST'],
      pathPattern: '/members/public/plan-reminders/stop',
      service: 'members',
      auth: 'public',
      transforms,
      rateLimit: { max: 12, windowMs: 60_000, by: 'ip' },
      maxBodyBytes: 1024,
    },
    // A página pública do link do resumo: sem login. O token vai no CORPO (o `gateway.access`
    // grava o caminho; como no convite das instituições). Limite por IP; o Members responde o
    // mesmo 404 para token ruim, vencido ou desfeito.
    {
      id: 'members-public-assessment-share',
      methods: ['POST'],
      pathPattern: '/members/public/assessment-shares/lookup',
      service: 'members',
      auth: 'public',
      transforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'ip' },
      maxBodyBytes: 1024,
    },
    write(
      'members-activity-attempt-interactions',
      '/members/activity-attempts/:attemptId/interactions',
      60,
      ACTIVITY_INTERACTION_REQUEST_MAX_BYTES,
    ),
    write(
      'members-activity-attempt-action',
      '/members/activity-attempts/:attemptId/:action',
      60,
      PROJECT_BYTES,
    ),
    read(
      'members-activity-attempt-project',
      '/members/activity-attempts/:attemptId/projects/:stepId',
      240,
    ),
    read(
      'members-activity-attempt-project-key',
      '/members/activity-attempts/:attemptId/projects/:stepId/key/:sha256',
      240,
    ),
    write(
      'members-activity-attempt-project-commit',
      '/members/activity-attempts/:attemptId/projects/:stepId',
      120,
      COMMAND_BYTES,
    ),
    read(
      'members-activity-attempt-material',
      '/members/activity-attempts/:attemptId/materials/:materialId',
      240,
    ),
    write('members-journey-executions-resolve', '/members/journey-executions', 60, COMMAND_BYTES),
    read('members-journey-execution', '/members/journey-executions/:executionId'),
    read('members-shared-learning-mine', '/members/shared-learning-sessions/mine'),
    write(
      'members-shared-learning-join',
      '/members/shared-learning-sessions/:sessionId/join',
      20,
      COMMAND_BYTES,
    ),
    read('members-parents-shared-learning-options', '/members/parents/shared-learning-options', 60),
    // Escritas do responsável ficam auditadas na borda.
    {
      ...write(
        'members-parents-shared-learning-create',
        '/members/parents/shared-learning-sessions',
        20,
        COMMAND_BYTES,
      ),
      audit: {},
    },
    {
      ...write(
        'members-parents-shared-learning-withdraw',
        '/members/parents/shared-learning-sessions/:sessionId/participants/:profileId/withdraw',
        20,
        COMMAND_BYTES,
      ),
      audit: {},
    },
    read(
      'members-parents-child-shared-learning',
      '/members/parents/children/:profileId/shared-learning-sessions',
    ),
    // Bibliotecas no Família (Etapa 3): catálogo da criança, guia de mediação e sugestões.
    read(
      'members-parents-child-activity-libraries',
      '/members/parents/children/:profileId/activity-libraries',
      60,
    ),
    read(
      'members-parents-child-activity-guide',
      '/members/parents/children/:profileId/activity-libraries/:libraryId/activities/:activityId/guide',
      60,
    ),
    read(
      'members-parents-child-activity-suggestions',
      '/members/parents/children/:profileId/activity-suggestions',
    ),
    {
      ...write(
        'members-parents-child-activity-suggest',
        '/members/parents/children/:profileId/activity-suggestions',
        30,
        COMMAND_BYTES,
      ),
      audit: {},
    },
    {
      ...write(
        'members-parents-child-activity-suggestion-withdraw',
        '/members/parents/children/:profileId/activity-suggestions/:suggestionId/withdraw',
        30,
        COMMAND_BYTES,
      ),
      audit: {},
    },
    read(
      'members-parents-child-activity-demos-list',
      '/members/parents/children/:profileId/activity-demos',
    ),
    // "Experimentar como adulto": a demonstração é do adulto, no contexto do filho.
    {
      ...write(
        'members-parents-child-activity-demo-open',
        '/members/parents/children/:profileId/activity-demos',
        30,
        COMMAND_BYTES,
      ),
      audit: {},
    },
    read(
      'members-parents-child-activity-demo',
      '/members/parents/children/:profileId/activity-demos/:demoId',
    ),
    read(
      'members-parents-child-activity-demo-project',
      '/members/parents/children/:profileId/activity-demos/:demoId/projects/:stepId',
      240,
    ),
    read(
      'members-parents-child-activity-demo-project-key',
      '/members/parents/children/:profileId/activity-demos/:demoId/projects/:stepId/key/:sha256',
      240,
    ),
    {
      ...write(
        'members-parents-child-activity-demo-project-commit',
        '/members/parents/children/:profileId/activity-demos/:demoId/projects/:stepId',
        120,
        COMMAND_BYTES,
      ),
      audit: {},
    },
    read(
      'members-parents-child-activity-demo-material',
      '/members/parents/children/:profileId/activity-demos/:demoId/materials/:materialId',
      240,
    ),
    // "Para fazer" da criança: sugestões abertas com a licença atual.
    read('members-activity-suggestions-mine', '/members/activity-suggestions/mine'),
  ]
}
