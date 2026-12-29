// Festival em Código · Arquiteto · Básico
const { games, evidence, msg, voiceCase } = roteiro
const svg = (box, v, cl = 'art') =>
  '<svg xmlns="http://www.w3.org/2000/svg" class="' +
  cl +
  '" viewBox="' +
  box +
  '" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">' +
  v +
  '</svg>'
const g = (x, y, z, v, a = 0) =>
  '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + z + ')">' + v + '</g>'
const rect = (x, y, w, h, r, c) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  r +
  '" fill="' +
  c +
  '"/>'
const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const path = (d, c = 'none', s = 'none', w = 0) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + s + '" stroke-width="' + w + '"/>'
const line = (d, c, w) => path(d, 'none', c, w)
const dark = '#1e2052',
  gold = '#ffc537',
  orange = '#ff643d',
  icy = '#7cefff',
  purple = '#8058fc',
  white = '#fff'
const text = (x, y, t, size = 22, c = white) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" fill="' +
  c +
  '" font-size="' +
  size +
  '" font-weight="1000" font-family="Nunito, sans-serif">' +
  t +
  '</text>'
const spark = (x, y, z, c = gold) =>
  g(x, y, z, path('M0 -12 Q1 -2 10 0 Q2 0 0 12 Q-1 1 -10 0 Q-1 -2 0 -12', c))
/** Os quatro da fila, na ordem de `people`. */
const face = (i) => rosto(people[i], 'avatar')
const tile = (x, y, w, h, c) => rect(x, y, w, h, 10, dark) + rect(x + 4, y + 4, w - 8, h - 8, 7, c)
const ticket =
  tile(0, 0, 114, 62, gold) +
  line('M80 6v7m0 11v7m0 11v7', dark, 4) +
  path('M41 9L48 23L64 25L52 36L55 52L41 44L27 52L30 36L18 25L34 23Z', white, dark, 3) +
  rep(4, (i) => line('M90 ' + (17 + i * 9) + 'h12', dark, 3))
const card =
  tile(0, 0, 117, 76, white) +
  rect(5, 5, 107, 14, 4, '#15cca2') +
  dot(29, 39, 11, purple) +
  path('M12 64Q29 33 46 64Z', purple) +
  line('M56 36h45M56 49h24M56 62h39', dark, 5)
const gate =
  tile(0, 0, 110, 87, '#5598ff') +
  rect(25, 28, 60, 64, 6, dark) +
  rect(30, 33, 50, 60, 3, '#e6f3ff') +
  rect(19, 9, 72, 12, 4, white) +
  rep(3, (i) => dot(12, 38 + i * 17, 4, gold) + dot(98, 38 + i * 17, 4, gold)) +
  g(55, 58, 1, line('M-11 0h22M2 -10l10 10L2 10', '#2855ce', 6))
const lock =
  line('M26 48V29a23 23 0 0 1 46 0v19', dark, 14) +
  line('M26 48V29a23 23 0 0 1 46 0v19', '#99b3e4', 6) +
  tile(6, 35, 86, 61, '#ff9740') +
  dot(49, 60, 10, dark) +
  rect(44, 58, 10, 22, 3, dark)
const laptop =
  tile(0, 0, 116, 77, '#8adeff') +
  path('M-8 75H124L115 86H2Z', '#788cc9', dark, 4) +
  path('M57 10L91 64H23Z', gold, dark, 4) +
  line('M57 30v13', dark, 6) +
  dot(57, 53, 3.6, dark)
const talk = (c) =>
  path('M10 0H77Q88 0 88 12V45Q88 57 77 57H32L11 73L14 57Q0 57 0 45V12Q0 0 10 0', c, dark, 4) +
  rep(3, (i) => dot(22 + 22 * i, 29, 5, dark))
const arts = [
  g(42, 7, 1, ticket, 10) + g(16, 43, 1.08, ticket, -12),
  g(26, 26, 1.12, card, -7) +
    g(
      122,
      75,
      1,
      dot(0, 0, 24, dark) + dot(0, 0, 20, '#13c894') + line('M-10 1L-2 9L11 -8', white, 5),
    ),
  g(33, 12, 1.1, gate),
  g(39, 13, 1, lock, -7),
  g(27, 17, 1.06, laptop, -3),
  g(19, 8, 1, talk('#ffc44d'), -6) + g(78, 32, 1, talk('#ff729e'), 4),
]
const badge = (i) =>
  svg(
    '-4 -3 190 120',
    arts[i] + spark(12, 30, 0.86) + spark(168, 88, 0.72) + spark(162, 9, 0.62, purple),
  )

