import * as T from 'three'
import { centroDoRio, onda } from './aguas'
import { locais } from './expedicoes'
import { atracoes } from './passeios'

const { PI, sin, cos } = Math
const tinta = [0x175bfa, 0xffbf24, 0xf35685]
const trilha = [4, 21]
export function prepararPracas(i, flats, land) {
  for (const id of [3, 4, 5, 9, 18, 19, 21]) {
    const l = locais[id]
    if (l.ilha !== i) continue
    flats.push({ i, x: l.x, z: l.z + i * 700, r: trilha.includes(id) ? 21 : 12, h: land(l.x, l.z) })
  }
}
export function matizesDaIlha(i, q) {
  const areas = i
    ? [
        [-186, -48, 79, '#177c58'],
        [-29, -129, 88, '#3e923c'],
        [129, -136, 79, '#ff96ba'],
        [157, 47, 92, '#267654'],
        [-90, 145, 62, '#bfd755'],
        [-52, 38, 58, '#328461'],
      ]
    : [
        [-165, -52, 77, '#ffce88'],
        [-111, 63, 95, '#f5d239'],
        [74, 26, 55, '#8adc9a'],
        [149, 46, 77, '#ffc85c'],
        [112, -105, 63, '#689d51'],
        [-39, 179, 61, '#2ea27a'],
      ]
  for (const [x, z, r, c] of areas) {
    const tinta = q.createRadialGradient(x, z, 0, x, z, r)
    tinta.addColorStop(0, c + 'c0')
    tinta.addColorStop(1, c + '00')
    q.fillStyle = tinta
    q.fillRect(x - r, z - r, r * 2, r * 2)
  }
  for (const id of [3, 4, 5, 6, 7, 9, 18, 19, 21]) {
    const l = locais[id]
    if (l.ilha !== i) continue
    const z = l.z + 700 * i
    q.beginPath()
    q.ellipse(l.x, z, trilha.includes(id) ? 13 : 9, trilha.includes(id) ? 18 : 7, 0, 0, PI * 2)
    q.fillStyle = i ? '#dbebb6' : '#ffe7a4'
    q.fill()
    q.lineWidth = 1.25
    q.strokeStyle = i ? '#72b879' : '#fff1b5'
    q.stroke()
  }
}
export function decorarPracas(i, safe, put, solid, land) {
  for (const [id, l] of locais.entries()) {
    if (l.ilha !== i) continue
    const { x, z } = l,
      v = z + i * 700
    const add = (nome, a, b, h, ang = 0, col = 0) => put(nome, x + a, v + b, h, ang, col)
    if ([3, 4, 5, 9, 18, 19, 21].includes(id)) {
      const raio = trilha.includes(id) ? 19 : 10
      safe.push([x, v, raio + 3])
      for (const lado of [-1, 1]) {
        for (let j = 0; j < 7; j++) {
          const dx = lado * (raio + 1 + cos(j * 1.72) * 2),
            dz = ((j - 3) * raio) / 3.2
          add('bush', dx, dz, 1 + (j % 3) * 0.28, j)
          add(i ? 'mush' : 'sunflower', dx - lado * 1.7, dz + 1, 1.2 + (j % 2) * 0.6, j)
          if (j % 2 === 0)
            add(i ? 'pine2' : 'sakura', dx + lado * 2, dz, 8 + (j % 3) * 1.7, j, 0.12)
        }
      }
      add('setas', -5, 5, 2.6, 0.4, 0.18)
    }
    if (id === 3) {
      add('feirinha', -4, -3.7, 3.5, 0.45, 0.8)
      add('pipa', 4, -3, 3.9, -0.25, 0.18)
    }
    if (id === 5) {
      for (const lado of [-1, 1]) {
        add('oak', lado * 6, -2, 13, 0, 0.12)
        add('elevador', lado * 4, -1.6, 8, 0, 0.8)
      }
      add('bichoPedra', 7, 4, 3, -0.6, 0.6)
    }
    if (id === 18 || id === 19 || id === 9) {
      add('arcoSelva', 0, -4, 6)
      for (const lado of [-1, 1]) {
        solid(x + lado * 3.82, z - 4, 1.8, 2.1, 0, false, land(x, z - 4), 4.35)
        add(id === 9 ? 'lamp2' : 'bichoPedra', lado * 6.8, -2, 3, -0.47 * lado, 0.7)
      }
      if (id === 19) {
        add('bench', -5, 2.8, 1.5, 0.9, 0.72)
        add('visor', -5, 3, 0.65)
      }
    }
    if (id === 6) {
      safe.push([x, v, 10])
      add('estufa', 0, -4.2, 3.6, PI / 2)
      for (const k of [-1, 1])
        solid(x, z - 4.2 + 3 * k, 19.9, 0.19, 0, false, land(x, z - 4.2), 2.8)
      add('comporta', -5, 3, 1.3, 0.2, 0.84)
    }
    if (id === 8 || id === 7) {
      safe.push([x, v, 5])
      add('feirinha', 0, -1, 3.7, 0, 0.78)
    }
  }
}

