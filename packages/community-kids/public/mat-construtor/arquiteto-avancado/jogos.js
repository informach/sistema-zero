function tool() {
  const { kind } = D
  if (kind === 'ordering') {
    const r = S.seq || []
    return panel(
      'Ponha os passos em ordem',
      '<div class="ord">' +
        D.order
          .map(({ label }, k) =>
            btn(
              '<span>' + (r.includes(k) ? r.indexOf(k) + 1 : '·') + '</span>' + esc(label),
              "mark('seq'," + k + ')',
              r.includes(k),
            ),
          )
          .join('') +
        '</div>',
      readout('Passos', r.length + ' / ' + D.order.length),
    )
  }
}
function perm(word) {
  return word.length
    ? [...new Set(word)].flatMap((c) => perm(word.replace(c, '')).map((w) => c + w))
    : ['']
}
function combos(n, k, start = 0) {
  return k
    ? range(n - start - k + 1).flatMap((a) =>
        combos(n, k - 1, a + start + 1).map((t) => letters[a + start] + t),
      )
    : ['']
}
// Roupas: cada linha é uma peça de cima e cada coluna é uma de baixo.
function outfits(j, n) {
  const [a, b] = n,
    [top, bottom] = j === 2 ? ['Blusas', 'Saias'] : ['Camisetas', 'Calças']
  return panel(
    top + ' A a ' + letters[a - 1] + ' · ' + bottom + ' 1 a ' + b,
    matrix(
      b,
      a * b,
      (k) =>
        cell(
          letters[Math.floor(k / b)] + ((k % b) + 1),
          "mark('ban'," + k + ')',
          S.ban?.includes(k),
        ),
      62,
    ) +
      note(
        [
          'Cada casa é uma combinação.',
          'Estampadas: A, B e a calça 1. Toque no que não vale.',
          'Estampadas: A, B, C e as saias 1 e 2. Toque no que não vale.',
        ][j],
      ),
    j ? readout('Não valem', S.ban?.length || 0) : '',
  )
}
function clubs(i, n) {
  const [t, a, b, c] = n,
    // Quando a pergunta é sobre os dois jogos, essa parte também é da criança.
    asks = i === 126,
    u = S.onlyA ?? 0,
    w = S.onlyB ?? 0,
    o = S.neither ?? (asks ? 2 : 0),
    m = asks ? (S.both ?? 0) : c
  return panel(
    'Preencha cada parte do desenho',
    svg(
      circle(144, 94, 78, blue) +
        circle(255, 94, 78, teal) +
        txt(112, 71, 'Só xadrez') +
        txt(290, 71, 'Só damas') +
        txt(200, 71, 'Os dois') +
        txt(112, 106, u) +
        txt(290, 106, w) +
        txt(200, 106, m),
    ) +
      series(
        [
          ['Xadrez', u + m, a],
          ['Damas', w + m, b],
          ['Turma', u + w + m + o, t],
        ],
        ([l, x, y]) => readout(l, x + ' de ' + y),
      ),
    flex(
      num('onlyA', 'Só xadrez', u, 0, t) +
        num('onlyB', 'Só damas', w, 0, t) +
        (asks ? num('both', 'Os dois', m, 0, t) : num('neither', 'Nenhum', o, 0, t)),
    ),
  )
}
// Dois triângulos de mesma forma: no pequeno sabemos as duas medidas; no grande falta a altura.
function shapePair(i, j) {
  const [small, large, a, b, c, base] = {
    '12-0': ['Debinha', 'Árvore', 1.6, 2, 8, 'sombra'],
    '12-1': ['Vara', 'Poste', 1.5, 2, 10, 'sombra'],
    '12-2': ['Debinha', 'Árvore', 1.6, 2, 8, 'sombra'],
    '15-2': ['Rampa', 'Pessoa', 2, 5, 7.5, 'no chão'],
    '15-4': ['Júlio', 'Prédio', 1.6, 3, 30, 'até o espelho'],
    '16-4': ['Pessoa', 'Prédio', 1.7, 3.4, 30, 'na foto'],
    '16-9': ['Debinha', 'Árvore', 1.6, 2, 10, 'sombra'],
  }[i + '-' + j]
  const later = i === 12 && j === 2 && S.view === 1,
    B = later ? 3 : b,
    C = later ? (S.C ?? 8) : c,
    X = S.X ?? a,
    unit = i === 16 && j === 4 ? ' cm' : ' m',
    one = (x, h, w, name, color) => {
      const d = Math.min(118 / h, 140 / w)
      return (
        poly(x + ',150 ' + (x + w * d) + ',150 ' + x + ',' + (150 - h * d), color) +
        line(x, 150, x, 150 - h * d, color, 6) +
        txt(x + 74, 24, name + ': ' + fmt(h) + ' m') +
        txt(x + 74, 172, base + ': ' + fmt(w) + unit)
      )
    }
  return panel(
    'Mude a altura até as duas formas ficarem iguais',
    (i === 12 && j === 2 ? toggleRow('view', ['10 horas', '15 horas'], S.view || 0) : '') +
      svg(one(26, a, B, small, blue) + one(226, X, C, large, teal)) +
      duo('Altura ÷ ' + base, fmt(a / B), 'Altura ÷ ' + base, fmt(X / C)),
    flex(
      num('X', large + ': altura (m)', X, 0.1, 100, 0.1) +
        (later ? num('C', large + ': sombra (m)', C, 0.5, 50, 0.5) : ''),
    ),
  )
}
// A luz do poste passa rente à cabeça da pessoa e chega à ponta da sombra.
function lamp() {
  const X = S.X ?? 3,
    d = Math.min(52, 150 / Math.max(X, 2)),
    left = 200 - 3 * d,
    y = (h) => 168 - h * d
  return panel(
    'Suba o poste até a luz passar rente à cabeça',
    svg(
      line(left - 12, 168, left + 6 * d + 12, 168, '#6a7897', 2) +
        line(left, 168, left, y(X), blue, 6) +
        line(left, y(X), left + 6 * d, 168, gold, 3) +
        line(left + 4 * d, 168, left + 4 * d, y(1.8), teal, 7) +
        line(left + 4 * d, 168, left + 6 * d, 168, pink, 6) +
        txt(left + 2 * d, 186, '4 m') +
        txt(left + 5 * d, 186, 'sombra 2 m') +
        txt(left + 4 * d, y(1.8) - 8, '1,8 m') +
        point(left, y(X), 7, gold),
    ) + big('Base do triângulo grande: ' + (win ? '6 m' : '?')),
    num('X', 'Altura do poste (m)', X, 1, 8, 0.1),
  )
}
// Grandezas que crescem juntas e grandezas que fazem o contrário.
function scaleModel() {
  const l = S.liters ?? 1,
    v = S.speed ?? 40
  return panel(
    'Mude o primeiro e veja o segundo',
    duo(
      plural(l, 'litro', 'litros'),
      'R$ ' + 6 * l,
      v + ' km por hora',
      plural(160 / v, 'hora', 'horas'),
    ) +
      series([1, 2, 4], (t) => btn(plural(t, 'litro', 'litros'), change('liters', t), t === l)) +
      series([40, 80, 160], (t) => btn(t + ' km/h', change('speed', t), t === v)),
    note('Gasolina a R$ 6 o litro e uma viagem de 160 km.'),
  )
}
function finishStage() {
  const { i, j } = D
  const active = get('board')
  if (!win && !review && openQ())
    get('written').placeholder = D.pede
      ? 'Escreva aqui como você pensou…'
      : 'Escreva aqui a sua ideia…'
  for (const b of active.querySelectorAll('button')) {
    if (b.classList.contains('on')) b.setAttribute('aria-pressed', 'true')
    if (b.closest('.lattice') && b.textContent === '·')
      b.ariaLabel = 'Casa ' + (Array.from(b.parentElement.children).indexOf(b) + 1)
  }

  for (const b of get('board').querySelectorAll('button')) {
    const l = b.textContent.trim(),
      names = { '↑': 'Subir', '↓': 'Descer', '←': 'Esquerda', '→': 'Direita' }
    if (names[l]) b.setAttribute('aria-label', names[l])
    if (l === '·' && !b.ariaLabel)
      b.setAttribute(
        'aria-label',
        'Posição ' + (Array.from(b.parentElement.children).indexOf(b) + 1),
      )
  }
  if (!get('feedback').hasAttribute('aria-live'))
    get('feedback').setAttribute('aria-live', 'polite')

  if (win || review)
    active.querySelectorAll('button').forEach((b) => {
      b.setAttribute('tabindex', '-1')
    })
}
const strategyNames = ['Desenho', 'Tabela', 'Cálculo', 'Teste de casos']
function strategyPicker() {
  if (win) return ''
  const n = book.notes[game]
  return (
    '<label>Como você quer testar?</label><div class="planBox">' +
    strategyNames
      .map((s, k) =>
        btn(s, 'plan(' + k + ')', n.strategy === k, 'aria-pressed="' + (k === n.strategy) + '"'),
      )
      .join('') +
    '</div>'
  )
}
function plan(k) {
  const n = book.notes[game]
  n.strategy = n.strategy === k ? null : k
  save()
  get('records')
    .querySelectorAll('.planBox button')
    .forEach((b, i) => {
      b.classList.toggle('on', n.strategy === i)
      b.setAttribute('aria-pressed', String(i === n.strategy))
    })
}
const matrix = (cols, n, f, m = 60) =>
    '<div class="matrix" style="--cols:' +
    cols +
    ';--mx:' +
    cols * m +
    'px">' +
    group(n, f) +
    '</div>',
  cell = (s, fn, on = false, cl = '', l = '') =>
    '<button class="' +
    cl +
    (on ? ' on' : '') +
    '" aria-pressed="' +
    on +
    '" onclick="' +
    fn +
    '" ' +
    (l ? 'aria-label="' + esc(l) + '"' : '') +
    '>' +
    s +
    '</button>',
  note = (s) => '<div class="note">' + s + '</div>',
  duo = (a, b, c, d) =>
    '<div class="eqpair"><div>' +
    a +
    '<br><b>' +
    b +
    '</b></div><div>' +
    c +
    '<br><b>' +
    d +
    '</b></div></div>',
  tab = (labels, key = 'mode') => toggleRow(key, labels, S[key] || 0),
  change = (k, x) => 'edit({' + k + ':' + x + '})',
  choices = (a, k = 'marks') => series(a, (x, t) => select(k, t, x)),
  circle = (x, y, r, c) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="' +
    c +
    '" fill-opacity=".18" stroke="' +
    c +
    '" stroke-width="3"/>',
  poly = (p, c) =>
    '<polygon points="' +
    p +
    '" fill="' +
    c +
    '" stroke="' +
    c +
    '" fill-opacity=".18" stroke-width="3"/>'
const round4 = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 4 }),
  factor = (x) => {
    for (let d = 2; d * d <= x; d++) if (x % d === 0) return d
    return 0
  }
