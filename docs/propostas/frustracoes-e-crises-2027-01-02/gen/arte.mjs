/** Os desenhos deste curso: figuras pequenas (108 × 88, no traço dos desenhos da Família) e as cenas das quatro atividades (720 × 405). */

import { C, E, em, P, R, traco } from '../../vilao-em-aliado-2026-12-30/gen/arte-treino.mjs'
import { lugar } from '../../vilao-em-aliado-2026-12-30/gen/cenarios-treino.mjs'
import { DES } from './base.mjs'
import '../../vilao-em-aliado-2026-12-30/gen/lugares-treino.mjs'
import { gente, retrato } from '../../vilao-em-aliado-2026-12-30/gen/gente-treino.mjs'

const T = '#142d53',
  SEM = 'stroke="none"',
  L = (d, w = 4, c = T, x = '') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`
Object.assign(DES, {
  banho:
    '<path d="M10 46h88v8c0 15-10 24-24 24H34C20 78 10 69 10 54z" fill="#5B9BFF"/><path d="M28 78l-5 7M80 78l5 7"/><path d="M84 46V20c0-9 13-9 13 0" /><circle cx="28" cy="38" r="9" fill="#fff"/><circle cx="44" cy="32" r="12" fill="#fff"/><circle cx="62" cy="38" r="9" fill="#fff"/><circle cx="52" cy="13" r="4.5" fill="#DDF3FF"/>',
  cama: '<path d="M10 20v60M98 52v28M10 66h88"/><path d="M10 48h70c11 0 18 6 18 18H10z" fill="#8A7BEF"/><path d="M15 34h22c6 0 9 4 9 14H15z" fill="#fff"/><path d="M74 10c-8 2-10 14 0 18 5 2 10 0 12-3-9 1-15-7-12-15z" fill="#FFD25A"/>',
  prato:
    '<circle cx="54" cy="46" r="31" fill="#fff"/><circle cx="54" cy="46" r="20" fill="#DDF3FF"/><path d="M40 50c2-12 14-15 20-8 8 0 10 8 6 13H42z" fill="#FFCB45"/><path d="M10 18v16c0 8 8 8 8 0V18M14 40v36M96 18c-8 4-9 18-4 26h4zM96 44v32"/>',
  dente:
    '<path d="M8 58c0-6 4-9 10-9h60c8 0 8 12 0 12H18c-6 0-10 1-10-3z" fill="#5B9BFF"/><path d="M70 30h28v19H70z" fill="#fff"/><path d="M77 30v19M84 30v19M91 30v19" stroke-width="2.6"/><path d="M66 49h34c5 0 5 12 0 12H66z" fill="#5B9BFF"/><path d="M68 28c-4-9 6-14 11-9 3-8 16-6 15 3 7 0 7 8 3 8H70z" fill="#9FE0C8"/><circle cx="28" cy="28" r="6" fill="#DDF3FF"/><circle cx="44" cy="18" r="4.500" fill="#DDF3FF"/>',
  barulho:
    '<path d="M14 34h16l22-18v56L30 54H14z" fill="#FF9F43"/><path d="M64 32c7 7 7 17 0 24M76 22c13 13 13 31 0 44M88 13c18 18 18 44 0 62" />',
  luz: '<path d="M54 10c-17 0-26 12-26 25 0 12 10 16 12 28h28c2-12 12-16 12-28 0-13-9-25-26-25z" fill="#FFD25A"/><path d="M42 72h24M46 80h16"/><path d="M12 34H4M96 34h8M18 12l-5-5M90 12l5-5"/>',
  cheio:
    '<circle cx="30" cy="30" r="12" fill="#FFC29C"/><circle cx="78" cy="30" r="12" fill="#D2905F"/><path d="M10 78c0-20 8-30 20-30s20 10 20 30zM58 78c0-20 8-30 20-30s20 10 20 30z" fill="#9FB4DE"/><circle cx="54" cy="36" r="13" fill="#FFD9B5"/><path d="M30 84c0-22 10-32 24-32s24 10 24 32z" fill="#F76B61"/>',
  dor: '<path d="M22 30c0-14 14-20 32-20s32 6 32 20v24c0 16-14 24-32 24S22 70 22 54z" fill="#FFD9B5"/><path d="M36 42l10 4M72 42l-10 4M42 64q12-9 24 0"/><path d="M18 22L6 12M12 36H0M90 22l12-10M96 36h12" stroke="#F4664F" stroke-width="5"/>',
  sono: '<path d="M62 10C38 12 24 30 28 52c4 22 28 32 48 20-24-2-38-32-14-62z" fill="#8A7BEF"/><path d="M78 18h16L78 36h16M88 48h10L88 60h10"/>',
  parar:
    '<path d="M34 84c-10-10-18-22-22-32-2-7 6-10 10-4l8 12V22c0-9 11-9 11 0v20V14c0-9 12-9 12 0v28V18c0-9 11-9 11 0v26V28c0-9 11-8 11 0v30c0 14-6 22-12 26z" fill="#FFC29C"/>',
  mudou:
    '<path d="M10 62h30c14 0 10-34 26-34h22" stroke-dasharray="1 9"/><path d="M78 14l16 14-16 14"/><circle cx="16" cy="62" r="9" fill="#5B9BFF"/><path d="M66 60l18 18M84 60L66 78" stroke="#F4664F" stroke-width="5"/>',
  espera:
    '<path d="M30 10h48M30 78h48"/><path d="M34 10c0 20 14 24 14 34S34 58 34 78h40c0-20-14-24-14-34s14-14 14-34z" fill="#DDF3FF"/><path d="M42 26h24c-3 8-8 10-12 14-4-4-9-6-12-14zM38 74c2-10 10-12 16-16 6 4 14 6 16 16z" fill="#FF9F43"/>',
  dizer:
    '<path d="M12 12h60c6 0 9 3 9 9v24c0 6-3 9-9 9H42L26 68V54H12c-6 0-9-3-9-9V21c0-6 3-9 9-9z" fill="#fff" transform="translate(12 4)"/><path d="M36 30q2-8 10-7 8 2 6 9-1 4-6 6-2 1-2 5M44 51v.6" stroke="#F0932B" stroke-width="5" transform="translate(10 0)"/>',
  errou:
    '<path d="M16 20h54v56H16z" fill="#fff"/><path d="M28 36h28M28 50h20"/><path d="M62 46l26 26M88 46L62 72" stroke="#F4664F" stroke-width="7"/>',
  grito:
    '<path d="M22 44c0-20 14-32 32-32s32 12 32 32-14 34-32 34-32-14-32-34z" fill="#FFD9B5"/><path d="M36 34l10 5M72 34l-10 5"/><ellipse cx="54" cy="58" rx="11" ry="13" fill="#8E2F3E"/><path d="M10 26L2 20M98 26l8-6M8 46H0M100 46h8" stroke="#F4664F" stroke-width="5"/>',
  chao: '<path d="M6 78h96"/><circle cx="30" cy="52" r="15" fill="#FFD9B5"/><path d="M44 62c18-10 40-8 50 12H44z" fill="#5B9BFF"/><path d="M24 50l4 3M36 50l-4 3M26 61q4-3 8 0M52 34l6-10M66 30l3-12M80 34l8-9" stroke-width="3.4"/>',
  fugiu:
    '<path d="M58 10h34v70H58z" fill="#E8B36A"/><path d="M66 44v1"/><circle cx="32" cy="22" r="10" fill="#FFD9B5"/><path d="M32 32l-4 24 14 10v16M28 56L14 74M30 40l16 6M30 40L14 48"/>',
  travou:
    '<path d="M16 80c0-26 12-38 38-38s38 12 38 38z" fill="#9FB4DE"/><circle cx="54" cy="36" r="22" fill="#FFD9B5"/><path d="M44 36h7M58 36h7M48 47h12"/><path d="M40 12h.5M54 7h.5M68 12h.5" stroke-width="7" stroke="#0B5CD6"/>',
  ouvido:
    '<circle cx="54" cy="42" r="28" fill="#FFD9B5"/><path d="M42 40q4 4 8 0M58 40q4 4 8 0M46 56q8-5 16 0"/><path d="M26 84V58l-6-14c-2-7 8-10 11-3l5 12M82 84V58l6-14c2-7-8-10-11-3l-5 12" fill="#FFC29C"/>',
  sair: '<path d="M10 10h40v68H10z" fill="#E8B36A"/><path d="M42 44v1"/><path d="M60 44h36M82 28l16 16-16 16" stroke="#0A7D5C" stroke-width="6"/>',
  abraco:
    '<circle cx="38" cy="26" r="14" fill="#D2905F"/><circle cx="66" cy="38" r="12" fill="#FFD9B5"/><path d="M14 80c0-24 8-36 24-36 10 0 16 5 20 10M84 80c0-16-6-26-18-26-8 0-14 4-18 10" fill="#5B9BFF"/><path d="M30 62c16-4 34 0 50 8" stroke-width="9" stroke="#142d53"/><path d="M30 62c16-4 34 0 50 8" stroke-width="4" stroke="#D2905F"/>',
  fonegrande:
    '<path d="M18 54C14 24 32 10 54 10s40 14 36 44"/><path d="M12 48h16v28H18c-6 0-10-4-10-10V56c0-5 2-8 4-8zM96 48H80v28h10c6 0 10-4 10-10V56c0-5-2-8-4-8z" fill="#8A7BEF"/>',
  sozinho:
    '<path d="M12 80V40L54 10l42 30v40z" fill="#DDF3FF"/><circle cx="54" cy="48" r="9" fill="#FFD9B5"/><path d="M38 80c0-14 6-20 16-20s16 6 16 20z" fill="#5B9BFF"/>',
  agua2:
    '<path d="M32 12h44l-6 66H38z" fill="#DDF3FF"/><path d="M34 34h40l-4 44H38z" fill="#5B9BFF"/><path d="M58 12l10-8h12"/>',
  amassar:
    '<path d="M54 14c20-6 42 12 38 34-3 22-28 34-50 26C20 66 10 44 24 28c8-10 18-10 30-14z" fill="#FF9F43"/><path d="M34 40q8 6 16 0M60 34q8 6 16 0M44 58q10 8 20 0"/>',
  telefone2:
    '<path d="M30 8h48v72H30z" fill="#fff"/><path d="M48 70h12"/><path d="M40 20h28v36H40z" fill="#DDF3FF"/><circle cx="54" cy="32" r="6" fill="#F0B98D"/><path d="M43 53c0-8 5-12 11-12s11 4 11 12z" fill="#5B9BFF"/>',
  macio:
    '<path d="M12 40c6-16 20-22 42-22s38 6 42 22c6 18-2 30-10 32-20 4-46 4-64 0C14 70 6 56 12 40z" fill="#B6A4F7"/><path d="M22 34l10 8M86 34l-10 8M24 62l9-5M84 62l-9-5"/>',
  pouca:
    '<path d="M14 12h80v46H50L32 74V58H14z" fill="#fff"/><path d="M34 36h40" stroke="#0B5CD6" stroke-width="7"/>',
  naopode:
    '<circle cx="54" cy="44" r="33" fill="#fff" stroke="#F4664F" stroke-width="8"/><path d="M31 67l46-46" stroke="#F4664F" stroke-width="8"/>',
  tarefa:
    '<path d="M18 10h54v68H18z" fill="#fff"/><path d="M30 26h30M30 40h18"/><path d="M52 66l30-34 12 10-30 34-15 4z" fill="#FFCB45"/><path d="M36 54q4-8 9-3 3 5-4 8M40 67v.5" stroke="#F0932B" stroke-width="5"/>',
  bateu:
    '<path d="M10 78h60"/><path d="M22 52c-6-10 2-22 14-20l20 2c8 1 10 12 4 16v10c0 8-6 12-14 12H34c-8 0-12-6-12-20z" fill="#FFC29C"/><path d="M36 34v12M47 35v12"/><path d="M74 20l8-12M82 32l15-5M80 46l14 5" stroke="#F4664F" stroke-width="6"/>',
  acabou:
    '<path d="M16 14h50v62H16z" fill="#fff"/><path d="M28 32h26M28 46h18"/><path d="M52 62l14 14 30-36" stroke="#0A7D5C" stroke-width="8"/>',
  ganhou:
    '<path d="M18 38h72v40H18z" fill="#F0559A"/><path d="M12 24h84v16H12z" fill="#FFCB45"/><path d="M54 24v54M54 24C40 4 22 12 34 24M54 24C68 4 86 12 74 24" />',
  perto:
    '<circle cx="34" cy="26" r="15" fill="#D2905F"/><path d="M10 80c0-26 8-36 24-36s24 10 24 36z" fill="#35B99A"/><circle cx="78" cy="42" r="12" fill="#FFD9B5"/><path d="M60 80c0-16 6-24 18-24s18 8 18 24z" fill="#5B9BFF"/>',
  rua: '<path d="M8 80h92"/><path d="M14 36h80v44H14z" fill="#FFE9C2"/><path d="M8 18h92l-4 20H12z" fill="#F76B61"/><path d="M28 19l-2 18M44 19v18M62 19v18M80 19l2 18" stroke="#fff" stroke-width="6"/><path d="M26 50h22v30H26zM60 50h24v16H60z" fill="#8FD0FF"/>',
  subindo:
    '<path d="M10 74c22 0 26-10 38-26S72 22 92 20" stroke="#F0932B" stroke-width="9"/><path d="M76 10l18 9-11 17" stroke="#F0932B" stroke-width="9"/><path d="M8 82h92" />',
  certo:
    '<path d="M54 6l12 15 19-3 1 19 17 8-13 14 6 18-19 2-9 17-14-12-14 12-9-17-19-2 6-18L5 45l17-8 1-19 19 3z" fill="#FFCB45"/><path d="M36 46l13 13 24-26" stroke="#0A7D5C" stroke-width="8"/>',
  cansado:
    '<path d="M12 26h74v38H12zM86 38h8v14h-8z" fill="#fff"/><path d="M19 33h15v24H19z" fill="#F4664F" stroke="none"/><path d="M52 38l-6 10h10l-6 10" stroke="#F0932B" stroke-width="5"/>',
  outra:
    '<circle cx="54" cy="44" r="31" fill="#E3EDFF"/><path d="M54 29v30M39 44h30" stroke="#0B5CD6" stroke-width="7"/>',
  igual:
    '<path d="M16 14h76v60H16z" fill="#fff"/><path d="M34 36h40M34 52h40" stroke="#5A6885" stroke-width="7"/>',
  barquinho:
    '<path d="M10 56h88L82 76H26z" fill="#F76B61"/><path d="M54 56V10L84 46H54M48 18v32H28z" fill="#FFCB45"/><path d="M4 84q8-6 16 0t16 0 16 0 16 0 16 0 16 0"/>',
})
let K = 0
export const caraDe = (q, cara, s = 56, f) =>
  `<svg viewBox="0 0 108 108" width="${s}" height="${s}" aria-hidden="true" style="flex:none">${retrato(gente(q, cara), 'r' + K++, f)}</svg>`
export const quadro = (x, alt, st = '') =>
  `<svg viewBox="0 0 720 405" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${alt}" style="display:block;width:100%;height:auto;${st}">${x}</svg>`
