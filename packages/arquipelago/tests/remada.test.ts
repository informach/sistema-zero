import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { Group, Vector3 } from 'three'
import { montarRemo } from '../src/aventura/apresentacao/remada'
import { vestirReserva } from '../src/aventura/avatar'

test('o remo acompanha as duas palmas nas curvas sem arrastar o esqueleto após desembarcar', async () => {
  const dados = readFileSync(new URL('../src/aventura/recursos/reserva.glb.gz', import.meta.url))
  const ciclo = new AbortController()
  const avatar = await vestirReserva(dados.toString('base64'), ciclo.signal)
  const casco = new Group(),
    remo = new Group(),
    g = avatar.grupo
  casco.add(remo)
  const mover = montarRemo(remo)
  const mao = (lado: string) =>
    g.getObjectByName(lado + 'HandProp')!.getWorldPosition(new Vector3())
  const encaixe = (z: number) => remo.localToWorld(new Vector3(0, 0.05, z))
  let min = Infinity,
    max = -Infinity
  try {
    for (let i = 0; i < 180; i++) {
      const t = i / 60
      casco.position.set(i, Math.sin(t) * 0.12, -610 + i)
      casco.rotation.set(0.05 * Math.cos(t), 3 * t, 0.08 * Math.sin(t), 'YXZ')
      g.position.copy(casco.localToWorld(new Vector3(0, 0.506, -0.85)))
      g.quaternion.copy(casco.quaternion)
      g.rotateY(Math.PI)
      avatar.animar(false, false, false, 1 / 60, 'sentado_no_barco')
      const neutro = mao('Right')
      mover(t, 4, false, avatar.maos)
      const d1 = mao('Left').distanceTo(encaixe(0.75))
      const d2 = mao('Right').distanceTo(encaixe(0.75 - 0.263 / remo.scale.z))
      expect(d1).toBeLessThan(0.002)
      expect(d2).toBeLessThan(0.002)
      const ponta = casco.worldToLocal(encaixe(-0.78455))
      min = Math.min(min, ponta.y)
      max = Math.max(max, ponta.y)
      const topo = casco.worldToLocal(encaixe(0.75))
      const borda = topo.clone().lerp(ponta, (0.54 - topo.x) / (ponta.x - topo.x))
      expect(borda.y).toBeGreaterThan(0.66)
      avatar.maos.restaurar()
      expect(mao('Right').distanceTo(neutro)).toBeLessThan(1e-6)
    }
    expect(min).toBeLessThan(0.03)
    expect(max).toBeGreaterThan(0.28)
    mover(0, 0, false, avatar.maos)
    const repouso = encaixe(-0.78455)
    mover(8, 4, true, avatar.maos)
    expect(encaixe(-0.78455).distanceTo(repouso)).toBeLessThan(1e-6)
  } finally {
    ciclo.abort()
  }
})
