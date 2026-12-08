import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityAttemptSchema,
  type ActivityCompletionPolicy,
  type AttemptCompletionFacts,
  attemptProjectKey,
  CommitAttemptProjectCommandSchema,
  CreateSharedSessionCommandSchema,
  decideAttemptCompletion,
  deriveCompletionPolicy,
  RecordParticipationCommandSchema,
  StartActivityAttemptCommandSchema,
  VerifyAttemptCommandSchema,
} from '../src/activity-attempts'
import {
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
} from '../src/activity-library'
import { first, fixture, required } from './support/activity-library-fixture'

const PROFILE = randomUUID()
const SIBLING = randomUUID()
const BASELINE_SHA = 'a'.repeat(64)

/** Fixture da P1-10 com observação editorial e reflexão, para a variante doméstica e a profissional. */
function richContent(): ActivityPublicationContent {
  const base = fixture()
  const variant = first(base.variants)
  const observation = randomUUID()
  const reflectionStep = randomUUID()
  const projectStep = first(variant.steps)
  const playStep = variant.steps[1]
  if (!playStep) throw new Error('fixture sem etapa de jogar')
  const steps = [
    projectStep,
    { ...playStep, criterionIds: [...playStep.criterionIds, observation] },
    {
      id: reflectionStep,
      title: 'Contar o que mudou',
      learnerDocument: {
        kind: 'learner_document',
        materialId: randomUUID(),
        sha256: '1'.repeat(64),
      },
      workspace: { kind: 'reflection' },
      criterionIds: [],
      assets: [],
    },
  ]
  const objectives = [
    ...base.objectives,
    {
      id: randomUUID(),
      observableResult: 'Conta o que mudou ao jogar.',
      criterionIds: [observation],
    },
  ]
  const criteria = [
    ...base.criteria,
    {
      id: observation,
      statement: 'Jogou e percebeu a mudança da regra.',
      verification: 'editorial_observation',
      scope: 'creator_action',
      requiresAuthorialChange: false,
      ruleRef: 'observacao-jogar',
    },
  ]
  return ActivityPublicationContentSchema.parse({
    ...base,
    objectives,
    criteria,
    variants: [
      { ...variant, steps },
      { ...variant, id: randomUUID(), title: 'Com profissional', audience: 'professional', steps },
    ],
  })
}

function policyOf(content: ActivityPublicationContent, index = 0): ActivityCompletionPolicy {
  const variant = content.variants[index]
  if (!variant) throw new Error('variante ausente')
  const policy = deriveCompletionPolicy(content, variant.id)
  if (!policy) throw new Error('política ausente')
  return policy
}

function facts(policy: ActivityCompletionPolicy, change: Partial<AttemptCompletionFacts> = {}) {
  const projectStep = policy.steps.find((step) => step.workspace === 'project')
  if (!projectStep) throw new Error('sem projeto')
  return {
    profileId: PROFILE,
    startSha256: { [projectStep.stepId]: BASELINE_SHA },
    projects: [],
    checks: [],
    declarations: [],
    confirmations: [],
    confirmerAvailable: true,
    ...change,
  } satisfies AttemptCompletionFacts
}

function ids(policy: ActivityCompletionPolicy) {
  const project = policy.steps.find((step) => step.workspace === 'project')
  const play = policy.steps.find((step) => step.workspace === 'playtest')
  const close = policy.steps.find((step) => step.workspace === 'reflection')
  const check = policy.requirements.find((item) => item.kind === 'system_check')
  const observation = policy.requirements.find(
    (item) =>
      (item.kind === 'learner_declaration' || item.kind === 'authorized_confirmation') &&
      item.criterionId !== null,
  )
  if (!project || !play || !close || !check || check.kind !== 'system_check' || !observation)
    throw new Error('política incompleta')
  const observationId = 'criterionId' in observation ? observation.criterionId : null
  if (!observationId) throw new Error('observação sem critério')
  return {
    project: project.stepId,
    play: play.stepId,
    close: close.stepId,
    criterion: check.criterionId,
    observation: observationId,
  }
}

/** Tudo feito na revisão `revision`, salvo pela criança. */
function doneAt(policy: ActivityCompletionPolicy, revision = 1, withSupport = false) {
  const id = ids(policy)
  return facts(policy, {
    projects: [{ stepId: id.project, revision, sha256: '9'.repeat(64), writerProfileId: PROFILE }],
    checks: [{ stepId: id.project, criterionId: id.criterion, revision, result: 'passed' }],
    declarations: [
      { stepId: id.play, criterionId: null, projectRevision: revision, withSupport },
      {
        stepId: id.play,
        criterionId: id.observation,
        projectRevision: revision,
        withSupport: false,
      },
      { stepId: id.close, criterionId: null, projectRevision: null, withSupport: false },
    ],
  })
}

