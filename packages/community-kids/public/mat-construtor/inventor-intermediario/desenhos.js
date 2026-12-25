function mark(k, j) {
  const a = S[k] || []
  edit({ [k]: a.includes(j) ? a.filter((x) => x !== j) : [...a, j] })
}
function blocks(a, b, h, arr = null) {
  let p = '',
    d = Math.min(35, 318 / (a + b), 157 / ((a + b) * 0.46 + h)),
    x0 = 200 - ((a - b) * d) / 2,
    y0 = 12 + d * (h - 1)
  for (let z = 0; z < h; z++)
    for (let y = 0; y < b; y++)
      for (let x = 0; x < a; x++) {
        const val = arr?.[z * a * b + (S.rot ? a * b - 1 - y * a - x : y * a + x)]
        if (arr && !val) continue
        const fill = arr ? pieces[val - 1].cor : z ? 'var(--berry)' : '#218ba6'
        p +=
          '<g transform="translate(' +
          (x0 + d * (x - y)) +
          ' ' +
          (y0 + d * (0.46 * (x + y) - z)) +
          ') scale(' +
          d +
          ')" fill="' +
          fill +
          '" stroke="white" stroke-width=".04"><path d="M0 .92L1 .46V1.46L0 1.92Z"/><path d="M0 .92L-1 .46V1.46L0 1.92Z"/><path fill="#0003" d="M0 .92L1 .46V1.46L0 1.92Z"/><path d="M0 0L1 .46L0 .92L-1 .46Z"/><path fill="#fff4" d="M0 0L1 .46L0 .92L-1 .46Z"/></g>'
      }
  return svg(p)
}
function matches(cells, target) {
  if (cells.length !== target.length) return false
  const norm = (ps) =>
      ps
        .map((p) => p.map((v, i) => v - Math.min(...ps.map((a) => a[i]))).join(','))
        .sort()
        .join(';'),
    goal = norm(target)
  for (const [a, b, c, s] of [
    [0, 1, 2, 1],
    [1, 2, 0, 1],
    [2, 0, 1, 1],
    [0, 2, 1, -1],
    [2, 1, 0, -1],
    [1, 0, 2, -1],
  ])
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        if (norm(cells.map((p) => [x * p[a], y * p[b], x * y * s * p[c]])) === goal) return true
  return false
}
function workshop(j) {
  tip =
    'Observe as duas camadas. Confira o encaixe das duas peças maiores antes de preencher os dois espaços unitários.'
  if (!j)
    return panel(
      'Previsão · quatro peças',
      flex(
        pieces
          .map((p, k) =>
            btn('P' + (k + 1) + ' · ' + p.celulas.length, 'edit({v:' + k + '})', k === (S.v || 0)),
          )
          .join(''),
      ) +
        blocks(
          3,
          2,
          2,
          range(12).map((k) =>
            pieces[S.v || 0].celulas.some(([x, y, z]) => x + 3 * y + 6 * z === k)
              ? (S.v || 0) + 1
              : 0,
          ),
        ),
    )
  if (j === 2) return compareBlocks()
  const ar = S.ar || Array(12).fill(0),
    sel = S.sel || 1
  for (const [k, p] of pieces.entries()) {
    const cells = ar.flatMap((v, i) =>
      v === k + 1 ? [[i % 3, Math.floor(i / 3) % 2, Math.floor(i / 6)]] : [],
    )
    if (!matches(cells, p.celulas)) {
      ready =
        cells.length !== p.celulas.length
          ? 'Confira a quantidade de cubos da peça ' + (k + 1) + '.'
          : 'A forma da peça ' + (k + 1) + ' mudou. Veja o modelo e tente girá-lo.'
      break
    }
  }
  detail = 'As quatro peças cobrem o bloco 3 × 2 × 2 sem buracos nem sobreposições.'
  return panel(
    'Selecione a peça e pinte as camadas',
    flex(
      pieces
        .map((p, k) =>
          btn(
            'P' + (k + 1) + ' · ' + ar.filter((n) => n === k + 1).length + '/' + p.celulas.length,
            'edit({sel:' + (k + 1) + ',piece:null,preview:true})',
            sel === k + 1,
            'style="border-color:' + p.cor + '"',
          ),
        )
        .join(''),
    ) +
      (S.preview || !ar.some(Boolean) ? viewPiece(sel - 1) : blocks(3, 2, 2, ar)) +
      flex(
        [0, 1]
          .map(
            (z) =>
              '<div class=layer>' +
              (z ? 'Topo' : 'Base') +
              grid(3, 2, (k) => {
                const m = k + 6 * z
                return btn(
                  ar[m] || '·',
                  'placeCube(' + m + ')',
                  false,
                  'aria-label="' +
                    (z ? 'Topo' : 'Base') +
                    ', linha ' +
                    (1 + Math.floor(k / 3)) +
                    ', coluna ' +
                    (1 + (k % 3)) +
                    (ar[m] ? ', peça ' + ar[m] : ', vazia') +
                    '" ' +
                    (ar[m] ? 'style="color:white;background:' + pieces[ar[m] - 1].cor + '"' : ''),
                )
              }) +
              '</div>',
          )
          .join(''),
      ),
    ar.some(Boolean)
      ? btn(
          S.preview ? 'Ver montagem' : 'Ver modelo da peça ' + sel,
          'edit({preview:!S.preview})',
          !!S.preview,
        )
      : 'Modelo da peça ' + sel,
  )
}
function compareBlocks() {
  tip = 'Mude a profundidade e observe de frente. Depois, confira de cima.'
  const v = S.face || 0,
    u = S.u || 1
  return panel(
    'Ponha outra fileira atrás',
    v === 0 ? blocks(3, u, 2) : grid(3, v === 1 ? 2 : u, () => '<span class="sq fill"></span>'),
    flex(
      ['Inteira', 'De frente', 'De cima']
        .map((x, k) => btn(x, 'edit({face:' + k + '})', v === k))
        .join(''),
    ) + step('u', 'Fileiras', u, 1, 3),
  )
}
function bridge() {
  const [q, a, b] = bridges[game],
    k = order(game)
  return (
    '<section class="bridge"><h3>Ponte · teste sua ideia</h3><p>' +
    q +
    '</p><div class="flex">' +
    (k ? [b, a] : [a, b])
      .map((t, j) => btn(t, 'judge(' + j + ')', false, 'aria-pressed="false"'))
      .join('') +
    '</div><p id="why" role="status"></p></section>'
  )
}
const order = (i) => (i * 19 + Math.floor(i / 3) + 1) % 2
function judge(j) {
  const ok = j === order(game),
    t = get('why')
  t.textContent = ok ? 'Isso! ' + bridges[game][3] : 'Ainda não. ' + bridges[game][4]
  t.className = ok ? 'yes' : 'revise'
  document.querySelectorAll('.bridge button').forEach((b, i) => {
    b.setAttribute('aria-pressed', i === j)
  })
  if (ok) {
    book.notes[game].solved = true
    save()
  }
}

function enhance() {
  const board = get('board')
  board.querySelectorAll('button').forEach((b, i) => {
    if (!b.textContent.trim() && !b.ariaLabel) b.setAttribute('aria-label', 'Posição ' + (i + 1))
    if (b.closest('.lattice,.strip2,.cal') || b.classList.contains('on'))
      b.setAttribute('aria-pressed', b.classList.contains('on'))
  })
  const question = get('question'),
    n = all(game).filter(passed).length,
    l = all(game).length
  question.insertAdjacentHTML(
    'beforeend',
    '<div class="track" aria-label="' +
      n +
      ' de ' +
      l +
      ' etapas concluídas">' +
      all(game)
        .map((k) => '<i class="' + (passed(k) ? 'done' : k === id ? 'now' : '') + '"></i>')
        .join('') +
      '</div>',
  )
  if (openQ() && !asking() && !win && !review)
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<button class="oral" onclick="ans=\'Expliquei em voz alta\';save();verify()">Expliquei em voz alta</button>',
    )
  const input = get('num')
  if (input) {
    input.placeholder = 'Resposta'
  }
}

function native() {
  return Object.fromEntries(Object.keys(D.lab).map((k) => [k, S[k]]))
}
function field(k, l, v, min = 0, max = 999, inc = 1) {
  return (
    '<label class="field">' +
    l +
    '<input type="number" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    inc +
    '" value="' +
    v +
    '" onchange="if(this.value!==\'\'&&this.validity.valid)edit({' +
    k +
    ':Number(this.value)});else this.value=' +
    v +
    '"></label>'
  )
}
const toggleRow = (k, labels, v) =>
  flex(labels.map((l, j) => btn(l, 'edit({' + k + ':' + j + '})', j === v)).join(''))
function paint(k, n) {
  const a = structuredClone(S[k])
  a.painted[n] = !a.painted[n]
  edit({ [k]: a })
}
// O que o laboratório diz sai da montagem que está na tela: o próximo passo, os enganos previstos e o
// que aconteceu na conta depois do acerto.
let talk = {}
const labTalk = () => ({ hint: tip, ...talk })
const gcf = (a, b) => (b ? gcf(b, a % b) : a)
const minus = (v) => fmt(v).replace('-', '−')
// Fração já simplificada, com o sinal na frente.
function ratio(p, n) {
  const g = gcf(Math.abs(p), n) || 1,
    top = Math.abs(p) / g,
    low = n / g
  return (p < 0 ? '−' : '') + top + (low === 1 ? '' : '/' + low)
}
// “1/2 de metro”, “1 metro”, “3/2 metros”.
const measured = (p, n, unit) =>
  ratio(p, n) +
  (Math.abs(p) > n ? ' ' + unit + 's' : Math.abs(p) === n || !p ? ' ' + unit : ' de ' + unit)
const same = (p, n) => (ratio(p, n) === p + '/' + n ? '' : ' = ' + ratio(p, n))
const snack = [
    ['Banana', 'Maçã', 'Uva'],
    ['Suco', 'Água', 'Leite', 'Chá'],
  ],
  outfit = [
    ['Azul', 'Verde', 'Rosa'],
    ['liso', 'listrado', 'preto', 'branco'],
  ]
