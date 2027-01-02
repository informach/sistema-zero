/** As ilustrações da rotina (560 × 448): sempre uma criança fazendo a ação, uma ideia por desenho, fundo liso.
    A mesma cena serve para qualquer criança: ROT[cena](quem). Quem olha é a criança; por isso nada aqui pode dar dúvida sem o nome embaixo. */
import { C, E, P, R, tenis, traco } from '../../vilao-em-aliado-2026-12-30/gen/arte-treino.mjs'
import { feicao } from '../../vilao-em-aliado-2026-12-30/gen/feicao.mjs'

const T = '#142d53',
  SEM = 'stroke="none"',
  L = (d, w = 6, c = T, x = '') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`,
  espelho = (x) => `<g transform="translate(300 0) scale(-1 1)">${x}</g>`,
  PT = '#33293F',
  CA = '#7A4B3A'
/* ── cabelos, no mesmo lugar da cabeça das crianças das atividades ── */
const LISO = (c, b) =>
  P(
    'M59 130q-12-98 91-98t91 98q-7-12-12-34-10 9-21-5-14 13-28 2-14 12-30 1-14 11-28-1-14 12-26 0-12 12-22 5-8 18-25 32z',
    c,
  ) + L('M88 64q12-14 32-17', 6, b)
const CRESPO = P(
    'M66 118q-14-54 2-74 6-20 28-16 12-16 30-6 14-14 32-2 18-10 30 6 22-4 28 16 20 22 16 76-6-26-20-36-62-14-126 0-14 10-20 36z',
    PT,
  ),
  CACHOS = L(
    'M84 54q6-8 12 0M108 44q6-8 12 0M134 40q6-8 12 0M160 40q6-8 12 0M184 46q6-8 12 0M206 58q6-8 12 0M100 66q6-8 12 0M128 60q6-8 12 0M156 60q6-8 12 0M182 66q6-8 12 0',
    4.5,
    '#5C4B6B',
  )
const CHANEL = (c) => P('M54 120q-8-90 96-90t96 90l6 78q-10 18-36 10H84q-26 8-36-10z', c)
const FRANJA = (c, b) =>
  P('M58 134q-10-102 92-102t92 102q-6-30-20-46-36 2-70-24-34 28-72 24-16 16-22 46z', c) +
  L('M96 56q16-13 36-14', 6, b)
const PUFE = P(
  'M62 92q-26 6-36-12-20-6-12-28-10-20 12-30 8-20 30-14 20-10 32 8 20 4 16 26 8 18-8 30-10 22-34 20z',
  PT,
)
const TOUCA = P('M61 124q-6-88 89-88t89 88q-8-34-36-48-28 10-53-8-25 18-53 8-28 14-36 48z', PT)
const FRENTE_T = (c, b) =>
    P(
      'M58 138q-16-108 84-110 32-12 56 8 54 14 44 102-8-8-13-30-20 4-30-18-40 26-86 14-24 2-32 10-12 8-23 24z',
      c,
    ) + L('M92 62q20-18 50-20', 6, b),
  FRENTE_M = (c, b) =>
    P('M58 142q-12-110 92-110t92 110q-4-44-58-76-20 40-104 44-18 8-22 32z', c) +
    L('M102 52q18-10 40-10', 6, b),
  TRAS_M = (c) => P('M50 116q-10-92 100-92t100 92l14 116q-10 22-40 12H76q-30 10-40-12z', c)
/** Adolescentes, nos mesmos três tons: t1 a t3, rapaz; u1 a u3, moça. */
function teens() {
  const r = { teen: 1, roupa: '#4C5F8A', calca: '#2F3A57', tenis: '#E9EEF9' },
    m = { ...r, roupa: '#7A6A9E' }
  return {
    t1: { ...r, pele: '#FFD3AC', cab: CA, sob: CA, frente: FRENTE_T(CA, '#A66E54') },
    t2: { ...r, pele: '#DDA274', cab: PT, sob: PT, frente: FRENTE_T(PT, '#5C4B6B') },
    t3: { ...r, pele: '#9C5F42', cab: PT, sob: PT, frente: CRESPO + CACHOS },
    u1: {
      ...m,
      pele: '#FFD3AC',
      cab: '#B5652F',
      sob: '#8A4B2C',
      tras: TRAS_M('#B5652F'),
      frente: FRENTE_M('#B5652F', '#E09A5E'),
    },
    u2: {
      ...m,
      pele: '#DDA274',
      cab: PT,
      sob: PT,
      tras: TRAS_M(PT),
      frente: FRENTE_M(PT, '#5C4B6B'),
    },
    u3: {
      ...m,
      pele: '#9C5F42',
      cab: PT,
      sob: PT,
      tras: TRAS_M(PT),
      frente: FRENTE_M(PT, '#5C4B6B'),
    },
  }
}
/** Quem pode aparecer. Vem da idade e de menino ou menina; a família só acerta o tom. */
export const QUEM = {
  m1: {
    pele: '#FFD3AC',
    cab: CA,
    sob: CA,
    frente: LISO(CA, '#A66E54'),
    roupa: '#35B99A',
    calca: '#3A62B8',
    tenis: '#F76B61',
  },
  m2: {
    pele: '#DDA274',
    cab: PT,
    sob: PT,
    frente: LISO(PT, '#5C4B6B'),
    roupa: '#35B99A',
    calca: '#3A62B8',
    tenis: '#F76B61',
  },
  m3: {
    pele: '#9C5F42',
    cab: PT,
    sob: PT,
    frente: CRESPO + CACHOS,
    roupa: '#35B99A',
    calca: '#3A62B8',
    tenis: '#F76B61',
    bochecha: '#E8705F',
  },
  f1: {
    pele: '#FFD3AC',
    cab: '#B5652F',
    sob: '#8A4B2C',
    tras: CHANEL('#B5652F'),
    frente: FRANJA('#B5652F', '#E09A5E'),
    roupa: '#F4795B',
    calca: '#6D5BD0',
    tenis: '#35B99A',
  },
  f2: {
    pele: '#DDA274',
    cab: PT,
    sob: PT,
    tras: CHANEL(PT),
    frente: FRANJA(PT, '#5C4B6B') + C(214, 84, 12, '#FFCB45'),
    roupa: '#F4795B',
    calca: '#6D5BD0',
    tenis: '#35B99A',
  },
  f3: {
    pele: '#9C5F42',
    cab: PT,
    sob: PT,
    tras: PUFE + espelho(PUFE),
    frente: TOUCA + C(82, 66, 11, '#FFCB45') + C(218, 66, 11, '#FFCB45'),
    roupa: '#F4795B',
    calca: '#6D5BD0',
    tenis: '#35B99A',
    bochecha: '#E8705F',
  },
  ...teens(),
}
/* ── o rosto: o que ele tá fazendo aparece no olhar e na boca ── */
const rosto = (t, q, dx = 0, dy = 0) => {
  const dois = (f) => f(108) + f(192),
    olho = (h = 17, ly = 0) =>
      dois(
        (x) =>
          E(x, 132, q.teen ? 11 : 13, q.teen ? h - 4 : h, T, SEM) +
          C(x + 5, 126 + ly, 5, '#fff', SEM),
      ),
    sobr = (y = 105) => L(`M90 ${y}q14-8 30 0M180 ${y}q16-8 30 0`, 7, q.sob)
  const F = {
    feliz:
      olho() +
      sobr() +
      P('M126 165q24 7 48 0-3 25-24 25t-24-25z', '#8E2F3E') +
      P('M136 183q14-9 28 0-6 7-14 7t-14-7z', '#FF8F9C', SEM),
    calmo: olho() + sobr() + L('M130 170q20 15 40 0', 7),
    baixo:
      dois((x) => E(x, 140, 12, q.teen ? 11 : 14, T, SEM) + C(x + 3, 147, 4.6, '#fff', SEM)) +
      sobr(112) +
      L('M134 172q16 11 32 0', 7),
    sono: dois((x) => L(`M${x - 17} 136q17 14 34 0`, 7)) + sobr(112) + L('M138 173q12 9 24 0', 7),
    sente:
      dois((x) => L(`M${x - 17} 138q17-22 34 0`, 7.5)) +
      sobr(104) +
      P('M126 166q24 7 48 0-3 23-24 23t-24-23z', '#8E2F3E'),
    come: olho() + sobr() + E(150, 176, 19, 15, '#8E2F3E'),
    escova:
      dois((x) => L(`M${x - 17} 138q17-22 34 0`, 7.5)) +
      sobr(104) +
      P('M112 162q38 12 76 0-2 34-38 34t-38-34z', '#fff') +
      L('M116 177q34 9 68 0M137 167v26M163 167v26', 4, '#9FB4DE'),
  }
  F.grito =
    dois((x) => L(x < 150 ? `M${x - 16} 122l30 12-30 12` : `M${x + 16} 122l-30 12 30 12`, 7)) +
    L('M88 104l34 10M212 104l-34 10', 8, q.sob) +
    P('M118 162q32-10 64 0 8 42-32 42t-32-42z', '#8E2F3E') +
    P('M134 192q16-12 32 0-8 9-16 9t-16-9z', '#FF8F9C', SEM) +
    P(
      'M76 146q11 16 11 25a11 11 0 0 1-22 0q0-9 11-25zM226 146q11 16 11 25a11 11 0 0 1-22 0q0-9 11-25z',
      '#8FD6FF',
      'stroke-width="4"',
    )
  F.dor =
    dois((x) => L(x < 150 ? `M${x - 16} 124l28 10-28 10` : `M${x + 16} 124l-28 10 28 10`, 7)) +
    L('M90 112l32-10M210 112l-32-10', 7, q.sob) +
    L('M126 180q8-10 16 0t16 0 16 0', 6)
  F.cansado =
    dois(
      (x) =>
        E(x, 136, 12, 11, T, SEM) +
        C(x + 4, 139, 3.5, '#fff', SEM) +
        L(`M${x - 17} 127h34`, 7) +
        L(`M${x - 12} 156q12 7 24 0`, 4.5),
    ) +
    sobr(108) +
    L('M134 180q16-10 32 0', 6)
  F.vazio =
    dois((x) => E(x, 140, 12, 13, T, SEM) + C(x + 3, 146, 4, '#fff', SEM)) +
    sobr(108) +
    L('M138 178h24', 6)
  if (['triste', 'brava', 'medo', 'duvida'].includes(t))
    return `<g transform="translate(${dx} ${dy})">${feicao(t, { sob: q.sob, bochecha: q.bochecha ?? '#FF8F86' })}</g>`
  return `<g transform="translate(${dx} ${dy})">${q.teen ? '' : E(86 - Math.min(0, dx), 166, 14, 10, q.bochecha ?? '#FF8F86', SEM + ' opacity=".55"') + E(214 - Math.max(0, dx) * 1.5, 166, 14, 10, q.bochecha ?? '#FF8F86', SEM + ' opacity=".55"')}${L('M144 151q6 6 12 0', 5)}${F[t]}</g>`
}
/** A cabeça em x,y. a: o que fica atrás do corpo. f: o resto. */
const cabeca = (q, x, y, s, t, o = {}) => {
  const k = q.teen ? 0.82 : 1,
    g = (z) =>
      `<g transform="translate(${x} ${y + 79 * s * (1 - k)}) rotate(${o.r ?? 0}) scale(${s * k}) translate(-150 -126)">${z}</g>`
  return {
    a: o.molhado ? '' : g(q.tras ?? ''),
    f: g(
      C(64, 142, 17, q.pele) +
        C(236, 142, 17, q.pele) +
        P('M64 126q0-80 86-80t86 80q0 86-86 86T64 126z', q.pele) +
        rosto(t, q, o.dx, o.dy) +
        q.frente +
        (o.cima ?? ''),
    ),
  }
}
/* ── corpo: braço e perna são uma curva com três pontos, e a manga é o começo dela ── */
const mistura = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
  curva = (a, c, b, t = 1) => {
    const c2 = mistura(a, c, t),
      f = mistura(c2, mistura(c, b, t), t)
    return `M${a.map((v) => v.toFixed(1))}Q${c2.map((v) => v.toFixed(1))} ${f.map((v) => v.toFixed(1))}`
  },
  membro = (d, w, f) => L(d, w + 12) + L(d, w, f)
const braco = (q, a, c, b, o = {}) => {
  const w = o.w ?? 25
  return (
    membro(curva(a, c, b), w, q.pele) +
    (o.nu ? '' : membro(curva(a, c, b, q.teen ? 0.86 : 0.45), w + 5, o.manga ?? q.roupa)) +
    (o.semMao ? '' : C(b[0], b[1], o.mao ?? 18, q.pele))
  )
}
const perna = (q, a, c, b, t = 1, w = 32) =>
  membro(curva(a, c, b), w - 4, q.pele) + membro(curva(a, c, b, t), w, q.calca)
const tronco = (q, x, y, h, o = {}) => {
  const l = o.l ?? 1,
    f = o.f ?? q.roupa
  return `<g transform="translate(${x} ${y}) scale(${l} 1)">${R(-17, -20, 34, 30, 6, q.pele)}${P(`M-46 0q14-8 29-7 17 17 34 0 15-1 29 7l9 ${h}q-55 13-110 0z`, f)}${q.teen || o.liso ? '' : P(`M-49 ${h * 0.42}q49 11 98 0l2 ${h * 0.2}q-51 11-102 0z`, '#fff', SEM + ' opacity=".85"')}${q.teen && !o.liso ? L('M-12 12v22M12 12v22', 4, '#fff') : ''}</g>`
}
const sapato = (x, y, s, f, vira) =>
  `<g transform="translate(${x} ${y}) scale(${vira ? -s : s} ${s})">${tenis(f)}</g>`
const sombra = (x, y, a) => E(x, y, a, a * 0.11, T, SEM + ' opacity=".13"')
const cena =
  (fundo, chao, x, nome) =>
  (o = {}) =>
    `<svg viewBox="0 0 560 448" role="img" aria-label="${nome}" preserveAspectRatio="xMidYMid slice" style="display:block;width:100%;height:100%;${o.st ?? ''}">${R(0, 0, 560, 448, 0, o.sobrio ? '#E6EBF4' : fundo, SEM)}${chao ? R(0, 372, 560, 76, 0, o.sobrio ? '#CDD6E6' : chao, SEM) : ''}${traco(x(o.q), 6)}</svg>`
const mesa = (y = 330, c = '#E8B36A') =>
  R(-20, y, 600, 220, 0, c) + R(-20, y, 600, 20, 0, '#F4CF9C')
const bloco = (x, y, s, f) =>
  R(x, y, s, s, 9, f) +
  R(x + s * 0.24, y + s * 0.24, s * 0.52, s * 0.52, 6, '#fff', SEM + ' opacity=".45"')
const gota = (x, y, s = 1) =>
  P(
    `M${x} ${y}q${10 * s} ${14 * s} ${10 * s} ${22 * s}a${10 * s} ${10 * s} 0 0 1-${20 * s} 0q0-${8 * s} ${10 * s}-${22 * s}z`,
    '#4FA3FF',
    'stroke-width="4"',
  )
const espuma = (l) => l.map(([x, y, r]) => C(x, y, r, '#fff', 'stroke-width="5"')).join('')
/* ── a criança inteira, a partir da cabeça em 0,0: ombros em 80, quadril em 190, pés em 310 ── */
const PERNAS = {
  0: () => '',
  pe: (q) =>
    perna(q, [-22, 186], [-25, 236], [-24, 288]) +
    perna(q, [22, 186], [25, 236], [24, 288]) +
    sapato(-9, 282, 0.64, q.tenis, 1) +
    sapato(9, 282, 0.64, q.tenis),
  anda: (q) =>
    perna(q, [-16, 186], [-34, 240], [-72, 276]) +
    `<g transform="rotate(24 -72 284)">${sapato(-92, 274, 0.64, q.tenis)}</g>` +
    perna(q, [16, 186], [52, 228], [48, 288]) +
    sapato(33, 282, 0.64, q.tenis),
  corre: (q) =>
    perna(q, [-16, 186], [-50, 232], [-106, 222]) +
    `<g transform="rotate(70 -110 222)">${sapato(-132, 212, 0.64, q.tenis)}</g>` +
    perna(q, [16, 186], [84, 200], [74, 268]) +
    sapato(60, 262, 0.64, q.tenis),
  chuta: (q) =>
    perna(q, [-16, 186], [-26, 240], [-24, 288]) +
    sapato(-9, 282, 0.64, q.tenis, 1) +
    perna(q, [18, 186], [70, 206], [112, 250]) +
    `<g transform="rotate(-24 112 256)">${sapato(98, 244, 0.64, q.tenis)}</g>`,
  pula: (q) =>
    perna(q, [-20, 186], [-70, 214], [-46, 258]) +
    perna(q, [20, 186], [70, 214], [46, 258]) +
    sapato(-30, 252, 0.64, q.tenis, 1) +
    sapato(30, 252, 0.64, q.tenis),
  senta: (q) =>
    perna(q, [-24, 190], [-36, 206], [-32, 262], 0.9, 36) +
    perna(q, [24, 190], [36, 206], [32, 262], 0.9, 36) +
    sapato(-17, 254, 0.64, q.tenis, 1) +
    sapato(17, 254, 0.64, q.tenis),
  x: (q) =>
    P('M-50 184q-56 6-60 42 0 34 46 30l64-20 64 20q46 4 46-30-4-36-60-42z', q.calca) +
    L('M0 236l-38-16M0 236l38-16', 5) +
    sapato(-64, 236, 0.74, q.tenis, 1) +
    sapato(64, 236, 0.74, q.tenis),
}
/** e e d: [curva x, curva y, mão x, mão y]. bf: os braços passam na frente da cabeça. meio: o que fica entre o corpo e os braços. */
const fig = (q, x, y, s, cara, o = {}) => {
  const h = cabeca(q, 0, 0, 1, cara, o),
    e = o.e ?? [-76, 140, -62, 186],
    d = o.d ?? [76, 140, 62, 186],
    bo = { manga: o.manga, nu: o.nu, w: o.w, mao: o.mao },
    be = o.semE
      ? ''
      : braco(o.longa ? { ...q, teen: 1 } : q, [-36, 97], [e[0], e[1]], [e[2], e[3]], bo),
    bd = o.semD
      ? ''
      : braco(o.longa ? { ...q, teen: 1 } : q, [36, 97], [d[0], d[1]], [d[2], d[3]], bo),
    b = (o.meio ?? '') + be + bd + (o.cimaMao ?? '')
  if (o.soBracos) return `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`
  return `<g transform="translate(${x} ${y}) ${o.gira ? `rotate(${o.gira})` : ''} scale(${o.vira ? -s : s} ${s})">${o.tras ?? ''}${h.a}${PERNAS[o.p ?? 'pe'](q)}${tronco(q, 0, 78, o.h ?? 112, { liso: o.liso, f: o.f })}${o.sobre ?? ''}${o.bf ? '' : b}${h.f}${o.bf ? b : ''}</g>`
}
/* ── os adultos têm a pele da criança quando são da família ── */
const LONGO = (c) => P('M52 120q-8-90 98-90t98 90l10 92q-14 20-42 10H84q-30 10-42-10z', c)
const adultoQ = (pele, o) => ({ teen: 1, pele, sob: PT, calca: '#33405F', tenis: '#33405F', ...o })
const GENTE = {
  mae: (q) =>
    adultoQ(q.pele, {
      tras: LONGO(q.cab),
      frente: FRANJA(q.cab, '#ffffff33'),
      sob: q.sob,
      roupa: '#F2B632',
    }),
  pai: (q) => adultoQ(q.pele, { frente: LISO(q.cab, '#ffffff33'), sob: q.sob, roupa: '#5B7FD6' }),
  vo: (q) =>
    adultoQ(q.pele, {
      sob: '#9AA3B8',
      roupa: '#B784D8',
      calca: '#6B5A94',
      tras: C(150, 28, 36, '#DCE2EE'),
      frente:
        FRANJA('#DCE2EE', '#fff') +
        `<g stroke="#4F46E5" stroke-width="7">${C(108, 132, 27)}${C(192, 132, 27)}</g>` +
        L('M135 130q15-8 30 0', 6, '#4F46E5'),
    }),
  enf: () =>
    adultoQ('#C58760', {
      tras: C(150, 26, 34, PT),
      frente: FRANJA(PT, '#5C4B6B'),
      roupa: '#35B99A',
      calca: '#35B99A',
    }),
  ter: () =>
    adultoQ('#E8B48A', {
      tras: LONGO('#8A4B2C'),
      frente: FRANJA('#8A4B2C', '#C27C50'),
      sob: '#8A4B2C',
      roupa: '#4FA3D9',
    }),
  moco: () => adultoQ('#9C5F42', { frente: LISO(PT, '#5C4B6B'), roupa: '#fff' }),
}
/* ── coisas que se repetem ── */
const janela = (x, y, noite, w = 124, h = 112) =>
  R(x, y, w, h, 12, noite ? '#22306B' : '#BFE7FF') +
  (noite
    ? P(
        `M${x + w * 0.66} ${y + 24}q-30 2-32 30t30 36q-46 5-51-32t53-34z`,
        '#FFE28A',
        'stroke-width="4"',
      ) +
      C(x + w - 22, y + 26, 4, '#fff', SEM) +
      C(x + w - 28, y + h - 24, 4, '#fff', SEM)
    : C(x + w / 2, y + h / 2, 25, '#FFD25A', 'stroke-width="4"') +
      L(
        [0, 45, 90, 135, 180, 225, 270, 315]
          .map((a) => {
            const r = (a * Math.PI) / 180
            return `M${(x + w / 2 + Math.cos(r) * 35).toFixed(1)} ${(y + h / 2 + Math.sin(r) * 35).toFixed(1)}L${(x + w / 2 + Math.cos(r) * 43).toFixed(1)} ${(y + h / 2 + Math.sin(r) * 43).toFixed(1)}`
          })
          .join(''),
        6,
        '#F2A516',
      ))
const relogio = (x, y, s = 44) =>
  C(x, y, s, '#fff') +
  L(`M${x} ${y}V${y - s * 0.58}M${x} ${y}l${s * 0.42} ${s * 0.22}`, 7) +
  [0, 90, 180, 270]
    .map((a) =>
      C(
        x + Math.cos((a * Math.PI) / 180) * s * 0.78,
        y + Math.sin((a * Math.PI) / 180) * s * 0.78,
        3,
        T,
        SEM,
      ),
    )
    .join('')
const vapor = (x, y) => L(`M${x} ${y}q-9-12 0-22t0-22M${x + 24} ${y}q-9-12 0-22t0-22`, 6, '#fff')
const maoG = (x0, y0, xc, yc, x, y, f, manga, w = 40) =>
  L(`M${x0} ${y0}Q${xc} ${yc} ${x} ${y}`, w + 12) +
  L(`M${x0} ${y0}Q${xc} ${yc} ${x} ${y}`, w, manga) +
  C(x, y, w * 0.62, f)
const capacete = (f) =>
  P('M54 112q-4-96 96-96t96 96q-96-30-192 0z', f) +
  L('M112 84q4-30 14-52M188 84q-4-30-14-52', 6, '#fff')
const fone = (f = '#8A7BEF') =>
  L('M54 128Q46 14 150 14t96 114', 24) +
  L('M54 128Q46 14 150 14t96 114', 12, f) +
  R(32, 110, 40, 66, 18, f) +
  R(228, 110, 40, 66, 18, f)
const clipe = (n, forma, x) =>
  `<clipPath id="ROTj${n}">${forma}</clipPath><g clip-path="url(#ROTj${n})">${x}</g>`

export {
  bloco,
  braco,
  C,
  CA,
  cabeca,
  capacete,
  clipe,
  E,
  espuma,
  FRANJA,
  fig,
  fone,
  GENTE,
  gota,
  janela,
  L,
  LISO,
  LONGO,
  maoG,
  membro,
  mesa,
  P,
  PT,
  perna,
  R,
  relogio,
  SEM,
  sapato,
  sombra,
  T,
  tronco,
  vapor,
}

const A = {}
A.blocos = [
  'Brincar de blocos',
  '#FFE9AE',
  '#F6CF78',
  (q) => {
    const h = cabeca(q, 188, 146, 0.98, 'feliz', { dx: 10 })
    return `${sombra(190, 420, 150)}${sombra(428, 420, 84)}${h.a}
