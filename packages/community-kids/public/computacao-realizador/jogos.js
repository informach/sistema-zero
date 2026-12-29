// Computação do Realizador. Um arquivo para os três níveis: o que muda de um para o outro está no
// roteiro. O estado e a conta das rodadas são do `computacao-comum/rodadas.js`.
const ETAPAS = ['Planejar', 'Simular', 'Decidir']
const ORDENAR = 'Escolha os passos na ordem. Toque de novo para retirar.'
/** As três rodadas de forma fixa, descritas como as outras do roteiro (`telas`). */
const FIXAS = [
  (jogo) => ({
    pergunta: jogo.context,
    dica: jogo.hint,
    fim: 'O plano está na ordem certa.',
    ordem: {
      titulo: 'Meu plano',
      fichas: jogo.order,
      certa: jogo.sequence,
      enganos: [],
      intrusos: jogo.order.map((passo) => ['Este passo veio cedo demais:', passo]),
    },
  }),
  (jogo) => ({ pergunta: jogo.prompt, dica: jogo.formula, fim: jogo.done, simular: true }),
  (jogo) => ({
    pergunta: jogo.transfer,
    dica: jogo.clue,
    fim: jogo.why,
    grupos: [
      {
        nome: 'Minha decisão',
        opcoes: jogo.choices,
        certa: jogo.correct,
        enganos: jogo.replies,
        forma: 'vertical',
      },
    ],
  }),
]
const games = roteiro.games.map((jogo) => {
  const telas = FIXAS.map((fixa, j) => jogo.telas?.[j] ?? fixa(jogo)),
    stops = jogo.fases ?? ETAPAS
  return {
    ...jogo,
    telas,
    stops,
    area: jogo.treina,
    rounds: telas.map((t, j) => [stops[j], t.pergunta, t.dica, t.fim]),
  }
})
const tela = () => games[id].telas[r]

const data = { stars: [...initial.stars], last: initial.last, auto: false, drafts: {}, nota: '' }
function restore() {
  for (const [i, jogo] of games.entries()) {
    const guardado = initial.drafts[i]
    if (!guardado || !integer(guardado.r, 0, 2) || guardado.r > data.stars[i]) continue
    const lido = novas.retomar(i, guardado)
    if (!lido) continue
    if (lido.s) Object.assign(lido.s, daSimulacao(jogo, guardado.s), dosFiltros(jogo, guardado))
    data.drafts[i] = lido
  }
}
function daSimulacao(jogo, { num, mexeu, previu, logs }) {
  if (!integer(num, jogo.min, jogo.max)) return {}
  const guardadas = Array.isArray(logs) ? logs : []
  return {
    num,
    mexeu: mexeu === true,
    previu: previu === true,
    logs: guardadas.filter((n) => integer(n, jogo.min, jogo.max)).slice(-3),
  }
}
function dosFiltros(jogo, { r: rodada, s: { ver } }) {
  const { filtros = [], linhas } = jogo.telas[rodada].tabela ?? {}
  const cabe =
    Array.isArray(ver) &&
    ver.length === filtros.length &&
    ver.every((n) => integer(n, 0, linhas.length))
  return cabe ? { ver } : {}
}
// O texto do registro não vai: ele vale só até a pessoa sair.
function save() {
  const { last, auto, drafts } = data
  port.postMessage({ type: 'draft', last, auto, drafts })
}

// ── A conta de cada simulação, com o valor que a pessoa escolheu ──
const contas = {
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
const numero = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }).replace('-', '−')

// ── As peças ──
/** O programa está rodando na tela, e não só esperando a conta guardar a estrela. */
const rodando = () => busy && !saving
/** Um grupo com nome: as opções curtas lado a lado, as compridas uma embaixo da outra. */
const grupo = (nome, botoes, vertical = false) =>
  '<div role="group" aria-label="' +
  esc(nome) +
  '" class="escolha"><b>' +
  nome +
  '</b><div class="' +
  (vertical ? 'pilha' : 'lado') +
  '">' +
  botoes.join('') +
  '</div></div>'
const linhaDe = (nome, valor) =>
  '<div class="dado"><span>' + nome + '</span><b>' + valor + '</b></div>'
