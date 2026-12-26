# Aula 12 · Padrões em números, tabelas e desenhos

**Objetivo observável:** Ver o que chega de uma figura para a seguinte e contar os saltos até uma figura distante.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-12.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O que chega a cada figura

**Clipe:** `video-12-ideia`

**Na tela:** No "Oi!", Helena abre em primeiro plano, depois apresenta a Debinha e o trem. No "Na figura um, ele tem dois bloquinhos.", as três figuras aparecem lado a lado, cada uma com o seu número embaixo. No "Quantos bloquinhos a Debinha junta de uma figura para a outra?", pausa de 3 s: nada se mexe. No "Eu pinto de laranja só os bloquinhos novos.", em cada figura, os bloquinhos que chegaram ficam laranja e os antigos continuam azuis. No "Então quantos bloquinhos vai ter a figura quatro?", pausa de 3 s: um lugar vazio pulsa depois da figura três. No "Seis e mais dois: oito.", a figura quatro aparece com dois bloquinhos laranja novos. No "É como um trem que ganha dois vagões em cada estação.", desenho de 2 a 3 s: um trem parando numa estação e ganhando dois vagões. No "Uma fila também pode diminuir: vinte, dezoito, dezesseis.", três torres de blocos, de 20, 18 e 16; dois blocos saem de uma para a outra e ficam apagados embaixo. No "De volta ao trem da Debinha! Mostre nos dedos quantos bloquinhos chegam de cada vez.", pausa de 3 s: volta às figuras; os bloquinhos laranja pulsam.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi! Olha o trem que a Debinha está montando. Cada bloquinho é um vagão. [engaging, energetic, conversational voice] Na figura um, ele tem dois bloquinhos. Na figura dois, quatro. Na figura três, seis. [curious] Quantos bloquinhos a Debinha junta de uma figura para a outra? [short pause] [engaging, energetic, conversational voice] Eu pinto de laranja só os bloquinhos novos. Olha só: chegam sempre dois, e a parte antiga fica igual. [curious] Então quantos bloquinhos vai ter a figura quatro? [short pause] [pleased, lively voice] Seis e mais dois: oito. [engaging, energetic, conversational voice] É como um trem que ganha dois vagões em cada estação. Uma fila também pode diminuir: vinte, dezoito, dezesseis. Cada passo tira o mesmo tanto: aqui, dois. [upbeat, encouraging voice] De volta ao trem da Debinha! Mostre nos dedos quantos bloquinhos chegam de cada vez. [short pause] O trem ganha dois vagões a cada vez!
```

## Parte 2 · Contar saltos sem desenhar tudo

**Clipe:** `video-12-ideia-1`

**Na tela:** No "Para ver uma figura crescer, a gente olha só o que chega de novo.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "O Dedé começou a juntar moedas no cofrinho: no primeiro dia ele pôs duas, e todo dia põe mais duas.", Dedé no quarto com um cofrinho de porquinho e duas moedas. Helena à esquerda. No "Do primeiro dia até o sexto dia, quantos saltos de duas moedas acontecem?", pausa de 3 s: uma fila de seis dias numerados; nenhum arco ainda. No "Do dia um para o dia dois é um salto.", os arcos entre os dias aparecem um de cada vez; o dia 1 fica marcado como o começo. No "Começa com duas e cada salto traz mais duas: quatro, seis, oito, dez, doze.", cada arco acende com o total novo; o 12 fica grande sobre o dia 6. No "No sexto dia, o Dedé já tem doze moedas!", o cofrinho cheio; Dedé comemora. No "Para uma figura distante, conte os saltos e o que cada salto traz.", os arcos e os totais parados. No "Agora é a sua vez!", fusão para o palco do jogo da aula 12: as figuras 1, 2 e 3 com as peças novas em laranja e as casas tracejadas da figura 4. No "Para montar a figura quatro, toque numa peça laranja e depois numa casa com tracinhos.", a mão toca na bandeja e na primeira casa tracejada ao lado da figura três. No "Na outra rodada, você vai até a figura dez.", aparece a tabela do jogo. Um arco une as duas primeiras colunas. No "Depois, toque no botão mais três para dar um salto por vez.", a mão toca no botão +3 do jogo. A contagem avança pelas colunas até o ponto de interrogação e as opções de peças. No "No último desafio, a fila muda de novo.", o pino começa no 32. Mostre o lugar vazio da sequência e os dois botões de salto. No "Os números estão aumentando ou diminuindo?", pausa de 3 s: a sequência inteira, com a interrogação.

**Fala para ElevenLabs:**

```text
[thoughtful] Para ver uma figura crescer, a gente olha só o que chega de novo. [upbeat, welcoming voice] O Dedé começou a juntar moedas no cofrinho: no primeiro dia ele pôs duas, e todo dia põe mais duas. [curious] Do primeiro dia até o sexto dia, quantos saltos de duas moedas acontecem? [short pause] [engaging, energetic, conversational voice] Do dia um para o dia dois é um salto. Do dois para o três, outro. Até o dia seis são cinco saltos, um a menos que os dias. [confident, clear, unhurried voice] Começa com duas e cada salto traz mais duas: quatro, seis, oito, dez, doze. [pleased, lively voice] No sexto dia, o Dedé já tem doze moedas! [engaging, energetic, conversational voice] Para uma figura distante, conte os saltos e o que cada salto traz. [upbeat, encouraging voice] Agora é a sua vez! No jogo, o desenho mudou. A primeira figura tem cinco peças. Olhe a parte laranja. Aqui, chegam três peças a cada vez. [engaging, energetic, conversational voice] Para montar a figura quatro, toque numa peça laranja e depois numa casa com tracinhos. Faça o mesmo nas outras casas com tracinhos. Vai sobrar peça, e tudo bem! Na outra rodada, você vai até a figura dez. Primeiro, conte os saltos e toque na resposta. A figura um é a partida. O primeiro salto vai da figura um até a figura dois. Depois, toque no botão mais três para dar um salto por vez. Quando aparecer a interrogação, junte mais três ao número anterior e escolha o total de peças. No último desafio, a fila muda de novo. Olhe os números. Quarenta, trinta e seis, trinta e dois. Falta um número antes do vinte e quatro. [curious] Os números estão aumentando ou diminuindo? [short pause] [upbeat, encouraging voice] Estão diminuindo! A seta para a esquerda leva o pino para um número menor. Use a seta para chegar ao número que falta. Toque em Conferir e escolha a regra da fila.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Monte a figura 4. Toque numa peça laranja e depois numa casa com tracinhos. Rever: “No vídeo: eu pinto de laranja só os bloquinhos novos.”
2. **Agora outro caso:** A figura 1 tem 5 peças. Cada salto traz 3. Quantos saltos até a figura 10? Rever: “No vídeo: para uma figura distante, conte os saltos e o que cada salto traz.”
3. **Agora um desafio:** Olhe a fila: 40, 36, 32, ?, 24. Leve o pino até o número que falta. Rever: “No vídeo: uma fila também pode diminuir. Cada passo tira o mesmo tanto.”

