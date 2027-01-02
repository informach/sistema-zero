/** As cenas das quatro atividades (720 × 405). Cada resposta tem a sua cena: o que a escolha faz aparece na criança. */
import { C, E, em, P, R, traco } from '../../vilao-em-aliado-2026-12-30/gen/arte-treino.mjs'
import { gente } from '../../vilao-em-aliado-2026-12-30/gen/gente-treino.mjs'
import { PECAS, quadro } from './arte.mjs'

const {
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
} = PECAS
/** Um balão de fala curtinho, com a ponta pra baixo. */
const diz = (x, y, t, o = {}) => {
  const w = o.w ?? Math.max(118, t.length * 15 + 44),
    v = o.v ?? 1
  return `${P(`M${x + 18} ${y}h${w - 36}q18 0 18 18v24q0 18-18 18h-${v > 0 ? w - 76 : 30}l-${v > 0 ? 24 : 6} 24-${v > 0 ? 2 : 20}-24h-${v > 0 ? 14 : w - 92}q-18 0-18-18v-24q0-18 18-18z`, o.f ?? '#fff', `stroke="${T}" stroke-width="5" stroke-linejoin="round"`)}<text x="${x + w / 2}" y="${y + 39}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="26" fill="${T}">${t}</text>`
}
/** Um adulto de costas: pode ser qualquer pessoa. abre: os braços abertos. */
const adulto = (x, y, o = {}) => {
  const pele = o.pele ?? '#D2905F',
    cab = o.cab ?? '#7A4B3A',
    br = o.brilho ?? '#A66E54',
    r = o.roupa ?? '#63D6B8',
    br2 = (d) => `${L(d, 46)}${L(d, 36, r)}`
  return `${o.abre ? `${br2(`M${x - 6} ${y + 236}Q${x - 70} ${y + 210} ${x - 104} ${y + 150}`)}${br2(`M${x + 110} ${y + 236}Q${x + 172} ${y + 210} ${x + 204} ${y + 150}`)}${C(x - 108, y + 136, 22, pele, `stroke="${T}" stroke-width="5"`)}${C(x + 208, y + 136, 22, pele, `stroke="${T}" stroke-width="5"`)}` : ''}${traco(
    `${R(x + 30, y + 130, 44, 70, 10, pele)}${C(x - 6, y + 104, 13, pele)}${C(x + 110, y + 104, 13, pele)}${P(`M${x - 30} 412q0-170 80-178 84 8 84 178z`, r)}${E(x + 52, y + 96, 56, 62, pele)}${P(`M${x - 6} ${y + 112}q-10-86 58-86t58 86q-12 42-58 42t-58-42z`, cab)}${o.curto ? '' : C(x + 52, y + 22, 24, cab)}${L(`M${x + 26} ${y + 62}q26-18 52 0`, 4, br)}`,
    5,
  )}`
}
const PAI = { curto: 1, roupa: '#8FB4F5' },
  TIA = { roupa: '#F0559A', cab: '#33293F', brilho: '#5C4B6B', pele: '#F0B98D' },
  AVO = { roupa: '#B6A4F7', cab: '#C9CFDF', brilho: '#fff', pele: '#F4C6A0' },
  risco = (x, y, v = 1, c = '#F4664F') =>
    L(`M${x} ${y}l${v * 16}-10M${x + v * 4} ${y + 22}h${v * 20}M${x} ${y + 44}l${v * 16} 10`, 6, c)
/* ── aula 2 · a Luna ── */
const tv = traco(
    `${R(592, 190, 118, 82, 10, '#3B4C7E')}${R(602, 200, 98, 62, 5, '#8FD3FF')}${C(628, 224, 10, '#FFD25A')}${P('M602 262v-16q26-20 50-4 24-14 48 2v18z', '#63B87A')}${L('M632 274l-10 18M670 274l10 18', 7)}`,
    4.5,
  ),
  copo = (f) => traco(`${P('M0 0h46l-6 58H6z', f)}${L('M8 16h30', 4, '#fff')}`, 4.5),
  iogurte = traco(
    `${P('M0 0h64l-9 48H9z', '#FFB8D2')}${E(32, 0, 32, 9, '#fff')}${L('M46-4l22-30', 7)}`,
    4.5,
  ),
  sino = `${traco(`${R(600, 62, 40, 52, 9, '#fff')}${C(620, 88, 10, '#FFCB45')}`, 4.5)}${risco(590, 66, -1)}${risco(652, 66)}`
