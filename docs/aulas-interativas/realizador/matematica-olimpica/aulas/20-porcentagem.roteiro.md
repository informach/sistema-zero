# Aula 20 · A porcentagem precisa de uma base

**Objetivo observável:** Calcular um aumento e um desconto em sequência dizendo a base de cada taxa, escrever o efeito como V · (1 + a)(1 − d) com o significado de cada letra e prever, pelo produto dos fatores, se o resultado fica acima ou abaixo do valor de antes.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-20.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Subiu, caiu e não voltou

**Clipe:** `video-20-ideia`

**Na tela:** No "A Débora controla as contas da casa numa planilha.", apartamento da Débora; ela à mesa com o notebook aberto na planilha: “Internet: R$ 160 · jan +25% · mar −20%”. Contas presas na geladeira. Helena à esquerda. No "Se faz tempo que você não mexe com porcentagem: por cento quer dizer a cada cem.", uma barra de 100 partes iguais sob “R$ 160”; 25 partes acendem, com “1/4 = R$ 40”; a barra cresce até “R$ 200”. No "Em março, os vinte por cento são de duzentos, e a conta voltou a cento e sessenta.", a barra de R$ 200 se redesenha como os novos 100%; 20 partes ficam cinza, “R$ 40”; sobra “R$ 160”. No "Então subir e descer a mesma porcentagem também volta ao começo?", o Zappy aparece no canto da planilha, ao lado de “+20% −20%?”. No "Boa tentativa, Zappy.", ao lado: 160 → +32 → 192; 192 → −38,40 → 153,60, com “abaixo de 160”. No "Na notação, com o valor V e as taxas a e d escritas como fração de cem, o valor final é V vezes um mais a, vezes um menos d.", embaixo: V · (1 + a) · (1 − d); sob cada letra, o nome: “valor de antes”, “taxa do aumento”, “taxa do desconto”; ao lado, “20% = 0,20”. No "Um vírgula dois vezes zero vírgula oito dá zero vírgula noventa e seis: abaixo, para qualquer valor, se cada taxa vale sobre o valor do momento.", 1,25 · 0,8 = 1 com um visto; 1,2 · 0,8 = 0,96 com “abaixo”; a condição “cada taxa sobre o valor do momento” com contorno. No "No quadro de decisão: vinte por cento de desconto na etiqueta e mais dez por cento no caixa, à vista.", o quadro de decisão com as três áreas fixas; na área Situação: “−20% na etiqueta e mais −10% à vista no caixa. Qual o desconto total?”. No "Três caminhos: multiplicar os fatores; somar e dizer trinta por cento; ou calcular dez por cento do preço cheio.", pausa de 3 s: na área Caminhos: “0,8 × 0,9”, “20% + 10% = 30%”, “10% do preço cheio”. No "Multiplicar: zero vírgula oito vezes zero vírgula nove, zero vírgula setenta e dois, desconto de vinte e oito por cento.", na área Razão: “O desconto do caixa é sobre o preço já descontado: 0,8 · 0,9 = 0,72, desconto de 28%.”; o primeiro cartão ganha contorno. No "Diga em voz alta o fator de um aumento de dez por cento seguido de um desconto de dez por cento.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a notação ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora controla as contas da casa numa planilha. A internet custava cento e sessenta reais, subiu vinte e cinco por cento em janeiro e teve vinte por cento de desconto em março. [confident, clear, unhurried voice] Se faz tempo que você não mexe com porcentagem: por cento quer dizer a cada cem. Vinte e cinco por cento são um quarto: de cento e sessenta, quarenta reais. A conta foi para duzentos. Em março, os vinte por cento são de duzentos, e a conta voltou a cento e sessenta. A segunda taxa é calculada sobre o valor novo. [curious] Então subir e descer a mesma porcentagem também volta ao começo? [reassuring, encouraging voice] Boa tentativa, Zappy. Com cento e sessenta, subir vinte por cento leva a cento e noventa e dois; descer vinte por cento desse valor deixa abaixo do começo. [confident, clear, unhurried voice] Na notação, com o valor V e as taxas a e d escritas como fração de cem, o valor final é V vezes um mais a, vezes um menos d. [pleased, lively voice] Um vírgula dois vezes zero vírgula oito dá zero vírgula noventa e seis: abaixo, para qualquer valor, se cada taxa vale sobre o valor do momento. [thoughtful] No quadro de decisão: vinte por cento de desconto na etiqueta e mais dez por cento no caixa, à vista. Qual o desconto total? [curious] Três caminhos: multiplicar os fatores; somar e dizer trinta por cento; ou calcular dez por cento do preço cheio. Qual responde? [short pause] [pleased, lively voice] Multiplicar: zero vírgula oito vezes zero vírgula nove, zero vírgula setenta e dois, desconto de vinte e oito por cento. A soma conta os dez por cento sobre um preço que já não existe. [upbeat, encouraging voice] Diga em voz alta o fator de um aumento de dez por cento seguido de um desconto de dez por cento. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Etiqueta por etiqueta ou o fator

**Clipe:** `video-20-ideia-1`