const L0 = (id, h0) => lugar(id, 720, 405, h0, 'f' + K++),
  chaoClaro = (f = '#fff', o = 0.25) => R(0, 0, 720, 405, 0, f, SEM + ` opacity="${o}"`)
/** Uma sala de casa: janela, sofá, quadro e tapete. */
const casa = () =>
  `${R(0, 0, 720, 318, 0, '#FFF1D9', SEM)}${[...Array(12)].map((_, i) => R(i * 60, 0, 30, 318, 0, '#FFF7E8', SEM)).join('')}${R(0, 312, 720, 93, 0, '#E3B27A', SEM)}${R(0, 304, 720, 14, 0, '#fff', SEM)}${L('M0 340H720M0 372H720', 2.5, '#CF9A60')}${R(34, 92, 150, 126, 10, '#fff', SEM)}${R(44, 102, 130, 106, 6, '#BFE3FF', SEM)}${C(140, 134, 17, '#FFD25A', SEM)}${P('M44 208v-28q34-28 66-6 28-22 64 0v34z', '#9FD8A4', SEM)}${L('M109 102v106M44 156h130', 7, '#fff')}${R(252, 84, 84, 62, 8, '#fff', SEM)}${R(260, 92, 68, 46, 4, '#FFB8D2', SEM)}${P('M294 128q-22-14-14-24 8-6 14 3 6-9 14-3 8 10-14 24z', '#F76B61', SEM)}${R(216, 214, 300, 74, 24, '#8FB4F5', SEM)}${R(200, 246, 334, 62, 22, '#6E9BF5', SEM)}${R(232, 240, 128, 40, 14, '#A9C6FA', SEM)}${R(372, 240, 128, 40, 14, '#A9C6FA', SEM)}${E(350, 372, 250, 26, '#F9D9C6', SEM)}${E(350, 372, 206, 19, '#FFE9DC', SEM)}`
