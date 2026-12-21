/**
 * O formato 4 do documento da cena (Inventor, 17/12/2026): o leitor 4, o gravador que só escreve 4
 * com `INVENTOR_FORMATO.grava`, "sem campos = igual", a recusa do 6 (o 5 é do Arquiteto), a impressão do conteúdo e o
 * GLB com `extras.szSemContato`.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type { InventorWork } from '@sistemazero/core/creations/inventor-work'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import { CONSTRUTOR_FORMATO, INVENTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createPart } from '../core/model'
import { encodeSceneGlb } from '../export/sceneGlb'
import { prepareSceneGlbHierarchy } from '../export/sceneGlbHierarchy'
import { hydrateSceneStorage, prepareSceneStorage } from '../state/sceneStorageDocument'
import { makeModel } from '../testing/fixtures'
import { readGlb } from '../testing/glbRead'
import { groupSceneNodes } from './commands'
import type { MoldaSceneDocument } from './document'
import { sceneToJson } from './documentJson'
import {
  patchSceneInventorWork,
  sceneFormatVersionFor,
  sceneNoContactIds,
  setSceneNodesNoContact,
  withoutInventorFormat,
} from './inventorFormat'
import { migrateLegacyModel } from './migrateLegacy'
import { readSceneDocument } from './readDocument'
import { saveSceneVersion } from './sceneVersions'

const inventor = INVENTOR_FORMATO.grava
const construtor = CONSTRUTOR_FORMATO.grava
afterEach(() => {
  INVENTOR_FORMATO.grava = inventor
  CONSTRUTOR_FORMATO.grava = construtor
})

const FP = `v1:${'a'.repeat(64)}`

function fixture(): MoldaSceneDocument {
  const model = makeModel()
  model.parts.push(
    createPart({ id: 'corpo', name: 'corpo', from: [-2, 0, -1], to: [2, 2, 1], color: 2 }),
    createPart({ id: 'helice', name: 'hélice', from: [3, 2, -1], to: [5, 2.5, 1], color: 3 }),
  )
  return migrateLegacyModel(model).document
}

const work: InventorWork = {
  plan: [
    {
      id: 'p1',
      name: 'Corpo e cúpula',
      state: 'feito',
      dependsOn: null,
      check: 'Do tamanho do esboço',
      estimate: 1,
      took: 1,
    },
    {
      id: 'p2',
      name: 'Hélices girando',
      state: 'fazer',
      dependsOn: 'p1',
      check: 'Giram sem bater',
      estimate: 2,
      took: null,
    },
  ],
  testLog: [
    {
      id: 't1',
      text: 'Acho que as hélices passam da mesa.',
      status: 'aberta',
      seen: '',
      checkId: 'tamanho',
      at: 10,
    },
  ],
  credits: [{ id: 'c1', kind: 'mim', text: 'Peças feitas por mim.' }],
  checks: { tamanho: FP },
}

const idOf = (doc: MoldaSceneDocument, name: string) =>
  doc.nodes.find((node) => node.name === name)!.id

const wire = (doc: MoldaSceneDocument) => JSON.parse(JSON.stringify(sceneToJson(doc)))

function inventado(): MoldaSceneDocument {
  const base = fixture()
  return setSceneNodesNoContact(patchSceneInventorWork(base, work), [idOf(base, 'hélice')], true)
}

describe('comandos puros do formato 4', () => {
  test('o trabalho do Inventor e a marca põem o documento no 4; tirar tudo volta ao 2', () => {
    const base = fixture()
    expect(base.formatVersion).toBe(2)
    const comTrabalho = patchSceneInventorWork(base, { credits: work.credits })
    expect(comTrabalho.formatVersion).toBe(4)
    expect(patchSceneInventorWork(comTrabalho, { credits: [] }).formatVersion).toBe(2)
    const marcado = setSceneNodesNoContact(base, [idOf(base, 'hélice')], true)
    expect(marcado.formatVersion).toBe(4)
    expect(sceneNoContactIds(marcado)).toEqual([idOf(base, 'hélice')])
    // Nada mudou = o mesmo documento (nenhum passo de desfazer).
    expect(setSceneNodesNoContact(marcado, [idOf(base, 'hélice')], true)).toBe(marcado)
    const desmarcado = setSceneNodesNoContact(marcado, [idOf(base, 'hélice')], false)
    expect(desmarcado.formatVersion).toBe(2)
    expect('noContact' in desmarcado.nodes.find((node) => node.name === 'hélice')!).toBe(false)
  })

  test('marcar um grupo marca as peças de dentro', () => {
    const base = fixture()
    const grouped = groupSceneNodes(base, [idOf(base, 'corpo'), idOf(base, 'hélice')], {
      name: 'Drone',
      nextId: () => 'grupo',
    })
    const marcado = setSceneNodesNoContact(grouped, ['grupo'], true)
    expect(sceneNoContactIds(marcado).sort()).toEqual(
      [idOf(base, 'corpo'), idOf(base, 'hélice')].sort(),
    )
  })

  test('o saneador do núcleo limpa o que não serve (sem lançar)', () => {
    const next = patchSceneInventorWork(fixture(), {
      credits: [
        { id: 'c1', kind: 'mim', text: '  ' },
        { id: 'c2', kind: 'ajuda', text: 'A Bia ajudou.' },
      ],
    })
    expect(next.credits).toEqual([{ id: 'c2', kind: 'ajuda', text: 'A Bia ajudou.' }])
  })

  test('sceneFormatVersionFor também olha a marca nos retratos das versões', () => {
    CONSTRUTOR_FORMATO.grava = true
    const marcado = inventado()
    const saved = saveSceneVersion(marcado, { name: 'Com hélices', now: 5, id: 'v1' })!
    const limpo = setSceneNodesNoContact(
      patchSceneInventorWork(saved, { plan: [], testLog: [], credits: [], checks: {} }),
      [idOf(saved, 'hélice')],
      false,
    )
    expect(limpo.nodes.some((node) => node.noContact)).toBe(false)
    expect(sceneFormatVersionFor(limpo)).toBe(4)
  })
})

describe('leitor: formatVersion 4', () => {
  test('ida e volta: o 4 volta inteiro, com a marca e os quatro campos', () => {
    INVENTOR_FORMATO.grava = true
    const source = inventado()
    const json = wire(source)
    expect(json.formatVersion).toBe(4)
    expect(json.plan).toHaveLength(2)
    expect(json.nodes.find((node: { name: string }) => node.name === 'hélice').noContact).toBe(true)
    expect(readSceneDocument(json)).toEqual({ status: 'valid', document: source })
  })

  test('ida e volta pelo armazenamento do aparelho', async () => {
    const source = inventado()
    const prepared = await prepareSceneStorage(source)
    const hydrated = await hydrateSceneStorage(prepared.manifest, prepared.blobs)
    expect(hydrated).toEqual(source)
  })

  test('sem campos = igual: um 4 sem trabalho do Inventor volta como 2', () => {
    const source = fixture()
    const json = wire(source)
    const read = readSceneDocument({ ...json, formatVersion: 4 })
    expect(read).toEqual({ status: 'valid', document: source })
  })

  test('os campos e a marca só existem no 4 (o leitor é estrito)', () => {
    INVENTOR_FORMATO.grava = true
    const json = wire(inventado())
    for (const formatVersion of [2, 3]) {
      expect(readSceneDocument({ ...json, formatVersion }).status).toBe('invalid')
      const nodes = json.nodes
      expect(
        readSceneDocument({
          ...json,
          formatVersion,
          plan: undefined,
          testLog: undefined,
          credits: undefined,
          checks: undefined,
          nodes,
        }),
      ).toMatchObject({ status: 'invalid' })
    }
    // A marca é só `true`; campo novo desconhecido continua recusado.
    const torto = {
      ...json,
      nodes: json.nodes.map((node: Record<string, unknown>) =>
        node.noContact ? { ...node, noContact: false } : node,
      ),
    }
    expect(readSceneDocument(torto)).toMatchObject({ status: 'invalid' })
    expect(readSceneDocument({ ...json, futuro: 1 })).toMatchObject({ status: 'invalid' })
  })

  test('o 7 é recusado sem tocar em nada (o 5 é o do Arquiteto, o 6 o do Visionário)', () => {
    INVENTOR_FORMATO.grava = true
    const json = wire(inventado())
    const future = { ...json, formatVersion: 7 }
    expect(readSceneDocument(future)).toEqual({ status: 'unsupported', version: 7, raw: future })
  })
})

describe('gravador: 4 só no passo B', () => {
  test('passo A: o trabalho do Inventor sai do arquivo, que fica byte a byte como antes', () => {
    INVENTOR_FORMATO.grava = false
    const source = inventado()
    const json = sceneToJson(source)
    expect(json.formatVersion).toBe(2)
    for (const key of ['plan', 'testLog', 'credits', 'checks']) expect(key in json).toBe(false)
    expect(json.nodes.some((node) => 'noContact' in node)).toBe(false)
    expect(JSON.stringify(json)).toBe(JSON.stringify(sceneToJson(withoutInventorFormat(source))))
  })

  test('passo B: sai 4 só quando há trabalho do Inventor', () => {
    INVENTOR_FORMATO.grava = true
    expect(sceneToJson(fixture()).formatVersion).toBe(2)
    expect(sceneToJson(inventado()).formatVersion).toBe(4)
  })
})

describe('a impressão do conteúdo', () => {
  test('o trabalho do Inventor não muda a impressão; a marca muda', async () => {
    INVENTOR_FORMATO.grava = true
    const base = fixture()
    const before = await moldaContentFingerprint(sceneToJson(base))
    const comTrabalho = patchSceneInventorWork(base, work)
    expect(await moldaContentFingerprint(sceneToJson(comTrabalho))).toBe(before)
    const marcado = setSceneNodesNoContact(base, [idOf(base, 'hélice')], true)
    const after = await moldaContentFingerprint(sceneToJson(marcado))
    expect(after).not.toBeNull()
    expect(after).not.toBe(before)
  })
})

describe('GLB: extras.szSemContato', () => {
  test('o nó que desenha a peça marcada leva a marca; o GLTFLoader a copia para userData', async () => {
    const source = inventado()
    const { bytes } = encodeSceneGlb(source, { allowLosses: true })
    const { json } = readGlb(bytes)
    const nodes = json.nodes as Array<{
      name: string
      mesh?: number
      extras: { molda: { sourceId: string }; szSemContato?: true }
    }>
    const helice = nodes.filter((node) => node.extras.molda.sourceId === idOf(source, 'hélice'))
    expect(helice.filter((node) => node.mesh !== undefined)).toHaveLength(1)
    expect(helice.find((node) => node.mesh !== undefined)?.extras.szSemContato).toBe(true)
    const corpo = nodes.find(
      (node) => node.extras.molda.sourceId === idOf(source, 'corpo') && node.mesh !== undefined,
    )
    expect(corpo && 'szSemContato' in corpo.extras).toBe(false)

    const prepared = prepareSceneGlbHierarchy(source)
    const gltf = await new GLTFLoader().parseAsync(
      JSON.stringify({
        asset: { version: '2.0' },
        scene: 0,
        scenes: [{ nodes: prepared.roots }],
        nodes: prepared.nodes,
      }),
      '',
    )
    const marked: string[] = []
    gltf.scene.traverse((object) => {
      if (object.userData.szSemContato === true) marked.push(object.name)
    })
    expect(marked).toEqual(['hélice'])
  })

  test('o reflexo de um espelho da peça marcada também leva a marca', () => {
    const source = inventado()
    const helice = idOf(source, 'hélice')
    const mirrored: MoldaSceneDocument = {
      ...source,
      mirrors: [{ id: 'outra', name: 'outra hélice', sourceId: helice, axis: 'x', offset: 0 }],
    }
    const prepared = prepareSceneGlbHierarchy(mirrored)
    const drawn = prepared.nodes.filter(
      (node) => node.extras.molda.sourceId === helice && node.extras.molda.role === 'node',
    )
    expect(drawn).toHaveLength(2)
    expect(drawn.every((node) => node.extras.szSemContato === true)).toBe(true)
  })

  test('sem a marca o GLB não muda', () => {
    const source = fixture()
    const prepared = prepareSceneGlbHierarchy(source)
    expect(prepared.nodes.some((node) => 'szSemContato' in node.extras)).toBe(false)
  })
})
