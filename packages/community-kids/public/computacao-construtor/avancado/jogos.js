// A Feira em Cena · Construtor · Avançado
const { games, asks, msg, sources } = roteiro
for (const [i, game] of games.entries()) game.ask = asks[i]
const svg = (v, stuff, cl = '') =>
  '<svg aria-hidden="true" viewBox="' +
  v +
  '" class="' +
  cl +
  '" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">' +
  stuff +
  '</svg>'
const g = (x, y, s, body, extra = '') =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ') ' + extra + '">' + body + '</g>'
const el = (x, y, w, h, c) =>
  '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + h + '" fill="' + c + '"/>'
const ball = (x, y, r, c) => el(x, y, r, r, c)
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
const path = (d, c, s = 'none', w = 0) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + s + '" stroke-width="' + w + '"/>'
const line = (d, s, w) => path(d, 'none', s, w)
const white = '#fff',
  ink = '#172845',
  blue = '#2764ed',
  yellow = '#ffc02e',
  red = '#f45858',
  navy = '#293d66'
const shape = (v, w = 3, c = '#153461') =>
  '<g stroke="' + c + '" stroke-width="' + w + '">' + v + '</g>'
const pic = (v, c = 'pic') => svg('-6 -6 112 112', v, c)
const lens =
  shape(
    rect(33, 9, 34, 21, 5, '#3893fa') +
      rect(12, 18, 14, 12, 3, red) +
      rect(4, 24, 92, 61, 10, yellow) +
      rect(4, 41, 92, 28, 2, '#ffa921') +
      ball(54, 55, 26, '#f7ffff') +
      ball(54, 55, 19, '#366bcc') +
      ball(54, 55, 12, navy) +
      rect(76, 30, 12, 6, 2, white),
    3.7,
  ) +
  ball(48, 49, 6, white) +
  ball(61, 61, 3, '#66f3ec')
const paisagem =
  rect(0, 0, 100, 72, 4, '#93e8ff') +
  ball(78, 17, 11, '#fff282') +
  path('M0 57L28 14L66 72H0Z', '#469bd7') +
  path('M25 72L59 27L100 67V72Z', '#308d92') +
  path('M0 55Q43 34 100 57V72H0Z', '#58c784')
const screen =
  shape(
    rect(43, 66, 14, 24, 2, '#86b1fc') +
      rect(27, 86, 46, 7, 3, '#b5d3fc') +
      rect(3, 9, 94, 66, 7, '#1d57aa') +
      rect(9, 15, 82, 49, 3, white),
    3.6,
  ) +
  g(11.5, 16, 0.765, paisagem) +
  ball(50, 69, 2.7, '#9fffbc')
const disk = shape(
  rect(12, 7, 76, 86, 8, '#5792f9') +
    rect(22, 7, 51, 30, 2, '#e7f4ff') +
    rect(48, 8, 13, 21, 1, navy) +
    rect(24, 49, 52, 44, 3, white) +
    line('M32 61h35M32 72h27', blue, 4),
  3.8,
)
const paint = shape(
  path('M53 94C-8 94 -9 7 48 5C94 3 109 51 81 57C53 56 92 92 53 94Z', '#ffe2a4') +
    ball(52, 70, 8, white) +
    ball(21, 45, 8, '#ff7184') +
    ball(39, 24, 8, '#f5b500') +
    ball(62, 24, 8, '#36d39a') +
    ball(80, 41, 8, '#3987fc'),
  3,
)
const emblem = shape(path('M50 3L64 34L98 38L72 61L80 95L50 77L20 95L28 61L2 38L36 34Z', yellow), 4)
const cloud =
  shape(path('M21 79C-4 77 -4 39 21 39C25 4 73 1 78 39C106 40 103 79 80 79Z', '#85d9ff'), 4) +
  line('M50 68V35M36 49L50 35L64 49', white, 7)
const tile = (c = blue, b = '#b9edff') =>
  shape(rect(4, 4, 92, 92, 12, c) + path('M50 7L93 50L50 93L7 50Z', b) + ball(50, 50, 17, white), 3)
const bot =
  shape(
    rect(12, 22, 76, 57, 17, '#57c6ff') +
      rect(20, 29, 60, 37, 13, navy) +
      rect(3, 42, 9, 21, 4, yellow) +
      rect(88, 42, 9, 21, 4, yellow) +
      line('M50 22V12', ink, 5) +
      ball(50, 9, 6, yellow) +
      rect(19, 77, 20, 14, 6, navy) +
      rect(61, 77, 20, 14, 6, navy),
    4,
  ) +
  ball(35, 45, 5, white) +
  ball(65, 45, 5, white) +
  line('M43 54Q50 60 57 54', white, 3)
const magnifier =
  shape(
    path('M59 63L70 55L96 81Q102 92 88 96Z', yellow) +
      ball(40, 40, 34, blue) +
      ball(40, 40, 26, '#c4eeff'),
    4,
  ) + line('M23 40Q24 29 35 24', white, 5)
const building =
  shape(
    rect(14, 31, 72, 60, 3, '#ffe1a5') +
      rect(25, 53, 23, 38, 2, '#9566cb') +
      rect(59, 53, 19, 20, 2, white) +
      path('M6 31L22 9H78L94 31V38Q83 50 72 38Q61 50 50 38Q39 50 28 38Q17 50 6 38Z', '#ff736b'),
    3,
  ) + path('M32 11H43L39 32H20Z M57 11H68L80 32H61Z', white)
const filmArt =
  shape(
    rect(6, 26, 86, 52, 5, '#adbacf') +
      rect(36, 34, 48, 35, 3, navy) +
      rect(5, 14, 36, 74, 9, '#ffbe34') +
      rect(5, 32, 36, 28, 1, white) +
      rect(13, 6, 20, 9, 3, ink),
    3,
  ) + rep(4, (i) => rect(45 + i * 12, 42, 7, 18, 1, '#a2c4ff'))
const rampArt = shape(
  rect(51, 24, 42, 63, 3, '#ffdd8c') +
    rect(60, 32, 24, 40, 3, '#9bd7fa') +
    rect(45, 8, 53, 18, 4, '#346af3') +
    line('M70 12h4a2.5 2.5 0 0 1 0 5h-4h4a2.5 2.5 0 0 1 0 5h-4Z', white, 2.4) +
    ball(78, 49, 2, blue) +
    path('M4 85L67 63H95V91H4Z', '#63d7af', ink, 3) +
    line('M9 82V65L65 45V63M34 56V74', navy, 3) +
    line('M4 85L67 63H95', ink, 6) +
    line('M4 85L67 63H95', yellow, 3) +
    line('M10 36h26l-9-9m9 9-9 9', blue, 6),
)

/** O título que a criança escreve: só letras, números e pontuação simples. */
function safeTitle(t) {
  return typeof t === 'string'
    ? t
        .normalize('NFC')
        .replace(/[^\p{L}\p{M}\d !?.,…–-]/gu, '')
        .trim()
        .slice(0, 22)
    : ''
}
// Os rascunhos ficam no aparelho.
const data = {
  stars: [...initial.stars],
  last: initial.last,
  drafts: {},
  auto: initial.auto,
  /** O desenho do guia que a criança montou: 0 é o mapa ilustrado, 1 o passo a passo. */
  theme: 0,
}
const works = initial.drafts.works || {}
if (data.stars[8] === 3 && works.theme === 1) data.theme = 1
if (data.stars[9] === 3) data.approved = works.approved === 1 ? 1 : 0
if (data.stars[6] === 3 && Array.isArray(works.strip)) {
  const [end, name, title] = works.strip
  data.strip = [end === 1 ? 1 : 0, name === 1 ? 1 : 0, safeTitle(title)]
}
/** Põe de volta os rascunhos que ainda servem para a rodada deles. */
function restore() {
  for (const i of games.keys()) {
    const salvo = initial.drafts[i]
    if (!salvo || !integer(salvo.r, 0, Math.min(2, data.stars[i]))) continue
    id = i
    r = salvo.r
    const estado = conferido(salvo.s)
    if (estado) data.drafts[i] = { r, s: estado }
  }
  id = -1
}
function conferido(d) {
  if (!d || typeof d !== 'object') return
  const v = fresh()
  const lista = (xs, n, max, min = 0) =>
    Array.isArray(xs) && xs.length <= n && xs.every((x) => integer(x, min, max))
  const semRepetir = (xs) => new Set(xs).size === xs.length
  if (
    !integer(d.rows, 1, 4) ||
    !integer(d.cols, 1, 4) ||
    !integer(d.page, -1, 2) ||
    !integer(d.focus, -1, id === 1 && r === 2 ? 3 : 2)
  )
    return
  if (!lista(d.picks, 3, 2, -1) || d.picks.length !== 3) return
  if (!lista(d.seen, 3, 2) || !semRepetir(d.seen)) return
  if (!lista(d.tests, 2, 2, -1) || d.tests.length !== 2) return
  if (typeof d.bits !== 'string' || !/^[01]{9}$/.test(d.bits)) return
  if (id === 4) {
    if (!lista(d.list, 4, r === 2 ? 8 : 3)) return
    if (r === 2 && !d.list.every((x, i) => x === route[i + 1])) return
  } else {
    const n = id === 10 ? 4 : 3
    if (!lista(d.list, n, n - 1) || !semRepetir(d.list)) return
  }
  for (const key of ['rows', 'cols', 'page', 'focus', 'picks', 'seen', 'tests', 'bits', 'list'])
    v[key] = d[key]
  for (const key of ['helped', 'net', 'current', 'sound', 'achou']) v[key] = d[key] === true
  if ((id === 6 || id === 10) && r === 2) v.custom = safeTitle(d.custom)
  return v
}
function save() {
  const works = { strip: data.strip, theme: data.theme, approved: data.approved }
  port.postMessage({
    type: 'draft',
    drafts: { ...data.drafts, works },
    auto: data.auto,
    last: data.last,
  })
}
const fresh = () => ({
  picks: [-1, -1, -1],
  list: [],
  focus: -1,
  phase: 0,
  rows: r === 2 ? 2 : 1,
  cols: r ? 3 : 2,
  bits: '000000000',
  page: -1,
  seen: [],
  net: true,
  current: false,
  tests: [-1, -1],
  sound: false,
  achou: false,
  custom: '',
})

