import type { Brinquedo } from './passeios'

type Apoio = [number, number, number, number, number?, T.Quaternion?]
type Amostrar = (fracao: number, indice?: number) => Apoio

import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LAGUINHO } from './aguas'
import type * as C from './contratos'
import { percorrerEscorregador, rampa } from './escorregador'
import { lagoDoBarco } from './lagoParque'
import { RECUO_OBSTACULO } from './motor'
import { montarAcessos } from './parque/acessos'
import { cavalinhos, cestos } from './parque/exploracao'
import { apoioLocal } from './parque/referencial'
import { atracoes } from './passeios'
import { montarLona } from './pulaPula'

const { PI, cos, sin } = Math,
  volta = 2 * PI
const V = T.Vector3
const azul = 0x185df6,
  mar = 0x123563,
  mel = 0xffbb19,
  coral = 0xf34e65,
  neve = 0xfff4cf,
  verde = 0x00b59b,
  roxo = 0x7846df
const cores = [coral, mel, verde, azul, roxo, 0xff7997]
function grupo(pai: C.Objeto, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  pai.add(o)
  o.position.set(x, y, z)
  return o
}

// Cada parte rígida vira uma malha. Cabines, carrinhos e rodas preservam seus próprios pivôs.
// Os ensaios de geometria consomem a mesma sequência de forma síncrona.
export function construirParque(cena: Parameters<typeof construirAtracoes>[0]) {
  const partes = construirAtracoes(cena)
  let passo = partes.next()
  while (!passo.done) passo = partes.next()
  return passo.value
}
export function* construirAtracoes({
  scene,
  solid,
  land,
  baloes,
  origem = { x: 0, z: 0, angulo: 0 },
}: {
  scene: T.Scene
  solid: C.Solido
  land: C.Terreno
  baloes: T.BufferGeometry
  origem?: C.Ponto & { angulo: number }
}) {
  const tinta = new T.MeshLambertMaterial({ vertexColors: true })
  const partes = new Map<T.Group, T.BufferGeometry[]>()
  function peca(
    pai: T.Group,
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    q?: T.Quaternion,
  ) {
    if (!partes.has(pai)) partes.set(pai, [])
    const geo = g.index ? g.toNonIndexed() : g
    if (g !== geo) g.dispose()
    geo.deleteAttribute('uv')
    if (q) geo.applyQuaternion(q)
    geo.translate(x, y, z)
    const rgb = new Float32Array(geo.getAttribute('position').count * 3),
      cor = new T.Color(c)
    for (let i = 0; i < rgb.length; i += 3) cor.toArray(rgb, i)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    partes.get(pai)!.push(geo)
  }
  function caixa(
    p: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    peca(p, new T.BoxGeometry(w, h, d), c, x, y, z)
  }
  function disco(
    p: T.Group,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
    topo = r,
    n = 24,
  ) {
    peca(p, new T.CylinderGeometry(topo, r, h, n), c, x, y, z)
  }
  function bola(p: T.Group, x: number, y: number, z: number, r: number, c: number) {
    peca(p, new T.SphereGeometry(r, 10, 7), c, x, y, z)
  }
  function haste(p: T.Group, a: number[], b: number[], r: number, c: number) {
    const u = new V(...a),
      v = new V(...b),
      dir = v.clone().sub(u)
    const q = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), dir.clone().normalize())
    peca(p, new T.CylinderGeometry(r, r, dir.length(), 8), c, ...u.lerp(v, 0.5).toArray(), q)
  }
  function anel(p: T.Group, x: number, y: number, z: number, r: number, e: number, c: number) {
    peca(p, new T.TorusGeometry(r, e, 7, 48), c, x, y, z)
  }
  function assento(p: T.Group, c: number, w = 1.35) {
    caixa(p, 0, 0.47, 0, w, 0.2, 0.75, c)
    caixa(p, 0, 0.83, -0.4, w, 0.8, 0.14, c)
    caixa(p, 0, 0.59, 0, w - 0.08, 0.07, 0.65, neve)
  }
  const c = cos(origem.angulo),
    s = sin(origem.angulo)
  const eixoX = (x: number, z: number) => origem.x + x * c + z * s
  const eixoZ = (x: number, z: number) => origem.z - x * s + z * c
  const solo = land(eixoX(62, 24), eixoZ(62, 24))
  const parque = grupo(scene, origem.x, solo, origem.z)
  parque.rotation.y = origem.angulo
  function volume(
    x: number,
    z: number,
    w: number,
    d: number,
    topo: number,
    base = 0,
    giro = 0,
    circular = false,
    inclinacao = 0,
  ) {
    const hit = solid(
      eixoX(x, z),
      eixoZ(x, z),
      w,
      d,
      giro + origem.angulo,
      false,
      solo + base,
      topo - base + RECUO_OBSTACULO,
      circular,
    )
    if (hit) hit.funcao = 'atração'
    if (inclinacao) {
      const rotacao = new T.Quaternion().setFromEuler(
        new T.Euler(inclinacao, giro + origem.angulo, 0, 'YXZ'),
      )
      hit?.setRotation?.(rotacao)
    }
  }
  montarAcessos(volume, (x, z, w, d, topo, base, alternar, redondo) => {
    const cor = alternar ? azul : mel,
      y = (base + topo) / 2,
      h = topo - base
    if (redondo) disco(parque, x, y, z, w / 2, h, cor, w / 2, 48)
    else caixa(parque, x, y, z, w, h, d, cor)
  })
  function aplicarOrigem(obj: C.Objeto) {
    obj.position.applyQuaternion(parque.quaternion).add(parque.position)
    obj.quaternion.premultiply(parque.quaternion)
  }
  const centro = new V()
  const pontos: Partial<Record<Brinquedo, Amostrar>> = {}
  function encaixar(
    pai: C.Objeto,
    x: number,
    y: number,
    z: number,
    giro = 0,
    nome = 'apoio-do-passageiro',
  ) {
    const p = grupo(pai, x, y, z)
    p.rotation.y = giro
    p.name = nome
    const pos = new V(),
      rot = new T.Quaternion(),
      dir = new V()
    return (): Apoio => {
      apoioLocal(parque, p, pos, rot)
      dir.set(0, 0, 1).applyQuaternion(rot)
      return [pos.x, pos.y, pos.z, Math.atan2(dir.x, dir.z), 0, rot]
    }
  }
  for (const [i, a] of atracoes.entries()) {
    disco(parque, a.x, 0.047, a.z, 1.42, 0.09, neve)
    disco(parque, a.x, 0.1, a.z, 1.23, 0.025, cores[i % 6]!)
    for (const s of [-1, 1])
      haste(parque, [a.x + s * 0.53, 0.13, a.z + 0.25], [a.x, 0.13, a.z - 0.32], 0.1, neve)
  }
  // Roda vertical. A rotação oposta de cada cabine mantém o piso horizontal.
  const base = grupo(parque, 57, 0, 4),
    roda = grupo(base, 0, 12)
  disco(base, 0, 0.15, 0, 4, 0.3, azul)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1])
      haste(base, [s * 5, 0, k * 1.05 - 2.82], [0, 12, k * 0.44 - 1.7], 0.32, mar)
    anel(roda, 0, 0, s * 0.88, 10, 0.22, azul)
    anel(roda, 0, 0, s * 0.88, 8.6, 0.14, mel)
    for (let i = 0; i < 12; i++) {
      const a = (i * volta) / 12
      haste(roda, [0, 0, s * 0.88], [10 * sin(a), -10 * cos(a), s * 0.88], 0.105, neve)
      bola(roda, 8.6 * sin(a), -8.6 * cos(a), s * 0.88, 0.31, coral)
    }
  }
  haste(base, [0, 12, -2.17], [0, 12, 2.17], 1.18, mel)
  bola(base, 0, 12, 2.26, 0.75, coral)
  const cabines = Array.from({ length: 12 }, (_, i) => {
    const a = (i * volta) / 12,
      c = cores[i % 6]!,
      p = grupo(roda, 10 * sin(a), -10 * cos(a), 2.42)
    haste(p, [0, 0, -3.32], [0, 0, -0.98], 0.14, mar)
    disco(p, 0, -1, 0, 1.04, 0.68, c, 1.31, 12)
    disco(p, 0, 1.57, 0, 1.34, 0.36, c, 0.92, 12)
    disco(p, 0, 1.38, 0, 1.36, 0.09, neve)
    for (const k of [-1, 1])
      for (const j of [-1, 1]) caixa(p, k * 0.86, 0.29, j * 0.83, 0.095, 2.26, 0.095, mar)
    assento(grupo(p, 0, -1.05, 0), mar)
    return p
  })

  const cabine = encaixar(cabines[0]!, 0, -0.83, 0.1)
  pontos.roda = (f: number) => {
    const a = f * volta
    roda.rotation.z = a
    for (const p of cabines) p.rotation.z = -a
    return cabine()
  }
  yield 'roda'
  // O modelo do pacote traz uma malha única. Separamos a plataforma dos
  // balões e do eixo acima dela, preservando as cores originais dos vértices.
  const pedestal = grupo(parque, 49, 0, 23)
  const giratorio = grupo(pedestal)
  const baixo: number[] = [],
    alto: number[] = []
  const xyz = baloes.getAttribute('position')
  if (!baloes.index) throw Error('Malha de balões sem índices')
  const indices = baloes.index.array
  for (let j = 0; j < indices.length; j += 3) {
    const tri = indices.subarray(j, j + 3)
    const cesta = tri.every((k) => xyz.getY(k) > 0.6 && Math.hypot(xyz.getX(k), xyz.getZ(k)) < 5.8)
    ;(cesta ? alto : baixo).push(...tri)
  }
  for (const [pai, index] of [
    [pedestal, baixo],
    [giratorio, alto],
  ] as const) {
    const geo = baloes.clone()
    // As cestas e o eixo permanecem na altura de origem. Alongar somente
    // as cordas deixa espaço para o cabelo e os acessórios na parte de cima.
    if (pai === giratorio) {
      const pos = geo.getAttribute('position')
      for (let j = 0; j < pos.count; j++) {
        const y = pos.getY(j)
        pos.setY(j, y + 0.27 * T.MathUtils.smoothstep(y, 1.68, 2.45))
      }
    }
    geo.setIndex(index)
    const obj = new T.Mesh(geo, tinta)
    obj.castShadow = obj.receiveShadow = true
    pai.add(obj)
  }
  const cestosLocais = cestos.map(({ x, z, a }, i) =>
    encaixar(
      giratorio,
      x - 49,
      0.86,
      z - 23,
      a,
      i === 0 ? 'apoio-do-passageiro' : 'apoio-do-cesto',
    ),
  )
  pontos.baloes = (f: number, indice = 0) => {
    const a = f * volta
    giratorio.rotation.y = a
    return cestosLocais[indice]!()
  }
  yield 'baloes'
  // Cavalinhos com selas, crina e rédeas.
  const carrossel = grupo(parque, 76, 0, 17)
  disco(carrossel, 0, 0.27, 0, 6, 0.52, coral)
  disco(carrossel, 0, 0.56, 0, 5.86, 0.09, neve)
  const cobertura = grupo(carrossel)
  disco(cobertura, 0, 3, 0, 0.75, 5, mel)
  for (let i = 0; i < 16; i++) {
    peca(
      cobertura,
      new T.CylinderGeometry(0.22, 6.4, 2.5, 4, 1, true, (i * volta) / 16, volta / 16),
      i % 2 ? coral : neve,
      0,
      6.36,
      0,
    )
    bola(cobertura, 6.1 * sin((i * volta) / 16), 5.02, 6.1 * cos((i * volta) / 16), 0.21, mel)
  }
  bola(cobertura, 0, 7.9, 0, 0.45, mel)
  const cavalos = cavalinhos.map(({ a, x, z }, i) => {
    const c = cores[i]!
    const p = grupo(carrossel, x - 76, 0, z - 17)
    p.rotation.y = a + PI / 2
    disco(
      cobertura,
      4.4 * sin(a) + 0.79 * cos(a),
      3.25,
      4.4 * cos(a) - 0.79 * sin(a),
      0.068,
      5.38,
      mel,
    )
    caixa(p, 0, 0.72, 0, 0.61, 0.64, 1.48, neve)
    caixa(p, 0, 1.08, 0, 0.64, 0.19, 0.81, c)
    caixa(p, 0, 1.21, 0.72, 0.52, 1, 0.48, neve)
    caixa(p, 0, 1.69, 0.94, 0.56, 0.54, 0.9, neve)
    // Rédeas abaixo do rosto. A peça antiga atravessava a cabeça durante a volta.
    for (const lado of [-1, 1])
      haste(p, [lado * 0.19, 1.46, 0.18], [lado * 0.24, 1.64, 0.82], 0.043, c)
    for (const s of [-1, 1]) {
      bola(p, s * 0.283, 1.76, 1.07, 0.07, mar)
      disco(p, s * 0.19, 2, 0.82, 0.105, 0.28, neve, 0.02, 6)
      for (const j of [-1, 1])
        haste(p, [s * 0.25, 0.58, 0.51 * j], [s * 0.28, 0.04, 0.74 * j], 0.105, neve)
    }
    return p
  })
  const selas = cavalos.map((c) => encaixar(c, 0, 1.15, -0.16))
  pontos.carrossel = (f: number, indice: number = 0) => {
    const a = f * volta * 2
    carrossel.rotation.y = a
    cavalos.forEach((o, i) => {
      o.position.y = 0.76 + 0.24 * (1 - cos(a * 3 + i * PI))
    })
    const sela = selas[indice]
    if (!sela) throw RangeError('Assento inválido no carrossel')
    return sela()
  }
  yield 'cavalos'
  // Trilhos e veículos compartilham a mesma curva por comprimento de arco.
  function* trilho(coords: number[][], trem: boolean) {
    const curva = new T.CatmullRomCurve3(
      coords.map((v) => new V(...v)),
      true,
    )
    const n = trem ? 170 : 82
    // O eixo de avanço do modelo é +Z. Trilho, laterais e banco usam o mesmo
    // referencial local, mesmo quando o parque inteiro gira ou muda de altura.
    const base = new T.Matrix4(),
      origem = new V(),
      vertical = new V(0, 1, 0)
    const tangente = new V(),
      banco = new V(),
      orientacao = new T.Quaternion()
    const comprimento = curva.getLength()
    const amostra = (t: number, l = 0): [number, number, number] => {
      const u = (t + 1) % 1,
        v = curva.getPointAt(u),
        d = curva.getTangentAt(u)
      const largura = l / Math.max(1e-6, Math.hypot(d.x, d.z))
      return [v.x + largura * d.z, v.y, v.z - largura * d.x]
    }
    for (let i = 0; i < n; i++) {
      if (i && i % 24 === 0) yield 'trilhos'
      for (const k of [-0.68, 0.68])
        haste(
          parque,
          amostra(i / n, k),
          amostra((i + 1) / n, k),
          trem ? 0.055 : 0.13,
          trem ? mar : coral,
        )
      haste(
        parque,
        amostra(i / n, -0.94),
        amostra(i / n, 0.94),
        trem ? 0.065 : 0.11,
        trem ? 0xa36646 : mel,
      )
      if (!trem) {
        const [x, y, z] = amostra(i / n),
          [u, v, w] = amostra((i + 1) / n)
        if (Math.min(y, v) < 3.4)
          volume(
            (x + u) / 2,
            (z + w) / 2,
            1.88,
            Math.hypot(u - x, w - z) + 0.02,
            Math.max(y, v) + 0.13,
            Math.min(y, v) - 0.13,
            Math.atan2(u - x, w - z),
          )
      }
      if (!trem && i % 4 === 0) {
        const [x, y, z] = amostra(i / n)
        volume(x, z, 0.41, 0.41, y, 0, 0, true)
        volume(x, z, 0.88, 0.88, 0.36, 0, 0, true)
        disco(parque, x, y / 2, z, 0.205, y, azul)
        disco(parque, x, 0.18, z, 0.44, 0.36, mar)
      }
    }
    const carros = Array.from({ length: trem ? 4 : 2 }, (_, i) => {
      const p = grupo(parque),
        c = cores[i]!
      p.name = (trem ? 'trem' : 'montanha') + '-carro-' + i
      caixa(p, 0, 0.36, 0, 1.96, 0.5, 2.78, c)
      for (const k of [-1, 1]) {
        caixa(p, k * 0.91, 0.8, -0.67, 0.17, 0.6, 1.36, c)
        for (const j of [-1, 1])
          haste(p, [k * 0.76, 0.25, j * 0.85], [k * 1.02, 0.25, j * 0.85], 0.31, mar)
      }
      if (trem && i === 0) {
        caixa(p, 0, 1.46, -0.5, 1.87, 2, 1.4, coral)
        caixa(p, 0, 1.78, -0.5, 1.93, 0.8, 1.13, mar)
        caixa(p, 0, 2.58, -0.5, 2.27, 0.25, 1.8, mel)
        disco(p, 0, 1.18, 0.86, 0.38, 1.4, mar, 0.56)
        bola(p, 0, 0.84, 1.4, 0.28, mel)
      } else {
        assento(grupo(p, 0, 0.6, -0.4), azul)
        frente(p, c)
      }
      return p
    })
    // Durante o passeio a cápsula livre está inativa. As paradas usam a
    // mesma parametrização de arco que reposiciona os carros ao sair.
    const lugar = trem ? 1 : 0
    const parametro = (i: number, f: number) =>
      T.MathUtils.euclideanModulo(f + ((lugar - i) * 3.22) / comprimento, 1)
    for (let j = 0; j < carros.length; j++) {
      const t = parametro(j, 0),
        p = curva.getPointAt(t),
        dir = curva.getTangentAt(t)
      const giro = Math.atan2(dir.x, dir.z)
      const parte = (x: number, z: number, w: number, d: number, h: number, b = 0) =>
        volume(
          p.x + x * cos(giro) + z * sin(giro),
          p.z + z * cos(giro) - x * sin(giro),
          w,
          d,
          p.y + h,
          p.y + b,
          giro,
        )
      if (trem && j === 0) {
        parte(0, 0, 2, 2.78, 2.72)
        continue
      }
      parte(0, 0, 1.96, 2.78, 0.61, 0.1)
      parte(0, -0.4, 1.35, 0.75, 1.225, 0.61)
      parte(0, -0.8, 1.35, 0.14, 1.83, 0.61)
      parte(0, 1.27, 1.82, 0.29, 1.31, 0.61)
      for (const k of [-1, 1]) parte(k * 0.91, -0.67, 0.17, 1.36, 1.1, 0.5)
    }
    function frente(p: T.Group, c: number) {
      caixa(p, 0, 0.89, 1.27, 1.82, 0.84, 0.29, c)
      caixa(p, 0, 1.25, 1.15, 1.86, 0.12, 0.12, mar)
    }
    const encaixes = carros.slice(lugar).map((carro) => {
      const p = grupo(carro, 0, 0.8, -0.23)
      p.name = 'encaixe-passageiro'
      return p
    })
    return (f: number, indice = 0): Apoio => {
      const encaixe = encaixes[indice]!
      carros.forEach((o, i) => {
        const t = parametro(i, f)
        curva.getPointAt(t, o.position)
        curva.getTangentAt(t, tangente)
        o.quaternion.setFromRotationMatrix(base.lookAt(tangente, origem, vertical))
      })
      apoioLocal(parque, encaixe, banco, orientacao)
      tangente.set(0, 0, 1).applyQuaternion(orientacao)
      return [banco.x, banco.y, banco.z, Math.atan2(tangente.x, tangente.z), 0, orientacao]
    }
  }
  pontos.montanha = yield* trilho(
    [
      [89, 0.48, 4],
      [95, 0.55, 4],
      [101, 4, 1],
      [100, 10, -9],
      [95, 10.7, -12],
      [85, 1.6, -11],
      [79, 4, -10],
      [77, 5.1, -6],
      [80, 2, 2],
      [85, 0.5, 4],
    ],
    false,
  )
  yield 'montanha'
  pontos.trem = yield* trilho(
    (
      [
        [69, 56],
        [96, 56],
        [105, 52],
        [108, 42],
        [108, -7],
        [103, -16],
        [91, -18],
        [50, -18],
        [39, -13],
        [36, 1],
        [36, 42],
        [41, 53],
        [50, 56],
      ] as const
    ).map(([x, z]) => [x, 0.09, z]),
    true,
  )
  for (const k of [-1, 1])
    for (const j of [-1, 1])
      haste(parque, [78 + 2.6 * k, 0, 37 + 2 * j], [78 + 2.6 * k, 5, 37], 0.16, verde)
  haste(parque, [75, 5, 37], [81, 5, 37], 0.18, mel)
  const balanco = grupo(parque, 78, 5, 37)
  for (const k of [-1, 1]) haste(balanco, [0.72 * k, 0, 0], [0.72 * k, -3.92, 0], 0.055, mar)
  assento(grupo(balanco, 0, -4.45, 0), coral, 1.55)
  const assentoBalanco = encaixar(balanco, 0, -4.23, 0.1)
  pontos.balanco = (f: number) => {
    const a = 0.88 * sin(volta * 4 * f) * sin(PI * f) ** 0.5
    balanco.rotation.x = -a
    return assentoBalanco()
  }
  yield 'trem-balanco'
  // A escada lateral tem vãos livres entre os apoios. O corrimão acaba
  // antes do patamar para deixar a curva à direita totalmente aberta.
  for (const lado of [-1, 1]) {
    const x = 90.8 + lado * 0.81
    for (let i = 0; i <= 30; i += 5) {
      const z = 33.25 - 0.35 * i
      const y = 4.125 * Math.min(1, (i + 1) / 30)
      haste(parque, [x, 0, z], [x, y + 0.87, z], 0.077, verde)
      volume(x, z, 0.154, 0.154, y + 0.87)
      if (i < 30) {
        const fim = 4.125 * Math.min(1, (i + 6) / 30)
        haste(parque, [x, y + 0.87, z], [x, fim + 0.87, z - 1.75], 0.078, verde)
        volume(x, z - 0.875, 0.156, 1.75, fim + 0.94, y + 0.78)
      }
    }
  }
  caixa(parque, 93, 4, 22, 2.6, 0.25, 2.7, mel)
  for (let i = 1; i < 12; i++)
    caixa(parque, 93, (i * 4.125) / 12 - 0.08, 19.86 + i * 0.105, 2, 0.16, 0.38, azul)
  for (const k of [-1, 1]) {
    haste(parque, [93 + k, 0, 19.75], [93 + k, 5, 21], 0.12, verde)
    haste(parque, [93 + k, 0, 23], [93 + k, 5, 23], 0.12, verde)
    if (k > 0) haste(parque, [93 + k, 5, 21], [93 + k, 5, 23], 0.12, verde)
  }
  for (let i = 0; i < 28; i++) {
    const a = rampa(i / 28),
      b = rampa((i + 1) / 28)
    const y = (a[1] + b[1]) / 2
    volume(93, (a[2] + b[2]) / 2, 2, b[2] - a[2], y + 0.07, y - 0.07)
    for (const k of [-1, 1]) volume(93 + k, (a[2] + b[2]) / 2, 0.3, b[2] - a[2], y + 0.3, y - 0.05)
    const q = new T.Quaternion().setFromAxisAngle(
      new V(1, 0, 0),
      Math.atan2(a[1] - b[1], b[2] - a[2]),
    )
    peca(
      parque,
      new T.BoxGeometry(2, 0.14, Math.hypot(a[1] - b[1], b[2] - a[2]) + 0.04),
      mel,
      93,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      q,
    )
    for (const k of [-1, 1])
      haste(parque, [93 + k, a[1] + 0.12, a[2]], [93 + k, b[1] + 0.12, b[2]], 0.18, coral)
  }
  pontos.toboga = percorrerEscorregador
  disco(parque, 49, 0.24, 41, 4, 0.46, roxo)
  disco(parque, 49, 0.48, 41, 3.61, 0.035, mar)
  for (let i = 2; i <= 22; i++) {
    volume(
      49 + 3.8 * cos((i * volta) / 24),
      41 + 3.8 * sin((i * volta) / 24),
      1.1,
      1.1,
      1.58,
      0.42,
      0,
      true,
    )
    bola(
      parque,
      49 + 3.8 * cos((i * volta) / 24),
      1,
      41 + 3.8 * sin((i * volta) / 24),
      0.58,
      cores[i % 6]!,
    )
  }
  pontos.pulo = montarLona(parque)
  const borda = grupo(parque, LAGUINHO.x, 0.105, LAGUINHO.z)
  borda.rotation.x = -PI / 2
  anel(borda, 0, 0, 0, 7.02, 0.08, neve)
  const barco = grupo(parque)
  caixa(barco, 0, 0.81, 0, 1.92, 0.52, 3.1, coral)
  for (const k of [-1, 1]) {
    caixa(barco, 0.91 * k, 1.18, 0, 0.2, 0.38, 3.21, neve)
    bola(barco, 0.95 * k, 1.05, 0.77, 0.27, mel)
  }
  assento(grupo(barco, 0, 1, 0), azul)
  caixa(barco, 0, 1.14, 1.48, 1.8, 0.27, 0.21, mel)
  const lago = lagoDoBarco(parque, barco)
  pontos.barco = (f: number) => lago.navegar(f)
  yield 'escada-lago'
  // Pátio, salão, biblioteca, passagem e mirante. A câmera recua até o obstáculo mais próximo.
  const piso = land(112, -100),
    castelo = grupo(scene, 0, piso, 0),
    fachada = grupo(castelo),
    alas = grupo(castelo)
  const pedra = 0xffdcaa,
    sombra = 0xd6906a
  function muro(p: T.Group, x: number, z: number, w: number, d: number, h: number) {
    caixa(p, x, h / 2, z, w, h, d, pedra)
    caixa(p, x, h - 0.38, z, w + 0.15, 0.28, d + 0.15, sombra)
    caixa(p, x, 0.42, z, w + 0.14, 0.84, d + 0.14, sombra)
    for (let i = 1; i < Math.max(w, d); i += 2)
      caixa(p, w > d ? x - w / 2 + i : x, h + 0.45, w > d ? z : z - d / 2 + i, 1, 0.98, 1, pedra)
    solid(x, z, w, d, 0, false, piso, h)
  }
  function torre(p: T.Group, x: number, z: number, h: number) {
    disco(p, x, h / 2, z, 3, h, pedra, 3, 12)
    disco(p, x, h - 0.62, z, 3.02, 0.65, sombra, 3.36, 12)
    disco(p, x, h + 3.3, z, 3.84, 6.7, azul, 0.23, 12)
    disco(p, x, h + 1.2, z, 3.34, 0.33, roxo, 3.15, 12)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      haste(
        p,
        [x + 3 * sin(a), h - 4, z + 3 * cos(a)],
        [x + 3 * sin(a), h - 2.45, z + 3 * cos(a)],
        0.36,
        mar,
      )
    }
    disco(p, x, h + 7.6, z, 0.095, 2.6, mel)
    caixa(p, x + 1, h + 8.26, z, 2, 1, 0.14, coral)
    bola(p, x, h + 9, z, 0.23, mel)
    solid(x, z, 5.6, 5.6, 0, false, piso, h)
  }
  for (const k of [-1, 1]) {
    muro(fachada, 112 + 9 * k, -89, 12, 1.4, 6)
    torre(fachada, 112 + 15 * k, -89, 10)
    torre(castelo, 112 + 15 * k, -115, 13)
    muro(alas, 112 + 15 * k, -102, 1.2, 26, 6)
    muro(alas, 112 + 5.5 * k, -108, 1, 13, 3.8)
    muro(alas, 112 + 5.5 * k, -94, 1, 6, 3.8)
    caixa(fachada, 112 + k * 4, 5, -88.25, 1.4, 3, 0.2, coral)
    bola(fachada, 112 + k * 4, 5, -88, 0.46, mel)
    caixa(fachada, 112 + k * 2.94, 2.35, -89, 0.49, 4.7, 1.7, sombra)
  }
  muro(castelo, 112, -115, 30, 1.4, 9)
  caixa(fachada, 112, 6, -89, 6, 3.1, 1.45, pedra)
  for (let j = -2; j <= 2; j++) caixa(fachada, 112 + j, 8, -89, 0.59, 0.92, 1.34, pedra)
  anel(fachada, 112, 6, -88.23, 1, 0.19, mel)
  bola(fachada, 112, 6, -88, 0.62, azul)
  caixa(castelo, 112, 0.045, -101.9, 29, 0.1, 25.1, 0xffedcb)
  caixa(castelo, 112, 0.11, -100, 4.6, 0.05, 23, mel)
  caixa(castelo, 112, 0.145, -100, 4.23, 0.035, 23, coral)
  for (let i = 0; i < 7; i++) disco(castelo, 112, 0.17, -91 - i * 2.46, 0.57, 0.025, mel, 0.57, 4)
  for (const x of [109, 115]) {
    caixa(castelo, x, 4.7, -114.17, 2.4, 6.8, 0.24, azul)
    bola(castelo, x, 5.2, -113.96, 0.75, mel)
  }
  yield 'castelo'
  // Aplique e arandelas nas duas laterais de cada vão.
  for (const x of [106.5, 117.5])
    for (const z of [-92.7, -102.7, -111.8]) {
      disco(alas, x, 2, z, 0.78, 4, pedra, 0.78, 8)
      disco(alas, x, 3.95, z, 0.93, 0.34, mel, 0.93, 8)
      disco(alas, x, 0.42, z, 0.96, 0.65, sombra, 0.91, 8)
      disco(alas, x, 4.4, z, 0.43, 0.58, mar, 0.61, 8)
      bola(alas, x, 4.94, z, 0.51, mel)
    }
  for (const x of [109, 115]) {
    for (let k = 0; k < 4; k++)
      disco(castelo, x, 0.11, -93.2 - 4 * k, 0.84, 0.05, 0xffcf99, 0.84, 4)
  }
  const trono = grupo(castelo, 112, 0.14, -109)
  caixa(trono, 0, 1.65, -0.65, 3.1, 3.3, 0.52, mel)
  caixa(trono, 0, 1.5, -0.36, 2.4, 2.9, 0.22, roxo)
  caixa(trono, 0, 0.36, 0, 3, 0.72, 1.6, mel)
  caixa(trono, 0, 0.78, 0, 2.4, 0.18, 1.35, roxo)
  for (const x of [-1.34, 1.34]) {
    caixa(trono, x, 0.97, 0, 0.27, 0.36, 1.62, mel)
    bola(trono, x, 3.4, -0.63, 0.3, mel)
  }
  solid(112, -109, 3.12, 1.6)
  const estante = grupo(castelo, 102, 0, -106)
  for (let j = 0; j < 4; j++) {
    caixa(estante, 0, j * 0.85 + 0.18, 0, 4, 0.16, 0.87, 0x804239)
    for (let k = 0; k < 12; k++)
      caixa(estante, k * 0.31 - 1.71, 0.59 + j * 0.85, 0, 0.27, 0.65, 0.63, cores[(k + j) % 6]!)
  }
  caixa(estante, 0, 3.64, 0, 4.1, 0.26, 1, 0x804239)
  for (const k of [-1, 1]) muro(castelo, 102 + k * 3.32, -106, 2.71, 1, 3.8)
  const segredo = solid(102, -106, 4, 0.9)
  const cofre = grupo(castelo, 102, 0.12, -112)
  caixa(cofre, 0, 0.4, 0, 2.4, 0.8, 1.43, mel)
  const tampa = grupo(cofre, 0, 0.85, -0.72)
  caixa(tampa, 0, 0.36, 0.72, 2.4, 0.72, 1.43, mel)
  for (const x of [-0.84, 0.84]) {
    caixa(tampa, x, 0.36, 0.72, 0.21, 0.76, 1.48, sombra)
    caixa(cofre, x, 0.4, 0, 0.21, 0.82, 1.49, sombra)
  }
  const joias = grupo(cofre)
  for (let i = 0; i < 9; i++) {
    peca(
      joias,
      new T.OctahedronGeometry(0.28),
      cores[i % 6]!,
      0.55 * ((i % 3) - 1),
      i === 4 ? 1.24 : 1,
      0.36 * (Math.floor(i / 3) - 1),
    )
  }
  caixa(cofre, 0, 0.76, 0, 2.51, 0.16, 1.55, sombra)
  caixa(cofre, 0, 0.74, 0.78, 0.48, 0.55, 0.14, mar)
  solid(102, -112, 2.4, 1.44)
  // Escada da torre nascente, duas torres ligadas por uma passarela elevada.
  for (let i = 0; i < 20; i++) caixa(castelo, 122, i * 0.42 + 0.35, -105, 1.8, 0.16, 0.57, mel)
  for (const x of [121, 123]) caixa(castelo, x, 4.5, -105, 0.2, 9, 0.34, 0x803e37)
  const adarve = grupo(castelo)
  caixa(adarve, 112, 8.68, -108, 25, 0.64, 5, 0xdb8646)
  for (let k = 0; k <= 24; k++) caixa(adarve, 100 + k, 9, -108, 0.94, 0.1, 5, 0xffcc75)
  for (const z of [-110.46, -105.54]) {
    // Deixe a boca da escada livre, com um montante de cada lado.
    if (z === -105.54) {
      caixa(adarve, 110.25, 9.95, z, 21.5, 0.19, 0.2, sombra)
      caixa(adarve, 123.75, 9.95, z, 1.5, 0.19, 0.2, sombra)
      for (const x of [121, 123]) caixa(adarve, x, 9.52, z, 0.2, 1, 0.22, sombra)
    } else caixa(adarve, 112, 9.95, z, 25, 0.19, 0.2, sombra)
    for (let k = 0; k <= 24; k += 2) {
      if (z !== -105.54 || k !== 22) caixa(adarve, 100 + k, 9.52, z, 0.2, 1, 0.22, sombra)
    }
  }
  for (const x of [100, 124]) caixa(adarve, x, 9.55, -108, 0.21, 1.1, 5, sombra)
  // Luneta da torre oeste. Fica do lado externo do guarda-corpo, fora do caminho.
  const luneta = grupo(adarve, 101.5, 9, -105.5)
  for (const dx of [-0.55, 0.55]) haste(luneta, [dx, 0, 0], [0, 1.52, 0], 0.092, mar)
  haste(luneta, [0.25, 1.45, -0.62], [-0.49, 1.65, 1.28], 0.24, mel)
  haste(luneta, [-0.31, 1.6, 0.85], [-0.5, 1.65, 1.35], 0.32, mar)
  bola(luneta, -0.5, 1.65, 1.37, 0.25, azul)
  yield 'torre'
  for (const [pai, geos] of partes) {
    const malha = new T.Mesh(mergeGeometries(geos), tinta)
    malha.castShadow = malha.receiveShadow = true
    pai.add(malha)
    for (const geo of geos) geo.dispose()
    yield 'unir-geometrias'
  }
  partes.clear()
  function obterApoio(id: Brinquedo) {
    const apoio = pontos[id]
    if (!apoio) throw Error('Atração sem apoio: ' + id)
    return apoio
  }
  for (const { id } of atracoes) obterApoio(id)
  function zerar() {
    cobertura.visible = true
    for (const acao of Object.values(pontos)) acao(0)
  }
  zerar()
  return {
    zerar,
    mapas: lago.mapas,
    ondular: lago.ondular,
    apontar(raio: T.Raycaster) {
      return raio.intersectObject(parque, true).find((hit) => hit.face && hit.face.normal.y > 0.52)
        ?.point
    },
    repouso(t: number, reduzir: boolean) {
      lago.navegar(0, t, reduzir, 0)
    },
    ensaiar(id: Brinquedo, f: number) {
      const [x, y, z] = obterApoio(id)(f, 0)
      return new V(x, y, z).applyQuaternion(parque.quaternion).add(parque.position).toArray()
    },
    piso,
    abrir(aberto: boolean, descoberto = false) {
      tampa.rotation.x = descoberto ? -1.9 : 0
      joias.visible = descoberto
      estante.position.x = aberto ? 99 : 102
      segredo.setEnabled(!aberto)
    },
    mostrar(user: C.Ponto, _torre: boolean, ilhaAerea = -1) {
      // A vista geral pode estar a uma ilha de distância do avatar.
      centro.set(70, 0, 18).applyQuaternion(parque.quaternion).add(parque.position)
      parque.visible =
        ilhaAerea >= 0 ? ilhaAerea === 0 : Math.hypot(user.x - centro.x, user.z - centro.z) < 184
      castelo.visible =
        ilhaAerea >= 0 ? ilhaAerea === 0 : Math.hypot(user.x - 112, user.z + 102) < 187
    },
    animar(
      id: Brinquedo,
      f: number,
      indice: number,
      hero: C.Objeto,
      cam: T.PerspectiveCamera,
      fixa: boolean,
      t: number,
      lento = false,
      giro = 0,
      altura = 0,
    ) {
      const [x, y, z, a, inclinacao = 0, orientacao] =
        id === 'barco' && t !== undefined
          ? lago.navegar(f, t, fixa, lento ? 0.68 : 1)
          : obterApoio(id)(f, indice)
      hero.position.set(x, y, z)
      if (orientacao) hero.quaternion.copy(orientacao)
      else hero.rotation.set(inclinacao, a, 0, 'YXZ')
      aplicarOrigem(hero)
      cobertura.visible = !(fixa && id === 'carrossel')
      // Na vista fixa, a distância precisa acomodar os dois eixos do trajeto.
      // A margem vertical mantém o passageiro entre a barra superior e os controles.
      if (fixa) {
        const [cx, cy, cz, dx, dy, dz] = vistas[id]
        const escala = Math.min(2.12, Math.max(1, 0.92 / cam.aspect))
        cam.position.set(cx + dx * escala, cy + dy * escala, cz + dz * escala)
        cam.lookAt(cx, cy, cz)
      } else {
        const [dx, dy, dz] = cameraDoVeiculo(id, a)
        if (id === 'pulo') {
          cam.position.set(
            x + 2.5 * cos(giro) + 8.7 * sin(giro),
            4.9 + altura,
            z + 8.7 * cos(giro) - 2.5 * sin(giro),
          )
          cam.lookAt(x, 2.35 + 0.28 * y, z)
          aplicarOrigem(cam)
          return
        }
        const trilho = id === 'trem' || id === 'montanha'
        const adiante = trilho ? Math.min(2.7, cam.aspect * 2.6) : 0
        cam.position.set(
          x + dx * cos(giro) + dz * sin(giro),
          y + Math.max(1.35, dy + altura + (id === 'trem' ? Math.max(0, 1 - cam.aspect) * 3 : 0)),
          z + dz * cos(giro) - dx * sin(giro),
        )
        cam.lookAt(x + adiante * sin(a + giro), y + 0.94, z + adiante * cos(a + giro))
      }
      aplicarOrigem(cam)
    },
  }
}

