import * as T from 'three'
import type {
  Adicionar,
  Cubo,
  Mesh,
  Objeto,
  Ponto,
  Posicao,
  Shape,
  Solido,
  Terreno,
} from './contratos'
import { pincel2D } from './recursos/canvas'
import type { Sinais } from './sinais'
import { lugares, modelo } from './sinais'

export const tintas = [0x165bff, 0x794cdb, 0xd14363, 0x00895e]
export const desenhos = ['Sol', 'Flor', 'Lua', 'Estrela']
const destaque = [0xffad26, 0xe95474, 0x55e1e7, 0xaa78ff]
const bases = [0x2787a2, 0xb9633f, 0x454196, 0x7c5199]
const { cos, sin, PI } = Math

export function jardins(
  i: number,
  put: Adicionar,
  safe: number[][],
  dot: (x: number, z: number, w: number, d: number, c: string) => void,
) {
  for (let n = i * 2; n < i * 2 + 2; n++) {
    const { x, z } = lugares[n]!
    safe.push([x, z - 4, 16])
    const p = (id: string, a: number, b: number, h: number, g = 0, c = 0) =>
      put(id, x + a, z + b, h, g, c, 0, 62)
    dot(x, z - 4, 11, 9, ['#f7c582', '#a3cd47', '#509d7c', '#a3b067'][n]!)
    dot(x, z - 3, 7, 6, ['#ffe1a0', '#efd681', '#77b490', '#d4c6a1'][n]!)
    for (const lado of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const dx = lado * (5.8 + 0.6 * cos(j)),
          dz = -7.6 + j * 1.7
        dot(x + dx, z + dz, 1.3, 1.4, ['#ffd486', '#abd042', '#60a97c', '#abbf77'][n]!)
        p(['grass', 'daisy', 'leaf', 'pink'][n]!, dx, dz, 0.5 + 0.2 * cos(j * 2), j)
        p(
          ['rock', 'sunflower', 'mush', 'magenta'][n]!,
          dx + lado * 0.7,
          dz + 0.35,
          0.66 + 0.24 * sin(j),
          j,
        )
      }
      p(['palm', 'orchard', 'pine', 'fantasia'][n]!, lado * 8.4, -6.7, 8 + lado, lado, 0.14)
      p(['palm', 'sakura', 'pine2', 'sakura'][n]!, lado * 11, -8, 11 - lado, lado, 0.13)
      p(
        ['post', 'gancho', 'lanterna', 'lanternas'][n]!,
        lado * 5.3,
        0,
        n === 2 ? 2 : 3.5,
        lado > 0 ? PI : 0,
        0.3,
      )
      for (let j = 0; j < 3; j++)
        p(
          ['palm', 'tree', 'pine', 'fantasia'][n]!,
          lado * (3 + j * 4),
          -13 - (j % 2),
          8 + j + lado * 1.2,
          j,
          0.14,
        )
    }
    if (n === 0) {
      p('praieira', -7, -10, 4.6, 0.52, 0.72)
      p('siri', 4.85, -4, 0.54, -0.9, 0.65)
      p('siri', -4.95, -3.7, 0.42, 0.87, 0.65)
      p('boat', 6.3, -10.2, 2, -0.68, 0.78)
      p('surf', -12, -1, 6.4, 0.92, 0.7)
    } else if (n === 1) {
      p('rodaVento', -5, -10, 10, 0.23, 0.47)
      p('pipa', 5, -9, 5, -0.54, 0.6)
      for (const lado of [-1, 1]) p('girassois', lado * 10, -2, 2.2, lado * 0.16, 0.92)
    } else if (n === 2) {
      p('varal', 0, -9.6, 6)
      for (const lado of [-1, 1]) {
        p('lanternas', lado * 6, -8, 4.6, -lado * 0.24, 0.2)
        p('lanterna', lado * 4.6, -9.6, 1.4, 0, 0.6)
      }
    } else {
      p('casaLilas', -5.1, -11.4, 7.3, 0.53, 0.7)
      p('fantasia', 3.5, -9.6, 9, -0.42, 0.16)
      p('azul', 4.6, -6, 1.6, -0.4, 0.45)
      p('magenta', -4.7, -5.1, 1.7, 0.2, 0.53)
    }
  }
}

