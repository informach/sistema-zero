/**
 * Virada das criações: a prévia de cada passo guarda o vínculo com o estado que ela viu (a pausa, o
 * corte aberto e, na desativação, a ativação), e a aplicação recusa quando ele não é mais o de
 * agora (revisão de segurança, 08/12/2026). Serviço e banco falsos.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { formatCreationCutStepSummary } from '../../scripts/lib/criacoes-corte-steps'
import {
  CREATION_CUT_STEP_FILE_VERSION,
  type CreationCutStep,
  type CreationCutStepFile,
  CreationCutStepRefusedError,
  parseCreationCutStepPreview,
  runCreationCutStep,
} from '../../src/application/creations/creation-cut-steps'
import type { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { creationHistoryImportNonce } from '../../src/domain/creations/creation-history-import'
import type { CreationHistoryImportRepository } from '../../src/domain/ports/creation-history-import.port'

const sha = (c: string) => c.repeat(64)
const operation = randomUUID()
const actor = { userId: randomUUID(), sessionId: randomUUID() }

interface State {
  mode: 'legacy' | 'frozen' | 'canonical'
  /** A operação na linha de controle: o freeze em frozen, a ativação em canonical. */
  control: string | null
  openCut: { id: string; revision: number; state: string } | null
  activation: { id: string; cutId: string; revision: number; chainHash: string } | null
}

