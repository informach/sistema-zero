import { expect, test } from 'bun:test'
import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import { pensaSubjectKey } from '@sistemazero/core/pensa-execution'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { PensaExecutionContext } from '../../src/domain/pensa/pensa-execution-context'
import { PensaExecutionUnavailableError } from '../../src/domain/pensa/pensa-execution-errors'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

const base = Date.parse('2026-12-03T12:00:00Z'),
  id = '11111111-1111-4111-8111-111111111111',
  a = '22222222-2222-4222-8222-222222222222',
  b = '33333333-3333-4333-8333-333333333333',
  c = '44444444-4444-4444-8444-444444444444'
function fixture(
  options: { adult?: boolean; payer?: string | null; license?: boolean; end?: number } = {},
) {
  let now = base
  const clock = () => new Date(now),
    source = freeToolActorFixture({
      clock,
      kind: options.adult ? 'adult_account' : 'learner_profile',
      subjectId: id,
      creator: a,
      authorizer: b,
      payer: options.payer === undefined ? c : options.payer,
    })
  const service = new FreeToolAccessService({
    clock,
    actors: { resolve: async () => source },
    subjects: { assertSubject: async () => {} },
    reader: {
      read: async () => ({
        mode: 'editor',
        licenseOwned: options.license !== false,
        journeyAllowed: true,
        dailyLimitReached: false,
        nextChangeAt: options.end ? new Date(options.end).toISOString() : null,
        familyTier: null,
        observationHash: 'a'.repeat(64),
      }),
    },
    shadow: { observeTools: () => {} },
  })
  return {
    clock,
    advance: (value: number) => {
      now = value
    },
    free: (
      operation: FreeToolSelection['operation'],
      tool: FreeToolSelection['resource']['tool'] = 'pensa',
    ) =>
      service.authorize({
        purpose: 'free_tool_access_v1',
        actor: source.actor,
        selection: {
          resource: { kind: 'free_tool', tool },
          operation,
          catalogAudience: options.adult ? 'adult' : 'kids',
        },
      }),
  }
}

test('fundação nominal do Pensa conserva P/A/B/C, sem tornar produto licença de IA/job', async () => {
  const f = fixture(),
    context = PensaExecutionContext.capture(await f.free('reserve'), 'plan', f.clock)
  expect(context.subject.identity).toEqual({
    kind: 'learner_profile',
    profileId: id,
    creatorAccountSnapshotId: a,
  })
  expect(context.authorizerAccountId).toBe(b)
  expect(context.financialOrigin.accountId).toBe(c)
  expect(context.currentRole).toBe('aluno')
  expect(context.creationContext.identity).toEqual(context.subject.identity)
  expect(JSON.stringify(context)).toBe('{}')
  expect('acceptEffect' in context).toBe(false)
})
test('recuperação própria sem compra é leitura e não se converte em mudança/IA', async () => {
  const f = fixture({ license: false, payer: null }),
    free = await f.free('read_own')
  const context = PensaExecutionContext.capture(free, 'read', f.clock)
  expect(context.financialOrigin.accountId).toBeNull()
  expect(() => PensaExecutionContext.capture(free, 'change', f.clock)).toThrow(AccessDeniedError)
  expect(() => PensaExecutionContext.capture(free, 'plan', f.clock)).toThrow(AccessDeniedError)
  const wrongTool = await f.free('read_own', 'pinta')
  expect(() => PensaExecutionContext.capture(wrongTool, 'read', f.clock)).toThrow(AccessDeniedError)
})
test('prazo original estreitado não se renova ao capturar nem revive após regressão', async () => {
  const f = fixture({ end: base + 100 }),
    free = await f.free('reserve')
  f.advance(base + 50)
  const context = PensaExecutionContext.capture(free, 'change', f.clock)
  expect(context.validUntil).toBe(new Date(base + 100).toISOString())
  f.advance(base + 100)
  expect(context.assertCurrent).toThrow(PensaExecutionUnavailableError)
  f.advance(base + 60)
  expect(context.assertCurrent).toThrow(PensaExecutionUnavailableError)
})
test('conta adulta e perfil de UUID igual continuam sujeitos diferentes', async () => {
  const child = fixture(),
    adult = fixture({ adult: true }),
    p = PensaExecutionContext.capture(await child.free('read_own'), 'read', child.clock),
    account = PensaExecutionContext.capture(await adult.free('read_own'), 'read', adult.clock)
  expect(pensaSubjectKey(p.subject)).not.toBe(pensaSubjectKey(account.subject))
  expect(account.subject.identity).toEqual({ kind: 'adult_account', accountId: id })
})
