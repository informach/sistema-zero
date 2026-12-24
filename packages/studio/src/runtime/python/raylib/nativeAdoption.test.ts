/**
 * A camada da partida no Raylib (MP-42 e MP-43): a adoção do struct real da criança (o jogo
 * desenha o personagem no WebGL dele, na pose confirmada; a camada deixa o corpo daquele ator e
 * fica com o anel e o nome) e o espaço do jogo em que a camada desenha (a Camera2D do quadro no
 * 2D; a projeção da câmera 3D do jogo no 3D, com o ponto atrás da câmera fora da tela).
 */
import { describe, expect, test } from 'bun:test'
import { createPgzeroHostPresentation, type PgzeroHostSpace } from '../pgzero/hostPresentation'
import { PgzeroNativeAppearanceError } from '../pgzero/nativeAppearance'
import {
  PGZERO_PRESENTATION_VERSION,
  type PgzeroPresentationOperation,
  readPgzeroPresentationBatch,
} from '../pgzero/presentationProtocol'
import { PygameNativeAppearanceError } from '../pygame/nativeAppearance'
import { RaylibNativeAppearanceError, readRaylibNativeAppearance } from './nativeAppearance'

type Actor = Extract<PgzeroPresentationOperation, { op: 'actor' }>
const actor = (id: number, change: Partial<Actor> = {}): Actor => ({
  op: 'actor',
  id,
  shape: 'box',
  x: 0,
  y: 0,
  w: 32,
  h: 24,
  angle: 0,
  color: '#22c55e',
  pattern: 'solid',
  ring: null,
  label: `Jogador ${id}`,
  visible: true,
  image: null,
  move: 'snap',
  ...change,
})
const struct = (objectId: number) => JSON.stringify({ objectId })

