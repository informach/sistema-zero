# Aula 6 · Localizar, girar e mudar de perspectiva

**Objetivo observável:** Contar os passos de um caminho na malha e reconhecer a direita de quem está de frente para nós.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-06.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Passo a passo até o tesouro

**Clipe:** `video-6-ideia`

**Na tela:** No "O Dedé escondeu um baú no quintal e desenhou um mapa no piso de quadradinhos.", quintal com piso de quadradinhos; Dedé com chapéu de explorador segura um mapa. Helena à esquerda. No "Do lugar dele até o baú, o caminho vai três quadradinhos para a direita e depois dois para cima.", vista de cima desenhada para isso: o piso, o pino do Dedé num canto e o baú; o caminho aparece tracejado. No "Quantos passos o Dedé dá até o baú?", pausa de 3 s: nada se mexe. No "Um passo é ir de um quadradinho para o vizinho.", o pino anda quadradinho por quadradinho; cada passo ganha uma seta com o numeral. No "Cinco passos, e o quadradinho de onde ele saiu não conta.", o quadradinho de partida fica cinza; o 5 aparece grande sobre o baú. No "Num caminho na malha, conte um passo por quadradinho e junte os passos de cada direção.", volta ao quintal; Dedé abre o baú. No "Um desenho visto de cima também mostra uma casa: é a planta.", o mapa do quintal desliza para o lado e aparece a planta de um quarto; a porta, a janela, a cama e a mesa acendem quando são faladas. No "Faça o caminho com o dedo no ar: três para a direita e dois para cima.", pausa de 3 s: o caminho tracejado acende de novo, devagar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé escondeu um baú no quintal e desenhou um mapa no piso de quadradinhos. [engaging, energetic, conversational voice] Do lugar dele até o baú, o caminho vai três quadradinhos para a direita e depois dois para cima. [curious] Quantos passos o Dedé dá até o baú? [short pause] [confident, clear, unhurried voice] Um passo é ir de um quadradinho para o vizinho. Para a direita: um, dois, três. Para cima: quatro, cinco. [pleased, lively voice] Cinco passos, e o quadradinho de onde ele saiu não conta. [engaging, energetic, conversational voice] Num caminho na malha, conte um passo por quadradinho e junte os passos de cada direção. Um desenho visto de cima também mostra uma casa: é a planta. A planta mostra a porta, a janela e os móveis. [upbeat, encouraging voice] Faça o caminho com o dedo no ar: três para a direita e dois para cima. [short pause] Três para a direita e dois para cima. São cinco passos.
```

## Parte 2 · A direita de quem está de frente

**Clipe:** `video-6-ideia-1`

**Na tela:** No "Num mapa, cada quadradinho vizinho é um passo.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "A Debinha está ensaiando a dança da festa junina, de frente para nós.", Debinha de frente para a câmera, no quintal enfeitado. Helena à esquerda. No "A música diz: levanta a mão direita!", Debinha levanta a mão direita dela, que fica do lado esquerdo da tela. No "Ué, essa mão está do nosso lado esquerdo!", o Zappy aparece no canto oposto ao da Debinha, olha a mão levantada e fala. No "Será que ela errou?", pausa de 3 s: a mão levantada parada. No "Não errou, não!", Debinha sorri. No "Ela está de frente para nós, por isso a direita dela fica do lado contrário da nossa.", lado a lado: a Debinha de frente e a mesma Debinha de costas, com uma seta na mão direita das duas. No "Para achar a direita de alguém, imagine você no lugar dele, olhando para onde ele olha.", a Debinha de costas gira e volta a ficar de frente. No "Agora é a sua vez, numa malha.", fusão para o palco do jogo da aula 6: a malha com a Debinha no canto e a estrela. No "Quantos passos ela dá até a estrela?", pausa de 3 s: nenhum passo dado.

**Fala para ElevenLabs:**

```text
[thoughtful] Num mapa, cada quadradinho vizinho é um passo. [upbeat, welcoming voice] A Debinha está ensaiando a dança da festa junina, de frente para nós. [engaging, energetic, conversational voice] A música diz: levanta a mão direita! E ela levanta esta mão aqui. [interested, animated voice] Ué, essa mão está do nosso lado esquerdo! [curious] Olha só, Zappy. Será que ela errou? [short pause] [pleased, lively voice] Não errou, não! [engaging, energetic, conversational voice] Ela está de frente para nós, por isso a direita dela fica do lado contrário da nossa. Para achar a direita de alguém, imagine você no lugar dele, olhando para onde ele olha. [upbeat, encouraging voice] Agora é a sua vez, numa malha. A Debinha precisa chegar até a estrela, um passo de cada vez. [curious] Quantos passos ela dá até a estrela? [short pause] [upbeat, encouraging voice] Siga o caminho e conte cada vez que a Debinha muda de casa.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Leve a Debinha até a estrela pelas setas. Rever: “No vídeo: um passo é ir de um quadradinho para o vizinho.”
2. **Agora outro caso:** Para onde fica a direita DELE? Toque na seta. Rever: “No vídeo: para achar a direita de alguém, imagine você no lugar dele, olhando para onde ele olha.”
3. **Agora crie o seu:** Monte a planta de um quarto, do seu jeito. Siga as duas pistas. Rever: “No vídeo: a planta mostra a porta, a janela e os móveis.”

**Verificação da apostila:** Do portão até a árvore são 4 quadradinhos para a direita e 2 para cima. Quantos passos tem o caminho? Referência para quem acompanha: Quatro passos para a direita e mais dois para cima: 6 passos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: a direita de quem?

**Clipe:** `video-6-conferir`

**Na tela:** No "Na praça, o Dedé está explicando o caminho para a Debinha, que vem andando na direção dele.", praça com uma árvore e um escorregador; Dedé de costas para a câmera, Debinha de frente para ele. Helena à esquerda. No "Debinha, vira para a direita!", Dedé fala, com o braço apontado para o escorregador; a Debinha ainda parada. No "Ele aponta para o escorregador, mas a Debinha vira para o lado da árvore.", a Debinha vira para o lado da árvore; o Dedé fica surpreso. No "Por que a Debinha foi para o outro lado?", pausa de 3 s: nada se mexe. No "O Dedé usou a direita dele.", vista de cima: os dois frente a frente, com uma seta saindo da direita de cada um, em sentidos contrários. No "Então, quando a direita importa, combine de quem é a direita.", volta à praça; os dois riem. No "Fique em pé, levante a mão direita e dê meia-volta: ela foi para o outro lado da sala!", pausa de 3 s: ao lado das setas, o Dedé e a Debinha levantam a mão direita e dão meia-volta.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na praça, o Dedé está explicando o caminho para a Debinha, que vem andando na direção dele. [interested, animated voice] Debinha, vira para a direita! [thoughtful] Ele aponta para o escorregador, mas a Debinha vira para o lado da árvore. [curious] Por que a Debinha foi para o outro lado? [short pause] [reassuring, encouraging voice] O Dedé usou a direita dele. A Debinha virou para a direita dela. Como os dois estão de frente um para o outro, essas direitas ficam em lados contrários. [engaging, energetic, conversational voice] Então, quando a direita importa, combine de quem é a direita. [upbeat, encouraging voice] Fique em pé, levante a mão direita e dê meia-volta: ela foi para o outro lado da sala! [short pause] Sua mão direita continua sendo a direita, mesmo depois de virar.
```
