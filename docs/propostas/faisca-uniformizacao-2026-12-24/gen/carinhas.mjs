/* As carinhas de verdade: o mesmo desenho de packages/core/src/character-face (origin/staging, 24/12/2026), sem tipos.
   Se o núcleo mudar, copie de novo daqui: portrait() e preset(). */
export const EXPR = ['normal', 'feliz', 'triste', 'bravo', 'surpreso']
export const ESTILOS = [['redonda', 'Redondinha', '#ffdb72'], ['cartum', 'Cartum', '#95efce'], ['bichinho', 'Bichinho', '#ffac88'], ['robô', 'Robô', '#9bdeff'], ['ciclope', 'Ciclope', '#d3bfff'], ['perfil', 'De lado', '#ffbfdf']]
export const FUNDO = ['#ffdb72', '#ffdb72', '#9bdeff', '#ffac88', '#d3bfff']
export const TINTAS = ['#30213f', '#164c82', '#93402a', '#107965', '#bd255e', '#fed454', '#ffffff']
export const rosto = (style = 'redonda', x = {}) => ({ style, eye: style === 'robô' ? 'visor' : style === 'redonda' ? 'pontos' : 'brilho', mouth: style === 'bichinho' ? 'gatinho' : style === 'robô' ? 'reta' : 'sorriso', brow: style === 'cartum' ? 'fortes' : 'suaves', ink: '#30213f', drawings: {}, ...x })
const inkPath = (pts) => `M${pts.map(([x, y]) => `${x} ${y}`).join('L')}${pts.length === 1 ? 'l.01 0' : ''}`
function portrait(f, e) {
  const lines = f.drawings[e]
  if (lines?.length) return lines.map((s) => `<path d="${inkPath(s.points)}" stroke="${s.color}" stroke-width="4.5" fill="none"/>`).join('')
  const happy = e === 'feliz', sad = e === 'triste', mad = e === 'bravo', wow = e === 'surpreso'
  const profile = f.style === 'perfil', one = f.style === 'ciclope', pet = f.style === 'bichinho', bot = f.style === 'robô'
  const ink = f.ink
  const path = (d, w = 4, fill = 'none', stroke = ink) => `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}"/>`
  const dot = (x, y, rx, ry, c = ink) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`
  const eye = (x, flip) => {
    const w = f.brow === 'fortes' ? 6 : 3.5
    const eyebrow = f.brow === 'sem' ? '' : path(mad ? 'M-12 -22 L10 -14' : sad ? 'M-10 -17 Q2 -17 9 -24' : wow ? 'M-10 -23 Q0 -31 10 -23' : happy ? 'M-8 -16 Q0 -21 8 -16' : 'M-8 -19 Q0 -23 8 -20', w)
    const iris = f.eye === 'visor' ? `<rect x="-10" y="-10" width="20" height="22" rx="6" fill="${ink}"/><rect x="-5" y="-6" width="7" height="13" rx="3" fill="#7ff5ef"/>` : f.eye === 'brilho' ? dot(0, 0, 13, 15, '#fff') + dot(1, 0, 10.8, 13) + dot(-3, -5, 4, 4, 'white') + dot(5, 4, 1.8, 1.8, 'white') : dot(0, 0, wow ? 9 : 6, wow ? 12 : 9) + dot(-2, -3, 2, 2, 'white')
    return `<g transform="translate(${x} 40) scale(${flip * (one ? 1.28 : 1)} ${one ? 1.16 : 1})">${eyebrow}${happy ? path('M-10 3 Q0 -13 10 3', 5) : iris}</g>`
  }
  const lip = wow ? dot(0, 4, 9, 12) : sad ? path('M-13 7 Q0 -8 13 7') : mad ? path('M-12 4 L0 -1 L12 4', 5) : happy ? path('M-17 -3 Q0 1 17 -3 C15 21 -15 21 -17 -3Z', 3, ink) + path('M-10 8 Q0 2 10 8 Q0 18 -10 8Z', 0, '#ff7891') : f.mouth === 'gatinho' ? path('M-14 1 Q-9 11 0 0 Q9 11 14 1') : f.mouth === 'reta' ? path('M-9 3 H9') : path('M-12 0 Q0 12 12 0')
  const cheeks = bot || mad ? '' : `<g opacity=".63">${dot(17, 57, 8, 4, '#ff8591')}${profile ? '' : dot(83, 57, 8, 4, '#ff8591')}</g>`
  const nose = pet ? path('M44 58 Q50 55 56 58 Q50 69 44 58Z', 2, ink) + path('M50 62V67 M5 64L20 67 M7 75L21 72 M95 64L80 67 M93 75L79 72', 2.6) : ''
  return (bot ? '<rect x="6" y="19" width="88" height="42" rx="16" fill="#163356" opacity=".22"/>' : '') + cheeks + (one || profile ? eye(profile ? 56 : 50, 1) : eye(27, 1) + eye(73, -1)) + nose + `<g transform="translate(${profile ? 71 : 50} 67)">${lip}</g>` + (sad ? path(`M${one ? 36 : profile ? 43 : 21} 51 q-12 16 0 17 q12 -1 0 -17Z`, 1, '#5bd6ff', '#298ecd') : '')
}
/** A carinha dentro de um desenho de 100 x 100. */
export const cara = (f, e = 'normal', x = 50, y = 50, s = 1) => `<g stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) scale(${s}) translate(-50 -50)">${portrait(f, e)}</g>`
/** A bolinha com uma carinha (escolher o rosto, testar a expressão). */
export const bolinha = (f, e, fundo, s = 88) => `<svg viewBox="0 0 100 100" aria-hidden="true" style="display:block;width:${s}px;height:${s}px;flex:none"><circle cx="50" cy="50" r="50" fill="${fundo}"/>${cara(f, e, 50, 51, .86)}</svg>`
/** O personagem do exemplo: um sapo com lugar para o rosto (pose 1 e pose 2). */
const V1 = '#5cc463', V2 = '#3f9e4c'
export const sapo = (pose = 1) => `<g stroke="${V2}" stroke-width="7" stroke-linecap="round" fill="none"><path d="${pose === 1 ? 'M31 74Q18 78 17 90' : 'M31 72Q16 66 13 52'}"/><path d="${pose === 1 ? 'M69 74Q82 78 83 90' : 'M69 72Q84 66 87 52'}"/></g><ellipse cx="50" cy="80" rx="23" ry="15" fill="${V1}"/><ellipse cx="50" cy="82" rx="14" ry="10" fill="#d5f2b8"/><path d="M27 95q4-9 15-5v6H30q-4 0-3-1zM73 95q-4-9-15-5v6h12q4 0 3-1z" fill="${V2}"/><circle cx="30" cy="25" r="14" fill="${V1}"/><circle cx="70" cy="25" r="14" fill="${V1}"/><ellipse cx="50" cy="46" rx="38" ry="27" fill="${V1}"/>`
export const sapinho = (e = 'normal') => `<svg viewBox="0 0 100 100" aria-hidden="true" style="display:block;width:100%;height:100%">${sapo()}${cara(rosto(), e, 50, 39, .84)}</svg>`
