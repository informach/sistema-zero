import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import {
  faiscaPintaSketchId,
  faiscaSketchSprite,
  type PensaFaiscaStory,
} from '@sistemazero/core/pensa/faisca'
import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb'
import { buildCenaScene } from '../official-extensions/cena-viva/codec'
import {
  cenaStageFromPensaStory,
  cenaVivaIRFromPensaStory,
} from '../official-extensions/cena-viva/pensaStory'
import { loadProjectById, persistProject } from '../state/persistence'
import { advanceLocalRevision } from '../state/projectStorageRevision'
import { getProjectStorageScope } from '../state/projectStorageRuntime'
import { openCenaProjectFromPensaStory, pensaIdeaProjectsExisting } from './pensaCenaProject'
import { buildProjectFromIR } from './projectFromIR'

const originals = ['indexedDB', 'IDBKeyRange'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
)
beforeAll(() => {
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true })
  Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true })
})
afterAll(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete (globalThis as Record<string, unknown>)[name]
  }
})

const story: PensaFaiscaStory = {
  titulo: '  O sapo na lagoa  ',
  quem: 'sapo',
  onde: 'lagoa',
  passos: [
    { lugar: 'primeiro', acao: 'pular', figura: null },
    { lugar: 'depois', acao: null, figura: null },
    { lugar: 'final', acao: null, figura: null },
  ],
}
const boardId = '0a1b2c3d-4e5f-4071-8899-aabbccddeeff'

test('Fazer no Estúdio cria o projeto da ideia no perfil e, da segunda vez, abre o mesmo', async () => {
  const namespace = `pensa-cena-${crypto.randomUUID()}`
  const first = await openCenaProjectFromPensaStory(story, { boardId, namespace })
  expect(first).toEqual({ id: 'ideia-0a1b2c3d4e5f40718899aabbccddeeff', created: true })
  const saved = await loadProjectById(first.id, getProjectStorageScope(namespace))
  expect(saved?.name).toBe('O sapo na lagoa')
  expect(
    ((saved?.installedExtensions ?? []) as Array<{ id: string }>).map((extension) => extension.id),
  ).toEqual(['cena-viva'])
  expect((saved?.blocksState as { szCenaViva?: { inicio?: string } })?.szCenaViva?.inicio).toBe(
    'pronta:lagoa',
  )

  // A segunda vez não regrava: mudar o quadro depois não apaga os blocos da criança.
  const again = await openCenaProjectFromPensaStory(
    { ...story, onde: 'noite' },
    { boardId, namespace },
  )
  expect(again).toEqual({ id: first.id, created: false })
  const reopened = await loadProjectById(first.id, getProjectStorageScope(namespace))
  expect((reopened?.blocksState as { szCenaViva?: { inicio?: string } })?.szCenaViva?.inicio).toBe(
    'pronta:lagoa',
  )

  const sameTitle = await openCenaProjectFromPensaStory(story, {
    boardId: '11111111-2222-4333-8444-555555555555',
    namespace,
  })
  expect(sameTitle.created).toBe(true)
  expect(sameTitle.id).not.toBe(first.id)
  expect((await loadProjectById(sameTitle.id, getProjectStorageScope(namespace)))?.name).toBe(
    saved?.name ?? '',
  )

  // Outro perfil, outro armazenamento.
  const other = await openCenaProjectFromPensaStory(story, {
    boardId,
    namespace: `${namespace}-outro`,
  })
  expect(other.created).toBe(true)
})

test('pedido cancelado não grava nada', async () => {
  const controller = new AbortController()
  controller.abort()
  await expect(
    openCenaProjectFromPensaStory(story, {
      boardId,
      namespace: `pensa-cena-${crypto.randomUUID()}`,
      signal: controller.signal,
    }),
  ).rejects.toThrow()
})