/** Alguém sentado no chão: a metade de cima do desenho, com as pernas dobradas na frente. */
const sentado = (q, cara, o = {}) =>
  `<clipPath id="sn${++K}"><path d="M-40-20h380v${o.corte ?? 330}h-380z"/></clipPath><g clip-path="url(#sn${K})">${gente(q, cara, o)}</g>${traco(`${P('M84 330q-34 4-30 30 4 20 40 18l70-14 70 14q36 2 40-18 4-26-30-30l-80-14z', o.perna ?? '#3F78E8')}${E(78, 372, 30, 17, '#fff')}${E(222, 372, 30, 17, '#fff')}`, 5.5)}`
/** Ondas de som saindo de um ponto. */
const som = (x, y, v = 1, c = '#F4664F') =>
  L(
    `M${x} ${y}q${v * 14} 14 0 28M${x + v * 16} ${y - 10}q${v * 24} 24 0 48M${x + v * 32} ${y - 20}q${v * 34} 34 0 68`,
    6,
    c,
  )
/* ── aula 2 · a Luna e o prato ── */
const mesa = (x) =>
  `${traco(`${R(150, 318, 420, 26, 8, '#E8B36A')}${L('M190 344v61M530 344v61', 14)}${L('M190 344v61M530 344v61', 7, '#C98A4B')}`, 5)}${x}`
