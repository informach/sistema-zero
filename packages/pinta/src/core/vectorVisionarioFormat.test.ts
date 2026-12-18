/**
 * Formato do Visionário no Pinta (18/12/2026, proposta "Pinta e Molda para o Visionário"): o campo
 * `visionario` no personagem e no cenário vetoriais (carimbo 4, vence o 3 do Arquiteto) e no pixel,
 * o envelope 13, os tetos de leitura (4 e 13) e os dois passos do rollout nos gravadores
 * (`VISIONARIO_FORMATO.grava`; no pixel também `FAIXA_NO_PIXEL.liga`).
 */
import { afterEach, beforeEach, expect, test } from 'bun:test'
import type { ArquitetoWork } from '@sistemazero/core/creations/arquiteto-work'
import {
  ARQUITETO_FORMATO,
  FAIXA_NO_PIXEL,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import type { VisionarioWork } from '@sistemazero/core/creations/visionario-work'
import { MAX_LESSON_GALLERY_VERSION } from '../assets/lesson'
import { pintaAssetToWire } from '../assets/wire'
import { conteudoParaConferir } from '../components/editor/faisca/inventor'
import { conteudoDoPixelParaConferir } from '../components/editor/faisca/pixel/pixelFaixa'
import { assetFromJson, assetToJson } from '../export/assetJson'
import {
  canReadPintaBackupEnvelope,
  envelopeVersionFor,
  galleryBackupByteLength,
  galleryToPintaJson,
  importPintaJson,
  MAX_PINTA_BACKUP_ENVELOPE_VERSION,
} from '../export/projectJson'
import { DEFAULT_STYLE, makeRect } from '../vector/shapes'
import { semTrabalhoDoArquiteto } from './arquitetoFormat'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  PINTA_VECTOR_ARQUITETO_SCHEMA,
  PINTA_VECTOR_MAX_SCHEMA,
  PINTA_VECTOR_VISIONARIO_SCHEMA,
  type PixelSpriteAsset,
  pintaAssetSchema,
  sanitizePintaAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
  withPintaSchemaStamp,
} from './project'
import { restoreVectorVersion, saveVectorVersion } from './vectorVersions'

const antes = {
  arquiteto: ARQUITETO_FORMATO.grava,
  pixel: FAIXA_NO_PIXEL.liga,
  visionario: VISIONARIO_FORMATO.grava,
}
beforeEach(() => {
  antes.arquiteto = ARQUITETO_FORMATO.grava
  antes.pixel = FAIXA_NO_PIXEL.liga
  antes.visionario = VISIONARIO_FORMATO.grava
})
afterEach(() => {
  ARQUITETO_FORMATO.grava = antes.arquiteto
  FAIXA_NO_PIXEL.liga = antes.pixel
  VISIONARIO_FORMATO.grava = antes.visionario
})

/** Os gravadores do Arquiteto e do pixel ligados; o do Visionário como o passo pedir. */
function passo(visionario: boolean): void {
  ARQUITETO_FORMATO.grava = true
  FAIXA_NO_PIXEL.liga = true
  VISIONARIO_FORMATO.grava = visionario
}

const rect = (groupId: string) => ({
  ...makeRect({ x: 2, y: 2 }, { x: 10, y: 10 }, DEFAULT_STYLE),
  groupId,
})

function cenario(): VectorBackgroundAsset {
  const asset = createVectorBackgroundAsset({ name: 'torre', width: 64, height: 48, now: 1 })
  return { ...asset, shapes: [rect('ceu'), rect('torre')] }
}

function personagem(): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'guardia', frameSize: 32, now: 1 })
  const [first] = asset.animations
  return { ...asset, animations: [{ ...first!, frames: [[rect('capa'), rect('lanca')]] }] }
}