**Na tela:** No "Na loja, o piso de cerâmica custava cinquenta reais o metro quadrado.", loja de materiais; André de uniforme junto à prateleira de pisos, etiqueta “R$ 50/m²”; Débora, cliente, com a lista de compras do apartamento. Placas: “reajuste +20%” e “sábado −15%”. Helena à esquerda. No "A Débora faz passo a passo: cinquenta mais vinte por cento, sessenta.", na metade esquerda, a conta da Débora em linhas: 50 → +10 → 60; 15% de 60 = 9; 60 − 9 = 51. No "O André transforma as taxas em fatores: um vírgula dois vezes zero vírgula oitenta e cinco, um vírgula zero dois.", na metade direita, na mesma altura: 1,2 · 0,85 = 1,02 e “+2% sobre qualquer preço”. No "A loja tem duzentos produtos com esse reajuste e esse desconto.", pausa de 3 s: as duas metades paradas; embaixo, “200 produtos?”. No "O passo a passo mostra cada valor e serve para conferir uma etiqueta.", embaixo da esquerda, o rótulo “Mostra cada valor”; embaixo da direita, “Vale para qualquer preço, taxa sobre o valor do momento”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 20; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Aumentar 20%”, “Nova base”, “Tirar 25%”. No "A barra toda vale seiscentos e cinquenta: são os cem por cento.", visual do jogo: a barra de 10 colunas com “100% = 650” e três lugares vazios de coluna nova à direita. No "Antes de mexer, aposte: sobe vinte por cento e depois cai vinte e cinco por cento.", pausa de 3 s: nenhuma coluna é acrescentada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o piso de cerâmica custava cinquenta reais o metro quadrado. A fábrica reajustou vinte por cento, e no sábado a loja anuncia quinze por cento de desconto. [engaging, energetic, conversational voice] A Débora faz passo a passo: cinquenta mais vinte por cento, sessenta. Quinze por cento de sessenta são nove. No sábado, o metro sai a cinquenta e um. O André transforma as taxas em fatores: um vírgula dois vezes zero vírgula oitenta e cinco, um vírgula zero dois. As taxas viram fatores, e os fatores se multiplicam: o preço sobe dois por cento, qualquer que seja ele. [curious] A loja tem duzentos produtos com esse reajuste e esse desconto. Qual dos dois métodos você usaria para todas as etiquetas? [short pause] [pleased, lively voice] O passo a passo mostra cada valor e serve para conferir uma etiqueta. O fator mostra o efeito inteiro de uma vez e vale para qualquer preço, com uma condição: cada taxa é aplicada sobre o valor do momento, uma depois da outra. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: aumentar vinte por cento, nova base e tirar vinte e cinco por cento. [engaging, energetic, conversational voice] A barra toda vale seiscentos e cinquenta: são os cem por cento. [curious] Antes de mexer, aposte: sobe vinte por cento e depois cai vinte e cinco por cento. Volta a seiscentos e cinquenta, fica acima ou fica abaixo? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** A barra toda é 100% = 650. Aumente 20%: toque nas colunas novas. Rever: “No vídeo: a segunda taxa é calculada sobre o valor novo.”
2. **Agora outro caso:** Agora 360 aumenta 30% e depois perde 25% do novo valor. Use a barra. Rever: “No vídeo: as taxas viram fatores, e os fatores se multiplicam.”

**Verificação da apostila:** Uma quantidade de 400 aumenta 20% e depois diminui 25% do novo valor. Qual é o resultado? Referência para quem acompanha: 400×1,2×0,75=360.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: a conta de luz que caiu

**Clipe:** `video-20-conferir`

**Na tela:** No "A conta de luz do apartamento da Débora caiu de duzentos para cento e cinquenta reais, depois que ela e a colega trocaram as lâmpadas e o chuveiro.", apartamento da Débora; ela com as duas contas de luz na mão: “R$ 200” e “R$ 150”; a planilha aberta no notebook. Helena à esquerda. No "Ela escreveu para a colega, em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Antes R$ 200; agora R$ 150.” 2. “Queda: R$ 50.” 3. “50 ÷ 150 = 1/3.” 4. “A conta caiu cerca de 33%.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "É a linha três.", a linha 3 ganha contorno; ao lado, “50 ÷ 200 = 1/4 = 25%” e, sob o 200, o rótulo “a base: o valor de antes”. No "E os trinta e três por cento têm lugar: é quanto a conta precisaria subir, sobre cento e cinquenta, para voltar a duzentos.", embaixo: “queda: 50 sobre 200 = 25%” e “para voltar: 50 sobre 150 ≈ 33%”, com as duas bases contornadas. No "A Débora reescreveu a linha três: cinquenta dividido por duzentos, um quarto.", Débora risca as linhas 3 e 4 e escreve “3. 50 ÷ 200 = 1/4.” e “4. A conta caiu 25%.”. No "Diga em voz alta qual é a base quando a pergunta é quanto falta subir para voltar ao valor de antes.", pausa de 3 s: a solução reescrita parada, com as duas bases embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A conta de luz do apartamento da Débora caiu de duzentos para cento e cinquenta reais, depois que ela e a colega trocaram as lâmpadas e o chuveiro. [engaging, energetic, conversational voice] Ela escreveu para a colega, em linhas. Um: antes, duzentos reais; agora, cento e cinquenta. Dois: a queda foi de cinquenta reais. Três: em porcentagem, cinquenta dividido por cento e cinquenta, um terço. Quatro: a conta caiu cerca de trinta e três por cento. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] É a linha três. A queda se compara com o valor de antes, que é a base: cinquenta de duzentos, um quarto, vinte e cinco por cento. A linha usou, sem dizer, o valor novo como base. [thoughtful] E os trinta e três por cento têm lugar: é quanto a conta precisaria subir, sobre cento e cinquenta, para voltar a duzentos. As duas porcentagens são verdadeiras, cada uma com a sua base. [pleased, lively voice] A Débora reescreveu a linha três: cinquenta dividido por duzentos, um quarto. E a quatro: a conta caiu vinte e cinco por cento. [upbeat, encouraging voice] Diga em voz alta qual é a base quando a pergunta é quanto falta subir para voltar ao valor de antes. [short pause] Quando terminar, clique em Concluir aula.
```