function caseName(i, v) {
  if (v === '∅') return 'Nenhum'
  if (i === 74) return [...v].join(' + ')
  if (i === 73) return snack['AB'.indexOf(v[0])][v[1] - 1]
  const [a, b] = v.split(',').map(Number)
  if (i === 65) return snack[0][a - 1] + ' + ' + snack[1][b - 1]
  if (i === 67) return outfit[0][a - 1] + ' + ' + outfit[1][b - 1]
  if (i === 68) return 'A' + a + ' + B' + b
  return a + ' e ' + b
}
// Na tela, a resposta do laboratório de regras usa as palavras da história.
const verdicts = {
  81: { Verdadeiro: 'Cumprida', Falso: 'Quebrada' },
  85: { Verdadeiro: 'Seguiu a regra', Falso: 'Não seguiu a regra' },
}
const shown = (x, i = D.i) => verdicts[i]?.[x] ?? x
function lab(i) {
  const s = S,
    v = D.launch.variant
  talk = {}
  if (!s.touched) ready = 'Mexa na montagem antes de conferir.'
  if (i <= 46) return stripLab(i, s)
  if (i <= 49) return percentTalk(i, s)
  if (i <= 54) return cellLab(i, s)
  if (i <= 57) return planeLab(i, s)
  if (i <= 59) return symmetryLab(i, s)
  if (i === 60) return blockLab(s)
  if (i === 61) return sumLab(s)
  if (i === 64) return groupLab(s)
  if (i <= 74) return countLab(i, s)
  if (i === 76 || i === 78) return diceLab(i, s)
  if (i <= 79) return urnLab(i, s)
  if (s.kind === 'truth') return ruleLab(i, s)
  if (s.kind === 'order') return queueLab(s, v)
  return exceptionLab(i, s, v)
}
function stripLab(i, s) {
  const [a, b] = ['first', 'second'].map((k) => sum(s[k].pieces.filter((_, j) => s[k].painted[j]))),
    [n, m] = ['first', 'second'].map((k) => sum(s[k].pieces)),
    c = (b * n) / m,
    q = s.quantity,
    far = s.second.whole,
    single = [43, 46].includes(i),
    on = s.first.pieces.filter((_, j) => s.first.painted[j]),
    A = a + '/' + n,
    B = b + '/' + m,
    swap = B === c + '/' + n ? B : B + ', que é ' + c + '/' + n
  const measure = (k) => {
    const t = s[k]
    return (
      '<div class="measure" style="width:' +
      (100 * t.whole) / Math.max(s.first.whole, far) +
      '%"><b>' +
      (i === 41 ? (k === 'first' ? 'A · fita de ' : 'B · pedaço de ') : k === 'first' ? 'A' : 'B') +
      (i === 41 ? '' : ' · ') +
      (i === 43
        ? q + ' objetos'
        : i === 46
          ? 'a parte pintada tem ' + q + ' objetos'
          : t.whole + (i === 44 ? ' L' : ' m')) +
      '</b><div class="strip2 weighted">' +
      t.pieces
        .map((w, j) =>
          btn(
            w,
            "paint('" + k + "'," + j + ')',
            t.painted[j],
            'style="flex:' + w + '" aria-label="Trecho ' + (j + 1) + ', tamanho ' + w + '"',
          ),
        )
        .join('') +
      '</div></div>'
    )
  }
  if (!a) ready = 'Pinte uma parte da faixa A.'
  else if (!single && !b) ready = 'Pinte uma parte da faixa B.'
  const pieces = [
    on.length / s.first.pieces.length,
    'Você contou os trechos, mas eles têm tamanhos diferentes. Some os números deles.',
  ]
  if (i === 39) {
    tip = 'As duas faixas têm 1 metro. Que fração de cada uma você pintou?'
    talk = {
      step: 'A mede ' + A + '. B mede ' + swap + '. B menos A: ' + c + '/' + n + ' − ' + A + ' = ?',
      slips: [
        [(a - c) / n, 'Você fez A menos B. A pergunta quer B menos A.'],
        [c - a, 'Esse número conta pedaços de 1/' + n + ' de metro. Escreva como fração do metro.'],
        [(c + a) / n, 'Você juntou as duas faixas. A pergunta quer a diferença.'],
        [b - a, 'Os números de A e de B têm tamanhos diferentes. Escreva as duas com o ' + n + '.'],
      ],
      done:
        'B mede ' +
        c +
        '/' +
        n +
        ' e A mede ' +
        A +
        '. ' +
        c +
        '/' +
        n +
        ' − ' +
        A +
        ' = ' +
        measured(c - a, n, 'metro') +
        '.',
    }
  } else if (i === 40) {
    if (a && b && a !== c)
      ready = 'Pinte a mesma fração nas duas. Você pintou ' + A + ' de A e ' + B + ' de B.'
    tip = 'A faixa A tem 1 metro e a B tem ' + far + '. Quanto mede cada parte pintada?'
    talk = {
      step:
        'Em A são ' +
        B +
        ' de metro. Em B são ' +
        far +
        ' vezes isso: ' +
        b * far +
        '/' +
        m +
        '. Agora tire A.',
      slips: [
        [0, 'A fração é a mesma, mas as faixas têm tamanhos diferentes. Compare os metros.'],
        [
          (b * far) / m,
          ratio(b * far, m) + ' é a medida da parte pintada de B. Falta tirar a de A.',
        ],
        [far - 1, 'Essa é a diferença entre as faixas inteiras. Compare só as partes pintadas.'],
        [(-b * (far - 1)) / m, 'Você fez A menos B. A pergunta quer B menos A.'],
      ],
      done:
        'Em A são ' +
        B +
        ' de metro. Em B, ' +
        b * far +
        '/' +
        m +
        '. A diferença é ' +
        measured(b * (far - 1), m, 'metro') +
        ': a fração é a mesma, mas a faixa B é maior.',
    }
  } else if (i === 41) {
    tip = 'Escreva a fita e o pedaço com partes do mesmo tamanho. Depois veja quantos cabem.'
    talk = {
      step:
        'A fita tem ' +
        A +
        ' e o pedaço tem ' +
        swap +
        '. Quantas vezes ' +
        c +
        ' cabe em ' +
        a +
        '?',
      slips: [
        [c / a, 'Você dividiu B por A. A pergunta quer quantos pedaços B cabem em A.'],
        [
          Math.floor(a / c),
          Math.floor(a / c) +
            (Math.floor(a / c) === 1 ? ' pedaço inteiro cabe' : ' pedaços inteiros cabem') +
            ', mas sobra um tanto de fita. Que parte do pedaço ela dá?',
        ],
        [a / n, 'Essa é a medida da fita. Quantos pedaços B cabem nela?'],
        [(a - c) / n, 'Você tirou um pedaço da fita. A pergunta quer quantos cabem.'],
        [a / b, 'Os números de A e de B têm tamanhos diferentes. Escreva as duas com o ' + n + '.'],
      ],
      done:
        'A fita tem ' +
        A +
        ' e o pedaço tem ' +
        c +
        '/' +
        n +
        ': ' +
        a +
        ' ÷ ' +
        c +
        ' = ' +
        ratio(a, c) +
        '.',
    }
  } else if (i === 42 || i === 45) {
    if (i === 45 && a !== n / 2)
      ready = 'Pinte a faixa A até a metade. Ela vale ' + n + ', e você pintou ' + a + '.'
    else if (i === 45 && b !== m / 2)
      ready = 'Pinte também a metade da faixa B. Ela vale ' + m + ', e você pintou ' + b + '.'
    else if (a && b && a !== c)
      ready =
        'As duas partes ainda não têm o mesmo tamanho. Você pintou ' + A + ' de A e ' + B + ' de B.'
    tip = 'Some os números pintados de A. Depois some todos os números da faixa.'
    talk = {
      step:
        (on.length > 1 ? 'Pintados: ' + on.join(' + ') + ' = ?' : 'Pintado: ' + a + '.') +
        ' Escreva esse número sobre ' +
        n +
        '.',
      slips: [
        pieces,
        [a, a + ' é a soma dos trechos pintados. A faixa toda vale ' + n + '.'],
        [(n - a) / n, 'Essa é a parte que ficou sem cor.'],
      ],
      done:
        A +
        ' de A e ' +
        B +
        ' de B têm o mesmo tamanho' +
        (same(a, n) ? ': as duas valem ' + ratio(a, n) : '') +
        '.',
    }
  } else if (i === 43) {
    const r = (q * a) / n
    if (a === n) ready = 'Deixe um trecho sem pintar: separe só uma parte.'
    else if (a && !Number.isInteger(r))
      ready = 'Com ' + a + ' de ' + n + ', um objeto ficaria cortado. Mude um trecho.'
    tip = 'A faixa inteira vale ' + n + ' partes e tem ' + q + ' objetos.'
    talk = {
      step: Number.isInteger(q / n)
        ? q +
          ' ÷ ' +
          n +
          ' = ' +
          q / n +
          ' em cada parte. Você pintou ' +
          a +
          ': ' +
          a +
          ' × ' +
          q / n +
          ' = ?'
        : 'Cada 2 partes têm ' +
          (2 * q) / n +
          ' objetos. Você pintou ' +
          a +
          ' partes. Quantos objetos são?',
      slips: [
        [q - r, q - r + ' é o que ficou sem pintar. A pergunta quer a parte pintada.'],
        [a, a + ' é a soma dos trechos. Quantos objetos eles têm?'],
        [q / n, 'Esse é o valor de uma parte só. Você pintou ' + a + '.'],
        [q, q + ' é a coleção toda.'],
      ],
      done: ratio(a, n) + ' de ' + q + ' objetos: ' + q + ' × ' + a + ' ÷ ' + n + ' = ' + r + '.',
    }
  } else if (i === 46) {
    const r = (q * n) / a
    if (a === n) ready = 'Deixe um trecho sem pintar: a parte pintada é só um pedaço da coleção.'
    else if (a && !Number.isInteger(r))
      ready = 'Com ' + a + ' de ' + n + ', um objeto ficaria cortado. Mude um trecho.'
    tip = 'Os ' + q + ' objetos estão só na parte pintada. Quanto vale uma parte?'
    talk = {
      step:
        a === 1
          ? 'Uma parte tem ' + q + '. A coleção tem ' + n + ' partes: ' + n + ' × ' + q + ' = ?'
          : 'Você pintou ' +
            a +
            ' partes: ' +
            q +
            ' ÷ ' +
            a +
            ' = ? em cada uma. A coleção tem ' +
            n +
            '.',
      slips: [
        [
          (q * a) / n,
          'Você tirou uma parte dos ' + q + '. Mas os ' + q + ' já são a parte pintada.',
        ],
        [q, q + ' é só a parte pintada. Falta o resto da coleção.'],
        [q / a, 'Esse é o valor de uma parte. A coleção tem ' + n + '.'],
        [q * n, 'Os ' + q + ' objetos estão em ' + a + ' partes, não em uma só.'],
      ],
      done:
        q +
        ' ÷ ' +
        a +
        ' = ' +
        fmt(q / a) +
        ' em cada parte. ' +
        n +
        ' × ' +
        fmt(q / a) +
        ' = ' +
        r +
        ' objetos.',
    }
  } else {
    tip = 'Nas duas jarras cabe 1 litro. Que fração de cada uma você pintou?'
    talk = {
      step:
        'A tem ' + A + ' de litro. B tem ' + swap + '. Some: ' + A + ' + ' + c + '/' + n + ' = ?',
      slips: [
        [
          (a + b) / (n + m),
          'Você somou em cima e embaixo. As partes precisam ter o mesmo tamanho.',
        ],
        [a + c, 'Esse número conta partes de 1/' + n + ' de litro. Escreva em litros.'],
        [(a + b) / n, 'As partes de B são maiores. Escreva B também com o ' + n + '.'],
        [Math.abs(c - a) / n, 'Você achou a diferença. A pergunta quer as duas juntas.'],
        [a / n, 'Esse é só o que saiu de A. Falta B.'],
        [c / n, 'Esse é só o que saiu de B. Falta A.'],
      ],
      done: A + ' + ' + c + '/' + n + ' = ' + measured(a + c, n, 'litro') + '.',
    }
  }
  return panel(
    'Toque para pintar ou apagar',
    measure('first') + (single ? '' : measure('second')),
    'Cada número é o tamanho do trecho.',
  )
}
function percentTalk(i, s) {
  const p = i === 49 ? s.percent : s.change,
    b = s.base,
    d = s.secondChange,
    sign = (x) => (x < 0 ? '−' : '+') + Math.abs(x) + '%',
    mid = (b * (100 + p)) / 100,
    value = (x) =>
      i === 47
        ? (100 * x) / (100 + p)
        : i === 49
          ? (100 * x) / p
          : (x * (100 + p) * (100 + d)) / 10000,
    neat = (x) => Math.abs(value(x) * 100 - Math.round(value(x) * 100)) < 1e-7,
    r = value(b)
  if (i !== 49 && !p) ready = 'Escolha uma mudança diferente de zero.'
  else if (i === 48 && !d) ready = 'Escolha uma segunda mudança diferente de zero.'
  else if (i === 49 && p === 100) ready = 'Escolha uma porcentagem menor que 100.'
  else if (!neat(b)) {
    const near = range(500)
      .flatMap((k) => [b - k, b + k])
      .find((x) => x >= 10 && x <= 2000 && neat(x))
    ready = 'Com esses números a resposta fica muito quebrada. Troque ' + b + ' por ' + near + '.'
  }
  if (i === 47) {
    tip =
      'O valor de antes é 100%. Com a mudança de ' +
      sign(p) +
      ', o quadro mostra ' +
      (100 + p) +
      '%.'
    talk = {
      step:
        b +
        ' são ' +
        (100 + p) +
        '%. Então 1% é ' +
        b +
        ' ÷ ' +
        (100 + p) +
        ' = ? O valor de antes é 100 vezes isso.',
      slips: [
        [
          b - (b * p) / 100,
          'Você calculou ' +
            Math.abs(p) +
            '% de ' +
            b +
            '. Mas a taxa foi calculada sobre o valor de antes.',
        ],
        [mid, 'Você fez a mudança outra vez. ' + b + ' já é o valor de depois.'],
        [b, b + ' é o valor de depois da mudança.'],
        [b - p, 'A mudança é de ' + Math.abs(p) + '%, não de ' + Math.abs(p) + ' unidades.'],
      ],
      done:
        b +
        ' são ' +
        (100 + p) +
        '% do valor de antes: ' +
        b +
        ' ÷ ' +
        (100 + p) +
        ' × 100 = ' +
        fmt(r) +
        '.',
    }
  } else if (i === 49) {
    tip = 'O total é 100%. O quadro mostra só ' + p + '%.'
    talk = {
      step: b + ' são ' + p + '%. Então 1% é ' + b + ' ÷ ' + p + ' = ? O total é 100 vezes isso.',
      slips: [
        [(b * p) / 100, 'Você achou ' + p + '% de ' + b + '. Mas ' + b + ' já são os ' + p + '%.'],
        [b / p, 'Esse é o valor de 1%. O total tem 100%.'],
        [
          (b * (100 + p)) / 100,
          'Você somou ' + p + '% a ' + b + '. ' + b + ' é só uma parte do total.',
        ],
        [b + p, 'Você juntou a quantidade com a porcentagem.'],
      ],
      done:
        b +
        ' ÷ ' +
        p +
        ' = ' +
        fmt(b / p) +
        ' em cada 1%. 100 × ' +
        fmt(b / p) +
        ' = ' +
        fmt(r) +
        '.',
    }
  } else {
    tip = 'A segunda mudança é calculada sobre o valor que ficou depois da primeira.'
    talk = {
      step:
        b +
        ' com ' +
        sign(p) +
        ' vira ' +
        fmt(mid) +
        '. Agora faça ' +
        sign(d) +
        ' sobre ' +
        fmt(mid) +
        '.',
      slips: [
        [mid, fmt(mid) + ' é o valor depois da primeira mudança. Falta a segunda.'],
        [
          (b * (100 + p + d)) / 100,
          'Você juntou as duas taxas. A segunda é sobre ' + fmt(mid) + ', não sobre ' + b + '.',
        ],
        [(b * (100 + d)) / 100, 'Você fez só a segunda mudança. Falta a primeira.'],
        [(mid * Math.abs(d)) / 100, 'Esse é o tamanho da segunda mudança. Qual é o valor final?'],
      ],
      done:
        b +
        ' virou ' +
        fmt(mid) +
        ' com ' +
        sign(p) +
        '. Depois, com ' +
        sign(d) +
        ', virou ' +
        fmt(r) +
        '.',
    }
  }
  return panel(
    i === 47 ? 'Depois da mudança' : i === 48 ? 'Duas mudanças seguidas' : 'Só uma parte do total',
    big(
      i === 47
        ? '? → ' + sign(p) + ' → ' + b
        : i === 49
          ? b + ' = ' + p + '% de ?'
          : b + ' → ' + sign(p) + ' → ' + sign(d) + ' → ?',
    ),
    flex(
      field(
        'base',
        i === 47 ? 'Valor de depois' : i === 48 ? 'Valor de antes' : 'Parte',
        b,
        10,
        2000,
      ) +
        field(
          i === 49 ? 'percent' : 'change',
          i === 48 ? '1ª mudança %' : i === 49 ? 'Porcentagem' : 'Mudança %',
          p,
          i === 49 ? 1 : -80,
          100,
        ) +
        (i === 48 ? field('secondChange', '2ª mudança %', d, -80, 80) : ''),
    ),
  )
}
function cellLab(i, s) {
  const at = (x, y) => x < 6 && y < 6 && s.cells[y * 6 + x],
    on = range(36).filter((k) => s.cells[k]),
    n = on.length,
    row = on.filter((k) => at((k % 6) + 1, Math.floor(k / 6))).length,
    col = on.filter((k) => at(k % 6, Math.floor(k / 6) + 1)).length,
    shared = row + col,
    around = 4 * n - 2 * shared,
    blue = on.filter((k) => (k + Math.floor(k / 6)) % 2).length,
    gold = n - blue,
    start = D.lab.cells.filter(Boolean).length,
    L = s.side
  if ([51, 53].includes(i) && s.touched && n >= start)
    ready = 'Retire pelo menos uma casa do tabuleiro.'
  if (!n) ready = 'Deixe pelo menos uma casa pintada.'
  if (i === 50 || i === 53) {
    tip =
      'Siga a beira da figura e conte cada lado de fora' +
      (i === 53 ? ', também a beira dos buracos.' : ' uma vez.')
    talk = {
      step:
        'São ' +
        n +
        ' casas: ' +
        n +
        ' × 4 = ' +
        4 * n +
        ' lados. ' +
        (shared
          ? 'Há ' +
            shared +
            (shared === 1 ? ' encontro' : ' encontros') +
            ' entre casas, e cada um esconde 2 lados. Quantos sobram?'
          : 'Nenhuma casa encosta em outra. Quantos ficam na beira?'),
      slips: [
        [n, n + ' é a quantidade de casas. O perímetro conta os lados da beira.'],
        [4 * n, 'Você contou também os lados encostados, que ficam por dentro.'],
        [4 * n - shared, 'Cada encontro esconde 2 lados, um de cada casa.'],
        [shared, 'Esses são os lados de dentro. A pergunta quer os da beira.'],
      ],
      done:
        n +
        ' casas têm ' +
        4 * n +
        ' lados. ' +
        (shared
          ? shared +
            (shared === 1 ? ' encontro esconde ' : ' encontros escondem ') +
            2 * shared +
            ': ' +
            4 * n +
            ' − ' +
            2 * shared +
            ' = ' +
            around +
            ' na beira.'
          : 'Todos ficam na beira.'),
    }
  } else if (i === 52) {
    tip = 'Procure duas casas pintadas que se encostam. Conte cada encontro uma vez.'
    talk = {
      step:
        'Lado a lado há ' +
        row +
        (row === 1 ? ' encontro' : ' encontros') +
        '. Conte agora os de uma casa em cima da outra e some.',
      slips: [
        [2 * shared, 'Você contou cada encontro duas vezes, uma para cada casa.'],
        [around, 'Essa é a volta da figura. A pergunta quer os lados de dentro.'],
        [n, n + ' é a quantidade de casas.'],
        [row, 'Esses são só os encontros lado a lado. Faltam os de cima para baixo.'],
        [col, 'Esses são só os encontros de cima para baixo. Faltam os lado a lado.'],
      ],
      done:
        row +
        ' lado a lado e ' +
        col +
        ' de cima para baixo: ' +
        row +
        ' + ' +
        col +
        ' = ' +
        shared +
        '.',
    }
  } else if (i === 51) {
    tip = 'Conte as casas azuis. Depois conte as amarelas.'
    talk = {
      step:
        'São ' +
        blue +
        ' azuis e ' +
        gold +
        ' amarelas: ' +
        Math.max(blue, gold) +
        ' − ' +
        Math.min(blue, gold) +
        ' = ?',
      slips: [
        [n, n + ' são todas as casas. Separe por cor.'],
        [blue, 'Essas são só as casas azuis. Compare com as amarelas.'],
        [gold, 'Essas são só as casas amarelas. Compare com as azuis.'],
      ],
      done:
        blue +
        ' azuis e ' +
        gold +
        ' amarelas. ' +
        (blue === gold
          ? 'Deu a mesma quantidade, mas ainda é preciso testar se os dominós encaixam.'
          : 'Cada dominó cobre uma de cada cor, então vai sobrar casa sem dominó.'),
    }
  } else {
    if (n && L === 1 && s.touched) ready = 'Escolha um lado maior que 1 cm.'
    tip = 'Qual é a área de um quadradinho só, com lado de ' + L + ' cm?'
    talk = {
      step:
        'Um quadradinho tem ' +
        L +
        ' × ' +
        L +
        ' = ' +
        L * L +
        ' cm². São ' +
        n +
        ': ' +
        n +
        ' × ' +
        L * L +
        ' = ?',
      slips: [
        [n, n + ' é a quantidade de quadradinhos. Cada um tem mais de 1 cm².'],
        [
          n * L,
          'Você multiplicou pelo lado uma vez só. Cada quadradinho tem ' + L + ' × ' + L + ' cm².',
        ],
        [around * L, 'Essa é a volta da figura, em cm. A área é o que está dentro.'],
        [n * 2 * L, L + ' × ' + L + ' não é ' + L + ' × 2.'],
        [L * L, 'Essa é a área de um quadradinho só.'],
      ],
      done:
        'Cada quadradinho tem ' +
        L +
        ' × ' +
        L +
        ' = ' +
        L * L +
        ' cm². ' +
        n +
        ' × ' +
        L * L +
        ' = ' +
        n * L * L +
        ' cm².',
    }
  }
  return panel(
    [51, 53].includes(i) ? 'Toque para tirar ou pôr de volta' : 'Toque para pintar ou apagar',
    grid(6, 6, (k) =>
      btn(
        '',
        'let a=S.cells.slice();a[' + k + ']=!a[' + k + '];edit({cells:a})',
        s.cells[k],
        'aria-label="Linha ' +
          (1 + Math.floor(k / 6)) +
          ' coluna ' +
          (1 + (k % 6)) +
          '" ' +
          (i === 51
            ? 'style="background:' +
              (s.cells[k] ? ((k + Math.floor(k / 6)) % 2 ? '#324893' : '#ffd365') : '#fff') +
              '"'
            : ''),
      ),
    ),
    i === 54
      ? step('side', 'Lado em cm', L, 1, 5)
      : flex(
          btn('Limpar', 'edit({cells:Array(36).fill(false)})') +
            btn('Figura inicial', 'edit({cells:D.lab.cells.slice()})'),
        ),
  )
}
function planeLab(i, s) {
  const { x, y, axis, turns } = s,
    turn = i === 57,
    h = axis === 'horizontal',
    [X, Y] = turn
      ? [
          [x, y],
          [-y, x],
          [-x, -y],
          [y, -x],
        ][turns].map((k) => k || 0)
      : h
        ? [x, -y || 0]
        : [-x || 0, y],
    pair = (a, b) => '(' + minus(a) + ', ' + minus(b) + ')',
    old = h ? y : x,
    novo = h ? Y : X,
    far = Math.abs(old),
    [side, back] = h
      ? old > 0
        ? ['acima', 'abaixo']
        : ['abaixo', 'acima']
      : old > 0
        ? ['à direita', 'à esquerda']
        : ['à esquerda', 'à direita']
  if (turn) {
    if (!turns) ready = 'Escolha um giro.'
    if (!x && !y) ready = 'O ponto está no centro e não sai do lugar. Leve-o para outra casa.'
    tip = 'A bolinha roxa é o ponto depois do giro. Quantas casas ela está para o lado do centro?'
    const path = [
      [x, y],
      [-y || 0, x],
      [-x || 0, -y || 0],
      [y, -x || 0],
    ].slice(0, turns + 1)
    talk = {
      label: 'O x depois do giro',
      step:
        'O ponto está em ' +
        pair(x, y) +
        '. Num giro de ' +
        turns * 90 +
        '°, ' +
        [
          '',
          'o x novo é o y de antes, com o sinal trocado.',
          'os dois números trocam de sinal.',
          'o x novo é o y de antes, com o mesmo sinal.',
        ][turns],
      slips: [
        [x, 'Esse é o x de antes do giro.'],
        [Y, 'Esse é o y depois do giro. A pergunta quer o x.'],
        [-X, 'Confira o lado: à direita do centro o x é positivo, e à esquerda é negativo.'],
      ],
      done: path.map(([a, b]) => pair(a, b)).join(' → ') + '. O x ficou ' + minus(X) + '.',
    }
  } else {
    if (!old) ready = 'O ponto está em cima do espelho. Leve-o para outro lugar.'
    tip = 'O reflexo fica do outro lado do espelho, à mesma distância.'
    talk = {
      label: h ? 'O y do reflexo' : 'O x do reflexo',
      step:
        'O ponto está ' +
        far +
        (far === 1 ? ' casa ' : ' casas ') +
        side +
        ' do espelho. O reflexo fica ' +
        far +
        ' ' +
        back +
        '. Que número é esse?',
      slips: [
        [old, 'Esse é o número do ponto. O reflexo fica do outro lado do espelho.'],
        [2 * far, 'Você contou do ponto até o reflexo. Conte só do espelho até o reflexo.'],
        [h ? x : y, 'Esse número é o mesmo nos dois. Qual deles mudou?'],
      ],
      done:
        pair(x, y) +
        ' vira ' +
        pair(X, Y) +
        '. Só o ' +
        (h ? 'y' : 'x') +
        ' trocou de sinal: ' +
        minus(novo) +
        '.',
    }
  }
  const point = (x, y, c) =>
    '<circle cx="' +
    (200 + 20 * x) +
    '" cy="' +
    (95 - 20 * y) +
    '" r="7" fill="' +
    c +
    '" stroke="#182543" stroke-width="2"/>'
  return panel(
    'Centro (0, 0) · ponto ' + pair(x, y),
    svg(
      range(9)
        .map(
          (k) =>
            line(120 + 20 * k, 15, 120 + 20 * k, 175, '#c9d3f0', 1) +
            line(120, 15 + 20 * k, 280, 15 + 20 * k, '#c9d3f0', 1),
        )
        .join('') +
        line(105, 95, 295, 95, !turn && h ? 'var(--berry)' : '#7e8ba9') +
        line(200, 4, 200, 186, turn || h ? '#7e8ba9' : 'var(--berry)') +
        txt(310, 101, 'x') +
        txt(216, 15, 'y') +
        point(x, y, '#ffc02e') +
        point(X, Y, 'var(--berry)'),
    ),
    flex(field('x', 'x', x, -4, 4) + field('y', 'y', y, -4, 4)) +
      (turn
        ? toggleRow('turns', ['0°', '90°', '180°', '270°'], turns)
        : flex(
            ['vertical', 'horizontal']
              .map((a) => btn('Espelho ' + a, "edit({axis:'" + a + "'})", axis === a))
              .join(''),
          )),
  )
}
function symmetryLab(i, s) {
  const square = s.figure === 'quadrado',
    w = square ? 56 : 77,
    h = square ? 56 : 44,
    fold = i === 58,
    ang = fold ? -2 * s.axisAngle : -90 * s.turns,
    name = square ? 'quadrado' : 'retângulo',
    fits = fold ? s.axisAngle % (square ? 45 : 90) === 0 : square || s.turns % 2 === 0
  if (!fold && !s.turns) ready = 'Escolha um giro diferente de 0°.'
  tip =
    'A figura roxa é a ' +
    (fold ? 'imagem no espelho' : 'figura girada') +
    '. Ela cobre a laranja inteira?'
  talk = {
    step: 'Olhe os quatro cantos: cada canto roxo caiu em cima de um canto laranja?',
    slips: [
      ['Sim', 'Olhe de novo: sobrou canto roxo fora da figura laranja.'],
      ['Não', 'Olhe de novo: não sobrou nada de fora. As duas figuras se cobrem.'],
    ],
    done: fold
      ? fits
        ? 'Com a linha a ' +
          s.axisAngle +
          '°, o ' +
          name +
          ' e a imagem dele se cobrem. A linha é um eixo de simetria.'
        : 'Com a linha a ' +
          s.axisAngle +
          '°, a imagem do ' +
          name +
          ' sai para fora. Essa linha não é eixo de simetria.'
      : fits
        ? 'Depois de girar ' + s.turns * 90 + '°, o ' + name + ' ficou igual ao que era.'
        : 'Depois de girar ' +
          s.turns * 90 +
          '°, o lado comprido do retângulo ficou em pé. Ele não cobre a figura do começo.',
  }
  const rect = (r, c) =>
    '<rect transform="rotate(' +
    r +
    ' 200 95)" x="' +
    (200 - w) +
    '" y="' +
    (95 - h) +
    '" width="' +
    2 * w +
    '" height="' +
    2 * h +
    '" stroke="' +
    c +
    '" stroke-width="4" fill="' +
    c +
    '" fill-opacity=".18"/>'
  return panel(
    'Laranja: a figura · Roxa: ' + (fold ? 'a imagem no espelho' : 'depois do giro'),
    svg(
      rect(0, '#d4810c') +
        rect(ang, '#593bc8') +
        (fold
          ? '<path d="M80 95H320" stroke="#151d42" stroke-dasharray="6 3" stroke-width="3" transform="rotate(' +
            -s.axisAngle +
            ' 200 95)"/>'
          : ''),
    ),
    flex(
      ['quadrado', 'retangulo']
        .map((a, k) =>
          btn(k ? 'Retângulo' : 'Quadrado', "edit({figure:'" + a + "'})", s.figure === a),
        )
        .join(''),
    ) +
      (fold
        ? step('axisAngle', 'Linha em graus', s.axisAngle, 0, 165, 15)
        : toggleRow('turns', ['0°', '90°', '180°', '270°'], s.turns)),
  )
}
function blockLab(s) {
  const names = ['círculo', 'quadrado', 'triângulo', 'estrela'],
    p = s.position,
    full = Math.floor(p / 3),
    r = p % 3,
    place = ['3ª', '1ª', '2ª'][r]
  options = names
  if (p <= 6) ready = 'Escolha uma posição depois da 6, que não aparece no desenho.'
  if (new Set(s.block).size === 1) ready = 'Use pelo menos duas figuras diferentes no bloco.'
  tip = 'O bloco tem 3 figuras. Quantos blocos inteiros cabem em ' + p + '?'
  talk = {
    step:
      p +
      ' ÷ 3 = ' +
      full +
      (r
        ? ' e ' + (r === 1 ? 'sobra 1' : 'sobram 2') + '. Conte as que sobraram no começo do bloco.'
        : ' e não sobra nada. A posição ' + p + ' fecha um bloco.'),
    slips: names.map((n, k) => {
      const spots = range(3).filter((j) => s.block[j] === k)
      return [
        n,
        spots.length
          ? 'No bloco, ' +
            n +
            (spots.length > 1
              ? ' é a ' + spots.map((j) => j + 1 + 'ª').join(' e a ')
              : ' é só a ' + (spots[0] + 1) + 'ª') +
            '. Em que lugar do bloco cai a posição ' +
            p +
            '?'
          : 'Essa figura não está no seu bloco.',
      ]
    }),
    done:
      (r ? p + ' = ' + full + ' × 3 + ' + r : p + ' = ' + full + ' × 3') +
      '. A posição ' +
      p +
      ' é a ' +
      place +
      ' do bloco: ' +
      names[s.block[(p - 1) % 3]] +
      '.',
  }
  return panel(
    'Toque para trocar as figuras do bloco',
    flex(
      s.block
        .map((v, k) =>
          btn(
            '●■▲★'[v],
            'let b=S.block.slice();b[' + k + ']=(' + v + '+1)%4;edit({block:b})',
            false,
            'aria-label="' + (k + 1) + 'ª figura: ' + names[v] + '"',
          ),
        )
        .join(''),
    ) +
      big(
        range(6)
          .map((k) => '●■▲★'[s.block[k % 3]])
          .join('  ') + ' …',
      ),
    step('position', 'Posição', p, 1, 20),
  )
}
function sumLab(s) {
  const list = [s.start, s.second]
  while (list.length < s.position) list.push(list.at(-1) + list.at(-2))
  const [a, b, r] = list.slice(-3)
  tip = 'Some sempre os dois últimos números da fila.'
  talk = {
    step: 'Os dois últimos são ' + a + ' e ' + b + ': ' + a + ' + ' + b + ' = ?',
    slips: [
      [b, b + ' é o último que já aparece. Falta o próximo.'],
      [2 * b, 'Você dobrou o último. Some os dois últimos.'],
      [b + (b - a), 'Você somou de novo o mesmo aumento. Some os dois últimos números.'],
      [sum(list.slice(0, -1)), 'Você somou a fila toda. São só os dois últimos.'],
      [r + b, 'Você foi uma posição a mais.'],
    ],
    done: 'O número da posição ' + s.position + ' é ' + a + ' + ' + b + ' = ' + r + '.',
  }
  return panel(
    'Cada número é a soma dos dois de antes',
    big(list.slice(0, -1).join(' · ') + ' · ?'),
    flex(field('start', '1º', s.start, 1, 9) + field('second', '2º', s.second, 1, 9)) +
      step('position', 'Posição', s.position, 3, 9),
  )
}
function groupLab(s) {
  const { n, divisor: d } = s,
    g = Math.floor(n / d),
    r = n % d
  tip = 'Olhe o último grupo. Ele tem ' + d + ' peças?'
  if (n < d) ready = 'Ponha pelo menos ' + d + ' peças, para formar um grupo.'
  talk = {
    step:
      'Os grupos completos têm ' +
      g +
      ' × ' +
      d +
      ' = ' +
      g * d +
      ' peças. ' +
      n +
      ' − ' +
      g * d +
      ' = ?',
    slips: [
      [g, g + ' é a quantidade de grupos completos. O resto é o que fica fora deles.'],
      [d - r, 'Isso é o que falta para completar mais um grupo.'],
      [d, 'Se sobrassem ' + d + ', dava para fechar mais um grupo.'],
      [n, n + ' são todas as peças.'],
    ],
    done:
      n +
      ' = ' +
      g +
      ' × ' +
      d +
      ' + ' +
      r +
      '. ' +
      (r ? (r === 1 ? 'Sobra 1.' : 'Sobram ' + r + '.') : 'Não sobra nada.'),
  }
  return panel(
    'Em grupos de ' + d,
    flex(
      range(Math.ceil(n / d))
        .map((k) => '<span class="beads">' + dots(Math.min(d, n - k * d)) + '</span>')
        .join(''),
    ),
    step('n', 'Peças', n, 1, 48) + step('divisor', 'Em cada grupo', d, 2, 9),
  )
}
function countLab(i, s) {
  const { first: a, second: b, third: c, count: n } = s
  if (s.kind === 'tree' || s.kind === 'subsets') {
    const ar = countCases(D.launch, native()),
      sel = s.selected,
      fine = ({ id }) =>
        i === 66 ? id[0] !== id[2] : i === 72 ? id.split(',').includes('1') : true,
      extra = ar.find((x) => sel.includes(x.id) && !fine(x)),
      lost = ar.find((x) => fine(x) && !sel.includes(x.id)),
      r = ar.filter(fine).length
    if (extra)
      ready =
        'Desmarque ' +
        caseName(i, extra.id) +
        (i === 66 ? ': os dois números são iguais.' : ': nenhum dos dois é 1.')
    else if (lost && s.touched)
      ready =
        i === 65
          ? 'Falta lanche com ' +
            snack[0][lost.id[0] - 1] +
            '. Veja se ela foi com todas as bebidas.'
          : i === 67
            ? 'Falta conjunto com a camiseta ' +
              outfit[0][lost.id[0] - 1].toLowerCase() +
              '. Veja se ela foi com todos os bonés.'
            : i === 68
              ? 'Falta par com o A' + lost.id[0] + '. Veja se ele foi com todos os B.'
              : i === 73
                ? 'Falta marcar uma ' + (lost.id[0] === 'A' ? 'fruta.' : 'bebida.')
                : i === 74
                  ? lost.id === '∅'
                    ? 'Não levar nenhum também é uma escolha. Marque “Nenhum”.'
                    : 'Ainda falta uma escolha com ' +
                      (lost.id.length === 1 ? '1 adesivo.' : lost.id.length + ' adesivos.')
                  : 'Falta par que começa com ' + lost.id[0] + '. Olhe essa linha de novo.'
    const each = {
      65: ['fruta', 'frutas', 'as bebidas', 'bebidas', 'a'],
      67: ['camiseta', 'camisetas', 'os bonés', 'bonés', 'a'],
      68: ['item da lista A', 'itens da lista A', 'os itens da lista B', 'itens da lista B', ''],
    }[i]
    if (each) {
      tip = 'Cada ' + each[0] + ' combina com todos os itens da outra lista.'
      if (i !== 68) tip = 'Cada ' + each[0] + ' combina com tod' + each[2][0] + 's ' + each[2] + '.'
      talk = {
        step:
          'São ' + a + ' ' + each[1] + ' e ' + b + ' ' + each[3] + ': ' + a + ' × ' + b + ' = ?',
        slips: [
          [
            a + b,
            a +
              b +
              ' é ' +
              a +
              ' + ' +
              b +
              '. Mas cada ' +
              each[0] +
              ' combina com ' +
              b +
              ' ' +
              each[3] +
              '.',
          ],
          [b, b + ' é só com uma ' + each[0] + '.'],
          [a, a + ' é a quantidade de ' + each[1] + '.'],
        ],
        done:
          'Cada ' +
          each[0] +
          ' combina com ' +
          b +
          ' ' +
          each[3] +
          ': ' +
          a +
          ' × ' +
          b +
          ' = ' +
          r +
          '.',
      }
      if (i === 68) talk.slips[1][1] = b + ' é só com um item da lista A.'
    } else if (i === 66) {
      const eq = Math.min(a, b)
      tip = 'Conte todos os pares. Depois tire os que têm números iguais.'
      talk = {
        step:
          a +
          ' × ' +
          b +
          ' = ' +
          a * b +
          ' pares. Tire os iguais: ' +
          range(eq)
            .map((k) => k + 1 + ' e ' + (k + 1))
            .join(', ') +
          '.',
        slips: [
          [a * b, a * b + ' são todos os pares. Tire os que têm números iguais.'],
          [eq, 'Esses são os pares com números iguais. A pergunta quer os outros.'],
          [a + b, a + b + ' é ' + a + ' + ' + b + '. Conte os pares marcados.'],
        ],
        done:
          a +
          ' × ' +
          b +
          ' = ' +
          a * b +
          ' pares, e ' +
          eq +
          ' têm números iguais: ' +
          a * b +
          ' − ' +
          eq +
          ' = ' +
          r +
          '.',
      }
    } else if (i === 72) {
      tip = 'Marque os pares que começam com 1. Depois, os que terminam em 1.'
      talk = {
        step:
          b +
          ' pares começam com 1 e ' +
          a +
          ' terminam em 1. O par 1 e 1 está nos dois grupos: conte-o uma vez só.',
        slips: [
          [a + b, 'O par 1 e 1 foi contado duas vezes.'],
          [a * b, 'Esses são todos os pares. Conte só os que têm o 1.'],
          [b, 'Esses são só os que começam com 1.'],
          [a, 'Esses são só os que terminam em 1.'],
          [r - 1, 'O par 1 e 1 também tem o 1.'],
        ],
        done:
          b +
          ' começam com 1 e ' +
          a +
          ' terminam em 1. O par 1 e 1 conta uma vez só: ' +
          b +
          ' + ' +
          a +
          ' − 1 = ' +
          r +
          '.',
      }
    } else if (i === 73) {
      tip = 'Você leva uma coisa só. Conte as frutas e depois as bebidas.'
      talk = {
        step: 'São ' + a + ' frutas e mais ' + b + ' bebidas: ' + a + ' + ' + b + ' = ?',
        slips: [
          [
            a * b,
            a * b + ' é ' + a + ' × ' + b + '. Isso seria levar uma fruta e uma bebida juntas.',
          ],
          [a, 'Essas são só as frutas.'],
          [b, 'Essas são só as bebidas.'],
        ],
        done: 'É uma coisa só, fruta ou bebida: ' + a + ' + ' + b + ' = ' + r + '.',
      }
    } else {
      tip = 'Cada adesivo tem 2 escolhas: levar ou deixar.'
      talk = {
        step:
          'São ' +
          n +
          ' adesivos: ' +
          range(n)
            .map(() => 2)
            .join(' × ') +
          ' = ?',
        slips: [
          [r - 1, 'Falta a escolha de não levar nenhum.'],
          [2 * n, 'Cada adesivo novo dobra as escolhas. Não soma 2.'],
          [n, n + ' é a quantidade de adesivos. Dá para levar vários, ou nenhum.'],
        ],
        done:
          'Cada adesivo vai ou fica: ' +
          range(n)
            .map(() => 2)
            .join(' × ') +
          ' = ' +
          r +
          ', contando a de não levar nenhum.',
      }
    }
    return panel(
      {
        65: 'Fruta + bebida',
        66: 'Um número de cada lista',
        67: 'Camiseta + boné',
        68: 'Lista A + lista B',
        72: 'Pelo menos um número 1',
        73: 'Uma fruta ou uma bebida',
        74: n + ' adesivos: ' + [...'ABCD'].slice(0, n).join(', '),
      }[i],
      flex(
        ar
          .map((x, k) =>
            btn(
              esc(caseName(i, x.id)),
              "mark('selected',countCases(D.launch,native())[" + k + '].id)',
              sel.includes(x.id),
            ),
          )
          .join(''),
      ),
      flex(btn('Limpar', 'edit({selected:[]})')),
    )
  }
  if (i === 70) {
    const k = s.boxes,
      load = range(k).map((j) => s.positions.filter((p) => p === j).length)
    if (s.touched && load.includes(0))
      ready =
        'A caixa ' + (load.indexOf(0) + 1) + ' está vazia. Toque numa ficha para levá-la até lá.'
    tip = 'Com uma ficha em cada caixa, nenhuma repetiu ainda.'
    talk = {
      step: 'São ' + k + ' caixas. Depois de pôr uma ficha em cada, para onde vai a próxima?',
      slips: [
        [k, 'Com ' + k + ' fichas, cada caixa pode ficar com uma só.'],
        [2 * k, 'Com ' + 2 * k + ' acontece, mas dá para garantir com menos.'],
        [2, 'As duas podem ir para caixas diferentes.'],
        [
          s.positions.length,
          'Com ' + s.positions.length + ' acontece, mas dá para garantir com menos.',
        ],
      ],
      done:
        'Com ' +
        k +
        ' fichas, pode ficar uma em cada caixa. A próxima repete: ' +
        (k + 1) +
        ' fichas.',
    }
    return panel(
      'Toque em uma ficha para mudar de caixa',
      flex(
        range(k)
          .map(
            (z) =>
              '<div class="boxitem">Caixa ' +
              (z + 1) +
              flex(
                s.positions
                  .map((p, j) =>
                    p === z
                      ? btn(
                          j + 1,
                          'let p=S.positions.slice();p[' +
                            j +
                            ']=(' +
                            z +
                            '+1)%S.boxes;edit({positions:p})',
                          false,
                          'aria-label="Ficha ' + (j + 1) + '"',
                        )
                      : '',
                  )
                  .join(''),
              ) +
              '</div>',
          )
          .join(''),
      ),
    )
  }
  if (i === 69) {
    const down = range(n).map((k) => n - k),
      r = down.reduce((x, y) => x * y, 1)
    tip = 'Quantas peças podem ficar no 1º lugar? E depois, quantas sobram para o 2º?'
    talk = {
      step:
        'São ' +
        n +
        ' para o 1º lugar, ' +
        (n - 1) +
        ' para o 2º e assim por diante: ' +
        down.join(' × ') +
        ' = ?',
      slips: [
        [n, n + ' é a quantidade de peças. A pergunta quer as filas.'],
        [n * (n - 1), 'Você decidiu só os dois primeiros lugares.'],
        [n * n, 'Depois de usar uma peça, sobra uma a menos para o próximo lugar.'],
        [
          sum(down),
          'Você somou as escolhas. Cada escolha combina com todas as seguintes: multiplique.',
        ],
        [n ** n, 'A mesma peça não pode ficar em dois lugares.'],
      ],
      done: down.join(' × ') + ' = ' + r + ' filas diferentes.',
    }
    return panel(
      'Troque a ordem das peças',
      flex(
        (s.line || range(n))
          .map((k, j) => btn(String.fromCharCode(65 + k), 'swap(' + j + ')', s.pick === j))
          .join(''),
      ),
      'Toque em duas peças para trocá-las de lugar.',
    )
  }
  const seen = s.ways || [],
    p = s.p ?? 0,
    lost = range(a).find((x) => range(b * c).some((k) => !seen.includes(x * 100 + k)))
  if (s.touched && lost != null)
    ready =
      'Falta caminho pela ponte ' + (lost + 1) + '. Marque todas as trilhas com todas as saídas.'
  tip = 'Quantos caminhos passam pela ponte 1? As outras pontes têm quantos?'
  talk = {
    step:
      b +
      ' trilhas × ' +
      c +
      ' saídas = ' +
      b * c +
      ' caminhos em cada ponte. São ' +
      a +
      ' pontes: ' +
      a +
      ' × ' +
      b * c +
      ' = ?',
    slips: [
      [
        a + b + c,
        a +
          b +
          c +
          ' é ' +
          a +
          ' + ' +
          b +
          ' + ' +
          c +
          '. Mas cada ponte combina com todas as trilhas e saídas.',
      ],
      [b * c, 'Esses são os caminhos de uma ponte só.'],
      [a * b, 'Falta escolher a saída.'],
      [a * c, 'Falta escolher a trilha.'],
    ],
    done: a + ' pontes × ' + b + ' trilhas × ' + c + ' saídas = ' + a * b * c + ' caminhos.',
  }
  return panel(
    'Escolha a ponte e marque os caminhos dela',
    toggleRow(
      'p',
      range(a).map((k) => 'Ponte ' + (k + 1)),
      p,
    ) +
      flex(
        range(b * c)
          .map((k) =>
            btn(
              'Trilha ' + (1 + Math.floor(k / c)) + ' + saída ' + (1 + (k % c)),
              "mark('ways'," + (p * 100 + k) + ')',
              seen.includes(p * 100 + k),
            ),
          )
          .join(''),
      ),
  )
}
function diceLab(i, s) {
  const total = (k) => Math.floor(k / 6) + (k % 6) + 2,
    goal = range(36).filter((k) => total(k) === s.sum),
    n = goal.length,
    t = s.trials
  // Com outra soma, as marcas antigas não valem mais.
  if (s.goal !== s.sum) {
    s.goal = s.sum
    s.marks = []
  }
  if (s.marks.some((k) => !goal.includes(k))) ready = 'Desmarque a casa que não soma ' + s.sum + '.'
  else if (s.marks.length < n)
    ready = s.marks.length
      ? 'Ainda falta marcar casa que soma ' + s.sum + '.'
      : 'Marque todas as casas que somam ' + s.sum + '.'
  if (i === 76) {
    tip = 'São 36 casas. Quantas não somam ' + s.sum + '?'
    talk = {
      step:
        n +
        (n === 1 ? ' casa soma ' : ' casas somam ') +
        s.sum +
        ': 36 − ' +
        n +
        ' = ? Escreva esse número sobre 36.',
      slips: [
        [n / 36, 'Essa é a chance de dar ' + s.sum + '. A pergunta quer a de não dar.'],
        [36 - n, 'Essas são as casas que servem. Escreva como fração das 36.'],
        [10 / 11, 'As somas não têm a mesma chance. Conte as 36 casas, não as 11 somas.'],
        [n, 'Essas são as casas que somam ' + s.sum + '. A pergunta quer as outras.'],
      ],
      done:
        '36 − ' +
        n +
        ' = ' +
        (36 - n) +
        ' casas não somam ' +
        s.sum +
        ': a chance é ' +
        (36 - n) +
        '/36' +
        same(36 - n, 36) +
        '.',
    }
  } else {
    tip = 'Qual é a chance de a soma dar ' + s.sum + ' em uma rodada? Depois pense nas ' + t + '.'
    talk = {
      step: 'A chance é ' + n + ' em 36. Em ' + t + ' rodadas: ' + t + ' × ' + n + ' ÷ 36 = ?',
      slips: [
        [n, n + ' é a quantidade de casas que somam ' + s.sum + '. Pense nas ' + t + ' rodadas.'],
        [n / 36, 'Essa é a chance em uma rodada. São ' + t + '.'],
        [t / 11, 'As somas não têm a mesma chance. Conte as 36 casas.'],
        [(t * (36 - n)) / 36, 'Essas são as rodadas em que não daria ' + s.sum + '.'],
      ],
      done:
        t +
        ' × ' +
        n +
        ' ÷ 36 = ' +
        (Number.isInteger((t * n) / 9) ? fmt((t * n) / 36) : ratio(t * n, 36)) +
        '. É uma média: em cada tentativa pode dar mais ou menos.',
    }
  }
  return panel(
    'Dois dados · soma ' + s.sum + (i === 78 ? ' · ' + t + ' rodadas' : ''),
    grid(6, 6, (k) =>
      btn(
        total(k),
        "mark('marks'," + k + ')',
        s.marks.includes(k),
        'aria-label="Dados ' +
          (1 + Math.floor(k / 6)) +
          ' e ' +
          (1 + (k % 6)) +
          ', soma ' +
          total(k) +
          '"',
      ),
    ),
    step('sum', 'Soma', s.sum, 2, 12) +
      (i === 78
        ? step('trials', 'Rodadas', t, 6, 96, 6)
        : flex('Cada casa é um resultado dos dois dados.')),
  )
}
function urnLab(i, s) {
  const { red: r, blue: b, replacement: back } = s,
    n = r + b,
    reds = r === 1 ? '1 vermelha' : r + ' vermelhas'
  tip = 'Em cima da fração vão as vermelhas. Embaixo vão todas as fichas.'
  talk = {
    step:
      'São ' +
      reds +
      ' e ' +
      (b === 1 ? '1 azul' : b + ' azuis') +
      '. Quantas fichas há ao todo? Escreva ' +
      r +
      ' sobre esse número.',
    slips: [
      [r / b, 'Você comparou as vermelhas com as azuis. Embaixo vão todas as fichas.'],
      [b / n, 'Essa é a chance de tirar azul.'],
      [r, 'Essa é a quantidade de vermelhas. Compare com todas as fichas.'],
      [1 / n, 'Essa é a chance de tirar uma ficha escolhida. Há mais de uma vermelha.'],
      [1 / 2, 'São duas cores, mas não há a mesma quantidade de cada uma.'],
    ],
    done: reds + ' em ' + n + ' fichas: a chance é ' + r + '/' + n + same(r, n) + '.',
  }
  if (i === 77) {
    if (!s.trials) ready = 'Faça os sorteios antes de conferir.'
    talk.slips.unshift([
      s.trials ? redSample(s) / s.trials : -1,
      'Esse é o resultado dos sorteios. A pergunta quer a chance pelas fichas da urna.',
    ])
    talk.done += ' Os sorteios chegam perto, mas não precisam dar igual.'
  }
  if (i === 79) {
    const [x, y] = back ? [r, n] : [r - 1, n - 1]
    if (!back && r === 1)
      ready = 'Com 1 vermelha, e sem ela voltar, não dá para tirar duas. Ponha mais.'
    tip = 'Pense na 1ª ficha. Depois veja como a urna está na hora da 2ª.'
    talk = {
      step:
        'Na 1ª vez: ' +
        r +
        '/' +
        n +
        '. Na 2ª, a ficha ' +
        (back ? 'já voltou' : 'não voltou') +
        ': ' +
        x +
        '/' +
        y +
        '. Multiplique as duas.',
      slips: [
        [r / n, 'Essa é a chance de uma vermelha. Falta a segunda.'],
        [
          back ? (r * (r - 1)) / (n * (n - 1) || 1) : (r * r) / (n * n),
          back
            ? 'Você tirou uma ficha da urna na 2ª vez. Mas ela voltou.'
            : 'Você contou ' + n + ' fichas nas duas vezes. A primeira não voltou.',
        ],
        [r / n + x / y, 'Você somou as duas chances. As duas precisam acontecer: multiplique.'],
        [2 / n, 'Você contou 2 fichas em ' + n + '. Pense em uma retirada de cada vez.'],
      ],
      done:
        r +
        '/' +
        n +
        ' × ' +
        x +
        '/' +
        y +
        ' = ' +
        ratio(r * x, n * y) +
        '. ' +
        (back
          ? 'A ficha voltou, então a 2ª chance é igual à 1ª.'
          : 'A ficha não voltou, então a 2ª chance mudou.'),
    }
  }
  return panel(
    'V é vermelha · A é azul',
    flex(
      range(r)
        .map((k) => chip('vermelha', 'V' + (k + 1)))
        .join('') +
        range(b)
          .map((k) => chip('azul', 'A' + (k + 1)))
          .join(''),
    ) +
      (i === 77
        ? flex(
            'Vermelhas nos sorteios · ' +
              redSample(s) +
              ' de ' +
              s.trials +
              btn(
                '+ 20 sorteios',
                'edit({trials:Math.min(1000,S.trials+20)})',
                false,
                s.trials >= 1000 ? 'disabled' : '',
              ) +
              btn('Zerar', 'edit({trials:0})'),
          )
        : ''),
    flex(step('red', 'Vermelhas', r, 1, 6) + step('blue', 'Azuis', b, 1, 6)) +
      (i === 79
        ? btn(
            back ? 'A ficha volta (com reposição)' : 'A ficha não volta (sem reposição)',
            'edit({replacement:!S.replacement})',
            back,
          )
        : ''),
  )
}
function ruleLab(i, s) {
  const club = i === 81,
    rows = [
      ['Debinha', true, true],
      ['Dedé', true, false],
      ['Helena', false, true],
      ['Júlio', false, false],
    ],
    say = (p, q) =>
      club
        ? (p ? 'tem crachá azul' : 'não tem crachá azul') +
          ' e ' +
          (q ? 'pôde entrar' : 'não pôde entrar')
        : p && q
          ? 'pegou suco e bolo'
          : p
            ? 'pegou só suco'
            : q
              ? 'pegou só bolo'
              : 'não pegou nada',
    [name] = rows.find(([, p, q]) => p === s.p && q === s.q),
    fact = name + ' ' + say(s.p, s.q)
  if (!s.touched) ready = 'Toque em uma pessoa antes de conferir.'
  tip = club
    ? 'A regra fala só de quem tem crachá azul. ' + name + ' tem?'
    : 'Conte quantas coisas ' + name + ' pegou.'
  talk = {
    step: club
      ? 'A regra só quebra se alguém tem o crachá azul e não pode entrar.'
      : 'Para seguir a regra, tem de ser uma coisa só: suco ou bolo.',
    slips: club
      ? [
          ['Verdadeiro', fact + '. Não foi isso que a regra prometeu.'],
          [
            'Falso',
            s.p
              ? fact + ', como a regra diz.'
              : name + ' não tem crachá azul. A regra não diz nada sobre quem não tem.',
          ],
        ]
      : [
          [
            'Verdadeiro',
            s.p
              ? fact + '. São duas coisas, e só pode uma.'
              : fact + '. A regra pede uma das duas coisas.',
          ],
          ['Falso', fact + '. É uma coisa só.'],
        ],
    done: club
      ? fact +
        '. ' +
        (!s.p
          ? 'A regra só fala de quem tem o crachá, então ela não foi quebrada.'
          : s.q
            ? 'A regra foi cumprida.'
            : 'A regra foi quebrada.')
      : fact +
        (s.p !== s.q
          ? '. É uma coisa só, como a regra pede.'
          : s.p
            ? '. São duas coisas, e só podia uma.'
            : '. A regra pedia uma das duas coisas.'),
  }
  return panel(
    'Toque em uma pessoa',
    flex(
      rows
        .map(([who, p, q]) =>
          btn(
            who + ' ' + say(p, q),
            'edit({p:' + p + ',q:' + q + '})',
            !!s.touched && who === name,
          ),
        )
        .join(''),
    ),
  )
}
function queueLab(s, v) {
  const clues = v
      ? [
          ['Panda', 'Raposa', 'O panda vem antes da raposa.'],
          ['Raposa', 'Gato', 'O gato vem depois da raposa.'],
        ]
      : [
          ['Gato', 'Panda', 'O gato vem antes do panda.'],
          ['Panda', 'Raposa', 'A raposa vem depois do panda.'],
        ],
    broken = clues.find(([a, b]) => s.order.indexOf(a) > s.order.indexOf(b)),
    [x, y, z] = s.order
  if (s.touched && broken) ready = 'Esta pista ainda não vale: “' + broken[2] + '”'
  tip = 'Confira uma pista de cada vez. Depois veja quem tem um bicho de cada lado.'
  talk = {
    step: 'A fila ficou assim: ' + x + ', ' + y + ', ' + z + '. Quem é o segundo?',
    slips: [
      [x, x + ' é o primeiro da fila.'],
      [z, z + ' é o último da fila.'],
    ],
    done: 'A fila é ' + x + ', ' + y + ', ' + z + '. ' + y + ' fica no meio.',
  }
  return panel(
    clues.map((c) => c[2]).join(' '),
    flex(s.order.map((a, j) => btn(a, 'swap(' + j + ')', s.pick === j)).join('')),
    'Toque em dois bichos para trocá-los de lugar.',
  )
}
function exceptionLab(i, s, v) {
  const n = s.value,
    list = range(n)
      .map((k) => k + 1)
      .filter((k) => n % k === 0),
    prime = list.length === 2,
    odd = n % 2 === 1
  tip =
    i === 82
      ? 'Procure um número par. Depois divida por 4: precisa sobrar alguma coisa.'
      : v
        ? 'Um número primo tem só dois divisores: 1 e ele mesmo. Qual primo é par?'
        : 'Procure um número ímpar que tenha mais de dois divisores.'
  if (!s.touched) ready = 'Mude o número antes de conferir.'
  if (s.touched || i !== 82 || v) {
    if (i === 82) {
      if (odd) ready = n + ' é ímpar. A frase fala só dos pares.'
      else if (n % 4 === 0)
        ready = n + ' é par e é múltiplo de 4: ele combina com a frase. Procure outro.'
      else if (s.touched) ready = ''
    } else if (v) {
      if (!prime) ready = n + ' não é primo. A frase fala só dos primos.'
      else if (odd) ready = n + ' é primo e é ímpar: ele combina com a frase. Procure outro.'
    } else if (!odd) ready = n + ' é par. A frase fala só dos ímpares.'
    else if (prime) ready = n + ' é ímpar e é primo: ele combina com a frase. Procure outro.'
  }
  talk = {
    step: 'Você já achou o número que mostra que a frase é falsa. Escreva o número que está na tela.',
    slips: [
      [list.length, 'Essa é a quantidade de divisores. Escreva o número que você escolheu.'],
      [n % 4, 'Esse é o resto da divisão por 4. Escreva o número que você escolheu.'],
    ],
    done:
      i === 82
        ? n + ' é par, mas dividido por 4 sobram 2. Ele mostra que a frase é falsa.'
        : v
          ? '2 é primo e é par. Ele mostra que a frase é falsa.'
          : n === 1
            ? '1 é ímpar e tem um divisor só, então não é primo. Ele mostra que a frase é falsa.'
            : n +
              ' é ímpar e tem outros divisores: ' +
              list.join(', ') +
              '. Ele mostra que a frase é falsa.',
  }
  return panel(
    'Procure um número que não combina com a frase',
    big(n) +
      flex(dots(n)) +
      big(i === 82 ? n + ' ÷ 4 deixa resto ' + (n % 4) : 'Divisores · ' + list.join(', ')),
    step('value', 'Número', n, 1, 25),
  )
}
function swap(j) {
  const k = D.i === 69 || D.i === 14 || D.i === 13 ? 'line' : 'order',
    a = S[k]?.slice() || (D.i === 13 ? [1, 2, 0] : range(S.count || 3))
  if (S.pick == null) return edit({ pick: j })
  ;[a[S.pick], a[j]] = [a[j], a[S.pick]]
  edit({ [k]: a, pick: null })
}
const fmt = (n) => Number(n.toFixed(5)).toLocaleString('pt-BR', { maximumFractionDigits: 5 })
function notebook() {
  const colors = ['#7241d1', '#128973', '#276adb'],
    names = ['Roxa', 'Verde', 'Azul'],
    cover = S.cover ?? 0,
    lock = S.lock ?? 0,
    seen = S.seen || [],
    k = cover * 2 + lock
  const art = (c, f) =>
    '<svg viewBox="0 0 132 145" aria-hidden="true"><rect x="19" y="11" width="101" height="128" rx="10" fill="#142451"/><rect x="20" y="9" width="97" height="126" rx="8" fill="#fff" stroke="#182751" stroke-width="3"/><rect x="16" y="4" width="98" height="124" rx="8" fill="' +
    colors[c] +
    '" stroke="#182751" stroke-width="3"/><path d="M31 6v120" stroke="#16234a" opacity=".3" stroke-width="3"/>' +
    range(6)
      .map(
        (j) =>
          '<rect x="9" y="' +
          (16 + 18 * j) +
          '" width="15" height="6" rx="3" fill="white" stroke="#17264b" stroke-width="2"/>',
      )
      .join('') +
    '<rect x="44" y="24" width="44" height="26" rx="4" fill="white"/><path d="M52 32h27M52 40h15" stroke="#a5b3cc" stroke-width="3"/>' +
    (f
      ? '<path d="M98 5v123" stroke="#ffcc48" stroke-width="10"/>'
      : '<path d="M117 62H92a11 11 0 0 0 0 22h25Z" fill="#ffc438" stroke="#1c2040" stroke-width="2"/><circle cx="94" cy="73" r="4" fill="#1c2040"/>') +
    '</svg>'
  return panel(
    'Combine uma capa e um fecho',
    '<div class="notebook">' +
      art(cover, lock) +
      '<div>' +
      flex(
        colors
          .map((c, j) =>
            btn(
              cover === j ? '✓' : '',
              'edit({cover:' + j + '})',
              cover === j,
              'aria-label="Capa ' +
                names[j] +
                '" style="background:' +
                c +
                ';color:white;border-radius:50%"',
            ),
          )
          .join(''),
      ) +
      toggleRow('lock', ['Botão', 'Elástico'], lock) +
      btn(
        seen.includes(k) ? '✓ Já registrado' : '+ Registrar',
        "mark('seen'," + k + ')',
        seen.includes(k),
        seen.includes(k) ? 'disabled' : '',
      ) +
      '</div></div>',
    '<div class="shelf">' +
      range(6)
        .map((j) => (seen.includes(j) ? art(j >> 1, j % 2) : '<span>·</span>'))
        .join('') +
      '</div>',
  )
}
// O contador mostra “?” até a resposta: contar as marcas é a conta da pergunta.
const tally = (n, unit) => big((win ? n : '?') + unit)
function pairs(a, b, rule = '') {
  const hits = S.marked || []
  return panel(
    'Marque os pares, linha por linha',
    grid(b, a, (k) =>
      btn(
        String.fromCharCode(65 + Math.floor(k / b)) + ((k % b) + 1),
        "mark('marked'," + k + ')',
        hits.includes(k),
      ),
    ),
    flex(
      '<b>Marcados · ' + (win ? hits.length : '?') + '</b>' + btn('Limpar', 'edit({marked:[]})'),
    ) + rule,
  )
}

