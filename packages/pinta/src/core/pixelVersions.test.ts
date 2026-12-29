/**
 * Versões nomeadas do pixel (Visionário, 18/12/2026): guardar, voltar (com "Antes de voltar a …" e
 * o trabalho de faixa intacto), os tetos do núcleo e o retrato torto (só a versão cai).
 */
import { expect, test } from 'bun:test'
import { antesDeVoltarA, CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import type { VisionarioWork } from '@sistemazero/core/creations/visionario-work'
import { decodeBitmap, encodeBitmap } from './bitmapCodec'
import {
  quadroDoRetratoDoPixel,
  restorePixelVersion,
  savePixelVersion,
  snapshotPixelAsset,
} from './pixelVersions'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  type PixelBackgroundAsset,
  type PixelSpriteAsset,
  sanitizePintaAsset,
} from './project'

const TRABALHO: VisionarioWork = { fase: 'prototipo' }

function personagem(): PixelSpriteAsset {
  const asset = createPixelSpriteAsset({ name: 'heroi', frameSize: 8, now: 1 })
  const cel = asset.animations[0]?.frames[0]?.[0]
  if (cel) cel.data[0] = 3
  return {
    ...asset,
    visionario: structuredClone(TRABALHO),
    checks: { tamanho: `v1:${'a'.repeat(64)}` },
  }
}

function pintar(asset: PixelSpriteAsset, valor: number): PixelSpriteAsset {
  const copia = structuredClone(asset)
  const cel = copia.animations[0]?.frames[0]?.[0]
  if (cel) cel.data[0] = valor
  return copia
}

const pixelZero = (asset: PixelSpriteAsset) => asset.animations[0]?.frames[0]?.[0]?.data[0]

test('o retrato é JSON puro, com os bitmaps codificados e sem trabalho de faixa', () => {
  const asset = personagem()
  const retrato = snapshotPixelAsset(asset)
  expect(JSON.parse(JSON.stringify(retrato))).toEqual(retrato)
  expect(retrato).not.toHaveProperty('visionario')
  expect(retrato).not.toHaveProperty('checks')
  expect(retrato).not.toHaveProperty('versions')
  if (retrato.kind !== 'pixel-sprite') throw new Error('tipo')
  const cel = retrato.animations[0]?.frames[0]?.[0]
  expect(decodeBitmap(cel)?.data[0]).toBe(3)
})

test('guardar acrescenta no fim; voltar troca o desenho e guarda "Antes de voltar a …"', () => {
  const asset = personagem()
  const salvo = savePixelVersion(asset, { name: ' Protótipo ', now: 10, id: 'v1', why: 'testar' })
  expect(salvo?.versions?.map((v) => [v.id, v.name, v.why])).toEqual([
    ['v1', 'Protótipo', 'testar'],
  ])
  // O de entrada não muda.
  expect(asset.versions).toBeUndefined()
  const mexido = {
    ...pintar(salvo as PixelSpriteAsset, 9),
    visionario: { fase: 'arte' as const },
  }
  const voltou = restorePixelVersion(mexido, 'v1', { now: 20, newId: 'v2' })
  expect(voltou).not.toBeNull()
  if (!voltou) return
  expect(pixelZero(voltou)).toBe(3)
  expect(voltou.versions?.map((v) => v.name)).toEqual(['Protótipo', antesDeVoltarA('Protótipo')])
  // O "Antes de voltar" guarda o desenho mexido.
  const antes = voltou.versions?.[1]?.snapshot
  if (antes?.kind !== 'pixel-sprite') throw new Error('tipo')
  expect(decodeBitmap(antes.animations[0]?.frames[0]?.[0])?.data[0]).toBe(9)
  // Identidade e trabalho ficam.
  expect(voltou.id).toBe(asset.id)
  expect(voltou.name).toBe(asset.name)
  expect(voltou.visionario).toEqual({ fase: 'arte' })
  expect(voltou.checks).toEqual(asset.checks)
  // Ida e volta pelo leitor.
  expect(sanitizePintaAsset(structuredClone(voltou))).toEqual(voltou)
})

test('voltar devolve as camadas e a paleta do retrato', () => {
  const asset = personagem()
  const salvo = savePixelVersion(asset, { name: 'Uma camada', now: 10, id: 'v1' })
  if (!salvo) throw new Error('não guardou')
  const blank = { width: 8, height: 8, data: new Uint8Array(64) }
  const duas: PixelSpriteAsset = {
    ...salvo,
    paletteId: 'pastel',
    extraColors: ['#123456'],
    layers: [...salvo.layers, { id: 'l2', name: 'Topo', visible: true }],
    animations: salvo.animations.map((a) => ({
      ...a,
      frames: a.frames.map((cels) => [...cels, { ...blank, data: new Uint8Array(64) }]),
    })),
  }
  expect(duas.paletteId).not.toBe(asset.paletteId)
  const voltou = restorePixelVersion(duas, 'v1', { now: 20, newId: 'v2' })
  expect(voltou?.layers).toEqual(asset.layers)
  expect(voltou?.paletteId).toBe(asset.paletteId)
  expect(voltou?.extraColors).toBeUndefined()
  expect(voltou?.animations[0]?.frames[0]?.length).toBe(1)
})

