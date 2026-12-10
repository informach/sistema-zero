import { describe, expect, test } from 'bun:test'
import type { AuthorizedEntityView } from '../adapter-runtime-contract'
import { game3dNativePose, prepareGame3dAuthoringSession } from './game3dAuthoringSession'

const view = (position: number[], rotation: number[]) =>
  ({ position, rotation }) as unknown as AuthorizedEntityView

describe('Jogo 3D · pose do objeto vinculado', () => {
  test('o centro do objeto vai ao centro da forma das regras, girado com a entidade', () => {
    expect(game3dNativePose(view([1, 2, 3], [0, 0, 0, 1]), [0, 0.5, 0])).toEqual({
      x: 1,
      y: 2.5,
      z: 3,
      qx: 0,
      qy: 0,
      qz: 0,
      qw: 1,
    })
    // Meia volta em torno de x: o centro acima da posição passa para baixo dela.
    const turned = game3dNativePose(view([0, 0, 0], [1, 0, 0, 0]), [0, 0.5, 0])
    expect(turned.y).toBeCloseTo(-0.5, 12)
    expect(turned.qx).toBe(1)
  })

  test('transformação fora do formato é recusada', () => {
    expect(() => game3dNativePose(view([Number.NaN, 0, 0], [0, 0, 0, 1]), [0, 0, 0])).toThrow(
      'fora do formato',
    )
    expect(() => game3dNativePose(view([0, 0, 0], [0, 0, 0, 0]), [0, 0, 0])).toThrow(
      'fora do formato',
    )
  })

  test('regras de outra dimensão não abrem a sessão e a ponte que abria é liberada', async () => {
    let released = 0
    const errors: unknown[] = []
    const connection = Promise.resolve({
      dispose() {
        released++
      },
    })
    expect(() =>
      prepareGame3dAuthoringSession({
        rules: { dimension: '2d' },
        declarationRules: {},
        context: {},
        initial: {},
        signal: new AbortController().signal,
        onError: (error) => errors.push(error),
        connection: connection as never,
        native: {} as never,
        engine: {} as never,
      }),
    ).toThrow('Confira as regras da partida.')
    await connection
    await new Promise((done) => setTimeout(done, 0))
    expect(released).toBe(1)
    expect(errors).toHaveLength(0)
  })
})

describe('Jogo 3D · pose com o arredondamento do kernel', () => {
  test('um quaternion um pouco fora da unidade não desloca o centro', () => {
    const scaled = game3dNativePose(view([0, 0, 0], [0, 0, 0, 1.02]), [0, 0.5, 0])
    expect(scaled.y).toBeCloseTo(0.5, 12)
    expect(scaled.qw).toBeCloseTo(1, 12)
  })
})
