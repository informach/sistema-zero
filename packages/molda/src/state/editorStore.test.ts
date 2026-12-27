import { describe, expect, test } from 'bun:test'
import { COPY } from '../core/copy'
import type { MoldaAsset, MoldaSkyAsset } from '../core/model'
import { skyPreset } from '../sky/params'
import { makeModel, makeSky } from '../testing/fixtures'
import { createEditorStore } from './editorStore'
import { createMemoryPersistence } from './memoryPersistence'
import { MoldaStorageBudgetError } from './persistence'

function withPreset(asset: MoldaSkyAsset, preset: 'dia' | 'noite' | 'nublado'): MoldaSkyAsset {
  return { ...asset, params: skyPreset(preset) }
}

function presetOf(asset: MoldaAsset | undefined): string | null {
  return asset?.kind === 'sky' ? asset.params.preset : null
}

describe('editorStore', () => {
  test('uma preparação temporária não entra no autosave, flush, miniatura ou backup', async () => {
    const initial = makeSky()
    const persistence = createMemoryPersistence([initial])
    const editor = createEditorStore({ asset: initial, persistence, autosaveMs: 5 })
    editor.getState().commit({ ...initial, name: 'confirmado' })
    const before = editor.getState().asset as MoldaSkyAsset
    editor.getState().stage(withPreset(before, 'noite'))
    editor.getState().setThumb('foto-da-previa')
    await Bun.sleep(20)
    await editor.getState().flush()
    expect(persistence.snapshot()[0]?.name).toBe('confirmado')
    expect(presetOf(persistence.snapshot()[0])).toBe(initial.params.preset)
    expect(editor.getState().savedAsset.thumb).toBeUndefined()
    expect(editor.getState().saveSnapshot()).toBe(before)
    expect(editor.getState().saveState).toBe('saved')
    const prepared = editor.getState().asset as MoldaSkyAsset
    editor.getState().replace({ ...prepared, name: 'gesto-na-previa' })
    await editor.getState().flush()
    expect(persistence.snapshot()[0]?.name).toBe('confirmado')
    editor.getState().cancelGesture(prepared)
    expect(editor.getState().saveSnapshot()).toBe(before)
    editor.getState().cancelGesture(before)
    expect(editor.getState().asset).toBe(before)
    editor.getState().dispose()
  })

  test('confirmar uma preparação e o gesto guarda ambos em um único desfazer', async () => {
    const initial = makeSky()
    const persistence = createMemoryPersistence([initial])
    const editor = createEditorStore({ asset: initial, persistence })
    const prepared = withPreset(initial, 'noite')
    editor.getState().stage(prepared)
    editor.getState().replace({ ...prepared, name: 'pintado' })
    editor.getState().commitGesture(prepared, editor.getState().asset)
    await editor.getState().flush()
    expect(presetOf(persistence.snapshot()[0])).toBe('noite')
    expect(persistence.snapshot()[0]?.name).toBe('pintado')
    editor.getState().undo()
    expect(presetOf(editor.getState().asset)).toBe(initial.params.preset)
    expect(editor.getState().canUndo).toBe(false)
    editor.getState().redo()
    expect(editor.getState().asset.name).toBe('pintado')
    editor.getState().dispose()
  })

  test('a command interrupting a live preview keeps every undo delta on its committed base', () => {
    const initial = makeSky()
    const store = createEditorStore({ asset: initial, persistence: createMemoryPersistence() })
    store.getState().commit({ ...initial, name: 'primeiro' })
    const before = store.getState().asset as MoldaSkyAsset
    store.getState().replace(withPreset(before, 'noite'))
    store.getState().commit({ ...store.getState().asset, name: 'segundo' })
    store.getState().undo()
    expect(presetOf(store.getState().asset)).toBe(initial.params.preset)
    expect(store.getState().asset.name).toBe('primeiro')
    store.getState().undo()
    expect(store.getState().asset).toEqual({
      ...initial,
      updatedAt: store.getState().asset.updatedAt,
    })
    store.getState().dispose()
  })

  test('returning a cancelled preview to the saved object does not leave a dirty indicator', () => {
    const initial = makeSky()
    const store = createEditorStore({ asset: initial, persistence: createMemoryPersistence() })
    store.getState().replace(withPreset(initial, 'noite'))
    store.getState().replace(initial)
    expect(store.getState().saveState).toBe('saved')
    expect(store.getState().canUndo).toBe(false)
    store.getState().dispose()
  })

  test('derived thumbnails do not leak through several undo steps', () => {
    const initial = makeSky()
    const store = createEditorStore({ asset: initial, persistence: createMemoryPersistence() })
    store.getState().commit({ ...initial, name: 'primeiro' })
    store.getState().setThumb('foto-do-primeiro')
    store.getState().commit({ ...store.getState().asset, name: 'segundo' })
    store.getState().undo()
    store.getState().undo()
    expect(store.getState().asset.thumb).toBeUndefined()
    expect(store.getState().asset.name).toBe(initial.name)
    store.getState().dispose()
  })
  test('commit registra undo, carimba updatedAt e salva depois do debounce', async () => {
    const initial = makeSky({ updatedAt: 100 })
    const p = createMemoryPersistence([initial])
    const saved: string[] = []
    let clock = 100
    const store = createEditorStore({
      asset: initial,
      persistence: p,
      autosaveMs: 10,
      now: () => clock,
      onSaved: (a) => saved.push(a.kind === 'sky' ? a.params.preset : ''),
    })
    clock = 200
    store.getState().commit(withPreset(store.getState().asset as MoldaSkyAsset, 'noite'))
    expect(store.getState().saveState).toBe('dirty')
    expect(store.getState().canUndo).toBe(true)
    expect(store.getState().asset.updatedAt).toBe(200)
    await Bun.sleep(30)
    expect(store.getState().saveState).toBe('saved')
    expect(saved).toEqual(['noite'])
    expect(presetOf(p.snapshot()[0])).toBe('noite')
  })

  test('relógio repetido ainda avança a versão; miniatura também é uma alteração persistida', async () => {
    const initial = makeSky({ updatedAt: 100 })
    const p = createMemoryPersistence([initial])
    const store = createEditorStore({ asset: initial, persistence: p, now: () => 100 })

    store.getState().commit(withPreset(store.getState().asset as MoldaSkyAsset, 'noite'))
    expect(store.getState().asset.updatedAt).toBe(101)
    expect(store.getState().contentRevision).toBe(1)
    store.getState().setThumb('data:image/jpeg;base64,BBBB')
    expect(store.getState().asset.updatedAt).toBe(102)
    expect(store.getState().contentRevision).toBe(1)
    await store.getState().flush()
    expect(p.snapshot()[0]).toMatchObject({
      updatedAt: 102,
      thumb: 'data:image/jpeg;base64,BBBB',
    })
  })

  test('undo/redo voltam o conteúdo e também salvam', async () => {
    const p = createMemoryPersistence([makeSky()])
    const store = createEditorStore({ asset: makeSky(), persistence: p, autosaveMs: 5 })
    const sky = store.getState().asset as MoldaSkyAsset
    store.getState().commit(withPreset(sky, 'noite'))
    store.getState().commit(withPreset(store.getState().asset as MoldaSkyAsset, 'nublado'))
    store.getState().undo()
    expect((store.getState().asset as MoldaSkyAsset).params.preset).toBe('noite')
    expect(store.getState().canRedo).toBe(true)
    store.getState().redo()
    expect((store.getState().asset as MoldaSkyAsset).params.preset).toBe('nublado')
    store.getState().undo()
    store.getState().undo()
    expect((store.getState().asset as MoldaSkyAsset).params.preset).toBe('entardecer')
    expect(store.getState().canUndo).toBe(false)
    await store.getState().flush()
    expect(presetOf(p.snapshot()[0])).toBe('entardecer')
  })

  test('replace não entra no histórico; commitGesture fecha o gesto', () => {
    const store = createEditorStore({
      asset: makeSky(),
      persistence: createMemoryPersistence(),
      autosaveMs: 1000,
    })
    const before = store.getState().asset as MoldaSkyAsset
    store.getState().replace(withPreset(before, 'noite'))
    expect(store.getState().canUndo).toBe(false)
    expect(store.getState().contentRevision).toBe(1)
    store.getState().commitGesture(before, withPreset(before, 'nublado'))
    expect(store.getState().canUndo).toBe(true)
    expect(store.getState().contentRevision).toBe(2)
    store.getState().undo()
    expect((store.getState().asset as MoldaSkyAsset).params.preset).toBe('entardecer')
    expect(store.getState().contentRevision).toBe(3)
    store.getState().dispose()
  })

  test('flush carimba uma edição transitória interrompida antes do fim do gesto', async () => {
    const initial = makeSky({ updatedAt: 100 })
    const persistence = createMemoryPersistence([initial])
    const store = createEditorStore({ asset: initial, persistence, now: () => 100 })

    store.getState().replace(withPreset(initial, 'noite'))
    expect(store.getState().asset.updatedAt).toBe(100)
    expect(store.getState().canUndo).toBe(false)

    await store.getState().flush()

    expect(store.getState().asset.updatedAt).toBe(101)
    expect(store.getState().savedAsset.updatedAt).toBe(101)
    expect(persistence.snapshot()[0]).toMatchObject({
      updatedAt: 101,
      params: { preset: 'noite' },
    })
    expect(store.getState().canUndo).toBe(false)
  })

  test('flush drena mudanças feitas DURANTE a gravação', async () => {
    const gate: { release: (() => void) | null } = { release: null }
    const p = createMemoryPersistence()
    const originalSave = p.save
    let calls = 0
    p.save = async (asset) => {
      calls += 1
      if (calls === 1) {
        await new Promise<void>((resolve) => {
          gate.release = resolve
        })
      }
      await originalSave(asset)
    }
    const store = createEditorStore({ asset: makeSky(), persistence: p, autosaveMs: 1 })
    store.getState().commit(withPreset(store.getState().asset as MoldaSkyAsset, 'noite'))
    const flushing = store.getState().flush()
    await Bun.sleep(5)
    expect(store.getState().saveState).toBe('saving')
    store.getState().commit(withPreset(store.getState().asset as MoldaSkyAsset, 'nublado'))
    gate.release?.()
    await flushing
    expect(calls).toBe(2)
    expect(store.getState().saveState).toBe('saved')
    expect(presetOf(p.snapshot()[0])).toBe('nublado')
  })

  test('erro de orçamento vira saveState error com a mensagem da galeria', async () => {
    const p = createMemoryPersistence()
    p.save = async () => {
      throw new MoldaStorageBudgetError()
    }
    const store = createEditorStore({ asset: makeSky(), persistence: p, autosaveMs: 1 })
    store.getState().commit(withPreset(store.getState().asset as MoldaSkyAsset, 'noite'))
    await store.getState().flush()
    expect(store.getState().saveState).toBe('error')
    expect(store.getState().saveError).toBe(COPY.gallery.storageBudget)
  })

  test('um flush SEM nada pendente não trava o salvamento seguinte (regressão do StrictMode)', async () => {
    const p = createMemoryPersistence([makeSky()])
    const store = createEditorStore({ asset: makeSky(), persistence: p, autosaveMs: 5 })
    await store.getState().flush()
    await store.getState().flush()
    store.getState().commit(withPreset(store.getState().asset as MoldaSkyAsset, 'noite'))
    await Bun.sleep(30)
    expect(store.getState().saveState).toBe('saved')
    expect(presetOf(p.snapshot()[0])).toBe('noite')
    // E o flush explícito depois de um commit também grava.
    store.getState().commit(withPreset(store.getState().asset as MoldaSkyAsset, 'nublado'))
    await store.getState().flush()
    expect(presetOf(p.snapshot()[0])).toBe('nublado')
  })

  test('commit do mesmo objeto é ignorado', () => {
    const store = createEditorStore({ asset: makeSky(), persistence: createMemoryPersistence() })
    store.getState().commit(store.getState().asset)
    expect(store.getState().canUndo).toBe(false)
    expect(store.getState().saveState).toBe('saved')
    store.getState().dispose()
  })
})