test('o cenário também guarda e volta', () => {
  const fundo: PixelBackgroundAsset = createPixelBackgroundAsset({
    name: 'ceu',
    width: 6,
    height: 4,
    now: 1,
  })
  const salvo = savePixelVersion(fundo, { name: 'Vazio', now: 5, id: 'f1' })
  if (!salvo) throw new Error('não guardou')
  const pintado = structuredClone(salvo)
  const cel = pintado.cels[0]
  if (cel) cel.data.fill(2)
  const voltou = restorePixelVersion(pintado, 'f1', { now: 6, newId: 'f2' })
  expect(voltou?.cels[0]?.data.every((v) => v === 0)).toBe(true)
  const miniatura = quadroDoRetratoDoPixel(
    voltou?.versions?.[1]?.snapshot ?? salvo.versions![0]!.snapshot,
  )
  expect(miniatura.bitmap?.data[0]).toBe(2)
  expect(miniatura.colors.length).toBeGreaterThan(2)
})

test('recusa nome vazio, id inválido ou repetido, versão inexistente', () => {
  const asset = personagem()
  expect(savePixelVersion(asset, { name: '  ', now: 1, id: 'a' })).toBeNull()
  expect(savePixelVersion(asset, { name: 'x', now: 1, id: 'não serve' })).toBeNull()
  expect(
    savePixelVersion(asset, {
      name: 'x'.repeat(CREATION_VERSION_LIMITS.nameMax + 1),
      now: 1,
      id: 'a',
    }),
  ).toBeNull()
  const salvo = savePixelVersion(asset, { name: 'x', now: 1, id: 'a' })
  if (!salvo) throw new Error('não guardou')
  expect(savePixelVersion(salvo, { name: 'y', now: 2, id: 'a' })).toBeNull()
  expect(restorePixelVersion(salvo, 'nenhuma', { now: 3, newId: 'b' })).toBeNull()
  expect(restorePixelVersion(salvo, 'a', { now: 3, newId: 'a' })).toBeNull()
})

test('os tetos do núcleo: passou de 12, saem as mais antigas', () => {
  let asset: PixelSpriteAsset = personagem()
  for (let i = 0; i < CREATION_VERSION_LIMITS.max + 3; i += 1) {
    const next = savePixelVersion(asset, { name: `v${i}`, now: i, id: `v${i}` })
    if (!next) throw new Error('não guardou')
    asset = next
  }
  expect(asset.versions?.length).toBe(CREATION_VERSION_LIMITS.max)
  expect(asset.versions?.[0]?.name).toBe('v3')
  // O leitor aplica o mesmo teto a uma lista grande vinda de fora.
  const longa = structuredClone(asset)
  longa.versions = [
    ...(longa.versions ?? []),
    ...(longa.versions ?? []).map((v) => ({ ...v, id: `${v.id}x` })),
  ]
  const lido = sanitizePintaAsset(longa) as PixelSpriteAsset
  expect(lido.versions?.length).toBe(CREATION_VERSION_LIMITS.max)
  expect(lido.versions?.at(-1)?.id).toBe(`v${CREATION_VERSION_LIMITS.max + 2}x`)
})

test('retrato torto: só a versão cai, nunca o desenho', () => {
  const asset = personagem()
  const salvo = savePixelVersion(asset, { name: 'Boa', now: 1, id: 'boa' })
  const duas = salvo && savePixelVersion(salvo, { name: 'Torta', now: 2, id: 'torta' })
  if (!duas) throw new Error('não guardou')
  const casos: Array<(snapshot: Record<string, unknown>) => void> = [
    // RLE que não cobre o quadro.
    (s) => {
      const anim = (s.animations as Array<{ frames: unknown[][] }>)[0]
      if (anim) anim.frames[0] = [{ width: 8, height: 8, rle: btoa('\x05\x01') }]
    },
    // Base64 inválido.
    (s) => {
      const anim = (s.animations as Array<{ frames: unknown[][] }>)[0]
      if (anim) anim.frames[0] = [{ width: 8, height: 8, rle: '***' }]
    },
    // Tamanho que não bate com o do retrato.
    (s) => {
      const anim = (s.animations as Array<{ frames: unknown[][] }>)[0]
      if (anim) anim.frames[0] = [encodeBitmap({ width: 4, height: 4, data: new Uint8Array(16) })]
    },
    // Camadas a mais do que cels.
    (s) => {
      s.layers = [...(s.layers as unknown[]), { id: 'l9', name: 'Outra', visible: true }]
    },
    // Outro tipo.
    (s) => {
      s.kind = 'pixel-background'
    },
    // Sem retrato.
    (s) => {
      for (const key of Object.keys(s)) delete s[key]
    },
  ]
  for (const estraga of casos) {
    const torto = structuredClone(duas) as unknown as {
      versions: Array<{ snapshot: Record<string, unknown> }>
    }
    const snapshot = torto.versions[1]?.snapshot
    if (!snapshot) throw new Error('sem retrato')
    estraga(snapshot)
    const lido = sanitizePintaAsset(torto) as PixelSpriteAsset | null
    expect(lido).not.toBeNull()
    expect(lido?.versions?.map((v) => v.id)).toEqual(['boa'])
    expect(pixelZero(lido as PixelSpriteAsset)).toBe(3)
  }
  // Lixo no lugar da lista: o desenho segue, sem versões.
  const lixo = sanitizePintaAsset({
    ...structuredClone(asset),
    versions: 'nada',
  }) as PixelSpriteAsset
  expect(lixo).not.toBeNull()
  expect(lixo.versions).toBeUndefined()
})
