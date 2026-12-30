import * as T from 'three'
import { centroDoRio, onda } from './aguas'
import { desenho, especies, percurso, proxima, rotaRio, sequencia, tem } from './autoria'
import { moldura } from './cartoes'
import { locais } from './expedicoes'
import { montarFeira } from './feira'
import { flutuar } from './habitats'
import { atracoes } from './passeios'
import { arquibancada } from './vida'

const { sin, cos, PI } = Math
const cor = [0x1980ff, 0xffbf24, 0xff497e, 0x21ccb1]
const lista = (q, fn) => Array.from({ length: q }, (_, i) => fn(i))
const avanco = (a, duracao = 5) =>
  a && !a.rodar ? 0 : a?.reduzir ? 1 : Math.min(1, (a?.tempo ?? 0) / duracao)
const direcao = new T.Vector3(),
  eixoZ = new T.Vector3(0, 0, 1)
function segmento(o, x, y, z, x1, y1, z1) {
  const v = direcao.set(x1 - x, y1 - y, z1 - z)
  o.position.set((x + x1) / 2, (y + y1) / 2, (z + z1) / 2)
  o.scale.z = v.length()
  o.quaternion.setFromUnitVectors(eixoZ, v.normalize())
}
// Cada instalação é montada uma vez. Os marcadores são visuais e não entram
// na física da canoa nem nas rotas dos brinquedos.
export function palco(c) {
  const {
    id,
    grupo,
    bloco,
    obj,
    luz,
    bola,
    emblema,
    material,
    x,
    z,
    y,
    land,
    livro,
    porId,
    parque,
  } = c
  const marca = (a, h, b, j, r) => emblema(grupo, a, h, b, j, r)
  const ponto = (a, h, b, r, k) => {
    const m = bola(grupo, a, h, b, r, k)
    m.rotation.x = -PI / 2
    return m
  }
  const linhas = (n, c) => lista(n, () => bloco(0, 0, 0, 0.1, 0.1, 1, c))
  const selo = (a, h, b, r) => {
    const ops = lista(3, (i) => marca(a, h, b, i, r))
    return (k) =>
      ops.forEach((o, i) => {
        o.visible = i === k
      })
  }
  if (id === 0 || id === 2) {
    const barco = new T.Group()
    grupo.add(barco)
    // Duas dobras, uma vela e um casco, com a proa alinhada à tangente da curva.
    const vertices = [
      [-0.88, 0, 0],
      [0.88, 0, 0],
      [0, 0.65, 1.64],
      [0, 0.65, -1.64],
      [0, 0.48, 0],
      [0, 1.94, 0],
    ]
    for (const [a, b, h, k] of [
      [0, 1, 2, 0xffac53],
      [1, 0, 3, 0xff784a],
      [0, 4, 2, 0xfff7de],
      [1, 4, 2, 0xffdb96],
      [0, 4, 3, 0xffd785],
      [1, 4, 3, 0xffffeb],
      [0, 5, 1, 0xffffff],
      [3, 5, 2, 0xffedc5],
    ]) {
      const geo = new T.BufferGeometry()
      geo.setAttribute(
        'position',
        new T.Float32BufferAttribute([vertices[a], vertices[b], vertices[h]].flat(), 3),
      )
      barco.add(new T.Mesh(geo, material(k)))
    }
    const estrela = emblema(barco, 0, 0.85, 0.69, 0, 0.35)
    const reflexo = lista(10, (i) => luz(grupo, 0, 0, 0, i % 2 ? 0.125 : 0.19))
    const trilha = lista(22, () => ponto(0, 0, 0, 0.19, 0xfff9bb))
    const outra = lista(22, () => ponto(0, 0, 0, 0.14, 0x59dcea))
    const boia = obj('tartaruga', 0, 0.18, 0, 0.68)
    const placas = lista(3, () => marca(0, 1.35, 0, 1, 0.6))
    const lanternas = lista(6, () => obj('lampiao', 0, 0, 0, 1.25))
    const luzes = lista(6, () => luz(grupo, 0, 0, 0, 0.3))
    const lumi = obj('estrelaMar', 0, 0.5, 0, 0.68)
    const buzio = obj('casco', 0, 0.18, 0, 0.56)
    const folhasDoVale = id === 2 ? lista(3, (j) => obj('leaf', -4, 1.9, 5 - j * 4, 1.72)) : []
    const sapo = id === 2 ? obj('sapo', -4, 0, 0, 0.79) : null
    const sinalDoCais = lista(3, (j) => marca(0, 2, 0, j, 0.55))
    return (d, t, a) => {
      const rio = id === 0
      const f = a ? avanco(a, 7) : (t / 10) % 1
      const plano = rio ? d : (porId[0]?.desenhos?.atual ?? { cais: 1, curva: 0, final: 2 })
      const vale = porId[1]?.desenhos?.atual
      sinalDoCais.forEach((m, j) => {
        m.visible = plano.sinal === j
        m.position.set(
          (plano.cais - 1) * 3.2 + (rio ? centroDoRio(z + 10) - x : 0),
          2.7,
          rio ? 10 : 7,
        )
      })
      folhasDoVale.forEach((m, i) => {
        m.visible = !!vale && tem(vale.folhas, i) && !tem(d.baixo, i)
      })
      if (sapo) {
        sapo.visible = !!vale
        const u = Math.min(f, tem(d.baixo, 1) ? 0.32 : 1)
        sapo.position.set(
          -3.2 + (vale?.tracoIris ? (vale.tracoIris - 2) * sin(PI * u) * 1.55 : 0),
          0.28 + 0.35 * Math.abs(sin(PI * u * 7)),
          5 - 9 * u,
        )
      }
      const rota = (k, outra = false) => {
        const b = rio ? 11 - 20 * k : 8 - 14 * k
        return [
          (rio ? centroDoRio(z + b) - x : 0) +
            rotaRio(outra ? { ...plano, curva: d.desvio } : plano, k),
          b,
        ]
      }
      const pct = Math.min(f, [0.09, 0.28, 0.5, 0.75][a?.parada] ?? 1)
      const [px, pz] = rota(pct, a?.comparar)
      const seguinte = rota(Math.min(1, pct + 0.02), a?.comparar)
      barco.position.set(px, onda(x + px, z + pz, t) + 0.15, pz)
      barco.rotation.set(0, Math.atan2(px - seguinte[0], 0.4), 0.05 * sin(t * 2))
      estrela.visible = !rio || d.sinal === 0
      const m = (r) => (r % 2 ? 1.44 : 0.68)
      reflexo.forEach((o, i) => {
        const ang = (i * PI) / 5
        o.position.set(
          centroDoRio(186) -
            x +
            m(i) * Math.sin(ang) +
            (i > 4 && (!d.marcas || d.sinal) ? -2.5 : 0),
          0.34,
          5 - m(i) * Math.cos(ang),
        )
        o.visible = rio
      })
      for (const [j, o] of trilha.entries()) {
        const [ax, az] = rota(j / 21)
        o.position.set(ax, 0.24, az)
        const [bx, bz] = rio ? rota(j / 21, true) : [ax, az]
        outra[j].visible = rio && !!d.ensaio
        outra[j].position.set(bx, 0.29, bz)
      }
      boia.visible = rio && !!(d.ensaio & 1)
      boia.position.set((d.desvio - 1) * 3.2, 0.12, 0)
      placas.forEach((o, i) => {
        const [ax, az] = rota(0.12 + i * 0.37)
        o.visible = rio && tem(d.marcas, i)
        o.position.set(ax, 1.2, az)
        o.rotation.z = i === 1 && d.ordem === 1 ? PI : PI / 2
      })
      for (const [j, o] of lanternas.entries()) {
        const alto = j >= 3,
          b = 5 - (j % 3) * 4
        o.visible = rio
          ? d.luz === 2 || alto === (d.luz === 1)
          : tem(alto ? d.alto : d.baixo, j % 3)
        o.position.set((alto ? 1 : -1) * 4.6, alto ? 3.5 : 0.45, b)
        luzes[j].visible = o.visible
        luzes[j].position.copy(o.position)
        luzes[j].position.y += 1.38
      }
      buzio.position.set(-3.8, 0.24, 5 - 9 * Math.min(f, !rio && tem(d.baixo, 1) ? 0.35 : 1))
      lumi.position.set(4.2, 2.85 + 0.25 * sin(t), 5 - 9 * f)
      lumi.visible = rio ? !!d.luz : !!d.alto
    }
  }
  if (id === 1) {
    const curva = marca(0, 1.3, 1.55, 0, 0.54)
    const uniao = lista(13, () => ponto(0, 0.23, 0, 0.115, 0xffbf24))
    const folhas = lista(3, (i) => obj('leaf', (i - 1) * 3, 2, 0, 1.25))
    const pegadas = lista(10, (i) => ponto(-3 + i * 0.68, 0.16, i % 2 ? 0.2 : -0.2, 0.26, 0x1a6682))
    const sombras = lista(3, (i) => ponto((i - 1) * 3, 0.08, 0, 1.66, 0x306e65))
    const sapo = obj('sapo', -3, 0.13, 0, 1.22)
    const lanterna = obj('lanterna', 0, 0, -2, 2.3)
    const lua = marca(0, 3.2, -2, 2, 0.94)
    const agua = ponto(0, 0.13, 0, 1.7, 0x67cffa)
    return (d, t, a) => {
      const f = a ? avanco(a) : 0.5 - 0.5 * cos(t)
      const rio = porId[0]?.desenhos?.atual
      curva.visible = !!rio
      if (rio) curva.position.x = (rio.curva - 1) * 3
      uniao.forEach((m, i) => {
        m.visible = !!d.tracoIris
        const f = i / 12
        if (m.visible)
          m.position.set(
            (d.tracoIris - 2) * 3 * (1 - f) + 3 * f,
            0.19,
            1.55 * (1 - f) + Math.sin(f * PI) * 0.57,
          )
      })
      lanterna.visible = d.luas > 0
      lua.visible = !d.luas
      agua.visible = !!d.chuva
      folhas.forEach((m, i) => {
        m.visible = sombras[i].visible = tem(d.folhas, i)
        m.rotation.z = 0.7 * sin(i + 1)
      })
      pegadas.forEach((m, i) => {
        m.visible = i < d.pegadas * 5 && !d.luas
        m.position.z = (i % 2 ? 0.2 : -0.2) + (d.chuva ? 2.6 * sin((PI * i) / 9) : 0)
      })
      const k = !a || a.concluido ? f : Math.min(0.35, f)
      sapo.position.set(
        -3 + 6 * k,
        0.21 + 0.54 * Math.abs(sin(4 * PI * k)),
        d.chuva ? 2.6 * sin(k * PI) : 0,
      )
    }
  }
  if (id === 4 || id === 21) return montarPista(c, ponto)
  if (id === 5 || id === 13) {
    const plataformas = [-4, 4].map((k) => bloco(k, 0.2, 0, 3.4, 0.4, 3.4, 0xbc692d))
    const cascas = id === 13 ? lista(3, () => obj('stone', 0, 0, 0, 0.16)) : []
    const segmentos = lista(3, (i) => bloco((i - 1) * 1.55, 1, 0, 1.5, 0.26, 2, cor[i]))
    const cipo = obj('cipo', -4, 0, -1, 3)
    const esquilo = obj('squirrel', -4, 0.4, 0, 1.24)
    const ninho = obj('cesto', 4, 0, -1, 1.12)
    const ovos = lista(3, (i) => luz(grupo, 4.3 - i * 0.3, 0, -1, 0.21))
    const folha = obj('leaf', 4, 3, -2, 2.2)
    const rastros = lista(12, (i) => ponto(i * 0.65 - 3.55, 0.5, 0, 0.13, 0x643516))
    const trilha = lista(15, (i) =>
      ponto(-5 + (i * 10) / 14, 0.1, 3 + 1.6 * sin((i * PI) / 14), 0.26, 0xffdf60),
    )
    const hit = lista(5, (i) =>
      c.solid(x, z, i < 2 ? 3.4 : 1.5, i < 2 ? 3.4 : 2, 0, false, y, 0.26),
    )
    let ultimo = ''
    return (d, t, a) => {
      const topo = 1.1 + d.altura * 1.82
      cascas.forEach((o, i) => {
        o.visible = !d.visitasCampo
        o.position.set(3.55 + 0.17 * i, (topo + 2) * (1 - ((t * 0.42 + i / 3) % 1)), 1.75)
      })
      const f = a?.travessia === 'copa' ? avanco(a, 7) : null
      const b = f === null ? topo : Math.min(topo, 0.2 + ((topo + 0.2) * f) / 0.28)
      const fim = f === null ? topo : Math.min(topo, 0.2 + ((topo + 0.2) * (1 - f)) / 0.24)
      plataformas[0].position.y = b
      plataformas[1].position.y = fim
      cipo.position.y = 0.32 + d.cipo * 1.82 + 0.1 * sin(t)
      segmentos.forEach((m, i) => {
        m.visible = tem(d.tabuas, i)
        m.position.y = topo + 0.07
      })
      const chave = [topo, b, fim, d.tabuas].join('/')
      if (ultimo !== chave) {
        ultimo = chave
        const pisos = [...plataformas, ...segmentos]
        hit.forEach((o, j) => {
          const m = pisos[j]
          o.setEnabled(m.visible)
          ;(o.moverPara ?? o.setTranslation.bind(o))({
            x: x + m.position.x,
            y: y + m.position.y + (j < 2 ? 0.07 : 0),
            z,
          })
        })
        c.world.step()
      }
      const cruzar = d.tabuas === 7 && d.cipo === d.altura
      const k = cruzar ? (a ? avanco(a, 7) : 0.5 - 0.5 * cos(t)) : 0
      esquilo.position.set(-4 + 8 * k, topo + 0.23, 0)
      esquilo.rotation.y = PI / 2
      rastros.forEach((m, i) => {
        m.visible = cruzar && i / 12 < k
        m.position.y = topo + 0.22
        m.position.z = i % 2 ? 0.2 : -0.2
      })
      trilha.forEach((m) => {
        m.visible = id === 5
      })
      ninho.position.y = topo + 0.2
      folha.position.y = topo + 2.6
      folha.rotation.z = 0.24 * sin(t)
      ovos.forEach((o) => {
        o.position.y = topo + 1.22
      })
    }
  }
  if (id === 6) {
    const calhas = lista(3, (i) => bloco((i - 1) * 3, 0.56, -0.14, 0.68, 0.26, 3.7, 0xb97648))
    const canos = lista(3, (i) => bloco((i - 1) * 3, 0.71, -0.14, 0.49, 0.07, 3.7, 0x39bdf3))
    const plantas = lista(3, (j) =>
      ['carrots', 'tomato', 'couve'].map((k, i) =>
        obj(k, (j - 1) * 3, 0.2, 1.8, i === 1 ? 1.3 : 0.88),
      ),
    )
    const regador = obj('rega', 0, 0.4, 3, 1)
    const goteiras = lista(12, () => luz(grupo, 0, 1, 0, 0.11))
    for (let i = -1; i <= 1; i++) bloco(i * 3, 0.05, 1, 2.85, 0.19, 2.84, 0x984f2c)
    return (d, t, a) => {
      regador.position.x = ((a?.selecionado ?? 0) - 1) * 3
      regador.rotation.z = 0.17 * sin(t)
      calhas.forEach((o, i) => {
        o.visible = tem(d.calha, i)
        canos[i].visible = o.visible && tem(d.fluxo, i)
        const planta = livro.canteiros[i]
        plantas[i].forEach((m) => {
          m.visible =
            !!planta &&
            m.name === { cenoura: 'carrots', tomate: 'tomato', couve: 'couve' }[planta.planta]
          m.scale.y = m.scale.x * (planta?.etapa === 1 ? 0.43 : 1)
        })
      })
      goteiras.forEach((m, i) => {
        const j = i % 3
        m.visible = canos[j].visible
        m.position.set((j - 1) * 3, 0.29 + 0.5 * ((i * 0.25 + t) % 1), 1.86)
      })
    }
  }
  if (id === 8) return montarFeira(c)
  if (id === 7) {
    const toldo = obj('parasol', -4, 0, 2, 3.5)
    const pratos = lista(2, (j) =>
      ['carrots', 'tomato', 'couve'].map((k, i) =>
        obj(k, j * 8 - 4, 1.45, 2, i === 1 ? 0.74 : 0.45),
      ),
    )
    const sinais = lista(2, (j) => selo(j * 6 - 3, 1.7, 5, 0.64))
    const fila = ['sheep', 'bunny', 'bear'].map((k) => obj(k, 0, 0.01, 4, 1.45))
    const banca = ['cesto', 'suco', 'flowers'].map((k) => obj(k, 0, 1.2, -0.4, 1.1))
    for (const v of [-4, 4]) obj('mesaBosque', v, 0, 2, 2.6, v * 0.24)
    return (d, t, a) => {
      toldo.position.x = d.mesa ? 4 : -4
      ;[d.entrada, d.saida].forEach((k, i) => {
        sinais[i]([-1, 2, 0][k])
      })
      const k = a ? avanco(a) : 0.5 - 0.5 * cos(t * 0.53)
      fila.forEach((o, j) => {
        const entrada = [d.entrada, d.saida].indexOf(j === 0 ? 1 : 2)
        const f = entrada < 0 ? 0.1 * k : k
        o.position.set(
          (entrada ? 1 : -1) * f * 3.7 + (j === 2 ? 0.96 : 0),
          0.03,
          6.3 - 3 * f + (j % 2) * 0.6,
        )
        o.rotation.y = PI + (entrada ? -1 : 1) * 0.8
      })
      banca.forEach((m, i) => {
        m.visible = i === d.tema
      })
      pratos.forEach((c) => {
        c.forEach((m, i) => {
          m.visible = !!d.festa && i === d.cesta
        })
      })
    }
  }
  if (id === 9 || id === 22) return teatro(c, marca, linhas)
  if (id === 10) return espetaculo(c, marca)
  if (id === 11) {
    const molduras = lista(3, (i) => {
      bloco((i - 1) * 4, 2, 0, 3.7, 3.6, 0.3, 0xa45427)
      bloco((i - 1) * 4, 2, 0.19, 3.3, 3.2, 0.2, 0xfff4cc)
      bloco((i - 1) * 4, 3.95, 0, 1.32, 0.16, 0.65, 0xfcb831)
      return moldura(grupo, (i - 1) * 4, 2, 0.31, 3.2)
    })
    return (d) =>
      molduras.forEach((f, i) => {
        const obra = porId[d['quadro' + i]]
        f(tem(d.ensaio, i) ? obra : null, tem(d.versoes, i) ? 'primeira' : 'atual')
      })
  }
  return natureza(c, ponto, marca)
}
function montarPista({ id, x, y, z, bloco, obj, solid, land, world, grupo, material }, ponto) {
  const folhas = id === 21
  const pads = lista(7, (i) => {
    const m = bloco(0, 0, 0, 3.5, 0.26, 2.7, folhas ? 0x8e523c : 0x215fda)
    const fita = bloco(0, 0, 0, 1.17, 0.23, 0.05, cor[i % 4])
    const poste = bloco(0, 0, 0, 0.08, 1.41, 0.08, 0xaa6536)
    const disco = ponto(0, 0, 0, 0.62, 0xfffaf4)
    const foco = ponto(0, 0, 0, 0.96, 0xffbd16)
    const hit = solid(x, z, 3.5, 2.7, 0, false, y, 0.26)
    const lateral = ponto(0, 0, 0, 0.79, folhas ? 0x5bcaeb : 0xf49532)
    const tronco = folhas ? obj('tronco', 0, 0, 0, 0.65, PI / 2) : null
    return { m, fita, poste, disco, foco, hit, lateral, tronco }
  })
  const catavento = obj(folhas ? 'cipo' : 'rodaVento', 0, 0, -12, 3.15)
  const linha = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xff5088 }))
  const vao = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff }))
  grupo.add(linha, vao)
  const rastro = new T.Float32BufferAttribute(new Float32Array(90 * 3), 3)
  linha.geometry.setAttribute('position', rastro)
  linha.frustumCulled = false
  let anterior, ultimaAmostra
  const pecas = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'obstaculo', 'vento']
  return (d, t, a) => {
    // Cada peça assume um valor de 0 a 4. Evita criar e concatenar strings a cada quadro.
    let atual = 0
    for (const k of pecas) atual = atual * 5 + d[k]
    pads.forEach(({ fita, foco }, j) => {
      foco.visible = (a?.passo >= 0 ? a.passo : a?.selecionado) === j
      fita.rotation.z = 0.14 * sin(4 * t + j) + (folhas ? 0.05 : (d.vento - 1) * 0.23)
    })
    const caminho = a?.rastro
    const tamanho = caminho?.length ?? 0
    linha.visible = tamanho > 1
    // A fila troca a última amostra mesmo quando já atingiu o limite de 90.
    const amostra = caminho?.[tamanho - 1]
    if (ultimaAmostra !== amostra) {
      ultimaAmostra = amostra
      for (let j = 0; j < tamanho; j++) {
        const p = caminho[j]
        rastro.setXYZ(j, p.x - x, p.y - y + 0.11, p.z - z)
      }
      linha.geometry.setDrawRange(0, tamanho)
      if (tamanho) rastro.needsUpdate = true
    }
    for (const k of ['nivelA', 'nivelB', 'passoA', 'passoB']) atual = atual * 81 + d[k]
    if (atual === anterior) return
    anterior = atual
    const pontos = percurso(id, d)
    vao.geometry.setFromPoints(
      pontos.map((p) => new T.Vector3(p.x - x, land(p.x, p.z) - y + p.h + 0.05, p.z - z)),
    )
    vao.geometry.computeBoundingSphere()
    pontos.forEach(({ x: a, z: b, h }, j) => {
      const p = pads[j],
        topo = land(a, b) + h,
        dx = a - x,
        dz = b - z,
        dy = topo - y
      p.m.position.set(dx, dy - 0.13, dz)
      p.disco.position.set(dx, dy + 0.02, dz)
      p.foco.position.set(dx, dy + 0.03, dz)
      const dir = d.vento - 1
      p.poste.position.set(dx - 1.56, dy + 0.7, dz)
      p.fita.position.set(dx - 1.56 + 0.57 * dir, dy + 1.26, dz)
      p.fita.scale.x = dir === 0 ? 0.32 : 1.17
      p.lateral.position.set(7 + dx * 0.45, land(x + 7 + dx * 0.45, b) - y + 0.07, dz)
      if (p.tronco) p.tronco.position.set(dx, dy - 0.7, dz)
      ;(p.hit.moverPara ?? p.hit.setTranslation.bind(p.hit))({ x: a, y: topo - 0.13, z: b })
    })
    catavento.position.z = pontos[6].z - z
    catavento.position.x = pontos[6].x - x + 2.6
    catavento.rotation.y = (d.vento - 1) * 1.2
    world.step()
  }
}
function natureza({ id, bloco, obj, luz, grupo, x, y, z, solid }, ponto, marca) {
  if (id === 12) {
    const pata = obj('duck', 0, 0.08, -2, 1.26)
    const patinhos = [-1, 1].map((v) => obj('duck', v, 0.08, -1.5, 0.62))
    const pena = obj('leaf', 0, 0, -1, 0.65)
    const visor = obj('visor', 0, 0.03, -0.8, 0.95)
    for (let k = 0; k < 6; k++) obj('grass', 3 + sin(k) * 0.7, -0.32, -4.1 + cos(k) * 0.7, 1.42)
    return (d, t, a) => {
      const f = d.filhotes ? (a ? avanco(a) : 0.5 - 0.5 * cos(t)) : 0
      visor.position.x = (d.visor - 1) * 3
      flutuar(pata, -4 + f * 5, -0.82, t)
      pata.rotation.y = PI / 2
      flutuar(pena, 2.45 + 0.7 * cos(t), -1.5 + sin(t), t)
      pena.position.y += 0.21
      pena.rotation.y = t
      patinhos.forEach((p, i) => {
        p.visible = f > 0.25
        flutuar(p, -4 + f * 4.4, -1.3 - i * 1.1, t)
      })
    }
  }
  if (id === 14 || id === 20) {
    const folhas = lista(3, (i) => obj('leaf', (i - 1) * 2.6, 2.32, 0, 1.7))
    if (id === 14) {
      for (const x of [-3.72, 3.72]) bloco(x, 1.13, -0.38, 0.19, 2.26, 0.19, 0x92522e)
      bloco(0, 2.24, -0.38, 7.8, 0.16, 0.2, 0x92522e)
    }
    const nuvem = lista(16, (i) =>
      bloco(((i % 8) - 4) * 0.85, 2, (i % 3) - 1, 0.045, 0.43, 0.05, 0x6bcaff),
    )
    const brotos = [-1, 1].map((v) => obj('flowers', v * 2.4, 0, 0, 0.85))
    if (id === 14)
      for (const lado of [-1, 1])
        for (let j = 0; j < 6; j++)
          ponto(lado * (1.4 + j * 0.41), 0.15, 0.43 + (j % 2) * 0.35, 0.132, 0x98683d)
    const coelhos = [-1, 1].map((v) => obj('bunny', v * 2.6, 0.05, 1, 1.18))
    const pocos = lista(3, (i) => ponto((i - 1) * 2.6, 0.11, 0, 1.24, 0x60bbe3))
    return (d, t, a) => {
      folhas.forEach((m, i) => {
        m.visible = tem(d.telhado, i) && !(id === 14 && (a?.campo || d.protecao))
        m.rotation.z = (i - 1) * 0.26
        if (id === 14) m.rotation.x = 1.12
        pocos[i].visible = !m.visible && !!d.chuva && !(id === 14 && d.protecao)
      })
      nuvem.forEach((m, i) => {
        m.visible = !!d.chuva
        m.position.y = 2.65 + ((((i * 1.7 - t * 3) % 2) + 2) % 2)
      })
      const f = d.seco ? (a ? avanco(a) : 1) : 0
      brotos.forEach((m) => {
        m.visible = id === 20
        m.scale.y = m.scale.x * (1 + f * 1.9)
      })
      coelhos.forEach((m, i) => {
        m.visible = id === 14 && (!i || !!d.seco)
        m.position.x = i ? -4 + 3.6 * f : -2.5
        m.position.y = 0.13 + Math.abs(sin(PI * f * 3)) * 0.6
      })
    }
  }
  if (id === 15) {
    const cervo = obj('deer', 0, 0, -1, 2.3)
    const orelhas = [-1, 1].map((v) => bloco(v * 0.3, 2.2, -0.8, 0.22, 0.53, 0.2, 0xc08b46))
    obj('bench', -4, 0, 2, 1.35, 0.81)
    obj('rock', 4, 0, 2, 2.33)
    solid(x - 4, z + 2, 2.48, 0.87, 0.81, false, y, 0.77)
    solid(
      x - 4 - 0.39 * sin(0.81),
      z + 2 - 0.39 * cos(0.81),
      2.48,
      0.16,
      0.81,
      false,
      y + 0.64,
      0.78,
    )
    solid(x + 4, z + 2, 2.2, 1.88, 0.31, false, y, 2.03)
    const visor = obj('visor', 0, 0, 2, 1)
    return (d) => {
      visor.position.x = [0, -4, 4][d.posto]
      cervo.rotation.y = [-0.6, 0.11, 0.46, 0.1][d.espera]
      cervo.rotation.x = d.espera === 3 ? 0.56 : 0
      orelhas.forEach((o, i) => {
        o.visible = d.espera > 0 && d.espera < 3
        o.rotation.z = (i ? 1 : -1) * d.espera * 0.36
      })
    }
  }
  if (id === 16) {
    const panda = obj('panda', 0, 0, 0, 2)
    const toldo = obj('parasol', 0, 0, -1, 3.45)
    const lua = marca(0, 1, -1.47, 2, 0.64)
    bloco(0, 1, -1.9, 1.35, 3, 0.62, 0x985933)
    solid(x, z - 1.9, 1.35, 0.62, 0, false, y, 2.58)
    const petalas = lista(9, (i) => ponto(-4 + i * 0.48, 0.13, 3 - i * 0.38, 0.25, 0xff6292))
    return (d, _t, a) => {
      toldo.visible = !d.protecao && !a?.campo
      toldo.position.x = (d.sombra - 1) * 3
      panda.position.x = d.petalas === 3 ? toldo.position.x : 0
      lua.visible = panda.position.x !== 0
      petalas.forEach((m, i) => {
        m.visible = i < 3 * (d.petalas + 1)
      })
    }
  }
  if (id === 17) {
    for (let j = 0; j < 9; j++) obj('leaf', -3.7 + j * 0.84, 0.08, -2.8 - 0.43 * sin(j), 0.47, j)
    obj('toalha', 0, 0.11, 0, 0.12)
    obj('bunny', 3.6, 0, 1.62, 1.16)
    const o = obj('sheep', -3, 0.1, 2, 1.37)
    const placas = [-3, 3].map((v) => marca(v, 1.63, 1, 1, 0.59))
    return (d, t, a) => {
      const f = a ? avanco(a) : 0.5 - 0.5 * cos(t)
      placas[0].rotation.z = (d.entrada - 1) * 1.35
      placas[1].rotation.z = -d.saida * 0.71
      o.position.set(
        -3 + 6 * (d.saida === 2 ? f : Math.min(0.55, f)),
        0.11,
        2 - 4 * f + (d.entrada === 1 ? -3 : 0) * sin(f * PI),
      )
      o.rotation.y = 1.65
    }
  }
  if (id === 18) {
    const rastros = lista(2, (i) => {
      const x = i * 4 - 2
      ponto(x, 0.15, 0, 1.53, 0x8b8073)
      obj(i ? 'sapo' : 'duck', x, 0.2, -2, 1.2)
      const marcas = [ponto(x, 0.2, 0, 0.5, 0x085b82)]
      for (let j = 0; j < 3 + i; j++)
        marcas.push(
          ponto(x + (j - (2 + i) * 0.5) * 0.45, 0.2, -0.67 + 0.16 * cos(j), 0.2, 0x085b82),
        )
      return marcas
    })
    return (d) =>
      rastros.forEach((r, i) => {
        r.forEach((m) => {
          m.visible = tem(d.molhado, i)
        })
      })
  }
  if (id === 19) {
    const lado = obj('arcoSelva', 0, 0, 1, 4.1)
    // Dois meios discos em planos diferentes só se completam na linha de visão do banco.
    const metades = [0, 1].map((i) => {
      const objeto = new T.Mesh(
        new T.RingGeometry(0.67, 1.07, 32, 1, -PI / 2 + i * PI, PI),
        new T.MeshBasicMaterial({ color: i ? 0xfff2a0 : 0xffcf56, side: T.DoubleSide }),
      )
      grupo.add(objeto)
      return objeto
    })
    const reflexo = marca(0, 0.17, -1.1, 2, 0.95)
    reflexo.rotation.x = -PI / 2
    const agua = ponto(0, 0.12, 0, 3.2, 0x4dc4df)
    return (d) => {
      lado.position.x = (d.angulo - 1) * 2
      metades[0].position.set(lado.position.x, 2.86, 1)
      metades[1].position.set(0, 2.47, -3.7)
      metades[1].scale.setScalar(12.7 / 8)
      reflexo.visible = !!d.banco && d.angulo === 1
      agua.scale.x = d.banco ? 3.5 : 2.7
    }
  }
  return () => {}
}
function teatro({ id, x, y, z, bloco, obj, parque }, marca, linhas) {
  const espelho = bloco(-3, 2, 1, 2.6, 3, 0.2, 0x81dcff)
  const feixe = linhas(1, 0xffcd25)[0]
  const piso = parque.piso - y
  const janela = marca(112 - x, piso + 6, -94 - z, 0, 1.1)
  const livro = obj('livro', 102 - x, piso + 1, -102 - z, 1.45)
  const molde = lista(3, (i) => marca(102 - x, piso + 3, -103 - z, i, 0.85))
  // Moldura vazada no próprio eixo entre a luneta e a roda.
  const luneta = new T.Group()
  sombraDaTorre()
  function sombraDaTorre() {
    espelho.parent.add(luneta)
    const linha = []
    for (let j = 0; j <= 10; j++) {
      const r = j % 2 ? 0.18 : 0.38,
        ang = (PI * j) / 5
      linha.push(new T.Vector3(r * sin(ang), r * cos(ang), 0))
    }
    const trajeto = new T.CatmullRomCurve3(linha)
    const aro = new T.Mesh(
      new T.TubeGeometry(trajeto, 80, 0.024, 5),
      new T.MeshBasicMaterial({ color: 0xffbb17 }),
    )
    luneta.add(aro)
  }
  luneta.position.set(101.65 - x, piso + 11, -104 - z)
  const palco = bloco(112 - x, piso + 0.21, -80 - z, 7, 0.36, 3.4, 0x9b6438)
  const sombras = lista(3, (i) => marca(112 - x, piso + 0.45, -80 - z, i, 1.55))
  for (const o of sombras) o.rotation.x = -PI / 2
  return (d, t, a) => {
    espelho.rotation.y = (d.angulo - 1) * 0.71
    espelho.visible = id === 9 && d.etapa === 0
    feixe.visible = id === 9 && !!a && d.etapa <= 1
    segmento(feixe, -3, 2, 1, 112 - x + (d.angulo - 1) * 55, piso + 6, -94 - z)
    janela.visible = d.etapa === 1
    livro.visible = d.etapa === 2
    molde.forEach((o, i) => {
      o.visible = livro.visible && i === d.molde
    })
    luneta.visible = d.etapa === 3
    luneta.position.x = 101.65 - x + (d.janela - 1) * 0.55
    luneta.rotation.z = (d.torre - 1) * 0.84
    palco.visible = d.etapa === 4
    sombras.forEach((o, i) => {
      o.visible = palco.visible && d.finale === i
    })
  }
}
function espetaculo({ grupo, bloco, luz, material, x, y, z, obj, parque }, marca) {
  const publico = arquibancada(obj, bloco, marca)
  const cabines = lista(3, (i) => marca(0, 0, 0, i, 1.24))
  const brilhos = lista(9, () => lista(15, () => luz(grupo, 0, 0, 0, 0.48)))
  const cauda = []
  const convidados = ['sheep', 'bunny', 'capi'].map((k) => obj(k, 0, 0, 0, 1.9))
  const sombra = lista(3, (i) => marca(0, 0, 0, i, 1.9))
  const onda = lista(6, () => bloco(0, 0, 0, 1.4, 0.52, 0.62, 0x3cbcff))
  const fitas = lista(3, (i) => bloco(0, 0, 0, 1, 5, 0.24, cor[i]))
  const trilho = bloco(0, 0, 0, 1, 0.33, 1, 0xff5793)
  let inicio = -1
  return (d, t, a) => {
    const escala = [0.72, 1, 1.48][d.pulso]
    const tt = t * escala
    const atos = sequencia(d)
    const individual = a?.solo >= 0 ? proxima(d)[a.solo] : -1
    const intervalo = [3, 4, 6][d.intervalo],
      final = tt % (3 * intervalo) > 2.5 * intervalo
    const ato = individual >= 0 ? individual : atos[Math.floor(tt / intervalo) % 3]
    const tocando = !a || a.rodar
    publico(d, tt, tocando, a?.reduzir, atos.indexOf(ato), individual < 0 && final)
    fitas.forEach((m) => {
      m.visible = false
    })
    sombra.forEach((m) => {
      m.visible = false
    })
    convidados.forEach((m) => {
      m.visible = false
    })
    onda.forEach((m) => {
      m.visible = false
    })
    trilho.visible = false
    brilhos.forEach((r) => {
      r.forEach((m) => {
        m.visible = false
      })
    })
    if (t < inicio) cauda.length = 0
    inicio = t
    atos.forEach((n, i) => {
      const k = atracoes[n].id
      const tempo = tt / atracoes[n].segundos
      const f = tempo - Math.floor(tempo)
      const [cx, cy, cz] = parque.ensaiar(k, f)
      const px = cx - x,
        py = cy - y + 2,
        pz = cz - z
      const foco = tem(d.fontes, proxima(d).indexOf(n))
      const aceso =
        tocando && (individual === n || (individual < 0 && (a?.reduzir || ato === n || final)))
      const cabine = cabines[i]
      cabine.position.set(px, py + 1, pz)
      cabine.visible = foco
      if (!aceso) return
      if (n === 2) {
        cauda.unshift([px, py, pz])
        if (cauda.length > 15) cauda.pop()
      }
      if (n === 8)
        fitas.forEach((o, j) => {
          o.visible = true
          o.position.set(px + j * 1.1 - 1, py - 2, pz)
          o.rotation.z = sin(tt + j) * 0.68
        })
      if (n === 1)
        sombra.forEach((o, j) => {
          o.visible = j === Math.floor(tt * 2) % 3
          o.position.set(px, py + 4, pz)
        })
      if (n === 3)
        convidados.forEach((o, j) => {
          o.visible = true
          o.position.set(px + (j - 1) * 1.14, py - 1, pz)
          o.rotation.y = tt
        })
      if (n === 5) {
        trilho.visible = true
        segmento(trilho, px, py, pz, 93 - x, 1, 35 - z)
      }
      if (n === 7)
        onda.forEach((m, j) => {
          m.visible = true
          m.position.set(px + 1.25 * j, py + sin(tt * 4 + j), pz)
        })
      const r = n === 6 ? 1 + 7 * ((tt * 2) % 1) : n === 4 ? 3 + 1.8 * sin(tt * 5) : 4
      brilhos[n].forEach((m, j) => {
        const v = (2 * PI * j) / 15
        m.visible = foco
        m.material = material(d.dia ? 0xfff5ad : cor[i])
        if (n === 2) {
          m.position.set(...(cauda[j] ?? [px, py, pz]))
          return
        }
        const estrela = n === 0 ? r * (j % 3 === 0 ? 1.65 : 0.72) : r
        m.position.set(
          px + estrela * cos(v),
          py + (n === 6 ? 0.1 : estrela * sin(v)),
          pz + (n === 6 ? sin(v) * r : cos(v) * 0.8),
        )
      })
    })
  }
}