/** Um trabalho do Visionário já no formato saneado. */
const TRABALHO: VisionarioWork = {
  proposta: {
    objetivo: 'Uma guardiã que a turma reconhece de longe',
    publico: 'A turma do 1º ano, no tablet',
    criterios: [
      { id: 'c1', nome: 'Dá para ver à noite', origem: 'parte' },
      { id: 'c2', nome: 'Parece que protege', origem: 'meu' },
    ],
    primeira: [{ id: 'i1', texto: 'Parada e andando' }],
    fora: [{ id: 'i2', texto: 'Pulo' }],
  },
  marcos: [{ id: 'm1', nome: 'Protótipo', estimativa: 2, real: 3, estado: 'feito', recado: '' }],
  testes: [
    {
      id: 't1',
      quem: 'colega',
      pergunta: 'aberta',
      texto: 'O que você vê?',
      entendeu: 'Uma guarda',
      bate: 'sim',
      barreira: '',
      criterio: 'c2',
      em: '2026-12-18T10:00:00.000Z',
    },
  ],
  licencas: { r1: 'livre' },
  mudei: { r1: 'Troquei a cor e a pose' },
  limites: [{ id: 'l1', texto: 'Some no fundo claro' }],
  fase: 'arte',
  prototipoVersao: 'v1',
  intencoes: { parado: 'Calma, vigiando' },
}

const ARQUITETO: ArquitetoWork = {
  referencias: [{ id: 'r1', nome: 'Capa da colega', tipo: 'ajuda', como: 'Ela me deu a ideia.' }],
}

const comTrabalho = <A extends object>(asset: A) => ({
  ...asset,
  visionario: structuredClone(TRABALHO),
})

const roundTrip = (asset: unknown) => sanitizePintaAsset(structuredClone(asset))

test('sem o trabalho do Visionário: o desenho e o arquivo continuam como antes', () => {
  passo(true)
  for (const asset of [cenario(), personagem()]) {
    const lido = roundTrip(asset)
    expect(lido).toEqual(asset)
    expect(lido !== null && 'visionario' in lido).toBe(false)
    expect(pintaAssetSchema(asset)).toBe(0)
    expect(envelopeVersionFor([asset])).toBe(1)
  }
  const pixel = createPixelSpriteAsset({ name: 'p', frameSize: 8, now: 1 })
  expect(roundTrip(pixel)).toEqual(pixel)
  expect(envelopeVersionFor([pixel])).toBe(1)
})

test('o leitor aceita o carimbo 4 e o envelope 13; recusa o 5 e o 14', () => {
  passo(true)
  expect(PINTA_VECTOR_VISIONARIO_SCHEMA).toBe(4)
  expect(PINTA_VECTOR_MAX_SCHEMA).toBe(PINTA_VECTOR_VISIONARIO_SCHEMA)
  for (const base of [personagem(), cenario()]) {
    const asset = comTrabalho(base)
    const lido = roundTrip(asset)
    expect(lido).toEqual({ ...asset, schema: PINTA_VECTOR_VISIONARIO_SCHEMA })
    expect(roundTrip(lido)).toEqual(lido)
    expect(roundTrip({ ...asset, schema: 5 })).toBeNull()
    expect(roundTrip({ ...base, schema: 5 })).toBeNull()
    const texto = assetToJson(asset)
    expect(JSON.parse(texto).version).toBe(13)
    expect(JSON.parse(texto).assets[0].schema).toBe(4)
    const volta = assetFromJson(texto)
    expect(volta.warnings).toEqual([])
    expect(volta.asset).toEqual({ ...asset, schema: PINTA_VECTOR_VISIONARIO_SCHEMA })
    expect(importPintaJson(texto).assets).toHaveLength(1)
    expect(importPintaJson(texto.replace('"version": 13', '"version": 14')).assets).toEqual([])
  }
})

test('o 4 vence o 3: Arquiteto e Visionário juntos levam o carimbo 4, com os dois campos', () => {
  passo(true)
  const asset = { ...comTrabalho(personagem()), arquiteto: structuredClone(ARQUITETO) }
  expect(pintaAssetSchema(asset)).toBe(PINTA_VECTOR_VISIONARIO_SCHEMA)
  expect(roundTrip(asset)).toEqual({ ...asset, schema: PINTA_VECTOR_VISIONARIO_SCHEMA })
  expect(envelopeVersionFor([asset])).toBe(13)
  // Só o Arquiteto continua no 3 e no 12.
  const soArquiteto = { ...personagem(), arquiteto: structuredClone(ARQUITETO) }
  expect(pintaAssetSchema(soArquiteto)).toBe(PINTA_VECTOR_ARQUITETO_SCHEMA)
  expect(envelopeVersionFor([soArquiteto])).toBe(12)
})

