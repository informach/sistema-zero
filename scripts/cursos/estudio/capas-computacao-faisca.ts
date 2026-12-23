/** Na raiz, node scripts/cursos/estudio/capas-computacao-faisca.ts */
import direcao from '../../../art/aulas/direcao/computacao-faisca.json' with { type: 'json' }
import {
  art,
  border,
  cloud,
  dot,
  flight,
  g,
  garden,
  gerarCapas,
  gold,
  l,
  leaves,
  milk,
  p,
  person,
  rays,
  read,
  rect,
  star,
  table,
  twinkle,
  two,
  zap,
} from './capas-faisca.ts'

const { clipes } = direcao

const curso = 'docs/aulas-interativas/faisca/computacao'
function tablet(x: number, y: number, k: number, a: number, inner: string) {
  return g(
    rect(-365, -242, 730, 505, 45, '#12294c') +
      rect(-365, -252, 730, 505, 45, '#295186') +
      rect(-333, -218, 666, 436, 24, '#bdeeff') +
      dot(0, -235, 7, '#0a1e42') +
      rect(-43, 230, 86, 8, 4, '#9acbf7') +
      '<clipPath id="screen"><rect x="-333" y="-218" width="666" height="436" rx="24"/></clipPath><g clip-path="url(#screen)">' +
      inner +
      '</g>',
    x,
    y,
    k,
    a,
  )
}
function cover() {
  const game =
    cloud(-142, -90, 0.73) +
    cloud(228, -136, 0.55) +
    p('M-340 30Q-126-85 65 10T341-55V230H-340Z', '#70cd82') +
    p('M-340 100Q-201-22 21 53T340 31V230H-340Z', '#2caa85') +
    flight('M-240 40C-150-91-8 110 133-68', '#fff') +
    art('voo-flor', 211, -87, 195, 9) +
    art('voo-abelha', -187, -79, 227, -12) +
    art('voo-direita', -90, 121, 142) +
    art('voo-cima', 86, 121, 142)
  return (
    garden() +
    art('tempo-sol', 1492, 106, 147) +
    flight('M-20 223Q79 253 165 137') +
    art('voo-borboleta', 120, 118, 154, -21) +
    person('B', 355, 345, 1.95, 8, 5, 3, 'E') +
    person('D', 1249, 342, 2, -8, -5, 4, 'A') +
    zap(800, 251, 0.98, 6) +
    twinkle(598, 190, 0.84) +
    twinkle(1010, 186, 0.7) +
    rect(0, 863, 1600, 112, 0, '#ffce83') +
    rect(0, 941, 1600, 24, 0, '#de8447') +
    tablet(800, 674, 0.965, 0, game) +
    leaves(49, 974, 2.05, 14) +
    leaves(1554, 976, 2.09, -8) +
    leaves(322, 1001, 1.33, -7) +
    leaves(1280, 998, 1.19, 15) +
    art('voo-flor', 206, 821, 245, -12) +
    art('flor', 1401, 817, 164, 12) +
    art('flor', 375, 935, 114) +
    art('voo-flor', 1244, 942, 154) +
    twinkle(369, 668, 1.18) +
    twinkle(1233, 667, 0.88)
  )
}