const carta = (classe, corpo) => '<section class="' + classe + '">' + corpo + '</section>'
/** O programa em linhas, com o recuo do que está dentro e a linha que está rodando. */
const programa = (linhas, agora = -1) =>
  '<ol class="programa">' +
  linhas
    .map(
      ([recuo, texto], i) =>
        '<li style="--recuo:' +
        recuo +
        '"' +
        (i === agora ? ' class="agora"' : '') +
        '>' +
        texto +
        '</li>',
    )
    .join('') +
  '</ol>'
const grade = (cabeca, linhas) =>
  '<table><thead><tr>' +
  cabeca.map((v) => '<th>' + v + '</th>').join('') +
  '</tr></thead><tbody>' +
  linhas
    .map((linha) => '<tr>' + linha.map((v) => '<td>' + v + '</td>').join('') + '</tr>')
    .join('') +
  '</tbody></table>'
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
          valores(c).map((v, i) => choice('ver:' + k + ':' + i, v, s.ver[k] === i)),
        ),
      )
      .join('') + grade(cabeca, vistas)
  )
}
/** O que o teste mostra com a resposta escolhida, uma linha por vez. Antes dele, só os casos. */
function prova({ prova: { cabeca, casos }, grupos }) {
  const testou = busy || s.tested
  const linhas =
    (testou && casos[s.picks.slice(0, grupos.length).join('-')]) || Object.values(casos)[0]
  const vistas = !testou ? 0 : s.tested ? linhas.length : s.step
  return grade(
    cabeca,
    linhas.map((linha, i) => (i < vistas ? linha : linha.map((v, c) => (c ? '…' : v)))),
  )
}

// ── Os desenhos ──
const svg = (caixa, corpo) =>
  '<svg class="cenario" viewBox="' + caixa + '" aria-hidden="true">' + corpo + '</svg>'
const rect = (x, y, w, h, raio, cor) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  raio +
  '" fill="' +
  cor +
  '"/>'
const bola = (x, y, raio, cor) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + raio + '" fill="' + cor + '"/>'
const risco = (d, cor, largura, resto = '') =>
  '<path d="' +
  d +
  '" fill="none" stroke="' +
  cor +
  '" stroke-width="' +
  largura +
  '" stroke-linecap="round" stroke-linejoin="round" ' +
  resto +
  '/>'
const escrito = (x, y, texto, tamanho = 22, cor = '#101b33') =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="' +
  tamanho +
  '" fill="' +
  cor +
  '">' +
  texto +
  '</text>'

// A oficina de lado: a parede em `PAREDE`, `METRO` unidades por metro e a frente do carrinho a y
// metros dela. Se faltou freio (y negativo), ele entra na parede, com a marca da batida.
const PAREDE = 600,
  METRO = 38
const seta = (de, ate, y) =>
  risco(
    `M${de + 6} ${y}H${ate - 6}M${de + 14} ${y - 8}L${de + 6} ${y}L${de + 14} ${y + 8}` +
      `M${ate - 14} ${y - 8}L${ate - 6} ${y}L${ate - 14} ${y + 8}`,
    '#101b33',
    4,
  )
