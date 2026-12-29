# Aula 24 · Fatores, primos, representações e relações

**Objetivo observável:** Representar dois períodos pela decomposição em primos, achar o primeiro encontro como o mínimo múltiplo comum (cada primo com o maior expoente), justificar que todo encontro é múltiplo dele e reconhecer quando o produto dos períodos não é o primeiro encontro.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-24.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Dois fornecedores, um pátio

**Clipe:** `video-24-ideia`

**Na tela:** No "Na loja, o fornecedor de cimento entrega a cada vinte e um dias, e o de areia a cada trinta e cinco.", loja de materiais; André de uniforme no pátio com a prancheta; dois caminhões desenhados: “cimento: 21 dias” e “areia: 35 dias”. Helena à esquerda. No "Se faz tempo que você não fatora: primo é o número que só se divide por um e por ele mesmo, como dois, três, cinco e sete.", embaixo: “primos: 2, 3, 5, 7, 11…”; 21 = 3 · 7 e 35 = 5 · 7, cada fator num quadradinho. No "Um dia de encontro é múltiplo dos dois períodos, então tem na decomposição os fatores de cada um: o três, o cinco e o sete.", um dia de encontro t com os quadradinhos 3, 5 e 7 dentro; o 7 compartilhado contornado uma vez. No "Três vezes cinco vezes sete, cento e cinco, é o mínimo múltiplo comum, o MMC: o menor múltiplo dos dois.", ao lado: MMC(21, 35) = 3 · 5 · 7 = 105; “todo encontro é múltiplo do MMC”, com contorno verde; “começam juntos” sublinhado. No "No quadro de decisão: a Débora fecha o caixa do escritório a cada quatro dias e faz o backup a cada catorze.", o quadro de decisão com as três áreas fixas; na área Situação: “Caixa a cada 4 dias; backup a cada 14. Hoje, os dois.”. No "Três caminhos: decompor e pegar cada primo com o maior expoente; multiplicar quatro por catorze; ou achar o maior divisor comum, dois.", pausa de 3 s: na área Caminhos: “4 = 2², 14 = 2 · 7: 2² · 7”, “4 · 14 = 56”, “o maior divisor comum: 2”. No "Decompor: dois ao quadrado vezes sete, vinte e oito dias.", na área Razão: “O encontro leva cada primo com o maior expoente: 2² · 7 = 28.”; o primeiro cartão com contorno. No "Diga em voz alta, pela decomposição, quando entregas de dez e de vinte e cinco dias coincidem.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a decomposição ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o fornecedor de cimento entrega a cada vinte e um dias, e o de areia a cada trinta e cinco. Hoje os dois caminhões chegaram juntos, e o André quer reservar o pátio para a próxima vez. [confident, clear, unhurried voice] Se faz tempo que você não fatora: primo é o número que só se divide por um e por ele mesmo, como dois, três, cinco e sete. Todo inteiro maior que um é, de um jeito só, um produto de primos: vinte e um é três vezes sete; trinta e cinco, cinco vezes sete. Um dia de encontro é múltiplo dos dois períodos, então tem na decomposição os fatores de cada um: o três, o cinco e o sete. O sete comum entra uma vez só. [pleased, lively voice] Três vezes cinco vezes sete, cento e cinco, é o mínimo múltiplo comum, o MMC: o menor múltiplo dos dois. Todo encontro é múltiplo do mínimo múltiplo comum, para períodos inteiros positivos que começam juntos. [thoughtful] No quadro de decisão: a Débora fecha o caixa do escritório a cada quatro dias e faz o backup a cada catorze. Hoje fez os dois. Quando faz os dois no mesmo dia de novo? [curious] Três caminhos: decompor e pegar cada primo com o maior expoente; multiplicar quatro por catorze; ou achar o maior divisor comum, dois. Qual responde? [short pause] [pleased, lively voice] Decompor: dois ao quadrado vezes sete, vinte e oito dias. O produto, cinquenta e seis, também é encontro, mas conta o dois comum duas vezes. E o divisor comum responde outra pergunta. [upbeat, encouraging voice] Diga em voz alta, pela decomposição, quando entregas de dez e de vinte e cinco dias coincidem. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Listar ou decompor

**Clipe:** `video-24-ideia-1`

