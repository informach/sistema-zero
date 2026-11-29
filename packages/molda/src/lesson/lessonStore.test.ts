import { afterEach, expect, test } from 'bun:test'
import { setMoldaGenerationStoreFactory } from '../state/persistence'
import { createScenePersistence } from '../state/scenePersistence'
import { nativeDatabase } from '../testing/nativeDatabase'
import { readLessonSceneDraft, replaceLessonSceneDraft } from './lessonStore'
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