${braco(q, [150, 240], [84, 290], [96, 352])}${tronco(q, 188, 226, 126)}
${P('M138 336q-56 6-60 42 0 34 46 30l64-20 64 20q46 4 46-30-4-36-60-42z', q.calca)}${L('M188 388l-38-16M188 388l38-16', 5)}
${sapato(118, 388, 0.8, q.tenis, 1)}${sapato(258, 388, 0.8, q.tenis)}
${bloco(388, 334, 80, '#F76B61')}${bloco(388, 254, 80, '#4C8DF0')}${bloco(388, 174, 80, '#FFCB45')}${P('M382 168l46-62 46 62z', '#35B99A')}
${h.f}${braco(q, [228, 244], [300, 268], [370, 152])}${bloco(28, 358, 52, '#B6A4F7')}`
  },
]
A.jogar = [
  'Jogar videogame',
  '#DCD3FF',
  '#BBAEF0',
  (q) => {
    const h = cabeca(q, 158, 148, 0.98, 'feliz', { dx: 14 })
    return `${sombra(160, 424, 150)}${R(300, 96, 244, 176, 16, '#33405F')}${R(316, 112, 212, 144, 8, '#8FD0FF')}${P('M316 216h66v-26h54v26h92v32q0 8-8 8H324q-8 0-8-8z', '#58C27D')}${C(478, 150, 16, '#FFCB45')}${C(412, 156, 13, '#FFCB45')}${R(340, 180, 28, 36, 8, '#F76B61')}${L('M349 194v1M360 194v1', 6)}
