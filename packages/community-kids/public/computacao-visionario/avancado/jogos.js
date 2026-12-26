// Mostra Sustentável · Visionário · Avançado
const { games, msg, more, why, answers, sequences } = roteiro
const fresh = () => ({
  picks: [-1, -1, -1, -1],
  list: [],
  view: 0,
  seen: 1,
  step: 0,
})
const data = {
  labDrafts: {},
  cover: notebook.cover === 1 ? 1 : 0,
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto,
  drafts: {},
  artTitle: clip(notebook.artTitle, 40),
  published:
    initial.stars[6] === 3 && notebook.published?.caption
      ? { art: notebook.published.art === 1 ? 1 : 0, caption: clip(notebook.published.caption, 40) }
      : null,
  notes: pages(notebook.notes, 500),
  answers: pages(notebook.answers, 420),
  experiments: Array.isArray(notebook.experiments)
    ? notebook.experiments
        .slice(-100)
        .filter((x) => integer(x?.id, 0, games.length - 1))
        .map((x) => ({ id: x.id, text: clip(x.text, 420) }))
    : [],
  log: Array.isArray(notebook.log)
    ? notebook.log
        .slice(-80)
        .filter((x) => integer(x?.id, 0, games.length - 1) && integer(x.r, 0, 2))
        .map((x) => ({
          id: x.id,
          r: x.r,
          ok: x.ok === true,
          t: clip(x.t, 230),
          move: clip(x.move, 700),
        }))
    : [],
}
function restore() {
  const limits = [
    [2, 2],
    [12],
    [12, 12],
    [2, 2, 2],
    [2, 2, 2],
    [2, 2],
    [2, 2],
    [40, 65],
    [2, 2],
    [],
    [2, 2],
    [2, 2],
    [60, 2],
    [2, 2],
    [3, 1, 2],
    [2, 2],
    [2, 2],
    [2, 2],
    [2, 2],
    [2, 2],
    [2],
  ]
  const ranges = {
    1: [[5]],
    2: [[1], [6]],
    7: [
      [20, 5],
      [45, 5],
    ],
    12: [[0, 10]],
    14: [[1]],
  }
  const distinct = (arr, count) =>
    Array.isArray(arr) &&
    arr.every((n) => integer(n, 0, count - 1)) &&
    new Set(arr).size === arr.length
  for (const i of games.keys()) {
    const trial = notebook.labDrafts?.[i]
    if (
      trial &&
      integer(trial.q, labConfig[i][1], labConfig[i][2]) &&
      (i !== 4 || trial.q % 5 === 0)
    ) {
      data.labDrafts[i] = {
        q: trial.q,
        signal: i === 2 && trial.signal === 1 ? 1 : 0,
        guess: clip(trial.guess, 180),
      }
    }
    const draft = initial.drafts[i]
    if (
      !integer(draft?.r, 0, 2) ||
      draft.r > data.stars[i] ||
      (data.stars[i] < 3 && draft.r !== data.stars[i])
    )
      continue
    const v = draft.s,
      j = draft.r,
      m = i * 3 + j
    if (v === null) {
      data.drafts[i] = { r: j, s: null }
      continue
    }
    if (
      !v ||
      !Array.isArray(v.picks) ||
      v.picks.length !== 4 ||
      !v.picks.every((n, k) => integer(n, -1, limits[m][k] ?? -1))
    )
      continue
    if (
      !v.picks.every((n, k) => {
        const [min, step = 1] = ranges[m]?.[k] ?? [0]
        return n === -1 || (n >= min && (n - min) % step === 0)
      })
    )
      continue
    if (!distinct(v.list, sequences[m]?.length ?? 0) || v.list.length > answers[m].length) continue
    const views = [10, 13, 17, 19, 20].includes(m) ? 2 : 1
    if (!integer(v.view, 0, views - 1) || !integer(v.seen, 1, (1 << views) - 1)) continue
    const clean = {
      ...fresh(),
      list: v.list,
      picks: v.picks,
      view: v.view,
      seen: v.seen,
      helped: v.helped === true,
    }
    if (m === 4 && integer(v.step, 0, 2)) clean.step = v.step
    if (m === 14) clean.proposed = v.proposed === true
    if (m === 18 && integer(v.art, 0, 1)) clean.art = v.art
    if ((m === 7 || m === 8) && integer(v.frame, 0, 3)) clean.frame = v.frame
    if (v.feedback === true && (!sequences[m] || v.list.length === answers[m].length))
      clean.feedback = true
    data.drafts[i] = { r: j, s: clean }
  }
}
function save() {
  const {
    last,
    auto,
    drafts,
    log,
    notes,
    answers,
    experiments,
    labDrafts,
    cover,
    artTitle,
    published,
  } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: {
      ...drafts,
      notebook: { log, notes, answers, experiments, labDrafts, cover, artTitle, published },
    },
  })
}

const tracks = [
  ['Código e controle', 'cpu', [0, 1, 2]],
  ['Projeto e defesa', 'clipboard-list', [3, 4]],
  ['Direitos e publicação', 'shield-check', [5, 6]],
]
const color = (i) => (i < 3 ? 0 : i < 5 ? 1 : 2)
const heading = (k, t, aside = '') =>
  '<div class="cap">' + icon(k) + '<b>' + t + '</b><small>' + aside + '</small></div>'
const pad = (n) => String(n).padStart(2, '0')
// Os campos numéricos podem manter o valor inicial. O serviço recebe a
// configuração efetivamente testada, sem notas, título ou relatos pessoais.
function answer(i, j, state) {
  const m = i * 3 + j
  if (sequences[m]) return state.list.map((n) => 'bloco-' + n)
  const values = answers[m].map((_, k) =>
    state.picks[k] < 0 ? numDefaults[m]?.[k] : state.picks[k],
  )
  return 'plano-' + values.join('-')
}
const experiments = (i) => data.experiments.filter((x) => x.id === i).map((x) => x.text)
const block = (view, pad) =>
  '<div class="board">' + view + '</div><div class="controls">' + pad + '</div>'
