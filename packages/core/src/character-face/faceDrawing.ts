import type { CharacterFace, Expression, Stroke } from './characterFace'

export function inkPath(points: Stroke['points']) {
  return `M${points.map(([x, y]) => `${x} ${y}`).join('L')}${points.length === 1 ? 'l.01 0' : ''}`
}

/** Artwork in a square local space. No text or user markup is inserted in the SVG. */
function portrait(f: CharacterFace, e: Expression) {
  const lines = f.drawings[e]
  if (lines?.length)
    return lines
      .map(
        (s) =>
          `<path d="${inkPath(s.points)}" stroke="${s.color}" stroke-width="4.5" fill="none"/>`,
      )
      .join('')
  const happy = e === 'feliz',
    sad = e === 'triste',
    mad = e === 'bravo',
    wow = e === 'surpreso'
  const profile = f.style === 'perfil',
    one = f.style === 'ciclope',
    pet = f.style === 'bichinho',
    bot = f.style === 'robô'
  const ink = f.ink
  const path = (d: string, w = 4, fill = 'none', stroke = ink) =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}"/>`
  const dot = (x: number, y: number, rx: number, ry: number, c = ink) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`
  const eye = (x: number, flip: number) => {
    const w = f.brow === 'fortes' ? 6 : 3.5
    const eyebrow =
      f.brow === 'sem'
        ? ''
        : path(
            mad
              ? 'M-12 -22 L10 -14'
              : sad
                ? 'M-10 -17 Q2 -17 9 -24'
                : wow
                  ? 'M-10 -23 Q0 -31 10 -23'
                  : happy
                    ? 'M-8 -16 Q0 -21 8 -16'
                    : 'M-8 -19 Q0 -23 8 -20',
            w,
          )
    const iris =
      f.eye === 'visor'
        ? `<rect x="-10" y="-10" width="20" height="22" rx="6" fill="${ink}"/><rect x="-5" y="-6" width="7" height="13" rx="3" fill="#7ff5ef"/>`
        : f.eye === 'brilho'
          ? dot(0, 0, 13, 15, '#fff') +
            dot(1, 0, 10.8, 13) +
            dot(-3, -5, 4, 4, 'white') +
            dot(5, 4, 1.8, 1.8, 'white')
          : dot(0, 0, wow ? 9 : 6, wow ? 12 : 9) + dot(-2, -3, 2, 2, 'white')
    return `<g transform="translate(${x} 40) scale(${flip * (one ? 1.28 : 1)} ${one ? 1.16 : 1})">${eyebrow}${happy ? path('M-10 3 Q0 -13 10 3', 5) : iris}</g>`
  }
  const lip = wow
    ? dot(0, 4, 9, 12)
    : sad
      ? path('M-13 7 Q0 -8 13 7')
      : mad
        ? path('M-12 4 L0 -1 L12 4', 5)
        : happy
          ? path('M-17 -3 Q0 1 17 -3 C15 21 -15 21 -17 -3Z', 3, ink) +
            path('M-10 8 Q0 2 10 8 Q0 18 -10 8Z', 0, '#ff7891')
          : f.mouth === 'gatinho'
            ? path('M-14 1 Q-9 11 0 0 Q9 11 14 1')
            : f.mouth === 'reta'
              ? path('M-9 3 H9')
              : path('M-12 0 Q0 12 12 0')
  const cheeks =
    bot || mad
      ? ''
      : `<g opacity=".63">${dot(17, 57, 8, 4, '#ff8591')}${profile ? '' : dot(83, 57, 8, 4, '#ff8591')}</g>`
  const nose = pet
    ? path('M44 58 Q50 55 56 58 Q50 69 44 58Z', 2, ink) +
      path('M50 62V67 M5 64L20 67 M7 75L21 72 M95 64L80 67 M93 75L79 72', 2.6)
    : ''
  return (
    (bot
      ? '<rect x="6" y="19" width="88" height="42" rx="16" fill="#163356" opacity=".22"/>'
      : '') +
    cheeks +
    (one || profile ? eye(profile ? 56 : 50, 1) : eye(27, 1) + eye(73, -1)) +
    nose +
    `<g transform="translate(${profile ? 71 : 50} 67)">${lip}</g>` +
    (sad
      ? path(
          `M${one ? 36 : profile ? 43 : 21} 51 q-12 16 0 17 q12 -1 0 -17Z`,
          1,
          '#5bd6ff',
          '#298ecd',
        )
      : '')
  )
}

export function faceUrl(f: CharacterFace, e: Expression = 'normal', width = 100, height = 100) {
  const scale = (Math.min(width, height) * f.size) / 100
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g stroke-linecap="round" stroke-linejoin="round" transform="translate(${width * f.x} ${height * f.y}) rotate(${f.angle}) scale(${scale}) translate(-50 -50)">${portrait(f, e)}</g></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
