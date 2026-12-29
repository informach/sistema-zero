# Aula 3 · Do desenho à generalização

**Objetivo observável:** Achar o símbolo de uma posição distante escrevendo a posição como o tamanho do bloco vezes q mais r, dizer o que q e r contam e explicar por que o resto zero indica o último símbolo do bloco, seja qual for a ordem.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-03.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Do desenho à regra: n igual a quatro q mais r

**Clipe:** `video-3-ideia`

**Na tela:** No "O Dedé está criando um chefão para o jogo dele no Estúdio.", quarto do Dedé; ele sentado à escrivaninha; no notebook, o chefão do jogo com quatro ícones de golpe em fila. Helena à esquerda. No "Quem joga precisa prever o golpe da posição trinta para se defender a tempo.", o quadro de investigação aparece ao lado do notebook com as três áreas fixas; na área Problema, “golpe 30?”. No "Como achar o golpe trinta sem desenhar trinta golpes?", pausa de 3 s: nada se mexe; a área Hipótese, vazia, pulsa. No "A hipótese do Dedé: dividir a posição por quatro, o tamanho do bloco, e olhar o que sobra.", na área Hipótese: “30 ÷ 4, e o que sobra?”. No "Para testar, ele desenhou os oito primeiros golpes, dois blocos inteiros.", na área Teste, os oito primeiros golpes em fila, numerados de 1 a 8, com uma moldura em cada bloco de quatro; o 5 acende junto do 1. No "Toda posição pode ser escrita como n igual a quatro vezes q mais r.", embaixo da fila, n = 4q + r; sob o q, “blocos inteiros”; sob o r, “lugar no bloco seguinte, de 0 a 3”. No "Trinta é quatro vezes sete mais dois: sete blocos inteiros e mais dois golpes.", a notação vira 30 = 4 · 7 + 2; sete molduras de bloco se empilham, compactas; o segundo ícone, o soco, acende. No "E a última casa do número não serve de atalho: catorze e vinte e quatro terminam em quatro, mas o catorze cai no soco, e o vinte e quatro, no giro.", Helena de frente; ao lado dela, 14 = 4 · 3 + 2 e 24 = 4 · 6 + 0, cada um com o golpe dele; o 4 final dos dois números pisca e é riscado. No "Diga em voz alta qual golpe cai na posição quarenta e um e explique a conta com quociente e resto.", pausa de 3 s: volta ao quadro com a fila e a notação, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está criando um chefão para o jogo dele no Estúdio. O chefão repete sempre quatro golpes, na mesma ordem: pulo, soco, escudo e giro. [engaging, energetic, conversational voice] Quem joga precisa prever o golpe da posição trinta para se defender a tempo. [curious] Como achar o golpe trinta sem desenhar trinta golpes? [short pause] [thoughtful] A hipótese do Dedé: dividir a posição por quatro, o tamanho do bloco, e olhar o que sobra. [confident, clear, unhurried voice] Para testar, ele desenhou os oito primeiros golpes, dois blocos inteiros. O golpe cinco é pulo de novo, porque cinco é um bloco inteiro e mais um. Toda posição pode ser escrita como n igual a quatro vezes q mais r. O q conta os blocos inteiros, e o r diz o lugar dentro do bloco seguinte. Trinta é quatro vezes sete mais dois: sete blocos inteiros e mais dois golpes. O golpe trinta é o segundo do bloco, o soco. [thoughtful] E a última casa do número não serve de atalho: catorze e vinte e quatro terminam em quatro, mas o catorze cai no soco, e o vinte e quatro, no giro. [upbeat, encouraging voice] Diga em voz alta qual golpe cai na posição quarenta e um e explique a conta com quociente e resto. [short pause] Quarenta e um é quatro vezes dez mais um. O bloco recomeça com o pulo.
```

## Parte 2 · Resto zero: o fim do bloco

**Clipe:** `video-3-ideia-1`

**Na tela:** No "A Debinha monta a playlist do intervalo para a rádio da escola.", quarto da Debinha; ela à escrivaninha com o notebook aberto na playlist; Dedé sentado na cama. Helena à esquerda. No "Ele contou de três em três, marcando o fim de cada bloco: três, seis, nove, até trinta e três.", na metade esquerda, a contagem do Dedé: 3, 6, 9, … 33, cada número sob uma moldura de bloco terminada no ícone do samba. No "A Debinha escreveu trinta e três igual a três vezes onze mais zero.", na metade direita, na mesma altura, 33 = 3 · 11 + 0, com “blocos inteiros” sob o 11 e “lugar no bloco” sob o 0. No "Resto zero, então toca a música zero, antes do funk?", o Zappy aparece no canto de cima da metade esquerda, longe do zero da conta, e fala. No "Resto zero quer dizer a primeira música de um bloco novo ou a última de um bloco?", pausa de 3 s: as duas metades paradas; o 0 da Debinha pulsa. No "A última.", o 0 acende; na fila, a última música do 11º bloco ganha contorno, e o rótulo “fecha o bloco” aparece. No "A Debinha escreveu a solução em linhas e conferiu a linha três com uma posição pequena: a posição três também tem resto zero, e a terceira música é o samba.", solução em linhas numeradas: 1. “O bloco tem 3 músicas.” 2. “33 = 3 · 11 + 0.” 3. “Resto zero: fecha o bloco, é a última.” 4. “Samba.” A linha 3 ganha contorno, com 3 = 3 · 1 + 0 ao lado. No "A contagem do Dedé mostra cada bloco, mas fica longa com posições grandes.", embaixo da contagem, o rótulo “Mostra cada bloco”; embaixo da conta, “Qualquer posição, se o bloco se repete”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 3; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”. No "Estrela, círculo, quadrado, e o bloco se repete.", visual do jogo: a fila das posições 1 a 9 com estrela, círculo e quadrado, e o cartão da posição 38 coberto ao longe. No "Antes de pular blocos, aposte: a posição trinta e oito cai no começo, no meio ou no fim de um bloco?", pausa de 3 s: nenhum bloco é pulado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha monta a playlist do intervalo para a rádio da escola. Três músicas se repetem, na ordem: funk, rock e samba. O Dedé quer saber qual toca na posição trinta e três. [engaging, energetic, conversational voice] Ele contou de três em três, marcando o fim de cada bloco: três, seis, nove, até trinta e três. Deu onze blocos inteiros, e cada bloco termina no samba. A Debinha escreveu trinta e três igual a três vezes onze mais zero. [curious] Resto zero, então toca a música zero, antes do funk? Olha só, Zappy: não existe música zero. Resto zero quer dizer a primeira música de um bloco novo ou a última de um bloco? [short pause] [pleased, lively voice] A última. Resto zero quer dizer que a posição fecha um bloco: ela é a última do bloco, seja qual for a ordem das músicas. [confident, clear, unhurried voice] A Debinha escreveu a solução em linhas e conferiu a linha três com uma posição pequena: a posição três também tem resto zero, e a terceira música é o samba. [thoughtful] A contagem do Dedé mostra cada bloco, mas fica longa com posições grandes. A conta da Debinha vale para qualquer posição, desde que o bloco se repita sempre igual desde o começo. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar o bloco, pular blocos e ver a sobra. [engaging, energetic, conversational voice] Estrela, círculo, quadrado, e o bloco se repete. A pergunta é a posição trinta e oito. [curious] Antes de pular blocos, aposte: a posição trinta e oito cai no começo, no meio ou no fim de um bloco? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Qual símbolo fica na posição 38? Primeiro toque no bloco que se repete. Rever: “No vídeo: o q conta os blocos inteiros, e o r diz o lugar dentro do bloco seguinte.”
2. **Agora outro caso:** Agora o bloco começa no círculo. Qual símbolo fica na posição 42? Rever: “No vídeo: resto zero quer dizer que a posição fecha um bloco.”

**Verificação da apostila:** Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 30? Explique. Referência para quem acompanha: quadrado; use o resto da posição na divisão por três, com resto zero indicando o terceiro símbolo.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: onde termina o bloco

**Clipe:** `video-3-conferir`

**Na tela:** No "No treino de vôlei, o Dedé segue uma ficha que repete cinco exercícios, um por dia: corrida, prancha, agachamento, flexão e alongamento.", quadra da escola; Dedé de camiseta de time com a ficha de treino na mão; Debinha alongando perto da arquibancada. Helena à esquerda. No "Quero achar o exercício do dia vinte e três sem contar no dedo.", Dedé fala, batendo a caneta na ficha de treino; nada mais se mexe. No "Ele escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “O bloco tem 5 exercícios.” 2. “4 blocos de 5 chegam ao 20; sobram 3.” 3. “O 20 é corrida, então o 23 é flexão.”. No "Qual linha tem a falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha três.", a linha 3 ganha contorno; ao lado, a fila dos dias 1 a 5 com o 5 no alongamento e o rótulo “fecha o bloco”. No "Então o dia vinte, que fecha o quarto bloco, também é alongamento.", a fila dos dias 20 a 23: alongamento, corrida, prancha e agachamento, acesos um de cada vez. No "O Dedé refez a linha três: vinte e três é cinco vezes quatro mais três, o terceiro do bloco, agachamento.", Dedé risca a linha 3 e escreve 23 = 5 · 4 + 3; a resposta troca flexão por agachamento; Debinha faz sinal de positivo. No "Qual é o exercício do dia trinta e dois?", pausa de 3 s: a cena parada na solução corrigida, com a fila ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No treino de vôlei, o Dedé segue uma ficha que repete cinco exercícios, um por dia: corrida, prancha, agachamento, flexão e alongamento. [confident, clear, unhurried voice] Quero achar o exercício do dia vinte e três sem contar no dedo. [engaging, energetic, conversational voice] Ele escreveu em linhas. Linha um: o bloco tem cinco exercícios. Linha dois: quatro blocos de cinco chegam ao vinte, e sobram três. Linha três: o dia vinte é corrida, então o vinte e três é flexão. [curious] Qual linha tem a falha? [short pause] [reassuring, encouraging voice] A linha três. Tratar o dia vinte como o começo de um bloco é um engano comum na fronteira. O critério é conferir com uma posição pequena que também fecha um bloco: o dia cinco é alongamento. [confident, clear, unhurried voice] Então o dia vinte, que fecha o quarto bloco, também é alongamento. O vinte e um é corrida, o vinte e dois, prancha, e o vinte e três, agachamento. [pleased, lively voice] O Dedé refez a linha três: vinte e três é cinco vezes quatro mais três, o terceiro do bloco, agachamento. [upbeat, encouraging voice] Qual é o exercício do dia trinta e dois? Olhe a sequência e pense no quociente e no resto. [short pause] Trinta e dois é seis vezes cinco mais dois. O segundo exercício é a prancha.
```
