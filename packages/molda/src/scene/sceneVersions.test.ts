/**
 * Versões nomeadas do Construtor no Molda (17/12/2026): o leitor 2 × 3, o gravador que escolhe
 * 2 ou 3 pelo `CONSTRUTOR_FORMATO.grava`, e o guardar/voltar puros.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import {
  CONSTRUTOR_FORMATO,
  CREATION_VERSION_LIMITS,
} from '@sistemazero/core/creations/named-versions'
import { createPart } from '../core/model'
import { hydrateSceneStorage, prepareSceneStorage } from '../state/sceneStorageDocument'
import { makeModel } from '../testing/fixtures'
import type { MoldaSceneDocument } from './document'
import { sceneToJson } from './documentJson'
import { migrateLegacyModel } from './migrateLegacy'
import { readSceneDocument } from './readDocument'
import { restoreSceneVersion, saveSceneVersion, snapshotScene } from './sceneVersions'
import { sceneVersionsChars } from './versionSize'

const publicado = CONSTRUTOR_FORMATO.grava
afterEach(() => {
  CONSTRUTOR_FORMATO.grava = publicado
})

function fixture(): MoldaSceneDocument {
  const model = makeModel()
  model.parts.push(
    createPart({
      id: 'mesh',
      name: 'malha',
      shape: 'mesh',
      from: [-1, 0, -1],
      to: [1, 2, 1],
      color: 2,
    }),
  )
  return migrateLegacyModel(model).document
}

function comVersao(): MoldaSceneDocument {
  const saved = saveSceneVersion(fixture(), { name: 'Com telhado', now: 50, id: 'v1' })
  if (!saved) throw new Error('não guardou')
  return saved
}

const wire = (doc: MoldaSceneDocument) => JSON.parse(JSON.stringify(sceneToJson(doc)))

describe('leitor: formatVersion 2 e 3', () => {
  test('2 sem versões continua como sempre; 3 sem versões volta como 2', () => {
    const source = fixture()
    expect(readSceneDocument(source)).toEqual({ status: 'valid', document: source })
    const tres = readSceneDocument({ ...wire(source), formatVersion: 3 })
    expect(tres.status).toBe('valid')
    if (tres.status === 'valid') expect(tres.document.formatVersion).toBe(2)
  })

  test('`versions` só existe no 3', () => {
    CONSTRUTOR_FORMATO.grava = true
    const json = wire(comVersao())
    expect(json.formatVersion).toBe(3)
    const read = readSceneDocument({ ...json, formatVersion: 2 })
    expect(read).toMatchObject({ status: 'invalid', path: '$.versions' })
  })

  test('o 3 com versões volta inteiro, com os pixels do retrato em bytes', () => {
    CONSTRUTOR_FORMATO.grava = true
    const source = comVersao()
    const json = wire(source)
    expect(typeof json.versions[0].snapshot.images[0]?.layers[0]?.pixels).toBe(
      source.images.length ? 'string' : 'undefined',
    )
    const read = readSceneDocument(json)
    expect(read).toEqual({ status: 'valid', document: source })
    // Formato futuro continua recusado sem tocar em nada.
    expect(readSceneDocument({ ...json, formatVersion: 4 }).status).toBe('unsupported')
  })

  test('versão torta recusa o documento inteiro (o leitor é estrito)', () => {
    CONSTRUTOR_FORMATO.grava = true
    const json = wire(comVersao())
    const version = json.versions[0]
    const cases: Array<[unknown, string]> = [
      [[{ ...version, extra: 1 }], 'versions[0].extra'],
      [[{ ...version, id: 'com espaço' }], 'versions[0].id'],
      [[version, version], 'versions[1].id'],
      [[{ ...version, name: '' }], 'versions[0].name'],
      [[{ ...version, name: 'x'.repeat(61) }], 'versions[0].name'],
      [[{ ...version, createdAt: -1 }], 'versions[0].createdAt'],
      [[{ ...version, snapshot: { ...version.snapshot, thumb: 'data:image/png' } }], ''],
      [[{ ...version, snapshot: { ...version.snapshot, nodes: 'x' } }], ''],
      [
        [
          {
            ...version,
            snapshot: {
              ...version.snapshot,
              materials: [{ ...version.snapshot.materials[0], id: 1 }],
            },
          },
        ],
        '',
      ],
      [Array.from({ length: CREATION_VERSION_LIMITS.max + 1 }, () => version), 'versions'],
    ]
    for (const [versions, path] of cases) {
      const read = readSceneDocument({ ...json, versions })
      expect(read.status).toBe('invalid')
      if (path && read.status === 'invalid') expect(read.path).toBe(path)
      if (!path && read.status === 'invalid')
        expect(read.path.startsWith('versions[0].snapshot')).toBe(true)
    }
  })

  test('o retrato passa pela conferência inteira (referências entre peças e materiais)', () => {
    CONSTRUTOR_FORMATO.grava = true
    const json = wire(comVersao())
    const snapshot = json.versions[0].snapshot
    const quebrado = {
      ...json,
      versions: [{ ...json.versions[0], snapshot: { ...snapshot, materials: [] } }],
    }
    const read = readSceneDocument(quebrado)
    expect(read.status).toBe('invalid')
    if (read.status === 'invalid') expect(read.path.startsWith('versions[0].snapshot')).toBe(true)
  })
})

describe('gravador: 2 ou 3', () => {
  test('passo A: o documento com versões sai 2, sem versões', () => {
    CONSTRUTOR_FORMATO.grava = false
    const json = sceneToJson(comVersao())
    expect(json.formatVersion).toBe(2)
    expect('versions' in json).toBe(false)
  })

  test('passo B: sai 3 só quando há versões', () => {
    CONSTRUTOR_FORMATO.grava = true
    expect(sceneToJson(fixture()).formatVersion).toBe(2)
    const json = sceneToJson(comVersao())
    expect(json.formatVersion).toBe(3)
    expect(json.versions?.map((version) => version.name)).toEqual(['Com telhado'])
  })

  test('o documento sem versões sai byte a byte como antes nos dois passos', () => {
    const source = fixture()
    CONSTRUTOR_FORMATO.grava = false
    const antes = JSON.stringify(sceneToJson(source))
    CONSTRUTOR_FORMATO.grava = true
    expect(JSON.stringify(sceneToJson(source))).toBe(antes)
  })

  test('a impressão do modelo ignora as versões', async () => {
    CONSTRUTOR_FORMATO.grava = true
    const source = fixture()
    const saved = comVersao()
    expect(await moldaContentFingerprint(wire(saved))).toBe(
      await moldaContentFingerprint(wire(source)),
    )
    expect(await moldaContentFingerprint(wire(source))).not.toBeNull()
  })
})

describe('guardar e voltar', () => {
  test('guardar: retrato fundo, documento 3, nome aparado, id e datas intactos', () => {
    const source = fixture()
    const saved = saveSceneVersion(source, { name: '  Com telhado ', now: 50, id: 'v1' })
    expect(saved?.formatVersion).toBe(3)
    expect(saved?.versions?.[0]).toMatchObject({ id: 'v1', name: 'Com telhado', createdAt: 50 })
    expect(saved?.versions?.[0]?.snapshot).toEqual(snapshotScene(source))
    expect(saved?.versions?.[0]?.snapshot.nodes).not.toBe(source.nodes)
    expect(saved?.id).toBe(source.id)
    expect(saved?.updatedAt).toBe(source.updatedAt)
    expect(source.versions).toBeUndefined()
    expect(readSceneDocument(saved).status).toBe('valid')
  })

  test('nome vazio ou longo, id ruim ou repetido: null', () => {
    const source = fixture()
    expect(saveSceneVersion(source, { name: ' ', now: 1, id: 'v1' })).toBeNull()
    expect(saveSceneVersion(source, { name: 'x'.repeat(61), now: 1, id: 'v1' })).toBeNull()
    expect(saveSceneVersion(source, { name: 'A', now: 1, id: 'ruim!' })).toBeNull()
    expect(saveSceneVersion(comVersao(), { name: 'B', now: 2, id: 'v1' })).toBeNull()
  })

  test('mais de 12: sai a mais antiga', () => {
    let doc = fixture()
    for (let i = 0; i < 13; i++) {
      const next = saveSceneVersion(doc, { name: `V${i}`, now: i, id: `v${i}` })
      if (!next) throw new Error('não guardou')
      doc = next
    }
    expect(doc.versions).toHaveLength(12)
    expect(doc.versions?.[0]?.id).toBe('v1')
  })

  test('o tamanho conta os pixels como base64', () => {
    const bytes = new Uint8Array(300)
    expect(sceneVersionsChars([{ pixels: bytes }])).toBe(
      JSON.stringify([{ pixels: 'x'.repeat(400) }]).length,
    )
  })

  test('voltar guarda antes o agora e troca a cena; nome e datas ficam', () => {
    const saved = comVersao()
    const original = snapshotScene(saved)
    const editado: MoldaSceneDocument = {
      ...saved,
      name: 'casa-nova',
      updatedAt: 99,
      nodes: saved.nodes.slice(0, 1),
    }
    const restored = restoreSceneVersion(editado, 'v1', { now: 100, newId: 'v2' })
    if (!restored) throw new Error('não voltou')
    expect(restored.name).toBe('casa-nova')
    expect(restored.updatedAt).toBe(99)
    expect(restored.nodes).toEqual(original.nodes)
    expect(restored.versions?.map((version) => [version.id, version.name])).toEqual([
      ['v1', 'Com telhado'],
      ['v2', 'Antes de voltar a Com telhado'],
    ])
    expect(restored.versions?.[1]?.snapshot.nodes).toEqual(editado.nodes)
    expect(restored.formatVersion).toBe(3)
    expect(readSceneDocument(restored).status).toBe('valid')
  })

  test('versão desconhecida ou newId que já existe: null', () => {
    const saved = comVersao()
    expect(restoreSceneVersion(saved, 'zzz', { now: 1, newId: 'v2' })).toBeNull()
    expect(restoreSceneVersion(saved, 'v1', { now: 1, newId: 'v1' })).toBeNull()
  })
})

test('o armazenamento local guarda e devolve as versões (pixels do retrato no próprio registro)', async () => {
  const saved = comVersao()
  const prepared = await prepareSceneStorage(saved)
  expect(prepared.manifest.formatVersion).toBe(2)
  expect(prepared.manifest.document.formatVersion).toBe(3)
  const back = await hydrateSceneStorage(structuredClone(prepared.manifest), prepared.blobs)
  expect(back).toEqual(saved)
})