const pratoG = (x, y, o = {}) =>
  `<g transform="translate(${x} ${y}) ${o.gira ? `rotate(${o.gira})` : ''}">${traco(`${E(0, 0, 66, 17, '#fff')}${E(0, -3, 46, 10, '#DDF3FF')}${o.acabou ? L('M-14-4h6M10-3h5', 5, '#8A4B2C') : o.junto ? `${P('M-38-6q8-26 38-26t38 26q-38 12-76 0z', '#FFF6DD')}${P('M-34-12q10-22 34-20 26 0 32 20-10-4-16 4-8-6-16 2-10-8-18 0-8-8-16-6z', '#7A3B2A')}` : `${P('M-42-5q4-22 20-22t18 22q-18 8-38 0z', '#FFF6DD')}${P('M4-5q2-18 18-18t18 18q-18 8-36 0z', '#7A3B2A')}`}`, 4)}</g>`
const batedor = (on) =>
  traco(
    `${R(604, 262, 64, 40, 8, '#3B4C7E')}${P('M608 262l-8-80h80l-8 80z', on ? '#FFB8D2' : '#DDF3FF')}${R(596, 168, 88, 16, 7, '#3B4C7E')}${C(636, 282, 8, on ? '#F76B61' : '#9FB4DE')}`,
    4.5,
  )