function track(y, freando = false) {
  const frente = y < 0 ? PAREDE + 22 : PAREDE - METRO * y
  return svg(
    '0 0 680 240',
    rect(0, 176, 680, 32, 8, '#8f9dbd') +
      rect(PAREDE - 2 * METRO, 176, 2 * METRO, 32, 0, '#a7ecc0') +
      escrito(PAREDE - METRO, 231, '2 m livres', 24) +
      risco('M18 192H500', '#dde5f0', 5, 'stroke-dasharray="30 34"') +
      rect(PAREDE, 34, 58, 142, 5, '#e07a5f') +
      risco(
        'M601 62H657M601 90H657M601 118H657M601 146H657M629 36V62M615 62V90M640 90V118M615 118V146M629 146V175',
        '#fbe3da',
        3,
      ) +
      (freando
        ? `<path d="M${frente} 128L${PAREDE} 104V158L${frente} 140Z" fill="#fff0c2"/>`
        : '') +
      `<g transform="translate(${frente - 138} 86)">` +
      rect(16, 0, 78, 34, 5, '#f2a141') +
      rect(46, 0, 18, 34, 0, '#ffd08a') +
      rect(0, 30, 128, 46, 9, '#2160ee') +
      rect(124, 42, 14, 22, 4, '#ffb700') +
      [30, 98].map((x) => bola(x, 78, 16, '#22304d') + bola(x, 78, 6, '#dde5f0')).join('') +
      '</g>' +
      (y < 0
        ? '<path class="batida" d="M604 62L612 84L636 74L626 98L650 110L624 118L630 144L608 130L588 146L590 120L564 112L588 98L578 74L600 84Z" fill="#ffc537" stroke="#b34700" stroke-width="4" stroke-linejoin="round"/>'
        : '') +
      (y > 0
        ? seta(frente, PAREDE, 62) +
          escrito(Math.min((frente + PAREDE) / 2, PAREDE - 32), 44, y + ' m', 32)
        : ''),
  )
}
function trackText(y) {
  if (y < 0) return 'Bateu: ' + (y === -1 ? 'faltou 1 m' : 'faltaram ' + -y + ' m') + ' para parar.'
  if (y === 0) return 'Parou encostado. O combinado é deixar 2 m.'
  if (y < 2) return 'Parou a ' + y + ' m da parede. O combinado é deixar 2 m.'
  return 'Parou a ' + y + ' m da parede. Os 2 m livres ficaram guardados.'
}

const PROGRAMAS = [
  ['Programa da loja A', 10],
  ['Programa da loja B', 25],
]
/** Os dois programas que o molde escreve, com a taxa de cada loja no lugar. */
const criados = (taxas) =>
  '<div class="dupla">' +
  PROGRAMAS.map(
    ([nome], i) =>
      '<div><b>' +
      nome +
      '</b>' +
      programa([
        [0, 'Leia PREÇO'],
        [0, 'Tire <mark>' + (taxas[i] ? esc(taxas[i]) + '%' : 'TAXA') + '</mark> de PREÇO'],
        [0, 'Mostre o resultado'],
      ]) +
      '</div>',
  ).join('') +
  '</div>'
const barras = (nomes, cores = ['#557196', '#557196']) =>
  '<div class="barras">' +
  nomes
    .map(
      (nome, i) =>
        (nome ? '<span>' + esc(nome) + '</span>' : '') +
        '<i style="width:' +
        [100, 66.7][i] +
        '%;background:' +
        cores[i] +
        '"></i>',
    )
    .join('') +
  '</div>'
const pessoa = (x, cor) =>
  bola(x, 92, 15, cor) +
  `<path d="M${x - 22} 158V136Q${x - 22} 112 ${x} 112Q${x + 22} 112 ${x + 22} 136V158Z" fill="${cor}"/>`
/** A portaria: o portão, e a fila enquanto ela existe. */
const portaria = (aberto, fila) =>
  svg(
    '0 0 520 190',
    rect(0, 158, 520, 32, 8, '#a5b4d0') +
      rect(300, 26, 190, 132, 8, '#dde5f0') +
      (aberto
        ? rect(316, 44, 158, 114, 0, '#fff') +
          rect(306, 44, 16, 114, 3, '#2160ee') +
          rect(468, 44, 16, 114, 3, '#2160ee')
        : rect(316, 44, 158, 114, 0, '#2160ee') +
          risco('M342 54V150M368 54V150M395 48V156M422 54V150M448 54V150', '#9dbcff', 6)) +
      rect(290, 14, 210, 24, 8, '#101b33') +
      (fila
        ? ['#7c3aed', '#0f766e', '#c2410c'].map((cor, i) => pessoa(50 + 78 * i, cor)).join('')
        : ''),
  )
