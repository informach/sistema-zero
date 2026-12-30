/**
 * Os desenhos do computador das atividades: a figura de um arquivo, de uma notícia, de uma resposta
 * ou de um produto. Flat 2D, sem contorno preto, numa caixa de 120 por 120. O conteúdo só cita o
 * nome; nenhuma missão traz desenho de fora.
 */
const R = (x: number, y: number, w: number, h: number, r: number, c: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const C = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const P = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`
const L = (d: string, c: string, w = 5) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const G = (x: number, y: number, s: number, dentro: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${dentro}</g>`
const vez = (n: number, desenho: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => desenho(i)).join('')
/** Uma volta de pontas iguais: os raios do sol, as pétalas. */
const roda = (n: number, dentro: string) =>
  vez(n, (i) => `<g transform="rotate(${(360 / n) * i} 60 60)">${dentro}</g>`)

const NUVEM = (c: string) =>
  C(38, 62, 20, c) + C(62, 48, 26, c) + C(86, 62, 18, c) + R(20, 60, 82, 22, 11, c)
const GOTA = (x: number, y: number) => P(`M${x} ${y}q9 12 9 18a9 9 0 0 1-18 0q0-6 9-18z`, '#4c9bff')
const CEU = (c: string, dentro: string) => R(4, 4, 112, 112, 14, c) + dentro
const CHAO = (c: string) => P('M4 84h112v18q0 14-14 14H18q-14 0-14-14z', c)
const ARVORE = (x: number, y: number, s: number) =>
  G(
    x,
    y,
    s,
    R(-6, -26, 12, 30, 4, '#8a5a33') +
      C(-14, -36, 18, '#3f9e5b') +
      C(14, -36, 18, '#3f9e5b') +
      C(0, -52, 22, '#56b970'),
  )

const DESENHOS = {
  /* ── bichos e brinquedos ── */
  passaro: G(
    60,
    60,
    1.5,
    '<circle cx="0" cy="4" r="26" fill="#6fa8ff"/><g><path d="M24 0l14 6-14 6z" fill="#ffb020"/><circle cx="10" cy="-4" r="4.5" fill="#0f1a33"/></g><path d="M-22 6q-10 14 8 18q6-10-8-18z" fill="#3f7fe0"/>',
  ),
  peixe: G(
    60,
    60,
    1.5,
    '<g transform="scale(-0.9 0.9)"><path d="M-34 0c12-18 40-18 50 0-10 18-38 18-50 0z" fill="#4fc3f7"/><path d="M16 0l16-14v28z" fill="#4fc3f7"/><g><circle cx="-18" cy="-3" r="4" fill="#0f1a33"/></g></g>',
  ),
  gato: G(
    60,
    60,
    1.5,
    '<circle cx="0" cy="6" r="30" fill="#ffb347"/><path d="M-26-10l6-26 16 16M26-10l-6-26-16 16" fill="#ffb347"/><g><circle cx="-3" cy="2" r="5" fill="#0f1a33"/><circle cx="16" cy="2" r="5" fill="#0f1a33"/><path d="M2 16q6 6 12 0" stroke="#0f1a33" stroke-width="3" fill="none"/></g>',
  ),
  sapo: G(
    60,
    60,
    1.5,
    '<ellipse cx="0" cy="10" rx="32" ry="22" fill="#5cc35c"/><circle cx="-14" cy="-12" r="11" fill="#5cc35c"/><circle cx="14" cy="-12" r="11" fill="#5cc35c"/><g><circle cx="-9" cy="-13" r="4.5" fill="#0f1a33"/><circle cx="19" cy="-13" r="4.5" fill="#0f1a33"/><path d="M-4 14q12 8 24 0" stroke="#0f1a33" stroke-width="3" fill="none"/></g>',
  ),
  cachorro: G(
    60,
    60,
    1.5,
    '<ellipse cx="-26" cy="0" rx="9" ry="18" fill="#8a5a2b"/><ellipse cx="26" cy="0" rx="9" ry="18" fill="#8a5a2b"/><circle cx="0" cy="4" r="26" fill="#c98b4f"/><ellipse cx="8" cy="12" rx="7" ry="5" fill="#0f1a33"/><g><circle cx="-3" cy="-2" r="4.5" fill="#0f1a33"/><circle cx="15" cy="-2" r="4.5" fill="#0f1a33"/><path d="M2 21q6 4 12 0" stroke="#0f1a33" stroke-width="3" fill="none"/></g>',
  ),
  foguete: G(
    60,
    60,
    1.5,
    '<g transform="rotate(25)"><path d="M-10 6l-12 14h12zM10 6l12 14h-12z" fill="#ff5a5a"/><path d="M0-36c14 12 16 34 10 52h-20c-6-18-4-40 10-52z" fill="#f2f4f8" stroke="#8a97ab" stroke-width="2"/><g><circle cx="0" cy="-8" r="7" fill="#4fc3f7" stroke="#8a97ab" stroke-width="2"/></g></g>',
  ),
  estrela: G(
    60,
    60,
    1.5,
    '<g transform="scale(0.9)"><path d="M0-30l8.7 17.6 19.5 2.8-14.1 13.7 3.3 19.4L0 14.4l-17.4 9.1 3.3-19.4L-28.2-9.6l19.5-2.8z" fill="#ffd34d" stroke="#e0a800" stroke-width="2"/><g><circle cx="1" cy="-1" r="3" fill="#0f1a33"/><circle cx="10" cy="-1" r="3" fill="#0f1a33"/></g></g>',
  ),
  robo: G(
    60,
    60,
    1.5,
    '<path d="M0-18v-12" stroke="#6b7a90" stroke-width="3"/><circle cx="0" cy="-32" r="5" fill="#ff5a5a"/><rect x="-26" y="-18" width="52" height="44" rx="8" fill="#b8c4d6" stroke="#6b7a90" stroke-width="2"/><g><rect x="-9" y="-6" width="10" height="10" rx="2" fill="#0f1a33"/><rect x="11" y="-6" width="10" height="10" rx="2" fill="#0f1a33"/><rect x="-6" y="12" width="24" height="5" rx="2" fill="#6b7a90"/></g>',
  ),
  lampada: G(
    60,
    60,
    1.5,
    '<path d="M-14 8a20 20 0 1 1 28 0v10h-28z" fill="#ffe680" stroke="#e0a800" stroke-width="2"/><rect x="-12" y="20" width="24" height="12" rx="3" fill="#8a97ab"/><g><circle cx="1" cy="-8" r="3.5" fill="#0f1a33"/><circle cx="11" cy="-8" r="3.5" fill="#0f1a33"/></g>',
  ),
  tartaruga:
    P('M20 78q2-42 42-42t42 42z', '#3f9e5b') +
    P('M44 74l8-22h18l8 22zM30 74q2-12 10-18M94 74q-2-12-10-18', '#56b970') +
    C(104, 70, 12, '#9ad66f') +
    C(108, 67, 3, '#0f1a33') +
    R(28, 78, 16, 14, 7, '#9ad66f') +
    R(78, 78, 16, 14, 7, '#9ad66f'),
  borboleta:
    P('M58 58C40 18 8 24 14 48s28 22 44 10zM62 58c18-40 50-34 44-10s-28 22-44 10z', '#ff9bc4') +
    P('M58 62c-26-4-36 16-24 30s24-6 24-30zM62 62c26-4 36 16 24 30s-24-6-24-30z', '#a37bff') +
    R(56, 40, 8, 48, 4, '#26324c') +
    L('M58 40q-4-12-12-14M62 40q4-12 12-14', '#26324c', 3),
  ovelha:
    vez(7, (i) => C(34 + i * 9, 50 + (i % 2) * 10, 15, '#dbe4f2')) +
    vez(5, (i) => C(38 + i * 10, 72, 14, '#e8eef8')) +
    R(38, 80, 9, 22, 4, '#46536e') +
    R(72, 80, 9, 22, 4, '#46536e') +
    P('M84 50q22-6 22 12t-16 16q-10-2-10-14z', '#46536e') +
    C(96, 60, 3, '#fff'),
  bola:
    C(60, 60, 46, '#dce5f3') +
    P(
      'M60 40l19 14-7 22H48l-7-22zM60 14l14 8-14 10-14-10zM104 50l2 18-14 6-6-16zM16 50l-2 18 14 6 6-16zM36 100l4-16 14 2 2 18zM84 100l-4-16-14 2-2 18z',
      '#26324c',
    ),
  barco:
    P('M14 76h92l-14 24H28z', '#d8453b') +
    R(56, 18, 7, 58, 3, '#8a5a33') +
    P('M66 22l34 46H66z', '#fff') +
    P('M53 32v36H26z', '#ffc93d') +
    L('M8 108q13-9 26 0t26 0 26 0 26 0', '#4c9bff', 6),
  carro:
    P('M30 46q4-14 18-14h26q10 0 16 14z', '#7cc4ff') +
    R(10, 46, 100, 34, 14, '#e4574a') +
    C(34, 82, 14, '#26324c') +
    C(86, 82, 14, '#26324c') +
    C(34, 82, 6, '#c9d4e6') +
    C(86, 82, 6, '#c9d4e6') +
    R(98, 54, 10, 9, 4, '#ffe08a'),
  onibus:
    R(8, 30, 104, 58, 12, '#ffb020') +
    vez(4, (i) => R(16 + i * 21, 40, 17, 18, 4, '#d8efff')) +
    R(100, 40, 8, 34, 3, '#d8efff') +
    R(8, 66, 88, 6, 0, '#d98a00') +
    C(34, 90, 12, '#26324c') +
    C(86, 90, 12, '#26324c'),
  bicicleta:
    `<circle cx="30" cy="78" r="21" fill="none" stroke="#26324c" stroke-width="6"/><circle cx="90" cy="78" r="21" fill="none" stroke="#26324c" stroke-width="6"/>` +
    L('M30 78l18-34h28l14 34M48 44l14 34h-32M62 78l14-34M42 40h14M76 44l-4-14h12', '#e4574a', 6),
  robozinho:
    L('M60 24V12', '#8ea0be', 5) +
    C(60, 10, 6, '#ffc02e') +
    R(26, 24, 68, 46, 14, '#6fa8ff') +
    C(46, 46, 9, '#fff') +
    C(74, 46, 9, '#fff') +
    C(46, 46, 4, '#0f1a33') +
    C(74, 46, 4, '#0f1a33') +
    R(34, 74, 52, 34, 10, '#3f7fe0') +
    R(16, 78, 14, 22, 7, '#8ea0be') +
    R(90, 78, 14, 22, 7, '#8ea0be'),
  chaveiro:
    `<circle cx="42" cy="42" r="22" fill="none" stroke="#d98a00" stroke-width="11"/>` +
    L('M58 58l40 40M82 82l12-12M94 94l10-10', '#ffb020', 11),

  /* ── o tempo ── */
  sol:
    roda(10, R(56, 4, 8, 18, 4, '#ffb020')) + C(60, 60, 32, '#ffcf3f') + C(52, 50, 12, '#ffe27a'),
  chuva: NUVEM('#8ea6c8') + GOTA(38, 88) + GOTA(62, 92) + GOTA(86, 88),
  nuvem: G(0, 8, 1, C(84, 34, 20, '#ffcf3f') + NUVEM('#c9d8ee')),
  vento: L(
    'M12 44h58q16 0 16-13T72 18q-9 0-11 8M12 64h78q16 0 16 13T92 90q-10 0-12-9M12 84h42',
    '#6f94c9',
    8,
  ),
  neve: roda(6, L('M60 60V14M60 30l-10-9M60 30l10-9', '#6fb6f2', 6)),
  lua:
    C(60, 60, 46, '#ffe9a8') +
    C(44, 44, 9, '#f2d27a') +
    C(76, 58, 12, '#f2d27a') +
    C(52, 80, 7, '#f2d27a'),
  termometro:
    R(48, 10, 24, 74, 12, '#e6edf8') +
    C(60, 90, 20, '#e4574a') +
    R(55, 38, 10, 52, 5, '#e4574a') +
    L('M78 26h12M78 42h12M78 58h12', '#8ea0be', 4),

  /* ── lugares ── */
  casa:
    P('M60 14l50 42H10z', '#d8453b') +
    R(22, 52, 76, 54, 4, '#ffe2b8') +
    R(50, 68, 22, 38, 3, '#8a5a33') +
    R(30, 64, 14, 14, 3, '#7cc4ff') +
    R(78, 64, 14, 14, 3, '#7cc4ff'),
  arvore: G(
    60,
    104,
    1.45,
    R(-6, -26, 12, 30, 4, '#8a5a33') +
      C(-14, -36, 18, '#3f9e5b') +
      C(14, -36, 18, '#3f9e5b') +
      C(0, -52, 22, '#56b970'),
  ),
  ponte: CEU(
    '#cfeaff',
    CHAO('#4c9bff') +
      L('M6 74q54-46 108 0', '#8a5a33', 8) +
      L('M6 88h108', '#a9723f', 9) +
      L('M28 60v28M46 52v36M60 50v38M74 52v36M92 60v28', '#8a5a33', 5),
  ),
  trilha: CEU(
    '#d9f3e4',
    CHAO('#6cc07f') +
      P('M50 116q-10-22 14-34T66 60h8q18 14-4 26t0 30z', '#e8c48f') +
      ARVORE(26, 86, 0.8) +
      ARVORE(98, 84, 0.7),
  ),
  praca: CEU(
    '#d8f0ff',
    CHAO('#8fd08a') +
      ARVORE(26, 90, 0.8) +
      R(50, 78, 48, 7, 3, '#a9723f') +
      R(50, 64, 48, 7, 3, '#a9723f') +
      R(56, 84, 6, 14, 2, '#6f4a28') +
      R(86, 84, 6, 14, 2, '#6f4a28'),
  ),
  milharal: CEU(
    '#d8f3ff',
    C(95, 23, 11, '#ffc02e') +
      P('M4 66Q34 48 63 61T116 55V94H4Z', '#88ce65') +
      CHAO('#a96037') +
      L('M13 94H107M20 106H100', '#e79a57', 5) +
      vez(3, (i) =>
        G(
          25 + i * 35,
          i === 1 ? 90 : 85,
          i === 1 ? 1.05 : 0.8,
          L('M0 2V-56M0-52L-7-62M0-52L7-62', '#247b47', 4) +
            P('M1-5Q-18-9-20-30Q-2-27 1-5M0-12Q18-19 20-34Q2-32 0-12', '#32a451') +
            R(-10, -49, 20, 34, 10, '#ffbf26') +
            L('M-3-44V-22M3-44V-22M-7-38H7M-7-31H7', '#e98d13', 2) +
            P('M0-12Q-16-18-13-33Q-2-29 0-17Q2-30 13-33Q16-18 0-12', '#60b846'),
        ),
      ),
  ),
  horta: CEU(
    '#e4f6ff',
    P('M4 66h112v36q0 14-14 14H18q-14 0-14-14z', '#8a5a33') +
      vez(3, (i) => L(`M12 ${78 + i * 14}h96`, '#74492a', 4)) +
      vez(4, (i) =>
        G(
          24 + i * 24,
          66,
          0.5,
          P('M0 0q-22-4-20-28Q0-24 0 0zM0 0q22-4 20-28Q0-24 0 0z', '#3f9e5b'),
        ),
      ),
  ),
  palco: CEU(
    '#26324c',
    R(14, 82, 92, 24, 5, '#8a5a33') +
      P('M22 14h22l12 68H8zM76 14h22l14 68H64z', '#ffe08a55') +
      R(38, 48, 44, 34, 6, '#a37bff') +
      C(60, 64, 10, '#ffc93d'),
  ),
  predio: CEU(
    '#d8f0ff',
    R(30, 24, 60, 92, 5, '#8fa9d6') +
      vez(9, (i) => R(39 + (i % 3) * 16, 34 + Math.floor(i / 3) * 18, 10, 11, 2, '#fff2c4')) +
      R(52, 92, 16, 24, 2, '#46536e'),
  ),
  mercado:
    P('M12 36h96l6 22H6z', '#e4574a') +
    P('M28 36h16l-2 22H22zM60 36h16l4 22H60z', '#fff') +
    R(14, 58, 92, 50, 4, '#ffe2b8') +
    R(24, 68, 32, 24, 3, '#7cc4ff') +
    R(68, 68, 24, 40, 3, '#8a5a33'),
  cratera: CEU(
    '#2a2f52',
    CHAO('#9a8f8a') +
      `<ellipse cx="60" cy="96" rx="38" ry="11" fill="#6f6662"/><ellipse cx="60" cy="98" rx="27" ry="6" fill="#574f4c"/>` +
      C(24, 24, 2, '#fff') +
      C(48, 38, 2, '#fff') +
      C(94, 28, 11, '#ffe9a8'),
  ),
  rover:
    R(22, 48, 70, 26, 8, '#e6edf8') +
    R(30, 36, 44, 10, 3, '#3f7fe0') +
    L('M82 48V24', '#8ea0be', 5) +
    R(72, 14, 24, 13, 4, '#46536e') +
    vez(3, (i) => C(30 + i * 28, 84, 13, '#46536e') + C(30 + i * 28, 84, 5, '#c9d4e6')),
  usina: CEU(
    '#d8f0ff',
    CHAO('#8fd08a') +
      L('M60 100V46', '#e6edf8', 7) +
      `<g transform="rotate(20 60 46)">` +
      P('M60 46l-5-36h10zM60 46l34 14-5 9zM60 46L26 60l5 9z', '#fff') +
      '</g>' +
      C(60, 46, 6, '#8ea0be'),
  ),

  /* ── plantas e comida ── */
  flor:
    L('M60 116V66', '#3f9e5b', 7) +
    P('M60 100q-26 0-28-22 26 0 28 22zM60 92q24-2 26-22-24 0-26 22z', '#56b970') +
    G(0, -22, 1, roda(6, C(60, 38, 14, '#ff7eb0')) + C(60, 60, 13, '#ffc93d')),
  semente:
    P('M34 112h52l8-40H26z', '#d9803f') +
    R(22, 62, 76, 14, 6, '#b8642a') +
    L('M60 62V34', '#3f9e5b', 6) +
    P('M60 42q-24 0-26-22 26 0 26 22zM60 34q22 0 24-20-24 0-24 20z', '#56b970'),
  tomate:
    C(60, 66, 42, '#e4574a') +
    C(46, 52, 10, '#f58b80') +
    P('M60 32l8-14 4 14 16-2-12 12-16-4-16 4-12-12 16 2 4-14z', '#3f9e5b'),
  cenoura:
    P('M36 40q24-14 48 0L62 112q-2 5-4 0z', '#ff8a3d') +
    L('M46 56h16M52 74h12', '#d9641c', 4) +
    P('M60 40q-18-8-16-30 14 6 16 30zM60 40q18-8 16-30-14 6-16 30z', '#3f9e5b'),
  alface:
    C(60, 66, 42, '#7ccf6b') +
    C(38, 56, 20, '#93dd7f') +
    C(82, 58, 20, '#93dd7f') +
    C(60, 44, 20, '#a9e896') +
    L('M60 100V52M60 74l-18-14M60 74l18-14', '#4f9e47', 4),
  uva:
    vez(9, (i) =>
      C(
        [40, 60, 80, 40, 60, 80, 50, 70, 60][i] ?? 0,
        [44, 44, 44, 62, 62, 62, 80, 80, 97][i] ?? 0,
        13,
        i % 2 ? '#8c63ff' : '#7a4df6',
      ),
    ) +
    L('M60 34V16', '#8a5a33', 5) +
    P('M62 24q18-14 30 0-14 14-30 0z', '#56b970'),
  melancia:
    P('M10 44h100a50 50 0 0 1-100 0z', '#3f9e5b') +
    P('M18 44h84a42 42 0 0 1-84 0z', '#d9f3c4') +
    P('M23 44h74a37 37 0 0 1-74 0z', '#ef5b4c') +
    vez(5, (i) => R(38 + i * 11, 54 + (i % 2) * 9, 4, 8, 2, '#26324c')),
  milho:
    P('M44 30q16-24 32 0v56q-16 20-32 0z', '#ffcf3f') +
    L('M52 34v52M60 30v58M68 34v52M44 48h32M44 64h32', '#e0a51f', 3) +
    P('M44 112q-24-24-10-54 18 18 20 54zM76 112q24-24 10-54-18 18-20 54z', '#56b970'),
  pipoca:
    P('M30 52h60l-8 58H38z', '#e8eef8') +
    P('M42 52h12l1 58H47zM66 52h12l-5 58h-8z', '#e4574a') +
    vez(6, (i) => C(34 + i * 10.5, 44 - (i % 2) * 10, 11, i % 2 ? '#ffeebb' : '#ffdf85')),
  sanduiche:
    P('M14 52q4-32 46-32t46 32z', '#e0a25a') +
    L('M12 60q12 10 24 0t24 0 24 0 24 0', '#56b970', 9) +
    R(16, 66, 88, 10, 5, '#ffc93d') +
    R(16, 76, 88, 9, 4, '#c96a4a') +
    R(14, 86, 92, 18, 9, '#d08f45'),
  leite:
    R(36, 40, 48, 70, 6, '#dfe8f6') +
    P('M36 40l10-22h28l10 22z', '#c3d2ea') +
    R(36, 62, 48, 26, 0, '#4c8dff') +
    R(46, 8, 28, 12, 4, '#1343b8'),
  ovo:
    P('M60 16c22 0 36 34 36 56a36 36 0 0 1-72 0c0-22 14-56 36-56z', '#fff3df') +
    C(48, 48, 9, '#fff'),
  queijo:
    P('M10 74l70-44q30 8 30 44z', '#ffd45e') +
    R(10, 74, 100, 30, 5, '#f2b32e') +
    C(38, 90, 7, '#d98a00') +
    C(74, 88, 9, '#d98a00') +
    C(82, 56, 7, '#f2b32e'),

  /* ── coisas ── */
  presente:
    R(16, 48, 88, 62, 6, '#a37bff') +
    R(10, 34, 100, 20, 6, '#8c63ff') +
    R(53, 34, 14, 76, 0, '#ffc93d') +
    P('M60 34q-34-2-26-20t26 20zM60 34q34-2 26-20T60 34z', '#ffb020'),
  livro:
    P('M10 24q26-10 50 6v76q-24-16-50-6z', '#4c8dff') +
    P('M110 24q-26-10-50 6v76q24-16 50-6z', '#2f6fe0') +
    L('M22 42q14-4 26 2M22 58q14-4 26 2M72 44q14-6 26-2M72 60q14-6 26-2', '#fff', 4),
  caderno:
    R(26, 10, 74, 100, 8, '#17a562') +
    R(38, 26, 50, 24, 4, '#fff') +
    vez(6, (i) => R(18, 20 + i * 15, 16, 6, 3, '#c9d4e6')),
  lapis:
    `<g transform="rotate(40 60 60)">` +
    R(50, 6, 20, 16, 5, '#ff9bc4') +
    R(50, 20, 20, 64, 0, '#ffc02e') +
    R(57, 20, 6, 64, 0, '#ffdf7a') +
    P('M50 84h20l-10 26z', '#ffe2b8') +
    P('M56 100h8l-4 10z', '#26324c') +
    '</g>',
  mochila:
    R(26, 34, 68, 76, 18, '#e4574a') +
    L('M46 34q0-20 14-20t14 20', '#a8322a', 7) +
    R(36, 66, 48, 32, 8, '#c93f34') +
    R(54, 62, 12, 14, 3, '#ffc93d'),
  camiseta:
    P('M40 16l-32 20 12 24 14-8v56h52V52l14 8 12-24-32-20q-20 16-40 0z', '#3f7fe0') +
    C(60, 66, 12, '#ffc93d'),
  ingresso:
    P('M8 38h104v14a10 10 0 0 0 0 20v14H8V72a10 10 0 0 0 0-20z', '#ffb020') +
    L('M80 42v40', '#fff', 4) +
    R(22, 50, 44, 8, 4, '#fff') +
    R(22, 66, 30, 8, 4, '#fff'),
  fone:
    L('M22 70V60a38 38 0 0 1 76 0v10', '#6d3bf5', 9) +
    R(12, 64, 24, 38, 10, '#8c63ff') +
    R(84, 64, 24, 38, 10, '#8c63ff'),
  nota: C(36, 90, 16, '#6d3bf5') + C(86, 80, 16, '#6d3bf5') + L('M48 90V28l50-10v62', '#6d3bf5', 9),
  tambor:
    P('M18 44h84v44q-42 26-84 0z', '#e4574a') +
    `<ellipse cx="60" cy="44" rx="42" ry="14" fill="#ffe9c4"/>` +
    L('M18 52l21 40 21-34 21 34 21-40', '#ffc93d', 4) +
    L('M30 12l28 28M94 12L66 40', '#8a5a33', 6),
  violao:
    `<g transform="rotate(35 60 60)">` +
    R(54, 4, 12, 56, 3, '#6f4a28') +
    C(60, 62, 20, '#d9803f') +
    C(60, 88, 26, '#d9803f') +
    C(60, 74, 9, '#6f4a28') +
    L('M56 10v80M64 10v80', '#ffe9c4', 2) +
    '</g>',
  microfone:
    R(44, 8, 32, 52, 16, '#8ea0be') +
    L('M32 46a28 28 0 0 0 56 0M60 76v22M40 104h40', '#46536e', 7) +
    L('M46 24h28M46 36h28', '#c9d4e6', 4),
  camera:
    R(10, 34, 100, 68, 12, '#46536e') +
    R(40, 22, 40, 18, 6, '#46536e') +
    C(60, 68, 24, '#c9d4e6') +
    C(60, 68, 16, '#2f6fe0') +
    C(54, 62, 5, '#fff') +
    C(96, 48, 4, '#ffc93d'),
  relogio: C(60, 60, 48, '#4c8dff') + C(60, 60, 38, '#fff') + L('M60 34v28l16 10', '#26324c', 6),
  envelope: R(8, 28, 104, 68, 10, '#fff2c4') + L('M14 36l46 36 46-36', '#d98a00', 6),
  bandeira:
    L('M30 110V12', '#8a5a33', 7) +
    P('M32 16q22-12 40 0t38 0v44q-18 12-38 0t-40 0z', '#17a562') +
    C(70, 38, 11, '#ffc93d'),
  capacete:
    P('M14 74a46 46 0 0 1 92 0z', '#ffb020') +
    R(8, 74, 104, 13, 6, '#d98a00') +
    R(53, 26, 14, 46, 6, '#ffd45e'),
  bateria:
    R(22, 24, 76, 88, 10, '#46536e') +
    R(46, 12, 28, 14, 4, '#46536e') +
    R(32, 64, 56, 38, 5, '#2fbf71') +
    P('M64 34L46 66h14l-4 28 20-34H62z', '#ffe08a'),
  tijolo: vez(
    3,
    (i) =>
      R(12 + (i % 2) * 12, 28 + i * 24, 46, 20, 3, '#d9643a') +
      R(62 + (i % 2) * 12, 28 + i * 24, 34, 20, 3, '#c25430'),
  ),
  piso: vez(4, (i) =>
    R(12 + (i % 2) * 50, 12 + Math.floor(i / 2) * 50, 46, 46, 4, i % 3 ? '#c9d8ee' : '#9fbbe3'),
  ),
  cerca:
    vez(4, (i) => P(`M${12 + i * 26} 40l9-14 9 14v66H${12 + i * 26}z`, '#e0b277')) +
    R(6, 54, 108, 9, 3, '#b8854a') +
    R(6, 82, 108, 9, 3, '#b8854a'),
  tinta:
    P('M24 38h72l-8 70H32z', '#8ea0be') +
    `<ellipse cx="60" cy="38" rx="36" ry="11" fill="#e4574a"/>` +
    P('M70 44h16v26a8 8 0 0 1-16 0z', '#e4574a') +
    L('M26 36q34-46 68 0', '#46536e', 4),
  caixa:
    P('M12 40l48-20 48 20v52l-48 20-48-20z', '#d9a15c') +
    P('M12 40l48 20v52l-48-20z', '#c08643') +
    P('M12 40l48-20 48 20-48 20z', '#ecc18a'),
  cadeado:
    R(24, 52, 72, 56, 12, '#ffb020') +
    L('M40 52V38a20 20 0 0 1 40 0v14', '#8ea0be', 10) +
    C(60, 76, 8, '#8a5a00') +
    R(57, 78, 6, 14, 3, '#8a5a00'),
  lixo:
    P('M28 38h64l-7 70H35z', '#8ea0be') +
    R(20, 26, 80, 13, 6, '#46536e') +
    R(48, 16, 24, 11, 4, '#46536e') +
    L('M48 52l3 42M72 52l-3 42', '#e6edf8', 5),
  reciclar: roda(3, P('M46 30h22l12 20-9 6 20 6 4-21-8 5-15-26H50z', '#17a562')),
  /** Um cartaz pronto e o projeto dele, para as missões de imagem e versão. */
  cartaz: CEU(
    '#33408c',
    P('M4 92h112v10q0 14-14 14H18q-14 0-14-14z', '#ff9b5c') +
      vez(6, (i) =>
        C(16 + i * 18, 20 + (i % 2) * 6, 5, ['#ffd86b', '#ff9bc4', '#8fd3ff'][i % 3] ?? ''),
      ) +
      G(
        30,
        38,
        0.5,
        R(54, 4, 12, 56, 3, '#8a5a33') +
          C(60, 66, 22, '#ffc93d') +
          C(60, 88, 24, '#ffc93d') +
          C(60, 78, 9, '#8a5a33'),
      ) +
      R(22, 98, 76, 9, 4, '#fff'),
  ),
  grafico: CEU(
    '#fff',
    R(20, 66, 18, 34, 4, '#4c8dff') +
      R(51, 42, 18, 58, 4, '#17a562') +
      R(82, 24, 18, 76, 4, '#ffb020') +
      L('M14 104h92', '#8ea0be', 4),
  ),
  mapa:
    P('M8 26l34-12 36 12 34-12v80l-34 12-36-12-34 12z', '#d9f3c4') +
    P('M42 14v80l36 12V26z', '#c2e6a8') +
    L('M20 82q18-30 34-22t38-28', '#e4574a', 5) +
    C(92, 32, 7, '#e4574a'),
  /* ── gente em casa ── */
  copo: P('M30 20h60l-8 90H38z', '#d8efff') + P('M33 52h54l-5 58H38z', '#6fc3ff'),
  chuveiro:
    L('M24 110V30q0-14 14-14h20', '#8ea0be', 8) +
    P('M46 34h48q0-20-24-20T46 34z', '#5f7aa8') +
    vez(6, (i) => R(48 + (i % 3) * 18, 44 + Math.floor(i / 3) * 26, 6, 16, 3, '#6fc3ff')),
  torneira:
    R(18, 34, 56, 20, 8, '#8ea0be') +
    P('M66 34q28 0 28 34H76q0-14-12-14z', '#8ea0be') +
    R(36, 14, 20, 10, 4, '#5f7aa8') +
    R(42, 22, 8, 14, 0, '#5f7aa8') +
    GOTA(85, 76),
} as const satisfies Record<string, string>

export type NomeDoDesenho = keyof typeof DESENHOS
export const desenhoDoComputador = (nome: string): string | undefined =>
  (DESENHOS as Record<string, string>)[nome]
export const NOMES_DOS_DESENHOS = Object.keys(DESENHOS)
