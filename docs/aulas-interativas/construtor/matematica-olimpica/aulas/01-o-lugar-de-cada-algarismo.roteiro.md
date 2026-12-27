# Aula 1 · O lugar de cada algarismo

**Objetivo observável:** Dizer quanto vale cada algarismo pela casa em que ele está e formar o maior número com três e com quatro cartões, explicando por que o maior vai para a casa da esquerda.

**Pré-requisitos e apoio:** Ler números até mil. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-01.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O zero guarda o lugar

**Clipe:** `video-1-ideia`

**Na tela:** No "Oi, eu sou a Helena, e este é o curso Construindo soluções matemáticas: aqui a gente resolve problemas como quem monta um brinquedo de encaixe, peça por peça.", fundo claro do curso; Helena de frente, com o título “Construindo soluções matemáticas” ao lado dela; embaixo do título, peças de encaixe se juntam uma a uma. No "Posso construir junto com vocês, peça por peça?", o Zappy entra voando, aceso, e pousa em cima das peças de encaixe, ao lado do título. No "Pode, Zappy!", três desenhos aparecem um de cada vez, quando nomeados: um telão de estádio com um número de cinco algarismos; um mapinha de ruas com dois caminhos coloridos; um balão de fala com um visto. No "Primeiro a gente assiste, e depois é você quem brinca no Faça você.", os três desenhos ficam pequenos em fila; ao lado, um vídeo e, depois dele, a tela do Faça você. No "Vamos começar?", a abertura sai da tela; entra a quadra da escola. No "Na gincana da escola, cada tarefa vale fichas: a azul vale cem pontos, a verde vale dez e a amarela vale um.", quadra da escola; Dedé de uniforme segura um pote de fichas. À direita, uma ficha azul, uma verde e uma amarela, grandes, com 100, 10 e 1 embaixo, aparecendo quando nomeadas. Helena à esquerda. No "A equipe do Dedé ganhou quatro fichas azuis, nenhuma verde e seis amarelas.", as fichas caem na mesa em três montes: quatro azuis, um lugar vazio no meio e seis amarelas. No "O placar da quadra tem três casas: centenas, dezenas e unidades. Que número o Dedé escreve no placar?", pausa de 3 s: o placar eletrônico com três casas vazias e os nomes centena, dezena e unidade embaixo; os montes parados na mesa. No "Quatro fichas azuis são quatrocentos pontos, por isso o quatro vai na casa das centenas.", o 4 sai do monte azul e acende na casa da esquerda; o 6 sai do monte amarelo e acende na casa da direita; a casa do meio continua vazia. No "E a casa do meio, que não tem nenhuma ficha verde?", pausa de 3 s: a casa do meio pulsa, vazia. No "Ela recebe um zero.", um 0 grande entra na casa do meio; o placar mostra 406. No "Sem o zero, o placar mostraria quarenta e seis, um número bem menor, porque o quatro passaria a contar dezenas.", lado a lado, na mesma escala: 406 sobre quatro fichas azuis e seis amarelas; 46 sobre quatro fichas verdes e seis amarelas. No "O zero é como uma poltrona vazia na fila do cinema: ninguém está sentado nela, mas, se você tirar a poltrona, quem estava depois dela muda de lugar.", desenho de 2 a 3 s no mesmo traço: uma fila de três poltronas de cinema com um balde de pipoca nas duas das pontas e a do meio vazia; a vazia some e a da direita escorrega para o lado. No "Mostre com a mão quantas fichas verdes a equipe ganhou.", pausa de 3 s: volta ao placar com 406; a casa das dezenas pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi, eu sou a Helena, e este é o curso Construindo soluções matemáticas: aqui a gente resolve problemas como quem monta um brinquedo de encaixe, peça por peça. [curious] Posso construir junto com vocês, peça por peça? [pleased, lively voice] Pode, Zappy! A gente vai fazer contas com números enormes, contar caminhos sem esquecer nenhum e explicar por que uma resposta está certa. [engaging, energetic, conversational voice] Primeiro a gente assiste, e depois é você quem brinca no Faça você. [curious] Vamos começar? [upbeat, welcoming voice] Na gincana da escola, cada tarefa vale fichas: a azul vale cem pontos, a verde vale dez e a amarela vale um. [engaging, energetic, conversational voice] A equipe do Dedé ganhou quatro fichas azuis, nenhuma verde e seis amarelas. [curious] O placar da quadra tem três casas: centenas, dezenas e unidades. Que número o Dedé escreve no placar? [short pause] [confident, clear, unhurried voice] Quatro fichas azuis são quatrocentos pontos, por isso o quatro vai na casa das centenas. Seis amarelas são seis pontos, e o seis vai na casa das unidades. [curious] E a casa do meio, que não tem nenhuma ficha verde? [short pause] [pleased, lively voice] Ela recebe um zero. O zero diz que não tem dezena nenhuma e guarda o lugar, para o quatro continuar valendo quatrocentos: quatrocentos e seis. [engaging, energetic, conversational voice] Sem o zero, o placar mostraria quarenta e seis, um número bem menor, porque o quatro passaria a contar dezenas. O zero é como uma poltrona vazia na fila do cinema: ninguém está sentado nela, mas, se você tirar a poltrona, quem estava depois dela muda de lugar. [upbeat, encouraging voice] Mostre com a mão quantas fichas verdes a equipe ganhou. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · O cartão maior na casa que vale mais

