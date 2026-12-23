import { describe, expect, test } from 'bun:test'
import { createPgzeroHostPresentation, type PgzeroHostImage } from './hostPresentation'
import { PgzeroNativeAppearanceError, readPgzeroNativeAppearance } from './nativeAppearance'
import {
  PGZERO_PRESENTATION_VERSION,
  type PgzeroPresentationOperation,
} from './presentationProtocol'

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
  label: null,
  visible: true,
  image: null,
  move: 'snap',
  ...change,
})
const model = (actorId: number, imageId: number) => JSON.stringify({ actorId, imageId })

function drawn(presentation: ReturnType<typeof createPgzeroHostPresentation>) {
  const pictures: unknown[] = []
  const ctx = new Proxy(
    {},
    {
      get: (_target, key) =>
        key === 'measureText'
          ? (text: string) => ({ width: text.length * 7 })
          : (...args: unknown[]) => {
              if (key === 'drawImage') pictures.push(args[0])
            },
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D
  presentation.draw(ctx, 320, 240, 0)
  return pictures
}

function setup() {
  const loaded = new Map<number, PgzeroHostImage>()
  let changes = 0
  const presentation = createPgzeroHostPresentation({
    onChange: () => {
      changes++
    },
    imageById: (id) => loaded.get(id) ?? null,
    image: (path) => (path === 'images/definicao.png' ? picture('definicao') : null),
    now: () => 0,
  })
  presentation.apply({
    version: PGZERO_PRESENTATION_VERSION,
    layer: 5,
    operations: [actor(1, { image: 'images/definicao.png' }), actor(2)],
  })
  return { presentation, loaded, changes: () => changes }
}
const picture = (name: string): PgzeroHostImage => ({
  source: { name } as unknown as CanvasImageSource,
  width: 10,
  height: 10,
})

describe('modelo do Actor nativo do Pygame Zero', () => {
  test('aceita só o par de inteiros conferidos', () => {
    expect(readPgzeroNativeAppearance(model(77, 3))).toEqual({ actorId: 77, imageId: 3 })
    for (const raw of [
      '',
      'null',
      '[]',
      JSON.stringify({ actorId: 77 }),
      JSON.stringify({ actorId: 77, imageId: 3, extra: 1 }),
      JSON.stringify({ actorId: 0, imageId: 3 }),
      JSON.stringify({ actorId: 77, imageId: 0 }),
      JSON.stringify({ actorId: 77, imageId: 1025 }),
      JSON.stringify({ actorId: 1.5, imageId: 3 }),
      JSON.stringify({ actorId: '77', imageId: 3 }),
      JSON.stringify({ actorId: 2 ** 60, imageId: 3 }),
      `{"actorId":77,"imageId":3,${' '.repeat(200)}}`,
    ])
      expect(() => readPgzeroNativeAppearance(raw)).toThrow(PgzeroNativeAppearanceError)
    expect(() => readPgzeroNativeAppearance({ actorId: 1, imageId: 1 })).toThrow(
      PgzeroNativeAppearanceError,
    )
  })
})

describe('adoção do Actor na camada da partida', () => {
  test('recusa camada antiga, ator ausente, repetição e o mesmo Actor em dois atores', () => {
    const { presentation } = setup()
    expect(() => presentation.adopt(4, 1, model(77, 3))).toThrow(PgzeroNativeAppearanceError)
    expect(() => presentation.adopt(5, 9, model(77, 3))).toThrow(PgzeroNativeAppearanceError)
    expect(() => presentation.adopt(5, 1, '{}')).toThrow(PgzeroNativeAppearanceError)
    presentation.adopt(5, 1, model(77, 3))
    expect(() => presentation.adopt(5, 1, model(78, 3))).toThrow(PgzeroNativeAppearanceError)
    expect(() => presentation.adopt(5, 2, model(77, 3))).toThrow(PgzeroNativeAppearanceError)
    expect(presentation.counts().adopted).toBe(1)
  })

  test('mostra a imagem do Actor; atrasada, a da definição; troca só o mesmo Actor', () => {
    const { presentation, loaded } = setup()
    const binding = presentation.adopt(5, 1, model(77, 3))
    // A imagem ainda não chegou ao navegador: vale a da definição.
    expect(drawn(presentation)).toEqual([picture('definicao').source])
    loaded.set(3, picture('nave'))
    expect(drawn(presentation)).toEqual([picture('nave').source])
    expect(() => binding.replace(model(78, 4))).toThrow(PgzeroNativeAppearanceError)
    loaded.set(4, picture('nave-ferida'))
    binding.replace(model(77, 4))
    expect(drawn(presentation)).toEqual([picture('nave-ferida').source])
  })

  test('soltar devolve a aparência da definição; preservada não aceita troca', () => {
    const { presentation, loaded } = setup()
    loaded.set(3, picture('nave'))
    const released = presentation.adopt(5, 1, model(77, 3))
    released.release()
    expect(presentation.counts().adopted).toBe(0)
    expect(drawn(presentation)).toEqual([picture('definicao').source])
    const preserved = presentation.adopt(5, 1, model(77, 3))
    preserved.preserve()
    expect(drawn(presentation)).toEqual([picture('nave').source])
    expect(() => preserved.replace(model(77, 3))).toThrow(PgzeroNativeAppearanceError)
    preserved.retire()
    expect(presentation.counts().adopted).toBe(0)
    // Recibo antigo: soltar de novo não mexe numa adoção nova do mesmo ator.
    presentation.adopt(5, 1, model(77, 3))
    released.release()
    preserved.retire()
    expect(presentation.counts().adopted).toBe(1)
  })

  test('uma camada nova (a ponte recomeçou) desliga a adoção antiga', () => {
    const { presentation, loaded } = setup()
    loaded.set(3, picture('nave'))
    const binding = presentation.adopt(5, 1, model(77, 3))
    presentation.apply({
      version: PGZERO_PRESENTATION_VERSION,
      layer: 6,
      operations: [actor(1, { image: 'images/definicao.png' })],
    })
    expect(presentation.counts().adopted).toBe(0)
    expect(drawn(presentation)).toEqual([picture('definicao').source])
    expect(() => binding.replace(model(77, 3))).toThrow(PgzeroNativeAppearanceError)
    presentation.adopt(6, 1, model(77, 3))
    expect(drawn(presentation)).toEqual([picture('nave').source])
  })

  test('descartar termina as adoções', () => {
    const { presentation } = setup()
    const binding = presentation.adopt(5, 1, model(77, 3))
    presentation.dispose()
    expect(() => binding.replace(model(77, 3))).toThrow(PgzeroNativeAppearanceError)
    expect(() => presentation.adopt(5, 1, model(77, 3))).toThrow(PgzeroNativeAppearanceError)
  })
})