test('o trabalho passa pelo saneador do núcleo: o que não serve sai, vazio leva o campo junto', () => {
  passo(true)
  const vazio = roundTrip({
    ...personagem(),
    visionario: { marcos: [{ id: 'm 1', nome: 'x', estimativa: 2, estado: 'afazer' }], escala: 3 },
  }) as VectorSpriteAsset
  expect('visionario' in vazio).toBe(false)
  expect('schema' in vazio).toBe(false)
  const metade = roundTrip({
    ...cenario(),
    visionario: { proximo: '  Testar com a turma  ', fase: 'final', lixo: 1 },
  }) as VectorBackgroundAsset
  expect(metade.visionario).toEqual({ proximo: 'Testar com a turma' })
  expect(metade.schema).toBe(PINTA_VECTOR_VISIONARIO_SCHEMA)
})

test('passo A: o gravador tira o trabalho do Visionário e o arquivo sai byte a byte como antes', () => {
  passo(false)
  for (const base of [personagem(), cenario()]) {
    const asset = comTrabalho(base)
    // O leitor entende já.
    expect((roundTrip(asset) as VectorSpriteAsset).visionario).toEqual(TRABALHO)
    const gravado = withPintaSchemaStamp(asset)
    expect('visionario' in gravado).toBe(false)
    expect('schema' in gravado).toBe(false)
    expect(assetToJson(asset)).toBe(assetToJson(base))
    expect(JSON.stringify(pintaAssetToWire(asset))).toBe(JSON.stringify(pintaAssetToWire(base)))
    expect(envelopeVersionFor([asset])).toBe(1)
    expect(galleryToPintaJson([asset])).toBe(galleryToPintaJson([base]))
  }
  // Com o trabalho do Arquiteto junto, o arquivo sai no formato do Arquiteto (3 e 12).
  const comArquiteto = { ...comTrabalho(personagem()), arquiteto: structuredClone(ARQUITETO) }
  const gravado = withPintaSchemaStamp(comArquiteto)
  expect(gravado.schema).toBe(PINTA_VECTOR_ARQUITETO_SCHEMA)
  expect(gravado.arquiteto).toEqual(ARQUITETO)
  expect('visionario' in gravado).toBe(false)
  expect(envelopeVersionFor([comArquiteto])).toBe(12)
})

test('passo B: o gravador escreve o trabalho do Visionário com o carimbo 4', () => {
  passo(true)
  const asset = comTrabalho(cenario())
  const gravado = withPintaSchemaStamp(asset)
  expect(gravado.visionario).toEqual(TRABALHO)
  expect(gravado.schema).toBe(PINTA_VECTOR_VISIONARIO_SCHEMA)
  const wire = pintaAssetToWire(asset) as Record<string, unknown>
  expect(wire.visionario).toEqual(TRABALHO)
  expect(wire.schema).toBe(4)
  // Tirar o trabalho tira o carimbo junto.
  const { visionario: _fora, ...sem } = gravado
  expect('schema' in withPintaSchemaStamp(sem)).toBe(false)
})