function addReadouts() {
  if (D.keys && get('num')) {
    get('num').insertAdjacentHTML(
      'afterend',
      flex(
        D.keys
          .map((x) =>
            btn(
              x,
              "insertSymbol('" + x + "')",
              false,
              'aria-label="' + { '−': 'Menos', '/': 'Fração', ',': 'Vírgula' }[x] + '"',
            ),
          )
          .join(''),
      ),
    )
    get('num').nextElementSibling.classList.add('symbols')
    if (review && get('written')) get('written').readOnly = true
    return
  }
  if (review && get('written')) get('written').readOnly = true
}
// A explicação de cada laboratório usa os números que estão no quadro.
// O engano desta resposta, com os números do quadro.
function localSlip() {
  const { i } = D,
    x = number(ans),
    text = String(ans).trim().toLowerCase()
  if (i === 25 || i === 30) {
    const count = (rule) => codes({ ...S, ...rule }).length
    if (!S.repeat && x === count({ repeat: true }))
      return 'Você deixou repetir algarismo. Aqui cada um só aparece uma vez.'
    if (i === 25 && x === count({ zero: true }))
      return (
        'Você contou os que começam com 0. Um número de ' +
        S.width +
        ' algarismos não começa com 0.'
      )
    if (S.lastEven && x === count({ lastEven: false }))
      return 'Você contou também os que terminam em ímpar. O último algarismo precisa ser par.'
    return ''
  }
  if (i === 19 || i === 20) {
    const { a, b, c, d } = S
    if (!Number.isFinite(x))
      return /^nenhum/.test(text)
        ? 'Os preços ficam iguais, sim. Aumente as viagens no quadro.'
        : ''
    return (
      'Com ' +
      plural(x, 'viagem', 'viagens') +
      ', A custa R$ ' +
      fmt(a * x + b) +
      ' e B custa R$ ' +
      fmt(c * x + d) +
      '. Ainda não é igual.'
    )
  }
  if (i === 21) {
    const list = remainders(),
      at = list.indexOf(x)
    if (x >= S.modulus)
      return 'O resto precisa ser menor que ' + S.modulus + '. Ainda cabe mais um grupo.'
    if (at >= 0)
      return (
        ans +
        ' é o resto de ' +
        S.n +
        raised(at + 1) +
        '. Continue até ' +
        S.n +
        raised(S.exponent) +
        '.'
      )
    return Number.isFinite(x)
      ? 'O primeiro resto é ' +
          list[0] +
          '. Multiplique por ' +
          list[0] +
          ' e divida por ' +
          S.modulus +
          ' de novo.'
      : ''
  }
  if (i === 22 || i === 24) {
    const { n, step: m, other: h } = S
    if (Math.abs(h - n) % m === 0)
      return 'Dá para chegar. Pule de ' + m + ' em ' + m + ' no quadro, na direção do ' + h + '.'
    const side = (k) => k + ' é ' + (k % 2 ? 'ímpar' : 'par')
    return m % 2 === 0 && n % 2 !== h % 2
      ? side(n) + ', e pular ' + m + ' não muda isso. O ' + side(h) + '.'
      : 'Pule no quadro na direção do ' + h + '. Você para nele ou passa dele?'
  }
  if (i === 23) {
    const { divisor: a, modulus: b, remainderA: u, remainderB: w } = S
    if (!Number.isFinite(x)) return 'Existe um número que serve. Continue a lista no quadro.'
    if (x % a !== u)
      return (
        ans + ' deixa resto ' + (x % a) + ' na divisão por ' + a + '. Precisa deixar ' + u + '.'
      )
    if (x % b !== w)
      return (
        ans + ' deixa resto ' + (x % b) + ' na divisão por ' + b + '. Precisa deixar ' + w + '.'
      )
    return ans + ' serve nas duas divisões, mas existe um número menor.'
  }
  if (i === 32 || i === 33) {
    if (!Number.isInteger(x) || x < 0 || x > 50)
      return 'Use um número inteiro de 0 a 50, para testar no quadro.'
    if (i === 33)
      return (
        'Com n = ' +
        x +
        ', n² dá ' +
        x * x +
        ', que é maior que ' +
        x +
        '. A frase continua valendo.'
      )
    return (
      'Com n = ' +
      x +
      ', a conta dá ' +
      fmt(x * x + (D.transfer ? -x : x) + 41) +
      ', que é primo. Teste outro n.'
    )
  }
  if (i === 47 && Math.abs(x - Math.PI * sectionRadius() ** 2) < 0.2)
    return 'Você já multiplicou por π. Escreva só o número que fica antes do π.'
  return ''
}
const plural = (n, one, many) => fmt(n) + ' ' + (n === 1 ? one : many)
const sectionRadius = () => S.radius * (D.transfer ? S.cut / 100 : 1)
// Os restos de n¹, n², n³… na divisão escolhida.
function remainders() {
  const list = []
  for (let k = 0; k < S.exponent; k++) list.push(((list.at(-1) ?? 1) * S.n) % S.modulus)
  return list
}
// Os números ou senhas que seguem as regras ligadas no quadro.
function codes(rule = S) {
  const { count: c, width: w, required: r } = rule,
    list = [],
    add = (p) => {
      if (p.length === w) {
        if (r < 0 || p.includes(String(r))) list.push(p)
        return
      }
      for (let j = 0; j < c; j++)
        if (
          (p || D.i === 30 || rule.zero || j) &&
          (!rule.firstOdd || p || j % 2) &&
          (!rule.lastEven || p.length < w - 1 || j % 2 === 0) &&
          (rule.repeat || !p.includes(j))
        )
          add(p + j)
    }
  add('')
  return list
}
function labExplanation() {
  const i = D.i
  if (D.e) return fill(D.e)
  if (i === 17) {
    const dark = [0, 1, 2, 3].filter((k) => {
        const u = k % 2,
          w = Math.floor(k / 2)
        return u + 2 * w !== [3, 1, 0, 2][S.pieceTurn] && (S.pieceColumn + u + S.pieceRow + w) % 2
      }).length,
      light = 3 - dark
    return (
      'A peça cobre ' +
      dark +
      (dark === 1 ? ' casa escura e ' : ' casas escuras e ') +
      light +
      (light === 1 ? ' clara' : ' claras') +
      '. Casas vizinhas têm cores diferentes. Por isso são sempre 2 cores.'
    )
  }
  if (i === 19 || i === 20) {
    const { a, b, c, d } = S,
      x = (d - b) / (a - c)
    if (!Number.isFinite(x))
      return (
        'A e B sobem R$ ' +
        a +
        ' a cada viagem. A diferença entre eles é sempre R$ ' +
        Math.abs(d - b) +
        ', então nunca custam o mesmo.'
      )
    return (
      'Com ' +
      plural(x, 'viagem', 'viagens') +
      ', A custa ' +
      a +
      ' × ' +
      fmt(x) +
      ' + ' +
      b +
      ' = ' +
      fmt(a * x + b) +
      (c
        ? ' e B custa ' + c + ' × ' + fmt(x) + ' + ' + d + ' = ' + fmt(c * x + d)
        : ' e B custa sempre ' + d) +
      '. Os dois custam R$ ' +
      fmt(a * x + b) +
      '.'
    )
  }
  if (i === 21) {
    const list = remainders()
    return (
      'Os restos são ' +
      list.slice(0, -1).join(', ') +
      (list.length > 1 ? ' e ' : '') +
      list.at(-1) +
      '. Cada resto vem do anterior × ' +
      (S.n % S.modulus) +
      ', dividido por ' +
      S.modulus +
      '. O resto de ' +
      S.n +
      raised(S.exponent) +
      ' é ' +
      list.at(-1) +
      '.'
    )
  }
  if (i === 22 || i === 24) {
    const { n, step: m, other: h } = S,
      d = Math.abs(h - n),
      low = Math.floor(d / m) * m
    return (
      'De ' +
      n +
      ' até ' +
      h +
      ' a distância é ' +
      d +
      '. ' +
      (d % m
        ? 'Pulando de ' +
          m +
          ' em ' +
          m +
          ', você anda ' +
          low +
          ' ou ' +
          (low + m) +
          ', e nunca ' +
          d +
          ': não dá para chegar.'
        : d +
          ' ÷ ' +
          m +
          ' = ' +
          d / m +
          ': dá para chegar em ' +
          plural(d / m, 'pulo', 'pulos') +
          '.')
    )
  }
  if (i === 23) {
    const { divisor: a, modulus: b, remainderA: u, remainderB: w } = S,
      x = range(a * b).find((n) => n % a === u && n % b === w)
    return x != null
      ? x +
          ' ÷ ' +
          a +
          ' deixa resto ' +
          u +
          ', e ' +
          x +
          ' ÷ ' +
          b +
          ' deixa resto ' +
          w +
          '. Na lista ' +
          range(3)
            .map((k) => u + a * k)
            .join(', ') +
          '…, ele é o primeiro que deixa os dois restos.'
      : 'Na lista, os restos se repetem, e nenhum número deixa os dois ao mesmo tempo.'
  }
  if (i === 25 || i === 30) {
    const list = codes(),
      parts = range(S.count).flatMap((k) => {
        const n = list.filter((x) => +x[0] === k).length
        return n ? ['com o ' + k + ', há ' + n] : []
      })
    return (
      'Conte pelo primeiro algarismo: ' + parts.join('; ') + '. Ao todo são ' + list.length + '.'
    )
  }
  if (i === 32) {
    const x = number(ans),
      y = x * x + (D.transfer ? -x : x) + 41,
      d = factor(y)
    return (
      'Com n = ' +
      x +
      ', a conta dá ' +
      fmt(y) +
      ' = ' +
      d +
      ' × ' +
      y / d +
      '. Esse número não é primo. Um caso só já mostra que a frase “sempre dá primo” é falsa.'
    )
  }
  if (i === 33) {
    const x = number(ans)
    return (
      x +
      ' × ' +
      x +
      ' = ' +
      x +
      ', que é igual a ' +
      x +
      ', e não maior. Um caso só já mostra que a frase é falsa.'
    )
  }
  if (i === 34) {
    const { p, q, r } = S
    return (!p || q) && (!q || r)
      ? 'P → Q e Q → R são V. A última seta, P → R, também é V. A frase toda é V.'
      : 'Uma das duas primeiras setas é F, então o “e” fica F. Uma seta que sai de F é sempre V. A frase toda é V.'
  }
  if (i === 36) {
    const v = !S.p || S.q ? 'V' : 'F'
    return (
      'P → Q é ' +
      v +
      ', e não Q → não P também é ' +
      v +
      '. Os dois valores são iguais, e a frase é verdadeira. Teste as outras linhas: dá igual em todas.'
    )
  }
  if (i === 46) {
    const [a, b] = ['A', 'B'].map((k) => {
      const t = S['offer' + k],
        packs = Math.ceil(S.needed / (t.amount * (1 - t.lossPercent / 100)))
      return { packs, total: (packs * t.priceCents + t.freightCents) / 100 }
    })
    return (
      'Oferta A: ' +
      plural(a.packs, 'pacote', 'pacotes') +
      ' e R$ ' +
      fmt(a.total) +
      ' com o frete. Oferta B: ' +
      plural(b.packs, 'pacote', 'pacotes') +
      ' e R$ ' +
      fmt(b.total) +
      '. ' +
      (a.total === b.total
        ? 'As duas custam o mesmo.'
        : 'A oferta ' +
          (a.total < b.total ? 'A' : 'B') +
          ' sai R$ ' +
          fmt(Math.abs(a.total - b.total)) +
          ' mais barata.')
    )
  }
  if (i === 47) {
    const r = sectionRadius()
    return (
      'O raio do corte é ' +
      fmt(r) +
      ' cm. ' +
      fmt(r) +
      ' × ' +
      fmt(r) +
      ' = ' +
      fmt(r * r) +
      ': a área é ' +
      fmt(r * r) +
      'π cm².'
    )
  }
  return ''
}
function movePair(k) {
  if (S.selected[0] === k) return edit({ selected: [] })
  if (!S.selected.length) return edit({ selected: [k] })
  if (S.actions.length >= 50)
    return msg('Volte uma jogada ou reinicie para testar outra estratégia.')
  edit({ actions: [...S.actions, { first: S.selected[0], second: k }], selected: [] })
}
function process(i, v) {
  let a =
      i === 39
        ? v
          ? [2, 2, 5]
          : [2, 3, 4]
        : i === 40
          ? [1, 1, v, 0, 0, 0]
          : i === 38 || i === 42
            ? [-1, -1, v ? -1 : 1, 1, 1]
            : [1 + v, 2 + v, 3 + v, 4 + v],
    fmtVal = (x, k) =>
      i === 39
        ? ['Vermelho', 'Verde', 'Azul'][k] + ' · ' + x
        : i === 40
          ? x
            ? '↑'
            : '↓'
          : i === 38
            ? x > 0
              ? 'Branca'
              : 'Preta'
            : i === 42
              ? x > 0
                ? '+'
                : '−'
              : x
  const before = a.map(fmtVal).join(' · ')
  for (const { first: f, second: s } of S.actions) {
    const x = a[f],
      y = a[s]
    a =
      i === 39
        ? a.map((z, k) => z + (f === k || s === k ? -1 : 2))
        : i === 40
          ? a.map((z, k) => (f === k || s === k ? 1 - z : z))
          : [
              ...a.filter((z, k) => k !== f && k !== s),
              i === 43 ? x + y : i === 41 ? Math.abs(x - y) : x * y,
            ]
  }
  const status =
    i === 39
      ? 'Diferenças · ' + Math.abs(a[0] - a[1]) + ' e ' + Math.abs(a[1] - a[2])
      : i === 40
        ? 'Para cima · ' + sum(a)
        : i === 42 || i === 38
          ? (i === 42 ? 'Sinais de −' : 'Pretas') + ' · ' + a.filter((x) => x < 0).length
          : 'Soma · ' + (D.transfer && i === 43 && !win ? '?' : sum(a))

  return panel(
    'Toque em dois itens por jogada',
    note('Início · ' + before) +
      series(a, (x, k) =>
        btn(
          fmtVal(x, k),
          'movePair(' + k + ')',
          S.selected.includes(k),
          ((i === 39 && !x) || a.length < 2 ? 'disabled ' : '') +
            'aria-label="Item ' +
            (k + 1) +
            ' · ' +
            fmtVal(x, k) +
            '"',
        ),
      ) +
      big(status),
    flex(
      btn(
        'Desfazer',
        'edit({actions:S.actions.slice(0,-1),selected:[]})',
        false,
        !S.actions.length && !S.selected.length ? 'disabled' : '',
      ) + readout('Jogadas', S.actions.length),
    ),
  )
}
function labs(i) {
  const v = D.transfer ? 1 : 0
  if (i === 17) {
    const { pieceRow: y, pieceColumn: x, pieceTurn: t } = S

    return panel(
      'Toque no tabuleiro para mover o L',
      matrix(
        6,
        36,
        (k) => {
          const u = k % 6,
            w = Math.floor(k / 6),
            on =
              u >= x && w >= y && u < x + 2 && w < y + 2 && u - x + 2 * (w - y) !== [3, 1, 0, 2][t],
            a = (u + w) % 2
          return cell(
            on ? '●' : '·',
            'edit({pieceRow:' + Math.min(w, 4) + ',pieceColumn:' + Math.min(u, 4) + '})',
            false,
            a ? 'shade' : '',
            (a ? 'Escura' : 'Clara') + (on ? ' coberta' : '') + ' ' + (w + 1) + ', ' + (u + 1),
          )
        },
        44,
      ),
      btn('Girar 90°', change('pieceTurn', (t + 1) % 4)),
    )
  }
  if (i === 18) return rectangles(S.sideA, S.sideB, S.scale)
  if (i === 19 || i === 20) {
    const { a, b, c, d, probe: x } = S,
      y = a * x + b,
      z = c * x + d

    return panel(
      'Preço com ' + plural(x, 'viagem', 'viagens'),
      duo(
        'A · R$ ' + b + ' + ' + a + ' por viagem',
        'R$ ' + y,
        'B · R$ ' + d + (c ? ' + ' + c + ' por viagem' : ' fixos'),
        'R$ ' + z,
      ) +
        (i === 19
          ? bar(y, Math.max(y, z), 'A', blue) + bar(z, Math.max(y, z), 'B', teal)
          : matrix(
              4,
              4,
              (k) =>
                cell(
                  plural(Math.min(x, 27) + k, 'viagem', 'viagens') +
                    '<br>' +
                    ((Math.min(x, 27) + k) * a + b) +
                    ' e ' +
                    ((Math.min(x, 27) + k) * c + d),
                  change('probe', Math.min(x, 27) + k),
                  Math.min(x, 27) + k === x,
                ),
              '96',
            )),
      step('probe', 'Viagens', x, 0, 30),
    )
  }
  if (i === 21) {
    const { n, modulus: m, exponent: e } = S

    let z = 1,
      seq = range(e).map((k) => {
        z = (z * n) % m
        return z
      })
    return panel(
      'Restos na divisão por ' + m,
      matrix(
        4,
        e,
        (k) =>
          cell(
            n +
              '<sup>' +
              (k + 1) +
              '</sup><br>' +
              (win || (S.exp?.includes(k) && k < e - 1) ? seq[k] : '?'),
            "mark('exp'," + k + ')',
            S.exp?.includes(k),
          ),
        85,
      ) + note('Toque para ver cada resto. O último é com você.'),
      flex(
        num('n', 'Número', n, 1, 240) +
          num('exponent', 'Expoente', e, 1, 12) +
          num('modulus', 'Dividir por', m, 2, 12),
      ),
    )
  }
  if (i === 22 || i === 24 || i === 37) {
    const n = i === 37 ? 2 + 2 * v : S.n,
      m = i === 37 ? 2 : S.step,
      h = i === 37 ? n + 5 : S.other,
      t = S.jump || 0

    return panel(
      'Do ' + n + ' até o ' + h,
      big('Você está no ' + fmt(n + t * m).replace('-', '−')) +
        (i === 24 ? duo(n + ' ÷ ' + m + ', sobra', n % m, h + ' ÷ ' + m + ', sobra', h % m) : '') +
        series(range(5), (_, j) =>
          btn(fmt(n + (t + j - 2) * m).replace('-', '−'), change('jump', t + j - 2), j === 2),
        ) +
        (D.prova ? '' : note('Dá para pular para os dois lados.')),
      flex(btn('− ' + m, change('jump', t - 1)) + btn('+ ' + m, change('jump', t + 1))) +
        (i === 37
          ? ''
          : flex(num('step', 'Pulo', m, 1, 12) + num('other', 'Chegar ao', h, 1, 120))),
    )
  }
  if (i === 23) {
    const { n, divisor: a, modulus: b, remainderA: u, remainderB: w } = S

    return panel(
      'Procure os dois restos ao mesmo tempo',
      duo(
        'Por ' + a + ', deve sobrar ' + u,
        n + ' sobra ' + (n % a),
        'Por ' + b + ', deve sobrar ' + w,
        n + ' sobra ' + (n % b),
      ) + matrix(5, 10, (k) => cell(u + a * k, change('n', u + a * k), n === u + a * k)),
      num('n', 'Teste', n, 0, 240),
    )
  }
  if (i === 25 || i === 30) {
    const { count: c, width: w, required: r } = S,
      list = codes()
    const first = S.first ?? 1
    return panel(
      w + ' algarismos · use de 0 a ' + (c - 1),
      series(['Pode repetir', 'Começa com ímpar', 'Termina em par'], (s, j) => {
        const k = ['repeat', 'firstOdd', 'lastEven'][j]
        return btn(s, change(k, !S[k]), S[k])
      }) +
        note('Veja por primeiro algarismo') +
        toggleRow('first', range(c), first) +
        big(list.filter((x) => +x[0] === first).join('  ·  ') || 'Nenhum começa assim'),
      note('Precisa ter o algarismo') +
        series(['Qualquer', ...range(c)], (x, k) => btn(x, change('required', k - 1), k - 1 === r)),
    )
  }
  if (i === 26 || (i === 1 && D.j === 9)) {
    const a = S.multiplesA || 3,
      b = S.multiplesB || 5,
      n = S.size || 30

    return panel(
      'Marque os múltiplos de ' + a + ' ou ' + b,
      matrix(n > 20 ? 6 : 4, n, (j) =>
        cell(
          j + 1,
          "mark('union'," + j + ')',
          S.union?.includes(j),
          S.light && (j + 1) % a === 0 && (j + 1) % b === 0 ? 'lit' : '',
        ),
      ),
      flex(
        btn('Nas duas listas', change('light', !S.light), S.light) +
          readout('Marcados', S.union?.length || 0),
      ),
    )
  }
  if (i === 27 || i === 28) return seats(S.count, i === 28)
  if (i === 29) {
    return panel(
      'D · direita   /   C · cima',
      matrix(
        4,
        16,
        (k) => {
          const bits = k.toString(2).padStart(4, '0'),
            p = {
              id: bits.replaceAll('0', 'A').replaceAll('1', 'B'),
              label: bits.replaceAll('0', 'D').replaceAll('1', 'C'),
            }
          return cell(p.label, "mark('selected','" + p.id + "')", S.selected.includes(p.id))
        },
        84,
      ),
      readout('Caminhos marcados', S.selected.length),
    )
  }
  if (i === 31) return drawers(S.boxes, S.positions.length)
  if (i === 32 || i === 33) return trial(i === 33, v)
  if (i === 34 || i === 36) return truthLab(i)
  if (i === 35) {
    const x = S.example
    return panel(
      'Marque dois números e some',
      choices([x, x + 1, 2 * x + 1, 2 * x + 2, 3 * x + 2]) +
        big(
          'Soma marcada · ' +
            sum((S.marks || []).map((k) => [x, x + 1, 2 * x + 1, 2 * x + 2, 3 * x + 2][k])),
        ),
      step('example', 'Menor número', x, 1, 12),
    )
  }
  if (i >= 38 && i <= 43) return process(i, v)
  if (i === 44 || i === 48) {
    const x = S.test ?? 2 + v,
      a = i === 48 ? [x, x + 1, x + 2] : v ? [2 * x + 1, 2 * x + 1] : [x, x + 1]

    return panel(
      i === 48
        ? 'Três números seguidos'
        : v
          ? 'Ímpar vezes ele mesmo'
          : 'Um número vezes o próximo',
      big(a.join(' × ') + ' = ' + a.reduce((s, y) => s * y, 1)) +
        (i === 48 ? big(a.join(' + ') + ' = ' + sum(a)) : '') +
        note('Mude o n. O que continua igual?'),
      step('test', 'n', x, -12, 20),
    )
  }
  if (i === 45) {
    return panel(
      'Marque o que cada aluno resolveu',
      matrix(
        3,
        9,
        (k) =>
          cell(
            ['Debinha', 'Dedé', 'Júlio'][Math.floor(k / 3)] + ' ' + ((k % 3) + 1),
            "mark('sol'," + k + ')',
            S.sol?.includes(k),
          ),
        110,
      ),
      note('São três alunos e três problemas: 1, 2 e 3.'),
    )
  }
  if (i === 46) {
    return panel(
      'Você precisa de ' + fmt(S.needed) + ' g de fruta limpa',
      '<div class="eqpair">' +
        ['A', 'B']
          .map((k, j) => {
            const t = S['offer' + k],
              p = S['packs' + k],
              g = p * t.amount * (1 - t.lossPercent / 100)
            return (
              '<div><b>' +
              k +
              ' · ' +
              t.amount +
              ' g por pacote</b><small>R$ ' +
              t.priceCents / 100 +
              ' por pacote<br>Frete R$ ' +
              t.freightCents / 100 +
              ' · perda ' +
              t.lossPercent +
              '%</small>' +
              num('packs' + k, 'Pacotes ' + k, p, 1, 10) +
              readout('Limpa', fmt(g) + ' g') +
              note(
                g < S.needed
                  ? 'Faltam ' + fmt(S.needed - g) + ' g'
                  : g - S.needed >= g / p
                    ? 'Dá para tirar um pacote'
                    : 'Já é suficiente',
              ) +
              readout('Total', 'R$ ' + (p * t.priceCents + t.freightCents) / 100) +
              '</div>'
            )
          })
          .join('') +
        '</div>',
      note('Compare o menor pedido que chega lá em cada oferta.'),
    )
  }
  if (i === 47) {
    const c = S.cut / 100,
      y = 24 + 135 * c,
      r = 75 * (v ? c : 1)

    return panel(
      (v ? 'Cone' : 'Cilindro') + ' · raio 3 cm · altura 6 cm',
      svg(
        poly((v ? '200,24' : '125,24 275,24') + ' 275,159 125,159', blue) +
          '<ellipse cx="200" cy="159" rx="75" ry="16" fill="none" stroke="' +
          blue +
          '" stroke-width="2"/><ellipse cx="200" cy="' +
          y +
          '" rx="' +
          r +
          '" ry="' +
          r * 0.21 +
          '" fill="' +
          gold +
          '" stroke="#7e4e00"/>' +
          line(200, y, 200 + r, y) +
          txt(331, y + 5, 'raio ' + (win || !v ? fmt(sectionRadius()) + ' cm' : '?')),
      ),
      step('cut', 'Altura do corte, em %', S.cut, 10, 90, 10) +
        note(
          v && S.cut !== 50
            ? 'A pergunta é com o corte na metade: ponha 50.'
            : 'O corte é paralelo à base.',
        ),
    )
  }
}
function revisedTool() {
  const { i, j, kind } = D
  if (kind === 'ordering') return tool()
  if (D.vis) return scenes[D.vis.t](D.vis)
  if (i === 137) return workshop(j)
  if (D.lab || i === 48 || (i === 1 && j === 9)) return labs(i) + (D.prova ? proofCards() : '')
  return advanced(i, j, nums())
}
function seats(n, circular = false) {
  const s = S.seats || range(n),
    a = S.from,
    people = D.i === 0,
    names = ['Debinha', 'Dedé', 'Helena', 'Júlio'],
    adjacent = Math.abs(s.indexOf(0) - s.indexOf(1)) === 1
  return panel(
    circular
      ? 'Mesa redonda · o A fica parado'
      : 'Fila · ' + (people ? 'Debinha e Dedé' : 'A e B') + ' ficam juntos',
    svg(
      (circular ? circle(200, 95, 63, teal) : line(32, 135, 368, 135, blue)) +
        s
          .map((t, k) => {
            const x = circular
                ? 200 + 88 * Math.sin((2 * Math.PI * k) / n)
                : 200 + (k - (n - 1) / 2) * (people ? 88 : 55),
              y = circular ? 95 - 73 * Math.cos((2 * Math.PI * k) / n) : 94
            return (
              point(x, y, 19, a === k ? gold : t <= 1 ? teal : blue) +
              (people
                ? txt(x, y - 30, names[t])
                : '<text style="fill:white" x="' +
                  x +
                  '" y="' +
                  (y + 5) +
                  '" text-anchor="middle">' +
                  letters[t] +
                  '</text>')
            )
          })
          .join(''),
    ) +
      series(s, (t, k) =>
        btn(
          people ? names[t] : letters[t],
          'switchSeat(' + k + ')',
          a === k,
          circular && !k ? 'disabled' : '',
        ),
      ),
    note('Toque em dois nomes para trocar de lugar.') +
      flex(
        btn(
          'Guardar ordem',
          "mark('rows','" + s.join('') + "')",
          false,
          (!circular && !adjacent) || S.rows?.includes(s.join('')) ? 'disabled' : '',
        ) + readout('Ordens', S.rows?.length || 0),
      ),
  )
}
function switchSeat(k) {
  const n = S.count || (D.i === 1 || D.j === 7 ? 6 : 4),
    a = S.from,
    s = (S.seats || range(n)).slice()
  if (a == null) return edit({ from: k })
  ;[s[k], s[a]] = [s[a], s[k]]
  edit({ seats: s, from: null })
}
function drawers(n, t, free = false, names = letters) {
  const total = free ? (S.total ?? t) : t,
    pos = S.positions || range(total).map(() => 0)

  const a = range(n).map((k) => pos.filter((x) => x === k).length)
  return panel(
    'Ponha ' + total + ' fichas em ' + n + ' caixas',
    series(a, (x, k) => btn(names[k] + ' · ' + x, change('dest', k), (S.dest ?? 1) === k)) +
      matrix(
        Math.min(6, total),
        total,
        (k) =>
          cell(
            names[pos[k]][0],
            'edit({positions:(' +
              JSON.stringify(pos) +
              ').map((v,j)=>j===' +
              k +
              '?' +
              (S.dest ?? 1) +
              ':v)})',
            pos[k] === (S.dest ?? 1),
          ),
        45,
      ) +
      note('Escolha a caixa e toque nas fichas.'),
    flex(
      btn('Espalhar por igual', 'edit({positions:range(' + total + ').map(k=>k%' + n + ')})') +
        (free
          ? btn(
              '− 1',
              'edit({positions:null,total:' + (total - 1) + '})',
              false,
              total === 1 ? 'disabled' : '',
            ) +
            btn(
              '+ 1',
              'edit({positions:null,total:' + (total + 1) + '})',
              false,
              total >= 30 ? 'disabled' : '',
            )
          : ''),
    ) + readout('Caixa mais cheia', D.lab && !win ? '?' : Math.max(...a)),
  )
}
function trial(simple = false, v = false) {
  const small = D.i === 13,
    add = small ? 17 : 41,
    x = S.value ?? 2,
    y = simple ? x * x : x * x + (v ? -x : x) + add,
    d = factor(y),
    sign = v ? ' − ' : ' + '
  return panel(
    simple ? 'Compare n² e n' : 'n²' + sign + 'n + ' + add,
    big(
      simple
        ? x + '² = ' + y + (y === x ? ', igual a ' : ', maior que ') + x
        : x + '²' + sign + x + ' + ' + add + ' = ' + fmt(y),
    ) +
      (simple
        ? ''
        : flex(btn('Fatorar', change('fact', !S.fact), S.fact)) +
          (S.fact ? big(d ? fmt(y) + ' = ' + d + ' × ' + y / d : fmt(y) + ' é primo') : '')),
    step('value', 'n', x, small ? 1 : 0, 50) +
      series(simple ? [2, 4, 6, 8] : small ? [3, 6, 9, 12] : [5, 15, 25, 35], (t) =>
        btn(t, change('value', t), x === t),
      ),
  )
}
function arrange(word, size = word.length, title = 'Monte uma ordem', rep = false) {
  let code = S.code || '',
    pool = S.pool || [],
    used = Array.from(word),
    valid = code.length === size && !pool.includes(code)
  for (const x of code) if (!rep) used.splice(used.indexOf(x), 1)
  if (
    (((D.i >= 95 && D.i <= 98) || (D.i === 0 && D.j === 5)) && code.startsWith('0')) ||
    (D.i === 0 && D.j === 3 && !/^[AO]/.test(code))
  )
    valid = false

  return panel(
    title,
    svg(
      group(size, (k) => {
        const w = Math.min(61, 360 / size),
          x = 200 + (k - size / 2) * w
        return (
          box(
            x,
            20,
            w - 6,
            112,
            code[k]
              ? [blue, teal, '#7749c1', '#c13d69', '#ac4d0a', '#275ba5'][word.indexOf(code[k]) % 6]
              : '#e6e5f3',
          ) +
          (code[k]
            ? line(x + 9, 36, x + w - 15, 36, '#fff9', 3) +
              line(x + 9, 112, x + w - 15, 112, '#fff9', 3)
            : '') +
          '<text x="' +
          (x + w / 2 - 3) +
          '" y="83" text-anchor="middle" style="font-size:24px;fill:' +
          (code[k] ? 'white' : '#586082') +
          '">' +
          (code[k] || '·') +
          '</text>' +
          txt(x + w / 2 - 3, 157, k + 1 + 'º')
        )
      }),
    ) +
      series([...new Set(word)], (x) =>
        btn(
          x,
          "edit({code:'" + code + x + "'})",
          false,
          code.length === size || !used.includes(x) ? 'disabled' : '',
        ),
      ),
    flex(
      btn('Desfazer', "edit({code:'" + code.slice(0, -1) + "'})", false, !code ? 'disabled' : '') +
        btn(
          'Guardar',
          "edit({pool:[...(S.pool||[]),'" + code + "'],code:''})",
          false,
          !valid ? 'disabled' : '',
        ),
    ) +
      note(
        code.length === size && !valid
          ? pool.includes(code)
            ? 'Você já guardou esta.'
            : D.i === 0 && D.j === 3
              ? 'Aqui a primeira letra é uma vogal.'
              : 'O 0 não pode ir na frente.'
          : pool.length
            ? 'Guardadas: ' + pool.length + '. ' + pool.slice(-4).join(' · ')
            : 'Toque para preencher os lugares.',
      ),
  )
}
function walk(w, h, checkpoint = false) {
  let route = S.route || '',
    x = 0,
    y = 0,
    p = '',
    hit = false
  const X = (x) => 62 + (x * 276) / w,
    Y = (y) => 160 - (y * 128) / h
  for (const t of route) {
    const a = x,
      b = y
    if (t === 'D') x++
    else y++
    p += line(X(a), Y(b), X(x), Y(y), teal, 6)
    if (x === w - 1 && y === 1) hit = true
  }
  const pool = S.routes || [],
    n = pool.filter((r) => r.endsWith('✓')).length
  return panel(
    'Monte caminhos sem repetir',
    svg(
      group(w + 1, (k) => line(X(k), Y(0), X(k), Y(h), '#b1b6d1')) +
        group(h + 1, (k) => line(X(0), Y(k), X(w), Y(k), '#b1b6d1')) +
        p +
        (checkpoint
          ? point(X(w - 1), Y(1), 9, gold) + txt(X(w - 1) - 30, Y(1) - 10, w - 1 + ', 1')
          : '') +
        point(X(x), Y(y), 8, blue) +
        txt(33, 165, checkpoint ? '0, 0' : 'A') +
        txt(366, 36, checkpoint ? w + ', ' + h : 'B'),
    ) + big(route || 'D →   C ↑'),
    flex(
      btn('Direita', "edit({route:'" + route + "D'})", false, x === w ? 'disabled' : '') +
        btn('Cima', "edit({route:'" + route + "C'})", false, y === h ? 'disabled' : '') +
        btn(
          'Voltar um passo',
          "edit({route:'" + route.slice(0, -1) + "'})",
          false,
          !route ? 'disabled' : '',
        ) +
        btn(
          'Guardar',
          "edit({routes:[...new Set([...(S.routes||[]),'" +
            route +
            (hit ? '✓' : '') +
            "'])],route:''})",
          false,
          x < w || y < h ? 'disabled' : '',
        ),
    ) +
      (checkpoint
        ? duo('Passam pelo ponto', n, 'Não passam', pool.length - n)
        : readout('Caminhos', pool.length)),
  )
}
function count(i, j, n) {
  if (i === 0) {
    if (j === 0) return shelf()
    if (j === 4) return seats(4)
    if (j === 9) return codesPair(5)
    return arrange(
      ['ABCDE', 'ABCDE', 'LIVRO', 'BOLA', '', '01234', 'ARARA'][j],
      [5, 3, 5, 4, 4, 3, 5][j],
      [
        'Ordene os livros na prateleira',
        'Escolha o pódio',
        'Troque a ordem das letras',
        'Comece com uma vogal',
        '',
        'Não comece com zero',
        'Troque a ordem das letras',
      ][j],
    )
  }
  if (j === 0) return walk(3, 2)
  if (j === 2) return arrange('13579', 4, 'Só ímpares · pode repetir', true)
  if (j === 3) return seats(6, true)
  if (j === 7) return drawers(2, 3, false, ['Azul', 'Verde'])
  if (j === 6) return cuts(72, 72)
  if (j === 5)
    return panel(
      'Escolha duas bolas',
      matrix(5, 20, (k) =>
        cell(
          k + 1,
          'edit({balls:S.balls?.includes(' +
            k +
            ')?S.balls.filter(x=>x!==' +
            k +
            '):[...(S.balls||[]).slice(-1),' +
            k +
            ']})',
          S.balls?.includes(k),
        ),
      ),
      readout('Soma', sum((S.balls || []).map((x) => x + 1))) + note('A soma deu par ou ímpar?'),
    )
  if (j === 4) {
    const x = S.first || 3
    return panel(
      'Marque os números que servem',
      matrix(5, 10, (k) =>
        cell(x * 10 + k, "mark('pairs'," + (x * 10 + k) + ')', S.pairs?.includes(x * 10 + k)),
      ),
      step('first', 'Dezena', x, 1, 9) + readout('Números marcados', S.pairs?.length || 0),
    )
  }
  const start = ((S.block ?? 1) - 1) * 20

  return panel(
    'Risque os múltiplos de 2 e os de 5',
    matrix(5, 20, (k) =>
      cell(
        start + k + 1,
        "mark('lit'," + (start + k) + ')',
        S.lit?.includes(start + k),
        S.auto && ((k + 1) % 2 === 0 || (k + 1) % 5 === 0) ? 'lit' : '',
      ),
    ),
    step('block', 'Página', S.block ?? 1, 1, 50) +
      btn('Pintar os múltiplos', change('auto', !S.auto), S.auto),
  )
}
function codesPair(n) {
  // Quando a pergunta é de duplas, o quadro já abre nelas.
  const mode = S.mode ?? ([114, 115].includes(D.i) ? 1 : 0),
    names = D.i === 112 ? ['Capitão e vice', 'Dupla'] : ['Códigos', 'Duplas'],
    count = (m) => (S['pairs' + m]?.length ? ' · ' + S['pairs' + m].length : '')
  return panel(
    // com 8 linhas, os botões vão para o alto, já com a contagem, e nada fica cortado na tela menor
    n > 7
      ? toggleRow(
          'mode',
          names.map((x, m) => x + count(m)),
          mode,
        )
      : 'Toque nas escolhas diferentes' + count(mode),
    matrix(
      n,
      n * n,
      (k) => {
        const x = k % n,
          y = Math.floor(k / n),
          t = mode ? Math.min(x, y) * n + Math.max(x, y) : k
        return x === y
          ? '<span></span>'
          : cell(
              letters[y] + letters[x],
              "mark('pairs" + mode + "'," + t + ')',
              S['pairs' + mode]?.includes(t),
            )
      },
      49,
    ),
    n > 7 ? '' : toggleRow('mode', names, mode),
  )
}