const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto,
  drafts: {},
  notes: pages(notebook.notes, 500),
  answers: pages(notebook.answers, 420),
  initialPlan: clip(notebook.initialPlan, 500),
  posts: { 1: clip(notebook.posts?.[1], 200), 2: clip(notebook.posts?.[2], 200) },
  experiments: Array.isArray(notebook.experiments)
    ? notebook.experiments
        .slice(-50)
        .filter((x) => x?.id === 0 || x?.id === 2)
        .map((x) => ({ id: x.id, text: clip(x.text, 250) }))
    : [],
  log: Array.isArray(notebook.log)
    ? notebook.log
        .slice(-90)
        .filter((x) => integer(x?.id, 0, 5) && integer(x.r, 0, 2))
        .map((x) => ({
          id: x.id,
          r: x.r,
          ok: x.ok === true,
          t: clip(x.t, 230),
          move: clip(x.move, 350),
        }))
    : [],
}
function restore() {
  for (const i of games.keys()) {
    const draft = initial.drafts[i]
    if (
      !integer(draft?.r, 0, 2) ||
      draft.r > data.stars[i] ||
      (data.stars[i] < 3 && draft.r !== data.stars[i])
    )
      continue
    const v = draft.s,
      j = draft.r
    if (v === null) {
      data.drafts[i] = { r: j, s: null }
      continue
    }
    const valid = (xs, max = 2) =>
      Array.isArray(xs) && xs.length === 3 && xs.every((x) => integer(x, -1, max))
    if (
      !v ||
      !valid(v.picks) ||
      !valid(v.targets, 3) ||
      !integer(v.sel, 0, 2) ||
      !Array.isArray(v.list)
    )
      continue
    const gate = i === 3 && !j
    if (v.list.length > (gate ? 4 : 3)) continue
    const entries = v.list.filter((n) => n !== null)
    if (
      !entries.every((n) => integer(n, 0, i === 4 ? 2 : 3)) ||
      new Set(entries).size !== entries.length ||
      (gate && entries.length !== v.list.length)
    )
      continue
    const clean = {
      ...fresh(),
      list: v.list,
      picks: v.picks,
      targets: v.targets,
      sel: v.sel,
      helped: v.helped === true,
    }
    if (v.tested === true && integer(v.step, 1, i === 0 ? [2, 4, 6][j] : 4)) {
      clean.tested = true
      clean.step = v.step
    }
    if (Object.values(msg).includes(v.feedback?.text) && typeof v.feedback.mark === 'string')
      clean.feedback = { text: v.feedback.text, mark: clip(v.feedback.mark, 20) }
    data.drafts[i] = { r: j, s: clean }
  }
}
function save() {
  const { last, auto, drafts, log, notes, answers, experiments, initialPlan, posts } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: { ...drafts, notebook: { log, notes, answers, experiments, initialPlan, posts } },
  })
}

// A API recebe apenas a escolha ou a ordem resultante da jogada.
function answer(i, j, state) {
  const {
    list,
    picks: [a, b],
    targets,
  } = state
  switch (i) {
    case 0:
      if (!j) return a !== 1 ? 'front' : b === 1 ? 'append' : 'overwrite'
      if (j === 1)
        return list.join() === '2,3,0' ? 'code' : list.join() === '2,1,0' ? 'name' : 'order'
      return a === 0 ? 'remove' : a === 2 && b === 0 ? 'absent' : 'silent'
    case 1:
      if (!j) return targets.join() === '0,1,2' ? 'typed' : 'other'
      if (j === 1) return a !== 1 ? 'numeric' : b === 0 ? 'places' : 'codes'
      return a !== 1 ? 'cell' : b === 1 ? 'review' : 'change'
    case 2:
      if (!j) return targets.join() === '1,1,2' ? 'contract' : 'other'
      if (j === 1) return a !== 1 ? 'strict' : targets.join() === '0,0,1' ? 'fits' : 'forecast'
      return a !== 0 ? 'example' : b === 1 ? 'positive' : 'bound'
    case 3:
      if (!j)
        return list.some((n) => n === 1 || n === 2)
          ? 'extra'
          : list.includes(0) && list.includes(3)
            ? 'gate'
            : 'missing'
      if (j === 1) return targets.join() === '1,2,0' ? 'risks' : 'other'
      return a !== 1 ? 'open' : b === 0 ? 'limited' : 'expose'
    case 4:
      if (!j) return list.map((n) => ['open', 'alert', 'invite'][n])
      if (j === 1) return targets.join() === '2,0,3' ? 'cases' : 'other'
      return a !== 1 ? 'test' : b === 1 ? 'official' : 'reply'
    case 5:
      if (!j) return ['attack', 'fact', 'expose'][a]
      if (j === 1) return a !== 1 ? 'attack' : b === 0 ? 'proposal' : 'expose'
      return a !== 1 ? 'dismiss' : ['late', 'tight', 'before'][b]
    default:
      throw Error('Atividade desconhecida')
  }
}
/** O debate guarda as duas versões da proposta: antes e depois do aviso do ônibus. */
function antesEDepois() {
  if (data.stars[5] < 2) return []
  const textos = [
    '<b>Primeira proposta</b><br>' + esc(data.posts[1] || 'Ainda em elaboração'),
    !data.posts[2]?.includes('17h.') &&
      '<b>Novo limite</b><br>Ônibus às 16h, com 15 minutos para embarcar.',
    data.posts[2] && '<b>Proposta revista</b><br>' + esc(data.posts[2]),
  ]
  return [
    {
      recolhido: 'Antes e depois do aviso',
      dentro: textos.filter(Boolean).map((texto) => ({ texto })),
    },
  ]
}
/** O que a pessoa escreve no debate: na segunda rodada, a primeira versão; depois, a revista. */
const proposta = (revista) => ({
  campo: {
    nome: revista ? 'revista' : 'primeira',
    rotulo: revista ? 'Minha proposta revista' : 'Minha primeira versão',
    valor: (revista ? data.notes[5] : data.initialPlan) ?? '',
    liga: revista ? { 'data-nota': 'notes', 'data-de': 5 } : { 'data-nota': 'initialPlan' },
  },
  dica: 'Proponho que…',
  ate: 500,
})
const minhaVersao = () => ({
  titulo: 'Minha versão',
  frase:
    r === 1
      ? 'Como você explicaria o conflito entre som e luz para a comissão?'
      : 'O ônibus sai às 16h. Como reservar 15 minutos para o embarque?',
  conteudo: [
    ...(r === 2 && data.initialPlan
      ? [{ recolhido: 'Minha primeira versão', dentro: [{ texto: esc(data.initialPlan) }] }]
      : []),
    ...(ready() ? [{ texto: '<b>Sua montagem</b><br>' + response() }] : []),
    proposta(r === 2),
    {
      texto:
        'Evite dados pessoais. Este texto fica no diário, sem envio ou correção automática. Para concluir a rodada, monte a resposta com os blocos.',
      discreto: true,
    },
  ],
})
const experiments = (i) => data.experiments.filter((x) => x.id === i).map((x) => x.text)
function readout(a, b, c) {
  return (
    '<div class="readout">' +
    ['Entrada', 'Estado', 'Saída']
      .map((t, i) => '<div><small>' + t + '</small><b>' + [a, b, c][i] + '</b></div>')
      .join('') +
    '</div>'
  )
}
function traceFrames() {
  if (!id)
    return queueFrames().map(
      (v, i) =>
        sub(v.title || 'Fila do festival', 'Passo ' + (i + 1)) +
        lineView(v.xs, v.focus) +
        note(v.status, 'signal'),
    )
  if (r === 1)
    return [2, 3, 4].map(
      (n, i) =>
        readout(
          n + ' pessoas',
          n + (s.picks[0] ? ' ≤ ' : ' < ') + '3',
          yn(s.picks[0] ? n <= 3 : n < 3),
        ) + note('Sua previsão · ' + yn(!s.targets[i])),
    )
  return [0, 1, 3, 4].map(
    (n) =>
      readout(n + ' pessoas', rules[s.picks[1]] + ' e pedido ≤ 3', yn(simulate(n, s.picks[1]))) +
      note('Regra anterior · ' + yn(n <= 3)),
  )
}
const pergunta = (texto, guess) =>
  '<div class="labopts"><strong>' +
  texto +
  '</strong>' +
  ['Sim', 'Não'].map((v, i) => choice('guess:' + i, v, guess === i)).join('') +
  '</div>'
