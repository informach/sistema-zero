import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { CreationHistoryAdminService } from '../../src/application/creations/creation-history-admin.service'
import {
  CreationHistoryPlanSchema,
  CreationHistoryUnavailableError,
} from '../../src/domain/creations/creation-history'
import type { CreationHistoryPlanRepository } from '../../src/domain/ports/creation-history-repository.port'

const base = Date.parse('2027-03-14T12:00:00.000Z')
const unused = async () => {
  throw new Error('Porta não utilizada por este cenário.')
}
async function failure(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
function proof(
  request: HistoryIdentityInspectionRequest,
  checkedAt: number,
  validUntil = checkedAt + 2000,
) {
  const records = request.ids.map((id) => ({ id, account: null, profile: null, creation: null }))
  return HistoryIdentityInspectionSchema.parse({
    request,
    operator: {
      state: 'resolved',
      request: { actor: request.actor, action: 'manage' },
      role: 'admin',
      userVersion: 1,
      checkedAt: new Date(checkedAt).toISOString(),
      validUntil: new Date(validUntil).toISOString(),
    },
    records,
    snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
  })
}
function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    command = { id: randomUUID(), after: null, limit: 1 }
  const plan = CreationHistoryPlanSchema.parse({
    id: command.id,
    capturedBy: actor.userId,
    createdAt: '2027-03-14T12:00:00.000000Z',
    command,
    requestHash: 'a'.repeat(64),
    sourceHash: 'b'.repeat(64),
    source: { mode: 'legacy', version: 0, operationId: null },
    items: [],
    nextCursor: null,
  })
  let now = base,
    calls = 0
  const deps: ConstructorParameters<typeof CreationHistoryAdminService>[0] = {
    clock: () => new Date(now),
    source: {
      inspect: async (request) => {
        calls++
        return proof(request, now)
      },
    },
    plans: { capture: async () => ({ plan, state: 'recorded' }), read: async () => plan },
    classifier: { classify: unused },
    preview: { read: unused },
    controls: { read: unused, freeze: unused },
  }
  return {
    actor,
    command,
    plan,
    deps,
    now: () => now,
    set: (value: number) => {
      now = value
    },
    calls: () => calls,
  }
}
describe('administração histórica de criações: fonte real por contrato', () => {
  test('valida comando antes da fonte e não aceita echo de outro operador', async () => {
    const f = fixture(),
      service = new CreationHistoryAdminService(f.deps)
    expect(
      await failure(() => service.capture(f.actor, { ...f.command, limit: 0 })),
    ).toBeInstanceOf(Error)
    expect(f.calls()).toBe(0)
    f.deps.source.inspect = async (request) =>
      proof({ ...request, actor: { ...request.actor, userId: randomUUID() } }, base)
    expect(await failure(() => service.capture(f.actor, f.command))).toBeInstanceOf(
      CreationHistoryUnavailableError,
    )
  })
  test('captura cópia do comando antes da rede e usa o UUID real do operador', async () => {
    const f = fixture(),
      seen: number[] = [],
      original = f.deps.source.inspect
    f.deps.source.inspect = async (request) => {
      expect(request.ids).toEqual([f.actor.userId])
      f.command.limit = 9
      return original(request)
    }
    const capture: CreationHistoryPlanRepository['capture'] = async (_authority, command) => {
      seen.push(command.limit)
      return { plan: f.plan, state: 'recorded' }
    }
    f.deps.plans.capture = capture
    expect(await new CreationHistoryAdminService(f.deps).capture(f.actor, f.command)).toMatchObject(
      { state: 'recorded' },
    )
    expect(seen).toEqual([1])
  })
  test('recusa expiração depois da porta e clock regressivo sem renovar janela', async () => {
    const f = fixture()
    f.deps.plans.capture = async () => {
      f.set(base + 2000)
      return { plan: f.plan, state: 'recorded' }
    }
    expect(
      await failure(() => new CreationHistoryAdminService(f.deps).capture(f.actor, f.command)),
    ).toBeInstanceOf(CreationHistoryUnavailableError)
    const backward = fixture()
    backward.deps.source.inspect = async (request) => {
      backward.set(base - 1)
      return proof(request, base - 1)
    }
    expect(
      await failure(() =>
        new CreationHistoryAdminService(backward.deps).capture(backward.actor, backward.command),
      ),
    ).toBeInstanceOf(CreationHistoryUnavailableError)
  })
  test('prévia vazia não inventa identidade e mantém a janela inicial até projeção', async () => {
    const f = fixture()
    f.deps.preview.read = async (authority) => {
      expect(authority.expectedRequest.ids).toEqual([f.actor.userId])
      f.set(base + 2000)
      return { planId: f.plan.id, source: f.plan.source, items: [] }
    }
    expect(
      await failure(() => new CreationHistoryAdminService(f.deps).preview(f.actor, f.plan.id)),
    ).toBeInstanceOf(CreationHistoryUnavailableError)
    expect(f.calls()).toBe(1)
  })
})