const porta = (x) =>
  `${R(x - 26, 0, 200, 318, 0, '#DFF5EE', SEM)}` +
  traco(
    `${R(x, 96, 112, 222, 6, '#E8B36A')}${R(x + 14, 112, 84, 84, 5, '#F4CF9C')}${R(x + 14, 212, 84, 92, 5, '#F4CF9C')}${C(x + 96, 206, 6, '#3B4C7E')}`,
    5,
  )
const balcao = traco(
  `${R(584, 302, 136, 103, 0, '#9FB4DE')}${R(578, 292, 142, 18, 5, '#E9EEF9')}`,
  4.5,
)
export const luna = (o, alt) =>
  quadro(
    `${L0('cozinha', 318)}${chaoClaro('#fff', 0.3)}${o.porta ? porta(566) : balcao + batedor(o.som)}${o.som ? som(574, 196, -1) : ''}${em(o.empurra ? 196 : 210, 92, 0.62, gente('luna', o.cara, { pose: o.pose }))}${mesa('')}${pratoG(o.empurra ? 468 : 316, 306, { ...o, gira: o.empurra ? 9 : 0 })}${o.empurra ? L('M388 300h-26M396 286l-20-8M396 314l-20 8', 6, '#fff') : ''}${o.olha ? L('M420 176h96M500 160l18 16-18 16', 7, '#0B5CD6', 'stroke-dasharray="2 14"') : ''}`,
    alt,
  )