const testar = () => [
  botao('runLab', 'Testar', 'play', {
    papel: 'terminar',
    desligado: studio.guess < 0 || !!studio.result,
  }),
]
const resultado = () => '<div role="status">' + studio.result + '</div>'
function simuladorDaFila() {
  studio ??= { who: 2, guess: -1, result: '' }
  return {
    largura: 'larga',
    titulo: 'Simulador da fila',
    frase: 'Compare a busca pelo nome com a busca pelo código. Cada teste começa com a mesma fila.',
    cru:
      lineView(lineup) +
      '<div class="labopts">' +
      codes.map((v, i) => choice('who:' + i, nameOf(i), studio.who === i)).join('') +
      '</div>' +
      note('Escolha uma reserva e preveja se as duas buscas retiram a mesma pessoa.') +
      pergunta('Mesmo resultado?', studio.guess) +
      resultado(),
    acoes: testar(),
  }
}
function laboratorioDeVagas() {
  studio ??= { values: [3, 0], guess: -1, result: '' }
  const linha = (nome, i) =>
    '<div class="quantity"><b>' +
    nome +
    '</b>' +
    tool('less:' + i, 'Reduzir ' + nome, 'minus', '', studio.values[i] === 0) +
    '<b>' +
    studio.values[i] +
    '</b>' +
    tool('more:' + i, 'Aumentar ' + nome, 'plus', '', studio.values[i] === 9) +
    '</div>'
  return {
    largura: 'larga',
    titulo: 'Laboratório de vagas',
    frase:
      'Mude as vagas e o pedido. Preveja se o grupo cabe. Compare a regra completa com a que só testa o limite.',
    cru:
      linha('Vagas', 0) +
      linha('Pedido', 1) +
      pergunta('Reserva válida?', studio.guess) +
      resultado(),
    acoes: testar(),
  }
}
/** Testa a previsão, anota no diário e mostra o que aconteceu. */
function conferirPrevisao() {
  const x = studio,
    fila = janela === 'fila',
    primeiro = people.indexOf(people[x.who]),
    [v, n] = x.values ?? [],
    certo = fila ? primeiro === x.who : n > 0 && n <= v
  const texto = fila
    ? 'Pelo nome saiu ' + nameOf(primeiro) + '. Pelo código saiu ' + nameOf(x.who) + '.'
    : 'Só o limite · ' + yn(n <= v) + ' / Regra completa · ' + yn(certo)
  x.result =
    note(
      (certo === !x.guess ? 'Previsão confirmada. ' : 'Compare com sua previsão. ') + texto,
      'signal',
    ) +
    (fila
      ? '<b>Após buscar pelo nome</b>' +
        lineView(lineup.filter((i) => i !== primeiro)) +
        '<b>Após buscar pelo código</b>' +
        lineView(lineup.filter((i) => i !== x.who))
      : machine(n + ' pessoas', '0 < pedido ≤ ' + v, yn(certo))) +
    '<small>Teste registrado no diário.</small>'
  data.experiments.push({
    id: fila ? 0 : 2,
    text:
      (fila ? 'Reserva ' + nameOf(x.who) : v + ' vagas · pedido de ' + n) +
      ' · Previ ' +
      yn(!x.guess) +
      ' · ' +
      texto,
  })
  data.experiments = data.experiments.slice(-50)
  save()
}
function mexerNoSimulador(k, a) {
  const x = studio
  if (k === 'runLab') conferirPrevisao()
  else {
    x.result = ''
    x.guess = k === 'guess' ? a : -1
    if (k === 'who') x.who = a
    if (k === 'less' || k === 'more') x.values[a] += k === 'less' ? -1 : 1
  }
  show(janela)
  if (x.result) modal.querySelector('.signal').scrollIntoView({ block: 'nearest' })
}

const join = (xs) => xs.join('')
const block = (a, b) => '<div class="board">' + a + '</div><div class="controls">' + b + '</div>'
const cap = (k, t) => '<strong class="cap">' + icon(k) + t + '</strong>'
const note = (t, cls = '') => '<div class="note ' + cls + '">' + t + '</div>'
const sub = (a, b) => '<div class="sub"><b>' + a + '</b><span>' + b + '</span></div>'
const group = (n, t, names, cls = '', off = false) =>
  '<div role="group" aria-label="' +
  esc(t) +
  '" class="group ' +
  cls +
  '"><b>' +
  t +
  '</b><div>' +
  join(names.map((v, i) => choice('pick:' + n + ':' + i, v, s.picks[n] === i, '', off))) +
  '</div></div>'
const fresh = () => ({
  list: [],
  targets: [-1, -1, -1],
  picks: [-1, -1, -1],
  sel: 0,
  step: 0,
  tested: false,
})
const fullProgram = () => s.list.length === 3 && !s.list.includes(null)
const blank = '—'
const deck = () =>
  id === 0
    ? ['Retirar o registro encontrado', 'Comparar o nome', 'Percorrer a fila', 'Comparar o código']
    : ['A equipe abriu o anexo', 'O sistema alertou sobre um programa', 'Chegou um convite falso']
