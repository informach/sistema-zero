import type { AiProvider, AiSettings } from '@sistemazero/ai-contracts'
import type { UserRole } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { AiEngine } from '../src/application/engine'
import { SettingsService } from '../src/application/settings.service'
import {
  type AiAdminAuthoritySource,
  type AiAdminOperation,
  CurrentAiAdminAuthority,
} from '../src/domain/current-admin-authority'
import type {
  CallLedger,
  GenerationLookup,
  PauseStore,
  ProviderGateway,
  ProviderPause,
  ProviderTextCall,
  ProviderTextOutcome,
  ProviderTranscribeCall,
  ProviderTranscribeOutcome,
  ReserveInput,
  SettingsRecord,
  SettingsStore,
  SettleInput,
} from '../src/domain/ports'
import type { SettingsEnv } from '../src/domain/settings'
import { AiSettingsConflictError } from '../src/domain/settings-conflict'

export const QA_ADMIN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
export const QA_STAFF_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
export const QA_SID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
/** Explicit Auth protocol fixture; no JWT claims are consulted for the current role. */
export function fakeAdminSource(
  roleFor: (id: string) => UserRole = () => 'admin',
  clock: () => number = Date.now,
): AiAdminAuthoritySource {
  return {
    capture(actor, operation, command) {
      return CurrentAiAdminAuthority.capture({
        actor,
        operation,
        command,
        clock,
        read: async (request) => {
          const at = clock()
          return {
            state: 'resolved',
            request,
            accountId: request.actor.userId,
            role: roleFor(request.actor.userId),
            userVersion: 1,
            checkedAt: new Date(at).toISOString(),
            validUntil: new Date(at + 2000).toISOString(),
          }
        },
      })
    },
  }
}
export function qaAuthority(operation: AiAdminOperation, command: unknown, userId = QA_ADMIN_ID) {
  return fakeAdminSource().capture(
    { userId, sessionId: QA_SID, sessionExpiresAt: new Date(Date.now() + 60000).toISOString() },
    operation,
    command,
  )
}

export const silentLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
}

export interface StoredCall extends ReserveInput {
  id: string
  createdAt: Date
  status: 'reserved' | 'confirmed' | 'uncertain' | 'rejected'
  settle?: SettleInput
}

/** Contador em memória com a MESMA regra do Postgres (soma do mês + estimativa ≤ teto). */
export class MemoryLedger implements CallLedger {
  calls: StoredCall[] = []
  private seq = 0

  private spent(provider: AiProvider, start: Date, end: Date): number {
    return this.calls
      .filter(
        (c) =>
          c.provider === provider &&
          c.funding === 'platform' &&
          c.createdAt >= start &&
          c.createdAt < end,
      )
      .reduce((sum, c) => {
        if (c.status === 'confirmed') return sum + (c.settle?.actualMicroUsd ?? 0)
        if (c.status === 'uncertain' || c.status === 'reserved') return sum + c.estimateMicroUsd
        return sum
      }, 0)
  }

  async reserve(input: ReserveInput) {
    if (
      input.limitMicroUsd !== null &&
      input.funding === 'platform' &&
      this.spent(input.provider, input.periodStart, input.periodEnd) + input.estimateMicroUsd >
        input.limitMicroUsd
    )
      return { reserved: false as const }
    const id = `call-${++this.seq}`
    this.calls.push({ ...input, id, status: 'reserved', createdAt: new Date() })
    return { reserved: true as const, callId: id }
  }

  async settle(input: SettleInput) {
    const call = this.calls.find((c) => c.id === input.callId)
    if (!call) throw new Error('reserva desconhecida')
    call.status = input.status
    call.settle = input
  }

  async totals(provider: AiProvider, start: Date, end: Date) {
    const rows = this.calls.filter((c) => c.provider === provider && c.funding === 'platform')
    return {
      confirmedMicroUsd: rows
        .filter((c) => c.status === 'confirmed')
        .reduce((s, c) => s + (c.settle?.actualMicroUsd ?? 0), 0),
      uncertainMicroUsd: rows
        .filter((c) => c.status === 'uncertain')
        .reduce((s, c) => s + c.estimateMicroUsd, 0),
      reservedMicroUsd: rows
        .filter((c) => c.status === 'reserved')
        .reduce((s, c) => s + c.estimateMicroUsd, 0),
      calls: rows.filter((c) => c.createdAt >= start && c.createdAt < end).length,
      unknownCostCalls: rows.filter(
        (c) =>
          ((c.status === 'uncertain' || c.status === 'reserved') && c.estimateMicroUsd === 0) ||
          (c.status === 'confirmed' && (c.settle?.actualMicroUsd ?? null) === null),
      ).length,
    }
  }

  async byUse() {
    return []
  }
}

