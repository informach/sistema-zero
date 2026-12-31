/** Desenhos, cenários e conjuntos de cada assunto para "Criar um jogo". No aplicativo, estas artes nascem no Pinta. */
import { miolo } from './base.mjs'

const T = '#142d53', AZ = '#5E95FF', CE = '#B9E2FF', AM = '#FFCB45', LA = '#FF9150', VM = '#F76B61', VE = '#63D6B8', RX = '#B6A4F7', CZ = '#C9D3E3', BR = '#fff'
const p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`, c = (x, y, r, f = 'none', e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`, r = (x, y, w, h, rx = 5, f = 'none', e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${e}/>`
const olho = (x, y, s = 3) => c(x, y, s, T, 'stroke="none"')

/* ── objetos que ainda não existiam, na mesma caixa de 108 × 88 dos outros ── */
const NOVOS = {
  passarinho: p('M20 50q4-26 32-26 14 0 20 12l14 4-13 7q-3 23-29 23-18 0-24-20z', AM) + p('M34 48q12-14 26-4-6 18-22 14z', LA) + p('M20 50 6 42l4 16z', LA) + olho(62, 36) + p('M44 70v9M54 69v9'),
  nuvem: p('M26 66q-16 0-16-14t16-14q4-18 24-18 18 0 23 15 23-2 23 16 0 15-17 15z', '#EAF4FF'),
  tempestade: p('M26 56q-16 0-16-13t16-13q4-17 24-17 18 0 23 14 23-1 23 15 0 14-17 14z', '#A9B8D3') + p('M52 48 42 64h12l-7 17 21-23H56l7-10z', AM),
  hangar: p('M10 76V42Q54 2 98 42v34z', CE) + p('M26 76V48q28-20 56 0v28z', AZ) + p('M26 60h56M54 38v38', 'none', 'stroke-width="2.6"') + p('M4 76h100'),
  torre: p('M44 78 48 40h14l4 38z', CE) + p('M34 40 40 18h30l6 22z', AZ) + p('M36 18h38L68 8H42z', VM) + p('M55 18v22', 'none', 'stroke-width="2.6"') + p('M26 78h58'),
  helicoptero: p('M22 26h58M50 26v10') + p('M28 52q0-17 24-17 27 0 27 17t-25 17q-26 0-26-17z', VE) + p('M58 36q17 2 20 15H58z', CE) + p('M29 47 8 42v-9M36 78h38M46 69v9M62 69v9'),
  balao: p('M54 6q28 0 28 26 0 16-18 30H44Q26 48 26 32 26 6 54 6z', VM) + p('M54 6q-11 10-11 27t7 29h8q7-12 7-29T54 6z', AM) + r(44, 70, 20, 14, 3, LA) + p('M45 62l1 8M63 62l-1 8'),
  paraquedas: p('M12 40Q16 6 54 6t42 34q-8-7-14 0-7-7-14 0-7-7-14 0-7-7-14 0-7-7-14 0-6-7-14 0z', LA) + p('M40 40Q42 14 54 6q12 8 14 34-7-7-14 0-7-7-14 0z', BR) + p('M12 40l36 26M96 40 60 66M40 40l12 26M68 40 56 66', 'none', 'stroke-width="2.4"') + c(54, 66, 6, AM) + p('M46 82q0-10 8-10t8 10z', AZ),
  guardachuva: p('M12 46Q14 10 54 10t42 36q-7-6-14 0-7-6-14 0-7-6-14 0-7-6-14 0-7-6-14 0-6-6-14 0z', RX) + p('M54 4v6M54 46v26q0 9 9 9t9-8'),
  novelo: c(52, 42, 28, VM) + p('M28 30q26 0 46 28M34 22q26 4 44 26M27 46q16 2 28 22M52 70q18 12 44 6', 'none', 'stroke-width="2.8"'),
  pote: p('M18 46h72l-9 30H27z', AZ) + p('M22 46q4-14 16-10 6-12 16-7 12-7 18 5 12 0 14 12z', LA) + c(54, 61, 6, BR),
  almofada: p('M16 24q38 9 76 0-7 22 0 46-38-9-76 0 7-23 0-46z', RX) + p('M40 40l28 14M68 40 40 54', 'none', 'stroke-width="2.6"') + c(54, 47, 4, AM),
  ratinho: p('M22 60q0-24 30-24 24 0 36 22-10 12-30 12-36 0-36-10z', CZ) + c(50, 32, 9, '#F6B7C6') + olho(72, 50) + p('M22 62Q4 62 8 46', 'none') + p('M88 58l6-3', 'none'),
  ovo: p('M54 8C70 8 80 36 80 53a26 26 0 0 1-52 0C28 36 38 8 54 8z', '#FFF3D6') + c(46, 40, 5, VE) + c(63, 50, 6, VE) + c(48, 62, 5, VE),
  ovolistra: p('M54 8C70 8 80 36 80 53a26 26 0 0 1-52 0C28 36 38 8 54 8z', '#FFF3D6') + p('M36 36q18 8 36 0M31 50q23 9 46 0M34 64q20 8 40 0', 'none', `stroke="${LA}" stroke-width="5"`),
  ovoliso: p('M54 8C70 8 80 36 80 53a26 26 0 0 1-52 0C28 36 38 8 54 8z', CE),
  osso: p('M30 62q-14 6-15-6-9-8 2-14 10-5 14 5l38-17q-3-12 7-14 12-1 11 10 11 5 4 14-7 7-15 0L38 58q3 10-4 13', BR),
  pegada: p('M54 78q-22 0-20-20 2-14 20-14t20 14q2 20-20 20z', LA) + p('M32 42q-8-12 0-22 10 6 8 20zM54 38q-9-14 0-26 9 12 0 26zM76 42q8-12 0-22-10 6-8 20z', AM),
  pedra: p('M16 74 26 40l20-18 28 6 20 26-4 20z', CZ) + p('M46 22l4 24 26 8M26 40l24 6-6 28', 'none', 'stroke-width="2.4"'),
  ninho: p('M12 50h84q-3 28-42 28T12 50z', '#C98A4B') + p('M20 58q34 12 68 0M26 67q28 9 56 0', 'none', 'stroke-width="2.6"') + p('M34 50q0-22 12-28 12 6 12 28z', '#FFF3D6') + p('M56 50q1-20 12-25 11 6 11 25z', '#FFF3D6'),
  foguete: p('M54 6q20 18 20 40l-4 18H38l-4-18Q34 24 54 6z', BR) + c(54, 36, 8, CE) + p('M35 44 22 58l2 16 14-10zM73 44l13 14-2 16-14-10z', VM) + p('M44 64q2 14 10 20 8-6 10-20z', AM),
  lua: p('M66 12Q38 16 38 44t30 32Q24 86 20 46 20 10 66 12z', AM) + c(34, 36, 3, LA, 'stroke-width="2"') + c(36, 56, 4, LA, 'stroke-width="2"'),
  satelite: r(42, 32, 24, 24, 5, CZ) + r(8, 36, 26, 16, 3, AZ) + r(74, 36, 26, 16, 3, AZ) + p('M34 44h8M66 44h8M21 36v16M87 36v16M54 32V18', 'none') + c(54, 14, 5, VM) + p('M46 64q8 8 16 0', 'none'),
  apito: p('M10 34h50q26 0 26 22T64 78 42 58l-32-6z', AM) + c(64, 56, 9, BR) + p('M52 34v-9h12v9', LA) + p('M88 30l8-8M94 42l10-3', 'none'),
  chuteira: p('M14 28q16 8 22-2l12 18q12 10 34 12 14 2 14 14H14z', VM) + p('M42 40l9-7M50 48l8-8', 'none', 'stroke-width="2.8"') + p('M22 70v9M40 70v9M66 70v9M84 70v9'),
  cachorro: p('M28 34Q30 14 54 14t26 20q4 40-26 40T28 34z', '#D9A066') + p('M30 26Q12 24 14 50q12 4 17-10zM78 26q18-2 16 24-12 4-17-10z', '#9A6234') + olho(44, 42) + olho(64, 42) + p('M48 54h12l-6 7zM54 61q-6 9-12 4M54 61q6 9 12 4', T, 'fill-opacity=".001"'),
  borboleta: p('M52 44Q34 8 18 22t30 26Q18 48 24 68t28-20zM56 44q18-36 34-22T60 48q30 0 24 20T56 48z', RX) + p('M54 30v36M54 30l-8-12M54 30l8-12'),
}
/** Mala com cor e tamanho: é o que a regra do jogo separa. */
const mala = (f, s = 1) => `<g transform="translate(${54 - 54 * s} ${50 - 46 * s}) scale(${s})">${p('M40 26V14h28v12') + r(12, 26, 84, 48, 9, f) + p('M30 26v48M78 26v48', 'none', 'stroke-width="2.8"') + p('M24 74v7M84 74v7')}</g>`
Object.assign(NOVOS, { malaAzul: mala(AZ), malaLaranja: mala(LA), malinhaAzul: mala(AZ, .64), malinhaLaranja: mala(LA, .64), malaVerde: mala(VE), malinhaVerde: mala(VE, .64) })
/** Bento, o piloto. O rosto muda com o que ele sente. */
const bento = (h) => `${c(26, 34, 11, '#C98A4B') + c(82, 34, 11, '#C98A4B') + p('M22 50Q22 20 54 20t32 30q0 32-32 32T22 50z', '#E5B06C') + p('M22 34Q26 6 54 6t32 28q-32-12-64 0z', '#2B5FD0') + p('M18 37q36-14 72 0-4 7-12 5-24-8-48 0-8 2-12-5z', T) + p('M54 12l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z', AM, 'stroke-width="2"')}${{
  feliz: olho(42, 50, 3.6) + olho(66, 50, 3.6) + p('M44 64q10 10 20 0', 'none'), bravo: olho(42, 53, 3.6) + olho(66, 53, 3.6) + p('M35 43l12 5M73 43l-12 5M44 70q10-9 20 0', 'none'), calmo: p('M37 52q5 4 10 0M61 52q5 4 10 0M46 65q8 5 16 0', 'none'),
}[h]}${p('M50 57h8l-4 4z', T)}`
Object.assign(NOVOS, { bentoFeliz: bento('feliz'), bentoBravo: bento('bravo'), bentoCalmo: bento('calmo') })
/** Nina, a gata da história do vídeo 4. */
const nina = (h) => `${p('M24 44 20 10l22 14q12-4 24 0l22-14-4 34q2 34-30 34T24 44z', LA) + p('M48 24l6 10 6-10', 'none', 'stroke-width="2.8"')}${h === 'brava' ? olho(42, 48, 3.8) + olho(66, 48, 3.8) + p('M34 38l13 5M74 38l-13 5M45 67q9-8 18 0', 'none') : olho(42, 46, 3.8) + olho(66, 46, 3.8) + p('M44 60q10 9 20 0', 'none')}${p('M50 54h8l-4 4z', T)}${p('M28 54 12 50M28 60l-15 3M80 54l16-4M80 60l15 3', 'none', 'stroke-width="2.6"')}`
Object.assign(NOVOS, { ninaBrava: nina('brava'), ninaFeliz: nina('feliz') })
/** Carinha da régua do sentimento, de 0 (nem ligo) a 4 (uma raiva enorme). */
for (const [i, f] of ['#8FE0B0', '#D7E67A', '#FFD75E', '#FFA25C', '#F76B61'].entries()) NOVOS['cara' + i] = c(54, 44, 34, f) + olho(42, 38, 3.6) + olho(66, 38, 3.6) + p(['M38 54q16 16 32 0', 'M40 57q14 8 28 0', 'M42 59h24', 'M42 62q12-9 24 0', 'M40 64q14-14 28 0M34 28l13 6M74 28l-13 6'][i], 'none')

export const obj = (n, w = 72, st = '') => { const g = NOVOS[n] ? `<g stroke="${T}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round">${NOVOS[n]}</g>` : miolo(n); return `<svg viewBox="0 0 108 88" width="${w}" height="${Math.round(w * 88 / 108)}" aria-hidden="true" style="flex:none;display:block;${st}">${g}</svg>` }
/** O mesmo desenho dentro de um SVG maior. */
export const dentro = (n, x, y, w, gira = 0) => `<g transform="translate(${x} ${y}) scale(${w / 108})${gira ? ` rotate(${gira} 54 44)` : ''}">${NOVOS[n] ? `<g stroke="${T}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round">${NOVOS[n]}</g>` : miolo(n)}</g>`

/* ── cenários: um por família de assuntos ── */
const nv = (x, y, s, o = .9) => `<path transform="translate(${x} ${y}) scale(${s})" d="M14 40q-14 0-14-12T14 16Q18 0 34 0t21 13q20-2 20 13t-15 14z" fill="#fff" opacity="${o}"/>`
const CENAS = {
  aeroporto: `<rect width="390" height="640" fill="#BFE4FF"/><circle cx="330" cy="96" r="34" fill="#FFE08A"/>${nv(24, 116, 1.1)}${nv(250, 170, .8, .8)}${nv(150, 70, .7, .7)}<path d="M0 400q80-46 170-18t220-22v280H0z" fill="#A9DDB2"/><path d="M0 452q190-34 390-6v194H0z" fill="#86CB93"/><path d="M30 440v-66h26v66z" fill="#E8F0FB"/><path d="M18 374l8-30h34l8 30z" fill="#6C9BEB"/><path d="M22 344h42l-8-12H30z" fill="#F76B61"/><path d="M262 446v-46q50-40 104 0v46z" fill="#E8F0FB"/><path d="M282 446v-34q32-22 64 0v34z" fill="#6C9BEB"/><path d="M0 500h390v140H0z" fill="#7C8AA5"/><path d="M0 500h390v7H0z" fill="#fff" opacity=".5"/><path d="M20 572h54M116 572h54M212 572h54M308 572h54" stroke="#fff" stroke-width="9" opacity=".55"/>`,
  dinos: `<rect width="390" height="640" fill="#FFE9C2"/><circle cx="70" cy="100" r="36" fill="#FFC46B"/><path d="M174 440l88-236h44l96 236z" fill="#C98A6B"/><path d="M262 204h44l12 34q-14 14-24 0-10 16-22 2-10 10-22-4z" fill="#F76B61"/><path d="M270 196q-14-26 8-40 4-30 34-22 30-2 24 28 14 22-14 34z" fill="#fff" opacity=".75"/><path d="M0 390q110-54 220-16t170-20v286H0z" fill="#9AD48B"/><path d="M0 470q190-46 390-4v174H0z" fill="#74BE70"/><path d="M42 470q-4-60 4-104h12q-8 54 0 104z" fill="#A5713F"/><path d="M52 368q-46-26-52 14 26-10 52-14zM52 368q-24-46 24-48-8 26-24 48zM52 368q50-22 56 20-28-14-56-20zM52 368q18-30 50-18-24 6-50 18z" fill="#3FA873"/><path d="M0 560q200-34 390 0v80H0z" fill="#5EA95E"/>`,
  quintal: `<rect width="390" height="640" fill="#D8F0FF"/><circle cx="326" cy="92" r="32" fill="#FFE08A"/>${nv(40, 90, 1, .9)}<path d="M0 420V286l72-56 74 56v134z" fill="#FFD9B8"/><path d="M-10 292l82-66 84 66" fill="none" stroke="#E06A52" stroke-width="18" stroke-linejoin="round"/><path d="M44 420v-76h54v76z" fill="#8E6BD8"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${158 + i * 28} 430v-72l11-12 11 12v72z" fill="#F4D7A3" stroke="#D9AF6A" stroke-width="2"/>`).join('')}<path d="M150 380h240M150 412h240" stroke="#D9AF6A" stroke-width="7"/><path d="M0 420h390v220H0z" fill="#93D58B"/><path d="M0 520q190-30 390 0v120H0z" fill="#74C274"/>`,
  quarto: `<rect width="390" height="640" fill="#E9E4FF"/><path d="M0 0h390v440H0z" fill="#EFEBFF"/><rect x="28" y="230" width="128" height="104" rx="10" fill="#BFE4FF" stroke="#fff" stroke-width="10"/><path d="M92 230v104M28 282h128" stroke="#fff" stroke-width="6"/><rect x="206" y="290" width="160" height="12" rx="5" fill="#C98A4B"/><rect x="222" y="246" width="26" height="44" rx="4" fill="#F76B61"/><rect x="252" y="256" width="20" height="34" rx="4" fill="#63D6B8"/><rect x="276" y="240" width="28" height="50" rx="4" fill="#FFCB45"/><circle cx="334" cy="272" r="18" fill="#5E95FF"/><path d="M0 440h390v200H0z" fill="#E8C9A0"/><ellipse cx="195" cy="540" rx="230" ry="66" fill="#B6A4F7" opacity=".55"/>`,
  campo: `<rect width="390" height="640" fill="#CDEBFF"/>${nv(30, 96, 1)}${nv(270, 130, .8, .8)}<path d="M0 300h390v90H0z" fill="#8FA3C8"/>${Array.from({ length: 34 }, (_, i) => `<circle cx="${8 + (i % 17) * 23.4}" cy="${322 + Math.floor(i / 17) * 32}" r="9" fill="${['#FFCB45', '#F76B61', '#fff', '#63D6B8', '#5E95FF'][(i * 7) % 5]}"/>`).join('')}<path d="M0 384h390v256H0z" fill="#7CCB78"/><path d="M0 384h390v52H0zM0 496h390v60H0z" fill="#8FD98A"/><path d="M95 470V356h200v114" fill="none" stroke="#fff" stroke-width="10"/><path d="M95 380h200M95 410h200M95 440h200M135 356v114M175 356v114M215 356v114M255 356v114" stroke="#fff" stroke-width="2" opacity=".7"/>`,
  espaco: `<rect width="390" height="640" fill="#1D2A5C"/>${Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 83) % 390}" cy="${(i * 137) % 600}" r="${1.4 + (i % 3)}" fill="#fff" opacity="${.35 + (i % 4) * .15}"/>`).join('')}<circle cx="70" cy="180" r="42" fill="#F7A26B"/><path d="M34 160q36 14 74 6M30 186q40 14 80 4" stroke="#E07F4B" stroke-width="7" fill="none"/><path d="M0 560q195-70 390 0v80H0z" fill="#8E9BD6"/><circle cx="90" cy="590" r="16" fill="#7683C4"/><circle cx="290" cy="584" r="22" fill="#7683C4"/>`,
}
/** vb: o pedaço do cenário que aparece. Sem ele, o cenário inteiro, preso embaixo. */
export const cena = (n, vb) => `<svg viewBox="${vb || '0 0 390 640'}" preserveAspectRatio="xMid${vb ? 'YMid' : 'YMax'} slice" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%">${CENAS[n]}</svg>`