// ── O palco ──
/** `choice` com o corpo antes do estado, do jeito que as peças da Feira são escritas. */
const peca = (cmd, nome, corpo, on, cl = '', off = false) => choice(cmd, nome, on, cl, off, corpo)
const comandoDoPalco = (cmd, t, desenho, cl = '', off = false) =>
  tool(cmd, t, desenho, 'opt ' + cl, off)
const nota = (desenho, t) => '<div class="note">' + icon(desenho) + '<span>' + t + '</span></div>'
const titulo = (t) => '<div class="sub"><b>' + t + '</b></div>'
const duasCartas = (brinquedo, t, plano) =>
  '<div class="board">' + brinquedo + '</div><div class="controls">' + titulo(t) + plano + '</div>'
/** As respostas para a pergunta `k`, lado a lado. */
const pergunta = (k, t, nomes) =>
  '<div class="question" role="group" aria-label="' +
  t +
  '"><b>' +
  t +
  '</b><div class="pair">' +
  nomes.map((v, i) => choice('pick:' + k + ':' + i, v, s.picks[k] === i)).join('') +
  '</div></div>'
/** Os três quadros da tirinha e do vídeo: `[nome, desenho, legenda]`. */
const quadrinhos = (cenas, apagada = () => false) =>
  '<div class="comic">' +
  cenas
    .map(
      ([t, desenho, legenda], i) =>
        '<div' +
        (apagada(i) ? ' class="apagada"' : '') +
        '><strong>' +
        t +
        '</strong>' +
        desenho +
        '<span>' +
        legenda +
        '</span></div>',
    )
    .join('') +
  '</div>'
const troca = (a, i) => (a.includes(i) ? a.filter((v) => v !== i) : [...a, i])

// ── 1. Um piso inteiro ──
const azulejos = [
  tile(),
  tile('#f99a60', '#ffe479'),
  tile('#21ac97', '#81f2dc'),
  tile('#8766ec', '#d3c1ff'),
]
const azulejo = (i, colunas, cores) =>
  azulejos[((i % colunas) + Math.floor(i / colunas) + cores) % 4]
function piso(fileiras, colunas, postas, cores = 0) {
  return (
    '<div class="pavement" style="--cols:' +
    colunas +
    ';--rows:' +
    fileiras +
    '">' +
    rep(
      fileiras * colunas,
      (i) =>
        '<div class="slab' +
        (postas > i ? ' laid' : '') +
        '">' +
        (postas > i ? pic(azulejo(i, colunas, cores)) : i === postas ? pic(bot) : i + 1) +
        '</div>',
    ) +
    '</div>'
  )
}
/** Um número do programa, com os botões de diminuir e aumentar. */
const conta = (k, t, n, max = 4) =>
  '<div class="conta' +
  (bad === k ? ' bad' : '') +
  '"><b>' +
  t +
  '</b>' +
  btn(k + ':-1', 'Diminuir ' + t, icon('minus'), '', n <= 1) +
  '<output>' +
  n +
  '</output>' +
  btn(k + ':1', 'Aumentar ' + t, icon('plus'), '', n >= max) +
  '</div>'
function paving() {
  const w = r === 2 ? 4 : 3,
    h = r + 1,
    { phase } = s
  return duasCartas(
    titulo(
      phase
        ? 'Fileira ' +
            Math.ceil(phase / w) +
            ' de ' +
            h +
            ' · ' +
            phase +
            (phase === 1 ? ' peça' : ' peças')
        : h + ' × ' + w + ' · ' + h * w + ' casas',
    ) +
      piso(h, w, phase) +
      '<small class="borda">' +
      (phase
        ? 'Peça ' + (((phase - 1) % w) + 1) + ' de ' + w + ' na fileira'
        : 'Borda direita ' + icon('arrow-right')) +
      '</small>',
    r ? 'Programa do robô' : 'Passos do robô',
    !r
      ? conta('cols', 'Peças', s.cols) + nota('repeat-2', 'Coloque uma peça e avance.')
      : conta('rows', 'Fileiras', s.rows) +
          '<div class="bloco question"><b>Em cada fileira</b>' +
          (r === 1
            ? conta('cols', 'Peças', s.cols) +
              pergunta(0, 'Depois de preencher', ['Ficar no fim', 'Voltar ao início'])
            : pergunta(0, 'Colocar peças', ['Até a borda', 'Só três vezes']) +
              nota('corner-down-left', 'Voltar ao início da próxima fileira.')) +
          '</div>',
  )
}

// ── Levar cada ficha para o lugar dela ──
const fichas = {
  1: {
    nome: 'Dados soltos',
    valores: ['Sim', 'Arte', '8'],
    icones: ['circle-check', 'palette', 'hash'],
    destino: 'Ficha da banca',
    campos: ['Número', 'Nome', 'Aberta?'],
    falta: 'Falta tocar em um dado.',
  },
  3: {
    nome: 'Tarefas da feira',
    valores: ['Enviar aviso', 'Montar palco', 'Testar som'],
    icones: ['megaphone', 'drama', 'mic'],
    destino: 'Quem faz?',
    campos: ['Montagem', 'Revisão', 'Comunicação'],
    falta: 'Falta tocar em uma tarefa.',
  },
  7: {
    nome: 'Tarefas da turma',
    valores: [
      'Somar as medidas da horta',
      'Ensinar a amarrar o cadarço',
      'Escrever o convite da feira',
    ],
    icones: ['hash', 'footprints', 'mail'],
    destino: 'Qual ferramenta?',
    campos: ['Editor de texto', 'Planilha', 'Vídeo'],
    falta: 'Falta tocar em uma tarefa.',
  },
  10: {
    nome: 'O que a turma tem',
    valores: ['Foto', 'Som de pássaro', 'Texto curto'],
    icones: ['image', 'audio-lines', 'file-text'],
    destino: 'Quadros',
    campos: ['Ouça quem veio beber', 'Dia de trocar a água', 'Como ficou o bebedouro'],
    falta: 'Falta tocar na foto, no som ou no texto.',
  },
  12: {
    nome: 'Mudanças',
    valores: ['Procurar ficou mais rápido', 'Fotos feitas do alto', 'Cadastro de livros'],
    icones: ['search', 'camera', 'library'],
    destino: 'Onde aconteceu?',
    campos: ['Só na plantação', 'Só na biblioteca', 'Nos dois trabalhos'],
    falta: 'Falta tocar em uma mudança.',
  },
}
function assign() {
  const { nome, valores, icones, destino, campos } = fichas[id]
  return duasCartas(
    titulo(nome) +
      valores
        .map((v, i) =>
          peca(
            'select:' + i,
            v,
            icon(icones[i]) +
              '<span>' +
              v +
              '</span>' +
              (s.picks.includes(i) ? icon('check', 'visto') : ''),
            s.focus === i,
            'opt filled',
          ),
        )
        .join(''),
    destino,
    campos
      .map((t, i) => {
        const cmd = 'field:' + i,
          valor = valores[s.picks[i]]
        return btn(
          cmd,
          t + ', ' + (valor ?? 'sem resposta'),
          '<span>' +
            t +
            '</span><b class="' +
            (valor ? 'cheio' : '') +
            '">' +
            (valor ?? icon('plus')) +
            '</b>',
          'liga filled' + (bad === cmd ? ' bad' : ''),
          false,
          'data-voice="' + t + '"',
        )
      })
      .join(''),
  )
}

