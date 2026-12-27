# Aula 33 · Girar em quartos de volta

**Objetivo observável:** Dizer para onde uma seta aponta depois de vários quartos de volta para a direita, tirando as voltas inteiras, e cobrir um tabuleiro com dominós deitados ou em pé.

**Pré-requisitos e apoio:** Dividir por 4 e dizer o resto; girar para a direita e para a esquerda. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-33.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Quatro quartos fazem uma volta

**Clipe:** `video-33-ideia`

**Na tela:** No "Na aula de educação física, a Debinha está no meio da quadra, olhando para o placar.", quadra da escola; Debinha no centro com uma seta no chão apontando para o placar; à direita dela, a trave; atrás, a arquibancada; à esquerda, a porta. Helena à esquerda. No "A cada apito, ela gira um quarto de volta para a direita, no sentido do relógio.", vista de cima, com o placar no alto: a cada apito, a seta gira um quarto para a direita e aponta para a trave, à direita; a arquibancada, embaixo; e a porta, à esquerda. No "E no quarto apito, para onde ela fica olhando?", pausa de 3 s: a seta parada na porta, à esquerda. No "De novo para o placar!", a seta gira mais um quarto e volta ao placar; os quatro quartos se juntam num círculo completo. No "Repare também: dois quartos fazem meia volta, e aí ela fica de costas para o placar.", dois quartos acendem no círculo e formam meia volta; a seta aponta para a arquibancada. No "É como o ponteiro grande do relógio: ele sai do alto, passa pelos quatro quartos e chega ao alto de novo.", desenho de 2 a 3 s: um relógio redondo; o ponteiro grande sai do doze, passa pelo três, pelo seis e pelo nove e volta ao doze. No "Fique de pé e gire um quarto de volta para a direita, como a Debinha.", pausa de 3 s: volta à quadra: a Debinha olha para o placar, e um quarto do círculo pulsa à direita dela.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na aula de educação física, a Debinha está no meio da quadra, olhando para o placar. [engaging, energetic, conversational voice] A cada apito, ela gira um quarto de volta para a direita, no sentido do relógio. Um apito, a trave. Dois, a arquibancada. Três, a porta. [curious] E no quarto apito, para onde ela fica olhando? [short pause] [pleased, lively voice] De novo para o placar! Quatro quartos fazem uma volta e trazem a seta de volta ao começo. [engaging, energetic, conversational voice] Repare também: dois quartos fazem meia volta, e aí ela fica de costas para o placar. É como o ponteiro grande do relógio: ele sai do alto, passa pelos quatro quartos e chega ao alto de novo. [upbeat, encouraging voice] Fique de pé e gire um quarto de volta para a direita, como a Debinha. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Girar não muda o tamanho

**Clipe:** `video-33-ideia-1`

