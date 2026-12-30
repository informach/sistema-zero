import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { SkinnedMesh, Vector3 } from 'three'
import clipes from '../src/aventura/apresentacao/clipes.json'
import { vestirReserva } from '../src/aventura/avatar'

const compacto = readFileSync(new URL('../src/aventura/recursos/reserva.glb.gz', import.meta.url))
test('reserva tem a mesma lista de poses e dispensa o catálogo e o atlas', () => {
  const glb = gunzipSync(compacto)
  const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)))
  expect(json.animations.map((a: { name: string }) => a.name)).toEqual(clipes)
  expect(json.buffers).toEqual([{ byteLength: expect.any(Number) }])
  expect(json.images).toBeUndefined()
  expect(json.skins).toHaveLength(1)
  expect(compacto.length).toBeLessThan(710000)
})
test('reserva anima as articulações e apoia os pés em todos os degraus', async () => {
  const ciclo = new AbortController()
  const modelo = await vestirReserva(compacto.toString('base64'), ciclo.signal)
  try {
    const g = modelo.grupo
    let malhas = 0
    g.traverse((o) => {
      if (o instanceof SkinnedMesh) malhas++
    })
    expect(malhas).toBeGreaterThanOrEqual(7)
    const pe = g.getObjectByName('LeftFoot')!
    const inicio = pe.getWorldPosition(new Vector3())
    const quadril = g.getObjectByName('Hips')!
    for (let i = 0; i < 45; i++) modelo.animar(false, false, false, 1 / 60, 'sentado')
    for (const altura of [0.69, 0.91, 0.55, 0.74, 1.01]) {
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        g.rotation.set(0, a, 0, 'YXZ')
        g.position.set(112, altura + 3, -108.4)
        modelo.sentarNaSuperficie()
        expect(quadril.getWorldPosition(new Vector3()).y).toBeCloseTo(3 + altura + 0.07, 4)
      }
    }
    for (let i = 0; i <= 180; i++) {
      g.rotation.set(0, Math.PI, 0, 'YXZ')
      g.position.set(122, 3 + (i * 9.1) / 180, -104.5)
      modelo.animar(false, false, false, 1 / 60, 'subir_escada')
      modelo.subirDegraus((i * 21) / 180, -1, 0.15)
      expect(Math.abs(g.position.y + modelo.alturaDaSola() - (3 + (i * 9.1) / 180))).toBeLessThan(
        0.001,
      )
    }
    expect(pe.getWorldPosition(new Vector3()).distanceTo(inicio)).toBeGreaterThan(1)
    for (const nome of clipes) {
      for (let i = 0; i < 36; i++) modelo.animar(false, false, false, 1 / 60, nome)
      expect(Number.isFinite(modelo.alturaDaSola())).toBe(true)
    }
  } finally {
    ciclo.abort()
    modelo.soltar()
  }
}, 30000)

test('altura da sola coincide com a transformação completa dos vértices em todos os clipes', async () => {
  const ciclo = new AbortController()
  const { grupo, animar, alturaDaSola } = await vestirReserva(
    compacto.toString('base64'),
    ciclo.signal,
  )
  try {
    const p = new Vector3()
    const pontos: Array<[SkinnedMesh, number]> = []
    grupo.updateMatrixWorld(true)
    grupo.traverse((o) => {
      if (!(o instanceof SkinnedMesh)) return
      for (let j = 0; j < o.geometry.getAttribute('position').count; j++) {
        if (o.getVertexPosition(j, p).applyMatrix4(o.matrixWorld).y <= 1.62 * 0.085)
          pontos.push([o, j])
      }
    })
    expect(pontos.length).toBeGreaterThan(50)
    for (const pose of clipes) {
      for (let fase = 0; fase < 5; fase++) {
        grupo.rotation.set(fase * 0.08, fase * 1.2, 0.03 * fase)
        grupo.position.set(-12, 4 + fase, -700)
        for (let i = 0; i < 10; i++) animar(false, false, false, 1 / 60, pose)
        const medido = alturaDaSola()
        let exato = Infinity
        for (const [o, j] of pontos)
          exato = Math.min(exato, o.getVertexPosition(j, p).applyMatrix4(o.matrixWorld).y)
        expect(medido).toBeCloseTo(exato - grupo.position.y, 7)
      }
    }
  } finally {
    ciclo.abort()
  }
}, 30000)
