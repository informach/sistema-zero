# Aula 38 · Ordem, repetição e restrições

**Objetivo observável:** Representar cada jeito de repartir objetos iguais em caixas com nome como uma fila de objetos e separadores, contar as filas escolhendo as posições dos dois separadores (P × (P − 1) ÷ 2) e, quando cada caixa precisa de pelo menos um, reservar um por caixa antes de contar.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-38.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Uma fila para cada jeito

**Clipe:** `video-38-ideia`

**Na tela:** No "No escritório, a Débora vai mandar três caixas de papel sulfite iguais para três salas.", escritório de contabilidade; Débora com três caixas de papel iguais num carrinho; no quadro de avisos, a planta com as salas 1, 2 e 3. Helena à esquerda. No "Se faz tempo que você não conta possibilidades: com objetos iguais, só importa quantos cada sala recebe.", as três caixas iguais lado a lado; sob as salas, “quantas recebe”. No "Escreva cada jeito como uma fila: as caixas de papel são bolinhas, e duas barras separam as salas.", embaixo, a fila ● | ● ● | com as salas 1, 2 e 3 escritas sob os trechos: 1, 2 e 0. No "Cada jeito de repartir vira uma fila de objetos e separadores, e cada fila vira um só jeito.", setas nos dois sentidos entre a fila e o jeito “1, 2, 0”; embaixo, “iguais, com nome, vazia vale”. No "A fila tem três bolinhas e duas barras, cinco posições; as barras também ocupam posição.", cinco posições numeradas; as barras acendem em duas delas; embaixo, 5 × 4 = 20 e 20 ÷ 2 = 10, com “barras iguais: cada fila contada 2 vezes”. No "No quadro, uma decisão.", o quadro de decisão com as três áreas fixas; na área Situação, dois vales iguais e três estagiários desenhados sem nome. No "Três caminhos: três vezes três, nove, cada vale escolhe o estagiário; uma fila de vales e duas barras, duas posições em quatro; ou dar a quem fica mais horas.", na área Caminhos, três cartões: “3 × 3 = 9”, “Vales e barras: 2 lugares em 4”, “Para quem fica mais horas”. No "Qual caminho conta certo, e por quê?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "A fila.", na área Razão: “vales iguais: trocar não muda o jeito”; embaixo, 4 × 3 ÷ 2 = 6; o cartão “3 × 3” ganha o rótulo “conta a troca”. No "Monte em voz alta a fila do jeito em que a terceira sala recebe as três caixas de papel.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a fila de cinco posições vazia ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora vai mandar três caixas de papel sulfite iguais para três salas. Uma sala pode ficar sem nenhuma. [thoughtful] Se faz tempo que você não conta possibilidades: com objetos iguais, só importa quantos cada sala recebe. [confident, clear, unhurried voice] Escreva cada jeito como uma fila: as caixas de papel são bolinhas, e duas barras separam as salas. Bolinha, barra, bolinha, bolinha, barra: a primeira sala recebe uma, a segunda, duas, a terceira, nenhuma. [pleased, lively voice] Cada jeito de repartir vira uma fila de objetos e separadores, e cada fila vira um só jeito. Contar jeitos é contar filas, com uma condição: objetos iguais, salas com nome e sala vazia permitida. [confident, clear, unhurried voice] A fila tem três bolinhas e duas barras, cinco posições; as barras também ocupam posição. Escolha onde vão as barras: cinco vezes quatro, vinte. Mas as barras são iguais, e cada fila foi contada duas vezes: dez jeitos. [thoughtful] No quadro, uma decisão. A Débora vai dar dois vales-refeição extras, iguais, entre três estagiários, e algum pode ficar sem. De quantos jeitos? [engaging, energetic, conversational voice] Três caminhos: três vezes três, nove, cada vale escolhe o estagiário; uma fila de vales e duas barras, duas posições em quatro; ou dar a quem fica mais horas. [curious] Qual caminho conta certo, e por quê? [short pause] [pleased, lively voice] A fila. Os vales são iguais: trocar quem recebe qual não muda o jeito. O nove conta essas trocas; a fila não: quatro vezes três, dividido por dois, seis jeitos. [upbeat, encouraging voice] Monte em voz alta a fila do jeito em que a terceira sala recebe as três caixas de papel. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Pelo menos um em cada

**Clipe:** `video-38-ideia-1`