test('pixel: o campo é lido sempre; gravado só com FAIXA_NO_PIXEL e VISIONARIO_FORMATO', () => {
  const base = createPixelSpriteAsset({ name: 'heroi', frameSize: 8, now: 1 })
  const asset: PixelSpriteAsset = comTrabalho(base)
  for (const [pixel, visionario] of [
    [false, false],
    [true, false],
    [false, true],
  ] as const) {
    FAIXA_NO_PIXEL.liga = pixel
    VISIONARIO_FORMATO.grava = visionario
    // O leitor entende em qualquer passo.
    expect(roundTrip(asset)).toEqual(asset)
    // O gravador tira o campo e o arquivo sai como antes.
    expect('visionario' in withPintaSchemaStamp(asset)).toBe(false)
    expect(assetToJson(asset)).toBe(assetToJson(base))
    expect(envelopeVersionFor([asset])).toBe(1)
  }
  // Com o pixel ligado e o Visionário desligado, o Arquiteto do pixel segue no 12.
  FAIXA_NO_PIXEL.liga = true
  VISIONARIO_FORMATO.grava = false
  const comArquiteto = { ...asset, arquiteto: structuredClone(ARQUITETO) }
  expect(envelopeVersionFor([comArquiteto])).toBe(12)
  expect((withPintaSchemaStamp(comArquiteto) as PixelSpriteAsset).arquiteto).toEqual(ARQUITETO)
  // Os dois ligados: envelope 13 e ida e volta inteira.
  VISIONARIO_FORMATO.grava = true
  expect(envelopeVersionFor([asset])).toBe(13)
  const texto = assetToJson(asset)
  expect(JSON.parse(texto).version).toBe(13)
  expect(assetFromJson(texto).asset).toEqual(asset)
  const fundo = createPixelBackgroundAsset({ name: 'fase', width: 8, height: 8, now: 1 })
  expect(roundTrip({ ...fundo, visionario: TRABALHO })).toEqual({
    ...fundo,
    visionario: TRABALHO,
  })
  expect(roundTrip({ ...fundo, visionario: { escala: 7 } })).toEqual(fundo)
})

test('o retrato das versões nunca guarda o trabalho; voltar a uma versão não apaga a Proposta', () => {
  passo(true)
  const asset = comTrabalho(personagem())
  const salvo = saveVectorVersion(asset, { name: 'Protótipo', now: 10, id: 'v1' })
  expect(salvo).not.toBeNull()
  expect(salvo?.versions?.[0]?.snapshot).not.toHaveProperty('visionario')
  // Um retrato com `visionario` vindo de fora é limpo pelo leitor.
  const torto = structuredClone(salvo) as VectorSpriteAsset
  ;(torto.versions?.[0]?.snapshot as unknown as Record<string, unknown>).visionario = TRABALHO
  expect((roundTrip(torto) as VectorSpriteAsset).versions?.[0]?.snapshot).not.toHaveProperty(
    'visionario',
  )
  const depois: VectorSpriteAsset = {
    ...(salvo as VectorSpriteAsset),
    visionario: { ...TRABALHO, fase: 'prototipo' },
  }
  const voltou = restoreVectorVersion(depois, 'v1', { now: 20, newId: 'v2' })
  expect(voltou?.visionario).toEqual({ ...TRABALHO, fase: 'prototipo' })
})

test('as impressões ignoram o trabalho do Visionário (escrever a Proposta não muda o desenho)', () => {
  passo(true)
  const base = personagem()
  expect(conteudoParaConferir(comTrabalho(base))).toEqual(conteudoParaConferir(base))
  const wire = { a: 1, arquiteto: ARQUITETO, visionario: TRABALHO }
  expect(semTrabalhoDoArquiteto(wire)).toEqual({ a: 1 })
  const sem = { a: 1 }
  expect(semTrabalhoDoArquiteto(sem)).toBe(sem)
  const pixel = createPixelSpriteAsset({ name: 'p', frameSize: 8, now: 1 })
  expect(conteudoDoPixelParaConferir(comTrabalho(pixel))).toEqual(
    conteudoDoPixelParaConferir(pixel),
  )
})

test('o medidor do backup conta o envelope 13', () => {
  passo(true)
  const galeria = [
    comTrabalho(cenario()),
    comTrabalho(createPixelSpriteAsset({ name: 'p', frameSize: 8, now: 1 })),
  ]
  const json = galleryToPintaJson(galeria)
  expect(JSON.parse(json).version).toBe(13)
  expect(galleryBackupByteLength(galeria)).toBe(new TextEncoder().encode(json).byteLength)
})

test('o teto do envelope é um número só: o backup e o bloco de aula leem até 13', () => {
  expect(MAX_PINTA_BACKUP_ENVELOPE_VERSION).toBe(13)
  expect(MAX_LESSON_GALLERY_VERSION).toBe(MAX_PINTA_BACKUP_ENVELOPE_VERSION)
  expect(canReadPintaBackupEnvelope(13)).toBe(true)
  expect(canReadPintaBackupEnvelope(14)).toBe(false)
})
