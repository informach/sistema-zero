import * as T from 'three'
import { centroDoRio, onda } from './aguas'
import { rotaRio, tem } from './autoria'
import { moldura } from './cartoes'
import { montarFeira } from './feira'
import { alturaDoElevador } from './fisica/pisos'
import { espetaculo } from './palcos/espetaculo'
import { montarPista } from './palcos/montarPista'
import { natureza } from './palcos/natureza'
import type { Animacao, Cena, Marca, Molde, PontoDeLuz } from './palcos/pecas'
import { avanco, cor, lista } from './palcos/pecas'
import { teatro } from './palcos/teatro'

const { sin, cos, PI } = Math
// Cada instalação é montada uma vez. Os marcadores são visuais e não entram
// na física da canoa nem nas rotas dos brinquedos.
export function palco(c: Cena) {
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
  const marca: Marca = (a, h, b, j, r) => emblema(grupo, a, h, b, j, r)
  const ponto: PontoDeLuz = (a, h, b, r, k) => {
    const m = bola(grupo, a, h, b, r, k)
    m.rotation.x = -PI / 2
    return m
  }
  const linhas = (n: number, c: number) => lista(n, () => bloco(0, 0, 0, 0.1, 0.1, 1, c))
  const selo = (a: number, h: number, b: number, r: number) => {
    const ops = lista(3, (i) => marca(a, h, b, i, r))
    return (k: number) =>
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
    ] as const) {
      const geo = new T.BufferGeometry()
      geo.setAttribute(
        'position',
        new T.Float32BufferAttribute([vertices[a]!, vertices[b]!, vertices[h]!].flat(), 3),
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
    return (d: Molde<0 | 2>, t: number, a?: Animacao | null) => {
      const rio = 'cais' in d
      const f = a ? avanco(a, 7) : (t / 10) % 1
      const desenho = porId[0]?.desenhos?.atual
      const plano = rio
        ? d
        : {
            cais: desenho?.cais ?? 1,
            curva: desenho?.curva ?? 0,
            final: desenho?.final ?? 2,
            sinal: desenho?.sinal ?? -1,
          }
      const baixo = rio ? 0 : d.baixo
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
        m.visible = !!vale && tem(vale.folhas ?? 0, i) && !tem(baixo, i)
      })
      if (sapo) {
        sapo.visible = !!vale
        const u = Math.min(f, tem(baixo, 1) ? 0.32 : 1)
        sapo.position.set(
          -3.2 + (vale?.tracoIris ? (vale.tracoIris - 2) * sin(PI * u) * 1.55 : 0),
          0.28 + 0.35 * Math.abs(sin(PI * u * 7)),
          5 - 9 * u,
        )
      }
      const rota = (k: number, outra = false): [number, number] => {
        const b = rio ? 11 - 20 * k : 8 - 14 * k
        return [
          (rio ? centroDoRio(z + b) - x : 0) +
            rotaRio(outra && rio ? { ...plano, curva: d.desvio } : plano, k),
          b,
        ]
      }
      const pct = Math.min(f, [0.09, 0.28, 0.5, 0.75][a?.parada ?? -1] ?? 1)
      const [px, pz] = rota(pct, a?.comparar)
      const seguinte = rota(Math.min(1, pct + 0.02), a?.comparar)
      barco.position.set(px, onda(x + px, z + pz, t) + 0.15, pz)
      barco.rotation.set(0, Math.atan2(px - seguinte[0], 0.4), 0.05 * sin(t * 2))
      estrela.visible = !rio || d.sinal === 0
      const m = (r: number) => (r % 2 ? 1.44 : 0.68)
      reflexo.forEach((o, i) => {
        const ang = (i * PI) / 5
        o.position.set(
          centroDoRio(186) -
            x +
            m(i) * Math.sin(ang) +
            (i > 4 && (!rio || !d.marcas || d.sinal) ? -2.5 : 0),
          0.34,
          5 - m(i) * Math.cos(ang),
        )
        o.visible = rio
      })
      for (const [j, o] of trilha.entries()) {
        const [ax, az] = rota(j / 21)
        o.position.set(ax, 0.24, az)
        const [bx, bz] = rio ? rota(j / 21, true) : [ax, az]
        outra[j]!.visible = rio && !!d.ensaio
        outra[j]!.position.set(bx, 0.29, bz)
      }
      boia.visible = rio && !!(d.ensaio & 1)
      boia.position.set(((rio ? d.desvio : 1) - 1) * 3.2, 0.12, 0)
      placas.forEach((o, i) => {
        const [ax, az] = rota(0.12 + i * 0.37)
        o.visible = rio && tem(d.marcas, i)
        o.position.set(ax, 1.2, az)
        o.rotation.z = rio && i === 1 && d.ordem === 1 ? PI : PI / 2
      })
      for (const [j, o] of lanternas.entries()) {
        const alto = j >= 3,
          b = 5 - (j % 3) * 4
        o.visible = rio
          ? d.luz === 2 || alto === (d.luz === 1)
          : tem(alto ? d.alto : d.baixo, j % 3)
        o.position.set((alto ? 1 : -1) * 4.6, alto ? 3.5 : 0.45, b)
        luzes[j]!.visible = o.visible
        luzes[j]!.position.copy(o.position)
        luzes[j]!.position.y += 1.38
      }
      buzio.position.set(-3.8, 0.24, 5 - 9 * Math.min(f, !rio && tem(baixo, 1) ? 0.35 : 1))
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
    return (d: Molde<1>, t: number, a?: Animacao | null) => {
      const f = a ? avanco(a) : 0.5 - 0.5 * cos(t)
      const rio = porId[0]?.desenhos?.atual
      curva.visible = !!rio
      if (rio) curva.position.x = ((rio.curva ?? 1) - 1) * 3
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
        m.visible = sombras[i]!.visible = tem(d.folhas, i)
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
    const segmentos = lista(3, (i) => bloco((i - 1) * 1.55, 1, 0, 1.5, 0.26, 2, cor[i]!))
    const cipo = obj('cipo', -4, 0, -1, 3)
    const esquilo = obj('squirrel', -4, 0.4, 0, 1.24)
    const ninho = obj('cesto', 4, 0, -1, 1.12)
    const ovos = lista(3, (i) => luz(grupo, 4.3 - i * 0.3, 0, -1, 0.21))
    const folha = obj('leaf', 4, 3, -2, 2.2)
    const rastros = lista(12, (i) => ponto(i * 0.65 - 3.55, 0.5, 0, 0.13, 0x643516))
    const trilha = lista(15, (i) =>
      ponto(-5 + (i * 10) / 14, 0.1, 3 + 1.6 * sin((i * PI) / 14), 0.26, 0xffdf60),
    )
    return (d: Molde<5 | 13>, t: number, a?: Animacao | null) => {
      const topo = 1.1 + d.altura * 1.82
      cascas.forEach((o, i) => {
        o.visible = !d.visitasCampo
        o.position.set(3.55 + 0.17 * i, (topo + 2) * (1 - ((t * 0.42 + i / 3) % 1)), 1.75)
      })
      const f = a?.travessia === 'copa' ? avanco(a, 7) : null
      const b = f === null ? topo : alturaDoElevador(topo, f, 0.28)
      const fim = f === null ? topo : alturaDoElevador(topo, 1 - f, 0.24)
      plataformas[0]!.position.y = b
      plataformas[1]!.position.y = fim
      cipo.position.y = 0.32 + d.cipo * 1.82 + 0.1 * sin(t)
      segmentos.forEach((m, i) => {
        m.visible = tem(d.tabuas, i)
        m.position.y = topo + 0.07
      })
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
    return (d: Molde<6>, t: number, a?: Animacao | null) => {
      regador.position.x = ((a?.selecionado ?? 0) - 1) * 3
      regador.rotation.z = 0.17 * sin(t)
      calhas.forEach((o, i) => {
        o.visible = tem(d.calha, i)
        canos[i]!.visible = o.visible && tem(d.fluxo, i)
        const planta = livro.canteiros[i]
        plantas[i]!.forEach((m) => {
          m.visible =
            !!planta &&
            m.name === { cenoura: 'carrots', tomate: 'tomato', couve: 'couve' }[planta.planta]
          m.scale.y = m.scale.x * (planta?.etapa === 1 ? 0.43 : 1)
        })
      })
      goteiras.forEach((m, i) => {
        const j = i % 3
        m.visible = canos[j]!.visible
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
    return (d: Molde<7>, t: number, a?: Animacao | null) => {
      toldo.position.x = d.mesa ? 4 : -4
      ;[d.entrada, d.saida].forEach((k, i) => {
        sinais[i]!([-1, 2, 0][k] ?? -1)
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
    return (d: Molde<11>) =>
      molduras.forEach((f, i) => {
        const obra = porId[[d.quadro0, d.quadro1, d.quadro2][i]!]
        f(tem(d.ensaio, i) ? obra : null, tem(d.versoes, i) ? 'primeira' : 'atual')
      })
  }
  return natureza(c, ponto, marca)
}
