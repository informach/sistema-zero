# Aula 39 · Como saber que não existe escolha melhor

**Objetivo observável:** Listar todos os retângulos que dá para montar com uma quantidade de quadradinhos, medir o perímetro de cada um, saber quando a lista acabou e justificar qual é o menor.

**Pré-requisitos e apoio:** Calcular a área e o perímetro (aulas 37 e 38). Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-39.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Olhar todas as escolhas

**Clipe:** `video-39-ideia`

**Na tela:** No "O Dedé vai pôr no mural dezoito fotos quadradas, formando um retângulo, e depois passar uma fita em volta.", sala de aula; Dedé de uniforme diante do mural de cortiça, com dezoito fotos quadradas soltas na mesa e um rolo de fita colorida. Helena à esquerda. No "Que formato gasta menos fita?", pausa de 3 s: nada se mexe. No "Eu ponho todas numa fila comprida e pronto!", o Zappy aparece ao lado do mural, longe das fotos, e fala. No "Dá para fazer assim, Zappy.", uma tabela vazia aparece ao lado, com as colunas linhas, em cada linha e perímetro. No "Uma linha de dezoito.", as fotos se arrumam em cada formato, um de cada vez, e cada formato que fecha entra na tabela; com 4 e com 5 linhas sobram fotos penduradas e o formato fica tracejado. No "Agora o perímetro de cada um.", a fita percorre a borda de cada retângulo, um de cada vez, e a coluna do perímetro se enche: 38, 22 e 18. No "A de três linhas ganha.", o 18 da coluna do perímetro ganha contorno; as outras linhas da tabela ficam mais claras. No "É como procurar uma chave perdida: você só diz que ela não está em casa depois de olhar em todos os cômodos.", desenho de 2 a 3 s: a planta de uma casa com quatro cômodos; cada cômodo ganha um visto, um de cada vez. No "Mostre com as mãos, junto com o Dedé, a forma que gastou menos fita: a mais parecida com um quadrado.", pausa de 3 s: volta ao mural, com as fotos em três linhas de seis e a fita em volta.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vai pôr no mural dezoito fotos quadradas, formando um retângulo, e depois passar uma fita em volta. [curious] Que formato gasta menos fita? [short pause] [interested, animated voice] Eu ponho todas numa fila comprida e pronto! [engaging, energetic, conversational voice] Dá para fazer assim, Zappy. Mas, para ter certeza, a gente lista todos os retângulos, mudando o número de linhas, um de cada vez. [confident, clear, unhurried voice] Uma linha de dezoito. Duas linhas de nove. Três linhas de seis. Com quatro e com cinco linhas, sobra foto. Agora o perímetro de cada um. A fila comprida gasta trinta e oito lados de foto. A de duas linhas já gasta bem menos. E a de três linhas, só dezoito. [pleased, lively voice] A de três linhas ganha. E só dá para dizer que é o menor depois de olhar todas as escolhas. [engaging, energetic, conversational voice] É como procurar uma chave perdida: você só diz que ela não está em casa depois de olhar em todos os cômodos. [upbeat, encouraging voice] Mostre com as mãos, junto com o Dedé, a forma que gastou menos fita: a mais parecida com um quadrado. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Quando a lista termina

**Clipe:** `video-39-ideia-1`

