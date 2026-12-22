# Aula 3 · Padrões em números, tabelas e desenhos

**Objetivo observável:** Achar o que fica numa posição distante de uma sequência pulando blocos inteiros e olhando a sobra, inclusive quando não sobra nada.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-03.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Pular de bloco em bloco

**Clipe:** `video-3-ideia`

**Na tela:** No "A Debinha está fazendo uma pulseira de miçangas, sempre na mesma ordem: azul, verde, amarela e rosa.", quarto da Debinha; ela sentada à escrivaninha enfiando miçangas num fio; as miçangas aparecem na ordem falada. Helena à esquerda. No "De que cor vai ser a miçanga número dezoito?", pausa de 3 s: o fio esticado com oito miçangas e, lá na frente, um lugar vazio com o numeral 18 pulsando. No "Vou ter que desenhar as dezoito miçangas, uma por uma?", o Zappy aparece no canto do quarto, longe do fio e do lugar vazio, e fala. No "Primeiro, ache o bloco que se repete: azul, verde, amarela, rosa.", um arco envolve as quatro primeiras miçangas. No "Agora pule de bloco em bloco, sem desenhar todas: quatro, oito, doze, dezesseis.", uma reta numerada embaixo do fio; arcos de quatro em quatro acendem no 4, 8, 12 e 16; um arco tracejado até o 20 aparece e some. No "Do dezesseis até o dezoito, sobram quantas miçangas?", pausa de 3 s: o trecho do 17 ao 18 pulsa na reta. No "Sobram duas.", duas miçangas acendem depois do 16, azul e verde; o lugar 18 recebe a verde. No "É como os dias da semana: a cada sete dias o nome volta, por isso dá para saber o dia de daqui a muito tempo sem olhar o calendário inteiro.", desenho de 2 a 3 s: uma roda com os sete dias da semana dá uma volta inteira e para no mesmo dia. No "E a miçanga número vinte?", pausa de 3 s: volta à pulseira; o lugar 20 vazio pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha está fazendo uma pulseira de miçangas, sempre na mesma ordem: azul, verde, amarela e rosa. [curious] A pulseira vai ter muitas miçangas. De que cor vai ser a miçanga número dezoito? [short pause] Vou ter que desenhar as dezoito miçangas, uma por uma? [engaging, energetic, conversational voice] Não precisa, Zappy. Primeiro, ache o bloco que se repete: azul, verde, amarela, rosa. São quatro miçangas. [confident, clear, unhurried voice] Agora pule de bloco em bloco, sem desenhar todas: quatro, oito, doze, dezesseis. O dezesseis fecha um bloco, e o bloco seguinte já passaria do dezoito. [curious] Do dezesseis até o dezoito, sobram quantas miçangas? [short pause] [pleased, lively voice] Sobram duas. E a segunda miçanga de cada bloco é a verde. Então a miçanga dezoito é verde. [engaging, energetic, conversational voice] É como os dias da semana: a cada sete dias o nome volta, por isso dá para saber o dia de daqui a muito tempo sem olhar o calendário inteiro. [upbeat, encouraging voice] E a miçanga número vinte? Pule de bloco em bloco e diga a cor dela em voz alta. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Quando não sobra nada

**Clipe:** `video-3-ideia-1`