${P('M392 272h60l10 48h-80z', '#33405F')}${R(318, 318, 210, 86, 10, '#E8B36A')}${L('M423 322v78', 5)}
${P('M26 424q-20-120 60-140h146q80 24 60 140z', '#F7A35B')}${h.a}${tronco(q, 158, 228, 120)}
${P('M104 336q-46 10-44 46t46 32l52-14 52 14q46 4 46-32t-44-46z', q.calca)}${L('M158 400v-26', 5)}
${h.f}${braco(q, [118, 246], [58, 300], [112, 322], { semMao: 1 })}${braco(q, [198, 246], [258, 300], [204, 322], { semMao: 1 })}
${P('M106 300q52-16 104 0 26 8 30 46 0 24-22 20l-26-22h-68l-26 22q-22 4-22-20 4-38 30-46z', '#3B62D8')}${L('M122 312v22M111 323h22', 7, '#fff')}${C(190, 316, 7, '#FFCB45', 'stroke-width="3"')}${C(206, 328, 7, '#F76B61', 'stroke-width="3"')}${C(104, 338, 17, q.pele)}${C(212, 338, 17, q.pele)}`
  },
]
A.video = [
  'Ver um vídeo',
  '#CDEBFF',
  '',
  (q) => {
    const h = cabeca(q, 166, 158, 1.02, 'calmo', { dx: 14, dy: 5 })
    return `${h.a}${tronco(q, 166, 242, 120)}${mesa(338, '#6FA8DC')}${h.f}