**Clipe:** `video-1-ideia-1`

**Na tela:** No "O Dedé e a Debinha jogam cartas, e ganha quem montar o maior número.", Dedé e Debinha sentados à mesa, um de cada lado; entre eles, três cartas grandes viradas para cima: 2, 7 e 5. Helena à esquerda. No "O Dedé testou todas as ordens e fez uma lista com seis números.", uma lista cresce linha a linha numa folha ao lado do Dedé: 257, 275, 527, 572, 725 e 752. No "A Debinha nem fez lista: pôs o sete na primeira casa, o cinco na segunda e o dois na última.", lado a lado: a lista do Dedé, com 752 no fim, e três casas tracejadas da Debinha recebendo 7, 5 e 2, uma de cada vez. No "Os dois chegaram ao mesmo número. Por que a Debinha pôde ter certeza sem testar tudo?", pausa de 3 s: nada se mexe. No "Porque a casa da esquerda é a das centenas, e uma centena vale mais do que tudo o que cabe nas outras duas casas.", a casa das centenas ganha contorno; embaixo do 7 aparecem sete placas de cem, e embaixo do 5 e do 2, barras e cubinhos que ocupam bem menos espaço. No "E com quatro cartas?", uma quarta casa se desenha à esquerda das três, com o nome milhar; uma seta passa pelas casas da esquerda para a direita. No "Então o maior cartão vai para a casa que vale mais, e o zero guarda o lugar de uma casa vazia.", volta à mesa: Debinha comemora e Dedé olha a lista comprida com cara de surpresa. No "Agora é a sua vez.", fusão para o palco do jogo da aula 1; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Maior na centena”, “Depois a dezena”, “Ler o número”. No "Qual é o maior número que dá para formar com zero, três e quatro?", pausa de 3 s: visual do jogo: três casas vazias e os cartões 3, 0 e 4 fora delas, aparecendo quando nomeados; nenhum cartão entra nas casas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé e a Debinha jogam cartas, e ganha quem montar o maior número. Nesta rodada saíram dois, sete e cinco. [engaging, energetic, conversational voice] O Dedé testou todas as ordens e fez uma lista com seis números. A Debinha nem fez lista: pôs o sete na primeira casa, o cinco na segunda e o dois na última. Setecentos e cinquenta e dois. [curious] Os dois chegaram ao mesmo número. Por que a Debinha pôde ter certeza sem testar tudo? [short pause] [engaging, energetic, conversational voice] Porque a casa da esquerda é a das centenas, e uma centena vale mais do que tudo o que cabe nas outras duas casas. E com quatro cartas? Aparece mais uma casa à esquerda, a do milhar, que vale mil. O jeito é o mesmo: comece sempre pela casa que vale mais. [pleased, lively voice] Então o maior cartão vai para a casa que vale mais, e o zero guarda o lugar de uma casa vazia. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: o maior na centena, depois a dezena e, por fim, ler o número. [curious] Qual é o maior número que dá para formar com zero, três e quatro? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles. Todos seguem o plano que o vídeo 2 apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo 3 (“Olho no engano”) mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Monte o maior número com estes cartões. Comece pela centena. Rever: “No vídeo: o maior cartão vai para a casa que vale mais, e o zero guarda o lugar de uma casa vazia.”
2. **Agora outro caso:** Agora são quatro cartões. Monte o maior número com 0, 2, 5 e 8. Rever: “No vídeo: comece sempre pela casa que vale mais.”

