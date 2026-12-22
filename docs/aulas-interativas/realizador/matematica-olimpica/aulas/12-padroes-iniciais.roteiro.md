# Aula 12 · Padrões em números, tabelas e desenhos

**Objetivo observável:** Achar o elemento de uma posição num padrão que se repete escrevendo a posição como n = k · q + r, reconhecer que resto zero corresponde ao último elemento do bloco e justificar que posições cuja diferença é múltiplo do tamanho do bloco têm o mesmo elemento.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-12.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O treino do dia vinte e oito

**Clipe:** `video-12-ideia`

**Na tela:** No "A academia da Débora alterna quatro treinos, um por dia: perna, costas, peito e ombro.", apartamento da Débora; ela com a ficha da academia presa na geladeira: Perna, Costas, Peito, Ombro, e o calendário do mês ao lado. Helena à esquerda. No "Agrupe os dias em blocos de quatro.", o calendário ganha faixas de 4 em 4 dias; embaixo: n = 4q + r; sob cada letra, o nome: “o dia”, “blocos inteiros”, “o que sobra, de 0 a 3”. No "Pelo resto, que treino cai no dia trinta e um?", pausa de 3 s: o dia 31 pisca no calendário; a notação parada. No "Trinta e um é quatro vezes sete, mais três: sobra três, o terceiro treino, peito.", ao lado: 31 = 4 · 7 + 3; o dia 31 ganha a cor do treino de peito. No "Sobra zero, então o dia vinte e oito volta ao primeiro treino?", o Zappy aparece no canto do calendário, longe do dia 28, que mostra “28 = 4 · 7 + 0”. No "Boa tentativa, Zappy.", o sétimo bloco acende do dia 25 ao 28; o 28 ganha a cor do ombro; o 29 ganha a cor da perna, com a etiqueta “recomeça”. No "A condição: o bloco começa no dia um.", a etiqueta “o bloco começa no dia 1” sob a notação. No "Diga em voz alta o treino da Débora no dia quarenta, pelo resto.", pausa de 3 s: volta à geladeira com o calendário, a notação e o dia 28 marcado, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A academia da Débora alterna quatro treinos, um por dia: perna, costas, peito e ombro. O dia um do plano foi de perna. Ela quer saber o treino de um dia qualquer sem contar no dedo. [confident, clear, unhurried voice] Agrupe os dias em blocos de quatro. Escreva o dia como n igual a quatro q mais r: q é o número de blocos inteiros, e r, o que sobra, de zero a três. Somar um bloco inteiro não muda o r: só o resto decide: blocos inteiros não mudam o elemento. [curious] Pelo resto, que treino cai no dia trinta e um? [short pause] [confident, clear, unhurried voice] Trinta e um é quatro vezes sete, mais três: sobra três, o terceiro treino, peito. [curious] Sobra zero, então o dia vinte e oito volta ao primeiro treino? [reassuring, encouraging voice] Boa tentativa, Zappy. Sobra zero quer dizer que o dia vinte e oito fecha o sétimo bloco: é o quarto dia dele, ombro. A perna volta no dia vinte e nove. Resto zero não é o começo do bloco: é o último elemento dele. [thoughtful] A condição: o bloco começa no dia um. Se o plano começasse noutro dia, a conta seria pela distância até o começo. [upbeat, encouraging voice] Diga em voz alta o treino da Débora no dia quarenta, pelo resto. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Contar de bloco em bloco ou olhar a diferença

**Clipe:** `video-12-ideia-1`