**Na tela:** No "No cursinho, o André montou o cronograma de revisões: matemática a cada dezoito dias e química a cada vinte e sete.", sala do cursinho; André e Débora numa carteira com o cronograma no caderno: “Mat: 18 dias · Quím: 27 dias”. Helena à esquerda. No "A Débora lista: dezoito, trinta e seis, cinquenta e quatro; vinte e sete, cinquenta e quatro.", na metade esquerda, as listas da Débora: 18, 36, 54 e 27, 54; o 54 aceso nas duas. No "O André decompõe: dezoito é dois vezes três ao quadrado, e vinte e sete é três ao cubo.", na metade direita, na mesma altura: 18 = 2 · 3², 27 = 3³ e MMC = 2 · 3³ = 54, com o maior expoente de cada primo contornado. No "E com revisões a cada oitenta e oito e a cada cento e vinte dias?", pausa de 3 s: as duas metades paradas; embaixo, “88 e 120?”. No "A lista mostra cada encontro e não erra, mas cresce até o MMC.", embaixo da esquerda, o rótulo “Mostra cada encontro”; embaixo da direita, “Chega direto, se fatorar”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Toques de A”, “Toques de B”, “O primeiro encontro”. No "O sino A toca a cada quinze segundos e o apito B, a cada vinte e cinco.", visual do jogo: as duas trilhas vazias, A e B, com os botões +15 s e +25 s. No "Antes de marcar, aposte: com quinze e vinte e cinco segundos, os sinais voltam a tocar juntos antes de um minuto?", pausa de 3 s: nenhum toque é marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No cursinho, o André montou o cronograma de revisões: matemática a cada dezoito dias e química a cada vinte e sete. Hoje revisou as duas. [engaging, energetic, conversational voice] A Débora lista: dezoito, trinta e seis, cinquenta e quatro; vinte e sete, cinquenta e quatro. As duas listas coincidem no cinquenta e quatro. O André decompõe: dezoito é dois vezes três ao quadrado, e vinte e sete é três ao cubo. Cada primo entra com o maior expoente: dois vezes três ao cubo, cinquenta e quatro. [curious] E com revisões a cada oitenta e oito e a cada cento e vinte dias? Qual método você usaria? [short pause] [pleased, lively voice] A lista mostra cada encontro e não erra, mas cresce até o MMC. A decomposição chega direto, para quaisquer inteiros positivos, desde que se saiba fatorar: é a representação de cada número como produto de primos que mostra a relação entre os dois. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: toques de A, toques de B e o primeiro encontro. [engaging, energetic, conversational voice] O sino A toca a cada quinze segundos e o apito B, a cada vinte e cinco. [curious] Antes de marcar, aposte: com quinze e vinte e cinco segundos, os sinais voltam a tocar juntos antes de um minuto? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** O sino A toca a cada 15 s e o apito B a cada 25 s. Toque em +15 s para marcar A. Rever: “No vídeo: todo encontro é múltiplo do mínimo múltiplo comum.”
2. **Agora outro caso:** Agora 24 s e 32 s, sem o registro do meio. Marque os toques de A. Rever: “No vídeo: cada primo entra com o maior expoente.”

**Verificação da apostila:** Dois sinais repetem a cada 16 e 24 segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir? Referência para quem acompanha: MMC(16,24)=48.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: os dois ônibus

**Clipe:** `video-24-conferir`

**Na tela:** No "A Débora vai de ônibus para a faculdade e combinou de encontrar uma colega no ponto.", apartamento da Débora; ela com o celular, o app do ônibus aberto: “Linha A: a cada 10 min · Linha B: a cada 15 min”. A mochila da faculdade na cadeira. Helena à esquerda. No "Vou marcar às oito e meia: o MMC de dez e quinze é trinta.", Débora fala, já digitando a mensagem para a colega; nada mais se mexe. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “A: a cada 10 min; B: a cada 15 min.” 2. “10 = 2 · 5, 15 = 3 · 5: MMC = 30.” 3. “Logo, juntas às 20h30.” 4. “Marcar às 20h30.”. No "No aplicativo, a linha A passou às oito em ponto, e a B às oito e cinco.", pausa de 3 s: no celular, os horários de hoje: “A: 20h00 · B: 20h05”; as quatro linhas paradas. No "É a linha três.", a linha 3 ganha contorno; embaixo, duas trilhas de horários: A 20h00, 20h10, 20h20 e B 20h05, 20h20, com 20h20 aceso nas duas. No "O MMC continua certo, mas diz outra coisa: o intervalo entre um encontro e o seguinte.", ao lado: “MMC = 30: de um encontro ao seguinte”; “20h20, 20h50, 21h20…”. No "A Débora reescreveu.", Débora risca as linhas 3 e 4 e escreve “3. Juntas às 20h20, depois a cada 30 min.” e “4. Marcar às 20h20.”. No "Diga em voz alta o encontro seguinte depois das oito e vinte, e por que ele vem do MMC.", pausa de 3 s: a solução reescrita parada, com as trilhas de horários embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora vai de ônibus para a faculdade e combinou de encontrar uma colega no ponto. Ali passam duas linhas: a A, a cada dez minutos, e a B, a cada quinze. Ela quer o primeiro horário depois das oito em que as duas passam juntas. [confident, clear, unhurried voice] Vou marcar às oito e meia: o MMC de dez e quinze é trinta. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: a linha A passa a cada dez minutos; a B, a cada quinze. Dois: dez é dois vezes cinco, quinze é três vezes cinco, e o MMC é dois vezes três vezes cinco, trinta. Três: então as duas passam juntas às oito e meia. Quatro: marcar com a colega às oito e meia. [curious] No aplicativo, a linha A passou às oito em ponto, e a B às oito e cinco. Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] É a linha três. Ela usou, sem dizer, que as duas linhas passaram juntas às oito. Pelos horários, a A passa às oito, oito e dez, oito e vinte; a B, às oito e cinco, oito e vinte. O primeiro encontro é às oito e vinte. [thoughtful] O MMC continua certo, mas diz outra coisa: o intervalo entre um encontro e o seguinte. O primeiro encontro depende de onde cada linha começa; o MMC só o dá direto quando as duas partem juntas. [pleased, lively voice] A Débora reescreveu. Três: as duas passam juntas às oito e vinte, e depois a cada trinta minutos. Quatro: marcar às oito e vinte. [upbeat, encouraging voice] Diga em voz alta o encontro seguinte depois das oito e vinte, e por que ele vem do MMC. [short pause] Quando terminar, clique em Concluir aula.
```