/* ── aula 4 · o Beto e a bolha de sabão ── */
const bolha = (x, y, r) =>
  `${C(x, y, r, '#DDF3FF', `stroke="#5B9BFF" stroke-width="3.5" opacity=".9"`)}${L(`M${x - r * 0.5} ${y - r * 0.2}q${r * 0.1}-${r * 0.4} ${r * 0.45}-${r * 0.42}`, 3.5, '#fff')}`
const potinho = (x, y) =>
  traco(
    `${R(x, y, 46, 58, 9, '#F76B61')}${R(x + 4, y - 14, 38, 18, 5, '#FFCB45')}${L(`M${x + 64} ${y + 46}V${y + 4}`, 6)}${C(x + 64, y - 12, 15, 'none')}`,
    4.5,
  )
const bracoAdulto = (d) => `${L(d, 44)}${L(d, 34, '#63D6B8')}`
export const beto = (o, alt) =>
  quadro(
    `${L0('quintal')}${o.ruim ? R(0, 0, 720, 405, 0, '#2C4A8F', SEM + ' opacity=".16"') : ''}${em(150, 108, 0.66, gente('beto', o.cara, { pose: o.pose }))}${o.sinal ? L('M150 250l-16-8M146 274h-20M350 250l16-8M354 274h20', 6, '#F4664F') : ''}${o.solta ? bolha(430, 120, 30) + bolha(500, 76, 20) + bolha(366, 62, 16) + bolha(560, 150, 24) + bolha(616, 66, 13) : ''}${bracoAdulto('M760 300Q650 300 566 270')}${C(560, 268, 24, '#D2905F', `stroke="${T}" stroke-width="5"`)}${potinho(500, 238)}${o.dedos ? `<g transform="translate(470 148)">${R(-46, -34, 92, 62, 18, '#fff', `stroke="${T}" stroke-width="4.5"`)}<text x="0" y="12" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="40" fill="${T}">${o.dedos}</text></g>` : ''}`,
    alt,
  )
/* ── aula 5 · três crianças e um pedido ── */
const pote = (x, y) =>
  traco(
    `${R(x, y, 92, 76, 14, '#8FD3FF')}${R(x - 6, y - 20, 104, 26, 8, '#F76B61')}${P(`M${x + 14} ${y + 44}q32-22 64 0v20q-32 10-64 0z`, '#FFCB45')}`,
    5,
  )