/** O conjunto de cada assunto. Quem conta, oito objetos, o destino, o que atrapalha, o que confunde e a história. */
export const KIT = {
  avioes: { nome: 'Aviões', d: 'janelas', cena: 'aeroporto', quem: 'bentoFeliz', heroi: 'aviao', o: ['fone', 'livro', 'foto', 'chinelos', 'garrafa', 'moda', 'mapa', 'relogio'], destino: 'hangar', atrapalha: 'tempestade', confunde: 'passarinho', lista: 'A lista da mala', leva: 'mala', hist: 'O voo do Bento atrasou, e ele ia chegar pro aniversário do filho.', bravo: 'bentoBravo', esc: ['Grita com todo mundo', 'Respira e liga pra casa', 'Finge que tá tudo bem'] },
  dinos: { nome: 'Dinossauros', d: 'dino', cena: 'dinos', quem: 'dino', heroi: 'dino', o: ['ovo', 'osso', 'pegada', 'mapa', 'busca', 'garrafa', 'planta', 'pedra'], destino: 'ninho', atrapalha: 'pedra', confunde: 'borboleta', lista: 'A mochila do explorador', leva: 'mochila', hist: 'O Tito fez um ninho lindo, e a chuva levou tudo.' },
  animais: { nome: 'Animais', d: 'gato', cena: 'quintal', quem: 'ninaFeliz', heroi: 'gatoFora', o: ['novelo', 'oceano', 'pote', 'almofada', 'ratinho', 'bola', 'caixa', 'tenis'], destino: 'almofada', atrapalha: 'agua', confunde: 'cachorro', lista: 'A caixa da Nina', leva: 'caixa', hist: 'A Nina treinou muito e perdeu a corrida.', bravo: 'ninaBrava', esc: ['Joga o tênis longe', 'Conta pra alguém', 'Finge que nem ligou'] },
  blocos: { nome: 'Blocos', d: 'pecas', cena: 'quarto', quem: 'robo', heroi: 'robo', o: ['pecas', 'blocos', 'puzzle', 'robo', 'carro', 'casainteira', 'modelo', 'trem'], destino: 'casainteira', atrapalha: 'pedra', confunde: 'bola', lista: 'A caixa de peças', leva: 'caixa', hist: 'A torre do Pino caiu bem na última peça.' },
  futebol: { nome: 'Futebol', d: 'bola', cena: 'campo', quem: 'bola', heroi: 'bola', o: ['chuteira', 'apito', 'trofeu', 'garrafa', 'moda', 'bola', 'relogio', 'meias'], destino: 'trofeu', atrapalha: 'chuva', confunde: 'quadra', lista: 'A sacola do treino', leva: 'mochila', hist: 'O time da Bia tomou um gol no último minuto.' },
  espaco: { nome: 'Espaço', d: 'espaco', cena: 'espaco', quem: 'foguete', heroi: 'foguete', o: ['lua', 'satelite', 'estrela', 'espaco', 'foguete', 'mapa', 'busca', 'relogio'], destino: 'lua', atrapalha: 'pedra', confunde: 'estrela', lista: 'A bagagem do foguete', leva: 'viagem', hist: 'A Luna foi sozinha pra uma base nova.' },
}
export const COR = { AZ, CE, AM, LA, VM, VE, RX, CZ }
