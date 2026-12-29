/**
 * O formato 6 do documento da cena (Visionário, 18/12/2026): o leitor 6, o gravador que só escreve
 * 6 com `VISIONARIO_FORMATO.grava`, "sem o campo = igual", a recusa do 7, a impressão do conteúdo,
 * as versões sem o trabalho do Visionário e o GLB sem mudança.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type { ArquitetoWork } from '@sistemazero/core/creations/arquiteto-work'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import type { VisionarioWork } from '@sistemazero/core/creations/visionario-work'
import { MOLDA_MAX_READ_VERSION } from '../core/documentVersion'
import { createPart } from '../core/model'
import { encodeSceneGlb } from '../export/sceneGlb'
import { createScenePersistence } from '../state/scenePersistence'
import { hydrateSceneStorage, prepareSceneStorage } from '../state/sceneStorageDocument'
import { makeModel } from '../testing/fixtures'
import { readGlb } from '../testing/glbRead'
import { nativeDatabase } from '../testing/nativeDatabase'
import { patchSceneArquitetoWork, sceneFormatVersionWithoutArquiteto } from './arquitetoFormat'
import type { MoldaSceneDocument } from './document'
import { sceneToJson } from './documentJson'
import { migrateLegacyModel } from './migrateLegacy'
import { readSceneDocument } from './readDocument'
import { restoreSceneVersion, saveSceneVersion } from './sceneVersions'
import {
  patchSceneVisionarioWork,
  sceneHasVisionarioFormat,
  withoutVisionarioFormat,
} from './visionarioFormat'

const antes = {
  visionario: VISIONARIO_FORMATO.grava,
  arquiteto: ARQUITETO_FORMATO.grava,
  inventor: INVENTOR_FORMATO.grava,
  construtor: CONSTRUTOR_FORMATO.grava,
}
afterEach(() => {
  VISIONARIO_FORMATO.grava = antes.visionario
  ARQUITETO_FORMATO.grava = antes.arquiteto
  INVENTOR_FORMATO.grava = antes.inventor
  CONSTRUTOR_FORMATO.grava = antes.construtor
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

function work(doc: MoldaSceneDocument): VisionarioWork {
  return {
    proposta: {
      objetivo: 'Uma torre que a turma reconhece de longe',
      publico: 'A turma do 6º ano',
      criterios: [{ id: 'c1', nome: 'A porta cabe a Guardiã', origem: 'parte' }],
      primeira: [{ id: 'i1', texto: 'Torre e porta' }],
      fora: [],
    },
    escala: 0.8,
    cotas: [{ id: 'k1', peca: idOf(doc, 'porta'), eixo: 'y' }],
    fase: 'prototipo',
  }
}

const arquitetoWork = (doc: MoldaSceneDocument): ArquitetoWork => ({
  relacoes: [{ id: 'r1', tipo: 'encostadas', pecas: [idOf(doc, 'torre'), idOf(doc, 'porta')] }],
})

const wire = (doc: MoldaSceneDocument) => JSON.parse(JSON.stringify(sceneToJson(doc)))

function visionado(): MoldaSceneDocument {
  const base = fixture()
  return patchSceneVisionarioWork(base, work(base))
}

describe('comandos puros do formato 6', () => {
  test('o trabalho do Visionário põe o documento no 6; tirar tudo volta ao 2', () => {
    const base = fixture()
    expect(base.formatVersion).toBe(2)
    const com = patchSceneVisionarioWork(base, work(base))
    expect(com.formatVersion).toBe(6)
    expect(sceneHasVisionarioFormat(com)).toBe(true)
    expect(com.visionario?.escala).toBe(0.8)
    // Nada mudou = o MESMO documento (nenhum passo de desfazer).
    expect(patchSceneVisionarioWork(com, { escala: 0.8 })).toBe(com)
    expect(patchSceneVisionarioWork(com, {})).toBe(com)
    // A parte nova troca só ela; o que não serve sai pelo saneador.
    const outra = patchSceneVisionarioWork(com, { escala: 0.5 })
    expect(outra.visionario?.escala).toBe(0.5)
    expect(outra.visionario?.proposta).toEqual(com.visionario?.proposta)
    const torta = patchSceneVisionarioWork(com, { escala: 2 as never })
    expect('escala' in (torta.visionario ?? {})).toBe(false)
    const vazio = patchSceneVisionarioWork(com, {
      proposta: undefined,
      escala: undefined,
      cotas: undefined,
      fase: undefined,
    })
    expect('visionario' in vazio).toBe(false)
    expect(vazio.formatVersion).toBe(2)
    expect(withoutVisionarioFormat(base)).toBe(base)
  })

  test('com o trabalho do Arquiteto junto, tirar o do Visionário volta ao 5', () => {
    const base = patchSceneArquitetoWork(fixture(), arquitetoWork(fixture()))
    expect(base.formatVersion).toBe(5)
    const com = patchSceneVisionarioWork(base, work(base))
    expect(com.formatVersion).toBe(6)
    expect(com.arquiteto).toEqual(base.arquiteto)
    expect(withoutVisionarioFormat(com).formatVersion).toBe(5)
  })

  test('as versões nunca guardam o trabalho do Visionário, e voltar a uma versão o mantém', () => {
    CONSTRUTOR_FORMATO.grava = true
    const com = visionado()
    const saved = saveSceneVersion(com, { name: 'Protótipo', now: 5, id: 'v1' })!
    expect(saved.formatVersion).toBe(6)
    expect('visionario' in saved.versions![0]!.snapshot).toBe(false)
    const depois = patchSceneVisionarioWork(saved, { fase: 'arte' })
    const back = restoreSceneVersion(depois, 'v1', { now: 6, newId: 'v2' })!
    expect(back.visionario).toEqual(depois.visionario)
    expect(back.versions?.every((version) => !('visionario' in version.snapshot))).toBe(true)
  })
})

describe('leitor: formatVersion 6', () => {
  test('MOLDA_MAX_READ_VERSION é 6', () => {
    expect(MOLDA_MAX_READ_VERSION).toBe(6)
  })

  test('ida e volta: o 6 volta inteiro, com o trabalho do Arquiteto ao lado', () => {
    VISIONARIO_FORMATO.grava = ARQUITETO_FORMATO.grava = true
    const source = visionado()
    const json = wire(source)
    expect(json.formatVersion).toBe(6)
    expect(json.visionario.escala).toBe(0.8)
    expect(readSceneDocument(json)).toEqual({ status: 'valid', document: source })
    const ambos = patchSceneArquitetoWork(source, arquitetoWork(source))
    expect(ambos.formatVersion).toBe(6)
    expect(readSceneDocument(wire(ambos))).toEqual({ status: 'valid', document: ambos })
  })

  test('ida e volta pelo armazenamento do aparelho e pela persistência', async () => {
    const source = visionado()
    const prepared = await prepareSceneStorage(source)
    expect(await hydrateSceneStorage(prepared.manifest, prepared.blobs)).toEqual(source)
    const db = await nativeDatabase()
    try {
      const result = await createScenePersistence(db.store).save(source, null)
      expect(result.status).toBe('saved')
      const read = await createScenePersistence(db.store).read(source.id)
      expect(read.status === 'active' ? read.document : null).toEqual(source)
    } finally {
      db.close()
    }
  })

  test('sem o campo = igual: um 6 sem trabalho do Visionário volta como 2', () => {
    const source = fixture()
    const json = wire(source)
    expect(readSceneDocument({ ...json, formatVersion: 6 })).toEqual({
      status: 'valid',
      document: source,
    })
    for (const visionario of [{}, { escala: 3 }, { proposta: { objetivo: '  ' } }])
      expect(readSceneDocument({ ...json, formatVersion: 6, visionario })).toEqual({
        status: 'valid',
        document: source,
      })
  })

  test('o campo só existe no 6 (o leitor é estrito)', () => {
    VISIONARIO_FORMATO.grava = true
    const json = wire(visionado())
    for (const formatVersion of [2, 3, 4, 5])
      expect(readSceneDocument({ ...json, formatVersion }).status).toBe('invalid')
    expect(readSceneDocument({ ...json, futuro: 1 })).toMatchObject({ status: 'invalid' })
  })

  test('o 7 é recusado sem tocar em nada', () => {
    VISIONARIO_FORMATO.grava = true
    const json = wire(visionado())
    const future = { ...json, formatVersion: 7 }
    expect(readSceneDocument(future)).toEqual({ status: 'unsupported', version: 7, raw: future })
  })
})

describe('gravador: 6 só no passo B', () => {
  test('passo A: o trabalho do Visionário sai do arquivo, que fica byte a byte como antes', () => {
    VISIONARIO_FORMATO.grava = false
    ARQUITETO_FORMATO.grava = true
    const source = visionado()
    const json = sceneToJson(source)
    expect(json.formatVersion).toBe(2)
    expect('visionario' in json).toBe(false)
    expect(JSON.stringify(json)).toBe(JSON.stringify(sceneToJson(fixture())))
    // Com o trabalho do Arquiteto junto, o arquivo sai no 5 (o do Arquiteto), sem o Visionário.
    const ambos = patchSceneArquitetoWork(source, arquitetoWork(source))
    const comArquiteto = sceneToJson(ambos)
    expect(comArquiteto.formatVersion).toBe(5)
    expect('visionario' in comArquiteto).toBe(false)
    expect(comArquiteto.arquiteto).toEqual(ambos.arquiteto)
  })

  test('passo B: sai 6 só quando há trabalho do Visionário', () => {
    VISIONARIO_FORMATO.grava = true
    expect(sceneToJson(fixture()).formatVersion).toBe(2)
    expect(sceneToJson(visionado()).formatVersion).toBe(6)
    // Sem o gravador do Arquiteto, o 6 sai sem o `arquiteto` (e continua legível).
    ARQUITETO_FORMATO.grava = false
    const source = visionado()
    const ambos = patchSceneArquitetoWork(source, arquitetoWork(source))
    const json = JSON.parse(JSON.stringify(sceneToJson(ambos)))
    expect(json.formatVersion).toBe(6)
    expect('arquiteto' in json).toBe(false)
    expect(readSceneDocument(json)).toEqual({ status: 'valid', document: source })
  })
})

describe('impressão e GLB', () => {
  test('o trabalho do Visionário não muda a impressão do conteúdo', async () => {
    VISIONARIO_FORMATO.grava = true
    const base = fixture()
    const before = await moldaContentFingerprint(sceneToJson(base))
    expect(before).not.toBeNull()
    expect(await moldaContentFingerprint(sceneToJson(visionado()))).toBe(before)
    expect(await moldaContentFingerprint({ ...wire(base), formatVersion: 7 })).toBeNull()
  })

  test('o GLB é o mesmo com e sem o trabalho do Visionário', () => {
    const base = fixture()
    const com = patchSceneVisionarioWork(base, work(base))
    expect(sceneFormatVersionWithoutArquiteto(com)).toBe(2)
    const a = encodeSceneGlb(base, { allowLosses: true }).bytes
    const b = encodeSceneGlb(com, { allowLosses: true }).bytes
    expect(Buffer.from(b).equals(Buffer.from(a))).toBe(true)
    expect(readGlb(b).json.extras).toEqual({ molda: { sourceId: base.id, formatVersion: 2 } })
  })
})
