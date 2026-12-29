import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

export const SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID =
  'institutions-internal-school-student-lesson-assignment'
export const SCHOOL_LESSON_ASSIGNMENT_PATH =
  '/institutions/internal/school-student/lesson-assignment'

/**
 * Revisão do C2 (Sistema Zero Escola): antes de manter a trava de sequência da aula no tablet, o
 * Members pergunta ao serviço das escolas se a professora mandou esta aula ao aluno da sessão do
 * crachá (atividade aberta da Jornada, recebida numa matrícula ativa). A resposta é só sim (com o id
 * da atividade) ou não.
 *
 * - Só o HMAC do consumidor `members` (`allowedConsumers`), com o token interno do serviço das
 *   escolas. O consumidor `members` não tem lista de rotas própria: a rota é que só aceita ele.
 *   O consumidor `institutions` e as sessões do Kids não alcançam.
 * - A pergunta acontece dentro da janela curta da autorização da aula (o Members espera 1 s). O
 *   teto por principal é o disjuntor do agregado: todos os tablets passam pelo mesmo consumidor,
 *   então ele é alto (cada leitura e escrita de uma aula atribuída fora da ordem pergunta).
 */
export function schoolLessonAssignmentGatewayRoutes(transforms: Route['transforms']): Route[] {
  return [
    {
      id: SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID,
      methods: ['POST'],
      pathPattern: SCHOOL_LESSON_ASSIGNMENT_PATH,
      service: 'institutions',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
      transforms,
      maxBodyBytes: 1024,
      timeoutMs: 1_500,
      rateLimit: { max: 6_000, windowMs: 60_000, by: 'principal' },
    },
  ]
}
