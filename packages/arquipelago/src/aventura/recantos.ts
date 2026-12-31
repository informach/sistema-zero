import * as T from 'three'
import type { Adicionar, Colisor, Cubo, Mesh, Objeto, Shape, Solido, Terreno } from './contratos'
import type { Livro } from './jornada'
import { esconderijos, percurso, percursos, plantas } from './jornada'
import { pincel2D } from './recursos/canvas'

// Posições locais na ilha. Reserve o corredor inteiro antes de semear a mata.
export function prepararRecantos(i: number, put: Adicionar, safe: number[][]) {
  const p = percursos[i]!
  safe.push([p.x, p.z - 12, 18])
  for (const [, x, z] of esconderijos) if (z < -323 === !!i) safe.push([x, z + 700 * i, 3])
  for (const lado of [-1, 1]) {
    put('gancho', p.x + lado * 3.8, p.z + 2, 3.7, lado > 0 ? Math.PI : 0, 0.34)
    for (let j = 0; j < 7; j++) {
      const x = p.x + lado * (5 + 0.8 * Math.cos(j * 2))
      const z = p.z - j * 4.1
      put(i ? 'mush' : 'sunflower', x, z, 1.25 + (j % 3) * 0.28, i ? j : 0, i ? 0.55 : 0)
      put(
        i ? 'leaf' : 'flowers',
        x + lado * 1.8,
        z,
        i ? 0.85 : 0.6,
        i ? j : Math.PI / 2,
        i ? 0 : 0.82,
      )
      if (j % 3 === 1) put(i ? 'pine' : 'orchard', x + lado * 3.6, z, 6 + (j % 4), j, 0.12)
    }
  }
  put('setas', p.x - 3, p.z + 3, 2.65, 0.24, 0.25)
  if (!i) {
    safe.push([-79, 8, 14], [-92, -75, 14])
    put('carrinho', -89, 7, 1.4, 0.35, 0.76)
    put('caixaAboboras', -87, 4, 0.98, 0.24, 0.9)
    put('rega', -72.5, 7.7, 0.84, -0.4, 0.8)
    for (let j = 0; j < 3; j++) {
      put('colmeia', -66, 4 + j * 2.2, 1.8, -0.5, 0.85)
      put('aboboras', -93, 17 + j * 2.8, 0.98, -0.08, 0.8)
    }
    for (const lado of [-1, 1]) {
      put('gancho', -79 + lado * 7.8, 11.5, 3.6, lado > 0 ? Math.PI : 0, 0.4)
      for (let j = 0; j < 5; j++) {
        put('sunflower', -79 + lado * 7.8, 1 + j * 1.2, 1.64, j * 0.09)
        put('daisy', -79 + lado * 7.1, 1 + j * 1.2, 0.74, j * 0.09)
      }
    }
    put('setas', -134, 71, 2.4, 0.42, 0.27)
    put('setas', -95, 13, 2.2, 0.5, 0.25)
    put('setas', 117, 130, 2.3, 0.2, 0.23)
    put('setas', -84, -70, 2.2, 0.58, 0.25)
    put('cesto', -86, -73, 0.92, 0.25, 0.8)
  } else {
    safe.push([72, 135, 15], [-118, -128, 20])
    put('mesaBosque', 82, 131, 4.1, -0.42, 0.79)
    put('mesaBosque', 58, 135, 4.1, 0.42, 0.79)
    put('setas', 63, 137, 2.5, 0.37, 0.24)
    for (const lado of [-1, 1]) {
      put('gancho', 70 + lado * 7, 134, 4, lado > 0 ? Math.PI : 0, 0.4)
      put('sakura', 70 + lado * 11, 130, 8.5, lado, 0.12)
      for (let j = 0; j < 6; j++)
        put(j % 2 ? 'pink' : 'daisy', 70 + lado * (7 + j * 0.9), 141 + Math.sin(j), 0.83, j)
    }
    put('lampiao', -101, 57, 1, 0, 0.7)
    put('cesto', -105, 57, 0.91, 0.5, 0.72)
    put('setas', -92, -35, 2.7, 0.4, 0.36)
    put('setas', -133, -132, 2.7, 0.4, 0.36)
    for (let j = 0; j < 6; j++) {
      if (j === 3 || j === 4) continue
      put('mush', -27 + j * 7, -132, 1.6, 0)
      put('lampiao', -26 + j * 7, -132, 0.78, 0, 0.52)
    }
  }
}