test('reabrir a ideia preserva o roteiro gravado e o palco alterado no Estúdio', async () => {
  const namespace = crypto.randomUUID()
  const scope = getProjectStorageScope(namespace)
  const { id } = await openCenaProjectFromPensaStory(story, { boardId, namespace })
  const editedStory = { ...story, onde: 'noite' }
  const ir = cenaVivaIRFromPensaStory(editedStory, '2d')
  ir.behavior.start = [
    buildCenaScene(
      [
        {
          quando: 'comecar',
          quem: 'pronta:sapo',
          com: [],
          body: [{ type: 'cv:command', method: 'pular', args: [] }],
        },
      ],
      cenaStageFromPensaStory(editedStory, '2d'),
    ),
  ]
  const original = await loadProjectById(id, scope)
  const edited = advanceLocalRevision(original, { ...buildProjectFromIR('Jogo do sapo', ir), id })
  await persistProject(edited, {}, scope)

  const reopened = await openCenaProjectFromPensaStory(
    { ...story, quem: 'cachorro', onde: 'floresta' },
    { boardId, namespace },
  )
  expect(reopened).toEqual({ id, created: false })
  const saved = await loadProjectById(id, scope)
  expect(saved?.name).toBe('Jogo do sapo')
  expect(saved?.blocksState).toEqual(edited.blocksState)
  expect(saved?.files).toEqual(edited.files)
  expect(edited.files['script.js']).toContain('eu.pular()')
  expect(edited.files['script.js']).toContain('pronta:noite')
})

test('em outro aparelho uma ideia guardada na conta não ganha um projeto local vazio', async () => {
  const namespace = crypto.randomUUID()
  const scope = getProjectStorageScope(namespace)
  const id = 'ideia-0a1b2c3d4e5f40718899aabbccddeeff'
  const options = { namespace, boardId }
  const unavailable = async () => {
    throw new Error('offline')
  }
  await expect(
    openCenaProjectFromPensaStory(story, { ...options, existsInCloud: unavailable }),
  ).rejects.toThrow('offline')
  expect(await loadProjectById(id, scope)).toBeNull()
  expect(
    await openCenaProjectFromPensaStory(story, {
      ...options,
      existsInCloud: async (key) => key === id,
    }),
  ).toEqual({ id, created: false })
  expect(await loadProjectById(id, scope)).toBeNull()
  expect(
    (await openCenaProjectFromPensaStory(story, { ...options, existsInCloud: async () => false }))
      .created,
  ).toBe(true)
  expect(
    (await openCenaProjectFromPensaStory(story, { ...options, existsInCloud: unavailable }))
      .created,
  ).toBe(false)
})

test('o selo "No Estúdio": só os quadros com o projeto da ideia neste perfil', async () => {
  const namespace = `pensa-cena-${crypto.randomUUID()}`
  const outro = '11111111-2222-4333-8444-555555555555'
  expect(await pensaIdeaProjectsExisting([boardId, outro], { namespace })).toEqual([])
  await openCenaProjectFromPensaStory(story, { boardId, namespace })
  expect(await pensaIdeaProjectsExisting([boardId, outro, 'nao-e-quadro'], { namespace })).toEqual([
    boardId,
  ])
  expect(
    await pensaIdeaProjectsExisting([boardId], { namespace: `${namespace}-outro-perfil` }),
  ).toEqual([])
})

test('se outra aba guardar a ideia durante a consulta, a abertura preserva o projeto dela', async () => {
  const namespace = crypto.randomUUID()
  const result = await openCenaProjectFromPensaStory(story, {
    boardId,
    namespace,
    existsInCloud: async () => {
      await openCenaProjectFromPensaStory({ ...story, titulo: 'Outra aba' }, { boardId, namespace })
      return false
    },
  })
  expect(result.created).toBe(false)
  expect((await loadProjectById(result.id, getProjectStorageScope(namespace)))?.name).toBe(
    'Outra aba',
  )
})

test('a galeria e a abertura remota não leem documentos ausentes neste aparelho', async () => {
  const namespace = crypto.randomUUID()
  const read = spyOn(IDBObjectStore.prototype, 'get')
  const keys = spyOn(IDBObjectStore.prototype, 'getAllKeys')
  try {
    expect(await pensaIdeaProjectsExisting([boardId, crypto.randomUUID()], { namespace })).toEqual(
      [],
    )
    expect(keys).toHaveBeenCalledTimes(1)
    const opened = await openCenaProjectFromPensaStory(story, {
      boardId,
      namespace,
      existsInCloud: async () => true,
    })
    expect(opened.created).toBe(false)
    expect(read).not.toHaveBeenCalled()
  } finally {
    read.mockRestore()
    keys.mockRestore()
  }
})

