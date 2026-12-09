/**
 * Virada das criações, lote V7b-admin: as rotas da página "Virada das criações" e o serviço por
 * trás delas, com o serviço do corte, a importação e a ancoragem falsos (nada de banco nem Auth).
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import {
  CREATION_CUT_RECENT_LOGIN_MS,
  CreationCutAdminEnvironmentError,
  CreationCutAdminRefusedError,
  CreationCutAdminService,
  CreationCutRecentLoginRequiredError,
} from '../../src/application/creations/creation-cut-admin.service'
import type { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import type { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import type { CreationCutInventory } from '../../src/domain/creations/creation-cut-inventory'
import {
  CREATION_ANCHORING_VERSION,
  type CreationAnchoringPreview,
  CreationAnchoringPreviewSchema,
  type CreationAnchoringResult,
  creationAnchoringOperationId,
} from '../../src/domain/creations/creation-subject-anchoring'
import type { CreationHistoryImportRepository } from '../../src/domain/ports/creation-history-import.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { creationSourceCutAdminRoutes } from '../../src/interfaces/http/routes/creation-source-cut-admin.routes'

const operation = randomUUID(),
  subject = randomUUID(),
  freezeId = randomUUID()
const actor = { userId: randomUUID(), sessionId: randomUUID() }
const sha = (c: string) => c.repeat(64)
const NOW = Date.parse('2026-12-08T12:00:00.000Z')

function fixture(
  options: {
    mode?: 'legacy' | 'frozen'
    environment?: 'staging' | 'local' | null
    anchoring?: CreationSubjectAnchoringService
  } = {},
) {
  let now = NOW
  const calls: { step: string; input: Record<string, unknown> }[] = []
  const imports = {
    select: async () => ({
      database: 'descartavel',
      databaseFingerprint: sha('1'),
      takenAt: '2026-12-08T12:00:00.000000Z',
      sourceMode: options.mode ?? 'legacy',
      freezeOperationId: options.mode === 'frozen' ? freezeId : null,
      openCut: null,
      subjects: [
        { subject: { kind: 'learner_profile', profileId: subject }, skip: null },
        { subject: { kind: 'learner_profile', profileId: randomUUID() }, skip: 'not_anchored' },
      ],
    }),
  } as unknown as CreationHistoryImportRepository
  const cut = {
    freeze: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'freeze', input })
      return { state: 'recorded' }
    },
    precopy: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'precopy', input })
      return {
        subjects: 1,
        skipped: { not_anchored: 1 },
        rows: 2,
        objects: 3,
        planned: input.apply ? 3 : 3,
        alreadyPlanned: 0,
        measured: 0,
        blocked: {},
        ...(input.apply ? { partial: 1 } : {}),
      }
    },
    status: async () => {
      throw new Error('sem corte aberto')
    },
  } as unknown as CreationSourceCutService
  const anchoring = options.anchoring ?? ({} as CreationSubjectAnchoringService)
  const service = new CreationCutAdminService({
    environment: options.environment === undefined ? 'local' : options.environment,
    secret: 'segredo-interno-do-members',
    cut,
    imports,
    anchoring,
    inventory: async () => ({ blocked: false }) as unknown as CreationCutInventory,
    precopies: async () => ({ planned: 3, measured: 1 }),
    clock: () => new Date(now),
  })
  return {
    service,
    calls,
    advance: (ms: number) => {
      now += ms
    },
  }
}

async function refusal(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
const recent = () => Math.floor(NOW / 1000) - 60

describe('virada das criações pela administração: o serviço', () => {
  test('a prévia volta selada, só com contagens; a aplicação confere a palavra e grava pelo executor do CLI', async () => {
    const f = fixture()
    const preview = await f.service.preview(actor, 'precopy', { operation })
    expect(preview).toMatchObject({
      step: 'precopy',
      operation,
      sourceMode: 'legacy',
      requires: { confirmation: 'PRECOPIAR', acceptSkips: null, force: null, recentLogin: false },
    })
    expect(preview.summary).toMatchObject({ planned: 3, objects: 3 })
    // Nenhum id na resposta: o arquivo da prévia fica no selo.
    expect(JSON.stringify({ ...preview, token: '' })).not.toContain(subject)
    expect(JSON.stringify({ ...preview, token: '' })).not.toContain('descartavel'.repeat(2))
    expect(preview.token).not.toContain(subject)
    expect(
      await refusal(() =>
        f.service.apply(actor, 'precopy', { token: preview.token, confirmation: 'SIM' }, null),
      ),
    ).toBeInstanceOf(CreationCutAdminRefusedError)
    const applied = await f.service.apply(
      actor,
      'precopy',
      { token: preview.token, confirmation: 'PRECOPIAR' },
      null,
    )
    expect(applied).toMatchObject({ step: 'precopy', partial: true })
    // A aplicação tem prazo (o que faltou continua na próxima chamada da mesma rodada).
    expect(f.calls.at(-1)).toMatchObject({
      step: 'precopy',
      input: { run: operation, apply: true, budgetMs: 60_000 },
    })
  })

  test('o selo não serve para outro passo, outra pessoa, outro ambiente nem depois do prazo; alterado, recusa', async () => {
    const f = fixture()
    const preview = await f.service.preview(actor, 'precopy', { operation })
    const other = { userId: randomUUID(), sessionId: randomUUID() }
    for (const work of [
      () =>
        f.service.apply(actor, 'capture', { token: preview.token, confirmation: 'CAPTURAR' }, null),
      () =>
        f.service.apply(
          other,
          'precopy',
          { token: preview.token, confirmation: 'PRECOPIAR' },
          null,
        ),
      () =>
        f.service.apply(
          actor,
          'precopy',
          { token: `${preview.token.slice(0, -4)}AAAA`, confirmation: 'PRECOPIAR' },
          null,
        ),
    ])
      expect(await refusal(work)).toBeInstanceOf(CreationCutAdminRefusedError)
    // Outra instalação (outro segredo) não abre o selo.
    const foreign = new CreationCutAdminService({
      ...(
        f.service as unknown as { deps: ConstructorParameters<typeof CreationCutAdminService>[0] }
      ).deps,
      secret: 'outro-segredo',
    })
    expect(
      await refusal(() =>
        foreign.apply(actor, 'precopy', { token: preview.token, confirmation: 'PRECOPIAR' }, null),
      ),
    ).toBeInstanceOf(CreationCutAdminRefusedError)
    f.advance(6 * 60 * 60_000 + 1)
    expect(
      await refusal(() =>
        f.service.apply(
          actor,
          'precopy',
          { token: preview.token, confirmation: 'PRECOPIAR' },
          null,
        ),
      ),
    ).toBeInstanceOf(CreationCutAdminRefusedError)
    expect(f.calls.filter((call) => call.input.apply === true)).toEqual([])
  })

  test('o freeze pede login recente (15 min) e a palavra CONGELAR', async () => {
    const f = fixture()
    const preview = await f.service.preview(actor, 'freeze', { operation })
    expect(preview.requires).toMatchObject({ confirmation: 'CONGELAR', recentLogin: true })
    const old = Math.floor((NOW - CREATION_CUT_RECENT_LOGIN_MS - 1000) / 1000)
    for (const authTime of [null, old])
      expect(
        await refusal(() =>
          f.service.apply(
            actor,
            'freeze',
            { token: preview.token, confirmation: 'CONGELAR' },
            authTime,
          ),
        ),
      ).toBeInstanceOf(CreationCutRecentLoginRequiredError)
    expect(f.calls.some((call) => call.step === 'freeze')).toBe(false)
    const applied = await f.service.apply(
      actor,
      'freeze',
      { token: preview.token, confirmation: 'CONGELAR' },
      recent(),
    )
    expect(applied.summary).toMatchObject({ frozen: 1 })
    expect(f.calls.at(-1)).toMatchObject({ step: 'freeze', input: { run: operation } })
  })

  test('as palavras extras só valem no passo delas', async () => {
    const f = fixture()
    const preview = await f.service.preview(actor, 'precopy', { operation })
    for (const extra of [
      { acceptSkipsConfirmation: 'ACEITAR-PULADOS' },
      { forceConfirmation: 'FORCAR-VOLTA' },
    ])
      expect(
        await refusal(() =>
          f.service.apply(
            actor,
            'precopy',
            { token: preview.token, confirmation: 'PRECOPIAR', ...extra },
            null,
          ),
        ),
      ).toBeInstanceOf(CreationCutAdminRefusedError)
  })

  test('um selo de antes do vínculo (a versão 1 do arquivo) recusa com o recado de refazer a prévia', async () => {
    const f = fixture()
    const preview = await f.service.preview(actor, 'precopy', { operation })
    // O selo de uma instalação anterior: o mesmo segredo, o arquivo ainda sem o vínculo.
    const sealer = f.service as unknown as {
      open(token: string): { file: Record<string, unknown> }
      seal(input: Record<string, unknown>): { token: string }
    }
    const { binding: _binding, ...file } = sealer.open(preview.token).file
    const old = sealer.seal({
      step: 'precopy',
      actorId: actor.userId,
      operation,
      environment: 'local',
      resume: 0,
      file: { ...file, version: 'criacoes-corte-passo-v1' },
    })
    const refused = await refusal(() =>
      f.service.apply(actor, 'precopy', { token: old.token, confirmation: 'PRECOPIAR' }, null),
    )
    expect(refused instanceof CreationCutAdminRefusedError).toBe(true)
    expect(String((refused as Error).message)).toContain('versão anterior')
    expect(f.calls.filter((call) => call.input.apply === true)).toEqual([])
  })

  test('fora da staging e do banco local, nada roda', async () => {
    const f = fixture({ environment: null })
    for (const work of [
      () => f.service.inventory(actor),
      () => f.service.status(actor),
      () => f.service.preview(actor, 'precopy', { operation }),
    ])
      expect(await refusal(work)).toBeInstanceOf(CreationCutAdminEnvironmentError)
  })

  test('depois da virada: ancorar em canonical pela página, com a prévia, a palavra ANCORAR e sem login recente', async () => {
    const historyKid = { kind: 'learner_profile' as const, profileId: randomUUID() },
      v1Kid = { kind: 'learner_profile' as const, profileId: randomUUID() }
    const planned = {
      subject: historyKid,
      operationId: creationAnchoringOperationId(operation, historyKid),
      domains: [
        'creations' as const,
        'gamification' as const,
        'curriculum' as const,
        'persona' as const,
      ],
      expectedSnapshots: (['creations', 'gamification', 'curriculum', 'persona'] as const).map(
        (domain) => ({ domain, snapshotHash: sha('a') }),
      ),
    }
    const stats = {
      subjects: 1,
      inspections: 1,
      inspectionSplits: 0,
      lifecycleReads: 1,
      elapsedMs: 10,
      subjectsPerMinute: 6000,
    }
    // A prévia em canonical: só quem tem histórico sem âncora e sem V1; o dono V1 fica pulado.
    const canonicalPreview: CreationAnchoringPreview = CreationAnchoringPreviewSchema.parse({
      version: CREATION_ANCHORING_VERSION,
      kind: 'previa',
      operation,
      environment: 'local',
      database: 'descartavel',
      databaseFingerprint: sha('1'),
      takenAt: '2026-12-09T12:00:00.000000Z',
      sourceMode: 'canonical',
      policy: { archivedProfiles: 'convert' },
      owners: { learnerProfile: 2, adultAccount: 0 },
      historyOnly: { learnerProfile: 1, adultAccount: 0 },
      alreadyAnchored: { learnerProfile: 1, adultAccount: 0 },
      skipped: [{ subject: v1Kid, reason: 'canonical_v1_history' }],
      needsReview: [],
      batches: [[planned]],
      stats,
    })
    const anchoringCalls: { method: string; input: unknown }[] = []
    const anchoring = {
      preview: async (_actor: unknown, input: unknown) => {
        anchoringCalls.push({ method: 'preview', input })
        return canonicalPreview
      },
      apply: async (
        _actor: unknown,
        previewInput: CreationAnchoringPreview,
        input: unknown,
        result: CreationAnchoringResult,
      ) => {
        anchoringCalls.push({ method: 'apply', input })
        for (const item of previewInput.batches.flat())
          result.outcomes.push({
            subject: item.subject,
            operationId: item.operationId,
            domains: item.domains,
            state: 'applied',
            reason: null,
            transactionMs: 12,
            shareHeldMs: 6,
          })
        result.stats.subjects = previewInput.batches.flat().length
        result.finishedAt = new Date(NOW).toISOString()
        return result
      },
    } as unknown as CreationSubjectAnchoringService
    const f = fixture({ anchoring })
    const preview = await f.service.preview(actor, 'qualify', { operation })
    expect(preview).toMatchObject({
      step: 'qualify',
      operation,
      sourceMode: 'canonical',
      requires: { confirmation: 'ANCORAR', acceptSkips: null, force: null, recentLogin: false },
    })
    expect(preview.summary).toEqual({
      owners: { learnerProfile: 2, adultAccount: 0 },
      historyOnly: { learnerProfile: 1, adultAccount: 0 },
      alreadyAnchored: { learnerProfile: 1, adultAccount: 0 },
      planned: 1,
      batches: 1,
      skipped: { canonical_v1_history: 1 },
      needsReview: {},
    })
    // Nenhum id na tela: os sujeitos ficam no selo.
    const visible = JSON.stringify({ ...preview, token: '' })
    expect(visible).not.toContain(historyKid.profileId)
    expect(visible).not.toContain(v1Kid.profileId)
    expect(anchoringCalls).toEqual([
      { method: 'preview', input: { operation, environment: 'local' } },
    ])
    expect(
      await refusal(() =>
        f.service.apply(actor, 'qualify', { token: preview.token, confirmation: 'ANCORA' }, null),
      ),
    ).toBeInstanceOf(CreationCutAdminRefusedError)
    expect(anchoringCalls.filter((call) => call.method === 'apply')).toEqual([])
    // Ancorar não pede login recente (como antes da virada): a hora antiga do login aplica.
    const applied = await f.service.apply(
      actor,
      'qualify',
      { token: preview.token, confirmation: 'ANCORAR' },
      null,
    )
    expect(applied).toEqual({
      step: 'qualify',
      operation,
      sourceMode: 'canonical',
      summary: {
        planned: 1,
        handledBefore: 0,
        handledNow: 1,
        outcomes: { applied: 1 },
        partial: 0,
      },
      partial: false,
      token: null,
    })
    expect(anchoringCalls.at(-1)).toEqual({
      method: 'apply',
      input: {
        operation,
        environment: 'local',
        pauseMs: 200,
        lockTimeoutMs: 300,
        budgetMs: 60_000,
      },
    })
  })

  test('o estado: a fonte, os sujeitos por motivo e a pré-cópia planejada e medida, sem ids', async () => {
    const f = fixture()
    const status = await f.service.status(actor)
    expect(status).toEqual({
      environment: 'local',
      database: 'descartavel',
      takenAt: '2026-12-08T12:00:00.000000Z',
      sourceMode: 'legacy',
      subjects: { total: 2, importable: 1, skipped: { not_anchored: 1 } },
      precopies: { planned: 3, measured: 1 },
      cut: null,
    })
  })
})

describe('virada das criações pela administração: as rotas', () => {
  const token = 'token-interno-de-teste'
  const own = {
    'x-internal-token': token,
    'x-auth-user-id': actor.userId,
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'x-auth-regular-session-id': actor.sessionId,
  }
  function app() {
    const calls: { method: string; args: unknown[] }[] = []
    const service = {
      inventory: async (...args: unknown[]) => {
        calls.push({ method: 'inventory', args })
        return { ok: true }
      },
      status: async (...args: unknown[]) => {
        calls.push({ method: 'status', args })
        return { ok: true }
      },
      preview: async (...args: unknown[]) => {
        calls.push({ method: 'preview', args })
        return { ok: true }
      },
      apply: async (...args: unknown[]) => {
        calls.push({ method: 'apply', args })
        return { ok: true }
      },
    } as unknown as CreationCutAdminService
    const server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = mapped.status
        return mapped.body
      })
      .use(
        creationSourceCutAdminRoutes({ service, internalToken: token, requireAdminEnabled: true }),
      )
    const send = (path: string, init: { method?: string; headers?: object; body?: unknown } = {}) =>
      server.handle(
        new Request(`http://members/members/admin/creation-source-cut${path}`, {
          method: init.method ?? 'GET',
          headers: { 'content-type': 'application/json', ...(init.headers ?? own) },
          ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
        }),
      )
    return { calls, send }
  }

  test('o ator sai só dos cabeçalhos do Gateway; a hora do login vai para a aplicação', async () => {
    const h = app()
    expect((await h.send('/inventory')).status).toBe(200)
    expect((await h.send('/status')).status).toBe(200)
    const previewed = await h.send('/steps/freeze/preview', { method: 'POST', body: { operation } })
    expect(previewed.status).toBe(200)
    const applied = await h.send('/steps/freeze/apply', {
      method: 'POST',
      headers: { ...own, 'x-auth-session-auth-time': String(recent()) },
      body: { token: 't'.repeat(20), confirmation: 'CONGELAR' },
    })
    expect(applied.status).toBe(200)
    expect(h.calls.map((call) => call.method)).toEqual(['inventory', 'status', 'preview', 'apply'])
    for (const call of h.calls) expect(call.args[0]).toEqual(actor)
    expect(h.calls[2]?.args.slice(1)).toEqual(['freeze', { operation }])
    expect(h.calls[3]?.args.slice(1)).toEqual([
      'freeze',
      { token: 't'.repeat(20), confirmation: 'CONGELAR' },
      recent(),
    ])
    // Sem a hora do login, a aplicação recebe null (o serviço trata como login antigo).
    await h.send('/steps/precopy/apply', {
      method: 'POST',
      body: { token: 't'.repeat(20), confirmation: 'PRECOPIAR' },
    })
    expect(h.calls.at(-1)?.args[3]).toBeNull()
  })

  test('um ator forjado no corpo, um passo desconhecido ou um campo a mais recusam sem chamar o serviço', async () => {
    const h = app()
    const forged = { userId: randomUUID(), sessionId: randomUUID() }
    for (const [path, body] of [
      ['/steps/freeze/preview', { operation, actor: forged }],
      ['/steps/freeze/apply', { token: 't'.repeat(20), confirmation: 'CONGELAR', actor: forged }],
      ['/steps/apagar-tudo/preview', { operation }],
      ['/steps/freeze/preview', { operation: 'nao-e-uuid' }],
    ] as const) {
      const response = await h.send(path, { method: 'POST', body })
      expect(response.status).toBeGreaterThanOrEqual(400)
      expect(response.status).toBeLessThan(500)
    }
    expect(h.calls).toEqual([])
  })

  test('sem a sessão própria da administração (suporte, Kids, equipe, outra borda), recusa', async () => {
    const h = app()
    for (const headers of [
      { 'x-auth-regular-session-id': undefined },
      { 'x-auth-impersonator-id': randomUUID() },
      { 'x-auth-kids-context': 'kids' },
      { 'x-auth-user-role': 'staff' },
      { 'x-internal-token': 'outro' },
    ]) {
      const clean = Object.fromEntries(
        Object.entries({ ...own, ...headers }).filter(([, value]) => value !== undefined),
      )
      const response = await h.send('/status', { headers: clean })
      expect([401, 403]).toContain(response.status)
    }
    expect(h.calls).toEqual([])
  })
})