**Na tela:** No "Lembra da miçanga número vinte da pulseira da Debinha?", a pulseira de volta, com o lugar 20 vazio pulsando; Debinha e Dedé sentados à escrivaninha. Helena à esquerda. No "O Dedé contou miçanga por miçanga, nos dedos, até chegar ao vinte, e se perdeu duas vezes no meio.", Dedé conta nos dedos com cara de confuso; numerais pequenos aparecem e somem sobre as miçangas. No "A Debinha pulou de bloco em bloco: quatro, oito, doze, dezesseis, vinte.", na reta, os arcos de quatro acendem até o 20; depois dele, nenhum pedaço. No "Se não sobra nenhuma, a miçanga vinte é a primeira ou a última do bloco?", pausa de 3 s: o último arco pulsa; nada mais se mexe. No "É a última, a rosa, porque o vinte fecha o bloco.", o lugar 20 recebe a rosa; a rosa de cada bloco ganha contorno no 4, 8, 12, 16 e 20. No "E repare: pular blocos foi bem mais rápido e mais seguro do que contar uma por uma.", lado a lado: os dedos do Dedé com vinte risquinhos e a reta da Debinha com cinco arcos. No "Agora é a sua vez, com estrela, círculo e quadrado.", fusão para o palco do jogo da aula 3; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”. No "A fila começa com estrela, círculo, quadrado, estrela, círculo, quadrado, e continua assim até bem longe.", visual do jogo: nove figuras visíveis na fila, aparecendo no ritmo da fala, e depois de reticências uma casa vazia com o numeral 23. No "Qual figura fica na posição vinte e três?", pausa de 3 s: a casa 23 vazia pulsando; nenhum bloco marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Lembra da miçanga número vinte da pulseira da Debinha? [engaging, energetic, conversational voice] O Dedé contou miçanga por miçanga, nos dedos, até chegar ao vinte, e se perdeu duas vezes no meio. [confident, clear, unhurried voice] A Debinha pulou de bloco em bloco: quatro, oito, doze, dezesseis, vinte. O vinte fecha um bloco certinho, e não sobra nenhuma miçanga. [curious] Se não sobra nenhuma, a miçanga vinte é a primeira ou a última do bloco? [short pause] [pleased, lively voice] É a última, a rosa, porque o vinte fecha o bloco. Quando não sobra nada, a posição cai no fim do bloco. [engaging, energetic, conversational voice] E repare: pular blocos foi bem mais rápido e mais seguro do que contar uma por uma. [upbeat, encouraging voice] Agora é a sua vez, com estrela, círculo e quadrado. O plano tem três passos: achar o bloco, pular blocos e ver a sobra. [engaging, energetic, conversational voice] A fila começa com estrela, círculo, quadrado, estrela, círculo, quadrado, e continua assim até bem longe. [curious] Qual figura fica na posição vinte e três? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Estrela, círculo, quadrado... Qual fica na posição 23? Primeiro toque no bloco que se repete. Rever: “No vídeo: pule de bloco em bloco, sem desenhar todas.”
2. **Agora outro caso:** Agora a posição 30. O bloco já está marcado: pule blocos e escolha o símbolo. Rever: “No vídeo: quando não sobra nada, a posição cai no fim do bloco.”

**Verificação da apostila:** Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 30? Explique. Referência para quem acompanha: quadrado; use o resto da posição na divisão por três, com resto zero indicando o terceiro símbolo.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: sobra zero não é o começo

**Clipe:** `video-3-conferir`

**Na tela:** No "O Dedé está arrumando a estante com livros de capa colorida, sempre nesta ordem: azul, vermelho e verde.", quarto do Dedé; ele põe livros na prateleira, na ordem falada. Helena à esquerda. No "Ele quer saber a cor do livro número quinze e pulou de três em três: três, seis, nove, doze, quinze.", na reta embaixo da estante, arcos de três acendem até o 15. No "Deu certinho, então volta para o começo: é azul!", Dedé fala, com um livro azul na mão; um balão de pensamento sobre ele com o livro azul e o numeral 15; nada mais se mexe. No "O livro quinze é mesmo azul?", pausa de 3 s: nada se mexe. No "Não é.", o 15 fecha o último arco e recebe o livro verde; o 16 aparece tracejado, com um livro azul. No "Então, quando não sobra nada, a posição está no fim de um bloco, e não no começo do próximo.", o balão do Dedé some; ele faz cara de descoberta. No "Explique em voz alta, como se fosse para o Dedé, por que o livro quinze não é azul.", pausa de 3 s: a cena parada na estante, com o 15 verde e o 16 tracejado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está arrumando a estante com livros de capa colorida, sempre nesta ordem: azul, vermelho e verde. [confident, clear, unhurried voice] Ele quer saber a cor do livro número quinze e pulou de três em três: três, seis, nove, doze, quinze. Não sobrou nenhum. [interested, animated voice] Deu certinho, então volta para o começo: é azul! [curious] O livro quinze é mesmo azul? [short pause] [reassuring, encouraging voice] Não é. O quinze fecha o quinto bloco, então ele é o último do bloco, e o último é o verde. O azul seria o livro dezesseis, que começa o bloco seguinte. [engaging, energetic, conversational voice] Então, quando não sobra nada, a posição está no fim de um bloco, e não no começo do próximo. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que o livro quinze não é azul. [short pause] Quando terminar, clique em Concluir aula.
```