const folha = (x, y, rasga) =>
  traco(
    `${P(`M${x} ${y}h128v84H${x}z`, '#fff')}${L(`M${x + 16} ${y + 22}h70M${x + 16} ${y + 42}h90M${x + 16} ${y + 62}h50`, 4, '#9FB4DE')}${rasga ? L(`M${x + 86} ${y}l-14 22 16 16-18 20 12 26`, 6, '#F4664F') : ''}`,
    4.5,
  )
const falante = (x, y, on) =>
  traco(
    `${R(x, y, 148, 104, 14, '#3B4C7E')}${[0, 1, 2, 3, 4, 5].map((i) => R(x + 12 + (i % 3) * 43, y + 12 + Math.floor(i / 3) * 42, 38, 36, 7, ['#FFCB45', '#8FD3FF', '#9FE0C8', '#FFB8D2', on ? '#fff' : '#D9CFFB', '#FFD9B5'][i])).join('')}`,
    4.5,
  )
export const PED = {
  leo: (o = {}) =>
    quadro(
      `${casa()}${chaoClaro('#fff', 0.2)}${em(150, 104, 0.67, gente('leo', o.cara ?? 'brava', { pose: o.pose }))}${o.entrega ? bracoAdulto('M760 320Q660 330 600 304') + C(594, 300, 24, '#D2905F', `stroke="${T}" stroke-width="5"`) + pote(470, 246) : `<g transform="rotate(-14 520 330)">${pote(470, 292)}</g>${L('M446 262l-16-16M500 246l-4-22M560 252l12-20', 6, '#F4664F')}`}`,
      o.alt ?? 'O Léo, com raiva, jogou no chão o pote de massinha que não abre',
    ),
  bia2: () =>
    quadro(
      `${L0('biblioteca')}${chaoClaro('#fff', 0.25)}${em(160, 92, 0.62, gente('bia', 'calma'))}${traco(`${R(110, 322, 520, 24, 8, '#E8B36A')}${L('M150 346v59M590 346v59', 12)}`, 5)}${traco(`<g transform="rotate(-4 420 270)">${R(336, 222, 150, 92, 14, '#FFCB45')}${R(372, 242, 20, 50, 5, '#fff')}${R(404, 242, 20, 50, 5, '#fff')}</g>`, 5)}`,
      'A Bia, mais calma, com o cartão de pausa na mesa',
    ),
  tito2: () =>
    quadro(
      `${L0('museu')}${chaoClaro('#fff', 0.2)}${em(120, 104, 0.67, gente('tito', 'calma', { pose: ['baixo', 'cintura'] }))}<g transform="translate(392 196) scale(1.25)">${falante(0, 0, 1)}</g>${L('M566 262l20-16M574 292h26M560 320l20 14', 6, '#F4664F')}`,
      'O Tito, mais calmo, com o aparelho de falar na mão',
    ),
  bia: () =>
    quadro(
      `${L0('biblioteca')}${chaoClaro('#fff', 0.25)}${em(160, 92, 0.62, gente('bia', 'triste', { pose: ['rosto', 'rosto'] }))}${traco(`${R(110, 322, 520, 24, 8, '#E8B36A')}${L('M150 346v59M590 346v59', 12)}`, 5)}<g transform="translate(0 -6)">${folha(420, 236, 1)}</g>`,
      'A Bia, com as mãos no rosto, diante da folha de lição rasgada',
    ),
  tito: () =>
    quadro(
      `${L0('museu')}${chaoClaro('#fff', 0.2)}${em(120, 104, 0.67, gente('tito', 'medo'))}${som(470, 84, -1)}${traco(`${R(520, 250, 110, 128, 26, '#5E95FF')}${P('M546 250q0-34 29-34t29 34', 'none')}${R(538, 306, 74, 52, 12, '#8FB4F5')}`, 5)}<g transform="translate(486 214) scale(.5) rotate(-8)">${falante(60, 10)}</g>`,
      'O Tito, assustado, no museu barulhento. O aparelho de falar ficou dentro da mochila',
    ),
}
/** O adulto, visto de costas até o ombro: pode ser qualquer pessoa. */
const adulto = (x, y) =>
  traco(
    `${R(x + 30, y + 130, 44, 70, 10, '#D2905F')}${C(x - 6, y + 104, 13, '#D2905F')}${C(x + 110, y + 104, 13, '#D2905F')}${P(`M${x - 30} 405q0-170 80-178 84 8 84 178z`, '#63D6B8')}${E(x + 52, y + 96, 56, 62, '#D2905F')}${P(`M${x - 6} ${y + 112}q-10-86 58-86t58 86q-12 42-58 42t-58-42z`, '#7A4B3A')}${C(x + 52, y + 22, 24, '#7A4B3A')}${L(`M${x + 26} ${y + 62}q26-18 52 0`, 4, '#A66E54')}`,
    5,
  )