// ── Pôr em ordem ──
const ordens = {
  1: {
    nome: 'Lista de abertura',
    passos: ['Música · 10h', 'Arte · 8h', 'Livros · 9h'],
    icones: ['music', 'palette', 'book-open'],
    certa: [1, 2, 0],
    lista: 'Bancas',
    vazio: 'Escolha uma banca',
  },
  2: {
    nome: 'Recepção',
    passos: ['Indicar caminho', 'Ler ingresso', 'Verificar data'],
    icones: ['route', 'ticket', 'calendar-days'],
    certa: [1, 2, 0],
    lista: 'Ações',
    vazio: 'Escolha uma ação',
  },
  3: {
    nome: 'Palco na sala 2',
    passos: ['Testar o som', 'Enviar aviso', 'Montar palco'],
    icones: ['mic', 'megaphone', 'drama'],
    certa: [2, 0, 1],
    lista: 'Ações',
    vazio: 'Escolha uma ação',
  },
  10: {
    nome: 'Apresentação',
    passos: [
      'Faltava água no calor',
      'Bebedouro dos pássaros',
      'Obrigado por ouvir!',
      'Fizemos um bebedouro',
    ],
    icones: ['thermometer', 'panel-top', 'hand-heart', 'wrench'],
    certa: [1, 0, 3, 2],
    lista: 'Quadros',
    vazio: 'Escolha um quadro',
  },
}
function sequence() {
  const { nome, passos: nomes, icones, lista, vazio } = ordens[id]
  return duasCartas(
    titulo(nome) +
      nomes
        .map((_, i) => {
          const v = s.list[i],
            cmd = 'remove:' + i
          return btn(
            cmd,
            v == null ? 'Passo ' + (i + 1) : 'Retirar ' + nomes[v],
            '<b>' +
              (i + 1) +
              '</b>' +
              (v == null ? vazio : icon(icones[v]) + '<span>' + nomes[v] + '</span>') +
              (s.phase > i ? icon('check', 'visto') : ''),
            'fileira slot' + (v == null ? ' empty' : '') + (bad === cmd ? ' bad' : ''),
            v == null,
          )
        })
        .join(''),
    lista,
    '<div class="options">' +
      nomes
        .map((t, i) =>
          peca(
            'add:' + i,
            t,
            icon(icones[i]) + '<span>' + t + '</span>',
            s.list.includes(i),
            'opt',
          ),
        )
        .join('') +
      '</div>' +
      nota('mouse-pointer-click', 'Toque para colocar ou retirar.'),
  )
}

// ── 2. A feira em quatro vistas ──
const bancas = [
  ['Entrada', 'flag'],
  ['Livros', 'book-open'],
  ['Jardim', 'tree-pine'],
  ['Arte', 'palette'],
]
const casaDaGrade = (i) => 'AB'[i % 2] + (1 + Math.floor(i / 2))
function views() {
  if (r < 2) return r ? sequence() : assign()
  return duasCartas(
    titulo('Grade das bancas') +
      '<div class="miniGrid"><span></span><b>A</b><b>B</b>' +
      bancas
        .map(
          ([t, k], i) =>
            (i % 2 ? '' : '<b>' + (i / 2 + 1) + '</b>') +
            peca(
              'cell:' + i,
              casaDaGrade(i) + ', ' + t,
              icon(k) + '<span>' + t + (s.focus === i ? ' · ' + casaDaGrade(i) : '') + '</span>',
              s.focus === i,
              'filled',
              s.achou,
            ),
        )
        .join('') +
      '</div>',
    'Rede de caminhos',
    !s.achou
      ? nota('layout-grid', 'Primeiro, ache Arte na grade.')
      : '<div class="graph"><b>Entrada</b><div>' +
          ['Jardim', 'Livros']
            .map(
              (t, i) =>
                '<span' +
                (s.picks[0] === i ? ' class="parada"' : '') +
                '>' +
                icon('arrow-right') +
                '<b>' +
                t +
                '</b>' +
                icon('arrow-right') +
                '<b>' +
                (i ? 'Saída' : 'Arte') +
                '</b></span>',
            )
            .join('') +
          '</div></div>' +
          pergunta(0, 'Parada entre Entrada e Arte', ['Jardim', 'Livros', 'Nenhuma']),
  )
}

// ── 3. Atendimento da feira ──
const visitantes = ['Dedé', 'Debinha', 'Helena']
/** Quem a regra da criança deixa entrar. */
const admit = (i) =>
  r === 1
    ? s.picks[1] !== 2 && (i !== 1) === (s.picks[1] === 1)
    : i === 1 || (i === 0 && s.picks[0] === 0)
function reception() {
  if (!r) return sequence()
  const fila = visitantes.map((nome, i) => {
    const ingresso = ['Sem ingresso', 'Válido', 'Vencido'][r === 1 ? [1, 0, 1][i] : [2, 1, 0][i]],
      chamado = r === 1 && s.picks[0] === 2 ? i === 2 && s.phase > 0 : i < s.phase,
      destino = admit(i) ? 'Entra' : r === 1 && s.picks[1] === 2 && i !== 1 ? 'Espera' : 'Balcão'
    return (
      '<div>' +
      rosto(nome) +
      '<strong>' +
      nome +
      '</strong><span>' +
      ingresso +
      '</span><b class="' +
      (chamado ? (admit(i) ? 'deu' : 'faltou') : '') +
      '">' +
      (chamado ? destino : '…') +
      '</b></div>'
    )
  })
  return duasCartas(
    titulo('Fila de visitantes') + '<div class="visitantes">' + fila.join('') + '</div>',
    'Minha regra',
    r === 1
      ? pergunta(0, 'Verificar', ['Cada pessoa', 'Só a primeira', 'Só a última']) +
          pergunta(1, 'Com ingresso', ['Balcão', 'Entra', 'Espera na fila']) +
          nota('ticket', 'Sem ingresso, use a outra saída.')
      : pergunta(0, 'Deixar entrar quem tem', ['Ingresso', 'Ingresso válido']) +
          pergunta(1, 'Quem entra?', ['Só Debinha', 'Dedé e Debinha', 'Todos da fila']) +
          nota('repeat-2', 'Repita para cada visitante.'),
  )
}

// ── 4. Montagem em equipe ──
function team() {
  if (r !== 1) return r ? sequence() : assign()
  const cabo = s.picks[0] === 1
  return duasCartas(
    titulo('Plano das equipes') +
      '<div class="planSteps">' +
      [
        ['Palco montado', 'drama', true],
        [cabo ? 'Cabo ligado' : 'Cabo solto', 'cable', cabo],
        [s.sound ? 'Som confirmado' : 'Aguardando teste', 'mic', s.sound],
      ]
        .map(
          ([t, k, deu]) =>
            '<span class="' + (deu ? 'deu' : 'faltou') + '">' + icon(k) + t + '</span>',
        )
        .join('') +
      '</div>',
    'Próximos passos',
    pergunta(0, 'Antes de testar', ['Enviar aviso', 'Ligar cabo', 'Abrir a feira']) +
      comandoDoPalco(
        'sound',
        s.sound ? 'Som testado' : 'Testar o som',
        s.sound ? 'circle-check' : 'volume-2',
        (s.sound ? 'used' : '') + (bad === 'sound' ? ' bad' : ''),
        s.sound,
      ) +
      pergunta(1, 'Quando avisar?', ['Ao montar', 'Após o teste', 'Com a feira aberta']),
  )
}

// ── 5. O mapa em trânsito ──
/** O número em luzes: cada luz acesa soma o seu valor e vira 1 no código. */
const luzes = [8, 4, 2, 1]
const soma = () => luzes.reduce((t, v, i) => t + (s.bits[i] === '1' ? v : 0), 0)
function contar() {
  const acesas = luzes.filter((_, i) => s.bits[i] === '1')
  return duasCartas(
    titulo('Mapa número 10') +
      '<div class="luzes">' +
      luzes
        .map((v, i) => {
          const acesa = s.bits[i] === '1'
          return peca(
            'bit:' + i,
            'Luz de valor ' + v + (acesa ? ', acesa' : ', apagada'),
            icon(acesa ? 'lightbulb' : 'circle-off') + '<b>' + v + '</b>',
            acesa,
            'filled' + (bad === 'luz' ? ' bad' : ''),
          )
        })
        .join('') +
      '</div>' +
      nota('lightbulb', acesas.length ? acesas.join(' + ') + ' = ' + soma() : 'Todas apagadas = 0'),
    'Como o computador guarda',
    '<div class="codigo">' +
      luzes.map((_, i) => '<b>' + s.bits[i] + '</b>').join('') +
      '</div>' +
      nota('binary', '1 acesa · 0 apagada'),
  )
}
const route = [0, 3, 4, 7, 8],
  setas = [
    ['Descer', 'arrow-down'],
    ['Direita', 'arrow-right'],
    ['Subir', 'arrow-up'],
    ['Esquerda', 'arrow-left'],
  ],
  recebidas = [0, 1, 0, 1]
