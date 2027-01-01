/** O rosto dos personagens do Jogo de Treino: as sete caras, iguais para as crianças, o Bento e a Nina. */
import { C, E, P } from './arte-treino.mjs'
const T = '#142d53', SEM = 'stroke="none"', L = (d, w = 4, c = T) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
/** Olhos, sobrancelhas e boca. Olhos no 108,132 e 192,132; boca perto do 150,172. sob: cor da sobrancelha (sem ela, só aparece quando a cara pede). */
export const feicao = (cara, o = {}) => { const { sob, bochecha = '#FF8F86', nariz = L('M145 151q5 5 10 0', 4), y = 0 } = o, dois = (f) => f(108, 1) + f(192, -1), cs = sob ?? T
  const olho = (dx = 0, dy = 0) => dois((x) => E(x, 132, 13, 17, T, SEM) + C(x + 5 + dx, 125 + dy, 5, '#fff', SEM) + C(x - 4 + dx * .4, 139, 2.6, '#fff', SEM + ' opacity=".7"'))
  const sobr = (a, b, w = 7) => L(`M88 ${a}Q104 ${Math.min(a, b) - 5} 122 ${b}M212 ${a}Q196 ${Math.min(a, b) - 5} 178 ${b}`, w, cs)
  const F = {
    alegre: () => olho() + (sob ? sobr(105, 105) : '') + P('M126 165q24 7 48 0-3 25-24 25t-24-25z', '#8E2F3E') + P('M136 183q14-9 28 0-6 7-14 7t-14-7z', '#FF8F9C', SEM),
    calma: () => L('M92 132q16 14 32 0M176 132q16 14 32 0', 6.5) + (sob ? sobr(107, 108) : '') + L('M132 170q18 14 36 0', 6),
    triste: () => dois((x) => E(x, 135, 13, 15, T, SEM) + C(x - 4, 129, 5, '#fff', SEM) + C(x + 5, 141, 3, '#fff', SEM + ' opacity=".8"')) + sobr(116, 100) + L('M130 183q20-17 40 0', 6) + P('M80 152q11 15 11 23a11 11 0 0 1-22 0q0-8 11-23z', '#8FD6FF', 'stroke-width="4"'),
    brava: () => dois((x) => E(x, 135, 13, 15, T, SEM) + C(x + 4, 130, 4.500, '#fff', SEM)) + L('M88 106l36 16M212 106l-36 16', 9, cs) + L('M128 183q22-18 44 0', 6),
    medo: () => dois((x) => C(x, 131, 21, '#fff', 'stroke-width="4.5"') + C(x, 133, 7, T, SEM) + C(x + 3, 130, 2.4, '#fff', SEM)) + sobr(102, 92, 6.5) + L('M124 178q6-9 13 0t13 0 13 0 13 0', 5.5),
    duvida: () => dois((x) => E(x, 132, 13, 17, T, SEM) + C(x + 6, 122, 6, '#fff', SEM)) + L('M88 112q16-6 34 0M178 98q18-12 34-2', 7, cs) + L('M134 177q17 7 33-6', 6),
    festa: () => L('M90 138q18-24 36 0M174 138q18-24 36 0', 7) + (sob ? sobr(100, 100) : '') + P('M120 160q30 8 60 0-2 36-30 36t-30-36z', '#8E2F3E') + P('M126 163q24 5 48 0v7q-24 5-48 0z', '#fff', SEM) + P('M134 187q16-12 32 0-7 9-16 9t-16-9z', '#FF8F9C', SEM),
  }
  const forte = cara === 'brava' ? '#FF5B4F' : bochecha
  return `<g ${y ? `transform="translate(0 ${y})"` : ''}>${E(84, 166, 15, 10, forte, SEM + ` opacity="${cara === 'medo' ? .2 : .55}"`)}${E(216, 166, 15, 10, forte, SEM + ` opacity="${cara === 'medo' ? .2 : .55}"`)}${nariz}${F[cara]()}</g>` }