${braco(q, [122, 262], [40, 330], [84, 226], { mao: 20 })}${braco(q, [210, 262], [286, 326], [250, 228], { mao: 20 })}
${P('M300 348l-22 18h262l-22-18z', '#4F87BD', SEM)}<g transform="rotate(-4 412 240)">${R(276, 124, 272, 226, 34, q.teen ? '#5B6B8F' : '#FF9F43')}${R(298, 146, 228, 182, 12, '#fff')}${R(308, 156, 196, 162, 6, '#FFE28A', 'stroke-width="4"')}${P('M310 268q48-38 98-8t94-8v56q0 8-8 8H318q-8 0-8-8z', '#58C27D', SEM)}${C(342, 190, 15, '#F4664F', SEM)}${C(515, 237, 5, '#9FB4DE', SEM)}${C(406, 232, 42, '#fff')}${P('M393 208v48l39-24z', '#F4664F')}</g>`
  },
]
A.licao = [
  'Fazer a lição',
  '#CFF2E4',
  '',
  (q) => {
    const h = cabeca(q, 250, 142, 1.02, 'baixo', { dy: 9, r: 3 })
    return `${h.a}${tronco(q, 250, 226, 120)}${mesa(322)}${h.f}
<g transform="rotate(-3 280 372)">${P('M130 334h142l10 8 10-8h142l26 92H104z', '#fff')}${L('M282 342v84', 5)}${L('M150 358h102M144 378h104M138 398h108', 6, '#9FB4DE')}${L('M312 358h70M312 378h44', 6, '#3B62D8')}</g>
${braco(q, [206, 246], [110, 300], [158, 350])}${braco(q, [294, 246], [410, 296], [372, 356])}
${L('M358 384l44-86', 24)}${L('M358 384l44-86', 13, '#FFCB45')}${L('M397 308l6-12', 13, '#FF8F9C')}${P('M349 400l3-22 15 7z', '#F4CF9C', 'stroke-width="4"')}${C(374, 352, 18, q.pele)}
${L('M478 300v-58M500 300v-72M520 300v-50', 17)}${L('M478 300v-58', 9, '#F76B61')}${L('M500 300v-72', 9, '#4C8DF0')}${L('M520 300v-50', 9, '#35B99A')}${P('M460 274h78l-6 74h-66z', '#B6A4F7')}`
  },
]
A.parque = [
  'Ir ao parquinho',
  '#BFE7FF',
  '#7CCB7F',
  (q) => {
    const h = cabeca(q, 268, 118, 0.84, 'feliz', { r: -5 })
    return `${sombra(300, 424, 230)}${L('M420 200V416M520 200V416', 26)}${L('M420 200V416M520 200V416', 14, '#4C8DF0')}${L('M424 250h92M424 300h92M424 350h92', 20)}${L('M424 250h92M424 300h92M424 350h92', 9, '#FFCB45')}
