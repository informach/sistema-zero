/** Purpose service is real; Auth and report facts are explicit unit doubles. */
import { expect, test } from 'bun:test'
import { projectKidsJourney } from '@sistemazero/core/journey'
import {
  canonicalParentReportAuthorization,
  type ParentReportAuthorization,
} from '@sistemazero/core/parent-report-delivery'
import {
  canonicalParentReportCommand,
  ParentReportAcceptanceAuthorityRequestSchema,
  type ParentReportAcceptanceCommand,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { sha256Hex } from '@sistemazero/core/security'
import { kidsJourneyInput } from '../../../core/tests/fixtures/kids-journey'
import { parentReportAcceptanceFixture } from '../../../core/tests/fixtures/parent-report-acceptance'
import { AuthorizeParentReportAcceptanceService } from '../../src/application/parent-report/authorize-parent-report-acceptance.service'
import { buildParentReportCommand } from '../../src/application/parent-report/parent-report-command'
import type { GuardianDashboardFacts } from '../../src/domain/ports/guardian-dashboard-reader.port'
import type { ParentReportFactsSnapshot } from '../../src/domain/ports/parent-report-facts-reader.port'

const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
function fixture() {
  const base = parentReportAcceptanceFixture(),
    child = base.command.children[0]
  if (!child) throw new Error('Missing fixture child.')
  let at = Date.parse(base.window.checkedAt),
    sourceAvailable = true,
    allowed = true,
    disabled = false,
    partial = false
  let onRead = () => {},
    onAuth = () => {}
  let sourceWindow: ParentReportFactsSnapshot['sourceWindow']
  let sourceResult: ParentReportAuthorization['result'] = {
    state: 'authorized',
    recipient: {
      ...base.command.guardian,
      email: base.command.recipient.email,
      name: base.command.recipient.name,
    },
    children: [child],
  }
  let factCalls = 0,
    authorityCalls = 0
  const facts: GuardianDashboardFacts = {
    profileId: child.identity.profileId,
    journey: {
      journey: projectKidsJourney(kidsJourneyInput({ policyVersion: 1 })),
      milestones: [],
    },
    gamification: null,
    badgesCount: 0,
    coursesInProgress: 0,
    coursesCompleted: 0,
    submissionsCount: 0,
    learningTopics: [],
    skills: { week: [], month: [], highlight: null },
    limits: { skills: false, topics: false },
    week: {
      xpEarned: 0,
      lessonsCompleted: 1,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
  }
  const kidsUrl = 'https://kids.example.test',
    command = buildParentReportCommand({
      weekKey: base.command.weekKey,
      observedAt: base.command.report.observedAt,
      recipient: sourceResult.recipient,
      children: sourceResult.children,
      facts: [facts],
      kidsUrl,
    }),
    request = (candidate: ParentReportAcceptanceCommand = command) =>
      ParentReportAcceptanceAuthorityRequestSchema.parse({
        ...base,
        command: candidate,
        purpose: 'weekly_parent_report_acceptance_authorization_v1',
        fingerprint: sha256Hex(canonicalParentReportCommand(candidate)),
      }),
    service = new AuthorizeParentReportAcceptanceService({
      clock: () => new Date(at),
      kidsUrl,
      authority: {
        async candidates() {
          throw new Error('Not a candidate enumeration.')
        },
        async authorize(input) {
          authorityCalls++
          if (!sourceAvailable) throw new Error('private upstream')
          const result: ParentReportAuthorization['result'] = allowed
            ? sourceResult
            : { state: 'denied' }
          onAuth()
          return {
            source: 'auth-weekly-parent-report-v1',
            request: input,
            result,
            validUntil: input.window.validUntil,
            snapshotHash: sha256Hex(canonicalParentReportAuthorization({ request: input, result })),
          }
        },
      },
      facts: {
        async read(scope, report) {
          scope.assertCurrent()
          expect(report.observedAt).toBe(command.report.observedAt)
          factCalls++
          onRead()
          return { disabled, facts: partial || disabled ? [] : [facts], sourceWindow }
        },
      },
    })
  return {
    command,
    request,
    service,
    get calls() {
      return { factCalls, authorityCalls }
    },
    deny: () => {
      allowed = false
    },
    optOut: () => {
      disabled = true
    },
    unavailable: () => {
      sourceAvailable = false
    },
    incomplete: () => {
      partial = true
    },
    advance: (ms: number) => {
      at += ms
    },
    afterRead: (callback: () => void) => {
      onRead = callback
    },
    sourceWindow: (window: NonNullable<ParentReportFactsSnapshot['sourceWindow']>) => {
      sourceWindow = window
    },
    afterAuth: (callback: () => void) => {
      onAuth = callback
    },
    changeSource: (next: ParentReportAuthorization['result']) => {
      sourceResult = next
    },
  }
}

test('aceite qualifica destinatário, conjunto, conteúdo e URL com a mesma projeção do cron', async () => {
  const f = fixture(),
    result = await f.service.execute(f.request())
  expect(result.result).toMatchObject({
    state: 'authorized',
    snapshotHash: expect.stringMatching(/^[a-f0-9]{64}$/),
  })
  expect(result.request.command).toEqual(f.command)
  expect(f.calls).toEqual({ authorityCalls: 1, factCalls: 1 })
})

test('email, nome, geração, origem, versão, texto ou link divergentes nunca recebem autorização', async () => {
  const f = fixture(),
    child = f.command.children[0]
  if (!child) throw new Error('Missing fixture child.')
  const candidates: ParentReportAcceptanceCommand[] = [
    { ...f.command, recipient: { ...f.command.recipient, email: 'other@example.test' } },
    {
      ...f.command,
      guardian: { ...f.command.guardian, generationCreatedAt: '2026-06-01T12:00:00.123457Z' },
    },
    {
      ...f.command,
      children: [
        {
          ...child,
          identity: { ...child.identity, creatorAccountSnapshotId: crypto.randomUUID() },
        },
      ],
    },
    {
      ...f.command,
      children: [{ ...child, authorizationVersion: child.authorizationVersion + 1 }],
    },
    { ...f.command, variables: { ...f.command.variables, resumo: 'Inventado' } },
    {
      ...f.command,
      variables: { ...f.command.variables, link: 'https://attacker.test/pais/familia' },
    },
    {
      ...f.command,
      recipient: { ...f.command.recipient, name: 'Outro' },
      variables: { ...f.command.variables, nome: 'Outro' },
    },
  ]
  for (const command of candidates)
    expect((await f.service.execute(f.request(command))).result.state).toBe('denied')
})

test('guarda recusada e opt-out não são sucesso vazio; fonte e conjunto incompleto são indisponíveis', async () => {
  const revoked = fixture()
  revoked.deny()
  expect((await revoked.service.execute(revoked.request())).result.state).toBe('denied')
  expect(revoked.calls.factCalls).toBe(0)
  const disabled = fixture()
  disabled.optOut()
  expect((await disabled.service.execute(disabled.request())).result.state).toBe('denied')
  for (const kind of ['unavailable', 'incomplete'] as const) {
    const f = fixture()
    f[kind]()
    expect(await failure(f.service.execute(f.request()))).toMatchObject({
      code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE',
    })
  }
})

test('janela original fecha após Auth ou SQL e relógio regressivo não a reabre', async () => {
  for (const phase of ['auth', 'read', 'backwards'] as const) {
    const f = fixture()
    if (phase === 'auth') f.afterAuth(() => f.advance(2000))
    else f.afterRead(() => f.advance(phase === 'backwards' ? -1 : 2000))
    expect(await failure(f.service.execute(f.request()))).toMatchObject({
      code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE',
    })
  }
})
test('prazo menor da publicação acompanha a autorização final; expiração ou falha não viram fallback', async () => {
  const f = fixture(),
    until = new Date(Date.parse(f.request().window.checkedAt) + 500).toISOString()
  f.sourceWindow({ validUntil: until, assertCurrent: () => 0 })
  expect((await f.service.execute(f.request())).validUntil).toBe(until)
  f.advance(500)
  expect(await failure(f.service.execute(f.request()))).toMatchObject({
    code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE',
  })
  const broken = fixture()
  broken.sourceWindow({
    validUntil: until,
    assertCurrent: () => {
      throw new Error('Source lease closed')
    },
  })
  expect(await failure(broken.service.execute(broken.request()))).toMatchObject({
    code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE',
  })
})