export const luna = (o) =>
  quadro(
    `${L0('cozinha', 318)}${chaoClaro('#fff', 0.3)}${o.porta ? porta(566) + (o.sino ? sino : '') : balcao + (o.tv ? tv : batedor(o.som))}${o.som ? som(574, 196, -1) : ''}${em(o.empurra ? 196 : 210, 92, 0.62, gente('luna', o.cara, { pose: o.pose }))}${mesa('')}${o.verde ? `<g transform="translate(168 262)">${copo('#54B56C')}</g>` : ''}${o.iogurte ? `<g transform="translate(330 272)">${iogurte}</g>` : pratoG(o.empurra ? 468 : 330, 306, { ...o, gira: o.empurra ? 9 : 0 })}${o.empurra ? L('M392 300h-26M400 286l-20-8M400 314l-20 8', 6, '#fff') : ''}${o.pai ? adulto(20, 150, PAI) : ''}${o.fala ? diz(40, 40, o.fala) : ''}${o.dor ? risco(244, 176, -1) : ''}`,
    o.alt,
  )
/* ── aula 4 · o Beto ── */
const poca = `${E(478, 366, 92, 20, '#BFE9FF', 'stroke="#5B9BFF" stroke-width="4"')}<g transform="rotate(78 470 330) translate(-40 -2)">${traco(`${R(440, 300, 46, 58, 9, '#F76B61')}`, 4.5)}</g>${bolha(534, 352, 9)}${bolha(440, 356, 7)}`
export const beto = (o) =>
  quadro(
    `${L0('quintal')}${o.ruim ? R(0, 0, 720, 405, 0, '#2C4A8F', `${SEM} opacity=".16"`) : ''}${o.pula ? E(250, 392, 60, 10, '#000', `${SEM} opacity=".16"`) : ''}${em(150, o.pula ? 84 : 108, 0.66, gente('beto', o.cara, { pose: o.pose }))}${o.pula ? L('M196 394v-18M250 400v-16M304 394v-18', 6, '#fff') : ''}${o.sinal ? risco(150, 232, -1) + risco(350, 232) : ''}${o.solta ? bolha(430, 120, 30) + bolha(500, 76, 20) + bolha(366, 62, 16) + bolha(560, 150, 24) + bolha(616, 66, 13) : ''}${o.derrama ? poca : ''}${o.lado ? adulto(560, 92) : o.derrama ? '' : `${bracoAdulto('M760 300Q650 300 566 270')}${C(560, 268, 24, '#D2905F', `stroke="${T}" stroke-width="5"`)}${potinho(500, 238)}`}${o.enche ? `${bracoAdulto('M760 330Q650 330 566 296')}${C(560, 294, 24, '#D2905F', `stroke="${T}" stroke-width="5"`)}${potinho(500, 264)}` : ''}${o.fala ? diz(o.lado ? 372 : 420, 30, o.fala, { v: -1 }) : ''}${o.dedos ? `<g transform="translate(560 168)">${R(-52, -40, 104, 70, 20, '#fff', `stroke="${T}" stroke-width="5"`)}<text x="0" y="12" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="46" fill="${T}">${o.dedos}</text></g>` : ''}`,
    o.alt,
  )
/* ── aula 5 · o Léo, a Bia e o Tito ── */
const geladeira = traco(
    `${R(566, 70, 130, 292, 16, '#E9EEF9')}${L('M566 176h130M584 128v30M584 196v44', 5)}${R(606, 92, 62, 62, 8, '#FFCB45')}${P('M622 138v-20c0-5 7-5 7 0v-8c0-5 7-5 7 0v8c0-5 7-5 7 0v8c0-4 7-4 7 0v14q-3 12-14 12t-14-14z', '#FFC29C')}`,
    5,
  ),
  cartao = (x, y, g = -4, s = 1) =>
    `<g transform="translate(${x} ${y}) rotate(${g}) scale(${s})">${traco(`${R(0, 0, 150, 92, 14, '#FFCB45')}${R(36, 20, 22, 52, 5, '#fff')}${R(76, 20, 22, 52, 5, '#fff')}`, 5)}</g>`
export const leo = (o) =>
  quadro(
    `${casa()}${chaoClaro('#fff', 0.2)}${o.geladeira ? geladeira : ''}${em(o.x ?? 150, 104, 0.67, gente('leo', o.cara, { pose: o.pose }))}${o.entrega ? bracoAdulto('M760 320Q660 330 600 304') + C(594, 300, 24, '#D2905F', `stroke="${T}" stroke-width="5"`) + pote(470, 246) : o.aberto ? `${traco(`${R(440, 292, 92, 70, 14, '#8FD3FF')}${P('M446 292q6-44 44-44t40 44z', '#FFCB45')}`, 5)}<g transform="translate(560 336)">${traco(R(0, 0, 104, 26, 8, '#F76B61'), 5)}</g>` : `<g transform="rotate(-14 500 330)">${pote(o.geladeira ? 420 : 470, 292)}</g>${o.geladeira ? '' : L('M446 262l-16-16M500 246l-4-22M560 252l12-20', 6, '#F4664F')}`}${o.fala ? diz(372, 46, o.fala, { f: o.ff }) : ''}${o.longe ? L('M400 190h110M494 172l18 18-18 18', 7, '#0B5CD6', 'stroke-dasharray="2 14"') : ''}${o.lado ? adulto(566, 92) : ''}`,
    o.alt,
  )
