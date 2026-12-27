# Aula 11 · Padrões que se repetem

**Objetivo observável:** Descobrir o que fica num lugar distante de uma fila que se repete, pulando blocos inteiros e olhando a sobra, inclusive quando não sobra nada.

**Pré-requisitos e apoio:** Dividir com resto (aula 7). Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-11.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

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

**Clipe:** `video-11-ideia`

**Na tela:** No "A Debinha faz uma pulseira de miçangas, sempre na mesma ordem: azul, verde, amarela e rosa.", quarto da Debinha; ela à escrivaninha enfiando miçangas na ordem falada; mais adiante no fio, um lugar vazio com o 18. Helena à esquerda. No "Vou ter que desenhar as dezoito miçangas, uma por uma?", o Zappy aparece no canto do quarto, longe do fio e do lugar vazio, e fala. No "Não precisa, Zappy.", um arco envolve as quatro primeiras miçangas, com a palavra “bloco” e o 4 em cima. No "Agora pule de bloco em bloco: quatro, oito, doze, dezesseis.", uma reta numerada embaixo do fio; arcos de quatro em quatro acendem no 4, 8, 12 e 16; um arco tracejado vai até o 20 e some. No "Do dezesseis até o dezoito, sobram quantas miçangas?", pausa de 3 s: o trecho do 17 ao 18 pulsa na reta. No "Sobram duas.", depois do 16 entram a azul, no 17, e a verde, no 18. No "Olhe as outras verdes: lugares dois, seis, dez e catorze.", os lugares 2, 6, 10, 14 e 18 acendem um a um; em cima de cada verde aparece “sobra 2”. No "Diga em voz alta as quatro cores do bloco, na ordem, começando pela azul.", pausa de 3 s: a pulseira inteira, com o primeiro bloco contornado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha faz uma pulseira de miçangas, sempre na mesma ordem: azul, verde, amarela e rosa. De que cor vai ser a miçanga número dezoito? [curious] Vou ter que desenhar as dezoito miçangas, uma por uma? [engaging, energetic, conversational voice] Não precisa, Zappy. Ache o pedaço que se repete: azul, verde, amarela e rosa. Ele se chama bloco, e tem quatro miçangas. [confident, clear, unhurried voice] Agora pule de bloco em bloco: quatro, oito, doze, dezesseis. Mais um bloco passaria do dezoito. [curious] Do dezesseis até o dezoito, sobram quantas miçangas? [short pause] [pleased, lively voice] Sobram duas. A segunda miçanga do bloco é a verde, então a dezoito é verde. [engaging, energetic, conversational voice] Olhe as outras verdes: lugares dois, seis, dez e catorze. Divida cada um por quatro, e sempre sobram dois. Os lugares da mesma cor deixam a mesma sobra na divisão. [upbeat, encouraging voice] Diga em voz alta as quatro cores do bloco, na ordem, começando pela azul. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Quando não sobra nada

**Clipe:** `video-11-ideia-1`