const note = (str, k = '') => '<div class="note ' + k + '">' + str + '</div>'
const table = (labels, rows, active = -1) =>
  '<table><thead><tr>' +
  labels.map((t) => '<th>' + t + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows
    .map(
      (line, i) =>
        '<tr class="' +
        (i === active ? 'hot' : '') +
        '">' +
        line.map((v) => '<td>' + v + '</td>').join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table>'
const group = (q, html, cls = '') =>
  '<section class="field ' + cls + '"><b>' + q + '</b><div>' + html + '</div></section>'
const option = (n, q, labels, cls = '') =>
  group(q, labels.map((v, k) => choice('pick:' + n + ':' + k, v, s.picks[n] === k)).join(''), cls)
const steps = (k, q, v, lo, hi, unit = '', jump = 1) =>
  group(
    q,
    tool(k + ':' + -jump, 'Diminuir ' + q, 'minus', 'stepper', v <= lo) +
      '<output>' +
      v +
      unit +
      '</output>' +
      tool(k + ':' + jump, 'Aumentar ' + q, 'plus', 'stepper', v >= hi),
    'number',
  )
const modes = (cmd, items, current) =>
  '<div class="tabs">' +
  items.map((v, i) => choice(cmd + ':' + i, v, current === i)).join('') +
  '</div>'
const info = (t, txt, ic = 'message-square-text') =>
  '<div class="quote">' + icon(ic) + '<div><b>' + t + '</b><p>' + txt + '</p></div></div>'
const mode = () => id * 3 + r

const numDefaults = { 1: [6], 2: [5, 9], 7: [25, 45], 12: [0], 14: [2, -1, -1] }
const runMode = () => [0, 1, 2, 7, 8, 9, 11, 12, 14].includes(mode())
const val = (n = 0) => (s.picks[n] < 0 ? (numDefaults[mode()]?.[n] ?? -1) : s.picks[n])
const adjust = (n, q, l, h, u = '', step = 1) => steps('adjust' + n, q, val(n), l, h, u, step)
// O que falta para o botão principal agir, com o nome que está na tela.
function falta() {
  const m = mode(),
    aberta = (n) => val(n) >= 0
  if (m === 9) return fala.lugar(s.list.length)
  if (m === 4 && s.step < 2) return 'Falta rodar os programas até o passo 20.'
  if (m === 17 && s.seen !== 3)
    return 'Falta ler as duas permissões. Abra a que você ainda não leu.'
  if (m === 14 && !s.proposed && aberta(1)) return 'Falta apresentar a proposta ao conselho.'
  if (m === 10 && !s.view) return 'Falta abrir a revisão de Debinha.'
  if (m === 13 && !s.view) return 'Falta desconectar a sonda e ver o que a bomba faz.'
  if (m === 19 && !s.view) return 'Falta conhecer o relato. Ouça ou leia.'
  if (m === 20 && s.seen !== 3) return 'Falta visitar a tela Dados.'
  if (m === 20 && s.view) return 'Falta voltar à capa.'
  return fala.grupo(root.querySelector('.arena'), aberta)
}
/** O que a rodada pede antes de o botão agir: rodar, ler ou apresentar. */
function porFazer() {
  const m = mode()
  return (
    (m === 4 && s.step < 2) ||
    ([17, 20].includes(m) && s.seen !== 3) ||
    (m === 14 && !s.proposed) ||
    ([10, 13, 19].includes(m) && !s.view) ||
    (m === 20 && !!s.view)
  )
}
function ready() {
  if (porFazer()) return false
  if (mode() === 14 && (val(1) === 0 || val() * 120 + 40 > 180)) return true
  return mode() === 9 ? s.list.length === 3 : answers[mode()].every((_, i) => val(i) >= 0)
}
function correct() {
  if (mode() === 7)
    return cycle([35, 34, 54, 55], 35, 55).every((x, i) => x.on === simulation()[i].on)
  if (mode() === 8) return simulation().every((x, i) => x.on === (i === 0))
  if (mode() === 1) return [8, 9, 10].every((x) => compile(0, val()).run(x) === x <= 9)
  return answers[mode()].every((v, i) => (mode() === 9 ? s.list[i] : val(i)) === v)
}
function move(k, a, b) {
  if (k === 'pick') s.picks[a] = b
  // Os botões do quadro também dizem o que falta antes deles.
  if (k === 'propose' && val(1) < 0) {
    tell(falta(), 'info')
    return true
  }
  if (k === 'propose') s.proposed = true
  if (mode() === 14 && (k === 'adjust0' || (k === 'pick' && a === 1))) {
    s.proposed = false
    s.picks[2] = -1
  }
  if (k === 'swap') {
    const t = s.list[a]
    s.list[a] = s.list[a - 1]
    s.list[a - 1] = t
  }
  if (k.startsWith('adjust')) {
    const n = +k.at(-1)
    s.picks[n] = val(n) + a
  }
  if (k === 'tab') {
    s.view = a
    s.seen |= 1 << a
  }
  if (k === 'advance') s.step++
  if (k === 'add') s.list.push(a)
  if (k === 'drop') s.list.splice(a, 1)
  if (k === 'art') s.art = a
  if (k === 'playVoice') {
    s.view = 1
    speak(more[19])
  }
  if (k === 'preview') s.view = 1
  if (k === 'rewind') s.step = 0
  s.running = false
}
function check() {
  if (mode() === 7 || mode() === 8) {
    const seq = simulation()
    return animate(
      (i) => {
        s.frame = i
        s.running = true
      },
      seq.length,
      () => {
        s.running = false
        if (!correct()) {
          const expected =
            mode() === 7 ? cycle([35, 34, 54, 55], 35, 55) : cycle([29, null, null, 60], 35, 55)
          s.frame = Math.max(
            0,
            seq.findIndex((x, i) => x.on !== expected[i].on),
          )
          fail()
        } else win()
      },
      480,
    )
  }
  correct() ? win() : fail()
}
const code = (l) =>
  '<div class="snippet">' +
  l.map((x, i) => '<div><i>' + pad(i + 1) + '</i>' + x + '</div>').join('') +
  '</div>'
function compile(type, max) {
  if (type === 0)
    return { label: 'inteiro de 1 a ' + max, run: (x) => Number.isInteger(x) && x >= 1 && x <= max }
  if (type === 1) return { label: 'texto não vazio', run: (x) => String(x).trim().length > 0 }
  if (type === 2)
    return {
      label: 'número de 1 a ' + max,
      run: (x) => typeof x === 'number' && x >= 1 && x <= max,
    }
  return { label: '?', run: () => null }
}
function verdict(v) {
  return v === null ? '—' : v ? '<b class="ok">Aceita</b>' : '<b class="no">Recusa</b>'
}
function testForm(max, n, other = 10) {
  const fn = compile(0, max)
  return (
    code(['gerar ( vagas, ' + max + ' )', 'validar grupo → ' + fn.label]) +
    table(
      ['Grupo', 'Resultado'],
      [n, other].map((x, i) => [(i ? 'B' : 'A') + ' · ' + x + ' pessoas', verdict(fn.run(x))]),
    )
  )
}
// Quantas ordens de visita existem e quanto um computador leva para testar todas.
function ordens(n) {
  let total = 1n
  for (let i = 2n; i <= n; i++) total *= i
  return total
}
function demora(n) {
  const segundos = Number(ordens(n)) / 1e9,
    anos = segundos / 31557600
  if (segundos < 1) return 'menos de 1 segundo'
  if (segundos < 60) return Math.round(segundos) + ' segundos'
  if (segundos < 3600) return Math.round(segundos / 60) + ' minutos'
  if (segundos < 86400) return Math.round(segundos / 3600) + ' horas'
  if (anos < 1) return Math.round(segundos / 86400) + ' dias'
  if (anos < 1e6) return Math.round(anos).toLocaleString('pt-BR') + ' anos'
  return Math.round(anos / 1e6) + ' milhões de anos'
}
const visitas = (cidades, active = -1) =>
  table(
    ['Cidades', 'Ordens de visita', 'Tempo para testar'],
    cidades.map((n) => {
      const total = ordens(n)
      return [
        n,
        total < 1000000000n
          ? total.toLocaleString('pt-BR')
          : 'número de ' + String(total).length + ' algarismos',
        demora(n),
      ]
    }),
    active,
  )
const degrees = (x) => (x == null ? 'Sem sinal' : x + '%')
/** `direto`: a bomba liga quando o sinal volta, sem olhar o número da leitura. */
function cycle(readings, low, high, stop = true, valid = true, direto = false) {
  let on = false
  return readings.map((v, i) => {
    const prior = on
    if (v == null) on = !valid && i > 0 && readings[i - 1] === null ? true : stop ? false : prior
    else if (direto && i > 0 && readings[i - 1] === null) on = true
    else if (v < low) on = true
    else if (v >= high) on = false
    return { v, on, prior }
  })
}
function simulation() {
  return mode() === 7
    ? cycle([35, 34, 54, 55], val(), val(1))
    : cycle([29, null, null, 60], 35, 55, val() === 1, val(1) !== 1, val(1) === 2)
}
function garden(on = false, art = 0, moist = 35) {
  const soil = art ? '#e6a351' : '#c98457'
  return (
    '<svg class="garden" viewBox="0 0 440 132" role="img" aria-label="Canteiro com sonda e bomba ' +
    (on ? 'ligada' : 'desligada') +
    '"><rect width="440" height="132" rx="14" fill="' +
    (art ? '#fef0d7' : '#e3f6fa') +
    '"/><circle cx="381" cy="32" r="18" fill="#ffc04a"/><path d="M0 95 Q120 14 232 90 T440 59 V132 H0" fill="#abdcb9"/><path d="M0 86Q64 59 156 93T440 77V132H0" fill="#80c89e"/><path d="M50 93 H391 L380 124 H61 Z" fill="' +
    soil +
    '" stroke="#824631" stroke-width="3"/>' +
    rep(
      art ? 4 : 3,
      (i) =>
        '<g transform="translate(' +
        (140 + i * (art ? 65 : 88)) +
        ' 97)"><path d="M0 0 V-36" stroke="#126746" stroke-width="4"/><path d="M0 -12 Q-32 -10 -26 -36 Q-3 -33 0 -12" fill="#15966b"/><path d="M0 -25 Q6 -51 28 -47 Q26 -22 0 -25" fill="#087856"/>' +
        (art ? '<circle cx="-6" cy="-35" r="9" fill="#ea6541"/>' : '') +
        '</g>',
    ).replaceAll('</g>,', '</g>') +
    '<path d="M62 73V24H324" fill="none" stroke="#314768" stroke-width="8" stroke-linejoin="round"/>' +
    rep(
      3,
      (i) =>
        '<g transform="translate(' +
        (145 + 88 * i) +
        ' 24)"><path d="M-8 6H8" stroke="#213b63" stroke-width="7"/>' +
        (on
          ? '<path class="rain" d="M-6 12l-9 28m15-28v32m6-32 9 28" stroke="#1377e7" stroke-dasharray="5 5" stroke-width="3"/>'
          : '') +
        '</g>',
    ) +
    '<rect x="34" y="50" width="55" height="39" rx="9" fill="' +
    (on ? '#1760d9' : '#526688') +
    '"/><circle cx="61" cy="70" r="10" stroke="white" fill="none" stroke-width="4"/><path d="M360 68V105" stroke="#253652" stroke-width="5"/><rect x="335" y="53" width="55" height="26" rx="6" fill="#233352"/><text x="362" y="71" fill="white" text-anchor="middle" font-size="16" font-weight="bold">' +
    (moist == null ? '?' : moist + '%') +
    '</text></svg>'
  )
}
function programBench(max) {
  const prior = compile(0, 6),
    next = compile(0, max)
  const verdictShort = (pass) => (pass ? '<b class="ok">Cabe</b>' : '<b class="no">Excede</b>')
  return (
    code(['campo vagas · máximo ' + max, 'gerar → validar ' + next.label]) +
    table(
      ['Regra', '8 pessoas', '9 pessoas', '10 pessoas'],
      [prior, next].map((f, i) => [
        i ? 'Nova' : 'Anterior',
        ...[8, 9, 10].map((x) => verdictShort(f.run(x))),
      ]),
    )
  )
}
const rodando = '<b class="no">Rodando</b>',
  terminou = '<b class="ok">Terminou</b>'
function programas() {
  const passos = s.won ? 3 : s.step
  return (
    table(
      ['Programa', 'Passo 8', 'Passo 20', ...(s.won ? ['Passo 40'] : [])],
      [
        ['A', terminou, terminou, terminou],
        ['B', rodando, rodando, terminou],
        ['C', rodando, rodando, rodando],
      ].map(([nome, ...visto]) => [
        nome,
        ...visto.slice(0, s.won ? 3 : 2).map((v, i) => (i < passos ? v : '…')),
      ]),
    ) +
    (s.won
      ? note('C pode parar no passo 41 ou nunca parar.', 'result')
      : tool(
          s.step < 2 ? 'advance' : 'rewind',
          ['Rodar até o passo 8', 'Rodar até o passo 20', 'Rodar de novo'][s.step],
          s.step < 2 ? 'step-forward' : 'rotate-ccw',
          'wide',
        ))
  )
}
function readReason(x, low, high, i, valid) {
  if (x.v == null)
    return x.on
      ? i === 2 && !valid
        ? 'O tempo passou, mas ainda não há leitura.'
        : 'Sem sinal, a bomba continuou ligada.'
      : 'Sinal ausente. Bomba em parada segura.'
  if (x.on && x.v >= high) return 'O sinal voltou, e a bomba ligou sem olhar os ' + x.v + '%.'
  if (x.v < low) return x.v + '% abaixo de ' + low + '% · ligar.'
  if (x.v >= high) return x.v + '% atingiu ou superou ' + high + '% · desligar.'
  return x.v + '% entre os limites · manter ' + (x.prior ? 'ligada.' : 'desligada.')
}
function meter(seq, index) {
  return (
    '<div class="meter">' +
    seq
      .map(({ on, v }, i) =>
        choice(
          'frame:' + i,
          'Leitura ' + (i + 1) + ' · ' + degrees(v) + ' · bomba ' + (on ? 'ligada' : 'desligada'),
          i === index,
          'reading',
          false,
          '<b>' +
            degrees(v) +
            '</b><span class="' +
            (on ? 'ok' : '') +
            '">' +
            (on ? 'Ligada' : 'Desligada') +
            '</span>',
        ),
      )
      .join('') +
    '</div>'
  )
}
function robot() {
  const seq = simulation(),
    index = s.frame ?? 0,
    active = seq[index],
    limits = mode() === 7
  return (
    garden(active.on, 0, active.v) +
    meter(seq, index) +
    note(readReason(active, limits ? val() : 35, limits ? val(1) : 55, index, val(1) !== 1))
  )
}
function budget(a, b) {
  const cost = 120 * a + (b === 1 ? 40 : 0),
    under = cost <= 180,
    ok = under && b === 1
  const reply = !s.proposed
    ? 'Precisamos de um piloto com vistoria. O que cabe no orçamento?'
    : !under
      ? 'O custo supera nosso limite. Envie um orçamento menor.'
      : b !== 1
        ? 'Falta a vistoria. Pode incluir essa etapa?'
        : s.won
          ? 'Acordo registrado. Vamos medir antes de ampliar.'
          : 'Aceitamos o piloto se houver nova medição antes de ampliar. Como seguimos?'
  return block(
    info('Conselho simulado · R$ 180', reply, 'messages-square') +
      table(
        ['Item', 'Valor'],
        [
          [a + ' × canteiro', 'R$ ' + a * 120],
          ['Vistoria', b === 1 ? 'R$ 40' : '—'],
          ['Total', 'R$ ' + cost],
        ],
      ) +
      note(
        under ? 'Saldo · R$ ' + (180 - cost) : 'Excesso · R$ ' + (cost - 180),
        under ? '' : 'warning',
      ),
    adjust(0, 'Canteiros', 1, 3) +
      option(1, 'Vistoria · R$ 40', ['Sem vistoria', 'Incluir']) +
      (s.proposed && ok
        ? option(2, 'Resposta ao conselho', [
            'Medir antes',
            'Ampliar já',
            'Ampliar se sobrar dinheiro',
          ])
        : tool(
            'propose',
            s.proposed ? 'Revise os valores' : 'Apresentar proposta',
            'send',
            'wide',
            !!s.proposed,
          )),
  )
}

/** As regras do gerador, na ordem do `compile`. */
const REGRAS = ['Inteiro de 1 a 6', 'Texto não vazio', 'Número de 1 a 6']
function scene() {
  const m = mode(),
    a = val(),
    b = val(1),
    v = s.view,
    o = option,
    h = heading
  switch (m) {
    case 0: {
      const f = compile(a, 6),
        g = compile(b, 6)
      return block(
        h('code-xml', 'Programa gerado') +
          code(['título → ' + f.label, 'vagas → ' + g.label]) +
          table(
            ['Teste', 'Validação'],
            [
              ['Título · Horta', verdict(f.run('Horta'))],
              ['Título vazio', verdict(f.run(''))],
              ['Vagas · 2,5', verdict(g.run(2.5))],
            ],
          ),
        o(0, 'Título · texto obrigatório', REGRAS) + o(1, 'Vagas · contagem de 1 a 6', REGRAS),
      )
    }
    case 1:
      return block(
        h('workflow', 'Código e saída') + programBench(a),
        note('Oficina · 9 lugares disponíveis') +
          adjust(0, 'Limite da descrição', 5, 12) +
          note('A linha nova é recalculada a cada ajuste.'),
      )
    case 2:
      return block(
        h('file-check-2', 'Validação', 'Antes · 1 a 9') + testForm(b, a),
        adjust(0, 'Grupo A · pessoas', 1, 12) + adjust(1, 'Limite na descrição', 6, 12),
      )
    case 3:
      return block(
        h('clock', 'Volta por várias cidades', '1 bilhão por segundo') + visitas([5, 10, 25]),
        [
          'Achar a música mais votada',
          'Escolher a música mais bonita',
          'Testar toda ordem de visita a 25 cidades',
        ]
          .map((q, i) => o(i, q, ['Dá', 'Demora demais', 'Falta definir']))
          .join(''),
      )
    case 4:
      return block(
        h('cpu', 'Programas em execução') + programas(),
        ['A', 'B', 'C']
          .map((q, i) => o(i, 'Programa ' + q, ['Termina', 'Nunca termina', 'Não dá para saber']))
          .join(''),
      )
    case 5:
      return block(
        h('file-check-2', 'Teste do verificador') +
          table(
            ['O programa repete…', 'Resposta'],
            [
              ['10 vezes', '<b class="ok">Termina</b>'],
              ['enquanto 1 for menor que 2', '<b class="ok">Nunca termina</b>'],
              ['até achar algo que talvez não exista', '<b class="no">Sem resposta</b>'],
            ],
          ),
        o(0, 'Um verificador pode acertar…', ['Sempre', 'Muitas vezes', 'Nunca']) +
          o(1, 'Quando não souber, ele deve…', [
            'Dizer que não termina',
            'Avisar e pedir revisão',
            'Esperar calado',
          ]),
      )
    case 6:
      return block(
        h('circuit-board', 'Circuito de irrigação') +
          garden(a === 0 && b === 1, 0, a === 0 ? 24 : null) +
          pipe([
            ['sonda', 'relógio', 'termômetro'][a] || 'entrada',
            'controle',
            ['luz', 'bomba', 'rodas'][b] || 'saída',
          ]),
        o(0, 'Entrada · umidade', ['Sonda', 'Relógio', 'Termômetro']) +
          o(1, 'Saída · irrigação', ['Lâmpada', 'Bomba', 'Rodas']),
      )
    case 7:
      return block(
        h('cpu', 'Ciclo da bomba', 'Início · desligada') + robot(),
        adjust(0, 'Ligar abaixo de', 20, 40, '%', 5) +
          adjust(1, 'Desligar a partir de', 45, 65, '%', 5) +
          note('Entre os limites, mantenha o estado anterior.'),
      )
    case 8:
      return block(
        h('unplug', 'Teste de interrupção', '1 min por leitura') +
          (a >= 0 && b >= 0
            ? robot()
            : garden(true, 0, 29) + note('29% → sem sinal → sem sinal → 60%')),
        o(0, 'Ao perder o sinal', ['Manter estado', 'Desligar', 'Repetir a última leitura']) +
          o(1, 'Voltar a operar', [
            'Com leitura válida',
            'Após 1 minuto',
            'Ligar assim que o sinal voltar',
          ]),
      )
    default:
      return project(m, a, b, v)
  }
}

const pipe = (items) =>
  '<div class="pipe">' +
  items.map((x) => '<span>' + x + '</span>').join(icon('arrow-right')) +
  '</div>'
function volumes(n = 90) {
  return (
    '<div class="volumes" role="img" aria-label="Manual, 120 litros. Robô, ' +
    n +
    ' litros.">' +
    [120, n]
      .map(
        (v, i) =>
          '<div><b>' +
          (i ? 'Robô' : 'Manual') +
          '</b><span><i style="width:' +
          (v / Math.max(n, 120)) * 100 +
          '%"></i></span><strong>' +
          v +
          ' L</strong></div>',
      )
      .join('') +
    '</div>'
  )
}
function orderPanel() {
  const list = sequences[9]
  return (
    '<b>Ordem no quadro</b><div class="slots">' +
    rep(
      3,
      (i) =>
        '<div class="placed">' +
        btn(
          'drop:' + i,
          list[s.list[i]] || 'Espaço ' + (i + 1),
          '<i>' +
            pad(i + 1) +
            '</i>' +
            (list[s.list[i]] || '…') +
            (s.list[i] != null ? icon('x') : ''),
          'slot ' + (s.list[i] != null ? 'filled' : ''),
          s.list[i] == null,
        ) +
        (i > 0 && s.list[i] != null
          ? btn('swap:' + i, 'Subir ' + list[s.list[i]], icon('arrow-up'), 'rise')
          : '') +
        '</div>',
    ) +
    '</div><div class="supply">' +
    list.map((t, i) => (s.list.includes(i) ? '' : tool('add:' + i, t, 'plus'))).join('') +
    '</div>'
  )
}
function boardDays(remove, days = 3) {
  const tasks = ['Teste', 'Teste', 'Análise', 'Animação'].filter((_, i) =>
    remove === 0 ? i >= 2 : remove === 1 ? i !== 2 : remove === 2 ? i !== 3 : true,
  )
  return (
    '<div class="days">' +
    tasks
      .map(
        (x, i) =>
          '<div class="' +
          (i >= days ? 'late' : '') +
          '">Dia ' +
          (i + 1) +
          '<b>' +
          x +
          '</b></div>',
      )
      .join('') +
    '</div>' +
    note(
      tasks.length + ' dias de trabalho · ' + days + ' disponíveis',
      tasks.length > days ? 'warning' : '',
    )
  )
}
const transcript = 'Na semana do teste, o robô usou trinta litros a menos no canteiro.'
const credit = 'Canteiro · Debinha · Acervo local · CC BY 4.0 · cores adaptadas'
function exhibit(v, art, caption, final = false) {
  return (
    '<section class="exhibit"><small>' +
    (final ? 'Sala local' : 'Prévia') +
    ' · ' +
    (v ? 2 : 1) +
    ' / 2</small>' +
    (v
      ? '<h2>Uma semana de rega</h2>' +
        volumes() +
        (initial.narracao ? tool('sound', 'Ouvir o relato', 'volume-2', 'wide') : '') +
        '<p>' +
        transcript +
        '</p><small>Voz sintetizada · uso local</small>'
      : '<h2>' +
        esc(caption || 'O canteiro da mostra') +
        '</h2>' +
        garden(true, art, 34) +
        '<p>O piloto poupou 30 litros em uma semana.</p><small>' +
        credit +
        '</small>') +
    '</section>'
  )
}
function project(m, a, b, v) {
  const h = heading,
    o = option
  switch (m) {
    case 9:
      return block(
        h('clipboard-list', 'Entregas do projeto') +
          table(
            ['Área', 'Precisa de'],
            [
              ['Análise', 'Robô pronto'],
              ['Biologia', 'Requisitos da planta'],
              ['Programação', 'Faixa de umidade'],
            ],
          ),
        orderPanel(),
      )
    case 10:
      return block(
        h('history', 'Ficha do canteiro') +
          info('Versão 1 · Debinha', 'Umidade registrada · 53%', 'file-text') +
          (v
            ? info('Debinha · revisão simulada', 'Inverti os dígitos. A sonda marcou 35%.')
            : tool('preview', 'Abrir revisão', 'messages-square', 'wide')) +
          (v && a >= 0
            ? note(
                ['Substitui versão 1 · 35%', 'Versão 2 · 35%', 'Versão 2 · 44%'][a] +
                  ' · ' +
                  (['Debinha', 'você', 'Debinha e você'][b] || 'autoria pendente'),
              )
            : ''),
        o(0, 'Atualizar ficha', ['Sobrescrever', 'Nova versão', 'Média das duas']) +
          o(1, 'Autoria da medição', ['Debinha', 'Eu', 'Debinha e eu']),
      )
    case 11:
      return block(
        h('calendar-days', 'Plano revisado') +
          boardDays(a) +
          info(
            'Debinha · revisão simulada',
            'Preciso mostrar que o robô é seguro e quanto ele economizou. Cabe tudo em três dias?',
          ) +
          (a >= 0 && b >= 0
            ? note(
                b === 1
                  ? 'Resposta · A sonda atrasou. Vamos adiar ' +
                      ['o teste.', 'a análise.', 'a animação.'][a]
                  : b
                    ? 'Debinha ainda espera uma resposta.'
                    : 'Resposta · Vamos entregar tudo em três dias.',
              )
            : ''),
        o(0, 'Adiar', ['Teste', 'Análise', 'Animação']) +
          o(1, 'Resposta à revisão', ['Manter tudo', 'Explicar o corte', 'Não responder']),
      )
    case 12:
      return block(
        h('chart-no-axes-column', 'Volume de água', '1 canteiro') +
          volumes() +
          note('Dois períodos de sete dias no mesmo canteiro, com condições comparáveis.'),
        adjust(0, 'Economia no piloto', 0, 60, ' L', 10) +
          o(1, 'Conclusão', ['Neste teste', 'Em toda estação', 'Em qualquer horta']),
      )
    case 13:
      return block(
        info('Conselho', 'Que defeito pode inundar a horta?') +
          garden(!v, 0, v ? null : 31) +
          tool(
            'preview',
            v ? 'Sinal perdido · bomba parada' : 'Desconectar sonda',
            'unplug',
            'wide',
            !!v,
          ),
        o(0, 'Pode inundar a horta', [
          'Sonda sem sinal',
          'Sonda presa em 20%',
          'Falta de energia',
        ]) +
          o(
            1,
            'O que dizer ao conselho?',
            [
              'O robô passou no teste e é seguro',
              'Falta testar a sonda presa',
              'Falta testar a sonda sem sinal',
            ],
            'vertical',
          ),
      )
    case 14:
      return budget(a, b)
    case 15:
      return block(
        h('image', 'Acervo local') +
          garden(false, 1, 45) +
          note(
            'Canteiro · Debinha · CC BY 4.0. Pode adaptar com crédito, referência à licença e aviso de mudança.',
          ) +
          (a >= 0
            ? info(
                'Crédito na peça',
                ['Debinha', 'Canteiro · Debinha · Acervo local · CC BY 4.0', 'Canteiro · Debinha'][
                  a
                ] +
                  ['', '', ' · seu nome na autoria'][b < 0 ? 0 : b] +
                  (b === 0 ? ' · cores adaptadas' : ''),
                'stamp',
              )
            : ''),
        o(0, 'Referência', ['Só autora', 'Obra, autora e licença', 'Obra e autora']) +
          o(1, 'Mudança de cor', ['Registrar', 'Omitir', 'Pôr meu nome na autoria']),
      )
    case 16:
      return block(
        h('shield-check', 'Alcance das permissões') +
          table(
            ['Item', 'Uso permitido'],
            [
              ['Retrato', 'Mural físico da sala'],
              ['Desenho', 'Mostra com crédito'],
              ['Telefone', 'Confirmar horário'],
            ],
          ) +
          note('Mostra digital · ' + (['desenho', 'retrato', 'retrato'][a] || 'sem imagem')),
        o(0, 'Imagem da mostra digital', ['Desenho', 'Retrato', 'Retrato com crédito']) +
          o(
            1,
            'Resposta à loja',
            [
              'Pode, os números já são nossos',
              'Só com nova autorização das pessoas',
              'Pode, se der para sair da lista depois',
            ],
            'vertical',
          ),
      )
    case 17:
      return block(
        modes('tab', ['Desenho', 'Áudio'], v) +
          info(
            v ? 'Voz · autorização local' : 'Canteiro · CC BY 4.0',
            v
              ? 'Somente na sala deste aparelho. A autorização prevê retirada mediante pedido.'
              : 'É permitido compartilhar e adaptar com os créditos e as condições da licença.',
            v ? 'volume-2' : 'image',
          ) +
          note(
            s.seen !== 3
              ? 'Confira o outro termo.'
              : a === 0
                ? 'Alcance · qualquer visitante da internet.'
                : a === 1
                  ? 'Alcance · acesso neste aparelho.'
                  : a === 2
                    ? 'Alcance · quem tiver a senha, em qualquer aparelho.'
                    : 'Dois termos lidos.',
          ),
        o(0, 'Publicar a montagem', ['Site aberto', 'Sala local', 'Site com senha']) +
          o(
            1,
            'Se pedirem a retirada da voz',
            ['Retirar e registrar', 'Pedir o motivo antes', 'Esperar a mostra acabar'],
            'vertical',
          ),
      )
    case 18:
      return block(
        h('palette', 'Capa da exposição') +
          garden(true, s.art ?? data.cover, 34) +
          modes('art', ['Horta', 'Tomateiros'], s.art ?? data.cover) +
          '<label class="author">Título opcional<input maxlength="40" data-nota="artTitle" placeholder="O canteiro da mostra" value="' +
          esc(data.artTitle) +
          '"></label>',
        o(0, 'Legenda', ['30 L a menos no piloto', 'Sempre poupa 30 L', 'Um robô econômico']) +
          o(1, 'Crédito da ilustração', ['Sem crédito', 'Debinha e licença', 'Só Debinha']) +
          note(b === 1 ? credit : 'Use um título sem dados pessoais.'),
      )
    case 19:
      return block(
        h('audio-lines', 'Trilha da mostra') +
          volumes() +
          '<div class="tabs">' +
          (initial.narracao ? tool('playVoice', 'Ouvir fala', 'volume-2') : '') +
          tool('preview', 'Ler roteiro', 'file-text') +
          '</div>' +
          (v ? note(transcript) : ''),
        o(
          0,
          'Transcrição',
          [
            'Na semana do teste, o robô usou trinta litros no canteiro.',
            transcript,
            'O robô gastou menos água.',
          ],
          'vertical',
        ) +
          o(1, 'Descrição do gráfico', [
            'Manual 120 L, robô 90 L',
            'A barra verde é menor que a roxa',
            'Um gráfico com duas barras',
          ]),
      )
    case 20:
      return block(
        exhibit(v, data.cover, data.artTitle) +
          tool(
            'tab:' + (1 - v),
            v ? 'Voltar à capa' : 'Ver dados',
            v ? 'arrow-left' : 'arrow-right',
            'wide',
          ),
        note(
          'Visita · ' +
            (s.seen !== 3 ? 'capa aberta' : v ? 'dados abertos' : 'ida e volta completas'),
        ) +
          o(0, 'Onde publicar?', ['Site aberto', 'Sala local', 'Rede social da escola']) +
          note('Áudio autorizado neste aparelho. A exposição fica neste navegador.'),
      )
  }
}
function feedback() {
  const m = mode(),
    a = val(),
    b = val(1)
  const reason = [
    a !== 1 ? 0 : b === 2 ? 2 : 1,
    a < 8 ? 0 : a === 8 ? 1 : 2,
    a === 7 ? 0 : b === 9 ? 1 : 2,
    a !== 0 ? 0 : b !== 2 ? 1 : 2,
    a !== 0 ? 0 : 1,
    a === 0 ? 0 : a === 2 ? 1 : b === 0 ? 2 : 3,
    a === 1 ? 0 : a === 2 ? 2 : b === 0 ? 1 : 3,
    a > 35 ? 0 : a < 35 ? 1 : b < 55 ? 2 : 3,
    a === 0 ? 0 : a === 2 ? 2 : b === 2 ? 3 : 1,
    s.list[0] === 1 ? 0 : s.list[0] === 0 ? 1 : 2,
    a === 0 ? 0 : a === 2 ? 2 : b === 1 ? 1 : 3,
    a === 0 ? 0 : a === 1 ? 1 : b === 0 ? 2 : 3,
    a !== 30 ? 0 : b === 1 ? 1 : 2,
    a === 0 ? 0 : a === 2 ? 1 : b === 2 ? 3 : 2,
    a * 120 + (b === 1 ? 40 : 0) > 180 ? 0 : b !== 1 ? 1 : val(2) === 1 ? 2 : 3,
    a === 0 ? 0 : a === 2 ? 2 : b === 1 ? 1 : 3,
    a !== 0 ? 0 : 1,
    a === 0 ? 0 : a === 2 ? 2 : 1,
    a === 1 ? 0 : a === 2 ? 2 : b === 0 ? 1 : 3,
    a === 0 ? 0 : a === 2 ? 2 : b === 1 ? 1 : 3,
    0,
  ][m]
  return why[m][reason] || row()[4]
}
function describe() {
  const m = mode(),
    a = val(),
    b = val(1)
  const chosen = [...root.querySelectorAll('.arena .field:not(.number)')]
    .map((f) => {
      const selected = f.querySelector('button.on')
      return selected
        ? f.querySelector('b').innerText.trim() + ' · ' + selected.innerText.trim()
        : ''
    })
    .filter(Boolean)
  root.querySelectorAll('.arena .number').forEach((f) => {
    chosen.push(f.querySelector('b').innerText + ' · ' + f.querySelector('output').innerText)
  })
  if (m === 1)
    chosen.push(
      [8, 9, 10]
        .map((x) => x + ' pessoas · ' + (compile(0, a).run(x) ? 'aceita' : 'recusa'))
        .join(', '),
    )
  if (m === 7 || m === 8)
    chosen.push(
      simulation()
        .map((z) => degrees(z.v) + ' · ' + (z.on ? 'ligada' : 'desligada'))
        .join(', '),
    )
  if (m === 9) chosen.push(s.list.map((x) => sequences[m][x]).join(' → '))
  if (m === 10) chosen.push('53% → ' + (a === 2 ? 44 : 35) + '%')
  if (m === 14) chosen.push('R$ ' + (a * 120 + (b === 1 ? 40 : 0)) + ' de R$ 180')
  if (m === 18)
    chosen.push(
      (s.art ?? data.cover) === 1 ? 'Tomateiros' : 'Horta',
      data.artTitle || 'O canteiro da mostra',
    )
  return row()[0] + ' — ' + chosen.join(' / ')
}

function trace() {
  const m = mode(),
    a = val(),
    b = val(1)
  if (m === 0)
    return ['Horta', '', 2.5].map((v, i) => {
      const f = compile(i === 2 ? b : a, 6)
      return [
        i === 2 ? 'Vagas · 2,5' : i ? 'Título vazio' : 'Título · Horta',
        f.label +
          ' → ' +
          (f.run(v) ? 'aceita' : 'recusa') +
          ' · esperado · ' +
          (i ? 'recusa' : 'aceita'),
      ]
    })
  if (m <= 2) {
    const fn = compile(0, m === 1 ? a : b)
    return (m === 1 ? [8, 9, 10] : [a, 10]).map((x) => [
      'Grupo com ' + x + ' pessoas',
      fn.label + ' → ' + (fn.run(x) ? 'aceita' : 'recusa'),
    ])
  }
  if (m === 7 || m === 8)
    return simulation().map((x, i) => [
      'Leitura ' + (i + 1) + ' · ' + degrees(x.v),
      'Bomba antes · ' +
        (x.prior ? 'ligada' : 'desligada') +
        ' → depois · ' +
        (x.on ? 'ligada' : 'desligada') +
        note(readReason(x, m === 7 ? a : 35, m === 7 ? b : 55, i, b !== 1)),
    ])
  if (m === 9)
    return s.list.map((x) => [
      sequences[m][x],
      [
        'Requer a faixa de umidade.',
        'Requer o robô pronto.',
        'Pode começar com os requisitos da planta.',
      ][x],
    ])
  if (m === 11)
    return [
      ['Prazo', boardDays(a)],
      ['Essenciais', a === 2 ? 'Teste e análise mantidos.' : 'Falta uma etapa essencial.'],
    ]
  if (m === 12)
    return [
      ['Medição', volumes()],
      ['Diferença', '120 L − 90 L = 30 L. A comparação vale para este piloto.'],
    ]
  return [
    [
      'Orçamento',
      a + ' × R$ 120 + R$ ' + (b === 1 ? 40 : 0) + ' = R$ ' + (120 * a + (b === 1 ? 40 : 0)),
    ],
    ['Condição', 'O conselho só amplia se houver nova medição.'],
  ]
}
/** O cartaz da mostra publicada. */
function cartazSVG() {
  const pub = data.published,
    svg = garden(true, pub.art, 34).replace(
      '<svg ',
      '<svg x="45" y="163" width="710" height="213" ',
    )
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="760" viewBox="0 0 800 760"><rect width="800" height="760" fill="#fff"/><g font-family="sans-serif" font-weight="700" fill="#192946"><text x="45" y="62" font-size="18" fill="#007c5c">MOSTRA SUSTENTÁVEL · PROJETO SIMULADO</text><text x="45" y="128" font-size="' +
    Math.min(40, Math.floor(704 / pub.caption.length)) +
    '">' +
    esc(pub.caption) +
    '</text>' +
    svg +
    '<text x="45" y="440" font-size="27">Uma semana de rega</text><rect x="45" y="475" width="540" height="44" rx="10" fill="#6534cb"/><rect x="45" y="534" width="405" height="44" rx="10" fill="#00795d"/><g font-size="23" fill="white"><text x="62" y="505">Manual · 120 L</text><text x="62" y="564">Robô · 90 L</text></g><text x="45" y="634" font-size="23">O piloto poupou 30 litros em uma semana.</text><text x="45" y="707" font-size="18">' +
    credit +
    '</text></g></svg>'
  )
}
async function baixarCartaz(png) {
  const desenho = cartazSVG()
  try {
    port.postMessage(
      png
        ? { type: 'manual', png: await emPNG(desenho, 2) }
        : { type: 'cartaz', svg: new Blob([desenho], { type: 'image/svg+xml' }) },
    )
  } catch {
    if (janela !== 'mostra') return
    studio = { ...studio, falhou: true }
    show('mostra')
  }
}

const labNames = [
  'Testar o gerador',
  'Cidades no passeio',
  'Controle da rega',
  'Dias disponíveis',
  'Consumo do robô',
  'Condições de uso',
  'Acesso ao conteúdo',
]
const labConfig = [
  ['Capacidade', 5, 12, 7, 'Qual limite aceita grupos de 8 e 9 sem aceitar o de 10?'],
  [
    'Cidades no passeio',
    3,
    25,
    10,
    'A partir de quantas cidades testar todas as ordens deixa de valer a pena?',
  ],
  [
    'Umidade',
    25,
    60,
    35,
    'Compare os dois estados iniciais. O que acontece se a sonda perder o sinal?',
  ],
  ['Prazo em dias', 2, 5, 3, 'Qual é o menor prazo para manter as três entregas em sequência?'],
  ['Litros na semana', 85, 135, 90, 'A partir de qual volume deixa de haver economia?'],
  [
    'Permissão do áudio',
    0,
    2,
    1,
    'Mude a autorização da voz. O que isso permite fazer com a montagem?',
  ],
  [
    'Modo de visita',
    0,
    2,
    0,
    'O que o visitante consegue saber se não puder ver o gráfico ou ouvir o relato?',
  ],
]
function setupLab(owner = id) {
  return { owner, signal: 0, q: labConfig[owner][3], guess: '', last: '', ...data.labDrafts[owner] }
}
/** A previsão que a pessoa começou a escrever volta com o laboratório. */
function keepTrial() {
  const { owner, q, guess, signal } = studio
  if (guess.trim()) data.labDrafts[owner] = { q, guess, signal }
  else delete data.labDrafts[owner]
  save()
}
/** O teste livre do jogo `studio.owner`: o que ele pergunta, desenha e conclui. */
function simulador() {
  const x = studio,
    i = x.owner,
    n = x.q
  const [name, min, max, , pergunta] = labConfig[i]
  let body = '',
    v = n
  switch (i) {
    case 0:
      body = programBench(n)
      x.outcome =
        'Limite ' +
        n +
        ' · grupos aceitos · ' +
        ([8, 9, 10].filter((z) => compile(0, n).run(z)).join(', ') || 'nenhum')
      break
    case 1:
      v = n + ' cidades'
      body =
        visitas(n > 5 ? [5, n] : [n], n > 5 ? 1 : 0) +
        note('O computador deste teste confere 1 bilhão de ordens por segundo.')
      x.outcome = n + ' cidades · ' + demora(n) + ' para testar todas as ordens'
      break
    case 2: {
      const reading = x.signal ? null : n,
        off = cycle([reading], 35, 55)[0].on,
        on = cycle([28, reading], 35, 55)[1].on
      v = degrees(reading)
      body =
        group(
          'Sonda',
          choice('signal:0', 'Com sinal', !x.signal) + choice('signal:1', 'Sem sinal', !!x.signal),
        ) +
        garden(on, 0, reading) +
        table(
          ['Antes', 'Depois'],
          [
            ['Desligada', off ? 'Ligada' : 'Desligada'],
            ['Ligada', on ? 'Ligada' : 'Desligada'],
          ],
        )
      x.outcome =
        v +
        ' · ' +
        (x.signal
          ? 'Por segurança, a bomba fica desligada até uma nova leitura válida.'
          : off === on
            ? 'Nos dois casos, a bomba fica ' + (on ? 'ligada.' : 'desligada.')
            : 'De 35% até menos de 55%, vale o estado anterior.')
      break
    }
    case 3:
      body = boardDays(-1, n)
      x.outcome =
        n +
        ' dias · ' +
        (n < 3
          ? 'Nem as duas entregas essenciais cabem.'
          : n === 3
            ? 'Adie só a animação.'
            : 'O plano completo cabe no prazo.')
      break
    case 4:
      v = n + ' L'
      body = volumes(n)
      x.outcome =
        n +
        ' litros · ' +
        (n === 120
          ? 'consumo igual'
          : Math.abs(120 - n) + ' litros ' + (n > 120 ? 'a mais' : 'a menos'))
      break
    case 5:
      v = ['Negada', 'Local', 'Pública'][n]
      body =
        info('Desenho com atribuição', 'Uso permitido na sala e no site.', 'image') +
        info('Voz', v, 'mic')
      x.outcome =
        'Voz · ' +
        v +
        ' · ' +
        [
          'Remova a voz para exibir.',
          'Exiba a montagem apenas na sala.',
          'A montagem com créditos também pode ir ao site.',
        ][n]
      break
    case 6:
      v = ['Completo', 'Sem som', 'Só texto'][n]
      body =
        (n === 2 ? note('Manual · 120 litros. Robô · 90 litros.') : volumes()) +
        (n === 0 && initial.narracao ? tool('sound', 'Ouvir o relato', 'volume-2') : '') +
        note(transcript)
      x.outcome =
        v +
        ' · ' +
        [
          'Gráfico e texto disponíveis. O som depende da narração.',
          'A transcrição conserva a fala.',
          'Os dois volumes e a diferença continuam disponíveis.',
        ][n]
  }
  return testeLivre({
    titulo: labNames[i],
    pergunta,
    corpo: x.signal ? body : body + medidor(name, v, n === min, n === max),
  })
}

// O que este nível tem de seu na tela comum (`computacao-comum/tela.js`).
const { anotacao } = nivel
const MOSTRA = botao('mostra', 'Ver a mostra', 'panels-top-left')
const ACOES = {
  14: { nome: 'Conferir acordo', icone: 'check' },
  20: { nome: 'Publicar aqui', icone: 'panels-top-left' },
}
Object.assign(nivel, {
  cor: () => 'c' + color(studio?.owner ?? id),
  classe: () => 'g' + id + ' m' + (mode() + 40),
  noPalco: () => [
    ...(runMode() && (s.won || s.feedback) ? [['inspect', 'Passo a passo', 'step-forward']] : []),
    ['lab', 'Simular', 'flask-conical'],
  ],
  depois: () => (mode() === 20 ? [MOSTRA] : []),
  acao: () =>
    ACOES[mode()] ??
    (runMode() ? { nome: 'Testar', icone: 'play' } : { nome: 'Conferir', icone: 'check' }),
  comando(k, a) {
    if (k === 'sound') speak(more[19])
    else if (k === 'frame' && !s.won) {
      s.frame = a
      persist()
      render()
    } else return false
    return true
  },
  naJanela(k, a) {
    if (k === 'poster' || k === 'png') {
      baixarCartaz(k === 'png')
      return true
    }
    if (k === 'replay') {
      fecharJanelas()
      enter(6)
      return true
    }
    if (k === 'page') {
      studio = { pagina: a }
      show('mostra')
      modal.scrollTop = 0
      return
    }
    if (k === 'capture') anotarTeste()
    else {
      if (k === 'signal') studio.signal = a
      else studio.q += (studio.owner === 4 ? 5 : 1) * (k === 'increase' ? 1 : -1)
      studio.last = ''
    }
    keepTrial()
    show(janela)
  },
  estudou: keepTrial,
  aoAbrir() {
    if (mode() === 18) s.art ??= data.cover
    if (!s.feedback) return
    say = feedback()
    tone = 'oops'
  },
  aoErrar() {
    s.feedback = true
    persist()
  },
  aoGanhar() {
    if (mode() === 18) data.cover = s.art ?? data.cover
    if (mode() === 20)
      data.published = {
        art: data.cover,
        caption: data.artTitle.trim() || 'O canteiro da mostra',
      }
  },
  leitura: () => more[mode()],
  quadros: () =>
    trace().map(
      ([rotulo, corpo]) =>
        '<div class="trace">' + heading('step-forward', rotulo) + '<div>' + corpo + '</div></div>',
    ),
  foco: (antes) =>
    antes.startsWith('add:')
      ? ['.supply button:enabled', '.main:enabled', '.tabs button:enabled'].find((seletor) =>
          root.querySelector(seletor),
        )
      : null,
  noFim: () => [id === 6 ? MOSTRA : botao('lab', 'Testar outro caso', 'flask-conical')],
  anotacao: (i) => (i === 6 && data.published ? [anotacao(i), { botoes: [MOSTRA] }] : anotacao(i)),
  noDiario: noLaboratorio,
  adulto: {
    ...nivel.adulto,
    ajuda: AJUDA_DO_TESTE,
    notas: [
      'Todo o percurso é individual. Os dados, os perfis e as autorizações são fictícios. A exposição fica neste navegador. A revisão de Debinha e o conselho simulam contribuições. Para observar colaboração real, registre essa evidência separadamente se houver oportunidade. A opção de download salva um arquivo no dispositivo.',
    ],
    botoes: () => [botao('validacao', 'Simular validação', 'flask-conical')],
  },
})
Object.assign(janelas, {
  lab() {
    studio ??= setupLab()
    return simulador()
  },
  validacao() {
    studio ??= setupLab(0)
    return simulador()
  },
  mostra() {
    const { pagina = 0, falhou } = studio ?? {}
    const { art, caption } = data.published
    return {
      largura: 'larga',
      titulo: 'Mostra Sustentável',
      frase: 'Publicada neste aparelho.',
      classe: 'gallery',
      cru:
        exhibit(pagina, art, caption, true) +
        tool(
          'page:' + (1 - pagina),
          pagina ? 'Voltar à capa' : 'Ver dados',
          pagina ? 'arrow-left' : 'arrow-right',
          'turn',
        ),
      acoes: [
        botao('poster', 'Cartaz SVG', 'download'),
        botao('png', falhou ? 'Tentar o PNG de novo' : 'Cartaz PNG', 'image-down'),
        botao('replay', 'Revisar a mostra', 'pencil'),
      ],
    }
  },
})

comecar()
