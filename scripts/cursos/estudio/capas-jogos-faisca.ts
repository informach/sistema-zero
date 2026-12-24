/** Na raiz, node scripts/cursos/estudio/capas-jogos-faisca.ts */
import { readdirSync, writeFileSync } from 'node:fs'
import trilha from '../../../docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json' with {
  type: 'json',
}
import {
  art,
  border,
  cloud,
  dot,
  g,
  garden,
  gerarCapas,
  gold,
  l,
  leaves,
  many,
  p,
  person,
  rays,
  read,
  rect,
  sky,
  star,
  table,
  twinkle,
  two,
  zap,
} from './capas-faisca.ts'

const raiz = 'docs/aulas-interativas/faisca/criacao-de-jogos'
const cv = (key: string, x: number, y: number, w: number, a = 0) => art(`cv-${key}`, x, y, w, a)
const ellipse = (x: number, y: number, rx: number, ry: number, c: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`
const shadow = (x: number, y: number, rx: number) => ellipse(x, y, rx, rx * 0.15, '#10336638')
const ink = '#262447',
  white = '#fff',
  orange = '#ffad43',
  berry = '#ee536b',
  blue = '#1e59ce'
const path = (d: string, color: string, w = 3.3, stroke = ink) => p(d, color) + l(d, stroke, w)
const eye = (x: number, y: number, r: number) =>
  ellipse(x, y, r * 0.81, r, ink) + dot(x - r * 0.25, y - r * 0.42, r * 0.28, white)
const mouth = (x: number, y: number, k = 1) =>
  g(p('M-10 0Q0 2 10 0C8 15 -8 15 -10 0Z', ink) + p('M-6 7Q0 3 6 7Q0 14 -6 7', '#f57586'), x, y, k)
const kid = (who: 'B' | 'D', x: number, y = 336, k = 2.08, open = false) =>
  person(who, x, y, k, x < 800 ? 8 : -8, x < 800 ? 6 : -6, 2, open ? 'A' : 'E')
const friends = (y = 311) => kid('B', 295, y + 20, 2.05) + kid('D', 1300, y, 2.04, true)
const halo = (x: number, y: number, r: number) =>
  dot(x, y, r, '#fff49533') + dot(x, y, r * 0.77, '#fff49544') + dot(x, y, r * 0.56, '#fff8c671')
const spark = (x: number, y: number, k = 1) => twinkle(x, y, k, '#ffdb46')
const focus = (x: number, y: number, a = 0, k = 0.84) => rays(x, y, a, k, '#ff873c')
const touch = (x: number, y: number, w = 300, a = -10, emphasis = true) =>
  g(
    dot(0, 0, 76, '#ffffff52') +
      l('M-63 35A72 72 0 1 1 62 36', white, 11) +
      (emphasis ? rays(0, -87, 0, 0.52, gold) : '') +
      cv('mao', 95, 203, 330),
    x,
    y,
    w / 330,
    a,
  )
const note = (x: number, y: number, k = 1, a = 0, c = berry) =>
  g(
    l('M-26 23V-36L32-52V6', white, 26) +
      l('M-26 23V-36L32-52V6', c, 14) +
      l('M-26-26L32-42', c, 15) +
      [-1, 1]
        .map((i) =>
          g(
            ellipse(0, 0, 27, 22, white) + ellipse(0, 0, 21, 16, c),
            i < 0 ? -40 : 18,
            i < 0 ? 25 : 9,
            1,
            -20,
          ),
        )
        .join(''),
    x,
    y,
    k,
    a,
  )
const jumping = (x: number, y: number, k = 1) =>
  g(l('M-31 0L-39 61M8 5V98M49 0L57 53', white, 12), x, y, k)
const flag = (x: number, y: number, k = 1) =>
  g(
    l('M0 -85V93', ink, 16) +
      l('M0 -80V91', white, 9) +
      path('M0 -70C50 -119 82 -33 136 -85V3C84 50 54 -26 0 20Z', '#24d77d', 9, '#065e5e') +
      l('M18 -60Q37 -68 62 -52', '#b8ffd3', 8) +
      dot(0, -89, 13, gold),
    x,
    y,
    k,
  )
const trail = (d: string, c = '#126891') => l(d, white, 20, '7 31') + l(d, c, 10, '7 31')
function arrow(x: number, y: number, w: number, a = 0, c = blue) {
  const d = 'M-90 -15H20V-48L89 0L20 48V15H-90Z'
  return g(l(d, '#113f7933', 23) + path(d, c, 12, white), x, y, w / 190, a)
}
function party(seed = 0) {
  return many(40, (i) =>
    g(
      rect(-6, -16, 12, 32, 4, [berry, '#ffdf48', '#49dbbf', '#8b6bff', white][i % 5]),
      (37 + i * 197 + seed * 113) % 1590,
      24 + ((113 * i + seed * 33) % 528),
      0.55 + (i % 7) / 10,
      (i * 65) % 180,
    ),
  )
}
// Os traços da cara e as cores continuam os do selo do gato. As patas mostram a ação.
type Face = 'normal' | 'feliz' | 'surpresa' | 'sono' | 'brava' | 'triste'
function head(face: Face) {
  const eyes =
    face === 'feliz'
      ? l('M-23 1Q-16-12 -9 1M18 1Q25 -12 32 1', ink, 4.7)
      : face === 'sono'
        ? l('M-23 0Q-16 7 -9 0M18 0Q25 7 32 0', ink, 4)
        : eye(-16, 0, 7.4) + eye(25, 0, 7.4)
  const brows =
    face === 'brava'
      ? l('M-25 -16L-8 -10M17 -10L33 -16', ink, 4)
      : face === 'triste'
        ? l('M-24 -11L-10 -17M18 -17L31 -11', ink, 3)
        : face === 'surpresa'
          ? l('M-23 -16Q-18 -20 -11 -18M20 -18Q27 -20 31 -16', ink, 3)
          : ''
  const lips =
    face === 'feliz'
      ? mouth(5, 17, 1.32)
      : face === 'surpresa'
        ? ellipse(5, 23, 6, 7, ink)
        : ['brava', 'triste'].includes(face)
          ? l('M-4 25Q5 14 14 25', ink, 3.4)
          : l('M5 15V18Q0 26 -6 19M5 18Q10 26 16 19', ink, 3.1)
  return (
    path(
      'M-50 -6L-43 -49Q-42 -56 -35 -52L-12 -35Q0 -38 14 -35L37 -52Q45 -56 45 -47L50 -4C65 65 -69 65 -50 -6Z',
      orange,
    ) +
    p('M-42 -19L-37 -41L-22 -30ZM42 -19L38 -41L24 -30Z', '#ff7268') +
    p('M-13 -33Q-7 -4 -4 -34L3 -34Q7 -11 12 -33Q0 -36 -13 -33', '#eb7628') +
    ellipse(5, 19, 29, 18, '#ffe4b2') +
    eyes +
    brows +
    ellipse(-29, 11, 7, 4, '#ff8060') +
    ellipse(36, 11, 7, 4, '#ff8060') +
    path('M1 11H9L5 15Z', ink, 2.5) +
    lips +
    l('M-34 6L-56 2M-34 15L-56 19M39 6L57 2M39 15L56 20', ink, 2.9)
  )
}
function cat(
  x: number,
  y: number,
  k: number,
  pose: 'salta' | 'anda' | 'senta' | 'oi' | 'rosto' = 'senta',
  face: Face = 'normal',
  a = 0,
) {
  if (pose === 'rosto') return g(head(face), x, y, k, a)
  const leap = pose === 'salta',
    walk = pose === 'anda',
    active = walk || leap
  const tail = active ? 'M-22 51C-92 70 -60 -9 -91 11' : 'M-21 64C-75 87 -80 37 -67 30'
  function leg(d: string) {
    return l(d, ink, 22) + l(d, orange, 16)
  }
  const paws = leap
    ? leg('M-24 59L-53 65') + leg('M-4 62L-19 82') + leg('M-19 41L-48 35') + leg('M18 43L53 27')
    : walk
      ? leg('M-28 56L-49 78H-42') + leg('M-20 60L-5 78H1') + leg('M13 57L31 73L41 70')
      : leg('M-9 57L-9 76') + leg('M13 57L14 76')
  const wave =
    pose === 'oi'
      ? leg('M20 55L48 32') +
        g(
          path(
            'M-15 23L-19 1C-29 -17 -16 -27 -10 -19C-8 -34 7 -33 8 -20C22 -30 28 -12 19 -3L16 23Q-1 36 -15 23Z',
            orange,
            3,
          ) +
            dot(-12, -11, 3, '#a54631') +
            dot(0, -16, 3, '#a54631') +
            dot(12, -11, 3, '#a54631') +
            path('M-10 8Q0 -10 10 8Q13 16 1 14Q-12 16 -10 8', '#ff7e75', 2, '#9b402c'),
          50,
          17,
          0.76,
          22,
        )
      : ''
  return g(
    l(tail, ink, 21) +
      l(tail, orange, 15) +
      l(active ? 'M-91 11q8 -6 13 3' : 'M-67 30q-4 3 -5 11', '#ffe4b2', 14) +
      ellipse(active ? -9 : 0, 48, active ? 41 : 31, 31, ink) +
      ellipse(active ? -9 : 0, 48, active ? 38 : 28, 28, orange) +
      ellipse(1, 54, 19, 18, '#ffe4b2') +
      paws +
      g(head(face), active ? 10 : 0, 0, 1, leap ? -6 : pose === 'oi' ? -6 : 0) +
      wave,
    x,
    y,
    k,
    a,
  )
}
function prize(x: number, y: number, k: number, a = 0, face = true) {
  const shape =
    'M-6 -38Q0 -50 6 -38L16 -20L37 -17Q50 -15 41 -5L26 10L29 32Q30 44 19 39L0 29L-19 39Q-30 44 -29 32L-26 10L-41 -5Q-50 -15 -37 -17L-16 -20Z'
  return g(
    path(shape, '#ffad2c', 4, '#b85c15') +
      g(p(shape, '#ffe344'), 0, -3, 0.91) +
      l('M-28 -10L-14 -12L-5 -26', '#fffab5', 5) +
      (face
        ? eye(-12, 0, 5.5) +
          eye(12, 0, 5.5) +
          mouth(0, 7, 0.86) +
          ellipse(-21, 9, 4, 3, '#ff8463') +
          ellipse(21, 9, 4, 3, '#ff8463')
        : ''),
    x,
    y,
    k,
    a,
  )
}

function beach(sun = true) {
  return (
    sky('#69d5ff', '#fff9cf') +
    cloud(126, 200, 1.3) +
    cloud(1174, 162, 1.15) +
    (sun ? art('sol', 1451, 130, 185) : '') +
    p('M0 408Q206 361 361 401T791 408T1244 379T1600 373V960H0Z', '#149fd5') +
    p('M0 457Q215 406 380 449T849 454T1272 430T1600 420V960H0Z', '#42d9df') +
    p('M0 530Q232 477 493 531T1095 515T1600 517V960H0Z', white) +
    p('M0 549Q232 496 493 550T1095 534T1600 536V960H0Z', '#ffd894') +
    many(23, (i) =>
      ellipse((i * 311) % 1600, 594 + ((i * 73) % 338), 4 + 3 * (i % 5), 5, '#edaf67'),
    )
  )
}
function pond() {
  return (
    garden() +
    p('M0 636Q700 464 1600 568V960H0Z', '#9bf3e4') +
    p('M0 653Q700 489 1600 589V960H0Z', '#45c5df') +
    many(17, (i) => rect((i * 419) % 1600, 663 + ((i * 41) % 278), 98, 8, 4, '#bef7ff'))
  )
}
function pad(x: number, y: number, k = 1) {
  return g(
    shadow(0, 12, 199) +
      p('M28 0L172 -27C72 -82 -203 -49 -194 8C-190 64 147 81 192 2Z', '#278652') +
      p('M9 -7L172 -37C72 -92 -203 -59 -194 -2C-190 54 147 71 192 -8Z', '#9ae55e') +
      l('M-125 -12L-27 -7L-87 18M-27 -7L79 18', '#4dc862', 8),
    x,
    y,
    k,
  )
}
function frog(x: number, y: number, k: number, a = 0) {
  return g(
    ellipse(-30, 22, 20, 15, ink) +
      ellipse(30, 22, 20, 15, ink) +
      ellipse(-30, 22, 17, 12, '#50c34c') +
      ellipse(30, 22, 17, 12, '#50c34c') +
      ellipse(0, 13, 31, 29, ink) +
      ellipse(0, 13, 28, 26, '#b4ee63') +
      l('M-27 23L-43 40L-54 36M27 23L43 40L54 36', ink, 10) +
      l('M-27 23L-43 40L-54 36M27 23L43 40L54 36', '#6cdd52', 5) +
      path('M-40 -15C-45 -46 -15 -57 0 -37C17 -57 46 -46 40 -15C72 33 -73 33 -40 -15Z', '#71dc51') +
      ellipse(0, 3, 35, 13, '#bcf083') +
      [-21, 21]
        .map(
          (i) =>
            dot(i, -25, 15, ink) +
            dot(i, -25, 12, white) +
            eye(i + 2, -25, 8) +
            ellipse(i * 1.5, -4, 5, 3, '#ff926f'),
        )
        .join('') +
      mouth(0, -2, 1.55),
    x,
    y,
    k,
    a,
  )
}
function bulb(x: number, y: number, k: number, on = true) {
  return g(
    (on
      ? halo(0, 0, 89) + many(7, (i) => g(l('M0 -49V-60', '#fff297', 5), 0, 0, 1, i * 40 - 120))
      : '') +
      rect(-11, 48, 22, 24, 10, ink) +
      path(
        'M-21 41C-21 26 -38 23 -38 -4A38 38 0 0 1 38 -4C38 22 21 26 21 41Z',
        on ? '#ffd135' : '#97abc9',
      ) +
      dot(0, -4, 31, on ? '#fff086' : '#bfcfe5') +
      l('M-25 -15Q-22 -27 -8 -30', white, 6) +
      (on
        ? eye(-13, -3, 6) + eye(13, -3, 6) + mouth(0, 5, 0.94)
        : l('M-20 0Q-13 6 -6 0M6 0Q13 6 20 0', ink, 4)) +
      rect(-25, 35, 50, 27, 9, ink) +
      rect(-21, 39, 42, 19, 6, '#c7def4') +
      l('M-22 51L20 45', ink, 4),
    x,
    y,
    k,
  )
}
const moon = () => garden(true) + art('lua', 1364, 138, 198, 12)
const clap = (x: number, y: number, w = 305, a = 0) => art('gesto-palma', x, y, w, a)

const bell = (x: number, y: number, w: number, a = 0) => cv('sino', x, y, w, a)
const end = (s: string, night = false) =>
  s +
  (night
    ? leaves(28, 944, 1.65, 20, true) +
      leaves(1570, 952, 1.8, -18, true) +
      spark(89, 816, 0.7) +
      spark(1506, 833, 0.7)
    : border())
const route = (x: number, y: number, k: number, stage: number) =>
  g(
    many(6, (i) =>
      g(
        rect(-116, -110, 232, 232, 28, '#d19a51') +
          rect(-116, -118, 232, 229, 27, i === 2 || i >= 3 ? '#fff8db' : '#ffe4ac'),
        ((i % 3) - 1) * 246,
        i >= 3 ? 121 : -121,
      ),
    ) +
      (stage === 3
        ? paw(-244, 121, 1.1, 74) + paw(0, 121, 1.1, 74)
        : cat(-244, 102, 1.65, 'senta')) +
      (stage === 3 ? cat(246, 116, 1.56, 'senta') : arrow(0, 121, 153) + arrow(246, 121, 153)) +
      (stage === 2 ? '' : arrow(246, -14, 100, -90, '#aa50cd')) +
      prize(246, -146, 1.85, 9),
    x,
    y,
    k,
  )
const shell = (x: number, y: number, k = 1) =>
  g(
    path(
      'M-59 -13Q-68 -49 -35 -47Q-21 -77 0 -61Q26 -77 36 -46Q68 -48 59 -13L21 32Q0 54 -21 32Z',
      '#ff9981',
      6,
      '#e86563',
    ) + l('M-34 -32L-14 15M0 -44V12M34 -32L14 15', '#ffe1a6', 8),
    x,
    y,
    k,
    18,
  )
const paw = (x: number, y: number, k = 1, a = 0) =>
  g(
    ellipse(0, 8, 30, 22, '#bf652e') +
      many(3, (i) => ellipse((i - 1) * 27, -21 + 10 * Math.abs(i - 1), 10, 13, '#bf652e')),
    x,
    y,
    k,
    a,
  )
const seaEdge = () =>
  leaves(27, 972, 1.55, 14) +
  leaves(1578, 964, 1.52, -14) +
  shell(105, 847) +
  cv('estrela-bola', 1490, 838, 185, 16)
const ball = (x: number, y: number, w: number) => cv('estrela-bola', x, y, w)
type Scene = () => string
const scenes: Record<string, Scene[]> = {
  'oi-gato': [
    () =>
      garden() +
      friends() +
      zap(757, 167, 0.65, 6) +
      table(700) +
      shadow(806, 872, 315) +
      cat(819, 504, 4.2, 'oi', 'feliz') +
      focus(1055, 411, 24, 0.9) +
      spark(515, 609) +
      spark(1060, 736, 0.76) +
      border(),
    () =>
      end(
        garden() +
          kid('B', 285, 282, 1.82) +
          table(571) +
          art('ordem-meia', 682, 352, 423, -17) +
          arrow(920, 343, 138) +
          art('ordem-tenis', 1266, 348, 445, 11) +
          spark(1243, 136),
      ),
    () =>
      beach() +
      flag(218, 447, 1.65) +
      many(3, (i) => paw(405 + 141 * i, 574 - (i % 2) * 45, 1.15, 77)) +
      shadow(1035, 628, 248) +
      cat(1003, 320, 3.53, 'anda') +
      arrow(1381, 358, 228) +
      seaEdge(),
    () =>
      end(
        garden() +
          kid('D', 299, 339, 2, true) +
          trail('M627 492 Q833 24 1395 531') +
          shadow(1016, 611, 197) +
          jumping(1043, 512, 0.74) +
          cat(1031, 269, 2.9, 'salta', 'feliz', -9) +
          spark(1328, 215) +
          cv('estrela-bola', 625, 510, 184),
      ),
    () =>
      beach() +
      zap(284, 323, 1.08, -9) +
      shadow(832, 582, 207) +
      cat(793, 302, 3.22, 'anda', 'feliz') +
      many(3, (i) =>
        g(
          rect(-59, -59, 118, 118, 26, white) + paw(0, 2, 0.95, 77),
          1111 + i * 144,
          427 - i * 66,
          1,
          -6,
        ),
      ) +
      spark(611, 155) +
      seaEdge(),
  ],
  'toca-que-eu-pulo': [
    () =>
      end(
        sky('#c9a7fa', '#fff1cd') +
          cloud(234, 232, 1.4) +
          cloud(1243, 365, 1.4) +
          kid('B', 258, 380, 1.94) +
          kid('D', 1312, 335, 2.04, true) +
          table(711) +
          shadow(767, 787, 245) +
          jumping(752, 617, 1.24) +
          cat(805, 315, 3.18, 'salta', 'feliz', -10) +
          note(1064, 137, 1.21, 19) +
          touch(873, 507, 307, -13, false) +
          spark(530, 183),
      ),
    () =>
      end(
        garden() +
          kid('B', 310, 328, 2.03, true) +
          kid('D', 1204, 299, 2.06) +
          zap(727, 204, 0.78, -4) +
          touch(1112, 533, 209, 93, false),
      ),
    () =>
      end(
        garden() +
          shadow(530, 605, 207) +
          cat(540, 328, 3.12) +
          touch(590, 471, 169, -22, false) +
          arrow(833, 344, 174, -18) +
          shadow(1227, 606, 184) +
          jumping(1231, 466, 1.11) +
          cat(1240, 241, 2.89, 'salta', 'feliz', -8) +
          spark(1470, 199, 0.8),
      ),
    () =>
      end(
        garden() +
          kid('D', 1280, 356, 2.3, true) +
          clap(342, 291, 431, -12) +
          note(709, 169, 1.36, -20) +
          note(950, 155, 0.94, 14, '#7649ea') +
          cat(828, 357, 2.45, 'salta', 'feliz') +
          spark(142, 203),
      ),
    () =>
      end(
        sky('#ae9cff', '#ffe7f5') +
          cloud(147, 320, 1.4) +
          cloud(1432, 230, 1.19) +
          many(4, (i) =>
            g(
              dot(0, 0, 175, white) +
                dot(0, 0, 160, ['#b2f7d2', '#c7eaff', '#ffceb5', '#ffef9c'][i]) +
                cat(0, 12, 2.38, 'rosto', (['feliz', 'triste', 'brava', 'surpresa'] as Face[])[i]),
              226 + i * 380,
              i % 2 === 0 ? 284 : 382,
              1,
              i % 2 ? 6 : -6,
            ),
          ) +
          spark(800, 118) +
          spark(391, 544),
      ),
  ],
  'o-caminho-da-estrela': [
    () =>
      end(
        garden() +
          kid('B', 240, 343, 1.55) +
          kid('D', 1372, 331, 1.55, true) +
          zap(773, 177, 0.69, 7) +
          route(800, 608, 1.036, 1) +
          spark(459, 297) +
          spark(1178, 231),
      ),
    () =>
      end(
        cv('estrela-quintal', 800, 450, 1600) +
          kid('B', 327, 316, 1.87) +
          trail('M541 569H1160V278') +
          ball(1176, 232, 271) +
          spark(896, 197),
      ),
    () => end(garden() + zap(281, 305, 1.08) + route(968, 329, 1.13, 2) + spark(454, 225, 0.7)),
    () => end(garden() + route(652, 337, 1.14, 3) + zap(1345, 309, 1, -13) + spark(1131, 146)),
    () =>
      end(
        garden() +
          clap(282, 329, 372, -18) +
          cat(759, 336, 3.39, 'senta') +
          prize(1140, 243, 3.48, 11) +
          note(1442, 286, 1.29, 15) +
          note(1300, 450, 0.98, 11, '#805de8') +
          spark(470, 152),
      ),
    () =>
      end(
        sky('#64dceb', '#d7ffe2') +
          cloud(197, 177) +
          cloud(1430, 407, 1.8) +
          party() +
          cat(588, 358, 5.28, 'rosto', 'feliz', -6) +
          prize(1087, 302, 4.38, 14) +
          spark(1349, 198) +
          spark(309, 473),
      ),
  ],

  'de-novo-de-novo': [
    () =>
      end(
        pond() +
          kid('B', 268, 379, 1.89) +
          kid('D', 1320, 330, 1.92, true) +
          pad(806, 798, 1.73) +
          jumping(800, 606, 1.15) +
          frog(802, 361, 4.34, -9) +
          bell(526, 127, 146, -14) +
          note(1074, 178, 1.28, 18, '#a442ca') +
          note(504, 648, 1.15, -12) +
          spark(1045, 581),
      ),
    () =>
      end(
        pond() +
          kid('D', 345, 336, 2.21, true) +
          pad(1003, 605, 1.18) +
          jumping(1031, 429, 1.18) +
          frog(1020, 262, 3.64, -5) +
          note(722, 161, 1.55, -9) +
          note(1344, 273, 1.8, 19, '#8351df') +
          note(730, 498, 1.13, 12) +
          spark(1196, 99),
      ),
    () =>
      end(
        pond() +
          zap(333, 281, 1.14, -7) +
          loopBox(1009, 317) +
          pad(1010, 610, 0.93) +
          spark(1429, 248),
      ),
    () =>
      end(
        pond() +
          trail('M196 492Q321 17 561 491Q763 -152 1002 491Q1204 18 1416 491') +
          many(3, (i) => pad(331 + 460 * i, 563, 1.06)) +
          jumping(814, 417, 1.12) +
          frog(801, 245, 3.56, 9) +
          spark(432, 134) +
          spark(1114, 151),
      ),
    () =>
      end(
        pond() +
          trail('M142 454Q271 104 372 454Q524 104 702 454Q853 104 1000 454') +
          many(3, (i) =>
            g(
              pad(0, 0, 0.73) + frog(0, -211, 2.17, i % 2 ? -10 : 7) + jumping(0, -92, 0.55),
              211 + 327 * i,
              535,
            ),
          ) +
          arrow(1073, 365, 156) +
          bell(1343, 325, 270, 17) +
          focus(1411, 159, 24, 0.7),
      ),
    () =>
      end(
        pond() +
          party(4) +
          many(3, (i) =>
            g(
              pad(0, 0, 0.97) +
                frog(0, -197, 2.42, [-7, 2, 12][i]) +
                bell(87, -418, 146, 14) +
                note(-81, -399, 1.07, -15),
              311 + 478 * i,
              i === 1 ? 531 : 599,
            ),
          ),
      ),
  ],
  'acende-e-apaga': [
    () =>
      end(
        moon() +
          bulb(752, 294, 3.56) +
          kid('B', 274, 388, 1.87) +
          jumping(1174, 805, 0.95) +
          cat(1184, 499, 3.63, 'salta', 'feliz', -9) +
          spark(1480, 398) +
          cv('luz-botao1', 649, 716, 183) +
          spark(437, 111),
        true,
      ),
    () =>
      end(
        cv('luz-quarto', 800, 450, 1600) +
          rect(0, 0, 800, 900, 0, '#131950ab') +
          kid('B', 319, 323, 1.91, true) +
          cv('luz-botao0', 637, 288, 154) +
          cv('luz-botao1', 959, 288, 154) +
          cv('luz-chinelo', 1009, 605, 228, -8) +
          focus(993, 506, 0, 0.65),
        true,
      ),
    () =>
      end(
        moon() +
          flag(204, 373, 1.41) +
          bulb(635, 299, 3.85, false) +
          cat(1113, 369, 3.1, 'senta', 'sono') +
          shadow(1115, 639, 174),
        true,
      ),
    () =>
      end(
        moon() +
          zap(330, 308, 1.29, 5) +
          bulb(896, 296, 4.21) +
          touch(1015, 373, 240, -16, false) +
          spark(1286, 376) +
          spark(586, 490),
        true,
      ),
    () =>
      end(
        moon() +
          cat(468, 380, 4.62, 'rosto', 'sono', -6) +
          bulb(1069, 304, 3.39, false) +
          spark(816, 371, 0.68) +
          star(253, 115, 26),
        true,
      ),
    () =>
      end(
        sky('#ffc565', '#fffbd4') +
          cloud(136, 311, 1.12) +
          cloud(1446, 348, 1.6) +
          bulb(480, 294, 3.64) +
          cat(1037, 350, 4.73, 'rosto', 'feliz', 8) +
          spark(1408, 295) +
          spark(819, 109) +
          cv('luz-sorriso', 1389, 518, 162, 8),
      ),
  ],
  'pega-tres-estrelas': [
    () =>
      beach(false) +
      party(1) +
      kid('B', 256, 345, 1.84) +
      kid('D', 1351, 336, 1.8, true) +
      prize(569, 245, 2.17, -15) +
      prize(804, 178, 2.74) +
      prize(1034, 254, 2.33, 14) +
      jumping(812, 784, 0.8) +
      cat(812, 496, 3.35, 'salta', 'feliz') +
      shadow(808, 891, 198) +
      seaEdge(),
    () =>
      end(
        garden() +
          kid('B', 256, 271, 1.78) +
          kid('D', 1331, 270, 1.84, true) +
          table(557) +
          cv('tres-caixa', 796, 501, 580) +
          many(3, (i) => cv('tres-papel', 587 + i * 217, 241 - (i % 2) * 77, 187, (i - 1) * 14)),
      ),
    () =>
      end(
        garden() +
          flag(124, 252, 0.9) +
          shadow(491, 612, 177) +
          cat(495, 343, 2.84, 'anda') +
          zap(815, 167, 0.66, 7) +
          g(loopBox(0, 0, true), 1161, 343, 0.93),
      ),
    () =>
      end(
        garden() +
          trail('M623 563Q898 52 1334 429') +
          cat(353, 374, 2.62, 'anda') +
          arrow(601, 313, 156) +
          shadow(1071, 581, 188) +
          cat(1065, 261, 3.06, 'salta', 'feliz', -8) +
          jumping(1045, 465) +
          prize(1398, 432, 2.63, 13),
      ),
    () =>
      end(
        garden() +
          cat(445, 301, 3.58, 'anda', 'surpresa') +
          trail('M720 291Q918 15 1107 210') +
          l('M918 331H1041M977 395H1104', white, 16) +
          prize(1281, 277, 3.79, 17) +
          spark(1401, 468),
      ),
    () =>
      end(
        garden() +
          shadow(687, 624, 247) +
          cat(623, 371, 3.05, 'anda', 'feliz') +
          prize(904, 350, 2.76, 7) +
          focus(789, 198, 3, 0.7) +
          g(
            rect(-225, -78, 450, 156, 63, '#13315f') + prize(-141, 0, 1.38) + empty(0) + empty(141),
            1258,
            153,
            0.93,
            -3,
          ) +
          spark(1186, 426),
      ),
    () =>
      end(
        sky('#ac9cff', '#ffe6f8') +
          cloud(66, 284, 1.1) +
          cloud(1602, 344, 1.3) +
          many(3, (i) =>
            g(
              prize(0, 0, 2.39, (i - 1) * 11) + clap(0, 248, 220) + note(148, 106, 0.86, 14),
              385 + 415 * i,
              230 - (i % 2) * 62,
            ),
          ),
      ),
    () =>
      end(
        garden(true) +
          party(6) +
          kid('B', 245, 310, 1.79) +
          kid('D', 1350, 295, 1.83, true) +
          many(3, (i) => prize(578 + 221 * i, 240 - (i % 2) * 76, 2.18, (i - 1) * 16)) +
          cat(838, 476, 2.87, 'rosto', 'feliz'),
        true,
      ),
    () =>
      beach() +
      cat(794, 301, 3.36, 'anda') +
      zap(259, 292, 1.1, 10) +
      shell(405, 565, 1.09) +
      many(3, (i) => prize(1105 + 146 * i, 302 - (i % 2) * 72, 1.42, 12 * i)) +
      seaEdge(),
  ],

  'meu-jogo-na-mesa-3d': [
    () =>
      end(
        sky('#a08bf4', '#ffebde') +
          cloud(1321, 296, 1.66) +
          cloud(115, 260, 1.22) +
          kid('B', 245, 303, 1.64) +
          kid('D', 1358, 294, 1.68, true) +
          table(580) +
          cv('cenario-mesa-3d', 800, 656, 1030) +
          zap(835, 150, 0.58, 7) +
          jumping(655, 612, 0.67) +
          model(649, 587, 320, '-pula-3') +
          gem(1020, 565, 201) +
          spark(437, 653) +
          spark(1164, 437),
      ),
    () =>
      end(
        sky('#ffe9ae', '#ffdcba') +
          cloud(1287, 181) +
          kid('B', 923, 261, 1.68) +
          table(488) +
          cv('mesa-livro', 396, 513, 427) +
          cv('mesa-ursinho', 399, 308, 348) +
          cv('mesa-copo', 675, 458, 176) +
          ball(1317, 437, 287) +
          spark(1170, 173),
      ),
    () =>
      end(
        board() +
          trail('M623 364L923 457') +
          model(560, 379, 293) +
          gem(1001, 377, 172) +
          spark(1219, 277),
      ),
    () =>
      end(
        board() +
          model(742, 475, 327, '-feliz') +
          gem(958, 372, 180) +
          clap(1283, 176, 240, 12) +
          spark(1137, 523) +
          focus(864, 212, 0, 0.65),
      ),
    () =>
      end(
        board() +
          jumping(893, 352, 0.91) +
          model(885, 313, 256, '-pula-2') +
          touch(832, 243, 218, 61, false) +
          arrow(1134, 311, 219, -90) +
          spark(463, 267),
      ),
    () =>
      end(
        board() +
          party(2) +
          model(627, 453, 282, '-feliz') +
          gem(994, 398, 168) +
          bell(1269, 237, 197, 18) +
          note(1428, 328, 0.95, 7) +
          cv('luz-sorriso', 330, 215, 179, -12) +
          spark(1077, 135),
      ),
  ],
}
function loopBox(x: number, y: number, walk = false) {
  return g(
    rect(-303, -246, 606, 473, 50, '#ab4615') +
      rect(-303, -264, 606, 473, 50, '#ff9439') +
      rect(-246, -187, 552, 329, 22, '#d0f1fc') +
      l(
        'M-118 -237C-99 -264 -75 -228 -98 -215Q-123 -199 -143 -221M-151 -203L-147 -227L-125 -224',
        white,
        10,
      ) +
      dot(27, -226, 14, white) +
      dot(74, -226, 14, white) +
      rect(-240, -176, 523, 306, 21, '#287be4') +
      (walk
        ? g(ellipse(0, 0, 89, 89, white) + paw(0, 0, 1.57, 82), -95, -20)
        : frog(-52, -19, 2.27)) +
      arrow(153, -18, 160, walk ? 0 : -90, '#0c42a7'),
    x,
    y,
  )
}
function empty(x: number) {
  return g(
    p('M0 -45L14 -16L46 -13L23 10L28 43L0 29L-28 43L-23 10L-46 -13L-14 -16Z', '#758fbc'),
    x,
    0,
  )
}
function board() {
  return (
    sky('#a791fb', '#ffe7fd') +
    cloud(46, 164, 1.32) +
    cloud(1392, 237, 1.6) +
    table(509) +
    shadow(812, 586, 509) +
    cv('cenario-mesa-3d', 800, 369, 1083)
  )
}
function model(x: number, y: number, h: number, pose = '') {
  return shadow(x, y, h * 0.37) + cv(`mesa-gato${pose}`, x, y - h * 0.5, h * 1.75)
}
function gem(x: number, y: number, h: number) {
  return shadow(x, y + h * 0.52, h * 0.41) + cv('mesa-estrela', x, y, h * 3)
}

type Manifesto = {
  courseSlug: string
  sections: { title: string; blockKeys: string[] }[]
  blocks: { key: string; plannedVideo?: string }[]
}
const gallery: string[] = []
const selected = process.argv.slice(2)
for (const { slug, titulo } of trilha.cursos) {
  if (selected.length && !selected.includes(slug)) continue
  const curso = `${raiz}/${slug}`
  const [capa, ...drawings] = scenes[slug]
  const roteiro = read(`${raiz}/roteiros/${slug}.md`)
    .split(/\r?\n/)
    .filter((t) => t.startsWith('## ') && t !== '## Para observar')
    .map((t) => t.slice(3))
  const aulas = readdirSync(curso)
    .filter((f) => /^aula-\d+\.manifesto\.json$/.test(f))
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))
  const partes = aulas.flatMap((file, i) => {
    const doc: Manifesto = JSON.parse(read(`${curso}/${file}`))
    if (doc.courseSlug !== slug || file !== `aula-${i + 1}.manifesto.json`)
      throw Error(`${curso}/${file}`)
    return doc.sections.map((s, j) => {
      const videos = doc.blocks.filter((b) => s.blockKeys.includes(b.key) && b.plannedVideo)
      if (videos.length !== 1 || videos[0].plannedVideo?.split('\n')[0] !== `Título: ${s.title}`)
        throw Error(`${slug} ${s.title}`)
      return { titulo: s.title, aula: i + 1, parte: j + 1 }
    })
  })
  if (
    !capa ||
    partes.length !== drawings.length ||
    partes.length !== roteiro.length ||
    partes.some((s, i) => s.titulo !== roteiro[i])
  )
    throw Error(`Rever roteiro ou cenas de ${slug}`)
  await gerarCapas({
    curso,
    disciplina: 'Criação de Jogos',
    nome: titulo,
    linhaTitulo: 768,
    destino: `${raiz}/capas/${slug}`,
    capa,
    partes: partes.map((s, i) => ({ ...s, desenhar: drawings[i] })),
  })
  const tile = (file: string, label: string) => {
    const url = `${slug}/${file}`
    const svg = `${slug}/svg/${file.split('.')[0]}.svg`
    const text = label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
    return `<figure><a href="${url}"><img src="${url}" alt="${text}"></a><figcaption>${text} · <a href="${svg}">SVG</a></figcaption></figure>`
  }
  const tiles = partes.map((s) =>
    tile(
      `aula-${two(s.aula)}-parte-${two(s.parte)}.png`,
      `Aula ${s.aula} · Parte ${s.parte} · ${s.titulo}`,
    ),
  )
  tiles.unshift(tile('capa-do-curso.jpg', 'Capa do curso'))
  gallery.push(
    `<section id="${slug}"><h2><a href="${slug}/index.html">${titulo}</a></h2><div>${tiles.join('')}</div></section>`,
  )
}
if (!selected.length)
  writeFileSync(
    `${raiz}/capas/index.html`,
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Faísca · Criação de Jogos · Capas</title>
<style>
body{font:600 16px/1.35 system-ui;color:#172653;background:#f0f6ff;max-width:1440px;margin:auto;padding:3vw}h1{font-size:clamp(28px,4vw,48px);margin:.25em 0 .6em;line-height:1.1}header{color:#2467cc}a{color:#164ba3;text-underline-offset:4px}h2 a{text-decoration:none}section{margin-bottom:48px}div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));gap:24px}figure{margin:0;box-shadow:0 4px #d7e4f8;border-radius:18px;background:white;overflow:hidden}img{display:block;width:100%;height:auto}figcaption{padding:13px 16px}figure:focus-within,figure:hover{outline:4px solid #4b92ff}nav{display:flex;flex-wrap:wrap;gap:10px 22px}
</style><header>FAÍSCA · CRIAÇÃO DE JOGOS</header><h1>Capas dos cursos e dos vídeos</h1><nav>${trilha.cursos.map((c) => `<a href="#${c.slug}">${c.titulo}</a>`).join('')}</nav>${gallery.join('\n')}</html>`,
  )