function advanced(i, j, n) {
  if (i === 5 && j === 3) return jumps()
  if (i === 3 && j === 7) return train()
  if (i === 5 && j === 6) return game21()
  if (i === 0 && j === 7) return couples()
  if (i === 14 && j === 3) return mapScale()
  if (i === 14 && j === 5) return fuel()
  if (i === 119) return percentage()
  if (i === 103) return queue()
  if (i === 132) return dates()
  if (i === 13 && j === 6) return primes()
  if (i >= 108 && i <= 111) return cycle(n[0])
  if (i >= 127 && i <= 130) return division(i, n[0])
  if (i === 14 && j === 9) return scaleModel()
  if (i === 6) return outfits(j, n)
  if (i >= 123 && i <= 126) return clubs(i, n)
  if (i === 15 && j === 6) return lamp()
  if (i === 12 || (i === 15 && (j === 2 || j === 4)) || (i === 16 && (j === 4 || j === 9)))
    return shapePair(i, j)
  if (i === 68 || i === 90) return radiusModel(i)
  if (i === 91 || (i === 3 && j === 9)) return intersection(n)
  if (i === 2 && j === 2) return coordinate(i, j)

  if (i <= 1) return count(i, j, n)
  if (i === 2 || i === 7 || i === 69) return coordinate(i, j)
  if (i >= 95 && i <= 98)
    return arrange(
      n.slice(0, 3).join(''),
      3,
      'Três algarismos · sem 0 na frente' + (i === 98 ? ' · pode repetir' : ''),
      i === 98,
    )
  if (i >= 112 && i <= 115) return codesPair(n[0])
  if (i >= 116 && i <= 118) return walk(n[2], 2, true)
  if (i >= 54 && i <= 57) return drawers(n[1], (n[0] - 1) * n[1] - (i === 56 ? 0 : 3), true)
  if (i >= 49 && i <= 52) return cuts(n[0], n[1])
  if (i === 4 || i === 5 || i === 9 || i === 13 || i === 53 || i === 84 || i === 85 || i === 93)
    return logic(i, j, n)
  if ((i >= 58 && i <= 65) || (i >= 71 && i <= 78)) return quadratic(i, n)
  if (
    i === 15 ||
    i === 16 ||
    i === 12 ||
    (i >= 66 && i <= 70) ||
    i === 90 ||
    i === 94 ||
    (i >= 120 && i <= 122) ||
    i === 133
  )
    return geometry(i, j, n)
  if ((i >= 79 && i <= 83) || (i >= 86 && i <= 89)) return stats(i, j, n)
  return algebra(i, j, n)
}
function cuts(a, b) {
  const t = S.cut ?? 4

  return panel(
    a === b ? 'Que tamanhos dividem 72 sem sobra?' : 'Corte igual nas duas tiras',
    svg(
      (a === b ? [a] : [a, b])
        .map((v, k) => {
          const y = k * 80 + 42,
            d = 346 / b
          return (
            txt(200, y - 12, v + (a === b ? '' : ' cm') + ' · sobra ' + (v % t)) +
            box(26, y, v * d, 36, gold) +
            group(Math.floor(v / t), (j) => box(26 + j * t * d, y, t * d - 1, 36, k ? teal : blue))
          )
        })
        .join(''),
    ),
    step('cut', 'Tamanho', t, 1, b) +
      flex(
        btn(
          'Guardar tamanho',
          "mark('div'," + t + ')',
          S.div?.includes(t),
          a % t || b % t ? 'disabled' : '',
        ) + readout('Guardados', S.div?.join(', ') || '—'),
      ),
  )
}
function quadratic(i, n) {
  if (i <= 61) {
    const a = n[0],
      x = S.x ?? 1

    return panel(
      'Procure dos dois lados do zero',
      svg(
        line(24, 99, 376, 99, blue) +
          group(
            17,
            (k) =>
              line(40 + 20 * k, 93, 40 + 20 * k, 105, blue, 2) +
              (k % 2 ? '' : txt(40 + 20 * k, 125, k - 8)),
          ) +
          point(200 + 20 * x, 99, 8, pink) +
          txt(200, 50, '(' + fmt(x).replace('-', '−') + ')² = ' + x * x + '   ·   queremos ' + a),
      ),
      step('x', 'x', x, -8, 8) + btn('Trocar sinal', change('x', -x)),
    )
  }
  if (i <= 65) {
    const [a, b] = n,
      x = Math.sqrt(a),
      y = Math.sqrt(b),
      d = 145 / (x + y)

    return panel(
      'Compare as áreas',
      svg(
        box(125, 21, d * x, d * x, blue) +
          box(125 + d * x, 21 + d * x, d * y, d * y, teal) +
          (S.show
            ? box(125 + d * x, 21, d * y, d * x, gold) + box(125, 21 + d * x, d * x, d * y, gold)
            : '') +
          txt(100, 28 + (d * x) / 2, x) +
          txt(300, 26 + d * x + (d * y) / 2, y),
      ),
      btn('Completar o quadrado', change('show', !S.show), S.show) +
        duo(
          'Os dois quadrados juntos',
          win ? a + b : '?',
          'Quadrado de lado ' + (x + y),
          win ? (x + y) ** 2 : '?',
        ),
    )
  }
  const min = i <= 74,
    a = n[0],
    b = n[1],
    X = S.x ?? 0,
    f = (x) => (min ? (x - a) ** 2 + b : x * x - a * x + b),
    px = (x) => 50 + 30 * (x + 1),
    py = (y) => 142 - (y * 126) / Math.max(16, f(0), f(10))

  const art =
    group(11, (k) => line(px(k), 14, px(k), py(0), '#d8dee9', 1) + txt(px(k), 184, k)) +
    line(34, py(0), 390, py(0), blue, 2) +
    line(px(0), 5, px(0), 170, blue, 2) +
    '<polyline stroke="' +
    teal +
    '" stroke-width="3" fill="none" points="' +
    range(121)
      .map((t) => px(t / 10 - 1) + ',' + py(f(t / 10 - 1)))
      .join(' ') +
    '"/>' +
    point(px(X), py(f(X)), 7, pink)
  const r = S.root ?? 1
  return panel(
    min ? 'Procure o ponto mais baixo' : 'Procure onde dá 0',
    svg(art) + big('Com x = ' + fmt(X).replace('-', '−') + ', dá ' + fmt(f(X)).replace('-', '−')),
    step('x', 'x', X, 0, 10, 0.5) +
      (min
        ? ''
        : flex(
            num('root', 'Outro número', r, -20, 20) +
              readout('Soma', fmt(r + X)) +
              readout('Multiplicação', fmt(r * X)),
          )),
  )
}
function stats(i, j, n) {
  if (i <= 82) {
    const t = n[0],
      list = combos(t, 3),
      p = S.prefix || 0

    return panel(
      'A e B não podem ficar juntos',
      toggleRow(
        'prefix',
        range(t - 2).map((k) => letters[k] + '…'),
        p,
      ) +
        matrix(
          innerWidth >= 790 ? 6 : 4,
          list.filter((x) => x.startsWith(letters[p])).length,
          (k) => {
            const x = list.filter((s) => s.startsWith(letters[p]))[k]
            return cell(x, "mark('ex','" + x + "')", S.ex?.includes(x))
          },
          75,
        ),
      readout('Grupos riscados', S.ex?.length || 0) +
        note('Risque os proibidos. Em cima, troque a primeira letra.'),
    )
  }
  if (i === 83) {
    const t = S.target || 7
    return panel(
      'Dois dados · 36 resultados',
      matrix(6, 36, (k) => {
        const a = (k % 6) + 1,
          b = Math.floor(k / 6) + 1
        return cell(
          a + '+' + b,
          "mark('dice'," + k + ')',
          S.dice?.includes(k),
          S.help && a + b === t ? 'lit' : '',
        )
      }),
      step('target', 'Soma', t, 2, 12) +
        flex(
          btn('Mostrar onde dá', change('help', !S.help), S.help) +
            readout('Marcados', (S.dice?.length || 0) + ' / 36'),
        ),
    )
  }
  if (i <= 89) {
    const [a, b, c, d] = n,
      x = S.out ?? d,
      // O valor da pergunta fica com “?” até a criança responder.
      shown = win || x !== d

    return panel(
      'Mude só o maior valor',
      svg(
        [a, b, c, x]
          .map((v, k) => {
            const h = (120 * v) / x
            return (
              box(58 + k * 77, 154 - h, 52, h, k === 3 ? pink : blue) + txt(84 + k * 77, 143 - h, v)
            )
          })
          .join(''),
      ) +
        duo(
          'Média',
          (shown || i !== 89 ? fmt((a + b + c) / 3) : '?') +
            ' → ' +
            (shown ? fmt((a + b + c + x) / 4) : '?'),
          'Mediana',
          b + ' → ' + (shown ? fmt((b + c) / 2) : '?'),
        ),
      flex(num('out', 'Novo valor', x, c, 500) + btn('Voltar para ' + d, change('out', d))),
    )
  }
}
function logic(i, j, n) {
  if (i === 4) {
    if (j === 4)
      return panel(
        'Marque quatro casas por linha',
        matrix(
          8,
          48,
          (k) => cell(S.one?.includes(k) ? 1 : 0, "mark('one'," + k + ')', S.one?.includes(k)),
          45,
        ),
        readout('Total de uns', S.one?.length || 0),
      )
    if ([2, 3, 9].includes(j)) {
      const m = j === 9 ? 5 : 6,
        p = S.pairs || [],
        X = (k) => 200 + 127 * Math.cos((2 * Math.PI * k) / m),
        Y = (k) => 95 + 78 * Math.sin((2 * Math.PI * k) / m)

      return panel(
        'Apertos de mão',
        svg(
          p.map((k) => line(X(+k[0]), Y(+k[0]), X(+k[1]), Y(+k[1]), blue, 2)).join('') +
            group(
              m,
              (k) =>
                point(X(k), Y(k), 15, S.a === k ? gold : teal) +
                '<text x="' +
                X(k) +
                '" y="' +
                (Y(k) + 5) +
                '" text-anchor="middle" style="fill:white">' +
                letters[k] +
                '</text>',
            ),
        ) +
          series(range(m), (k) =>
            btn(
              letters[k] + ' · ' + p.filter((s) => s.includes(k)).length,
              S.a == null || S.a === k
                ? change('a', S.a === k ? null : k)
                : "pairEdge('" + [k, S.a].sort().join('') + "')",
              S.a === k,
            ),
          ),
        readout('Apertos', p.length) + note('Toque em duas pessoas para marcar um aperto de mão.'),
      )
    }
    const [a, b, c] = { 0: [20, 3, 5], 1: [20, 3, 2], 5: [8, 3, 2], 6: [12, 11, 2], 7: [18, 6, 4] }[
      j
    ]
    return compare(
      'Mude x até os dois ficarem iguais',
      a + ' × ' + b,
      a * b,
      'x × ' + c,
      (x) => x * c,
      5,
      100,
    )
  }
  if (i === 5) {
    if (j === 0 || j === 1) {
      const a = S.cnt || (j ? [13, 15, 17] : [10, 15]),
        L = j ? ['Vermelhos', 'Verdes', 'Azuis'] : ['+', '−']
      return panel(
        'Faça uma jogada',
        series(a, (x, k) => readout(L[k], x)) +
          big(
            j
              ? 'Diferenças · ' + Math.abs(a[0] - a[1]) + ' e ' + Math.abs(a[1] - a[2])
              : 'Sinais de − · ' + a[1],
          ),
        series(
          j
            ? [
                [0, 1],
                [0, 2],
                [1, 2],
              ]
            : [
                [0, 0],
                [0, 1],
                [1, 1],
              ],
          ([u, v]) => {
            const b = a.slice()
            b[u]--
            b[v]--
            const disabled = b.some((x) => x < 0)
            b[j ? 3 - u - v : +(u !== v)] += j ? 2 : 1
            return btn(
              L[u] + ' e ' + L[v],
              change('cnt', JSON.stringify(b)),
              false,
              disabled ? 'disabled' : '',
            )
          },
        ),
      )
    }
    if (j === 2) {
      const x = S.d || 2
      return panel(
        'Some os algarismos',
        big('1 + 2 + 3 + 4 + 5 + 6') +
          duo('Dos dois números juntos', 42, 'De 999.999', 54) +
          big('Sobras na divisão por ' + x + ': ' + (42 % x) + ' e ' + (54 % x)),
        step('d', 'Dividir por', x, 2, 12),
      )
    }
    if (j === 4) return board5(true)
    if (j === 7)
      return compare(
        'Cinco amigos e 47 figurinhas',
        'Figurinhas',
        47,
        'Se cada um tiver x',
        (x) => 5 * x,
        8,
        47,
      )
    const t = S.end || 10

    return panel(
      'Some as pontas',
      big('1 + ' + fmt(t) + ' = ' + fmt(1 + t)) +
        big('2 + ' + fmt(t - 1) + ' = ' + fmt(1 + t)) +
        duo(
          'Duplas',
          fmt(Math.floor(t / 2)),
          'Sozinho no meio',
          t % 2 ? fmt((t + 1) / 2) : 'ninguém',
        ),
      flex(num('end', 'Último número', t, 4, 2025) + btn('Usar 2.025', change('end', 2025))),
    )
  }
  if (i === 53) return board5(false)
  if (i === 84) {
    const t = S.mov || 0
    return panel(
      'Uma jogada: + 1 no primeiro e − 1 no segundo',
      duo('Primeiro', 3 + t, 'Segundo', 9 - t) + big('Os dois juntos: ' + (3 + t + 9 - t)),
      step('mov', 'Jogadas', t, 0, 9),
    )
  }
  if (i === 93) return magic()
  if (i === 85)
    return panel(
      'Toque para alternar as listras',
      svg(
        group(4, (k) => {
          const x = 26 + 90 * k
          return (
            poly(x + ',132 ' + (x + 35) + ',48 ' + (x + 70) + ',132', teal) +
            (S.tri?.includes(k)
              ? ''
              : group(4, (j) =>
                  line(x + 29 - 6 * j, 70 + j * 16, x + 41 + 6 * j, 70 + j * 16, blue, 5),
                )) +
            txt(x + 35, 157, letters[k])
          )
        }),
      ),
      series(range(4), (k) => select('tri', k, letters[k])),
    )
  if (i === 9 || j === 9) return statements(i, j)
  if (j === 3) return trial()
  if (j === 1 || j === 7) {
    const x = S.slant ?? 25
    return panel(
      'Incline a figura',
      svg(
        poly(
          120 +
            x +
            ',35 ' +
            (240 + x) +
            ',35 240,' +
            (35 + Math.sqrt(14400 - x * x)) +
            ' 120,' +
            (35 + Math.sqrt(14400 - x * x)),
          blue,
        ),
      ),
      step('slant', 'Inclinar', x, 0, 90, 5) + note('Os quatro lados são iguais. Olhe os ângulos.'),
    )
  }
  if (j === 2)
    return panel(
      'Escolha quatro notas',
      series([6, 8, 9, 7], (t, k) => num('g' + k, letters[k], S['g' + k] ?? t, 0, 10)),
      note('Mude uma nota para 5 e teste as frases de novo.'),
    )
  if (j === 4)
    return panel(
      'Escolha o maior número que quiser',
      big('Mais 1: ' + fmt((S.n ?? 100) + 1).replace('-', '−')),
      num('n', 'Número', S.n ?? 100, -999999, 999999),
    )
  const x = S.val ?? 3
  return panel(
    'Toque em um número',
    matrix(6, 24, (k) => cell(k + 1, change('val', k + 1), x === k + 1)),
    j === 5
      ? duo(x + ' ÷ 3, sobra', x % 3, x + ' ÷ 9, sobra', x % 9)
      : duo(
          'O ' + x + ' é',
          x > 1 && !factor(x) ? 'primo' : 'não primo',
          'Ele também é',
          x % 2 ? 'ímpar' : 'par',
        ),
  )
}
function pairEdge(k) {
  const p = S.pairs || []
  edit({ pairs: p.includes(k) ? p.filter((x) => x !== k) : [...p, k], a: null })
}
function board5(knight) {
  const a = S.path5 || [],
    last = a.at(-1)
  return panel(
    knight ? 'Toque para saltar em L' : 'Cubra duas casas vizinhas por vez',
    matrix(
      5,
      25,
      (k) =>
        cell(
          a.includes(k) ? a.indexOf(k) + 1 : '·',
          'boardMove(' + k + ',' + knight + ')',
          a.includes(k),
          k % 2 ? 'shade' : '',
        ),
      54,
    ),
    flex(
      btn('Desfazer', 'edit({path5:S.path5.slice(0,-1)})', false, !a.length ? 'disabled' : '') +
        readout('Casas', a.length + ' / 25'),
    ),
  )
}
function boardMove(k, knight) {
  const a = S.path5 || [],
    l = a.at(-1),
    dx = Math.abs((k % 5) - (l % 5)),
    dy = Math.abs(Math.floor(k / 5) - Math.floor(l / 5))
  if (a.includes(k)) return msg('Essa casa já foi usada.')
  if (a.length && (knight ? dx * dy !== 2 : a.length % 2 && dx + dy !== 1))
    return msg(
      knight
        ? 'O cavalo anda duas casas para um lado e uma para o outro.'
        : 'Escolha uma casa que compartilhe um lado.',
    )
  edit({ path5: [...a, k] })
}
function compare(title, l, left, r, f, start, max, inc = 1) {
  const x = S.value ?? start,
    a = typeof left === 'function' ? left(x) : left,
    b = f(x),
    m = Math.max(a, b, 1)

  return panel(
    title,
    info(l, fmt(a), m, blue) + info(r, fmt(b), m, teal) + big('x = ' + fmt(x)),
    flex(
      btn('−', change('value', Math.max(0, x - inc)), false, x <= 0 ? 'disabled' : '') +
        num('value', 'Teste x', x, 0, max, inc) +
        btn('+', change('value', Math.min(max, x + inc)), false, x >= max ? 'disabled' : ''),
    ),
  )
}
function algebra(i, j, n) {
  if (i === 3) {
    if (j === 0) {
      const a = S.a ?? 3,
        b = S.b ?? 6
      return panel(
        'Troque os algarismos de lugar',
        big('' + a + b + ' → ' + b + a) + duo('Soma', a + b, 'Aumento', 9 * (b - a)),
        flex(num('a', 'Dezenas', a, 1, 9) + num('b', 'Unidades', b, 0, 9)),
      )
    }
    if (j === 1)
      return compare(
        'x são os litros do tanque cheio',
        'Litros que entraram',
        120,
        'De 3/5 até 4/5 de x',
        (x) => x / 5,
        300,
        2000,
        10,
      )
    if (j === 2)
      return compare(
        'x horas com as duas torneiras',
        'Um tanque cheio',
        1,
        'Encheu: x/6 + x/3',
        (x) => x / 6 + x / 3,
        1,
        6,
        0.25,
      )
    if (j === 3)
      return compare(
        'x é o total de sócios hoje',
        'Mulheres que ficam',
        (x) => (2 * x) / 3 - 10,
        'Metade de quem fica',
        (x) => (x - 10) / 2,
        24,
        300,
        3,
      )
    if (j === 4)
      return compare(
        'Tire de x a terça parte',
        'Precisa sobrar',
        18,
        'Sobra de x',
        (x) => x - x / 3,
        12,
        90,
      )
    if (j === 5) {
      const x = S.x ?? 2,
        k = S.k ?? 3
      return panel(
        'Mude o k e teste mais de um x',
        duo('2x + k', 2 * x + k, '2x + 6', 2 * x + 6),
        flex(num('x', 'x', x, -99, 99) + num('k', 'k', k, -99, 99)),
      )
    }
    if (j === 6) {
      const x = S.x ?? 30,
        y = S.y ?? 80
      return panel(
        'Acerte as duas balanças',
        duo('3 maçãs', 3 * x, 'Pera + 60 g', y + 60) +
          duo('Maçã + pera', x + y, 'Precisa dar', 180),
        flex(num('x', 'Maçã (g)', x, 1, 180) + num('y', 'Pera (g)', y, 1, 180)),
      )
    }
  }
  if (i === 8) return trick()
  if (i === 10) return ads(j)
  if (i === 11) return recipe()
  if (i === 14) {
    if ([0, 2, 4, 7].includes(j)) {
      const [a, total, t] = {
          0: [[2, 5], 350, 'Reais'],
          2: [[3, 1], 2000, 'Mililitros'],
          4: [[2, 3, 5], 150, 'Ganho em reais'],
          7: [[9, 1], 2500, 'Gramas'],
        }[j],
        x = S.unit ?? 10
      return panel(
        'Quanto vale uma parte?',
        weighted(a) +
          duo(t, fmt(total), 'Todas as partes', fmt(sum(a) * x)) +
          series(a, (u) => readout(plural(u, 'parte', 'partes'), fmt(u * x))),
        num('unit', 'Cada parte vale', x, 0, total, 0.5),
      )
    }
    if (j === 1 || j === 6) {
      const [a, b, c, d, e] = j === 1 ? [6, 5, 300, 9, 4] : [8, 6, 960, 12, 3],
        r = S.rate ?? 5,
        h = S.days ?? e,
        who = j === 1 ? ' pessoas, ' : ' máquinas, '
      return panel(
        'Quantas peças ' + (j === 1 ? 'uma pessoa' : 'uma máquina') + ' faz por dia?',
        duo(
          a + who + b + ' dias',
          fmt(a * b * r) + ' peças',
          d + who + plural(h, 'dia', 'dias'),
          fmt(d * h * r) + ' peças',
        ) +
          note(
            'No primeiro grupo são ' +
              c +
              ' peças.' +
              (j === 6 ? ' O segundo precisa fazer 1.440.' : ''),
          ),
        flex(num('rate', 'Peças por dia', r, 1, 200) + num('days', 'Dias do 2º grupo', h, 1, 30)),
      )
    }
  }
  if (i === 92) {
    const a = S.a ?? 48,
      b = S.b ?? 18,
      r = a % b
    return panel(
      'Divida e use a sobra',
      big(a + ' = ' + Math.floor(a / b) + ' × ' + b + ' + ' + r) +
        note(
          r
            ? 'Agora divida ' + b + ' por ' + r + '.'
            : 'Não sobrou nada. O ' + b + ' divide os dois.',
        ),
      flex(
        num('a', 'Dividir', a, 1, 999) +
          num('b', 'por', b, 1, 999) +
          btn('Usar a sobra', 'edit({a:' + b + ',b:' + r + '})', false, !r ? 'disabled' : ''),
      ),
    )
  }
  if (i === 136) {
    const q = S.q ?? 170,
      left = 1234 - 7 * q
    return panel(
      'Cada van leva 7',
      duo('Vão nas vans', fmt(Math.min(1234, 7 * q)), 'Ficam de fora', fmt(Math.max(0, left))) +
        note(left > 0 ? 'Ainda falta van.' : left > -7 ? 'Todos vão.' : 'Tem van sobrando.'),
      step('q', 'Vans', q, 0, 180) + flex(btn('+ 5', change('q', Math.min(180, q + 5)))),
    )
  }
  if (i >= 99 && i <= 102) {
    const b = n[0],
      a = S.a ?? b + 3
    return panel(
      'Debinha dá ' + b + ' para Dedé',
      duo('Dedé', a + ' → ' + (a + b), 'Debinha', 3 * a + ' → ' + (3 * a - b)) +
        bar(a + b, 4 * a, 'Dedé', blue) +
        bar(3 * a - b, 4 * a, 'Debinha', teal),
      step('a', 'Dedé tem', a, Math.ceil(b / 3), 25),
    )
  }
  if (i >= 104 && i <= 107) {
    const a = n[0],
      t = S.seqN || 0,
      shown = win || !t,
      row = (name, first, x, color) =>
        shown
          ? info(name + ' · ' + first, x, a, color)
          : readout(name + ' · ' + first, '?') + bar(0, a, name, color)
    return panel(
      ['No começo', 'Depois da 1ª vez', 'Depois da 2ª vez'][t],
      (i === 106 ? '' : row('Dedé', 'metade, depois um terço', [a, a / 2, a / 3][t], blue)) +
        (i === 105
          ? ''
          : row('Debinha', 'um terço, depois metade', [a, (2 * a) / 3, a / 3][t], teal)),
      tab(['Começo', '1ª vez', '2ª vez'], 'seqN'),
    )
  }
  if (i === 131)
    return panel(
      'A mesma fita',
      strip(12, 'short') + strip(6, 'long'),
      readout('Blocos pequenos', S.short?.length || 0) +
        readout('Blocos grandes', S.long?.length || 0),
    )
  if (i === 134)
    return panel(
      '1 centena ou 10 dezenas',
      svg(
        S.reg
          ? group(10, (k) => box(78 + 25 * k, 32, 19, 126, teal))
          : box(135, 30, 130, 130, blue),
      ) + big(S.reg ? '10 × 10' : '1 × 100'),
      btn('Trocar', change('reg', !S.reg)),
    )
  if (i === 135) {
    const x = S.part ?? 5
    return panel(
      'Corte o retângulo em dois',
      svg(
        box(70, 24, 260, 140, teal) + box(70, 24, (260 * x) / 14, 140, blue) + txt(200, 18, '26'),
      ) + big('26 × ' + x + ' + 26 × ' + (14 - x)),
      step('part', 'Primeira parte', x, 1, 13),
    )
  }
  throw Error('Sem modelo ' + i + ' ' + j)
}
function rectangles(a, b, s) {
  const k = S.scale ?? s,
    h = S.h ?? b * k,
    d = Math.min(142 / Math.max(a, a * k), 120 / Math.max(b, h)),
    hidden = D.i === 18 && !win

  return panel(
    'Original e cópia',
    svg(
      box(99 - (a * d) / 2, 148 - b * d, a * d, b * d, blue) +
        box(288 - (a * k * d) / 2, 148 - h * d, a * k * d, h * d, teal) +
        txt(99, 172, a + ' × ' + b) +
        txt(288, 172, fmt(a * k) + ' × ' + (hidden ? '?' : fmt(h))),
    ) + duo('A base ficou', fmt(k) + ' ×', 'A altura ficou', (hidden ? '?' : fmt(h / b)) + ' ×'),
    step('scale', 'Ampliar ×', k, 1, 4) +
      (D.i === 18
        ? ''
        : flex(num('h', 'Altura da cópia', h, 1, 48) + btn('Mesma forma', 'edit({h:undefined})'))),
  )
}
function geometry(i, j, n) {
  if ((i === 15 && j === 9) || i === 120) return rectangles(4, 3, 2)
  if (i === 15 && j === 1)
    return compare(
      'Mude x até as duas divisões ficarem iguais',
      '5 ÷ 3',
      5 / 3,
      'x ÷ 6',
      (x) => x / 6,
      4,
      30,
    )
  if (i === 15 || i === 70 || (i === 16 && j === 6)) {
    const f = S.pct ?? (i === 15 && [3, 7].includes(j) ? 50 : 40),
      t = f / 100,
      y = 20 + 138 * t

    return panel(
      i === 16 ? 'O cone visto de lado' : 'Mova o segmento DE',
      svg(
        poly('200,20 72,158 328,158', blue) +
          poly('200,20 ' + (200 - 128 * t) + ',' + y + ' ' + (200 + 128 * t) + ',' + y, teal) +
          line(200 - 128 * t, y, 200 + 128 * t, y, pink, 4) +
          txt(200, 15, 'A') +
          txt(65, 179, 'B') +
          txt(335, 179, 'C') +
          txt(180 - 128 * t, y + 4, 'D') +
          txt(220 + 128 * t, y + 4, 'E'),
      ) +
        big(
          'AD é ' +
            ['1/4', '1/3', '2/5', '1/2', '3/4'][[25, 100 / 3, 40, 50, 75].indexOf(f)] +
            ' de AB',
        ),
      series([25, 100 / 3, 40, 50, 75], (u, k) =>
        btn(['1/4', '1/3', '2/5', '1/2', '3/4'][k], change('pct', u), u === f),
      ),
    )
  }
  if (i === 16 && j === 2)
    return compare(
      'Quantos metros são 75 × 40 cm?',
      '75 × 40 cm',
      3000,
      'x × 100 cm',
      (x) => x * 100,
      10,
      90,
    )
  if (i === 16 && j === 5)
    return compare(
      'Mude x até as duas divisões ficarem iguais',
      '18 ÷ 12',
      1.5,
      'x ÷ 8',
      (x) => x / 8,
      6,
      30,
      0.5,
    )
  if (i === 16 && (j === 3 || j === 7 || j === 0)) {
    const k = S.k ?? 1,
      h = S.h ?? k
    return panel(
      'Mude a cópia e compare',
      svg(
        poly('35,156 115,156 35,96', blue) +
          poly('196,156 ' + (196 + 80 * k) + ',156 196,' + (156 - 60 * h), teal),
      ) + duo('Base × e altura ×', fmt(k) + ' e ' + fmt(h), 'Área ×', fmt(k * h)),
      flex(
        num('k', 'Base ×', k, 0.5, 2.25, 0.25) +
          (j === 0 ? num('h', 'Altura ×', h, 0.5, 2.25, 0.25) : ''),
      ),
    )
  }
  if (i === 67) {
    const trios = [
        [5, 7, 9],
        [6, 8, 10],
        [9, 12, 15],
      ],
      [x, y, z] = trios[S.trio ?? 0],
      p = (x * x + z * z - y * y) / (2 * z),
      h = Math.sqrt(x * x - p * p),
      s = 250 / z

    return panel(
      'Compare os quadrados dos lados',
      svg(
        poly('75,165 ' + (75 + p * s) + ',' + (165 - h * s) + ' 325,165', blue) +
          txt(200, 185, z) +
          txt(62 + (p * s) / 2, 160 - (h * s) / 2, x) +
          txt(212 + (p * s) / 2, 160 - (h * s) / 2, y),
      ) + duo(x + '² + ' + y + '²', win ? x * x + y * y : '?', z + '²', win ? z * z : '?'),
      series(trios, (t, k) => btn(t.join(', '), change('trio', k), k === (S.trio ?? 0))),
    )
  }
  if (i === 16 || i === 121) {
    return panel(
      i === 121 ? 'Junte uma cópia do triângulo' : 'O mesmo triângulo, com outra base',
      svg(
        poly('102,166 294,166 102,22', blue) +
          (S.copy ? poly('294,22 294,166 102,22', teal) : '') +
          txt(200, 185, '8') +
          txt(84, 95, '6') +
          txt(224, 82, '10') +
          (S.alt ? line(102, 166, 171.12, 73.84, pink, 4) : ''),
      ) +
        big(
          i === 121 ? 'Que figura as duas formam?' : 'A área não muda quando a base é o lado de 10',
        ),
      flex(
        btn('Juntar cópia', change('copy', !S.copy), S.copy) +
          btn('Outra altura', change('alt', !S.alt), S.alt),
      ),
    )
  }
  if (i === 66) {
    const x = S.apex ?? 180,
      A = 180 - (Math.atan2(130, x - 75) * 180) / Math.PI,
      B = (Math.atan2(130, 285 - x) * 180) / Math.PI
    return panel(
      'Mova o ponto A',
      svg(
        poly('75,155 285,155 ' + x + ',25', blue) +
          line(285, 155, 380, 155, pink) +
          txt(x, 18, 'A') +
          txt(70, 177, 'B') +
          txt(285, 177, 'C'),
      ) +
        duo(
          'Dentro: A + B',
          Math.round(A - B) + '° + ' + Math.round(180 - A) + '°',
          'Fora, em C',
          Math.round(A - B) + Math.round(180 - A) + '°',
        ),
      step('apex', 'Posição', x, 95, 265, 5),
    )
  }
  if (i === 94) {
    const x = S.x ?? 0
    return panel(
      'Mova um canto do hexágono',
      svg(poly('80,95 140,22 260,22 ' + (320 + x) + ',95 260,168 140,168', teal)),
      step('x', 'Mover', x, -45, 60, 5) + note('Os seis ângulos continuam iguais?'),
    )
  }
  if (i === 122) {
    const a = S.stack || [2, 2, 2, 2],
      front = [Math.max(a[0], a[2]), Math.max(a[1], a[3])],
      side = [Math.max(a[0], a[1]), Math.max(a[2], a[3])]
    return panel(
      'Toque nas pilhas para mudar a altura',
      blocks(
        2,
        2,
        2,
        range(8).map((k) => (k < 4 ? (a[k] > 0 ? 2 : 0) : a[k - 4] > 1 ? 1 : 0)),
      ) +
        matrix(2, 4, (k) =>
          cell(
            a[k],
            change('stack', JSON.stringify(a.map((u, x) => (x === k ? (u + 1) % 3 : u)))),
            !!a[k],
          ),
        ),
      duo('Frente', front.join(' · '), 'Lado', side.join(' · ')) + readout('Cubos', sum(a)),
    )
  }
  if (i === 133) {
    const a = S.w || 3,
      b = 12 / a,
      d = Math.min(32, 155 / b, 330 / a)
    return panel(
      'Reorganize 12 quadrados',
      svg(
        group(12, (k) =>
          box(
            200 + ((k % a) - a / 2) * d,
            94 + (Math.floor(k / a) - b / 2) * d,
            d - 1,
            d - 1,
            teal,
          ),
        ),
      ) + big(a + ' × ' + b + ' · contorno ' + (2 * a + 2 * b)),
      series([1, 2, 3, 4, 6, 12], (v) => btn('Base ' + v, change('w', v), v === a)),
    )
  }
  throw Error('Geometria ' + i)
}
function shelf() {
  const code = S.code || '',
    pool = S.pool || [],
    a = [blue, '#ae3e72', teal, '#6544b6', '#b45115'],
    h = [104, 119, 95, 112, 126]

  const draw = (x, t) => {
    const k = letters.indexOf(t),
      y = 146 - h[k]
    return (
      box(x, y, 50, h[k], a[k]) +
      box(x + 5, y + 6, 6, h[k] - 13, '#ffffff28') +
      line(x + 5, y + 14, x + 45, y + 14, '#ffe8ab', 2) +
      line(x + 5, 133, x + 45, 133, '#ffe8ab', 2) +
      '<text x="' +
      (x + 25) +
      '" y="' +
      (y + 7 + h[k] / 2) +
      '" text-anchor="middle" style="font-size:23px;fill:white">' +
      t +
      '</text>'
    )
  }
  return panel(
    'Ordene os livros na prateleira',
    svg(
      group(5, (k) =>
        code[k]
          ? draw(47 + 64 * k, code[k])
          : '<rect x="' +
            (47 + 64 * k) +
            '" y="28" width="50" height="118" rx="6" fill="#eeebf9" stroke="#beb4df" stroke-width="2" stroke-dasharray="5 4"/>' +
            txt(72 + 64 * k, 95, k + 1 + 'º'),
      ) +
        box(25, 147, 350, 11, '#916345') +
        box(35, 158, 330, 6, '#c68f65'),
    ) +
      series(range(5), (k) =>
        btn(
          letters[k],
          "edit({code:'" + code + letters[k] + "'})",
          false,
          'style="background:' +
            a[k] +
            ';border-color:' +
            a[k] +
            ';color:white" ' +
            (code.includes(letters[k]) ? 'disabled' : ''),
        ),
      ),
    flex(
      btn('Desfazer', "edit({code:'" + code.slice(0, -1) + "'})", false, !code ? 'disabled' : '') +
        btn(
          'Guardar fila',
          "edit({pool:[...(S.pool||[]),'" + code + "'],code:''})",
          false,
          code.length !== 5 || pool.includes(code) ? 'disabled' : '',
        ),
    ) +
      note(
        code.length === 5
          ? pool.includes(code)
            ? 'Você já guardou esta fila.'
            : 'Fila pronta. Guarde e monte outra.'
          : pool.length
            ? 'Filas guardadas: ' + pool.length + '. ' + pool.slice(-4).join(' · ')
            : 'Escolha um livro para a ' +
              (code.length + 1) +
              'ª posição. Restam ' +
              (5 - code.length) +
              ' ' +
              (code.length === 4 ? 'opção.' : 'opções.'),
      ),
  )
}
// Cartões da explicação: a criança põe em ordem e a tela confere.
function proofCards() {
  const { certo, mostra } = D.prova,
    order = S.proof || []
  return (
    note('Por quê? Ponha a explicação em ordem.') +
    '<div class="ord">' +
    mostra
      .map((k) =>
        btn(
          '<span>' + (order.includes(k) ? order.indexOf(k) + 1 : '·') + '</span>' + certo[k],
          "mark('proof'," + k + ')',
          order.includes(k),
        ),
      )
      .join('') +
    '</div>'
  )
}
function proofMistake() {
  const order = S.proof || [],
    total = D.prova.certo.length
  if (order.length < total) return 'Falta a explicação. Toque nos ' + total + ' cartões, na ordem.'
  const at = order.findIndex((k, n) => k !== n)
  if (at < 0) return ''
  // Os cartões têm a própria conta de erros: a ordem inteira só vem no segundo.
  S.mixed = (S.mixed || 0) + 1
  save()
  return S.mixed % 2 === 0
    ? 'A ordem é: ' + D.prova.certo.map((t, k) => k + 1 + ') ' + t).join(' ')
    : at
      ? 'O começo está certo. Qual dos outros dois cartões usa o que o primeiro diz?'
      : 'Comece pelo que já se sabe, antes de qualquer conta. Que cartão diz isso?'
}

