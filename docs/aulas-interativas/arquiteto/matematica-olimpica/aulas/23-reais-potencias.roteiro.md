# Aula 23 · Reais, raízes e potências sem regras inventadas

**Objetivo observável:** Montar o quadrado de área dada e ler o lado como a raiz quadrada, conferindo lado vezes lado com a área exata e escolhendo a raiz principal, que não é negativa.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-23.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O lado do mapa quadrado

**Clipe:** `video-23-ideia`

**Na tela:** No "O Dedé está fazendo no Estúdio um mapa quadrado para a fase nova do jogo, com duzentos e vinte e cinco blocos de chão.", quarto do Dedé; ele sentado à escrivaninha, com o editor de fases aberto no notebook; na tela, um quadrado vazio e “225 blocos”. Debinha em pé ao lado. Helena à esquerda. No "O editor pede uma medida só: quantos blocos tem o lado.", o quadro de investigação aparece ao lado do notebook, com as três áreas fixas; na área Problema, um quadrado com “área 225” dentro e “lado ?” embaixo. No "A hipótese do Dedé: o lado é a metade da área, cento e doze e meio.", na área Hipótese: 225 ÷ 2 = 112,5. No "Antes de conferir, o que você acha dessa hipótese?", pausa de 3 s: nada se mexe; a área Teste, vazia, pulsa. No "A Debinha testou: um quadrado com cento e doze e meio de lado teria mais de dez mil blocos.", na área Teste: 112,5 × 112,5 > 10 000, com um x vermelho ao lado do 225. No "Na malha, o quadrado cresce uma borda de cada vez: um, quatro, nove, dezesseis, até fechar os duzentos e vinte e cinco com quinze blocos de lado.", uma malha quadriculada ao lado do quadro: o quadrado cresce borda a borda, cada borda nova em L e em amarelo, e a área aparece a cada passo: 1, 4, 9, 16 … 225; a fila de cima, com 15, acende. No "Na notação, xis vezes xis, ou xis ao quadrado, é a área A.", embaixo da malha: x · x = x² = A, com “x: o lado” e “A: a área” escritos embaixo de cada símbolo; depois, x = √A. No "Menos quinze vezes menos quinze também não dá duzentos e vinte e cinco?", o Zappy aparece no canto da escrivaninha, longe da malha e da notação, e fala; Helena e a dupla olham para ele. No "Boa pergunta, Zappy!", ao lado de 15 × 15 = 225 aparece (−15) × (−15) = 225, mais apagado; o 15 ganha o rótulo “raiz principal”. No "Explique em voz alta por que a raiz quadrada é o lado do quadrado, e não a metade da área.", pausa de 3 s: volta ao quadro de investigação completo, parado, com a malha de 15 por 15 ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está fazendo no Estúdio um mapa quadrado para a fase nova do jogo, com duzentos e vinte e cinco blocos de chão. [engaging, energetic, conversational voice] O editor pede uma medida só: quantos blocos tem o lado. [thoughtful] A hipótese do Dedé: o lado é a metade da área, cento e doze e meio. [curious] Antes de conferir, o que você acha dessa hipótese? [short pause] [confident, clear, unhurried voice] A Debinha testou: um quadrado com cento e doze e meio de lado teria mais de dez mil blocos. A metade não é o lado. Na malha, o quadrado cresce uma borda de cada vez: um, quatro, nove, dezesseis, até fechar os duzentos e vinte e cinco com quinze blocos de lado. Na notação, xis vezes xis, ou xis ao quadrado, é a área A. E o lado xis é a raiz quadrada de A: o número que, vezes ele mesmo, dá A. [curious] Menos quinze vezes menos quinze também não dá duzentos e vinte e cinco? [thoughtful] Boa pergunta, Zappy! Dá, sim. Por isso se combina: a raiz quadrada é o número não negativo. É a raiz principal, e um lado também nunca é negativo. [upbeat, encouraging voice] Explique em voz alta por que a raiz quadrada é o lado do quadrado, e não a metade da área. [short pause] Multiplique o lado por ele mesmo. O resultado precisa ser a área.
```

## Parte 2 · Perto não é exato

**Clipe:** `video-23-aplicar`

**Na tela:** No "O grêmio vai montar no pátio um tabuleiro de xadrez gigante, quadrado, com trezentas e vinte e quatro placas de borracha.", sala do grêmio; sobre a mesa, uma pilha de placas quadradas e um cartaz “324 placas”; Dedé e Debinha de uniforme. Helena à esquerda. No "O Dedé foi pelo mais perto: dezessete vezes dezessete dá duzentos e oitenta e nove.", na metade esquerda do quadro branco, a conta do Dedé: 17 × 17 = 289. No "É perto, então o lado deve ser uns dezessete.", Dedé fala, diante da conta dele; “perto” aparece ao lado do 289; nada mais se mexe. No "A Debinha primeiro cercou: dez ao quadrado é cem, e vinte ao quadrado é quatrocentos.", na metade direita, na mesma altura: 10² = 100 < 324 < 400 = 20², com uma faixa marcada de 10 a 20. No "Que número entre dez e vinte, vezes ele mesmo, termina em quatro?", pausa de 3 s: as duas metades paradas; o algarismo 4 de 324 pulsa. No "Os que terminam em dois ou em oito.", os finais 2 e 8 acendem na faixa; 18 × 18 = 324 aparece com um visto verde. No "A solução do Dedé, escrita em linhas: um, a área é trezentos e vinte e quatro.", a solução do Dedé em três linhas numeradas: “1. Área: 324 placas.”, “2. 17 × 17 = 289.”, “3. É perto: o lado é 17.”. No "Qual linha não passa no critério lado vezes lado igual à área?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha três.", a linha 3 fica riscada; ao lado, 289 ≠ 324. No "A conta do Dedé dá um palpite.", as duas metades lado a lado; embaixo da da Debinha, “cercar · final · conferir”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 23; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Montar 144”, “Ler o lado”, “Raiz principal”. No "São cento e quarenta e quatro quadradinhos.", visual do jogo: a malha vazia com um quadradinho no canto e o alvo 144 em cima. No "Antes de montar, aposte: o lado tem setenta e dois quadradinhos, bem menos ou bem mais?", pausa de 3 s: nada cresce na malha.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai montar no pátio um tabuleiro de xadrez gigante, quadrado, com trezentas e vinte e quatro placas de borracha. [engaging, energetic, conversational voice] O Dedé foi pelo mais perto: dezessete vezes dezessete dá duzentos e oitenta e nove. [confident, clear, unhurried voice] É perto, então o lado deve ser uns dezessete. [engaging, energetic, conversational voice] A Debinha primeiro cercou: dez ao quadrado é cem, e vinte ao quadrado é quatrocentos. O lado está entre dez e vinte. [curious] Que número entre dez e vinte, vezes ele mesmo, termina em quatro? [short pause] [confident, clear, unhurried voice] Os que terminam em dois ou em oito. A Debinha testou dezoito vezes dezoito: trezentos e vinte e quatro, exato. [engaging, energetic, conversational voice] A solução do Dedé, escrita em linhas: um, a área é trezentos e vinte e quatro. Dois, dezessete vezes dezessete dá duzentos e oitenta e nove. Três, é perto, então o lado é dezessete. [curious] Qual linha não passa no critério lado vezes lado igual à área? [short pause] [reassuring, encouraging voice] A linha três. Perto não basta: lado vezes lado precisa dar a área exata. [pleased, lively voice] A conta do Dedé dá um palpite. O jeito da Debinha funciona com qualquer área: cercar entre dois quadrados, olhar o final e conferir o exato. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: montar cento e quarenta e quatro, ler o lado e escolher a raiz principal. [engaging, energetic, conversational voice] São cento e quarenta e quatro quadradinhos. [curious] Antes de montar, aposte: o lado tem setenta e dois quadradinhos, bem menos ou bem mais? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Monte um quadrado de 144 quadradinhos: toque em + borda, ou arraste o canto. Rever: “No vídeo: a metade não é o lado. A raiz quadrada é o número não negativo.”
2. **Agora outro caso:** Agora 196 quadradinhos. Monte o quadrado e leia o lado. Rever: “No vídeo: perto não basta: lado vezes lado precisa dar a área exata.”

**Verificação da apostila:** Calcule a raiz quadrada principal de 144. Referência para quem acompanha: 12²=144; a raiz principal é não negativa.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