**Na tela:** No "A Debinha quer arrumar quinze vasinhos em fileiras iguais, formando um retângulo.", varanda; Debinha de jardineira com o regador e quinze vasinhos no chão; Dedé ao lado. Helena à esquerda. No "O Dedé foi arrumando do jeito que vinha na cabeça: cinco fileiras de três e, depois, uma fileira só de quinze.", Dedé arruma os vasinhos em dois formatos, um depois do outro, sem ordem. No "Como ele descobre se faltou algum formato?", pausa de 3 s: nada se mexe. No "Fazendo uma lista em ordem, como a Debinha.", uma tabela cresce linha a linha: 1, 2, 3, 4 e 5 fileiras; as de 2 e de 4 ficam riscadas, com vasinhos sobrando. No "Mas cinco fileiras de três formam o mesmo retângulo que três fileiras de cinco, só que virado.", o retângulo de 5 por 3 gira e cai em cima do de 3 por 5: os dois são o mesmo. No "É assim que ela sabe quando parar: a lista acabou quando os retângulos começam a se repetir virados.", a tabela da Debinha fecha com um visto: 1 por 15 e 3 por 5; os dois comemoram. No "Agora é a sua vez, com quadradinhos.", fusão para o palco do jogo da aula 39; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Listar todos”, “Medir o perímetro”, “Escolher o menor”. No "São doze quadradinhos, e o retângulo de uma linha de doze já está na lista.", visual do jogo: doze quadradinhos numa linha só e a lista com um retângulo, 1 por 12. No "Quais retângulos faltam, e qual deles tem o menor perímetro?", pausa de 3 s: nenhum retângulo novo entra na lista.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha quer arrumar quinze vasinhos em fileiras iguais, formando um retângulo. [engaging, energetic, conversational voice] O Dedé foi arrumando do jeito que vinha na cabeça: cinco fileiras de três e, depois, uma fileira só de quinze. [curious] Como ele descobre se faltou algum formato? [short pause] [engaging, energetic, conversational voice] Fazendo uma lista em ordem, como a Debinha. Uma fileira de quinze, dá. Duas, sobra vasinho. Três fileiras de cinco, dá. Quatro, sobra. Cinco fileiras de três, dá. [confident, clear, unhurried voice] Mas cinco fileiras de três formam o mesmo retângulo que três fileiras de cinco, só que virado. [pleased, lively voice] É assim que ela sabe quando parar: a lista acabou quando os retângulos começam a se repetir virados. [upbeat, encouraging voice] Agora é a sua vez, com quadradinhos. O plano tem três passos: listar todos, medir o perímetro e escolher o menor. [engaging, energetic, conversational voice] São doze quadradinhos, e o retângulo de uma linha de doze já está na lista. [curious] Quais retângulos faltam, e qual deles tem o menor perímetro? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles. Todos seguem o plano que o vídeo 2 apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo 3 (“Olho no engano”) mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Que outros retângulos dá para fazer? Mude as linhas e guarde cada um. Rever: “No vídeo: só dá para dizer que é o menor depois de olhar todas as escolhas.”
2. **Agora outro caso:** Agora com 24 quadradinhos. Teste as linhas e guarde cada retângulo. Rever: “No vídeo: a lista acabou quando os retângulos começam a se repetir virados.”

**Verificação da apostila:** Com 40 quadradinhos, qual é o menor perímetro de um retângulo cheio? Referência para quem acompanha: Os retângulos são 1 por 40, 2 por 20, 4 por 10 e 5 por 8, com perímetros 82, 44, 28 e 26. O menor é 26.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: parar cedo demais

**Clipe:** `video-39-conferir`

**Na tela:** No "No ginásio, a Debinha vai montar um tatame com trinta e seis placas quadradas de um metro e passar uma fita em toda a volta.", ginásio; Debinha de roupa de educação física ao lado de uma pilha de placas quadradas e de um rolo de fita. Helena à esquerda. No "Ela testou uma linha, duas, três e quatro.", uma lista cresce ao lado do chão: 1 por 36, 74; 2 por 18, 40; 3 por 12, 30; 4 por 9, 26. No "Vinte e seis metros! Esse já é o menor!", Debinha fala, com o rolo de fita na mão; nada mais se mexe. No "Ela já pode parar a lista?", pausa de 3 s: nada se mexe. No "Ainda não.", com 5 linhas, uma placa fica pendurada e o formato fica tracejado; as placas se arrumam em 6 por 6. No "Seis, mais seis, mais seis, mais seis: vinte e quatro metros.", a fita dá a volta no quadrado de 6 por 6, com 6, 12, 18 e 24; o 24 entra na lista, embaixo do 26. No "Depois do seis por seis, o próximo que fecha é o nove por quatro, que é o quatro por nove virado.", o 9 por 4 aparece, gira e cai em cima do 4 por 9; a lista fecha com um visto e o 24 ganha contorno. No "Explique em voz alta para a Debinha como dá para saber que a lista acabou.", pausa de 3 s: a cena parada no tatame de seis por seis, com a lista completa ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No ginásio, a Debinha vai montar um tatame com trinta e seis placas quadradas de um metro e passar uma fita em toda a volta. Ela quer gastar pouca fita. [engaging, energetic, conversational voice] Ela testou uma linha, duas, três e quatro. Com quatro linhas de nove, a volta caiu para vinte e seis metros. [interested, animated voice] Vinte e seis metros! Esse já é o menor! [curious] Ela já pode parar a lista? [short pause] [reassuring, encouraging voice] Ainda não. Nenhum retângulo se repetiu virado, então pode faltar algum. Com cinco linhas, sobra placa. E com seis linhas de seis? [confident, clear, unhurried voice] Seis, mais seis, mais seis, mais seis: vinte e quatro metros. É menos ainda! [pleased, lively voice] Depois do seis por seis, o próximo que fecha é o nove por quatro, que é o quatro por nove virado. Agora sim, a lista acabou. [upbeat, encouraging voice] Explique em voz alta para a Debinha como dá para saber que a lista acabou. [short pause] Quando terminar, clique em Concluir aula.
```