const stage = document.querySelector('article')
get('check').onclick = mainAction
function mainAction() {
  if (get('check').classList.contains('jumpTo')) {
    const a = get('answer'),
      top = stage.getBoundingClientRect().top
    stage.scrollTop += Math.max(0, a.getBoundingClientRect().top - top - 42)
    mobileCheck()
    return
  }
  verify()
}
function mobileCheck() {
  if (get('play').inert) return
  if (get('play').hidden || !D) return
  const c = get('check'),
    a = get('answer'),
    r = a.getBoundingClientRect(),
    sr = stage.getBoundingClientRect()
  const jump =
    !win &&
    !review &&
    !String(ans).trim() &&
    a.children.length &&
    r.top + Math.min(r.height, 55) > sr.bottom + 2 &&
    stage.scrollTop + stage.clientHeight < stage.scrollHeight - 3
  const label = jump
    ? 'Responder ↓'
    : win
      ? lastStep()
        ? 'Desafio final →'
        : 'Continuar →'
      : review
        ? 'Revisei'
        : openQ()
          ? 'Comparar'
          : 'Conferir'
  c.classList.toggle('jumpTo', !!jump)
  if (c.textContent !== label) c.textContent = label
  c.setAttribute('aria-label', jump ? 'Ir para a resposta' : label.replace(' →', ''))
}
// A pergunta fica sempre no balão. Quando o texto não cabe, “Ler tudo” abre a pergunta e o recado.
function updateSpeech() {
  const s = get('speech')
  s.scrollTop = 0
  get('expandQ').hidden = true
  get('readagain').hidden = !narracao
  if (s.scrollHeight > s.clientHeight + 3) {
    get('expandQ').hidden = false
    get('readagain').hidden = true
  }
}
function fullQuestion() {
  const f = get('feedback')
  openBox(
    '<h2>' +
      games[game][0] +
      '</h2><p class="originalText">' +
      esc(ask()) +
      '</p>' +
      (!f.hidden ? '<p class="expandedReply">' + esc(f.textContent) + '</p>' : '') +
      flex(
        (narracao ? btn('Ouvir', 'readQuestion(true)') : '') +
          btn('Voltar à atividade', 'library.close()'),
      ),
  )
}
get('speech').insertAdjacentHTML(
  'beforeend',
  '<button id="expandQ" hidden onclick="fullQuestion()" aria-label="Ler enunciado e orientação completos">Ler tudo</button>',
)
stage.addEventListener('scroll', mobileCheck, { passive: true })
stage.addEventListener('input', () => requestAnimationFrame(mobileCheck))
window.addEventListener('resize', () => {
  if (!get('play').hidden) {
    updateSpeech()
    mobileCheck()
  }
})

