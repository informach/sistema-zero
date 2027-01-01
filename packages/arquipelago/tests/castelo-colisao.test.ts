import { beforeAll, expect, test } from 'bun:test'
import R from '@dimforge/rapier3d-compat'
import { Scene } from 'three'
import type { Solido } from '../src/aventura/contratos'
import { moverCapsula } from '../src/aventura/fisica/capsula'
import { CORPO } from '../src/aventura/fisica/corpo'
import { MundoDasIlhas } from '../src/aventura/fisica/mundo'
import { montarCastelo } from '../src/aventura/parque/castelo'
import { primitivas } from '../src/aventura/parque/primitivas'
import { pontoDeVisita } from '../src/aventura/passeios'

beforeAll(async () => {
  await R.init()
})

test('o castelo bloqueia as junções e a escada, preservando a entrada e o acesso às alas', () => {
  const world = new MundoDasIlhas()
  const scene = new Scene()
  const piso = 6.2
  const formas = primitivas()
  try {
    const solid: Solido = (
      x,
      z,
      w,
      d,
      ang = 0,
      casa = false,
      base = piso,
      h = 6,
      circular = false,
    ) => world.criarObstaculo(x, z, w, d, ang, casa, base, h, circular)
    Array.from(montarCastelo({ formas }, scene, () => piso, solid))
    const { body, controller } = world.criarAvatar()
    world.sincronizar()
    function percorrer(x: number, z: number, dx: number, dz: number, y = piso) {
      const user = { x, y, z, angle: 0, vy: 0 }
      const passos = 60
      for (let i = 0; i < passos; i++) {
        const delta = moverCapsula(
          controller,
          body,
          user,
          { x: dx, z: dz },
          1 / passos,
          CORPO.doCentroAoPe,
        )
        user.x += delta.x
        user.z += delta.z
      }
      return user
    }

    expect(percorrer(101, -90.44, 9, 0).x).toBeLessThan(106)
    expect(percorrer(123, -90.44, -9, 0).x).toBeGreaterThan(118)
    expect(percorrer(95, -99, 9, 0).x).toBeLessThan(97)
    expect(percorrer(112, -85, 0, -9).z).toBeCloseTo(-94)
    expect(percorrer(112, -85, 0, -9, piso + 4.75).z).toBeGreaterThan(-89)
    expect(percorrer(112, -99.3, -8, 0).x).toBeCloseTo(104)
    expect(percorrer(112, -99.3, 8, 0).x).toBeCloseTo(120)
    const peDaEscada = percorrer(122, -103, 0, -4)
    expect(peDaEscada.z).toBeGreaterThan(-104.7)
    expect(pontoDeVisita(peDaEscada.x, peDaEscada.z, false)).toBe('torre')
    expect(percorrer(122, -108, 0, 4).z).toBeLessThan(-105.3)
    expect(pontoDeVisita(122, -106, false)).toBe('sala')
  } finally {
    world.free()
  }
})
