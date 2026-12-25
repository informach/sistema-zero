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
  if (!j)
    return panel(
      'As seis peças',
      flex(
        pieces
          .map((p, k) =>
            btn('P' + (k + 1) + ' · ' + p.celulas.length, 'edit({v:' + k + '})', k === (S.v || 0)),
          )
          .join(''),
      ) +
        blocks(
          3,
          3,
          2,
          range(18).map((k) =>
            pieces[S.v || 0].celulas.some(([x, y, z]) => x + 3 * y + 9 * z === k)
              ? (S.v || 0) + 1
              : 0,
          ),
        ),
    )
  if (j === 2) return compareBlocks()
  const ar = S.ar || Array(18).fill(0),
    sel = S.sel || 1
  for (const [k, p] of pieces.entries()) {
    const cells = ar.flatMap((v, i) =>
      v === k + 1 ? [[i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)]] : [],
    )
    if (!matches(cells, p.celulas)) {
      ready =
        cells.length !== p.celulas.length
          ? 'Confira a quantidade de cubos da peça ' + (k + 1) + '.'
          : 'A forma da peça ' + (k + 1) + ' mudou. Veja o modelo e tente girá-lo.'
      break
    }
  }
  detail = 'As seis peças cobrem o bloco 3 × 3 × 2 sem buracos nem sobreposições.'
  return panel(
    'Escolha uma peça',
    flex(
      pieces
        .map((p, k) =>
          btn(
            'P' + (k + 1) + ' · ' + ar.filter((n) => n === k + 1).length + '/' + p.celulas.length,
            'edit({sel:' + (k + 1) + ',piece:null,spot:0,preview:true,rot:false})',
            sel === k + 1,
            'style="border-color:' + p.cor + '"',
          ),
        )
        .join(''),
    ) +
      (S.preview || !ar.some(Boolean) ? viewPiece(sel - 1) : blocks(3, 3, 2, ar)) +
      flex(
        [0, 1]
          .map(
            (z) =>
              '<div class=layer>' +
              (z ? 'Topo' : 'Base') +
              grid(3, 3, (k) => {
                const m = k + 9 * z
                return layerCell(m, ar, z, k)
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
  const v = S.face || 0,
    u = S.u || 1
  return panel(
    'Olhe de frente e de cima',
    v === 0 ? blocks(2, u, 1) : grid(2, v === 1 ? 1 : u, () => '<span class="sq fill"></span>'),
    flex(
      ['Inteira', 'De frente', 'De cima']
        .map((x, k) => btn(x, 'edit({face:' + k + '})', v === k))
        .join(''),
    ) + step('u', 'Fileiras', u, 1, 3),
  )
}
const order = (g) => (g * 19 + Math.floor(g / 3) + 1) % 2
const reasons = [
  [
    'Uma pessoa fica parada, e as outras quatro trocam de lugar.',
    'Cada giro da mesa conta como uma ordem nova.',
    'Ler a roda ao contrário dá sempre a mesma ordem.',
  ],
  [
    'O 0 já foi usado, então sobram o 1 e o 2.',
    'O 0 pode aparecer de novo no fim.',
    'Uma senha não pode começar com 0.',
  ],
  [
    'Tirei Debinha e contei cada dupla das outras quatro uma vez só.',
    'Trocar a ordem dos dois nomes dá outra dupla.',
    'Uma pessoa pode fazer dupla com ela mesma.',
  ],
  [
    'O 12 está nas duas listas, mas só conta uma vez.',
    'O 12 conta duas vezes, porque é múltiplo dos dois.',
    'Nenhum número está nas duas listas.',
  ],
  [
    'Se cada caixa tivesse no máximo 3, só caberiam 12 fichas.',
    'Achei um jeito de arrumar que dá certo.',
    'Nenhuma caixa pode ficar vazia.',
  ],
  [
    'Cada cumprimento tem duas pessoas e foi contado duas vezes.',
    'Cada cumprimento tem uma pessoa só.',
    'Trocar a ordem dos nomes dá outro cumprimento.',
  ],
  [
    'Um caso só já basta para derrubar a frase.',
    'É preciso testar todos os números.',
    'Um caso que dá certo já prova a frase.',
  ],
  [
    'Uma pessoa atrasada já deixa a frase falsa.',
    'Todas as pessoas precisam se atrasar.',
    'Uma pessoa que chegou cedo já deixa a frase verdadeira.',
  ],
  [
    'Os copos para cima mudam de 2 em 2 ou ficam iguais.',
    'Basta virar duas vezes o mesmo par.',
    'Virar dois copos sempre troca par por ímpar.',
  ],
  [
    'Cada jogada tira um número par da soma.',
    'O último número é sempre a soma do começo.',
    'A cada jogada, a soma troca de ímpar para par.',
  ],
  [
    'A distância até o destino precisa ser múltipla de 5.',
    'Dá para chegar a qualquer número maior que 8.',
    'Só importa se o 8 é par ou ímpar.',
  ],
  [
    'O 10 é o maior número que divide 20 e também divide 30.',
    'Todo número que divide uma tira serve para a outra.',
    'O primeiro pedaço que dá certo é sempre o maior.',
  ],
  [
    'A segunda metade é só do que sobrou.',
    'As duas metades são da coleção do começo.',
    'Perder duas metades acaba com tudo.',
  ],
  [
    'Os dois sobem igual, então a diferença não muda.',
    'O que começa mais barato fica mais caro depois.',
    'Preços que sobem sempre se encontram.',
  ],
  [
    'Dois números ao quadrado dão 49, mas a medida é positiva.',
    'Um lado pode ter medida negativa.',
    'Só um número ao quadrado dá 49.',
  ],
  [
    'Um quadrado nunca é negativo, mas pode ser 0.',
    'O menor valor aparece sempre com x = 0.',
    'Com x negativo, o quadrado fica negativo.',
  ],
  [
    'A produção depende das máquinas e também do tempo.',
    'Só o número de máquinas importa.',
    'Com mais máquinas, o tempo também precisa aumentar.',
  ],
  [
    'O segundo desconto é sobre o preço que já baixou.',
    'Dá para somar, porque os dois são descontos.',
    'Todo desconto é sobre o preço do começo.',
  ],
  [
    'Achei o meio dos primeiros números e o meio dos segundos.',
    'Peguei a metade da distância, sem contar de onde saí.',
    'Somei os números dos dois pontos.',
  ],
  [
    'No mesmo momento, altura e sombra crescem pelo mesmo número.',
    'Sombra maior é sinal de poste mais baixo.',
    'Somei a diferença das sombras à altura.',
  ],
  [
    'O triângulo menor tem a metade de cada lado do maior.',
    'Os dois triângulos têm a mesma base.',
    'O ponto do meio divide o lado em três partes.',
  ],
  [
    'Um quadrado e um retângulo de 1 por 3 têm os mesmos ângulos.',
    'Com ângulos iguais, os lados sempre combinam.',
    'Dois retângulos têm sempre a mesma forma.',
  ],
  [
    'A largura e a altura crescem 3 vezes cada uma.',
    'O contorno e a área crescem sempre igual.',
    'Só a base muda a área.',
  ],
  [
    'O raio entra duas vezes na conta da base.',
    'A altura também dobra.',
    'O raio entra uma vez só na conta.',
  ],
  [
    'A fileira de trás tem 3 colunas com 2 cubos cada.',
    'A vista de frente mostra também a fileira de trás.',
    'Cada coluna ganha só um cubo.',
  ],
]
function reasonOrder(g) {
  const n = (g * 7 + Math.floor(g / 4) + 2) % 3
  return [n, (n + 1) % 3, (n + 2) % 3]
}
function bridge() {
  const [q, a, b] = bridges[game],
    k = order(game)
  return (
    '<section class="bridge"><h3>Agora é com você</h3><p>' +
    q +
    '</p><div id="claim" class="flex">' +
    (k ? [b, a] : [a, b]).map((t, j) => btn(t, 'judge(' + j + ')')).join('') +
    '</div><p id="why" aria-live="polite"></p><div id="defend" hidden><h3>Qual frase explica a resposta?</h3>' +
    reasonOrder(game)
      .map((t) => btn(reasons[game][t], 'defend(' + t + ')'))
      .join('') +
    '<p id="proofFeedback" aria-live="polite"></p></div>' +
    finalPrompt() +
    '</section>'
  )
}
function syncFinal() {
  const n = book.notes[game],
    yes = n.tried === order(game) || n.solved,
    why = get('why'),
    fb = get('proofFeedback')
  get('claim')
    .querySelectorAll('button')
    .forEach((el, k) => {
      const on = k === (n.solved ? order(game) : n.tried)
      el.classList.toggle('on', on)
      el.setAttribute('aria-pressed', on)
      el.disabled = !!n.solved
    })
  why.textContent = yes ? '' : n.tried != null ? 'Ainda não. ' + prompts[game] : ''
  why.className = 'revise'
  get('defend').hidden = !yes
  get('defend')
    .querySelectorAll('button')
    .forEach((el, k) => {
      const on = reasonOrder(game)[k] === (n.solved ? 0 : n.reason)
      el.classList.toggle('on', on)
      el.setAttribute('aria-pressed', on)
      el.disabled = !!n.solved
    })
  fb.textContent = n.solved
    ? 'Desafio concluído! ' + bridges[game][3]
    : n.reason != null
      ? 'Essa frase não explica a resposta. ' +
        (n.missed > 1 ? bridges[game][3] + ' Que frase diz isso?' : prompts[game])
      : ''
  fb.className = n.solved ? 'yes' : 'revise'
  get('transferNote').hidden = !n.solved
  const next = library.querySelector('.panel > .flex .purple')
  if (next) next.hidden = !n.solved
}
function judge(j) {
  const n = book.notes[game]
  if (n.solved) return
  if (n.tried !== j) delete n.reason
  n.tried = j
  save()
  syncFinal()
  if (j === order(game)) {
    get('defend').scrollIntoView({ block: 'nearest' })
    get('defend').querySelector('button').focus({ preventScroll: true })
  }
}
function defend(t) {
  const n = book.notes[game]
  if (n.tried !== order(game) || n.solved) return
  n.reason = t
  n.missed = (n.missed || 0) + 1
  n.solved = t === 0
  save()
  syncFinal()
  get(n.solved ? 'transferNote' : 'proofFeedback').scrollIntoView({ block: 'nearest' })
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
  if (openQ() && !win && !review)
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<button class="oral" onclick="oralExplain()">Expliquei em voz alta</button>',
    )
  const input = get('num')
  if (input) {
    const frac = /fração|chance|probabilidade|litro|metros|razão/i.test(D.q) || !!D.lab
    input.placeholder = frac ? 'Número ou fração' : 'Digite sua resposta'
    // Sinal de menos e “nenhum” não existem no teclado só de números.
    if (D.t !== 'probabilidade' && ![20, 23].includes(D.i) && !(D.i >= 58 && D.i <= 65))
      input.inputMode = 'decimal'
  }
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
          'aria-label="Trecho ' + (j + 1) + ', peso ' + n + '" style="flex:' + n + '"',
        ),
      )
      .join('') +
    '</div>'
  )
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
    '" onchange="if(this.value!==\'\'&&this.validity.valid)nativeInput({' +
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
function bar(value, max = 100, label = '', shade = 'var(--berry)') {
  return (
    '<div class="meter" role="img" aria-label="' +
    esc(label) +
    '"><span style="width:' +
    Math.max(0, Math.min(100, (100 * value) / max)) +
    '%;background:' +
    shade +
    '"></span></div>'
  )
}
const readout = (label, value) => '<div class="readout">' + label + ' <b>' + value + '</b></div>'
const fmt = (x) => Number(x.toFixed(3)).toLocaleString('pt-BR'),
  letters = 'ABCDEFGHIJKLMNO',
  choice = (k, a, b) =>
    btn(a, 'edit({' + k + ':' + JSON.stringify(b).replaceAll('"', "'") + '})', S[k] === b),
  group = (a, f) => range(a).map(f).join(''),
  select = (k, v, l = v) => btn(l, "mark('" + k + "'," + v + ')', S[k]?.includes(v)),
  info = (l, x, m, c) =>
    readout(l, x) +
    bar(
      typeof x === 'string' ? Number(x.replaceAll('.', '').replace(',', '.').replace('%', '')) : x,
      m,
      l,
      c,
    ),
  series = (arr, fn) => flex(arr.map(fn).join('')),
  blue = '#147eaa',
  pink = '#c3376d',
  gold = '#ffbc28',
  teal = '#138875'
// Perguntas abertas têm uma parte que a tela confere (`pede`) antes de comparar o texto.
function askedFields() {
  if (!D.pede) return ''
  if (review) return flex(D.pede.map(({ l }, k) => readout(l, esc(S.asked[k]))).join(''))
  return D.pede
    .map(({ l, o }, k) =>
      o
        ? '<label>' +
          l +
          '</label>' +
          flex(
            o
              .map((x, n) =>
                btn(
                  x,
                  'pickAsked(this,' + k + ',' + n + ')',
                  S.asked?.[k] === x,
                  'aria-pressed="' + (S.asked?.[k] === x) + '"',
                ),
              )
              .join(''),
          )
        : (l.length > 26 ? '<label>' + l + '</label>' : '') +
          flex(
            '<label class="field">' +
              (l.length > 26 ? 'Resposta' : l) +
              '<input inputmode="text" autocomplete="off" aria-label="' +
              esc(l) +
              '" value="' +
              esc(S.asked?.[k] ?? '') +
              '" oninput="keepAsked(' +
              k +
              ',this.value)"></label>',
          ),
    )
    .join('')
}
function keepAsked(k, v) {
  S.asked = D.pede.map((_, j) => (j === k ? v : (S.asked?.[j] ?? '')))
  save()
}
function pickAsked(el, k, n) {
  keepAsked(k, D.pede[k].o[n])
  for (const b of el.parentElement.children) {
    b.classList.toggle('on', b === el)
    b.setAttribute('aria-pressed', String(b === el))
  }
}
function sameValue(text, target) {
  const x = number(text),
    v = number(target),
    size = (/[.,](\d+)$/.exec(String(text).trim())?.[1] ?? '').length
  if (Math.abs(x - v) < 1e-9) return true
  const k = 10 ** size
  return size >= 3 && Math.round(x * k) === Math.round(v * k)
}
function askedMistake() {
  if (!D.pede || review) return ''
  const typed = D.pede.map((_, k) => String(S.asked?.[k] ?? '').trim()),
    same = (k, x, v) => (D.pede[k].o ? x === v : sameValue(x, v)),
    empty = typed.findIndex((x, k) => (D.pede[k].o ? !x : !Number.isFinite(number(x))))
  if (empty >= 0)
    return (
      'Antes de ' +
      (D.so ? 'conferir' : 'comparar') +
      (D.pede[empty].o ? ', responda: “' : ', escreva um número em “') +
      D.pede[empty].l +
      '”.'
    )
  let wrong = D.pede.findIndex(({ v }, k) => !same(k, typed[k], v))
  if (wrong < 0) return ''
  if (D.solto) {
    const left = D.pede.map(({ v }) => v)
    wrong = typed.findIndex((x) => {
      const hit = left.findIndex((v) => sameValue(x, v))
      if (hit >= 0) left.splice(hit, 1)
      return hit < 0
    })
    if (wrong < 0) return ''
  }
  const field = D.pede[wrong],
    known = field.e?.find(([v]) => same(wrong, typed[wrong], v)),
    slip = known ? known[1] : field.o ? field.d : typed[wrong] + ' ainda não serve. ' + field.d
  S.wrong = (S.wrong || 0) + 1
  // Sem texto para escrever, o segundo erro já mostra a explicação inteira.
  if (D.so && S.wrong % 2 === 0) S.told = fill(D.e)
  else S.told = slip === S.told ? hintPair()[1] || slip : slip
  save()
  return S.told
}
function sample() {
  const oral = ans === 'Expliquei em voz alta'
  return (
    '<div class="self"><div class="example"><b>Uma resposta possível</b><p>' +
    esc(D.e) +
    '</p></div><b>A sua resposta tem isto?</b>' +
    stepCriteria()
      .map((t, i) => '<p>' + esc(t) + '</p>' + flex(criterion(i, t, true) + criterion(i, t, false)))
      .join('') +
    (S.firstTry && S.firstTry !== String(ans) && S.firstTry !== 'Expliquei em voz alta'
      ? '<details class="example"><summary>Comparar com minha primeira ideia</summary><p>' +
        esc(S.firstTry) +
        '</p></details>'
      : '') +
    flex(btn(oral ? 'Explicar de novo' : 'Editar minha ideia', 'backToIdea()')) +
    '</div>'
  )
}
function criterion(i, t, ok) {
  const on = !!S[ok ? 'reviewed' : 'lacking']?.includes(i),
    label = ok ? 'Tem isto' : 'Falta isto'
  return btn(
    label,
    'markCriterion(this,' + i + ',' + ok + ')',
    on,
    'aria-pressed="' + on + '" aria-label="' + label + ' · ' + esc(t) + '"',
  )
}
function markCriterion(el, i, ok) {
  for (const key of ['reviewed', 'lacking']) S[key] = (S[key] || []).filter((n) => n !== i)
  S[ok ? 'reviewed' : 'lacking'].push(i)
  for (const b of el.parentElement.children) {
    b.classList.toggle('on', b === el)
    b.setAttribute('aria-pressed', String(b === el))
  }
  save()
}
// Cada parte pede uma marca, e o que falta leva de volta à ideia: sem isso, “não sei” valia estrela.
const criterionName = (i) => '“' + stepCriteria()[i].replace(/[.;]$/, '') + '”.'
function reviewGap() {
  const marked = [...(S.reviewed || []), ...(S.lacking || [])],
    open = stepCriteria().findIndex((_, i) => !marked.includes(i))
  if (open >= 0)
    return 'Falta marcar uma parte: ' + criterionName(open) + ' A sua resposta tem isto?'
  if (!S.lacking?.length) return ''
  return (
    'Ainda falta uma parte: ' +
    criterionName(Math.min(...S.lacking)) +
    ' Toque em “' +
    (ans === 'Expliquei em voz alta' ? 'Explicar de novo' : 'Editar minha ideia') +
    '” e complete.'
  )
}
function backToIdea() {
  const gap = S.lacking?.length ? criterionName(Math.min(...S.lacking)) : ''
  review = false
  S.reviewed = []
  S.lacking = []
  if (ans === 'Expliquei em voz alta') ans = ''
  draw()
  save()
  if (gap) msg('Complete a sua ideia: ' + gap)
  else repeatQ()
  get('written')?.focus()
}
function snapshots() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    comparison() +
    strategyPicker() +
    '<div class="saved">' +
    (n.backup?.id === id && !win ? btn('Recuperar antes de recomeçar', 'restoreBackup()') : '') +
    (tests.length
      ? '<div class="twotests">' +
        tests
          .map(
            (r, j) =>
              '<section><b>Teste ' +
              letters[j] +
              '</b><small>' +
              esc(fill(data[r.id].q, r.S).slice(0, 68)) +
              (fill(data[r.id].q, r.S).length > 68 ? '…' : '') +
              '</small><div class="trace">' +
              traceDisplay(r) +
              '</div>' +
              (r.ans ? '<small>Resposta · ' + esc(r.ans) + '</small>' : '') +
              (r.id === id && !win ? btn('Reabrir', 'restoreTest(' + j + ')') : '') +
              '</section>',
          )
          .join('') +
        '</div>'
      : '') +
    (!win ? '<button onclick="recordTest()">+ Guardar montagem atual</button>' : '') +
    '<small>Aqui ficam os dois últimos testes deste jogo. Dá para reabrir os da pergunta de agora.</small></div>'
  )
}
function recordTest() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    evidence = summaryEvidence()
  delete n.pick
  n.tests = [
    ...(n.tests || []),
    structuredClone({ id, S, ans, evidence, strategy: n.strategy }),
  ].slice(-2)
  save()
  if (get('records')) get('records').innerHTML = snapshots()
}
function solveAgain() {
  const b = book.notes[game]
  if (b) {
    b.solved = false
    delete b.tried
    delete b.reason
    delete b.missed
    delete b.final
  }
  replayGame()
}
function oralExplain() {
  if (ready) return msg(ready)
  if (!String(ans).trim()) ans = 'Expliquei em voz alta'
  save()
  verify()
}
function composePiece() {
  const sel = S.sel || 1,
    ar = S.ar || Array(18).fill(0),
    shape = S.piece ?? pieces[sel - 1].celulas,
    list = []
  for (let t = 0; t < 18; t++) {
    const x = t % 3,
      y = Math.floor(t / 3) % 3,
      z = Math.floor(t / 9)
    if (shape.some(([a, b, c]) => a + x >= 3 || b + y >= 3 || c + z >= 2)) continue
    const indexes = shape.map(([a, b, c]) => t + a + 3 * b + 9 * c)
    if (indexes.every((m) => !ar[m] || ar[m] === sel)) list.push(indexes)
  }
  return list
}
function fitPiece() {
  const list = composePiece(),
    sel = S.sel || 1,
    ar = S.ar || Array(18).fill(0)
  if (!list.length)
    return msg('Não há espaço nessa orientação. Gire ou tombe a peça e tente de novo.')
  const target = list[(S.spot || 0) % list.length]
  edit({
    ar: ar.map((n, i) => (target.includes(i) ? sel : n === sel ? 0 : n)),
    preview: false,
    spot: 0,
    undo: [...(S.undo || []), ar.slice()].slice(-30),
  })
}
function fitControls() {
  const sel = S.sel || 1,
    model = S.preview || !S.ar?.some(Boolean),
    spots = composePiece(),
    k = (S.spot || 0) % (spots.length || 1)
  return (
    flex(
      (model && pieces[sel - 1].celulas.length > 1
        ? btn('Girar', 'turnPiece(0)') + btn('Tombar', 'turnPiece(1)')
        : !model
          ? btn('Girar vista', 'edit({rot:!S.rot})')
          : '') +
        (model && spots.length > 1
          ? btn(
              'Posição ' + (k + 1) + '/' + spots.length,
              'edit({spot:' + ((k + 1) % spots.length) + '})',
            )
          : '') +
        (model && spots.length ? btn('Encaixar', 'fitPiece()', true) : '') +
        (S.undo?.length
          ? btn('Desfazer', 'edit({ar:S.undo.at(-1),undo:S.undo.slice(0,-1),preview:false,spot:0})')
          : ''),
    ) +
    (model
      ? spots.length
        ? 'A borda tracejada mostra onde a peça vai entrar.'
        : 'Sem espaço nessa posição. Tente outra orientação.'
      : '')
  )
}
function layerCell(m, ar, z, k) {
  const list = composePiece(),
    hit = (S.preview || !ar.some(Boolean)) && list[(S.spot || 0) % (list.length || 1)]?.includes(m)
  const css =
    (ar[m] ? 'color:white;background:' + pieces[ar[m] - 1].cor + ';' : '') +
    (hit ? 'outline:2px dashed var(--dark);outline-offset:-4px;' : '')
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
      (hit ? ', destino' : '') +
      '" style="' +
      css +
      '"',
  )
}
function enrich() {
  const el = get('board')
  el.querySelectorAll('button').forEach((b) => {
    if (b.disabled) return
    if (
      b.closest('.flex,.strip2,.lattice,.ord,.prod') &&
      !['+', '−'].includes(b.textContent) &&
      /mark\(|paint\(|swap\(|edit\(\{cells/.test(b.getAttribute('onclick'))
    )
      b.setAttribute('aria-pressed', String(b.classList.contains('on')))
  })
  const n = get('num')
  if (n) n.setAttribute('aria-label', D.label || 'Sua resposta')
  const text = get('written')
  if (text) text.maxLength = D.lab ? 1000 : D.limit
  const tr = get('tray')
  if (!win && !review)
    tr.insertAdjacentHTML(
      'afterbegin',
      '<button type="button" class="keep" onclick="quickSave()" aria-label="Guardar este teste no diário">+ Guardar teste</button>',
    )
  if (win) get('instruction').setAttribute('aria-live', 'polite')
}
function quickSave() {
  book.notes[game] ??= {}
  recordTest()
  addLiveTools()
  msg('Teste guardado. Mude uma condição e compare os resultados no diário.', 2)
}
function fitBoard() {
  const stage = document.querySelector('article'),
    left = () => stage.scrollHeight - stage.clientHeight
  if (win || review || left() <= 1) return
  get('play').classList.add('dense')
  // Se a coluna da resposta ainda passa do pé, os botões do diário vão para baixo do quadro, onde há lugar.
  const board = get('board'),
    tray = get('tray')
  if (
    left() > 1 &&
    tray.children.length &&
    board.offsetHeight + tray.offsetHeight + 40 < stage.clientHeight
  ) {
    board.insertAdjacentHTML('beforeend', flex(''))
    board.lastElementChild.append(...tray.children)
  }
}
window.addEventListener('resize', () => {
  if (!get('play').hidden) {
    get('play').classList.remove('dense')
    fitBoard()
  }
})
function turnPiece(axis) {
  const index = (S.sel || 1) - 1,
    model = S.piece ?? pieces[index].celulas
  const points = model.map(([x, y, z]) => (axis ? [x, -z, y] : [-y, x, z]))
  const remap = points.map((p) => p.map((v, i) => v - Math.min(...points.map((a) => a[i]))))
  edit({ piece: remap, spot: 0, preview: true, rot: false })
}
function viewPiece(index) {
  const shape = S.piece ?? pieces[index].celulas
  const [w, d, h] = range(3).map((j) => 1 + Math.max(...shape.map((p) => p[j])))
  return blocks(
    w,
    d,
    h,
    range(w * d * h).map((i) =>
      shape.some(([x, y, z]) => x + w * y + w * d * z === i) ? index + 1 : 0,
    ),
  )
}
function placeCube(m) {
  const ar = (S.ar || Array(18).fill(0)).slice(),
    sel = S.sel || 1
  const undo = [...(S.undo || []), ar.slice()].slice(-30)
  if (ar[m] === sel) ar[m] = 0
  else if (ar.filter((x) => x === sel).length >= pieces[sel - 1].celulas.length)
    return msg(
      'Você já usou todos os cubos desta peça. Selecione outra ou toque em um cubo da mesma peça para retirá-lo.',
    )
  else if (ar[m]) return msg('Esta posição já está ocupada. Retire primeiro o cubo da outra peça.')
  else ar[m] = sel
  edit({ ar, undo, preview: false })
}
function pieceButtons() {
  return fitControls()
}
function insertSymbol(x) {
  const n = get('num')
  n.focus()
  n.setRangeText(x, n.selectionStart, n.selectionEnd, 'end')
  ans = n.value
  save()
}
const box = (x, y, w, h, c = 'var(--berry)') =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + c + '"/>'
const point = (x, y, r = 5, c = 'var(--berry)') =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const chip = (s, c = 'var(--paper)') =>
  '<strong class="tile" style="background:' + c + '">' + s + '</strong>'
const num = (k, l, v, m = 0, M = 1000, inc = 1) => field(k, l, v, m, M, inc)
const swapView = (a, b) => toggleRow('view', [a, b], S.view || 0)
function resetTest() {
  if (!win && (S.touched || String(ans).trim())) {
    book.notes[game] ??= {}
    book.notes[game].backup = structuredClone({ id, S, ans })
    enter(id, true)
    msg('Etapa reiniciada. Abra o diário para recuperar a tentativa anterior.')
  } else enter(id, true)
}
// “Ouvir” lê a pergunta, o que está no quadro, as respostas para escolher e o recado.
function readQuestion(one) {
  const board = get('board'),
    labs = D.lab
      ? [...board.querySelectorAll('.cap,.field,.flex b,.readout,.formula')].map(
          (t) => t.innerText + ' ' + (t.querySelector('input')?.value || ''),
        )
      : [],
    choices = win ? [] : D.kind === 'ordering' ? D.order.map(({ label }) => label) : options,
    asked = win || review ? [] : (D.pede || []).flatMap(({ l, o }) => [l, ...(o || [])])
  say(
    [
      ask(),
      ...labs,
      ...asked,
      ...(D.prova && !win ? D.prova.mostra.map((k) => D.prova.certo[k]) : []),
      choices.length ? 'As respostas são: ' + choices.join('; ') : '',
      one && !win ? '' : get('instruction').innerText,
      review && !win ? 'Uma resposta possível: ' + D.e : '',
      ...(review && !win ? stepCriteria() : []),
      get('feedback').hidden ? '' : get('feedback').textContent,
    ]
      .filter(Boolean)
      .join('. ')
      .replaceAll('×', ' vezes ')
      .replaceAll('÷', ' dividido por ')
      .replaceAll('−', ' menos ')
      .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (e) =>
        e === '²'
          ? ' ao quadrado '
          : e === '³'
            ? ' ao cubo '
            : ' elevado a ' +
              [...e]
                .map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))
                .join('')
                .replace('-1', 'menos '),
      )
      .replaceAll('√', ' raiz de ')
      .replaceAll('π', ' pi ')
      .replaceAll('=', ' igual a ')
      .replaceAll('□', ' quadradinho '),
  )
}
function nativeInput(o) {
  const board = get('board'),
    el = document.activeElement,
    idx = [...board.querySelectorAll('input')].indexOf(el)
  edit(o)
  if (idx >= 0) board.querySelectorAll('input')[idx]?.focus({ preventScroll: true })
}
function comparison() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    '<aside class="compareNote"><strong>Compare os testes</strong><p>' +
    'Mude uma coisa por vez e veja o que acontece.' +
    '</p>' +
    (tests.length === 2
      ? '<label>Qual teste mostra melhor a sua ideia?</label>' +
        flex(
          ['Teste A', 'Teste B', 'Os dois']
            .map((s, j) =>
              btn(s, 'pickTest(' + j + ')', n.pick === j, 'aria-pressed="' + (n.pick === j) + '"'),
            )
            .join(''),
        )
      : '') +
    '</aside>'
  )
}
function pickTest(j) {
  const n = book.notes[game]
  n.pick = j
  save()
  get('records')
    .querySelectorAll('.compareNote button')
    .forEach((b, i) => {
      b.classList.toggle('on', i === j)
      b.setAttribute('aria-pressed', i === j)
    })
}
function finalPrompt() {
  const rows = book.notes[game]?.tests || []
  return (
    '<div id="transferNote" hidden><label>Como você verificou?</label><p>' +
    'Conte o que você testou antes de escolher.' +
    '</p>' +
    (rows.length ? '<small>Você pode consultar seus testes abaixo.</small>' : '') +
    '<textarea aria-label="Como você verificou?" maxlength="750" placeholder="Explique por escrito ou em voz alta." oninput="book.notes[game].final=this.value;save()">' +
    esc(book.notes[game]?.final) +
    '</textarea></div>'
  )
}
function finishFlags() {
  const cards = document.querySelectorAll('.stop')
  cards.forEach((b, g) => {
    const n = totalDone(g),
      done = !!book.notes[g]?.solved
    if (n === 3 && !book.retests[g]) {
      const label = done ? 'Desafio final concluído' : 'Desafio final pendente'
      b.querySelector('.disc').insertAdjacentHTML(
        'beforeend',
        '<span aria-hidden="true" title="' +
          label +
          '" class="flag ' +
          (done ? 'finished' : '') +
          '">' +
          (done ? '✓' : '!') +
          '</span>',
      )
      b.setAttribute('aria-label', b.getAttribute('aria-label') + ', ' + label)
    }
  })
  const score = document.querySelector('.score')
  const n = games.filter((_, g) => book.notes[g]?.solved).length
  if (score && n) {
    score.setAttribute(
      'aria-label',
      score.getAttribute('aria-label') + ', ' + n + ' desafios concluídos',
    )
    score.title = n + ' de 25 desafios finais concluídos'
  }
}
function addLiveTools() {
  const input = get('num')
  if (input) {
    if (D.lab && S.previous && ans === '' && !options.length)
      input.insertAdjacentHTML(
        'beforebegin',
        flex(
          btn('Usar de novo · ' + esc(String(S.previous).slice(0, 16)), 'fillAnswer(S.previous)'),
        ),
      )
    input.maxLength = 40
    input.placeholder =
      D.i === 23
        ? 'Número ou nenhum'
        : D.i === 20 && D.transfer
          ? 'Número ou nenhuma'
          : 'Sua resposta'
  }
  if (D.kind === 'pieces' && win) {
    const board = get('board')
    board.querySelector('.cap').textContent = 'Montagem concluída'
    ;[...board.childNodes].forEach((n) => {
      if (n.nodeType === 3) n.remove()
    })
  }
  if (!win && !review) {
    const prev = book.notes[game]?.tests || []
    if (prev.length) {
      const b = get('play').querySelector('[onclick="diary()"]')
      b.textContent = prev.length === 2 ? 'Comparar A e B' : 'Diário · 1 teste'
      b.setAttribute('aria-label', 'Diário de testes. ' + b.textContent)
    }
  }
  get('answer')
    .querySelectorAll('button')
    .forEach((b) => {
      if (options.includes(b.textContent))
        b.setAttribute('aria-pressed', String(ans === b.textContent))
    })
}