describe('amend (o "Ajustar" da malha)', () => {
  test('amending new topology rebases undo; interrupted previews do not leak into old deltas', () => {
    const initial = makeModel()
    const store = createEditorStore({ asset: initial, persistence: createMemoryPersistence() })
    store.getState().commit({ ...initial, name: 'primeira-edicao' })
    const before = store.getState().asset
    store.getState().commit({
      ...initial,
      parts: [...initial.parts, { ...initial.parts[0]!, id: 'first-new-id' }],
    })
    store.getState().amend({
      ...initial,
      parts: [...initial.parts, { ...initial.parts[0]!, id: 'replacement-id' }],
    })
    store.getState().undo()
    expect(store.getState().asset).toEqual({
      ...before,
      updatedAt: store.getState().asset.updatedAt,
    })
    store.getState().redo()
    expect(store.getState().asset).toMatchObject({
      parts: [...initial.parts, { ...initial.parts[0]!, id: 'replacement-id' }],
    })
    store.getState().replace({ ...initial, name: 'preview', parts: [] })
    store.getState().undo()
    expect(store.getState().asset).toEqual({
      ...before,
      updatedAt: store.getState().asset.updatedAt,
    })
    store.getState().dispose()
  })
  test('amend troca o asset SEM entrada de desfazer, carimba updatedAt e agenda o autosave', async () => {
    const persistence = createMemoryPersistence()
    const initial = makeSky({ updatedAt: 100 })
    const store = createEditorStore({ asset: initial, persistence })
    store.getState().commit(withPreset(initial, 'noite'))
    expect(store.getState().canUndo).toBe(true)
    const committed = store.getState().asset
    store.getState().amend(withPreset(committed as MoldaSkyAsset, 'nublado'))
    expect(presetOf(store.getState().asset)).toBe('nublado')
    expect(store.getState().asset.updatedAt).toBeGreaterThan(committed.updatedAt)
    // Um desfazer volta ao ANTES do commit (o amend não criou passo)...
    store.getState().undo()
    expect(presetOf(store.getState().asset)).toBe(presetOf(initial))
    // ...e o refazer devolve a versão AJUSTADA, não a pré-ajuste.
    store.getState().redo()
    expect(presetOf(store.getState().asset)).toBe('nublado')
    await new Promise((resolve) => setTimeout(resolve, 900))
    expect(presetOf(persistence.snapshot()[0])).toBe('nublado')
    store.getState().dispose()
  })
})

test('a espera da saída adia só a gravação agendada e Ficar aqui retoma a versão mais recente', async () => {
  const initial = makeSky()
  const persistence = createMemoryPersistence([initial])
  const editor = createEditorStore({ asset: initial, persistence, autosaveMs: 5 })
  expect(editor.getState().holdPendingSave()).toBeNull()
  editor.getState().commit({ ...initial, name: 'Meu céu' })
  const retomar = editor.getState().holdPendingSave()
  expect(retomar).not.toBeNull()
  editor.getState().setThumb('foto-pronta')
  await Bun.sleep(30)
  expect(persistence.snapshot()[0]?.name).toBe(initial.name)
  retomar?.()
  retomar?.()
  await Bun.sleep(30)
  expect(persistence.snapshot()[0]?.name).toBe('Meu céu')
  expect(persistence.snapshot()[0]?.thumb).toBe('foto-pronta')
  expect(editor.getState().saveState).toBe('saved')
  editor.getState().dispose()
})
