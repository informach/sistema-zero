import { beforeAll, expect, test } from 'bun:test'
import R from '@dimforge/rapier3d-compat'
import { desenho, type Plano, percurso } from '../src/aventura/autoria'
import type { Colisor, Solido } from '../src/aventura/contratos'
import { locais } from '../src/aventura/expedicoes'
import { MundoDasIlhas } from '../src/aventura/fisica/mundo'
import { criarPiso } from '../src/aventura/fisica/pisos'

beforeAll(async () => {
  await R.init()
})

for (const id of [4, 5, 13, 21])
  test('piso ' + id + ' acompanha alterações sem desenho e restaura ao sair', () => {
    const w = new MundoDasIlhas()
    try {
      const apoios: Colisor[] = []
      const solid: Solido = (
        x,
        z,
        l,
        d,
        a = 0,
        casa = false,
        base = 0,
        h = 6,
        circular = false,
      ) => {
        const c = w.criarObstaculo(x, z, l, d, a, casa, base, h, circular)
        apoios.push(c)
        return c
      }
      const land = (x: number, z: number) => x * 0.001 + z * 0.002
      const { x, z } = locais[id]!
      const y = land(x, z)
      let sincronizacoes = 0
      const atualizar = criarPiso({
        solid,
        id,
        x,
        y,
        z,
        land,
        world: {
          sincronizar() {
            sincronizacoes++
            w.sincronizar()
          },
        },
      })
      const poses = () => apoios.map((c) => [c.isEnabled(), c.translation()])
      atualizar(undefined, null, false)
      const inicio = poses()
      atualizar(undefined, null, false)
      expect(sincronizacoes).toBe(1)
      const d: Plano = desenho(id, 'inventor')
      const ativo = { id, d, tempo: 0, rodar: true, travessia: 'copa' }
      if (id === 4 || id === 21) {
        d.p1 = 0
        d.nivelA = 3
        atualizar(undefined, ativo, false)
        const p = percurso(id, d)[1]!
        expect(apoios[1]!.translation().x).toBeCloseTo(p.x, 4)
        expect(apoios[1]!.translation().y).toBeCloseTo(land(p.x, p.z) + p.h - 0.13, 4)
      } else {
        d.tabuas = 5
        atualizar(undefined, ativo, false)
        expect(apoios.map((c) => c.isEnabled())).toEqual([true, true, true, false, true])
        expect(apoios[0]!.translation().y).toBeCloseTo(y + 0.27, 5)
        ativo.tempo = 7
        atualizar(undefined, ativo, false)
        expect(apoios[1]!.translation().y).toBeCloseTo(y + 0.27, 5)
      }
      const n = sincronizacoes
      atualizar(undefined, ativo, false)
      expect(sincronizacoes).toBe(n)
      expect(poses()).not.toEqual(inicio)
      atualizar(undefined, null, false)
      expect(poses()).toEqual(inicio)
    } finally {
      w.free()
    }
  })