const desenhos = {
  /** O gráfico com cores, sem cores e como o leitor de tela o diz. */
  barras() {
    if (s.sel === 2) return linhaDe('O leitor de tela diz:', '“Barra. Barra.”')
    return s.sel === 1
      ? barras(['', ''])
      : '<p class="nota">Verde é a terça. Laranja é a quarta.</p>' +
          barras(['', ''], ['#007568', '#b45024'])
  },
  rotulos: () => barras([s.campos[0] || '…', s.campos[1] || '…']),
  rotulosProntos: () => barras(['Terça: 12', 'Quarta: 8']),
  aviso: () =>
    '<div class="folha"><h3>' +
    (esc(s.campos[0]) || 'Título') +
    '</h3><p>' +
    (esc(s.campos[1]) || 'Dia e hora') +
    '</p><small>Fonte: ' +
    (esc(s.campos[2]) || '…') +
    '</small></div>',
  cartaz: () =>
    '<div class="folha"><h3>Oficina de currículo</h3><p>Sábado, 14 de março, às 9h</p>' +
    (s.sel === 1
      ? linhaDe('No lugar da imagem:', esc(s.campos[0]) || 'Imagem sem descrição')
      : svg(
          '0 0 480 120',
          rect(0, 0, 480, 120, 14, '#1d3f91') +
            escrito(240, 52, 'Traga documento com foto', 28, '#fff') +
            escrito(240, 92, 'Entrada pela rua de trás', 28, '#fff'),
        ).replace('aria-hidden="true"', 'role="img" aria-label="Cartaz"')) +
    '</div>',
  moldes: () => criados(s.campos),
  moldesProntos: () => criados(PROGRAMAS.map(([, taxa]) => taxa)),
  /** O carrinho só anda quando o programa inteiro está no lugar. */
  carrinho: () => track(s.tested && tela().ordem.certa.every((v, i) => s.list[i] === v) ? 2 : 9),
}
/** Onde o programa chegou: a ordem errada não muda a cena. */
function chegada({ cenas, ordem }) {
  const errada = ordem.certa.findIndex((v, j) => s.list[j] !== v)
  const ate = Math.min(s.step, errada < 0 ? ordem.certa.length : errada)
  return portaria(ate === 1 || ate === 2, ate < 2) + linhaDe('Agora', cenas[ate])
}