/* ── aula 6 · a Lia na festa ── */
const balao = (x, y, f) =>
  `${L(`M${x} ${y + 34}q10 30-4 64`, 3)}${traco(E(x, y, 26, 32, f), 4.5)}${L(`M${x - 10} ${y - 12}q4-10 12-10`, 4, '#fff')}`
const caixaSom = (x, on) =>
  traco(
    `${R(x, 214, 84, 150, 12, '#3B4C7E')}${C(x + 42, 318, 27, '#9FB4DE')}${C(x + 42, 318, 11, '#3B4C7E')}${C(x + 42, 252, 16, '#9FB4DE')}`,
    5,
  ) + (on ? som(x - 10, 250, -1) : '')
const mesaBolo = traco(
  `${R(470, 288, 150, 20, 6, '#F76B61')}${L('M490 308v80M600 308v80', 9)}${R(508, 236, 76, 52, 8, '#FFF6DD')}${R(508, 236, 76, 18, 8, '#FFB8D2')}${L('M546 236v-22', 5)}${P('M546 214q-7-8 0-18 7 10 0 18z', '#FFCB45')}`,
  4.5,
)
export const lia = (o, alt) =>
  quadro(
    o.fora
      ? `${L0('quintal')}${o.noite === 0 ? '' : chaoClaro('#fff', 0.15)}${o.chao ? em(214, 150, 0.64, sentado('lia', o.cara ?? 'triste', { pose: o.pose })) : em(210, 110, 0.66, gente('lia', o.cara, { pose: o.pose }))}${o.adulto ? adulto(470, 66) : ''}`
      : `${casa()}${chaoClaro('#fff', 0.2)}${balao(70, 70, '#FFCB45')}${balao(124, 50, '#F76B61')}${balao(660, 60, '#5E95FF')}${mesaBolo}${caixaSom(634, o.som !== 0)}${o.chao ? em(164, 150, 0.64, sentado('lia', o.cara ?? 'brava', { pose: o.pose ?? ['rosto', 'rosto'] })) : em(150, 112, 0.66, gente('lia', o.cara, { pose: o.pose }))}${o.anda ? L('M118 384H92M136 396H84M372 384h26M356 396h52', 6, '#fff') : ''}${o.estouro ? `<g transform="translate(330 92)">${L('M0-34v-22M0 34v22M-34 0h-22M34 0h22M-24-24l-15-15M24-24l15-15M-24 24l-15 15M24 24l15 15', 7, '#F4664F')}</g>` : ''}`,
    alt,
  )
/** As peças que as cenas das atividades usam (gen/arte-ativ.mjs). */
export const PECAS = {
  L0,
  L,
  T,
  SEM,
  chaoClaro,
  casa,
  sentado,
  som,
  mesa,
  pratoG,
  batedor,
  porta,
  balcao,
  bolha,
  potinho,
  bracoAdulto,
  pote,
  folha,
  falante,
  balao,
  caixaSom,
  mesaBolo,
}