test('a ideia guarda os desenhos de Quem e Onde como imagens e não os substitui ao reabrir', async () => {
  const namespace = `pensa-cena-${crypto.randomUUID()}`
  const image = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='
  const first = await openCenaProjectFromPensaStory(
    { ...story, quem: null, onde: null, imagens: { quem: image, onde: image } },
    { boardId, namespace },
  )
  expect((await openCenaProjectFromPensaStory(story, { boardId, namespace })).created).toBe(false)
  const saved = await loadProjectById(first.id, getProjectStorageScope(namespace))
  expect(saved?.assets).toMatchObject([
    { kind: 'image', name: 'meu-desenho', dataUrl: image },
    { kind: 'image', name: 'meu-cenario', background: true, dataUrl: image },
  ])
  expect(saved?.blocksState).toMatchObject({
    szCenaViva: { escolhido: 'meu-desenho', inicio: 'meu-cenario' },
  })
  expect(JSON.stringify(saved?.blocksState)).not.toContain('base64')
})

test('o traço de Quem entra no palco como sprite de um quadro e fica salvo ao reabrir', async () => {
  const namespace = crypto.randomUUID()
  const tracosQuem = [
    [
      { x: 20, y: 30 },
      { x: 50, y: 75 },
    ],
    [{ x: 40, y: 15 }],
  ]
  const first = await openCenaProjectFromPensaStory(
    { ...story, quem: null, tracosQuem },
    { boardId, namespace },
  )
  const reopened = await openCenaProjectFromPensaStory(story, { boardId, namespace })
  expect(reopened).toEqual({ id: first.id, created: false })

  const saved = await loadProjectById(first.id, getProjectStorageScope(namespace))
  const dataUrl = faiscaSketchSprite(tracosQuem)
  expect(saved?.assets).toMatchObject([
    {
      kind: 'image',
      name: 'meu-desenho',
      dataUrl,
      sprite: { frameW: 256, frameH: 256, animations: [{ from: 0, to: 0 }] },
    },
  ])
  expect(saved?.blocksState).toMatchObject({
    szCenaViva: { escolhido: 'meu-desenho', casas: [{ quem: 'meu-desenho' }] },
  })
  expect(atob(dataUrl.split(',')[1]!)).not.toContain('<rect')
})

test('só o primeiro jogo da ideia vincula o personagem com suas poses, sem mudar o fundo', async () => {
  const namespace = crypto.randomUUID()
  const image = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='
  const idea = { ...story, personagemPintaId: 'nuvem', imagens: { quem: image, onde: image } }
  let imports = 0
  const options = {
    namespace,
    boardId,
    loadActor: async () => {
      imports++
      return {
        id: 'nuvem',
        name: 'uma-nuvem',
        dataUrl: image,
        width: 32,
        height: 16,
        sprite: {
          frameW: 16,
          frameH: 16,
          animations: [{ name: 'parado', from: 0, to: 1, fps: 6, loop: true }],
        },
        libRevision: 3,
      }
    },
  }
  const { id } = await openCenaProjectFromPensaStory(idea, options)
  const read = () => loadProjectById(id, getProjectStorageScope(namespace))
  expect((await read())?.assets).toMatchObject([
    {
      name: 'meu-desenho',
      libId: 'personal:nuvem',
      libOrigin: 'pinta',
      libRevision: 3,
      sprite: { frameW: 16 },
    },
    { name: 'meu-cenario', source: 'upload', background: true },
  ])
  await openCenaProjectFromPensaStory(idea, options)
  expect(imports).toBe(1)
  const other = crypto.randomUUID()
  await openCenaProjectFromPensaStory(idea, {
    ...options,
    namespace: other,
    loadActor: async () => {
      throw Error('offline')
    },
  })
  const offline = await loadProjectById(id, getProjectStorageScope(other))
  expect(offline?.assets).toMatchObject([
    { name: 'meu-desenho', source: 'upload', dataUrl: image },
    { name: 'meu-cenario', source: 'upload', background: true },
  ])
})

test('Caprichar leva a arte confirmada no plano para um sprite independente no jogo', async () => {
  const namespace = crypto.randomUUID()
  const image = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='
  let imports = 0
  const { id } = await openCenaProjectFromPensaStory(
    {
      ...story,
      personagemPintaId: faiscaPintaSketchId(boardId, '12ab34cd56'),
      imagens: { quem: image },
    },
    {
      namespace,
      boardId,
      loadActor: async () => {
        imports++
        return null
      },
    },
  )
  const saved = await loadProjectById(id, getProjectStorageScope(namespace))
  expect(saved?.assets[0]).toMatchObject({ name: 'meu-desenho', source: 'upload', dataUrl: image })
  expect(saved?.assets[0]?.libId).toBeUndefined()
  expect(imports).toBe(0)
})