const vistas: Record<Brinquedo, [number, number, number, number, number, number]> = {
  roda: [57, 12, 6.42, 0, 0, 44],
  baloes: [49, 3, 23, 0, 5, 18],
  carrossel: [76, 2.6, 17, 0, 14, 14],
  montanha: [89, 5, -4, 0, 25, 38],
  trem: [72, 1, 19, 0, 172, 1],
  balanco: [78, 2, 37, 0, 5, 14],
  toboga: [93, 2, 26, 23, 7, -6],
  pulo: [49, 3, 41, 0, 6, 14],
  barco: [94, 1, 43, 0, 12, 17],
}

function cameraDoVeiculo(id: Brinquedo, a: number): [number, number, number] {
  switch (id) {
    case 'roda':
      return [1.3, 2, 6.8]
    case 'balanco':
      return [1.6, 3.4, 8.2]
    case 'toboga':
      return [-6.4, 2.5, -3.2]
    case 'baloes':
      return [6 * sin(a), 1.48, 6 * cos(a)]
    case 'carrossel':
    case 'barco':
      return [-7.2 * cos(a), 3.4, 7.2 * sin(a)]
    case 'montanha':
      return [-5.6 * sin(a), 3.9, -5.6 * cos(a)]
    case 'trem':
      return [-7 * sin(a), 5.1, -7 * cos(a)]
    default:
      return [0, 3.4, 7.2]
  }
}