${P('M398 176h144v34H398z', '#4C8DF0')}${L('M420 176V92q0-24 50-24t50 24v84', 22)}${L('M420 176V92q0-24 50-24t50 24v84', 11, '#FFCB45')}
${P('M406 178Q300 190 218 322 180 384 30 384v36q176 4 222-72 74-118 154-128z', '#F76B61')}${L('M398 198Q300 214 232 332 196 396 50 402', 7, '#FFA79E')}
${h.a}${braco(q, [236, 204], [170, 190], [150, 110], { w: 22, mao: 16 })}<g transform="rotate(-7 268 240)">${tronco(q, 268, 186, 90, { l: 0.86 })}</g>
${perna(q, [264, 284], [190, 282], [150, 344], 0.55, 28)}${perna(q, [292, 284], [226, 300], [186, 364], 0.55, 28)}<g transform="rotate(-32 150 350)">${sapato(166, 334, 0.72, q.tenis, 1)}</g><g transform="rotate(-32 190 372)">${sapato(204, 352, 0.72, q.tenis, 1)}</g>
${h.f}${braco(q, [302, 206], [366, 190], [376, 108], { w: 22, mao: 16 })}`
  },
]
A.banho = [
  'Tomar banho',
  '#BDE6FA',
  '',
  (q) => {
    const h = cabeca(q, 250, 196, 1.06, 'sente', { molhado: 1 })
    return `${[0, 1, 2, 3, 4].map((i) => L(`M0 ${i * 92 + 40}h560`, 4, '#A3D6EF')).join('')}${[0, 1, 2, 3, 4, 5].map((i) => L(`M${i * 104 + 30} 0v448`, 4, '#A3D6EF')).join('')}
