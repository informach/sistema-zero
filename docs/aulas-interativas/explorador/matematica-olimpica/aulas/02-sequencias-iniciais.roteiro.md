# Aula 2 · Blocos repetidos e sequências que crescem

**Objetivo observável:** Contar os saltos entre dois números de uma sequência e achar uma figura distante pelo bloco que se repete.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-02.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Entre os números ficam os saltos

**Clipe:** `video-2-ideia`

**Na tela:** No "A Debinha inventou um jogo.", Helena e Debinha apresentam a escada numerada com o sapinho no degrau 1. No "Ele começa no degrau um.", o sapinho pousa no 3, no 5 e no 7. Destacar o 1 e os pousos. No "Do primeiro número até o quarto, quantos pulos o sapinho deu?", pausa de 3 s: os quatro números acesos e os arcos apagados. No "Um, três, cinco, sete: quatro pulos!", o Zappy aparece no canto de cima, longe dos degraus e dos arcos, e fala; os arcos continuam apagados. No "Boa tentativa, Zappy.", o degrau 1 fica cinza. No "Um pulo até o três, outro até o cinco, outro até o sete: três pulos.", cada arco acende quando é contado. No "Entre quatro números cabem três pulos, sempre um a menos.", os três arcos acesos. No "É igual aos dedos da mão: são cinco dedos e quatro espacinhos entre eles.", desenho de 2 a 3 s: uma mão aberta com os quatro espacinhos entre os dedos destacados. No "Abra a sua mão e conte os espacinhos entre os dedos.", pausa de 3 s: a mão desenhada parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha inventou um jogo. O sapinho dela pula de dois em dois degraus numa escada de brinquedo. [confident, clear, unhurried voice] Ele começa no degrau um. Pula para o três, depois para o cinco e para o sete. [curious] Do primeiro número até o quarto, quantos pulos o sapinho deu? [short pause] [interested, animated voice] Um, três, cinco, sete: quatro pulos! [engaging, energetic, conversational voice] Boa tentativa, Zappy. Mas olha só: o sapo já estava no um. Para começar ali, ele não deu pulo nenhum. [confident, clear, unhurried voice] Um pulo até o três, outro até o cinco, outro até o sete: três pulos. [pleased, lively voice] Entre quatro números cabem três pulos, sempre um a menos. [engaging, energetic, conversational voice] É igual aos dedos da mão: são cinco dedos e quatro espacinhos entre eles. [upbeat, encouraging voice] Abra a sua mão e conte os espacinhos entre os dedos. [short pause] Quatro espaços entre os cinco dedos!
```

## Parte 2 · O bloco que volta

**Clipe:** `video-2-ideia-1`

**Na tela:** No "Para seguir uma fila de números, a gente conta os pulos.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "O Dedé está pendurando bandeirinhas para a festa junina: vermelha, amarela, azul, vermelha, amarela, azul.", quintal com um barbante esticado; o Dedé pendura as bandeirinhas na ordem falada. Helena à esquerda. No "Repare no pedacinho que volta: vermelha, amarela, azul.", um arco envolve cada grupo de três bandeirinhas. No "Qual vai ser a cor da bandeirinha número doze?", pausa de 3 s: um lugar vazio com o numeral 12 pulsa no fim do barbante. No "Dá para descobrir sem pendurar todas.", as bandeirinhas azuis ganham os numerais 3, 6 e 9. No "Contando de três em três: três, seis, nove, doze.", os numerais acendem na contagem e o 12 se liga às azuis. No "Então a bandeirinha doze é azul.", o lugar 12 recebe uma bandeirinha azul. No "Agora é a sua vez, com o sapo.", fusão para o palco do jogo da aula 2: a reta de casas numeradas e o sapo no 5. No "O cinco já é o primeiro número. Onde o sapo vai parar para completar a quarta casa da fila?", pausa de 3 s: o sapo parado no 5; nenhum arco desenhado.

**Fala para ElevenLabs:**

```text
[thoughtful] Para seguir uma fila de números, a gente conta os pulos. [upbeat, welcoming voice] O Dedé está pendurando bandeirinhas para a festa junina: vermelha, amarela, azul, vermelha, amarela, azul. [engaging, energetic, conversational voice] Repare no pedacinho que volta: vermelha, amarela, azul. É um bloco de três. [curious] A fila vai crescer muito. Qual vai ser a cor da bandeirinha número doze? [short pause] [engaging, energetic, conversational voice] Dá para descobrir sem pendurar todas. Olha onde fica a azul: no três, no seis, no nove. Ela fecha cada bloco. [confident, clear, unhurried voice] Contando de três em três: três, seis, nove, doze. O doze também fecha um bloco. [pleased, lively voice] Então a bandeirinha doze é azul. [upbeat, encouraging voice] Agora é a sua vez, com o sapo. Ele está no cinco e pula de três em três. [curious] O cinco já é o primeiro número. Onde o sapo vai parar para completar a quarta casa da fila? [short pause] [upbeat, encouraging voice] Toque no mais três para cada pulo. Quando a fila estiver cheia, escolha o número onde o sapo parou. Depois, nas figuras, toque no primeiro grupo que se repete. Que figura fica no lugar trinta? Lembre das bandeirinhas. Conte de três em três.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Leve o sapo até o 4º número: toque em +3 a cada pulo. Rever: “No vídeo: entre quatro números cabem três pulos, sempre um a menos.”
2. **Agora outro caso:** Que figuras formam o bloco que se repete? Toque nelas. Rever: “No vídeo: contando de três em três: três, seis, nove, doze. O doze também fecha um bloco.”

**Verificação da apostila:** A fila repete estrela, círculo, quadrado. Qual figura fica no lugar número 9? Conte como você descobriu. Referência para quem acompanha: O quadrado fecha cada bloco de três: fica no 3, no 6 e no 9.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: dois tipos, três no bloco

**Clipe:** `video-2-conferir`

**Na tela:** No "A Debinha fez um colar: estrela, bola, bola, estrela, bola, bola.", Debinha à mesa com o colar estendido; Dedé ao lado. Helena à esquerda. No "O bloco tem duas contas: estrela e bola!", Dedé fala, olhando o colar com cara de certeza; nada mais se mexe. No "O Dedé tem razão?", pausa de 3 s: nada se mexe. No "Tem dois tipos de conta, é verdade.", um arco envolve cada grupo de três contas, uma de cada vez. No "Então, para achar o bloco, procure onde a fila recomeça igual, e não quantos tipos de figura aparecem.", os arcos parados; Dedé faz cara de descoberta. No "Bata palmas com a gente. Uma palma para cada pecinha do colar. Três palmas, uma pausa e mais três palmas.", pausa de 5 s: as contas acendem uma a uma, no ritmo das palmas da Helena.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha fez um colar: estrela, bola, bola, estrela, bola, bola. [interested, animated voice] O bloco tem duas contas: estrela e bola! [curious] O Dedé tem razão? [short pause] [reassuring, encouraging voice] Tem dois tipos de conta, é verdade. Mas o pedaço que volta tem três: estrela, bola, bola. [engaging, energetic, conversational voice] Então, para achar o bloco, procure onde a fila recomeça igual, e não quantos tipos de figura aparecem. [upbeat, encouraging voice] Bata palmas com a gente. Uma palma para cada pecinha do colar. Três palmas, uma pausa e mais três palmas. [short pause] Cada grupo de três pecinhas ganhou três palmas!
```