// Uma textura por bandeira. A mesma pintura aparece nos dois lotes e no Farol.
function tecido() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 176
  const ctx = pincel2D(canvas)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  function pintar({ cor, simbolo }: NonNullable<Sinais['bandeira']>) {
    ctx.fillStyle = '#' + tintas[cor]!.toString(16).padStart(6, '0')
    ctx.fillRect(0, 0, 256, 176)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 7
    ctx.strokeRect(9, 9, 238, 158)
    ctx.fillStyle = '#ffce38'
    const disco = (x: number, y: number, r: number) => {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, PI * 2)
      ctx.fill()
    }
    if (simbolo === 2) {
      disco(128, 88, 55)
      ctx.fillStyle = '#' + tintas[cor]!.toString(16).padStart(6, '0')
      disco(151, 74, 46)
    } else if (simbolo === 1) {
      for (let j = 0; j < 6; j++)
        disco(128 + 35 * cos((j * PI) / 3), 88 + 35 * sin((j * PI) / 3), 20)
      ctx.fillStyle = '#fff'
      disco(128, 88, 20)
    } else {
      const n = simbolo ? 10 : 20
      ctx.beginPath()
      for (let j = 0; j < n; j++) {
        const r = j % 2 ? (simbolo ? 28 : 41) : 61
        ctx.lineTo(128 + r * sin((2 * PI * j) / n), 88 - r * cos((2 * PI * j) / n))
      }
      ctx.fill()
    }
    map.needsUpdate = true
  }
  return { material, pintar }
}

