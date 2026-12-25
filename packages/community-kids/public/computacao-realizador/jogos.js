const main = document.querySelector('main')
const { games, title, level, goal } = roteiro
const stars = initial.stars.slice()
const phases = ['Planejar', 'Simular', 'Decidir']
const send = (data) => port.postMessage(data)
const readings = {
  saldo: (n) => 7 - n,
  lista: (n) => 18 - n,
  campos: (n) => 8 - n,
  errata: (n) => Math.max(0, 4 - n),
  grafico: (n) => Math.max(0, 5 - n),
  pausa: (n) => 10 - n,
  busca: (n) => 4 * n - 20,
  fila: (n) => Math.max(0, 23 - n * 3),
  media: (n) => (20 + n) / 3,
  turno: (n) => Math.max(0, 36 - n * 6),
  visita: (n) => 400 - n * 65,
  direitos: (n) => Math.max(0, 5 - n),
  taxa: (n) => 200 - 2 * n,
  tempo: (n) => 6 + n * 3,
  robo: (n) => n - 3,
  copia: (n) => 4 * n,
  taxas: (n) => 5 * n,
  projeto: (n) => 5 + Math.max(n, 4),
}
const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
let game = -1,
  round = 0,
  busy = false,
  seq = [],
  choice = -1,
  num = 0,
  helped = false,
  misses = 0,
  done = false,
  voiceId = 0
const logs = []
const $ = (s) => main.querySelector(s)
const button = (act, label, cls = '', attr = '') =>
  '<button type="button" data-action="' +
  act +
  '" class="' +
  cls +
  '" ' +
  attr +
  '>' +
  label +
  '</button>'
