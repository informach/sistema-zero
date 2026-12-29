/** Na raiz, node scripts/cursos/estudio/capas-matematica-faisca.ts */
import direcao from '../../../art/aulas/direcao/matematica-olimpica-faisca.json' with {
  type: 'json',
}
import editorial from '../../../docs/aulas-interativas/faisca/matematica-olimpica/curso-editorial.json' with {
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
  gold,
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

const curso = editorial.pasta
const m = (id: string, x: number, y: number, w: number, a = 0) => art(`mat-${id}`, x, y, w, a)
const fundo = (id: string) => m(id, 800, 450, 1600)
const sombra = (x: number, y: number, rx: number, ry = 20) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#632544" opacity=".17"/>`
const bandeja = (x: number, y: number, w: number, h: number, f = '#fff9e6') =>
  rect(x, y + 15, w, h, 54, '#db8847') +
  rect(x, y, w, h, 54, '#ffcc84') +
  rect(x + 16, y + 16, w - 32, h - 32, 41, f)
const brilho = (x: number, y: number) => twinkle(x, y, 0.88)
const realce = (x: number, y: number, a = 0) => rays(x, y, a, 0.88, '#ff8127')
const carro = (cor: string, x: number, y: number, w: number, a = 0) => m(`carro-${cor}`, x, y, w, a)
const ursinhos = ['mat-canela', 'urso-mel', 'urso-cacau', 'mat-laco']
const urso = (i: number, x: number, y: number, w: number, a = 0) => art(ursinhos[i], x, y, w, a)
const flor = (x: number, y: number, w: number) => art('voo-flor', x, y, w, -8)
const direcaoCurva = (x: number, y: number, a: number, k = 1) =>
  g(
    l('M-101 30Q-24-65 83 0M39 18L83 0L66-44', milk, 42) +
      l('M-101 30Q-24-65 83 0M39 18L83 0L66-44', '#7044cc', 24),
    x,
    y,
    k,
    a,
  )

// O mesmo jardim e o mesmo trio de Computação, agora construindo com formas.
function capa() {
  const casa =
    rect(-190, 10, 380, 239, 26, '#184cb8') +
    rect(-190, 0, 380, 231, 26, '#398aff') +
    rect(-174, 12, 348, 27, 12, '#75c5ff') +
    p('M-85 249V144A85 85 0 0 1 85 144V249Z', '#163172') +
    p('M-244 0Q-257-12-240-25L-15-182Q0-193 15-182L240-25Q257-12 244 0Z', '#ba3050') +
    p('M-244-14Q-256-27-239-39L-15-196Q0-207 15-196L239-39Q256-27 244-14Z', '#ff5263') +
    l('M-157-77L0-185L61-142', '#ffa5a2', 13) +
    dot(0, -93, 52, '#c4344c') +
    dot(0, -98, 48, gold) +
    dot(-12, -110, 16, '#ffec92')
  return (
    garden() +
    art('tempo-sol', 1480, 107, 148) +
    flight('M-9 258Q93 209 134 138') +
    m('dias-borboleta', 123, 122, 166, -24) +
    person('B', 339, 332, 1.9, 8, 5, 3, 'E') +
    person('D', 1257, 336, 1.98, -8, -5, 4, 'A') +
    zap(804, 219, 0.95, 7) +
    twinkle(604, 175, 0.9) +
    twinkle(997, 153, 0.82) +
    rect(0, 712, 1600, 249, 0, '#ffd88e') +
    rect(0, 914, 1600, 46, 0, '#ed9553') +
    rect(0, 906, 1600, 11, 0, '#fff1b6') +
    sombra(804, 865, 548, 47) +
    g(casa, 800, 590) +
    m('pistas-dado', 465, 756, 277, -9) +
    urso(3, 1118, 700, 295, 6) +
    carro('verde', 827, 824, 389) +
    leaves(22, 956, 1.81, 12) +
    leaves(1574, 959, 1.86, -10) +
    flor(195, 845, 189) +
    flor(1442, 804, 185) +
    twinkle(554, 548, 0.87) +
    twinkle(1046, 464, 0.75)
  )
}
function cadeiras() {
  return (
    fundo('sala') +
    person('D', 1335, 309, 1.93, -9, -5, 3, 'E') +
    table(552) +
    many(3, (i) => {
      const x = 206 + i * 323
      return sombra(x, 648, 115) + art('cadeirinha', x, 473, 281) + urso(i, x, 363, 209)
    }) +
    sombra(1116, 650, 105) +
    urso(3, 1116, 525, 209, 5) +
    brilho(851, 141) +
    brilho(362, 242)
  )
}
function contar() {
  const pontos = [
    [173, 190],
    [554, 455],
    [944, 188],
    [1330, 461],
  ]
  return (
    fundo('medir-mesa') +
    flight('M200 197C420 140 296 536 602 467S755 139 987 198S1126 543 1320 467', '#36a6a0') +
    pontos
      .map(([x, y], i) => sombra(x + 40, y + 161, 121) + urso(i, x + 50, y, 243, i % 2 ? 7 : -6))
      .join('') +
    art('toque', 371, 342, 167, -13) +
    brilho(760, 519) +
    zap(1350, 171, 0.64, 12)
  )
}
const pato = (x: number, y: number, w: number, volta = false) =>
  `<g transform="translate(${x} ${y}) scale(${volta ? -1 : 1} 1)">${m('onda', 0, w * 0.35, w * 1.23) + m('patinho', 0, 0, w)}</g>`
function lagoa() {
  return (
    fundo('lagoa') +
    pato(427, 405, 212) +
    pato(638, 538, 218) +
    pato(761, 371, 209) +
    pato(1152, 542, 203) +
    pato(1138, 355, 195) +
    flight('M1008 429Q936 428 913 481', '#1886aa') +
    l('M912 439L902 490L955 490', '#1886aa', 11) +
    twinkle(1086, 239, 0.82) +
    border()
  )
}
function ninho() {
  return (
    fundo('tarde') +
    pato(434, 401, 211, true) +
    pato(666, 535, 212, true) +
    pato(803, 369, 212, true) +
    p('M950 605Q1217 432 1600 449V900H815Z', '#80cc67') +
    sombra(1260, 627, 221) +
    m('ninho', 1260, 565, 525) +
    m('patinho', 1144, 466, 227, 6) +
    m('patinho', 1366, 447, 250, -6) +
    m('palha', 1260, 587, 525) +
    brilho(1023, 314) +
    border()
  )
}
const cores = ['verde', 'roxo', 'laranja', 'vermelho', 'rosa', 'turquesa']
function garagem(x: number, azul: boolean) {
  return g(
    m(azul ? 'garagem-azul' : 'garagem-amarela', 210, 377, 420) +
      many(azul ? 4 : 2, (i) => carro(cores[(azul ? 0 : 4) + i], 210, 193 + 148 * i, 240)),
    x,
    34,
    0.846,
  )
}
function pares() {
  return (
    fundo('atelie') +
    person('D', 310, 351, 2.04, 9, 5, 1, 'A') +
    table(570) +
    garagem(632, true) +
    garagem(1178, false) +
    many(2, (i) => m('par', 1083, 196 + 125 * i, 211)) +
    twinkle(589, 162, 0.78) +
    brilho(1081, 509)
  )
}
function transferir() {
  return (
    fundo('sacola-parede') +
    table(529) +
    rect(165, 233, 374, 358, 38, '#368bf6') +
    rect(185, 254, 334, 315, 28, milk) +
    rect(1061, 233, 374, 358, 38, gold) +
    rect(1081, 254, 334, 315, 28, milk) +
    many(3, (i) => carro(cores[i], 352, 317 + i * 101, 183)) +
    many(2, (i) => carro(cores[4 + i], 1248, 369 + i * 110, 197)) +
    flight('M481 208Q785-41 1095 196', '#4778c5') +
    l('M1034 199L1108 209L1088 141', '#4778c5', 18) +
    sombra(799, 532, 196, 23) +
    carro('vermelho', 793, 350, 490, -8) +
    realce(769, 177, -7) +
    brilho(993, 486)
  )
}
function colar() {
  return (
    fundo('sala') +
    person('B', 325, 316, 1.92, 8, 5, 2, 'A') +
    table(564) +
    l('M490 89Q1025 725 1586 95', '#81543c', 14) +
    many(6, (i) => {
      const t = 0.135 + 0.146 * i
      return m(
        i % 3 === 2 ? 'conta-azul' : 'conta-rosa',
        490 + 1070 * t + 26 * t * t,
        89 + 1272 * t * (1 - t) + 6 * t * t,
        147,
        i % 3 === 2 ? -36 + i * 14 : 0,
      )
    }) +
    m('boite-contas', 1020, 580, 584) +
    twinkle(1206, 175, 1.22) +
    brilho(616, 446)
  )
}
function ritmo() {
  return (
    fundo('bancada-ritmo') +
    m('refrao', 806, 157, 351, -8) +
    m('carta-palma', 310, 346, 329, -9) +
    m('carta-toque', 682, 464, 306, -3) +
    m('carta-palma', 1038, 437, 290, 4) +
    m('carta-toque', 1371, 346, 286, 10) +
    realce(283, 101, -13) +
    brilho(1166, 183)
  )
}
function lados() {
  return (
    rect(0, 0, 1600, 900, 0, '#ffd094') +
    '<g transform="scale(1 .88)">' +
    fundo('pipa-bancada') +
    '</g>' +
    m('pipa-papel', 751, 385, 476) +
    m('pipa-lado-0-0', 751, 385, 504) +
    m('pipa-canto', 513, 147, 74) +
    m('pipa-canto', 989, 147, 74) +
    m('pipa-guia', 917, 273, 260) +
    brilho(408, 446) +
    brilho(1151, 335)
  )
}
function girou() {
  return (
    fundo('pipa-campo') +
    person('D', 286, 363, 1.96, 8, 4, -4, 'E') +
    m('pipa-papel', 754, 427, 300) +
    direcaoCurva(956, 175, -28, 0.81) +
    m('pipa-voando', 1187, 357, 606, 7) +
    twinkle(872, 328, 0.64) +
    leaves(36, 972, 1.98, 17) +
    leaves(1570, 945, 1.84, -21)
  )
}
function trilha() {
  return (
    fundo('trilha-tabuleiro') +
    m('trilha-bandeira', 193, 481, 114) +
    m('trilha-pino', 258, 464, 134) +
    m('trilha-dado-3', 1286, 223, 245, 12) +
    realce(248, 287) +
    brilho(922, 183)
  )
}
function rio() {
  return (
    fundo('rio') +
    m('rio-bandeira', 123, 439, 118) +
    many(4, (i) =>
      m(
        i === 3 ? 'rio-pedra-chegada' : i === 0 ? 'rio-pedra-comeco' : 'rio-pedra',
        357 + i * 336,
        590,
        283,
      ),
    ) +
    m('rio-debinha', 357, 301, 353) +
    flight('M526 451Q680 213 792 441', milk) +
    l('M748 424L798 448L816 397', milk, 14) +
    zap(1109, 202, 0.76, 12) +
    brilho(1450, 415) +
    leaves(0, 913, 1.12, 18) +
    leaves(1599, 925, 1.17, -16)
  )
}
function tapete() {
  return (
    fundo('sala') +
    person('D', 331, 355, 2.12, 9, 5, 2, 'E') +
    table(572) +
    g(
      sombra(0, 201, 404) +
        m('tapete-lua', -219, 0, 348) +
        m('tapete-foguete', 219, 0, 348) +
        l('M-27 -151H27V151H-27Z', '#e24d37', 9, '14 20') +
        realce(0, -202),
      1103,
      383,
      1.04,
      -5,
    ) +
    brilho(621, 220)
  )
}
function girar() {
  return (
    fundo('tapete-chao') +
    m('tapete-dupla', 525, 375, 752) +
    m('tapete-faixa', 1008, 375, 182) +
    direcaoCurva(1232, 199, -42, 0.95) +
    m('tapete-estrelas', 1325, 395, 408, -15) +
    brilho(1385, 588)
  )
}
function alinhar() {
  return (
    fundo('atelie') +
    person('B', 266, 292, 1.69, 9, 4, 2, 'E') +
    person('D', 1348, 301, 1.76, -9, -4, 2, 'A') +
    table(490) +
    bandeja(486, 92, 637, 539, '#f4ffed') +
    l('M550 162V604', '#6634b8', 9, '17 19') +
    m('medir-rosa', 886, 281, 381) +
    m('medir-azul', 807, 488, 508) +
    brilho(885, 162) +
    realce(623, 209, -1)
  )
}
function medir() {
  return (
    fundo('medir-mesa') +
    l('M301 150V616', '#7248c5', 13, '13 23') +
    m('medir-rosa', 631, 226, 660) +
    m('medir-azul', 741, 421, 880) +
    many(4, (i) => m('medir-bloco', 411 + 220 * i, 562, 220)) +
    zap(1334, 222, 0.79, 15) +
    twinkle(1015, 247, 0.94)
  )
}
function lavar() {
  return (
    fundo('dias-banheiro') +
    person('D', 324, 319, 1.94, 9, 4, 4, 'E') +
    table(527) +
    m('dias-bolhas', 867, 178, 330, -14) +
    m('dias-sabao', 706, 495, 277, -9) +
    m('dias-enxaguar', 1032, 430, 328) +
    m('dias-toalha', 1374, 442, 346, 8) +
    brilho(636, 251) +
    twinkle(1242, 202, 0.98)
  )
}
function dias() {
  return (
    garden() +
    m('dias-ramo', 302, 137, 716) +
    m('dias-casulo', 448, 349, 270, -4) +
    flight('M626 407C852 230 959 618 1087 404') +
    m('dias-borboleta', 1254, 300, 494, 12) +
    twinkle(988, 147) +
    many(3, (i) =>
      g(
        rect(-87, -77, 174, 162, 27, '#8e8de0') +
          rect(-87, -88, 174, 162, 23, milk) +
          rect(-87, -88, 174, 41, 15, '#7943db') +
          art('tempo-sol', 0, 11, 97),
        650 + i * 210,
        566,
      ),
    ) +
    border()
  )
}
function umaPista() {
  return (
    fundo('atelie') +
    person('B', 323, 306, 1.9, 8, 4, 2, 'A') +
    table(549) +
    m('pistas-dado', 674, 491, 287, -8) +
    m('pistas-bola', 982, 470, 316) +
    m('pistas-livro', 1330, 403, 441, 11) +
    art('quadro-lupa', 838, 171, 274, -11) +
    brilho(1111, 151)
  )
}
function duasPistas() {
  return (
    fundo('sacola-parede') +
    table(516) +
    m('pistas-redondo', 689, 171, 245, -8) +
    m('pistas-listras', 976, 171, 245, 7) +
    m('pistas-bola', 344, 471, 379) +
    m('pistas-listrada', 804, 479, 379) +
    m('pistas-listrado', 1255, 478, 379) +
    zap(1454, 155, 0.6, 11) +
    twinkle(458, 198, 0.87)
  )
}
const bola = (x: number, y: number, w: number, a = 0) => m('sacola-bola', x, y, w, a)
function caixa() {
  return (
    fundo('sacola-parede') +
    person('D', 302, 324, 1.96, 9, 6, 3, 'A') +
    table(516) +
    g(
      m('sacola-caixa-fundo', 340, 180, 680) +
        carro('vermelho', 173, 234, 222) +
        carro('verde', 456, 222, 226) +
        bola(324, 254, 113) +
        bola(587, 249, 119) +
        m('sacola-caixa-frente', 340, 180, 680),
      597,
      136,
      1.3,
    ) +
    realce(1014, 106) +
    brilho(1474, 153)
  )
}
function saco() {
  return (
    fundo('sacola-quarto') +
    table(541) +
    sombra(799, 603, 236) +
    g(
      m('sacola-saco-fundo', 200, 220, 400) +
        bola(141, 321, 110) +
        bola(260, 321, 110, -14) +
        bola(200, 220, 110, 18) +
        m('sacola-saco-frente', 200, 220, 400),
      563,
      68,
      1.19,
    ) +
    flight('M76 357Q174 472 267 363') +
    zap(363, 307, 0.97, -14) +
    m('incognita-colar', 1225, 268, 239, 10) +
    brilho(1137, 509)
  )
}
const boneca = (x: number, y: number, w: number, a = 0) => m('sacola-boneca', x, y, w, a)
function fila() {
  return (
    fundo('tapete-chao') +
    rect(92, 95, 1416, 530, 126, '#3a978f') +
    rect(92, 80, 1416, 530, 126, '#68cebc') +
    rect(120, 105, 1360, 480, 103, '#d6fff3') +
    many(4, (i) => carro(cores[i], 302 + i * 332, 258, 234)) +
    many(4, (i) => boneca(553 + i * 165, 452, 146)) +
    brilho(225, 461) +
    brilho(1323, 438)
  )
}
function mostrar() {
  return (
    fundo('atelie') +
    person('B', 279, 333, 1.87, 7, 5, 4, 'A') +
    person('H', 1332, 308, 2.05, -6, -5, 4) +
    table(577) +
    g(
      bandeja(-285, -271, 570, 542, '#fffdf5') +
        carro('vermelho', 0, -136, 302) +
        l('M0 -44V31', '#008773', 11, '8 21') +
        boneca(0, 144, 163),
      806,
      338,
      1,
      -6,
    ) +
    realce(965, 346, 85) +
    twinkle(1116, 210)
  )
}
// Uma composição por chave de roteiro. Título e ordem vêm dos dados de produção.
const cenas: Record<string, () => string> = {
  'video-1-ideia': cadeiras,
  'video-1-exemplo': contar,
  'video-2-ideia': lagoa,
  'video-2-exemplo': ninho,
  'video-3-ideia': pares,
  'video-3-exemplo': transferir,
  'video-4-ideia': colar,
  'video-4-exemplo': ritmo,
  'video-5-ideia': lados,
  'video-5-exemplo': girou,
  'video-6-ideia': trilha,
  'video-6-exemplo': rio,
  'video-7-ideia': tapete,
  'video-7-exemplo': girar,
  'video-8-ideia': alinhar,
  'video-8-exemplo': medir,
  'video-9-ideia': lavar,
  'video-9-exemplo': dias,
  'video-10-ideia': umaPista,
  'video-10-exemplo': duasPistas,
  'video-11-ideia': caixa,
  'video-11-exemplo': saco,
  'video-12-ideia': fila,
  'video-12-exemplo': mostrar,
}
const partes = editorial.aulas.flatMap(({ numero, id, partes }, i) => {
  const base = `${curso}/aulas/${two(numero)}-${id}`
  const roteiro = read(`${base}.roteiro.md`).split(/\r?\n/)
  const manifesto = JSON.parse(read(`${base}.manifesto.json`))
  if (numero !== i + 1 || partes.length !== 2 || manifesto.courseSlug !== editorial.slug)
    throw Error(base)
  return partes.map(({ key, titulo }, j) => {
    const clipe = `video-${numero}-${key}`
    const plano = direcao.clipes[i * 2 + j]
    const bloco = manifesto.blocks.find((b: { key: string }) => b.key === clipe)
    const secao = manifesto.sections[j]
    if (
      !cenas[clipe] ||
      !roteiro.includes(`## Parte ${j + 1} · ${titulo}`) ||
      plano?.clipe !== clipe ||
      plano.titulo !== titulo ||
      secao?.title !== titulo ||
      !secao.blockKeys.includes(clipe) ||
      bloco?.plannedVideo?.split('\n')[0] !== `Título: ${titulo}`
    )
      throw Error(`Confira o título e a cena de ${clipe}`)
    return { titulo, desenhar: cenas[clipe] }
  })
})
if (partes.length !== direcao.clipes.length || partes.length !== Object.keys(cenas).length)
  throw Error('Conferir novas partes')
// Cerca de 70 px acima da posição de Computação em Full HD, para os controles do player.
await gerarCapas({
  curso,
  disciplina: 'Matemática',
  nome: editorial.curso,
  linhaTitulo: 770,
  partes,
  capa,
})
