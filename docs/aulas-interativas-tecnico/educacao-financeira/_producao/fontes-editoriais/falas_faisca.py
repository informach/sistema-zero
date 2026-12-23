"""Fala dirigida à criança, com uma ação por cena. Mediação fica fora do áudio."""
SCRIPTS={
'dinheiro':'''Debinha está na nossa loja de brincadeira. Ela tem cinco fichas. Aqui, cada ficha representa um real de faz de conta. O lápis custa três. Debinha entrega três fichas e recebe o lápis. Essa é uma troca usando dinheiro.

Olhe as fichas que saíram da mão dela. Agora olhe as que ficaram. Ficaram duas. As três que ela entregou não estão mais disponíveis para outra compra. Mudaram de mãos.

Você pode mostrar as duas que ficaram? Vamos acompanhar uma de cada vez. A imagem ajuda a lembrar: tinha cinco, usou três, ficou com duas.''',
'pagamentos':'''Veja esta conta desenhada. As cinco marcas mostram o dinheiro que está disponível. Debinha vai pagar duas usando o celular de brincadeira.

O pagamento saiu da conta dela. Duas marcas vão para quem recebeu. Na conta de Debinha, ficaram três. A tela ajudou a fazer o pagamento; ela não criou outras fichas.

Mostre onde estão as três marcas agora. Um pagamento muda o que continua disponível, mesmo quando não entregamos moedas com a mão. Esta é uma história desenhada; não precisamos abrir conta nem fazer um pagamento de verdade.''',
'necessidades':'''Debinha quer fazer um desenho. O lápis que ela usava quebrou. Na loja de brincadeira, aparecem um lápis e uma bola. Ela não tem fichas para escolher os dois agora.

Qual deles ajuda a fazer o desenho? O lápis. A bola pode servir para outra brincadeira, mas não faz a mesma coisa. Para escolher, Debinha olha o que precisa fazer nesta história.

Agora imagine que o desenho já ficou pronto e ela quer brincar de bola. A situação mudou. Uma escolha pode mudar quando o objetivo muda. Não basta olhar qual objeto parece mais bonito.''',
'orcamento':'''Aqui estão cinco fichas. Vamos acompanhar o que acontece com elas. Três vão para o espaço do que foi usado. As outras ficam no espaço do que ainda está disponível.

Você consegue mostrar o grupo que ficou? São duas. A mesma ficha não pode estar no usado e no disponível ao mesmo tempo. Quando a gente separa os grupos, fica mais fácil enxergar isso.

Agora pense numa nova rodada com cinco fichas, mas só duas usadas. Ficará mais ou menos do que antes? Podemos mover as fichas para conferir. As imagens ajudam a acompanhar o que saiu e o que ficou.''',
'precos':'''Veja estes dois lápis. São iguais e servem para o mesmo desenho. Num lugar, o lápis pede duas fichas. No outro, pede três. Não há outro custo nesta primeira comparação.

Vamos aproximar os grupos. Duas fichas são menos que três. Para levar um desses lápis iguais, a primeira escolha usa uma ficha a menos.

Isso não quer dizer que o menor número resolve toda compra. Se aparecer outra quantidade ou um custo de entrega, precisamos olhar de novo. Aqui, com os mesmos lápis e sem outro custo, conseguimos comparar pelas fichas desenhadas.''',
'metas':'''Debinha quer completar este caminho com seis marcas. Duas já estão preenchidas. Elas fazem parte do que ela já guardou.

Na próxima rodada, entram mais duas. Agora são quatro. Ainda há espaços vazios. Na rodada seguinte, entram outras duas. Chegamos a seis.

Mostre onde o caminho ficou completo. As novas fichas vieram de cada rodada, não apareceram porque a caixa queria crescer. Para saber o que falta, olhamos o que já existe e o alvo. Podemos acompanhar com marcas, sem precisar fazer uma conta de cabeça.''',
'poupar':'''A caixa tem duas fichas guardadas. Debinha coloca mais uma. Agora podemos ver três. De onde veio a ficha nova? Da mão de Debinha, que a colocou na caixa.

Guardar permite deixar um recurso para depois. A caixa não fabrica fichas sozinha. Se ninguém colocar nem retirar nada nesta história, a quantidade continua igual.

Você pode mostrar as duas que já estavam e a que chegou depois? Esse desenho ajuda a separar guardar de ganhar uma ficha nova. Podemos aprender com fichas de brincadeira; não é preciso ter dinheiro próprio.''',
'risco':'''Debinha vai precisar de uma ficha amanhã. Aqui há duas caixas com combinados diferentes. Uma abre hoje. A outra só abre depois de muitas rodadas.

Qual deixa Debinha usar a ficha a tempo? A que abre hoje. Um desenho bonito na tampa não faz a outra abrir antes. Precisamos comparar quando ela pode abrir e quando a ficha será necessária.

Agora mude a história: Debinha só precisa depois de todas essas rodadas. A segunda caixa já pode entrar na comparação. Ainda precisamos conhecer os outros combinados. Mudar a necessidade pode mudar o que vamos analisar.''',
'renda-fixa':'''Dedé pediu fichas emprestadas. Ele não recebeu um presente. Num empréstimo existe um combinado de devolver. Antes de entregar, Debinha quer saber o que foi combinado e quando a devolução vai acontecer.

Veja os dois acontecimentos no desenho. Primeiro, Debinha entrega. Depois, Dedé precisa cumprir o combinado. Uma data perto e uma data muito longe podem servir a necessidades diferentes.

Conhecer um combinado ajuda a entender o empréstimo. Isso não faz todos os problemas desaparecerem. Por isso, nas escolhas de verdade, um adulto precisa conferir as condições. Aqui vamos observar a história com cartões e fichas.''',
'titulos-publicos':'''Olhe a pessoa que entrega as fichas e a seta que mostra para onde elas vão. Nesta história, quem recebe o empréstimo é o governo, que cuida de serviços públicos. O desenho do prédio ajuda a localizar quem recebeu.

O governo assume um compromisso de pagamento. Isso é diferente de deixar fichas numa caixa de casa. Uma caixa não recebeu um empréstimo nem prometeu devolver.

Você pode seguir a seta e apontar quem recebeu? Hoje vamos reconhecer essa parte da história. Os nomes dos produtos e seus detalhes podem ser conhecidos depois, com o apoio de um adulto.''',
'acoes':'''Este cartão representa participar de um negócio de brincadeira. Antes, ele valia cinco fichas. Num caminho da história, passa a valer quatro. No outro, passa a valer seis.

Mostre o caminho em que o valor ficou menor. Agora mostre o caminho em que ficou maior. Uma participação pode mudar de valor. Não é o mesmo combinado de devolver um empréstimo.

Se o cartão aumentou uma vez, podemos prometer que vai aumentar de novo? Não. Os dois caminhos mostram possibilidades diferentes. Vamos observar o que aconteceu, sem transformar uma mudança numa promessa.''',
'bolsa':'''Neste desenho há um lugar organizado para pessoas negociarem. Uma quer comprar o cartão de participação. Outra quer vender. O cartão é o que está sendo negociado. O lugar ajuda a organizar esse encontro.

Mostre o cartão. Agora mostre o lugar. Eles têm funções diferentes. É como distinguir uma feira do objeto que alguém oferece nela.

Organizar a negociação não promete que o cartão sempre ficará mais valioso. Ele pode mudar de preço. Por enquanto, vamos reconhecer o que é negociado e o ambiente onde as pessoas combinam a negociação.'''}
