import { describe, expect, test } from 'bun:test'
import {
  type AffiliationFacts,
  decideHelpRoute,
  HelpRequestCommandSchema,
  HelpRouteSchema,
  type HelpRoutingInput,
  SupportSubjectSchema,
} from '../src/support-routing'

const SCHOOL = '11111111-1111-4111-8111-111111111111'
const CLINIC = '22222222-2222-4222-8222-222222222222'
const EDUCATOR = '33333333-3333-4333-8333-333333333333'
const LESSON = '44444444-4444-4444-8444-444444444444'
const SECTION = '55555555-5555-4555-8555-555555555555'
const OPERATION = '66666666-6666-4666-8666-666666666666'

const noLinks: AffiliationFacts = {
  state: 'known',
  activeInstitutionIds: [],
  principal: { state: 'not_applicable' },
  version: null,
}
const linkedWithout = (principal: Extract<AffiliationFacts, { state: 'known' }>['principal']) =>
  ({
    state: 'known',
    activeInstitutionIds: [SCHOOL, CLINIC],
    principal,
    version: 3,
  }) as const satisfies AffiliationFacts

const input = (over: Partial<HelpRoutingInput>): HelpRoutingInput => ({
  purpose: 'activity_help',
  originKind: 'lesson_section',
  mediator: { kind: 'none' },
  affiliations: noLinks,
  ...over,
})

describe('decideHelpRoute', () => {
  test('sem vínculo ativo, Jornada própria e dúvida geral vão ao Sistema Zero', () => {
    for (const purpose of ['activity_help', 'general_help'] as const) {
      const decision = decideHelpRoute(
        input({ purpose, originKind: purpose === 'general_help' ? 'general' : 'lesson_section' }),
      )
      expect(decision).toEqual({
        kind: 'routed',
        state: 'assigned',
        owner: { kind: 'platform' },
        responsibleAdultId: null,
        reason: 'no_active_affiliation',
      })
    }
  })

  test('com vínculos e sem principal válida fica pendente, sem Sistema Zero nem instituição', () => {
    for (const principal of [{ state: 'unknown' }, { state: 'needs_selection' }] as const)
      expect(decideHelpRoute(input({ affiliations: linkedWithout(principal) }))).toEqual({
        kind: 'route_pending',
        reason: 'principal_required',
      })
    const ended = '77777777-7777-4777-8777-777777777777'
    expect(
      decideHelpRoute(
        input({ affiliations: linkedWithout({ state: 'selected', institutionId: ended }) }),
      ),
    ).toEqual({ kind: 'route_pending', reason: 'principal_not_active' })
  })

  test('principal válida (política da F2) vai à coordenação dela, nunca a outra instituição', () => {
    const decision = decideHelpRoute(
      input({ affiliations: linkedWithout({ state: 'selected', institutionId: CLINIC }) }),
    )
    expect(decision).toEqual({
      kind: 'routed',
      state: 'institution_coordination_queue',
      owner: { kind: 'institution', institutionId: CLINIC },
      responsibleAdultId: null,
      reason: 'principal_selected',
    })
  })

  test('origem com mediador conferido vai ao mediador, mesmo com principal de outra instituição', () => {
    const affiliations = linkedWithout({ state: 'selected', institutionId: CLINIC })
    expect(
      decideHelpRoute(
        input({
          originKind: 'workshop_occurrence',
          mediator: { kind: 'platform_educator', educatorId: EDUCATOR },
          affiliations,
        }),
      ),
    ).toEqual({
      kind: 'routed',
      state: 'assigned',
      owner: { kind: 'platform' },
      responsibleAdultId: EDUCATOR,
      reason: 'origin_owner',
    })
    expect(
      decideHelpRoute(
        input({
          originKind: 'institution_assignment',
          mediator: { kind: 'institution', institutionId: SCHOOL, educatorId: null },
          affiliations,
        }),
      ),
    ).toMatchObject({
      state: 'institution_coordination_queue',
      owner: { kind: 'institution', institutionId: SCHOOL },
    })
  })

  test('vínculos indisponíveis não viram "sem vínculo"', () => {
    expect(decideHelpRoute(input({ affiliations: { state: 'unavailable' } }))).toEqual({
      kind: 'unavailable',
      reason: 'affiliations_unavailable',
    })
  })

  test('irmãos com vínculos diferentes recebem destinos diferentes', () => {
    const brother = decideHelpRoute(input({ purpose: 'general_help', originKind: 'general' }))
    const sister = decideHelpRoute(
      input({
        purpose: 'general_help',
        originKind: 'general',
        affiliations: linkedWithout({ state: 'unknown' }),
      }),
    )
    expect(brother).toMatchObject({ kind: 'routed', owner: { kind: 'platform' } })
    expect(sister).toMatchObject({ kind: 'route_pending' })
  })

  test('canais formais não passam pelo roteamento pedagógico nem pelos vínculos', () => {
    for (const affiliations of [noLinks, linkedWithout({ state: 'unknown' })]) {
      expect(decideHelpRoute(input({ purpose: 'financial', affiliations }))).toEqual({
        kind: 'formal_channel',
        channel: 'financial',
        protected: false,
      })
      for (const purpose of ['privacy', 'safety'] as const)
        expect(decideHelpRoute(input({ purpose, affiliations }))).toEqual({
          kind: 'formal_channel',
          channel: purpose,
          protected: true,
        })
    }
  })

  test('plano ou pagamento não são entrada da decisão', () => {
    expect(() =>
      decideHelpRoute({ ...input({}), plan: 'direct_97' } as unknown as HelpRoutingInput),
    ).toThrow()
  })

  test('dúvida geral não aceita origem nem mediador', () => {
    expect(() => decideHelpRoute(input({ purpose: 'general_help' }))).toThrow()
    expect(() =>
      decideHelpRoute(
        input({
          purpose: 'general_help',
          originKind: 'general',
          mediator: { kind: 'platform_educator', educatorId: EDUCATOR },
        }),
      ),
    ).toThrow()
  })
})