**Verificação da apostila:** Um trem cresce assim: 3, 6 e 9 bloquinhos. Quantos bloquinhos vai ter a figura 5? Conte como você descobriu. Referência para quem acompanha: Chegam sempre 3: depois do 9 vem o 12, e depois o 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: número da figura não é quantidade

**Clipe:** `video-12-conferir`

**Na tela:** No "O trem da Debinha continuou crescendo, de dois em dois.", as figuras do trem em fila no chão; Debinha e Dedé olhando. Helena à esquerda. No "Essa tem cinco bloquinhos, porque é a figura cinco!", Dedé fala, apontando a figura cinco, que ganha contorno; um balão de pensamento mostra o 5. No "O Dedé acertou?", pausa de 3 s: nada se mexe. No "Dessa vez, não.", o 5 embaixo da figura acende separado dos bloquinhos. No "Dois, quatro, seis, oito, dez: a figura cinco tem dez bloquinhos.", os bloquinhos acendem de dois em dois; o 10 aparece grande. No "O lugar da figura e a quantidade de peças são duas coisas diferentes.", o balão do 5 some; o Dedé sorri. No "Diga em voz alta: qual é o lugar da figura, e quantos bloquinhos ela tem?", pausa de 3 s: a figura cinco parada, com o 5 e o 10.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O trem da Debinha continuou crescendo, de dois em dois. [interested, animated voice] Essa tem cinco bloquinhos, porque é a figura cinco! [curious] O Dedé acertou? [short pause] [reassuring, encouraging voice] Dessa vez, não. O número da figura diz o lugar dela na fila. A quantidade de bloquinhos é outra coisa: precisa contar ou seguir a regra. [confident, clear, unhurried voice] Dois, quatro, seis, oito, dez: a figura cinco tem dez bloquinhos. [engaging, energetic, conversational voice] O lugar da figura e a quantidade de peças são duas coisas diferentes. [upbeat, encouraging voice] Diga em voz alta: qual é o lugar da figura, e quantos bloquinhos ela tem? [short pause] [pleased, lively voice] Lugar cinco, dez bloquinhos!
```
