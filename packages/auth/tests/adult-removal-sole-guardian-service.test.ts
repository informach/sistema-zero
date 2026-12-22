import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdultRemovalCaseService } from '../src/application/internal/adult-removal-case.service'
import { AdultRemovalOperationService } from '../src/application/internal/adult-removal-operation.service'
import { AdultRemovalSoleGuardianError } from '../src/domain/user/adult-removal-case.errors'

const actor = { userId: randomUUID(), sessionId: randomUUID() }
const accountId = randomUUID()
const reason = 'Análise administrativa solicitada para esta identidade adulta.'

/** A regra do responsável único (07/12/2026) roda antes do repositório, nas duas etapas. */
describe('remoção adulta: o único responsável ativo não é removido', () => {
  const blocking = {
    assertNotSoleGuardian: async () => {
      throw new AdultRemovalSoleGuardianError(1)
    },
  }
  const passing = { assertNotSoleGuardian: async () => {} }

  test('a análise não é registrada quando o adulto é o único responsável', async () => {
    const captured: unknown[] = []
    const repository = {
      capture: async (request: unknown) => {
        captured.push(request)
        return { ok: true }
      },
    }
    const request = {
      actor,
      command: {
        id: randomUUID(),
        target: { kind: 'adult_account' as const, accountId },
        expectedAccountVersion: 1,
        expectedAccountCreatedAt: '2026-12-01T12:00:00.000000Z',
        reason,
      },
    }
    const refused = await new AdultRemovalCaseService(repository as never, blocking)
      .capture(request)
      .catch((error: unknown) => error)
    expect(refused instanceof AdultRemovalSoleGuardianError).toBe(true)
    expect(captured).toHaveLength(0)
    await new AdultRemovalCaseService(repository as never, passing).capture(request)
    expect(captured).toHaveLength(1)
  })

  test('a confirmação não bloqueia a conta quando o adulto é o único responsável', async () => {
    const confirmed: unknown[] = []
    const repository = {
      confirm: async (request: unknown) => {
        confirmed.push(request)
        return { ok: true }
      },
    }
    const request = {
      actor,
      command: {
        operationId: randomUUID(),
        caseId: randomUUID(),
        target: { kind: 'adult_account' as const, accountId },
        expectedCaptureHash: 'a'.repeat(64),
        expectedScopeHash: 'b'.repeat(64),
        reason: 'Confirmo a análise administrativa e a remoção exclusiva da conta adulta.',
      },
    }
    const refused = await new AdultRemovalOperationService(repository as never, blocking)
      .confirm(request)
      .catch((error: unknown) => error)
    expect(refused instanceof AdultRemovalSoleGuardianError).toBe(true)
    expect(confirmed).toHaveLength(0)
    await new AdultRemovalOperationService(repository as never, passing).confirm(request)
    expect(confirmed).toHaveLength(1)
  })

  test('Multiplayer 5.5e: a confirmação avisa as salas da conta só depois de gravar', async () => {
    const notices: string[] = []
    const request = {
      actor,
      command: {
        operationId: randomUUID(),
        caseId: randomUUID(),
        target: { kind: 'adult_account' as const, accountId },
        expectedCaptureHash: 'a'.repeat(64),
        expectedScopeHash: 'b'.repeat(64),
        reason: 'Confirmo a análise administrativa e a remoção exclusiva da conta adulta.',
      },
    }
    const failing = {
      confirm: async () => {
        throw new Error('caso mudou')
      },
    }
    const notice = (id: string) => notices.push(id)
    await new AdultRemovalOperationService(failing as never, passing, notice)
      .confirm(request)
      .catch(() => undefined)
    await new AdultRemovalOperationService({ confirm: async () => ({}) } as never, blocking, notice)
      .confirm(request)
      .catch(() => undefined)
    expect(notices).toEqual([])
    await new AdultRemovalOperationService(
      { confirm: async () => ({ ok: true }) } as never,
      passing,
      notice,
    ).confirm(request)
    expect(notices).toEqual([accountId])
  })
})