function caminho() {
  const trilha = r === 2 ? [0, ...s.list] : route
  return (
    '<div class="walkMap">' +
    rep(9, (i) => {
      const n = trilha.indexOf(i),
        dentro = n >= 0,
        fechada = r === 1 && i === 1
      const nome =
        'Linha ' +
        (1 + Math.floor(i / 3)) +
        ', coluna ' +
        ((i % 3) + 1) +
        (!i
          ? ', partida'
          : i === 8 && dentro
            ? ', destino'
            : dentro
              ? ', caminho ' + (n + 1)
              : fechada
                ? ', fechada'
                : '')
      const desenho = !i
        ? icon('flag')
        : i === 8 && dentro
          ? star(true)
          : fechada
            ? icon('circle-x')
            : !dentro
              ? ''
              : r === 2
                ? n
                : icon(trilha[n + 1] === i + 1 ? 'arrow-right' : 'arrow-down')
      const aqui = dentro && n === (r === 1 ? s.phase : s.list.length)
      const cl = 'casa' + (dentro ? ' feita' : '') + (aqui ? ' aqui' : '')
      if (r === 1)
        return '<div class="' + cl + '" role="img" aria-label="' + nome + '">' + desenho + '</div>'
      const cmd = 'cell:' + i
      return btn(
        cmd,
        nome,
        desenho,
        cl + ' desenho' + (bad === cmd ? ' bad' : ''),
        false,
        'aria-pressed="' + dentro + '"',
      )
    }) +
    '</div>'
  )
}
/** As quatro setas da mensagem. A que a criança pôs sai com um toque; a recebida só se lê. */
const mensagem = (lista, lidas) =>
  '<div class="track">' +
  rep(4, (i) => {
    const seta = setas[lista[i]],
      cmd = 'remove:' + i
    return btn(
      cmd,
      'Passo ' + (i + 1) + (seta ? ', ' + seta[0] + (r === 1 ? ', retirar' : '') : ''),
      seta ? icon(seta[1]) : '…',
      'seta slot' +
        (seta ? '' : ' empty') +
        (lidas > i ? ' lida' : '') +
        (bad === cmd ? ' bad' : ''),
      r === 2 || !seta,
    )
  }) +
  '</div>'
function mapCode() {
  if (!r) return contar()
  return duasCartas(
    titulo(r === 1 ? 'Novo caminho' : 'Mapa recebido') + caminho(),
    r === 1 ? 'Enviar setas' : 'Setas recebidas',
    r === 1
      ? mensagem(s.list, s.phase) +
          '<div class="setas">' +
          setas
            .map(([nome, k], i) => comandoDoPalco('arrow:' + i, nome, k, '', s.list.length >= 4))
            .join('') +
          '</div>'
      : mensagem(recebidas, s.list.length) + nota('flag', 'Siga uma seta de cada vez.'),
  )
}

// ── Abrir as fontes e responder ──
const consultas = {
  5: { nome: 'Consulta simulada', vazio: 'Abra os resultados', desenho: [magnifier] },
  6: { nome: 'Entrevista', vazio: 'Pergunte à Helena', desenho: [lens], conversa: true },
  8: { nome: 'Consulta simulada', vazio: 'Abra os resultados', desenho: [magnifier] },
  9: { nome: 'Licenças', vazio: 'Confira as permissões', desenho: [paint] },
  11: { nome: 'Consulta simulada', vazio: 'Abra os resultados', desenho: [magnifier] },
  12: { nome: 'Entrevista', vazio: 'Faça as perguntas', desenho: [lens, screen], conversa: true },
}
/** Em cada rodada, o nome da carta de respostas e as perguntas dela. */
const respostas = {
  5: [
    ['Quem confirma a data?', ['Fonte', ['Postagem', 'Agenda', 'Feira antiga']]],
    ['Quem investigou?', ['Fonte', ['Rádio', 'Blog', 'Vizinhos']]],
    [
      'Feira e brindes',
      ['Dia', ['Domingo', 'Sábado', 'Falta confirmar']],
      ['Brindes', ['Falta confirmar', 'Garantidos', 'Cancelados']],
    ],
  ],
  6: [
    [
      'Antes da câmera digital',
      ['Primeira cena', ['Revelar filme', 'Ver na tela', 'Repetir na hora']],
    ],
    [
      'A mudança',
      ['Ganho', ['Dispensar a cópia', 'Refazer na hora', 'Revelar mais rápido']],
      ['Cuidado', ['Fazer cópias', 'Usar um só cartão', 'Deixar tudo na câmera']],
    ],
  ],
  8: [
    ['Entrada sem escadas', ['Indicar', ['A · escada', 'B · rampa', 'A ou B']]],
    [
      'Horário do guia',
      ['Início', ['10h', '9h', 'Falta confirmar']],
      ['Fonte', ['Convite', 'Agenda', 'As duas']],
    ],
  ],
  9: [
    [
      'Uso no guia público',
      ['Obra com crédito', ['Cartaz do Dedé', 'Rampa da Debinha', 'As duas']],
    ],
  ],
  11: [
    [
      'Que horas abre?',
      ['A feira abre às', ['9h', '10h', 'Falta confirmar']],
      [
        'Confio nessa resposta porque',
        ['Veio mais rápido', 'É de quem organiza', 'Tem mais certeza'],
      ],
    ],
    [
      'Resumo da feira',
      ['Não está na página', ['12 bancas', 'Entrada de graça', 'Autor famoso']],
      ['O que fazer com a frase?', ['Tirar e perguntar', 'Deixar no resumo', 'Enfeitar a frase']],
    ],
    [
      'Preço dos livros',
      ['Total', ['24 reais', '21 reais', '11 reais']],
      ['Como você sabe?', ['O ajudante calculou', 'O número parece bom', 'Somei 8 três vezes']],
    ],
  ],
  12: [
    [
      'Trabalho na plantação',
      ['Ficou mais fácil', ['Ler as fotos', 'Achar plantas secas', 'Regar as plantas']],
      ['Precisou aprender', ['Andar pela plantação', 'Plantar as mudas', 'Ler as fotos do drone']],
    ],
    [
      'Trabalho na biblioteca',
      ['Ficou mais fácil', ['Achar um livro', 'Cadastrar os livros', 'Emprestar os livros']],
      ['Precisou aprender', ['Ler as fichas', 'Cadastrar livros novos', 'Arrumar as estantes']],
    ],
  ],
}
function documents() {
  const fontes = sources[id][r],
    aberta = fontes[s.page],
    { nome, vazio, desenho, conversa } = consultas[id],
    [carta, ...perguntas] = respostas[id][r]
  return duasCartas(
    titulo(nome) +
      '<div class="pair abas">' +
      fontes
        .map(([t, k], i) =>
          peca(
            'page:' + i,
            t,
            icon(k) + '<span>' + t + '</span>' + (s.seen.includes(i) ? icon('check', 'visto') : ''),
            s.page === i,
            'filled',
          ),
        )
        .join('') +
      '</div><div class="sheet">' +
      (aberta
        ? '<div class="autoria">' +
          (id === 6 ? rosto('Helena') : icon(aberta[1])) +
          '<b>' +
          aberta[2] +
          '</b></div><p>' +
          aberta[3] +
          '</p>'
        : pic(desenho[r] ?? desenho[0]) + '<strong>' + vazio + '</strong>') +
      '</div>' +
      (s.seen.length === fontes.length
        ? comandoDoPalco(
            'compare',
            conversa ? 'Comparar respostas' : id === 9 ? 'Comparar permissões' : 'Comparar fontes',
            'panels-top-left',
            'livre',
          )
        : nota(
            'book-open',
            s.seen.length +
              ' de ' +
              fontes.length +
              (conversa ? ' respostas consultadas' : ' fontes consultadas'),
          )),
    carta,
    perguntas.map(([t, nomes], k) => pergunta(k, t, nomes)).join(''),
  )
}

// ── 7. Um trabalho que mudou ──
const finais = ['A família recebe a foto mais cedo.', 'A equipe aprende a guardar cópias.'],
  titulosDaTirinha = ['Do filme à tela', 'O clique da Helena']
const criarTitulo = () =>
  comandoDoPalco('compose', s.custom ? 'Editar meu título' : 'Criar meu título', 'pencil')
function comics() {
  const [fim, nome] = s.picks
  return duasCartas(
    titulo(s.custom || titulosDaTirinha[nome] || 'Minha tirinha') +
      quadrinhos([
        ['Antes', pic(filmArt), 'Helena esperava a revelação.'],
        ['Hoje', pic(lens), 'Vê na hora. Sem cópia, pode perder a foto.'],
        [
          'E depois?',
          fim === 0 ? rosto('Debinha') : pic(fim === 1 ? disk : emblem),
          finais[fim] || 'Escolha o final.',
        ],
      ]),
    'Roteiro',
    pergunta(0, 'Quem muda com a tecnologia?', ['Família', 'Equipe']) +
      pergunta(1, 'Título', titulosDaTirinha) +
      criarTitulo(),
  )
}

// ── 8. Ferramenta certa ──
function tools() {
  if (r === 2) return assign()
  const mapa = (i) => {
    const v = s.tests[i],
      estado = ['Sem rede', 'A · ontem', 'B · hoje'][v]
    return btn(
      'test:' + i,
      (i ? 'Testar mapa salvo' : 'Testar mapa em rede') + (estado ? ', ' + estado : ''),
      '<strong>' +
        icon(i ? 'save' : 'globe') +
        (i ? 'Salvo' : 'Em rede') +
        '</strong>' +
        pic(v === 0 ? cloud : v < 0 ? (i ? disk : screen) : v === 2 ? rampArt : building) +
        '<b class="' +
        (v === 2 ? 'deu' : v === 0 ? 'faltou' : '') +
        '">' +
        (estado || 'Testar') +
        '</b>',
      'aparelho filled',
    )
  }
  const rede = 'Rede ' + (s.net ? 'ligada' : 'desligada')
  return duasCartas(
    titulo('Qual é o portão?') + '<div class="pair">' + mapa(0) + mapa(1) + '</div>',
    'Conexão',
    peca(
      'net',
      rede,
      icon(s.net ? 'wifi' : 'wifi-off') + '<span>' + rede + '</span>',
      s.net,
      'opt',
      !r,
    ) +
      (r === 1
        ? comandoDoPalco(
            'update',
            s.current ? 'Cópia de hoje' : 'Atualizar cópia',
            'refresh-cw',
            s.current ? 'used' : '',
            s.current,
          ) +
          pergunta(0, 'Por que usar a cópia?', [
            'Abre sem rede',
            'Muda sozinha',
            'Traz avisos na hora',
          ])
        : pergunta(0, 'Recebe o aviso ao vivo', ['Em rede', 'Salvo']) +
          nota('calendar-days', 'Ontem era A. Hoje é B.')),
  )
}