**Verificação da apostila:** Qual é o maior número de quatro algarismos que dá para formar com 1, 0, 9 e 6, usando cada um uma vez? Referência para quem acompanha: O 9 vai para o milhar, o 6 para a centena, o 1 para a dezena e o 0 para a unidade: 9.610.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: somar os algarismos

**Clipe:** `video-1-conferir`

**Na tela:** No "No videogame, a Debinha fez cento e noventa e nove pontos, e o Dedé fez quatrocentos e cinco.", sala com o sofá e a televisão; Debinha e Dedé de controle na mão; na tela, dois placares: 199 e 405. Helena à esquerda. No "A Debinha somou os algarismos de cada número: um mais nove mais nove dá dezenove, e quatro mais zero mais cinco dá nove.", dois balões de pensamento sobre a Debinha: 1 + 9 + 9 = 19 e 4 + 0 + 5 = 9. No "Dezenove é mais que nove, então eu ganhei!", Debinha fala e levanta os braços, com os dois balões ainda sobre ela; nada mais se mexe. No "A Debinha ganhou mesmo?", pausa de 3 s: nada se mexe. No "Não ganhou.", os dois números um embaixo do outro, casas alinhadas; o 4 e o 1 ganham contorno, com quatro placas de cem embaixo do 4 e uma placa embaixo do 1. No "Por isso, quando os dois números têm três casas, comece pela da esquerda: quem tem mais centenas já é o maior, e as outras casas nem precisam entrar na conta.", uma seta compara as centenas, 4 e 1; as dezenas e as unidades ficam apagadas. No "Então quem ganhou foi o Dedé.", os balões da Debinha somem; ela sorri e cumprimenta o Dedé. No "Explique em voz alta, como se fosse para a Debinha, por que quatrocentos e cinco é maior, mesmo com a soma dos algarismos menor.", pausa de 3 s: a cena parada nos dois placares.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No videogame, a Debinha fez cento e noventa e nove pontos, e o Dedé fez quatrocentos e cinco. [thoughtful] A Debinha somou os algarismos de cada número: um mais nove mais nove dá dezenove, e quatro mais zero mais cinco dá nove. [interested, animated voice] Dezenove é mais que nove, então eu ganhei! [curious] A Debinha ganhou mesmo? [short pause] [reassuring, encouraging voice] Não ganhou. Somar os algarismos esquece que cada um vale pela casa em que está. O quatro de quatrocentos e cinco vale quatrocentos, e o um de cento e noventa e nove vale só cem. [engaging, energetic, conversational voice] Por isso, quando os dois números têm três casas, comece pela da esquerda: quem tem mais centenas já é o maior, e as outras casas nem precisam entrar na conta. [pleased, lively voice] Então quem ganhou foi o Dedé. [upbeat, encouraging voice] Explique em voz alta, como se fosse para a Debinha, por que quatrocentos e cinco é maior, mesmo com a soma dos algarismos menor. [short pause] Quando terminar, clique em Concluir aula.
```
