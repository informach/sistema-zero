/** Quem conta os jogos, em tamanho grande: as seis crianças e o Bento. Mesma base da Nina (gato, em arte-treino.mjs): 300 × 440, com os pés no 150,432.
    As sete caras são as mesmas para todo mundo. As caras vêm de feicao.mjs, que também desenha o rosto da Nina e serve para personagem novo. */
export function familyPeople(V) {
  const { C, E, P, R, em, estrela, tenis, traco, feicao } = V
  const T = '#142d53',
    SEM = 'stroke="none"',
    L = (d, w = 4, c = T, x = '') =>
      `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`,
    vz = (q, f) => Array.from({ length: q }, (_, i) => f(i)).join('')
  const membro = (d, w, f) => L(d, w + 9) + L(d, w, f),
    espelha = (x) => `<g transform="translate(300 0) scale(-1 1)">${x}</g>`

  /* ── braços: [braço, manga, mão x, mão y, na frente da cabeça?] do lado esquerdo; o direito é o espelho ── */
  const BRACO = {
    baixo: ['M107 228Q66 246 76 298', 'M107 228Q84 238 77 256', 77, 306],
    cintura: ['M107 228Q50 252 92 290', 'M107 228Q80 238 72 254', 99, 294],
    alto: ['M107 228Q52 226 26 150', 'M107 228Q80 228 58 208', 22, 138, 1],
    rosto: ['M107 230Q62 268 78 212', 'M107 230Q90 246 78 246', 82, 200, 1],
    queixo: ['M107 230Q54 278 122 222', 'M107 230Q92 246 80 250', 130, 214, 1],
    aponta: ['M107 228Q62 236 26 214', 'M107 228Q86 234 70 232', 16, 210, 1],
  }
  const POSE = {
    alegre: ['baixo', 'alto'],
    calma: ['baixo', 'baixo'],
    triste: ['baixo', 'baixo'],
    brava: ['cintura', 'cintura'],
    medo: ['rosto', 'rosto'],
    duvida: ['baixo', 'queixo'],
    festa: ['alto', 'alto'],
    aponta: ['baixo', 'aponta'],
  }
  const dedos = (n, x, y) =>
    n === 'alto'
      ? L(`M${x - 9} ${y - 12}l-5-12M${x} ${y - 15}v-14M${x + 9} ${y - 12}l6-12`, 5)
      : n === 'aponta'
        ? L(`M${x - 12} ${y - 4}h-18`, 6)
        : n === 'rosto'
          ? L(`M${x - 6} ${y - 7}v-7M${x + 3} ${y - 8}v-7`, 3.5)
          : n === 'queixo'
            ? L(`M${x - 6} ${y - 5}h11M${x - 6} ${y + 3}h10`, 3.5)
            : L(`M${x - 9} ${y - 3}h12M${x - 9} ${y + 5}h11`, 3.5)
  const mao = (n, x, y, f) =>
    (n === 'alto'
      ? vz(3, (i) => membro(`M${x - 9 + i * 9} ${y - 8}l${(i - 1) * 6} -17`, 7, f))
      : n === 'aponta'
        ? membro(`M${x - 4} ${y - 4}h-24`, 9, f)
        : '') +
    C(x, y, 19, f) +
    (n === 'alto' || n === 'aponta' ? '' : dedos(n, x, y))

  /** O corpo de todo mundo. cabeca: { tras, rosto, frente }. */
  const corpo = (o) => {
    const {
        cara,
        pele,
        roupa,
        manga = roupa,
        calca,
        saia,
        tenis: tt,
        meia = '#fff',
        peito = '',
        cabeca,
        pose = POSE[cara],
      } = o,
      [e, d] = pose
    const lado = (n) => {
        const [b, m, x, y] = BRACO[n]
        return membro(b, 23, o.braco ?? pele) + membro(m, 28, manga) + mao(n, x, y, pele)
      },
      atras = (n) => !BRACO[n][4]
    const sapato = (x, vira) =>
        `<g transform="translate(${x} 384) scale(${vira ? -0.86 : 0.86} .86)">${tenis(tt)}</g>`,
      gira =
        cara === 'triste'
          ? 'rotate(-4 150 206) translate(0 5)'
          : cara === 'duvida'
            ? 'rotate(6 150 206)'
            : ''
    return traco(
      `${E(150, 432, 92, 13, '#000', SEM + ' opacity=".18"')}${gira ? `<g transform="${gira}">${cabeca.tras ?? ''}</g>` : (cabeca.tras ?? '')}
  ${membro('M126 330V392M174 330V392', 25, o.perna ?? pele)}${o.perna ? '' : membro('M126 380V392M174 380V392', 25, meia)}${sapato(142, 1)}${sapato(158)}
  ${saia ? P('M100 288h100l24 60q-74 22-148 0z', saia) : P('M98 290h104l8 52h-50l-10-20-10 20H90z', calca)}${R(134, 194, 32, 26, 6, pele)}${P('M108 208q14-6 26-5 16 18 32 0 12-1 26 5l10 92q-52 12-104 0z', roupa)}${peito}
  ${atras(e) ? lado(e) : ''}${atras(d) ? espelha(lado(d)) : ''}
  <g ${gira ? `transform="${gira}"` : ''}>${cabeca.rosto}${cabeca.frente ?? ''}</g>${atras(e) ? '' : lado(e)}${atras(d) ? '' : espelha(lado(d))}`,
      5.5,
    )
  }

  const orelhas = (f) =>
      C(64, 142, 17, f) + C(236, 142, 17, f) + L('M60 138q6 2 5 9M240 138q-6 2-5 9', 3.5),
    cabecaGente = (f) => orelhas(f) + P('M64 126q0-80 86-80t86 80q0 86-86 86T64 126z', f)
  const oculos =
    L('M134 131q16-9 32 0M82 128l-16-5M218 128l16-5', 5.5, '#4F46E5') +
    `<g stroke="#4F46E5" stroke-width="6">${C(108, 132, 27)}${C(192, 132, 27)}</g>` +
    L('M91 124q3-8 10-11M175 124q3-8 10-11', 4, '#fff')
  const PT = '#33293F',
    CA = '#7A4B3A'
  /* cada criança: pele, cabelo e roupa. O cabelo tem a parte de trás (tras), a de cima do rosto (frente) e o brilho. */
  const CRIANCA = {
    bia: {
      nome: 'Bia',
      pele: '#D2905F',
      sob: PT,
      roupa: '#63D6B8',
      saia: '#FF9150',
      tenis: '#F76B61',
      oculos: 1,
      peito:
        P('M116 246h68l6 54q-40 8-80 0z', '#FF9150') +
        L('M122 246l-6-40M178 246l6-40', 9) +
        L('M122 246l-6-40M178 246l6-40', 3, '#FF9150') +
        C(124, 252, 4, '#fff', 'stroke-width="3"') +
        C(176, 252, 4, '#fff', 'stroke-width="3"') +
        R(134, 264, 32, 22, 6, '#FFB07A', 'stroke-width="4"'),
      tras: [0, 1]
        .map(
          (k) =>
            `<g ${k ? 'transform="translate(300 0) scale(-1 1)"' : ''}>${P('M62 92q-26 6-36-12-20-6-12-28-10-20 12-30 8-20 30-14 20-10 32 8 20 4 16 26 8 18-8 30-10 22-34 20z', PT)}${L('M34 40q8-14 22-12M28 66q4 8 12 10', 5, '#5C4B6B')}</g>`,
        )
        .join(''),
      frente:
        P('M61 124q-6-86 89-86t89 86q-8-34-36-48-28 10-53-8-25 18-53 8-28 14-36 48z', PT) +
        L('M150 42v26', 4, '#5C4B6B') +
        L('M100 58q14-9 30-9M200 58q-14-9-30-9', 5, '#5C4B6B') +
        C(82, 66, 11, '#FFCB45') +
        C(218, 66, 11, '#FFCB45'),
    },
    beto: {
      nome: 'Beto',
      pele: '#F8C39B',
      sob: CA,
      roupa: '#FFCB45',
      calca: '#3F78E8',
      tenis: '#63D6B8',
      peito: P(
        'M105 234q45 11 90 0l2 17q-47 11-94 0zM102 268q48 11 96 0l2 17q-50 11-100 0z',
        '#fff',
        SEM,
      ),
      frente:
        P(
          'M59 130q-12-96 91-96t91 96q-6-10-11-32-10 8-20-6-14 13-28 2-14 12-30 1-14 11-28-1-14 12-28 0-12 12-22 6-8 18-25 30z',
          CA,
        ) +
        P('M146 36q-14-22 6-28-2 12 16 12 12 4 4 18z', CA) +
        L('M88 66q12-14 32-17', 5, '#A66E54'),
    },
    leo: {
      nome: 'Léo',
      pele: '#A9694B',
      sob: PT,
      roupa: '#B6A4F7',
      calca: '#2C4A8F',
      tenis: '#FFCB45',
      bochecha: '#E8705F',
      peito: estrela(150, 254, 24, '#FFCB45', 'stroke-width="4.5"'),
      frente:
        P(
          'M66 118q-14-54 2-74 6-20 28-16 12-16 30-6 14-14 32-2 18-10 30 6 22-4 28 16 20 22 16 76-6-26-20-36-62-14-126 0-14 10-20 36z',
          PT,
        ) +
        vz(9, (i) =>
          L(`M${82 + i * 17} ${58 - Math.sin((i / 8) * 3.14) * 18}q5-8 10 0`, 4, '#5C4B6B'),
        ) +
        vz(7, (i) =>
          L(`M${94 + i * 17} ${74 - Math.sin((i / 6) * 3.14) * 14}q5-8 10 0`, 4, '#5C4B6B'),
        ),
    },
    lia: {
      nome: 'Lia',
      pele: '#FFD7AE',
      sob: CA,
      roupa: '#FF9150',
      saia: '#3F78E8',
      tenis: '#fff',
      meia: '#FFCB45',
      oculos: 1,
      peito:
        P('M128 206q22 34 44 0', '#fff', 'stroke-width="4.5"') +
        vz(3, (i) => C(150, 238 + i * 20, 4, '#fff', 'stroke-width="3"')),
      frente:
        P('M60 130q-10-94 90-94t90 94q-12-44-50-58-34 38-112 26-12 12-18 32z', CA) +
        L('M96 60q18-14 42-15', 5, '#A66E54') +
        [0, 1]
          .map(
            (k) =>
              `<g ${k ? 'transform="translate(300 0) scale(-1 1)"' : ''}>${vz(4, (i) => E(58 - i * 2, 166 + i * 21, 16 - i * 1.4, 14, CA))}${L('M50 162l14 8M48 183l14 8M47 204l12 7', 3.5, '#A66E54')}${R(42, 238, 22, 11, 5, '#63D6B8', 'stroke-width="4"')}${P('M44 249h18l5 18q-14 8-28 0z', CA)}</g>`,
          )
          .join(''),
    },
    luna: {
      nome: 'Luna',
      pele: '#C58760',
      sob: PT,
      roupa: '#5E95FF',
      saia: '#5E95FF',
      tenis: '#FF9150',
      peito:
        C(150, 252, 19, '#FFE28A', 'stroke-width="4.5"') +
        C(159, 246, 15, '#5E95FF', SEM) +
        P('M96 288q54 12 108 0l2 10q-56 12-112 0z', '#FFCB45', 'stroke-width="4"') +
        vz(5, (i) => estrela(100 + i * 25, 326 + (i % 2) * 8, 6, '#fff', SEM)),
      tras:
        P('M54 122q-6-88 96-88t96 88l12 130q-12 14-34 8H76q-22 6-34-8z', PT) +
        L('M60 170l-6 72M240 170l6 72', 5, '#5C4B6B'),
      frente:
        P('M60 134q-12-98 90-98t90 98q-4-30-20-46-34 4-70-22-36 26-70 22-16 16-20 46z', PT) +
        L('M96 58q16-13 36-14', 5, '#5C4B6B') +
        estrela(210, 78, 17, '#FFCB45', 'stroke-width="4"'),
    },
    tito: {
      nome: 'Tito',
      pele: '#FFC29C',
      sob: '#8A4B2C',
      roupa: '#F76B61',
      calca: '#2F8F6B',
      tenis: '#5E95FF',
      peito:
        P('M150 210v88', 'none') +
        P(
          'M108 208q14-6 26-5 16 18 32 0 12-1 26 5l1 12q-14-2-24-6-19 18-38 0-10 4-24 6z',
          '#fff',
          'stroke-width="4"',
        ) +
        R(166, 244, 24, 26, 5, '#FF9A8B', 'stroke-width="4"'),
      frente:
        P(
          'M62 130 48 96l16 4-12-34 24 10-4-34 28 16 10-30 24 20 22-26 16 26 28-18 2 30 28-8-10 30 24 0-14 26 14 6-14 16q-8-28-24-38-16 14-34 0-14 16-34 2-16 14-34-2-16 12-34 0-8 14-8 38z',
          '#9C5A36',
        ) +
        L('M112 52l-8-14M150 46l2-16M188 50l10-14', 5, '#C27C50') +
        [
          [78, 154],
          [90, 160],
          [80, 165],
          [222, 154],
          [210, 160],
          [220, 165],
        ]
          .map(([x, y]) => C(x, y, 2.6, '#C9764F', SEM))
          .join(''),
    },
  }
  /** Uma das seis crianças. quem: bia, beto, leo, lia, luna, tito. cara: as sete de CARAS. */
  const gente = (quem, cara = 'alegre', o = {}) => {
    const g = CRIANCA[quem]
    return corpo({
      ...g,
      ...o,
      cara,
      cabeca: {
        tras: g.tras,
        rosto:
          cabecaGente(g.pele) +
          feicao(cara, { sob: g.sob, bochecha: g.bochecha }) +
          (g.oculos ? oculos : ''),
        frente: g.frente,
      },
    })
  }
  /** O Bento, urso e piloto. */
  const bento = (cara = 'alegre', o = {}) => {
    const f = '#E5B06C',
      es = '#C98A4B'
    return corpo({
      cara,
      pele: f,
      braco: '#fff',
      roupa: '#fff',
      manga: '#fff',
      calca: '#2C4A8F',
      perna: '#2C4A8F',
      tenis: '#7A4A28',
      ...o,
      peito:
        P('M108 208q14-6 26-5l-10 95q-14-1-26-4zM192 208q-14-6-26-5l10 95q14-1 26-4z', '#2B5FD0') +
        P('M142 214h16l-4 12 8 42-12 14-12-14 8-42z', T, 'stroke-width="3"') +
        P('M184 240h16M184 247h16', 'none', 'stroke="#FFCB45" stroke-width="4"') +
        P('M108 246l8-5 8 5-8 7z', '#FFCB45', 'stroke-width="3"'),
      cabeca: {
        rosto:
          C(74, 74, 30, es) +
          C(226, 74, 30, es) +
          C(74, 76, 15, '#F4CF9C', SEM) +
          C(226, 76, 15, '#F4CF9C', SEM) +
          P('M60 130q0-86 90-86t90 86q0 84-90 84T60 130z', f) +
          E(150, 181, 50, 30, '#FBE6C5', SEM) +
          feicao(cara, {
            sob: '#8A5A2C',
            nariz: P('M137 147q13-6 26 0-2 13-13 13t-13-13z', T),
            y: 11,
          }),
        frente:
          P('M72 92Q66 14 150 14t78 78q-78-32-156 0z', '#2B5FD0') +
          P('M86 74q8-38 44-46', 'none', 'stroke="#6E9BF5" stroke-width="7"') +
          P('M56 104q94-44 188 0-6 20-26 13-68-24-136 0-20 7-26-13z', T) +
          P(
            'M112 62h-28l-10-9q18-3 38 1zM188 62h28l10-9q-18-3-38 1z',
            '#FFCB45',
            'stroke-width="3.5"',
          ) +
          estrela(150, 56, 19, '#FFCB45', 'stroke-width="4"'),
      },
    })
  }
  /** O retrato, para quando o personagem encolhe: a cabeça do desenho grande, num círculo de 108. id: diferente em cada um da mesma página. */
  const retrato = (g, id, fundo = '#DCE9FF') =>
    `<clipPath id="rt${id}"><circle cx="54" cy="54" r="50"/></clipPath>${C(54, 54, 50, fundo)}<g clip-path="url(#rt${id})">${em(-10, -7, 0.43, g)}</g>${C(54, 54, 50, 'none', `stroke="${T}" stroke-width="5"`)}`

  function draw(who, face, number) {
    if (who === 'nina') return V.gato({ cara: face, num: number || '' })
    if (who === 'bento') return bento(face)
    return gente(quemSeguro(who), face)
  }
  function quemSeguro(id) {
    return Object.hasOwn(CRIANCA, id) ? id : 'bia'
  }
  return { draw, retrato }
}
