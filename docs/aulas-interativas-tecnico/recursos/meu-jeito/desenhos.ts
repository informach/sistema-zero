/**
 * Os desenhos de exemplo dos prints do Passo a passo de "O Jogo do Meu Jeito": a nave e a pedra
 * feitas como as aulas pedem, no MESMO desenho inicial dos blocos de Pinta (`desenhoInicialDaNave`
 * e `desenhoInicialDaPedra`: os ids, a grade, a paleta e a animação de dois quadros).
 *
 * - A nave (pixel 32, paleta Arcade) é simétrica, como o Espelho lado a lado a faz: a borda preta
 *   fechada, o corpo pintado com o balde, a janela do Retângulo e a luz clara no alto das asas, com
 *   as quatro linhas de baixo vazias (Aula 2). Na Aula 3, o quadro 1 ganha o fogo curto (duas
 *   linhas) e o quadro 2 é a cópia com o fogo comprido (as quatro linhas).
 * - A pedra (vetor 64) fica na parte de baixo do quadro: a forma da Caneta com curvas em alguns
 *   pontos, contorno escuro e três crateras sem contorno (Aula 4). Na Aula 5, a chama de três
 *   pontas vai para o fundo da pilha e o quadro 2 muda só as crateras e as pontas da chama.
 */
import { getPalette } from '../../../../packages/pinta/src/core/palette'
import { desenhoInicialDaNave, desenhoInicialDaPedra } from '../../qa/meu-jeito-projeto'

type Quadro = { width: number; height: number; data: number[] }
type DesenhoPixel = { animations: { frames: Quadro[][] }[] }
type Forma = Record<string, unknown>
type DesenhoVetor = { animations: { frames: Forma[][] }[] }

// Os índices da paleta Arcade (`packages/pinta/src/core/palette.ts`).
const BRANCO = 1
const LARANJA = 4
const AMARELO = 5
const CORPO = 6 // #249ca3
const LUZ = 9 // #87f2ff, o tom mais claro do corpo
const PRETO = 15

/** A meia largura da nave em cada linha (a coluna 15 e a 16 são o meio). */
const PERFIL: Record<number, number> = {
  2: 1,
  3: 1,
  4: 2,
  5: 2,
  ...Object.fromEntries([6, 7, 8, 9, 10].map((y) => [y, 3])),
  ...Object.fromEntries([11, 12, 13].map((y) => [y, 4])),
  14: 6,
  15: 8,
  16: 10,
  17: 12,
  ...Object.fromEntries([18, 19, 20, 21, 22, 23].map((y) => [y, 13])),
  24: 3,
  25: 3,
  26: 3,
  27: 2,
}

function naveSemFogo(): number[] {
  const g = new Array<number>(32 * 32).fill(0)
  const dentro = (x: number, y: number) => {
    const w = PERFIL[y]
    return w !== undefined && x >= 16 - w && x <= 15 + w
  }
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      if (!dentro(x, y)) continue
      const borda = !dentro(x - 1, y) || !dentro(x + 1, y) || !dentro(x, y - 1) || !dentro(x, y + 1)
      g[y * 32 + x] = borda ? PRETO : CORPO
    }
  // A janela do Retângulo, no meio do corpo.
  for (let y = 8; y <= 12; y++) for (const x of [15, 16]) g[y * 32 + x] = BRANCO
  // A luz no alto das asas, dos dois lados (o espelho repete).
  for (let x = 6; x <= 12; x++)
    for (const xx of [x, 31 - x]) if (g[18 * 32 + xx] === CORPO) g[18 * 32 + xx] = LUZ
  for (let x = 4; x <= 12; x++)
    for (const xx of [x, 31 - x]) if (g[19 * 32 + xx] === CORPO) g[19 * 32 + xx] = LUZ
  return g
}

/** O fogo do motor: duas linhas no quadro 1, quatro no quadro 2. */
function comFogo(base: number[], linhas: 2 | 4): number[] {
  const g = [...base]
  const pintar = (y: number, cores: number[]) =>
    cores.forEach((c, i) => {
      g[y * 32 + 14 + i] = c
    })
  pintar(28, [LARANJA, AMARELO, AMARELO, LARANJA])
  pintar(29, [0, LARANJA, LARANJA, 0])
  if (linhas === 4) {
    pintar(29, [LARANJA, AMARELO, AMARELO, LARANJA])
    pintar(30, [0, LARANJA, LARANJA, 0])
    pintar(31, [0, LARANJA, LARANJA, 0])
  }
  return g
}

/** A nave da Aula 2 (sem fogo, o quadro 2 vazio) ou da Aula 3 (os dois quadros com fogo). */
export function naveDeExemplo(aula: 2 | 3): unknown {
  const d = desenhoInicialDaNave() as DesenhoPixel
  const anim = d.animations[0]
  if (!anim) throw new Error('A nave inicial não tem animação')
  const base = naveSemFogo()
  const quadros = aula === 2 ? [base, null] : [comFogo(base, 2), comFogo(base, 4)]
  anim.frames = anim.frames.map((camadas, i) =>
    camadas.map((c) => ({ ...c, data: quadros[i] ?? c.data })),
  )
  return d
}