// As construções têm coordenadas do mundo, inclusive quando o visitante se aproxima a pé.
export function montarPracas({ scene, land, shape, cube, solid, world, g }) {
  const vistas = [],
    painel = new T.Group()
  scene.add(painel)
  const disco = new T.CircleGeometry(1, 36)
  const materiais = new Map()
  const material = (cor) => {
    if (!materiais.has(cor))
      materiais.set(cor, new T.MeshBasicMaterial({ color: cor, side: T.DoubleSide }))
    return materiais.get(cor)
  }
  function bola(p, x, y, z, r, c) {
    const m = new T.Mesh(disco, material(c))
    m.position.set(x, y, z)
    m.scale.setScalar(r)
    p.add(m)
    return m
  }
  function emblema(p, x, y, z, k, r = 1) {
    const o = new T.Group()
    p.add(o)
    o.position.set(x, y, z)
    o.scale.setScalar(r)
    bola(o, 0, 0, 0, 1, 0xffffff)
    bola(o, 0, 0, 0.02, 0.89, tinta[k])
    if (k === 0) {
      const forma = new T.Shape()
      for (let j = 0; j <= 10; j++) {
        const a = (j * PI) / 5,
          d = j % 2 ? 0.32 : 0.72
        if (!j) forma.moveTo(0, d)
        else forma.lineTo(sin(a) * d, cos(a) * d)
      }
      const m = new T.Mesh(new T.ShapeGeometry(forma), material(0xffffff))
      m.position.z = 0.04
      o.add(m)
    } else if (k === 1) {
      for (const lado of [-1, 1]) {
        const m = cube(o, 0.26, lado * 0.2, 0.05, 0.59, 0.17, 0.08, 0xffffff)
        m.rotation.z = -lado * 0.8
      }
      cube(o, -0.05, 0, 0.05, 1.05, 0.17, 0.09, 0xffffff)
    } else {
      bola(o, 0, 0, 0.04, 0.61, 0xffffff)
      bola(o, 0.22, 0.15, 0.06, 0.47, tinta[k])
    }
    return o
  }
  function luz(p, x, y, z, r = 0.34) {
    const o = new T.Mesh(new T.SphereGeometry(r, 12, 8), material(0xffdc65))
    o.position.set(x, y, z)
    p.add(o)
    return o
  }
  function alvo(id) {
    return g.mapa?.paginas.find((a) => a.id === id)?.atual
  }
  function pista(id, pecas) {
    const a = locais[id],
      t = pecas || a.desejo
    return Array.from({ length: 7 }, (_, j) => ({
      x: a.x + (j === 0 || j === 6 ? 0 : j < 3 ? (t[0] - 1) * 3 : j > 3 ? (t[1] - 1) * 3 : 0),
      z: a.z + 12 - j * 4,
      h: j % 2 ? 0.55 + t[2] * 0.18 : 0.12,
    }))
  }
  for (const [id, l] of locais.entries()) {
    let elevador = null
    const { x, z } = l,
      y = id === 0 || id === 2 ? 0.04 : land(x, z)
    const grupo = new T.Group()
    grupo.position.set(x, y, z)
    painel.add(grupo)
    const obj = (nome, a, h, b, t, ang = 0) => shape(nome, a, h, b, t, ang, grupo)
    const bloco = (a, h, b, w, alt, d, c) => cube(grupo, a, h, b, w, alt, d, c)

    const marca = emblema(grupo, 0, id === 0 ? 7.6 : 5.5, 0, id % 3, 0.7)
    const padrao = alvo(id) ?? l.desejo
    const troca =
      (...itens) =>
      (v) => {
        for (let j = 0; j < itens.length; j++) itens[j].visible = j === v
      }
    const selo = (a, h, b, r) => troca(...[0, 1, 2].map((k) => emblema(grupo, a, h, b, k, r)))
    const sav = []
    const registrar = (a, h, b) => sav.push(luz(grupo, a, h, b))
    let andar = () => {},
      ver = () => {}
    if (id === 0 || id === 2) {
      const barquinho = new T.Group()
      grupo.add(barquinho)
      const casco = cube(barquinho, 0, 0.12, 0, 1.2, 0.36, 2.2, 0xff9960)
      casco.rotation.z = 0.04
      for (const lado of [-1, 1]) {
        const ponta = cube(barquinho, 0, 0.3, lado * 1.24, 1.1, 0.29, 0.8, 0xffd583)
        ponta.rotation.x = -lado * 0.47
      }
      cube(barquinho, 0, 1, 0, 0.09, 2, 0.09, 0x824433)
      const vela = new T.BufferGeometry()
      vela.setAttribute(
        'position',
        new T.Float32BufferAttribute([0, 2.3, 0, 0, 0.6, 0, 1.32, 0.6, 0.16], 3),
      )
      barquinho.add(new T.Mesh(vela, material(0xfffaf0)))
      const sinal = troca(...[0, 1, 2].map((k) => emblema(barquinho, 0.4, 1, 0.11, k, 0.32)))
      const pontos = []
      const veleiro = emblema(grupo, -4, 1.9, -6, 0, 0.84)
      const amigo = obj('tartaruga', 4, 0.18, -5, 0.74)
      const luzes = []
      for (let j = 0; j < 3; j++) {
        const o = obj('lampiao', 0, 0.1, 0, 0.9)
        luzes.push(o)
      }
      for (const lado of [-1, 1])
        for (let j = 0; j < 6; j++) {
          const a = lado * 9,
            b = -10 + j * 4
          pontos.push([lado, luz(grupo, a, 1, b, 0.32)])
        }
      const lumi = obj('estrelaMar', -4, 0.16, 1, 0.24)
      andar = ([a, k, h], t) => {
        const b = id === 0 ? ((t * 2.4 + 4) % 22) - 10 : sin(t) * 3
        barquinho.position.set(
          (id === 0 ? centroDoRio(z + b) - x : 0) + (a - 1) * 3.2,
          onda(x, z + b, t) + 0.08,
          b,
        )
        barquinho.rotation.y = sin(b / 7) * 0.28
        barquinho.rotation.z = 0.055 * sin(t * 2)
        sinal(k)
        veleiro.position.x = (a - 1) * 3.2
        amigo.position.z = -5 + sin(t) * 1.6
        amigo.visible = h !== 1
        luzes.forEach((o, j) => {
          o.visible = h !== 0
          o.position.set(4 + j * 1.1, 0.2 + 0.09 * sin(t + j), -3 + sin(t * 0.7 + j * 0.15) * 4)
        })
        lumi.position.x = (a - 1) * 3.2
        for (const [lado, m] of pontos) {
          m.position.y = h === 1 ? 3 : 1
          m.visible = h === 2 || lado === (h ? 1 : -1)
        }
      }
    } else if (id === 1 || id === 20 || id === 14 || id === 16) {
      const bichinho = obj(
        id === 1 ? 'sapo' : id === 16 ? 'panda' : 'bunny',
        0,
        0.05,
        0,
        id === 16 ? 2 : 1.1,
      )
      const toldo = obj('parasol', 0, 0, 0, 3.4)
      const flor = obj('flowers', 0, 0.15, 1, 0.74)
      const escolha = selo(0, 3.5, 0, 0.55)
      andar = ([a, b, c], t) => {
        toldo.position.x = (a - 1) * 2.4
        toldo.rotation.y = (b * PI) / 2
        bichinho.position.x = (b - 1) * 1.7 + sin(t) * 0.4
        bichinho.position.y = 0.08 + (id === 1 ? 0.48 * Math.max(0, sin(t * 2)) : 0)
        flor.scale.y = flor.scale.x * (0.65 + a * 0.4)
        escolha(c)
      }
    } else if (id === 3) {
      const pipa = new T.Group()
      grupo.add(pipa)
      function painelDePapel(pai, pontos, cor) {
        const geometria = new T.BufferGeometry()
        geometria.setAttribute('position', new T.Float32BufferAttribute(pontos, 3))
        const m = new T.Mesh(geometria, material(cor))
        pai.add(m)
        return m
      }
      for (const lado of [-1, 1]) {
        bloco(lado * 9, 2, -5, 0.11, 4, 0.11, 0x914525)
        bloco(lado * 3, 2, -5, 0.11, 4, 0.11, 0x914525)
        bloco(lado * 6, 3.9, -5, 6, 0.05, 0.05, 0xffe5ba)
        for (let n = 0; n < 7; n++) {
          const x = lado * 6 + (n - 3) * 0.84
          painelDePapel(grupo, [x - 0.36, 3.9, -5, x + 0.36, 3.9, -5, x, 3.15, -4.97], tinta[n % 3])
        }
      }
      const asas = []
      for (const lado of [-1, 1]) {
        for (const y of [1.42, -2.1]) {
          const m = painelDePapel(pipa, [0, 0, 0.27, lado * 1.55, 0, 0, 0, y, 0], 0xfff4ca)
          if (lado * y > 0) asas.push(m)
        }
      }
      const fitas = Array.from({ length: 7 }, (_, j) => {
        const no = new T.Group()
        no.position.y = -2.08 - j * 0.53
        pipa.add(no)
        cube(no, 0, -0.26, 0, 0.055, 0.58, 0.055, 0x773c2f)
        for (const lado of [-1, 1])
          painelDePapel(
            no,
            [0, -0.42, 0.02, lado * 0.36, -0.21, 0, lado * 0.34, -0.63, 0],
            tinta[j % 3],
          )
        return no
      })
      andar = ([a, b, c], t) => {
        pipa.position.set((b - 1) * 2.7 + sin(t) * 0.95, 5 + a + 0.55 * cos(t), 0)
        pipa.rotation.z = (b - 1) * 0.32
        for (const asa of asas) asa.material = material(tinta[c])
        fitas.forEach((o, j) => {
          o.visible = j < 3 + a * 2
          o.position.x = sin(t * 3 - j * 0.4) * j * 0.051
        })
      }
    } else if (trilha.includes(id)) {
      const pads = pista(id).map((_, j) => {
        const m = bloco(0, 0, 0, 3.5, 0.26, 2.7, j === 6 ? 0xffbf24 : 0x2478e1)
        const t = bola(grupo, 0, 0, 0, 0.65, 0xffffff)
        t.rotation.x = -PI / 2
        const alvo = bola(grupo, 0, 0, 0, 0.9, 0xffbf24)
        alvo.rotation.x = -PI / 2
        const hit = solid(x, z, 3.5, 2.7, 0, false, y, 0.26)
        const caminho = bola(grupo, 0, 0, 0, 1, 0xf19a35)
        caminho.rotation.x = -PI / 2
        const tronco = id === 21 && j % 2 ? obj('tronco', 0, 0, 0, 0.71, PI / 2) : null
        return { m, t, alvo, hit, tronco, caminho }
      })
      const faixa = obj('setas', -6, 0, 0, 3)
      let anterior = ''
      andar = (p, t, passo) => {
        const atual = p.join('')
        faixa.rotation.y = (p[2] - 1) * 0.7 + 0.15 * sin(t)
        for (const [j, item] of pads.entries()) item.alvo.visible = passo === j
        if (anterior === atual) return
        anterior = atual
        pista(id, p).forEach(({ x: a, z: b, h }, j) => {
          const { m, t, alvo, hit, tronco, caminho } = pads[j]
          const piso = land(a, b) + h
          m.position.set(a - x, piso - y - 0.13, b - z)
          if (tronco) tronco.position.set(a - x, piso - y - 0.77, b - z)
          t.position.set(a - x, piso - y + 0.02, b - z)
          alvo.position.set(a - x, piso - y + 0.03, b - z)
          caminho.position.set(
            7 + (a - x) * 0.45,
            land(x + 7 + (a - x) * 0.45, b) - y + 0.08,
            b - z,
          )
          hit.setTranslation({ x: a, y: piso - 0.13, z: b })
        })
        world.step()
      }
    } else if (id === 5 || id === 13) {
      const plataforma = bloco(-4, 0.2, 0, 3.4, 0.4, 3.4, 0xba6925)
      const plataforma2 = bloco(4, 0.2, 0, 3.4, 0.4, 3.4, 0xba6925)
      const ponte = obj('tabuas', 0, 0, 0, 1.86),
        cipo = obj('cipo', -4, 0, -1, 3)
      const esquilo = obj('squirrel', 0, 0, 0, 1.15)
      const simbolo = selo(4, 3, 0, 0.72)
      andar = ([a, b, c], t) => {
        ponte.position.y = 1 + a * 1.82
        const topo = ponte.position.y + 0.1
        plataforma.position.y =
          elevador === null ? topo : Math.min(topo, 0.2 + ((topo + 0.2) * elevador) / 0.28)
        plataforma2.position.y =
          elevador === null ? topo : Math.min(topo, 0.2 + ((topo + 0.2) * (1 - elevador)) / 0.24)
        cipo.position.y = 0.32 + b * 1.82 + 0.26 * sin(t)
        esquilo.position.set(sin(t * 0.78) * 3.5, ponte.position.y + 0.32, 0)
        esquilo.rotation.y = cos(t * 0.78) > 0 ? 1.57 : -1.57
        simbolo(c)
      }
    } else if ([6, 7, 8].includes(id)) {
      if (id === 7) {
        for (const d of [-1, 1]) obj('mesaBosque', 5 * d, 0, 2, 2.7, d * -0.75)
      }
      const visitante = id === 7 ? obj('sheep', 0, 0.01, 2, 1.25) : null
      const cultivo = troca(
        ...['carrots', 'tomato', 'couve'].map((n, j) =>
          obj(n, 0, id === 6 ? 0.12 : 1.39, id === 6 ? 1 : 0.19, j === 1 ? 0.94 : 0.39),
        ),
      )
      const regador = obj(id === 6 ? 'rega' : 'cesto', 0, 0.1, 2.5, 0.95)
      const agua = bloco(0, 0.32, 1.3, 0.36, 0.11, 3.8, 0x33aaff)
      const simbolo = selo(0, 4, 0, 0.66)
      if (id === 6) for (let i = -1; i <= 1; i++) bloco(i * 3, 0.04, 1, 2.86, 0.15, 2.66, 0xaa642d)
      andar = ([a, b, c], t) => {
        cultivo(id === 7 ? b : a)
        simbolo(c)
        regador.position.x = ((id === 6 ? b : id === 7 ? a : b) - 1) * 3
        if (visitante) {
          visitante.position.x = (a - 1) * 1.5 + (c === 0 ? -1 : c === 1 ? 1 : sin(t * 0.7)) * 3.6
          visitante.position.z = 4 + 0.65 * cos(t)
        }
        agua.visible = id === 6
        agua.position.x = regador.position.x
        regador.rotation.z = sin(t) * 0.24
        if (id === 6)
          grupo.children
            .filter((o) => ['carrots', 'tomato', 'couve'].includes(o.name))
            .forEach((m) => {
              m.position.x = (a - 1) * 3
            })
      }
    } else if ([9, 19, 22].includes(id)) {
      const espelho = bloco(-3, 1.9, 2, 2.6, 3, 0.2, 0x63caff)
      const reflexo = luz(grupo, 0, 2, 0, 0.56)
      const figura = selo(0, 3.25, -3, 1.61)
      andar = ([a, b, c], t) => {
        espelho.rotation.y = (a - 1) * 0.85
        reflexo.position.set((a - 1) * 3, 1 + c + sin(t) * 0.33, 0)
        figura(id === 19 ? 2 : id === 22 ? a : b)
      }
    } else if (id === 10) {
      const lista = [0, 8, 2, 1, 4, 6, 3, 5, 7]
      const rastros = Array.from({ length: 3 }, (_, j) =>
        Array.from({ length: 14 }, () => luz(grupo, 0, 0, 0, 0.53 - j * 0.04)),
      )
      const efeitos = lista.map((n) => {
        const a = atracoes[n]
        const m = emblema(grupo, a.x - x, 12, a.z - z, n % 3, 2.25)
        return m
      })
      andar = (p, t) =>
        efeitos.forEach((m, j) => {
          m.visible = p[Math.floor(j / 3)] === j % 3
          m.position.y = 14 + 1.25 * sin(t * 1.6 + j)
          m.scale.setScalar(1.85 + 0.6 * cos(t * 1.5 - j))
          if (m.visible) {
            const grupo = Math.floor(j / 3)
            rastros[grupo].forEach((o, k) => {
              const a = (k * PI) / 7 + t * 0.38
              const d = 3.6 + 1.45 * grupo
              o.position.set(
                m.position.x + d * cos(a),
                m.position.y + sin(k * 0.6 + t * 2) + d * sin(a) * (grupo === 0 ? 0.87 : 0.24),
                m.position.z + sin(a) * d,
              )
            })
          }
        })
    } else if (id === 11) {
      const selos = [-1, 0, 1].map((d) => selo(d * 2.8, 4 - Math.abs(d), 0, 1.1))
      andar = (p) => {
        for (const [j, s] of selos.entries()) s(p[j])
      }
    } else if (id === 18) {
      const p = [-1, 1].map((a) => bola(grupo, a * 1.6, 0.14, 0, 1.55, 0x32b6fb))
      for (const o of p) o.rotation.x = -PI / 2
      const a = obj('duck', -1.5, 0.16, 0, 1.2),
        b = obj('sapo', 1.5, 0.16, 0, 0.79)
      andar = ([j, k, h]) => {
        p[0].visible = j !== 1
        p[1].visible = j !== 0
        a.rotation.y = k
        b.rotation.y = h
      }
    } else if ([12, 15, 17].includes(id)) {
      const modelo = ['duck', 'squirrel', 'bunny', 'deer', 'panda', 'sheep'][id - 12]
      const animal = obj(modelo, 0, 0, 0, id === 15 ? 2.65 : 1.36)
      const crias = [1, -1].map((d) => obj(modelo, d, 0, -1, 0.68))
      const observador = obj('visor', 0, 0.6, 3, 0.46)
      andar = ([a, b, c], t) => {
        observador.position.x = (a - 1) * 2
        animal.position.x = (c - 1) * 2 + sin(t) * 1.4
        animal.rotation.y = cos(t) * 0.8
        animal.rotation.x = id === 15 ? Math.max(0, sin(t)) * 0.75 : 0
        crias.forEach((o, j) => {
          o.visible = id === 12
          o.position.x = animal.position.x + (j ? 1 : -1)
          o.position.z = -1.2 - b * 0.7
        })
      }
    }
    for (let j = 0; j < 3; j++) registrar(-1 + j, 3.6, -1)
    ver = (p, t, passo, ativo, via = null) => {
      elevador = via
      const r = alvo(id)
      marca.visible = !ativo && !r
      for (const [j, o] of sav.entries()) o.visible = !!r && r[j] === p[j]
      andar(p, t, passo)
    }
    ver(padrao, 0, -1, false)
    vistas.push({ grupo, ver })
  }
  const recordacoes = []
  // A mesma lembrança acompanha o jogador em lugares que já conhece.
  for (const [j, x, z, h] of [
    [0, 27, 201, 3],
    [3, -137, 75, 5],
    [9, 110, -78, 6],
    [10, 18, 31, 4],
    [14, -4, -824, 4],
    [11, -15, 54, 3],
    [11, -15, -636, 3],
    [19, -88, -750, 16],
    [22, 61, 36, 5],
  ]) {
    const opcoes = [0, 1, 2].map((k) => emblema(painel, x, land(x, z) + h, z, k, 1.12))
    recordacoes.push({ id: j, x, z, opcoes })
  }
  return {
    pista,
    atualizar(u, t, ativo, longe) {
      for (const { id, x, z, opcoes } of recordacoes) {
        const p = alvo(id)
        for (const [k, m] of opcoes.entries())
          m.visible = !!p && p[1] === k && (longe || Math.hypot(u.x - x, u.z - z) < 70)
      }
      for (const [j, v] of vistas.entries()) {
        const l = locais[j],
          perto = Math.hypot(l.x - u.x, l.z - u.z) < 75
        const aqui = ativo?.id === j
        v.grupo.visible = longe || (perto && (!ativo || !!alvo(j))) || aqui
        if (v.grupo.visible)
          v.ver(
            aqui ? ativo.pecas : (alvo(j) ?? l.desejo),
            t,
            aqui ? ativo.passo : -1,
            aqui,
            aqui ? ativo.elevador : null,
          )
      }
    },
  }
}