${L('M560 30H430q-30 0-40 22', 24)}${L('M560 30H430q-30 0-40 22', 12, '#C9D3E6')}<g transform="rotate(24 380 76)">${P('M316 88q0-36 64-36t64 36z', '#C9D3E6')}${R(308, 84, 144, 18, 9, '#8FA0C2')}</g>
${L('M330 84l-34 42M352 104l-26 46M380 118l-28 60M408 132l-26 66M432 144l-22 62M322 166l-12 34M350 206l-16 56M384 226l-14 50M414 236l-14 50M366 300l-8 34', 8, '#4FA3FF')}<g transform="translate(-34 14)">
${P('M168 308q20-24 64-26h36q44 2 64 26l16 160H152z', q.pele)}${R(230, 268, 40, 30, 8, q.pele, SEM)}
${h.f}${braco(q, [182, 322], [72, 268], [158, 116], { nu: 1, w: 30, mao: 21 })}${braco(q, [318, 322], [424, 268], [344, 120], { nu: 1, w: 30, mao: 21 })}
${espuma([
  [176, 116, 25],
  [326, 118, 25],
  [206, 86, 32],
  [296, 86, 32],
  [251, 70, 38],
  [252, 110, 25],
  [214, 118, 20],
  [290, 118, 20],
])}${espuma([
  [166, 300, 17],
  [190, 318, 13],
  [322, 306, 15],
])}</g>${L('M286 116l-16 24M316 128l-14 24M244 96l-14 16', 8, '#4FA3FF')}
${R(-10, 362, 580, 100, 0, '#EAF8FF')}${R(-10, 356, 580, 18, 0, '#8FA0C2')}${L('M60 398l-22 34M100 392l-34 52M470 396l-24 38', 7, '#fff')}${gota(500, 300, 1.1)}${gota(76, 316)}${gota(440, 296)}`
  },
]
A.comer = [
  'Comer',
  '#FFDDBF',
  '',
  (q) => {
    const h = cabeca(q, 266, 140, 1.04, 'come')
    return `${h.a}${tronco(q, 266, 224, 120)}${mesa(326)}${h.f}