// ── Simular: a pessoa muda um valor, prevê e compara ──
const conta = (n) => contas[games[id].model](n)
/** O gráfico das comparações guardadas e do valor de agora, que só aparece depois da previsão. */
function colunas({ min, max }) {
  const pontas = [conta(min), conta(max)],
    acima = Math.max(0, ...pontas),
    abaixo = Math.max(0, -Math.min(...pontas)),
    parte = (y) => (Math.abs(y) / (acima + abaixo)) * 100
  const coluna = (n, agora) => {
    const vista = !agora || s.previu,
      y = vista ? conta(n) : acima * 0.6
    return (
      '<div class="coluna' +
      (agora ? ' agora' : '') +
      (vista ? '' : ' escondida') +
      (y < 0 ? ' negativa' : '') +
      '"><i style="height:' +
      Math.max(2, parte(y)) +
      '%"><span>' +
      (vista ? numero(y) : '?') +
      '</span></i><b>' +
      n +
      '</b></div>'
    )
  }
  return (
    '<div class="colunas" aria-hidden="true" style="--zero:' +
    parte(abaixo) +
    '%">' +
    s.logs.map((n) => coluna(n, false)).join('') +
    coluna(s.num, true) +
    '</div>'
  )
}
// O formulário mínimo. Os nomes representam campos, sem pedir dados pessoais.
// Antes da primeira previsão, mostre a lista inteira sem revelar o resultado.
function listaDePresenca() {
  const campos = ['Código', 'Turno', 'CPF', 'Endereço', 'Telefone', 'Nascimento', 'Foto', 'Renda']
  return (
    '<ul class="lista-presenca">' +
    campos
      .map((nome, i) => {
        const fica = i < conta(s.num)
        const marca = s.previu ? (fica ? '✓' : '×') : ''
        const estado = s.previu ? (fica ? 'mantido' : 'removido') : ''
        return (
          '<li data-campo-lista="' +
          estado +
          '"><b aria-hidden="true">' +
          marca +
          '</b>' +
          nome +
          (estado ? '<span class="sr-only">, ' + estado + '</span>' : '') +
          '</li>'
        )
      })
      .join('') +
    '</ul>'
  )
}
function mostraSimulacao(jogo) {
  if (jogo.model === 'campos') return listaDePresenca()
  if (jogo.model !== 'robo')
    return (
      (jogo.quadro?.[r] ?? []).map(([nome, valor]) => linhaDe(nome, valor)).join('') + colunas(jogo)
    )
  const y = conta(s.num)
  return s.previu ? track(y) + '<p class="nota">' + trackText(y) + '</p>' : track(s.num, true)
}
function resultadoDaSimulacao() {
  if (!s.previu) return '?'
  const valor = numero(conta(s.num))
  return games[id].model === 'campos' ? valor + ' de ' + games[id].max : valor
}
function simulacao() {
  const jogo = games[id]
  return (
    carta(
      'board',
      (jogo.model === 'robo'
        ? ''
        : '<b class="titulo">' +
          (jogo.model === 'campos' ? 'Lista de presença' : jogo.out) +
          '</b>') +
        '<div class="mostra">' +
        mostraSimulacao(jogo) +
        '</div>',
    ) +
    carta(
      'controls',
      '<div class="ajuste" role="group" aria-label="' +
        esc(jogo.param) +
        '"><b id="param">' +
        jogo.param +
        '</b>' +
        btn('less', 'Diminuir', icon('minus'), '', s.num === jogo.min) +
        '<strong id="valor">' +
        s.num +
        '</strong>' +
        btn('more', 'Aumentar', icon('plus'), '', s.num === jogo.max) +
        '<input type="range" id="regua" aria-labelledby="param" min="' +
        jogo.min +
        '" max="' +
        jogo.max +
        '" value="' +
        s.num +
        '"></div><div class="dado resultado"><span>' +
        (jogo.model === 'campos' ? 'Campos mantidos' : jogo.out) +
        '</span><output for="regua">' +
        resultadoDaSimulacao() +
        '</output></div>' +
        (s.logs.length
          ? '<b class="titulo">Comparações guardadas</b>' +
            grade(
              [jogo.param, jogo.out],
              s.logs.map((n) => [n, numero(conta(n))]),
            )
          : '') +
        tool('pin', 'Guardar comparação', 'plus', 'step'),
    )
  )
}
function ajustar(n) {
  const { min, max } = games[id]
  s.num = Math.min(max, Math.max(min, n))
  s.mexeu = true
}

// ── O palco ──
/** O que a rodada mostra: o programa, a tabela, o desenho e o resultado do teste. */
function quadro(t) {
  const testou = t.prova && (busy || s.tested)
  return (
    (t.programa ? programa(t.programa, rodando() ? s.step - 1 : -1) : '') +
    // O resultado do teste toma o lugar da tabela da pergunta: é a mesma, com uma coluna a mais.
    (t.tabela && !testou ? tabela(t.tabela) : '') +
    (t.desenho ? desenhos[t.desenho]() : '') +
    (t.cenas ? chegada(t) : '') +
    (t.prova && (testou || !t.tabela) ? prova(t) : '')
  )
}
/** Os lugares do programa, na ordem em que ele roda. */
const lugares = ({ titulo, fichas, certa, recuos = [] }) =>
  '<div class="sub"><b>' +
  titulo +
  '</b><span>' +
  s.list.filter((n) => n != null).length +
  ' de ' +
  certa.length +
  '</span></div><div class="lugares">' +
  certa
    .map((_, j) => {
      const n = s.list[j],
        comando = 'drop:' + j
      return btn(
        comando,
        n == null ? 'Posição ' + (j + 1) : 'Retirar ' + fichas[n],
        '<b>' +
          (j + 1) +
          '</b><span>' +
          (fichas[n] ?? '…') +
          '</span>' +
          (n == null ? '' : icon('x')),
        'slot ' +
          (n == null ? 'empty' : 'filled') +
          (bad === comando ? ' bad' : '') +
          (rodando() && s.step === j + 1 ? ' agora' : ''),
        n == null,
        'style="--recuo:' + (recuos[n] ?? 0) + '"',
      )
    })
    .join('') +
  '</div>'
