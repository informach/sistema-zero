import { expect, test } from 'bun:test'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { ALTURA_AVATAR } from '../src/aventura/motor'
import { apresentarPasseio } from '../src/aventura/parque/apresentar'

function cena(aspecto, cansado = false, reduce = false, inicioEscada) {
  const hero = new Group(),
    cam = new PerspectiveCamera(47, aspecto, 0.09, 480)
  const passo = (time) =>
    apresentarPasseio({
      ride: { type: 'escada', t: 0, cansado, inicioEscada },
      parque: { piso: 2.56 },
      hero,
      cam,
      opts: { reduce },
      time,
    })
  return { cam, hero, passo }
}
test('torre • pés e cabeça ficam entre a barra superior e a faixa de saída ao subir', () => {
  for (const aspecto of [390 / 770, 900 / 490, 844 / 320]) {
    for (const cansado of [true, false]) {
      const { cam, hero, passo } = cena(aspecto, cansado)
      const duracao = cansado ? 4.75 : 3.3
      const anterior = new Vector3()
      for (let i = 0; i <= 180; i++) {
        const t = duracao * (i / 180)
        passo(t)
        cam.updateMatrixWorld()
        if (i > 0) expect(anterior.distanceTo(cam.position)).toBeLessThan(0.09)
        anterior.copy(cam.position)
        for (const altura of [0, ALTURA_AVATAR]) {
          const ponto = hero.position.clone()
          ponto.y += altura
          ponto.project(cam)
          expect(Math.abs(ponto.x)).toBeLessThan(0.5)
          expect(Math.abs(ponto.y)).toBeLessThan(0.35)
          expect(Math.abs(ponto.z)).toBeLessThan(1)
        }
      }
      expect(hero.position.y).toBeCloseTo(2.56 + 9.06)
    }
  }
})
test('torre • a câmera acompanha a pausa e a opção de movimento reduzido mantém a chegada imediata', () => {
  const { cam, passo } = cena(1, true)
  passo(1.65)
  const inicio = cam.position.clone()
  passo(2.8)
  expect(cam.position.distanceTo(inicio)).toBeCloseTo(0)
  const reduzida = cena(0.6, true, true)
  reduzida.passo(0)
  expect(reduzida.hero.position.y).toBeCloseTo(2.56 + 9.06)
})

test('o último degrau leva continuamente à abertura da passarela', () => {
  const { hero, passo } = cena(1.6, false, false, { x: 122, z: -102 })
  const antes = new Vector3()
  for (let i = 0; i <= 198; i++) {
    passo(i / 60)
    if (!i) expect(hero.position.z).toBe(-102)
    if (i) expect(hero.position.distanceTo(antes)).toBeLessThan(0.08)
    if (hero.position.z <= -105.4) expect(hero.position.y).toBeCloseTo(2.56 + 9.06)
    antes.copy(hero.position)
  }
  expect(hero.position.z).toBeCloseTo(-106.6)
  expect(hero.position.x).toBe(122)
})
