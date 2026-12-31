import { expect, test } from 'bun:test'
import R from '@dimforge/rapier3d-compat'
import { desenharMedidas, ehSensor, marcarSensor } from '../src/aventura/diagnostico/formas'
import { CORPO } from '../src/aventura/fisica/corpo'
import { MundoDasIlhas } from '../src/aventura/fisica/mundo'

test('a sonda exclui sensores e a própria cápsula e não altera a simulação', async () => {
  await R.init()
  const w = new MundoDasIlhas()
  try {
    const { body } = w.criarAvatar()
    w.createCollider(R.ColliderDesc.cuboid(3, 0.5, 3).setTranslation(0, -0.5, 0))
    const sensor = w.createCollider(
      R.ColliderDesc.ball(0.1).setSensor(true).setTranslation(0, 0.25, 0),
    )
    w.sincronizar()
    const antes = body.translation()
    const linhas: number[][] = []
    const gravar = (a: number[], b: number[], ...cor: number[]) => {
      linhas.push([...a, ...b, ...cor])
    }
    expect(ehSensor(sensor)).toBeTrue()
    expect(ehSensor(body)).toBeFalse()
    marcarSensor(sensor, gravar)
    expect(linhas).toHaveLength(2)
    const d = desenharMedidas(
      w,
      body,
      (x, z) => (x === 0 && z === 0 ? -1 : 1),
      { p: [0, 0, 0], v: [4, 0, 0], apoio: true },
      gravar,
    )
    expect(d).toBeCloseTo(CORPO.doCentroAoPe, 5)
    expect(linhas).toHaveLength(7)
    expect(linhas[5]?.[3]).toBe(1)
    expect(body.translation()).toEqual(antes)
  } finally {
    w.free()
  }
})