const passosDe = ({ fichas }) =>
  '<p class="nota">' +
  ORDENAR +
  '</p><div class="pilha">' +
  fichas
    .map((v, n) => {
      const lugar = s.list.indexOf(n)
      return btn(
        'add:' + n,
        v,
        (lugar < 0 ? icon('plus') : '<b class="vez">' + (lugar + 1) + '</b>') +
          '<span>' +
          v +
          '</span>',
        lugar < 0 ? '' : 'used',
        false,
        'aria-pressed="' + (lugar >= 0) + '"',
      )
    })
    .join('') +
  '</div>'
/** Com mais de três destinos, ou com uma ficha para ler, a pessoa abre um item de cada vez. */
const umPorVez = (t) => !!t.fichas || t.destinos?.length > 3
const itensAbertos = ({ titulo, itens, destinos }) =>
  (titulo ? '<b class="titulo">' + titulo + '</b>' : '') +
  '<div class="pilha">' +
  itens
    .map((nome, i) => {
      const destino = destinos[s.itens[i]]
      return btn(
        'item:' + i,
        nome + (destino ? ' · ' + destino : ''),
        '<span>' + nome + '</span>' + (destino ? '<b class="destino">' + destino + '</b>' : ''),
        (s.sel === i ? 'on' : '') + (bad === 'item:' + i ? ' bad' : ''),
        false,
        'aria-pressed="' + (s.sel === i) + '" data-voice="' + esc(nome) + '"',
      )
    })
    .join('') +
  '</div>'
const itemAberto = (t) =>
  (t.fichas?.[s.sel] ?? []).map(([nome, valor]) => linhaDe(nome, valor)).join('') +
  grupo(
    t.nome ?? t.itens[s.sel],
    t.destinos.map((v, b) => choice('pick:0:' + b, v, s.itens[s.sel] === b)),
    true,
  )
const itensEmLinha = ({ itens, destinos }) =>
  '<div class="linhas">' +
  itens
    .map((nome, i) =>
      grupo(
        nome,
        destinos.map((v, b) => {
          const marcado = s.itens[i] === b
          return choice(
            'mark:' + i + ':' + b,
            v,
            marcado,
            marcado && bad === 'item:' + i ? 'bad' : '',
          )
        }),
      ),
    )
    .join('') +
  '</div>'
function umCampo({ nome, exige, longo }, i) {
  const parado = s.won || busy || pending ? ' disabled' : '',
    comum = 'data-campo="' + i + '" autocomplete="off"' + parado
  return (
    '<label class="campo' +
    (exige ? ' texto' : '') +
    (bad === 'write:' + i ? ' errado' : '') +
    '"><b>' +
    nome +
    '</b>' +
    (longo
      ? '<textarea ' + comum + ' rows="3" maxlength="200">' + esc(s.campos[i]) + '</textarea>'
      : '<input type="text" ' +
        comum +
        (exige ? ' maxlength="160"' : ' inputmode="decimal" maxlength="8"') +
        ' value="' +
        esc(s.campos[i]) +
        '">') +
    '</label>'
  )
}
/** O que a pessoa toca ou escreve, em blocos: a tela sem quadro põe um em cada carta. */
function pecas(t) {
  const preso = !!t.testes && s.seen.length < t.testes.itens.length
  return [
    t.testes &&
      grupo(
        t.testes.titulo,
        t.testes.itens.map((nome, i) =>
          choice(
            'set:' + i,
            nome,
            s.sel === i,
            '',
            false,
            (s.seen.includes(i) ? icon('check') : '') + nome,
          ),
        ),
      ),
    t.ordem && passosDe(t.ordem),
    t.itens && (umPorVez(t) ? itemAberto(t) : itensEmLinha(t)),
    t.campos?.map(umCampo).join(''),
    ...(t.grupos ?? []).map(({ nome, opcoes, forma }, k) =>
      grupo(
        nome,
        opcoes.map((v, b) => choice('pick:' + k + ':' + b, v, s.picks[k] === b, '', preso)),
        forma === 'vertical',
      ),
    ),
  ].filter(Boolean)
}
/** O que muda enquanto a pessoa escreve ou arrasta, sem refazer a peça que está na mão dela. */
const mostra = () => (tela().simular ? mostraSimulacao(games[id]) : quadro(tela()))
function scene() {
  const t = tela()
  if (t.simular) return simulacao()
  const blocos = pecas(t),
    aVista = quadro(t),
    montagem = t.ordem ? lugares(t.ordem) : t.itens && umPorVez(t) ? itensAbertos(t) : ''
  if (aVista || montagem)
    return (
      carta('board', (aVista && '<div class="mostra">' + aVista + '</div>') + montagem) +
      carta('controls', blocos.join(''))
    )
  const [primeiro, ...outros] = blocos
  return outros.length
    ? carta('board', primeiro) + carta('controls', outros.join(''))
    : carta('board so', primeiro)
}