${E(266, 372, 138, 44, '#fff')}${E(266, 366, 104, 29, '#E4F1FF', 'stroke-width="4"')}${P('M176 364q4-40 48-40t48 40q-46 14-96 0z', '#FFFDF2')}${L('M200 346h7M222 338h7M240 350h7M218 356h7', 5, '#C9B98C')}${P('M264 368q2-32 42-30t42 28q-38 16-84 2z', '#8A4B2C')}${L('M288 354h9M310 350h9M322 360h8', 6, '#C98A6B')}${P('M316 346q10-26 30-14 20-10 22 10-4 18-30 18z', '#58C27D')}${C(338, 350, 13, '#F76B61')}
${braco(q, [222, 244], [110, 300], [136, 356])}${braco(q, [310, 244], [440, 300], [384, 238])}
<g transform="translate(16 ${q.teen ? 18 : 4})">${L('M368 234L300 198', 18)}${L('M368 234L300 198', 8, '#C9D3E6')}<g transform="rotate(28 290 190)">${E(290, 190, 26, 16, '#C9D3E6')}${P('M268 186q6-20 22-20t22 20z', '#FFFDF2', 'stroke-width="5"')}</g></g>${C(386, 240, 18, q.pele)}
${P('M462 268h70l-9 96h-52z', '#DDF3FF')}${P('M467 300h60l-6 64h-48z', '#FF9F43')}`
  },
]
A.dentes = [
  'Escovar os dentes',
  '#C5F0E8',
  '',
  (q) => {
    const h = cabeca(q, 246, 186, 1.3, 'escova')
    return `${h.a}${tronco(q, 246, 300, 160, { l: 1.75 })}${h.f}
${braco(q, [172, 334], [110, 380], [118, 450], { w: 32, semMao: 1 })}${braco(q, [316, 334], [486, 396], [456, 268], { w: 32, mao: 24 })}
<g transform="translate(0 ${q.teen ? 14 : 0})">${L('M284 262L520 262', 30)}${L('M284 262L520 262', 17, '#F4664F')}${P('M222 226h74v30h-74z', '#fff')}${L('M238 228v24M254 228v24M270 228v24M284 228v24', 4, '#4C8DF0')}${L('M222 262h74', 30)}${L('M222 262h74', 17, '#F4664F')}
${C(462, 268, 25, q.pele)}${L('M446 258q14-6 30 0M446 270q14-6 30 0', 4.5)}
${espuma([
  [214, 272, 17],
  [238, 284, 14],
  [196, 252, 11],
  [304, 246, 12],
])}</g>${espuma([
      [112, 286, 12],
      [92, 254, 8],
    ])}
${P('M-10 392h580v70H-10z', '#fff')}${L('M0 412h560', 5, '#B9CCE6')}${P('M10 318h66l-7 78H17z', '#8FD3FF')}${L('M34 318l-8-56', 20)}${L('M34 318l-8-56', 10, '#FFCB45')}`
  },
]
A.dormir = [
  'Dormir',
  '#3D4F8C',
  '',
  (q) => {
    const h = cabeca(q, 250, 222, 0.98, 'sono', { r: -7 })
    return `${R(388, 34, 140, 130, 14, '#22306B')}${P('M478 62q-34 2-36 34t34 40q-52 6-58-36t60-38z', '#FFE28A')}${[
      [504, 62],
      [500, 134],
      [410, 56],
    ]
      .map(([x, y]) => C(x, y, 5, '#fff', SEM))
      .join('')}
${R(40, 130, 420, 250, 34, '#C98A4B')}${R(66, 154, 368, 200, 22, '#E8B36A')}${P('M84 210q0-40 44-40h246q44 0 44 40v66q0 34-44 34H128q-44 0-44-34z', '#fff')}${h.a}${h.f}
${P('M30 318q104-34 220-26t220 26v140H30z', '#7C8CF0')}${P('M30 318q104-34 220-26t220 26v34q-110-26-220-32T30 352z', '#E4E8FF')}${[
  [110, 404],
  [210, 380],
  [310, 404],
  [410, 384],
]
  .map(([x, y]) => C(x, y, 12, '#fff', SEM + ' opacity=".6"'))
  .join('')}
${q.teen ? '<g display="none">' : '<g>'}${C(366, 246, 15, '#C98A4B')}${C(414, 246, 15, '#C98A4B')}${C(390, 272, 36, '#E0A866')}${E(390, 284, 15, 11, '#F7DDB5', 'stroke-width="4"')}${L('M376 266h.5M404 266h.5', 9)}${C(390, 280, 3.5, T, SEM)}</g>
${braco(q, [318, 330], [350, 300], [378, 312], { w: 22, mao: 16 })}
${L('M214 52h34l-34 42h34M268 24h26l-26 32h26', 9, '#fff')}`
  },
]
A.tenis = [
  'Calçar o tênis',
  '#FFD9DF',
  '#F3B3BE',
  (q) => {
    const h = cabeca(q, 176, 136, 0.98, 'baixo', { dx: 12, dy: 10, r: 9 })
    return `${sombra(260, 424, 230)}${R(52, 318, 210, 30, 8, '#E8B36A')}${L('M80 352v62M234 352v62', 22)}${L('M80 352v62M234 352v62', 10, '#C98A4B')}