describe('política derivada da variante publicada', () => {
  test('construir, conferir, jogar e fechar viram requisitos; a doméstica é declarada pela criança', () => {
    const content = richContent()
    const policy = policyOf(content)
    expect(policy.audience).toBe('home')
    expect(policy.steps.map((step) => step.stage)).toEqual(['create', 'play', 'close'])
    const kinds = policy.requirements.map((item) => item.kind)
    expect(kinds).toContain('authored_revision')
    expect(kinds).toContain('system_check')
    expect(kinds).toContain('playtest')
    expect(kinds).toContain('learner_declaration')
    expect(kinds).not.toContain('authorized_confirmation')
    const start = policy.steps[0]?.start
    expect(start).toEqual({
      kind: 'material',
      materialId: required(first(content.variants).baseline).materialId,
      sha256: BASELINE_SHA,
    })
  })

  test('na variante profissional a observação exige quem tem o papel', () => {
    const policy = policyOf(richContent(), 1)
    expect(policy.audience).toBe('professional')
    expect(policy.requirements.some((item) => item.kind === 'authorized_confirmation')).toBe(true)
    expect(
      policy.requirements.some(
        (item) => item.kind === 'learner_declaration' && item.criterionId !== null,
      ),
    ).toBe(false)
  })

  test('variante que não existe na revisão não gera política', () => {
    expect(deriveCompletionPolicy(fixture(), randomUUID())).toBeNull()
  })
})

describe('decisão de conclusão', () => {
  test('sem nada feito, falta construir, conferir e jogar', () => {
    const policy = policyOf(richContent())
    const decision = decideAttemptCompletion(policy, facts(policy))
    expect(decision.kind).toBe('incomplete')
    if (decision.kind !== 'incomplete') return
    const missing = decision.missing.map((item) => item.kind)
    expect(missing).toContain('authored_revision')
    expect(missing).toContain('system_check')
    expect(missing).toContain('playtest')
  })

  test('jogar obrigatório pendente impede concluir mesmo com a conferência aprovada', () => {
    const policy = policyOf(richContent())
    const done = doneAt(policy)
    const id = ids(policy)
    const decision = decideAttemptCompletion(policy, {
      ...done,
      declarations: done.declarations.filter(
        (item) => !(item.stepId === id.play && item.criterionId === null),
      ),
    })
    expect(decision).toEqual({
      kind: 'incomplete',
      missing: [{ kind: 'playtest', stepId: id.play, criterionId: null }],
    })
  })

  test('tudo feito na revisão mais recente conclui; "tive ajuda" vira com apoio', () => {
    const policy = policyOf(richContent())
    expect(decideAttemptCompletion(policy, doneAt(policy))).toEqual({
      kind: 'complete',
      mode: 'independent',
    })
    expect(decideAttemptCompletion(policy, doneAt(policy, 1, true))).toEqual({
      kind: 'complete',
      mode: 'with_support',
    })
  })

  test('editar depois de jogar pede conferir e jogar de novo', () => {
    const policy = policyOf(richContent())
    const done = doneAt(policy)
    const id = ids(policy)
    const decision = decideAttemptCompletion(policy, {
      ...done,
      projects: [
        ...done.projects,
        { stepId: id.project, revision: 2, sha256: '8'.repeat(64), writerProfileId: PROFILE },
      ],
    })
    expect(decision.kind).toBe('incomplete')
    if (decision.kind !== 'incomplete') return
    expect(decision.missing.map((item) => item.kind).sort()).toEqual([
      'learner_declaration',
      'playtest',
      'system_check',
      'system_check',
    ])
  })

  test('salvar o ponto de partida sem mudança não é contribuição autoral', () => {
    const policy = policyOf(richContent())
    const done = doneAt(policy)
    const id = ids(policy)
    const decision = decideAttemptCompletion(policy, {
      ...done,
      projects: [
        { stepId: id.project, revision: 1, sha256: BASELINE_SHA, writerProfileId: PROFILE },
      ],
    })
    expect(decision.kind).toBe('incomplete')
    if (decision.kind !== 'incomplete') return
    expect(decision.missing).toEqual([
      { kind: 'authored_revision', stepId: id.project, criterionId: null },
    ])
  })

  test('na dupla, só a revisão salva por este perfil conta como contribuição dele', () => {
    const policy = policyOf(richContent())
    const done = doneAt(policy)
    const sibling = {
      ...done,
      projects: done.projects.map((project) => ({ ...project, writerProfileId: SIBLING })),
    }
    const decision = decideAttemptCompletion(policy, sibling)
    expect(decision.kind).toBe('incomplete')
    if (decision.kind !== 'incomplete') return
    expect(decision.missing.map((item) => item.kind)).toEqual(['authored_revision'])
  })

  test('conferência indisponível ou "ainda não" não aprova', () => {
    const policy = policyOf(richContent())
    const done = doneAt(policy)
    for (const result of ['not_yet', 'technical_unavailable'] as const) {
      const decision = decideAttemptCompletion(policy, {
        ...done,
        checks: done.checks.map((check) => ({ ...check, result })),
      })
      expect(decision.kind).toBe('incomplete')
    }
  })

  test('sem quem confirme, a profissional encerra aguardando validação, sem concluir', () => {
    const policy = policyOf(richContent(), 1)
    const done = doneAt(policy)
    const stillWaiting = decideAttemptCompletion(policy, done)
    expect(stillWaiting.kind).toBe('incomplete')
    const closed = decideAttemptCompletion(policy, { ...done, confirmerAvailable: false })
    expect(closed.kind).toBe('pending_validation')
    const id = ids(policy)
    const confirmed = decideAttemptCompletion(policy, {
      ...done,
      confirmations: [
        { stepId: id.play, criterionId: id.observation, role: 'professional', result: 'confirmed' },
      ],
    })
    expect(confirmed).toEqual({ kind: 'complete', mode: 'independent' })
    const byGuardian = decideAttemptCompletion(policy, {
      ...done,
      confirmations: [
        { stepId: id.play, criterionId: id.observation, role: 'guardian', result: 'confirmed' },
      ],
    })
    expect(byGuardian.kind).toBe('incomplete')
  })
})