// A calculadora abre vazia: quem joga escolhe os números e a conta.
function calculate() {
  const x = S.left ?? 0,
    y = S.right ?? 0,
    o = S.op ?? 0
  return panel(
    'Calculadora · escreva os números e escolha a conta',
    flex(
      field('left', 'Valor A', x, -100000, 100000, 0.01) +
        field('right', 'Valor B', y, -100000, 100000, 0.01),
    ) +
      toggleRow('op', ['+', '−', '×', '÷'], o) +
      big(o === 3 && !y ? 'Não dá para dividir por zero' : fmt([x + y, x - y, x * y, x / y][o])),
    flex(
      btn(
        'Usar resultado em A',
        'edit({left:' + (o === 3 && !y ? x : [x + y, x - y, x * y, x / y][o]) + '})',
      ) + btn('Trocar', 'edit({left:' + y + ',right:' + x + '})'),
    ),
  )
}
function sandboxGrid() {
  let ar = S.marked || [],
    edge = 0
  for (const k of ar)
    for (const d of [-1, 1, 10, -10])
      if (!ar.includes(k + d) || (d === 1 && k % 10 === 9) || (d === -1 && k % 10 === 0)) edge++
  return panel(
    'Desenhe por quadradinhos',
    grid(10, 7, (k) =>
      btn('', "mark('marked'," + k + ')', ar.includes(k), 'aria-label="Casa ' + (k + 1) + '"'),
    ),
    flex('Área ' + ar.length + ' · perímetro ' + edge + btn('Limpar', 'edit({marked:[]})')),
  )
}
function codes() {
  const choices = S.code || [],
    sym =
      D.i === 1 && (D.j === 0 || D.j === 2)
        ? 'ABC'
        : D.i === 1 && D.j === 4
          ? '→↑'
          : D.i === 1 && D.j === 5
            ? '0123'
            : (D.i === 0 && D.j === 3) || (D.i === 2 && D.j === 1)
              ? '123'
              : 'ABCDE',
    saved = S.codes || []
  return panel(
    'Monte e registre possibilidades',
    flex([...sym].map((x) => btn(x, "edit({code:[...(S.code||[]),'" + x + "']})")).join('')) +
      big(choices.join(' ') || '—') +
      flex(
        btn('Desfazer', 'edit({code:S.code?.slice(0,-1)})') +
          btn(
            saved.includes(choices.join('')) ? 'Repetido' : 'Registrar',
            "edit({codes:[...(S.codes||[]),S.code.join('')],code:[]})",
            false,
            !choices.length || saved.includes(choices.join('')) ? 'disabled' : '',
          ),
      ),
    tally(saved.length, saved.length === 1 ? ' registro' : ' registros') +
      flex(
        saved.map((x, k) => btn(x, 'edit({codes:S.codes.filter((_,i)=>i!==' + k + ')})')).join(''),
      ),
  )
}
function pathTest(a, b) {
  const p = S.path || [],
    n = p.filter((x) => x === 1).length,
    m = p.length - n,
    paths = S.paths || [],
    z = p.map((x) => (x ? '→' : '↑')).join('')
  let x = 84,
    y = 160,
    art =
      range(a + 1)
        .map((k) => line(84 + k * 48, 160 - b * 54, 84 + k * 48, 160, '#b8c6ed'))
        .join('') +
      range(b + 1)
        .map((k) => line(84, 160 - k * 54, 84 + a * 48, 160 - k * 54, '#b8c6ed'))
        .join('')
  p.forEach((d) => {
    const X = x,
      Y = y
    if (d) x += 48
    else y -= 54
    art += line(X, Y, x, y, 'var(--berry)', 7)
  })
  return panel(
    'Registre caminhos diferentes',
    svg(
      art +
        txt(60, 168, 'A') +
        txt(108 + a * 48, 166 - b * 54, 'B') +
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="10" fill="#f5b820"/>',
    ) +
      flex(
        btn('→', 'edit({path:[...(S.path||[]),1]})', false, n === a ? 'disabled' : '') +
          btn('↑', 'edit({path:[...(S.path||[]),0]})', false, m === b ? 'disabled' : '') +
          btn('Voltar', 'edit({path:S.path?.slice(0,-1)})'),
      ),
    flex(
      btn(
        paths.includes(z) ? 'Já registrado' : 'Registrar',
        "edit({paths:[...(S.paths||[]),'" + z + "'],path:[]})",
        false,
        paths.includes(z) || n + m !== a + b ? 'disabled' : '',
      ) +
        (win ? paths.length : '?') +
        (win && paths.length === 1 ? ' percurso' : ' percursos'),
    ) + flex(paths.join(' · ')),
  )
}

// A grade mostra todas as opções. O motor do laboratório decide quais são permitidas.
function countCases(launch, state) {
  if (state.kind === 'subsets')
    return range(2 ** state.count).map((mask) => {
      const id =
        range(state.count)
          .filter((i) => mask & (1 << i))
          .map((i) => String.fromCharCode(65 + i))
          .join('') || '∅'
      return { id, label: id }
    })
  if (launch.mode === 'soma-ou-produto')
    return [state.first, state.second].flatMap((n, j) =>
      range(n).map((i) => {
        const id = 'AB'[j] + (i + 1)
        return { id, label: id }
      }),
    )
  return range(state.first).flatMap((i) =>
    range(state.second).map((j) => ({
      id: [i + 1, j + 1].join(','),
      label: '(' + (i + 1) + ', ' + (j + 1) + ')',
    })),
  )
}
// Mesma amostra reprodutível do evento R em reasoning/probability.
function redSample({ seed, trials, red, blue }) {
  let count = 0
  for (let i = 0; i < trials; i++) {
    seed = (seed * 16807) % 2147483647
    if (Math.floor(((seed - 1) / 2147483646) * (red + blue)) < red) count++
  }
  return count
}