// ── 9 e 10. O guia do visitante e a revisão dele ──
function guide() {
  const [a, b, c] = s.picks,
    revisao = id === 9,
    visual = revisao ? data.theme : c,
    portao = revisao ? 'B · rampa' : ['A · escadas', 'B · rampa'][a],
    foto = revisao && (a === 0 || a === 2)
  const desenho = foto
    ? rosto('Debinha')
    : visual === 0 && portao === 'B · rampa'
      ? pic(rampArt) + icon('arrow-right') + pic(paint)
      : pic(revisao || a === 1 ? rampArt : building)
  const autoria = !revisao
    ? 'Mapa de acesso · Agenda de 15/5'
    : foto
      ? a === 2
        ? 'Foto recortada · Uso interno'
        : 'Foto da turma · Uso interno'
      : r === 1
        ? 'Desenho da Debinha'
        : ({ 0: 'Desenho da Debinha', 2: 'Desenho do Dedé' }[b] || 'Crédito ausente') +
          (c === 1 ? ' · Feira aberta' : c === 0 ? ' · Só turma' : '')
  const etapa = (n, k, t) => '<b>' + (visual === 1 ? n + '. ' : icon(k)) + t + '</b>'
  return (
    '<div class="flyer' +
    (visual === 1 ? ' passos' : '') +
    '"><div class="capa"><div>' +
    desenho +
    '</div><div><small>' +
    (['MAPA DA FEIRA', 'PASSO A PASSO'][visual] ?? 'GUIA DA FEIRA') +
    '</small><strong>Oficina de Arte</strong></div></div><div class="itinerary">' +
    etapa(1, 'map-pin', portao || 'Portão …') +
    icon('arrow-right') +
    etapa(2, 'clock', (revisao ? '10h' : ['10h', '9h'][b]) || '…') +
    '</div><span>' +
    autoria +
    '</span></div>'
  )
}
function visitor() {
  if (r !== 2) return documents()
  return duasCartas(
    guide(),
    'Criar o guia',
    pergunta(0, 'Entrada', ['A · escadas', 'B · rampa']) +
      pergunta(1, 'Oficina', ['10h', '9h']) +
      pergunta(2, 'Visual', ['Mapa ilustrado', 'Passo a passo']),
  )
}
function audit() {
  if (!r) return documents()
  return duasCartas(
    guide() + (r === 1 ? nota('lock-keyhole', 'Foto · uso só na turma') : ''),
    'Versão do guia',
    r === 1
      ? pergunta(0, 'Imagem', ['Foto da turma', 'Desenho', 'Foto recortada']) +
          pergunta(1, 'Por que trocar?', ['Falta permissão', 'Ficou escura', 'Falta cor'])
      : pergunta(0, 'Imagem', ['Foto da turma', 'Desenho']) +
          pergunta(1, 'Crédito', ['Debinha', 'Omitir', 'Dedé']) +
          pergunta(2, 'Público', ['Só turma', 'Feira aberta']),
  )
}

// ── 11. Nossa apresentação ──
const passaro =
  shape(
    path('M18 58L2 44L6 70Z', '#1f63d1') +
      el(46, 58, 32, 23, '#3f9bff') +
      ball(71, 38, 17, '#3f9bff') +
      path('M86 34L99 41L86 47Z', yellow) +
      path('M26 52Q44 42 58 57Q44 74 26 66Z', '#1f63d1') +
      line('M40 82V94M54 82V94', '#ee8a1b', 4),
    3,
  ) + ball(75, 35, 3, navy)
const bebedouro =
  shape(
    rect(26, 8, 28, 46, 8, '#a6e8ff') +
      rect(31, 2, 18, 9, 3, red) +
      rect(35, 52, 10, 12, 2, '#a6e8ff') +
      rect(6, 64, 88, 14, 6, '#2ba7ec') +
      line('M50 78V96M34 96H66', navy, 4),
    3,
  ) + g(48, 22, 0.44, passaro)
const calor =
  shape(ball(78, 20, 14, yellow) + rect(8, 74, 60, 14, 6, '#d8c3a0'), 3) + g(8, 24, 0.55, passaro)
const legendas = ['Faltava água', 'Fizemos um bebedouro', 'Obrigado por ver'],
  sons = ['Canto bem alto', 'Barulho de trânsito', 'Canto baixinho']
function present() {
  if (r < 2) return r ? assign() : sequence()
  const legenda = legendas[s.picks[0]]
  return duasCartas(
    titulo(s.custom || 'Meu vídeo') +
      quadrinhos(
        [
          ['Cena 1', pic(passaro), s.custom || 'Crie o título.'],
          ['Cena 2', pic(calor), 'Faltava água.'],
          ['Cena 3', pic(bebedouro), legenda ? legenda + '.' : 'Escolha a legenda.'],
        ],
        (i) => busy && s.phase > 0 && s.phase !== i + 1,
      ) +
      criarTitulo(),
    'Edição',
    pergunta(0, 'Legenda da cena 3', legendas) + pergunta(1, 'Som do vídeo', sons),
  )
}

const scene = () =>
  [
    paving,
    views,
    reception,
    team,
    mapCode,
    documents,
    r === 2 ? comics : documents,
    tools,
    visitor,
    audit,
    present,
    documents,
    r === 2 ? assign : documents,
  ][id]()
/** Nestas rodadas a montagem anda à vista antes da resposta. */
const anda = () =>
  id === 0 ||
  id === 2 ||
  ((id === 1 || id === 4) && r === 1) ||
  (id === 3 && r === 2) ||
  (id === 10 && r !== 1)
const video = () => id === 10 && r === 2
const action = () =>
  id === 4 && r < 2
    ? ['Guardar', 'Enviar'][r]
    : video()
      ? 'Assistir'
      : anda()
        ? 'Testar'
        : id === 9 && r === 2
          ? 'Liberar guia'
          : 'Conferir'
const actionIcon = () => (id === 4 && r < 2 ? ['save', 'send'][r] : anda() ? 'play' : 'check')

/** O que ainda falta fazer antes de conferir, com o nome da coisa. */
function falta() {
  const vazia = (...textos) => textos[s.picks.findIndex((v, i) => v < 0 && textos[i])]
  switch (id) {
    case 0:
      return r === 1
        ? 'Falta escolher o que o robô faz no fim da fileira.'
        : 'Falta escolher até onde colocar as peças.'
    case 1:
      if (!r) return ['Falta preencher o campo:', vazia('Número', 'Nome', 'Aberta?')]
      if (r === 1) return 'Falta colocar uma banca na lista.'
      return !s.achou ? 'Falta tocar na casa de Arte na grade.' : 'Falta escolher a parada da rede.'
    case 2:
      if (!r) return 'Falta colocar um passo da recepção.'
      return r === 1
        ? vazia(
            'Falta escolher quem a regra verifica.',
            'Falta escolher para onde vai quem tem ingresso.',
          )
        : vazia('Falta escolher quem pode entrar.', 'Falta prever quem entra.')
    case 3:
      if (!r)
        return ['Falta escolher a tarefa da equipe:', vazia('Montagem', 'Revisão', 'Comunicação')]
      return r === 1
        ? vazia('Falta escolher o que fazer antes de testar.', 'Falta escolher quando avisar.')
        : 'Falta colocar um passo do plano.'
    case 4:
      return [
        'Falta acender uma luz.',
        'Falta colocar uma seta.',
        'Falta tocar na próxima casa do mapa.',
      ][r]
    case 5:
      return r === 2
        ? vazia('Falta escolher o dia.', 'Falta escolher o que sabemos dos brindes.')
        : 'Falta escolher a fonte.'
    case 6:
      if (!r) return 'Falta escolher a primeira cena.'
      return r === 1
        ? vazia('Falta escolher um ganho.', 'Falta escolher um cuidado.')
        : vazia('Falta escolher quem muda com a tecnologia.', 'Falta escolher ou criar um título.')
    case 7:
      if (r === 2)
        return ['Falta escolher a tarefa para:', vazia('Editor de texto', 'Planilha', 'Vídeo')]
      return r ? 'Falta escolher por que usar a cópia.' : 'Falta escolher um dos mapas.'
    case 8:
      return r === 1
        ? vazia('Falta escolher o horário.', 'Falta escolher a fonte.')
        : vazia(
            'Falta escolher a entrada.',
            'Falta escolher o horário da oficina.',
            'Falta escolher o visual do guia.',
          )
    case 9:
      if (!r) return 'Falta escolher a obra.'
      return vazia(
        'Falta escolher a imagem.',
        r === 1 ? 'Falta escolher o motivo da troca.' : 'Falta escolher o crédito.',
        'Falta escolher o público.',
      )
    case 10:
      if (!r) return 'Falta colocar um quadro na ordem.'
      if (r === 1)
        return [
          'Falta escolher o que vai no quadro:',
          vazia('Ouça quem veio beber', 'Dia de trocar a água', 'Como ficou o bebedouro'),
        ]
      return vazia('Falta escolher a legenda.', 'Falta escolher o som.') || 'Falta criar o título.'
    case 11:
      return vazia(
        ...[
          ['Falta escolher a hora.', 'Falta dizer por que confia.'],
          ['Falta achar a frase.', 'Falta decidir o que fazer com a frase.'],
          ['Falta escolher o total.', 'Falta dizer como você sabe.'],
        ][r],
      )
    case 12:
      return r === 2
        ? [
            'Falta escolher a mudança para:',
            vazia('Só na plantação', 'Só na biblioteca', 'Nos dois trabalhos'),
          ]
        : vazia(
            'Falta escolher o que ficou mais fácil.',
            'Falta escolher o que foi preciso aprender.',
          )
  }
}
function ready() {
  const [a, b, c] = s.picks,
    one = a >= 0,
    two = one && b >= 0,
    three = two && c >= 0
  if (id === 0) return !r || one
  if (id === 1) return [three, s.list.length === 3, s.achou ? one : s.focus >= 0][r]
  if (id === 2) return !r ? s.list.length === 3 : two
  if (id === 3) return [three, two, s.list.length === 3][r]
  if (id === 4) return !r ? s.bits.includes('1') : s.list.length === 4
  if (id === 6 && r === 2) return one && (two || !!s.custom)
  if (id === 7) return r === 2 ? three : one
  if (id === 10) return [s.list.length === 4, three, two && !!s.custom][r]
  if (id > 10) return id === 12 && r === 2 ? three : two
  if ((id === 8 && r === 2) || (id === 9 && r === 2)) return three
  return (id === 5 && r === 2) ||
    (id === 6 && r > 0) ||
    (id === 8 && r === 1) ||
    (id === 9 && r === 1)
    ? two
    : one
}