function summaryEvidence() {
  const b = get('board'),
    values = (sel) =>
      Array.from(b.querySelectorAll(sel), (x) => x.textContent.trim().replace(/\s+/g, ' ')).filter(
        Boolean,
      )
  const f = Array.from(
    b.querySelectorAll('input'),
    (x) => x.parentElement.innerText.trim() + ' ' + x.value,
  )
  const marked = values('.on')
  if (D.kind === 'ordering') return (S.seq || []).map((k) => D.order[k].label).join(' → ')
  if (S.graph) return '(' + (S.u ?? 1) + ', ' + (S.v ?? 1) + ') · ' + values('.eqrow').join(' / ')
  if (D.kind === 'pieces')
    return (
      'Base · ' +
      (S.ar || []).slice(0, 9).join(' ') +
      ' / Topo · ' +
      (S.ar || []).slice(9).join(' ')
    )
  const extra = values('.formula,.readout,.machine,.flex b,.eqpair>div')
  const proof = evidence()
  const text = [proof, ...f, ...extra, marked.length ? 'Marquei ' + marked.join(', ') : '']
    .filter(Boolean)
    .join(' · ')
  return text.length > 280
    ? text.slice(0, 277) + '…'
    : text || values('.cap')[0] || 'Estado inicial'
}
function traceDisplay(r) {
  return (
    (r.strategy != null ? '<b>' + strategyNames[r.strategy] + '</b><br>' : '') + esc(r.evidence)
  )
}
function normalizedAnswer() {
  // A criança escreve só o número que vai antes do π. O servidor confere a área.
  if (D.i === 47 && Number.isFinite(number(ans))) return (number(ans) * Math.PI).toFixed(4)
  return String(ans).trim().replaceAll('−', '-')
}
// A segunda dica continua a primeira. Depois dela, volta ao começo.
function learnHint() {
  const [first, second] = hintPair()
  S.tipped = S.tipped === 1 ? 2 : 1
  save()
  msg(S.tipped === 2 ? second : first)
}
const stepCriteria = () => D.rubric
// ---- Cenas ----
// Cenas dos assuntos do 8º e do 9º ano. Cada uma recebe os seus números em `vis` e testa a ideia da pergunta.
function long(x) {
  return Number(x.toFixed(9))
    .toLocaleString('pt-BR', { maximumFractionDigits: 9 })
    .replace('-', '−')
}
const signed = (x) => (x < 0 ? '(' + long(x) + ')' : long(x)),
  limit = (x, a, b) => Math.max(a, Math.min(b, x))
