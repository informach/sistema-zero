import { afterAll, beforeAll, expect, test } from 'bun:test'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { createEmptyProject } from '../core/project'
import { lessonStudioStorageNamespace } from '../project-migrations/lessonScopedStorage'
import { loadProjectById, persistProject } from '../state/persistence'
import { decodeProjectJsonGraph } from '../state/projectJsonGraphDecode'
import { getProjectStorageScope } from '../state/projectStorageRuntime'
import { prepareLessonStudioStorage, readLessonStudioStorageRecovery } from './lessonStorage'

const priorDb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
const priorRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange')
beforeAll(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
afterAll(() => {
  if (priorDb) Object.defineProperty(globalThis, 'indexedDB', priorDb)
  else Reflect.deleteProperty(globalThis, 'indexedDB')
  if (priorRange) Object.defineProperty(globalThis, 'IDBKeyRange', priorRange)
  else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
})
const identity = () => ({ ownerId: crypto.randomUUID(), blockId: crypto.randomUUID() })

test('o contrato público prepara o banco do perfil conservando o id do projeto da aula', async () => {
  const owner = identity(),
    id = lessonStudioProjectId(owner.blockId, owner.ownerId)
  const source = getProjectStorageScope('')
  await persistProject(createEmptyProject(id, 'Jogo do perfil'), {}, source)
  const ready = await prepareLessonStudioStorage(owner)
  expect(ready.namespace).toBe(lessonStudioStorageNamespace(owner.ownerId))
  expect((await loadProjectById(id, getProjectStorageScope(ready.namespace)))?.name).toBe(
    'Jogo do perfil',
  )
  expect(await prepareLessonStudioStorage(owner)).toEqual(ready)
})

test('exportação usa o formato de recuperação existente e não inclui dados de outro perfil', async () => {
  const owner = identity(),
    sibling = identity()
  const id = lessonStudioProjectId(owner.blockId, owner.ownerId),
    otherId = id + '-outra'
  const source = getProjectStorageScope(''),
    target = getProjectStorageScope(lessonStudioStorageNamespace(owner.ownerId))
  await persistProject(createEmptyProject(id, 'Edição anterior própria'), {}, source)
  await persistProject(createEmptyProject(id, 'Edição atual própria'), {}, target)
  await persistProject(createEmptyProject(otherId, 'Outra versão própria'), {}, source)
  await persistProject(
    createEmptyProject(
      lessonStudioProjectId(sibling.blockId, sibling.ownerId),
      'DADOS DO OUTRO PERFIL',
    ),
    {},
    source,
  )
  for (const [version, name] of [
    ['previous', 'Edição anterior própria'],
    ['current', 'Edição atual própria'],
  ] as const) {
    const recovery = await readLessonStudioStorageRecovery(owner, { version })
    const file = JSON.parse(recovery.text)
    expect(file).toMatchObject({
      format: 'sz-preserved-project',
      version: 1,
      projectId: id,
      namespace: version === 'previous' ? '' : target.namespace,
    })
    const records = JSON.stringify(decodeProjectJsonGraph(file.indexedDb))
    expect(records).toContain(name)
    expect(records).not.toContain('DADOS DO OUTRO PERFIL')
    expect(records).not.toContain('Outra versão própria')
    expect(recovery.filename).toEndWith('.sz-preserved-project.json')
  }
  const other = JSON.parse(
    (await readLessonStudioStorageRecovery(owner, { version: 'previous', other: true })).text,
  )
  expect(other.projectId).toBe(otherId)
  expect(JSON.stringify(decodeProjectJsonGraph(other.indexedDb))).toContain('Outra versão própria')
})

test('identidade inválida e cancelamento não preparam nem exportam outro contexto', async () => {
  await expect(
    prepareLessonStudioStorage({ ownerId: '../outro', blockId: 'aula' }),
  ).rejects.toThrow()
  await expect(
    readLessonStudioStorageRecovery(
      { ownerId: 'perfil', blockId: '../outra' },
      { version: 'previous' },
    ),
  ).rejects.toThrow()
  const owner = identity(),
    controller = new AbortController()
  const pending = readLessonStudioStorageRecovery(
    { ...owner, signal: controller.signal },
    { version: 'previous' },
  )
  controller.abort()
  await expect(pending).rejects.toThrow()
})