const build = () =>
  sub(
    id === 0 ? 'Meu programa' : 'Linha do tempo',
    fullProgram() && !s.won
      ? 'Reordene pelas setas'
      : s.list.filter((x) => x != null).length + ' de 3',
  ) +
  '<div class="stack">' +
  rep(3, (j) => {
    const v = s.list[j],
      word = deck()[v],
      cmd = 'drop:' + j
    const controls =
      word && !s.won && fullProgram()
        ? btn(
            'swap:' + j,
            'Mover ' + word + (j ? ' para cima' : ' para baixo'),
            icon(j ? 'arrow-up' : 'arrow-down'),
            'moveRow',
          )
        : ''
    return (
      '<div class="slotRow">' +
      btn(
        cmd,
        word ? 'Retirar ' + word : 'Posição ' + (j + 1),
        '<b>' +
          (j + 1) +
          '</b>' +
          (word || 'Escolha ' + (id ? 'um relato' : 'um bloco')) +
          (word ? icon('x') : ''),
        'slot ' + (word ? 'filled' : 'empty') + (bad === cmd ? ' bad' : ''),
        !word,
      ) +
      controls +
      '</div>'
    )
  }) +
  '</div>' +
  (fullProgram()
    ? s.won
      ? ''
      : note('Use o × para retirar e substituir um item.', 'minor')
    : '<div class="library">' +
      deck()
        .map((v, n) => (s.list.includes(n) ? '' : btn('add:' + n, v, icon('plus') + v)))
        .join('') +
      '</div>')
const people = ['Debinha', 'Júlio', 'Debinha', 'Dedé'],
  codes = [17, 28, 42, 57],
  lineup = [0, 1, 2, 3]
const nameOf = (n) => people[n] + ' ' + codes[n]
function lineView(xs, focus = -1) {
  return (
    '<div class="people">' +
    (xs.length
      ? xs
          .map(
            (n, i) =>
              '<div class="person ' +
              (i === focus ? 'scanning' : '') +
              '">' +
              face(n) +
              '<div><b>' +
              people[n] +
              '</b><small>#' +
              codes[n] +
              '</small></div></div>',
          )
          .join('')
      : '<b class="emptyQueue">Fila vazia</b>') +
    '</div>'
  )
}
function scan(xs, code, byName, missing) {
  const at = xs.findIndex((n) =>
    byName ? people[n] === people[codes.indexOf(code)] : codes[n] === code,
  )
  const seq = xs.slice(0, at < 0 ? xs.length : at + 1).map((n, i) => ({
    xs,
    focus: i,
    status:
      'Comparar ' +
      (byName ? people[n] + ' e Debinha' : codes[n] + ' e ' + code) +
      ' · ' +
      (i === at ? 'igual' : 'diferente'),
  }))
  const pos = at >= 0 ? at : missing === 0 && xs.length ? 0 : -1
  seq.push({
    xs: xs.filter((_, i) => i !== pos),
    status:
      pos >= 0
        ? 'Saiu ' + nameOf(xs[pos])
        : missing === 1
          ? 'Sem resposta'
          : 'Reserva ausente · fila preservada',
  })
  return seq
}
function queueFrames() {
  const [a, b] = s.picks
  if (!r) {
    let xs = [0, 1]
    return [2, 3].map((n) => {
      const collision = xs.findIndex((x) => people[x] === people[n])
      xs =
        b === 0 && collision >= 0
          ? xs.map((x, i) => (i === collision ? n : x))
          : a === 0
            ? [n, ...xs]
            : [...xs, n]
      return {
        xs,
        focus: xs.indexOf(n),
        status: 'Entrou ' + nameOf(n) + ' · ' + xs.length + ' reservas',
      }
    })
  }
  if (r === 1) return scan(lineup, 42, s.list[1] === 1, 2)
  return [
    ...scan(lineup, 99, false, a).map((v) => ({ ...v, title: 'Teste 1 · código 99' })),
    ...scan([], 99, false, b).map((v) => ({ ...v, title: 'Teste 2 · fila vazia' })),
  ]
}
const queueSummary = () =>
  '1 · ' +
  ['Saiu Debinha 17', 'Sem resposta', 'Ausente'][s.picks[0]] +
  ' / 2 · ' +
  (s.picks[1] ? 'Sem resposta' : 'Ausente')