// O controle anda de `d` em `d`. Quando o caminho é comprido, `D` dá o passo maior.
function dial(k, l, v, min, max, d = 1, leap = 0) {
  const jump = (n, sign) =>
      btn(
        sign < 0 ? '−' + (leap ? long(n) : '') : '+' + (leap ? long(n) : ''),
        'edit({' + k + ':' + Number(limit(v + sign * n, min, max).toFixed(6)) + '})',
        false,
        ((sign < 0 ? v <= min : v >= max) ? 'disabled ' : '') +
          'aria-label="' +
          (sign < 0 ? 'Diminuir ' : 'Aumentar ') +
          l +
          (leap ? ' ' + long(n) : '') +
          '"',
      ),
    big = leap ? jump(leap, -1) : '',
    more = leap ? jump(leap, 1) : ''
  return flex(big + jump(d, -1) + '<b>' + l + ' ' + long(v) + '</b>' + jump(d, 1) + more)
}
const trace = (path, c, w = 3, fill = 'none', more = '') =>
  '<path d="' +
  path +
  '" fill="' +
  fill +
  '" stroke="' +
  c +
  '" stroke-width="' +
  w +
  '" stroke-linejoin="round" stroke-linecap="round" ' +
  more +
  '/>'
const dashed = 'stroke-dasharray="6 6"'
const scenes = {
  // Teste um valor: as contas da pergunta são refeitas com ele.
  test({
    cap = 'Teste um número',
    l = 'x',
    min = 0,
    max = 20,
    start = 0,
    d = 1,
    leap = 0,
    rows,
    art = '',
  }) {
    const v = S.v ?? start
    return panel(
      cap,
      rows
        .map(([text, sum, goal, tag], k) => {
          const whole = calc(sum, { v }),
            rest = typeof tag === 'number',
            r = rest ? whole % tag : whole,
            mood = tag === 'par' ? (r % 2 ? ' · ímpar' : ' · par') : '',
            shown = text.replaceAll('{v}', signed(v))
          if (rest)
            return (
              (text === rows[k - 1]?.[0]
                ? ''
                : big(shown + (text === '{v}' ? '' : ' = ' + long(whole)))) +
              readout('Dividido por ' + tag + ', sobra', r)
            )
          return (
            big(shown + ' = ' + long(whole) + mood) +
            (goal == null ? '' : readout('Precisa dar', long(goal)))
          )
        })
        .join('') + art,
      dial('v', l, v, min, max, d, leap),
    )
  },
  // A fila aparece um lugar de cada vez. A regra é que leva até os lugares de longe.
  seq({ vals, names, cap = 'Abra os lugares da fila e ache a regra', first = 1 }) {
    const v = S.v ?? 2
    return panel(
      cap,
      flex(
        vals
          .slice(0, v)
          .map((x, k) =>
            chip(
              '<span>' +
                (typeof x === 'number' ? long(x) : x) +
                '<br><small>' +
                (names ? names[k] : k + first + 'º') +
                '</small></span>',
              k % 2 ? 'white' : '#dceefa',
            ),
          )
          .join(''),
      ) + readout('Abertos', v),
      dial('v', 'Lugares', v, 1, vals.length),
    )
  },
  // Reparta pelas caixas. Uma volta completa põe um em cada caixa.
  bins({
    n,
    boxes,
    name = 'peças',
    box = 'Caixa',
    cap = 'Reparta do jeito mais igual que der',
    free,
  }) {
    const bins = S.bins || Array(boxes).fill(0),
      left = n - sum(bins)
    return panel(
      cap,
      flex(
        bins
          .map((x, k) =>
            btn(
              x,
              'edit({bins:' + JSON.stringify(bins.map((b, j) => b + (j === k))) + '})',
              x > 0,
              (left ? '' : 'disabled ') + 'aria-label="' + box + ' ' + (k + 1) + ': ' + x + '"',
            ),
          )
          .join(''),
      ) +
        big(
          free ? 'Ao todo: ' + sum(bins) + ' ' + name : 'Faltam ' + left + ' de ' + n + ' ' + name,
        ),
      flex(
        btn(
          'Uma volta completa',
          'edit({bins:' + JSON.stringify(bins.map((x) => x + 1)) + '})',
          false,
          left < boxes ? 'disabled' : '',
        ) + btn('Esvaziar', 'edit({bins:null})'),
      ),
    )
  },
  // Cada lugar tem as suas opções. Você decide quantas.
  slots({ names, max = 10, cap = 'Quantas opções cabem em cada lugar?' }) {
    const v = names.map((_, k) => S['p' + k] ?? 1)
    return panel(
      cap,
      big(v.join(' × ') + ' = ' + long(v.reduce((a, b) => a * b))),
      names.map((l, k) => dial('p' + k, l, v[k], 1, Array.isArray(max) ? max[k] : max)).join(''),
    )
  },
  // Dois grupos que se cruzam: quem está nos dois entra uma vez só.
  sets({ a, b, na, nb, total }) {
    const v = S.v ?? 0
    return panel(
      'Ponha no meio quem está nos dois',
      svg(
        '<circle cx="150" cy="95" r="80" fill="' +
          blue +
          '" opacity=".22"/><circle cx="250" cy="95" r="80" fill="' +
          pink +
          '" opacity=".22"/>' +
          txt(112, 78, 'Só ' + a) +
          txt(288, 78, 'Só ' + b) +
          txt(200, 78, 'Os dois') +
          txt(112, 112, na - v) +
          txt(200, 112, v) +
          txt(288, 112, nb - v),
      ) +
        readout('Total de ' + a, na) +
        readout('Total de ' + b, nb) +
        (total ? readout('Ao todo', total) : ''),
      dial('v', 'Nos dois', v, 0, Math.min(na, nb)),
    )
  },
  // Um círculo e o furo: a área que sobra é a diferença das duas.
  ring({ R, r = 0, unit = '', square }) {
    const s = 84 / R,
      v = S.v ?? 0
    return panel(
      square
        ? 'O círculo encosta nos quatro lados'
        : r
          ? 'Tire do círculo grande o furo do meio'
          : 'Raio e contorno',
      svg(
        (square ? trace('M116 11h168v168h-168z', 'var(--berry)', 4) + txt(306, 100, square) : '') +
          point(200, 95, 84, teal).replace('/>', ' opacity=".35"/>') +
          (r
            ? point(200, 95, r * s, 'white') +
              line(200, 95, 200 - r * s, 95, pink, 3) +
              txt(200 - (r * s) / 2, 88, r)
            : '') +
          line(200, 95, 200 + 84 * 0.7, 95 - 84 * 0.71, blue, 3) +
          txt(200 + 84 * 0.42 + 10, 95 - 84 * 0.42 + 14, square ? 'raio' : R) +
          point(200, 95, 4),
      ) +
        (square
          ? ''
          : big(
              [
                'Raio de fora: ' + R + unit,
                'Área de fora: ' + R + ' × ' + R + ' × π',
                r ? 'Área do furo: ' + r + ' × ' + r + ' × π' : 'Contorno: 2 × ' + R + ' × π',
              ][v],
            )),
      square ? '' : dial('v', 'Passo', v, 0, 2),
    )
  },
  // P anda e as duas distâncias aparecem.
  locus({ kind, names = ['A', 'B'] }) {
    const x = S.v ?? 1,
      y = S.u ?? 1
    let art, da, db
    if (kind === 'mediatriz') {
      const X = (t) => 60 + t * 35,
        Y = (t) => 165 - t * 28
      da = Math.hypot(x, y)
      db = Math.hypot(x - 8, y)
      art =
        line(X(0), Y(0), X(8), Y(0), 'var(--edge)', 4) +
        line(X(0), Y(0), X(x), Y(y), blue, 3) +
        line(X(8), Y(0), X(x), Y(y), pink, 3) +
        point(X(0), Y(0), 7, blue) +
        point(X(8), Y(0), 7, pink) +
        point(X(x), Y(y), 8) +
        txt(X(0) - 18, Y(0) + 5, names[0]) +
        txt(X(8) + 18, Y(0) + 5, names[1]) +
        txt(X(x), Y(y) - 12, 'P')
    } else {
      const X = (t) => 60 + t * 34,
        Y = (t) => 172 - t * 30,
        a = (35 * Math.PI) / 180
      da = y
      db = Math.abs(x * Math.sin(2 * a) - y * Math.cos(2 * a))
      const t = x * Math.cos(2 * a) + y * Math.sin(2 * a)
      art =
        line(X(0), Y(0), X(9), Y(0), blue, 4) +
        line(X(0), Y(0), X(5.2 * Math.cos(2 * a)), Y(5.2 * Math.sin(2 * a)), pink, 4) +
        trace('M' + X(x) + ' ' + Y(y) + 'V' + Y(0), blue, 3, 'none', dashed) +
        trace(
          'M' + X(x) + ' ' + Y(y) + 'L' + X(t * Math.cos(2 * a)) + ' ' + Y(t * Math.sin(2 * a)),
          pink,
          3,
          'none',
          dashed,
        ) +
        point(X(x), Y(y), 8) +
        txt(X(x) + 14, Y(y) - 8, 'P')
    }
    const show = (n) => long(Math.round(n * 10) / 10)
    return panel(
      'Leve P até as duas distâncias ficarem iguais',
      svg(art) + readout('Até ' + names[0], show(da)) + readout('Até ' + names[1], show(db)),
      dial('v', 'Para o lado', x, 0, 8) + dial('u', 'Para cima', y, 0, 5),
    )
  },
  // Quatro lugares com pilhas: toque para mudar a altura e compare as duas vistas.
  views({ front, side, top = 2 }) {
    const h = S.h || [0, 0, 0, 0],
      sees = [Math.max(h[0], h[2]), Math.max(h[1], h[3])],
      left = [Math.max(h[0], h[1]), Math.max(h[2], h[3])]
    return panel(
      'Toque nas pilhas para mudar a altura',
      grid(2, 2, (k) =>
        btn(
          h[k],
          'edit({h:' + JSON.stringify(h.map((x, j) => (j === k ? (x + 1) % (top + 1) : x))) + '})',
          h[k] > 0,
          'aria-label="Pilha ' + (k + 1) + ': ' + h[k] + '"',
        ),
      ) +
        readout('De frente', sees.join(' e ') + ' · precisa ser ' + front.join(' e ')) +
        readout('De lado', left.join(' e ') + ' · precisa ser ' + side.join(' e ')) +
        readout('Cubos', sum(h)),
      flex(btn('Esvaziar', 'edit({h:null})')),
    )
  },
  // A diagonal separa o paralelogramo em dois triângulos. Gire um deles até cobrir o outro.
  halves({ ang }) {
    const v = S.v ?? 0,
      pts = [
        [105, 165],
        [265, 165],
        [295, 45],
        [135, 45],
      ].map((p) => p.join(' ')),
      tri = 'M' + [pts[0], pts[1], pts[3]].join('L') + 'Z'
    return panel(
      'Gire o triângulo rosa em volta do meio',
      svg(
        trace('M' + pts.join('L') + 'Z', 'var(--berry)', 4, '#dceefa') +
          trace('M' + pts[1] + 'L' + pts[3], 'var(--berry)', 3) +
          trace(
            tri,
            pink,
            3,
            '#f7b8cf',
            'fill-opacity=".7" transform="rotate(' + v + ' 200 105)"',
          ) +
          point(200, 105, 5) +
          txt(84, 172, ang + '°') +
          txt(288, 172, '?'),
      ) + readout('Giro', v + '°'),
      dial('v', 'Giro', v, 0, 180, 30),
    )
  },
  // O mesmo corte, paralelo à base, num cilindro e num cone.
  slice({ r }) {
    const v = S.v ?? 0,
      H = 130,
      y = 160 - (v / 4) * H,
      k = 1 - v / 4,
      oval = (x, w, at, c, more = '') =>
        '<ellipse cx="' +
        x +
        '" cy="' +
        at +
        '" rx="' +
        w +
        '" ry="' +
        w / 4 +
        '" fill="' +
        c +
        '" stroke="var(--berry)" stroke-width="3" ' +
        more +
        '/>'
    return panel(
      'Suba o corte e compare os dois círculos',
      svg(
        oval(110, 60, 160, 'none') +
          line(50, 160, 50, 30, 'var(--berry)', 3) +
          line(170, 160, 170, 30, 'var(--berry)', 3) +
          oval(110, 60, 30, 'none') +
          oval(110, 60, y, teal, 'fill-opacity=".7"') +
          oval(290, 60, 160, 'none') +
          line(230, 160, 290, 30, 'var(--berry)', 3) +
          line(350, 160, 290, 30, 'var(--berry)', 3) +
          (k ? oval(290, 60 * k, y, pink, 'fill-opacity=".7"') : point(290, 30, 4, pink)),
      ) +
        readout('Altura do corte', v ? v + '/4 da altura' : 'na base') +
        readout('Raio no cilindro', r) +
        readout('Raio no cone', long(r * k)),
      dial('v', 'Corte', v, 0, 3),
    )
  },
}
// ---- Fim das cenas ----