export function montarSinais({
  scene,
  land,
  solid,
  shape,
  mesh,
  cube,
  paint,
  sinais,
}: {
  scene: Objeto
  land: Terreno
  solid: Solido
  shape: Shape
  mesh: Mesh
  cube: Cubo
  paint: (cor: number) => T.Material
  sinais: Sinais
}) {
  const disco = new T.CylinderGeometry(1, 1, 1, 24)
  const esfera = new T.SphereGeometry(1, 12, 9)
  const luz = new T.MeshBasicMaterial({ color: 0xffed86 })
  const halo = document.createElement('canvas')
  halo.width = halo.height = 64
  const pincel = pincel2D(halo)
  const brilho = pincel.createRadialGradient(32, 32, 0, 32, 32, 32)
  brilho.addColorStop(0, '#fff5cfaa')
  brilho.addColorStop(0.35, '#ffda8544')
  brilho.addColorStop(1, '#ffda8500')
  pincel.fillStyle = brilho
  pincel.fillRect(0, 0, 64, 64)
  const aura = new T.SpriteMaterial({
    map: new T.CanvasTexture(halo),
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const globos = [0xffe273, 0xff7857, 0x74eeea].map((color) => new T.MeshBasicMaterial({ color }))
  const festa = new T.MeshBasicMaterial({ color: 0xfffcbd })
  const bola = (pai: Objeto, x: number, y: number, z: number, r: number, mat: T.Material) => {
    const o = mesh(esfera, mat, x, y, z, pai)
    o.scale.setScalar(r)
    o.castShadow = false
    return o
  }
  const tecidoUnico = tecido()
  const pano = new T.PlaneGeometry(1.8, 1.24)
  const mastros = (
    [
      [-5, 54],
      [-5, -636],
      [14, -15],
    ] as const
  ).map(([x, z], i) => {
    const y = land(x, z),
      h = i === 2 ? 5.4 : 3.85
    const grupo = new T.Group()
    scene.add(grupo)
    cube(grupo, x, y + h / 2, z, 0.13, h, 0.13, 0x8e572a)
    bola(grupo, x, y + h, z, 0.15, paint(0xffbc20))
    mesh(pano, tecidoUnico.material, x + 0.93, y + h - 0.83, z, grupo)
    const base = solid(x, z, 0.24, 0.24, 0, false, y, h)
    return { grupo, base, x, z }
  })
  const aereo = shape('aerostato', 10, land(10, -23) + 16, -24, 6, -1.3)
  // A cabine e o passageiro usam o mesmo referencial. O corpo que colide
  // com a ilha permanece no chão até o pouso.
  const voo = new T.Group()
  scene.add(voo)
  shape('aerostato', 0, 3.3, 0, 5.1, -1.43, voo)
  cube(voo, 0, -0.16, 0, 2.45, 0.32, 1.85, 0x965224)
  for (const lado of [-1, 1]) {
    cube(voo, 0, 0.25, lado * 0.87, 2.46, 0.52, 0.11, 0xfbaf43)
    cube(voo, 0, 0.54, lado * 0.87, 2.52, 0.09, 0.14, 0x633741)
    cube(voo, lado * 1.16, 0.25, 0, 0.12, 0.52, 1.76, 0xfe8a35)
    for (const f of [-1, 1]) cube(voo, lado * 1.15, 2.25, f * 0.83, 0.075, 4.5, 0.075, 0x693e32)
  }
  const brasao = mesh(pano, tecidoUnico.material, 0, 0.05, 0.95, voo)
  brasao.scale.setScalar(0.48)
  function voar(cam: T.PerspectiveCamera, hero: Objeto, u: Posicao, t: number, reduzir: boolean) {
    const fase = reduzir ? 0 : t * 0.43
    const dx = 3.5 * sin(fase)
    const altura = u.y + 10.6 + 0.45 * sin(fase * 1.9)
    voo.visible = true
    voo.position.set(u.x + dx, altura, u.z + 8)
    hero.position.copy(voo.position)
    hero.rotation.y = 0.22
    const distancia = Math.max(cam.aspect > 1.9 ? 23 : 18, 12.5 / cam.aspect)
    cam.position.set(u.x + dx + distancia * 0.21, altura + distancia * 0.47, u.z + 8 + distancia)
    cam.lookAt(u.x + dx, altura + 2.8, u.z + 8)
  }
  const paisagens = lugares.map(({ x, z: local, segredo }, i) => {
    const z = local - (i >= 2 ? 700 : 0),
      y = land(x, z)
    const raiz = new T.Group()
    scene.add(raiz)
    raiz.position.set(x, y, z)
    const elementos = [-3, 0, 3].map((dx, j) => {
      const p = new T.Group()
      p.position.set(dx, 0, -4.2)
      raiz.add(p)
      const base = mesh(disco, paint(bases[i]!), 0, 0.39, 0, p)
      base.scale.set(1.09, 0.78, 1.09)
      const borda = mesh(disco, paint(0xffdda1), 0, 0.8, 0, p)
      borda.scale.set(1.15, 0.17, 1.15)
      solid(x + dx, z - 4.2, 1.88, 1.88, 0, false, y, 0.98)
      const ponta = bola(p, 0, 0.45, 1.06, 0.18, paint(0xffcb30))
      const partes = []
      const eixo = new T.Group()
      p.add(eixo)
      if (i === 0) {
        const placa = mesh(disco, paint(0x238dac), 0, 1.96, 0, p)
        placa.rotation.x = PI / 2
        placa.scale.set(1.16, 0.23, 1.16)
        const aro = mesh(new T.TorusGeometry(1.12, 0.08, 6, 28), paint(0xffecac), 0, 1.96, 0.12, p)
        aro.castShadow = false
      }
      if (i === 1) {
        cube(p, 0, 1.74, -0.12, 0.15, 1.84, 0.15, 0x874527)
        eixo.position.y = 2.37
        bola(eixo, 0, 0, 0.18, 0.23, paint(0xffc734))
      }
      if (i === 2) {
        cube(p, 0, 2.16, -0.48, 0.16, 2.67, 0.16, 0x5d3640)
        cube(p, 0, 3.4, 0, 0.16, 0.14, 1.33, 0x874527)
        cube(p, 0, 2.2, 0.28, 0.045, 2.4, 0.045, 0x673728)
      }
      if (i < 3)
        solid(x + dx, z - 4.2, i ? 0.23 : 1.98, 0.34, 0, false, y + 0.86, i === 2 ? 2.7 : 2.24)
      for (let k = 0; k < 3; k++) {
        const gr = new T.Group()
        eixo.add(gr)
        if (i === 0) {
          const s = shape('estrelaMar', 0, 0, 0, 0.106, 0, gr)
          s.rotation.x = PI / 2
        } else if (i === 1) {
          const cor = [0xe34359, 0x0aabc6, 0xff9d12][j]!
          cube(gr, 0, 0.61, 0, 0.42, 0.97, 0.12, cor)
          cube(gr, 0, 0.96, 0.02, 0.43, 0.17, 0.14, 0xffecb9)
        } else if (i === 2) {
          gr.position.set(0, 2.94 - k * 0.81, 0.28)
          const globo = bola(gr, 0, 0, 0, 0.4, globos[j]!)
          globo.scale.y = 0.34
          const luzSuave = new T.Sprite(aura)
          luzSuave.scale.setScalar(1.85)
          luzSuave.position.z = 0.12
          gr.add(luzSuave)
          for (const h of [-0.33, 0.33]) cube(gr, 0, h, 0, 0.29, 0.11, 0.27, 0x70424d)
        } else {
          gr.position.set([0, -0.64, 0.64][k]!, 0.88, k ? 0.31 : -0.12)
          const haste = mesh(disco, paint(0xffebcf), 0, k ? 0.34 : 0.67, 0, gr)
          haste.scale.set(0.15, k ? 0.7 : 1.34, 0.15)
          const topo = bola(
            gr,
            0,
            k ? 0.78 : 1.51,
            0,
            k ? 0.48 : 0.73,
            paint([0xf05278, 0x6669de, 0xfca72c][j]!),
          )
          topo.scale.y *= 0.78
          for (let l = -1; l <= 1; l++)
            bola(
              gr,
              l * 0.28,
              k ? 0.91 : 1.71,
              (k ? 0.42 : 0.66) - Math.abs(l) * 0.09,
              0.093,
              paint(0xfff9e6),
            )
        }
        partes.push(gr)
      }
      return { eixo, partes, ponta, borda }
    })
    const presente = new T.Group()
    if (i === 1) {
      // A pipa sobe junto com as fitas quando as pás voltam a girar.
      const pipa = new T.Group()
      presente.add(pipa)
      pipa.position.set(3.95, 3.49, -4.9)
      pipa.rotation.z = -0.39
      for (let a = 0; a < 4; a++) {
        const geo = new T.BufferGeometry()
        geo.setAttribute(
          'position',
          new T.Float32BufferAttribute([0, 0, 0, 0.85, 0, 0, 0, 0.85, 0], 3),
        )
        const tecido = mesh(
          geo,
          new T.MeshBasicMaterial({ color: destaque[a], side: T.DoubleSide }),
          0,
          0,
          0,
          pipa,
        )
        tecido.rotation.z = (a * PI) / 2
      }
      for (let a = 0; a < 7; a++) {
        const fita = cube(
          pipa,
          0.13 * sin(a),
          -0.93 - a * 0.21,
          0,
          0.105,
          0.28,
          0.045,
          destaque[a % 4]!,
        )
        fita.rotation.z = 0.53 * cos(a)
      }
    }
    raiz.add(presente)
    for (let k = 0; k < 16; k++) {
      const a = k * 2.31
      const o = bola(
        presente,
        cos(a) * 5.5,
        1.4 + (3.8 * (k % 5)) / 5,
        -5 + sin(a) * 3.4,
        0.055 + 0.034 * (k % 3),
        k % 2 ? luz : festa,
      )
      o.scale.y *= 1.35
    }
    const [sx, lz] = segredo,
      sz = lz - (i >= 2 ? 700 : 0)
    const animal = new T.Group()
    scene.add(animal)
    animal.position.set(sx, land(sx, sz), sz)
    shape(
      ['tartaruga', 'bird', 'sapo', 'bunny'][i]!,
      0,
      0,
      0,
      [0.46, 1.07, 0.85, 1.2][i]!,
      0,
      animal,
    )
    const estrela = mesh(new T.OctahedronGeometry(0.25), luz, 0, 1.96, 0, animal)
    const corpo = solid(
      sx,
      sz,
      i ? 0.65 : 1.6,
      i ? 0.58 : 1.15,
      0,
      false,
      land(sx, sz),
      i ? 1.1 : 0.52,
    )
    return { raiz, elementos, presente, animal, estrela, corpo }
  })
  function atualizar() {
    if (sinais.bandeira) tecidoUnico.pintar(sinais.bandeira)
    for (const { base } of mastros) base.setEnabled(!!sinais.bandeira)
    for (const [i, { elementos, presente, corpo, estrela }] of paisagens.entries()) {
      const atual = sinais.lugares[i]
      const alvo = modelo(i, atual?.variacao ?? 0)
      const pronto = sinais.acesos.includes(i)
      presente.visible = pronto
      corpo.setEnabled(pronto)
      estrela.visible = !sinais.lembrancas.includes(i)
      for (const [j, { partes, ponta, borda }] of elementos.entries()) {
        const n = atual?.valores[j] ?? 1
        ponta.material = atual && n === alvo[j] ? luz : paint(0x362b51)
        borda.material = paint(atual && n === alvo[j] ? 0x37e6a5 : 0xffdda1)
        for (const [k, o] of partes.entries()) {
          o.visible = k < n
          if (i === 1) o.rotation.z = (2 * PI * k) / n
          if (i === 0) {
            const a = (2 * PI * k) / n
            o.position.set(n > 1 ? sin(a) * 0.55 : 0, 1.96 + (n > 1 ? cos(a) * 0.55 : 0), 0.21)
          }
        }
      }
    }
  }
  function mostrar(u: Ponto, t: number, reduzir: boolean, aerea = -1) {
    const emVista = (z: number) => aerea === (z < -323 ? 1 : 0)
    voo.visible = false
    for (const { grupo, x, z } of mastros)
      grupo.visible = !!sinais.bandeira && (emVista(z) || Math.hypot(u.x - x, u.z - z) < 88)
    const tempo = reduzir ? 0 : t
    aereo.visible = !!sinais.bandeira && (aerea === 0 || Math.hypot(u.x - 10, u.z + 23) < 142)
    if (aereo.visible) {
      aereo.position.x = 23 + cos(tempo * 0.18) * 6
      aereo.position.y = land(10, -23) + 15 + sin(tempo * 0.54)
    }
    for (const [i, { raiz, elementos, presente, animal, estrela }] of paisagens.entries()) {
      raiz.visible =
        emVista(raiz.position.z) || Math.hypot(u.x - raiz.position.x, u.z - raiz.position.z) < 85
      const d = Math.hypot(u.x - animal.position.x, u.z - animal.position.z)
      animal.visible = sinais.acesos.includes(i) && d < 55
      if (animal.visible) {
        estrela.position.y = 1.96 + sin(tempo * 2) * 0.15
        estrela.rotation.y = tempo
        if (d > 1 && d < 10)
          animal.rotation.y = Math.atan2(u.x - animal.position.x, u.z - animal.position.z)
      }
      if (!raiz.visible) continue
      presente.position.y = sin(tempo * 1.7) * 0.36
      if (i === 1)
        for (const { eixo } of elementos) eixo.rotation.z = presente.visible ? -tempo * 1.6 : 0
    }
  }
  atualizar()
  return { atualizar, mostrar, voar }
}
