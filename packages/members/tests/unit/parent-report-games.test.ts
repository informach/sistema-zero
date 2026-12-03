/** Real capture, gateway, builder and composition; HTTP/SQL ports are explicit unit doubles. */
import { expect, test } from 'bun:test'
import {
  canonicalWeeklyParentReportGamesResponse,
  WeeklyParentReportGamesResponseSchema,
} from '@sistemazero/core/hub-subject-report/weekly-parent'
import { sha256Hex } from '@sistemazero/core/security'
import { buildParentReportCommand } from '../../src/application/parent-report/parent-report-command'
import { ParentReportSnapshotReader } from '../../src/application/parent-report/parent-report-snapshot.reader'
import { CurrentParentReportDelivery } from '../../src/domain/guardians/parent-report-delivery-context'
import { ParentReportGamesDependencyUnavailableError } from '../../src/domain/ports/parent-report-games.port'
import { createParentReportGamesGateway } from '../../src/infrastructure/gateways/parent-report-games.gateway'
import {
  REPORT_AT,
  REPORT_WEEK,
  reportAuthorization,
  reportChild,
  reportFacts,
  reportRecipient,
} from '../support/parent-report-current-fixture'

const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
function fixture() {
  let at = REPORT_AT
  const recipient = reportRecipient(),
    children = [reportChild()],
    facts = children.map((child) => reportFacts(child.identity.profileId)),
    clock = () => new Date(at),
    request = {
      purpose: 'weekly_parent_report_v1' as const,
      operationId: crypto.randomUUID(),
      guardianId: recipient.accountId,
      profileIds: children.map((child) => child.identity.profileId),
      window: { checkedAt: clock().toISOString(), validUntil: new Date(at + 2000).toISOString() },
    },
    scope = CurrentParentReportDelivery.capture({
      request,
      frame: reportAuthorization(request, recipient, children),
      started: at,
      clock,
    })
  return {
    recipient,
    children,
    facts,
    clock,
    scope,
    advance: (ms: number) => {
      at += ms
    },
    command: {
      recipient,
      children,
      facts,
      weekKey: REPORT_WEEK,
      observedAt: request.window.checkedAt,
      kidsUrl: 'https://kids.example.invalid',
    },
  }
}
test('jogos publicados usam a coorte inteira, geração/A e página parcial explícita no mesmo resumo', async () => {
  const f = fixture()
  let calls = 0
  const reader = new ParentReportSnapshotReader(
    { read: async () => ({ disabled: false, facts: f.facts }) },
    {
      read: async (request, assertCurrent) => {
        calls++
        expect(request.scope.children).toEqual(f.children.map(({ name: _name, ...child }) => child))
        expect(request.pages).toEqual(
          f.children.map((child) => ({
            profileId: child.identity.profileId,
            after: null,
            limit: 10,
          })),
        )
        const child = f.children[0]
        if (!child) throw new Error('Fixture child missing')
        const item = {
            id: crypto.randomUUID(),
            title: 'Meu jogo',
            playId: null,
            createdAt: '2026-12-03T12:00:00.123456Z',
          },
          result = [
            {
              subject: {
                subjectKind: 'learner_profile' as const,
                subjectId: child.identity.profileId,
                creatorAccountSnapshotId: child.identity.creatorAccountSnapshotId,
                subjectCreatedAt: child.generationCreatedAt,
              },
              kind: 'showcase' as const,
              legacyState: 'classification_pending' as const,
              items: [item],
              nextCursor: { id: item.id, createdAt: item.createdAt },
              hasMore: true,
            },
          ]
        const response = WeeklyParentReportGamesResponseSchema.parse({
          request,
          checkedAt: f.clock().toISOString(),
          validUntil: new Date(REPORT_AT + 1000).toISOString(),
          result,
          snapshotHash: sha256Hex(canonicalWeeklyParentReportGamesResponse({ request, result })),
        })
        return { response, assertCurrent }
      },
    },
  )
  const snapshot = await reader.read(f.scope, { observedAt: f.command.observedAt }),
    command = buildParentReportCommand({ ...f.command, games: snapshot.games })
  expect(calls).toBe(1)
  expect(command.variables.resumo).toContain('Publicou o jogo "Meu jogo"')
  expect(command.variables.resumo).toContain('aguardam classificação')
  expect(command.variables.resumo).toContain('Há mais jogos')
  expect(command.variables.resumo).not.toContain('jogos desta semana não estão disponíveis')
  expect(snapshot.sourceWindow?.validUntil).toBe(new Date(REPORT_AT + 1000).toISOString())
  if (snapshot.games?.state !== 'available') throw new Error('Games snapshot missing')
  const wrong = {
    ...snapshot.games,
    rows: snapshot.games.rows.map((row) => ({
      ...row,
      subject: { ...row.subject, creatorAccountSnapshotId: crypto.randomUUID() },
    })),
  }
  expect(() => buildParentReportCommand({ ...f.command, games: wrong })).toThrow()
})
test('somente indisponibilidade opcional vira aviso; autorização negada e protocolo inválido abortam', async () => {
  const f = fixture(),
    reader = (error: Error, disabled = false) =>
      new ParentReportSnapshotReader(
        { read: async () => ({ disabled, facts: f.facts }) },
        {
          read: async () => {
            throw error
          },
        },
      )
  const unavailable = await reader(new ParentReportGamesDependencyUnavailableError()).read(
    f.scope,
    { observedAt: f.command.observedAt },
  )
  expect(unavailable.games?.state).toBe('unavailable')
  expect(
    buildParentReportCommand({ ...f.command, games: unavailable.games }).variables.resumo,
  ).toContain('jogos desta semana não estão disponíveis')
  expect(
    await failure(
      reader(new Error('invalid provenance')).read(f.scope, { observedAt: f.command.observedAt }),
    ),
  ).toBeInstanceOf(Error)
  expect(
    (
      await reader(new Error('must not run'), true).read(f.scope, {
        observedAt: f.command.observedAt,
      })
    ).disabled,
  ).toBe(true)
  f.advance(2000)
  expect(
    await failure(
      reader(new ParentReportGamesDependencyUnavailableError()).read(f.scope, {
        observedAt: f.command.observedAt,
      }),
    ),
  ).toBeInstanceOf(Error)
})
test('cliente Hub confere assinatura, eco, hash e prazo sem transportar sessão humana nem seguir redirecionamento', async () => {
  const f = fixture()
  let tamper = false,
    seen = 0
  const gateway = createParentReportGamesGateway({
      hubUrl: 'https://hub.example.invalid',
      hmacSecret: 'test-members-parent-report-secret',
      clock: f.clock,
      fetchImpl: async (_url, init) => {
        seen++
        expect(init.redirect).toBe('error')
        expect(init.cache).toBe('no-store')
        const headers = new Headers(init.headers)
        expect(headers.get('x-consumer-id')).toBe('members')
        expect(headers.get('x-signature')).toMatch(/^t=\d+,v1=[a-f0-9]{64}$/)
        expect(headers.has('authorization')).toBe(false)
        const request = JSON.parse(String(init.body)),
          child = f.children[0]
        if (!child) throw new Error('Missing fixture child')
        const result = [
          {
            subject: {
              subjectKind: 'learner_profile' as const,
              subjectId: child.identity.profileId,
              creatorAccountSnapshotId: child.identity.creatorAccountSnapshotId,
              subjectCreatedAt: child.generationCreatedAt,
            },
            kind: 'showcase' as const,
            legacyState: 'known' as const,
            items: [],
            nextCursor: null,
            hasMore: false,
          },
        ]
        return Response.json({
          request,
          result,
          checkedAt: f.clock().toISOString(),
          validUntil: new Date(REPORT_AT + 500).toISOString(),
          snapshotHash: tamper
            ? '0'.repeat(64)
            : sha256Hex(canonicalWeeklyParentReportGamesResponse({ request, result })),
        })
      },
    }),
    reader = new ParentReportSnapshotReader(
      { read: async () => ({ disabled: false, facts: f.facts }) },
      gateway,
    )
  const snapshot = await reader.read(f.scope, { observedAt: f.command.observedAt })
  expect(snapshot.games?.state).toBe('available')
  tamper = true
  expect(await failure(reader.read(f.scope, { observedAt: f.command.observedAt }))).toBeInstanceOf(
    Error,
  )
  expect(seen).toBe(2)
  f.advance(500)
  expect(() => snapshot.sourceWindow?.assertCurrent()).toThrow()
  f.advance(-500)
  expect(() => snapshot.sourceWindow?.assertCurrent()).toThrow()
})
