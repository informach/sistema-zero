// Atividade própria da aula 5, inspirada na ideia de completar um quadro.
// Não instala a extensão nem abre um projeto no Estúdio.
const pecasDeCasa = [
  [
    'Estrelas',
    '<path d="M24 3 31 16 46 19 35 30 37 45 24 38 11 45 13 30 2 19 17 16Z" fill="#ffcd46"/><path d="M10 22 20 20 24 12" stroke="#fff7c7" fill="none"/>',
  ],
  [
    'Bolas',
    '<circle cx="24" cy="24" r="21" fill="#fcfaff"/><path d="m24 14 10 7-4 12H18l-4-12ZM8 11l8-7 5 3-10 8ZM37 15 27 7l5-3 8 7ZM5 29l7 1 2 11-7-5ZM43 29l-7 1-2 11 7-5ZM19 44l5-5 5 5Z" fill="#3861ab" stroke-width="1.5"/><path d="M24 14V6M15 21l-5-7M33 21l5-7M18 33l-7-2M30 33l7-2M24 39v-6" stroke-width="1.6"/>',
  ],
  [
    'Maçãs',
    '<path d="M24 14C9 4-1 23 11 40Q15 46 24 43Q33 46 37 40C49 23 39 4 24 14Z" fill="#ff7566"/><path d="M24 15 23 4M24 11Q25 0 39 4Q34 12 24 11Z" fill="#65d6a0"/><path d="M12 25Q11 19 17 18" stroke="#fff7dc" fill="none"/>',
  ],
]
function pecaDaCasa(i) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="#122f5c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
    pecasDeCasa[i][1] +
    '</svg>'
  )
}
const metasDoJogo = [5, 10, 20]
function partida() {
  const total = metasDoJogo[s.metaCasa ?? 1]
  const rodada = s.vezCasa ?? 0
  const inicial = 1 + (((s.inicioCasa ?? 6) + rodada * Math.floor(total / 3)) % (total - 1))
  const faltam = total - inicial
  const ordem = (inicial + rodada) % 3
  const base = Math.min(total - 3, Math.max(1, faltam - ordem))
  const escolhas = [base, base + 1, base + 2]
  if ((inicial + 2 * rodada) % 2) escolhas.reverse()
  return { total, rodada, inicial, faltam, escolhas }
}
function painelDaFamilia() {
  const { total, rodada, inicial, faltam, escolhas } = partida()
  const tema = s.figuraCasa ?? 0,
    figura = pecaDaCasa(tema),
    nome = pecasDeCasa[tema][0].toLowerCase()
  const jogando = s.jogando === 1,
    tentativa = escolhas[s.tenteCasa]
  const acerto = tentativa === faltam
  const usadas = tentativa ?? 0
  let quadroJogo = '<div class="dez-campos" aria-hidden="true">'
  for (let i = 0; i < total; i++)
    quadroJogo +=
      '<span class="' +
      (i < inicial ? 'pronta' : i < inicial + usadas ? 'nova' : 'vaga') +
      '">' +
      (i < inicial + usadas ? figura : '') +
      '</span>'
  quadroJogo += '</div>'
  if (usadas > faltam)
    quadroJogo +=
      '<div class="sobra" aria-hidden="true">' + figura.repeat(usadas - faltam) + '</div>'
  const coberto = s.apoioCasa === 1 && !s.verQuadro && !mostrar('tenteCasa')
  const conta = '<div class="conta-casa">' + inicial + ' + <span>?</span> = ' + total + '</div>'
  const painel =
    '<div class="jogo-quadro"><h3 id="painel" tabindex="-1">' +
    (jogando ? 'Rodada ' + (rodada + 1) + ' de 3' : 'Seu jogo · Complete ' + total) +
    '</h3><p>Já temos <b>' +
    inicial +
    '</b> de <b>' +
    total +
    '</b> ' +
    nome +
    '.</p>' +
    (coberto ? conta : quadroJogo) +
    '</div>'
  if (!jogando)
    return (
      '<section class="oficina">' +
      painel +
      '<p>Monte três rodadas pra sua família. O jogo muda a quantidade a cada vez.</p>' +
      escolha(
        'figuraCasa',
        'Com o que vocês vão jogar?',
        pecasDeCasa.map((p, i) => pecaDaCasa(i) + '<span>' + p[0] + '</span>'),
        [],
        'temas-casa',
      ) +
      escolha(
        'metaCasa',
        'Qual é o total de cada rodada?',
        metasDoJogo.map(String),
        [],
        'temas-casa',
      ) +
      escolha(
        'apoioCasa',
        'Como quer começar?',
        ['Contar os espaços', 'Tentar de cabeça'],
        ['caixa', 'busca'],
      ) +
      ajuda(
        s.apoioCasa === 1
          ? 'A criança pode pedir a pista a qualquer hora. O quadro aparece depois da tentativa.'
          : 'O quadro fica à vista. Cada espaço vazio representa uma peça que falta.',
      ) +
      acao('jogando', 'Jogar agora', 1) +
      ajuda('Deixe seu filho decidir como contar. Se precisar, façam a primeira juntos.') +
      btn('especial', 0, 'Voltar às cenas', false) +
      '</section>'
    )
  let corpo = painel
  if (!acerto)
    corpo += escolha(
      'tenteCasa',
      'Quantas faltam pra completar ' + total + '?',
      escolhas.map(String),
      [],
      'temas-casa',
    )
  if (coberto) corpo += btn('verQuadro', 1, 'Quero ver o quadro', false)
  if (mostrar('tenteCasa')) {
    const diferenca = Math.abs(faltam - usadas)
    const dica =
      usadas > faltam
        ? diferenca === 1
          ? 'Sobrou uma peça!'
          : 'Sobraram ' + diferenca + ' peças!'
        : diferenca === 1
          ? 'Ficou um espaço vazio.'
          : 'Ficaram ' + diferenca + ' espaços vazios.'
    corpo +=
      '<div id="devolutiva" tabindex="-1">' +
      (acerto
        ? nota(
            'Completou! ' + inicial + ' + ' + faltam + ' = ' + total,
            rodada === 2
              ? 'Três quadros completos! Se quiser, mostre como você descobriu.'
              : 'Confira as peças que entraram agora. O que mudou?',
          )
        : nota(
            dica,
            'Você juntou ' +
              inicial +
              ' e ' +
              usadas +
              '. Deu ' +
              (inicial + usadas) +
              '. Pra chegar a ' +
              total +
              ', tente um número ' +
              (usadas > faltam ? 'menor' : 'maior') +
              '.',
            'fala',
          )) +
      '</div>'
  }
  if (acerto)
    corpo +=
      rodada < 2 ? acao('vezCasa', 'Próxima rodada', rodada + 1) : acao('novaCasa', 'Jogar de novo')
  return (
    '<section class="oficina">' +
    corpo +
    '<div class="botoes">' +
    btn('jogando', 0, 'Mudar o jogo', false) +
    btn('especial', 0, 'Voltar às cenas', false) +
    '</div></section>'
  )
}
function agirNoPainel(k, i) {
  if (k === 'especial' || k === 'jogando' || k === 'novaCasa' || k === 'metaCasa') {
    s.metaCasa = k === 'metaCasa' ? i : (s.metaCasa ?? 1)
    s.figuraCasa = s.figuraCasa ?? 0
    s.apoioCasa = s.apoioCasa ?? 0
    const total = metasDoJogo[s.metaCasa]
    if (k === 'novaCasa')
      s.inicioCasa =
        ((s.inicioCasa ?? 6) + 1 + Math.floor(Math.random() * (total - 2))) % (total - 1)
    else if (!mostrar('inicioCasa') || k === 'metaCasa')
      s.inicioCasa = total === 10 ? 6 : Math.floor(total / 2)
    if (k === 'novaCasa' || k === 'jogando' || k === 'metaCasa') {
      s.vezCasa = 0
      delete s.tenteCasa
      delete s.verQuadro
    }
  }
  if (k === 'vezCasa') {
    delete s.tenteCasa
    delete s.verQuadro
  }
  if (k !== 'novaCasa') s[k] = i
  return k === 'tenteCasa'
}
function restaurarPainel(ler) {
  ler('apoioCasa', 2)
  ler('figuraCasa', 3)
  ler('metaCasa', 3)
  ler('inicioCasa', partida().total - 1)
  ler('jogando', 2)
  if (s.jogando === 1) {
    ler('vezCasa', 3)
    ler('tenteCasa', 3)
    ler('verQuadro', 2)
  }
}
