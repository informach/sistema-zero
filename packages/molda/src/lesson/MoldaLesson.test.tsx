import { afterEach, expect, test } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { COPY } from '../core/copy'
import { setMoldaGenerationStoreFactory } from '../state/persistence'
import { createScenePersistence } from '../state/scenePersistence'
import { nativeDatabase } from '../testing/nativeDatabase'
import { MoldaLesson, type MoldaLessonHandle } from './MoldaLesson'
import { createLessonSceneDocument, readSceneDocument, sceneToJson } from './sceneDocument'

afterEach(() => setMoldaGenerationStoreFactory(null))

/** A oficina abre com trabalho assíncrono próprio: deixa assentar DENTRO do act. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

async function withDatabase() {
  const db = await nativeDatabase()
  const namespaces: string[] = []
  setMoldaGenerationStoreFactory((namespace) => {
    namespaces.push(namespace)
    return db.store
  })
  return { db, namespaces }
}

const seed = () =>
  createLessonSceneDocument({
    start: { kind: 'template', templateId: 'nave' },
    modelName: 'minha-nave',
    id: 'bloco-1-perfil-1',
  })

test('documento que não abre vira o recado de autoria, sem oficina', () => {
  render(<MoldaLesson initialDocument={{ formatVersion: 2 }} namespace="aula" />)
  expect(screen.getByRole('alert').textContent).toBe(COPY.lesson.brokenDocument)
  expect(screen.queryByRole('region', { name: COPY.scene.title })).toBe(null)
})

test('abre UM modelo no banco do bloco, sem saída para a galeria, e semeia o documento', async () => {
  const { db, namespaces } = await withDatabase()
  const initial = seed()
  const handle = createRef<MoldaLessonHandle>()
  const changes: unknown[] = []
  const view = render(
    <MoldaLesson
      initialDocument={JSON.stringify(sceneToJson(initial))}
      namespace="aula-bloco-1-perfil-1"
      handleRef={handle}
      onChange={(document) => changes.push(document)}
    />,
  )
  try {
    await screen.findByRole('region', { name: COPY.scene.title })
    await settle()
    expect(namespaces).toContain('aula-bloco-1-perfil-1')
    expect(screen.queryByRole('button', { name: COPY.scene.exit.open })).toBe(null)
    const stored = await createScenePersistence(db.store).read(initial.id)
    expect(stored.status).toBe('active')
    // Abrir não conta como mudança.
    expect(changes).toEqual([])
    expect(handle.current?.getDocument().id).toBe(initial.id)
    const flushed = await act(async () => handle.current?.flush())
    expect(flushed?.document.id).toBe(initial.id)
    const read = readSceneDocument(flushed?.json)
    expect(read.status).toBe('valid')
  } finally {
    view.unmount()
    db.close()
  }
})

test('o rascunho que o banco do bloco já tem vence o documento inicial', async () => {
  const { db } = await withDatabase()
  const initial = seed()
  const draft = { ...initial, name: 'nave-da-crianca', updatedAt: initial.updatedAt + 1 }
  await createScenePersistence(db.store).save(draft, null)
  const handle = createRef<MoldaLessonHandle>()
  const view = render(<MoldaLesson initialDocument={initial} namespace="aula" handleRef={handle} />)
  try {
    await screen.findByRole('region', { name: COPY.scene.title })
    await settle()
    expect(handle.current?.getDocument().name).toBe('nave-da-crianca')
  } finally {
    view.unmount()
    db.close()
  }
})

test('passar do teto de triângulos do professor avisa a criança', async () => {
  const { db } = await withDatabase()
  const view = render(<MoldaLesson initialDocument={seed()} namespace="aula" maxTriangles={1} />)
  try {
    await screen.findByRole('region', { name: COPY.scene.title })
    await settle()
    expect(screen.getByText(COPY.lesson.overLimit(1))).toBeTruthy()
  } finally {
    view.unmount()
    db.close()
  }
})
