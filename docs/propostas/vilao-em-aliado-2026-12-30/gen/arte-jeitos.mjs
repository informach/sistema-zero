/** Aula 3, sexta e sábado: a cena antes da escolha e o que aconteceu depois de cada uma. Todas em 420 × 236. */
const K = 'stroke="#142d53" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'
const svg = (t, x) => `<svg viewBox="0 0 420 236" role="img" aria-label="${t}" style="display:block;width:100%">${x}</svg>`
const p = (d, f, o = K) => `<path d="${d}" fill="${f}" ${o}/>`, l = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`
const r = (x, y, w, h, f, rx = 4, o = K) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${o}/>`, c = (x, y, z, f, o = K) => `<circle cx="${x}" cy="${y}" r="${z}" fill="${f}" ${o}/>`
const em = (x, y, s, t) => `<g transform="translate(${x} ${y}) scale(${s})">${t}</g>`
const txt = (x, y, t, f = '#142d53') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="17" fill="${f}">${t}</text>`

/* ── sexta: o aplicativo de desenho ── */
const ASA = 'M40 112Q44 40 126 20q-10 26 6 40-24 2-26 24-24-6-34 12-16-8-32 16z', NERV = 'M40 112Q72 66 126 20M72 96Q92 60 126 20'
/** c: corpo, barriga, focinho, chifre, asa. fogo: só no que ele inventou. */
const dragao = ([corpo, barriga, focinho, chifre, asa], fogo) => `${em(-52, 44, .9, p(ASA, asa) + l(NERV, '#142d53', 3))}${p('M58 172q-44 6-52-34 26 14 46 2z', corpo)}${p('M60 198v-22h26v22zM106 198v-22h26v22z', corpo)}<ellipse cx="96" cy="156" rx="46" ry="38" fill="${corpo}" ${K}/><ellipse cx="104" cy="162" rx="27" ry="27" fill="${barriga}"/>${p('M66 42q-14-18-6-36 16 8 24 28zM108 30q2-22 18-30 6 20-4 34z', chifre)}${p('M44 84q0-56 58-56 44 0 54 34 26 4 26 30 0 28-34 30-22 22-50 20-54-4-54-58z', corpo)}<ellipse cx="150" cy="104" rx="24" ry="15" fill="${focinho}"/>${c(112, 76, 15, '#fff')}${c(116, 78, 7, '#142d53', '')}${l('M168 84v1', '#142d53', 7)}${l('M128 112q18 18 38 4', '#142d53', 4)}${fogo ? p('M186 88q20-22 48-14-12 6-8 12 14-2 22 8-16 0-20 8 6 6 2 14-26-2-44-20z', '#FF9F43') + p('M192 92q14-8 28-6-8 8 0 14-16 2-28-8z', '#FFE27A', '') : ''}`
const VERDE = ['#7ED39B', '#E6F8D8', '#A9E6B9', '#FFC93C', '#FF9F43'], ROXO = ['#B79BFF', '#EFE7FF', '#D3C2FF', '#FFC93C', '#8C6BEA'], PINTA = ['#7ED39B', '#fff', '#7ED39B', '#fff', '#fff']
const lapis = (x, y) => `<g transform="translate(${x} ${y}) rotate(40)">${r(-5, -18, 10, 27, '#FFC93C', 2)}${p('M-5 9h10L0 19z', '#FFE9C9')}${r(-5, -24, 10, 7, '#FF8F86', 2)}</g>`
const cores = (x, y, on) => ['#FF7A6B', '#FFC93C', '#7ED39B', '#4D8DFF'].map((f, i) => c(x, y + i * 26, i === on ? 11 : 9, f, i === on ? 'stroke="#142d53" stroke-width="4"' : '')).join('')
const barra = (on) => `${r(12, 12, 50, 212, '#fff', 12, 'stroke="#C6D2E4" stroke-width="3"')}${r(18, 18, 38, 42, '#E4EEFF', 9, '')}${lapis(37, 40)}<g transform="translate(37 84) rotate(-20)">${r(-12, -8, 24, 16, '#FF8F86', 4)}${r(2, -8, 10, 16, '#fff', 3)}</g>${cores(37, 122, on)}`
const folha = (x, on) => `<rect width="420" height="236" fill="#E9F0FB"/>${barra(on)}${r(74, 12, 334, 212, '#fff', 12, 'stroke="#C6D2E4" stroke-width="3"')}${x}`
export const sexta = {
  antes: svg('Aplicativo de desenho aberto, com a folha em branco', folha('')),
  depois: [
    svg('Aplicativo que fez um dragão pronto, com o botão Fazer outro', `<rect width="420" height="236" fill="#F1ECFF"/>${em(122, 6, .84, dragao(ROXO))}${r(132, 184, 156, 42, '#0062D9', 13, '')}${txt(210, 211, 'Fazer outro', '#fff')}`),
    svg('De um lado, a aula que ensina a asa. Do outro, o dragão que o Dedé inventou, soltando fogo', `<rect width="420" height="236" fill="#E9F0FB"/>${r(12, 12, 138, 212, '#fff', 12, 'stroke="#C6D2E4" stroke-width="3"')}${em(6, 40, .9, `<path d="${ASA}" fill="#FFE3C2" ${K} stroke-dasharray="9 8"/>${l(NERV, '#142d53', 3)}`)}${txt(81, 200, 'A asa')}${r(162, 12, 246, 212, '#fff', 12, 'stroke="#C6D2E4" stroke-width="3"')}${em(190, 28, .82, dragao(VERDE, 1))}`),
    svg('Desenho de dragão que já veio pronto, com o corpo pintado de verde e as asas em branco', folha(em(168, 24, .9, dragao(PINTA)), 2)),
  ],
}

/* ── sábado: o jogo de montar cidade, visto de cima ── */
const RIO = 'M-10 138C70 116 120 158 214 138S346 98 430 120', RUA = 'M-10 72C70 50 120 92 214 72S346 32 430 54'
const arvore = (x, y) => em(x, y, 1, r(-4, 6, 8, 14, '#B77B4E', 2) + c(0, -4, 14, '#4FB477'))
const casa = (x, y, f, t = '#FF7A6B') => em(x, y, .8, r(-19, -14, 38, 30, f, 3) + p('M-25-12L0-34 25-12z', t) + r(-6, 0, 12, 16, '#8C5A3C', 2))
const estrada = (d) => l(d, '#142d53', 34) + l(d, '#5B6B88', 28) + l(d, '#fff', 3, 'stroke-dasharray="12 12"')
const mapa = (x, arv = [[46, 48], [384, 164], [292, 40]]) => `<rect width="420" height="236" fill="#A8E0A0"/>${[60, 120, 180, 240, 300, 360].map((v) => l(`M${v} 0v236`, '#96D48F', 2)).join('')}${[48, 96, 144].map((v) => l(`M0 ${v}h420`, '#96D48F', 2)).join('')}${l(RIO, '#3D8FD1', 52)}${l(RIO, '#6FB9EE', 46)}${l('M36 130q14-6 28 0M154 148q14-6 28 0M322 110q14-6 28 0', '#fff', 3)}${x}${arv.map((a) => arvore(...a)).join('')}<rect y="190" width="420" height="46" fill="#3C5C94"/>${[0, 1, 2, 3].map((i) => r(96 + i * 60, 194, 48, 38, '#fff', 9, '')).join('')}${l('M104 213h32', '#5B6B88', 13)}${l('M107 213h26', '#fff', 2, 'stroke-dasharray="6 5"')}${em(180, 217, .7, casa(0, 0, '#FFE3A8'))}${em(240, 210, .62, arvore(0, 0))}${p('M282 222v-8q18-16 36 0v8h-7q-11-13-22 0z', '#FFB35C', 'stroke="#142d53" stroke-width="2" stroke-linejoin="round"')}`
const PONTE = `<g transform="translate(214 120)">${r(-20, -30, 40, 82, '#FFB35C', 4)}${[-17, -4, 9, 22, 35].map((y) => l(`M-20 ${y}h40`, '#C97F2E', 2)).join('')}${l('M-20-28v78M20-28v78', '#142d53', 5)}</g>`
const vazio = (t) => svg(t, mapa(''))
export const sabado = {
  antes: vazio('Jogo de montar cidade com o terreno vazio e um rio passando no meio'),
  depois: [
    svg('A cidade começada por você: uma rua reta longe do rio e três casas em fila', mapa(estrada('M-10 66H430') + casa(110, 33, '#FFE3A8') + casa(190, 33, '#FFE3A8') + casa(270, 33, '#FFE3A8'), [[384, 164]])),
    svg('A rua passa do lado do rio, com uma ponte que o Dedé inventou', mapa(estrada(RUA) + PONTE + casa(160, 40, '#FFE3A8') + casa(300, 166, '#D9CCFF', '#4D8DFF'), [[228, 32], [384, 164]])),
    vazio('O terreno continua vazio, só com o rio'),
  ],
}
