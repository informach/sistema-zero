import * as T from 'three'
import type * as C from '../contratos'
import { escadaDoCastelo } from '../passeios'
import type { Montagem } from './montagem'
import { azul, coral, cores, grupo, mar, mel, roxo } from './primitivas'

const { PI, cos, sin } = Math
export function* montarCastelo(
  { formas }: Pick<Montagem, 'formas'>,
  scene: T.Scene,
  land: C.Terreno,
  solid: C.Solido,
) {
  const { peca, caixa, disco, bola, anel, haste } = formas
  // Pátio, salão, biblioteca, passagem e mirante. A câmera recua até o obstáculo mais próximo.
  const piso = land(112, -100),
    castelo = grupo(scene, 0, piso, 0),
    fachada = grupo(castelo),
    alas = grupo(castelo)
  const pedra = 0xffdcaa,
    sombra = 0xd6906a
  const frente = { z: -89, espessura: 1.4 }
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
    muro(fachada, 112 + 9 * k, frente.z, 12, frente.espessura, 6)
    torre(fachada, 112 + 15 * k, -89, 10)
    torre(castelo, 112 + 15 * k, -115, 13)
    muro(alas, 112 + 15 * k, -102, 1.2, 26, 6)
    muro(alas, 112 + 5.5 * k, -108, 1, 13, 3.8)
    const fimDaAla = -97
    const encontro = frente.z - frente.espessura / 2 + 0.01
    muro(alas, 112 + 5.5 * k, (fimDaAla + encontro) / 2, 1, encontro - fimDaAla, 3.8)
    caixa(fachada, 112 + k * 4, 5, -88.25, 1.4, 3, 0.2, coral)
    bola(fachada, 112 + k * 4, 5, -88, 0.46, mel)
    caixa(fachada, 112 + k * 2.94, 2.35, -89, 0.49, 4.7, 1.7, sombra)
  }
  muro(castelo, 112, -115, 30, 1.4, 9)
  caixa(fachada, 112, 6, -89, 6, 3.1, 1.45, pedra)
  solid(112, -89, 6, 1.45, 0, false, piso + 4.45, 3.1)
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
  const escada = escadaDoCastelo
  for (let i = 0; i < 20; i++)
    caixa(
      castelo,
      escada.x,
      i * 0.42 + 0.35,
      escada.z,
      escada.largura - 0.4,
      0.16,
      escada.profundidade,
      mel,
    )
  for (const x of [escada.x - 1, escada.x + 1])
    caixa(castelo, x, 4.5, escada.z, 0.2, 9, 0.34, 0x803e37)
  // O passeio guiado sobe pela frente e passa para a passarela acima da escada.
  solid(escada.x, escada.z, escada.largura, escada.profundidade, 0, false, piso, 9)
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
  return { piso, castelo, tampa, joias, estante, segredo }
}