function header() {
  return (
    '<header>' +
    button(game === -1 ? 'exit' : 'map', game === -1 ? '← Trilha' : '← Atividades', 'sub') +
    '<span>COMPUTAÇÃO <b> / </b> ' +
    level.toUpperCase() +
    '</span>' +
    button('notes', 'Meu registro', 'sub') +
    '</header>'
  )
}
function map() {
  game = -1
  send({ type: 'stopNarration' })
  const total = stars.reduce((s, n) => s + n, 0)
  main.innerHTML =
    header() +
    '<section class="banner"><div><small>REALIZADOR &nbsp; / &nbsp; ' +
    level.toUpperCase() +
    '</small><h1 tabindex="-1">' +
    title +
    '</h1><p>' +
    goal +
    '</p><progress max="18" value="' +
    total +
    '"></progress> <strong>' +
    total +
    ' de 18 etapas</strong></div><img alt="" src="' +
    images[total === 18 ? 'celebrating' : 'happy'] +
    '"></section><div class="grid">' +
    games
      .map((g, i) =>
        button(
          'open' + i,
          '<div class="row"><b class="tag">0' +
            (i + 1) +
            '</b><span aria-label="' +
            stars[i] +
            ' de 3 etapas" class="stars">' +
            '★'.repeat(stars[i]) +
            '☆'.repeat(3 - stars[i]) +
            '</span></div><h2>' +
            g.title +
            '</h2><p>' +
            g.context +
            '</p><strong>' +
            (stars[i] === 3 ? 'Refazer' : stars[i] ? 'Continuar' : 'Começar') +
            ' →</strong>',
          'card',
        ),
      )
      .join('') +
    '</div><footer>Cenários simulados com dados fictícios. As estrelas dependem da confirmação da plataforma.</footer>'
  $('h1').focus()
}
function begin(n, r) {
  game = n
  round = r
  done = false
  seq = []
  num = games[n].min
  choice = -1
  helped = false
  misses = 0
  logs.length = 0
  render()
}
function prompt(g) {
  return [g.context, g.prompt, g.transfer][round]
}
function render() {
  const g = games[game]
  const stages = phases
    .map(
      (v, i) =>
        '<span class="' + (round === i ? 'current' : '') + '">' + (i + 1) + ' · ' + v + '</span>',
    )
    .join('')
  main.innerHTML =
    header() +
    '<section class="work"><div class="row"><small>ATIVIDADE ' +
    (game + 1) +
    ' / 6</small><small>' +
    g.bncc.join(' · ') +
    '</small></div><h1 tabindex="-1">' +
    g.title +
    '</h1><div class="steps">' +
    stages +
    '</div><div class="prompt">' +
    prompt(g) +
    '</div><div class="board"></div><div class="options">' +
    (initial.narracao ? button('hear', 'Ouvir', 'sub') : '') +
    button('hint', 'Pista', 'sub') +
    button('reset', 'Recomeçar etapa', 'sub') +
    '</div><div id="feedback" role="status" tabindex="-1"></div><div id="go"></div></section>'
  board()
  $('h1').focus()
}
function board() {
  const g = games[game]
  if (round === 0) {
    $('.board').innerHTML =
      '<p>Escolha os passos na ordem. Toque de novo para retirar.</p>' +
      g.order
        .map((v, i) =>
          button(
            'step' + i,
            '<b class="tag">' + (seq.includes(i) ? seq.indexOf(i) + 1 : '+') + '</b>' + v,
            seq.includes(i) ? 'pick selected' : 'pick',
            'aria-pressed="' + seq.includes(i) + '"',
          ),
        )
        .join('') +
      '<div class="flow">' +
      seq.map((x) => g.order[x]).join(' → ') +
      '</div>'
  } else if (round === 1) {
    $('.board').innerHTML =
      '<div class="sim"><div class="row"><label for="n">' +
      g.param +
      '</label><b id="val"></b></div><div class="slider">' +
      button('less', '−', 'sub', 'aria-label="Diminuir"') +
      '<input type="range" id="n" min="' +
      g.min +
      '" max="' +
      g.max +
      '" value="' +
      num +
      '">' +
      button('more', '+', 'sub', 'aria-label="Aumentar"') +
      '</div><div class="result"><div class="row"><span>' +
      g.out +
      '</span><output for="n"></output></div><div class="plot"></div></div><div class="options">' +
      button('pin', 'Guardar comparação', 'sub') +
      '<span id="pin"></span></div></div>'
    simulate()
  } else {
    $('.board').innerHTML = g.choices
      .map((v, i) =>
        button(
          'pick' + i,
          '<b class="tag">' + 'ABC'[i] + '</b>' + v,
          i === choice ? 'pick selected' : 'pick',
          'aria-pressed="' + (i === choice) + '"',
        ),
      )
      .join('')
  }
  $('#go').innerHTML = button(
    'check',
    busy ? 'Salvando…' : 'Conferir',
    'primary',
    (round === 0 && seq.length !== 3) || (round === 2 && choice === -1) || busy ? 'disabled' : '',
  )
}
// A oficina de lado: 40 unidades por metro, a parede em 440 e a frente do carrinho a y metros dela.
// Se faltou freio (y negativo), o carrinho fica em cima da parede, com a marca da batida.
function track(y) {
  const wall = 440,
    front = y < 0 ? wall + 16 : wall - 40 * y
  return (
    '<svg viewBox="0 0 480 96" aria-hidden="true" style="display:block;width:100%;max-width:560px">' +
    '<rect x="' +
    (wall - 80) +
    '" y="66" width="80" height="8" fill="#7fd1c4"/>' +
    '<text x="' +
    (wall - 40) +
    '" y="92" text-anchor="middle" font-size="15" font-weight="700" fill="#14586b">2 m livres</text>' +
    '<path d="M0 66H480" stroke="#14586b" stroke-width="4"/>' +
    '<rect x="' +
    wall +
    '" y="4" width="14" height="62" fill="#b45024"/>' +
    '<g transform="translate(' +
    (front - 58) +
    ' 26)"><path d="M10 0H44V14H58V30H0V14H10Z" fill="#14586b"/><path d="M16 5H38V14H16Z" fill="#d9e6ee"/>' +
    '<circle cx="14" cy="31" r="8" fill="#102d48"/><circle cx="44" cy="31" r="8" fill="#102d48"/></g>' +
    (y < 0
      ? '<path d="M447 18L453 32L468 28L459 41L470 53L454 52L448 65L441 52L425 54L435 41L426 28L440 32Z" fill="#ffc537" stroke="#b45024" stroke-width="3" stroke-linejoin="round"/>'
      : '') +
    '</svg>'
  )
}
function trackText(y) {
  if (y < 0) return 'Bateu: ' + (y === -1 ? 'faltou 1 m' : 'faltaram ' + -y + ' m') + ' para parar.'
  if (y === 0) return 'Parou encostado. O combinado é deixar 2 m.'
  if (y < 2) return 'Parou a ' + y + ' m da parede. O combinado é deixar 2 m.'
  return 'Parou a ' + y + ' m da parede. Os 2 m livres ficaram guardados.'
}
function simulate() {
  const g = games[game],
    f = readings[g.model],
    y = f(num)
  $('#n').value = num
  $('#val').textContent = num
  $('output').textContent = fmt(y)
  const max = Math.max(1, Math.abs(f(g.max)), Math.abs(f(g.min)))
  $('.plot').innerHTML =
    g.model === 'robo'
      ? track(y) + '<p>' + trackText(y) + '</p>'
      : '<div class="bar"><i style="width:' +
        (Math.abs(y) / max) * 100 +
        '%;background:' +
        (y < 0 ? '#b45024' : '#007568') +
        '"></i></div>'
  $('#pin').textContent = logs.map(([x, v]) => x + ' → ' + fmt(v)).join('  ·  ')
}
function message(msg, ok = false) {
  const feedback = $('#feedback')
  feedback.className = ok ? 'yes' : 'info'
  feedback.textContent = msg
}
// O recado fala da escolha conferida: mexeu nela, ele sai.
function clearMessage() {
  const feedback = $('#feedback')
  feedback.className = feedback.textContent = ''
}
function advance() {
  const g = games[game]
  done = true
  busy = false
  const evidence = [
    g.sequence.map((i) => g.order[i]).join(' → '),
    g.param + ' = ' + num + '. ' + g.out + ' = ' + fmt(readings[g.model](num)) + '. ' + g.formula,
    g.why,
  ][round]
  message((round === 2 ? 'Atividade concluída. ' : 'Etapa concluída. ') + evidence, true)
  $('.board').inert = true
  $('.options').hidden = true
  const next = stars.findIndex((v) => v < 3)
  $('#go').innerHTML =
    button(
      'next',
      round < 2 ? phases[round + 1] + ' →' : next < 0 ? 'Ver resultados' : 'Próxima atividade →',
      'primary',
    ) + button('retry', 'Testar de novo', 'sub')
  $('#feedback').focus()
}
function check() {
  const g = games[game]
  const answer = [seq.map((i) => 's' + i), String(num), 'c' + choice][round]
  const pass = [
    seq.length === 3 && seq.every((v, i) => v === g.sequence[i]),
    num === g.target,
    choice === g.correct,
  ][round]
  if (!pass) {
    helped = true
    misses++
    message(
      [
        g.hint + ' Reveja o primeiro passo fora de ordem.',
        g.formula + ' Experimente um valor ' + (num > g.target ? 'menor.' : 'maior.'),
        g.replies[choice] + (misses > 1 ? ' ' + g.clue : ''),
      ][round],
    )
    $('#feedback').focus()
    return
  }
  if (stars[game] > round) {
    advance()
    return
  }
  busy = true
  $('#go').innerHTML = button('check', 'Salvando…', 'primary', 'disabled')
  send({ type: 'submit', game, round, answer, helped })
}
main.oninput = (e) => {
  if (e.target.id === 'n' && !done && !busy) {
    num = Number(e.target.value)
    clearMessage()
    simulate()
  }
}
main.onclick = (e) => {
  const a = e.target.closest('button')?.dataset.action
  if (!a || busy) return
  const g = games[game]
  if (a === 'exit') send({ type: 'exit' })
  else if (a === 'map') map()
  else if (a === 'notes') {
    const dialog = document.querySelector('dialog')
    dialog.innerHTML =
      '<h2>Meu registro</h2><p>Escreva uma decisão que você mudaria. Não inclua dados pessoais. O texto fica nesta aba até você sair.</p><textarea aria-label="Reflexão" maxlength="2000"></textarea><div class="options">' +
      button('save', 'Baixar texto', 'primary') +
      button('close', 'Fechar', 'sub') +
      '</div>'
    const note = dialog.querySelector('textarea')
    note.value = main.note || ''
    note.oninput = () => {
      main.note = note.value
    }
    dialog.onclick = (evt) => {
      if (evt.target.dataset.action === 'save')
        send({
          type: 'diario',
          text:
            title +
            '\n' +
            games.map((g, i) => g.title + ' · ' + stars[i] + '/3').join('\n') +
            '\n' +
            note.value,
        })
      if (evt.target.dataset.action === 'close') dialog.close()
    }
    dialog.showModal()
  } else if (a.startsWith('open')) {
    const i = Number(a.slice(4))
    begin(i, stars[i] % 3)
  } else if (a === 'next') {
    send({ type: 'stopNarration' })
    if (round < 2) begin(game, round + 1)
    else {
      const n = stars.findIndex((n) => n < 3)
      if (n < 0) map()
      else begin(n, stars[n])
    }
  } else if (a === 'retry' || a === 'reset') {
    const old = helped
    begin(game, round)
    helped = old
  } else if (a === 'hear') {
    if (e.target.textContent === 'Parar') {
      send({ type: 'stopNarration' })
      e.target.textContent = 'Ouvir'
    } else {
      send({ type: 'narrate', texts: [prompt(g)], id: ++voiceId })
      e.target.textContent = 'Parar'
    }
  } else if (a === 'hint') {
    helped = true
    message([g.hint, g.formula, g.clue][round])
  } else if (a === 'check') check()
  else if (a === 'less' || a === 'more') {
    num = Math.min(g.max, Math.max(g.min, num + (a === 'less' ? -1 : 1)))
    clearMessage()
    simulate()
  } else if (a === 'pin') {
    logs.push([num, readings[g.model](num)])
    if (logs.length > 3) logs.shift()
    simulate()
  } else if (a.startsWith('step') || a.startsWith('pick')) {
    const i = Number(a.at(-1))
    if (round === 0) {
      if (seq.includes(i)) seq.splice(seq.indexOf(i), 1)
      else seq.push(i)
    } else choice = i
    clearMessage()
    board()
    $('[data-action="' + a + '"]').focus()
  }
}
port.onmessage = ({ data }) => {
  if (data.type === 'voice' && data.id === voiceId && $('[data-action="hear"]'))
    $('[data-action="hear"]').textContent = 'Ouvir'
  if (!busy || data.game !== game || data.round !== round) return
  busy = false
  if (data.saved) {
    stars[game] = Math.max(stars[game], round + 1)
    advance()
  } else {
    message(
      data.invalid
        ? 'A atividade mudou. Volte à trilha e abra a versão atual.'
        : 'A confirmação não chegou. Confira de novo para salvar sua etapa.',
    )
    board()
  }
}
map()