// ── As jogadas ──
const ready = () => (tela().simular ? s.mexeu : novas.pronta())
const falta = () => (tela().simular ? ['Falta ajustar:', games[id].param] : novas.falta())
function move(k, a, b) {
  if (k === 'less' || k === 'more') return ajustar(s.num + (k === 'less' ? -1 : 1))
  if (k === 'pin') {
    if (s.previu) {
      s.logs = [...s.logs, s.num].slice(-3)
      return false
    }
    say = 'Primeiro faça a sua previsão e toque em Conferir.'
    tone = 'info'
    return true
  }
  if (k === 'ver') s.ver[a] = b
  else if (k === 'add' && s.list.includes(a)) novas.mover('drop', s.list.indexOf(a))
  else if (k === 'mark') {
    s.sel = a
    novas.mover('pick', 0, b)
  } else novas.mover(k, a, b)
}
function check() {
  if (!tela().simular) return novas.conferir()
  const { target, low, high } = games[id]
  s.previu = true
  persist()
  if (s.num === target) win()
  else fail(s.num < target ? low : high)
}
/** A peça na mão da pessoa: escrever ou arrastar, do começo ao fim, é um passo só do Desfazer. */
let naMao = null
root.addEventListener('input', ({ target }) => {
  const { campo } = target.dataset
  if (campo === undefined && target.id !== 'regua') return
  if (naMao !== target) passos.push(JSON.stringify(s))
  naMao = target
  aviso = null
  tone = bad = ''
  say = row()[1]
  if (campo === undefined) {
    ajustar(+target.value)
    const { min, max } = games[id]
    palco.querySelector('#valor').textContent = s.num
    palco.querySelector('output').textContent = resultadoDaSimulacao()
    palco.querySelector('[data-go=less]').disabled = s.num === min
    palco.querySelector('[data-go=more]').disabled = s.num === max
  } else {
    novas.mover('write', +campo, target.value)
    target.closest('.campo').classList.remove('errado')
  }
  const quadroDeAgora = palco.querySelector('.mostra')
  if (quadroDeAgora) quadroDeAgora.innerHTML = mostra()
  persist()
  pintar()
})
root.addEventListener('change', () => {
  naMao = null
})
root.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || !e.target.dataset.campo) return
  e.preventDefault()
  act('check')
})