describe('contratos de transporte', () => {
  test('só a tentativa concluída tem data e modo de conclusão', () => {
    const base = {
      id: randomUUID(),
      profileId: PROFILE,
      activityId: randomUUID(),
      libraryId: randomUUID(),
      revisionId: randomUUID(),
      variantId: randomUUID(),
      origin: { kind: 'family_library', familyId: randomUUID(), libraryLicenseId: randomUUID() },
      version: 1,
      startedAt: '2026-12-03T10:00:00.000Z',
      predecessorAttemptId: null,
      sharedSessionId: null,
      continuationEndsAt: null,
      exportEndsAt: null,
    }
    expect(
      ActivityAttemptSchema.safeParse({
        ...base,
        state: 'completed',
        completedAt: '2026-12-03T11:00:00.000Z',
        completionMode: 'with_support',
      }).success,
    ).toBe(true)
    expect(
      ActivityAttemptSchema.safeParse({
        ...base,
        state: 'closed_pending_validation',
        completedAt: '2026-12-03T11:00:00.000Z',
        completionMode: null,
      }).success,
    ).toBe(false)
    expect(
      ActivityAttemptSchema.safeParse({
        ...base,
        state: 'completed',
        completedAt: null,
        completionMode: null,
      }).success,
    ).toBe(false)
  })

  test('o navegador não envia resultado, dono nem recompensa', () => {
    const operationId = randomUUID()
    expect(
      StartActivityAttemptCommandSchema.safeParse({
        operationId,
        revisionId: randomUUID(),
        variantId: randomUUID(),
        origin: { kind: 'family_library', libraryLicenseId: randomUUID(), familyId: randomUUID() },
      }).success,
    ).toBe(false)
    expect(
      VerifyAttemptCommandSchema.safeParse({
        operationId,
        stepId: randomUUID(),
        revision: 1,
        project: {},
        result: 'passed',
      }).success,
    ).toBe(false)
    expect(
      RecordParticipationCommandSchema.safeParse({
        operationId,
        stepId: randomUUID(),
        criterionId: null,
        projectRevision: 1,
        statement: 'Joguei',
        withSupport: false,
        completed: true,
      }).success,
    ).toBe(false)
    expect(
      CommitAttemptProjectCommandSchema.safeParse({
        operationId,
        expectedRevision: 0,
        sha256: 'f'.repeat(64),
        bytes: 10,
        writerProfileId: SIBLING,
      }).success,
    ).toBe(false)
    expect(
      CreateSharedSessionCommandSchema.safeParse({
        operationId,
        revisionId: randomUUID(),
        variantId: randomUUID(),
        profileIds: [PROFILE, PROFILE],
      }).success,
    ).toBe(false)
  })

  test('a chave do projeto é derivada do conteúdo', () => {
    const owner = randomUUID(),
      step = randomUUID()
    expect(attemptProjectKey(owner, step, 'c'.repeat(64))).toBe(
      `activity-attempts/${owner}/${step}/${'c'.repeat(64)}.json`,
    )
  })
})