// Cada cena escolhe uma pergunta visual do roteiro e evita revelar a solução da atividade.
function rhythm(night: boolean) {
  const tiles = night ? ['lua', 'estrela', 'lua', 'estrela'] : ['flor', 'abelha', 'flor', 'abelha']
  return (
    garden(night) +
    g(
      l('M-703-126Q0 29 703-126', '#ad6034', 16) + l('M-703-132Q0 23 703-132', gold, 10),
      night ? 498 : 1102,
      302,
      1,
      night ? 4 : -4,
    ) +
    (night
      ? person('D', 1270, 392, 2.39, -10, -6, -2, 'E')
      : person('B', 307, 393, 2.27, 9, 6, -1, 'E')) +
    g(
      tiles
        .map((key, i) =>
          g(
            rect(-100, 0, 200, 223, 42, night ? '#13265b' : '#1f8086') +
              rect(-100, -10, 200, 219, 42, milk) +
              rect(-15, -48, 30, 69, 12, '#ef8542') +
              art(key, 0, 100, 181),
            -354 + 236 * i,
            i === 0 || i === 3 ? -25 : 0,
            1,
            i * 4 - 6,
          ),
        )
        .join(''),
      night ? 498 : 1102,
      302,
      1,
      night ? 4 : -4,
    ) +
    twinkle(night ? 220 : 826, 128, 1.12) +
    twinkle(night ? 771 : 1339, 576, 0.83) +
    border(night)
  )
}
function houses() {
  const house = (x: number, plant: boolean) =>
    art('grupo-casinha', x, 389, 576) +
    (plant
      ? art('grupo-caule', x, 495, 182) + art('flor', x, 380, 187)
      : art('abelha', x, 431, 232, 10))
  return (
    garden() +
    house(412, true) +
    house(1188, false) +
    twinkle(800, 178, 0.94) +
    art('grupo-arvore', 172, 542, 256, -8) +
    art('grupo-aquario', 1416, 547, 249, 7) +
    border()
  )
}
function rules() {
  return (
    garden() +
    g(`<g transform="scale(-1 1)">${art('grupo-galho', 0, 0, 602)}</g>`, 1405, 222, 1, -4) +
    art('grupo-ave', 1323, 141, 228, 6) +
    flight('M-12 336C99 231 141 417 257 283S433 77 526 168') +
    art('grupo-borboleta', 511, 206, 321, 12) +
    art('grupo-caracol', 332, 532, 392, -3) +
    art('grupo-cao', 1230, 539, 372) +
    zap(787, 371, 1.32, 8) +
    twinkle(689, 188, 0.76) +
    border()
  )
}
function pot() {
  return (
    art('ordem-varanda', 800, 450, 1600) +
    person('B', 356, 334, 1.97, 10, 6, 0, 'A') +
    table(602) +
    art('ordem-vaso', 919, 567, 339) +
    art('ordem-flor', 920, 281, 361) +
    rays(730, 196, -43, 0.83) +
    zap(1254, 393, 1.03, -15) +
    twinkle(1118, 518, 0.72) +
    leaves(34, 931, 1.5, 12) +
    leaves(1582, 914, 1.32, -18)
  )
}
function juice() {
  return (
    art('ordem-cozinha', 800, 450, 1600) +
    person('D', 1240, 292, 1.94, -9, -6, 3, 'E') +
    table(570) +
    art('ordem-espremedor', 356, 441, 511, -5) +
    art('ordem-laranja', 540, 544, 286, 7) +
    art('ordem-copo', 831, 403, 395, 6) +
    rays(794, 128, 8, 0.84, '#f28c32') +
    twinkle(638, 302, 1.06) +
    twinkle(1484, 489, 0.71)
  )
}
function directions(long: boolean) {
  return (
    garden() +
    (long
      ? art('voo-flor', 259, 321, 370, -10) +
        flight('M453 327C737 280 740 657 1114 452') +
        art('voo-esquerda', 720, 403, 256, 0) +
        art('voo-borboleta', 1282, 337, 477, 12) +
        twinkle(1051, 173) +
        leaves(227, 694, 0.83, 7) +
        zap(477, 555, 0.65, 17)
      : art('voo-abelha', 319, 387, 489, -11) +
        flight('M524 437H1004Q1035 437 1035 406V239Q1035 208 1066 208H1223') +
        art('voo-direita', 722, 448, 287, 0) +
        art('voo-cima', 1035, 304, 233) +
        art('voo-flor', 1373, 213, 341, 12) +
        twinkle(693, 229) +
        twinkle(1242, 497, 0.9)) +
    border()
  )
}
function obstacle(above: boolean) {
  return (
    garden() +
    art('voo-tabuleiro', 800, 364, 926) +
    (above
      ? art('voo-flor', 506, 214, 242) +
        art('plano-pedra', 1094, 213, 248) +
        art('voo-borboleta', 1094, 503, 251, 7) +
        art('voo-cima', 1400, 393, 230, 0) +
        rays(1263, 129, 49, 0.62, '#f46e35') +
        zap(206, 366, 1.06, -13)
      : art('voo-abelha', 506, 503, 243, -8) +
        art('voo-flor', 800, 213, 238) +
        art('plano-pedra', 800, 506, 257) +
        art('plano-choque', 654, 467, 89) +
        art('voo-direita', 209, 463, 242) +
        person('B', 1417, 418, 1.64, -10, -6, 1, 'E')) +
    border()
  )
}
function weather() {
  return (
    garden() +
    person('B', 801, 389, 2.21, -6, -5, -6, 'E') +
    art('tempo-sol', 1268, 188, 312) +
    art('tempo-nuvem', 335, 125, 369) +
    art('tempo-gotas', 314, 332, 443) +
    art('tempo-guarda', 379, 480, 144, -21) +
    art('tempo-chapeu', 1233, 516, 296, 11) +
    twinkle(1441, 390, 0.73) +
    border()
  )
}
function picnic() {
  const cloth =
    '<pattern id="xadrez" width="100" height="100" patternUnits="userSpaceOnUse">' +
    rect(0, 0, 100, 100, 0, milk) +
    '<g fill="#fb5452" opacity=".64"><rect width="50" height="100"/><rect width="100" height="50"/></g></pattern>'
  return (
    garden() +
    art('tempo-gramado', 1390, 356, 442) +
    art('tempo-casinha', 276, 368, 427) +
    art('tempo-sol', 589, 146, 222) +
    art('tempo-nuvem', 952, 126, 332) +
    p('M519 487H1171L1451 743H206Z', '#b35639') +
    cloth +
    p('M519 478H1171L1451 732H206Z', 'url(#xadrez)') +
    art('tempo-cesta', 837, 438, 524, -4).replace(
      /<rect x="70" y="17".*?<path d="M82 43[^>]*\/>/s,
      '',
    ) +
    art('ordem-laranja', 556, 580, 172, 6) +
    zap(1193, 387, 0.96, -9) +
    border()
  )
}
function light() {
  return (
    art('toque-quarto', 800, 450, 1600) +
    person('B', 342, 372, 2.23, 8, 6, 1, 'E') +
    art('toque-aceso', 770, 368, 189) +
    rays(699, 250, -47, 0.63, '#ef8542') +
    art('toque-ursinho', 1178, 413, 300, -6) +
    twinkle(1046, 291, 0.75) +
    twinkle(1336, 398, 0.62) +
    star(582, 565, 30)
  )
}
function fan() {
  return (
    art('toque-sala', 800, 450, 1600) +
    person('D', 1184, 359, 2.31, -9, -6, -1, 'A') +
    table(626) +
    g(
      art('vento-base', 260, 343, 520) +
        art('vento-rotor', 260, 225, 364, 39) +
        art('vento-grade', 260, 225, 450) +
        g(art('vento-fita', 0, 120, 52), 61, 130, 1, 76) +
        art('vento-no', 61, 130, 54),
      260,
      58,
      0.94,
    ) +
    art('vento-brisa', 846, 330, 192, -5) +
    twinkle(788, 156, 0.91) +
    twinkle(821, 537, 0.7)
  )
}
function album() {
  return (
    art('guarde-atelie', 800, 450, 1600) +
    person('B', 325, 374, 2.15, 11, 5, 0, 'E') +
    g(
      art('guarde-tablet', 0, 0, 896) +
        art('guarde-flor', -195, -2, 342) +
        art('guarde-abelha', 195, -2, 321, 9),
      1053,
      379,
      0.96,
      -6,
    ) +
    twinkle(628, 198, 1.2) +
    twinkle(1469, 638, 0.93)
  )
}
function boxes() {
  const box = (x: number, y: number, mark: string) =>
    g(
      art('guarde-caixa', 180, 166, 360) +
        art('guarde-tampa', 180, 68, 360) +
        art(`guarde-${mark}`, 180, 62, 114),
      x,
      y,
      1.25,
    )
  return (
    art('guarde-atelie', 800, 450, 1600) +
    person('D', 802, 305, 1.98, 5, -5, 4, 'E') +
    table(546) +
    box(121, 292, 'lua') +
    box(1024, 292, 'estrela') +
    twinkle(280, 199, 0.92) +
    rays(1260, 230, 6, 0.83)
  )
}
function drawing() {
  return (
    art('licenca-sala', 800, 450, 1600) +
    person('H', 311, 311, 2.45, 8, 5, 3) +
    person('D', 1281, 326, 2.03, -9, -6, 2, 'E') +
    table(587) +
    art('licenca-folha', 803, 362, 496, -9) +
    twinkle(1103, 226, 1.03) +
    twinkle(533, 517, 0.87) +
    art('lapis', 1106, 628, 175, 18)
  )
}
function help() {
  return (
    art('licenca-atelie', 800, 450, 1600) +
    person('B', 309, 351, 2.03, 9, 6, -1, 'E') +
    person('H', 1293, 302, 2.44, -9, -5, 4) +
    table(602) +
    tablet(803, 484, 0.789, 0, art('licenca-aviso', 0, 0, 682)) +
    rays(807, 201, 0, 0.94, '#f4882b') +
    star(150, 181, 31) +
    star(1428, 503, 28)
  )
}
const scenes = [
  () => rhythm(false),
  () => rhythm(true),
  houses,
  rules,
  pot,
  juice,
  () => directions(false),
  () => directions(true),
  () => obstacle(false),
  () => obstacle(true),
  weather,
  picnic,
  light,
  fan,
  album,
  boxes,
  drawing,
  help,
]

if (clipes.length !== scenes.length) throw Error('Conferir novas partes')
await gerarCapas({
  curso,
  disciplina: 'Computação',
  nome: 'O jardim das ideias',
  capa: cover,
  partes: scenes.map((desenhar, i) => {
    const a = Math.floor(i / 2) + 1,
      b = (i % 2) + 1
    const title = clipes[i].titulo
    const manifest = JSON.parse(read(`${curso}/nativo/aula-${a}.manifesto.json`))
    const block = manifest.blocks.find((item: { key: string }) => item.key === `video-${b}`)
    if (
      clipes[i].clipe !== `computacao-faisca-a${two(a)}-p${two(b)}` ||
      manifest.sections[b - 1].title !== title ||
      !manifest.sections[b - 1].blockKeys.includes(block.key) ||
      block.plannedVideo?.split('\n')[0] !== `Título: ${title}`
    )
      throw Error(`Título divergente na aula ${a}, parte ${b}`)

    return { titulo: title, desenhar }
  }),
})