describe('pedido da criança', () => {
  const valid = {
    operationId: OPERATION,
    purpose: 'activity_help',
    origin: { kind: 'lesson_section', lessonId: LESSON, sectionId: SECTION },
    body: 'Não entendi a parte do pulo.',
  }

  test('aceita só referência de origem e texto', () => {
    expect(HelpRequestCommandSchema.parse(valid).origin.kind).toBe('lesson_section')
  })

  test('recusa destino, dono, instituição, perfil ou família no corpo', () => {
    for (const extra of [
      { owner: { kind: 'platform' } },
      { institutionId: SCHOOL },
      { recipientId: EDUCATOR },
      { profileId: LESSON },
      { familyId: LESSON },
    ])
      expect(HelpRequestCommandSchema.safeParse({ ...valid, ...extra }).success).toBe(false)
    expect(
      HelpRequestCommandSchema.safeParse({
        ...valid,
        origin: { ...valid.origin, institutionId: SCHOOL },
      }).success,
    ).toBe(false)
  })

  test('mede o texto como o núcleo de recados (UTF-16) e recusa vazio', () => {
    expect(HelpRequestCommandSchema.safeParse({ ...valid, body: '   ' }).success).toBe(false)
    expect(HelpRequestCommandSchema.safeParse({ ...valid, body: '😀'.repeat(4000) }).success).toBe(
      true,
    )
    expect(HelpRequestCommandSchema.safeParse({ ...valid, body: '😀'.repeat(4001) }).success).toBe(
      false,
    )
  })

  test('finalidade combina com a origem', () => {
    expect(HelpRequestCommandSchema.safeParse({ ...valid, purpose: 'general_help' }).success).toBe(
      false,
    )
    expect(
      HelpRequestCommandSchema.safeParse({ ...valid, origin: { kind: 'general' } }).success,
    ).toBe(false)
  })
})

describe('rota e sujeito', () => {
  test('rota pendente não tem dono, responsável nem audiência além do solicitante', () => {
    const base = {
      id: OPERATION,
      subject: { kind: 'profile', profileId: LESSON },
      affiliationVersion: 3,
      origin: { kind: 'general' },
      purpose: 'general_help',
      version: 1,
    }
    expect(
      HelpRouteSchema.safeParse({
        ...base,
        state: 'route_pending',
        owner: null,
        responsibleAdultId: null,
        visibility: 'requester_only',
      }).success,
    ).toBe(true)
    expect(
      HelpRouteSchema.safeParse({
        ...base,
        state: 'route_pending',
        owner: { kind: 'platform' },
        responsibleAdultId: null,
        visibility: 'requester_only',
      }).success,
    ).toBe(false)
    expect(
      HelpRouteSchema.safeParse({
        ...base,
        state: 'assigned',
        owner: null,
        responsibleAdultId: null,
        visibility: 'authorized_case_members',
      }).success,
    ).toBe(false)
  })

  test('sujeito do canal formal não exige perfil', () => {
    for (const subject of [
      { kind: 'account', accountId: LESSON },
      { kind: 'family', familyId: LESSON },
      { kind: 'order', orderId: LESSON },
      { kind: 'security_case', caseId: LESSON },
    ])
      expect(SupportSubjectSchema.safeParse(subject).success).toBe(true)
  })
})
