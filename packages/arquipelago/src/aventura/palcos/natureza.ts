import * as T from 'three'
import { tem } from '../autoria'
import { flutuar } from '../habitats'
import type { Animacao, Cena, Marca, Molde, PontoDeLuz } from './pecas'

import { avanco, lista } from './pecas'

const { sin, cos, PI } = Math
// Cada instalação é montada uma vez. Os marcadores são visuais e não entram
// na física da canoa nem nas rotas dos brinquedos.
export function natureza(
  { id, bloco, obj, luz, grupo, x, y, z, solid }: Cena,
  ponto: PontoDeLuz,
  marca: Marca,
) {
  if (id === 12) {
    const pata = obj('duck', 0, 0.08, -2, 1.26)
    const patinhos = [-1, 1].map((v) => obj('duck', v, 0.08, -1.5, 0.62))
    const pena = obj('leaf', 0, 0, -1, 0.65)
    const visor = obj('visor', 0, 0.03, -0.8, 0.95)
    for (let k = 0; k < 6; k++) obj('grass', 3 + sin(k) * 0.7, -0.32, -4.1 + cos(k) * 0.7, 1.42)
    return (d: Molde<12>, t: number, a?: Animacao | null) => {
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
    return (d: Molde<14 | 20>, t: number, a?: Animacao | null) => {
      folhas.forEach((m, i) => {
        m.visible = tem(d.telhado, i) && !(id === 14 && (a?.campo || d.protecao))
        m.rotation.z = (i - 1) * 0.26
        if (id === 14) m.rotation.x = 1.12
        pocos[i]!.visible = !m.visible && !!d.chuva && !(id === 14 && d.protecao)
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
    return (d: Molde<15>) => {
      visor.position.x = [0, -4, 4][d.posto]!
      cervo.rotation.y = [-0.6, 0.11, 0.46, 0.1][d.espera]!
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
    return (d: Molde<16>, _t: number, a?: Animacao | null) => {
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
    return (d: Molde<17>, t: number, a?: Animacao | null) => {
      const f = a ? avanco(a) : 0.5 - 0.5 * cos(t)
      placas[0]!.rotation.z = (d.entrada - 1) * 1.35
      placas[1]!.rotation.z = -d.saida * 0.71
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
    return (d: Molde<18>) =>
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
    return (d: Molde<19>) => {
      lado.position.x = (d.angulo - 1) * 2
      metades[0]!.position.set(lado.position.x, 2.86, 1)
      metades[1]!.position.set(0, 2.47, -3.7)
      metades[1]!.scale.setScalar(12.7 / 8)
      reflexo.visible = !!d.banco && d.angulo === 1
      agua.scale.x = d.banco ? 3.5 : 2.7
    }
  }
  return () => {}
}