${h.a}${perna(q, [150, 318], [214, 318], [206, 400], 0.8, 32)}${P('M190 382h34v16q34 2 34 24h-68z', '#fff')}
<g transform="rotate(9 176 320)">${tronco(q, 168, 218, 102)}</g>${perna(q, [200, 312], [338, 228], [352, 352], 0.84, 36)}
${P('M328 322h48v28h-48z', '#fff')}${sapato(324, 346, 1.5, q.tenis)}${h.f}
${braco(q, [136, 236], [210, 330], [322, 346], { mao: 17 })}${braco(q, [218, 240], [320, 250], [392, 338], { mao: 17 })}
${L('M388 344q22-34 40-12M392 340q40-10 34 20', 14)}${L('M388 344q22-34 40-12M392 340q40-10 34 20', 6, '#fff')}${sapato(470, 358, 1.2, q.tenis)}`
  },
]
const adulto = (x, y, s, o = {}) =>
  cabeca(
    {
      teen: 1,
      pele: o.pele ?? '#C58760',
      sob: PT,
      tras: o.coque ? C(150, 26, 34, PT) : '',
      frente: o.coque
        ? P('M60 130q-10-98 90-98t90 98q-10-44-46-58-34 14-88 0-34 16-46 58z', PT)
        : LISO(PT, '#5C4B6B'),
    },
    x,
    y,
    s,
    o.t ?? 'calmo',
    o,
  )
A.carro = [
  'Ir de carro',
  '#CBE9FF',
  '#8C9AB8',
  (q) => {
    const k = cabeca(q, 206, 170, 0.72, 'feliz', { dx: 8 }),
      a = adulto(356, 176, 0.68, { dx: 12 })
    return `${L('M20 424h80M170 424h80M320 424h80M470 424h80', 9, '#fff')}${P('M70 232q14-150 70-166 130-26 244 0 40 10 84 166z', '#F2604F')}${P('M104 226q10-112 44-124 62-14 134-14v138z', '#E3F5FF')}${P('M304 88q62 0 78 14 22 18 48 124H304z', '#E3F5FF')}
<clipPath id="ROTj"><path d="M104 226q10-112 44-124 62-14 134-14v138zM304 88q62 0 78 14 22 18 48 124H304z"/></clipPath><g clip-path="url(#ROTj)">${R(132, 196, 40, 60, 14, '#6B7AA3')}${k.a}${tronco(q, 206, 228, 60, { l: 0.8 })}${L('M180 226l52 50', 15)}${L('M180 226l52 50', 7, '#33405F')}${k.f}${a.a}${tronco({ pele: '#C58760', roupa: '#7C8CF0', teen: 1 }, 356, 230, 60, { l: 0.8, liso: 1 })}${a.f}</g>
${P('M104 226q10-112 44-124 62-14 134-14v138zM304 88q62 0 78 14 22 18 48 124H304z', 'none')}
${P('M24 262q4-34 46-36h400q60 6 70 60l4 62q0 22-22 22H42q-22 0-22-22z', '#F76B61')}${L('M293 232v130', 5)}${L('M238 262h32M408 262h32', 9)}${P('M500 264q30 4 36 36h-36z', '#FFE28A')}${R(20, 268, 24, 34, 6, '#FFB3A8')}${R(14, 336, 536, 22, 11, '#C9D3E6')}
${[136, 434].map((x) => C(x, 368, 50, '#33405F') + C(x, 368, 23, '#E9EEF9')).join('')}`
  },
]
A.medico = [
  'Ir ao médico',
  '#D3F1EC',
  '#A9DCD3',
  (q) => {
    const k = cabeca(q, 158, 148, 0.86, 'calmo', { dx: 12 }),
      a = adulto(402, 112, 0.92, { coque: 1, dx: -14, t: 'feliz' }),
      pa = { pele: '#C58760', roupa: '#fff', teen: 1 }
    return `${sombra(290, 424, 250)}${R(474, 30, 66, 66, 14, '#fff')}${L('M507 46v34M490 63h34', 13, '#35B99A')}
${a.a}${P('M342 196q20-12 42-12 18 20 36 0 26 0 44 12 18 90 22 196H330q-6-106 12-196z', '#fff')}${P('M384 184q18 20 36 0l-6 44h-24z', '#35B99A')}${L('M402 230v158', 5)}${R(428, 302, 36, 34, 6, '#E9F2FF', 'stroke-width="5"')}${L('M370 392v12M434 392v12', 36)}${L('M370 392v12M434 392v12', 24, '#33405F')}${P('M348 424q0-22 24-22t20 22zM412 424q-4-22 20-22t24 22z', '#33405F')}
${R(36, 312, 250, 34, 10, '#4C8DF0')}${P('M58 346h206v66H58z', '#E9EEF9')}
${k.a}${tronco(q, 158, 218, 100, { l: 0.92 })}${braco(q, [122, 236], [70, 284], [96, 318], { w: 22, mao: 16 })}${perna(q, [136, 316], [190, 312], [174, 378], 0.6, 28)}${perna(q, [182, 316], [240, 312], [226, 378], 0.6, 28)}${sapato(158, 368, 0.78, q.tenis)}${sapato(212, 368, 0.78, q.tenis)}
${k.f}${a.f}${braco(pa, [350, 222], [292, 318], [204, 272], { w: 26, manga: '#fff' })}${L('M374 194q-28 62 12 74 48 6 44-74', 8, '#33405F')}${L('M386 268q-70 50-188 4', 8, '#33405F')}${C(190, 268, 17, '#C9D3E6')}${C(206, 274, 15, '#C58760')}`
  },
]
let K = 0
/** ROT.banho('m2') → o desenho. Adolescente: fundo neutro. */
export const ROT = {},
  NOME_ROT = {},
  COR_ROT = {}
export const registra = (lista) => {
  for (const [id, [nome, f, c, x]] of Object.entries(lista)) {
    if (ROT[id]) throw Error('desenho repetido: ' + id)
    NOME_ROT[id] = nome
    COR_ROT[id] = f
    ROT[id] = (quem = 'm2', o = {}) =>
      cena(
        f,
        c,
        x,
        nome,
      )({ ...o, q: QUEM[quem], sobrio: f !== '#3D4F8C' && QUEM[quem].teen }).replaceAll(
        'ROTj',
        'rj' + K++,
      )
  }
}
registra(A)
/** O rosto de quem aparece, para a escolha. */
export const caraRot = (quem, s = 72) => {
  const q = QUEM[quem],
    h = cabeca(q, 60, q.teen ? 54 : 66, q.teen ? 0.55 : 0.46, 'feliz')
  return `<svg viewBox="0 0 120 120" width="${s}" height="${s}" aria-hidden="true" style="display:block;flex:none">${traco(h.a + h.f, 10)}</svg>`
}
