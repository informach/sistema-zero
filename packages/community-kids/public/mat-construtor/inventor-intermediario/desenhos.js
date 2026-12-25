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
const coins = (n) => n + (n > 1 ? ' moedas' : ' moeda')
function caseName(i, v) {
  if (v === '∅') return 'Nenhum'
  if (i === 74) return [...v].join(' + ')
  if (i === 73) return snack['AB'.indexOf(v[0])][v[1] - 1]
  const [a, b] = v.split(',').map(Number)
  if (i === 65) return snack[0][a - 1] + ' + ' + snack[1][b - 1]
  if (i === 67) return outfit[0][a - 1] + ' + ' + outfit[1][b - 1]
  if (i === 68) return a + ' + ' + b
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
  if (s.kind === 'order') return queueLab(i, s, v)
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
    // Aqui a pergunta diz onde pôr o ponto e qual espelho usar.
    if (i === 56 && D.launch.variant) {
      if (h) ready = 'Use o espelho em pé: toque em “Espelho vertical”.'
      else if (x !== -4) ready = 'O ponto precisa ficar 4 casas à esquerda do espelho em pé.'
    } else if (i === 56) {
      if (x >= 0 || y >= 0) ready = 'Leve o ponto para onde o x e o y são negativos.'
      else if (!h) ready = 'Use o espelho deitado: toque em “Espelho horizontal”.'
    }
    tip = 'O reflexo fica do outro lado do espelho, à mesma distância.'
    talk = {
      label: (i === 56 ? !D.launch.variant : h) ? 'O y do reflexo' : 'O x do reflexo',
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
        i === 66
          ? id[0] !== id[2]
          : i === 67
            ? id !== '1,2' && (a < 3 || id !== '3,3')
            : i === 68
              ? +id[0] + +id[2] <= b + 1
              : i === 72
                ? id.split(',').includes('1')
                : true,
      extra = ar.find((x) => sel.includes(x.id) && !fine(x)),
      lost = ar.find((x) => fine(x) && !sel.includes(x.id)),
      r = ar.filter(fine).length
    if (extra)
      ready =
        'Desmarque ' +
        caseName(i, extra.id) +
        (i === 66
          ? ': os dois números são iguais.'
          : i === 67
            ? ': eles não combinam.'
            : i === 68
              ? ': custa ' + (+extra.id[0] + +extra.id[2]) + ' moedas, e você tem ' + (b + 1) + '.'
              : ': nenhum dos dois é 1.')
    else if (lost && s.touched)
      ready =
        i === 65
          ? 'Falta lanche com ' +
            snack[0][lost.id[0] - 1] +
            '. Veja se ela foi com todas as bebidas.'
          : i === 67
            ? 'Falta conjunto com a camiseta ' +
              outfit[0][lost.id[0] - 1].toLowerCase() +
              '. Olhe os bonés dela de novo.'
            : i === 68
              ? 'Falta compra com o chaveiro de ' +
                coins(+lost.id[0]) +
                '. Olhe os adesivos dele de novo.'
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
    }[i]
    if (each) {
      tip = 'Cada ' + each[0] + ' combina com tod' + each[2][0] + 's ' + each[2] + '.'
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
    } else if (i === 67) {
      const no = a * b - r
      tip =
        'Conte todos os conjuntos. Depois tire ' +
        (no > 1 ? 'os que não combinam.' : 'o que não combina.')
      talk = {
        step: a + ' × ' + b + ' = ' + a * b + ' conjuntos ao todo. Quantos deles não combinam?',
        slips: [
          [
            a * b,
            a * b +
              ' são todos os conjuntos. Tire ' +
              (no > 1 ? 'os que não combinam.' : 'o que não combina.'),
          ],
          [no, 'Esse é o número dos que não combinam. A pergunta quer os que podem.'],
          [a + b, a + b + ' é ' + a + ' + ' + b + '. Cada camiseta vai com mais de um boné.'],
          [
            r - 1,
            'Você tirou um a mais. Só ' +
              (no > 1 ? 'dois conjuntos não combinam.' : 'um conjunto não combina.'),
          ],
        ],
        done:
          a +
          ' × ' +
          b +
          ' = ' +
          a * b +
          ' conjuntos ao todo. ' +
          (no > 1 ? no + ' não combinam: ' : '1 não combina: ') +
          a * b +
          ' − ' +
          no +
          ' = ' +
          r +
          '.',
      }
    } else if (i === 68) {
      const m = b + 1,
        each = range(a).map((k) => m - k - 1)
      tip = 'Comece pelo chaveiro de 1 moeda. Quantas moedas sobram para o adesivo?'
      talk = {
        step:
          'Com o chaveiro de 1 moeda, são ' +
          each[0] +
          ' compras. Com o de 2, sobram ' +
          (m - 2) +
          ' moedas. Conte assim até o de ' +
          a +
          ' e some.',
        slips: [
          [a * b, a * b + ' são todos os pares. Alguns custam mais de ' + m + ' moedas.'],
          [r - a, 'Gastar as ' + m + ' moedas também vale. Conte essas compras.'],
          [each[0], 'Essas são só as compras com o chaveiro de 1 moeda.'],
          [a, 'Essas são só as compras que gastam as ' + m + ' moedas.'],
        ],
        done:
          range(a)
            .map((k) => 'Chaveiro de ' + (k + 1) + ': ' + each[k] + ' compras. ')
            .join('') +
          each.join(' + ') +
          ' = ' +
          r +
          '.',
      }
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
        68: 'Preço do chaveiro + preço do adesivo',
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
// As mesmas pistas do laboratório, em `activity-labs/client/inventor.ts`. Um teste confere as duas.
const queueClues = {
  83: [
    [
      ['Dedé chegou logo depois de Debinha.', (p) => p.Dedé === p.Debinha + 1],
      ['Helena chegou em 2º lugar.', (p) => p.Helena === 2],
      ['Júlio chegou antes de Helena.', (p) => p.Júlio < p.Helena],
      ['Zappy não chegou em último.', (p) => p.Zappy !== 5],
    ],
    [
      ['Zappy chegou logo antes de Helena.', (p) => p.Zappy === p.Helena - 1],
      ['Entre Júlio e Helena chegaram dois amigos.', (p) => Math.abs(p.Júlio - p.Helena) === 3],
      ['Júlio chegou antes de Zappy.', (p) => p.Júlio < p.Zappy],
      ['Dedé chegou antes de Júlio.', (p) => p.Dedé < p.Júlio],
    ],
  ],
  84: [
    [
      ['Debinha está em uma das pontas.', (p) => p.Debinha === 1 || p.Debinha === 5],
      ['Júlio está logo atrás de Zappy.', (p) => p.Júlio === p.Zappy + 1],
      ['Dedé e Helena não estão lado a lado.', (p) => Math.abs(p.Dedé - p.Helena) > 1],
      [
        'Helena está na frente de Debinha e também de Dedé.',
        (p) => p.Helena < p.Debinha && p.Helena < p.Dedé,
      ],
    ],
    [
      ['Helena está em uma das pontas.', (p) => p.Helena === 1 || p.Helena === 5],
      ['Helena está logo atrás de Zappy.', (p) => p.Helena === p.Zappy + 1],
      ['Dedé não está em nenhuma ponta.', (p) => p.Dedé > 1 && p.Dedé < 5],
      ['Debinha e Dedé não estão lado a lado.', (p) => Math.abs(p.Debinha - p.Dedé) > 1],
    ],
  ],
}
const queueBroken = (i, v, order) => {
  const place = Object.fromEntries(order.map((name, k) => [name, k + 1]))
  return queueClues[i][v].find(([, ok]) => !ok(place))?.[0]
}
const queueTips = {
  83: [
    'Comece por Helena, que já tem lugar. Quem só pode chegar antes dela?',
    'Entre Júlio e Helena há dois amigos. Em quais lugares os dois podem ficar?',
  ],
  84: [
    'Pense em Helena: ela fica na frente de Debinha e de Dedé. Debinha pode estar na frente de todos?',
    'Helena está logo atrás de alguém. Em qual das pontas ela pode ficar?',
  ],
}
function queueLab(i, s, v) {
  const broken = queueBroken(i, v, s.order),
    race = i === 83,
    mid = s.order[2]
  if (s.touched && broken) ready = 'Esta pista ainda não vale: “' + broken + '”'
  tip = queueTips[i][v]
  talk = {
    step:
      (race ? 'A chegada' : 'A fila') + ' ficou assim: ' + s.order.join(', ') + '. Quem é o 3º?',
    slips: s.order.flatMap((name, k) =>
      k === 2
        ? []
        : [
            [
              name,
              name +
                (race ? ' chegou em ' + (k + 1) + 'º lugar.' : ' está em ' + (k + 1) + 'º lugar.'),
            ],
          ],
    ),
    done:
      (race ? 'A chegada foi ' : 'A fila é ') +
      s.order.join(', ') +
      '. ' +
      (race ? mid + ' chegou em 3º lugar.' : mid + ' está no meio.'),
  }
  return panel(
    race ? 'A chegada, do 1º ao 5º' : 'A fila: o 1º está na frente',
    queueClues[i][v].map(([text], k) => '<div>' + (k + 1) + '. ' + text + '</div>').join('') +
      flex(s.order.map((a, j) => btn(j + 1 + 'º ' + a, 'swap(' + j + ')', s.pick === j)).join('')),
    'Toque em dois nomes para trocá-los de lugar.',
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
// ── Desenhos por medida ──
// Desenhos por medida: o caso traz `fig` (o tipo `t` e os números), e a função daquele tipo monta o quadro.
// O que a criança mexe fica em `S` com nomes que começam por `f`. Conta que daria a resposta mostra “?”.
const figNum = (n) => String(+n.toFixed(4)).replace('.', ',').replace('-', '−')
const figDin = (n) => `R$ ${n.toFixed(2).replace('.', ',')}`
const figSvg = (h, fala) => svg(h).replace('aria-hidden="true"', `role="img" aria-label="${fala}"`)
const figRet = (x, y, w, h, cor, borda = 'var(--dark)', r = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${cor}" stroke="${borda}" stroke-width="2"/>`
const figBola = (x, y, r = 8, cor = '#ffc02e') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}" stroke="#142047" stroke-width="2"/>`
const figPol = (pontos, cor, extra = '') =>
  `<polygon points="${pontos.map((p) => p.join()).join(' ')}" fill="${cor}" stroke="var(--dark)" stroke-width="3" stroke-linejoin="round" ${extra}/>`
const figTxt = (x, y, t, tam = 19, onde = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${onde}" style="font-size:${tam}px">${t}</text>`
const figLer = (h) => `<div class="reading">${h}</div>`
const figConta = (n, op) => {
  const k = +op.slice(1)
  return { '+': n + k, '-': n - k, '*': n * k, '/': n / k }[op[0]]
}
const figSinal = (op) =>
  `${{ '+': '+', '-': '−', '*': '×', '/': '÷' }[op[0]]} ${figNum(+op.slice(1))}`
// Reta com números: `de` e `ate` são as pontas; `cada`, de quanto em quanto aparece um número.
function figReta(f) {
  const p = S.fp ?? f.ini ?? f.de,
    passo = f.passo ?? 1,
    x = (n) => 24 + ((n - f.de) * 352) / (f.ate - f.de),
    riscos = range(Math.round((f.ate - f.de) / passo) + 1).map(
      (k) => +(f.de + k * passo).toFixed(6),
    ),
    andou = Math.round((p - (f.ini ?? f.de)) / passo),
    [menos, mais] = f.lados ?? ['←', '→']
  return panel(
    f.cap,
    figSvg(
      line(x(f.de), 105, x(f.ate), 105, 'var(--dark)', 4) +
        riscos
          .map((n) => {
            const cheio = Math.abs(n / f.cada - Math.round(n / f.cada)) < 1e-6
            return (
              line(x(n), cheio ? 93 : 99, x(n), cheio ? 117 : 111, 'var(--dark)', 2) +
              (cheio ? figTxt(x(n), 141, figNum(n), f.letra ?? 18) : '')
            )
          })
          .join('') +
        (f.ini == null || p === f.ini
          ? ''
          : `<path d="M${x(f.ini)} 84Q${(x(f.ini) + x(p)) / 2} 30 ${x(p)} 84" fill="none" stroke="var(--berry)" stroke-width="4" stroke-dasharray="7 6"/>`) +
        (f.marcas ?? [])
          .map(([n, t]) => line(x(n), 72, x(n), 105, '#d46312', 4) + figTxt(x(n), 62, t, 18))
          .join('') +
        figBola(x(p), 105, 10),
      f.fala ?? f.cap,
    ),
    flex(
      btn(menos, `edit({fp:${+(p - passo).toFixed(6)}})`, false, p <= f.de ? 'disabled' : '') +
        btn(mais, `edit({fp:${+(p + passo).toFixed(6)}})`, false, p >= f.ate ? 'disabled' : '') +
        btn('Voltar ao começo', 'edit({fp:{}})'),
    ) +
      figLer(
        andou
          ? `Andou ${Math.abs(andou)} ${Math.abs(andou) === 1 ? 'passo' : 'passos'} ${andou > 0 ? (f.para?.[1] ?? 'para a direita') : (f.para?.[0] ?? 'para a esquerda')}${f.vale ? ` · ${f.vale}` : ''}`
          : (f.vale ?? 'A bolinha está no começo.'),
      ),
  )
}
function figTabela(f) {
  const n = f.cab.length,
    w = 384 / n,
    h = Math.min(38, 184 / (f.lin.length + 1))
  return panel(
    f.cap,
    figSvg(
      [f.cab, ...f.lin]
        .map((linha, r) =>
          linha
            .map(
              (t, k) =>
                figRet(
                  8 + w * k,
                  4 + h * r,
                  w,
                  h,
                  r ? (S.fl === r ? '#ffe39a' : 'white') : 'var(--ground)',
                  'var(--edge)',
                  0,
                ) +
                figTxt(
                  8 + w * (k + 0.5),
                  4 + h * (r + 0.5) + 6,
                  t === '?' && win && f.certo ? f.certo : t,
                  f.letra ?? 17,
                ),
            )
            .join(''),
        )
        .join(''),
      [f.cab, ...f.lin].map((l) => l.join(', ')).join('; '),
    ),
    f.lin.length > 1
      ? flex(
          f.lin
            .map((l, r) =>
              btn(
                l[0],
                `edit({fl:${S.fl === r + 1 ? 0 : r + 1}})`,
                S.fl === r + 1,
                `aria-label="Marcar a linha ${l[0]}"`,
              ),
            )
            .join(''),
        )
      : '',
  )
}
// Tabela de pistas: cada botão passa por vazio, ✗ (não pode) e ✓ (é este).
function figPistas(f) {
  const m = S.fp ?? {}
  return panel(
    f.cap,
    f.nomes
      .map((nome, i) =>
        flex(
          `<b>${nome}</b>` +
            f.cols
              .map((c, j) => {
                const k = `${i}-${j}`,
                  v = m[k] ?? 0
                return btn(
                  `${c}${['', ' ✗', ' ✓'][v]}`,
                  `edit({fp:{...S.fp,'${k}':${(v + 1) % 3}}})`,
                  v === 2,
                  `aria-label="${nome}, ${c}: ${(f.marcas ?? ['sem marca', 'não pode', 'é este'])[v]}"`,
                )
              })
              .join(''),
        ),
      )
      .join(''),
    flex(btn('Limpar', 'edit({fp:{}})')) +
      figLer(f.nota ?? 'Toque uma vez para ✗ (não pode) e outra para ✓ (é este).'),
  )
}
// Diagrama de 2 ou 3 grupos. `val` traz o que se sabe; `mexe`, as partes que a criança testa; `somas`, a conferência.
function figVenn(f) {
  const tres = f.nomes.length === 3,
    c = tres
      ? [
          [160, 68],
          [240, 68],
          [200, 124],
        ]
      : [
          [155, 92],
          [245, 92],
        ],
    r = tres ? 58 : 76,
    onde = tres
      ? {
          a: [128, 56],
          b: [272, 56],
          c: [200, 163],
          ab: [200, 48],
          ac: [160, 112],
          bc: [240, 112],
          abc: [200, 90],
          fora: [372, 180],
        }
      : { a: [116, 98], b: [284, 98], ab: [200, 98], fora: [372, 180] },
    cor = ['#1b5cf3', '#ffc02e', '#087d54'],
    val = (k) => S.fr?.[k] ?? f.mexe?.find((m) => m[0] === k)?.[2] ?? f.val[k],
    mostra = (k) => val(k) ?? ((win && f.certo?.[k]) || '?')
  return panel(
    f.cap,
    figSvg(
      figRet(4, 4, 392, 182, 'none', 'var(--edge)', 12) +
        c
          .map(
            ([x, y], k) =>
              `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor[k]}" fill-opacity=".22" stroke="${cor[k]}" stroke-width="3"/>`,
          )
          .join('') +
        [
          figTxt(tres ? 98 : 74, 24, f.nomes[0], 16, 'end'),
          figTxt(
            tres ? 302 : Math.min(326, 390 - 9.5 * f.nomes[1].length),
            24,
            f.nomes[1],
            16,
            'start',
          ),
          tres ? figTxt(262, 172, f.nomes[2], 16, 'start') : '',
        ].join('') +
        Object.keys(onde)
          .filter((k) => k !== 'fora' || 'fora' in f.val || val('fora') != null)
          .map((k) => figTxt(...onde[k], mostra(k), 21))
          .join(''),
      `Grupos: ${f.nomes.join(', ')}. ${Object.entries(f.val)
        .map(([k, v]) => `${figParte(k, f.nomes)}: ${v ?? 'não se sabe'}`)
        .join('; ')}`,
    ),
    (f.mexe ?? [])
      .map(([k, nome, , max]) => {
        const v = val(k)
        return flex(
          btn(
            '−',
            `edit({fr:{...S.fr,${k}:${v - 1}}})`,
            false,
            `${v <= 0 ? 'disabled ' : ''}aria-label="Diminuir ${nome}"`,
          ) +
            `<b>${nome} ${v}</b>` +
            btn(
              '+',
              `edit({fr:{...S.fr,${k}:${v + 1}}})`,
              false,
              `${v >= max ? 'disabled ' : ''}aria-label="Aumentar ${nome}"`,
            ),
        )
      })
      .join('') +
      (f.somas ?? [])
        .map(([nome, partes, pede]) => {
          const s = sum(partes.map(val))
          return figLer(
            `${nome}: ${partes.map(mostra).join(' + ')} = ${pede == null ? (win ? s : '?') : `${s} ${s === pede ? '✓' : `(precisa dar ${pede})`}`}`,
          )
        })
        .join(''),
  )
}
const figParte = (k, nomes) =>
  k === 'fora'
    ? 'fora dos círculos'
    : `${k.length === nomes.length ? 'em todos' : `só em ${[...k].map((l) => nomes['abc'.indexOf(l)]).join(' e ')}`}`
// Quantas vezes cabe: k × `cada`, comparado com `tem`.
function figVezes(f) {
  const k = S.fk ?? 1,
    mostra = f.din ? figDin : (n) => `${figNum(n)}${f.unid ?? ''}`,
    t = +(k * f.cada + (f.mais ?? 0)).toFixed(6)
  return panel(
    f.cap,
    big(`${k} × ${mostra(f.cada)}${f.mais ? ` + ${mostra(f.mais)}` : ''} = ${mostra(t)}`) +
      `<div class="meter"><div style="width:${Math.min(100, (100 * t) / f.tem)}%"></div></div>` +
      figLer(
        `${f.nomeTem ?? 'Você tem'} ${mostra(f.tem)} · ${t > f.tem ? 'Passou.' : t === f.tem ? 'Deu certinho.' : 'Ainda cabe.'}`,
      ),
    step('fk', f.nome, k, 0, f.max),
  )
}
// Tabela de razão: as duas quantidades crescem juntas. `ks` são as linhas; `alvo`, a linha da pergunta.
function figRazao(f) {
  const n = S.fu ?? 1,
    ks = f.ks ?? range(f.max).map((k) => k + 1),
    esconde = (k, j) => !win && k === f.alvo && j === (f.pede ?? 1)
  return panel(
    f.cap,
    figSvg(
      [null, ...ks.slice(0, n)]
        .map((k, r) =>
          [0, 1]
            .map((j) => {
              const h = Math.min(36, 184 / (ks.length + 1))
              return (
                figRet(
                  30 + 170 * j,
                  4 + h * r,
                  170,
                  h,
                  r ? 'white' : 'var(--ground)',
                  'var(--edge)',
                  0,
                ) +
                figTxt(
                  115 + 170 * j,
                  4 + h * (r + 0.5) + 6,
                  r
                    ? esconde(k, j)
                      ? '?'
                      : figNum([f.a, f.b][j] * k) + (f.unid?.[j] ?? '')
                    : f.nomes[j],
                  18,
                )
              )
            })
            .join(''),
        )
        .join(''),
      `${f.nomes[0]} ${f.a}, ${f.nomes[1]} ${f.b}`,
    ),
    step('fu', 'Linhas', n, 1, ks.length),
  )
}
// O trabalho todo é sempre o mesmo: um retângulo de `total` quadradinhos com uma fileira para cada um que trabalha.
function figInversa(f) {
  const i = S.fi ?? f.ini ?? 0,
    k = f.ks[i],
    h = f.total / k,
    q = Math.min(360 / h, 150 / k, 34),
    x = 200 - (h * q) / 2,
    y = 92 - (k * q) / 2
  return panel(
    f.cap,
    figSvg(
      range(f.total)
        .map((c) =>
          figRet(x + (c % h) * q, y + Math.floor(c / h) * q, q, q, 'var(--edge)', 'white', 3),
        )
        .join(''),
      `${k} fileiras, com ${f.total} quadradinhos ao todo`,
    ) +
      big(
        `${k} ${f.nomes[0]} × ${k === f.alvo && !win ? '?' : figNum(h)} ${f.nomes[1]} = ${f.total}`,
      ),
    flex(
      btn(
        '−',
        `edit({fi:${i - 1}})`,
        false,
        `${i ? '' : 'disabled '}aria-label="Menos ${f.nomes[0]}"`,
      ) +
        `<b>${k} ${f.nomes[0]}</b>` +
        btn(
          '+',
          `edit({fi:${i + 1}})`,
          false,
          `${i < f.ks.length - 1 ? '' : 'disabled '}aria-label="Mais ${f.nomes[0]}"`,
        ),
    ) + figLer(f.nota ?? 'O total de quadradinhos não muda.'),
  )
}
// Cartões de algarismos para formar um número.
function figCartas(f) {
  const seq = S.fc ?? [],
    casas = f.casas ?? f.cartas.length
  return panel(
    f.cap,
    big(
      range(casas)
        .map((k) => (seq[k] == null ? '□' : f.cartas[seq[k]]))
        .join('  '),
    ) +
      flex(
        f.cartas
          .map((c, k) =>
            btn(
              c,
              `edit({fc:[...(S.fc||[]),${k}]})`,
              false,
              seq.includes(k) || seq.length >= casas ? 'disabled' : '',
            ),
          )
          .join(''),
      ),
    flex(
      btn('Desfazer', 'edit({fc:S.fc?.slice(0,-1)})', false, seq.length ? '' : 'disabled') +
        (f.usa === false
          ? ''
          : btn(
              'Usar número',
              `ans='${seq.map((k) => f.cartas[k]).join('')}';edit({})`,
              false,
              seq.length === casas ? '' : 'disabled',
            )),
    ),
  )
}
// Figura na malha. `lados` = medidas da malha; `pol` = [pontos, cor]; `cotas` = [x, y, texto]; `outra` = como fica depois do botão.
function figFigura(f) {
  const v = S.fo && f.outra ? { ...f, ...f.outra } : f,
    [w, h] = f.lados,
    q = Math.min(372 / w, 172 / h),
    x = (n) => 200 + (n - w / 2) * q,
    y = (n) => 95 - (n - h / 2) * q
  return panel(
    v.cap,
    figSvg(
      (f.malha === false
        ? ''
        : range(w + 1)
            .map((k) => line(x(k), y(0), x(k), y(h), '#dae4f9', 1.5))
            .join('') +
          range(h + 1)
            .map((k) => line(x(0), y(k), x(w), y(k), '#dae4f9', 1.5))
            .join('')) +
        v.pol
          .map(([p, cor = 'var(--ground)']) =>
            figPol(
              p.map(([a, b]) => [x(a), y(b)]),
              cor,
            ),
          )
          .join('') +
        (v.riscos ?? [])
          .map(
            ([a, b, c, d]) =>
              `<path d="M${x(a)} ${y(b)}L${x(c)} ${y(d)}" stroke="#d46312" stroke-width="3" stroke-dasharray="7 5" fill="none"/>`,
          )
          .join('') +
        (v.cotas ?? [])
          .map(([a, b, t]) =>
            figTxt(x(a), y(b) + 6, t === '?' && win && f.certo ? f.certo : t, f.letra ?? 18),
          )
          .join(''),
      f.fala ?? f.cap,
    ),
    (f.outra ? btn(S.fo ? f.botao[1] : f.botao[0], 'edit({fo:!S.fo})', !!S.fo) : '') +
      (v.nota ? figLer(v.nota) : ''),
  )
}
// Medir um ângulo: o ponteiro amarelo gira até encostar no lado do ângulo.
function figTransferidor(f) {
  const g = S.fg ?? 0,
    p = (a, r) => [
      200 + r * Math.cos((a * Math.PI) / 180),
      168 - r * Math.sin((a * Math.PI) / 180),
    ],
    [ini, fim] = [f.ini ?? 0, (f.ini ?? 0) + f.ang]
  return panel(
    f.cap,
    figSvg(
      `<path d="M56 168A144 144 0 0 1 344 168Z" fill="var(--ground)" stroke="var(--dark)" stroke-width="2"/>` +
        range(37)
          .map(
            (k) =>
              line(
                ...p(k * 5, k % 2 ? 138 : 132),
                ...p(k * 5, 144),
                'var(--dark)',
                k % 6 ? 1.5 : 3,
              ) +
              (k % 6
                ? ''
                : figTxt(p(k * 5, 116)[0], p(k * 5, 116)[1] + (k % 36 ? 6 : -6), k * 5, 16)),
          )
          .join('') +
        line(200, 168, ...p(g, 144), '#d46312', 4) +
        [ini, fim].map((a) => line(200, 168, ...p(a, 98), '#1b5cf3', 6)).join('') +
        figBola(200, 168, 5),
      'Transferidor de 0 a 180 graus com um ângulo desenhado.',
    ),
    flex(
      btn('− 10°', `edit({fg:${g - 10}})`, false, g < 10 ? 'disabled' : '') +
        btn('− 5°', `edit({fg:${g - 5}})`, false, g < 5 ? 'disabled' : '') +
        btn('+ 5°', `edit({fg:${g + 5}})`, false, g > 175 ? 'disabled' : '') +
        btn('+ 10°', `edit({fg:${g + 10}})`, false, g > 170 ? 'disabled' : ''),
    ) +
      figLer(
        'Gire o ponteiro laranja até encostar em um lado do ângulo. Leia o número na ponta dele.',
      ),
  )
}
// Prisma ou pirâmide de `base` lados. Os botões pintam uma coisa por vez.
function figSolido(f) {
  const n = f.base,
    e = (cy, k) => {
      const a = (2 * Math.PI * (k + 0.5)) / n + (n % 2 ? Math.PI / 2 - Math.PI / n : 0.26)
      return [200 + 92 * Math.cos(a), cy + 27 * Math.sin(a)]
    },
    baixo = range(n).map((k) => e(146, k)),
    cima = f.piramide ? [[200, 22]] : range(n).map((k) => e(44, k)),
    v = S.fs ?? 0,
    arestas = [
      ...baixo.map((p, k) => [p, baixo[(k + 1) % n]]),
      ...(f.piramide ? [] : cima.map((p, k) => [p, cima[(k + 1) % n]])),
      ...baixo.map((p, k) => [p, cima[k] ?? cima[0]]),
    ],
    faces = [
      baixo,
      ...baixo.map((p, k) => [
        p,
        baixo[(k + 1) % n],
        ...(f.piramide ? [cima[0]] : [cima[(k + 1) % n], cima[k]]),
      ]),
      ...(f.piramide ? [] : [cima]),
    ]
  return panel(
    f.cap,
    figSvg(
      faces
        .map(
          (p, k) =>
            `<polygon points="${p.map((a) => a.join()).join(' ')}" fill="${v === 1 ? ['#a9c4ff', '#ffc02e', '#8fd0b5'][k % 3] : 'var(--ground)'}" fill-opacity="${v === 1 ? 0.5 : 0.35}"/>`,
        )
        .join('') +
        arestas
          .map(([a, b]) =>
            line(...a, ...b, v === 3 ? 'var(--berry)' : 'var(--dark)', v === 3 ? 6 : 2),
          )
          .join('') +
        (v === 2 ? [...baixo, ...cima].map((p) => figBola(...p, 7)).join('') : ''),
      `${f.piramide ? 'Pirâmide' : 'Prisma'} com base de ${n} lados`,
    ),
    flex(
      ['Faces', 'Vértices', 'Arestas']
        .map((t, k) => btn(t, `edit({fs:${v === k + 1 ? 0 : k + 1}})`, v === k + 1))
        .join(''),
    ) +
      figLer(
        [
          'Pinte uma coisa de cada vez.',
          'Faces são as partes planas.',
          'Vértices são as pontas.',
          'Arestas são as linhas onde duas faces se encontram.',
        ][v],
      ),
  )
}
// Cubo aberto. `casas` = [coluna, linha, texto]; tocar marca até duas faces.
function figRede(f) {
  const w = Math.max(...f.casas.map((c) => c[0])) + 1,
    h = Math.max(...f.casas.map((c) => c[1])) + 1,
    m = S.fm ?? []
  return panel(
    f.cap,
    grid(w, h, (k) => {
      const c = f.casas.findIndex(([x, y]) => x === k % w && y === Math.floor(k / w))
      if (c < 0) return '<span></span>'
      const t = f.casas[c][2]
      return btn(
        t === '?' && win && f.certo ? f.certo : t,
        `edit({fm:${JSON.stringify(m.includes(c) ? m.filter((n) => n !== c) : [...m, c].slice(-2))}})`,
        m.includes(c),
        `aria-label="Face ${t === '?' ? 'com interrogação' : t}"`,
      )
    }),
    figLer(
      f.nota ??
        'Imagine o cubo fechando. Toque em duas faces que ficam uma de frente para a outra.',
    ),
  )
}
// Bloco de cubinhos aberto em camadas; tocar marca um cubinho.
function figCamadas(f) {
  const [w, d, h] = f.lados,
    m = S.fm ?? []
  return panel(
    f.cap,
    blocks(w, d, h) +
      flex(
        range(h)
          .map(
            (z) =>
              `<div class="layer">${h > 1 ? ['Embaixo', ...range(h - 2).map(() => 'No meio'), 'Em cima'][z] : 'Camada'}` +
              grid(w, d, (k) => {
                const n = z * w * d + k
                return btn(
                  '',
                  `mark('fm',${n})`,
                  m.includes(n),
                  `aria-label="Camada ${z + 1}, cubinho ${k + 1}"`,
                )
              }) +
              '</div>',
          )
          .join(''),
      ),
    figLer(f.nota ?? 'Marque os cubinhos que servem e conte camada por camada.'),
  )
}
// Balança: m × valor + z de um lado, `alvo` do outro.
function figBalanca(f) {
  const v = S.fv ?? 0,
    { m = 1, z = 0, alvo } = f,
    t = m * v + z,
    dy = f.reta ? 0 : Math.sign(t - alvo) * 24,
    esq = `${m === 1 ? '' : `${m} × `}${v}${z ? ` ${z > 0 ? '+' : '−'} ${Math.abs(z)}` : ''}`
  return panel(
    f.cap ?? 'Teste o valor escondido',
    figSvg(
      `<path d="M160 171L200 78L240 171Z" fill="#ffc02e" stroke="#162443" stroke-width="3"/>` +
        line(64, 78 + dy, 336, 78 - dy, '#162443', 5) +
        figBola(200, 78, 7) +
        [
          [65, dy, f.esq ?? 'Lado □'],
          [335, -dy, f.dir ?? alvo],
        ]
          .map(
            ([x, d, r]) =>
              figRet(x - 60, 80 + d, 120, 26, 'var(--edge)', 'var(--edge)', 13) +
              figTxt(x, 64 + d, r),
          )
          .join(''),
      'Balança de dois pratos',
    ) +
      big(
        f.reta
          ? `${f.esq} = ${f.dir ?? alvo}`
          : `${esq} ${t === alvo ? '=' : t > alvo ? '&gt;' : '&lt;'} ${alvo}`,
      ),
    f.reta ? '' : step('fv', f.nome ?? 'Valor', v, 0, f.max ?? 15),
  )
}
// Termos um depois do outro. `mais` soma sempre o mesmo; `vezes` multiplica; `itens` traz a lista pronta.
function figSequencia(f) {
  const u = S.fu ?? Math.min(3, f.pede),
    itens =
      f.itens ??
      range(f.pede + (f.folga ?? 0)).map((k) => (f.vezes ? f.de * f.vezes ** k : f.de + f.mais * k))
  return panel(
    f.cap,
    flex(
      itens
        .slice(0, u)
        .map((n, k) => `<span class="term">${k === f.pede - 1 && !win ? '?' : figNum(n)}</span>`)
        .join(''),
    ),
    step('fu', 'Posição', u, 1, itens.length) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Contas que se repetem na mesma ordem.
function figColar(f) {
  const u = S.fu ?? f.cores.length,
    tinta = {
      azul: ['#1b5cf3', 'white'],
      verde: ['#087d54', 'white'],
      amarela: ['#ffc02e', 'black'],
      laranja: ['#c2410c', 'white'],
      roxa: ['#6b3fd1', 'white'],
    }
  return panel(
    f.cap,
    flex(
      range(u)
        .map((k) => {
          const cor = f.cores[k % f.cores.length],
            [fundo, letra] = tinta[cor] ?? ['white', '#142047']
          return `<span class="bead" style="background:${fundo};color:${letra}">${tinta[cor] ? k + 1 : cor}</span>`
        })
        .join(''),
    ),
    step('fu', 'Contas', u, 1, f.max) +
      figLer(`Um grupo: ${f.cores.join(', ')}. Depois começa de novo.`),
  )
}
// Coisas que se repetem em tempos diferentes: a lista de cada uma até o tempo marcado.
function figPiscas(f) {
  const t = S.ft ?? 0
  return panel(
    f.cap,
    f.ks
      .map((k, j) =>
        flex(
          `<b>${f.nomes[j]}</b>` +
            range(Math.floor(t / k) + 1)
              .map(
                (n) =>
                  `<span class="term" style="color:white;background:${['#1b5cf3', '#087d54', '#c2410c'][j]}">${n * k}</span>`,
              )
              .join(''),
        ),
      )
      .join(''),
    step('ft', f.unid, t, 0, f.max) +
      figLer(
        `Procure o primeiro número, depois do 0, que aparece nas ${f.ks.length < 3 ? 'duas' : 'três'} listas.`,
      ),
  )
}
// Números em ordem para marcar.
function figQuadro(f) {
  return panel(
    f.cap,
    grid(f.cols, Math.ceil((f.ate - f.de + 1) / f.cols), (k) =>
      f.de + k > f.ate
        ? '<span></span>'
        : btn(f.rot?.[k] ?? f.de + k, `mark('fm',${k})`, S.fm?.includes(k)),
    ),
    flex(btn('Limpar', 'edit({fm:[]})')) + figLer(f.nota ?? 'Marque os que servem e conte.'),
  )
}
// Caminhos na malha, só para a direita ou para cima. Os caminhos diferentes ficam guardados com setas.
function figCaminho(f) {
  const [w, h] = f.lados,
    p = S.fc ?? '',
    [a, b] = [[...p].filter((c) => c === 'D').length, [...p].filter((c) => c === 'C').length],
    q = Math.min(300 / w, 130 / h),
    x = (n) => 200 + (n - w / 2) * q,
    y = (n) => 95 - (n - h / 2) * q,
    fim = a === w && b === h,
    seta = (s) => s.replaceAll('D', '→').replaceAll('C', '↑')
  let px = 0,
    py = 0
  const trilha = [...p]
    .map((c) => {
      const de = [x(px), y(py)]
      if (c === 'D') px++
      else py++
      return line(...de, x(px), y(py), 'var(--berry)', 7)
    })
    .join('')
  return panel(
    f.cap,
    figSvg(
      range(w + 1)
        .map((k) => line(x(k), y(0), x(k), y(h), '#b9c8e6', 2))
        .join('') +
        range(h + 1)
          .map((k) => line(x(0), y(k), x(w), y(k), '#b9c8e6', 2))
          .join('') +
        (f.fecha
          ? figRet(x(f.fecha[0]) - 13, y(f.fecha[1]) - 13, 26, 26, '#c2410c') +
            figTxt(x(f.fecha[0]), y(f.fecha[1]) + 7, '×', 22)
          : '') +
        (f.passa ? figBola(x(f.passa[0]), y(f.passa[1]), 11, '#8fd0b5') : '') +
        trilha +
        figBola(x(0), y(0), 9, 'white') +
        figBola(x(w), y(h), 9, '#087d54') +
        figBola(x(px), y(py), 7),
      `Malha com ${w} passos para a direita e ${h} para cima`,
    ) + (S.fg?.length ? figLer(`Guardados: ${S.fg.map(seta).join(' · ')}`) : ''),
    flex(
      btn(
        '→ Direita',
        `edit({fc:'${p}D'})`,
        false,
        a >= w || figBarra(f, a + 1, b) ? 'disabled' : '',
      ) +
        btn(
          '↑ Cima',
          `edit({fc:'${p}C'})`,
          false,
          b >= h || figBarra(f, a, b + 1) ? 'disabled' : '',
        ) +
        btn('Desfazer', `edit({fc:'${p.slice(0, -1)}'})`, false, p ? '' : 'disabled') +
        btn(
          'Guardar',
          `edit({fg:[...(S.fg||[]),'${p}'],fc:''})`,
          false,
          fim && !S.fg?.includes(p) ? '' : 'disabled',
        ),
    ) + (fim && S.fg?.includes(p) ? figLer('Este caminho já está guardado. Tente outro.') : ''),
  )
}
const figBarra = (f, a, b) => f.fecha?.[0] === a && f.fecha?.[1] === b
// Tabela de combinar: linha com coluna. `fora` são os pares que não valem; `soma` escreve a soma dentro.
function figPares(f) {
  const w = f.cols.length,
    m = S.fm ?? []
  return panel(
    f.cap,
    grid(w + 1, f.lins.length + 1, (k) => {
      const i = Math.floor(k / (w + 1)) - 1,
        j = (k % (w + 1)) - 1
      if (i < 0 || j < 0)
        return `<span class="sq">${i < 0 && j < 0 ? '' : i < 0 ? f.cols[j] : f.lins[i]}</span>`
      const n = i * w + j,
        t = f.soma ? +f.lins[i] + +f.cols[j] : ''
      return btn(
        m.includes(n) ? t || '✓' : t,
        `mark('fm',${n})`,
        m.includes(n),
        `aria-label="${f.lins[i]} com ${f.cols[j]}"`,
      )
    }),
    flex(btn('Limpar', 'edit({fm:[]})')) + figLer(f.nota ?? 'Marque os pares que valem e conte.'),
  )
}
// Círculo repartido. `fatias` em graus (ou só a quantidade de fatias iguais); `rot` escreve em cada uma.
function figPizza(f) {
  const partes = f.fatias ?? range(f.n).map(() => 360 / f.n),
    m = S.fm ?? [],
    p = (a, r) => [200 + r * Math.sin((a * Math.PI) / 180), 95 - r * Math.cos((a * Math.PI) / 180)]
  let ini = 0
  const fatias = partes.map((g, k) => {
    const de = ini
    ini += g
    return (
      `<path d="M200 95L${p(de, 86)}A86 86 0 ${g > 180 ? 1 : 0} 1 ${p(ini, 86)}Z" fill="${m.includes(k) ? 'var(--berry)' : (f.cor?.[k] ?? 'var(--ground)')}" stroke="white" stroke-width="3"/>` +
      `<text x="${p(de + g / 2, 56)[0]}" y="${p(de + g / 2, 56)[1] + 6}" text-anchor="middle" style="font-size:16px${m.includes(k) ? ';fill:white' : ''}">${f.rot ? (f.rot[k] === '?' && win && f.certo ? f.certo : f.rot[k]) : ''}</text>`
    )
  })
  return panel(
    f.cap,
    figSvg(fatias.join(''), f.fala ?? f.cap),
    (f.toca === false
      ? ''
      : flex(
          partes
            .map((_, k) =>
              btn(
                f.nomes?.[k] ?? k + 1,
                `mark('fm',${k})`,
                m.includes(k),
                `aria-label="Fatia ${f.nomes?.[k] ?? k + 1}"`,
              ),
            )
            .join(''),
        )) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Duas frações em barras do mesmo tamanho, repartidas de novo em `d` partes.
function figBarras(f) {
  const d = S.fd ?? 1,
    linha = ([n, q, nome], k) => {
      const y = 18 + 84 * k,
        cabe = (n * d) / q
      return (
        figRet(20, y, 360, 46, 'white') +
        `<rect x="20" y="${y}" width="${(360 * n) / q}" height="46" rx="4" fill="${k ? '#ffc02e' : 'var(--edge)'}"/>` +
        range(q - 1)
          .map((j) =>
            line(20 + (360 * (j + 1)) / q, y, 20 + (360 * (j + 1)) / q, y + 46, 'var(--dark)', 3),
          )
          .join('') +
        (d > 1
          ? range(d - 1)
              .map((j) =>
                line(
                  20 + (360 * (j + 1)) / d,
                  y + 4,
                  20 + (360 * (j + 1)) / d,
                  y + 42,
                  '#d46312',
                  1.5,
                ),
              )
              .join('')
          : '') +
        figTxt(
          200,
          y + 68,
          `${nome ? `${nome}: ` : ''}${n}/${q}${d > 1 ? (Number.isInteger(cabe) && Number.isInteger(d / q) ? ` = ${cabe}/${d}` : ` não cabe certo em ${d} partes`) : ''}`,
          18,
        )
      )
    }
  return panel(
    f.cap,
    figSvg(
      f.barras.map(linha).join(''),
      f.barras.map(([n, q]) => `${n} de ${q} partes`).join(' e '),
    ),
    step('fd', 'Repartir em', d, 1, f.max) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Uma faixa em partes iguais: a criança testa quanto vale cada uma.
function figFaixa(f) {
  const v = S.fv ?? 0,
    m = S.fm ?? [],
    t = +(v * f.n).toFixed(6),
    u = f.unid ?? ''
  return panel(
    f.cap ?? `Divida em ${f.n} partes iguais`,
    `<div class="measureLine"><span>${f.escondido && !win ? '?' : figNum(f.todo)}${u}</span></div>` +
      `<div class="strip2">${range(f.n)
        .map((k) =>
          btn(
            v ? figNum(v) : '?',
            `mark('fm',${k})`,
            m.includes(k),
            `aria-label="Parte ${k + 1} de ${f.n}" style="flex:1${m.includes(k) ? '' : ';color:inherit'}"`,
          ),
        )
        .join('')}</div>` +
      figLer(
        m.length
          ? `${m.length} de ${f.n} marcadas${v ? ` · ${m.length} × ${figNum(v)}${u}` : ''}`
          : 'Toque nas partes para marcar.',
      ),
    step('fv', 'Cada parte', v, 0, f.max ?? f.todo, f.salto ?? 1) +
      (v && !f.escondido
        ? figLer(
            `${f.n} × ${figNum(v)} = ${figNum(t)}${u} · ${t === f.todo ? '✓ deu o total' : t < f.todo ? 'ainda falta' : 'passou'}`,
          )
        : ''),
  )
}
// Guardar peças em caixas, uma por toque.
function figGavetas(f) {
  const ar = S.ar ?? Array(f.caixas).fill(0),
    usou = sum(ar)
  return panel(
    f.cap ?? 'Guarde uma peça por toque',
    figLer(
      f.pecas ? `Faltam guardar: ${f.pecas - usou}` : `${f.conta ?? 'Peças guardadas'}: ${usou}`,
    ) +
      flex(
        ar
          .map((x, k) =>
            btn(
              `${f.nomes?.[k] ?? `▣ ${k + 1}`}<br>${x}`,
              `edit({ar:${JSON.stringify(ar.map((y, l) => y + (k === l ? 1 : 0)))}})`,
              x === Math.max(...ar) && x > 0,
              (f.pecas && usou >= f.pecas) || (f.cabe && x >= f.cabe[k]) ? 'disabled' : '',
            ),
          )
          .join(''),
      ),
    flex(btn('Esvaziar', 'edit({ar:null})')) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Plano com pontos [x, y, nome]. `liga` une os pontos; `outros` aparecem com o botão. O cursor anda nas quatro direções.
function figPlano(f) {
  const [x0, x1, y0, y1] = f.lim,
    q = Math.min(352 / (x1 - x0), 158 / (y1 - y0)),
    x = (n) => 206 + (n - (x0 + x1) / 2) * q,
    y = (n) => 88 - (n - (y0 + y1) / 2) * q,
    [a, b] = [S.fx ?? f.ini?.[0] ?? 0, S.fy ?? f.ini?.[1] ?? 0],
    pinta = (pts, cor) =>
      (f.liga && pts.length > 1
        ? `<polygon points="${pts.map(([u, v]) => `${x(u)},${y(v)}`).join(' ')}" fill="${cor}" fill-opacity=".25" stroke="${cor}" stroke-width="4"/>`
        : '') +
      pts
        .map(
          ([u, v, t]) =>
            figBola(x(u), y(v), 7, cor) +
            (t ? figTxt(x(u) + (f.liga ? -14 : 14), y(v) - 8, t, 17) : ''),
        )
        .join(''),
    letra = q < 24 ? 14 : 16
  return panel(
    f.cap,
    figSvg(
      range(x1 - x0 + 1)
        .map(
          (k) =>
            line(
              x(x0 + k),
              y(y0),
              x(x0 + k),
              y(y1),
              k + x0 ? '#dae4f9' : 'var(--dark)',
              k + x0 ? 1.5 : 3,
            ) + figTxt(x(x0 + k), y(Math.max(y0, y0 < 0 ? 0 : y0)) + 16, figNum(x0 + k), letra),
        )
        .join('') +
        range(y1 - y0 + 1)
          .map(
            (k) =>
              line(
                x(x0),
                y(y0 + k),
                x(x1),
                y(y0 + k),
                k + y0 ? '#dae4f9' : 'var(--dark)',
                k + y0 ? 1.5 : 3,
              ) +
              (k + y0 || y0 >= 0
                ? figTxt(
                    x(Math.max(x0, x0 < 0 ? 0 : x0)) - 10,
                    y(y0 + k) + 6,
                    k + y0 || x0 >= 0 ? figNum(y0 + k) : '',
                    letra,
                    'end',
                  )
                : ''),
          )
          .join('') +
        (f.eixo == null
          ? ''
          : `<path d="M${x(f.eixo)} ${y(y0)}V${y(y1)}" stroke="#d46312" stroke-width="4" stroke-dasharray="8 6"/>`) +
        pinta(f.pts, '#1b5cf3') +
        (S.fo ? pinta(f.outros, '#d46312') : '') +
        figBola(x(a), y(b), 9),
      `Plano com os pontos ${f.pts.map(([u, v, t]) => `${t ?? ''} (${figNum(u)}, ${figNum(v)})`).join(', ')}`,
    ) + big(`(${figNum(a)}, ${figNum(b)})`),
    flex(
      [
        ['←', a - 1, b, a > x0],
        ['→', a + 1, b, a < x1],
        ['↓', a, b - 1, b > y0],
        ['↑', a, b + 1, b < y1],
      ]
        .map(([t, u, v, pode]) =>
          btn(
            t,
            `edit({fx:${u},fy:${v}})`,
            false,
            `${pode ? '' : 'disabled '}aria-label="Andar para ${{ '←': 'a esquerda', '→': 'a direita', '↓': 'baixo', '↑': 'cima' }[t]}"`,
          ),
        )
        .join('') + (f.outros ? btn(S.fo ? 'Esconder' : f.botao, 'edit({fo:!S.fo})', !!S.fo) : ''),
    ),
  )
}
// Entrada, contas em ordem e saída.
function figMaquina(f) {
  const n = S.fe ?? f.ini ?? 1,
    passos = f.ops.reduce((a, op) => [...a, figConta(a.at(-1), op)], [n]),
    fim = passos.at(-1)
  return panel(
    f.cap ?? 'Entra um número, sai outro',
    flex(
      passos
        .map(
          (v, k) =>
            `${k ? `<span class="pair" style="padding:6px 12px">${f.rot?.[k - 1] ?? figSinal(f.ops[k - 1])}</span>` : ''}<span class="term" style="width:auto;min-width:46px;padding:0 6px">${k && n === f.entra && !win ? '?' : figNum(v)}</span>`,
        )
        .join(''),
    ) +
      (f.sai == null
        ? ''
        : figLer(
            `Precisa sair ${f.sai}. ${fim === f.sai ? '✓ Saiu.' : fim < f.sai ? 'Saiu menos.' : 'Saiu mais.'}`,
          )),
    step('fe', 'Entra', n, f.min ?? 0, f.max ?? 20, f.salto ?? 1),
  )
}
// Ordem das contas: tocar na conta que vem primeiro troca aquele pedaço pelo resultado.
function figExpressao(f) {
  const k = S.fe ?? 0,
    passo = f.passos[k]
  return panel(
    f.cap ?? 'Qual conta vem primeiro?',
    range(k + 1)
      .map((j) =>
        big(j === f.passos.length && !win ? '= ?' : `${j ? '= ' : ''}${f.passos[j]?.t ?? f.fim}`),
      )
      .join(''),
    (passo
      ? flex(
          passo.ops
            .map((t, j) =>
              btn(
                t,
                j === passo.ok ? `edit({fe:${k + 1},fw:null})` : `edit({fw:${j}})`,
                S.fw === j,
              ),
            )
            .join(''),
        )
      : figLer('Agora faça a última conta.')) +
      (S.fw == null
        ? ''
        : figLer(
            `${passo?.ops[S.fw]} ainda não. ${passo?.por ?? 'Primeiro os parênteses, depois × e ÷, e só então + e −.'}`,
          )) +
      flex(btn('Começar de novo', 'edit({fe:0,fw:null})', false, k ? '' : 'disabled')),
  )
}
// Triângulo pelos ângulos da base. `ang` = [esquerda, direita, cima] em graus; `rot` e `lados` escrevem nele; `iguais` põe a marca de lado igual.
function figTriangulo(f) {
  const [a, b] = f.ang.map((g) => Math.tan((g * Math.PI) / 180)),
    ca = 1 / a,
    cb = 1 / b,
    alto = 1 / (ca + cb),
    q = Math.min(300, 140 / alto),
    x0 = 200 - q / 2 + (Math.min(0, ca * alto) + Math.max(0, ca * alto - 1)) * -q * 0.5,
    P = [
      [x0, 164],
      [x0 + q, 164],
      [x0 + ca * alto * q, 164 - alto * q],
    ],
    meio = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3],
    m = (p, r) => [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2],
    lados = [m(P[0], P[1]), m(P[1], P[2]), m(P[2], P[0])],
    // quanto o número entra no canto para caber entre os dois lados
    dentro = (k, t) => {
      const g = ((k === 2 ? 180 - f.ang[0] - f.ang[1] : f.ang[k]) * Math.PI) / 360
      return Math.min(
        0.75,
        Math.max(
          0.34,
          (t.length * 6 + 5) / Math.tan(g) / Math.hypot(meio[0] - P[k][0], meio[1] - P[k][1]),
        ),
      )
    },
    fora = ([x, y], k) => [x + (x - meio[0]) * k, y + (y - meio[1]) * k]
  return panel(
    f.cap,
    figSvg(
      figPol(P, 'var(--ground)') +
        (f.iguais ?? []).map((k) => figBola(...lados[k], 5, '#d46312')).join('') +
        (f.rot ?? [])
          .map((t, k) =>
            t
              ? figTxt(
                  P[k][0] + (meio[0] - P[k][0]) * dentro(k, t),
                  P[k][1] + (meio[1] - P[k][1]) * dentro(k, t) + 6,
                  t === '?' && win && f.certo ? f.certo : t,
                  18,
                )
              : '',
          )
          .join('') +
        (f.lados ?? [])
          .map((t, k) =>
            t
              ? figTxt(fora(lados[k], 0.45)[0], Math.min(186, fora(lados[k], 0.3)[1] + 8), t, 18)
              : '',
          )
          .join(''),
      f.fala ?? f.cap,
    ),
    f.nota ? figLer(f.nota) : '',
  )
}
// Três varetas fecham um triângulo? As duas menores deitam sobre a maior.
function figVaretas(f) {
  const i = S.fi ?? 0,
    [a, b, c] = f.opcoes[i],
    q = 340 / Math.max(c, ...f.opcoes.map((o) => o[2])),
    x = 200 - (c * q) / 2,
    fecha = a + b > c,
    px = (a * a - b * b + c * c) / (2 * c),
    py = Math.sqrt(Math.max(0, a * a - px * px)),
    esc = fecha ? Math.min(1, 118 / (py * q)) : 1
  return panel(
    f.cap,
    figSvg(
      S.fo && fecha
        ? line(200 - (c * q * esc) / 2, 160, 200 + (c * q * esc) / 2, 160, 'var(--dark)', 9) +
            line(
              200 - (c * q * esc) / 2,
              160,
              200 + (px - c / 2) * q * esc,
              160 - py * q * esc,
              'var(--berry)',
              9,
            ) +
            line(
              200 + (c * q * esc) / 2,
              160,
              200 + (px - c / 2) * q * esc,
              160 - py * q * esc,
              '#d46312',
              9,
            )
        : line(x, 130, x + c * q, 130, 'var(--dark)', 9) +
            figTxt(200, 164, `${c}`) +
            line(x, 96, x + a * q, 96, 'var(--berry)', 9) +
            figTxt(x + (a * q) / 2, 82, a) +
            line(x + c * q - b * q, S.fo ? 96 : 60, x + c * q, S.fo ? 96 : 60, '#d46312', 9) +
            figTxt(x + c * q - (b * q) / 2, S.fo ? 82 : 46, b),
      `Varetas de ${a}, ${b} e ${c}`,
    ) +
      figLer(
        S.fo
          ? fecha
            ? 'As duas menores se encontram em cima. Fecha.'
            : 'As duas menores deitam e não passam da maior. Não fecha.'
          : 'Junte as duas menores e compare com a maior.',
      ),
    (f.opcoes.length > 1
      ? flex(
          f.opcoes.map((o, k) => btn(o.join(', '), `edit({fi:${k},fo:false})`, i === k)).join(''),
        )
      : '') + btn(S.fo ? 'Soltar' : 'Tentar fechar', 'edit({fo:!S.fo})', !!S.fo),
  )
}
// Quadro só com texto grande e, se houver, uma linha de apoio.
function figTexto(f) {
  return panel(
    f.cap,
    f.linhas.map((t) => big(t === '?' && win && f.certo ? f.certo : t)).join(''),
    f.nota ? figLer(f.nota) : '',
  )
}
// Conta armada em colunas. `a` e `b` são inteiros; `nomes` vai da maior casa para a menor; `virg` diz quantas casas vêm depois da vírgula.
function figSoma(f) {
  const n = f.nomes.length,
    v = S.fv ?? 0,
    alg = (x, k) => Math.floor(x / 10 ** k) % 10,
    vai = (k) => (k ? Math.floor(((f.a % 10 ** k) + (f.b % 10 ** k)) / 10 ** k) : 0)
  return panel(
    f.cap,
    `<div style="display:flex;justify-content:center;align-items:center;gap:6px">${range(n)
      .map((j) => {
        const k = n - 1 - j
        return (
          btn(
            `<small>${f.nomes[j]}</small><br>${alg(f.a, k)}<br>${alg(f.b, k)}`,
            `edit({fv:${k}})`,
            v === k,
            'style="padding:6px 8px;min-width:0"',
          ) + (k && k === f.virg ? '<b>,</b>' : '')
        )
      })
      .join('')}</div>` +
      big(
        `${alg(f.a, v)} + ${alg(f.b, v)}${vai(v) ? ' + 1' : ''} = ${alg(f.a, v) + alg(f.b, v) + vai(v)}`,
      ),
    figLer(
      vai(v + 1)
        ? 'Deu 10 ou mais: fica o último algarismo, e 1 vai para a coluna ao lado.'
        : 'Não precisa de troca nesta coluna.',
    ),
  )
}
// Dois tamanhos de pacote: quantos de cada um. O preço da resposta não aparece antes da hora.
function figPacotes(f) {
  const n = f.tipos.map((_, k) => S[`fn${k}`] ?? 0),
    vale = f.pontos ? (v) => `${figNum(v)} pontos` : figDin,
    conta = f.pontos ? figNum : figDin,
    q = sum(f.tipos.map((t, k) => t[1] * n[k])),
    p = sum(f.tipos.map((t, k) => t[2] * n[k]))
  return panel(
    f.cap,
    flex(
      f.tipos
        .map(
          ([nome, , preco]) =>
            `<span class="pair" style="padding:6px 12px">${nome} · ${vale(preco)}</span>`,
        )
        .join(''),
    ) +
      big(`${q} ${f.unid}`) +
      figLer(
        `${n.map((k, j) => `${k} × ${f.tipos[j][2] < 0 ? `(${conta(f.tipos[j][2])})` : conta(f.tipos[j][2])}`).join(' + ')} = ${q === f.pede && !win ? '?' : vale(p)}`,
      ),
    f.tipos.map(([nome], k) => step(`fn${k}`, nome, n[k], 0, f.max)).join(''),
  )
}
// O mesmo divisor testado em um ou dois números.
function figDivide(f) {
  const d = S.fd ?? f.min ?? 1
  return panel(
    f.cap,
    f.as.map((a) => big(`${a} ÷ ${d}: ${a % d ? `sobra ${a % d}` : 'não sobra ✓'}`)).join(''),
    step('fd', f.nome ?? 'Dividir por', d, f.min ?? 1, f.max) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Cerca de tamanho fixo: muda a largura, e o comprimento acompanha. `muro` fecha um dos lados.
function figCerca(f) {
  const max = f.muro ? Math.floor((f.total - 1) / 2) : f.total / 2 - 1,
    w = S.fw ?? 1,
    h = f.muro ? f.total - 2 * w : f.total / 2 - w,
    u = f.unid ?? 'm',
    q = Math.min(300 / (f.muro ? f.total - 2 : f.total / 2 - 1), 130 / max)
  return panel(
    f.cap,
    figSvg(
      figRet(
        200 - (h * q) / 2,
        92 - (w * q) / 2,
        h * q,
        w * q,
        'var(--ground)',
        'var(--berry)',
        0,
      ) +
        (f.muro ? line(30, 92 - (w * q) / 2, 370, 92 - (w * q) / 2, 'var(--dark)', 8) : '') +
        figTxt(200, 92 + (w * q) / 2 + 22, `${h} ${u}`) +
        figTxt(200 - (h * q) / 2 - 26, 98, `${w} ${u}`),
      `Retângulo de ${w} ${u} por ${h} ${u}`,
    ) + big(`Área: ${w} × ${h}`),
    step('fw', 'Largura', w, 1, max) +
      figLer(
        `${f.nome ?? 'Cerca'}: ${w} + ${h} + ${w}${f.muro ? '' : ` + ${h}`} = ${f.total} ${u}`,
      ),
  )
}
const figuras = {
  reta: figReta,
  tabela: figTabela,
  pistas: figPistas,
  venn: figVenn,
  vezes: figVezes,
  razao: figRazao,
  inversa: figInversa,
  cartas: figCartas,
  figura: figFigura,
  transferidor: figTransferidor,
  solido: figSolido,
  rede: figRede,
  camadas: figCamadas,
  balanca: figBalanca,
  sequencia: figSequencia,
  colar: figColar,
  piscas: figPiscas,
  quadro: figQuadro,
  caminho: figCaminho,
  pares: figPares,
  pizza: figPizza,
  barras: figBarras,
  faixa: figFaixa,
  gavetas: figGavetas,
  plano: figPlano,
  maquina: figMaquina,
  expressao: figExpressao,
  triangulo: figTriangulo,
  varetas: figVaretas,
  texto: figTexto,
  soma: figSoma,
  pacotes: figPacotes,
  divide: figDivide,
  cerca: figCerca,
}