**Na tela:** No "No quintal, a Debinha vai cobrir um tabuleiro com dominós gigantes.", quintal; no chão, um tabuleiro de três linhas de 6 quadradinhos; Debinha e Dedé agachados com uma pilha de dominós grandes. Helena à esquerda. No "Sem deixar buraco, quantos dominós cabem?", pausa de 3 s: nada se mexe. No "A Debinha encaixou um por um, alguns deitados e outros em pé.", vista de cima: os dominós entram um de cada vez, alguns deitados e outros em pé, até cobrir os 18 quadradinhos; aparece um 9. No "O Dedé fez a conta: três linhas de seis são dezoito quadradinhos.", lado a lado: o tabuleiro coberto da Debinha e a conta do Dedé, 3 × 6 = 18 e 18 ÷ 2 = 9. No "E o dominó em pé não ocupa menos lugar?", o Zappy aparece na beirada do quintal, longe do tabuleiro, e fala. No "Ocupa igual, Zappy.", um dominó deitado gira um quarto de volta e fica em pé; os dois quadradinhos que ele cobre ganham contorno nas duas posições. No "Deite a mão, como um dominó deitado. Agora gire e deixe a mão em pé: o tamanho dela é o mesmo.", pausa de 3 s: o tabuleiro coberto; um dominó deitado e um em pé acendem.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No quintal, a Debinha vai cobrir um tabuleiro com dominós gigantes. Ele tem três linhas de seis quadradinhos, e cada dominó cobre dois. [curious] Sem deixar buraco, quantos dominós cabem? [short pause] [engaging, energetic, conversational voice] A Debinha encaixou um por um, alguns deitados e outros em pé. No fim, contou nove dominós. O Dedé fez a conta: três linhas de seis são dezoito quadradinhos. De dois em dois, dezoito dão nove dominós. [curious] E o dominó em pé não ocupa menos lugar? [pleased, lively voice] Ocupa igual, Zappy. Deitado ou em pé, o dominó cobre dois quadradinhos. Girar muda a posição, e não o tamanho. [upbeat, encouraging voice] Deite a mão, como um dominó deitado. Agora gire e deixe a mão em pé: o tamanho dela é o mesmo. [short pause] Agora clique em Próxima parte.
```

## Parte 3 · Tirar as voltas inteiras

**Clipe:** `video-33-ideia-2`

**Na tela:** No "Na quermesse, a roda de brincadeiras tem uma seta.", pátio enfeitado; a roda com a seta para cima e um desenho de brincadeira em cima, à direita, embaixo e à esquerda; Dedé e Debinha diante dela. Helena à esquerda. No "Para onde ela aponta no fim?", pausa de 3 s: a roda com a seta para cima; o numeral 11 ao lado do sino. No "O Dedé girou quarto por quarto e quase se perdeu na conta.", Dedé conta nos dedos enquanto a seta gira de quarto em quarto, com números pequenos aparecendo e sumindo. No "A Debinha juntou os toques: quatro, uma volta; oito, duas voltas.", embaixo da roda, os 11 toques em grupos: dois grupos de 4 fechados em círculos e 3 toques soltos. No "Faça assim: tire as voltas inteiras.", os dois círculos apagam; a seta parte de cima e anda só os 3 quartos que sobraram: direita, embaixo e esquerda. No "Agora é a sua vez.", fusão para o palco do jogo da aula 33; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Uma volta tem 4”, “Tirar voltas”, “O que sobra”. No "A seta gira um quarto para a direita a cada passo, e você vai dar doze passos.", visual do jogo: a roda com a seta para cima e o numeral 12 ao lado, sem nenhum passo dado. No "Depois dos doze passos, para onde ela aponta?", pausa de 3 s: a seta parada para cima.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na quermesse, a roda de brincadeiras tem uma seta. A cada toque do sino, a seta gira um quarto de volta para a direita, no sentido do relógio. [curious] A seta começa para cima, e o sino toca onze vezes. Para onde ela aponta no fim? [short pause] [engaging, energetic, conversational voice] O Dedé girou quarto por quarto e quase se perdeu na conta. A Debinha juntou os toques: quatro, uma volta; oito, duas voltas. Sobram três. [pleased, lively voice] Faça assim: tire as voltas inteiras. Só o que sobra muda a direção. Três quartos: direita, embaixo, esquerda. A seta aponta para a esquerda. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: uma volta tem quatro, tirar voltas e ver o que sobra. [engaging, energetic, conversational voice] A seta gira um quarto para a direita a cada passo, e você vai dar doze passos. [curious] Depois dos doze passos, para onde ela aponta? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 3, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 3 para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles. Todos seguem o plano que o vídeo 3 apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo 4 (“Olho no engano”) mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** A seta gira um quarto para a direita a cada passo, como o ponteiro do relógio. Dê 12 passos. Rever: “No vídeo: quatro quartos fazem uma volta e trazem a seta de volta ao começo.”
2. **Agora outro caso:** Agora são 14 passos. Gire a roda. Pode usar +1 volta. Rever: “No vídeo: tire as voltas inteiras. Só o que sobra muda a direção.”
3. **Agora um desafio:** Cubra o tabuleiro todo com dominós, sem deixar buraco. Rever: “No vídeo: deitado ou em pé, o dominó cobre dois quadradinhos.”

**Verificação da apostila:** Uma seta começa apontando para cima. A cada toque, ela gira um quarto de volta para a direita, no sentido do relógio. Depois de 21 toques, para onde ela aponta? Referência para quem acompanha: Para a direita. Vinte toques são 5 voltas inteiras, e sobra 1 quarto: de cima, a seta vai para a direita.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 4 · Olho no engano: um clique não é uma volta

**Clipe:** `video-33-conferir`

**Na tela:** No "Antes de dormir, a Debinha dá corda na caixinha de música.", quarto da Debinha à noite, com a luz do abajur; ela sentada na cama com a caixinha de música e a chave de corda. Helena à esquerda. No "Ela deu quinze cliques.", Debinha gira a chave, clique por clique. No "Oba, dei quinze voltas na chave!", Debinha fala, comemorando; um balão de pensamento sobre ela com quinze círculos completos; nada mais se mexe. No "Foram quinze voltas mesmo?", pausa de 3 s: nada se mexe. No "Não foram.", a chave em detalhe: quatro cliques, girando para a direita, fecham um círculo completo. No "Quatro, oito, doze: três voltas inteiras.", três círculos completos acendem, um de cada vez; depois, três quartos de mais um círculo. No "Então, antes de contar voltas, junte os quartos de quatro em quatro.", o balão da Debinha some; ela faz cara de descoberta. No "Explique em voz alta para a Debinha a diferença entre um clique e uma volta.", pausa de 3 s: a cena parada nas três voltas e nos três quartos.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Antes de dormir, a Debinha dá corda na caixinha de música. Cada clique gira a chave um quarto de volta. [thoughtful] Ela deu quinze cliques. [interested, animated voice] Oba, dei quinze voltas na chave! [curious] Foram quinze voltas mesmo? [short pause] [reassuring, encouraging voice] Não foram. Cada clique é só um quarto de volta, e são quatro cliques para uma volta inteira. Quinze são os cliques, e não as voltas. [confident, clear, unhurried voice] Quatro, oito, doze: três voltas inteiras. E sobram três cliques, que são três quartos de volta. [engaging, energetic, conversational voice] Então, antes de contar voltas, junte os quartos de quatro em quatro. [upbeat, encouraging voice] Explique em voz alta para a Debinha a diferença entre um clique e uma volta. [short pause] Quando terminar, clique em Concluir aula.
```