export class MemoryPauses implements PauseStore {
  pauses: ProviderPause[] = []
  async active(now: Date) {
    return this.pauses.filter((p) => p.until > now)
  }
  async pause(pause: ProviderPause) {
    if (
      this.pauses.some(
        (current) => current.provider === pause.provider && current.until > pause.until,
      )
    )
      return
    this.pauses = this.pauses.filter((p) => p.provider !== pause.provider).concat(pause)
  }
}

export class MemorySettingsStore implements SettingsStore {
  record: SettingsRecord | null = null
  async read(authority?: CurrentAiAdminAuthority) {
    authority?.assertCurrent()
    return this.record
  }
  async write(
    document: AiSettings,
    updatedBy: string,
    expectedVersion: number,
    authority: CurrentAiAdminAuthority,
  ) {
    authority.assertFor('settings_write', { settings: document, expectedVersion }, updatedBy)
    if ((this.record?.version ?? 0) !== expectedVersion)
      throw new AiSettingsConflictError('QA version conflict')
    this.record = { document, updatedAt: new Date(), updatedBy, version: expectedVersion + 1 }
    return this.record
  }
}

type TextHandler = (call: ProviderTextCall) => ProviderTextOutcome | Promise<ProviderTextOutcome>
type AudioHandler = (
  call: ProviderTranscribeCall,
) => ProviderTranscribeOutcome | Promise<ProviderTranscribeOutcome>

/** Fornecedor falso: responde por `provider:model`, e grava cada chamada. */
export class FakeGateway implements ProviderGateway {
  textCalls: ProviderTextCall[] = []
  audioCalls: ProviderTranscribeCall[] = []
  constructor(
    private readonly text: Record<string, TextHandler> = {},
    private readonly audio: Record<string, AudioHandler> = {},
  ) {}

  async generate(call: ProviderTextCall) {
    this.textCalls.push(call)
    const handler = this.text[`${call.provider}:${call.model}`]
    if (!handler)
      return {
        kind: 'error' as const,
        reason: 'unavailable' as const,
        certainty: 'rejected' as const,
      }
    return handler(call)
  }

  async transcribe(call: ProviderTranscribeCall) {
    this.audioCalls.push(call)
    const handler = this.audio[`${call.provider}:${call.model}`]
    if (!handler)
      return {
        kind: 'error' as const,
        reason: 'unavailable' as const,
        certainty: 'rejected' as const,
      }
    return handler(call)
  }

  async lookupGeneration(): Promise<GenerationLookup> {
    return { found: false }
  }
}

export function ok(
  text: string,
  extra: Partial<Extract<ProviderTextOutcome, { kind: 'ok' }>> = {},
) {
  return {
    kind: 'ok' as const,
    text,
    inputTokens: 1000,
    outputTokens: 500,
    reportedCostUsd: null,
    generationId: null,
    ...extra,
  }
}

export const baseEnv = (overrides: Partial<SettingsEnv> = {}): SettingsEnv => ({
  defaultOrder: ['openai', 'anthropic', 'openrouter'],
  slugs: {
    zappy: ['openai/gpt-4.1-mini'],
    'studio-builder': ['openai/gpt-4.1'],
    'studio-description': ['openai/gpt-4o-mini'],
    pensa: ['openai/gpt-4.1'],
    voice: ['openai/gpt-transcribe', 'openai/gpt-4o-mini-transcribe'],
    helpdesk: ['anthropic/claude-sonnet-4.5'],
    marketing: ['openai/gpt-4.1'],
  },
  limits: { openai: null, anthropic: null, openrouter: null },
  resetDays: { openai: 1, anthropic: 1, openrouter: 1 },
  ...overrides,
})

export function makeEngine(opts: {
  gateway: FakeGateway
  env?: SettingsEnv
  keys?: Partial<Record<AiProvider, string>>
  ledger?: MemoryLedger
  pauses?: MemoryPauses
  store?: MemorySettingsStore
  now?: () => Date
}) {
  const keys = { openai: 'sk-openai', anthropic: 'sk-ant', openrouter: 'sk-or', ...opts.keys }
  const ledger = opts.ledger ?? new MemoryLedger()
  const pauses = opts.pauses ?? new MemoryPauses()
  const store = opts.store ?? new MemorySettingsStore()
  const settings = new SettingsService({
    store,
    env: opts.env ?? baseEnv(),
    keys: {
      openai: Boolean(keys.openai),
      anthropic: Boolean(keys.anthropic),
      openrouter: Boolean(keys.openrouter),
    },
    envPrices: {},
    cacheMs: 30_000,
  })
  const engine = new AiEngine({
    gateway: opts.gateway,
    ledger,
    pauses,
    settings,
    apiKey: (p) => keys[p] || undefined,
    cooldownMs: 30 * 60_000,
    logger: silentLogger,
    now: opts.now,
  })
  return { engine, ledger, pauses, settings, store }
}