const dizer = (t, tom = 'tip') => {
  say = t
  tone = tom
}
function move(k, a, b) {
  switch (k) {
    case 'cols':
    case 'rows':
      s[k] += a
      break
    case 'sound':
      s.sound = s.picks[0] === 1
      dizer(s.sound ? msg.soundOk : msg.soundOff, s.sound ? 'tip' : 'oops')
      if (!s.sound) bad = 'pick:0:' + s.picks[0]
      break
    case 'pick':
      if (id === 3 && r === 1 && a === 0 && b !== 1) s.sound = false
      if (id === 6 && r === 2 && a === 1) s.custom = ''
      s.picks[a] = b
      break
    case 'select':
      s.focus = a
      break
    case 'field':
      if (s.focus < 0) return dizer(fichas[id].falta, 'info')
      s.picks = s.picks.map((n) => (n === s.focus ? -1 : n))
      s.picks[a] = s.focus
      s.focus = -1
      break
    case 'add':
      s.list = troca(s.list, a)
      break
    case 'remove':
      s.list.splice(a, 1)
      break
    case 'cell':
      if (id === 1) s.focus = a
      else if (a === s.list.at(-1)) s.list.pop()
      else if (a === route[s.list.length + 1]) s.list.push(a)
      else {
        dizer(msg.lost, 'oops')
        bad = 'cell:' + a
      }
      break
    case 'bit':
      s.bits = s.bits.slice(0, a) + (s.bits[a] === '1' ? '0' : '1') + s.bits.slice(a + 1)
      break
    case 'arrow':
      s.list.push(a)
      break
    case 'page':
      s.page = a
      if (!s.seen.includes(a)) s.seen.push(a)
      break
    case 'net':
      s.net = !s.net
      s.tests = [-1, -1]
      break
    case 'test':
      s.tests[a] = a === 1 ? (s.current ? 2 : 1) : s.net ? 2 : 0
      break
    case 'update':
      if (!s.net) return dizer(msg.offline, 'oops')
      s.current = true
      s.tests[1] = -1
  }
}
/** O engano numa pergunta: marca a resposta que a criança deu. */
const naPergunta = (k, t) => fail(t, 'pick:' + k + ':' + s.picks[k])
function check() {
  if (anda()) return testar()
  if (s.seen.length < (sources[id]?.[r]?.length ?? 0)) return tell(msg.read, 'info')
  const [a, b] = s.picks
  /** Confere as respostas em ordem. `recados` pode ser um só para todas. */
  const espera = (certas, recados, engano = naPergunta) => {
    const k = certas.findIndex((v, i) => v !== s.picks[i])
    return k < 0 ? win() : engano(k, Array.isArray(recados) ? recados[k] : recados)
  }
  const nasFichas = (certas, recados) => espera(certas, recados, (k, t) => fail(t, 'field:' + k))
  switch (id) {
    case 1:
      if (!r) return nasFichas([2, 1, 0], msg.record)
      if (s.focus !== 3) return fail(msg.matrix, 'cell:' + s.focus)
      if (!s.achou) return acharArte()
      return espera([0], a === 2 ? msg.direto : msg.graph)
    case 3:
      if (!r) return nasFichas([1, 2, 0], msg.team)
      if (a !== 1) return naPergunta(0, msg.before)
      if (!s.sound) return fail(msg.testSound, 'sound')
      return espera([1, 1], [msg.before, b === 2 ? msg.tarde : msg.after])
    case 4:
      if (!r && soma() !== 10) return fail(msg.bits[soma()], 'luz')
      return win()
    case 5:
      return espera([[1], [0], [1, 0]][r], [msg.date, msg.independent, msg.unclear][r])
    case 6:
      if (r === 2) return win()
      return r ? espera([1, 0], msg.shift) : espera([0], msg.past)
    case 7:
      if (r === 2) return nasFichas([2, 0, 1], msg.ferramenta)
      if (!r) return s.tests.includes(-1) ? tell(msg.testBoth, 'info') : espera([0], msg.live)
      if (s.net) return tell(msg.net, 'info')
      if (!s.current) return fail(msg.old)
      if (s.tests[0] !== 0) return tell(msg.testBoth, 'info')
      if (s.tests[1] !== 2) return tell(msg.testSaved, 'info')
      return espera([0], msg.why)
    case 8:
      if (r === 2) return espera([1, 0], [msg.guideEntry, msg.guideTime])
      return r ? espera([0, 1], msg.time) : espera([1], msg.ramp)
    case 9:
      if (r === 2) return espera([1, 0, 1], [msg.guidePicture, msg.guideCredit, msg.guidePublic])
      return r ? espera([1, 0], msg.image) : espera([1], msg.law)
    case 10:
      return nasFichas([1, 2, 0], msg.quadro)
    case 11: {
      const [erro, porque] = msg.ajuda[r]
      return espera(
        [
          [1, 1],
          [2, 0],
          [0, 2],
        ][r],
        [r === 1 ? erro : erro[a], porque],
      )
    }
    case 12:
      if (r === 2) return nasFichas([1, 2, 0], msg.visita[2])
      return espera(
        [
          [1, 2],
          [0, 1],
        ][r],
        msg.visita[r],
      )
  }
}
/** A casa de Arte abre a segunda pergunta da rodada, sobre o caminho. */
function acharArte() {
  s.achou = true
  persist()
  tell(msg.found, 'yes')
  if (data.auto) speak(msg.found, msg.path)
}
/** O primeiro engano da montagem que anda: `[recado, marca, passo em que ela para]`. */
function enganoDoPiso() {
  const h = r + 1,
    w = r === 2 ? 4 : 3,
    largura = r === 2 ? (s.picks[0] ? 3 : w) : s.cols
  if (largura !== w)
    return [
      largura > w ? msg.wide : r === 2 ? msg.edge : msg.short,
      r === 2 ? 'pick:0:1' : 'cols',
      Math.min(w, largura),
    ]
  if (r === 1 && s.picks[0] !== 1 && s.rows > 1) return [msg.back, 'pick:0:0', w]
  if (s.rows !== h) return [msg.rows, 'rows', w * Math.min(h, s.rows)]
}
function enganoDaFila() {
  const [a, b] = s.picks,
    marca = (k) => 'pick:' + k + ':' + s.picks[k]
  if (r === 1 && a) return [msg.loop, marca(0), 1]
  if (r === 1 && b !== 1) return [b === 2 ? msg.esperar : msg.tryGate, marca(1), 3]
  if (r === 2 && a !== 1) return [msg.gate, marca(0), 3]
  if (r === 2 && b) return [msg.guess, marca(1), 3]
}
function enganoDaOrdem() {
  const certa = id === 4 ? recebidas : ordens[id].certa,
    n = s.list.findIndex((v, i) => v !== certa[i])
  if (n >= 0) return [id === 4 ? msg.route : msg.ordem[id][n][s.list[n]], 'remove:' + n, n]
}
/** A montagem anda, um passo por vez. `deNovo` é para rever o que já ganhou a estrela. */
function testar(deNovo = false) {
  if (video()) return assistir(deNovo)
  s.phase = 0
  const fila = id === 2 && r > 0
  const total = !id ? (r + 1) * (r === 2 ? 4 : 3) : fila ? 3 : s.list.length
  const [recado, marca, para = total] =
    (!id ? enganoDoPiso() : fila ? enganoDaFila() : enganoDaOrdem()) ?? []
  animate(
    (i) => {
      s.phase = i + 1
    },
    para,
    () => {
      if (recado) return fail(recado, marca)
      if (deNovo) return tell(row()[3], 'yes')
      win()
    },
    id ? 435 : 220,
  )
}
let audio
/** Três assobios curtos, bem baixos. Sem áudio no aparelho, o vídeo segue só com as imagens. */
function canto() {
  try {
    audio = audio || new AudioContext()
    audio.resume()
    ;[0, 0.22, 0.44].forEach((quando) => {
      const o = audio.createOscillator(),
        v = audio.createGain(),
        t = audio.currentTime + quando
      o.frequency.setValueAtTime(2100, t)
      o.frequency.exponentialRampToValueAtTime(3300, t + 0.12)
      v.gain.setValueAtTime(0.001, t)
      v.gain.exponentialRampToValueAtTime(0.05, t + 0.03)
      v.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
      o.connect(v)
      v.connect(audio.destination)
      o.start(t)
      o.stop(t + 0.18)
    })
  } catch {}
}
function assistir(deNovo) {
  if (s.picks[0] !== 1) return naPergunta(0, msg.video[0])
  if (s.picks[1] !== 2) return naPergunta(1, msg.video[1][s.picks[1]])
  s.phase = 1
  canto()
  animate(
    (i) => {
      s.phase = i < 2 ? i + 2 : 0
      if (s.phase) canto()
    },
    3,
    () => {
      if (deNovo) return tell(row()[3], 'yes')
      win()
    },
    1100,
    1100,
  )
}