**Na tela:** No "No cursinho do André, as revisões de sábado alternam três áreas: matemática, natureza e linguagens.", sala do cursinho; no mural, o calendário de revisões: M, N, L repetidos; o sábado 10 marcado com M. André e Débora nas carteiras. Helena à esquerda. No "A Débora conta de três em três a partir do sábado dez, sempre matemática, até o trinta e quatro.", metade esquerda: a contagem da Débora, saltos de 3 a partir do 10 até o 34, todos com M; o 35 com N. No "O André olha a diferença: do dez ao trinta e cinco são vinte e cinco sábados, três vezes oito, mais um.", metade direita, os mesmos dados: 35 − 10 = 25 = 3 · 8 + 1; “anda 1: M → N”. No "Contar de bloco em bloco mostra cada passo e não erra, mas cresce com a distância.", embaixo da esquerda, o rótulo “Mostra cada bloco”; embaixo da direita, “Vai direto: divide a diferença por 3”. No "No quadro de decisão, o escritório da Débora faz cópias de segurança em rodízio de três discos, um por dia.", quadro de decisão. Situação: “Discos A, B, C em rodízio; dia 33 e dia 3”. Caminhos: “Diferença múltipla de 3?”, “Os dois terminam em 3”, “Olhar a etiqueta hoje”. No "Qual caminho decide se é o mesmo disco?", pausa de 3 s: os três caminhos parados, sem marca. No "A diferença: trinta é três vezes dez, blocos inteiros: o mesmo disco.", em Razão: 33 − 3 = 30 = 3 · 10; ao lado, “13 e 3: diferença 10, não é múltiplo de 3” riscando o atalho. No "Agora é a sua vez.", fusão para o palco do jogo da aula 12; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”. No "Estrela, círculo, quadrado, e a pergunta é a posição vinte e quatro.", visual do jogo: a fila com estrela, círculo, quadrado repetidos e o cartão da posição 24 coberto ao longe. No "Antes de pular, aposte: até a posição vinte e quatro, cabem sete, oito ou nove blocos de três inteiros?", pausa de 3 s: nenhum bloco é marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No cursinho do André, as revisões de sábado alternam três áreas: matemática, natureza e linguagens. O sábado dez foi de matemática. Que área cai no sábado trinta e cinco? [engaging, energetic, conversational voice] A Débora conta de três em três a partir do sábado dez, sempre matemática, até o trinta e quatro. O trinta e cinco vem depois: natureza. O André olha a diferença: do dez ao trinta e cinco são vinte e cinco sábados, três vezes oito, mais um. Blocos inteiros não mudam a área; sobra um, e ela anda uma: natureza. [pleased, lively voice] Contar de bloco em bloco mostra cada passo e não erra, mas cresce com a distância. A diferença vai direto, para qualquer sábado, desde que se divida pelo tamanho do bloco. [engaging, energetic, conversational voice] No quadro de decisão, o escritório da Débora faz cópias de segurança em rodízio de três discos, um por dia. O disco do dia trinta e três é o mesmo do dia três? Os caminhos: ver se a diferença é múltiplo de três; sim, porque os dois terminam em três; ou olhar a etiqueta hoje. [curious] Qual caminho decide se é o mesmo disco? [short pause] [pleased, lively voice] A diferença: trinta é três vezes dez, blocos inteiros: o mesmo disco. O último algarismo engana: treze e três terminam em três, e dez não é múltiplo de três. A etiqueta responde outra pergunta. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar o bloco, pular blocos e ver a sobra. [engaging, energetic, conversational voice] Estrela, círculo, quadrado, e a pergunta é a posição vinte e quatro. [curious] Antes de pular, aposte: até a posição vinte e quatro, cabem sete, oito ou nove blocos de três inteiros? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Estrela, círculo, quadrado... Qual fica na posição 24? Primeiro toque no bloco que se repete. Rever: “No vídeo: resto zero não é o começo do bloco: é o último elemento dele.”
2. **Agora outro caso:** Agora a posição 46. O bloco já está marcado: pule blocos e escolha o símbolo. Rever: “No vídeo: só o resto decide: blocos inteiros não mudam o elemento.”

**Verificação da apostila:** Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 30? Explique. Referência para quem acompanha: quadrado; use o resto da posição na divisão por três, com resto zero indicando o terceiro símbolo.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o boleto de trinta em trinta dias

**Clipe:** `video-12-conferir`

**Na tela:** No "Um cliente do escritório paga um boleto que vence a cada trinta dias.", escritório de contabilidade; Débora com o boleto “vence a cada 30 dias” e o calendário da semana; André ao lado. Helena à esquerda. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Vence a cada 30 dias.” 2. “Este venceu na segunda.” 3. “30 dias fecham as semanas.” 4. “O próximo, na segunda.”. No "Divida trinta pelo tamanho do bloco da semana e procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha três.", ao lado da linha 3: 30 = 7 · 4 + 2; no calendário, 4 semanas se fecham e mais 2 dias levam da segunda à quarta; a linha 3 ganha contorno. No "O dia da semana só se repete quando a distância é múltiplo de sete.", embaixo, a etiqueta “mesmo dia da semana: distância múltipla de 7”. No "A Débora reescreveu as linhas três e quatro: trinta é sete vezes quatro, mais dois; o próximo vence dois dias da semana depois, na quarta-feira.", Débora risca as linhas 3 e 4 e escreve “30 = 7 · 4 + 2: o próximo vence na quarta.”; André confere no calendário. No "Diga em voz alta de quantos em quantos dias o boleto teria de vencer para cair sempre na segunda.", pausa de 3 s: a solução reescrita parada, com a conta embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Um cliente do escritório paga um boleto que vence a cada trinta dias. O deste mês venceu numa segunda-feira, e a Débora vai avisar o dia do próximo. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: o boleto vence a cada trinta dias. Dois: o deste mês venceu numa segunda-feira. Três: trinta dias é um mês, e o mês fecha as semanas. Quatro: o próximo vence de novo numa segunda. [curious] Divida trinta pelo tamanho do bloco da semana e procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha três. A semana é um bloco de sete dias, e trinta é sete vezes quatro, mais dois. As quatro semanas inteiras não mudam o dia; os dois que sobram, mudam: o próximo vence numa quarta. A linha três usou, sem dizer, que trinta é múltiplo de sete. [confident, clear, unhurried voice] O dia da semana só se repete quando a distância é múltiplo de sete. Com trinta dias, cada vencimento anda dois dias da semana. [pleased, lively voice] A Débora reescreveu as linhas três e quatro: trinta é sete vezes quatro, mais dois; o próximo vence dois dias da semana depois, na quarta-feira. [upbeat, encouraging voice] Diga em voz alta de quantos em quantos dias o boleto teria de vencer para cair sempre na segunda. [short pause] Quando terminar, clique em Concluir aula.
```