// ── Meu registro ──
const ESTRELAS = [
  'Nenhuma estrela ainda.',
  'Uma estrela até agora.',
  'Duas estrelas até agora.',
  'Três estrelas.',
]
const treino = ({ treina, bncc }) => [
  { titulo: 'O que você treina', texto: treina, icone: 'aprender', cor: 'roxo' },
  {
    titulo: 'Habilidades',
    texto: new Intl.ListFormat('pt-BR').format(bncc),
    icone: 'caderno',
    cor: 'cinza',
  },
]
const doMapa = () => nivel.ordem().map((i) => ({ ...games[i], estrelas: data.stars[i] }))
const ondeEstou = (titulo, texto) => ({ titulo, texto, icone: 'mapa', cor: 'azul' })
function deOndeEstou() {
  if (id >= 0) {
    const rodada = fim ? '' : 'Rodada ' + (r + 1) + ' de 3, ' + row()[0] + '. '
    return [
      {
        linhas: [ondeEstou('Neste jogo', rodada + ESTRELAS[data.stars[id]]), ...treino(games[id])],
      },
    ]
  }
  const total = data.stars.reduce((a, b) => a + b, 0)
  return [
    { linhas: [ondeEstou('Neste mapa', total + ' de ' + games.length * 3 + ' estrelas.')] },
    {
      recolhido: 'O que cada parada treina',
      dentro: doMapa().map((jogo, i) => ({
        recolhido: `${i + 1}. ${jogo.title}: ${jogo.estrelas} de 3 estrelas`,
        dentro: [{ linhas: treino(jogo) }],
      })),
    },
  ]
}
const meuRegistro = () => ({
  titulo: 'Meu registro',
  simbolo: { icone: 'projeto', cor: 'roxo' },
  conteudo: [
    ...deOndeEstou(),
    {
      campo: {
        nome: 'decisao',
        rotulo: 'Escreva uma decisão que você mudaria',
        valor: data.nota,
        liga: { 'data-nota': 'nota' },
      },
      ate: 2000,
    },
    { texto: 'Não inclua dados pessoais. O texto fica aqui até você sair.', discreto: true },
    {
      botoes: [
        {
          nome: 'Baixar texto',
          papel: 'outro',
          icone: 'baixar',
          liga: { 'data-go': 'baixarRegistro' },
        },
      ],
    },
  ],
})
function baixarRegistro() {
  const linhas = doMapa().map(({ title, estrelas }) => title + ' · ' + estrelas + '/3')
  port.postMessage({ type: 'diario', text: [roteiro.title, ...linhas, data.nota].join('\n') })
}

// ── O que este nível diz à tela ──
const LUGARES = {
  vagas: 'sala',
  cadastro: 'sala',
  contato: 'sala',
  comunicado: 'praca',
  acesso: 'atelie',
  pausa: 'sala',
  arquivo: 'sala',
  portaria: 'praca',
  caixa: 'feira',
  formatos: 'atelie',
  troco: 'feira',
  golpe: 'sala',
  custo: 'lab',
  rede: 'lab',
  previsao: 'lab',
  automatizar: 'oficina',
  planejar: 'praca',
  publicar: 'cinema',
  profissoes: 'praca',
  aviso: 'atelie',
  sono: 'sala',
  gerador: 'lab',
  limites: 'lab',
  robo: 'oficina',
  replica: 'lab',
  triagem: 'lab',
  projeto: 'atelie',
}
Object.assign(nivel, {
  registro: true,
  diario: false,
  ordem: () => roteiro.mapa ?? games.map((_, i) => i),
  lugar: () => LUGARES[games[id].slug],
  acao() {
    const nome = tela().simular ? 'Conferir' : novas.acao()
    return {
      nome,
      icone: /^Testar/.test(nome) ? 'play' : /internet/.test(nome) ? 'wifi-off' : 'check',
    }
  },
  testando: () => row()[1],
  aoAbrir() {
    const t = tela()
    if (t.simular) s = { num: games[id].min, mexeu: false, previu: false, logs: [], ...s }
    if (t.itens && umPorVez(t)) s.sel = Math.max(0, s.sel)
    if (t.tabela?.filtros) s.ver ??= t.tabela.filtros.map(() => 0)
    naMao = null
  },
  aoErrar() {
    s.helped = true
  },
  /** As rodadas de forma fixa vão à conta com as respostas que o manifesto já tinha. */
  responder() {
    if (roteiro.games[id].telas?.[r]) return novas.responder(id, r, s)
    return [s.list.map((n) => 's' + n), String(s.num), 'c' + s.picks[0]][r]
  },
  leitura: () => [
    (tela().programa ?? []).map(([, texto]) => texto),
    tela().tabela?.linhas ?? games[id].quadro?.[r] ?? [],
  ],
  festa: () => [games[id].treina, games[id].why],
  carta: () => [
    { titulo: 'O que você treinou' },
    { texto: games[id].treina },
    { texto: games[id].why },
    {
      botoes: [
        { nome: 'Meu registro', papel: 'outro', icone: 'projeto', liga: { 'data-go': 'adult' } },
      ],
    },
  ],
  naJanela(k) {
    if (k !== 'baixarRegistro') return false
    baixarRegistro()
    return true
  },
})
janelas.adult = meuRegistro

comecar()