function queue() {
  const frame = s.step ? queueFrames()[s.step - 1] : null
  const outcome = r === 2 && s.tested ? queueSummary() : ''
  const left =
    sub(frame?.title || ['Fila atual', 'Cancelar #42', 'Teste 1 · código 99'][r], 'Início → fim') +
    lineView(frame?.xs || (!r ? [0, 1] : lineup), frame?.focus) +
    note(
      outcome ||
        frame?.status ||
        ['Ordem de chegada', 'Debinha 42 pediu cancelamento', '99 não está na fila'][r],
      frame ? (tone === 'oops' ? 'needsFix' : 'signal') : '',
    ) +
    (!r && !frame
      ? '<div class="arrivals">' +
        icon('ticket') +
        '<b>Debinha · #42</b>' +
        icon('arrow-right') +
        '<b>Dedé · #57</b></div>'
      : r === 2 && !frame
        ? note('Teste 2 · procurar 99 em uma lista vazia', 'minor')
        : '')
  return block(
    left,
    !r
      ? group(0, 'Inserir cada chegada', ['No início', 'No fim']) +
          group(1, 'Se o nome se repetir', ['Substituir registro', 'Manter os dois'])
      : r === 1
        ? build()
        : group(
            0,
            'Fim da busca sem encontrar',
            ['Retirar o primeiro', 'Ficar sem resposta', 'Informar ausência'],
            'vertical',
          ) + group(1, 'Se a fila já estiver vazia', ['Informar ausência', 'Continuar buscando']),
  )
}
const table = (headers, rows, highlight = -1) =>
  '<table><thead><tr>' +
  headers.map((x) => '<th>' + x + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows
    .map(
      (row, i) =>
        '<tr class="' +
        (i === highlight ? 'selected' : '') +
        '">' +
        row.map((x) => '<td>' + x + '</td>').join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table>'
const types = ['Texto', 'Inteiro', 'Lógico']
function assign(head, fields, opts) {
  return (
    sub(head, s.targets.filter((v) => v >= 0).length + ' de 3') +
    '<div class="assignment">' +
    fields
      .map((v, i) =>
        choice(
          'field:' + i,
          v + ' · ' + (opts[s.targets[i]] || 'Escolher'),
          i === s.sel,
          '',
          false,
          '<b>' +
            v +
            '</b><span>' +
            (opts[s.targets[i]] || 'Escolher') +
            '</span>' +
            icon('chevron-right'),
        ),
      )
      .join('') +
    '</div>'
  )
}
function options(fields, opts) {
  return (
    cap('pencil', 'Definir · ' + fields[s.sel]) +
    '<div class="options">' +
    opts.map((v, i) => choice('set:' + i, v, s.targets[s.sel] === i)).join('') +
    '</div>' +
    note('Toque em qualquer campo para revisar.', 'minor')
  )
}
const columns = ['Código', 'Lugares', 'Confirmado']
function register() {
  const [a, b] = s.picks,
    rows = [
      ['007', '2', 'Sim'],
      ['041', '3', 'Não'],
    ]
  if (!r)
    return block(
      table(columns, rows) + assign('Tipos dos campos', columns, types),
      options(columns, types),
    )
  if (r === 1)
    return block(
      sub('Arquivo original', '2 linhas') +
        table(columns, rows) +
        note('Após a leitura · ' + (a < 0 ? 'aguardando' : a === 0 ? '7 e 41' : '007 e 041')) +
        note(
          'Total · ' +
            (b < 0
              ? blank
              : b === 0
                ? '5 lugares'
                : a < 0
                  ? 'Defina a leitura'
                  : a === 1
                    ? 'Texto não se soma'
                    : '48 (soma de códigos)'),
          'signal',
        ),
      group(0, 'Ler os códigos como', ['Inteiros', 'Texto']) +
        group(1, 'Somar a coluna', ['Lugares', 'Código']),
    )
  return block(
    sub('Lugares · inteiro positivo', 'Lote 2') +
      table(columns, rows) +
      note('Nova linha · marque a célula inválida') +
      '<div class="cells">' +
      ['Código 052', 'Lugares Sim', 'Confirmado Não']
        .map((v, i) => choice('pick:0:' + i, v, a === i))
        .join('') +
      '</div>',
    group(
      1,
      'Ao detectar o problema',
      ['Converter “Sim” em 1', 'Separar para revisão', 'Apagar o cadastro'],
      'vertical',
    ) +
      note(
        b === 1
          ? '2 linhas prontas · 1 em revisão'
          : b === 0
            ? 'Valor inventado · 1 lugar'
            : b === 2
              ? 'Uma inscrição perdida'
              : 'Aguardando decisão',
      ),
  )
}
const yn = (b) => (b ? 'Sim' : 'Não')
const machine = (left, mid, right) =>
  '<div class="diagram"><b>' +
  left +
  '</b>' +
  icon('arrow-right') +
  '<strong>' +
  mid +
  '</strong>' +
  icon('arrow-right') +
  '<b>' +
  right +
  '</b></div>'
const requests = [0, 2, 4],
  rules = ['pedido ≥ 0', 'pedido > 0', 'pedido > 1']
function simulate(n, op) {
  return n <= 3 && [n >= 0, n > 0, n > 1][op]
}
function admission() {
  const [a, b] = s.picks
  if (!r) {
    const fields = ['Vagas', 'Pedido', 'Confirmação']
    return block(
      machine('3 vagas<br>2 pessoas', 'Cabe?', 'Sim') + assign('Contrato da função', fields, types),
      options(fields, types),
    )
  }
  if (r === 1)
    return block(
      sub('Vagas livres', '3 por teste') +
        machine('Pedido', a < 0 ? '?' : a === 0 ? 'pedido < 3' : 'pedido ≤ 3', 'Cabe?') +
        table(
          ['Pedido', 'Previsão', 'Resposta'],
          [2, 3, 4].map((x, i) => [
            x,
            s.targets[i] < 0 ? blank : yn(!s.targets[i]),
            i < s.step ? yn(a ? x <= 3 : x < 3) : blank,
          ]),
          s.step - 1,
        ),
      group(0, 'Aceitar um pedido positivo se…', ['Pedido < vagas', 'Pedido ≤ vagas']) +
        '<div class="forecasts">' +
        [2, 3, 4]
          .map(
            (n, i) =>
              '<div><b>' +
              n +
              ' pessoas</b>' +
              [0, 1]
                .map((v) =>
                  choice(
                    'forecast:' + i + ':' + v,
                    yn(!v) + ' para ' + n,
                    s.targets[i] === v,
                    '',
                    false,
                    yn(!v),
                  ),
                )
                .join('') +
              '</div>',
          )
          .join('') +
        '</div>',
    )
  return block(
    sub('Regra atual', '3 vagas') +
      machine(
        a < 0 ? 'Pedido' : requests[a] + ' pessoas',
        'pedido ≤ 3',
        a < 0 ? '?' : yn(requests[a] <= 3),
      ) +
      table(
        ['Pedido', 'Atual', 'Corrigida'],
        [0, 1, 3, 4].map((n, i) => [n, yn(n <= 3), i < s.step ? yn(simulate(n, b)) : blank]),
        s.step - 1,
      ),
    group(0, 'Qual pedido revela a falha?', ['0', '2', '4']) +
      group(1, 'Exigir também…', rules, 'vertical'),
  )
}
const gateFields = ['Código', 'Endereço', 'Alergia', 'Turno'],
  gateVals = ['F-042', 'Rua fictícia', 'Ficha de saúde', 'Tarde']
function privacy() {
  const [a, b] = s.picks
  if (!r)
    return block(
      sub('Prévia da portaria', s.list.length + (s.list.length === 1 ? ' campo' : ' campos')) +
        '<div class="pass"><div>' +
        icon('ticket') +
        ' FESTIVAL</div>' +
        (s.list.length
          ? s.list
              .map((i) => '<p><small>' + gateFields[i] + '</small><b>' + gateVals[i] + '</b></p>')
              .join('')
          : '<p>Selecione os campos do ingresso</p>') +
        '</div>' +
        note('Dados fictícios · acesso ao turno da tarde', 'minor'),
      cap('eye', 'Mostrar na entrada') +
        '<div class="library">' +
        gateFields.map((x, i) => choice('toggle:' + i, x, s.list.includes(i))).join('') +
        '</div>' +
        note('Toque de novo para ocultar.'),
    )
  if (r === 1) {
    const fields = ['Apelido da conta', 'Endereço', 'Alergia'],
      opts = ['Dado de saúde', 'Identificação', 'Localização']
    return block(
      assign('Campos simulados', fields, opts) + note('Classifique o risco principal.'),
      options(fields, opts),
    )
  }
  return block(
    sub('Permissões', 'Lista de saúde') +
      machine(
        'Ficha',
        a < 0 ? 'Defina o acesso' : a ? 'Restrito' : 'Aberto',
        a < 0 ? '?' : a ? 'Saúde' : 'Todos',
      ) +
      note(
        'Na portaria · ' + (b < 0 ? 'aguardando' : b ? 'alergia e turno' : 'código e turno'),
        'signal',
      ),
    group(0, 'Acesso à lista de saúde', ['Toda a comissão', 'Equipe de saúde']) +
      group(1, 'Mostrar na portaria', ['Código e turno', 'Alergia e turno']),
  )
}
const reports = [
  'Um programa trancou os arquivos do palco e pede dinheiro para abrir.',
  'Um jogo grátis trouxe junto um programa que copia tudo o que é digitado.',
  'Milhares de aparelhos pediram a mesma página ao mesmo tempo. O site parou.',
]
const threats = [
  'Programa espião (spyware)',
  'Engano por mensagem (phishing)',
  'Sequestro de arquivos (ransomware)',
  'Excesso de pedidos (DDoS)',
]
function safety() {
  const [a, b] = s.picks
  if (!r)
    return block(
      '<div class="scenePic">' +
        badge(4) +
        '</div>' +
        sub('Registro do palco', 'Simulação') +
        note(
          s.list.length
            ? s.list.map((v) => ['Abertura', 'Alerta', 'Convite'][v] || '…').join(' → ')
            : 'Três relatos fora de ordem',
        ),
      build(),
    )
  if (r === 1) {
    const fields = ['Relato A', 'Relato B', 'Relato C']
    return block(
      reports
        .map((text, i) => '<div class="report"><b>' + 'ABC'[i] + '</b>' + text + '</div>')
        .join('') + assign('Nome do ataque', fields, threats),
      options(fields, threats),
    )
  }
  return block(
    '<div class="alertcard"><b>' +
      icon('shield-alert') +
      ' Convite não verificado</b><p>“Seu passe vence hoje. Abra o anexo agora para não perder a vaga.”</p><small>Mensagem fictícia · sem anexo real</small></div>' +
      note(
        a < 0
          ? 'Aguardando decisão'
          : a === 1
            ? 'Contato interrompido'
            : 'Ação arriscada · simulação',
      ),
    group(0, 'Primeira ação', ['Abrir para testar', 'Não interagir']) +
      group(1, 'Onde pedir ajuda?', ['Responder ao perfil', 'Canal oficial da escola'], 'vertical'),
  )
}
const messages = [
  'A comissão nunca sabe organizar nada.',
  'As duas oficinas começam às 14h. Quem quer fazer as duas precisa escolher.',
  'Vou publicar a conversa privada para mostrar quem errou.',
]
const phrasesA = [
  ['O horário ficou ruim para muita gente.', 'As oficinas de som e luz coincidem.'],
  ['Podemos mover luz para as 15h?', 'Podemos mover som para as 14h?'],
]
const phrasesB = [
  ['Vamos tentar embarcar mais rápido.', 'Precisamos de tempo para embarcar.'],
  ['Que tal luz das 16h às 17h?', 'Que tal luz das 15h às 16h?', 'Que tal luz das 13h às 14h?'],
]
const chat = (name, t, own = false) =>
  '<div class="post ' + (own ? 'mine' : '') + '"><b>' + name + '</b><p>' + t + '</p></div>'
function response() {
  const words = r === 1 ? phrasesA : phrasesB
  return words.map((ls, i) => ls[s.picks[i]] || '…').join(' ')
}
function timetable(b) {
  const slot = [3, 2, 0][b]
  const items = ['13h', '14h', '15h', '16h'].map((t, i) => {
    const value =
      i === slot
        ? i === 3
          ? 'Luz + ônibus'
          : 'Luz'
        : i === 1
          ? 'Som'
          : i === 3
            ? 'Ônibus'
            : 'Livre'
    return (
      '<div class="' +
      (i === slot ? (i === 3 ? 'overlap' : 'light') : i === 1 ? 'sound' : i === 3 ? 'bus' : '') +
      '"><b>' +
      t +
      '</b><span>' +
      value +
      '</span></div>'
    )
  })
  return '<div class="schedule" aria-label="Início de cada oficina">' + items.join('') + '</div>'
}
function debate() {
  const [a, b] = s.picks
  if (!r)
    return block(
      sub('Comissão do festival', 'Canal simulado') +
        table(
          ['Oficina', 'Início', 'Fim'],
          [
            ['Som', '14h', '15h'],
            ['Luz', '14h', '15h'],
          ],
        ) +
        note('Pedido da turma · participar das duas oficinas.'),
      '<div class="posts">' +
        messages
          .map((m, i) =>
            choice('pick:0:' + i, m, i === a, '', false, '<b>' + ['A', 'B', 'C'][i] + '</b>' + m),
          )
          .join('') +
        '</div>',
    )
  const sets = r === 1 ? phrasesA : phrasesB
  return block(
    sub('Comissão', s.won ? 'Resposta registrada' : 'Conversa simulada') +
      chat(
        'Produção',
        r === 1
          ? 'Som e luz estão marcadas das 14h às 15h. O que podemos mudar?'
          : 'Ônibus às 16h. Precisamos de 15 min para embarcar. Som fica das 14h às 15h.',
      ) +
      (r === 2 ? timetable(b) : '') +
      chat(s.won ? 'Sua resposta' : 'Sua prévia', response(), true),
    group(0, r === 1 ? 'Apresente o problema' : 'Responda à equipe', sets[0], 'vertical') +
      group(1, r === 1 ? 'Proponha uma mudança' : 'Oficina de luz', sets[1], 'vertical'),
  )
}

const scene = () => [queue, register, admission, privacy, safety, debate][id]()
const action = () =>
  id === 0 || (id === 2 && r > 0)
    ? 'Testar'
    : id === 5 && r > 0
      ? 'Enviar'
      : id === 1 && r === 1
        ? 'Importar'
        : 'Conferir'
const actionIcon = () =>
  action() === 'Testar'
    ? 'play'
    : action() === 'Enviar'
      ? 'send'
      : action() === 'Importar'
        ? 'file'
        : 'check'
function completion() {
  const filled = (xs) => xs.filter((x) => x != null && x >= 0).length
  if ((!id && r === 1) || (id === 4 && !r)) return [filled(s.list), 3]
  if (((id === 1 || id === 2) && !r) || ((id === 3 || id === 4) && r === 1))
    return [filled(s.targets), 3]
  if (id === 2 && r === 1) return [filled(s.targets) + Number(s.picks[0] >= 0), 4]
  if (id === 3 && !r) return [Math.min(1, s.list.length), 1]
  return [filled(s.picks.slice(0, 2)), id === 5 && !r ? 1 : 2]
}
const ready = () => {
  const [n, t] = completion()
  return n >= t
}
// O que falta para o botão principal agir, com o nome que está na tela.
function falta() {
  const vazio = (xs) => [0, 1, 2].find((i) => xs[i] == null || xs[i] < 0)
  if ((!id && r === 1) || (id === 4 && !r)) return fala.lugar(vazio(s.list))
  if (((id === 1 || id === 2) && !r) || ((id === 3 || id === 4) && r === 1))
    return [
      'Falta definir:',
      root.querySelectorAll('.assignment button b')[vazio(s.targets)].textContent,
    ]
  if (id === 1 && r === 2 && s.picks[0] < 0) return 'Falta marcar a célula inválida da nova linha.'
  if (id === 2 && r === 1 && s.picks[0] >= 0)
    return [
      'Falta prever a resposta para 2 pessoas.',
      'Falta prever a resposta para 3 pessoas.',
      'Falta prever a resposta para 4 pessoas.',
    ][vazio(s.targets)]
  if (id === 3 && !r) return 'Falta escolher pelo menos um campo do ingresso.'
  if (id === 5 && !r) return 'Falta escolher uma das três mensagens.'
  return fala.grupo(root.querySelector('.controls'), (n) => s.picks[n] >= 0)
}
function move(k, a, b) {
  if (k === 'pick') s.picks[a] = b
  if (k === 'field') s.sel = a
  if (k === 'set') {
    s.targets[s.sel] = a
    const next = s.targets.indexOf(-1)
    if (next >= 0) s.sel = next
  }
  if (k === 'forecast') s.targets[a] = b
  if (k === 'toggle') {
    const n = s.list.indexOf(a)
    if (n < 0) s.list.push(a)
    else s.list.splice(n, 1)
  }
  if (k === 'add') {
    const n = s.list.indexOf(null)
    if (n < 0) s.list.push(a)
    else s.list[n] = a
  }
  if (k === 'swap') {
    const other = a ? a - 1 : 1
    ;[s.list[other], s.list[a]] = [s.list[a], s.list[other]]
  }
  if (k === 'drop') {
    s.list[a] = null
    while (s.list.length && s.list.at(-1) == null) s.list.pop()
  }
  s.step = 0
  s.tested = false
}
function check() {
  const [a, b] = s.picks
  const miss = (n, m) => fail(m, 'pick:' + n + ':' + s.picks[n])
  const fields = (arr, m) => {
    const i = arr.findIndex((v, j) => s.targets[j] !== v)
    if (i < 0) return win()
    s.sel = i
    persist()
    fail(typeof m === 'string' ? m : m[i], 'field:' + i)
  }
  const play = (n, done) => {
    s.step = 0
    s.tested = false
    animate(
      (i) => (s.step = i + 1),
      n,
      () => {
        s.tested = true
        persist()
        done()
      },
      500,
    )
  }
  if (!id) {
    if (r === 1 && !(s.list[0] === 2 && s.list[2] === 0))
      return fail(msg.order, s.list[0] !== 2 ? 'drop:0' : 'drop:' + (s.list[1] === 0 ? 1 : 2))
    return play(queueFrames().length, () => {
      if (!r) return !a ? miss(0, msg.front) : !b ? miss(1, msg.overwrite) : win()
      if (r === 1) return s.list[1] === 1 ? fail(msg.name, 'drop:1') : win()
      return a !== 2 ? miss(0, a === 0 ? msg.missing : msg.lost) : b ? miss(1, msg.empty) : win()
    })
  }
  if (id === 1) {
    if (!r) return fields([0, 1, 2], msg.fields)
    return r === 1
      ? !a
        ? miss(0, msg.zeros)
        : b
          ? miss(1, msg.sum)
          : win()
      : a !== 1
        ? miss(0, msg.cell)
        : b !== 1
          ? miss(1, msg.guess)
          : win()
  }
  if (id === 2) {
    if (!r) return fields([1, 1, 2], msg.types)
    if (r === 1)
      return play(3, () => {
        const i = [0, 0, 1].findIndex((v, j) => s.targets[j] !== v)
        if (!a) return miss(0, msg.bound)
        if (i >= 0) return fail(msg.predict, 'forecast:' + i + ':' + s.targets[i])
        win()
      })
    return play(4, () =>
      a ? miss(0, msg.counter) : b !== 1 ? miss(1, b === 0 ? msg.accept : msg.omit) : win(),
    )
  }
  if (id === 3) {
    if (!r) {
      const diff = gateFields.findIndex((_, i) => s.list.includes(i) !== [0, 3].includes(i))
      return diff >= 0
        ? fail(s.list.includes(diff) ? msg.expose : msg.lack, 'toggle:' + diff)
        : win()
    }
    return r === 1
      ? fields([1, 2, 0], msg.risk)
      : !a
        ? miss(0, msg.audience)
        : b
          ? miss(1, msg.gate)
          : win()
  }
  if (id === 4) {
    if (!r) {
      const i = [2, 0, 1].findIndex((v, j) => s.list[j] !== v)
      return i < 0 ? win() : fail(msg.events, 'drop:' + i)
    }
    return r === 1
      ? fields([2, 0, 3], [msg.trava, msg.espia, msg.derruba])
      : !a || !b
        ? miss(!a ? 0 : 1, msg.help)
        : win()
  }
  if (!r) return a === 1 ? win() : miss(0, msg.attack)
  if (!a) return miss(0, r === 1 ? msg.vague : msg.last)
  if (r === 1 && b !== 0) return miss(1, msg.same)
  if (r === 2 && b !== 2) return miss(1, b === 0 ? msg.late : msg.tight)
  win()
}
function describe() {
  if (id === 5) return r ? response() : messages[s.picks[0]]
  if ((!id && r === 1) || (id === 4 && !r)) return s.list.map((i) => deck()[i]).join(' → ')
  if (id === 3 && !r) return s.list.map((i) => gateFields[i]).join(' · ')
  const assignments = [...root.querySelectorAll('.assignment button')].map(
    (x) => x.querySelector('b').textContent + ' → ' + x.querySelector('span').textContent,
  )
  const out = [...root.querySelectorAll('.group .on,.cells .on')].map((x) => x.textContent)
  if (id === 2 && r === 1)
    out.push(
      [2, 3, 4]
        .map(
          (n, i) =>
            n +
            ' pessoas · previ ' +
            yn(!s.targets[i]) +
            ' / obtive ' +
            yn(s.picks[0] ? n <= 3 : n < 3),
        )
        .join(' · '),
    )
  if (id === 2 && r === 2)
    out.push([0, 1, 3, 4].map((n) => n + ' → ' + yn(simulate(n, s.picks[1]))).join(' · '))
  if (!id && s.step)
    out.push(r === 2 ? queueSummary() : queueFrames().at(-1).xs.map(nameOf).join(' → '))
  return [...assignments, ...out].join(' · ')
}

// O que este nível tem de seu na tela comum (`computacao-comum/tela.js`).
const SIMULADORES = { 0: 'fila', 2: 'vagas' }
const { anotacao } = nivel
Object.assign(nivel, {
  lugar: () => ({ 4: 'festival' })[id] ?? 'lab',
  classe: () => 'mission h' + id + ' r' + r,
  noPalco: () =>
    s.tested && (id === 0 || (id === 2 && r > 0))
      ? [['inspect', 'Passo a passo', 'step-forward']]
      : id === 0
        ? [['fila', 'Simular fila', 'flask-conical']]
        : id === 2 && r === 1
          ? [['vagas', 'Vagas', 'flask-conical']]
          : id === 5 && r > 0
            ? [['compose', 'Minha versão', 'pencil']]
            : [],
  depois: () =>
    r === 2 && SIMULADORES[id] ? [botao(SIMULADORES[id], 'Laboratório', 'flask-conical')] : [],
  noFim: () =>
    SIMULADORES[id] ? [botao(SIMULADORES[id], 'Testar outro caso', 'flask-conical')] : [],
  naJanela: mexerNoSimulador,
  aoAbrir() {
    const { text, mark } = s.feedback ?? {}
    if (!Object.values(msg).includes(text)) return
    say = text
    tone = 'oops'
    bad = mark
  },
  aoErrar(text, mark) {
    s.feedback = { text, mark }
    persist()
  },
  aoGanhar() {
    if (id === 5 && r) data.posts[r] = response()
  },
  leitura: () => voiceCase[id * 3 + r],
  quadros: traceFrames,
  foco: (antes) =>
    antes.startsWith('add:') ? (fullProgram() ? '.main:enabled' : '.library button:enabled') : null,
  anotacao: (i) =>
    i !== 5
      ? anotacao(i)
      : data.stars[5] < 2
        ? proposta(false)
        : [...antesEDepois(), proposta(false), proposta(true)],
  noDiario: (i) =>
    [
      { nome: 'Laboratório', linhas: experiments(i) },
      {
        nome: 'Minha primeira versão',
        linhas: i === 5 && data.initialPlan ? [data.initialPlan] : [],
      },
    ].filter(({ linhas }) => linhas.length),
  adulto: {
    ...nivel.adulto,
    ajuda:
      'Peça uma previsão antes de testar. Depois, troquem uma condição. Que caso faria a primeira ideia falhar?',
    notas: [
      'As reservas e os relatos são fictícios. A conversa é um ensaio local. Um debate real mediado é opcional e pode ser observado à parte.',
    ],
    botoes: () => [
      botao('fila', 'Simulador da fila', 'flask-conical'),
      botao('vagas', 'Laboratório de vagas', 'flask-conical'),
    ],
  },
})
Object.assign(janelas, {
  fila: simuladorDaFila,
  vagas: laboratorioDeVagas,
  compose: minhaVersao,
})

comecar()