**Na tela:** No "O Dedé pendurou um cordão de luzes na festa.", salão de festa; Dedé numa escadinha baixa prende um cordão de luzes; as cinco primeiras acendem na ordem falada. Helena à esquerda. No "A luz número vinte e cinco ficou atrás da cortina, e ele quer saber a cor dela.", o cordão segue até uma cortina; na beirada, o número 25. No "Pulando de bloco em bloco: cinco, dez, quinze, vinte, vinte e cinco.", arcos de cinco em cinco acendem embaixo do cordão e param no 25; depois dele, nada. No "A luz vinte e cinco é a primeira ou a última do bloco?", pausa de 3 s: o último arco pulsa, do 21 ao 25; as luzes dele estão apagadas. No "É a última, porque o pulo termina ali.", o último bloco acende na ordem, do 21 ao 25; a cortina abre, e a luz 25 é rosa. No "É como a semana: ela termina no sétimo dia, e o oitavo dia já é o começo da outra.", desenho de 2 a 3 s no mesmo traço: sete quadrinhos de calendário em fila, o sétimo acende; o oitavo aparece na linha de baixo. No "Agora é a sua vez.", fusão para o palco do jogo da aula 11; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”. No "A fila tem estrela, círculo e quadrado, sempre nessa ordem.", visual do jogo: as nove primeiras figuras da fila, reticências e uma casa vazia com o 23; nenhum bloco marcado. No "Que figura fica na posição vinte e três?", pausa de 3 s: a casa 23 pulsa, vazia.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé pendurou um cordão de luzes na festa. As cores se repetem de cinco em cinco: azul, vermelha, amarela, verde e rosa. [engaging, energetic, conversational voice] A luz número vinte e cinco ficou atrás da cortina, e ele quer saber a cor dela. [confident, clear, unhurried voice] Pulando de bloco em bloco: cinco, dez, quinze, vinte, vinte e cinco. Chegou certinho, e não sobrou nenhuma luz. [curious] A luz vinte e cinco é a primeira ou a última do bloco? [short pause] [pleased, lively voice] É a última, porque o pulo termina ali. E a última cor do bloco é a rosa. Quando não sobra nada, o lugar é o último do bloco. [engaging, energetic, conversational voice] É como a semana: ela termina no sétimo dia, e o oitavo dia já é o começo da outra. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar o bloco, pular blocos e ver a sobra. [engaging, energetic, conversational voice] A fila tem estrela, círculo e quadrado, sempre nessa ordem. Pule de bloco em bloco, sem desenhar todas as figuras. [curious] Que figura fica na posição vinte e três? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles. Todos seguem o plano que o vídeo 2 apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo 3 (“Olho no engano”) mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Que figura fica na posição 23? Primeiro toque no bloco que se repete. Rever: “No vídeo: pule de bloco em bloco, sem desenhar todas as figuras.”
2. **Agora outro caso:** As cores se repetem de 3 em 3. Marque todos os lugares da cor amarela. Rever: “No vídeo: os lugares da mesma cor deixam a mesma sobra na divisão.”
3. **Agora um desafio:** Agora a posição 30. O bloco já vem marcado: pule de bloco em bloco. Rever: “No vídeo: quando não sobra nada, o lugar é o último do bloco.”

**Verificação da apostila:** Uma fila de bandeiras segue sempre a ordem amarela, branca, azul, verde e vermelha. De que cor é a bandeira número 43? Explique como você descobriu sem desenhar todas. Referência para quem acompanha: Azul. O bloco tem 5 bandeiras. Oito blocos chegam ao 40, e sobram 3. A terceira do bloco é a azul.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: sobra zero não é o começo

**Clipe:** `video-11-conferir`

**Na tela:** No "Na sala de materiais da escola, a Debinha guarda os potes de tinta na prateleira, sempre nesta ordem: vermelho, azul, branco e preto.", sala de materiais; Debinha de uniforme põe potes numa prateleira comprida, na ordem falada. Helena à esquerda. No "Ela quer saber a cor do pote número doze e pulou de quatro em quatro: quatro, oito, doze.", arcos de quatro em quatro embaixo da prateleira, até o 12; o lugar 12 está vazio. No "Deu certinho, então volta para o começo: é vermelho!", Debinha fala, com um pote vermelho na mão; um balão sobre ela mostra o pote vermelho e o 12; nada mais se mexe. No "O pote doze fecha um bloco ou começa outro?", pausa de 3 s: o terceiro arco, do 9 ao 12, pulsa. No "Fecha.", o terceiro bloco se preenche na ordem: vermelho no 9, azul no 10, branco no 11 e preto no 12. No "O vermelho vem logo depois, no pote treze, que começa o bloco seguinte.", o pote vermelho sai da mão da Debinha e entra no lugar 13, com um arco tracejado até o 16. No "Sobra zero quer dizer bloco completo.", o balão da Debinha some; os três blocos completos acendem juntos. No "Explique em voz alta para a Debinha por que o pote doze é preto.", pausa de 3 s: a cena parada na prateleira, com o 12 preto e o 13 vermelho.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na sala de materiais da escola, a Debinha guarda os potes de tinta na prateleira, sempre nesta ordem: vermelho, azul, branco e preto. [confident, clear, unhurried voice] Ela quer saber a cor do pote número doze e pulou de quatro em quatro: quatro, oito, doze. Não sobrou nenhum. [interested, animated voice] Deu certinho, então volta para o começo: é vermelho! [curious] O pote doze fecha um bloco ou começa outro? [short pause] [reassuring, encouraging voice] Fecha. Ele é o último pote do terceiro bloco, e o último do bloco é o preto. [engaging, energetic, conversational voice] O vermelho vem logo depois, no pote treze, que começa o bloco seguinte. Sobra zero quer dizer bloco completo. O lugar está no fim, e não no começo. [upbeat, encouraging voice] Explique em voz alta para a Debinha por que o pote doze é preto. [short pause] Quando terminar, clique em Concluir aula.
```
