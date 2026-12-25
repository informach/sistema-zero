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
    'Observe as duas camadas. Comece pela peça 3, com quatro cubos. Gire a base e compare as duas vistas antes de encaixar as demais.'
  if (!j)
    return panel(
      'Previsão · seis peças',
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
const order = (g) => (g * 19 + Math.floor(g / 3) + 1) % 2
const reasons = [
  [
    'Girar a mesa só troca a referência. Fixei um lugar e permutei os outros quatro.',
    'Cada cadeira tem uma posição fixa, mesmo após girar.',
    'Ler os nomes em sentido contrário sempre dá a mesma ordem.',
  ],
  [
    'O primeiro símbolo já está definido e não pode voltar na segunda posição.',
    'O zero pode aparecer de novo no final.',
    'Posso trocar a posição do zero sem mudar a regra.',
  ],
  [
    'Retirei Ana e dividi os pares ordenados por dois.',
    'A ordem em que digo os dois nomes muda a dupla.',
    'Cada pessoa pode formar uma dupla consigo mesma.',
  ],
  [
    'O 12 entrou nas duas listas, mas a união o conta uma vez.',
    'Preciso contar cada divisor de 12 separadamente.',
    'Os dois conjuntos não têm elementos em comum.',
  ],
  [
    'Se todas recebessem no máximo três, só caberiam doze fichas.',
    'Basta mostrar uma distribuição que funcione.',
    'A média garante que nenhuma caixa fica vazia.',
  ],
  [
    'Ao somar os cumprimentos individuais, cada encontro aparece duas vezes.',
    'Cada cumprimento envolve somente uma pessoa.',
    'A ordem dos dois nomes distingue os cumprimentos.',
  ],
  [
    'Um único caso de igualdade já refuta a desigualdade estrita.',
    'É preciso testar todos os inteiros positivos para refutar.',
    'Um exemplo favorável confirma a regra para todos os inteiros.',
  ],
  [
    'Um único atraso já torna falsa a frase original.',
    'É preciso que todas as pessoas se atrasem.',
    'Uma chegada cedo já garante a afirmação original.',
  ],
  [
    'O número de copos para cima varia em zero ou duas unidades.',
    'Basta virar duas vezes o mesmo par.',
    'Virar dois copos sempre muda a paridade.',
  ],
  [
    'Cada passo retira o dobro do menor valor da soma de naturais.',
    'O número final é sempre igual à soma inicial.',
    'A soma muda de paridade a cada passo.',
  ],
  [
    'A diferença entre a partida e o destino precisa ser múltipla do salto.',
    'Qualquer número maior que a partida é alcançável.',
    'Somente a paridade da partida importa.',
  ],
  [
    'Um corte comum divide os dois comprimentos e também a diferença entre eles.',
    'Qualquer divisor de uma tira serve para a outra.',
    'O primeiro corte possível é sempre o maior.',
  ],
  [
    'A segunda retirada usa como base apenas o que restou.',
    'As duas retiradas usam a quantidade inicial.',
    'A ordem das peças altera a fração restante.',
  ],
  [
    'As taxas por unidade são iguais, então a diferença inicial permanece.',
    'O preço menor por unidade compensa a taxa maior.',
    'Com preços crescentes, os gráficos sempre se cruzam.',
  ],
  [
    'As duas raízes reais têm o mesmo quadrado, mas o lado precisa ser positivo.',
    'Uma medida de comprimento pode ser negativa.',
    'A equação tem apenas uma raiz real.',
  ],
  [
    'O quadrado nunca é negativo e pode ser zero.',
    'O menor valor ocorre necessariamente em x = 0.',
    'Valores negativos de x tornam o quadrado negativo.',
  ],
  [
    'A produção depende do produto entre quantidade de máquinas e tempo.',
    'O número de máquinas é o único fator.',
    'O tempo precisa crescer na mesma razão que o número de máquinas.',
  ],
  [
    'O segundo fator atua sobre o preço que sobrou após o primeiro desconto.',
    'Somar as taxas funciona porque ambas são descontos.',
    'Todo desconto usa o preço original como base.',
  ],
  [
    'Calculei a média das duas coordenadas de cada eixo.',
    'Usei metade do deslocamento como posição a partir da origem.',
    'Basta somar as coordenadas de cada eixo.',
  ],
  [
    'Mantidas as condições do terreno e da luz, altura e sombra têm a mesma razão.',
    'Quanto maior a sombra, menor a altura.',
    'Somei a diferença entre as duas sombras à altura conhecida.',
  ],
  [
    'A razão entre os lados dos dois triângulos é a razão dos segmentos paralelos.',
    'Os dois triângulos têm bases iguais por serem semelhantes.',
    'Um ponto médio divide o lado em três partes.',
  ],
  [
    'Um quadrado e um retângulo de lados 1 e 3 têm proporções distintas.',
    'Os ângulos fixam a razão entre comprimento e largura.',
    'Qualquer par de retângulos tem lados proporcionais.',
  ],
  [
    'Há um fator de escala em cada uma das duas dimensões.',
    'O perímetro e a área sempre crescem pelo mesmo fator.',
    'Só o comprimento da base altera a área.',
  ],
  [
    'A altura fica fixa e o raio aparece ao quadrado na área da base.',
    'A altura também dobra.',
    'O raio entra uma única vez na expressão do volume.',
  ],
  [
    'A camada extra tem três colunas com dois cubos cada.',
    'A vista frontal mostra a profundidade completa.',
    'Cada coluna ganha somente um cubo.',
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
    '<section class="bridge"><h3>Aplique sua estratégia</h3><p>' +
    q +
    '</p><div id="claim" class="flex">' +
    (k ? [b, a] : [a, b]).map((t, j) => btn(t, 'judge(' + j + ')')).join('') +
    '</div><p id="why" aria-live="polite"></p><div id="defend" hidden><h3>Qual argumento sustenta sua resposta?</h3>' +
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
  why.textContent = yes ? '' : n.tried != null ? 'Reveja sua hipótese. ' + prompts[game] : ''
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
      ? 'Essa explicação não sustenta a conclusão. ' + prompts[game]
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
    if (D.t !== 'probabilidade') input.inputMode = 'decimal'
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
// Perguntas abertas que pedem um número: ele é conferido antes de comparar o texto.
function askedFields() {
  if (!D.pede) return ''
  if (review) return flex(D.pede.map(({ l }, k) => readout(l, esc(S.asked[k]))).join(''))
  return flex(
    D.pede
      .map(
        ({ l }, k) =>
          '<label class="field">' +
          l +
          '<input inputmode="text" autocomplete="off" value="' +
          esc(S.asked?.[k] ?? '') +
          '"' +
          ' oninput="keepAsked(' +
          k +
          ',this.value)"></label>',
      )
      .join(''),
  )
}
function keepAsked(k, v) {
  S.asked = D.pede.map((_, j) => (j === k ? v : (S.asked?.[j] ?? '')))
  save()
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
    empty = typed.findIndex((x) => !Number.isFinite(number(x)))
  if (empty >= 0) return 'Antes de comparar, escreva um número em “' + D.pede[empty].l + '”.'
  let wrong = D.pede.findIndex(({ v }, k) => !sameValue(typed[k], v))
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
    known = field.e?.find(([v]) => sameValue(typed[wrong], v))
  return known ? known[1] : field.l + ': ' + typed[wrong] + ' ainda não confere. ' + field.d
}
function sample() {
  const oral = ans === 'Expliquei em voz alta'
  return (
    '<div class="self"><b>O que já expliquei?</b>' +
    stepCriteria()
      .map(
        (t, i) =>
          '<label><input type="checkbox" ' +
          (S.reviewed?.includes(i) ? 'checked' : '') +
          ' onchange="S.reviewed=this.checked?[...(S.reviewed||[]),' +
          i +
          ']:(S.reviewed||[]).filter(n=>n!==' +
          i +
          ');save()"><span>' +
          esc(t) +
          '</span></label>',
      )
      .join('') +
    '<details class="example"><summary>Ver uma resposta possível</summary><p>' +
    esc(D.e) +
    '</p></details>' +
    (S.firstTry && S.firstTry !== String(ans) && S.firstTry !== 'Expliquei em voz alta'
      ? '<details class="example"><summary>Comparar com minha primeira ideia</summary><p>' +
        esc(S.firstTry) +
        '</p></details>'
      : '') +
    '' +
    flex(btn(oral ? 'Explicar de novo' : 'Editar minha ideia', 'backToIdea()')) +
    '</div>'
  )
}
function backToIdea() {
  review = false
  S.reviewed = []
  if (ans === 'Expliquei em voz alta') ans = ''
  draw()
  save()
  repeatQ()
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
              esc(data[r.id].q.split('\n')[0].slice(0, 68)) +
              (data[r.id].q.length > 68 ? '…' : '') +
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
    '<small>Compare os dois últimos testes deste jogo. É possível reabrir os da etapa atual.</small></div>'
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
  const stage = document.querySelector('article')
  if (!win && !review && stage.scrollHeight - stage.clientHeight > 1)
    get('play').classList.add('dense')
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
function readQuestion(one) {
  const board = get('board')
  const labs = D.lab
    ? [...board.querySelectorAll('.cap,.field,.flex b,.readout,.formula')]
        .map((t) => t.innerText + ' ' + (t.querySelector('input')?.value || ''))
        .join('. ')
    : ''
  const spoken = [
    D.q,
    labs,
    get('feedback').textContent,
    one ? '' : get('instruction').innerText,
    one ? '' : options.join('. '),
    review ? stepCriteria().join('. ') : '',
    review && get('answer').querySelector('details.example[open]') ? D.e : '',
  ]
    .filter(Boolean)
    .join('. ')
  say(
    spoken
      .replaceAll('×', ' vezes ')
      .replaceAll('÷', ' dividido por ')
      .replaceAll('−', ' menos ')
      .replaceAll('²', ' ao quadrado ')
      .replaceAll('π', ' pi ')
      .replaceAll('=', ' igual a '),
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
    '<aside class="compareNote"><strong>Compare estratégias</strong><p>' +
    compareIdeas[game] +
    '</p>' +
    (tests.length === 2
      ? '<label>Qual teste sustenta melhor sua conclusão?</label>' +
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
    explainFinal[game] +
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
          btn(
            'Reusar previsão · ' + esc(String(S.previous).slice(0, 16)),
            'fillAnswer(S.previous)',
          ),
        ),
      )
    input.maxLength = 40
    input.placeholder =
      D.i === 47
        ? 'Ex. 2,3456'
        : D.i === 23
          ? 'Número ou nenhum'
          : D.lab
            ? 'Sua previsão'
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
    const tabs = get('tray'),
      prev = book.notes[game]?.tests || []
    if (prev.length) {
      const b = tabs.querySelector('.purple')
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

function stepCriteria() {
  if (D.i >= 6 && D.i <= 12) return criteria[D.i][D.j]
  return D.rubric.length
    ? D.rubric
    : ['Expliquei a regra.', 'Mostrei um caso que comprova minha conclusão.']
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
  return String(ans).trim().replaceAll('−', '-')
}
function clue() {
  if (tip) return tip
  if (D.kind === 'ordering') return D.hint
  if (D.lab) return null || prompts[game]
  return D.hint?.startsWith('Represente as quantidades') ? prompts[game] : D.hint || prompts[game]
}
function learnHint() {
  let a = firstHint() || clue(),
    b = nextHint() || D.hint || prompts[game]
  if (b === a || b.startsWith('Teste um caso pequeno')) b = prompts[game]
  msg(get('feedback').textContent === a ? b : a)
}

function labMistake() {
  return 'Revise sua previsão. ' + (firstHint() || clue())
}
