/** Na raiz, node scripts/cursos/estudio/capas-financas-faisca.ts */
import direcao from '../../../art/aulas/direcao/olitef-faisca-fundamentos.json' with {
  type: 'json',
}
import editorial from '../../../docs/aulas-interativas/faisca/educacao-financeira/roteiros/curso.json' with {
  type: 'json',
}
import {
  art,
  border,
  dot,
  flight,
  g,
  garden,
  gerarCapas,
  l,
  leaves,
  many,
  milk,
  p,
  person,
  rays,
  read,
  rect,
  table,
  twinkle,
  two,
  zap,
} from './capas-faisca.ts'

const curso = 'docs/aulas-interativas/faisca/educacao-financeira'
const fin = (id: string, x: number, y: number, w: number, a = 0) => art(`fin-${id}`, x, y, w, a)
const ficha = (x: number, y: number, w: number, a = 0) => art('ficha', x, y, w, a)
const sombra = (x: number, y: number, r: number, h = 20) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="#723647" opacity=".18"/>`
const claro = (x: number, y: number, a = 0) => rays(x, y, a, 0.83, '#ff8621')
const fichas = (n: number, x: number, y: number, w: number) =>
  many(n, (i) => ficha(x + (i - (n - 1) / 2) * w, y, w))
function bandeiras() {
  const cores = ['#ff6667', '#ffbf23', '#22bf9f', '#5594ff']
  return (
    l('M365-20Q800 136 1235-20', '#2f629c', 5) +
    many(11, (i) => {
      const x = 410 + i * 78
      return g(
        p('M-32 0H32L0 69Z', cores[i % 4]),
        x,
        58 - (x - 800) ** 2 * 0.00041,
        1,
        (5 - i) * 3.4,
      )
    })
  )
}
function sala(tema = 'creme') {
  const [cor, faixa] =
    tema === 'rosa'
      ? ['#ffeded', '#ffdddd']
      : tema === 'azul'
        ? ['#e3f8ff', '#ccf0ff']
        : ['#fff2d8', '#ffe7c2']
  return rect(0, 0, 1600, 960, 0, cor) + many(14, (i) => rect(i * 120, 0, 59, 690, 0, faixa))
}
function toldo() {
  return many(13, (i) => {
    const cor = i % 2 ? '#fff7df' : '#32baa3'
    return (
      rect(125 * i - 13, -82, 126, 198, 61, '#daaa78') + rect(125 * i - 13, -97, 126, 197, 61, cor)
    )
  })
}
// A caixa é composta na mesma ordem e nas mesmas posições de arte_caixas.py.
function caixa(x: number, y: number, w: number, trancada = false) {
  const conteudo = trancada
    ? fin('calendario', 0, -166, 440) +
      many(3, (i) => fin('sol-do-dia', 144 * (i - 1), -175, 102)) +
      fin('caixa-frente-lisa', 0, 0, 560) +
      fin('caixa-tampa', 0, 0, 560) +
      fin('cadeado', 0, 77, 150)
    : fin('caixa-fundo', 0, 0, 560) +
      ficha(-76, -44, 128, -9) +
      ficha(76, -44, 128, 9) +
      fin('caixa-frente', 0, 0, 560)
  return g(sombra(0, 269, 289, 30) + conteudo, x, y, w / 560)
}

function capa() {
  return (
    garden() +
    art('tempo-sol', 1486, 102, 158) +
    flight('M-35 188Q75 175 114 119') +
    art('mat-dias-borboleta', 129, 117, 164, -22) +
    person('B', 332, 331, 1.9, 8, 5, 4, 'E') +
    person('D', 1260, 338, 1.98, -8, -5, 4, 'A') +
    zap(808, 193, 0.85, 9) +
    twinkle(597, 159, 0.93) +
    twinkle(1021, 121, 0.8) +
    rect(0, 708, 1600, 252, 0, '#ffd88e') +
    rect(0, 912, 1600, 48, 0, '#ed9553') +
    rect(0, 905, 1600, 10, 0, '#fff1b6') +
    caixa(800, 622, 557) +
    ficha(803, 374, 209, -10) +
    twinkle(675, 333, 0.64) +
    twinkle(949, 385, 0.74) +
    sombra(415, 869, 141) +
    fin('bola', 414, 741, 285, -14) +
    sombra(1179, 875, 124) +
    fin('laranja', 1181, 703, 313, 9) +
    leaves(14, 955, 1.7, 18) +
    leaves(1582, 950, 1.8, -20) +
    art('voo-flor', 147, 837, 168, -12) +
    art('voo-flor', 1467, 832, 168, 19)
  )
}

function trocas() {
  return (
    sala() +
    toldo() +
    person('B', 314, 311, 1.44, 8, 5, 4, 'E') +
    table(555) +
    sombra(826, 627, 273) +
    fichas(3, 826, 527, 183) +
    art('lapis', 1280, 357, 488, 4) +
    claro(1492, 226, 63) +
    g(l('M-130 0H130L69-56M130 0L69 56', '#117d78', 31), 817, 283, 1, -9) +
    twinkle(528, 183, 0.69) +
    twinkle(1083, 442, 0.8)
  )
}
function celular() {
  const tela = g(
    fin('celular', 0, 0, 620) + many(5, (i) => fin('azul', (i - 2) * 97, 12, 87)),
    434,
    337,
    1.1,
    -8,
  )
  return (
    sala('azul') +
    table(553) +
    sombra(470, 600, 317) +
    tela +
    sombra(1338, 600, 154) +
    art('maquina', 1329, 413, 430, 7) +
    g(
      l('M-51-43Q-14-33-9 4M-40-85Q31-68 37 0M-29-130Q72-112 83-10', '#196bcd', 17),
      929,
      288,
      0.93,
      45,
    ) +
    zap(1190, 105, 0.424, 13) +
    art('picole', 970, 491, 316, -11) +
    twinkle(1519, 166, 0.84) +
    twinkle(111, 121, 0.9)
  )
}
function ajuda() {
  return (
    sala('rosa') +
    bandeiras() +
    person('B', 310, 310, 1.5, 8, 5, 3, 'O') +
    table(548) +
    fin('casa', 821, 288, 482, -6) +
    sombra(824, 626, 227) +
    art('lapis', 813, 559, 442, 58) +
    sombra(1323, 612, 168) +
    fin('bola', 1322, 422, 402, 14) +
    claro(1340, 172, 4) +
    twinkle(583, 466, 0.71) +
    twinkle(1187, 129, 0.85)
  )
}
function sobrou() {
  return (
    sala('azul') +
    toldo() +
    table(544) +
    g(
      fin('foto', 0, 0, 620) + fin('carteira', 0, -7, 522) + fichas(2, 0, 80, 104),
      425,
      372,
      1.1,
      -7,
    ) +
    sombra(1323, 615, 129) +
    art('picole', 1324, 339, 459, 11) +
    g(
      l('M149 0Q231 13 226 69', '#ba713a', 12) +
        p('M-164 -77H85L164 0L85 77H-164Q-187 77 -187 54V-54Q-187 -77 -164 -77Z', '#f8b751') +
        p('M-158 -66H80L149 0L80 66H-158Q-176 66 -176 46V-46Q-176 -66 -158 -66Z', milk) +
        dot(106, 0, 10, '#c67532') +
        fichas(2, -38, 0, 121),
      1018,
      417,
      1,
      -17,
    ) +
    twinkle(100, 175, 0.7) +
    twinkle(1491, 524, 0.83) +
    twinkle(898, 163, 0.8)
  )
}
function precos() {
  const barraca = (lado: 'sol' | 'lua', x: number, n: number) =>
    g(
      fin(`barraca-${lado}`, 380, 430, 760) +
        art('lapis', 265, 475, 414) +
        fin(`placa-preco-${n}`, 589, 443, 182),
      x,
      50,
      0.733,
    )
  return (
    garden() +
    barraca('sol', 83, 2) +
    barraca('lua', 960, 3) +
    zap(803, 242, 0.72, 8) +
    twinkle(647, 135, 0.73) +
    twinkle(950, 394, 0.72) +
    border()
  )
}
function trilha() {
  const casas = [
    [235, 492],
    [450, 443],
    [583, 262],
    [780, 175],
    [965, 290],
    [1085, 467],
  ]
  return (
    garden() +
    l('M235 492C387 492 470 482 583 262Q750 37 965 290Q1085 585 1261 401', '#118f84', 116) +
    l('M235 492C387 492 470 482 583 262Q750 37 965 290Q1085 585 1261 401', milk, 94) +
    l('M235 492C387 492 470 482 583 262Q750 37 965 290Q1085 585 1261 401', '#ffb94a', 14, '8 27') +
    many(6, (i) => {
      const [x, y] = casas[i]
      return (
        dot(x, y + 9, 89, '#c88951') +
        dot(x, y, 89, milk) +
        (i < 2
          ? ficha(x, y, 184)
          : dot(x, y, 72, '#ffdf96') +
            `<circle cx="${x}" cy="${y}" r="61" fill="none" stroke="#c6883c" stroke-width="6" stroke-dasharray="12 12"/>`)
      )
    }) +
    fin('trilha-chegada', 1355, 323, 416) +
    rays(1340, 117, 4, 0.86, '#ff9026') +
    zap(290, 190, 0.77, -13) +
    twinkle(999, 101, 0.71) +
    border()
  )
}
function guardar() {
  return (
    garden(true) +
    art('lua', 1341, 206, 287, 15) +
    person('B', 347, 299, 1.51, 9, 6, 4, 'E') +
    table(551) +
    caixa(874, 355, 568) +
    twinkle(590, 163, 1.1) +
    twinkle(1117, 224, 0.95) +
    twinkle(1403, 464, 0.79)
  )
}
function prazo() {
  return (
    sala() +
    table(527) +
    caixa(423, 328, 566, true) +
    sombra(1203, 592, 258) +
    art('pipoca', 1212, 365, 542, 6) +
    zap(856, 212, 0.64, 14) +
    twinkle(1505, 148, 0.75) +
    twinkle(894, 488, 0.86) +
    twinkle(91, 400, 0.66)
  )
}
function combinado() {
  return (
    sala() +
    toldo() +
    person('B', 301, 304, 1.44, 8, 6, 1, 'E') +
    person('D', 1309, 300, 1.5, -8, -6, 2, 'A') +
    table(542) +
    l('M542 338Q777 122 1044 318L973 313M1044 318L1036 246', '#1b74cd', 22) +
    ficha(780, 227, 197, -8) +
    sombra(800, 624, 130) +
    fin('laranja', 802, 477, 286, 4) +
    twinkle(1006, 458, 0.8) +
    twinkle(592, 195, 0.64)
  )
}
function emprestimo() {
  return (
    garden() +
    person('B', 243, 309, 1.38, 7, 5, 1, 'E') +
    fin('quebrou', 1340, 427, 512) +
    sombra(880, 593, 242) +
    fin('governo', 880, 404, 485) +
    g(
      l('M-159 0H159L109-42M159 0L109 42', milk, 50) +
        l('M-159 0H159L109-42M159 0L109 42', '#165ecf', 25),
      560,
      290,
      0.795,
      -18,
    ) +
    ficha(493, 176, 145, -11) +
    ficha(629, 133, 145, 11) +
    twinkle(1340, 164, 0.84) +
    border()
  )
}
function valor() {
  return (
    garden() +
    p('M917-10H1600V554Q1137 455 783 527Z', '#d4eaff') +
    fin('solzinho', 324, 223, 398) +
    fin('chuvinha', 1284, 225, 414) +
    g(fin('estrela', 0, 0, 499), 798, 260, 1, -7) +
    rect(30, 439, 734, 153, 67, '#fff7da') +
    rect(837, 439, 734, 153, 67, '#eef8ff') +
    fichas(6, 397, 515, 117) +
    fichas(4, 1204, 515, 117) +
    twinkle(592, 106, 0.79) +
    twinkle(1043, 349, 0.75) +
    border()
  )
}
function feira() {
  return (
    garden() +
    fin('feira', 1060, 330, 932) +
    person('B', 275, 241, 1.28, 8, 5, 3, 'E') +
    g(fin('estrela', 0, 0, 391), 428, 532, 1, -10) +
    twinkle(560, 315, 0.75) +
    twinkle(1479, 149, 0.99) +
    border()
  )
}

const cenas: Record<string, () => string> = {
  'a01-p01': trocas,
  'a01-p02': celular,
  'a02-p01': ajuda,
  'a02-p02': sobrou,
  'a03-p01': precos,
  'a03-p02': trilha,
  'a04-p01': guardar,
  'a04-p02': prazo,
  'a05-p01': combinado,
  'a05-p02': emprestimo,
  'a06-p01': valor,
  'a06-p02': feira,
}
const partes = editorial.lessons.flatMap((aula, i) => {
  const n = i + 1
  const roteiro = read(`${curso}/roteiros/${aula.key}.roteiro.md`).split(/\r?\n/)
  const manifesto = JSON.parse(read(`${curso}/nativo/aula-${n}.manifesto.json`))
  if (
    aula.parts.length !== 2 ||
    manifesto.courseSlug !== 'educacao-financeira-faisca' ||
    manifesto.title !== aula.title
  )
    throw Error(aula.key)
  return aula.parts.map(({ key, title }, j) => {
    const cena = `a${two(n)}-p${two(j + 1)}`
    const plano = direcao.clipes[i * 2 + j]
    const bloco = manifesto.blocks.find((b: { key: string }) => b.key === `video-${j + 1}`)
    const secao = manifesto.sections[j]
    if (
      !cenas[cena] ||
      key !== `${editorial.key}-${cena}` ||
      plano?.clipe !== key ||
      plano.titulo !== title ||
      !roteiro.includes(`## Parte ${j + 1}. ${title}`) ||
      secao?.title !== title ||
      !bloco ||
      !secao.blockKeys.includes(bloco.key) ||
      bloco.plannedVideo?.split('\n')[0] !== `Título: ${title}`
    )
      throw Error(`Confira o título e a cena de ${key}`)
    return { titulo: title, desenhar: cenas[cena] }
  })
})
if (partes.length !== direcao.clipes.length || partes.length !== Object.keys(cenas).length)
  throw Error('Conferir novas partes')
await gerarCapas({
  curso,
  disciplina: 'Educação financeira',
  nome: editorial.name.split(': ').at(-1) ?? editorial.name,
  linhaTitulo: 770,
  partes,
  capa,
})
