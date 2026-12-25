function perimeter(a, b) {
  const w = b * 37,
    h = a * 37,
    x = 200 - w / 2,
    y = 135 - h / 2,
    p = [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    m = [b, a, b, a],
    s = S.pa || []
  tip = 'Imagine que uma fita passa por toda a borda. Some cada lado uma única vez.'
  const art =
    '<svg viewBox="0 0 400 270" class="outlineFig"><rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" fill="var(--ground)"/>' +
    p
      .map(([X, Y], k) => {
        const [u, v] = p[(k + 1) % 4]
        return (
          line(X, Y, u, v, s.includes(k) ? 'var(--berry)' : '#a7b6c9', 7) +
          txt((X + u) / 2 + [0, 32, 0, -32][k], (Y + v) / 2 + [-9, 6, 21, 6][k], m[k] + ' cm')
        )
      })
      .join('') +
    '</svg>'
  return panel(
    'Contorne o retângulo',
    art +
      flex(
        ['Topo', 'Direita', 'Base', 'Esquerda']
          .map((x, k) => btn(x, "mark('pa'," + k + ')', s.includes(k)))
          .join(''),
      ),
    big(
      s.length
        ? s.map((k) => m[k]).join(' + ') + ' = ' + sum(s.map((k) => m[k])) + ' cm'
        : 'Marque os lados',
    ),
  )
}
// Só as duas primeiras semanas aparecem: com a data pedida no desenho, bastaria ler a coluna.
function calendar(v) {
  const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
    first = D.q.startsWith('Hoje é terça') ? 1 : 0,
    last = 13 - first
  v = Math.min(v, last)
  return panel(
    'As duas primeiras semanas · hoje é o dia 0',
    '<div class="cal">' +
      days.map((x) => '<b>' + x + '</b>').join('') +
      '<span></span>'.repeat(first) +
      range(last + 1)
        .map((k) =>
          btn(
            k,
            'edit({v:' + k + '})',
            v === k,
            k % 7 === 0 ? 'style="border-color:var(--berry)"' : '',
          ),
        )
        .join('') +
      '</div>',
    flex(
      btn('− 7 dias', 'edit({v:' + (v - 7) + '})', false, v < 7 ? 'disabled' : '') +
        big(days[(first + v) % 7] + ' · dia ' + v) +
        btn('+ 7 dias', 'edit({v:' + (v + 7) + '})', false, v + 7 > last ? 'disabled' : ''),
    ),
  )
}
function wheel() {
  const s = S.pa || [],
    p = (k) => [200 + 84 * Math.sin((k * Math.PI) / 4), 95 - 84 * Math.cos((k * Math.PI) / 4)]
  tip = 'Os dois setores com estrela dão prêmio. Marque os demais e compare com os oito setores.'
  return panel(
    '★ Prêmio · marque os setores sem prêmio',
    svg(
      range(8)
        .map(
          (k) =>
            '<path fill="' +
            (s.includes(k) ? 'var(--berry)' : k < 2 ? '#ffc02e' : 'var(--ground)') +
            '" stroke="white" stroke-width="2" d="M200 95L' +
            p(k) +
            'A84 84 0 0 1 ' +
            p(k + 1) +
            'Z"/><text x="' +
            (200 + 54 * Math.sin(((k + 0.5) * Math.PI) / 4)) +
            '" y="' +
            (101 - 54 * Math.cos(((k + 0.5) * Math.PI) / 4)) +
            '" text-anchor="middle" style="fill:' +
            (s.includes(k) ? 'white' : '#142047') +
            '">' +
            (k < 2 ? '★' : k + 1) +
            '</text>',
        )
        .join(''),
    ) +
      flex(
        range(8)
          .map((k) =>
            btn(
              k < 2 ? '★' : k + 1,
              "mark('pa'," + k + ')',
              s.includes(k),
              'aria-label="Setor ' + (k + 1) + '"',
            ),
          )
          .join(''),
      ),
    big(s.length + ' / 8'),
  )
}
function sticks(u) {
  tip = 'O lado entre dois quadrados é usado pelas duas figuras. Conte esse palito só uma vez.'
  const x = 200 - u * 33
  return panel(
    'Observe os lados compartilhados',
    svg(
      range(u + 1)
        .map(
          (k) =>
            line(x + 66 * k, 60, x + 66 * k, 126, k && k < u ? '#d46312' : 'var(--berry)', 7) +
            (k === u
              ? ''
              : [60, 126]
                  .map((y) => line(x + 66 * k + 5, y, x + 66 * k + 61, y, 'var(--berry)', 7))
                  .join('')),
        )
        .join(''),
    ),
    step('u', 'Quadrados', u, 1, 6),
  )
}
function addition(a, b, v) {
  tip = 'Comece pela direita. A cada dez unidades, passe uma dezena à próxima coluna.'
  const ar = [0, 1, 2, 3],
    c = (k) => Math.floor(((a % 10 ** k) + (b % 10 ** k)) / 10 ** k),
    d = (x, k) => Math.floor(x / 10 ** k) % 10
  return panel(
    'Investigue as trocas por coluna',
    flex(
      ar
        .reverse()
        .map((k) =>
          btn(
            ['U', 'D', 'C', 'Mil'][k] +
              '<br><small>+' +
              c(k) +
              '</small><br>' +
              d(a, k) +
              '<br>' +
              d(b, k) +
              '<br>━<br>' +
              (S.cols?.includes(k) ? d(a + b, k) : '?'),
            'edit({v:' + k + ',cols:[...new Set([...(S.cols||[]),' + k + '])]})',
            v === k,
          ),
        )
        .join(''),
    ) + big(d(a, v) + ' + ' + d(b, v) + ' + ' + c(v) + ' = ' + (d(a, v) + d(b, v) + c(v))),
    flex('Passa para a esquerda · ' + c(v + 1)),
  )
}
function compareBlocks() {
  tip = 'Mude a profundidade e observe de frente. Depois, confira de cima.'
  const v = S.face || 0,
    u = S.u || 1
  return panel(
    'Mesmo perfil, volumes diferentes?',
    v === 0 ? blocks(3, u, 2) : grid(3, v === 1 ? 2 : u, () => '<span class="sq fill"></span>'),
    flex(
      ['Perspectiva', 'Frente', 'Topo']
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
  t.textContent = ok ? 'Isso! ' + bridges[game][3] : 'Reveja sua hipótese. ' + games[game][4]
  t.className = ok ? 'yes' : 'revise'
  document.querySelectorAll('.bridge button').forEach((b, i) => {
    b.setAttribute('aria-pressed', i === j)
  })
  if (ok) {
    book.notes[game].solved = true
    save()
  }
}
function wrong() {
  if (!options.length && !Number.isFinite(number(ans))) return onlyNumber()
  const specific = D.fb?.[options.indexOf(ans)]
  if (specific) return specific
  const n = number(ans),
    [a, b] = D.q.match(/\d+/g)?.map(Number) || []
  if (D.t === 'perimetro' && n === a * b)
    return 'Você contou a área. Siga apenas a borda e some os quatro lados.'
  if (D.t === 'area' && n === 2 * (a + b))
    return 'Essa é a medida do contorno. Conte os quadradinhos dentro dele.'
  if (D.t === 'probabilidade')
    return 'O denominador representa todas as peças, inclusive as do tipo A.'
  if (D.t === 'mdc' && n > 0 && a % n === 0 && b % n === 0)
    return 'Esse divisor funciona para os dois. Existe um maior?'
  if (D.t === 'divisao-euclidiana' && Number.isInteger(n))
    return a - 7 * n < 0
      ? 'O produto ultrapassa o dividendo. Teste um quociente menor.'
      : 'Ainda cabem grupos de sete. Aumente o quociente.'
  if (D.t === 'equacao' && Number.isFinite(n))
    return 'Com esse valor, o lado esquerdo fica em ' + (3 * n + b) + '. Compare os dois pratos.'
  if (D.i === 20)
    return 'Considere só os lançamentos desta amostra. Conte os que têm a soma pedida.'
  return D.hint || tip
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
  if (D.kind === 'justification' && !win && !review)
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<button class="oral" onclick="ans=\'Expliquei em voz alta\';save();verify()">Expliquei em voz alta</button>',
    )
  const input = get('num')
  if (input) {
    const frac =
      D.t === 'probabilidade' ||
      [7, 8, 9, 10, 19, 20].includes(D.i) ||
      ([1, 2].includes(D.i) && D.j === 1)
    input.placeholder = frac ? 'Ex. 1/2' : 'Digite sua resposta'
    if (!frac && D.i !== 13) input.inputMode = 'decimal'
  }
}
function equivalent(x, y) {
  const raw = plain(x).replace(',', '.')
  if (!Number.isFinite(number(raw)) || raw.length > 40) return false
  if (raw.includes('/') && !raw.includes('.')) {
    const [a, b] = raw.split('/').map(BigInt)
    if (String(y).includes('/')) {
      const [c, d] = String(y).split('/').map(BigInt)
      return a * d === b * c
    }
    if (Number.isInteger(y)) return a === BigInt(y) * b
  }
  return Math.abs(number(x) - number(y)) <= Number.EPSILON * Math.max(1, Math.abs(number(y)))
}
function weighted(w, k = 'pa') {
  return (
    '<div class="strip2 weighted">' +
    w
      .map((n, j) =>
        btn(
          n,
          "mark('" + k + "'," + j + ')',
          S[k]?.includes(j),
          'aria-label="Trecho ' + (j + 1) + ', tamanho ' + n + '" style="flex:' + n + '"',
        ),
      )
      .join('') +
    '</div>'
  )
}
function ribbon(whole, n, i, j, t, v) {
  const unit =
    i === 0
      ? [' cm', ' faixas', ' pedras', ' km', ' mL', ' m'][j]
      : i === 1
        ? ' livros'
        : i === 2
          ? ' sementes'
          : t === 'fracoes'
            ? ' cm'
            : ''
  const inc = whole === 300 ? 25 : t === 'porcentagem' ? 5 : 1,
    m = S.pa?.length || 0
  tip =
    t === 'porcentagem'
      ? '25% representa uma das quatro partes iguais. Teste um valor que, repetido quatro vezes, recompõe o total.'
      : 'Ajuste o valor por parte até que as ' +
        n +
        ' partes juntas formem ' +
        whole +
        unit +
        '. Depois marque as partes pedidas.'
  const diff = whole - v * n
  const bar =
    '<div class="measureLine"><span>' +
    whole +
    unit +
    '</span></div><div class="strip2 ribbon">' +
    range(n)
      .map((k) =>
        btn(
          v || '?',
          "mark('pa'," + k + ')',
          S.pa?.includes(k),
          'aria-label="Parte ' + (k + 1) + ' de ' + n + '"',
        ),
      )
      .join('') +
    '</div>'
  const result = v
    ? diff > 0
      ? 'Faltam ' + diff + unit
      : diff < 0
        ? 'Passou ' + -diff + unit
        : '✓ Total exato'
    : 'Use + para testar'
  return panel(
    t === 'porcentagem' ? 'Cada trecho vale 25%' : 'Divida em ' + n + ' partes iguais',
    bar +
      '<div class="reading">' +
      (m
        ? m + ' de ' + n + ' marcadas' + (v ? ' · ' + m * v + unit : '')
        : 'Toque para marcar as partes') +
      '</div>',
    step('v', 'Valor por parte', v, 0, whole, inc) +
      '<div class="experiment"><strong>' +
      n +
      ' × ' +
      v +
      ' = ' +
      v * n +
      '</strong><span>' +
      result +
      '</span></div>',
  )
}
function simplify() {
  tip =
    'Cada coluna agrupa três partes de quinze. Quantas colunas completas você pode formar com seis partes?'
  const marked = S.pa || []
  return panel(
    'Marque 6 partes e compare',
    grid(5, 3, (k) =>
      btn('', "mark('pa'," + k + ')', marked.includes(k), 'aria-label="Parte ' + (k + 1) + '"'),
    ) +
      big(marked.length + ' / 15') +
      strip(5, 'pb') +
      big((S.pb?.length || 0) + ' / 5'),
    flex('Cada coluna completa vale um quinto.'),
  )
}
function measures(j) {
  const v = S.test ?? [8, 30, 20][j],
    a = j === 0 ? 7 : j === 1 ? v : 7,
    b = v,
    w = Math.min(255, (122 * b) / a),
    h = (w * a) / b,
    x = 200 - w / 2,
    y = 85 - h / 2
  tip = [
    'A largura fica em 7 m. Ajuste o comprimento até que a área seja 84 m².',
    'A fita percorre quatro lados iguais. Multiplique a medida de um deles por quatro.',
    'Some as duas áreas. Elas se encostam sem ocupar o mesmo espaço.',
  ][j]
  if (j === 2)
    return panel(
      'Junte sem sobrepor',
      svg(
        '<rect x="44" y="32" width="130" height="122" rx="4" fill="var(--edge)"/><rect x="' +
          (S.join ? 174 : 190) +
          '" y="32" width="175" height="122" rx="4" fill="#ffc648"/>' +
          txt(109, 98, '26 cm²') +
          txt(S.join ? 261 : 277, 98, '35 cm²'),
      ),
      btn(S.join ? 'Separar' : 'Juntar', 'edit({join:!S.join})'),
    )
  const shape =
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" fill="var(--ground)" stroke="var(--berry)" stroke-width="4"/>'
  return panel(
    j ? 'Moldura quadrada' : 'Canteiro retangular',
    svg(
      shape +
        txt(x - 31, 92, a + (j ? ' cm' : ' m')) +
        txt(200, y + h + 26, v + (j ? ' cm' : ' m')) +
        txt(200, 91, (j ? 4 : 7) * v + (j ? ' cm' : ' m²')),
    ),
    step('test', j ? 'Lado' : 'Comprimento', v, j ? 20 : 2, j ? 50 : 20) +
      big((j ? 'Perímetro · 4' : 'Área · 7') + ' × ' + v),
  )
}
function products(t, a, b) {
  const mul = t === 'multiplicar-decompor',
    v = S.test ?? (mul ? 2 : 150),
    r = a - b * v
  tip = mul
    ? 'Mantenha o primeiro fator e separe o segundo em dezena e unidades. Some os dois produtos.'
    : 'Aumente ou diminua o quociente até sobrar de zero a seis unidades.'
  if (mul)
    return panel(
      'Separe o segundo fator',
      big(a + ' × ' + b) +
        '<div class="splitBox"><b style="flex:10">' +
        a +
        ' × 10</b><b style="flex:' +
        v +
        '">' +
        a +
        ' × ' +
        v +
        '</b></div>' +
        big((10 + v === b ? '✓ ' : '') + '10 + ' + v + ' = ' + (10 + v)),
      step('test', 'Unidades', v, 1, 9) + big(a * 10 + ' + ' + a * v),
    )
  return panel(
    'Teste o quociente',
    big(a + ' ÷ ' + b) +
      big(b + ' × ' + v + ' = ' + b * v) +
      '<div class="reading">' +
      (r < 0
        ? 'Passou ' + -r
        : r >= b
          ? 'Sobram ' + r + ' · ainda cabe outro grupo'
          : '✓ Resto ' + r) +
      '</div>',
    step('test', 'Quociente', v, 130, 180) +
      flex(
        btn('− 10', 'edit({test:' + (v - 10) + '})', false, v < 140 ? 'disabled' : '') +
          btn('+ 10', 'edit({test:' + (v + 10) + '})', false, v > 170 ? 'disabled' : ''),
      ),
  )
}
get('audio').insertAdjacentHTML(
  'beforebegin',
  '<button id="pocket" onclick="diary()" aria-label="Diário de testes" title="Diário de testes"><svg viewBox="0 0 24 24"><rect x="5" y="3" width="16" height="18" rx="3"/><path d="M3 7h4M3 12h4M3 17h4M11 8h6M11 12h4"/></svg></button>',
)

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, stored, completed, labs } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = get('readagain').hidden = !narracao
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  for (const k of labs ?? []) if (data[k]) activeLabs.add(data[k].i)
  port.onmessage = (event) => result(event.data)
  menu()
  // O "Treinar: jogo NN" da correção do simulado do Inventor abre direto no jogo.
  const pedido = event.data.jogo
  if (Number.isInteger(pedido) && pedido >= 1 && pedido <= games.length) resumeGame(pedido - 1)
})