// Os títulos e as ilustrações são locais. A tentativa registra somente a decisão pedagógica.
function answer(i, j, state) {
  const { rows, cols, picks: p, focus, list, bits, net, current, tests, sound, seen } = state
  const pair = p.slice(0, 2).join('')
  switch (i) {
    case 0:
      return !j
        ? 'cols-' + cols
        : j === 1
          ? 'floor-' + rows + '-' + cols + '-' + p[0]
          : 'edge-' + rows + '-' + p[0]
    case 1:
      return !j
        ? 'record-' + p.join('')
        : j === 1
          ? list.map((n) => ['music', 'art', 'books'][n])
          : 'route-' + focus + '-' + p[0]
    case 2:
      return !j ? list.map((n) => ['guide', 'read', 'date'][n]) : 'rule-' + pair
    case 3:
      return !j
        ? 'teams-' + p.join('')
        : j === 1
          ? (sound ? 'tested-' : 'waiting-') + pair
          : list.map((n) => ['sound', 'notice', 'stage'][n])
    case 4:
      return !j
        ? 'luzes-' + bits.slice(0, 4)
        : j === 1
          ? 'arrows-' + list.join('')
          : 'cells-' + list.join('')
    case 5:
      return seen.length < 2 ? 'unread' : 'news-' + (j === 2 ? pair : p[0])
    case 6:
      return j === 2
        ? p[0] >= 0 && (p[1] >= 0 || state.custom)
          ? 'story'
          : 'incomplete'
        : seen.length < 2
          ? 'unread'
          : 'photo-' + (j ? pair : p[0])
    case 7:
      if (j === 2) return 'ferramenta-' + p.join('')
      return (
        (net ? 'online-' : 'offline-') +
        (j ? (current && tests[1] === 2 ? 'updated' : 'old') : tests.join('')) +
        '-' +
        p[0]
      )
    case 8:
      return j === 2
        ? p[2] < 0
          ? 'incomplete'
          : 'guide-' + pair
        : seen.length < 2
          ? 'unread'
          : 'visit-' + (j ? pair : p[0])
    case 9:
      return !j && seen.length < 2
        ? 'unread'
        : 'rights-' + (!j ? p[0] : j === 1 ? pair : p.join(''))
    case 10:
      return !j
        ? list.map((n) => ['problema', 'capa', 'fim', 'solucao'][n])
        : j === 1
          ? 'quadros-' + p.join('')
          : state.custom
            ? 'video-' + pair
            : 'sem-titulo'
    case 11:
      return seen.length < 2 ? 'unread' : 'ajuda-' + pair
    case 12:
      return j === 2 ? 'mudou-' + p.join('') : seen.length < 2 ? 'unread' : 'visita-' + pair
    default:
      throw Error('Atividade desconhecida')
  }
}

// O que este nível tem de seu na tela comum (`computacao-comum/tela.js`).
Object.assign(nivel, {
  lugar: () =>
    [
      'oficina',
      'feira',
      'feira',
      'festival',
      'praca',
      'sala',
      'atelie',
      'praca',
      'feira',
      'atelie',
      'cinema',
      'lab',
      r ? 'sala' : 'horta',
    ][id],
  diario: false,
  /** Achar Arte na grade abre a segunda pergunta, sobre o caminho. */
  pergunta: () => (id === 1 && r === 2 && s.achou ? [fala.feita(row()[1]), msg.path] : row()[1]),
  dica: () => (id === 1 && r === 2 ? (s.achou ? msg.pathTip : msg.gridTip) : row()[2]),
  leitura: () => sources[id]?.[r]?.[s.page]?.slice(2),
  tocou: (k, a) => (k === 'page' ? sources[id][r][a].slice(2) : ''),
  depois: () =>
    anda()
      ? [botao('rever', 'Rever', 'rotate-ccw')]
      : (id === 6 || id === 9) && r === 2
        ? [botao('file:' + id, 'Baixar', 'download')]
        : [],
  noFim: () => (id === 0 ? [botao('lab', 'Criar outro piso', 'palette')] : []),
  comando(k, a) {
    if (k === 'file') download(a)
    else if (k === 'rever' && s.won) testar(true)
    else return false
    return true
  },
  naJanela(k, a) {
    if (janela === 'lab') mexerNoPiso(k, a)
    else if (k === 'read') {
      studio = { lendo: a }
      speak(...sources[id][r][a].slice(2))
    } else if (k === 'usar') usarTitulo()
  },
  estudou: conferirTitulo,
  aoAbrir() {
    s.phase = 0
  },
  aoGanhar() {
    if (r !== 2) return
    if (id === 6) data.strip = [s.picks[0], s.picks[1], safeTitle(s.custom)]
    if (id === 8) data.theme = s.picks[2]
    if (id === 9) data.approved = data.theme
  },
  testando: () => (video() ? msg.assista : (msg.veja[id] ?? msg.run)),
  adulto: {
    ...nivel.adulto,
    ajuda:
      'Peça uma explicação para observar o que a criança compreendeu. A criança pode prever o resultado antes de programar. O laboratório permite mudar as dimensões do piso.',
    guarda: 'Os rascunhos e as preferências',
    notas: [
      'A entrevista, a pesquisa e a rede são simuladas. Na internet, acompanhe a criança na consulta de um evento real e comparem duas fontes independentes. Nenhum dado pessoal é solicitado.',
    ],
    botoes: () => [
      botao('lab', 'Laboratório de pisos', 'palette'),
      ...(data.stars[6] === 3 ? [botao('file:6', 'Baixar tirinha', 'download')] : []),
      ...(data.stars[9] === 3 ? [botao('file:9', 'Baixar último guia revisado', 'download')] : []),
    ],
  },
})

// ── As fontes lado a lado ──
function compararFontes() {
  const fontes = sources[id][r]
  const titulo =
    id === 6
      ? 'Duas respostas da Helena'
      : id === 9
        ? 'Quem pode usar?'
        : id === 12
          ? 'Compare as respostas'
          : 'Compare as fontes'
  const tocando = (i) => speaking && studio?.lendo === i
  return {
    largura: 'larga',
    titulo,
    frase: games[id].title,
    textos: [],
    cru:
      '<div class="fontes">' +
      fontes
        .map(
          ([t, k, autoria, texto], i) =>
            '<article><strong>' +
            icon(k) +
            t +
            '</strong><small>' +
            autoria +
            '</small><p>' +
            texto +
            '</p>' +
            (!initial.narracao
              ? ''
              : tocando(i)
                ? tool('calar', 'Parar', 'pause')
                : tool('read:' + i, 'Ouvir', 'volume-2')) +
            '</article>',
        )
        .join('') +
      '</div>',
  }
}

// ── O título que a criança escreve ──
function darTitulo() {
  studio ??= { titulo: s.custom }
  const doVideo = id === 10
  return {
    largura: 'comum',
    titulo: doVideo ? 'Dê um título ao vídeo' : 'Dê um título à tirinha',
    frase:
      (doVideo ? 'Diga do que o vídeo fala.' : 'Resuma o que mudou.') +
      ' Guarde nomes e dados pessoais para você.',
    cru:
      '<label>Seu título · até 22 caracteres<input data-estudo="titulo" maxlength="22" autocomplete="off" value="' +
      esc(studio.titulo) +
      '" placeholder="' +
      (doVideo ? 'Ex. Sede no pátio' : 'Ex. Uma foto em segundos') +
      '"></label><p class="limite" role="status">' +
      contagem() +
      '</p>',
    voltar: false,
    acoes: [
      { nome: 'Cancelar', papel: 'outro', icone: 'voltar', liga: FECHAR },
      {
        nome: 'Usar título',
        papel: 'terminar',
        icone: { corpo: icons.check },
        desligado: !safeTitle(studio.titulo),
        liga: { 'data-go': 'usar' },
      },
    ],
  }
}
const contagem = () =>
  safeTitle(studio.titulo) !== studio.titulo.trim()
    ? 'Use letras, números e pontuação simples.'
    : studio.titulo.length + ' de 22'