const mesaB = traco(`${R(110, 322, 520, 24, 8, '#E8B36A')}${L('M150 346v59M590 346v59', 12)}`, 5)
export const bia = (o) =>
  quadro(
    `${L0('biblioteca')}${chaoClaro('#fff', 0.25)}${em(160, 92, 0.62, gente('bia', o.cara, { pose: o.pose }))}${mesaB}${o.folha ? `<g transform="translate(0 -6)">${folha(o.cartao ? 500 : 420, 236, o.folha > 1)}</g>` : ''}${o.cartao ? cartao(o.cartao > 1 ? 380 : 340, o.cartao > 1 ? 196 : 224, o.cartao > 1 ? 16 : -4) : ''}${o.fala ? diz(360, 40, o.fala, { f: o.ff }) : ''}${o.sinal ? risco(148, 200, -1) + risco(346, 200) : ''}${o.lado ? adulto(566, 92) : ''}`,
    o.alt,
  )
export const tito = (o) =>
  quadro(
    `${o.casa ? casa() : L0('museu')}${chaoClaro('#fff', 0.2)}${o.banco ? traco(`${R(70, 318, 330, 26, 10, '#C98A4B')}${L('M104 344v50M366 344v50', 12)}`, 5) : ''}${o.banco ? em(118, 78, 0.72, sentado('tito', o.cara, { pose: o.pose, corte: 322, perna: '#2F8F6B', ...TEEN })) : em(108, 54, 0.78, gente('tito', o.cara, { pose: o.pose, ...TEEN }))}${o.som ? `${som(470, 84, -1)}${som(620, 120, 1)}` : ''}${o.mochila ? `${traco(`${R(520, 250, 110, 128, 26, '#5E95FF')}${P('M546 250q0-34 29-34t29 34', 'none')}${R(538, 306, 74, 52, 12, '#8FB4F5')}`, 5)}<g transform="translate(486 214) scale(.5) rotate(-8)">${falante(60, 10)}</g>` : ''}${o.aparelho ? `<g transform="translate(400 190) scale(1.3)">${falante(0, 0, 1)}</g>${risco(604, 226)}` : ''}${o.fala ? diz(o.fx ?? 380, 44, o.fala, { f: o.ff, v: o.fv }) : ''}${o.lado ? adulto(o.lado > 1 ? 400 : 540, 82) : ''}${o.puxa ? `${bracoAdulto('M760 300Q560 320 400 262')}${C(392, 260, 24, '#D2905F', `stroke="${T}" stroke-width="5"`)}${risco(96, 220, -1)}` : ''}`,
    o.alt,
  )
/** O Tito tem catorze anos: mais alto e com roupa de adolescente. */
const TEEN = { roupa: '#4C5F8A', calca: '#2F3A57', perna: '#2F3A57', tenis: '#E9EEF9', peito: '' }
/* ── aula 6 · a Lia na festa ── */
const turma = `${em(20, 176, 0.42, gente('leo', 'duvida', { pose: ['baixo', 'baixo'] }))}${em(376, 176, 0.42, gente('luna', 'medo', { pose: ['baixo', 'baixo'] }))}`
export const lia = (o) =>
  quadro(
    `${
      o.fora
        ? `${L0('quintal')}${chaoClaro('#fff', 0.15)}`
        : `${casa()}${chaoClaro('#fff', 0.2)}${balao(70, 70, '#FFCB45')}${o.estouro ? '' : balao(124, 50, '#F76B61')}${balao(660, 60, '#5E95FF')}${o.olham ? turma : ''}${o.semMesa ? '' : mesaBolo}${o.semSom ? '' : caixaSom(634, o.som !== 0)}`
    }${o.chao ? em(164, 150, 0.64, sentado('lia', o.cara ?? 'brava', { pose: o.pose ?? ['rosto', 'rosto'] })) : em(150, 112, 0.66, gente('lia', o.cara, { pose: o.pose }))}${o.anda ? L('M118 384H92M136 396H84M372 384h26M356 396h52', 6, '#fff') : ''}${o.estouro ? `<g transform="translate(110 92)">${L('M0-34v-22M0 34v22M-34 0h-22M34 0h22M-24-24l-15-15M24-24l15-15M-24 24l-15 15M24 24l15 15', 7, '#F4664F')}</g>` : ''}${o.sinal ? risco(150, 250, -1) + risco(366, 250) : ''}${o.agua ? `<g transform="translate(404 318)">${copo('#BFE3FF')}</g>` : ''}${o.tia ? adulto(o.tia > 1 ? 342 : 500, 82, { ...TIA, abre: 1 }) : ''}${o.avo ? adulto(540, 92, AVO) : ''}${o.adulto ? adulto(o.adulto > 1 ? 400 : 480, 82) : ''}${o.fala ? diz(o.fx ?? 356, o.fy ?? 34, o.fala, { v: o.fv ?? -1 }) : ''}`,
    o.alt,
  )
export const CENA = { luna, beto, leo, bia, tito, lia }
