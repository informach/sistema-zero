/**
 * A adoção do Sprite real da criança no pygame-ce (MP-41) pela camada da partida: o jogo desenha o
 * Sprite nos pixels da tela, na pose confirmada, e a camada deixa de pintar o corpo daquele ator
 * (fica o anel e o nome). As mesmas regras da adoção do Actor do Pygame Zero.
 */
import { describe, expect, test } from 'bun:test'
import { createPgzeroHostPresentation } from '../pgzero/hostPresentation'
import { PgzeroNativeAppearanceError } from '../pgzero/nativeAppearance'
import {
  PGZERO_PRESENTATION_VERSION,
  type PgzeroPresentationOperation,
} from '../pgzero/presentationProtocol'
import { PygameNativeAppearanceError, readPygameNativeAppearance } from './nativeAppearance'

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
  ring: '#facc15',
  label: `Jogador ${id}`,
  visible: true,
  image: null,
  move: 'snap',
  ...change,
})
const sprite = (spriteId: number) => JSON.stringify({ spriteId })

/** As chamadas de desenho da camada: corpos preenchidos, contornos e nomes. */
function drawn(presentation: ReturnType<typeof createPgzeroHostPresentation>) {
  const calls: { name: string; style?: unknown }[] = []
  let fillStyle: unknown
  const ctx = new Proxy(
    {},
    {
      get: (_target, key) =>
        key === 'measureText'
          ? (text: string) => ({ width: text.length * 7 })
          : (...args: unknown[]) => {
              if (key === 'fill') calls.push({ name: 'fill', style: fillStyle })
              if (key === 'fillText') calls.push({ name: 'fillText', style: args[0] })
              if (key === 'stroke') calls.push({ name: 'stroke' })
              if (key === 'drawImage') calls.push({ name: 'drawImage' })
            },
      set: (_target, key, value) => {
        if (key === 'fillStyle') fillStyle = value
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  presentation.draw(ctx, 320, 240, 0)
  return calls
}

function setup() {
  let changes = 0
  const presentation = createPgzeroHostPresentation({
    onChange: () => {
      changes++
    },
    now: () => 0,
  })
  presentation.apply({
    version: PGZERO_PRESENTATION_VERSION,
    layer: 5,
    operations: [actor(1, { color: '#ab1234' }), actor(2, { color: '#1122aa' })],
  })
  return { presentation, changes: () => changes }
}

describe('modelo do Sprite nativo do pygame-ce', () => {
  test('aceita só o id inteiro conferido', () => {
    expect(readPygameNativeAppearance(sprite(77))).toEqual({ spriteId: 77 })
    for (const raw of [
      '',
      'null',
      '[]',
      JSON.stringify({ spriteId: 0 }),
      JSON.stringify({ spriteId: -1 }),
      JSON.stringify({ spriteId: 1.5 }),
      JSON.stringify({ spriteId: '7' }),
      JSON.stringify({ spriteId: 7, extra: 1 }),
      JSON.stringify({ actorId: 7, imageId: 1 }),
      `{"spriteId":${'9'.repeat(80)}}`,
      7,
    ])
      expect(() => readPygameNativeAppearance(raw)).toThrow(PygameNativeAppearanceError)
  })
})

describe('adoção do Sprite pela camada da partida', () => {
  test('a camada atual adota um Sprite por ator e deixa o corpo para os pixels do jogo', () => {
    const { presentation, changes } = setup()
    const before = drawn(presentation)
    expect(before.filter((call) => call.name === 'fill' && call.style === '#ab1234')).toHaveLength(
      1,
    )
    // Camada antiga, ator ausente ou o modelo do Actor do Pygame Zero: recusados.
    expect(() => presentation.adoptSprite(4, 1, sprite(9))).toThrow(PygameNativeAppearanceError)
    expect(() => presentation.adoptSprite(5, 3, sprite(9))).toThrow(PygameNativeAppearanceError)
    expect(() =>
      presentation.adoptSprite(5, 1, JSON.stringify({ actorId: 9, imageId: 1 })),
    ).toThrow(PygameNativeAppearanceError)
    expect(() => presentation.adopt(5, 1, sprite(9))).toThrow(PgzeroNativeAppearanceError)
    const seen = changes()
    const binding = presentation.adoptSprite(5, 1, sprite(9))
    expect(changes()).toBe(seen + 1)
    expect(presentation.counts().adopted).toBe(1)
    // O mesmo ator ou o mesmo Sprite não entram em outra adoção.
    expect(() => presentation.adoptSprite(5, 1, sprite(10))).toThrow(PygameNativeAppearanceError)
    expect(() => presentation.adoptSprite(5, 2, sprite(9))).toThrow(PygameNativeAppearanceError)
    const after = drawn(presentation)
    // O corpo do ator 1 sai; o do ator 2, o anel e os dois nomes continuam.
    expect(after.filter((call) => call.name === 'fill' && call.style === '#ab1234')).toHaveLength(0)
    expect(after.filter((call) => call.name === 'fill' && call.style === '#1122aa')).toHaveLength(1)
    expect(after.filter((call) => call.name === 'fillText').map((call) => call.style)).toEqual(
      expect.arrayContaining(['Jogador 1', 'Jogador 2']),
    )
    expect(after.some((call) => call.name === 'drawImage')).toBe(false)
    // O Sprite não troca de modelo por outro Sprite.
    expect(() => binding.replace(sprite(10))).toThrow(PygameNativeAppearanceError)
    binding.replace(sprite(9))
    binding.release()
    expect(presentation.counts().adopted).toBe(0)
    const restored = drawn(presentation)
    expect(
      restored.filter((call) => call.name === 'fill' && call.style === '#ab1234'),
    ).toHaveLength(1)
  })

  test('o fim da execução preserva a adoção; aposentar e descartar a tiram de vez', () => {
    const { presentation } = setup()
    const binding = presentation.adoptSprite(5, 1, sprite(9))
    binding.preserve()
    expect(() => binding.replace(sprite(9))).toThrow(PygameNativeAppearanceError)
    expect(presentation.counts().adopted).toBe(1)
    binding.retire()
    expect(presentation.counts().adopted).toBe(0)
    const again = presentation.adoptSprite(5, 1, sprite(9))
    // Uma camada nova da ponte desliga as adoções antigas.
    presentation.apply({
      version: PGZERO_PRESENTATION_VERSION,
      layer: 6,
      operations: [actor(1, { color: '#ab1234' })],
    })
    expect(presentation.counts().adopted).toBe(0)
    expect(() => again.replace(sprite(9))).toThrow(PygameNativeAppearanceError)
    presentation.adoptSprite(6, 1, sprite(9))
    presentation.dispose()
    expect(() => presentation.adoptSprite(6, 1, sprite(11))).toThrow(PygameNativeAppearanceError)
  })
})
