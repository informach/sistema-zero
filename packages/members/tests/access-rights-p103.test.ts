import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessGrant, ResourceRef } from '@sistemazero/core/access-rights'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { createLogger } from '@sistemazero/core/logging'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { MembersAccessPolicyAuthority } from '../src/application/access-rights/access-policy.authority'
import { LearnerAccessService } from '../src/application/access-rights/learner-access.service'
import { licenseCoverage } from '../src/domain/access-rights/access-decision'
import type { GrantEvidence } from '../src/domain/access-rights/access-facts'
import { accessPolicyFacts } from '../src/domain/access-rights/access-policy'
import { familyBenefitGrants } from '../src/domain/access-rights/family-benefit-grants'
import { classifyLegacyRight, legacyToolOf } from '../src/domain/access-rights/legacy-coverage'
import { shadowOutcome } from '../src/domain/access-rights/shadow'
import { stableAccessId } from '../src/domain/access-rights/stable-id'

const logger = createLogger({ level: 'error' })
const profileId = randomUUID()
const accountId = randomUUID()
const sessionId = randomUUID()
const now = new Date('2026-12-01T12:00:00.000Z')
const until = new Date(now.getTime() + 2_000)
const game: ResourceRef = { kind: 'arquipelago', worldRef: 'vagalume' }
const learner: VerifiedActor = {
  actorId: accountId,
  sessionId,
  familyId: null,
  kind: 'learner',
  effectiveProfileId: profileId,
  supportCaseId: null,
  authorizationVersion: 3,
}

function evidence(resource: ResourceRef, patch: Partial<AccessGrant> = {}): GrantEvidence {
  const grant: AccessGrant = {
    id: randomUUID(),
    beneficiary: { kind: 'profile', profileId },
    source: { kind: 'purchase', id: randomUUID(), version: 1 },
    resource,
    actions: ['start', 'continue', 'execute', 'read'],
    startsAt: '2026-11-01T00:00:00.000Z',
    endsAt: '2027-01-01T00:00:00.000Z',
    policyVersion: 'license-v1',
    status: 'active',
    ...patch,
  }
  return { grant, allocation: null, source: { ...grant.source, state: 'confirmed' } }
}

describe('P1-03: política separada da licença', () => {
  test('o limite diário tira start/edit/execute da criança, mas ler e exportar continuam', () => {
    const facts = accessPolicyFacts({
      actorKind: 'learner',
      resource: { kind: 'free_tool', tool: 'studio' },
      controls: DEFAULT_PARENT_CONTROLS,
      dailyLimitReached: true,
      workOwnedByProfile: true,
      validUntil: until,
    })
    expect(facts?.actions).toEqual(['read', 'export', 'assist'])
  })

  test('o jogo tem o próprio limite de tempo: o limite diário da área não fecha o jogo', () => {
    const facts = accessPolicyFacts({
      actorKind: 'learner',
      resource: game,
      controls: DEFAULT_PARENT_CONTROLS,
      dailyLimitReached: true,
      workOwnedByProfile: true,
      validUntil: until,
    })
    expect(facts?.actions).toContain('execute')
  })

  test('encontro ao vivo comprado não fecha pelo limite diário', () => {
    const facts = accessPolicyFacts({
      actorKind: 'learner',
      resource: { kind: 'workshop_occurrence', occurrenceId: randomUUID() },
      controls: DEFAULT_PARENT_CONTROLS,
      dailyLimitReached: true,
      workOwnedByProfile: true,
      validUntil: until,
    })
    expect(facts?.actions).toContain('start')
    expect(facts?.actions).not.toContain('manage')
  })

  test('Clube desligado pelos pais fecha a comunidade; licença não substitui a chave', () => {
    const facts = accessPolicyFacts({
      actorKind: 'learner',
      resource: { kind: 'community', spaceId: randomUUID(), institutionId: null },
      controls: { ...DEFAULT_PARENT_CONTROLS, clube: false },
      dailyLimitReached: false,
      workOwnedByProfile: true,
      validUntil: until,
    })
    expect(facts?.actions).toEqual([])
  })

  test('criação de outro perfil não abre ação nenhuma; leitura indisponível não libera', () => {
    const work: ResourceRef = { kind: 'created_work', workId: randomUUID(), tool: 'studio' }
    expect(
      accessPolicyFacts({
        actorKind: 'learner',
        resource: work,
        controls: DEFAULT_PARENT_CONTROLS,
        dailyLimitReached: false,
        workOwnedByProfile: false,
        validUntil: until,
      })?.actions,
    ).toEqual([])
    for (const missing of [
      { controls: null },
      { dailyLimitReached: null },
      { workOwnedByProfile: null },
    ])
      expect(
        accessPolicyFacts({
          actorKind: 'learner',
          resource: work,
          controls: DEFAULT_PARENT_CONTROLS,
          dailyLimitReached: false,
          workOwnedByProfile: true,
          validUntil: until,
          ...missing,
        }),
      ).toBeNull()
  })

  test('a autoridade lê chaves, tempo e posse; falha de leitura vira indisponível', async () => {
    const authority = (fail: 'controls' | 'usage' | null) =>
      new MembersAccessPolicyAuthority({
        parentControls: {
          forChild: async () => {
            if (fail === 'controls') throw new Error('fora')
            return DEFAULT_PARENT_CONTROLS
          },
        },
        usage: {
          today: async (actor) => {
            if (fail === 'usage') throw new Error('fora')
            expect(actor).toEqual({ userId: profileId, accountId, counted: true })
            return { blocked: false }
          },
        },
        ownership: { owns: async () => true },
        clock: () => now,
        logger,
      })
    const selection = { profileId, resource: game, action: 'execute' as const }
    expect((await authority(null).policy(learner, selection))?.actions).toContain('execute')
    expect(await authority('controls').policy(learner, selection)).toBeNull()
    expect(await authority('usage').policy(learner, selection)).toBeNull()
    expect(
      await authority(null).policy(
        { ...learner, kind: 'service', effectiveProfileId: null },
        selection,
      ),
    ).toBeNull()
  })
})

