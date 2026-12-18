import { afterEach, expect, test } from 'bun:test'
import { FAIXA_NA_AULA } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { COPY } from '../core/copy'
import { FAISCA_SCENE_COPY } from '../core/faiscaSceneCopy'
import { setMoldaGenerationStoreFactory } from '../state/persistence'
import { createScenePersistence } from '../state/scenePersistence'
import { nativeDatabase } from '../testing/nativeDatabase'
import {
  lessonContentChanged,
  MoldaLesson,
  type MoldaLessonHandle,
  moldaLessonViewNamespace,
} from './MoldaLesson'
import { createLessonSceneDocument, readSceneDocument, sceneToJson } from './sceneDocument'

const faixaNaAula = FAIXA_NA_AULA.liga
afterEach(() => {
  setMoldaGenerationStoreFactory(null)
  FAIXA_NA_AULA.liga = faixaNaAula
})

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

test('documento que não abre vira o recado de autoria, sem oficina, e o handle dá null', async () => {
  const handle = createRef<MoldaLessonHandle>()
  render(<MoldaLesson initialDocument={{ formatVersion: 2 }} namespace="aula" handleRef={handle} />)
  expect(screen.getByRole('alert').textContent).toBe(COPY.lesson.brokenDocument)
  expect(screen.queryByRole('region', { name: COPY.scene.title })).toBe(null)
  // Nunca a entrada crua: quem chama `sceneToJson(getDocument())` não recebe lixo.
  expect(handle.current?.getDocument()).toBe(null)
  expect(await handle.current?.flush()).toBe(null)
})

test('onChange ignora mudança só de miniatura ou de carimbo de salvamento', () => {
  const salvo = seed()
  expect(lessonContentChanged(salvo, salvo)).toBe(false)
  // A foto refeita sozinha ~700 ms depois de abrir: `{...asset, thumb, updatedAt}`.
  const soFoto = { ...salvo, thumb: 'data:image/jpeg;base64,AAAA', updatedAt: salvo.updatedAt + 9 }
  expect(lessonContentChanged(salvo, soFoto)).toBe(false)
  expect(lessonContentChanged(soFoto, { ...soFoto, updatedAt: soFoto.updatedAt + 1 })).toBe(false)
  // Conteúdo de verdade avisa: peças, nome.
  expect(lessonContentChanged(soFoto, { ...soFoto, nodes: soFoto.nodes.slice(1) })).toBe(true)
  expect(lessonContentChanged(soFoto, { ...soFoto, name: 'outra-nave' })).toBe(true)
})

test('registro ilegível no banco do bloco: recado próprio e aviso ao host para recomeçar', async () => {
  const { db } = await withDatabase()
  const initial = seed()
  await db.seed(`molda:scene:${initial.id}`, { torto: true })
  const reasons: string[] = []
  const view = render(
    <MoldaLesson
      initialDocument={initial}
      namespace="aula"
      onUnreadableDraft={(reason) => reasons.push(reason)}
    />,
  )
  try {
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(COPY.lesson.brokenDraft)
    expect(alert.getAttribute('data-molda-lesson-error')).toBe('invalid')
    expect(reasons).toEqual(['invalid'])
    // Nada foi apagado por cima do que não se lê.
    expect(await db.read(`molda:scene:${initial.id}`)).toEqual({ torto: true })
  } finally {
    view.unmount()
    db.close()
  }
})