/** As chamadas de desenho da camada: corpos, nomes, e para onde a camada foi levada. */
function drawn(
  presentation: ReturnType<typeof createPgzeroHostPresentation>,
  space?: PgzeroHostSpace,
) {
  const calls: { name: string; style?: unknown; args?: unknown[] }[] = []
  let fillStyle: unknown
  const ctx = new Proxy(
    {},
    {
      get: (_target, key) =>
        key === 'measureText'
          ? (text: string) => ({ width: text.length * 7 })
          : (...args: unknown[]) => {
              if (key === 'fill') calls.push({ name: 'fill', style: fillStyle })
              if (key === 'fillText') calls.push({ name: 'fillText', style: args[0], args })
              if (key === 'translate' || key === 'transform' || key === 'rect' || key === 'scale')
                calls.push({ name: String(key), args })
            },
      set: (_target, key, value) => {
        if (key === 'fillStyle') fillStyle = value
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  presentation.draw(ctx, 320, 240, 0, 1, space)
  return calls
}

function setup(operations: PgzeroPresentationOperation[]) {
  const presentation = createPgzeroHostPresentation({ onChange: () => {}, now: () => 0 })
  presentation.apply({ version: PGZERO_PRESENTATION_VERSION, layer: 5, operations })
  return presentation
}

describe('modelo do struct nativo do Raylib', () => {
  test('aceita só o id inteiro conferido', () => {
    expect(readRaylibNativeAppearance(struct(77))).toEqual({ objectId: 77 })
    for (const raw of [
      '',
      'null',
      '[]',
      JSON.stringify({ objectId: 0 }),
      JSON.stringify({ objectId: 1.5 }),
      JSON.stringify({ objectId: '7' }),
      JSON.stringify({ objectId: 7, extra: 1 }),
      JSON.stringify({ spriteId: 7 }),
      `{"objectId":${'9'.repeat(80)}}`,
      7,
    ])
      expect(() => readRaylibNativeAppearance(raw)).toThrow(RaylibNativeAppearanceError)
  })
})

describe('adoção do struct pela camada da partida', () => {
  test('recusas primeiro; depois a camada deixa o corpo para o jogo e mantém o nome', () => {
    const presentation = setup([actor(1, { color: '#ab1234' }), actor(2, { color: '#1122aa' })])
    // Camada antiga, ator ausente, o modelo do Sprite ou do Actor: recusados.
    expect(() => presentation.adoptRaylib(4, 1, struct(9))).toThrow(RaylibNativeAppearanceError)
    expect(() => presentation.adoptRaylib(5, 3, struct(9))).toThrow(RaylibNativeAppearanceError)
    expect(() => presentation.adoptRaylib(5, 1, JSON.stringify({ spriteId: 9 }))).toThrow(
      RaylibNativeAppearanceError,
    )
    expect(() => presentation.adoptSprite(5, 1, struct(9))).toThrow(PygameNativeAppearanceError)
    expect(() => presentation.adopt(5, 1, struct(9))).toThrow(PgzeroNativeAppearanceError)
    const binding = presentation.adoptRaylib(5, 1, struct(9))
    expect(presentation.counts().adopted).toBe(1)
    // O mesmo ator ou o mesmo struct não entram em outra adoção.
    expect(() => presentation.adoptRaylib(5, 2, struct(9))).toThrow(RaylibNativeAppearanceError)
    const after = drawn(presentation)
    expect(after.filter((call) => call.name === 'fill' && call.style === '#ab1234')).toHaveLength(0)
    expect(after.filter((call) => call.name === 'fill' && call.style === '#1122aa')).toHaveLength(1)
    expect(after.filter((call) => call.name === 'fillText').map((call) => call.style)).toEqual(
      expect.arrayContaining(['Jogador 1', 'Jogador 2']),
    )
    expect(() => binding.replace(struct(10))).toThrow(RaylibNativeAppearanceError)
    binding.preserve()
    binding.retire()
    expect(presentation.counts().adopted).toBe(0)
  })
})

describe('o espaço do jogo em que a camada desenha', () => {
  test('Raylib 2D: a Camera2D do quadro leva a camada junto com o mundo do jogo', () => {
    const presentation = setup([actor(1)])
    const matrix = [2, 0, 0, 2, -50, 10] as const
    const calls = drawn(presentation, { matrix })
    // A câmera do jogo vem antes do centro da janela: o ator fica onde o jogo desenha o mundo.
    const transform = calls.findIndex((call) => call.name === 'transform')
    const center = calls.findIndex((call) => call.name === 'translate')
    expect(calls[transform]?.args).toEqual([...matrix])
    expect(center).toBeGreaterThan(transform)
    expect(calls[center]?.args).toEqual([160, 120])
  })

  test('Raylib 3D: cada ator na tela pela câmera do jogo, do tamanho daquela distância', () => {
    const batch = readPgzeroPresentationBatch({
      version: PGZERO_PRESENTATION_VERSION,
      layer: 7,
      operations: [
        actor(1, { x: 1, y: 2, z: -3, w: 0.7, h: 1.5, ring: '#facc15', color: '#ab1234' }),
        actor(2, { x: 0, y: 0, z: 9, w: 1, h: 1, color: '#1122aa' }),
      ],
    })
    const presentation = createPgzeroHostPresentation({ onChange: () => {}, now: () => 0 })
    presentation.apply(batch)
    const projected: [number, number, number][] = []
    const calls = drawn(presentation, {
      project(x, y, z) {
        projected.push([x, y, z])
        // O ator 2 está atrás da câmera: fora da tela.
        return z > 0 ? null : { x: 100 + x, y: 50 - y, scale: 20 }
      },
    })
    expect(projected).toEqual([
      [1, 2, -3],
      [0, 0, 9],
    ])
    // O ator 1 vai para o ponto projetado, sem o centro da janela nem a vista 2D.
    expect(calls.find((call) => call.name === 'translate')?.args).toEqual([101, 48])
    expect(calls.some((call) => call.name === 'transform')).toBe(false)
    // Do tamanho daquela distância: 0,7 × 1,5 unidades a 20 pixels por unidade.
    expect(calls.find((call) => call.name === 'rect')?.args).toEqual([-7, -15, 14, 30])
    expect(calls.filter((call) => call.name === 'fill' && call.style === '#1122aa')).toHaveLength(0)
    expect(calls.filter((call) => call.name === 'fillText').map((call) => call.style)).toEqual([
      'Jogador 1',
    ])
  })

  test('Raylib 3D: a vista "seguir" dá à câmera do jogo o ponto do próprio ator', () => {
    const presentation = createPgzeroHostPresentation({ onChange: () => {}, now: () => 0 })
    presentation.apply({
      version: PGZERO_PRESENTATION_VERSION,
      layer: 8,
      operations: [
        actor(1, { x: 4, y: 1, z: -2, ring: '#facc15' }),
        actor(2, { x: 0, y: 1, z: 0 }),
        { op: 'view', zoom: 1, x: 0, y: 0 },
      ],
    })
    expect(presentation.follow(0)).toBeNull()
    presentation.apply({
      version: PGZERO_PRESENTATION_VERSION,
      layer: 8,
      operations: [{ op: 'view', zoom: 2, x: 0, y: 0 }],
    })
    expect(presentation.follow(0)).toEqual({ x: 4, y: 1, z: -2 })
  })

  test('Raylib 2D: a vista "seguir" é a câmera do jogo, nunca um zoom só da camada', () => {
    const flat = setup([
      actor(1, { x: 30, y: -20, ring: '#facc15' }),
      { op: 'view', zoom: 2, x: 30, y: -20 },
    ])
    // A câmera do jogo centraliza o próprio ator (pixels a partir do centro da janela).
    expect(flat.follow(0)).toEqual({ x: 30, y: -20, z: 0 })
    // Com o espaço do jogo, a camada não aproxima por conta própria: o anel fica com o personagem.
    const calls = drawn(flat, { matrix: [1, 0, 0, 1, 0, 0] })
    expect(calls.some((call) => call.name === 'scale')).toBe(false)
    // Sem o espaço do jogo (Pygame Zero e pygame-ce), a vista continua o zoom da camada.
    expect(drawn(flat).some((call) => call.name === 'scale')).toBe(true)
  })

  test('o protocolo aceita z e o tamanho em unidades só no mundo 3D', () => {
    const base = { version: PGZERO_PRESENTATION_VERSION, layer: 1 }
    expect(() =>
      readPgzeroPresentationBatch({ ...base, operations: [actor(1, { w: 0.5 })] }),
    ).toThrow(/Largura/)
    expect(
      readPgzeroPresentationBatch({ ...base, operations: [actor(1, { w: 0.5, z: 0 })] })
        .operations[0],
    ).toMatchObject({ w: 0.5, z: 0 })
    expect(() =>
      readPgzeroPresentationBatch({ ...base, operations: [actor(1, { z: Number.NaN })] }),
    ).toThrow(/Coordenada/)
  })
})