describe('P1-03: benefícios congelados viram concessões positivas (T23/T29)', () => {
  const base = {
    familyProfileCapacity: 0,
    libraryProfileCapacity: 0,
    additionalProfileCapacity: 0,
    journey: false,
    globalCommunity: false,
    freeTools: false,
    game: false,
    library: null,
    includesNewLibraryPublications: false,
    digitalCatalog: false,
  } as const
  const make = (benefits: Parameters<typeof familyBenefitGrants>[0]['benefits']) =>
    familyBenefitGrants({
      benefits,
      source: { kind: 'purchase', id: randomUUID(), version: 1 },
      beneficiary: { kind: 'family', familyId: randomUUID() },
      startsAt: '2026-12-01T00:00:00.000Z',
      endsAt: '2027-01-01T00:00:00.000Z',
      libraryIds: { school: randomUUID() },
      grantId: () => randomUUID(),
    }).map((grant) => grant.resource.kind)

  test('plano direto dá Jornada, ferramentas e jogo; parceria não dá jogo', () => {
    const direct = make({
      ...base,
      familyProfileCapacity: 2,
      journey: true,
      freeTools: true,
      game: true,
    })
    expect(direct).toEqual([
      'journey',
      'free_tool',
      'free_tool',
      'free_tool',
      'free_tool',
      'arquipelago',
    ])
    const partner = make({ ...base, familyProfileCapacity: 2, journey: true, freeTools: true })
    expect(partner).not.toContain('arquipelago')
  })

  test('jogo avulso dá só o jogo; biblioteca só a biblioteca; perfil extra não concede', () => {
    expect(make({ ...base, game: true })).toEqual(['arquipelago'])
    expect(
      make({
        ...base,
        libraryProfileCapacity: 2,
        library: 'school',
        includesNewLibraryPublications: true,
      }),
    ).toEqual(['activity_library'])
    expect(make({ ...base, additionalProfileCapacity: 1 })).toEqual([])
  })

  test('biblioteca sem catálogo publicado não vira concessão inventada', () => {
    expect(() =>
      familyBenefitGrants({
        benefits: {
          ...base,
          libraryProfileCapacity: 2,
          library: 'autonomy_coexistence',
          includesNewLibraryPublications: true,
        },
        source: { kind: 'purchase', id: randomUUID(), version: 1 },
        beneficiary: { kind: 'family', familyId: randomUUID() },
        startsAt: '2026-12-01T00:00:00.000Z',
        endsAt: null,
        libraryIds: {},
        grantId: () => randomUUID(),
      }),
    ).toThrow('Biblioteca sem catálogo')
  })
})