test('readOnly mostra o initialDocument, não semeia nem grava no banco do bloco e trava o nome', async () => {
  const draftDb = await nativeDatabase({ name: 'rascunho' })
  const viewDb = await nativeDatabase({ name: 'olhar' })
  const namespaces: string[] = []
  setMoldaGenerationStoreFactory((namespace) => {
    namespaces.push(namespace)
    return namespace === 'aula' ? draftDb.store : viewDb.store
  })
  const initial = seed()
  const draft = { ...initial, name: 'rascunho-da-crianca', updatedAt: initial.updatedAt + 1 }
  await createScenePersistence(draftDb.store).save(draft, null)
  const handle = createRef<MoldaLessonHandle>()
  const changes: unknown[] = []
  const view = render(
    <MoldaLesson
      initialDocument={initial}
      namespace="aula"
      readOnly
      handleRef={handle}
      onChange={(document) => changes.push(document)}
    />,
  )
  try {
    await screen.findByRole('region', { name: COPY.scene.title })
    await settle()
    expect(namespaces).toEqual([moldaLessonViewNamespace('aula')])
    expect(handle.current?.getDocument()?.name).toBe('minha-nave')
    // Sem lápis de renomear; o nome segue no título.
    expect(screen.queryByLabelText('Renomear minha-nave')).toBe(null)
    expect(screen.getByRole('heading', { name: 'minha-nave' })).toBeTruthy()
    expect(await act(async () => handle.current?.flush())).toBe(null)
    expect(changes).toEqual([])
    // O rascunho da criança ficou intacto.
    const stored = await createScenePersistence(draftDb.store).read(initial.id)
    expect(stored.status === 'active' && stored.document.name).toBe('rascunho-da-crianca')
    expect(stored.status === 'active' && stored.summary.revision).toBe(1)
  } finally {
    view.unmount()
    draftDb.close()
    viewDb.close()
  }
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
    // Fora do readOnly o nome se renomeia (o teste do readOnly confere a trava).
    expect(screen.getByLabelText('Renomear minha-nave')).toBeTruthy()
    const stored = await createScenePersistence(db.store).read(initial.id)
    expect(stored.status).toBe('active')
    // Abrir não conta como mudança.
    expect(changes).toEqual([])
    expect(handle.current?.getDocument()?.id).toBe(initial.id)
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
    expect(handle.current?.getDocument()?.name).toBe('nave-da-crianca')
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

// A tela da faixa no bloco (`FAIXA_NA_AULA`, 17/12/2026): as duas posições do interruptor. O bloco
// só olhando (`readOnly`) segue na oficina comum nas duas.
for (const liga of [false, true]) {
  test(`Faísca no bloco com o interruptor ${liga ? 'ligado: a tela da faixa' : 'desligado: a oficina comum'}`, async () => {
    FAIXA_NA_AULA.liga = liga
    const { db } = await withDatabase()
    const envios: number[] = []
    const view = render(
      <MoldaLesson
        initialDocument={seed()}
        namespace="aula"
        maxTriangles={1}
        presentation={creatorPedagogicalPresentation('molda', 'faisca')}
        onFinish={async () => {
          envios.push(1)
          return true
        }}
      />,
    )
    try {
      await screen.findByRole('heading', { name: 'minha-nave' })
      await settle()
      expect(document.querySelector('.mld-fx') !== null).toBe(liga)
      // O contador e o aviso de teto ficam acima da oficina nas duas telas.
      expect(screen.getByText(COPY.lesson.overLimit(1))).toBeTruthy()
      // Na tela da faixa não há lápis de renomear nem Voltar; na comum o nome se renomeia.
      expect(screen.queryByLabelText('Renomear minha-nave') !== null).toBe(!liga)
      expect(screen.queryByRole('button', { name: FAISCA_SCENE_COPY.bar.back })).toBe(null)
      if (liga) {
        fireEvent.click(screen.getByRole('button', { name: FAISCA_SCENE_COPY.bar.done }))
        await screen.findByRole('dialog', { name: FAISCA_SCENE_COPY.party.title })
        expect(envios).toEqual([1])
      }
    } finally {
      view.unmount()
      db.close()
    }
  })

  test(`readOnly com o interruptor ${liga ? 'ligado' : 'desligado'}: a oficina comum`, async () => {
    FAIXA_NA_AULA.liga = liga
    const { db } = await withDatabase()
    const view = render(
      <MoldaLesson
        initialDocument={seed()}
        namespace="aula"
        readOnly
        presentation={creatorPedagogicalPresentation('molda', 'faisca')}
      />,
    )
    try {
      await screen.findByRole('region', { name: COPY.scene.title })
      await settle()
      expect(document.querySelector('.mld-fx')).toBe(null)
    } finally {
      view.unmount()
      db.close()
    }
  })
}