const initialBoard = () => structuredClone(D.lab || {})
function evidence() {
  const i = D.i,
    j = D.j
  if (i === 0 && !j)
    return 'Prateleira · ' + (S.code || 'vazia') + ' · Filas guardadas ' + (S.pool || []).join(', ')
  if (i === 0 && j === 7) return 'Casais · ' + (S.line || 'AaBbCc')
  if (S.code || S.pool)
    return 'Sequências · ' + [...(S.pool || []), S.code].filter(Boolean).join(', ')
  if (S.routes || S.route)
    return 'Percurso · ' + (S.route || 'início') + ' · Guardados ' + (S.routes || []).join(', ')
  if (i === 17)
    return (
      'L · linha ' +
      (S.pieceRow + 1) +
      ', coluna ' +
      (S.pieceColumn + 1) +
      ' · giro ' +
      S.pieceTurn * 90 +
      '°'
    )
  if (i === 27 || i === 28 || S.seats)
    return 'Ordem · ' + (S.seats || range(S.count || 4)).map((x) => letters[x]).join('')
  if (i === 29)
    return (
      'Caminhos · ' + S.selected.map((k) => k.replaceAll('A', 'D').replaceAll('B', 'C')).join(', ')
    )
  if (i === 31 || S.positions)
    return 'Fichas · ' + (S.positions || []).map((x) => letters[x]).join('')
  if (i >= 38 && i <= 43)
    return (
      'Movimentos · ' +
      S.actions.map(({ first, second }) => first + 1 + ' e ' + (second + 1)).join(' → ') +
      ' · ' +
      get('board').querySelector('.viz .flex').innerText.replaceAll('\n', ' / ')
    )
  if (i === 7 || i === 2 || i === 69) return get('board').querySelector('.note')?.innerText || ''
  if (i === 122) return 'Alturas · ' + (S.stack || [2, 2, 2, 2]).join(' / ')
  if (i === 47) return S.shape + ' · corte ' + S.cut + '% · raio ' + S.radius + ' cm'
  if (i === 6)
    return (
      'Não valem · ' +
      (S.ban || [])
        .map((k) => letters[Math.floor(k / nums()[1])] + ((k % nums()[1]) + 1))
        .join(', ')
    )
  if (S.path5)
    return 'Casas · ' + S.path5.map((k) => letters[k % 5] + (1 + Math.floor(k / 5))).join(' → ')
  if (S.tricks) return 'Testes · ' + S.tricks.join(' / ')
  return ''
}