function numero(j: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = pincel2D(c)
  ctx.beginPath()
  ctx.arc(64, 64, 59, 0, Math.PI * 2)
  ctx.fillStyle = '#002b71'
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.font = '900 84px system-ui'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.fillText(String(j || '↑'), 64, 94)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, transparent: true })
}

export function montarRecantos({
  scene,
  land,
  solid,
  shape,
  mesh,
  cube,
  paint,
  livro,
}: {
  scene: Objeto
  land: Terreno
  solid: Solido
  shape: Shape
  mesh: Mesh
  cube: Cubo
  paint: (c: number) => T.Material
  livro: Livro
}) {
  const numeros = Array.from({ length: 7 }, (_, j) => numero(j))
  const placa = new T.PlaneGeometry(1.36, 1.36)
  const pistas = percursos.map((p, i) => {
    const grupo = new T.Group()
    scene.add(grupo)
    const plataformas = percurso(i).map(({ x, z, h, largura }, j) => {
      const piso = land(x, z),
        y = piso + h
      // A tampa tem o mesmo contorno e a mesma altura do colisor do Rapier.
      solid(x, z, largura, largura, 0, false, piso, h + 0.08)
      const tampa = cube(grupo, x, y - 0.12, z, largura, 0.24, largura, 0xffcb30)
      cube(grupo, x, y - 0.26, z, largura - 0.06, 0.072, largura - 0.06, 0xfff4d4)
      const n = mesh(placa, numeros[j]!, x, y + 0.012, z, grupo)
      n.rotation.x = -Math.PI / 2
      n.castShadow = false
      if (j) {
        const base = shape('pedestal', x, piso - 0.15, z, 0.25, 0, grupo)
        base.scale.x *= (largura - 0.12) / (11.51 * 0.25)
        base.scale.z = base.scale.x
        base.scale.y *= (h - 0.12) / 0.25
      }
      return { x, y, z, largura, tampa }
    })
    const fim = plataformas[6]!
    const premio = shape('livro', fim.x, fim.y + 1.4, fim.z - 0.9, 0.2, 0, grupo)
    premio.rotation.x = 0.7
    for (const lado of [-1, 1]) {
      const x = fim.x + lado * 3.4
      const z = fim.z - 1.1
      const y = land(x, z)
      const h = i ? 6.3 : 5.7
      cube(grupo, x, y + h / 2, z, 0.54, h, 0.54, i ? 0x776696 : 0xac6741)
      solid(x, z, 0.54, 0.54, 0, false, y, h)
      for (const dy of [0.35, h - 0.7, h])
        cube(grupo, x, y + dy, z, 0.92, 0.35, 0.92, i ? 0xb8a4d6 : 0xffdd8c)
      shape(i ? 'lampiao' : 'flag2', x, y + h + 0.17, z, i ? 1.1 : 2.5, 0, grupo)
    }
    return { grupo, plataformas, p, premio }
  })
  const horta = new T.Group()
  scene.add(horta)
  const canteiros = [-83.3, -79, -74.7].map((x, j) => {
    const y = land(x, 6)
    solid(x, 6, 3.56, 1.8, 0, false, y, 0.79)
    const vaso = shape('horta', x, y, 6, 0.78, 0, horta)
    cube(horta, x, y + 0.53, 6, 3.23, 0.21, 1.48, 0x984e2a)
    const placaDoVaso = mesh(placa, numeros[j + 1]!, x, y + 0.55, 7.02, horta)
    placaDoVaso.scale.setScalar(0.54)
    placaDoVaso.rotation.x = -0.3
    const brotos = [-1, 0, 1].map((dx) => shape('grass', x + dx, y + 0.6, 6, 0.5, 0, horta))
    const maduras = ['carrots', 'tomato', 'couve'].map((id, k) => {
      const o = shape(id, x, y, 6, k === 1 ? 2.27 : 0.82, 0, horta)
      return o
    })
    return { vaso, brotos, maduras }
  })
  const barreiras: Colisor[] = []
  const festa = new T.Group()
  scene.add(festa)
  const piso = land(70, -566)
  shape('toalha', 70, piso + 0.06, -566, 0.14, Math.PI / 2, festa)
  shape('cesto', 69, piso + 0.2, -566, 1.16, 0.4, festa)
  const mesa = piso + 0.21
  shape('suco', 68.6, mesa, -564.9, 0.55, 0, festa)
  shape('suco', 71.7, mesa, -566.8, 0.55, 0, festa)
  shape('pao', 70, mesa, -567.3, 0.21, 0.12, festa)
  shape('banana', 70, mesa, -565.05, 0.34, -0.2, festa)
  shape('berry', 71.2, mesa, -565, 0.43, 0, festa)
  const colheita = [
    shape('cenoura', 69.7, mesa, -566, 0.25, 0.5, festa),
    shape('berry', 70.55, mesa, -566, 0.45, 0, festa),
    shape('folhas', 71.2, mesa, -566, 0.58, 0, festa),
  ]
  // A ovelha já vive junto à mesa. Deixe livres a entrada e a posição da foto.
  for (const [id, x, z, h] of [
    ['capi', 66.7, -566, 2],
    ['dog', 67.9, -568, 1.25],
    ['bunny', 69.5, -568.5, 1.3],
    ['squirrel', 71, -568.5, 1.25],
    ['deer', 65.3, -568.5, 2.5],
    ['panda', 74.6, -568, 1.85],
    ['duck', 73, -567.5, 1.12],
  ] as const) {
    shape(id, x, land(x, z), z, h, Math.atan2((70 - x) * 0.68, -563 - z), festa)
    const barreira = solid(x, z, h * 0.55, h * 0.49, 0, false, land(x, z), h)
    barreira.setEnabled(livro.piquenique)
    barreiras.push(barreira)
  }
  const livros = esconderijos.map(([id, x, z]) => {
    const y = land(x, z)
    const o = shape('livro', x, y + 1.12, z, 0.18, 0)
    o.rotation.x = 0.57
    const luz = mesh(
      new T.OctahedronGeometry(0.29),
      new T.MeshBasicMaterial({ color: 0xffcb30 }),
      x,
      y + 2.35,
      z,
    )
    return { id, o, luz, x, z }
  })
  function atualizar() {
    colheita.forEach((o, i) => {
      o.visible = (livro.colheitas[i] ?? 0) > 0
    })
    for (const b of barreiras)
      if (b.isEnabled() !== livro.piquenique) b.setEnabled(livro.piquenique)
    for (const [i, pista] of pistas.entries()) {
      pista.premio.visible = !livro.paginas.includes(i * 3)
      for (const [j, t] of pista.plataformas.entries())
        t.tampa.material = paint(
          j <= (livro.saltos[i] ?? 0)
            ? 0x009d79
            : j === (livro.saltos[i] ?? 0) + 1
              ? 0xffcb30
              : i
                ? 0x8051e8
                : 0x175bfa,
        )
    }
    for (const [j, c] of canteiros.entries()) {
      const atual = livro.canteiros[j]
      c.vaso.visible = atual?.etapa !== 2
      for (const o of c.brotos) o.visible = atual?.etapa === 1
      for (const [i, o] of c.maduras.entries())
        o.visible = atual?.etapa === 2 && plantas[i] === atual.planta
    }
  }
  function mostrar(x: number, z: number, aerea = -1) {
    horta.visible = aerea === 0 || Math.hypot(x + 79, z - 6) < 82
    festa.visible = livro.piquenique && (aerea === 1 || Math.hypot(x - 70, z + 566) < 90)
    for (const { id, o, luz, x: a, z: b } of livros)
      o.visible = luz.visible = !livro.paginas.includes(id) && Math.hypot(a - x, b - z) < 43
    for (const [i, { grupo, p }] of pistas.entries())
      grupo.visible = aerea === i || Math.hypot(x - p.x, z + 700 * i - p.z) < 123
  }
  atualizar()
  return { atualizar, mostrar, pistas }
}
