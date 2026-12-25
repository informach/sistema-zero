/**
 * O primeiro recado de cada resposta errada: de onde veio aquele número ou aquela escolha, com o
 * que está na tela. A explicação e o próximo passo ficam na dica. Só o servidor importa daqui.
 * Uma linha por rodada, uma frase por alternativa; `null` nas alternativas certas.
 */
type Falas = readonly (string | null)[]
const ENGANOS: readonly (readonly [Falas, Falas, Falas])[] = [
  [
    ['A maçã custa três e o suco custa quatro. Junte os dois e compare com cinco.', null],
    [
      'Duas é o preço do pão. A pergunta é o que ficou na carteira.',
      null,
      'Seis é o que tinha antes do pão. Duas fichas já saíram.',
    ],
    [
      'Duas é o que ficou para a volta. A pergunta é quanto custou o lanche.',
      'Três é só o preço do suco. Junte também a maçã.',
      'Quatro é o preço do bolo. Olhe o que está na sua cesta.',
      null,
      'Sete é tudo o que você tinha. Duas ficaram guardadas.',
    ],
  ],
  [
    [
      'Duas é o que você separou para a volta. Conte as que ficaram livres.',
      null,
      'Cinco é o que tinha antes. Duas já foram para a volta.',
    ],
    [
      'Quatro é o que fica depois da volta. A maçã também levou uma.',
      'Duas é o que foi para a volta. Conte as que ficaram livres.',
      null,
    ],
    [
      'Tem mais de uma ficha livre. Conte de novo.',
      null,
      'Três é o que foi para a volta. Conte as que ficaram livres.',
      'Quatro é o que fica depois da volta. O pão também levou duas.',
      'Cinco é o que você separou. Conte as que ficaram livres.',
    ],
  ],
  [
    ['O cartão passou, e nenhuma ficha entrou na conta. Olhe de novo.', null],
    [
      'Duas foram para a loja. Conte as que ficaram na conta.',
      null,
      'Cinco é o que tinha antes de pagar o suco.',
    ],
    [
      'O bolo não passou. Então ainda falta alguma coisa.',
      null,
      'Duas é o preço do suco. A pergunta é quanto falta para o bolo.',
      'Três é demais. Conte as fichas da conta e compare com cinco.',
      'Quatro é o que ficou na conta. A pergunta é quanto falta para o bolo.',
    ],
  ],
  [
    [null, 'Olhe as duas pistas de novo. Debinha já tem capa e já guardou fichas.'],
    [null, null, 'O caderno é para a aula. A pergunta é qual brinquedo pode esperar.'],
    [
      'A bola é para brincar. Ela não protege da chuva.',
      'A pipa é para brincar. Na chuva, ela molha.',
      null,
      'O bolo é para comer. Ele não protege da chuva.',
      'O carrinho é para brincar. Ele não protege da chuva.',
    ],
  ],
  [
    ['A etiqueta de A é menor, mas falta juntar a entrega.', null],
    [
      'Quatro é só a etiqueta de A. Junte também a entrega.',
      null,
      'Em B a entrega custa zero. Não junte mais nada.',
    ],
    [
      'A custa cinco. Confira também a conta de B.',
      'B custa cinco. Confira também a conta de A.',
      'Você olhou só as etiquetas. Junte também a entrega.',
      null,
      'Os preços estão nas barracas. Junte a etiqueta e a entrega.',
    ],
  ],
  [
    ['O pacote de A traz duas maçãs e ainda tem a entrega. Compare os dois totais.', null],
    ['Em A, a conta deu catorze. Compare com a conta de B.', null],
    [
      'Oito é um pacote só, com a entrega. São quatro maçãs.',
      'Dez não é a conta de nenhuma barraca. Olhe os dois totais.',
      'Doze é o preço dos dois pacotes de A. Junte também a entrega.',
      null,
      'Dezesseis é a conta de B. Veja se a outra custa menos.',
    ],
  ],
  [
    [null, 'Já havia quatro fichas e você guardou mais duas. Olhe se ficou espaço vazio.'],
    [
      'De uma vez entram só duas fichas. Faltavam quatro.',
      null,
      'Quatro é o número de fichas que entraram. Elas foram de duas em duas.',
    ],
    [
      'De uma vez entram só duas fichas. Faltavam seis.',
      'Em duas vezes entram quatro fichas. Faltavam seis.',
      null,
      'Assim você contou também as duas que já estavam no cofrinho.',
      'Cinco é demais. Conte as fichas novas de duas em duas.',
    ],
  ],
  [
    [
      null,
      'Quatro é o que tinha antes. Duas foram para o cofrinho.',
      'Ainda tem ficha na carteira. Conte de novo.',
    ],
    [
      'Ninguém tirou ficha da caixa. Conte de novo.',
      null,
      'Ninguém pôs ficha na caixa. Conte de novo.',
    ],
    [
      'Duas é o que Debinha trouxe. Já havia fichas na caixa.',
      'Três é pouco. Já havia quatro na caixa.',
      'Quatro é o que já havia. Debinha trouxe mais duas.',
      'Debinha trouxe duas fichas, e não uma só. Conte de novo.',
      null,
    ],
  ],
  [
    ['A bola custa duas. Conte as fichas livres, sem abrir o cofrinho.', null],
    [null, 'Desta vez havia oito fichas. Conte quantas ficaram livres.'],
    [
      'Um cabe, mas ainda dá para pagar um preço maior.',
      'Dois cabe, mas ainda dá para pagar um preço maior.',
      null,
      'Quatro não cabe. Conte as fichas livres.',
      'Cinco só cabe se abrir o cofrinho. Conte só as fichas livres.',
    ],
  ],
  [
    [null, 'A caixa B tem sete fichas, e a A tem cinco. O problema é outro.'],
    [
      'A caixa A abre a tempo. Veja também o dia da caixa B.',
      'A caixa B abre a tempo. Veja também o dia da caixa A.',
      null,
    ],
    [
      'A caixa A dá cinco fichas. Compare com a caixa B.',
      null,
      'Uma caixa tem cinco fichas e a outra tem sete.',
      'As caixas já estão abertas no dia da festa. Olhe de novo os dois dias.',
      'O número de fichas está escrito em cada caixa.',
    ],
  ],
  [
    ['No lugar das fichas aparece um ponto de interrogação nas duas caixas.', null],
    [
      null,
      'A caixa B abre daqui a três dias. Precisamos das fichas em dois.',
      'Uma das caixas só abre depois do dia da bandeira. Veja os dois dias.',
    ],
    [
      'Uma das caixas já está aberta. Conte as fichas dela.',
      'Duas é a diferença entre as caixas. A pergunta é quantas dá para usar.',
      null,
      'Seis é da caixa B. Nesse dia ela ainda está fechada.',
      'Dez junta as duas caixas. Nesse dia, uma ainda está fechada.',
    ],
  ],
  [
    [null, 'Os dois começam com quatro fichas. Isso é igual.'],
    [
      null,
      'B devolve daqui a quatro dias. As fichas fazem falta em três.',
      'Um dos papéis devolve depois da bandeira. Veja os dois dias.',
    ],
    [
      'O papel A devolve cinco fichas. Compare com o papel B.',
      null,
      'Um papel devolve cinco fichas e o outro devolve seis.',
      'Olhe os dois dias de novo. Eles passam do dia da bandeira?',
      'O dia está escrito em cada papel.',
    ],
  ],
  [
    ['No cofrinho, a ficha fica com você. Aqui ela foi para o governo.', null],
    [
      'O governo foi antes. Desta vez a ficha foi para outro lugar.',
      null,
      'Debinha emprestou. Quem devolve é quem recebeu a ficha.',
    ],
    [
      'Debinha emprestou. Ela vai receber de volta.',
      'A loja não entrou neste combinado.',
      'O banco foi antes. Veja para onde a ficha foi agora.',
      null,
      'Foi um empréstimo. Quem recebeu a ficha precisa devolver.',
    ],
  ],
  [
    ['Num dos caminhos a ação terminou em quatro.', null],
    [null, 'Um dos caminhos mostra quatro fichas. Olhe de novo o que pode vir depois.'],
    [
      null,
      'Quatro não é nenhuma das fileiras. Conte de novo, uma ficha de cada vez.',
      'Cinco não é nenhuma das fileiras. Conte de novo, uma ficha de cada vez.',
      'Seis é o preço do começo. Olhe onde os caminhos terminam.',
      'Sete é a fileira maior. A pergunta é da menor.',
    ],
  ],
  [
    [null, 'A ação foi vendida por cinco. Olhe a etiqueta nova.'],
    ['A bolsa é o lugar da troca. Ela não tem etiqueta de preço.', null],
    [
      'Ela pagou cinco e venderia por três. Não é a mesma coisa.',
      'De cinco para três é mais de uma ficha.',
      null,
      'Três é o que ela receberia. A pergunta é quantas fichas perderia.',
      'Cinco é o que ela pagou. Ela ainda receberia três.',
    ],
  ],
  [
    ['Num caminho ela foi para seis. No outro, terminou em quatro.', null],
    ['Sete foi um dos caminhos. O outro terminou em três.', null],
    [
      'Duas é um caminho da ação. A pergunta é do empréstimo.',
      'Três não aparece em nenhum papel. Olhe o papel do empréstimo.',
      'Quatro é o que Debinha emprestou. Veja quanto combinaram devolver.',
      null,
      'Seis é um caminho da ação. A pergunta é do empréstimo.',
    ],
  ],
  [
    [
      'Quatro é pouco. Junte os dois preços da cesta.',
      null,
      'Seis é tudo o que você tinha. Uma ficha ficou para a volta.',
    ],
    [
      null,
      'Três é o que você separou para a volta. Conte as que ficaram livres.',
      'Cinco é o que fica depois da volta. Três também foram para amanhã.',
    ],
    [
      'Duas é o que foi para a volta. A pergunta é quanto fica para a festa.',
      'Conte de novo as fichas que não foram para a volta.',
      null,
      'Seis é tudo o que tem na caixa A. Duas vão para a volta.',
      'Oito é da caixa B. Ela só abre depois da festa.',
    ],
  ],
]

export function enganoDaDecisao(
  { game, round }: Readonly<{ game: number; round: number }>,
  answer: number,
): string | null {
  return ENGANOS[game - 1]?.[round - 1]?.[answer] ?? null
}
