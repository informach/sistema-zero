const main = document.querySelector('main')
const { games, title, label, goal } = roteiro
const stars = initial.stars.slice()
const etapas = ['Planejar', 'Simular', 'Decidir']
const phases = () => games[id].fases ?? etapas
// As atividades de entrada vêm primeiro no mapa. As chaves delas continuam no fim do manifesto.
const ordem = roteiro.mapa ?? games.map((_, i) => i)
const proxima = () => ordem.find((i) => stars[i] < 3) ?? -1
const send = (data) => port.postMessage(data)
const readings = {
  saldo: (n) => 7 - 2 * n,
  lista: (n) => 18 - n,
  campos: (n) => 8 - n,
  errata: (n) => Math.max(0, 4 - 2 * n),
  grafico: (n) => Math.max(0, 10 - n),
  sono: (n) => n / 5,
  busca: (n) => 4 * n - 20,
  fila: (n) => Math.max(0, 23 - n * 3),
  padrao: (n) => 10 * n,
  turno: (n) => Math.max(0, 36 - n * 6),
  visita: (n) => 400 - n * 65,
  direitos: (n) => Math.max(0, 3 - n),
  taxa: (n) => 200 - 2 * n,
  pares: (n) => n * (n - 1),
  robo: (n) => n - 3,
  copia: (n) => 4 * n,
  taxas: (n) => 5 * n,
  projeto: (n) => 5 + Math.max(n, 4),
}
const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
// `id`, `r` e `s` (a atividade, a etapa e o que a pessoa já fez nela) são os nomes que as rodadas
// descritas no roteiro usam.
let id = -1,
  r = 0,
  s = null,
  gen = 0,
  busy = false,
  seq = [],
  choice = -1,
  num = 0,
  helped = false,
  mexeu = false,
  previu = false,
  recado = [],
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
    button(id === -1 ? 'exit' : 'map', id === -1 ? '← Trilha' : '← Atividades', 'sub') +
    '<span>' +
    label.toUpperCase() +
    '</span>' +
    button('notes', 'Meu registro', 'sub') +
    '</header>'
  )
}
function map() {
  id = -1
  send({ type: 'stopNarration' })
  const total = stars.reduce((soma, n) => soma + n, 0),
    todas = games.length * 3
  main.innerHTML =
    header() +
    '<section class="banner"><div><small>' +
    label.toUpperCase() +
    '</small><h1 tabindex="-1">' +
    title +
    '</h1><p>' +
    goal +
    '</p><progress max="' +
    todas +
    '" value="' +
    total +
    '"></progress> <strong>' +
    total +
    ' de ' +
    todas +
    ' etapas</strong></div><img alt="" src="' +
    images[total === todas ? 'celebrating' : 'happy'] +
    '"></section><div class="grid">' +
    ordem
      .map((i, n) => [games[i], i, n])
      .map(([g, i, n]) =>
        button(
          'open' + i,
          '<div class="row"><b class="tag">' +
            String(n + 1).padStart(2, '0') +
            '</b><span aria-label="' +
            stars[i] +
            ' de 3 etapas" class="stars">' +
            '★'.repeat(stars[i]) +
            '☆'.repeat(3 - stars[i]) +
            '</span></div><h2>' +
            g.title +
            '</h2><p>' +
            g.treina +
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
function begin(n, etapa) {
  id = n
  r = etapa
  done = false
  gen++
  s = tela() ? { ...novas.estado(), ver: (tela().tabela?.filtros ?? []).map(() => 0) } : null
  seq = []
  num = games[n].min
  choice = -1
  helped = false
  mexeu = previu = false
  recado = []
  logs.length = 0
  render()
}
/** A etapa descrita no roteiro (`telas`), ou nada quando ela é das três primeiras formas. */
const tela = () => games[id]?.telas?.[r]
function prompt(g) {
  return tela()?.pergunta ?? [g.context, g.prompt, g.transfer][r]
}
// Os dados da pergunta, em linhas: o que é, e quanto.
function quadro(g) {
  const linhas = g.quadro?.[r]
  if (!linhas) return ''
  return (
    '<div class="result">' +
    linhas
      .map(
        ([nome, valor]) => '<div class="row"><span>' + nome + '</span><b>' + valor + '</b></div>',
      )
      .join('') +
    '</div>'
  )
}
function render() {
  const g = games[id]
  const stages = phases()
    .map(
      (v, i) =>
        '<span class="' + (r === i ? 'current' : '') + '">' + (i + 1) + ' · ' + v + '</span>',
    )
    .join('')
  main.innerHTML =
    header() +
    '<section class="work"><div class="row"><small>ATIVIDADE ' +
    (ordem.indexOf(id) + 1) +
    ' / ' +
    games.length +
    '</small><small>' +
    g.treina +
    '</small></div><h1 tabindex="-1">' +
    g.title +
    '</h1><div class="steps">' +
    stages +
    '</div><div class="prompt">' +
    prompt(g) +
    '</div>' +
    quadro(g) +
    '<div id="feedback" role="status" tabindex="-1"></div><div class="board arena"></div><div class="options">' +
    ouvir() +
    button('hint', 'Dica', 'sub') +
    button('exemplo', 'Ver exemplo', 'sub') +
    button('reset', 'Recomeçar etapa', 'sub') +
    '</div><div id="go"></div></section>'
  board()
  $('h1').focus()
}
const ouvir = () => (initial.narracao ? button('hear', 'Ouvir', 'sub') : '')
const ORDENAR = 'Escolha os passos na ordem. Toque de novo para retirar.'
function board() {
  const g = games[id]
  if (tela()) {
    $('.board').innerHTML = '<div id="quadro">' + quadroDaTela() + '</div>' + pecas()
  } else if (r === 0) {
    $('.board').innerHTML =
      '<p>' +
      ORDENAR +
      '</p>' +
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
  } else if (r === 1) {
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
  $('#go').innerHTML = button('check', tela() ? novas.acao() : 'Conferir', 'primary')
}
// ── As etapas descritas no roteiro (`telas`) ──
// O estado e a conta são do `computacao-comum/rodadas.js`. Aqui fica o desenho, com as peças que
// esta oficina já usa.
const root = main
const persist = () => {}
const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const peca = (go, texto, ligada, preso = false, letra = '') =>
  '<button type="button" data-go="' +
  go +
  '" class="pick' +
  (ligada ? ' selected' : '') +
  '" aria-pressed="' +
  !!ligada +
  '"' +
  (preso ? ' disabled' : '') +
  (letra ? ' data-voice="' + esc(texto) + '"' : '') +
  '>' +
  (letra ? '<b class="tag">' + letra + '</b>' : '') +
  texto +
  '</button>'
/** Um grupo com nome: as opções curtas ficam lado a lado e as compridas, uma embaixo da outra. */
const grupo = (nome, lista, botoes, aviso = '') =>
  '<div role="group" aria-label="' +
  esc(nome) +
  '"><b>' +
  nome +
  '</b>' +
  aviso +
  (lista
    ? botoes.join('')
    : '<div class="options">' + botoes.map((b) => '<span>' + b + '</span>').join('') + '</div>') +
  '</div>'
const caixa = (linhas) => '<div class="result">' + linhas.join('') + '</div>'
const linhaDe = (nome, valor) =>
  '<div class="row"><span>' + nome + '</span><b>' + valor + '</b></div>'
/** O programa em linhas, com o recuo do que está dentro. A linha em uso fica em negrito. */
const programa = (linhas, emUso = -1) =>
  '<div class="flow">' +
  linhas
    .map(([recuo, texto], i) => {
      const linha = i + 1 + '. ' + '&nbsp;'.repeat(recuo * 4) + texto
      return '<div>' + (i === emUso ? '<b>▶ ' + linha + '</b>' : linha) + '</div>'
    })
    .join('') +
  '</div>'
function tabela({ cabeca, linhas, filtros = [] }) {
  const valores = (c) => ['Todos', ...new Set(linhas.map((linha) => linha[c]))]
  const vistas = linhas.filter((linha) =>
    filtros.every((c, k) => !s.ver[k] || linha[c] === valores(c)[s.ver[k]]),
  )
  return (
    filtros
      .map((c, k) =>
        grupo(
          'Filtrar por ' + cabeca[c].toLowerCase(),
          false,
          valores(c).map((v, i) => peca('ver:' + k + ':' + i, v, s.ver[k] === i)),
        ),
      )
      .join('') +
    '<div class="result"><table width="100%" cellpadding="6" rules="rows"><thead><tr>' +
    cabeca.map((v) => '<th align="left">' + v + '</th>').join('') +
    '</tr></thead><tbody>' +
    vistas
      .map((linha) => '<tr>' + linha.map((v) => '<td>' + v + '</td>').join('') + '</tr>')
      .join('') +
    '</tbody></table></div>'
  )
}
/** Onde o programa chegou: a ordem errada não muda a cena. */
function cena({ cenas, ordem }) {
  const certas = ordem.certa.findIndex((v, j) => s.list[j] !== v)
  return caixa([
    linhaDe('Agora', cenas[Math.min(s.step, certas < 0 ? ordem.certa.length : certas)]),
  ])
}
/** O que o teste mostrou com a resposta escolhida, uma linha por vez. */
function prova({ prova: { cabeca, casos }, grupos }) {
  const linhas = casos[s.picks.slice(0, grupos.length).join('-')]
  return tabela({ cabeca, linhas: busy ? linhas.slice(0, s.step) : linhas })
}
/** O que a etapa mostra: o programa, a tabela e o desenho dela. */
function quadroDaTela() {
  const t = tela(),
    // O resultado do teste toma o lugar da tabela da pergunta: é a mesma, com uma coluna a mais.
    testou = t.prova && (busy || s.tested)
  return (
    (t.programa ? programa(t.programa, busy && !t.ordem ? s.step - 1 : -1) : '') +
    (t.tabela && !testou ? tabela(t.tabela) : '') +
    (t.desenho ? desenhos[t.desenho](s) : '') +
    (t.cenas ? cena(t) : '') +
    (testou ? prova(t) : '')
  )
}
/** O que a pessoa toca ou escreve. */
function pecas() {
  const t = tela(),
    preso = !!t.testes && s.seen.length < t.testes.itens.length
  let html = ''
  if (t.testes)
    html += grupo(
      t.testes.titulo,
      false,
      t.testes.itens.map((v, i) =>
        peca('set:' + i, (s.seen.includes(i) ? '✓ ' : '') + v, s.sel === i),
      ),
    )
  if (t.ordem) {
    const { fichas, certa, recuos = [] } = t.ordem
    html +=
      grupo(
        t.ordem.titulo,
        true,
        fichas.map((v, n) => {
          const lugar = s.list.indexOf(n)
          return peca('add:' + n, v, lugar >= 0, false, lugar < 0 ? '+' : lugar + 1)
        }),
        '<p>' + ORDENAR + '</p>',
      ) +
      programa(
        certa.map((_, j) => [recuos[s.list[j]] ?? 0, fichas[s.list[j]] ?? '…']),
        busy ? s.step - 1 : -1,
      )
  }
  if (t.itens && t.fichas) {
    // Uma ficha aberta por vez, e a decisão embaixo dela.
    html +=
      grupo(
        t.titulo,
        false,
        t.itens.map((v, i) => peca('item:' + i, (s.itens[i] < 0 ? '' : '✓ ') + v, s.sel === i)),
      ) +
      (s.sel < 0
        ? ''
        : caixa([
            ...t.fichas[s.sel].map(([nome, valor]) => linhaDe(nome, valor)),
            grupo(
              t.nome,
              false,
              t.destinos.map((v, b) => peca('pick:0:' + b, v, s.itens[s.sel] === b)),
            ),
          ]))
  } else if (t.itens)
    html += t.itens
      .map(
        (v, i) =>
          '<div role="group" aria-label="' +
          esc(v) +
          '" class="row pick sim"><b>' +
          v +
          '</b><div class="row">' +
          t.destinos
            .map((d, b) => '<span>' + peca('mark:' + i + ':' + b, d, s.itens[i] === b) + '</span>')
            .join('') +
          '</div></div>',
      )
      .join('')
  html += (t.campos ?? [])
    .map((c, i) => {
      // Uma frase pede mais espaço do que um título ou um número.
      const entrada = c.longo
        ? '<textarea data-campo="' + i + '" maxlength="200">' + esc(s.campos[i]) + '</textarea>'
        : '<input data-campo="' +
          i +
          '" type="text" autocomplete="off" ' +
          (c.exige ? 'maxlength="160"' : 'inputmode="decimal" size="6" maxlength="8"') +
          ' value="' +
          esc(s.campos[i]) +
          '">'
      return (
        '<label class="row pick sim"><b>' +
        c.nome +
        '</b>' +
        (c.exige ? entrada : '<span>' + entrada + '</span>') +
        '</label>'
      )
    })
    .join('')
  return (
    html +
    (t.grupos ?? [])
      .map((v, k) =>
        grupo(
          v.nome,
          v.forma === 'vertical',
          v.opcoes.map((x, b) =>
            peca(
              'pick:' + k + ':' + b,
              x,
              s.picks[k] === b,
              preso,
              v.forma === 'vertical' ? 'ABCD'[b] : '',
            ),
          ),
        ),
      )
      .join('')
  )
}
function mexer(go) {
  const [acao, a, b] = go.split(':'),
    n = Number(a),
    k = Number(b)
  if (acao === 'ver') s.ver[n] = k
  else if (acao === 'add' && s.list.includes(n)) novas.mover('drop', s.list.indexOf(n))
  else if (acao === 'mark') {
    s.sel = n
    novas.mover('pick', 0, k)
  } else novas.mover(acao, n, k)
  if (acao !== 'ver') clearMessage()
  board()
  $('[data-go="' + go + '"]')?.focus()
}
const PROGRAMAS = [
  ['Programa da loja A', 10],
  ['Programa da loja B', 25],
]
/** Os dois programas que o molde escreve, com a taxa de cada loja no lugar. */
const criados = (taxas) =>
  PROGRAMAS.map(([nome], i) =>
    grupo(nome, true, [
      programa([
        [0, 'Leia PREÇO'],
        [0, 'Tire ' + (taxas[i] ? esc(taxas[i]) + '%' : 'TAXA') + ' de PREÇO'],
        [0, 'Mostre o resultado'],
      ]),
    ]),
  ).join('')
const barras = (nomes, cores) =>
  caixa(
    nomes.map(
      (nome, i) =>
        '<div>' +
        esc(nome) +
        '</div><div class="bar"><i style="width:' +
        [100, 66.7][i] +
        '%;background:' +
        (cores ? ['#007568', '#b45024'][i] : '#557196') +
        '"></i></div>',
    ),
  )
const desenhos = {
  /** O gráfico com cores, sem cores e como o leitor de tela o diz. */
  barras(s) {
    if (s.sel === 2) return caixa([linhaDe('O leitor de tela diz:', '“Barra. Barra.”')])
    return (
      (s.sel === 1 ? '' : caixa(['Verde é a terça. Laranja é a quarta.'])) +
      barras(['', ''], s.sel !== 1)
    )
  },
  rotulos: (s) => barras([s.campos[0] || '…', s.campos[1] || '…'], false),
  rotulosProntos: () => barras(['Terça: 12', 'Quarta: 8'], false),
  aviso: (s) =>
    '<div class="flow"><h2>' +
    (esc(s.campos[0]) || 'Título') +
    '</h2><p>' +
    (esc(s.campos[1]) || 'Dia e hora') +
    '</p><small>Fonte: ' +
    (esc(s.campos[2]) || '…') +
    '</small></div>',
  cartaz: (s) =>
    '<div class="flow"><h2>Oficina de currículo</h2><p>Sábado, 14 de março, às 9h</p>' +
    (s.sel === 1
      ? caixa([linhaDe('No lugar da imagem:', esc(s.campos[0]) || 'Imagem sem descrição')])
      : '<svg viewBox="0 0 480 120" role="img" aria-label="Cartaz" style="display:block;width:100%;max-width:560px">' +
        '<rect width="480" height="120" rx="14" fill="#14586b"/>' +
        '<text x="240" y="52" text-anchor="middle" font-size="26" font-weight="800" fill="#fff">Traga documento com foto</text>' +
        '<text x="240" y="90" text-anchor="middle" font-size="26" font-weight="800" fill="#fff">Entrada pela rua de trás</text></svg>') +
    '</div>',
  moldes: (s) => criados(s.campos),
  moldesProntos: () => criados(PROGRAMAS.map(([, taxa]) => taxa)),
  /** O carrinho só anda quando o programa inteiro está no lugar. */
  carrinho: (s) => track(s.tested && done ? 2 : 9),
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
// O mostrador só responde depois da previsão: antes dela, abrir a tela já daria o número.
function simulate() {
  const g = games[id],
    f = readings[g.model],
    y = f(num)
  $('#n').value = num
  $('#val').textContent = num
  $('output').textContent = previu ? fmt(y) : '?'
  const max = Math.max(1, Math.abs(f(g.max)), Math.abs(f(g.min)))
  $('.plot').innerHTML = !previu
    ? ''
    : g.model === 'robo'
      ? track(y) + '<p>' + trackText(y) + '</p>'
      : '<div class="bar"><i style="width:' +
        (Math.abs(y) / max) * 100 +
        '%;background:' +
        (y < 0 ? '#b45024' : '#007568') +
        '"></i></div>'
  $('#pin').textContent = logs.map(([x, v]) => x + ' → ' + fmt(v)).join('  ·  ')
}
/** O recado embaixo da pergunta. `lidos` é o que a voz fala, quando a tela mostra de outro jeito. */
function message(texto, tipo = '', lidos = texto) {
  const feedback = $('#feedback')
  recado = [].concat(lidos)
  feedback.style.visibility = ''
  feedback.className = tipo === 'certa' ? 'yes' : 'info'
  if (tipo) feedback.setAttribute('data-resposta', tipo)
  else feedback.removeAttribute('data-resposta')
  feedback.textContent = fala.escrito(texto)
  feedback.scrollIntoView?.({ block: 'nearest' })
}
// O recado fala da escolha conferida: mexeu nela, ele sai. O lugar dele fica, para o botão que
// está sendo tocado não fugir do dedo.
function clearMessage() {
  recado = []
  $('#feedback').style.visibility = 'hidden'
  $('#feedback').removeAttribute('data-resposta')
}
/** O próximo passo, sem dar a resposta. */
const tip = (g) => tela()?.dica ?? [g.hint, g.formula, g.clue][r]
/** O que ainda falta antes de conferir. */
function falta(g) {
  if (tela()) return novas.pronta() ? '' : novas.falta()
  if (r === 0 && seq.length < 3)
    return ['Faltam três passos.', 'Faltam dois passos.', 'Falta um passo.'][seq.length]
  if (r === 1 && !mexeu) return ['Falta ajustar:', g.param]
  return r === 2 && choice < 0 ? 'Falta escolher uma resposta.' : ''
}
/** O engano, sem o caminho. O segundo erro igual traz a dica e o terceiro, o exemplo. */
function engano(g) {
  const i = seq.findIndex((v, n) => v !== g.sequence[n])
  const texto = [
    ['Este passo veio cedo demais:', g.order[seq[i]]],
    num < g.target ? g.low : g.high,
    g.replies[choice],
  ][r]
  return fala.engano(id + '.' + r, texto, tip(g), g.exemplos[r])
}
/** A pergunta, as alternativas e o recado. */
function narration(g) {
  const t = tela()
  if (t)
    return fala.ler(
      [prompt(g), ...(t.programa ?? []).map((linha) => linha[1]), t.tabela?.linhas ?? []],
      done ? [] : fala.opcoes($('.board')),
      recado,
    )
  const escolhas = done ? [] : [[ORDENAR, g.order], g.param, g.choices][r]
  const dados = (g.quadro?.[r] ?? []).map((linha) => linha.join(', '))
  return fala.ler([prompt(g), ...dados], escolhas, recado)
}
function advance() {
  const g = games[id]
  done = true
  busy = false
  const fim = r === 2 ? 'Atividade concluída.' : 'Etapa concluída.'
  fala.acertou()
  if (tela()) {
    message([fim, tela().fim], 'certa')
    board()
  } else {
    const passos = g.sequence.map((i) => g.order[i])
    message([fim, [passos.join(' → '), g.done, g.why][r]], 'certa', [
      fim,
      ...[passos, [g.done], [g.why]][r],
    ])
    if (r === 1) {
      previu = true
      simulate()
    }
  }
  $('.board').inert = true
  const ajudas = $('.board ~ .options')
  ajudas.innerHTML = ouvir()
  ajudas.hidden = !initial.narracao
  const next = proxima()
  $('#go').innerHTML =
    button(
      'next',
      r < 2 ? phases()[r + 1] + ' →' : next < 0 ? 'Ver resultados' : 'Próxima atividade →',
      'primary',
    ) + button('retry', 'Testar de novo', 'sub')
  $('#feedback').focus()
  // O recado continua à vista, e o botão que segue também.
  $('#go').scrollIntoView?.({ block: 'nearest' })
}
/** O engano de uma etapa do roteiro: o que aconteceu, depois a dica e, por fim, o exemplo. */
function fail(texto) {
  const g = games[id]
  helped = true
  board()
  message(fala.engano(id + '.' + r, texto, tip(g), g.exemplos[r]), 'quase')
  $('#feedback').focus()
}
function win() {
  if (stars[id] > r) return advance()
  entregar(novas.responder(id, r, s))
}
function entregar(answer) {
  busy = true
  $('#go').innerHTML = button('check', 'Salvando…', 'primary', 'disabled')
  send({ type: 'submit', game: id, round: r, answer, helped })
}
/** O programa anda um passo por vez: a tela mostra cada um antes da resposta. */
async function animate(passo, quantos, fim, ritmo) {
  const vez = ++gen
  busy = true
  clearMessage()
  for (let i = 0; i < quantos; i++) {
    passo(i)
    board()
    await new Promise((ok) =>
      setTimeout(ok, matchMedia('(prefers-reduced-motion: reduce)').matches ? 65 : ritmo),
    )
    if (vez !== gen) return
  }
  busy = false
  fim()
}
function check() {
  const g = games[id]
  if (falta(g)) return message(falta(g))
  if (tela()) return novas.conferir()
  const answer = [seq.map((i) => 's' + i), String(num), 'c' + choice][r]
  const pass = [
    seq.length === 3 && seq.every((v, i) => v === g.sequence[i]),
    num === g.target,
    choice === g.correct,
  ][r]
  if (!pass) {
    helped = true
    if (r === 1) {
      previu = true
      simulate()
    }
    message(engano(g), 'quase')
    $('#feedback').focus()
    return
  }
  if (stars[id] > r) {
    advance()
    return
  }
  entregar(answer)
}
main.oninput = (e) => {
  const campo = e.target.dataset?.campo
  if (campo !== undefined && !done && !busy) {
    // Só o quadro muda: refazer a etapa inteira tiraria o cursor de quem está escrevendo.
    novas.mover('write', Number(campo), e.target.value)
    clearMessage()
    $('#quadro').innerHTML = quadroDaTela()
  }
  if (e.target.id === 'n' && !done && !busy) {
    num = Number(e.target.value)
    mexeu = true
    clearMessage()
    simulate()
  }
}
main.onkeydown = (e) => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || done || busy) return
  if (e.target.dataset.campo === undefined) return
  e.preventDefault()
  check()
}
main.onclick = (e) => {
  const alvo = e.target.closest('button')?.dataset
  const a = alvo?.action
  if (alvo?.go && !busy && !done) return mexer(alvo.go)
  if (!a || busy) return
  const g = games[id]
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
            ordem
              .map((i) => [games[i], i])
              .map(([g, i]) => g.title + ' · ' + stars[i] + '/3')
              .join('\n') +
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
    if (r < 2) begin(id, r + 1)
    else {
      const n = proxima()
      if (n < 0) map()
      else begin(n, stars[n])
    }
  } else if (a === 'retry' || a === 'reset') {
    const old = helped
    begin(id, r)
    helped = old
  } else if (a === 'hear') {
    if (e.target.textContent === 'Parar') {
      send({ type: 'stopNarration' })
      e.target.textContent = 'Ouvir'
    } else {
      send({ type: 'narrate', texts: narration(g), id: ++voiceId })
      e.target.textContent = 'Parar'
    }
  } else if (a === 'hint') {
    helped = true
    message(tip(g), 'dica')
  } else if (a === 'exemplo') {
    helped = true
    message(g.exemplos[r], 'dica')
  } else if (a === 'check') check()
  else if (a === 'less' || a === 'more') {
    num = Math.min(g.max, Math.max(g.min, num + (a === 'less' ? -1 : 1)))
    mexeu = true
    clearMessage()
    simulate()
  } else if (a === 'pin') {
    if (!previu) return message('Primeiro faça a sua previsão e toque em Conferir.')
    logs.push([num, readings[g.model](num)])
    if (logs.length > 3) logs.shift()
    simulate()
  } else if (a.startsWith('step') || a.startsWith('pick')) {
    const i = Number(a.at(-1))
    if (r === 0) {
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
  if (!busy || data.game !== id || data.round !== r) return
  busy = false
  if (data.saved) {
    stars[id] = Math.max(stars[id], r + 1)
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