function conferirTitulo() {
  if (janela !== 'compose') return
  modal.querySelector('.limite').textContent = contagem()
  modal.querySelector('[data-go=usar]').disabled = !safeTitle(studio.titulo)
}
function usarTitulo() {
  const escrito = safeTitle(studio?.titulo)
  if (!escrito) return
  passos.push(JSON.stringify(s))
  s.custom = escrito
  if (id === 6) s.picks[1] = -1
  bad = tone = ''
  say = row()[1]
  aviso = null
  persist()
  fechar()
  render()
}
modal.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || janela !== 'compose' || e.target.tagName !== 'INPUT') return
  e.preventDefault()
  usarTitulo()
})

// ── Laboratório de pisos ──
function laboratorio() {
  studio ??= { rows: 3, cols: 4, pattern: 0, phase: 0, guess: 0 }
  const { rows, cols, pattern, phase, guess } = studio,
    n = rows * cols,
    pronto = phase === n
  const palpite = n > 2 ? n - 2 : 1,
    palpites = [palpite, palpite + 1, palpite + 2]
  if (n % 3 === 0) palpites.reverse()
  if (n % 3 === 1 && n > 2) palpites.push(palpites.shift())
  const resultado = !phase
    ? 'Quantas peças vão caber?'
    : !pronto
      ? 'Já foram ' + phase + ' peças. Quantas faltam?'
      : rows +
        ' × ' +
        cols +
        ' = ' +
        n +
        ' peças. ' +
        (!guess
          ? 'Conte as peças de cada fileira.'
          : guess === n
            ? msg.guessOK
            : 'Você previu ' + guess + '. Compare com o piso.')
  const comando = (go, nome, desenho, papel = 'outro') => ({
    nome,
    papel,
    icone: { corpo: icons[desenho] },
    liga: { 'data-go': go },
  })
  return {
    largura: 'larga',
    titulo: 'Laboratório de pisos',
    frase:
      'Criação livre. Escolha o tamanho, faça uma previsão e teste uma fileira de cada vez. Mude uma medida e compare.',
    cru:
      '<div class="bancada">' +
      piso(rows, cols, phase, pattern) +
      '<div class="options">' +
      conta('rows', 'Fileiras', rows, 5) +
      conta('cols', 'Colunas', cols, 5) +
      tool('pattern', 'Trocar cores', 'palette') +
      '<p class="note" role="status">' +
      resultado +
      '</p>' +
      (phase
        ? ''
        : '<div class="pair">' +
          palpites
            .map((v) => peca('guess:' + v, 'Prevejo ' + v + ' peças', v, guess === v))
            .join('') +
          '</div>') +
      '</div></div>',
    acoes: pronto
      ? [
          comando('clear', 'Refazer', 'rotate-ccw'),
          comando('file:0', 'Baixar', 'download', 'terminar'),
        ]
      : [
          comando('step', 'Uma fileira', 'arrow-right'),
          comando('run', 'Montar piso', 'play', 'terminar'),
        ],
  }
}
function mexerNoPiso(k, a) {
  const { rows, cols, phase } = studio
  if (k === 'run') studio.phase = rows * cols
  if (k === 'step') studio.phase = Math.min(phase + cols, rows * cols)
  if (k === 'guess') studio.guess = a
  if (k === 'pattern') studio.pattern = (studio.pattern + 1) % 4
  if (k === 'rows' || k === 'cols') studio[k] += a
  if (k === 'rows' || k === 'cols' || k === 'clear') studio.phase = studio.guess = 0
  show('lab')
}
Object.assign(janelas, { compare: compararFontes, compose: darTitulo, lab: laboratorio })

// ── O piso, a tirinha e o guia em imagem ──
async function download(i) {
  const texto = (x, y, t, tamanho = 28, cor = ink) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    cor +
    '" font-size="' +
    tamanho +
    '" font-family="sans-serif" font-weight="bold">' +
    t +
    '</text>'
  const guia = i === 9,
    tirinha = i === 6
  const [fim, nome, escrito] = data.strip || [0, 0]
  const alto = guia
    ? 'Guia do visitante'
    : tirinha
      ? safeTitle(escrito) || titulosDaTirinha[nome] || titulosDaTirinha[0]
      : 'Meu piso de azulejos'
  /** O retrato entra direto no canvas: há navegador que não pinta foto dentro de um SVG. */
  let retrato
  let corpo =
    rect(0, 0, 840, 870, 0, '#ebf2ff') +
    rect(34, 34, 772, 802, 28, white) +
    rect(60, 60, 720, 135, 24, blue) +
    texto(92, 108, 'FEIRA EM CENA', 23, white) +
    texto(92, 162, alto, alto.length > 16 ? 30 : 42, white)
  if (tirinha) {
    const quadros = [
      ['Antes', 'Helena esperava a revelação do filme.', filmArt],
      ['Hoje', 'Vê na hora. Sem cópia, pode perder a foto.', lens],
      ['E depois?', finais[fim], fim === 1 ? disk : ''],
    ]
    quadros.forEach(([t, historia, desenho], j) => {
      const y = 224 + 181 * j
      corpo +=
        rect(62, y, 716, 164, 18, ['#ffecc6', '#e3f5ff', '#dcf6e9'][j]) +
        g(81, y + 16, 1.3, desenho) +
        texto(235, y + 69, t, 32) +
        texto(235, y + 116, historia, historia.length > 35 ? 21 : 23)
      if (!desenho) retrato = [81, y + 16, 130]
    })
    corpo += texto(80, 800, 'Entrevista fictícia · Computação · Construtor', 23)
  } else if (guia) {
    corpo +=
      texto(91, 271, 'Oficina de Arte', 42) +
      g(535, 215, 1.85, rampArt) +
      texto(92, 328, 'Sábado, 18 de maio · 10h', 30) +
      texto(92, 371, 'Acesso sem escadas', 27, blue)
    if ((data.approved ?? data.theme) !== 1) {
      corpo +=
        rect(63, 413, 713, 245, 22, '#eaf2ff') +
        line('M178 512H399V561H644V500', white, 33) +
        line('M178 512H399V561H644V500', blue, 6) +
        line('M270 503l12 9-12 9M511 552l12 9-12 9', blue, 5) +
        g(122, 448, 0.95, building) +
        g(340, 461, 1.12, rampArt) +
        g(584, 432, 1.1, paint) +
        texto(109, 615, 'Portão B', 28) +
        texto(345, 615, 'Rampa', 28) +
        texto(570, 615, 'Sala de Arte', 28)
    } else
      ['Entre pelo portão B.', 'Suba a rampa.', 'Siga até a sala de Arte.'].forEach((v, j) => {
        const y = 420 + j * 82
        corpo +=
          rect(63, y, 713, 70, 12, data.theme === 1 ? '#fff0c9' : '#e5eeff') +
          ball(108, y + 35, 23, blue) +
          texto(101, y + 43, '' + (j + 1), 23, white) +
          texto(161, y + 45, v, 28)
      })
    corpo +=
      texto(84, 711, 'Fontes · Mapa de acesso e agenda de 15 de maio', 23) +
      texto(84, 752, 'Ilustração · Debinha, com uso público autorizado', 23) +
      texto(84, 800, 'Feira e permissões fictícias · Atividade educativa', 21, navy)
  } else {
    const { rows, cols, pattern } = studio,
      w = Math.min(625 / cols, 535 / rows)
    corpo +=
      rep(rows * cols, (j) =>
        g(
          420 - (cols * w) / 2 + (j % cols) * w,
          215 + (535 - rows * w) / 2 + Math.floor(j / cols) * w,
          w / 100,
          azulejo(j, cols, pattern),
        ),
      ) + texto(98, 802, rows + ' × ' + cols + ' = ' + rows * cols + ' peças', 28)
  }
  const carregar = async (src) => {
    const im = new Image()
    im.src = src
    await im.decode()
    return im
  }
  try {
    const canvas = document.createElement('canvas'),
      c = canvas.getContext('2d')
    canvas.width = 1680
    canvas.height = 1740
    c.scale(2, 2)
    const desenho = svg('0 0 840 870', corpo).replace('<svg ', '<svg width="1680" height="1740" ')
    c.drawImage(
      await carregar('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(desenho)),
      0,
      0,
      840,
      870,
    )
    if (retrato) {
      const [x, y, lado] = retrato
      c.drawImage(await carregar(images.debinha), x, y, lado, lado)
    }
    const png = await new Promise((done) => canvas.toBlob(done, 'image/png'))
    if (!png) throw Error()
    port.postMessage({ type: 'manual', game: i, png })
  } catch {
    const aviso = 'Não foi possível criar a imagem. Tente novamente.'
    if (modal.open)
      modal
        .querySelector('[data-go="file:' + i + '"]')
        ?.insertAdjacentHTML('afterend', '<p role="alert">' + aviso + '</p>')
    else if (id === i) tell(aviso, 'oops')
  }
}
comecar()