const PEDRA = '#8a7a9e'
const CONTORNO = '#3d3352'
const CRATERA = '#5a4b6e'

/**
 * O contorno da pedra, no dialeto que a Caneta e o Editar os pontos usam (M, L, C e Z absolutos):
 * pontos ligados por linhas, e alguns cantos arredondados (os cantos que o Ponto suave arredonda).
 */
function contornoDaPedra(): string {
  type P = [number, number]
  const curva = (de: P, controle: P, ate: P) => {
    const terco = (ponta: P) =>
      ponta.map((v, i) => Math.round((v + (2 / 3) * ((controle[i] ?? 0) - v)) * 100) / 100)
    const [c1, c2] = [terco(de), terco(ate)]
    return `C ${c1.join(' ')} ${c2.join(' ')} ${ate.join(' ')}`
  }
  return [
    'M 12 40',
    curva([12, 40], [12, 30], [22, 28]),
    'L 30 24',
    curva([30, 24], [40, 22], [46, 28]),
    'L 54 34',
    curva([54, 34], [58, 44], [52, 52]),
    'L 44 58',
    curva([44, 58], [32, 62], [22, 58]),
    'L 14 52 Z',
  ].join(' ')
}
const D_PEDRA = contornoDaPedra()
const chama = (pontas: [number, number, number]) =>
  `M 18 34 L 20 ${pontas[0]} L 28 22 L 32 ${pontas[1]} L 38 22 L 46 ${pontas[2]} L 48 34 Z`

const forma = (id: string, f: Forma): Forma => ({
  id,
  motionId: id,
  opacity: 1,
  rotation: 0,
  stroke: null,
  ...f,
})
function pedra(crateras: [number, number][], comChama: [number, number, number] | null): Forma[] {
  const raio = [5, 3.5, 2.5]
  return [
    ...(comChama ? [forma('chama', { type: 'path', d: chama(comChama), fill: '#ff8135' })] : []),
    forma('pedra', {
      type: 'path',
      d: D_PEDRA,
      fill: PEDRA,
      stroke: { color: CONTORNO, width: 2 },
    }),
    ...crateras.map(([cx, cy], i) =>
      forma(`cratera-${i + 1}`, {
        type: 'ellipse',
        cx,
        cy,
        rx: raio[i],
        ry: raio[i],
        fill: CRATERA,
      }),
    ),
  ]
}

/** A pedra da Aula 4 (o quadro 2 vazio) ou da Aula 5 (a chama atrás e o quadro 2 mudado). */
export function pedraDeExemplo(aula: 4 | 5): unknown {
  const d = desenhoInicialDaPedra() as DesenhoVetor
  const anim = d.animations[0]
  if (!anim) throw new Error('A pedra inicial não tem animação')
  const crateras: [number, number][] = [
    [28, 42],
    [42, 48],
    [24, 52],
  ]
  anim.frames =
    aula === 4
      ? [pedra(crateras, null), []]
      : [
          pedra(crateras, [12, 8, 12]),
          pedra(
            [
              [31, 42],
              [44, 49],
              [26, 51],
            ],
            [9, 5, 9],
          ),
        ]
  return d
}

// ── Os mesmos desenhos em SVG, para as cenas do jogo e a capa ────────────────────────────────

/** Um quadro da nave da Aula 3 (com o fogo), em SVG de 32 × 32, um retângulo por quadradinho. */
export function naveSvg(quadro: 0 | 1): string {
  const d = naveDeExemplo(3) as DesenhoPixel
  const dados = d.animations[0]?.frames[quadro]?.[0]?.data
  if (!dados) throw new Error('A nave de exemplo não tem esse quadro')
  const cores = getPalette('arcade').colors
  const rects = dados
    .map((c, i) =>
      c
        ? `<rect x="${i % 32}" y="${Math.floor(i / 32)}" width="1.02" height="1.02" fill="${cores[c]}"/>`
        : '',
    )
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">${rects}</svg>`
}

/** Um quadro da pedra da Aula 5 (com a chama atrás), em SVG de 64 × 64. */
export function pedraSvg(quadro: 0 | 1): string {
  const d = pedraDeExemplo(5) as DesenhoVetor
  const formas = d.animations[0]?.frames[quadro]
  if (!formas) throw new Error('A pedra de exemplo não tem esse quadro')
  const corpo = formas
    .map((f) => {
      const contorno = f.stroke as { color: string; width: number } | null
      const tinta = `fill="${f.fill}"${contorno ? ` stroke="${contorno.color}" stroke-width="${contorno.width}" stroke-linejoin="round"` : ''}`
      return f.type === 'ellipse'
        ? `<ellipse cx="${f.cx}" cy="${f.cy}" rx="${f.rx}" ry="${f.ry}" ${tinta}/>`
        : `<path d="${f.d}" ${tinta}/>`
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${corpo}</svg>`
}
