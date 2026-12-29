# Aula 9 · O que se repete na sequência?

**Objetivo observável:** Achar o que fica numa posição distante de uma sequência que se repete, pulando blocos inteiros e olhando a sobra, e explicar por que sobra zero cai no último lugar do bloco.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-09.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A cor do segundo cinquenta

**Clipe:** `video-9-ideia`

**Na tela:** No "O Dedé instalou no quarto uma fita de LED que troca de cor a cada segundo, sempre na mesma ordem: azul, verde, roxo e amarelo.", quarto do Dedé; ele sentado à escrivaninha; acima dela, a fita de LED acende as quatro cores na ordem falada. Helena à esquerda. No "Ele quer programar um efeito para o segundo cinquenta e precisa saber que cor vai estar acesa nessa hora.", o quadro de investigação aparece ao lado da fita, com as áreas Problema, Hipótese e Teste; na área Problema, “segundo 50: ?”. No "Que cor você aposta para o segundo cinquenta?", pausa de 3 s: nada se mexe; a área Hipótese, vazia, pulsa. No "Aposto no azul: cinquenta é um número redondo.", Dedé fala, virado para a fita; na área Hipótese aparece “azul?”; nada mais se mexe. No "Para testar sem esperar cinquenta segundos, ache o bloco que se repete, pule de bloco em bloco e veja quanto sobra.", embaixo da fita, um arco envolve as quatro primeiras cores. No "O bloco tem quatro cores, então os blocos fecham no quatro, no oito, no doze, e assim por diante.", uma reta numerada de 0 a 50; arcos de quatro em quatro acendem até o 48, com o número de blocos contando em cima. No "Do quarenta e oito até o cinquenta, sobram dois segundos: a segunda cor do bloco, o verde.", o trecho do 49 ao 50 acende; acima dele, as duas primeiras cores do bloco, azul e verde, com o verde contornado. No "Dá para escrever tudo numa linha: cinquenta é igual a doze vezes quatro, mais dois.", embaixo da reta, 50 = 12 × 4 + 2; cada número ganha um rótulo curto: blocos, tamanho do bloco, sobra. No "A aposta no azul não resistiu ao teste: número redondo não decide nada, quem decide é a sobra.", Helena de volta; atrás dela, o quadro com “azul?” riscado e “verde” na área Teste. No "Que cor vai aparecer no segundo cinquenta e três?", pausa de 3 s: a reta parada, com os doze blocos e a sobra de dois marcados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé instalou no quarto uma fita de LED que troca de cor a cada segundo, sempre na mesma ordem: azul, verde, roxo e amarelo. [engaging, energetic, conversational voice] Ele quer programar um efeito para o segundo cinquenta e precisa saber que cor vai estar acesa nessa hora. [curious] Que cor você aposta para o segundo cinquenta? [short pause] [confident, clear, unhurried voice] Aposto no azul: cinquenta é um número redondo. [engaging, energetic, conversational voice] Para testar sem esperar cinquenta segundos, ache o bloco que se repete, pule de bloco em bloco e veja quanto sobra. [confident, clear, unhurried voice] O bloco tem quatro cores, então os blocos fecham no quatro, no oito, no doze, e assim por diante. O último que cabe antes do cinquenta fecha no quarenta e oito, depois de doze blocos. Do quarenta e oito até o cinquenta, sobram dois segundos: a segunda cor do bloco, o verde. Dá para escrever tudo numa linha: cinquenta é igual a doze vezes quatro, mais dois. O doze conta os blocos inteiros, o quatro é o tamanho do bloco, e o dois é a sobra, que diz o lugar dentro do bloco. [thoughtful] A aposta no azul não resistiu ao teste: número redondo não decide nada, quem decide é a sobra. [upbeat, encouraging voice] Que cor vai aparecer no segundo cinquenta e três? [short pause] Sobrou um. A sequência recomeça no azul.
```

## Parte 2 · Quando não sobra nada

**Clipe:** `video-9-ideia-1`

**Na tela:** No "No ônibus da excursão, a Debinha pôs a playlist da turma para repetir: são cinco músicas, sempre na mesma ordem.", ônibus da excursão; Debinha e Dedé sentados lado a lado; na tela do celular dela, cinco capas numeradas de 1 a 5. Helena à esquerda. No "A viagem vai durar trinta e cinco músicas. Qual música vai tocar por último, quando o ônibus chegar?", pausa de 3 s: nada se mexe. No "O Dedé contou de cinco em cinco nos dedos: cinco, dez, quinze, até trinta e cinco.", na metade esquerda, uma reta de 0 a 35 com arcos de cinco em cinco; o último arco fecha exatamente no 35, que ganha contorno. No "A Debinha dividiu: trinta e cinco dividido por cinco dá sete, e não sobra nada.", na metade direita, na mesma altura, a folha de contas da Debinha com 35 = 7 × 5 + 0; o 0 ganha contorno. No "Não sobrou nada, então vai tocar a música número zero?", o Zappy aparece no encosto do banco da frente, longe da reta e da conta, e fala. No "Não existe música zero, Zappy. Sobrar zero quer dizer que a música é a primeira do bloco, ou a última?", pausa de 3 s: as duas metades paradas; o 0 da conta pulsa. No "A última.", o último arco da reta do Dedé e o 0 da conta da Debinha acendem juntos; a quinta capa da playlist ganha contorno. No "A contagem do Dedé mostra o porquê, e a divisão da Debinha é mais rápida com números grandes.", embaixo da reta, o rótulo “Mostra o porquê”; embaixo da conta, “Rápida com números grandes”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 9; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”. No "A fila é estrela, círculo e quadrado, e a pergunta é a posição cinquenta e dois.", visual do jogo: a fila de estrela, círculo e quadrado, com a casa 52 vazia, sem nenhum bloco marcado. No "Antes de pular, aposte: a posição cinquenta e dois cai no começo, no meio ou no fim de um bloco?", pausa de 3 s: nenhum bloco é marcado; a casa 52 pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No ônibus da excursão, a Debinha pôs a playlist da turma para repetir: são cinco músicas, sempre na mesma ordem. [curious] A viagem vai durar trinta e cinco músicas. Qual música vai tocar por último, quando o ônibus chegar? [short pause] [engaging, energetic, conversational voice] O Dedé contou de cinco em cinco nos dedos: cinco, dez, quinze, até trinta e cinco. Cada número desses fecha um bloco, então a música trinta e cinco é a última do bloco, a quinta. A Debinha dividiu: trinta e cinco dividido por cinco dá sete, e não sobra nada. [curious] Não sobrou nada, então vai tocar a música número zero? Não existe música zero, Zappy. Sobrar zero quer dizer que a música é a primeira do bloco, ou a última? [short pause] [pleased, lively voice] A última. Resto zero quer dizer que o bloco fechou, então a posição cai no último do bloco. [engaging, energetic, conversational voice] A contagem do Dedé mostra o porquê, e a divisão da Debinha é mais rápida com números grandes. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar o bloco, pular blocos e ver a sobra. [engaging, energetic, conversational voice] A fila é estrela, círculo e quadrado, e a pergunta é a posição cinquenta e dois. [curious] Antes de pular, aposte: a posição cinquenta e dois cai no começo, no meio ou no fim de um bloco? [short pause] [upbeat, encouraging voice] Marque o bloco que se repete e teste sua previsão.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Estrela, círculo, quadrado... Qual fica na posição 52? Primeiro toque no bloco que se repete. Rever: “No vídeo: ache o bloco que se repete, pule de bloco em bloco e veja quanto sobra.”
2. **Agora outro caso:** Agora a posição 57. O bloco já está marcado: pule blocos e escolha o símbolo. Rever: “No vídeo: resto zero quer dizer que o bloco fechou, então a posição cai no último do bloco.”

**Verificação da apostila:** Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 30? Explique. Referência para quem acompanha: quadrado; use o resto da posição na divisão por três, com resto zero indicando o terceiro símbolo.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: par não decide

**Clipe:** `video-9-conferir`

**Na tela:** No "O time de vôlei do Dedé reveza três treinos, um por dia: saque, defesa e ataque, sempre nessa ordem.", quadra da escola; Dedé de camiseta de time segura um calendário de treinos; Debinha quica a bola ao lado. Helena à esquerda. No "O Dedé quer saber o treino do dia vinte e oito.", um balão de pensamento sobre o Dedé: “2 é par → defesa”, “28 é par → defesa”. No "Onde está a falha no raciocínio do Dedé?", pausa de 3 s: nada se mexe. No "O bloco tem três treinos, e não dois.", o calendário de frente; arcos envolvem os dias de três em três: 1 a 3, 4 a 6, e assim por diante. No "O dia vinte e sete fecha nove blocos, então o dia vinte e oito é o primeiro do bloco seguinte: saque.", o arco do 25 ao 27 fecha o nono bloco; o 28 acende no começo do arco seguinte, com o desenho do saque. No "E o dia quatro, que também é par, foi de saque, e não de defesa.", o dia 4 pisca no calendário com o desenho do saque; o rótulo “contraexemplo” aparece ao lado. No "Para achar o lugar dentro de um bloco, divida pelo tamanho do bloco e olhe a sobra.", o balão some; Dedé olha o calendário e faz cara de descoberta; Debinha aponta o dia 4. No "Como você explicaria ao Dedé por que o par ou ímpar não serve para um bloco de três?", pausa de 3 s: a cena parada no calendário com os blocos de três marcados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O time de vôlei do Dedé reveza três treinos, um por dia: saque, defesa e ataque, sempre nessa ordem. O dia primeiro do mês foi de saque. [thoughtful] O Dedé quer saber o treino do dia vinte e oito. Ele pensou: o dia dois foi de defesa, e vinte e oito também é par, então vai ser defesa. [curious] Onde está a falha no raciocínio do Dedé? [short pause] [reassuring, encouraging voice] O bloco tem três treinos, e não dois. Par ou ímpar só decide quando o bloco tem duas coisas; aqui, quem decide é a sobra na divisão por três. [confident, clear, unhurried voice] O dia vinte e sete fecha nove blocos, então o dia vinte e oito é o primeiro do bloco seguinte: saque. [pleased, lively voice] E o dia quatro, que também é par, foi de saque, e não de defesa. Esse caso sozinho já derrubava a regra do par: é um contraexemplo. [engaging, energetic, conversational voice] Para achar o lugar dentro de um bloco, divida pelo tamanho do bloco e olhe a sobra. [upbeat, encouraging voice] Como você explicaria ao Dedé por que o par ou ímpar não serve para um bloco de três? [short pause] Quem decide a posição é o resto.
```
