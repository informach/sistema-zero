import { afterEach, expect, test } from 'bun:test'
import { setMoldaGenerationStoreFactory } from '../state/persistence'
import { createScenePersistence } from '../state/scenePersistence'
import { nativeDatabase } from '../testing/nativeDatabase'
import {
  inspectLessonSceneDraft,
  readLessonSceneDraft,
  replaceLessonSceneDraft,
} from './lessonStore'
import { createLessonSceneDocument } from './sceneDocument'

afterEach(() => setMoldaGenerationStoreFactory(null))

const seed = () =>
  createLessonSceneDocument({
    start: { kind: 'empty' },
    modelName: 'minha-nave',
    id: 'aula-bloco-1',
  })

test('lê o modelo do banco do bloco e troca por outro (ausente, ativo e apagado)', async () => {
  const db = await nativeDatabase()
  const namespaces: string[] = []
  setMoldaGenerationStoreFactory((namespace) => {
    namespaces.push(namespace)
    return db.store
  })
  try {
    const first = seed()
    expect(await readLessonSceneDraft('aula-1', first.id)).toBe(null)
    await replaceLessonSceneDraft('aula-1', first)
    expect((await readLessonSceneDraft('aula-1', first.id))?.name).toBe('minha-nave')
    const second = { ...first, name: 'outra-nave', updatedAt: first.updatedAt + 5 }
    await replaceLessonSceneDraft('aula-1', second)
    expect((await readLessonSceneDraft('aula-1', first.id))?.name).toBe('outra-nave')
    // Uma lápide (a criança apagou) é restaurada, não recusada.
    const persistence = createScenePersistence(db.store)
    const stored = await persistence.read(first.id)
    if (stored.status !== 'active') throw new Error('esperava ativo')
    await persistence.remove(first.id, stored.summary.revision)
    expect(await readLessonSceneDraft('aula-1', first.id)).toBe(null)
    await replaceLessonSceneDraft('aula-1', first)
    expect((await readLessonSceneDraft('aula-1', first.id))?.name).toBe('minha-nave')
    expect(new Set(namespaces)).toEqual(new Set(['aula-1']))
  } finally {
    db.close()
  }
})

test('registro ilegível: sem `force` lança e preserva; com `force` recomeça o bloco', async () => {
  const db = await nativeDatabase()
  setMoldaGenerationStoreFactory(() => db.store)
  try {
    const first = seed()
    // Um registro torto no lugar do modelo (defeito do aparelho ou de uma versão antiga).
    await db.seed(`molda:scene:${first.id}`, { torto: true })
    await db.seed('molda:scene-blob:lixo', new Uint8Array([1, 2, 3]))
    expect((await inspectLessonSceneDraft('aula-1', first.id)).status).toBe('unreadable')
    expect(await readLessonSceneDraft('aula-1', first.id)).toBe(null)
    await expect(replaceLessonSceneDraft('aula-1', first)).rejects.toThrow()
    expect(await db.read(`molda:scene:${first.id}`)).toEqual({ torto: true })

    await replaceLessonSceneDraft('aula-1', first, { force: true })
    const state = await inspectLessonSceneDraft('aula-1', first.id)
    expect(state.status).toBe('active')
    expect(state.status === 'active' && state.document.name).toBe('minha-nave')
    // O banco do bloco foi limpo inteiro: nada do registro torto sobrou.
    expect(await db.read('molda:scene-blob:lixo')).toBe(undefined)
    // `force` num banco legível troca normalmente.
    await replaceLessonSceneDraft('aula-1', { ...first, name: 'outra' }, { force: true })
    expect((await readLessonSceneDraft('aula-1', first.id))?.name).toBe('outra')
  } finally {
    db.close()
  }
})
