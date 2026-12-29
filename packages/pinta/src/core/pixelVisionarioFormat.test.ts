/**
 * As versões do pixel no formato (Visionário, 18/12/2026): o leitor guarda e limpa, o gravador
 * nas duas posições dos interruptores (`VISIONARIO_FORMATO.grava`, `FAIXA_NO_PIXEL.liga`), o
 * envelope 13, a nuvem (wire) e o `.pinta.json` sem codec novo, as impressões iguais com e sem
 * versões e a memória do histórico contando os retratos.
 */
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { FAIXA_NO_PIXEL, VISIONARIO_FORMATO } from '@sistemazero/core/creations/named-versions'
import { pintaAssetFromWire, pintaAssetToWire } from '../assets/wire'
import { conteudoDoPixelParaConferir } from '../components/editor/faisca/pixel/pixelFaixa'
import { assetFromJson, assetToJson } from '../export/assetJson'
import { envelopeVersionFor } from '../export/projectJson'
import { retainedAssetBytes, sharedAssetParts } from './assetMemory'
import { savePixelVersion } from './pixelVersions'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  type PixelBackgroundAsset,
  type PixelSpriteAsset,
  sanitizePintaAsset,
  withPintaSchemaStamp,
} from './project'

const antes = { pixel: FAIXA_NO_PIXEL.liga, visionario: VISIONARIO_FORMATO.grava }
beforeEach(() => {
  antes.pixel = FAIXA_NO_PIXEL.liga
  antes.visionario = VISIONARIO_FORMATO.grava
})
afterEach(() => {
  FAIXA_NO_PIXEL.liga = antes.pixel
  VISIONARIO_FORMATO.grava = antes.visionario
})

function base(): PixelSpriteAsset {
  const asset = createPixelSpriteAsset({ name: 'heroi', frameSize: 8, now: 1 })
  const cel = asset.animations[0]?.frames[0]?.[0]
  if (cel) cel.data.fill(4, 0, 10)
  return asset
}

function comVersao(): PixelSpriteAsset {
  const salvo = savePixelVersion(base(), { name: 'Protótipo', now: 5, id: 'p1', why: 'testar' })
  if (!salvo) throw new Error('não guardou')
  return salvo
}

test('o leitor guarda as versões em qualquer passo do rollout', () => {
  const asset = comVersao()
  for (const [pixel, visionario] of [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ] as const) {
    FAIXA_NO_PIXEL.liga = pixel
    VISIONARIO_FORMATO.grava = visionario
    expect(sanitizePintaAsset(structuredClone(asset))).toEqual(asset)
  }
})

test('o gravador: sem um dos dois interruptores, as versões saem e o arquivo sai como antes', () => {
  const asset = comVersao()
  const { versions: _fora, ...sem } = asset
  for (const [pixel, visionario] of [
    [false, false],
    [true, false],
    [false, true],
  ] as const) {
    FAIXA_NO_PIXEL.liga = pixel
    VISIONARIO_FORMATO.grava = visionario
    expect('versions' in withPintaSchemaStamp(asset)).toBe(false)
    expect(assetToJson(asset)).toBe(assetToJson(sem))
    expect(envelopeVersionFor([asset])).toBe(1)
    expect('versions' in (pintaAssetToWire(asset) as object)).toBe(false)
  }
  // Os dois ligados: as versões gravam, com o envelope 13.
  FAIXA_NO_PIXEL.liga = true
  VISIONARIO_FORMATO.grava = true
  expect(withPintaSchemaStamp(asset)).toBe(asset)
  expect(envelopeVersionFor([asset])).toBe(13)
  const texto = assetToJson(asset)
  expect(JSON.parse(texto).version).toBe(13)
  expect(assetFromJson(texto).asset).toEqual(asset)
})

test('a nuvem e o .pinta.json levam o retrato como está (JSON puro, sem codec novo)', () => {
  FAIXA_NO_PIXEL.liga = true
  VISIONARIO_FORMATO.grava = true
  const asset = comVersao()
  const wire = JSON.parse(JSON.stringify(pintaAssetToWire(asset))) as { versions: unknown }
  expect(wire.versions).toEqual(asset.versions)
  expect(pintaAssetFromWire(wire)).toEqual(asset)
  const fundo = createPixelBackgroundAsset({ name: 'ceu', width: 6, height: 4, now: 1 })
  const salvo = savePixelVersion(fundo, { name: 'Céu', now: 2, id: 'c1' }) as PixelBackgroundAsset
  expect(assetFromJson(assetToJson(salvo)).asset).toEqual(salvo)
  expect(pintaAssetFromWire(JSON.parse(JSON.stringify(pintaAssetToWire(salvo))))).toEqual(salvo)
})

test('as impressões das conferências ignoram as versões', () => {
  FAIXA_NO_PIXEL.liga = true
  VISIONARIO_FORMATO.grava = true
  const asset = comVersao()
  const { versions: _fora, ...sem } = asset
  expect(conteudoDoPixelParaConferir(asset)).toEqual(conteudoDoPixelParaConferir(sem))
})

test('a memória do histórico conta os retratos, uma vez por lista', () => {
  const asset = comVersao()
  const { versions: _fora, ...sem } = asset
  expect(retainedAssetBytes(asset)).toBeGreaterThan(retainedAssetBytes(sem))
  // Sem os dados compartilhados, o retrato entra como parte compartilhada (chave = a lista).
  expect(retainedAssetBytes(asset, false)).toBe(retainedAssetBytes(sem, false))
  const partes = [...sharedAssetParts(asset)]
  expect(partes.length).toBe(1)
  expect(partes[0]?.key).toBe(asset.versions)
  expect(partes[0]?.bytes).toBe(JSON.stringify(asset.versions).length * 2)
})
