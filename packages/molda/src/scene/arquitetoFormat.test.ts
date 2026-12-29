/**
 * O formato 5 do documento da cena (Arquiteto, 17/12/2026): o leitor 5, o gravador que só escreve 5
 * com `ARQUITETO_FORMATO.grava`, "sem o campo = igual", a recusa do 7 (o 6 é o do Visionário,
 * `visionarioFormat.test.ts`), a impressão do conteúdo, as
 * versões sem o trabalho do Arquiteto e o GLB sem mudança.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type { ArquitetoWork } from '@sistemazero/core/creations/arquiteto-work'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { MOLDA_MAX_READ_VERSION } from '../core/documentVersion'
import { createPart } from '../core/model'
import { encodeSceneGlb } from '../export/sceneGlb'
import { createScenePersistence } from '../state/scenePersistence'
import { hydrateSceneStorage, prepareSceneStorage } from '../state/sceneStorageDocument'
import { makeModel } from '../testing/fixtures'
import { readGlb } from '../testing/glbRead'
import { nativeDatabase } from '../testing/nativeDatabase'
import {
  patchSceneArquitetoWork,
  sceneFormatVersionWithoutArquiteto,
  sceneHasArquitetoFormat,
  withoutArquitetoFormat,
} from './arquitetoFormat'
import type { MoldaSceneDocument } from './document'
import { sceneToJson } from './documentJson'
import { patchSceneInventorWork } from './inventorFormat'
import { migrateLegacyModel } from './migrateLegacy'
import { readSceneDocument } from './readDocument'
import { restoreSceneVersion, saveSceneVersion } from './sceneVersions'

const arquiteto = ARQUITETO_FORMATO.grava
const inventor = INVENTOR_FORMATO.grava
const construtor = CONSTRUTOR_FORMATO.grava
afterEach(() => {
  ARQUITETO_FORMATO.grava = arquiteto
  INVENTOR_FORMATO.grava = inventor
  CONSTRUTOR_FORMATO.grava = construtor
})

function fixture(): MoldaSceneDocument {
  const model = makeModel()
  model.parts.push(
    createPart({ id: 'torre', name: 'torre', from: [-3, 0, -1], to: [-1, 4, 1], color: 2 }),
    createPart({ id: 'porta', name: 'porta', from: [-1, 0, -0.5], to: [1, 3, 0.5], color: 3 }),
  )
  return migrateLegacyModel(model).document
}

const idOf = (doc: MoldaSceneDocument, name: string) =>
  doc.nodes.find((node) => node.name === name)!.id

function work(doc: MoldaSceneDocument): ArquitetoWork {
  return {
    relacoes: [{ id: 'r1', tipo: 'encostadas', pecas: [idOf(doc, 'torre'), idOf(doc, 'porta')] }],
    previsoes: [
      { id: 'p1', texto: 'Previ A, deu B.', acertou: false, em: '2026-12-17T10:00:00.000Z' },
    ],
  }
}

const wire = (doc: MoldaSceneDocument) => JSON.parse(JSON.stringify(sceneToJson(doc)))

function arquitetado(): MoldaSceneDocument {
  const base = fixture()
  return patchSceneArquitetoWork(base, work(base))
}

describe('comandos puros do formato 5', () => {
  test('o trabalho do Arquiteto põe o documento no 5; tirar tudo volta ao 2', () => {
    const base = fixture()
    expect(base.formatVersion).toBe(2)
    const com = patchSceneArquitetoWork(base, work(base))
    expect(com.formatVersion).toBe(5)
    expect(sceneHasArquitetoFormat(com)).toBe(true)
    expect(com.arquiteto?.relacoes).toHaveLength(1)
    // Nada mudou = o mesmo documento (nenhum passo de desfazer).
    expect(patchSceneArquitetoWork(com, { relacoes: com.arquiteto?.relacoes })).toBe(com)
    const vazio = patchSceneArquitetoWork(com, { relacoes: [], previsoes: [] })
    expect(vazio.formatVersion).toBe(2)
    expect('arquiteto' in vazio).toBe(false)
  })

  test('com o trabalho do Inventor junto, tirar o do Arquiteto volta ao 4', () => {
    const base = patchSceneInventorWork(fixture(), {
      credits: [{ id: 'c1', kind: 'mim', text: 'Feito por mim.' }],
    })
    expect(base.formatVersion).toBe(4)
    const com = patchSceneArquitetoWork(base, work(base))
    expect(com.formatVersion).toBe(5)
    expect(withoutArquitetoFormat(com).formatVersion).toBe(4)
    expect(sceneFormatVersionWithoutArquiteto(com)).toBe(4)
  })

  test('as versões nunca guardam o trabalho do Arquiteto, e voltar a uma versão o mantém', () => {
    CONSTRUTOR_FORMATO.grava = true
    const com = arquitetado()
    const saved = saveSceneVersion(com, { name: 'Portão', now: 5, id: 'v1' })!
    expect(saved.formatVersion).toBe(5)
    expect('arquiteto' in saved.versions![0]!.snapshot).toBe(false)
    const back = restoreSceneVersion(saved, 'v1', { now: 6, newId: 'v2' })!
    expect(back.arquiteto).toEqual(com.arquiteto)
    expect(back.versions?.every((version) => !('arquiteto' in version.snapshot))).toBe(true)
  })
})

describe('leitor: formatVersion 5', () => {
  test('MOLDA_MAX_READ_VERSION passa do 5 (o 6 é o do Visionário)', () => {
    expect(MOLDA_MAX_READ_VERSION).toBe(6)
  })

  test('ida e volta: o 5 volta inteiro', () => {
    ARQUITETO_FORMATO.grava = true
    const source = arquitetado()
    const json = wire(source)
    expect(json.formatVersion).toBe(5)
    expect(json.arquiteto.relacoes).toHaveLength(1)
    expect(readSceneDocument(json)).toEqual({ status: 'valid', document: source })
  })

  test('o mesmo projeto passa pelos formatos 2, 3, 4 e 5 e reabre no editor comum', async () => {
    CONSTRUTOR_FORMATO.grava = INVENTOR_FORMATO.grava = ARQUITETO_FORMATO.grava = true
    const db = await nativeDatabase()
    try {
      const base = fixture()
      const saved = saveSceneVersion(base, { name: 'Primeira', now: 5, id: 'v1' })!
      const inventor = patchSceneInventorWork(saved, {
        credits: [{ id: 'c1', kind: 'mim', text: 'Feito por mim.' }],
      })
      const arquiteto = patchSceneArquitetoWork(inventor, work(inventor))
      let rev: number | null = null
      for (const doc of [base, saved, inventor, arquiteto, { ...arquiteto, name: 'Reaberto' }]) {
        const result = await createScenePersistence(db.store).save(doc, rev)
        if (result.status !== 'saved') throw Error('A cena não foi guardada')
        rev = result.revision
        const read = await createScenePersistence(db.store).read(base.id)
        if (read.status !== 'active') throw Error('A cena não reabriu')
        expect(read.document).toEqual(doc)
      }
      expect((await createScenePersistence(db.store).listSummaries()).summaries).toHaveLength(1)
    } finally {
      db.close()
    }
  })

  test('ida e volta pelo armazenamento do aparelho', async () => {
    const source = arquitetado()
    const prepared = await prepareSceneStorage(source)
    const hydrated = await hydrateSceneStorage(prepared.manifest, prepared.blobs)
    expect(hydrated).toEqual(source)
  })

  test('sem o campo = igual: um 5 sem trabalho do Arquiteto volta como 2', () => {
    const source = fixture()
    const json = wire(source)
    expect(readSceneDocument({ ...json, formatVersion: 5 })).toEqual({
      status: 'valid',
      document: source,
    })
    // Trabalho vazio ou torto também some (o saneador do núcleo nunca lança).
    expect(readSceneDocument({ ...json, formatVersion: 5, arquiteto: {} })).toEqual({
      status: 'valid',
      document: source,
    })
  })

  test('o campo só existe a partir do 5 (o leitor é estrito)', () => {
    ARQUITETO_FORMATO.grava = true
    const json = wire(arquitetado())
    for (const formatVersion of [2, 3, 4])
      expect(readSceneDocument({ ...json, formatVersion }).status).toBe('invalid')
    expect(readSceneDocument({ ...json, futuro: 1 })).toMatchObject({ status: 'invalid' })
  })

  test('o 7 é recusado sem tocar em nada', () => {
    ARQUITETO_FORMATO.grava = true
    const json = wire(arquitetado())
    const future = { ...json, formatVersion: 7 }
    expect(readSceneDocument(future)).toEqual({ status: 'unsupported', version: 7, raw: future })
  })
})

describe('gravador: 5 só no passo B', () => {
  test('passo A: o trabalho do Arquiteto sai do arquivo, que fica byte a byte como antes', () => {
    ARQUITETO_FORMATO.grava = false
    const source = arquitetado()
    const json = sceneToJson(source)
    expect(json.formatVersion).toBe(2)
    expect('arquiteto' in json).toBe(false)
    expect(JSON.stringify(json)).toBe(JSON.stringify(sceneToJson(fixture())))
  })

  test('passo B: sai 5 só quando há trabalho do Arquiteto', () => {
    ARQUITETO_FORMATO.grava = true
    expect(sceneToJson(fixture()).formatVersion).toBe(2)
    expect(sceneToJson(arquitetado()).formatVersion).toBe(5)
  })
})

describe('impressão e GLB', () => {
  test('o trabalho do Arquiteto não muda a impressão do conteúdo', async () => {
    ARQUITETO_FORMATO.grava = true
    const base = fixture()
    const before = await moldaContentFingerprint(sceneToJson(base))
    expect(before).not.toBeNull()
    expect(await moldaContentFingerprint(sceneToJson(arquitetado()))).toBe(before)
    expect(await moldaContentFingerprint({ ...wire(base), formatVersion: 7 })).toBeNull()
  })

  test('o GLB é o mesmo com e sem o trabalho do Arquiteto', () => {
    const base = fixture()
    const com = patchSceneArquitetoWork(base, work(base))
    const a = encodeSceneGlb(base, { allowLosses: true }).bytes
    const b = encodeSceneGlb(com, { allowLosses: true }).bytes
    expect(Buffer.from(b).equals(Buffer.from(a))).toBe(true)
    expect(readGlb(b).json.extras).toEqual({ molda: { sourceId: base.id, formatVersion: 2 } })
  })
})
