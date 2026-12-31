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
  ${cara === 'tonto' ? L('M40 48l12 12M52 48 40 60M78 48l12 12M90 48 78 60', 5, '#FFE28A') + L('M54 70q5-6 10 0t10 0', 4, '#FFE28A') : cara === 'festa' ? L('M38 56q8-12 16 0M76 56q8-12 16 0', 5, '#7CF3FF') + P('M54 62h22q-2 12-11 12T54 62z', '#7CF3FF', SEM) : E(46, 54, 7, 9, '#7CF3FF', SEM) + E(84, 54, 7, 9, '#7CF3FF', SEM) + C(48, 51, 2.6, '#fff', SEM) + C(86, 51, 2.6, '#fff', SEM) + L('M56 67q9 7 18 0', 4, '#7CF3FF')}</g>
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

export const illustrations = {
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
