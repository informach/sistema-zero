import { expect, test } from 'bun:test'
import { BoxGeometry, Group, PerspectiveCamera, Scene } from 'three'
import { construirParque } from '../src/aventura/brinquedos'
import { atracoes } from '../src/aventura/passeios'

test('a câmera e o avatar percorrem todas as atrações e voltam ao embarque', () => {
  const scene = new Scene()
  const modelo = new BoxGeometry(1, 1, 1).translate(0, 2, 0)
  const obstaculos = []
  const parque = construirParque({
    scene,
    land: () => 6,
    baloes: modelo,
    solid: (x, z, w, d) => {
      const o = {
        x,
        z,
        w,
        d,
        ativo: true,
        setEnabled(valor) {
          this.ativo = valor
        },
      }
      obstaculos.push(o)
      return o
    },
  })
  const bosque = { x: -90, z: -739 }
  parque.mostrar(bosque, false, 0)
  expect(scene.children.filter((o) => o.visible).length).toBe(2)
  parque.mostrar(bosque, false, 1)
  expect(scene.children.some((o) => o.visible)).toBe(false)
  parque.mostrar(bosque, false)
  expect(scene.children.some((o) => o.visible)).toBe(false)
  parque.mostrar({ x: 80, z: -30 }, false)
  expect(scene.children.filter((o) => o.visible).length).toBe(2)
  const hero = new Group()
  const cam = new PerspectiveCamera(47, 1, 0.09, 480)
  for (const a of atracoes) {
    expect(
      obstaculos.some(
        ({ x, z, w, d }) => Math.abs(a.x - x) < w / 2 + 0.44 && Math.abs(a.z - z) < d / 2 + 0.44,
      ),
    ).toBe(false)
    for (const aspect of [0.4, 0.65, 1, 1.7, 2.6]) {
      cam.aspect = aspect
      cam.updateProjectionMatrix()
      for (const fixa of [true, false]) {
        parque.animar(a.id, 0, 0, hero, cam, fixa)
        const inicio = hero.position.clone(),
          olhar = cam.position.clone()
        let distancia = 0
        for (let k = 1; k <= 100; k++) {
          parque.animar(a.id, k / 100, 0, hero, cam, fixa)
          cam.updateMatrixWorld()
          const alvo = hero.position.clone()
          alvo.y += 1.15
          alvo.project(cam)
          expect(Math.abs(alvo.x)).toBeLessThan(0.95)
          expect(Math.abs(alvo.y)).toBeLessThan(0.7)
          expect(Math.abs(alvo.z)).toBeLessThan(1)
          expect(hero.position.y).toBeGreaterThan(6)
          expect(hero.quaternion.length()).toBeCloseTo(1)
          expect(cam.position.distanceTo(hero.position)).toBeGreaterThan(2)
          if (fixa) expect(cam.position.distanceTo(olhar)).toBe(0)
          distancia = Math.max(distancia, inicio.distanceTo(hero.position))
        }
        expect(distancia).toBeGreaterThan(1)
        if (a.id !== 'toboga') expect(hero.position.distanceTo(inicio)).toBeLessThan(0.02)
      }
    }
  }
  const estante = obstaculos.find((o) => o.x === 102 && o.z === -106)
  parque.abrir(true)
  expect(estante.ativo).toBe(false)
  parque.abrir(false)
  expect(estante.ativo).toBe(true)
})

test('os seis carros seguem a tangente local em 3 voltas e o passageiro permanece no encaixe', () => {
  const scene = new Scene()
  const parque = construirParque({
    scene,
    land: () => 6.2,
    baloes: new BoxGeometry(1, 1, 1),
    solid: () => ({ setEnabled() {} }),
  })
  const raiz = scene.children[0],
    hero = new Group(),
    cam = new PerspectiveCamera()
  for (const transladar of [false, true]) {
    if (transladar) {
      raiz.position.set(-13, 12.45, 33)
      raiz.rotation.y = 0.67
    }
    for (const [id, total, lugar] of [
      ['montanha', 2, 0],
      ['trem', 4, 1],
    ]) {
      const carros = Array.from({ length: total }, (_, j) =>
        raiz.getObjectByName(id + '-carro-' + j),
      )
      const eixo = carros[lugar].getObjectByName('encaixe-passageiro')
      const pose = (t) => {
        parque.animar(id, (t + 1) % 1, 0, hero, cam, false)
        return carros.map((c) => c.getWorldPosition(hero.position.clone()))
      }
      let erro = 0,
        dist = 0,
        alinha = 1,
        vertical = 1
      for (let i = 0; i < 3000; i++) {
        const f = i / 1000,
          a = pose(f - 0.0001),
          b = pose(f + 0.0001)
        parque.animar(id, f % 1, 0, hero, cam, false)
        erro = Math.max(
          erro,
          hero.quaternion.angleTo(eixo.getWorldQuaternion(hero.quaternion.clone())),
        )
        dist = Math.max(
          dist,
          hero.position.distanceTo(eixo.getWorldPosition(hero.position.clone())),
        )
        carros.forEach((c, j) => {
          const frente = c.getWorldDirection(hero.position.clone())
          alinha = Math.min(alinha, frente.dot(b[j].sub(a[j]).normalize()))
          vertical = Math.min(vertical, c.up.clone().applyQuaternion(c.quaternion).y)
        })
      }
      expect(erro).toBeLessThan(Math.PI / 180)
      expect(dist).toBeLessThan(0.02)
      expect(alinha).toBeGreaterThan(0.9998)
      expect(vertical).toBeGreaterThan(id === 'trem' ? 0.999 : 0.6)
    }
  }
})

test('fachada, alas e passarela continuam montadas ao entrar e subir', () => {
  const scene = new Scene()
  const parque = construirParque({
    scene,
    land: () => 6,
    baloes: new BoxGeometry(),
    solid: () => ({ setEnabled() {} }),
  })
  function malhas(torre, z) {
    parque.mostrar({ x: 112, z }, torre)
    const visiveis = []
    scene.traverseVisible((o) => {
      if (o.isMesh) visiveis.push(o.id)
    })
    return visiveis
  }
  const inicial = malhas(false, -82)
  expect(inicial.length).toBeGreaterThan(10)
  expect(malhas(false, -96)).toEqual(inicial)
  expect(malhas(true, -108)).toEqual(inicial)
})
test('o trilho fica à frente do passageiro e a câmera aceita giro sem mudar o assento', () => {
  const parque = construirParque({
    scene: new Scene(),
    land: () => 6,
    baloes: new BoxGeometry(),
    solid: () => ({ setEnabled() {} }),
  })
  const hero = new Group()
  const cam = new PerspectiveCamera(47, 1.6, 0.09, 480)
  for (const id of ['trem', 'montanha'])
    for (let j = 0; j < 60; j++) {
      parque.animar(id, j / 60, 0, hero, cam, false, 1)
      const assento = hero.position.clone(),
        antes = cam.position.clone()
      const frente = hero.getWorldDirection(assento.clone())
      frente.y = 0
      expect(assento.clone().sub(antes).dot(frente)).toBeGreaterThan(1)
      parque.animar(id, j / 60, 0, hero, cam, false, 1, false, 0.4, 1)
      expect(cam.position.distanceTo(antes)).toBeGreaterThan(1)
      expect(hero.position.distanceTo(assento)).toBeLessThan(1e-6)
    }
})
