import { casco, cavalinhos, cestos } from './exploracao'

type Caixa = (
  x: number,
  z: number,
  w: number,
  d: number,
  topo: number,
  base?: number,
  giro?: number,
  circular?: boolean,
  inclinacao?: number,
) => void
type Degrau = (
  x: number,
  z: number,
  w: number,
  d: number,
  topo: number,
  base: number,
  alternar: boolean,
  redondo: boolean,
) => void

// As superfícies das escadas e das plataformas saem das mesmas medidas da
// malha. Partes altas deixam passagem sob o brinquedo.
export function montarAcessos(caixa: Caixa, desenhar: Degrau) {
  const disco = (x: number, z: number, r: number, h: number, base = 0) =>
    caixa(x, z, r * 2, r * 2, h, base, 0, true)
  function escada(
    x: number,
    z: number,
    dx: number,
    dz: number,
    largura: number,
    n: number,
    h: number,
    inicio = 0,
    continuo = false,
  ) {
    const w = dx ? Math.abs(dx) : largura,
      d = dz ? Math.abs(dz) : largura
    // Na escada longa, uma face inclinada elimina as trinta quinas que
    // prendiam a cápsula. A espessura ainda permite passar sob a parte alta.
    if (continuo) {
      const comprimento = d * n
      const angulo = Math.atan2(h - inicio, comprimento)
      const centro = (inicio + h) / 2
      caixa(
        x,
        z + (dz * (n - 1)) / 2,
        largura,
        Math.hypot(comprimento, h - inicio),
        centro + 0.06,
        centro - 0.22,
        0,
        false,
        angulo,
      )
    }
    for (let i = 0; i < n; i++) {
      const topo = inicio + ((h - inicio) * (i + 1)) / n,
        base = Math.max(0, topo - 0.28)
      const px = x + i * dx,
        pz = z + i * dz
      if (!continuo) caixa(px, pz, w, d, topo, base)
      desenhar(px, pz, w, d, topo, base, i % 2 === 0, false)
    }
  }
  function anel(x: number, z: number, r: number, h: number) {
    disco(x, z, r, h)
    desenhar(x, z, r * 2, r * 2, h, 0, h < 0.22, true)
  }
  // Cabine com acesso frontal, teto e assento independentes.
  anel(57, 4, 4.4, 0.15)
  disco(57, 4, 4, 0.3)
  escada(57, 10.64, 0, -0.39, 1.4, 9, 1.34)
  disco(57, 6.42, 1.31, 1.34, 0.66)
  disco(57, 6.42, 1.36, 3.7, 3.33)
  caixa(57, 6.42, 1.35, 0.75, 1.575, 1.34)
  caixa(57, 6.02, 1.35, 0.14, 2.18, 1.34)
  for (const k of [-1, 1]) {
    caixa(57 + 5 * k, 6.42, 2.36, 2.36, 4.8, 2)
    for (const j of [-1, 1]) {
      caixa(57 + 0.86 * k, 6.42 + 0.83 * j, 0.095, 0.095, 3.4, 1.34)
      for (let i = 0; i < 4; i++)
        disco(
          57 + k * (5 - ((i + 0.5) * 5) / 12),
          1.18 + j * 1.05 + (i + 0.5) * 0.09,
          0.42,
          i + 1,
          i,
        )
    }
  }
  eixoDaRoda()
  function eixoDaRoda() {
    caixa(57, 4, 4.8, 2.05, 4, 1.8)
    for (const k of [-1, 1]) caixa(57 + k * 3.7, 4, 2.7, 2.05, 4.4, 2.38)
  }
  // Abertura frontal do guarda-corpo dos balões.
  anel(49, 23, 6.84, 0.15)
  anel(49, 23, 6.43, 0.3)
  disco(49, 23, 6.1, 0.4)
  disco(49, 23, 1.14, 4)
  for (let i = 2; i <= 22; i++) {
    const a = (i * Math.PI) / 12
    caixa(49 + 6 * Math.sin(a), 23 + 6 * Math.cos(a), 1.59, 0.22, 1.4, 0.4, a)
  }
  for (const c of cestos) disco(c.x, c.z, 0.91, 1.62, 0.73)
  for (let i = 0; i < 3; i++) anel(76, 17, 7.12 - i * 0.4, 0.16 * (i + 1))
  disco(76, 17, 6, 0.605)
  disco(76, 17, 0.75, 5.5)
  for (const [i, c] of cavalinhos.entries()) {
    const y = i % 2 ? 1.24 : 0.76
    caixa(c.x, c.z, 0.64, 1.48, y + 1.175, 0.6, c.a + Math.PI / 2)
    caixa(
      c.x + 0.93 * Math.cos(c.a),
      c.z - 0.93 * Math.sin(c.a),
      0.56,
      0.9,
      y + 1.96,
      0.6,
      c.a + Math.PI / 2,
    )
  }
  // Acesso pela abertura lateral de cada carro.
  for (let i = 0; i < 3; i++) escada(69.6 - i * 3.22, 53.7, 0, 0.4, 1.02, 4, 0.7)
  for (let i = 0; i < 2; i++) escada(89.6 - i * 3.22, 6.4, 0, -0.28, 1.02, 6, 1.09)
  for (const k of [-1, 1]) {
    for (const j of [-1, 1])
      for (let i = 0; i < 4; i++) disco(78 + 2.6 * k, 37 + j * (1.8 - i * 0.4), 0.23, i + 1, i)
    disco(78 + 0.72 * k, 37, 0.06, 5, 1)
  }
  caixa(78, 37, 1.55, 0.75, 1.175, 0.92)
  caixa(78, 36.6, 1.55, 0.14, 1.78, 0.92)
  // Escada livre ao lado da escada íngreme do percurso guiado.
  escada(90.8, 33.25, 0, -0.35, 1.8, 30, 4.125, 0, true)
  caixa(90.8, 22, 1.8, 1.8, 4.125, 3.875)
  desenhar(90.8, 22, 1.8, 1.8, 4.125, 3.875, false, false)
  caixa(93, 22, 2.6, 2.7, 4.125, 3.875)
  for (let i = 0; i < 6; i++) caixa(93, 19.97 + i * 0.21, 2.12, 0.48, (i + 1) * 0.69, i * 0.69)
  for (const k of [-1, 1]) disco(93 + k, 23, 0.12, 5)
  caixa(94, 22, 0.24, 2, 5.12, 4.86)
  disco(49, 41, 4, 0.47)
  disco(49, 41, 3.62, 1.07, 0.47)
  escada(54.92, 41, -0.44, 0, 1.8, 6, 1.07)
  caixa(casco.x, casco.z, casco.w, casco.d, 0.78, -1.4)
  caixa(casco.x, casco.z, 0.84, 1.35, 1.62, 0.77)
}
