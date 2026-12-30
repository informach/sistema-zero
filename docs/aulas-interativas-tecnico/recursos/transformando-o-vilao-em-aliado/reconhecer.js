// Não há cronômetro, pontuação ou inferência sobre o desenvolvimento da criança.
const momentos = [
  ['Pedido', 'mochila'],
  ['A vez de falar', 'fala'],
  ['Chuva', 'chuva'],
  ['Plano', 'livro'],
]
const cenasDaRotina = [
  null,
  [
    'fala',
    '“Pai, pai! Eu aprendi a...”',
    'Ela já sabe o que quer dizer. A avó ainda está falando. Debinha espera a vez e depois conta a novidade.',
    'O que exigiu aquele instante de espera?',
    ['Segurar a vontade de interromper.', 'Escolher uma brincadeira diferente.'],
    [
      'Ela usou o freio que permite esperar. Na sala de aula, isso também ajuda a ouvir a pergunta inteira antes de responder.',
      'A mudança de plano vem depois, com a chuva. Aqui ela continuou querendo contar a mesma coisa. O esforço foi esperar a vez.',
    ],
    'Controle inibitório',
  ],
  [
    'chuva',
    'A piscina fechou',
    'A Debinha fica triste. Aos poucos se acalma com o pai por perto. Depois, a toalha vira o teto da cabana.',
    'Em que momento ela mudou de plano?',
    ['Quando a tristeza foi passando.', 'Quando decidiu brincar de cabana.'],
    [
      'Se acalmar tem a ver com a regulação emocional. Encontrar outra brincadeira foi uma mudança diferente. Ela buscou outra saída.',
      'Ela conseguiu trocar a piscina pela cabana. Na escola, essa mesma flexibilidade ajuda a tentar outro jeito de resolver uma conta. Usar a toalha como teto também foi uma ideia criativa.',
    ],
    'Flexibilidade cognitiva',
  ],
  [
    'livro',
    'Uma apresentação na sexta',
    'Seu filho vai apresentar uma entrevista em três dias. Hoje ele quer terminar os slides, mas a pessoa ainda nem aceitou conversar.',
    'O que ele precisa descobrir primeiro?',
    ['Quem vai assistir aos slides.', 'Quando a pessoa pode dar a entrevista.'],
    [
      'Conhecer o público ajuda a escolher as palavras. Mas ainda faltam as respostas. Antes de fechar os slides, ele precisa combinar a entrevista.',
      'Pra decidir quando montar os slides, ele precisa saber quando terá as respostas. Pensou no resultado e voltou até o primeiro passo.',
    ],
    'Planejamento e organização',
  ],
]
function reconhecer() {
  const i = s.aba ?? 0
  let h = faixaDeCenas(momentos, 'O que a situação exigiu?')
  if (i) {
    const [fig, titulo, cena, pergunta, opcoes, retorno, habilidade] = cenasDaRotina[i]
    h += quadro(fig, titulo, cena) + op('resposta', pergunta, opcoes)
    if (mostrar('resposta')) h += nota(habilidade, retorno[s.resposta], 'fala')
  } else {
    if (!s.pedido)
      return (
        h +
        quadro(
          'mochila',
          'Agora é com você',
          'Você tá de saída e alguém pede “Põe o livro e a garrafa de água na mochila, por favor?”',
        ) +
        '<div class="pedido-figuras">' +
        desenhos.livro +
        desenhos.garrafa +
        '</div>' +
        ajuda('Tente se lembrar dos dois itens. Um imprevisto vem aí.') +
        acao('pedido', 'Continuar', 1)
      )
    if (!mostrar('troca'))
      return (
        h +
        quadro(
          'livro',
          'O livro não cabe!',
          'A mochila pequena já está cheia. A outra está vazia e cabe tudo nela.',
        ) +
        escolha(
          'troca',
          'Onde você guarda o livro?',
          ['Na mochila maior.', 'Vou abrir espaço na pequena.'],
          ['mochila', 'livro'],
        ) +
        btn('pedido', 0, 'Ler o pedido de novo', false)
      )
    h +=
      quadro(
        'mochila',
        s.troca ? 'Você ajeitou tudo.' : 'Você trocou de mochila.',
        'O livro já está guardado. Falta uma coisa.',
      ) +
      escolha(
        'resposta',
        'O que mais pediram pra levar?',
        ['Os chinelos', 'A garrafa de água', 'O celular', 'Não lembro'],
        ['chinelos', 'garrafa', 'telefone', 'busca'],
      )
    if (mostrar('resposta'))
      h += nota(
        'Memória de trabalho',
        (s.resposta === 1
          ? 'Você lembrou da garrafa enquanto resolvia o problema do livro. '
          : 'Era a garrafa de água. Quando aparece um imprevisto, é fácil esquecer uma parte do pedido. ') +
          'Assim como no caso dos chinelos, era preciso guardar uma parte do pedido enquanto cuidava da outra. Uma tentativa não mede a memória de ninguém.',
        'fala',
      )
    else h += btn('pedido', 0, 'Ler o pedido de novo', false)
  }
  if (mostrar('resposta')) {
    if (i < 3) h += acao('irCena', 'Próxima cena · ' + momentos[i + 1][0], i + 1)
    else
      h += nota(
        'Agora pense no seu filho',
        'Lembre de uma tarefa que ele já faz. Qual parte exige lembrar, esperar, mudar de ideia ou planejar? Na próxima parte, volte à cabana da Debinha.',
      )
  }
  return h
}
function restaurarRotina(ler) {
  ler('aba', momentos.length)
  if (!s.aba) {
    ler('pedido', 2)
    if (!s.pedido) return
    ler('troca', 2)
    if (!mostrar('troca')) return
  }
  ler('resposta', s.aba ? 2 : 4)
}
