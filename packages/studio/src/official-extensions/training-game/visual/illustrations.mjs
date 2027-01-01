/** A arte do visual novo do Jogo de Treino: cenário inteiro, personagem de corpo todo, peças com volume. No aplicativo, estas artes nascem no Pinta. */
const T = '#142d53'
const P = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`,
  C = (x, y, r, f = 'none', e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`,
  E = (x, y, a, b, f = 'none', e = '') =>
    `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`
const R = (x, y, w, h, r = 6, f = 'none', e = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`
const feicao = (cara, o = {}) => {
  const { sob, bochecha = '#FF8F86', nariz = L('M145 151q5 5 10 0', 4), y = 0 } = o,
    dois = (f) => f(108, 1) + f(192, -1),
    cs = sob ?? T
  const olho = (dx = 0, dy = 0) =>
    dois(
      (x) =>
        E(x, 132, 13, 17, T, SEM) +
        C(x + 5 + dx, 125 + dy, 5, '#fff', SEM) +
        C(x - 4 + dx * 0.4, 139, 2.6, '#fff', SEM + ' opacity=".7"'),
    )
  const sobr = (a, b, w = 7) =>
    L(
      `M88 ${a}Q104 ${Math.min(a, b) - 5} 122 ${b}M212 ${a}Q196 ${Math.min(a, b) - 5} 178 ${b}`,
      w,
      cs,
    )
  const F = {
    alegre: () =>
      olho() +
      (sob ? sobr(105, 105) : '') +
      P('M126 165q24 7 48 0-3 25-24 25t-24-25z', '#8E2F3E') +
      P('M136 183q14-9 28 0-6 7-14 7t-14-7z', '#FF8F9C', SEM),
    calma: () =>
      L('M92 132q16 14 32 0M176 132q16 14 32 0', 6.5) +
      (sob ? sobr(107, 108) : '') +
      L('M132 170q18 14 36 0', 6),
    triste: () =>
      dois(
        (x) =>
          E(x, 135, 13, 15, T, SEM) +
          C(x - 4, 129, 5, '#fff', SEM) +
          C(x + 5, 141, 3, '#fff', SEM + ' opacity=".8"'),
      ) +
      sobr(116, 100) +
      L('M130 183q20-17 40 0', 6) +
      P('M80 152q11 15 11 23a11 11 0 0 1-22 0q0-8 11-23z', '#8FD6FF', 'stroke-width="4"'),
    brava: () =>
      dois((x) => E(x, 135, 13, 15, T, SEM) + C(x + 4, 130, 4.5, '#fff', SEM)) +
      L('M88 106l36 16M212 106l-36 16', 9, cs) +
      L('M128 183q22-18 44 0', 6),
    medo: () =>
      dois(
        (x) =>
          C(x, 131, 21, '#fff', 'stroke-width="4.5"') +
          C(x, 133, 7, T, SEM) +
          C(x + 3, 130, 2.4, '#fff', SEM),
      ) +
      sobr(102, 92, 6.5) +
      L('M124 178q6-9 13 0t13 0 13 0 13 0', 5.5),
    duvida: () =>
      dois((x) => E(x, 132, 13, 17, T, SEM) + C(x + 6, 122, 6, '#fff', SEM)) +
      L('M88 112q16-6 34 0M178 98q18-12 34-2', 7, cs) +
      L('M134 177q17 7 33-6', 6),
    festa: () =>
      L('M90 138q18-24 36 0M174 138q18-24 36 0', 7) +
      (sob ? sobr(100, 100) : '') +
      P('M120 160q30 8 60 0-2 36-30 36t-30-36z', '#8E2F3E') +
      P('M126 163q24 5 48 0v7q-24 5-48 0z', '#fff', SEM) +
      P('M134 187q16-12 32 0-7 9-16 9t-16-9z', '#FF8F9C', SEM),
  }
  const forte = cara === 'brava' ? '#FF5B4F' : bochecha
  return `<g ${y ? `transform="translate(0 ${y})"` : ''}>${E(84, 166, 15, 10, forte, SEM + ` opacity="${cara === 'medo' ? 0.2 : 0.55}"`)}${E(216, 166, 15, 10, forte, SEM + ` opacity="${cara === 'medo' ? 0.2 : 0.55}"`)}${nariz}${F[cara]()}</g>`
}

const SEM = 'stroke="none"',
  L = (d, w = 4, c = T) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const traco = (x, w = 4) =>
  `<g stroke="${T}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none">${x}</g>`
/** Põe um desenho num lugar. an: a animação; org: o ponto em volta do qual ele mexe. */
const em = (x, y, s, g, o = {}) =>
  `<g transform="translate(${x} ${y})${o.gira ? ` rotate(${o.gira})` : ''} scale(${o.vira ? -s : s} ${s})">${o.an ? `<g class="${o.an}" style="transform-origin:${o.org ?? '50% 100%'}">${g}</g>` : g}</g>`
const n = (i, a, b) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return a + (s - Math.floor(s)) * (b - a)
}
const vezes = (q, f) => Array.from({ length: q }, (_, i) => f(i)).join('')
/** Braço, perna e rabo: um traço grosso com contorno. */
const membro = (d, w, f) => L(d, w + 9) + L(d, w, f)
const degrade = (id, l, x = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${x}>${l.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`
const nuvem = (x, y, s, o = 1, an = 'jv-vai') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><g class="${an}" opacity="${o}">${P('M30 74q-30 0-30-25t30-25Q38 0 70 0t44 26q42-6 42 24t-32 24z', '#fff')}${P('M30 74q-30 0-30-25 0-6 3-11 8 18 34 18h88q20 0 30-12 1 3 1 6 0 24-32 24z', '#D6EBFF')}</g></g>`
const estrela = (x, y, r, f = '#FFCB45', e = '') =>
  `<path d="M${Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.46 : r
    return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`
  }).join('L')}z" fill="${f}" ${e}/>`
/** A festa: papel picado e estrelas. É a mesma em todos os jogos. */
const festa = (w, h, q = 46) =>
  `<g>${vezes(q, (i) => {
    const x = n(i, 10, w - 10),
      y = n(i + 90, 60, h * 0.8),
      c = ['#FFCB45', '#F76B61', '#63D6B8', '#5E95FF', '#B6A4F7', '#fff'][i % 6],
      g = n(i + 40, -60, 60)
    return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${g.toFixed(0)})"><g class="jv-cai" style="animation-delay:-${(i % 9) * 0.37}s">${i % 5 === 0 ? estrela(0, 0, 12, c) : i % 3 ? R(-5, -8, 10, 16, 2, c) : C(0, 0, 6, c)}</g></g>`
  })}</g>`

/* ════════ cenários ════════ cada um cobre a tela inteira, em qualquer tamanho: h0 é a linha do chão */
const CENARIO = {
  aeroporto: (w, h, h0) => `<defs>${degrade('ceuA', [
    [0, '#6DBBFF'],
    [0.65, '#BFE6FF'],
    [1, '#EAF8FF'],
  ])}${degrade('chaoA', [
    [0, '#A7B4CB'],
    [1, '#7685A3'],
  ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuA)')}
    ${C(w * (w < 500 ? 0.5 : 0.12), 134, 78, '#FFF3C4', 'opacity=".55"')}${C(w * (w < 500 ? 0.5 : 0.12), 134, 48, '#FFDD6B')}${nuvem(w * 0.02, 176, 0.95)}${nuvem(w * 0.62, 74, 0.7, 0.9, 'jv-vai2')}${nuvem(w * 0.36, 34, 0.55, 0.8)}
    ${P(`M0 ${h0 - 60}q${w * 0.16}-70 ${w * 0.34}-26t${w * 0.36}-14 ${w * 0.3} 8v140H0z`, '#A5DDB4')}${P(`M0 ${h0 - 28}q${w * 0.22}-50 ${w * 0.5}-18t${w * 0.5}-12v120H0z`, '#7FCB98')}
    <g transform="translate(${w < 500 ? -130 : 0} ${h0 - 150})">${P('M0 60Q150 6 318 52v104H0z', '#F5F9FF')}${P('M0 60Q150 6 318 52v18Q150 24 0 78z', '#F76B61')}${vezes(7, (i) => R(16 + i * 42, 84 - Math.sin((i / 6) * 3.1) * 6, 32, 44, 5, i % 3 === 1 ? '#8CC9FF' : '#A9DBFF'))}${vezes(7, (i) => P(`M${20 + i * 42} ${122}l18-34h8l-18 34z`, '#fff', 'opacity=".55"'))}${R(0, 134, 318, 22, 0, '#D5E1F3')}</g>
    <g transform="translate(${w < 500 ? w - 74 : w - 116} ${h0 - 226})">${P('M26 90h34l8 140H18z', '#F5F9FF')}${P('M24 128h38l2 26H22zM20 180h46l2 26H18z', '#F76B61')}${P('M0 40h86l-12 52H12z', '#4C8DF0')}${P('M8 46h70l-3 18H11z', '#CDEBFF')}${P('M6 40l8-18h58l8 18z', '#2F62C9')}${R(41, 0, 5, 24, 2, '#2F62C9')}<g class="jv-pisca">${C(43, 0, 6, '#FF5B4F')}</g></g>
    ${R(0, h0, w, h - h0, 0, 'url(#chaoA)')}${R(0, h0, w, 9, 0, '#DDE6F4')}${P(`M${w * 0.3} ${h0 + 9}h${w * 0.4}L${w * 1.16} ${h}H${-w * 0.16}z`, '#6A7896')}${vezes(
      5,
      (i) => {
        const y = h0 + 22 + i * i * 17 + i * 10,
          l = 8 + i * 5
        return P(
          `M${w / 2 - l} ${y}h${l * 2}l${2 + i * 2} ${10 + i * 8}h-${l * 2 + 4 + i * 4}z`,
          '#FFE28A',
          'opacity=".9"',
        )
      },
    )}
    ${vezes(6, (i) => C(w * 0.3 - i * i * w * 0.0145 - i * 14, h0 + 18 + i * i * 9 + i * 14, 4 + i, '#FFF0B0') + C(w * 0.7 + i * i * w * 0.0145 + i * 14, h0 + 18 + i * i * 9 + i * 14, 4 + i, '#FFF0B0'))}`,
  planeta: (w, h, h0) => `<defs>${degrade('ceuP', [
    [0, '#1B1650'],
    [0.42, '#4A2C8F'],
    [0.78, '#B255A8'],
    [1, '#FF9D8A'],
  ])}${degrade('chaoP', [
    [0, '#7A3E8E'],
    [1, '#3D1F63'],
  ])}<radialGradient id="pl"><stop offset="0" stop-color="#FFD9A0"/><stop offset="1" stop-color="#F58B5B"/></radialGradient></defs>${R(0, 0, w, h, 0, 'url(#ceuP)')}
    ${vezes(74, (i) => `<g class="${i % 4 ? '' : 'jv-pisca'}" style="animation-delay:-${(i % 7) * 0.4}s">${C(n(i, 0, w).toFixed(0), n(i + 200, 0, h0 * 0.9).toFixed(0), (1 + n(i + 50, 0, 2)).toFixed(1), '#fff', `opacity="${n(i + 9, 0.4, 1).toFixed(2)}"`)}</g>`)}
    <g transform="translate(${w < 500 ? w - 52 : w * 0.83} ${w < 500 ? 122 : 128}) scale(${w < 500 ? 0.5 : 0.84})">${C(0, 0, 74, 'url(#pl)')}${L('M-66-28Q0 0 70-24M-73 10Q0 40 73 12', 10, '#E77447')}${P('M0-74a74 74 0 0 1 0 148 60 74 0 0 0 0-148z', '#A8407A', 'opacity=".28"')}<g transform="rotate(-18)">${L('M-70-12C-150 26-96 52 0 40S150-14 70-14', 13, '#FFE3A6')}${L('M-70-12C-150 26-96 52 0 40S150-14 70-14', 4, '#F2A65E')}</g></g>
    ${C(w * 0.13, 200, 24, '#D9C8FF')}${C(w * 0.13 - 7, 193, 5, '#B39DEB')}${C(w * 0.13 + 8, 206, 7, '#B39DEB')}
    ${P(`M0 ${h0}V${h0 - 50}l${w * 0.07}-34 ${w * 0.06} 30 ${w * 0.09}-52 ${w * 0.1} 60 ${w * 0.08}-24 ${w * 0.1} 36 ${w * 0.12}-50 ${w * 0.09} 38 ${w * 0.1}-44 ${w * 0.1} 36 ${w * 0.09}-22V${h0}z`, '#7B3F9C')}
    ${P(`M0 ${h0 + 20}V${h0 - 20}l${w * 0.1}-34 ${w * 0.1} 38 ${w * 0.14}-26 ${w * 0.16} 30 ${w * 0.15}-40 ${w * 0.14} 36 ${w * 0.11}-28 ${w * 0.1} 24V${h0 + 20}z`, '#6B3591')}
    ${R(0, h0, w, h - h0, 0, 'url(#chaoP)')}${E(w * 0.5, h0 + 10, w * 0.62, 26, '#8F4C9F', 'opacity=".6"')}${[
      [0.05, 70, 40],
      [0.93, 120, 54],
      [0.1, 230, 60],
      [0.88, 260, 44],
    ]
      .map(
        ([x, y, r]) =>
          E(w * x, h0 + y, r, r * 0.36, '#2F1750', 'opacity=".55"') +
          E(w * x, h0 + y + 4, r * 0.8, r * 0.24, '#4C2A75'),
      )
      .join('')}
    ${[
      [0.035, 30, 0.9, '#5FF0DC', '#23B5AE'],
      [0.955, 36, 1.1, '#FF9BD8', '#D3489F'],
      [0.075, 150, 1.15, '#FF9BD8', '#D3489F'],
      [0.93, 190, 1.2, '#5FF0DC', '#23B5AE'],
    ]
      .map(
        ([x, y, s, a, b]) =>
          `<g transform="translate(${w * x} ${h0 + y}) scale(${w < 500 ? s * 0.6 : s})">${C(0, -26, 46, a, 'opacity=".16"')}${P('M-24 0l-8-34 12-16 14 14 2 36z', b)}${P('M-24 0l-8-34 12-16 2 50z', a)}${P('M-6 0l-4-58 14-22 14 22-2 58z', b)}${P('M-6 0l-4-58 14-22 2 80z', a)}${P('M14 0l4-28 12-10 8 14-8 24z', b)}${P('M14 0l4-28 12-10-4 38z', a)}</g>`,
      )
      .join('')}`,
  pista: (w, h, h0) => `<defs>${degrade('ceuN', [
    [0, '#7CC4FF'],
    [1, '#E5F6FF'],
  ])}${degrade('pi', [
    [0, '#EE8A62'],
    [1, '#D9603F'],
  ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuN)')}${nuvem(w * 0.05, 60, 0.75)}${nuvem(w * 0.7, 40, 0.9, 0.9, 'jv-vai2')}
    ${(w < 500 ? [0.14, 0.86] : [0.4]).map((x) => `<g transform="translate(${w * x} ${h0 - 330})">${R(-5, 40, 10, 200, 3, '#8FA0C2')}${R(-44, 0, 88, 48, 10, '#5C6E95')}${vezes(6, (i) => C(-28 + (i % 3) * 28, 14 + Math.floor(i / 3) * 20, 8, '#FFF6CF'))}</g>`).join('')}
    ${P(`M0 ${h0 - 186}Q${w / 2} ${h0 - 236} ${w} ${h0 - 186}V${h0}H0z`, '#5B6FA8')}${P(`M0 ${h0 - 186}Q${w / 2} ${h0 - 236} ${w} ${h0 - 186}v16Q${w / 2} ${h0 - 220} 0 ${h0 - 170}z`, '#F5F9FF')}
    ${vezes(
      4,
      (l) =>
        P(
          `M0 ${h0 - 140 + l * 38}Q${w / 2} ${h0 - 186 + l * 38} ${w} ${h0 - 140 + l * 38}v22Q${w / 2} ${h0 - 164 + l * 38} 0 ${h0 - 118 + l * 38}z`,
          l % 2 ? '#6B80BB' : '#7489C4',
        ) +
        vezes(Math.round(w / 30), (i) => {
          const k = l * 97 + i,
            x = 14 + i * 30 + (l % 2) * 14,
            a = (x / w - 0.5) * 2,
            y = h0 - 163 + l * 38 + a * a * 23 + n(k, -2, 3)
          return i > 0 && n(k + 5, 0, 1) < 0.12
            ? ''
            : `<g class="${k % 3 ? '' : 'jv-torce'}" style="animation-delay:-${(k % 5) * 0.23}s">${R(x - 10, y + 7, 20, 20, 8, ['#FFCB45', '#F76B61', '#63D6B8', '#fff', '#5E95FF', '#B6A4F7'][k % 6])}${C(x, y, 9, ['#F3C9A2', '#C68A5C', '#8E5B3C', '#FFB67A', '#D9DFEE'][(k * 3) % 5])}</g>`
        }),
    )}
    ${vezes(Math.ceil(w / 62), (i) => P(`M${i * 62} ${h0 - 22}h62v22h-62z`, ['#FFCB45', '#fff', '#5E95FF', '#fff'][i % 4]))}${P(`M0 ${h0 - 24}h${w}`, 'none', `stroke="${T}" stroke-width="3" opacity=".35"`)}
    ${w < 700 || h < 525 ? '' : `<g transform="translate(${w * 0.47} ${h * 0.115}) scale(${Math.min(w / 1013, h / 720)})">${R(0, 0, 16, 300, 5, '#E3EAF7')}${R(484, 0, 16, 300, 5, '#E3EAF7')}${R(-14, 6, 528, 74, 14, '#2F62C9')}${vezes(3, (l) => vezes(5, (i) => R(i * 18 - 4, 16 + l * 18, 18, 18, 0, (i + l) % 2 ? '#fff' : T) + R(i * 18 + 414, 16 + l * 18, 18, 18, 0, (i + l) % 2 ? '#fff' : T)))}<text x="250" y="60" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="46" letter-spacing="5" fill="#fff">CHEGADA</text></g>`}${R(0, h0, w, h - h0, 0, '#83D07F')}${P(`M0 ${h0 + 34}Q${w / 2} ${h0 + 4} ${w} ${h0 + 34}V${h}H0z`, 'url(#pi)')}${vezes(5, (i) => L(`M-10 ${h0 + 56 + i * i * 12 + i * 26}Q${w / 2} ${h0 + 24 + i * i * 12 + i * 32} ${w + 10} ${h0 + 56 + i * i * 12 + i * 26}`, 4 + i, '#FFF3EA'))}`,
  vale: (w, h, h0) => `<defs>${degrade('ceuV', [
    [0, '#FFB978'],
    [0.6, '#FFE3AE'],
    [1, '#FFF4D6'],
  ])}${degrade('chaoV', [
    [0, '#8ED081'],
    [1, '#4E9E5F'],
  ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuV)')}${C(w * 0.2, 120, 90, '#FFF1C2', 'opacity=".6"')}${C(w * 0.2, 120, 54, '#FFD15C')}${nuvem(w * 0.4, 64, 0.7, 0.75)}
    <g transform="translate(${w * 0.74} ${h0 - 300})"><g class="jv-vai">${C(0, -14, 30, '#fff', 'opacity=".75"')}${C(34, -34, 24, '#fff', 'opacity=".6"')}${C(-22, -40, 20, '#fff', 'opacity=".55"')}</g>${P('M-46 20h92l150 300h-392z', '#B9745C')}${P('M46 20l150 300H40z', '#96573F')}${P('M-46 20h92l20 42q-16 18-26-2-12 34-28 4-12 26-24 2-14 20-30-2 -8 6-14-6z', '#FF6B4E')}</g>
    ${P(`M0 ${h0 - 70}q${w * 0.2}-70 ${w * 0.42}-24t${w * 0.58}-20v140H0z`, '#A9DB98')}${P(`M0 ${h0 - 24}q${w * 0.24}-40 ${w * 0.5}-12t${w * 0.5}-14v90H0z`, '#7CC47C')}
    ${[
      [0.05, 1.15],
      [0.96, 1.35],
      [0.6, 0.7],
    ]
      .map(
        ([x, s]) =>
          `<g transform="translate(${w * x} ${h0 + 8}) scale(${s})">${P('M-9 0q10-80-4-164h20q-6 90 12 164z', '#A9713F')}<g class="jv-folha">${P('M2-160q-70-40-96 18 42-26 96-18zM2-160q-46-70 14-92-2 48-14 92zM2-160q70-52 104 8-46-20-104-8zM2-160q62-4 66 58-28-42-66-58zM2-160q-58 8-54 66 20-48 54-66z', '#2F9E6A')}</g></g>`,
      )
      .join('')}
    ${R(0, h0, w, h - h0, 0, 'url(#chaoV)')}${vezes(16, (i) => {
      const x = n(i, 0, w),
        y = h0 + n(i + 30, 26, h - h0 - 20)
      return P(
        `M${x} ${y}q-8-20-16-22 10 2 14 10 0-16 4-22 4 8 4 22 6-10 14-12-10 8-14 24z`,
        '#3F8F57',
        'opacity=".7"',
      )
    })}`,
}

/* ════════ personagens ════════ */
/** O avião que o Dedé desenhou, visto de lado. É um desenho do Pinta: ele anda, balança e voa, e a cara é a que o Dedé fez. 640 × 300. */
const aviao = (o = {}) =>
  `<defs><clipPath id="fus${o.id ?? ''}">${P('M70 118C150 90 420 82 500 90c62 8 106 38 108 68 0 30-46 50-126 54l-282 4C120 214 66 182 36 130z', '#000')}</clipPath></defs>${traco(
    `
  ${P('M306 96 258 34q-6-14 8-14h36q8 0 14 6l74 68z', '#3F78E8')}${P('M52 128 20 26Q16 10 34 10h42q14 0 20 12l50 86z', '#3F78E8')}${estrela(62, 58, 23)}
  ${o.voa ? '' : L('M500 206v40M196 212v40M226 212v40', 9, '#93A3C4') + L('M500 206v40M196 212v40M226 212v40', 2) + [500, 196, 228].map((x) => C(x, 258, 20, '#2A3C66') + C(x, 258, 7, '#DCE6F7')).join('')}
  ${P('M70 118C150 90 420 82 500 90c62 8 106 38 108 68 0 30-46 50-126 54l-282 4C120 214 66 182 36 130z', '#5E95FF', SEM)}<g clip-path="url(#fus${o.id ?? ''})">${P('M20 176q240 34 600-18v90H20z', '#F2F7FF', SEM)}${P('M20 166q240 34 600-18v12Q260 212 20 178z', '#FFCB45', SEM)}${P('M90 110Q300 84 520 96l-6 12Q300 96 96 124z', '#A8C8FF', SEM)}</g>
  ${P('M70 118C150 90 420 82 500 90c62 8 106 38 108 68 0 30-46 50-126 54l-282 4C120 214 66 182 36 130z')}
  ${vezes(6, (i) => C(182 + i * 42, 134, 14, '#E3F5FF') + L(`M${176 + i * 42} 130l6-6`, 3, '#fff'))}
  ${P('M470 100q58 2 84 34h-72q-16 0-16-14z', '#E3F5FF')}${E(500, 119, 6, 8, T, SEM)}${E(526, 121, 6, 8, T, SEM)}${C(502, 116, 2.4, '#fff', SEM)}${C(528, 118, 2.4, '#fff', SEM)}
  ${P('M528 164q24 26 50 0', o.voa ? '#fff' : 'none')}${E(514, 166, 11, 7, '#FF9AA8', SEM + ' opacity=".8"')}
  ${P('M44 134-10 112q-12-14 6-16l92 12q14 4 8 14z', '#3F78E8')}
  ${P('M232 168l-52 104q-8 18 10 18h46q14 0 24-12l122-108z', '#3F78E8')}${P('M246 178l-44 92h34q8 0 14-6l84-86z', '#6EA2FF', SEM)}
  ${P('M206 224h86q24 4 24 24t-24 24h-86q-14-4-14-24t14-24z', '#FF9150')}${E(298, 248, 13, 21, '#FFCB45')}${E(299, 248, 6, 12, T, SEM)}`,
    5,
  )}`
/** O robô. cara: normal, tonto, festa. 130 × 160, em pé no 65,156. */
const robo = (cara = 'normal') =>
  traco(
    `${E(65, 156, 46, 8, '#000', SEM + ' opacity=".22"')}
  ${membro('M50 128v18M80 128v18', 12, '#93A8D8')}${P('M34 154q0-12 14-12h10q6 0 6 12zM66 154q0-12 6-12h10q14 0 14 12z', '#FF9150')}
  ${cara === 'festa' ? membro('M32 102Q-14 92-12 40M98 102q46-10 44-62', 10, '#93A8D8') + C(-12, 32, 10, '#FF9150') + C(142, 32, 10, '#FF9150') : cara === 'tonto' ? membro('M32 104Q10 104 4 88M98 104q20 4 30-8', 10, '#93A8D8') + C(3, 84, 10, '#FF9150') + C(129, 92, 10, '#FF9150') : membro('M32 102Q12 110 12 126M98 102q20 8 20 24', 10, '#93A8D8') + C(12, 130, 10, '#FF9150') + C(118, 130, 10, '#FF9150')}
  ${R(30, 88, 70, 46, 16, '#5E95FF')}${R(46, 98, 38, 24, 8, '#E3F0FF')}${C(56, 110, 5, cara === 'tonto' ? '#F76B61' : '#63D6B8', 'stroke-width="2.5"')}${L('M68 106h9M68 114h9', 3)}
  <g ${cara === 'tonto' ? 'transform="rotate(-9 65 80)"' : ''}>${L('M65 22V8', 5)}${C(65, 6, 8, cara === 'tonto' ? '#FFCB45' : '#F76B61')}${R(2, 42, 14, 26, 6, '#FF9150')}${R(114, 42, 14, 26, 6, '#FF9150')}${R(12, 20, 106, 70, 28, '#7FAEFF')}${P('M26 34q8-10 22-10', 'none', 'stroke="#D3E4FF" stroke-width="6"')}${R(24, 34, 82, 44, 18, T)}
  ${cara === 'tonto' ? L('M40 48l12 12M52 48 40 60M78 48l12 12M90 48 78 60', 5, '#FFE28A') + L('M54 70q5-6 10 0t10 0', 4, '#FFE28A') : cara === 'festa' ? L('M38 56q8-12 16 0M76 56q8-12 16 0', 5, '#7CF3FF') + P('M54 62h22q-2 12-11 12T54 62z', '#7CF3FF', SEM) : cara === 'calma' ? L('M37 52q8 9 16 0M77 52q8 9 16 0M56 67q9 7 18 0', 4, '#7CF3FF') : cara === 'brava' ? L('M36 45l18 8M94 45L76 53M56 71q9-8 18 0', 5, '#7CF3FF') : E(46, 54, 7, 9, '#7CF3FF', SEM) + E(84, 54, 7, 9, '#7CF3FF', SEM) + C(48, 51, 2.6, '#fff', SEM) + C(86, 51, 2.6, '#fff', SEM) + (cara === 'medo' ? C(65, 69, 5, '#7CF3FF', SEM) : L(cara === 'triste' ? 'M56 71q9-8 18 0' : cara === 'duvida' ? 'M56 70l18-4' : 'M56 67q9 7 18 0', 4, '#7CF3FF'))}</g>
  ${cara === 'tonto' ? `<g class="jv-roda" style="transform-origin:50% 50%">${estrela(18, 8, 10, '#FFCB45', 'stroke-width="2.5"')}${estrela(66, -14, 8, '#FFCB45', 'stroke-width="2.5"')}${estrela(112, 6, 11, '#FFCB45', 'stroke-width="2.5"')}</g>` : ''}`,
    4.5,
  )
const tenis = (f = '#5E95FF') =>
  `${P('M0 34V8Q0 0 9 0h13q6 0 8 6 6 12 26 14 16 3 16 14z', f)}${P('M-2 34h76v5q0 7-8 7H6q-8 0-8-7z', '#fff')}${L('M26 12l8-6M33 18l8-6', 3, '#fff')}${P('M4 14q8 2 16-2', 'none', 'stroke="#fff" stroke-width="4"')}`
/** O braço de quem abraça: passa por trás do outro, e só a mão aparece na frente. */
const braco = (d, f) => traco(membro(d, 27, f), 5.5),
  mao = (x, y, f) =>
    traco(
      C(x, y, 20, f) +
        L(`M${x + 2} ${y - 8}h-14M${x + 2} ${y + 1}h-15M${x + 2} ${y + 10}h-13`, 3.5),
      5.5,
    )
const tenisSolto = (f) => traco(tenis(f), 4.5)
/** Gente do jogo: a Nina, o pai dela e quem mais precisar. cara: brava, furiosa, calma, feliz. pose: pe, joga, senta. 300 × 440, os pés no 150,432. */
const NOVAS = new Set(['alegre', 'triste', 'medo', 'duvida', 'festa'])
const gato = (o = {}) => {
  const {
      cor = '#FF9F5A',
      som = '#E87434',
      roupa = '#2FBF9B',
      short = '#2C4A8F',
      cara = 'brava',
      pose = cara === 'festa' ? 'festa' : 'pe',
      num = '7',
      tenis: tt = '#5E95FF',
      grande,
    } = o,
    brava = cara === 'brava' || cara === 'furiosa',
    sentado = pose === 'senta',
    pe = sentado ? 392 : 396
  const sapato = (x, vira) =>
      `<g transform="translate(${x} ${pe - 12}) scale(${vira ? -0.86 : 0.86} .86)">${tenis(tt)}</g>`,
    pata = (x) => E(x, pe + 18, 26, 14, cor) + L(`M${x - 7} ${pe + 14}v9M${x + 7} ${pe + 14}v9`, 3)
  const bracos =
    pose === 'festa'
      ? ''
      : pose === 'joga'
        ? membro('M108 226Q70 238 58 276', 24, cor) + C(57, 284, 19, cor) + ''
        : sentado
          ? (o.abraca ? '' : membro('M110 232Q84 262 112 296', 24, cor) + C(118, 300, 17, cor)) +
            membro('M190 232q26 30-2 64', 24, cor) +
            C(182, 300, 17, cor)
          : membro('M108 226Q62 244 74 300', 24, cor) +
            membro('M192 226q46 18 34 74', 24, cor) +
            C(76, 308, 21, cor) +
            C(224, 308, 21, cor) +
            L('M66 304h13M66 312h12M221 304h13M222 312h12', 3.5)
  return traco(
    `${sentado ? '' : E(150, 432, 92, 13, '#000', SEM + ' opacity=".18"')}${membro(sentado ? 'M196 322q70 8 62-52-3-24-20-20' : 'M190 316q78 6 72-66-4-36-26-26', 20, cor)}
  ${membro(`M126 336V${pe}M174 336V${pe}`, 26, cor)}${pose === 'joga' ? sapato(142, 1) + pata(178) : sapato(142, 1) + sapato(158)}
  ${P('M98 292h104l8 50h-50l-10-20-10 20H90z', short)}${P('M106 206q44 22 88 0l10 96H96z', roupa)}${P('M112 214q38 18 76 0l1 12q-38 18-78 0z', '#fff', SEM + ' opacity=".35"')}${num ? `${R(124, 236, 52, 48, 8, '#fff')}<text x="150" y="274" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="40" fill="${T}" stroke="none">${num}</text>` : L('M150 226v60', 3) + C(143, 246, 2.5, T) + C(143, 264, 2.5, T)}
  ${bracos}
  <g ${pose === 'joga' ? 'transform="rotate(5 150 200)"' : sentado && !grande ? 'transform="rotate(-6 150 206)"' : ''}>${P('M60 126 50 38q-1-14 12-7l50 30q38-12 76 0l50-30q13-7 12 7l-10 88q4 84-90 84t-90-84z', cor)}${P('M66 54l5 40 28-24zM234 54l-5 40-28-24z', '#FFC2B0', 'stroke-width="3"')}
  ${L('M150 62v26M128 66l5 20M172 66l-5 20', 9, som)}${L('M64 142l22 4M66 164l20-2M236 142l-22 4M234 164l-20-2', 8, som)}
  ${E(150, 170, 52, 32, '#FFEBDA', SEM)}${
    NOVAS.has(cara)
      ? feicao(cara, { nariz: P('M140 150h20l-10 11z', T) })
      : `${cara === 'furiosa' ? E(92, 168, 17, 11, '#FF5B4F', SEM + ' opacity=".55"') + E(208, 168, 17, 11, '#FF5B4F', SEM + ' opacity=".55"') : E(92, 170, 15, 10, '#FF8F86', SEM + ' opacity=".5"') + E(208, 170, 15, 10, '#FF8F86', SEM + ' opacity=".5"')}
  ${cara === 'calma' ? L('M94 134q14 13 28 0M178 134q14 13 28 0', 6) : E(108, 132, 13, 17, T, SEM) + E(192, 132, 13, 17, T, SEM) + C(113, 125, 5, '#fff', SEM) + C(197, 125, 5, '#fff', SEM)}
  ${brava ? P('M88 112l38 16v-12L88 98zM212 112l-38 16v-12l38-14z', cor, SEM) + L('M88 108l36 15M212 108l-36 15', 8) : ''}
  ${P('M140 152h20l-10 11z', T)}${cara === 'furiosa' ? P('M124 192q26-26 52 0-10 6-26 6t-26-6z', '#fff') + L('M137 180v15M150 177v20M163 180v15', 3) : brava ? L('M150 163v7M126 190q24-20 48 0', 5) : L('M150 163v7M124 172q13 18 26 0 13 18 26 0', 5)}`
  }
  ${L('M58 150 22 142M58 164l-38 6M242 150l36-8M242 164l38 6', 3.5)}</g>${pose === 'festa' ? membro('M108 226Q50 222 24 146', 24, cor) + membro('M192 226Q250 222 276 146', 24, cor) + C(22, 136, 21, cor) + C(278, 136, 21, cor) + L('M12 124l-4-12M22 120v-14M32 124l5-12M268 124l-5-12M278 120v-14M288 124l4-12', 4.5) : ''}${pose === 'joga' ? membro('M190 228Q262 226 284 132', 24, cor) + C(287, 122, 21, cor) + L('M276 110l-6-13M288 105v-14M300 110l7-12', 4.5) : ''}`,
    5.5,
  )
}
/** O que o personagem sente, em cima da cabeça dele: serve para qualquer personagem, até para um desenho do Pinta. */
const MARCA = {
  raiva: (s = 1) =>
    `<g transform="scale(${s})"><g class="jv-treme">${traco(P('M-58 18q-22-2-20-22t26-20q4-26 34-26 16 0 24 10 12-14 32-8t20 24q22 2 20 22t-24 20z', '#5B6484'), 5)}${L('M-46 0q12-22 26-4t-2 14-6-22 26-16 14 22-18 4 4-24 28-4 2 22-14 6 8-22 28-6', 5, '#fff')}${traco(P('M-16 26l-12 20h12l-8 20 26-28H-10l8-12zM30 26l-9 14h10l-6 15 20-21H33l6-8z', '#FFCB45'), 4)}</g></g>`,
  duvida: (s = 1) =>
    `<g transform="scale(${s})"><g class="jv-boia">${traco(C(0, 0, 36, '#fff') + C(-30, 42, 9, '#fff') + C(-44, 60, 5, '#fff'), 5)}${L('M-12-8q0-14 13-14t13 13q0 8-13 14v6M1 21v1', 8, '#4F46E5')}</g></g>`,
  triste: (s = 1) =>
    `<g transform="scale(${s})"><g class="jv-boia">${traco(P('M-50 12q-20-2-18-20t24-18q4-22 30-22 15 0 22 9 11-12 29-7t18 21q20 2 18 20t-22 17z', '#A9B8D3'), 5)}${traco([-34, 0, 34].map((x, i) => P(`M${x} ${24 + (i % 2) * 10}q9 12 9 19a9 9 0 0 1-18 0q0-7 9-19z`, '#8FD6FF')).join(''), 4)}</g></g>`,
  medo: (s = 1) =>
    `<g transform="scale(${s})"><g class="jv-treme">${L('M-44-20q10-12 0-24t0-24M-16-28q10-12 0-24t0-24M16-28q-10-12 0-24t0-24M44-20q-10-12 0-24t0-24', 15)}${L('M-44-20q10-12 0-24t0-24M-16-28q10-12 0-24t0-24M16-28q-10-12 0-24t0-24M44-20q-10-12 0-24t0-24', 7, '#C3B3FA')}</g></g>`,
  coracao: (s = 1) =>
    `<g transform="scale(${s})"><g class="jv-pulsa">${traco(P('M0 34Q-46 4-40-18T-8-30q8 4 8 12 0-8 8-12 26-10 32 12T0 34z', '#FF6F7D'), 5)}${L('M-26-14q2-8 10-9', 5, '#fff')}</g></g>`,
}
/** A mãe dinossauro. 340 × 380, em pé no 170,372. */
const dino = () =>
  traco(
    `${E(170, 372, 120, 13, '#000', SEM + ' opacity=".18"')}${P('M250 236q60 20 82 88 6 22-14 18-50-8-96-44z', '#57C08F')}${P('M96 356v-46h52v46q0 12-12 12h-28q-12 0-12-12zM196 356v-46h52v46q0 12-12 12h-28q-12 0-12-12z', '#46AD7D')}${P('M218 172l30-26 4 40zM246 196l36-14-8 40zM262 234l36-2-20 36z', '#FF9150')}${P('M72 260q-4-90 86-104 104-8 116 92 4 84-96 84-102 0-106-72z', '#63CE9C')}${P('M96 270q4-54 62-58 60 0 62 56-4 54-62 54t-62-52z', '#E9FBE8', SEM)}${L('M104 256q54 12 110 0M102 280q56 14 112 0M118 302q40 10 78 0', 3.5, '#B9E3BF')}
  ${membro('M98 236q-30 10-40 34M226 232q26 6 40 28', 20, '#63CE9C')}
  ${P('M146 22l12-30 20 30zM182 26l26-22 6 38zM214 52l32-10-4 38z', '#FF9150')}${P('M62 100q-6-76 76-86 92-6 102 72 4 74-82 82-90 4-96-68z', '#63CE9C')}${E(120, 128, 54, 34, '#E9FBE8', SEM)}${C(98, 112, 4, T, SEM)}${C(126, 110, 4, T, SEM)}${P('M82 132q38 30 80 0-4 24-40 24t-40-24z', '#fff')}${E(94, 76, 12, 16, T, SEM)}${E(158, 74, 12, 16, T, SEM)}${C(98, 70, 5, '#fff', SEM)}${C(162, 68, 5, '#fff', SEM)}${E(186, 116, 15, 9, '#FF9AA8', SEM + ' opacity=".8"')}`,
    5.5,
  )

/* ════════ peças ════════ */
const pedra = (k = 0) =>
  traco(
    `${E(62, 104, 58, 10, '#000', SEM + ' opacity=".25"')}${k % 2 ? P('M8 100 18 52 44 18l34 8 26 30 12 44z', '#8E86C9') + P('M44 18l6 38-32-4zM50 56l28-30 26 30-22 44z', '#B4ADE6', SEM) + L('M18 52l32 4 28-30M50 56l32 44', 3) : P('M6 100l8-40 24-14 10-32 34 2 18 42 18 10 4 32z', '#9A8FD2') + P('M48 14l34 2-12 44-32-14z', '#C3BCEE', SEM) + P('M14 60l24-14 32 14-14 40H6z', '#B4ADE6', SEM) + L('M38 46l32 14 12-44M70 60l-14 40M100 58l-30 2', 3)}`,
    4.5,
  )
/** O baú. aberto: com luz e joias. 130 × 110, no chão em 65,104. */
const bau = (aberto) =>
  `${aberto ? `<g class="jv-luz" style="transform-origin:50% 100%">${vezes(7, (i) => `<path d="M65 50L${65 + Math.sin((i - 3) * 0.42 - 0.08) * 230} ${50 - Math.cos((i - 3) * 0.42 - 0.08) * 230}L${65 + Math.sin((i - 3) * 0.42 + 0.1) * 230} ${50 - Math.cos((i - 3) * 0.42 + 0.1) * 230}z" fill="#FFF3B0" opacity=".42"/>`)}</g>` : ''}${traco(`${E(65, 104, 62, 10, '#000', SEM + ' opacity=".25"')}${aberto ? P('M10 44Q6 4 34-4h62q28 8 24 48z', '#8A4B26') + P('M20 40q0-26 18-32h54q18 6 18 32z', '#5E2F16', SEM) + P('M14 54q10-26 26-18 12-18 28-4 18-14 28 4 16-4 20 18z', '#FFCB45') + P('M44 34l8-12 12 2 2 14-12 6z', '#63D6B8') + P('M78 30l10-8 10 8-10 14z', '#FF6F9D') + C(66, 46, 8, '#FFE58A', 'stroke-width="3"') : P('M10 52Q8 14 38 12h54q30 2 28 40z', '#D98544') + P('M30 14v38M100 14v38', 'none')}${R(8, 50, 114, 52, 8, '#E89A54')}${R(8, 50, 114, 13, 4, '#FFCB45')}${L('M30 63v38M100 63v38', 4)}${R(52, 52, 26, 28, 6, '#FFCB45')}${C(65, 63, 4, T, SEM)}${L('M65 64v8', 4)}`, 4.5)}`
/** A caixa de carga, aberta na frente. dentro: o que já está nela. */
const caixote = (w, h, letra, dentro = '', o = {}) =>
  traco(
    `${E(w / 2, h + 14, w * 0.52, 10, '#000', SEM + ' opacity=".2"')}${o.solto ? '' : C(44, h + 4, 15, '#2A3C66') + C(44, h + 4, 5, '#DCE6F7') + C(w - 44, h + 4, 15, '#2A3C66') + C(w - 44, h + 4, 5, '#DCE6F7')}${P(`M6 14h${w - 12}v${h - 30}H6z`, '#7A4A28')}${L(`M${w * 0.25} 18v${h - 40}M${w * 0.5} 18v${h - 40}M${w * 0.75} 18v${h - 40}`, 3, '#5E3519')}${dentro}
  ${R(0, 0, 22, h, 6, '#F0BC7C')}${R(w - 22, 0, 22, h, 6, '#F0BC7C')}${R(-6, h - 40, w + 12, 40, 8, '#F6C98D')}${L(`M14 ${h - 20}h${w * 0.18}M${w - 14} ${h - 20}h-${w * 0.18}`, 3, '#C98A4B')}${C(8, h - 28, 2.6, T, SEM)}${C(w - 8, h - 28, 2.6, T, SEM)}<g transform="translate(${w / 2} ${h - 22})">${R(-27, -27, 54, 50, 14, o.cor ?? '#4F46E5')}<text x="0" y="13" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="38" fill="#fff" stroke="none">${letra}</text></g>`,
    4.5,
  )
/** A esteira das peças. */
const esteira = (w) =>
  traco(
    `${E(w / 2, 66, w * 0.5, 9, '#000', SEM + ' opacity=".18"')}${R(0, 0, w, 52, 24, '#3B4C7E')}${R(6, 5, w - 12, 13, 7, '#6F82B8', SEM)}${vezes(Math.floor((w - 30) / 46), (i) => C(26 + i * 46, 33, 10, '#C9D5EE', 'stroke-width="3.5"'))}`,
    4.5,
  )
const ninho = (q, id = 0) =>
  traco(
    `${E(110, 100, 104, 12, '#000', SEM + ' opacity=".18"')}${vezes(q, (i) => `<g transform="translate(${110 + (i - (q - 1) / 2) * 50} 46) rotate(${(i - (q - 1) / 2) * 9})">${P('M0-46c18 0 29 30 29 50a29 29 0 0 1-58 0c0-20 11-50 29-50z', ['#FFF3D6', '#D9F0FF', '#FFE0EA'][(i + id) % 3])}${C(-9, -10, 5, '#63D6B8', SEM)}${C(9, 2, 6, '#63D6B8', SEM)}${C(-6, 14, 4, '#63D6B8', SEM)}</g>`)}${P('M4 48q106 34 212 0-6 56-106 56T4 48z', '#C98A4B')}${L('M22 64q88 28 176 0M38 82q72 20 144 0M52 58l14 34M96 66l-4 36M140 66l6 34M178 60l-14 34', 3.5, '#8A5A32')}`,
    4.5,
  )
const banco = (w) =>
  traco(
    `${E(w / 2, 104, w * 0.5, 10, '#000', SEM + ' opacity=".2"')}${R(24, 20, 14, 82, 4, '#5C6E95')}${R(w - 38, 20, 14, 82, 4, '#5C6E95')}${R(0, 0, w, 26, 10, '#F0BC7C')}${L(`M22 13h${w - 44}`, 3, '#C98A4B')}`,
    5,
  )

const props = (() => {
  const T = '#142d53',
    L = (d, w = 4, c = T, x = '') =>
      `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`
  const n = (i, a, b) => {
      const s = Math.sin(i * 127.1 + 311.7) * 43758.5453
      return a + (s - Math.floor(s)) * (b - a)
    },
    v = (q, f) => Array.from({ length: Math.max(0, Math.round(q)) }, (_, i) => f(i)).join('')
  const deg = (id, l) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${l.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const G = (x, y, s, t, an = '') =>
    `<g transform="translate(${x} ${y}) scale(${s})">${an ? `<g class="${an}">${t}</g>` : t}</g>`
  const nuvem = (x, y, s, o = 1) =>
    G(
      x,
      y,
      s,
      `<g opacity="${o}">${P('M30 74q-30 0-30-25t30-25Q38 0 70 0t44 26q42-6 42 24t-32 24z', '#fff')}${P('M30 74q-30 0-30-25 0-6 3-11 8 18 34 18h88q20 0 30-12 1 3 1 6 0 24-32 24z', '#D6EBFF')}</g>`,
      'jv-vai',
    )
  const CORES = ['#F76B61', '#FFCB45', '#63D6B8', '#5E95FF', '#B6A4F7', '#FF9150']
  const varal = (w, y, f = 24) =>
    L(`M-10 ${y}Q${w / 2} ${y + 54} ${w + 10} ${y}`, 3, '#8A5A32') +
    v(w / 52, (i) => {
      const x = 20 + i * 52,
        a = (x / w - 0.5) * 2,
        Y = y + 27 * (1 - a * a)
      return P(`M${x - 15} ${Y}h30l-15 ${f + 8}z`, CORES[i % 6])
    })
  const tufo = (q, w, h, h0, c) =>
    v(q, (i) => {
      const x = n(i, 0, w),
        y = h0 + n(i + 30, 26, h - h0 - 20)
      return P(
        `M${x} ${y}q-8-20-16-22 10 2 14 10 0-16 4-22 4 8 4 22 6-10 14-12-10 8-14 24z`,
        c,
        'opacity=".75"',
      )
    })
  const flores = (q, w, h, h0) =>
    v(q, (i) => {
      const x = n(i + 7, 10, w - 10),
        y = h0 + n(i + 61, 30, h - h0 - 14),
        c = CORES[i % 6]
      return `<g transform="translate(${x} ${y})">${L('M0 0v16', 3, '#2F8F57')}${v(5, (k) => C(Math.cos(k * 1.257) * 6, Math.sin(k * 1.257) * 6, 5, c))}${C(0, 0, 4, '#fff')}</g>`
    })
  const livros = (x, y, w, h, k) => {
    let s = '',
      X = x,
      i = 0
    while (X < x + w - 12) {
      const l = n(k + i, 12, 26),
        a = n(k + i + 50, h * 0.66, h * 0.96),
        c = [...CORES, '#2F62C9', '#D98544'][Math.floor(n(k + i + 9, 0, 8))]
      s +=
        R(X, y + h - a, Math.min(l, x + w - X), a, 3, c) +
        R(
          X + 3,
          y + h - a + 9,
          Math.max(2, Math.min(l, x + w - X) - 6),
          5,
          2,
          '#fff',
          'opacity=".6"',
        )
      X += l + 2
      i++
    }
    return s
  }
  const taboas = (w, h, h0, a, b) =>
    R(0, h0, w, h - h0, 0, a) +
    v(5, (i) => {
      const y = h0 + 10 + i * i * 14 + i * 16
      return L(`M0 ${y}h${w}`, 3, b, 'opacity=".7"')
    }) +
    v(w / 90 + 2, (i) => {
      const x = (i - 0.5) * 90 - w * 0.05,
        m = w / 2
      return L(`M${x} ${h0}L${m + (x - m) * 1.9} ${h}`, 3, b, 'opacity=".45"')
    })
  const arvore = (x, y, s, a, b) =>
    G(
      x,
      y,
      s,
      `${P('M-13 0q8-60 0-120h28q-6 60 6 120z', '#8A5A32')}${C(0, -170, 62, a)}${C(-46, -136, 44, a)}${C(48, -138, 46, a)}${C(-16, -186, 34, b)}${C(30, -158, 24, b)}`,
    )

  Object.assign(CENARIO, {
    espaco: CENARIO.planeta,
    dinos: CENARIO.vale,
    feira: (w, h, h0) => `<defs>${deg('ceuF', [
      [0, '#7CC9FF'],
      [1, '#EAF8FF'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuF)')}${nuvem(w * 0.1, 90, 0.7)}${nuvem(w * 0.72, 110, 0.6, 0.9)}${v(w / 74 + 1, (i) => R(i * 74, h0 - 190 - n(i, 0, 60), 76, 260, 0, ['#FFE3C2', '#FAD0C4', '#DCEBFF', '#E6F5DC'][i % 4]) + v(2, (k) => R(i * 74 + 14 + k * 30, h0 - 164 - n(i, 0, 40), 18, 26, 3, '#A9D3F5')))}
    ${v(Math.ceil(w / 300), (i) =>
      G(
        i * 300 - 20 + (w < 500 ? -60 : 0),
        h0 - 158,
        1,
        `${R(14, 40, 12, 130, 3, '#A9713F')}${R(254, 40, 12, 130, 3, '#A9713F')}${R(20, 92, 240, 78, 4, '#E0A868')}${R(12, 84, 256, 20, 6, '#C98A4B')}${v(
          9,
          (k) =>
            C(
              36 + k * 26,
              78 + (k % 2) * 3,
              14,
              [
                ['#F76B61', '#FF8A7A'],
                ['#FFCB45', '#FFDD80'],
                ['#63B96B', '#8AD48D'],
              ][i % 3][k % 2],
            ),
        )}${v(8, (k) => P(`M${k * 35} 0h35v42q-17 22-35 0z`, k % 2 ? '#fff' : ['#F76B61', '#5E95FF', '#2FA57C'][i % 3]))}${R(-4, -8, 288, 14, 5, '#fff')}`,
      ),
    )}
    ${varal(w, 74)}${R(0, h0, w, h - h0, 0, '#E9CFA4')}${v(60, (i) => {
      const y = h0 + 10 + Math.floor(i / 10) * ((h - h0) / 6),
        k = 0.7 + Math.floor(i / 10) * 0.16
      return E(
        ((i % 10) * w) / 9 + ((Math.floor(i / 10) % 2) * w) / 18,
        y + 14,
        w / 21,
        13 * k,
        '#DDBB88',
        'opacity=".8"',
      )
    })}`,
    fazenda: (w, h, h0) => `<defs>${deg('ceuZ', [
      [0, '#79C8FF'],
      [1, '#F0FAFF'],
    ])}${deg('chaoZ', [
      [0, '#A5DB7E'],
      [1, '#5FAE5B'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuZ)')}${C(w * 0.82, 110, 74, '#FFF3C4', 'opacity=".6"')}${C(w * 0.82, 110, 46, '#FFDD6B')}${nuvem(w * 0.46, 80, 0.8)}${nuvem(w * 0.02, 60, 0.6, 0.9)}
    ${P(`M0 ${h0 - 80}q${w * 0.2}-60 ${w * 0.44}-16t${w * 0.56}-24v150H0z`, '#BFE39A')}${v(9, (i) => L(`M${w * 0.42 + i * w * 0.07} ${h0 - 90 + Math.abs(i - 4) * -2}L${w * 0.3 + i * w * 0.1} ${h0}`, 7, '#93C46C'))}${P(`M0 ${h0 - 26}q${w * 0.26}-34 ${w * 0.5}-8t${w * 0.5}-10v70H0z`, '#93CE78')}
    ${G(w * 0.06, h0 - 196, w < 500 ? 0.8 : 1.1, `${R(150, 20, 52, 170, 6, '#DDE4EE')}${P('M150 24q26-44 52 0z', '#8FA0B8')}${L('M150 62h52M150 104h52M150 146h52', 3, '#B4C0D2')}${P('M0 190V78L70 24l70 54v112z', '#E0563F')}${P('M-10 86 70 18l80 68-10 12L70 40 0 98z', '#fff')}${R(40, 112, 60, 78, 3, '#B83E2B')}${L('M40 112l60 78M100 112l-60 78M40 112h60v78H40z', 5, '#fff')}${C(70, 78, 13, '#FFE9B0')}`)}
    ${R(0, h0, w, h - h0, 0, 'url(#chaoZ)')}${v(w / 58 + 1, (i) => R(i * 58 + 6, h0 - 40, 13, 62, 4, '#fff'))}${R(0, h0 - 28, w, 11, 4, '#fff')}${R(0, h0 - 4, w, 11, 4, '#fff')}${tufo(14, w, h, h0, '#4C9A50')}${flores(7, w, h, h0 + 30)}`,
    mar: (w, h, h0) => `<defs>${deg('ceuM', [
      [0, '#5AD0F0'],
      [0.5, '#1F8FD0'],
      [1, '#125A9E'],
    ])}${deg('chaoM', [
      [0, '#F3DCA6'],
      [1, '#D3AE6C'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuM)')}${v(6, (i) => P(`M${w * (0.06 + i * 0.17)} -10h${26 + i * 5}l${-60 + i * 26} ${h0 + 40}h-${70 + i * 8}z`, '#fff', 'opacity=".11"'))}
    ${P(`M0 ${h0 + 10}V${h0 - 70}q${w * 0.1}-60 ${w * 0.2} 0t${w * 0.22}-10 ${w * 0.2} 20 ${w * 0.2}-40 ${w * 0.2} 30V${h0 + 10}z`, '#0F5595', 'opacity=".7"')}
    ${G(w * 0.66, h0 - 118, w < 500 ? 0.7 : 1, `<g transform="rotate(-9)">${P('M0 60h230l-34 66H36z', '#7A4F33')}${P('M0 60h230l-7 14H7z', '#A9713F')}${R(98, -70, 12, 132, 3, '#7A4F33')}${P('M112-60q56 24 60 74-32-14-60-8z', '#D7E3EE', 'opacity=".85"')}${v(4, (i) => C(58 + i * 38, 92, 8, '#3B2718'))}</g>`)}
    ${v(9, (i) => {
      const x = n(i + 3, 0.04, 0.96) * w,
        y = n(i + 20, 90, h0 - 80),
        c = CORES[i % 6],
        s = n(i, 0.6, 1.1)
      return G(
        x,
        y,
        i % 2 ? s : -s,
        `<g ${i % 2 ? '' : 'transform="scale(1 -1)"'}>${P('M0 0q24-24 52 0-28 24-52 0z', c)}${P('M4 0l-18-13v26z', c)}${C(38, -3, 3, T)}</g>`,
        'jv-vai',
      )
    })}
    ${v(16, (i) => C(n(i + 70, 10, w - 10), n(i + 90, 70, h0), n(i, 4, 12), 'none', 'stroke="#fff" stroke-width="3" opacity=".55"'))}
    ${P(`M0 ${h0 + 8}q${w * 0.14}-26 ${w * 0.3}-4t${w * 0.36}-4 ${w * 0.34} 2V${h}H0z`, 'url(#chaoM)')}${[
      [0.04, 1.1, '#2FA57C'],
      [0.09, 0.8, '#54C792'],
      [0.95, 1.2, '#2FA57C'],
      [0.9, 0.85, '#54C792'],
    ]
      .map(([x, s, c]) =>
        G(
          w * x,
          h0 + 40,
          w < 500 ? s * 0.7 : s,
          L('M0 0q-22-40 0-76t0-76M20 4q22-34 2-66t4-58', 13, c),
          'jv-folha',
        ),
      )
      .join('')}${[
      [0.17, 24, '#FF8FA0'],
      [0.83, 34, '#FF9150'],
    ]
      .map(([x, y, c]) =>
        G(
          w * x,
          h0 + y,
          w < 500 ? 0.7 : 1,
          L('M0 0v-46M0-18q-26-4-26-32M0-26q24-4 24-30M-26-50v-12M24-56v-10', 14, c),
        ),
      )
      .join(
        '',
      )}${v(12, (i) => E(n(i + 11, 10, w - 10), h0 + n(i + 41, 40, h - h0 - 12), 9, 4, '#C79B56', 'opacity=".6"'))}`,
    sala: (
      w,
      h,
      h0,
    ) => `${R(0, 0, w, h, 0, '#FFF3DC')}${v(w / 60 + 1, (i) => R(i * 60, 0, 30, h0, 0, '#FFECC8'))}${R(0, h0 - 34, w, 34, 0, '#F2C98F')}${G(w * 0.27, 84, w < 500 ? 0.74 : 1, `${R(-12, -12, 444, h0 > 330 ? 214 : 190, 12, '#B9793F')}${R(0, 0, 420, h0 > 330 ? 190 : 166, 6, '#2E7D5F')}${L('M30 46h120M30 76h86M250 44h90M250 74h130', 5, '#BFE3D2')}${L('M46 142l28-40 28 40zM154 104h42v40h-42z', 5, '#FFE28A')}${C(256, 122, 22, 'none', 'stroke="#FFB3C0" stroke-width="5"')}${L('M312 124h26M325 111v26M352 114h26M352 130h26', 5, '#fff')}${R(296, h0 > 330 ? 190 : 166, 90, 10, 3, '#E0A868')}`)}
    ${G(w < 500 ? -60 : w * 0.04, 96, 1, `${R(0, 0, 150, 140, 10, '#fff')}${R(11, 11, 128, 118, 5, '#9FDBFF')}${C(104, 42, 18, '#FFDD6B')}${P('M11 100q40-36 78-8t50-6v43H11z', '#8FD18C')}${L('M75 11v118M11 70h128', 8, '#fff')}`)}${G(w < 500 ? w - 34 : w * 0.86, 104, 1, `${C(38, 38, 40, '#fff')}${C(38, 38, 34, 'none', 'stroke="#5E95FF" stroke-width="8"')}${L('M38 38V18M38 38l14 9', 6)}`)}
    ${G(w < 500 ? w - 60 : w * 0.8, h0 - 138, 1, `${R(0, 60, 170, 14, 4, '#C98A4B')}${livros(8, 0, 92, 60, 40)}${C(132, 32, 24, '#6BC5F5')}${P('M118 22q12-10 24 2-4 16-18 12zM132 44q14-4 16 4-8 8-16-4z', '#7BC67A')}${L('M118 58h28', 6, '#D98544')}`)}${varal(w, 44, 16)}${taboas(w, h, h0, '#E3B27A', '#C58F55')}`,
    floresta: (w, h, h0) => `<defs>${deg('ceuT', [
      [0, '#A7E3C4'],
      [1, '#F1FBD9'],
    ])}${deg('chaoT', [
      [0, '#6DBB6A'],
      [1, '#2F7F4F'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuT)')}${v(w / 80 + 1, (i) => R(i * 80 + n(i, 0, 30), 0, 22, h0 + 20, 0, '#8FCBA4'))}${v(w / 90 + 2, (i) => C(i * 90 - 10, n(i, 10, 60), 76, '#7FC79A'))}
    ${v(4, (i) => P(`M${w * (0.18 + i * 0.2)} -10h34l-90 ${h0 + 40}h-60z`, '#FFFBD0', 'opacity=".28"'))}${v(w / 150 + 1, (i) => arvore(i * 160 + n(i + 4, -10, 40), h0 + 10, n(i, 0.95, 1.25), '#4FAE72', '#74C98B'))}
    ${R(0, h0, w, h - h0, 0, 'url(#chaoT)')}${E(w / 2, h0 + 4, w * 0.6, 20, '#8AD07E')}${[
      [0, 1.5],
      [1, 1.6],
    ]
      .map(([x, s]) =>
        G(
          w * x,
          h0 + 60,
          w < 500 ? s * 0.55 : s,
          `${P('M-34 0q14-90-6-250h76q-14 130 8 250z', '#7A4F33')}${L('M-10-20q6-70-4-190M14-30q-2-60 4-150', 6, '#5E3A24')}${C(-10, -270, 90, '#2F8F57')}${C(56, -240, 60, '#3AA466')}${C(-70, -236, 60, '#3AA466')}`,
        ),
      )
      .join('')}
    ${[
      [0.13, 60, 1],
      [0.95, 156, 1.1],
      [0.2, 120, 0.7],
    ]
      .map(([x, y, s]) =>
        G(
          w * x,
          h0 + y,
          s,
          `${P('M-9 0q4-20-2-34h22q-6 16-2 34z', '#FFF0DA')}${P('M-34-30Q-28-70 2-70t36 40q-36 12-72 0z', '#F2574A')}${C(-10, -50, 6, '#fff')}${C(12, -54, 7, '#fff')}${C(22, -38, 5, '#fff')}`,
        ),
      )
      .join('')}${tufo(18, w, h, h0, '#1F6B43')}`,
    quintal: (w, h, h0) => `<defs>${deg('ceuQ', [
      [0, '#86D0FF'],
      [1, '#EFFAFF'],
    ])}${deg('chaoQ', [
      [0, '#A2DE86'],
      [1, '#58AE5E'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuQ)')}${nuvem(w * 0.4, 70, 0.8)}${nuvem(w * 0.78, 118, 0.6, 0.9)}${C(w * 0.62, 92, 44, '#FFDD6B')}
    ${v(w / 36 + 1, (i) => P(`M${i * 36 + 3} ${h0 + 12}v-104l15-18 15 18v104z`, i % 2 ? '#F6DDB0' : '#EFD09B'))}${R(0, h0 - 76, w, 13, 0, '#D9AF6A')}${R(0, h0 - 24, w, 13, 0, '#D9AF6A')}
    ${G(w < 500 ? -130 : 0, h0 - 262, 1, `${R(0, 74, 236, 200, 0, '#FFD9B8')}${R(0, 214, 236, 60, 0, '#F4BD92')}${P('M-10 96 110 0l126 96z', '#FFD9B8')}${C(110, 58, 15, '#fff')}${C(110, 58, 9, '#A5DCFF')}${P('M-30 84 110-26l150 110-12 18L110 8-18 102z', '#E06A52')}${R(150, 146, 60, 128, 6, '#7A5BD0')}${C(198, 214, 5, '#FFCB45')}${R(28, 118, 84, 74, 6, '#fff')}${R(36, 126, 68, 58, 3, '#A5DCFF')}${L('M70 126v58M36 155h68', 6, '#fff')}${R(22, 190, 96, 14, 4, '#C98A4B')}${v(4, (i) => C(36 + i * 22, 186, 10, CORES[i]))}`)}
    ${G(w * 0.9, h0 + 20, w < 500 ? 0.8 : 1.25, `${L('M-58-150v96M-24-150v96', 4, '#8A5A32')}${R(-68, -56, 54, 10, 4, '#D98544')}`, 'jv-roda')}${arvore(w * 0.93, h0 + 20, w < 500 ? 0.9 : 1.45, '#54B56C', '#7ACB84')}${R(0, h0, w, h - h0, 0, 'url(#chaoQ)')}${tufo(13, w, h, h0, '#418F4A')}${flores(12, w, h, h0)}`,
    quarto: (
      w,
      h,
      h0,
    ) => `${R(0, 0, w, h, 0, '#E3DBFF')}${v(70, (i) => estrela(n(i, 0, w), n(i + 80, 60, h0 - 30), n(i + 5, 3, 7), '#fff', 'opacity=".5"'))}${L(`M-10 66Q${w * 0.25} 120 ${w * 0.5} 70T${w + 10} 66`, 3, '#8B7BC0')}${v(
      w / 46,
      (i) => {
        const x = 18 + i * 46
        return `<g class="${i % 3 ? '' : 'jv-pisca'}">${C(x, 82 + Math.sin((x / w) * 12.56) * 17, 9, CORES[i % 6])}</g>`
      },
    )}
    ${G(w * (w < 500 ? 0.5 : 0.38), 126, w < 500 ? 0.8 : 1.1, `${R(-70, 0, 140, 122, 60, '#fff')}${R(-58, 12, 116, 98, 48, '#2B3B86')}${C(18, 44, 20, '#FFE8A3')}${C(28, 38, 16, '#2B3B86')}${estrela(-26, 40, 6, '#fff')}${estrela(-4, 78, 5, '#fff')}${L('M0 12v98', 6, '#fff')}`)}
    ${G(w < 500 ? -150 : -20, h0 - 118, 1, `${R(0, -30, 22, 170, 8, '#C98A4B')}${R(14, 34, 250, 66, 12, '#5E95FF')}${R(14, 74, 250, 40, 8, '#4377DD')}${R(26, 6, 82, 46, 18, '#fff')}${R(256, 10, 20, 130, 8, '#C98A4B')}${v(5, (i) => estrela(130 + i * 26, 62 + (i % 2) * 22, 8, '#FFCB45'))}`)}
    ${G(w < 500 ? w - 90 : w * 0.76, h0 - 200, 1, `${R(0, 0, 190, 212, 8, '#F6C98D')}${R(10, 12, 170, 88, 4, '#E0A868')}${R(10, 110, 170, 92, 4, '#E0A868')}${livros(16, 34, 84, 66, 90)}${C(142, 76, 22, '#F76B61')}${P('M124 64q18 12 36 0', 'none', 'stroke="#fff" stroke-width="5"')}${R(26, 160, 38, 38, 5, '#63D6B8')}${R(66, 160, 38, 38, 5, '#FFCB45')}${P('M46 160l20-34 20 34z', '#5E95FF')}${G(142, 198, 0.5, P('M-30 0v-46q0-30 30-30t30 30V0z', '#B6A4F7') + C(-10, -44, 5, T) + C(10, -44, 5, T))}`)}
    ${taboas(w, h, h0, '#EFC591', '#D09F63')}${E(w / 2, h0 + (h - h0) * 0.56, w * 0.46, (h - h0) * 0.36, '#B6A4F7')}${E(w / 2, h0 + (h - h0) * 0.56, w * 0.4, (h - h0) * 0.3, 'none', 'stroke="#fff" stroke-width="7" stroke-dasharray="3 22" stroke-linecap="round"')}`,
    campo: (w, h, h0) =>
      `${CENARIO.pista(w, h, h0).replace(/<g transform="translate\([\d.]+ [\d.-]+\)"><rect x="0" y="0" width="16" height="300"[\s\S]*?CHEGADA<\/text><\/g>/, '')}${R(0, h0, w, h - h0, 0, '#7CCB78')}${v(6, (i) => (i % 2 ? '' : P(`M0 ${h0 + i * i * 9 + i * 20}h${w}v${20 + i * 18}H0z`, '#8FDA88')))}${G(w / 2, h0 - 104, w < 500 ? 0.8 : 1.15, `${P('M-150 124V0h300v124', 'none', 'stroke="#fff" stroke-width="13" stroke-linejoin="round"')}${v(14, (i) => L(`M${-140 + i * 21.5} 6v112`, 2, '#fff'))}${v(6, (i) => L(`M-144 ${20 + i * 19}h288`, 2, '#fff'))}`)}${P(`M${w * 0.16} ${h0 + 18}h${w * 0.68}l${w * 0.1} ${(h - h0) * 0.3}H${w * 0.06}z`, 'none', 'stroke="#fff" stroke-width="7"')}${E(w / 2, h, w * 0.3, (h - h0) * 0.3, 'none', 'stroke="#fff" stroke-width="8"')}`,
    colina: (w, h, h0) => `<defs>${deg('ceuC', [
      [0, '#74C5FF'],
      [1, '#F4FCFF'],
    ])}${deg('chaoC', [
      [0, '#B4E38A'],
      [1, '#63B45F'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuC)')}${CORES.map((c, i) => `<path d="M${w * 0.06 + i * 13} ${h0}A${w * 0.42 - i * 13} ${w * 0.3 - i * 13} 0 0 1 ${w * 0.9 - i * 13} ${h0}" fill="none" stroke="${['#F76B61', '#FF9F5A', '#FFD95E', '#7FD18A', '#6FB4FF', '#B49CF5'][i]}" stroke-width="13" opacity=".5"/>`).join('')}${nuvem(w * 0.02, 150, 0.9)}${nuvem(w * 0.76, 100, 0.8)}
    ${G(w * 0.7, 90, w < 500 ? 0.8 : 1.15, `${P('M0 0q44 0 44 42 0 24-26 48h-36q-26-24-26-48Q-44 0 0 0z', '#F76B61')}${P('M0 0q18 16 18 44T8 90h-16q-10-18-10-46T0 0z', '#FFCB45')}${L('M-14 92l3 16M14 92l-3 16', 3)}${R(-14, 106, 28, 20, 4, '#C98A4B')}`, 'jv-voa')}
    ${P(`M0 ${h0 - 70}q${w * 0.18}-80 ${w * 0.4}-20t${w * 0.6}-30v150H0z`, '#C7EAA0')}${P(`M0 ${h0 - 20}q${w * 0.3}-56 ${w * 0.56}-10t${w * 0.44}-14v70H0z`, '#A6DB88')}
    ${G(w * 0.17, h0 - 60, w < 500 ? 0.8 : 1.1, `${P('M-24 40l10-104h28l10 104z', '#F7F2E6')}${P('M-18-64 0-90l18 26z', '#E0563F')}${R(-8, 8, 16, 32, 6, '#8A5A32')}<g class="jv-roda">${[0, 90, 180, 270].map((a) => `<g transform="translate(0 -58) rotate(${a + 20})">${P('M-4 0h8l8-66h-22z', '#fff')}${L('M0 0v-64', 4, '#8A5A32')}</g>`).join('')}</g>${C(0, -58, 7, '#8A5A32')}`)}${R(0, h0, w, h - h0, 0, 'url(#chaoC)')}${P(`M${w * 0.46} ${h0}q${w * 0.16} ${(h - h0) * 0.3}-${w * 0.1} ${(h - h0) * 0.55}T${w * 0.3} ${h}h${w * 0.3}q-${w * 0.02}-${(h - h0) * 0.25} ${w * 0.1}-${(h - h0) * 0.5}T${w * 0.5} ${h0}z`, '#F3DCA6', 'opacity=".8"')}${flores(20, w, h, h0)}${tufo(10, w, h, h0, '#4C9A50')}`,
    teatro: (w, h, h0) => `<defs>${deg('ceuE', [
      [0, '#2A2A72'],
      [1, '#6A4FB5'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuE)')}${v(26, (i) => estrela(n(i, w * 0.12, w * 0.88), n(i + 30, 90, h0 - 60), n(i + 8, 4, 10), '#FFE28A', 'opacity=".85"'))}${C(w * 0.7, 160, 44, '#FFE8A3')}${C(w * 0.7 + 20, 146, 38, '#46409A')}${P(`M${w * 0.1} ${h0}l${w * 0.12}-90 ${w * 0.1} 60 ${w * 0.14}-110 ${w * 0.16} 120 ${w * 0.1}-60 ${w * 0.18} 80z`, '#4A3A94')}
    ${[0.3, 0.5, 0.72].map((x, i) => P(`M${w * x} 40l-${90 + i * 10} ${h - 40}h${200 + i * 20}z`, '#FFF6C4', 'opacity=".13"')).join('')}${taboas(w, h, h0, '#C98A4B', '#9E6530')}${E(w / 2, h0 + (h - h0) * 0.5, w * 0.36, (h - h0) * 0.3, '#FFF3C0', 'opacity=".28"')}
    ${[0, 1].map((d) => `<g ${d ? `transform="translate(${w} 0) scale(-1 1)"` : ''}>${P(`M0 0h${w * 0.17}q-${w * 0.02} ${h * 0.4}-${w * 0.08} ${h * 0.62}T${w * 0.05} ${h}H0z`, '#C93A4B')}${v(3, (i) => L(`M${w * (0.03 + i * 0.045)} 60Q${w * (0.03 + i * 0.035)} ${h * 0.5} ${w * (0.015 + i * 0.012)} ${h}`, 9, '#9E2436', 'opacity=".7"'))}${R(-4, h * 0.56, w * 0.12, 16, 8, '#FFCB45')}</g>`).join('')}${v(w / 92 + 1, (i) => P(`M${i * 92 - 8} 0h92v44q-46 56-92 0z`, i % 2 ? '#D94A5B' : '#C93A4B') + L(`M${i * 92 - 6} 47q45 52 88 0`, 6, '#FFCB45'))}`,
    atelier: (
      w,
      h,
      h0,
    ) => `${R(0, 0, w, h, 0, '#EAF4FF')}${v(5, (i) => G(n(i, 0.06, 0.94) * w, n(i + 9, 110, h0 - 70), n(i + 2, 0.7, 1.3), P('M0 0q-34-10-26-34t34-18q10-28 34-14t8 34q24 8 8 26t-26 6q-6 24-22 18t-10-18z', CORES[i], 'opacity=".5"')))}${G(w * 0.03 + (w < 500 ? -50 : 0), 128, 1, `${R(0, 66, 260, 14, 4, '#C98A4B')}${v(6, (i) => R(12 + i * 41, 24, 32, 42, 5, '#fff') + R(12 + i * 41, 38, 32, 28, 4, CORES[i]) + P(`M${14 + i * 41} 38q8 14 14 2t14 0`, 'none', `stroke="${CORES[i]}" stroke-width="7"`))}`)}
    ${G(w < 500 ? w * 0.5 : w * 0.44, 108, w < 500 ? 0.8 : 1, `${v(3, (i) => R(i * 82 - 80, (i % 2) * 14, 68, 84, 4, '#fff') + R(i * 82 - 73, (i % 2) * 14 + 7, 54, 70, 2, ['#BFE6FF', '#FFE3A6', '#E5DBFF'][i]) + (i === 0 ? P('M-73 60q24-28 54-6v23h-54z', '#7FCB78') + C(-32, 26, 8, '#FF9150') : i === 1 ? C(36, 56, 17, '#F76B61') + L('M36 40v-9', 4, '#2F8F57') : P('M96 62l16-30 26 34z', '#7A5BD0')))}`)}
    ${G(w < 500 ? w - 70 : w * 0.84, h0 - 196, w < 500 ? 0.8 : 1.1, `${L('M-10-14L-62 220M10-14l52 234M0-14v210', 11, '#B9793F')}${R(-74, 6, 148, 116, 4, '#fff')}${P('M-74 122V84q34-34 70-8t78-20v66z', '#8AD48D')}${C(36, 40, 15, '#FFCB45')}${P('M-46 60q16-28 32 0zM-30 74l26-40 26 40z', '#5E95FF')}${R(-84, 120, 168, 13, 4, '#D98544')}`)}${taboas(w, h, h0, '#EBCB9E', '#CFA468')}${v(22, (i) => E(n(i + 14, 0, w), h0 + n(i + 31, 20, h - h0 - 10), n(i, 7, 18), n(i, 3, 8), CORES[i % 6], 'opacity=".75"'))}`,
    oficina: (
      w,
      h,
      h0,
    ) => `${R(0, 0, w, h, 0, '#D9E4F2')}${R(w * 0.05, 84, w * 0.9, h0 - 150, 14, '#F2C98F')}${v(w / 24, (i) => v((h0 - 176) / 24, (k) => (w * 0.05 + 22 + i * 24 > w * 0.93 ? '' : C(w * 0.05 + 22 + i * 24, 104 + k * 24, 3, '#CFA063'))))}
    ${G(w * 0.13, 112, w < 500 ? 0.8 : 1.1, `<g transform="rotate(14)">${R(-7, 24, 14, 92, 6, '#D9483B')}${P('M-22 0q0-22 16-26v20h12v-20q16 4 16 26-4 24-22 26T-22 0z', '#8FA0B8')}</g>`)}${G(w * 0.24, 108, w < 500 ? 0.8 : 1.1, `${R(-6, 30, 12, 84, 5, '#C98A4B')}${R(-32, 0, 64, 32, 6, '#5C6E95')}`)}${G(w * 0.33, 108, w < 500 ? 0.8 : 1.1, `${R(-9, 0, 18, 46, 8, '#FFCB45')}${R(-4, 46, 8, 62, 2, '#8FA0B8')}`)}
    ${[
      [0.56, 160, 52, '#5E95FF'],
      [0.7, 128, 34, '#FF9150'],
      [0.67, 206, 28, '#63D6B8'],
    ]
      .map(([x, y, r, c]) =>
        G(
          w * x,
          y,
          w < 500 ? 0.75 : 1,
          v(
            9,
            (i) =>
              `<g transform="rotate(${i * 40})">${R(-r * 0.16, -r * 1.24, r * 0.32, r * 0.5, 3, c)}</g>`,
          ) +
            C(0, 0, r, c) +
            C(0, 0, r * 0.4, '#F2C98F'),
          'jv-roda',
        ),
      )
      .join(
        '',
      )}${G(w * 0.84, 100, w < 500 ? 0.7 : 1, `${R(-50, 0, 120, 100, 10, '#2A3C66')}${R(-40, 10, 100, 62, 6, '#7CF3FF')}${L('M-30 48l18-20 18 14 22-26 20 24', 5, '#2A3C66')}${C(-28, 86, 6, '#F76B61')}${C(-8, 86, 6, '#FFCB45')}${C(12, 86, 6, '#63D6B8')}`)}
    ${R(0, h0 - 62, w, 22, 0, '#A9713F')}${R(0, h0 - 40, w, 44, 0, '#8A5A32')}${v(w / 200 + 1, (i) => R(i * 200 + 30, h0 - 32, 130, 28, 5, '#A9713F') + R(i * 200 + 82, h0 - 22, 26, 7, 3, '#FFCB45'))}${R(0, h0, w, h - h0, 0, '#A3B1C9')}${v(5, (i) => L(`M0 ${h0 + 30 + i * i * 14 + i * 20}h${w}`, 3, '#8C9BB7', 'opacity=".7"'))}${v(w / 44 + 2, (i) => P(`M${i * 44 - 20} ${h0 + 18}l18-18h22l-18 18z`, i % 2 ? '#FFCB45' : T))}`,
    cinema: (w, h, h0) => `<defs>${deg('ceuI', [
      [0, '#1B1B4B'],
      [1, '#37307A'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuI)')}${G(w / 2, 92, 1, `${R(-w * 0.36, -8, w * 0.72, h0 - 98, 10, '#0F1034')}${R(-w * 0.345, 6, w * 0.69, h0 - 126, 6, '#EAF6FF')}${P(`M${-w * 0.345} ${h0 - 128}v-60q${w * 0.16}-46 ${w * 0.32}-10t${w * 0.37}-14v84z`, '#9BD6A2')}${C(w * 0.2, 60, 28, '#FFD95E')}${P(`M${-w * 0.1} ${h0 - 128}l${w * 0.09}-96 ${w * 0.1} 96z`, '#8E9BD6')}`)}${[0.3, 0.7].map((x) => P(`M${w * x} ${h}L${w * 0.16} 100h${w * 0.68}z`, '#FFFDE0', 'opacity=".07"')).join('')}
    ${[0, 1].map((d) => `<g ${d ? `transform="translate(${w} 0) scale(-1 1)"` : ''}>${v(3, (i) => P(`M${i * w * 0.036} 0h${w * 0.036}v${h0 + 10}q-${w * 0.018} 16-${w * 0.036} 0z`, i % 2 ? '#A82C48' : '#C93A56'))}${C(w * 0.13, h0 - 20, 8, '#FFCB45')}</g>`).join('')}${R(0, h0, w, h - h0, 0, '#4A2A5E')}${P(`M${w * 0.4} ${h0}h${w * 0.2}l${w * 0.14} ${h - h0}H${w * 0.26}z`, '#8E2F52')}${v(6, (i) => C(w * 0.4 - i * w * 0.028, h0 + 12 + (i * (h - h0)) / 6, 5, '#FFE28A') + C(w * 0.6 + i * w * 0.028, h0 + 12 + (i * (h - h0)) / 6, 5, '#FFE28A'))}${[
      [0.02, 60],
      [0.13, 60],
      [0.8, 60],
      [0.91, 60],
    ]
      .map(([x, y]) =>
        G(
          w * x,
          h0 + y - 30,
          w < 500 ? 0.5 : 1,
          R(0, 0, 84, 90, 20, '#E0526B') +
            R(-8, 46, 100, 40, 14, '#B93650') +
            R(12, 12, 60, 34, 12, '#F0788C'),
        ),
      )
      .join('')}`,
    biblioteca: (
      w,
      h,
      h0,
    ) => `${R(0, 0, w, h, 0, '#F7E3C3')}${v(w / 250 + 2, (i) => G(w / 2 + (i % 2 ? 84 + (i - 1) * 131 : -324 - i * 131), 0, 1, `${R(0, 70, 240, h0 - 66, 6, '#A9713F')}${v(Math.floor((h0 - 84) / 84), (k) => R(12, 84 + k * 84, 216, 74, 3, '#7A4F33') + livros(16, 86 + k * 84, 208, 70, i * 17 + k * 31))}`))}
    ${G(w / 2, 74, 1, `${R(-66, 0, 132, h0 - 104, 66, '#A9713F')}${R(-54, 12, 108, h0 - 128, 54, '#A5DCFF')}${C(20, 60, 18, '#FFE28A')}${P(`M-54 ${h0 - 150}q30-34 58-10t50-8v52H-54z`, '#8FD18C')}${L(`M0 12v${h0 - 130}M-54 100h108`, 7, '#A9713F')}`)}
    ${G(w * 0.8, 90, 1, L(`M0 0l-34 ${h0 - 84}M44 0l34 ${h0 - 84}`, 9, '#E0A868') + v(7, (i) => L(`M${-4 - i * 5} ${26 + (i * (h0 - 110)) / 7}h${52 + i * 10}`, 8, '#E0A868')))}${taboas(w, h, h0, '#C98A4B', '#A66C34')}${E(w / 2, h0 + (h - h0) * 0.55, w * 0.44, (h - h0) * 0.34, '#C0465A')}${E(w / 2, h0 + (h - h0) * 0.55, w * 0.38, (h - h0) * 0.27, 'none', 'stroke="#FFCB45" stroke-width="6"')}`,
  })

  /* ── o que cada cenário usa ── */
  const caixa =
    (c, l, b) =>
    (w, h, letra, dentro = '', o = {}) =>
      traco(
        `${E(w / 2, h + 8, w * 0.52, 10, '#000', 'stroke="none" opacity=".2"')}${P(`M8 12h${w - 16}v${h - 30}H8z`, b)}${dentro}${c === 'cesto' ? P(`M-8 ${h * 0.46}h${w + 16}l-16 ${h * 0.54}q-2 6-10 6H18q-8 0-10-6z`, l) + v(Math.floor(w / 26), (i) => L(`M${12 + i * 26} ${h * 0.5}l${(w / 2 - i * 26) * 0.05} ${h * 0.46}`, 3, b)) + L(`M2 ${h * 0.68}h${w - 4}M6 ${h * 0.86}h${w - 12}`, 3, b) + R(-14, h * 0.4, w + 28, 18, 9, l) : c === 'metal' ? R(-4, h * 0.5, w + 8, h * 0.52, 14, l) + L(`M18 ${h * 0.62}h${w * 0.2}M${w - 18} ${h * 0.62}h-${w * 0.2}`, 5, '#fff') + v(3, (i) => C(26 + i * 20, h * 0.84, 6, ['#F76B61', '#FFCB45', '#63D6B8'][i], 'stroke-width="3"')) + R(0, 4, 14, h * 0.5, 6, l) + R(w - 14, 4, 14, h * 0.5, 6, l) : P(`M0 ${h * 0.44}h${w}l-6 ${h * 0.58}H6z`, l) + P(`M0 ${h * 0.44}l-24 26 16 8 22-20zM${w} ${h * 0.44}l24 26-16 8-22-20z`, l) + L(`M${w * 0.16} ${h * 0.9}h${w * 0.14}`, 4, b)}<g transform="translate(${w / 2} ${h - 22})">${R(-27, -27, 54, 50, 14, o.cor ?? '#4F46E5')}<text x="0" y="13" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="38" fill="#fff" stroke="none">${letra}</text></g>`,
        4.5,
      )
  const CAIXA = {
    carga: caixote,
    cesto: caixa('cesto', '#E8B36A', '#A66C34'),
    metal: caixa('metal', '#8FB4F5', '#3A4C82'),
    papelao: caixa('papelao', '#E3B27A', '#A9713F'),
  }
  const LUGAR = {
    aeroporto: ['Aeroporto', 'carga', 'cone', '#E8EDF7', '#93A3C4', 326],
    espaco: ['Espaço', 'metal', 'pedra', '#FBD9B0', '#B0653F', 262, 1],
    pista: ['Pista de corrida', 'papelao', 'cone', '#FFE3D2', '#C2573A', 372],
    dinos: ['Vale dos dinossauros', 'cesto', 'pedra', '#F6E3AE', '#B98A4A', 372],
    feira: ['Feira', 'cesto', 'arbusto', '#FFF1D6', '#CFA468', 340],
    fazenda: ['Fazenda', 'cesto', 'feno', '#F3DCA6', '#B98A4A', 340],
    mar: ['Fundo do mar', 'metal', 'coral', '#FBE9BE', '#C79B56', 380, 1],
    sala: ['Sala de aula', 'papelao', 'livros', '#E3F0FF', '#8FB4E0', 350],
    floresta: ['Floresta', 'cesto', 'arbusto', '#E9F3C4', '#8FAE5A', 350],
    quintal: ['Quintal', 'papelao', 'arbusto', '#FFF1D6', '#C9A05C', 350],
    quarto: ['Quarto', 'papelao', 'blocos', '#FFF6E6', '#B6A4F7', 350],
    campo: ['Campo de futebol', 'papelao', 'cone', '#F2FBEA', '#5FAE5B', 330],
    colina: ['Colina', 'cesto', 'pedra', '#FFF1D6', '#C9A05C', 350],
    teatro: ['Teatro', 'papelao', 'caixasom', '#FFE9B8', '#A66C34', 350, 1],
    atelier: ['Ateliê', 'papelao', 'latas', '#fff', '#B9C8E4', 350],
    oficina: ['Oficina', 'metal', 'pneus', '#F0F5FC', '#8C9BB7', 340],
    cinema: ['Cinema', 'papelao', 'poltrona', '#FFE3EC', '#8E2F52', 340, 1],
    biblioteca: ['Biblioteca', 'papelao', 'livros', '#FFF1D6', '#A66C34', 360],
  }
  const coruja = (cara = 'normal') =>
    traco(
      `${E(120, 292, 84, 11, '#000', 'stroke="none" opacity=".2"')}${P('M84 282q-2-14 10-14t10 14zM136 282q-2-14 10-14t10 14z', '#FF9150')}${cara === 'festa' ? P('M44 170Q-14 130-6 70q40 14 66 62zM196 170q58-40 50-100-40 14-66 62z', '#8A6BD6') : ''}${P('M34 150Q30 40 120 40t86 110q4 126-86 126T34 150z', '#A98BEA')}${P('M64 196q0-52 56-52t56 52q-2 66-56 66t-56-66z', '#EDE4FF', 'stroke="none"')}${L('M88 188l10 9 10-9M114 188l10 9 10-9M140 188l10 9 10-9M100 212l10 9 10-9M126 212l10 9 10-9', 4, '#A98BEA')}
  ${P('M42 78Q24 40 40 20q24 6 46 32zM198 78q18-38 2-58-24 6-46 32z', '#8A6BD6')}${cara === 'festa' ? '' : P('M34 150q-22 40 6 92 22-16 20-70zM206 150q22 40-6 92-22-16-20-70z', '#8A6BD6')}${C(84, 108, 36, '#fff')}${C(156, 108, 36, '#fff')}
  ${cara === 'festa' ? L('M66 112q18-22 36 0M138 112q18-22 36 0', 7) : cara === 'calma' ? L('M66 110q18 22 36 0M138 110q18 22 36 0', 7) : cara === 'pensa' ? C(92, 94, 14, T, 'stroke="none"') + C(164, 94, 14, T, 'stroke="none"') + C(97, 89, 5, '#fff', 'stroke="none"') + C(169, 89, 5, '#fff', 'stroke="none"') + L('M54 74q20-14 44-6', 6) : C(86, 110, 16, T, 'stroke="none"') + C(154, 110, 16, T, 'stroke="none"') + C(92, 103, 6, '#fff', 'stroke="none"') + C(160, 103, 6, '#fff', 'stroke="none"')}${cara === 'brava' ? L('M60 72l48 20M180 72l-48 20', 8) : cara === 'triste' || cara === 'medo' ? L('M60 90l44-16M180 90l-44-16', 6) : ''}${P('M108 128h24l-12 20z', '#FFCB45')}${cara === 'pensa' ? '' : E(56, 142, 11, 7, '#FF9AA8', 'stroke="none" opacity=".8"') + E(184, 142, 11, 7, '#FF9AA8', 'stroke="none" opacity=".8"')}`,
      5.5,
    )
  /** O trem da sequência. */
  const loco = () =>
    traco(
      `${R(-8, 88, 176, 16, 6, '#3B4C7E')}${R(4, 34, 96, 56, 10, '#F76B61')}${R(88, 0, 74, 90, 10, '#F76B61')}${R(102, 14, 46, 34, 6, '#DDF3FF')}${R(80, -12, 90, 16, 7, '#2F62C9')}${P('M22 34V8h-8l-4-14h36l-4 14h-6v26z', '#2F62C9')}${C(16, 62, 9, '#FFCB45')}${C(30, 108, 20, '#2A3C66')}${C(30, 108, 7, '#FFCB45')}${C(78, 108, 20, '#2A3C66')}${C(78, 108, 7, '#FFCB45')}${C(134, 104, 25, '#2A3C66')}${C(134, 104, 8, '#FFCB45')}`,
      4.5,
    )
  const vagao = (t, f = '#5E95FF', vazio) =>
    traco(
      `${L('M-22 92H8', 7)}${R(0, 84, 116, 16, 6, '#3B4C7E')}${R(4, 14, 108, 74, 12, vazio ? '#ffffffb8' : f, vazio ? 'stroke-dasharray="13 12"' : '')}<text x="58" y="68" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="50" fill="${vazio ? '#4F46E5' : '#fff'}" stroke="none">${t}</text>${C(30, 108, 18, '#2A3C66')}${C(30, 108, 6, '#FFCB45')}${C(86, 108, 18, '#2A3C66')}${C(86, 108, 6, '#FFCB45')}`,
      4.5,
    )
  const moeda = (t, r, f = '#FFCB45') =>
    traco(
      `${C(0, 0, r, f)}${C(0, 0, r * 0.76, 'none', 'stroke="#C98F22" stroke-width="3.5"')}<text x="0" y="${r * 0.34}" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="${r * 0.92}" fill="${T}" stroke="none">${t}</text>`,
      4.5,
    )
  const toco = (h, t, f = '#F0BC7C') =>
    traco(
      `${P(`M6 18v${h - 18}h116V18z`, '#A9713F')}${L(`M34 34v${Math.max(8, h - 60)}M92 40v${Math.max(8, h - 70)}`, 4, '#7A4F33')}${E(64, 18, 60, 19, f)}${E(64, 18, 38, 11, 'none', 'stroke="#C98A4B" stroke-width="3.5"')}${t ? '' : ''}`,
      4.5,
    )
  const peixe = (x, y, s, c) =>
    em(
      x,
      y,
      s,
      traco(
        `${P('M46 0Q16-46-22 0 16 46 46 0z', c)}${P('M-18 0l-24-18v36z', c)}${C(24, -5, 4.5, T, 'stroke="none"')}${L('M2-8q8 8 0 16', 3)}`,
        4,
      ),
    )
  const maca = (x, y, r, c = '#F76B61') =>
    `${C(x, y, r, c)}${L(`M${x} ${y - r}q1-${r * 0.5} ${r * 0.5}-${r * 0.6}`, 3.5, '#2F8F57')}${C(x - r * 0.35, y - r * 0.3, r * 0.18, '#fff', 'stroke="none"')}`
  const melancia = traco(
    `${E(70, 116, 60, 9, '#000', 'stroke="none" opacity=".2"')}${C(70, 62, 56, '#4DB36A')}${L('M70 6q-26 56 0 112M70 6q26 56 0 112M36 20q-26 42-4 84M104 20q26 42 4 84', 6, '#2B7F4B')}${C(70, 62, 56)}${L('M70 6q2-12 14-14', 5)}`,
    4.5,
  )
  const chaoS = E(62, 104, 58, 10, '#000', 'stroke="none" opacity=".25"'),
    obs = (x) => traco(chaoS + x, 4.5)
  /** O que fica no caminho. Todos têm 124 × 110 e o pé no 62,104. */
  const OBSTACULO = {
    pedra: pedra(1),
    feno: obs(
      `${R(8, 40, 108, 64, 14, '#F2C24E')}${L('M20 56q14-6 26 2M56 52q16-6 28 4M88 62q10-4 18 2M24 82q16-6 28 2M66 80q14-6 30 2M40 94h20', 3.5, '#C98F22')}${L('M36 40v64M88 40v64', 5, '#D9483B')}`,
    ),
    arbusto: obs(
      `${P('M14 102q-14-26 10-38 0-30 32-30 18-18 38 0 26 2 22 32 14 18-4 36z', '#54B56C')}${C(46, 60, 7, '#F76B61', 'stroke-width="3"')}${C(78, 52, 7, '#F76B61', 'stroke-width="3"')}${C(90, 82, 7, '#F76B61', 'stroke-width="3"')}${L('M30 84q10-8 20 0M58 82q8-8 18 0', 3.5, '#2F8F57')}`,
    ),
    coral: obs(
      `${P('M52 104V74q-26 0-26-30 0-8 9-8t9 8q0 12 10 12V26q0-10 10-10t10 10v38q12 0 12-18 0-8 9-8t9 8q0 34-32 34v24z', '#FF8FA0')}${C(63, 34, 3, '#fff', 'stroke="none"')}${C(63, 60, 3, '#fff', 'stroke="none"')}${C(35, 48, 3, '#fff', 'stroke="none"')}${C(98, 54, 3, '#fff', 'stroke="none"')}`,
    ),
    cone: obs(
      `${P('M46 20q14-10 28 0l22 70H26z', '#FF7A45')}${P('M40 46h42l6 20H34z', '#fff')}${R(12, 88, 100, 16, 7, '#FF7A45')}`,
    ),
    livros: obs(
      `${R(12, 82, 98, 22, 5, '#5E95FF')}${R(20, 60, 86, 22, 5, '#F76B61')}${R(10, 38, 90, 22, 5, '#63D6B8')}${R(24, 18, 78, 20, 5, '#FFCB45')}${L('M22 93h20M30 71h16M20 49h18M34 28h14', 4, '#fff')}`,
    ),
    blocos: obs(
      `${R(10, 62, 48, 42, 7, '#5E95FF')}${R(62, 62, 48, 42, 7, '#FFCB45')}${R(36, 20, 48, 42, 7, '#F76B61')}${estrela(60, 42, 12, '#fff', 'stroke-width="3"')}${C(34, 83, 9, '#fff', 'stroke-width="3"')}${P('M86 72l11 20H75z', '#fff', 'stroke-width="3"')}`,
    ),
    latas: obs(
      `${R(8, 52, 48, 52, 7, '#fff')}${R(8, 66, 48, 26, 0, '#5E95FF')}${R(66, 52, 48, 52, 7, '#fff')}${R(66, 66, 48, 26, 0, '#F76B61')}${R(37, 8, 48, 46, 7, '#fff')}${R(37, 20, 48, 24, 0, '#FFCB45')}${P('M37 20q8 16 14 4t12 6 22-10', '#FFCB45', 'stroke-width="3"')}`,
    ),
    pneus: obs(
      `${v(3, (i) => R(10 + i * 3, 76 - i * 26, 98 - i * 6, 28, 14, '#3B4C7E') + L(`M${26 + i * 3} ${84 - i * 26}v12M${46 + i * 2} ${84 - i * 26}v12M${70 - i} ${84 - i * 26}v12M${90 - i * 3} ${84 - i * 26}v12`, 4, '#8FA0C2'))}`,
    ),
    poltrona: obs(
      `${R(22, 16, 80, 62, 20, '#E0526B')}${R(10, 52, 26, 48, 12, '#B93650')}${R(88, 52, 26, 48, 12, '#B93650')}${R(30, 62, 64, 34, 10, '#F0788C')}`,
    ),
  }
  const cel = (w) => w < 500
  /** Ladrilho em perspectiva: mais largo embaixo. */
  const piso = (w, h, h0, a, b, q = 6) =>
    R(0, h0, w, h - h0, 0, a) +
    v(q, (k) => {
      const y = (i) => h0 + (h - h0) * (i / q) ** 1.6,
        c = 19,
        s = (i) => 0.62 + 0.75 * (i / q) ** 1.6,
        x = (i, j) => w / 2 + (j - c / 2) * (w / 8) * s(i)
      return v(c, (j) =>
        (j + k) % 2
          ? ''
          : P(
              `M${x(k, j)} ${y(k)}H${x(k, j + 1)}L${x(k + 1, j + 1)} ${y(k + 1)}H${x(k + 1, j)}z`,
              b,
            ),
      )
    })
  const pinheiro = (x, y, s, a = '#2F8F6B', b = '#46AD82') =>
    G(
      x,
      y,
      s,
      `${R(-7, -20, 14, 26, 2, '#7A4F33')}${P('M0-150 44-92H24l34 42H34l30 36H-64l30-36h-24l34-42h-20z', a)}${P('M0-150 44-92H24l34 42H34l30 36H0z', b)}`,
    )
  const predio = (x, y, l, a, c, j, q = 3) =>
    R(x, y - a, l, a, 4, c) +
    v(Math.floor((a - 30) / 38), (k) =>
      v(q, (i) => R(x + l * (0.14 + (i * 0.76) / q), y - a + 18 + k * 38, (l * 0.5) / q, 22, 3, j)),
    )

  Object.assign(CENARIO, {
    cozinha: (
      w,
      h,
      h0,
    ) => `${R(0, 0, w, h, 0, '#E6F7F1')}${v(h0 / 38, (k) => L(`M0 ${k * 38 + 12}h${w}`, 2, '#CDEBE1') + v(w / 54 + 1, (i) => L(`M${i * 54 + (k % 2) * 27} ${k * 38 + 12}v38`, 2, '#CDEBE1')))}
    ${cel(w) ? '' : G(w * 0.02, 86, 1, `${R(0, 0, 210, 96, 10, '#F6C98D')}${R(8, 8, 94, 80, 6, '#E8B36A')}${R(108, 8, 94, 80, 6, '#E8B36A')}${C(90, 50, 5, '#8A5A32')}${C(120, 50, 5, '#8A5A32')}${R(-6, 94, 222, 9, 3, '#C98A4B')}${v(4, (i) => L(`M${24 + i * 50} 104v14`, 4, '#8FA0B8') + [R(10 + i * 50, 118, 26, 40, 9, '#F76B61'), P(`M${8 + i * 50} 120h32l-5 22H${13 + i * 50}z`, '#5C6E95'), E(24 + i * 50, 132, 9, 15, '#8FA0B8'), R(16 + i * 50, 118, 16, 34, 4, '#63D6B8')][i])}`)}
    ${G(
      w * (cel(w) ? 0.34 : 0.5),
      82,
      cel(w) ? 0.8 : 1.05,
      `${R(-82, 0, 164, 128, 10, '#fff')}${R(-70, 12, 140, 104, 5, '#9FDBFF')}${C(34, 42, 18, '#FFDD6B')}${P('M-70 116V96q34-30 70-8t70-10v38z', '#8FD18C')}${L('M0 12v104', 7, '#fff')}${R(-92, 126, 184, 11, 4, '#F6C98D')}${[
        [-60, '#F76B61'],
        [-30, '#FFCB45'],
        [46, '#B6A4F7'],
      ]
        .map(
          ([x, c]) =>
            L(`M${x} 112v-18`, 4, '#2F8F57') +
            C(x, 90, 9, c) +
            P(`M${x - 11} 108h22l-4 18h-14z`, '#D9744F'),
        )
        .join(
          '',
        )}${v(9, (i) => P(`M${-84 + i * 21} -6h21v16q-10 12-21 0z`, i % 2 ? '#fff' : '#F76B61'))}`,
    )}
    ${G(cel(w) ? w - 96 : w * 0.7, h0 - 246, 1, `${P('M8 0h114l22 62H-14z', '#C9D5EE')}${R(-14, 60, 158, 12, 4, '#9FB0D0')}${R(-10, 152, 150, 98, 8, '#fff')}${R(6, 184, 118, 54, 8, '#2A3C66')}${R(16, 194, 98, 34, 5, '#FFB04D')}${v(4, (i) => C(20 + i * 30, 168, 7, ['#F76B61', '#5E95FF', '#F76B61', '#5E95FF'][i]))}${R(-14, 146, 158, 10, 4, '#5C6E95')}${R(18, 104, 88, 44, 9, '#F76B61')}${L('M8 116h14M102 116h14', 8, '#C2453B')}${R(14, 96, 96, 11, 5, '#FF9A8B')}${C(62, 92, 6, '#C2453B')}<g class="jv-pisca">${L('M44 84q-9-10 0-19t0-19M80 84q-9-10 0-19t0-19', 6, '#fff')}</g>`)}
    ${cel(w) ? '' : G(w * 0.89, h0 - 288, 1, `${R(0, 0, 118, 292, 16, '#7FB6FF')}${R(0, 104, 118, 6, 0, '#5A93E6')}${R(14, 40, 9, 46, 4, '#fff')}${R(14, 126, 9, 76, 4, '#fff')}${R(46, 30, 40, 34, 3, '#FFF3C4')}${R(64, 140, 34, 42, 3, '#fff')}${C(66, 32, 5, '#F76B61')}${C(81, 142, 5, '#63D6B8')}`)}
    ${R(0, h0 - 96, w * (cel(w) ? 0.72 : 0.68), 16, 5, '#C98A4B')}${R(0, h0 - 82, w * (cel(w) ? 0.72 : 0.68), 86, 0, '#63C9AE')}${v(Math.floor((w * (cel(w) ? 0.72 : 0.68)) / 120 + 0.35), (i) => R(i * 114 + 8, h0 - 72, 104, 66, 7, '#7FDCC3') + C(i * 114 + 98, h0 - 50, 5, '#fff'))}${G(w * (cel(w) ? 0.5 : 0.34), h0 - 96, 1, `${P('M-60 0q-4-34 42-34t42 34z', '#fff')}${v(5, (i) => C(-44 + i * 13, -36 - (i % 2) * 8, 11, ['#F76B61', '#63B96B', '#FFCB45'][i % 3]))}${P('M-66-22H28l-10 24h-74z', '#5E95FF')}`)}${G(w * (cel(w) ? 0.12 : 0.225), h0 - 96, 1, `${R(-14, -58, 34, 58, 8, '#FFCB45')}${R(-10, -68, 26, 14, 5, '#D98544')}${R(28, -44, 28, 44, 7, '#fff')}${R(32, -52, 20, 11, 4, '#F76B61')}`)}
    ${piso(w, h, h0, '#FBEBD3', '#F3CFA0')}`,
    piscina: (w, h, h0) => {
      const f = h0 + (h - h0) * 0.3
      return `<defs>${deg('ceuP', [
        [0, '#7FCBFF'],
        [1, '#E8F8FF'],
      ])}${deg('aguaP', [
        [0, '#5AD0F0'],
        [1, '#2596D8'],
      ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuP)')}${C(w * 0.84, 100, 46, '#FFDD6B')}${nuvem(w * 0.08, 84, 0.8)}${nuvem(w * 0.56, 104, 0.7, 0.9)}
    ${v(w / 90 + 2, (i) => arvore(i * 92 - 10, h0 - 56, n(i, 0.5, 0.72), '#54B56C', '#7ACB84'))}${R(0, h0 - 84, w, 50, 0, '#EFF6FF')}${v(w / 46 + 1, (i) => R(i * 46, h0 - 84, 23, 50, 0, '#DDEAFB'))}${varal(w, 60)}
    ${G(w * 0.175, h0 - 40, cel(w) ? 0.7 : 1, `${R(-8, -118, 9, 122, 3, '#B9793F')}${R(46, -118, 9, 122, 3, '#B9793F')}${v(4, (i) => R(-4, -96 + i * 26, 54, 7, 3, '#D98544'))}${R(-22, -128, 92, 13, 5, '#F76B61')}${P('M-34-128q58-66 116 0z', '#F76B61')}${P('M-4-128q28-66 56 0z', '#fff')}`)}
    ${P(`M0 ${h0 - 40}H${w}V${f}H0z`, 'url(#aguaP)')}${v(4, (k) => {
      const a = w * (0.2 + k * 0.2),
        b = w / 2 + (a - w / 2) * 1.5
      return `<path d="M${a} ${h0 - 38}L${b} ${f}" stroke="#fff" stroke-width="9"/><path d="M${a} ${h0 - 38}L${b} ${f}" stroke="${['#F76B61', '#FFCB45', '#FFCB45', '#F76B61'][k]}" stroke-width="9" stroke-dasharray="16 14"/>`
    })}${v(16, (i) => L(`M${n(i + 4, 0, w)} ${n(i + 40, h0 - 26, f - 12)}q9-7 18 0t18 0`, 4, '#fff', 'opacity=".65"'))}
    ${v(5, (k) => G(w * (0.1 + k * 0.2), h0 - 38, cel(w) ? 0.55 : 0.8, `${R(-30, -26, 60, 26, 5, '#fff')}${R(-24, -34, 48, 11, 4, '#3F78E8')}<text x="0" y="-5" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="20" fill="#3F78E8">${k + 1}</text>`))}
    ${P(`M0 ${f}H${w}v14H0z`, '#fff')}${P(`M0 ${f + 14}H${w}V${h}H0z`, '#F6E3C5')}${v(4, (i) => L(`M0 ${f + 34 + i * i * 10 + i * 26}h${w}`, 3, '#E3C79C'))}${v(
      w / 100 + 3,
      (i) => {
        const x = (i - 1) * 100
        return L(`M${x} ${f + 14}L${w / 2 + (x - w / 2) * 1.6} ${h}`, 3, '#E3C79C', 'opacity=".8"')
      },
    )}${v(9, (i) => E(n(i + 6, 10, w - 10), n(i + 80, f + 34, h - 12), n(i, 16, 34), n(i, 4, 8), '#9FDDF5', 'opacity=".7"'))}`
    },
    quadra: (
      w,
      h,
      h0,
    ) => `${R(0, 0, w, h, 0, '#FFE9CC')}${v(w / 170 + 1, (i) => G(i * 170 + 16, 92, 1, `${R(0, 0, 138, 86, 8, '#fff')}${R(8, 8, 122, 70, 4, '#A9DEFF')}${P('M8 78l44-70h26l-44 70z', '#fff', 'opacity=".4"')}${L('M69 8v70', 6, '#fff')}`))}${v(w / 128 + 1, (i) => P(`M${i * 128 + 20} 0h52v54l-26 20-26-20z`, CORES[i % 6]) + estrela(i * 128 + 46, 30, 13, '#fff'))}
    ${v(4, (k) => R(0, h0 - 138 + k * 32, w, 34, 0, ['#5B8FE8', '#4C7FDB', '#3F70CB', '#3462BA'][k]) + v(w / 34 + 1, (i) => (n(i + k * 40, 0, 1) < 0.34 ? '' : G(i * 34 + (k % 2) * 17, h0 - 134 + k * 32, 0.9, C(0, 0, 9, ['#FFC9A0', '#C68A5E', '#8E5A3C', '#F2B27A'][Math.floor(n(i + k * 9, 0, 4))]) + R(-11, 9, 22, 20, 8, CORES[Math.floor(n(i + k * 23, 0, 6))])))))}
    ${R(0, h0 - 14, w, 18, 0, '#FF9150')}${R(0, h0, w, h - h0, 0, '#F0B97A')}${v(6, (i) => L(`M0 ${h0 + 14 + i * i * 9 + i * 16}h${w}`, 3, '#DDA05E', 'opacity=".6"'))}${P(`M${w * 0.33} ${h0 + 2}H${w * 0.67}L${w * 0.76} ${h0 + (h - h0) * 0.42}H${w * 0.24}z`, '#E0704F')}${P(`M${w * 0.33} ${h0 + 2}H${w * 0.67}L${w * 0.76} ${h0 + (h - h0) * 0.42}H${w * 0.24}z`, 'none', 'stroke="#fff" stroke-width="7"')}${E(w / 2, h0 + (h - h0) * 0.42, w * 0.17, (h - h0) * 0.12, 'none', 'stroke="#fff" stroke-width="7"')}${P(`M${w * 0.04} ${h0 + 2}L${-w * 0.1} ${h}M${w * 0.96} ${h0 + 2}L${w * 1.1} ${h}`, 'none', 'stroke="#fff" stroke-width="8"')}
    ${G(w / 2, h0 - 178, cel(w) ? 0.8 : 1.1, `${R(-9, 66, 18, 108, 4, '#5C6E95')}${R(-78, -34, 156, 104, 10, '#fff')}${R(-68, -24, 136, 84, 6, 'none', 'stroke="#F76B61" stroke-width="6"')}${R(-24, 8, 48, 36, 3, 'none', 'stroke="#F76B61" stroke-width="6"')}${v(5, (i) => L(`M${-28 + i * 14} 58l${4 - i * 2} 38`, 3.5, '#DCE5F5'))}${L('M-26 72h52M-22 86h44', 3, '#DCE5F5')}${R(-34, 50, 68, 10, 5, '#FF7A45')}`)}`,
    cidade: (w, h, h0) => {
      const f = h0 + (h - h0) * 0.34
      return `<defs>${deg('ceuU', [
        [0, '#7CC8FF'],
        [1, '#F2FAFF'],
      ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuU)')}${C(w * 0.16, 100, 44, '#FFDD6B')}${nuvem(w * 0.3, 66, 0.8)}${nuvem(w * 0.74, 96, 0.7, 0.9)}${v(w / 84 + 1, (i) => predio(i * 84 - 10, h0 - 40, 80, n(i + 3, 110, 190), ['#BFD9F7', '#CBE0FA', '#B4D0F2'][i % 3], '#E3F0FF'))}
    ${v(w / 176 + 1, (i) => {
      const x = i * 176 - (cel(w) ? 40 : 14),
        a = n(i + 12, 150, 196),
        c = ['#F7A58B', '#FFD98A', '#9ED9C6', '#B9A9F0', '#8FBDF7'][i % 5]
      return (
        predio(x, h0, 166, a, c, '#fff', 4).replace(
          /<rect[^>]*y="(\d+(?:\.\d+)?)"[^>]*fill="#fff"[^>]*\/>/g,
          (m, y) => (+y > h0 - 88 ? '' : m),
        ) +
        R(x + 10, h0 - 66, 88, 58, 5, '#DDF3FF') +
        R(
          x + 112,
          h0 - 70,
          42,
          70,
          5,
          ['#8E4B3A', '#3F78E8', '#8A5A32', '#4F46E5', '#C2453B'][i % 5],
        ) +
        C(x + 146, h0 - 34, 3.5, '#FFCB45') +
        v(8, (k) =>
          P(
            `M${x + 2 + k * 20.3} ${h0 - 92}h20.300v20q-10 12-20.300 0z`,
            k % 2 ? '#fff' : ['#F76B61', '#2FA57C', '#5E95FF', '#FF9150', '#7C6BF0'][i % 5],
          ),
        )
      )
    })}
    ${R(0, h0 - 4, w, 20, 0, '#DCE3EF')}${R(0, h0 + 14, w, f - h0 - 14, 0, '#66758F')}${v(w / 96 + 1, (i) => R(i * 96 + 10, (h0 + 14 + f) / 2 - 5, 54, 9, 3, '#FFE28A'))}${G(
      w * 0.5,
      h0 + 16,
      1,
      v(6, (i) => P(`M${-96 + i * 33} 0h20l${(i - 2.5) * 5} ${f - h0 - 16}h-24z`, '#fff')),
    )}
    ${G(w * 0.93, f + 10, cel(w) ? 0.75 : 1.1, `${R(-5, -190, 10, 196, 4, '#3B4C7E')}${R(-22, -262, 44, 100, 12, '#2A3C66')}${C(0, -240, 12, '#F76B61')}${C(0, -212, 12, '#FFCB45')}${C(0, -184, 12, '#63D6B8')}`)}${G(w * 0.05, f + 6, cel(w) ? 0.7 : 1, `${R(-4, -176, 8, 180, 3, '#3B4C7E')}${P('M-4-172q0-24 40-20', 'none', 'stroke="#3B4C7E" stroke-width="8" stroke-linecap="round"')}${P('M24-196h34l8 18H16z', '#FFCB45')}`)}
    ${P(`M0 ${f}H${w}v16H0z`, '#B9C4D8')}${P(`M0 ${f + 16}H${w}V${h}H0z`, '#EDE6DA')}${v(4, (i) => L(`M0 ${f + 38 + i * i * 10 + i * 26}h${w}`, 3, '#D3C8B4'))}${v(
      w / 120 + 3,
      (i) => {
        const x = (i - 1) * 120
        return L(`M${x} ${f + 16}L${w / 2 + (x - w / 2) * 1.6} ${h}`, 3, '#D3C8B4', 'opacity=".9"')
      },
    )}`
    },
    estacao: (w, h, h0) => {
      const f = h0 + 34
      return `<defs>${deg('ceuS', [
        [0, '#8AD2FF'],
        [1, '#F2FBFF'],
      ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuS)')}${nuvem(w * 0.2, 104, 0.7)}${nuvem(w * 0.66, 90, 0.8)}${P(`M0 ${h0 - 130}q${w * 0.2}-46 ${w * 0.4}-6t${w * 0.6}-14V${h0}H0z`, '#A6DB9A')}
    ${G(cel(w) ? -200 : w * 0.08, h0 - 158, 1, `${v(3, (i) => R(i * 300, 0, 288, 132, 22, ['#F76B61', '#5E95FF', '#F76B61'][i]) + R(i * 300, 84, 288, 14, 0, '#fff') + v(3, (k) => R(i * 300 + 22 + k * 62, 24, 50, 44, 8, '#DDF3FF')) + R(i * 300 + 216, 20, 50, 100, 7, ['#D9483B', '#3F78E8', '#D9483B'][i]) + R(i * 300 + 226, 30, 30, 36, 5, '#DDF3FF') + C(i * 300 + 60, 138, 17, '#2A3C66') + C(i * 300 + 60, 138, 6, '#8FA0C2') + C(i * 300 + 226, 138, 17, '#2A3C66') + C(i * 300 + 226, 138, 6, '#8FA0C2'))}${v(2, (i) => R(286 + i * 300, 92, 16, 14, 2, '#2A3C66'))}`)}
    ${R(0, h0 - 6, w, 8, 0, '#8FA0B8')}${v(w / 34 + 1, (i) => R(i * 34, h0 + 2, 18, 12, 2, '#8A5A32'))}${R(0, h0 + 10, w, 24, 0, '#5C6E95')}
    ${P(`M0 0H${w}V60H0z`, '#3F5FA8')}${v(w / 60 + 1, (i) => P(`M${i * 60} 60h30l-8 18h-14z`, '#2F4B8C') + P(`M${i * 60 + 30} 60h30l-8 18h-14z`, '#FFCB45'))}${[0.03, 0.97].map((x) => R(w * x - 9, 60, 18, h0 + 10, 3, '#2F4B8C') + P(`M${w * x - 46} 62h92l-37 40h-18z`, '#2F4B8C')).join('')}
    ${G(cel(w) ? w * 0.5 : w * 0.3, 84, cel(w) ? 0.8 : 1, `${R(-3, -10, 6, 24, 0, '#2F4B8C')}${C(0, 46, 36, '#2F4B8C')}${C(0, 46, 29, '#fff')}${L('M0 46V28M0 46l13 8', 5)}`)}${cel(w) ? '' : G(w * 0.68, 78, 1, `${R(-118, 0, 236, 46, 8, '#142d53')}<text x="0" y="33" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="27" letter-spacing="3" fill="#FFCB45">EMBARQUE</text>${R(-90, -8, 6, 10, 0, '#142d53')}${R(84, -8, 6, 10, 0, '#142d53')}`)}
    ${P(`M0 ${f}H${w}V${h}H0z`, '#E4E9F2')}${P(`M0 ${f}H${w}v16H0z`, '#FFCB45')}${v(w / 24 + 1, (i) => C(i * 24 + 8, f + 8, 3.5, '#E0A800'))}${v(4, (i) => L(`M0 ${f + 44 + i * i * 12 + i * 28}h${w}`, 3, '#C6D0E2'))}${v(
      w / 110 + 3,
      (i) => {
        const x = (i - 1) * 110
        return L(`M${x} ${f + 16}L${w / 2 + (x - w / 2) * 1.7} ${h}`, 3, '#C6D0E2')
      },
    )}`
    },
    praca: (w, h, h0) => `<defs>${deg('ceuR', [
      [0, '#85D0FF'],
      [1, '#F3FBFF'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuR)')}${C(w * 0.5, 88, 42, '#FFDD6B')}${nuvem(w * 0.08, 70, 0.8)}${nuvem(w * 0.7, 90, 0.7, 0.9)}${v(w / 80 + 1, (i) => predio(i * 80 - 16, h0 - 50, 74, n(i + 5, 60, 118), ['#CFE3FA', '#DCEAFB'][i % 2], '#EFF7FF'))}
    ${P(`M0 ${h0 - 70}q${w * 0.25}-30 ${w * 0.5}-6t${w * 0.5}-8V${h0 + 10}H0z`, '#A5DB8C')}${v(w / 170 + 1, (i) => arvore(i * 178 + 10, h0 - 12, n(i + 2, 0.72, 0.95), '#4FAE68', '#78CB84'))}
    ${G(w * (cel(w) ? 0.3 : 0.44), h0 + 2, cel(w) ? 0.7 : 1, `${E(0, -8, 118, 18, '#C3CEE2')}${R(-112, -30, 224, 24, 10, '#DCE5F5')}${E(0, -30, 104, 13, '#7FD3F5')}${R(-10, -74, 20, 46, 4, '#DCE5F5')}${E(0, -76, 46, 10, '#C3CEE2')}${E(0, -79, 38, 7, '#7FD3F5')}<g class="jv-boia">${L('M0-82q-4-36-34-30M0-82q4-36 34-30M0-82v-42M-30-74q-12 10-12 34M30-74q12 10 12 34', 6, '#BFEBFB')}</g>`)}
    ${G(w * (cel(w) ? 0.98 : 0.86), h0 + 24, cel(w) ? 0.7 : 1.1, `${P('M-150 0q92-4 116-104H86V0z', '#8FA6D8')}${P('M-150 0q92-4 116-104h12Q-46 6-150 6z', '#C9D8F5')}${R(-40, -112, 128, 12, 5, '#FF9150')}${L('M-10-112v-34M36-112v-34M80-112v-34M-10-144h92', 6, '#5C6E95')}${estrela(30, -52, 24, '#FFCB45')}`)}
    ${G(w * 0.07, h0 + 14, cel(w) ? 0.7 : 1, `${R(-4, -190, 9, 192, 3, '#3B4C7E')}${C(0, -200, 19, '#FFF0B3')}${R(-11, -184, 23, 9, 3, '#3B4C7E')}`)}${cel(w) ? '' : G(w * 0.19, h0 + 12, 1, `${R(-4, -22, 8, 24, 2, '#3B4C7E')}${R(88, -22, 8, 24, 2, '#3B4C7E')}${R(-14, -30, 120, 11, 4, '#D98544')}${R(-14, -56, 120, 9, 4, '#D98544')}${R(-14, -72, 120, 9, 4, '#D98544')}`)}
    ${P(`M0 ${h0 + 8}H${w}V${h}H0z`, '#DCD7EA')}${P(`M0 ${h0 + 8}H${w}v12H0z`, '#BDB5D6')}${v(4, (i) => L(`M0 ${h0 + 46 + i * i * 12 + i * 28}h${w}`, 3, '#C5BEDB'))}${v(
      w / 120 + 3,
      (i) => {
        const x = (i - 1) * 120
        return L(`M${x} ${h0 + 20}L${w / 2 + (x - w / 2) * 1.7} ${h}`, 3, '#C5BEDB', 'opacity=".8"')
      },
    )}${v(12, (i) => E(n(i + 4, 0, w), n(i + 22, h0 + 34, h - 10), 8, 4, ['#8FD18C', '#FFCB45'][i % 2], 'opacity=".8"'))}`,
    montanha: (w, h, h0) => `<defs>${deg('ceuN', [
      [0, '#69B9F7'],
      [1, '#EAF6FF'],
    ])}${deg('chaoN', [
      [0, '#A9C99A'],
      [1, '#6E9E78'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuN)')}${C(w * 0.14, 104, 46, '#FFE07A')}${nuvem(w * 0.3, 60, 0.7)}${nuvem(w * 0.8, 120, 0.8)}
    ${[
      [0.1, 250, '#9FB6DE', '#fff'],
      [0.92, 270, '#9FB6DE', '#fff'],
      [0.33, 210, '#8AA3D2', '#F2F7FF'],
    ]
      .map(([x, a, c, s]) => {
        const X = w * x,
          b = a * (cel(w) ? 0.62 : 0.95)
        return (
          P(`M${X - b} ${h0}L${X} ${h0 - a}L${X + b} ${h0}z`, c) +
          P(
            `M${X - b * 0.28} ${h0 - a * 0.72}L${X} ${h0 - a}l${b * 0.28} ${a * 0.28}-${b * 0.12} -${a * 0.06}-${b * 0.1} ${a * 0.1}-${b * 0.1} -${a * 0.1}-${b * 0.12} ${a * 0.08}z`,
            s,
          )
        )
      })
      .join('')}
    ${G(w * 0.6, h0, cel(w) ? 0.72 : 1, `${P('M-250 6L-8-272 60-196 96-222 280 6z', '#7189C2')}${P('M-8-272L60-196 96-222 280 6H40l-30-90 24-60z', '#5B72AD')}${P('M-84-184L-8-272l58 65-24 30-22-22-24 32-24-28-18 24z', '#fff')}${L('M-120-20l40-34-16-34 46-30-10-40', 7, '#FFE28A', 'stroke-dasharray="2 15"')}${L('M-8-272v-46', 6, '#7A4F33')}<g class="jv-roda">${P('M-6-318l44 14-44 15z', '#F76B61')}</g>`)}
    ${v(w / 62 + 1, (i) => pinheiro(i * 64 + n(i, -10, 14), h0 + 10, n(i + 8, 0.42, 0.66)))}${R(0, h0, w, h - h0, 0, 'url(#chaoN)')}${P(`M${w * 0.44} ${h0}q${w * 0.16} ${(h - h0) * 0.3}-${w * 0.1} ${(h - h0) * 0.55}T${w * 0.28} ${h}h${w * 0.32}q-${w * 0.02}-${(h - h0) * 0.25} ${w * 0.1}-${(h - h0) * 0.5}T${w * 0.49} ${h0}z`, '#D9C7A3', 'opacity=".85"')}${pinheiro(w * 0.02, h0 + 74, cel(w) ? 0.9 : 1.5)}${pinheiro(w * 0.98, h0 + 66, cel(w) ? 0.9 : 1.4)}
    ${[
      [0.12, 130, 1],
      [0.9, 190, 1.3],
      [0.74, 60, 0.7],
    ]
      .map(([x, y, s]) =>
        G(
          w * x,
          h0 + y,
          s,
          `${P('M-34 14l6-26 18-14 24 4 18 20 4 16z', '#A9B4CC')}${P('M-10-26l24 4-10 20-18-4z', '#C9D3E6')}`,
        ),
      )
      .join('')}${tufo(12, w, h, h0, '#4F8A5E')}${flores(6, w, h, h0 + 20)}`,
    praia: (w, h, h0) => `<defs>${deg('ceuI2', [
      [0, '#5FC3FA'],
      [1, '#E9FAFF'],
    ])}${deg('marI', [
      [0, '#2E9FE0'],
      [1, '#7FE0E8'],
    ])}${deg('areia', [
      [0, '#FBE3AC'],
      [1, '#EBC57E'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuI2)')}${C(w * 0.74, 104, 72, '#FFF3C4', 'opacity=".6"')}${C(w * 0.74, 104, 46, '#FFDD6B')}${nuvem(w * 0.1, 84, 0.8)}${nuvem(w * 0.44, 60, 0.7, 0.9)}
    ${R(0, h0 - 118, w, 130, 0, 'url(#marI)')}${G(w * 0.34, h0 - 112, cel(w) ? 0.7 : 1, `${P('M-90 8q30-36 74-34t84 34z', '#6FBF77')}${P('M-100 10q90-14 178 0z', '#F6DDA0')}${L('M-6-20q6-26 0-46', 7, '#8A5A32')}${P('M0-66q-30-18-44 4 24-6 44-4zM0-66q26-22 46 0-24-6-46 0zM0-66q-14-28-34-22 22 6 34 22zM0-66q10-26 32-22-20 8-32 22z', '#2F8F57')}`)}
    ${G(w * 0.6, h0 - 74, cel(w) ? 0.7 : 1, `${P('M-52 0H58L42 24h-80z', '#C2573A')}${R(-2, -72, 6, 74, 0, '#7A4F33')}${P('M8-70q40 26 40 62H8z', '#fff')}${P('M-6-60q-30 24-32 52h32z', '#FFE3A6')}`, 'jv-boia')}${v(14, (i) => L(`M${n(i + 2, 0, w)} ${n(i + 33, h0 - 100, h0 - 10)}q10-7 20 0t20 0`, 4, '#fff', 'opacity=".6"'))}
    ${P(`M0 ${h0 + 6}q${w * 0.1}-20 ${w * 0.2}-4t${w * 0.2} 0 ${w * 0.2}-4 ${w * 0.2} 2 ${w * 0.2}-2V${h0 + 40}H0z`, '#fff')}${P(`M0 ${h0 + 16}q${w * 0.1}-20 ${w * 0.2}-4t${w * 0.2} 0 ${w * 0.2}-4 ${w * 0.2} 2 ${w * 0.2}-2V${h}H0z`, 'url(#areia)')}
    ${G(w * (cel(w) ? 0.95 : 0.9), h0 + 70, cel(w) ? 0.8 : 1.2, `${P('M-12 0q24-90-4-206h20q24 112 8 206z', '#A9713F')}${v(6, (i) => L(`M${-4 + Math.sin(i / 2) * 5} ${-28 - i * 30}h20`, 4, '#8A5A32'))}${P('M6-206q-70-50-118 6 60-18 118-6zM6-206q60-56 108 0-56-14-108 0zM6-206q-46-76-98-52 62 12 98 52zM6-206q30-74 84-58-54 18-84 58zM6-206q-60-6-84 44 44-32 84-44zM6-206q56 0 72 50-34-36-72-50z', '#3AA466')}${C(-6, -196, 10, '#7A4F33')}${C(14, -194, 10, '#7A4F33')}`)}
    ${G(w * (cel(w) ? 0.08 : 0.1), h0 + 62, cel(w) ? 0.75 : 1.1, `${R(-4, -150, 8, 156, 3, '#fff')}${P('M-92-120q92-104 184 0z', '#F76B61')}${P('M-52-122q18-66 52-72 34 6 52 72z', '#fff')}${P('M-16-122q4-60 16-72 12 12 16 72z', '#F76B61')}${P('M26 0l70-14 40 14-70 16z', '#63D6B8')}${L('M46 4l70-14', 5, '#fff')}`)}
    ${v(26, (i) => E(n(i + 5, 0, w), h0 + n(i + 26, 40, h - h0 - 10), 5, 2.5, '#D9AF6A'))}${[
      [0.3, 120, '#FF8FA0'],
      [0.72, 210, '#FF9150'],
      [0.5, 250, '#FFCB45'],
    ]
      .map(([x, y, c]) => estrela(w * x, h0 + y, 15, c))
      .join('')}`,
    laboratorio: (
      w,
      h,
      h0,
    ) => `${R(0, 0, w, h, 0, '#E3EEFF')}${v(w / 110 + 1, (i) => L(`M${i * 110} 0v${h0}`, 3, '#D2E1FB'))}${L(`M0 ${h0 - 190}h${w}`, 3, '#D2E1FB')}
    ${
      cel(w)
        ? ''
        : G(
            w * 0.03,
            96,
            1,
            `${R(0, 78, 250, 12, 4, '#8FA6D8')}${[
              ['#F76B61', 0],
              ['#63D6B8', 1],
              ['#FFCB45', 0],
              ['#B6A4F7', 1],
            ]
              .map(([c, k], i) =>
                G(
                  34 + i * 60,
                  78,
                  1,
                  k
                    ? `${P('M-10-62h20v26l18 30q2 6-4 6h-48q-6 0-4-6l18-30z', '#fff')}${P('M-18-20h36l10 14q2 6-4 6h-48q-6 0-4-6z', c)}${R(-13, -68, 26, 8, 3, '#8FA6D8')}`
                    : `${R(-14, -56, 28, 56, 12, '#fff')}${R(-14, -30, 28, 30, 12, c)}${R(-17, -62, 34, 9, 3, '#8FA6D8')}`,
                ),
              )
              .join('')}`,
          )
    }
    ${G(w * 0.53, 82, cel(w) ? 0.74 : 1, `${R(-112, 0, 236, 146, 12, '#2A3C66')}${R(-100, 12, 212, 122, 6, '#17264D')}${E(6, 72, 78, 24, 'none', 'stroke="#7CF3FF" stroke-width="5"')}<g transform="rotate(60 6 72)">${E(6, 72, 78, 24, 'none', 'stroke="#FFCB45" stroke-width="5"')}</g><g transform="rotate(-60 6 72)">${E(6, 72, 78, 24, 'none', 'stroke="#FF8FA0" stroke-width="5"')}</g>${C(6, 72, 13, '#fff')}`)}
    ${cel(w) ? '' : G(w * 0.79, 84, 1, `${R(0, 0, 170, 118, 8, '#fff')}${v(18, (i) => (i === 1 || i === 2 || i === 3 || i === 4 ? '' : R(12 + (i % 6) * 25, 14 + Math.floor(i / 6) * 32, 21, 27, 4, CORES[(i * 5) % 6])))}`)}
    ${R(0, h0 - 92, w, 16, 4, '#fff')}${R(0, h0 - 78, w, 82, 0, '#8FB4F5')}${v(w / 150 + 1, (i) => R(i * 150 + 10, h0 - 66, 130, 60, 7, '#A9C8FF') + R(i * 150 + 58, h0 - 56, 34, 7, 3, '#fff'))}
    ${G(w * (cel(w) ? 0.2 : 0.345), h0 - 92, 1, `${R(-34, -10, 78, 11, 4, '#3B4C7E')}${P('M24-10q18-40-10-62l-10 12q14 14 6 50z', '#5C6E95')}${`<g transform="rotate(-28 -4 -66)">${R(-14, -104, 22, 64, 7, '#5C6E95')}${R(-11, -118, 16, 18, 4, '#FFCB45')}${R(-9, -42, 12, 16, 3, '#FFCB45')}</g>`}${R(-34, -30, 40, 7, 3, '#3B4C7E')}`)}
    ${G(w * (cel(w) ? 0.84 : 0.68), h0 - 92, 1, `${P('M-14-96h28v38l38 48q4 10-8 10h-88q-12 0-8-10l38-48z', '#fff')}${P('M-32-34h64l20 24q4 10-8 10h-88q-12 0-8-10z', '#63D6B8')}${C(-12, -14, 6, '#C5F5E6')}${C(12, -22, 8, '#C5F5E6')}${R(-19, -102, 38, 10, 4, '#C9D5EE')}<g class="jv-voa">${C(-4, -118, 8, '#8FE8D0')}${C(12, -140, 11, '#8FE8D0')}${C(-8, -164, 6, '#8FE8D0')}</g>`)}${cel(w) ? '' : G(w * 0.9, h0 - 92, 1, `${v(4, (i) => R(-44 + i * 24, -60, 15, 56, 7, '#fff') + R(-44 + i * 24, -34, 15, 30, 7, CORES[i]))}${R(-54, -44, 104, 9, 3, '#D98544')}${R(-54, -8, 104, 9, 3, '#D98544')}`)}
    ${piso(w, h, h0, '#F2F6FF', '#D3E0F7')}`,
    estudio: (w, h, h0) => `<defs>${deg('ceuG', [
      [0, '#2A2560'],
      [1, '#4B3F96'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuG)')}${v(Math.ceil((h0 - 60) / 56), (k) =>
      v(w / 56 + 1, (i) => {
        const x = i * 56,
          y = 60 + k * 56
        return x > w * 0.27 && x < w * 0.73
          ? ''
          : (i + k) % 2
            ? P(`M${x} ${y}h52l-26 26zM${x} ${y + 52}h52L${x + 26} ${y + 26}z`, '#5A4DAE')
            : P(`M${x} ${y}v52l26-26zM${x + 52} ${y}v52L${x + 26} ${y + 26}z`, '#5A4DAE')
      }),
    )}
    ${G(w / 2, 84, cel(w) ? 0.74 : 1, `${R(-212, 0, 424, 176, 18, '#17133F')}${R(-200, 12, 400, 152, 10, '#5E95FF')}${P('M-200 164v-44q60-46 130-10t140-22 130 20v56z', '#63D6B8')}${C(120, 56, 24, '#FFDD6B')}${C(0, 86, 40, '#fff')}${P('M-12 66l36 20-36 20z', '#F76B61')}${R(-180, 142, 360, 9, 4, '#fff', 'opacity=".7"')}${R(-180, 142, 150, 9, 4, '#F76B61')}`)}
    ${G(cel(w) ? 60 : w * 0.15, 96, cel(w) ? 0.8 : 1, `${R(-62, 0, 124, 48, 12, '#17133F')}${R(-54, 8, 108, 32, 7, '#F2445B', 'class="jv-pisca"')}<text x="0" y="33" text-anchor="middle" font-family="'Baloo 2',Nunito,sans-serif" font-weight="800" font-size="25" letter-spacing="2" fill="#fff">NO AR</text>`)}
    ${G(w * (cel(w) ? 0.9 : 0.87), h0 + 26, cel(w) ? 0.75 : 1.1, `${L('M0-134v104M0-30l-36 34M0-30l36 34M0-30v36', 8, '#17133F')}${C(0, -186, 54, 'none', 'stroke="#FFF4CF" stroke-width="17"')}${C(0, -186, 54, 'none', 'stroke="#fff" stroke-width="6"')}${R(-14, -212, 28, 50, 5, '#17133F')}${R(-10, -207, 20, 40, 2, '#7CF3FF')}`)}
    ${G(w * (cel(w) ? 0.14 : 0.13), h0 + 22, cel(w) ? 0.8 : 1.1, `${R(-44, -128, 88, 132, 10, '#17133F')}${C(0, -92, 19, '#5C6E95')}${C(0, -92, 8, '#17133F')}${C(0, -38, 30, '#5C6E95')}${C(0, -38, 13, '#17133F')}`)}
    ${R(w * 0.28, h0 - 52, w * 0.44, 18, 6, '#F0BC7C')}${R(w * 0.31, h0 - 36, w * 0.38, 42, 0, '#D98544')}${G(w * 0.42, h0 - 52, 1, `${L('M0 0v-20q0-18 22-26', 7, '#C9D5EE')}${R(14, -84, 28, 46, 14, '#F76B61')}${L('M16-68h24M16-56h24', 3, '#fff')}`)}${G(w * 0.57, h0 - 52, 1, `${R(-34, -10, 78, 10, 4, '#C9D5EE')}${P('M-26-56h62l6 46h-74z', '#C9D5EE')}${P('M-20-50h50l4 34h-58z', '#5E95FF')}`)}
    ${R(0, h0, w, h - h0, 0, '#3A3277')}${v(5, (i) => L(`M0 ${h0 + 16 + i * i * 13 + i * 18}h${w}`, 3, '#4B4291'))}${E(w / 2, h0 + (h - h0) * 0.56, w * 0.45, (h - h0) * 0.35, '#7C6BF0')}${E(w / 2, h0 + (h - h0) * 0.56, w * 0.39, (h - h0) * 0.285, 'none', 'stroke="#FFCB45" stroke-width="6"')}`,
    museu: (w, h, h0) => `<defs>${deg('ceuV', [
      [0, '#FCEBCB'],
      [1, '#F6D9A6'],
    ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuV)')}${G(w / 2, 92, cel(w) ? 0.74 : 1.05, `${R(-176, -12, 352, 206, 10, '#A9713F')}${R(-162, 2, 324, 178, 5, '#8FD0F5')}${C(104, 46, 24, '#FFDD6B')}${P('M-162 180v-44q80-22 162-8t162-8v60z', '#F2CF8E')}${P('M-110 142L-34 40l76 102z', '#E0A552')}${P('M-34 40l76 102H-20z', '#C98A3A')}${P('M20 146l50-70 52 70z', '#E8B468')}${P('M70 76l52 70H78z', '#CF944A')}${L('M-86 110h50M-70 88h40M-54 66h24', 3, '#C98A3A')}`)}
    ${v(4, (i) => {
      const x = [0.04, cel(w) ? -0.5 : 0.2, cel(w) ? 1.5 : 0.8, 0.96][i] * w
      return (
        R(x - 26, 74, 52, h0 - 74, 0, '#FFF7E6') +
        v(3, (k) => R(x - 17 + k * 14, 86, 6, h0 - 104, 3, '#EAD9B8')) +
        R(x - 38, 58, 76, 20, 4, '#F0DDB6') +
        R(x - 38, h0 - 18, 76, 22, 4, '#F0DDB6')
      )
    })}${R(0, 0, w, 44, 0, '#C98A4B')}${R(0, 40, w, 20, 0, '#E8B36A')}${v(w / 48 + 1, (i) => P(`M${i * 48 + 6} 58V46h30v12M${i * 48 + 14} 58v-6h14v6`, 'none', 'stroke="#A9713F" stroke-width="3"'))}
    ${G(cel(w) ? w * 0.2 : w * 0.3, h0 + 22, cel(w) ? 0.7 : 1, `${R(-34, -70, 68, 74, 4, '#FFF7E6')}${R(-42, -80, 84, 14, 4, '#F0DDB6')}${P('M-12-150h24v12q26 14 22 36-6 24-22 24h-24q-16 0-22-24-4-22 22-36z', '#D9744F')}${P('M-33-112h66l-1 12h-64z', '#2A3C66')}${L('M-26-106l8-6 8 6 8-6 8 6 8-6 8 6', 3, '#FFE28A')}`)}${G(cel(w) ? w * 0.84 : w * 0.7, h0 + 22, cel(w) ? 0.7 : 1, `${R(-34, -70, 68, 74, 4, '#FFF7E6')}${R(-42, -80, 84, 14, 4, '#F0DDB6')}${P('M-30-84V-128q0-32 30-32t30 32v44z', '#FFCB45')}${P('M-30-126q-14 20-8 42h12zM30-126q14 20 8 42H26z', '#3F78E8')}${E(-11, -124, 6, 4, T)}${E(11, -124, 6, 4, T)}${L('M-8-106q8 6 16 0', 4, T)}${L('M-20-146h40M-26-136h52', 4, '#3F78E8')}`)}
    ${L(`M${w * 0.37} ${h0 + 20}v-46M${w * 0.5} ${h0 + 20}v-46M${w * 0.63} ${h0 + 20}v-46`, 7, '#E0A800')}${L(`M${w * 0.37} ${h0 - 22}q${w * 0.065} 26 ${w * 0.13} 0t${w * 0.13} 0`, 7, '#D9483B')}
    ${piso(w, h, h0, '#F7E7CB', '#E3C391')}${P(`M${w * 0.4} ${h0}h${w * 0.2}l${w * 0.12} ${h - h0}H${w * 0.28}z`, '#C0465A', 'opacity=".92"')}`,
    castelo: (w, h, h0) => {
      const torre = (x, a, l, c, t) =>
        R(x - l / 2, -a, l, a, 0, c) +
        v(3, (i) =>
          R(x - l / 2 - 6 + (i * (l + 12)) / 3 + 2, -a - 14, (l + 12) / 3 - 6, 18, 2, c),
        ) +
        P(`M${x - l / 2 - 10} ${-a - 14}L${x} ${-a - 96}L${x + l / 2 + 10} ${-a - 14}z`, t) +
        L(`M${x} ${-a - 94}v-26`, 4, '#7A4F33') +
        `<g class="jv-roda">${P(`M${x} ${-a - 120}l28 9-28 10z`, '#FFCB45')}</g>` +
        P(`M${x - 10} ${-a + 56}v-20q0-12 10-12t10 12v20z`, '#5B4B9A')
      return `<defs>${deg('ceuK', [
        [0, '#8FA8FF'],
        [0.6, '#F9C6E0'],
        [1, '#FFE9D2'],
      ])}${deg('chaoK', [
        [0, '#A8DD8C'],
        [1, '#5DAF66'],
      ])}</defs>${R(0, 0, w, h, 0, 'url(#ceuK)')}${v(12, (i) => estrela(n(i + 3, 0, w), n(i + 50, 70, h0 - 190), n(i, 3, 7), '#fff', 'opacity=".8"'))}${nuvem(w * 0.06, 110, 0.9)}${nuvem(w * 0.76, 84, 0.9)}${P(`M0 ${h0 - 60}q${w * 0.16}-70 ${w * 0.36}-20t${w * 0.36}-16 ${w * 0.28} 10V${h0 + 10}H0z`, '#B9D8A0')}
    ${G(w * 0.5, h0 - 14, cel(w) ? 0.74 : 1, `${torre(-62, 178, 56, '#D8D2F5', '#7C6BF0')}${torre(62, 178, 56, '#D8D2F5', '#7C6BF0')}${R(-150, -112, 300, 114, 0, '#E2DDF9')}${v(10, (i) => R(-150 + i * 31, -126, 20, 16, 2, '#E2DDF9'))}${v(14, (i) => R(n(i + 2, -140, 120), n(i + 40, -100, -12), 20, 9, 3, '#CBC4EE'))}${P('M-40 2v-52q0-42 40-42t40 42V2z', '#7A4F33')}${P('M-31 2v-50q0-34 31-34t31 34V2z', '#A9713F')}${L('M-10-80V2M11-80V2', 4, '#7A4F33')}${C(18, -34, 4.5, '#FFCB45')}${[-84, 84].map((x) => P(`M${x - 13} -40v-24q0-14 13-14t13 14v24z`, '#5B4B9A')).join('')}${torre(-150, 150, 62, '#C9C2EC', '#F76B61')}${torre(150, 150, 62, '#C9C2EC', '#F76B61')}`)}
    ${R(0, h0 - 14, w, h - h0 + 14, 0, 'url(#chaoK)')}${P(`M${w * 0.46} ${h0 - 14}H${w * 0.54}Q${w * 0.56} ${h0 + (h - h0) * 0.4} ${w * 0.74} ${h}H${w * 0.26}Q${w * 0.44} ${h0 + (h - h0) * 0.4} ${w * 0.46} ${h0 - 14}z`, '#F3DCA6')}${v(
      9,
      (i) => {
        const y = h0 + 8 + (i * (h - h0)) / 9,
          k = i / 9
        return E(
          w * 0.5 + (i % 2 ? 1 : -1) * w * 0.03 * (1 + k * 3),
          y,
          10 + k * 26,
          4 + k * 8,
          '#E3C382',
        )
      },
    )}
    ${[
      [0.03, 1.15],
      [0.97, 1.2],
    ]
      .map(([x, s]) => arvore(w * x, h0 + 34, cel(w) ? s * 0.7 : s, '#54B56C', '#8AD48D'))
      .join('')}${flores(16, w, h, h0 + 10)}${tufo(10, w, h, h0, '#3F9150')}`
    },
  })
  Object.assign(OBSTACULO, {
    panelas: obs(
      `${R(12, 60, 92, 44, 10, '#F76B61')}${L('M4 74h10M102 74h10', 8)}${R(8, 52, 100, 12, 6, '#FF9A8B')}${R(26, 24, 66, 30, 8, '#5E95FF')}${L('M92 36h22', 8)}${R(22, 17, 74, 10, 5, '#A8C8FF')}${C(59, 12, 6, '#FFCB45')}`,
    ),
    boias: obs(
      `${E(62, 84, 52, 21, '#F76B61')}${E(62, 80, 20, 7, '#fff')}${L('M24 72l12 8M100 72l-12 8M30 98l9-9M94 98l-9-9', 8, '#fff')}${E(62, 48, 44, 18, '#5E95FF')}${E(62, 45, 17, 6, '#fff')}${L('M30 38l10 7M94 38l-10 7M36 60l8-8M88 60l-8-8', 7, '#fff')}`,
    ),
    malas: obs(
      `${R(6, 56, 70, 48, 9, '#5E95FF')}${L('M24 56v48M58 56v48', 4)}${P('M30 56V46h22v10')}${R(58, 34, 56, 70, 9, '#FF9150')}${P('M74 34V22h24v12')}${L('M70 52h32M70 68h32', 4)}`,
    ),
    areia: obs(
      `${P('M10 104l8-40h88l8 40z', '#F3CF86')}${R(16, 36, 24, 32, 3, '#F8DD9F')}${R(84, 36, 24, 32, 3, '#F8DD9F')}${R(48, 24, 28, 44, 3, '#F8DD9F')}${P('M54 104V88q0-9 8-9t8 9v16z', '#B98A4A')}${L('M62 24V4', 4)}${P('M62 4l20 7-20 8z', '#F76B61')}`,
    ),
    barril: obs(
      `${P('M24 14h76q14 45 0 90H24Q10 59 24 14z', '#D98544')}${L('M48 14q-8 45 0 90M76 14q8 45 0 90', 3.5, '#A9632E')}${P('M20 32h84l2 13H18zM18 74h88l-2 13H20z', '#8FA0C2')}`,
    ),
    caixasom: obs(
      `${R(24, 4, 76, 100, 10, '#3B4C7E')}${C(62, 30, 14, '#8FA0C2')}${C(62, 30, 5, '#FFCB45')}${C(62, 72, 23, '#8FA0C2')}${C(62, 72, 9, '#FFCB45')}`,
    ),
    vaso: obs(
      `${P('M46 8h32v12q30 16 26 46-6 30-24 38H44q-18-8-24-38-4-30 26-46z', '#D9744F')}${P('M21 56h82l-2 18H23z', '#2A3C66')}${L('M30 68l9-7 9 7 9-7 9 7 9-7 9 7 8-7', 3.5, '#FFE28A')}${R(40, 4, 44, 10, 5, '#E8916E')}`,
    ),
  })
  Object.assign(LUGAR, {
    cozinha: ['Cozinha', 'cesto', 'panelas', '#FFF6E6', '#D98544', 360],
    piscina: ['Piscina', 'cesto', 'boias', '#FFFFFF', '#5AB6E0', 330],
    quadra: ['Quadra', 'papelao', 'cone', '#FFF1D6', '#C2703A', 350],
    cidade: ['Cidade', 'carga', 'cone', '#F4F7FC', '#8C9BB7', 340],
    estacao: ['Estação de trem', 'carga', 'malas', '#FFF3C9', '#7E8FB3', 340],
    praca: ['Praça', 'cesto', 'arbusto', '#FFFFFF', '#A79CCB', 350],
    montanha: ['Montanha', 'cesto', 'pedra', '#F6EBCF', '#9C8A5E', 360],
    praia: ['Praia', 'cesto', 'areia', '#FFF6DC', '#D0A050', 350],
    laboratorio: ['Laboratório', 'metal', 'barril', '#FFFFFF', '#8FB4F5', 360],
    estudio: ['Estúdio de gravação', 'metal', 'caixasom', '#FFF0D9', '#7C6BF0', 350, 1],
    museu: ['Museu', 'papelao', 'vaso', '#FFF7E6', '#C99A5B', 360],
    castelo: ['Castelo', 'cesto', 'barril', '#FFF1D6', '#B9A06A', 350],
  })
  const NO_CAMINHO = {
    pedra: ['pedra', 'bateu na pedra'],
    feno: ['feno', 'bateu no feno'],
    arbusto: ['um arbusto', 'bateu no arbusto'],
    coral: ['coral', 'bateu no coral'],
    cone: ['um cone', 'bateu no cone'],
    livros: ['uma pilha de livros', 'bateu nos livros'],
    blocos: ['blocos', 'bateu nos blocos'],
    latas: ['latas de tinta', 'bateu nas latas'],
    pneus: ['pneus', 'bateu nos pneus'],
    poltrona: ['uma poltrona', 'bateu na poltrona'],
    panelas: ['panelas', 'bateu nas panelas'],
    boias: ['boias', 'bateu nas boias'],
    malas: ['malas', 'bateu nas malas'],
    areia: ['um castelo de areia', 'bateu no castelo'],
    barril: ['um barril', 'bateu no barril'],
    caixasom: ['uma caixa de som', 'bateu na caixa de som'],
    vaso: ['um vaso antigo', 'bateu no vaso'],
    agua: ['água no chão', 'parou na água'],
    chuva: ['chuva', 'parou na chuva'],
    tempestade: ['uma tempestade', 'parou na tempestade'],
    vento: ['muito vento', 'parou no vento'],
    nuvem: ['uma nuvem', 'parou na nuvem'],
    garrafa: ['uma garrafa', 'bateu na garrafa'],
    almofada: ['uma almofada', 'bateu na almofada'],
  }
  return {
    CAIXA,
    LUGAR,
    OBSTACULO,
    NO_CAMINHO,
    coruja,
    loco,
    vagao,
    moeda,
    toco,
    peixe,
    maca,
    melancia,
    CORES,
  }
})()
export const illustrations = {
  ...props,
  feicao,
  tenis,
  CENARIO,
  MARCA,
  traco,
  R,
  P,
  E,
  C,
  em,
  estrela,
  festa,
  aviao,
  robo,
  gato,
  braco,
  mao,
  tenisSolto,
  dino,
  pedra,
  bau,
  caixote,
  esteira,
  ninho,
  banco,
}
