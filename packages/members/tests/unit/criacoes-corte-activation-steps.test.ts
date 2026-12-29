import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CREATION_CUT_STEP_FILE_VERSION,
  type CreationCutStepFile,
  CreationCutStepRefusedError,
  formatCreationCutStepSummary,
  runCreationCutStep,
} from '../../scripts/lib/criacoes-corte-steps'
import type { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import type { CreationHistoryImportRepository } from '../../src/domain/ports/creation-history-import.port'

/** Virada, lote V7a: os passos seal, activate e deactivate do CLI, com o serviço falso. */
const operation = randomUUID(),
  cutId = randomUUID(),
  subject = randomUUID(),
  activationId = randomUUID(),
  actor = { userId: randomUUID(), sessionId: randomUUID() }
const sha = (c: string) => c.repeat(64)
const skips = { items: 1, unresolved: 1, root: sha('a') }
const command = {
  cutId,
  expectedRevision: 7,
  freeze: { operationId: randomUUID(), version: 1 as const },
  manifestHash: sha('b'),
  importsRoot: sha('c'),
  objectsRoot: sha('d'),
  drainReceiptHash: sha('e'),
  retirementRoot: sha('f'),
}

function harness(mode: 'frozen' | 'canonical') {
  const calls: { step: string; input: Record<string, unknown> }[] = []
  const imports = {
    select: async () => ({
      database: 'descartavel',
      databaseFingerprint: sha('1'),
      takenAt: '2026-12-08T12:00:00.000000Z',
      sourceMode: mode,
      // Em canonical, a linha de controle guarda a operação da ativação.
      freezeOperationId: mode === 'frozen' ? command.freeze.operationId : activationId,
      openCut: mode === 'frozen' ? { id: cutId, revision: 7, state: 'manifest_sealed' } : null,
      subjects: [],
    }),
  } as unknown as CreationHistoryImportRepository
  const preview = {
    cut: { id: cutId, skipped: skips },
    imports: { keys: 3, commits: 2, root: command.importsRoot },
    itemsWithoutCommit: 0,
    admissionsWithoutCommit: 0,
    objects: { measured: 4, planned: 0, unequal: 0, root: command.objectsRoot },
    rows: { importedRows: 5, changed: 0, outside: 0, missing: 0, erased: 0 },
    activeSkipped: {
      subjects: 1,
      reasons: { not_anchored: 1 },
      root: sha('7'),
      list: [{ subjectKind: 'learner_profile', subjectId: subject, reason: 'not_anchored' }],
    },
    native: { subjects: 0, rows: 0, intents: 0, baselineHash: sha('0') },
    blockers: { active_skipped_subjects: 1 },
    drainReadyAt: '2026-12-08T11:20:00.000Z',
    command,
  }
  const service = {
    seal: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'seal', input })
      return {
        items: 3,
        skippedItems: 1,
        skippedUnresolved: 1,
        activeUnresolved: 0,
        reasons: { not_anchored: 1 },
        skips,
        manifest: { revision: 7, chainHash: sha('5') },
        sealed: input.apply ? 1 : 0,
        skipList: [
          {
            keyHash: sha('9'),
            subjectKind: 'learner_profile',
            subjectId: subject,
            reason: 'not_anchored',
            classification: 'needs_resolution',
          },
        ],
      }
    },
    activate: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'activate', input })
      return { preview, state: input.apply ? 'recorded' : null }
    },
    deactivate: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'deactivate', input })
      return {
        preview: {
          activation: { command: { id: activationId } },
          cut: { id: cutId, revision: 8, chainHash: sha('2'), state: 'activated' },
          proof: {
            nativeRows: 0,
            nativeIntents: 0,
            baselineRows: 0,
            baselineIntents: 0,
            changedSubjects: 0,
            importedRows: 5,
            importedRowsChanged: 0,
            importedRowsMissing: 0,
            erasedDuringFreeze: 0,
            zeroNativeWrites: true,
          },
        },
        state: input.apply ? 'recorded' : null,
      }
    },
  } as unknown as CreationSourceCutService
  const run = (
    step: 'seal' | 'activate' | 'deactivate',
    phase: 'preview' | 'apply',
    preview?: CreationCutStepFile,
    acceptSkips = false,
  ) =>
    runCreationCutStep(
      {
        command: step,
        phase,
        operation,
        environment: 'local',
        actor,
        acceptSkips,
        ...(preview ? { preview } : {}),
      },
      { service, imports },
    )
  return { calls, run }
}

async function refusal(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}