function harness(initial: State) {
  const state: State = { ...initial }
  const calls: { step: string; input: Record<string, unknown> }[] = []
  const imports = {
    select: async () => ({
      database: 'descartavel',
      databaseFingerprint: sha('1'),
      takenAt: '2026-12-08T12:00:00.000000Z',
      sourceMode: state.mode,
      freezeOperationId: state.control,
      openCut: state.openCut,
      subjects: [],
    }),
  } as unknown as CreationHistoryImportRepository
  const service = {
    precopy: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'precopy', input })
      return {
        subjects: 0,
        skipped: {},
        rows: 0,
        objects: 0,
        planned: 0,
        alreadyPlanned: 0,
        measured: 0,
        blocked: {},
      }
    },
    freeze: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'freeze', input })
      return { state: 'replayed' }
    },
    abort: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'abort', input })
      return { state: 'aborted' }
    },
    unfreezePreview: async () => ({
      freezeOperationId: state.control,
      openCuts: state.openCut ? 1 : 0,
      abortedCuts: 1,
      purge: { learning_creations: 2 },
      changed: {},
      changedRows: [],
      changedHash: null,
    }),
    unfreeze: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'unfreeze', input })
      return { state: 'recorded', abortedCuts: 1, purged: { learning_creations: 2 }, forced: false }
    },
    deactivate: async (_actor: unknown, input: Record<string, unknown>) => {
      calls.push({ step: 'deactivate', input })
      const activation = state.activation
      if (!activation) throw new Error('sem ativação')
      return {
        preview: {
          activation: { command: { id: activation.id } },
          cut: {
            id: activation.cutId,
            revision: activation.revision,
            chainHash: activation.chainHash,
            state: 'activated',
          },
          proof: {
            nativeRows: 0,
            nativeIntents: 0,
            baselineRows: 0,
            baselineIntents: 0,
            changedSubjects: 0,
            importedRows: 2,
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
    command: CreationCutStep,
    phase: 'preview' | 'apply',
    preview?: CreationCutStepFile,
  ) =>
    runCreationCutStep(
      { command, phase, operation, environment: 'local', actor, ...(preview ? { preview } : {}) },
      { service, imports },
    )
  const applied = (step: string) =>
    calls.filter((call) => call.step === step && call.input.apply !== false)
  return { state, calls, run, applied }
}

async function refusal(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}

describe('o vínculo da prévia com o estado que ela viu', () => {
  test('a prévia guarda a pausa e o corte aberto; o resumo e a tela não levam os ids', async () => {
    const freeze = randomUUID(),
      cut = randomUUID()
    const h = harness({
      mode: 'frozen',
      control: freeze,
      openCut: { id: cut, revision: 3, state: 'captured' },
      activation: null,
    })
    const preview = await h.run('abort', 'preview')
    expect(preview.version).toBe(CREATION_CUT_STEP_FILE_VERSION)
    expect(preview.binding).toEqual({
      freezeOperationId: freeze,
      openCut: { id: cut, revision: 3 },
      activation: null,
    })
    expect(JSON.stringify(preview.summary)).not.toContain(freeze)
    expect(formatCreationCutStepSummary(preview, 'p.json')).not.toContain(freeze)
  })

  test('unfreeze: a prévia velha depois de um freeze novo recusa sem chamar o serviço', async () => {
    const first = randomUUID(),
      second = randomUUID()
    const h = harness({ mode: 'frozen', control: first, openCut: null, activation: null })
    const stale = await h.run('unfreeze', 'preview')
    expect(stale.binding.freezeOperationId).toBe(first)
    // Alguém voltou ao legado e pausou de novo (outro freeze) antes da aplicação.
    h.state.control = second
    const refused = await refusal(() => h.run('unfreeze', 'apply', stale))
    expect(refused instanceof CreationCutStepRefusedError).toBe(true)
    expect(String((refused as Error).message)).toContain('A pausa da fonte mudou desde a prévia')
    expect(h.applied('unfreeze')).toEqual([])
    // A prévia nova (do freeze de agora) aplica, e o freeze dela vai ao serviço.
    const fresh = await h.run('unfreeze', 'apply', await h.run('unfreeze', 'preview'))
    expect(fresh.summary).toMatchObject({ unfrozen: 1 })
    expect(h.applied('unfreeze')).toEqual([
      { step: 'unfreeze', input: { run: operation, expectedFreezeOperationId: second } },
    ])
  })

  test('unfreeze: um corte aberto ou abortado depois da prévia muda a conta e recusa', async () => {
    const freeze = randomUUID()
    const h = harness({
      mode: 'frozen',
      control: freeze,
      openCut: { id: randomUUID(), revision: 5, state: 'captured' },
      activation: null,
    })
    const preview = await h.run('unfreeze', 'preview')
    h.state.openCut = null
    const refused = await refusal(() => h.run('unfreeze', 'apply', preview))
    expect(refused instanceof CreationCutStepRefusedError).toBe(true)
    expect(String((refused as Error).message)).toContain('Os cortes deste freeze mudaram')
    expect(h.applied('unfreeze')).toEqual([])
  })

  test('deactivate: a prévia velha depois de uma nova ativação recusa sem chamar o serviço', async () => {
    const cut = randomUUID(),
      first = randomUUID(),
      second = randomUUID()
    const h = harness({
      mode: 'canonical',
      control: first,
      openCut: null,
      activation: { id: first, cutId: cut, revision: 8, chainHash: sha('2') },
    })
    const stale = await h.run('deactivate', 'preview')
    expect(stale.binding.activation).toEqual({
      operationId: first,
      cutId: cut,
      revision: 8,
      chainHash: sha('2'),
    })
    expect(JSON.stringify(stale.summary)).not.toContain(first)
    // Desativada e ativada de novo (outra rodada) antes da aplicação.
    h.state.control = second
    h.state.activation = { id: second, cutId: cut, revision: 10, chainHash: sha('3') }
    const refused = await refusal(() => h.run('deactivate', 'apply', stale))
    expect(refused instanceof CreationCutStepRefusedError).toBe(true)
    expect(String((refused as Error).message)).toContain('A ativação que a prévia mostrou')
    expect(h.applied('deactivate')).toEqual([])
    // A prévia sem a ativação vista também recusa.
    const fresh = await h.run('deactivate', 'preview')
    const forged = { ...fresh, binding: { ...fresh.binding, activation: null } }
    expect(
      (await refusal(() => h.run('deactivate', 'apply', forged))) instanceof
        CreationCutStepRefusedError,
    ).toBe(true)
    expect(h.applied('deactivate')).toEqual([])
    // A prévia nova aplica a ativação de agora, e exatamente ela vai ao serviço.
    await h.run('deactivate', 'apply', fresh)
    expect(h.applied('deactivate').map((call) => call.input.expected)).toEqual([
      {
        activationOperationId: second,
        cutId: cut,
        expectedRevision: 10,
        expectedChainHash: sha('3'),
      },
    ])
  })

  test('freeze: aplicar de novo depois do freeze desta rodada repete; o de outra rodada recusa', async () => {
    const h = harness({ mode: 'legacy', control: null, openCut: null, activation: null })
    const preview = await h.run('freeze', 'preview')
    expect(preview.binding.freezeOperationId).toBeNull()
    h.state.mode = 'frozen'
    h.state.control = creationHistoryImportNonce(operation, 'freeze')
    expect((await h.run('freeze', 'apply', preview)).summary).toMatchObject({ replayed: 1 })
    h.state.control = randomUUID()
    const refused = await refusal(() => h.run('freeze', 'apply', preview))
    expect(refused instanceof CreationCutStepRefusedError).toBe(true)
    expect(h.applied('freeze')).toHaveLength(1)
  })

  test('abort e precopy: o corte que andou ou um freeze no meio recusam', async () => {
    const cut = randomUUID()
    const frozen = harness({
      mode: 'frozen',
      control: randomUUID(),
      openCut: { id: cut, revision: 3, state: 'captured' },
      activation: null,
    })
    const abort = await frozen.run('abort', 'preview')
    frozen.state.openCut = { id: cut, revision: 4, state: 'captured' }
    const refused = await refusal(() => frozen.run('abort', 'apply', abort))
    expect(refused instanceof CreationCutStepRefusedError).toBe(true)
    expect(String((refused as Error).message)).toContain('O corte andou desde a prévia')
    expect(frozen.applied('abort')).toEqual([])

    const legacy = harness({ mode: 'legacy', control: null, openCut: null, activation: null })
    const precopy = await legacy.run('precopy', 'preview')
    legacy.state.mode = 'frozen'
    legacy.state.control = randomUUID()
    expect(
      (await refusal(() => legacy.run('precopy', 'apply', precopy))) instanceof
        CreationCutStepRefusedError,
    ).toBe(true)
    expect(legacy.calls.filter((call) => call.input.apply === true)).toEqual([])
  })

  test('a prévia da versão anterior (sem o vínculo) recusa com o recado de refazer', async () => {
    const h = harness({ mode: 'frozen', control: randomUUID(), openCut: null, activation: null })
    const preview = await h.run('unfreeze', 'preview')
    const { binding: _binding, ...rest } = preview
    const old = { ...rest, version: 'criacoes-corte-passo-v1' }
    let refused: unknown = null
    try {
      parseCreationCutStepPreview(old)
    } catch (error) {
      refused = error
    }
    expect(refused instanceof CreationCutStepRefusedError).toBe(true)
    expect(String((refused as Error).message)).toContain(
      'versão anterior (criacoes-corte-passo-v1)',
    )
    expect(String((refused as Error).message)).toContain('Faça a prévia de novo')
    for (const broken of [null, 'texto', { ...preview, binding: undefined }])
      expect(() => parseCreationCutStepPreview(broken)).toThrow(
        'A prévia não pôde ser lida ou não é uma prévia do corte. Nada foi feito.',
      )
    expect(parseCreationCutStepPreview(JSON.parse(JSON.stringify(preview)))).toEqual(preview)
  })
})