function recipe() {
  const a = 4,
    b = S.target ?? a,
    r = b / a,
    oven = D.j === 2

  return panel(
    'Receita para 4 pessoas',
    duo('Farinha', '200 g', 'Ovos', '2') +
      (oven
        ? duo('1 fôrma', '30 min', '2 fôrmas juntas', '? min')
        : big(b + ' pessoas ÷ ' + a + ' = ' + fmt(r) + (r === 1 ? ' receita' : ' receitas')) +
          readout('Farinha', '200 × ' + fmt(r)) +
          readout('Ovos', '2 × ' + fmt(r)) +
          note('Forno: 30 minutos para uma receita.')),
    oven ? '' : series([4, 6, 8, 12], (n) => btn(n + ' pessoas', change('target', n), n === b)),
  )
}
function ads(j) {
  if (j === 1) {
    const k = S.ad || 0,
      total = [10, 1000][k],
      n = S['yes' + k] ?? total / 2,
      go = (t) =>
        btn(
          (t > 0 ? '+ ' : '− ') + Math.abs(t),
          change('yes' + k, n + t),
          false,
          n + t < 0 || n + t > total ? 'disabled' : '',
        )
    return panel(
      'Quantas pessoas aprovaram?',
      tab(['Ouviu 10', 'Ouviu 1.000'], 'ad') +
        bar(n, total, 'Aprovaram', teal) +
        duo('Aprovaram', fmt(n) + ' de ' + fmt(total), 'Isso é', fmt((100 * n) / total) + '%'),
      series(k ? [-100, -1, 1, 100] : [-1, 1], go) +
        note('Mude uma pessoa e veja quanto a porcentagem muda.'),
    )
  }
  if (j === 2) {
    const r = S.rate ?? 50,
      z = 200 * (1 + r / 100)
    return panel(
      'Antes o pacote tinha 200 g',
      info('Antes, em gramas', '200', 400, blue) +
        info('Com ' + r + '% a mais, em gramas', fmt(z), 400, teal),
      step('rate', 'Aumento %', r, 0, 100, 10) + note('Procure o aumento que chega a 240 g.'),
    )
  }
  const x = S.base ?? 60
  return panel(
    'Desconto de 25%',
    info('Preço antes, em reais', fmt(x), 200, blue) +
      info('Desconto, em reais', fmt(x / 4), 200, pink),
    step('base', 'Preço antes', x, 20, 200, 20) +
      note('Procure o preço em que o desconto é de R$ 30.'),
  )
}
function trick() {
  const a = S.a ?? 2,
    b = S.b ?? 3,
    x = S.x ?? 5,
    // Na expressão, a soma vem antes da multiplicação.
    first = D.j === 1,
    y = first ? (x + b) * a : x * a + b,
    plus = (b >= 0 ? '+ ' : '− ') + Math.abs(b),
    t = x + ' → ' + y,
    l = S.tricks || []
  return panel(
    'Máquina de contas',
    big(
      first
        ? x + ' → ' + plus + ' → × ' + a + ' → ' + y
        : x + ' → × ' + a + ' → ' + plus + ' → ' + y,
    ) +
      flex(
        num('x', 'Número', x, -999, 999) +
          (D.j === 2 ? num('a', 'Multiplicar', a, -20, 20) + num('b', 'Somar', b, -100, 100) : ''),
      ) +
      note('Testes guardados: ' + (l.join(' / ') || 'nenhum')),
    flex(
      btn(
        'Guardar teste',
        "edit({tricks:[...(S.tricks||[]).filter(u=>u!=='" + t + "'),'" + t + "'].slice(-4)})",
      ) + (D.j === 2 ? btn('Inverter', change('reverse', !S.reverse), S.reverse) : ''),
    ) +
      (S.reverse
        ? big(
            a
              ? y +
                  (b >= 0 ? ' − ' : ' + ') +
                  Math.abs(b) +
                  ' = ' +
                  (y - b) +
                  '; ' +
                  (y - b) +
                  ' ÷ ' +
                  a +
                  ' = ' +
                  x
              : 'Vezes 0 dá sempre ' + b + '. Não dá para voltar.',
          )
        : ''),
  )
}
function statements(i, j) {
  const two = i === 9 && j === 2,
    names = two ? ['Helena', 'Dedé'] : ['Debinha', 'Dedé', 'Júlio'],
    n = names.length,
    bits = (k) => names.map((_, m) => !!(k & (1 << (n - 1 - m)))),
    v = S.pick ?? 0,
    f = bits(v),
    // O que cada um diz, testado na combinação escolhida.
    says = two
      ? [!f[1], !f[0]]
      : i === 9
        ? [f[1], !f[0] || !f[2], !f[1]]
        : [!f[1], !f[2], !f[0] && !f[1]],
    kept = S.keep || [],
    test = !(i === 9 && j === 1)
  return panel(
    'Toque em uma combinação',
    matrix(
      4,
      2 ** n,
      (k) =>
        cell(
          bits(k)
            .map((b) => (b ? 'V' : 'F'))
            .join(' '),
          change('pick', k),
          v === k,
          kept.includes(k) ? 'lit' : '',
        ),
      93,
    ) +
      note('Na ordem: ' + names.join(', ') + '. V fala a verdade e F mente.') +
      series(names, (t, k) =>
        readout(
          t,
          test && S.tested ? (says[k] === f[k] ? 'combina' : 'não combina') : f[k] ? 'V' : 'F',
        ),
      ),
    test
      ? flex(
          btn('Testar as falas', change('tested', !S.tested), S.tested) +
            btn(kept.includes(v) ? 'Tirar da lista' : 'Guardar', "mark('keep'," + v + ')'),
        ) +
          readout(
            'Guardadas',
            kept
              .map((k) =>
                bits(k)
                  .map((x) => (x ? 'V' : 'F'))
                  .join(' '),
              )
              .join(' / ') || '—',
          )
      : '',
  )
}
function truthLab(i) {
  const rows = range(i === 34 ? 8 : 4).map((k) => [!!(k & 2), !!(k & 1), !!(k & 4)]),
    f = (x) => (x ? 'V' : 'F'),
    imp = (p, q) => !p || q
  const { p, q, r } = S,
    k = rows.findIndex(([a, b, c]) => a === p && b === q && (i === 36 || c === r))

  return panel(
    (i === 34 ? 'P, Q e R' : 'P e Q') + ' · toque em uma linha',
    matrix(
      4,
      rows.length,
      (j) => {
        const [a, b, c] = rows[j]
        return cell(
          rows[j]
            .slice(0, i === 34 ? 3 : 2)
            .map(f)
            .join(' '),
          'edit({p:' + a + ',q:' + b + ',r:' + c + '})',
          j === k,
        )
      },
      85,
    ) +
      duo(
        'P → Q',
        f(imp(p, q)),
        i === 34 ? 'Q → R' : 'não Q → não P',
        i === 34 ? f(imp(q, r)) : win ? f(imp(!q, !p)) : '?',
      ),
    i === 34
      ? big('(' + f(imp(p, q)) + ' e ' + f(imp(q, r)) + ') → ' + (win ? f(imp(p, r)) : '?'))
      : '',
  )
}
function magic() {
  const v = [8, 1, 6, 3, 5, 7, 4, 9, 2],
    lines = [
      [3, 4, 5],
      [1, 4, 7],
      [0, 4, 8],
      [2, 4, 6],
    ],
    sel = S.lines || [],
    a = v.map((t, j) => sel.filter((k) => lines[k].includes(j)).length)
  return panel(
    'As quatro linhas que passam pelo centro',
    matrix(
      3,
      9,
      (k) =>
        cell(
          v[k] + (a[k] ? '<small> × ' + a[k] + '</small>' : ''),
          "mark('magic'," + k + ')',
          S.magic?.includes(k),
          a[k] ? 'lit' : '',
        ),
      80,
    ) + readout('Soma dos números marcados', sum((S.magic || []).map((k) => v[k]))),
    series(['Horizontal', 'Vertical', 'Diagonal ↘', 'Diagonal ↙'], (s, k) =>
      select('lines', k, s),
    ) + note('Ligue as linhas e veja quantas vezes cada número aparece.'),
  )
}
function jumps() {
  const x = S.frog || 1,
    a = S.visited || [1],
    b = Math.max(1, Math.min(91, x - 4))
  return panel(
    'Pule de 1 a 100',
    svg(
      line(20, 95, 380, 95, blue, 3) +
        group(
          10,
          (k) =>
            point(
              29 + 38 * k,
              95,
              k + b === x ? 12 : 6,
              k + b === x ? pink : a.includes(k + b) ? teal : blue,
            ) + txt(29 + 38 * k, 126, b + k),
        ) +
        txt(200, 48, 'Posição ' + x),
    ),
    series([-4, -2, 2, 4], (t) =>
      btn(
        (t > 0 ? '+' : '') + t,
        'edit({frog:' + (x + t) + ',visited:[...new Set([...(S.visited||[1]),' + (x + t) + '])]})',
        false,
        x + t < 1 || x + t > 100 ? 'disabled' : '',
      ),
    ) + readout('Casas visitadas', a.slice(-8).join(' · ')),
  )
}
function train() {
  const t = S.time ?? 0,
    v = S.speed ?? 15

  return panel(
    'Quando o último vagão sai do túnel?',
    svg(
      box(66, 48, 200, 73, '#ccd7e8') +
        txt(166, 35, 'Túnel · 1.000 m') +
        box(26 + v * t * 0.2, 86, 40, 30, teal) +
        line(17, 120, 389, 120, blue) +
        txt(
          200,
          155,
          'Frente: ' + v * t + ' m   ·   Fim do trem: ' + fmt(v * t - 200).replace('-', '−') + ' m',
        ),
    ),
    flex(
      num('time', 'Segundos', t, 0, 60) +
        num('speed', 'Metros por segundo', v, 1, 25) +
        btn('Aos 60 s', 'edit({time:60})'),
    ) + series([0, 15, 30, 45], (s) => btn(s + ' s', change('time', s), t === s)),
  )
}
function game21() {
  const turns = S.turns || [],
    t = 21 - sum(turns),
    a = turns.length % 2 ? 'Dedé' : 'Debinha'
  return panel(
    t ? 'Vez de ' + a : (a === 'Dedé' ? 'Debinha' : 'Dedé') + ' tirou o último',
    matrix(
      7,
      21,
      (k) =>
        '<span style="height:24px;border-radius:6px;background:' +
        (k < t ? teal : '#e1e5ed') +
        '"></span>',
      24,
    ) +
      readout('Restam', t) +
      note(
        'Jogadas · ' +
          (turns
            .map((v, k) => (k % 2 ? 'Dedé' : 'Debinha') + ' −' + v)
            .slice(-4)
            .join(' / ') || 'Debinha começa'),
      ),
    series([1, 2, 3], (x) =>
      btn(
        'Tirar ' + x,
        'edit({turns:[...(S.turns||[]),' + x + ']})',
        false,
        x > t ? 'disabled' : '',
      ),
    ) +
      btn('Desfazer', 'edit({turns:S.turns.slice(0,-1)})', false, !turns.length ? 'disabled' : ''),
  )
}
function couples() {
  const seq = S.line || 'AaBbCc',
    pairs = seq.match(/../g),
    l = S.found || []

  return panel(
    'Troque os casais de lugar',
    series(pairs, (p, k) =>
      btn(p[0] + ' · ' + p[1], "edit({line:'" + seq.replace(p, p[1] + p[0]) + "'})"),
    ) + note('Toque em um casal para inverter sua ordem.'),
    series(
      [
        [1, 0, 2],
        [0, 2, 1],
      ],
      (o, k) =>
        btn(
          'Trocar ' + (k + 1) + ' e ' + (k + 2),
          "edit({line:'" + o.map((j) => pairs[j]).join('') + "'})",
        ),
    ) +
      flex(
        btn(
          'Guardar fila',
          "mark('found','" + seq + "')",
          false,
          l.includes(seq) ? 'disabled' : '',
        ) + readout('Filas', l.length),
      ),
  )
}
function mapScale() {
  const x = S.cm ?? 1

  return panel(
    '1 cm no mapa são 2.500.000 cm de verdade',
    svg(
      line(36, 84, 364, 84, blue, 4) +
        group(13, (k) => line(36 + k * 27, 70, 36 + k * 27, 100, blue) + txt(36 + k * 27, 124, k)) +
        line(36, 84, 36 + 27 * x, 84, teal, 8) +
        point(36 + 27 * x, 84, 9, pink) +
        txt(196, 38, fmt(x) + ' cm no mapa'),
    ) + big(fmt(x * 2500000) + ' cm de verdade'),
    step('cm', 'Mapa (cm)', x, 1, 12) + note('100.000 cm são 1 km.'),
  )
}
function fuel() {
  const d = S.km ?? 100,
    v = d * 0.2

  return panel(
    'O tanque tem 45 litros',
    bar(v, 45, 'Consumo', v > 45 ? pink : teal) +
      duo('Gasta', fmt(v) + ' L', v > 45 ? 'Faltam' : 'Sobram', fmt(Math.abs(45 - v)) + ' L'),
    step('km', 'Distância (km)', d, 0, 300, 5),
  )
}
function percentage() {
  const x = S.start ?? 100,
    r = S.rate ?? 20,
    y = x * (1 + r / 100),
    z = y * (1 - r / 100),
    // Com os números da pergunta, o preço final é da criança.
    shown = win || x !== 100 || r !== 20

  return panel(
    'Sobe ' + fmt(r) + '% e depois baixa ' + fmt(r) + '%',
    info('Preço no começo', fmt(x), y, blue) +
      info('Depois do aumento', fmt(y), y, teal) +
      (shown ? info('Depois do desconto', fmt(z), y, pink) : readout('Depois do desconto', '?')),
    flex(num('start', 'Preço', x, 1, 99999) + num('rate', 'Quantos %', r, 0, 100)),
  )
}
function queue() {
  const t = S.size ?? 9,
    x = Math.min(S.idx ?? 4, t - 1)

  return panel(
    'Ande com Dedé pela fila',
    svg(
      line(26, 96, 374, 96, '#c9d5e1') +
        group(t, (k) => {
          const u = 32 + (336 * k) / (t - 1),
            c = x === k ? pink : teal
          return point(u, 63, 9, c) + box(u - 9, 77, 18, 37, c)
        }) +
        txt(64, 152, 'Esquerda') +
        txt(338, 152, 'Direita'),
    ) + duo('Da esquerda', x + 1, 'Da direita', t - x),
    flex(
      btn('←', change('idx', x - 1), false, x <= 0 ? 'disabled' : '') +
        btn('→', change('idx', x + 1), false, x >= t - 1 ? 'disabled' : ''),
    ) + step('size', 'Pessoas', t, 5, 16),
  )
}
function dates() {
  const l = ['28 abr', '29 abr', '30 abr', '1 mai', '2 mai', '3 mai'],
    v = S.days ?? 0
  return panel(
    'Avance um dia por vez',
    svg(
      group(6, (k) => {
        const x = 39 + k * 64
        return (
          (k ? line(x - 64, 86, x, 86, k <= v ? blue : '#c9ceda', 5) : '') +
          point(x, 86, k === v ? 10 : 6, k <= v ? teal : blue) +
          txt(x, k % 2 ? 129 : 55, l[k])
        )
      }),
    ) + duo('Datas', win || v < 5 ? v + 1 : '?', 'Dias passados', win || v < 5 ? v : '?'),
    step('days', 'Avançar', v, 0, 5),
  )
}
function primes() {
  const p = [2, 3, 5, 7, 11, 13],
    a = S.primeA ?? 3,
    b = S.primeB ?? 5

  return panel(
    'Escolha um primo de cada linha',
    series(p, (x) => btn(x, change('primeA', x), a === x)) +
      series(p, (x) => btn(x, change('primeB', x), b === x)),
    big(a + ' + ' + b + ' = ' + (a + b) + ' · ' + ((a + b) % 2 ? 'ímpar' : 'par')),
  )
}
function cycle(n) {
  const x = S.test ?? n,
    labels = ['★', '●', '■']
  return panel(
    'O padrão se repete de 3 em 3',
    matrix(
      6,
      12,
      (t) => cell(t + 1 + '<br>' + labels[t % 3], "mark('sym'," + t + ')', S.sym?.includes(t)),
      52,
    ) + big('Posição ' + x + ' ÷ 3 → resto ' + (x % 3)),
    step('test', 'Posição', x, 1, 120),
  )
}
// Grupos iguais e o que sobra. Com “Fazer mais um grupo”, a sobra vira um grupo.
function groups(size, q, left, more) {
  const n = q + (left ? 1 : 0),
    cols = Math.min(8, n),
    w = 380 / cols,
    rows = Math.ceil(n / cols),
    h = Math.min(80, 176 / rows)
  return svg(
    group(n, (g) => {
      const x = 10 + (g % cols) * w,
        y = 8 + Math.floor(g / cols) * h,
        last = g === q,
        c = last && !more ? gold : teal
      return (
        (last && !more
          ? ''
          : '<rect x="' +
            (x + 2) +
            '" y="' +
            y +
            '" width="' +
            (w - 5) +
            '" height="' +
            (h - 6) +
            '" rx="8" fill="none" stroke="' +
            c +
            '" stroke-width="2"/>') +
        group(last ? left : size, (k) =>
          point(
            x + w / 2 + ((k % 3) - 1) * Math.min(13, w / 4),
            y + 12 + Math.floor(k / 3) * 16,
            5,
            c,
          ),
        )
      )
    }),
  )
}
function division(i, b) {
  if (i === 129) {
    const left = S.left ?? 3
    return panel(
      'Grupos de 6',
      groups(6, 3, left, false) + big('3 grupos de 6 e sobram ' + left),
      step('left', 'Sobra', left, 0, 7) +
        note(
          left >= 6
            ? 'Com ' + left + ' ainda dá para fazer um grupo de 6.'
            : 'Com ' + left + ' não dá para fazer outro grupo de 6.',
        ),
    )
  }
  const q = i === 130 ? 14 : 3
  return panel(
    'Grupos de ' + b,
    groups(b, q, b, S.reg) + big(q + ' grupos de ' + b + ' e sobram ' + b),
    btn('Fazer mais um grupo', change('reg', !S.reg), S.reg),
  )
}
function radiusModel(i) {
  const r = S.r ?? 1,
    h = S.h ?? 1,
    v = i === 90,
    // As medidas da pergunta ficam com “?” até a criança responder.
    asked = !win && r === 2 && (!v || h === 0.5)
  function cyl(x, w, y, c) {
    return (
      '<g fill="' +
      c +
      '" fill-opacity=".15" stroke="' +
      c +
      '" stroke-width="2"><path d="M' +
      (x - w) +
      ',' +
      (94 - y) +
      'v' +
      2 * y +
      'a' +
      w +
      ' ' +
      w * 0.24 +
      ' 0 0 0 ' +
      2 * w +
      ' 0v-' +
      2 * y +
      '"/><ellipse cx="' +
      x +
      '" cy="' +
      (94 - y) +
      '" rx="' +
      w +
      '" ry="' +
      w * 0.24 +
      '"/></g>' +
      line(x, 94 - y, x + w, 94 - y, c)
    )
  }
  return panel(
    'Antes e depois',
    svg(
      v
        ? cyl(94, 40, 36, blue) + cyl(282, 40 * r, 36 * h, teal)
        : circle(93, 95, 37, blue) +
            circle(280, 95, 37 * r, teal) +
            line(280, 95, 280 + 37 * r, 95, teal),
    ),
    step('r', 'Raio ×', r, 0.5, 2, 0.5) +
      (v ? step('h', 'Altura ×', h, 0.5, 2, 0.5) : '') +
      duo(
        v ? 'Base ×' : 'Área ×',
        asked && !v ? '?' : fmt(r * r),
        v ? 'Volume ×' : 'Contorno ×',
        asked ? '?' : fmt(v ? r * r * h : r),
      ),
  )
}
function planeArt(lo, hi, ymin, ymax, fn, click = 'setPlot') {
  const scale = Math.min(318 / (hi - lo), 145 / (ymax - ymin)),
    x0 = 200 - ((lo + hi) * scale) / 2,
    y0 = 94 + ((ymax + ymin) * scale) / 2,
    X = (x) => x0 + x * scale,
    Y = (y) => y0 - y * scale
  const axes =
    group(
      hi - lo + 1,
      (k) =>
        line(X(k + lo), Y(ymin), X(k + lo), Y(ymax), '#d9dce8', 1) +
        ((k + lo) % 2 ? '' : txt(X(k + lo), Y(ymin) + 17, k + lo)),
    ) +
    group(
      ymax - ymin + 1,
      (k) =>
        line(X(lo), Y(k + ymin), X(hi), Y(k + ymin), '#d9dce8', 1) +
        ((k + ymin) % 2 ? '' : txt(X(lo) - 17, Y(k + ymin) + 4, k + ymin)),
    ) +
    line(X(lo), Y(0), X(hi), Y(0), '#6a7897', 2) +
    line(X(0), Y(ymin), X(0), Y(ymax), '#6a7897', 2) +
    txt(X(hi) + 16, Y(0) + 5, 'x') +
    txt(X(0) + 10, Y(ymax) - 6, 'y')
  return (
    '<svg class="model plane" viewBox="0 0 400 190" aria-label="Plano de coordenadas. Use também os controles abaixo." onclick="' +
    click +
    '(event,' +
    [scale, x0, y0, lo, hi, ymin, ymax] +
    ')">' +
    axes +
    fn(X, Y) +
    '</svg>'
  )
}
function setPlot(e, s, ox, oy, lo, hi, bot, top) {
  if (win || review) return
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    e.currentTarget.getScreenCTM().inverse(),
  )
  const tune = (x, a, b) => Math.max(a, Math.min(b, Math.round(x * 2) / 2))
  edit({ x: tune((p.x - ox) / s, lo, hi), y: tune((oy - p.y) / s, bot, top) })
}
function coordinate(i, j) {
  const reflect = i === 2 && j === 4,
    k = i === 2 && j === 7,
    room = i === 7,
    neg = i === 2 && (j === 5 || reflect),
    lo = neg ? -6 : i === 2 && j === 2 ? -2 : 0,
    hi = neg ? 6 : j === 3 ? 13 : 10,
    top = j === 3 ? 13 : hi
  const x = S.x ?? (i === 69 ? 1 : 3),
    y = k ? 9 : (S.y ?? (i === 69 ? 1 : 4)),
    pts = room
      ? [
          [1, 1],
          [3, 4],
          [6, 2],
        ]
      : i === 69
        ? [
            [0, 0],
            [4, 0],
            [4, 3],
          ]
        : [
            [
              [1, 2],
              [3, 6],
              [5, 10],
            ],
            [
              [0, 0],
              [6, 0],
              [6, 8],
            ],
            [
              [1, 1],
              [4, 5],
            ],
            [
              [2, 3],
              [5, 8],
            ],
            [
              [1, 1],
              [4, 1],
              [1, 5],
            ],
            [
              [0, 3],
              [4, 0],
              [0, -3],
              [-4, 0],
            ],
            [
              [0, 6],
              [5, 5],
              [3, 4],
            ],
            [
              [0, 1],
              [2, 5],
              [x, 9],
            ],
            [],
            [
              [0, 1],
              [2, 3],
              [x, y],
            ],
          ][j]
  const a = pts.map(([u, v]) => [reflect && S.ry ? -u : u, reflect && S.rx ? -v : v]),
    lineAB = (X, Y, p, q, c) => line(X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), c, 2)
  const draw = planeArt(
    lo,
    hi,
    lo,
    top,
    (X, Y) => {
      let b = ''
      if (i === 69 || (i === 2 && [1, 4, 5].includes(j)))
        b += poly(a.map(([u, v]) => X(u) + ',' + Y(v)).join(' '), teal)
      if (i === 2 && [0, 7, 9].includes(j)) b += lineAB(X, Y, a[0], a[2], teal)
      if (i === 2 && j === 2)
        b +=
          lineAB(X, Y, a[0], a[1], teal) +
          (S.showSq
            ? poly(
                [
                  [1, 1],
                  [4, 5],
                  [8, 2],
                  [5, -2],
                ]
                  .map(([u, v]) => X(u) + ',' + Y(v))
                  .join(' '),
                teal,
              )
            : '')
      if (i === 2 && j === 3) b += lineAB(X, Y, a[0], [x, y], teal)
      if (i === 69) b += a.map((t) => lineAB(X, Y, t, [x, y], '#d28595')).join('')
      if (room && j) b += lineAB(X, Y, a[0], [x, y], '#d28595')
      b += a
        .map(([u, v], j) => point(X(u), Y(v), 4, blue) + txt(X(u) + 10, Y(v) - 4, letters[j]))
        .join('')
      if (!reflect && !k && j !== 9) b += point(X(x), Y(y), 5, pink)
      return b
    },
    reflect ? 'noPlot' : 'setPlot',
  )

  const controls = reflect
    ? flex(
        btn('Refletir no eixo x', change('rx', !S.rx), S.rx) +
          btn('Refletir no eixo y', change('ry', !S.ry), S.ry),
      )
    : flex(num('x', k ? 'k' : 'x', x, lo, hi, 0.5) + (k ? '' : num('y', 'y', y, lo, top, 0.5)))
  const noteP = a
    .map(([u, v], t) => letters[t] + ' (' + (fmt(u) + ', ' + fmt(v)).replaceAll('-', '−') + ')')
    .join(' · ')
  const tail =
    i === 2 && j === 2
      ? btn(
          S.showSq ? 'Ver só o lado' : 'Completar quadrado',
          change('showSq', !S.showSq),
          S.showSq,
        )
      : room
        ? j === 2
          ? note('Distância até A: ' + fmt(Math.hypot(x - 1, y - 1)))
          : ''
        : reflect || k
          ? ''
          : j === 3
            ? big('O meio fica em (' + fmt((x + 2) / 2) + '; ' + fmt((y + 3) / 2) + ')')
            : j === 9 || (i === 2 && j === 0)
              ? note('Os três estão na mesma reta?')
              : note(
                  'Distância do marcador até ' +
                    a
                      .map(([u, v], k) => letters[k] + ' ' + fmt(Math.hypot(u - x, v - y)))
                      .join(' / '),
                )
  return panel(
    reflect ? 'Reflita a figura' : 'Toque na malha para mover o marcador',
    draw + note(noteP),
    controls + tail,
  )
}
function noPlot() {}
function intersection(n) {
  const a = 2,
    b = n[1],
    x = S.x ?? 1,
    y = S.y ?? 2

  const plot = planeArt(-2, 7, -2, 7, (X, Y) => {
    const p = (c, d, t, w) => {
      const u = Math.max(-2, (d - 14) / c),
        v = Math.min(7, (d + 4) / c)
      return line(X(u), Y((d - c * u) / 2), X(v), Y((d - c * v) / 2), t, w)
    }
    return p(2, 8, pink, 6) + p(a, b, teal, 2.5) + point(X(x), Y(y), 5, blue)
  })
  return panel(
    'Toque no plano ou mude x e y',
    plot +
      duo('x + y = 4', 'Soma ' + fmt(x + y), a + 'x + 2y = ' + b, 'Soma ' + fmt(a * x + 2 * y)),
    flex(num('x', 'x', x, -2, 7, 0.5) + num('y', 'y', y, -2, 7, 0.5)),
  )
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, stored, completed, labs } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = get('readagain').hidden = !narracao
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  for (const k of labs ?? []) if (data[k]) activeLabs.add(k)
  port.onmessage = (event) => result(event.data)
  menu()
})