describe('P1-03: cobertura de licença, sombra e inventário antigo', () => {
  test('união: uma fonte termina e a outra continua; fonte de versão divergente é indisponível', () => {
    const selection = { profileId, resource: game, action: 'execute' as const }
    const ended = evidence(game, { endsAt: '2026-11-30T00:00:00.000Z' })
    const alive = evidence(game, { source: { kind: 'scholarship', id: randomUUID(), version: 1 } })
    const both = licenseCoverage(selection, [ended, alive], now)
    expect(both.state).toBe('covered')
    if (both.state === 'covered') expect(both.sourceGrantIds).toEqual([alive.grant.id])
    expect(licenseCoverage(selection, [ended], now).state).toBe('expired')
    const stale = evidence(game)
    expect(
      licenseCoverage(selection, [{ ...stale, source: { ...stale.source, version: 2 } }], now)
        .state,
    ).toBe('unavailable')
    expect(licenseCoverage(selection, null, now).state).toBe('unavailable')
    expect(licenseCoverage(selection, [], now).state).toBe('not_covered')
  })

  test('Jornada não cobre ferramenta livre nem jogo (ferramenta de aula ≠ editor livre)', () => {
    const journey = evidence({ kind: 'journey', audience: 'kids' })
    for (const resource of [{ kind: 'free_tool', tool: 'studio' } as const, game])
      expect(licenseCoverage({ profileId, resource, action: 'start' }, [journey], now).state).toBe(
        'not_covered',
      )
  })

  test('resultado da sombra separa o esperado da diferença que precisa de explicação', () => {
    expect(shadowOutcome(true, 'covered')).toBe('agree_allowed')
    expect(shadowOutcome(false, 'not_covered')).toBe('agree_denied')
    expect(shadowOutcome(true, 'expired')).toBe('legacy_only')
    expect(shadowOutcome(false, 'covered')).toBe('license_only')
    expect(shadowOutcome(true, 'unavailable')).toBe('license_unavailable')
  })

  test('inventário classifica sem conceder; o que não se encaixa vai para revisão', () => {
    const classify = (accessType: string, courseRef: string | null, sourceId = 'payment:1') =>
      classifyLegacyRight({ accessType, courseRef, sourceId })
    expect(classify('all_kids_courses', null)).toBe('kids_journey')
    expect(classify('all_courses', null)).toBe('adult_scope')
    expect(classify('course', 'cade')).toBe('kids_course')
    expect(classify('community', 'estudio-completo')).toBe('kids_free_tool')
    expect(classify('community', 'adult-pinta')).toBe('adult_scope')
    expect(classify('community', 'mural-dos-criadores-visitante')).toBe('visitor_neutral')
    expect(classify('community', 'comunidade-dos-criadores')).toBe('community_space')
    expect(classify('community', 'x', 'institution:abc:seat')).toBe('institution_origin')
    expect(classify('download', null)).toBe('not_access')
    expect(classify('course', null)).toBe('needs_review')
    expect(classify('desconhecido', null)).toBe('needs_review')
    expect(legacyToolOf('estudio-completo')).toBe('studio')
    expect(legacyToolOf('toString')).toBeNull()
  })

  test('ids estáveis: mesma entrada, mesmo UUID; entradas diferentes, UUIDs diferentes', () => {
    const a = stableAccessId('x', 'y')
    expect(a).toBe(stableAccessId('x', 'y'))
    expect(a).not.toBe(stableAccessId('x', 'z'))
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})

describe('P1-03: decisão pela sessão de estudo', () => {
  const request = {
    actor: { userId: accountId, profileId, sessionId },
    resource: game,
    action: 'execute' as const,
  }
  const audit: unknown[] = []
  const build = (resolve: () => Promise<unknown>) =>
    new LearnerAccessService({
      learner: { resolve: resolve as never },
      decisions: {
        decide: async (actor, selection) => {
          expect(actor).toEqual(learner)
          expect(selection).toEqual({ profileId, resource: game, action: 'execute' })
          return {
            status: 'allowed',
            authority: 'license',
            sourceGrantIds: [randomUUID()],
            actions: ['execute'],
            validUntil: until.toISOString(),
            authorizationVersion: 3,
          }
        },
      },
      rights: { recordDecision: async (entry) => void audit.push(entry) },
      clock: () => now,
      id: () => randomUUID(),
      logger,
    })

  test('o ator vem só do Auth; sessão recusada é negada e auditada; Auth fora é indisponível', async () => {
    const resolved = {
      state: 'resolved',
      actor: request.actor,
      verifiedActor: learner,
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: accountId },
      authorizationVersion: 3,
      checkedAt: now.toISOString(),
      validUntil: until.toISOString(),
    }
    expect((await build(async () => resolved).decide(request)).status).toBe('allowed')
    expect(
      await build(async () => {
        throw new ForbiddenError('não')
      }).decide(request),
    ).toEqual({ status: 'denied', reason: 'policy_blocked' })
    expect(
      await build(async () => {
        throw new Error('fora')
      }).decide(request),
    ).toEqual({
      status: 'temporarily_unavailable',
      reason: 'identity_unavailable',
      retryAfterSeconds: 2,
    })
    expect(audit).toHaveLength(2)
    const other = { ...resolved, verifiedActor: { ...learner, effectiveProfileId: randomUUID() } }
    expect((await build(async () => other).decide(request)).status).toBe('temporarily_unavailable')
    // Ator divergente também é auditado.
    expect(audit).toHaveLength(3)
  })

  test('recurso nativo de outro perfil é recusado no contrato', async () => {
    await expect(
      new LearnerAccessService({
        learner: { resolve: async () => ({}) as never },
        decisions: { decide: async () => ({ status: 'denied', reason: 'not_covered' }) },
        rights: { recordDecision: async () => {} },
        clock: () => now,
        id: () => randomUUID(),
        logger,
      }).decide({
        ...request,
        resource: { kind: 'profile_native', profileId: randomUUID(), feature: 'personal_room' },
      }),
    ).rejects.toThrow()
  })
})