describe('criacoes-corte.ts lote V7a: seal, activate e deactivate', () => {
  test('seal: a prévia guarda os pulados; a aplicação manda os pulados da prévia', async () => {
    const h = harness('frozen')
    const preview = await h.run('seal', 'preview')
    expect(preview.report).toMatchObject({ skips, activeUnresolved: 0 })
    expect(preview.summary).toMatchObject({ skippedItems: 1, reasons: { not_anchored: 1 } })
    const applied = await h.run('seal', 'apply', preview)
    expect(applied.summary).toMatchObject({ sealed: 1 })
    expect(h.calls.at(-1)?.input).toMatchObject({
      apply: true,
      cutId,
      expected: skips,
      expectedManifest: { revision: 7, chainHash: sha('5') },
    })
    // A cadeia fica só no arquivo, nunca na tela.
    expect(JSON.stringify(preview.summary)).not.toContain(sha('5'))
    // Sem os pulados ou sem o estado do corte na prévia, a aplicação recusa antes do serviço.
    const calls = h.calls.length
    const report = preview.report as Record<string, unknown>
    for (const broken of [
      { ...preview, report: {} },
      { ...preview, report: { ...report, manifest: undefined } },
      { ...preview, report: { ...report, manifest: { revision: 7 } } },
    ])
      expect(await refusal(() => h.run('seal', 'apply', broken))).toBeInstanceOf(
        CreationCutStepRefusedError,
      )
    expect(h.calls).toHaveLength(calls)
  })

  test('activate: a aplicação manda o comando da prévia; a tela não leva ids nem hashes', async () => {
    const h = harness('frozen')
    const preview = await h.run('activate', 'preview')
    expect(preview.summary).toMatchObject({ keys: 3, commits: 2, activated: 0, drainPending: 0 })
    expect(preview.summary).toMatchObject({
      activeSkippedSubjects: 1,
      activeSkippedReasons: { not_anchored: 1 },
      activeSkippedAccepted: 0,
    })
    const plain = await h.run('activate', 'apply', preview)
    expect(h.calls.at(-1)?.input).not.toHaveProperty('acceptedSkipsRoot')
    expect(plain.summary).toMatchObject({ activeSkippedAccepted: 0 })
    // A segunda palavra aceita exatamente a lista da prévia (a raiz dela).
    const applied = await h.run('activate', 'apply', preview, true)
    expect(applied.summary).toMatchObject({ activated: 1, activeSkippedAccepted: 1 })
    expect(h.calls.at(-1)?.input).toMatchObject({
      apply: true,
      expected: command,
      acceptedSkipsRoot: sha('7'),
    })
    const text = formatCreationCutStepSummary(applied, 'resultado.json')
    expect(text.split('\n')[0]).toBe(
      'Ativação da fonte canônica (CAS da pausa com o corte selado) · lote V7a · aplicado',
    )
    for (const secret of [
      cutId,
      command.importsRoot,
      command.freeze.operationId,
      subject,
      sha('7'),
    ])
      expect(text).not.toContain(secret)
    // A prévia sem o comando (ou de outro passo) recusa.
    expect(
      await refusal(() => h.run('activate', 'apply', { ...preview, report: { command: {} } })),
    ).toBeInstanceOf(CreationCutStepRefusedError)
    expect(
      await refusal(() => h.run('activate', 'apply', { ...preview, command: 'seal' })),
    ).toBeInstanceOf(CreationCutStepRefusedError)
  })

  test('deactivate: só com a fonte virada; a prova conta, sem ids', async () => {
    const frozen = harness('frozen')
    expect(await refusal(() => frozen.run('deactivate', 'preview'))).toBeInstanceOf(
      CreationCutStepRefusedError,
    )
    const h = harness('canonical')
    const preview = await h.run('deactivate', 'preview')
    expect(preview.summary).toMatchObject({
      zeroNativeWrites: 1,
      changedSubjects: 0,
      deactivated: 0,
    })
    const applied = await h.run('deactivate', 'apply', preview)
    expect(applied.summary).toMatchObject({ deactivated: 1 })
    // A aplicação desativa a ativação que a prévia mostrou (o vínculo vai ao serviço).
    expect(h.calls.at(-1)?.input).toMatchObject({
      apply: true,
      expected: {
        activationOperationId: activationId,
        cutId,
        expectedRevision: 8,
        expectedChainHash: sha('2'),
      },
    })
    const text = formatCreationCutStepSummary(applied, 'resultado.json')
    expect(text).toContain('lote V7a')
    expect(text).not.toContain(cutId)
    expect(text).not.toContain(activationId)
  })

  test('o arquivo do passo aceita os três passos novos', () => {
    const file: CreationCutStepFile = {
      version: CREATION_CUT_STEP_FILE_VERSION,
      command: 'deactivate',
      phase: 'preview',
      operation,
      environment: 'local',
      database: 'descartavel',
      databaseFingerprint: sha('a'),
      takenAt: '2026-12-08T12:00:00.000000Z',
      sourceMode: 'canonical',
      cutId,
      binding: {
        freezeOperationId: activationId,
        openCut: null,
        activation: { operationId: activationId, cutId, revision: 8, chainHash: sha('2') },
      },
      summary: { zeroNativeWrites: 1 },
      report: {},
    }
    expect(formatCreationCutStepSummary(file, 'p.json')).toContain(
      'Desativação (de volta à pausa, só sem escrita nativa) · lote V7a · prévia, nada foi gravado',
    )
  })
})