**Na tela:** No "Na loja, o André separa seis sacos de cimento iguais para três obras de um mesmo cliente.", loja de materiais; André ao lado de seis sacos de cimento iguais; no balcão, a lista de três obras. Débora no balcão com o celular. Helena à esquerda. No "A Débora lista com ordem, pela obra que recebe mais: quatro, um e um, em três arranjos; três, dois e um, em seis; e dois, dois e dois, um só.", na metade esquerda, a lista organizada da Débora: 4,1,1 / 1,4,1 / 1,1,4; os seis arranjos de 3,2,1; e 2,2,2; embaixo, 3 + 6 + 1 = 10. No "O André reserva um saco para cada obra: sobram três.", na metade direita, na mesma altura: um saco cinza em cada obra (“reservado”); embaixo, a fila ● ● ● | | com 5 posições e 5 × 4 ÷ 2 = 10. No "E se fossem doze sacos, com pelo menos um em cada obra?", pausa de 3 s: as duas metades paradas; embaixo, “12 sacos?”. No "A lista fica longa e fácil de esquecer um arranjo.", na esquerda, a lista crescendo para fora do quadro; na direita, “sobram 9, fila de 11 posições”. No "Listar mostra cada jeito e confere a conta, mas cresce depressa.", embaixo da esquerda, “Mostra cada jeito”; embaixo da direita, “Vale para qualquer número: reserve antes de contar”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 38; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar 4 filas”, “Contar sem listar”. No "São cinco objetos iguais em três caixas, e caixa vazia vale.", visual do jogo: as três caixas com “?”, a fila de sete posições vazia e os dois separadores na bandeja. No "Antes de montar, aposte: cinco objetos iguais em três caixas são mais ou menos jeitos que três vezes cinco?", pausa de 3 s: nenhum separador sai da bandeja.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André separa seis sacos de cimento iguais para três obras de um mesmo cliente. Cada obra precisa de pelo menos um. [engaging, energetic, conversational voice] A Débora lista com ordem, pela obra que recebe mais: quatro, um e um, em três arranjos; três, dois e um, em seis; e dois, dois e dois, um só. São dez jeitos. [confident, clear, unhurried voice] O André reserva um saco para cada obra: sobram três. Os três que sobram podem ir para qualquer obra, e agora obra sem saco extra vale. A fila tem três bolinhas e duas barras, cinco posições: dez jeitos de novo. [curious] E se fossem doze sacos, com pelo menos um em cada obra? Qual método você usaria? [short pause] [reassuring, encouraging voice] A lista fica longa e fácil de esquecer um arranjo. A reserva continua curta: sobram nove, a fila tem onze posições, e a conta é a mesma, sem listar. [pleased, lively voice] Listar mostra cada jeito e confere a conta, mas cresce depressa. Reservar e contar a fila vale para qualquer número, se os objetos são iguais e as caixas têm nome: se cada caixa precisa de pelo menos um, reserve um por caixa antes de contar. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: pôr os separadores, listar quatro filas e contar sem listar. [engaging, energetic, conversational voice] São cinco objetos iguais em três caixas, e caixa vazia vale. [curious] Antes de montar, aposte: cinco objetos iguais em três caixas são mais ou menos jeitos que três vezes cinco? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Monte 4 filas diferentes: toque num separador e depois numa posição. Rever: “No vídeo: cada jeito de repartir vira uma fila de objetos e separadores.”
2. **Agora outro caso:** Agora 9 objetos, com pelo menos 1 em cada caixa. Monte uma fila com os 2 separadores. Rever: “No vídeo: se cada caixa precisa de pelo menos um, reserve um por caixa antes de contar.”

**Verificação da apostila:** Distribua 4 objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem? Referência para quem acompanha: Objetos e dois separadores: escolher duas posições em 6, total 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: os plantões da equipe

**Clipe:** `video-38-conferir`

**Na tela:** No "A Débora monta a escala de fim de ano: dez plantões extras iguais para ela e duas colegas, e cada uma faz pelo menos um.", escritório; Débora com a planilha da escala aberta; André na porta, com a mochila do cursinho. Helena à esquerda. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “10 plantões iguais, 3 pessoas.” 2. “Cada jeito: 10 plantões e 2 barras.” 3. “12 posições: 12 × 11 ÷ 2.” 4. “66 jeitos.”. No "Releia a regra da escala e procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas; a regra “pelo menos 1 para cada” em destaque na planilha. No "A linha dois deixa as barras lado a lado, e barra encostada em barra é uma pessoa sem plantão.", na fila da linha 2, duas barras encostadas acendem com o rótulo “pessoa sem plantão”; a linha 2 ganha contorno. No "A Débora reescreveu a linha dois: reservo um plantão para cada pessoa, e sobram sete; cada jeito é uma fila de sete plantões e duas barras.", Débora risca a linha 2 e escreve “Reservo 1 para cada: sobram 7. Fila de 7 plantões e 2 barras: 9 × 8 ÷ 2 = 36.”; André confere da porta. No "O limite: a conta vale porque os plantões são iguais e as pessoas não.", embaixo, “plantões iguais, pessoas com nome”. No "Diga em voz alta como fica a conta se cada pessoa precisar de pelo menos dois plantões.", pausa de 3 s: a solução reescrita parada, com a fila de sete plantões e duas barras embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora monta a escala de fim de ano: dez plantões extras iguais para ela e duas colegas, e cada uma faz pelo menos um. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: são dez plantões iguais e três pessoas. Dois: cada jeito é uma fila de dez plantões e duas barras. Três: a fila tem doze posições, doze vezes onze, dividido por dois. Quatro: são sessenta e seis jeitos de montar a escala. [curious] Releia a regra da escala e procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha dois deixa as barras lado a lado, e barra encostada em barra é uma pessoa sem plantão. A conta da linha três está certa para outra pergunta: com caixa vazia valendo. A escala pede pelo menos um para cada. [pleased, lively voice] A Débora reescreveu a linha dois: reservo um plantão para cada pessoa, e sobram sete; cada jeito é uma fila de sete plantões e duas barras. A fila tem nove posições: nove vezes oito, dividido por dois, trinta e seis jeitos. [confident, clear, unhurried voice] O limite: a conta vale porque os plantões são iguais e as pessoas não. Se cada plantão tivesse data diferente, seria outra contagem. [upbeat, encouraging voice] Diga em voz alta como fica a conta se cada pessoa precisar de pelo menos dois plantões. [short pause] Quando terminar, clique em Concluir aula.
```
