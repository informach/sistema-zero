# Aula 34 · Bases diferentes e porcentagens de trás para frente

**Objetivo observável:** Calcular aumentos e descontos sucessivos usando a cada passo a base nova, escrever cada mudança como multiplicação por um fator, justificar por que um aumento e um desconto não se anulam e voltar ao valor antigo dividindo pelo fator.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-34.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Por cento de quê?

**Clipe:** `video-34-ideia`

**Na tela:** No "Na loja, o André acompanha o preço de um piso: cinquenta reais o metro quadrado.", loja de materiais; André diante da prateleira de pisos com a etiqueta “R$ 50/m²”, depois “+10%” e “−10% na promoção”. Helena à esquerda. No "Subiu dez por cento e desceu dez: voltou ao preço de antes, não?", o Zappy aparece no alto da prateleira, ao lado da etiqueta, longe das contas. No "Boa pergunta, Zappy.", uma barra de R$ 50 em 10 colunas; uma coluna nova de R$ 5 entra à direita: R$ 55. No "E o desconto de dez por cento é de quanto, agora?", pausa de 3 s: a barra de R$ 55 parada; um ponto de interrogação sobre a coluna a tirar. No "A segunda porcentagem é calculada sobre o valor novo, não sobre o de antes.", a barra se redesenha como os 100% de R$ 55; uma coluna de R$ 5,50 sai; sobre o resto, R$ 49,50, abaixo da linha tracejada dos R$ 50. No "Na notação, cada mudança é uma multiplicação: aumentar é multiplicar por um mais a taxa; descontar, por um menos a taxa.", embaixo: novo = antigo × (1 + t) e novo = antigo × (1 − t); sob o t, “a taxa, em decimal”; ao lado, 1,1 × 0,9 = 0,99. No "Agora uma decisão.", o quadro de decisão aparece com as três áreas fixas; na área Situação: “+5% em março e +5% em setembro: subiu 10%?”. No "Três caminhos: somar as taxas, dez por cento; multiplicar os dois fatores de um vírgula zero cinco; ou comparar com a inflação do ano.", na área Caminhos, três cartões: “Somar as taxas: 10%”, “Multiplicar os fatores: 1,05 × 1,05”, “Comparar com a inflação”. No "Qual caminho responde, e por quê?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "Multiplicar: um vírgula zero cinco ao quadrado dá um pouco mais de dez por cento, porque o segundo aumento incide sobre o salário já aumentado.", o cartão dos fatores ganha contorno; na área Razão: “1,05 × 1,05 = 1,1025: o 2º aumento é sobre o salário novo”; o “10%” fica riscado. No "Diga em voz alta por quanto multiplicar um preço que sobe vinte por cento e depois cai vinte por cento.", pausa de 3 s: volta ao quadro completo, parado, com a notação ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André acompanha o preço de um piso: cinquenta reais o metro quadrado. Subiu dez por cento e, nesta semana, entrou em promoção com dez por cento de desconto. [curious] Subiu dez por cento e desceu dez: voltou ao preço de antes, não? [confident, clear, unhurried voice] Boa pergunta, Zappy. Se faz tempo que você não mexe com porcentagem: dez por cento é dez em cada cem, um décimo. Subir dez por cento leva cinquenta a cinquenta e cinco. [curious] E o desconto de dez por cento é de quanto, agora? [short pause] [reassuring, encouraging voice] A segunda porcentagem é calculada sobre o valor novo, não sobre o de antes. Dez por cento de cinquenta e cinco são cinco e cinquenta: o piso fica em quarenta e nove e cinquenta, abaixo do preço de antes. [confident, clear, unhurried voice] Na notação, cada mudança é uma multiplicação: aumentar é multiplicar por um mais a taxa; descontar, por um menos a taxa. Um vírgula um vezes zero vírgula nove dá zero vírgula noventa e nove, para qualquer preço. [thoughtful] Agora uma decisão. A Débora teve dois aumentos de cinco por cento no ano, um em março e outro em setembro. O salário dela subiu dez por cento? [engaging, energetic, conversational voice] Três caminhos: somar as taxas, dez por cento; multiplicar os dois fatores de um vírgula zero cinco; ou comparar com a inflação do ano. [curious] Qual caminho responde, e por quê? [short pause] [pleased, lively voice] Multiplicar: um vírgula zero cinco ao quadrado dá um pouco mais de dez por cento, porque o segundo aumento incide sobre o salário já aumentado. Somar ignora a base nova; a inflação é outra pergunta. [upbeat, encouraging voice] Diga em voz alta por quanto multiplicar um preço que sobe vinte por cento e depois cai vinte por cento. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · De trás para frente

**Clipe:** `video-34-ideia-1`

**Na tela:** No "A conta de luz do apartamento da Débora veio com a tarifa vinte por cento mais cara, e com o mesmo consumo: cento e cinquenta e seis reais.", apartamento da Débora; a conta presa na geladeira: “R$ 156 (tarifa +20%, mesmo consumo)”. André à mesa com o notebook. Helena à esquerda. No "A Débora testa valores antigos na calculadora: cento e vinte com vinte por cento a mais dá cento e quarenta e quatro, pouco; cento e trinta dá cento e cinquenta e seis.", na metade esquerda, as tentativas da Débora: 120 × 1,2 = 144 ✗; 130 × 1,2 = 156 ✓. No "O André faz o caminho de volta: o valor novo é o antigo vezes um vírgula dois, então o antigo é o novo dividido por um vírgula dois.", na metade direita, na mesma altura: novo = antigo × 1,2, então antigo = novo ÷ 1,2; 156 ÷ 1,2 = 130. No "E tirar vinte por cento da conta nova, não dá o mesmo?", pausa de 3 s: as duas metades paradas; embaixo, “156 − 20%?”. No "Não dá: vinte por cento de cento e cinquenta e seis são trinta e um e vinte, e sobram cento e vinte e quatro e oitenta.", embaixo, 156 − 31,20 = 124,80, com um X; ao lado, “a base do aumento era a conta antiga”. No "As tentativas mostram cada passo e conferem a resposta, mas demoram quando o valor não é redondo.", embaixo da esquerda, o rótulo “Mostra e confere”; embaixo da direita, “Chega direto, se a base é conhecida”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 34; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Aumentar 20%”, “Nova base”, “Tirar 25%”. No "A barra toda é cem por cento, e aqui cem por cento são trezentos.", visual do jogo: a barra de 10 colunas com “100% = 300” e os 3 lugares de coluna nova à direita. No "Antes de tocar, aposte: trezentos sobe vinte por cento e depois desce vinte e cinco.", pausa de 3 s: nenhuma coluna nova é tocada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A conta de luz do apartamento da Débora veio com a tarifa vinte por cento mais cara, e com o mesmo consumo: cento e cinquenta e seis reais. Ela quer saber quanto pagava antes, para conferir a fatura. [engaging, energetic, conversational voice] A Débora testa valores antigos na calculadora: cento e vinte com vinte por cento a mais dá cento e quarenta e quatro, pouco; cento e trinta dá cento e cinquenta e seis. Achou. O André faz o caminho de volta: o valor novo é o antigo vezes um vírgula dois, então o antigo é o novo dividido por um vírgula dois. Cento e cinquenta e seis dividido por um vírgula dois dá cento e trinta. [curious] E tirar vinte por cento da conta nova, não dá o mesmo? [short pause] [reassuring, encouraging voice] Não dá: vinte por cento de cento e cinquenta e seis são trinta e um e vinte, e sobram cento e vinte e quatro e oitenta. O aumento foi calculado sobre a conta antiga; desfazer pede dividir pelo mesmo fator. [pleased, lively voice] As tentativas mostram cada passo e conferem a resposta, mas demoram quando o valor não é redondo. A divisão pelo fator chega direto, para qualquer taxa, se você sabe sobre qual valor a taxa foi calculada. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: aumentar vinte por cento, fazer a nova base e tirar vinte e cinco por cento. [engaging, energetic, conversational voice] A barra toda é cem por cento, e aqui cem por cento são trezentos. [curious] Antes de tocar, aposte: trezentos sobe vinte por cento e depois desce vinte e cinco. O final fica acima ou abaixo de trezentos? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** A barra toda é 100% = 300. Aumente 20%: toque nas colunas novas. Rever: “No vídeo: a segunda porcentagem é calculada sobre o valor novo, não sobre o de antes.”
2. **Agora outro caso:** Agora 520 aumenta 30% e depois perde 25% do novo valor. Use a barra. Rever: “No vídeo: cada mudança é uma multiplicação: aumentar é multiplicar por um mais a taxa.”

**Verificação da apostila:** Uma quantidade de 400 aumenta 20% e depois diminui 25% do novo valor. Qual é o resultado? Referência para quem acompanha: 400×1,2×0,75=360.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o desconto maior

**Clipe:** `video-34-conferir`

**Na tela:** No "A Débora vai comprar uma cadeira de escritório para estudar em casa.", apartamento da Débora; no notebook, as duas lojas: “A: R$ 280, −20%” e “B: R$ 230, −5%”. André ao lado. Helena à esquerda. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “A: −20%; B: −5%.” 2. “20% = 4 × 5%.” 3. “Desconto maior, preço menor.” 4. “Compro na A.”. No "Qual linha não se sustenta?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha três.", ao lado da linha 3: A: 280 − 56 = 224; B: 230 − 11,50 = 218,50; o 218,50 ganha contorno. No "As duas porcentagens são de preços diferentes.", a linha 3 ganha a etiqueta “bases diferentes: 280 e 230”. No "A Débora reescreveu a linha três: com preços diferentes, compare o preço final, e não a porcentagem.", Débora risca a linha 3 e escreve “Bases diferentes: compare o preço final. B: R$ 218,50.”; André confere. No "Diga em voz alta em que caso o desconto maior garante o preço menor.", pausa de 3 s: a solução reescrita parada, com os dois preços finais ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora vai comprar uma cadeira de escritório para estudar em casa. Na loja A, ela custa duzentos e oitenta reais, com vinte por cento de desconto; na loja B, duzentos e trinta, com cinco por cento. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: loja A, vinte por cento; loja B, cinco por cento. Dois: vinte por cento é quatro vezes cinco por cento. Três: desconto maior, preço menor. Quatro: vou comprar na loja A. [curious] Qual linha não se sustenta? Faça as duas contas antes. [short pause] [reassuring, encouraging voice] A linha três. Na loja A, vinte por cento de duzentos e oitenta são cinquenta e seis: fica duzentos e vinte e quatro. Na loja B, cinco por cento de duzentos e trinta são onze e cinquenta: fica duzentos e dezoito e cinquenta. A loja B sai mais barata. [confident, clear, unhurried voice] As duas porcentagens são de preços diferentes. Comparar porcentagens só decide quando a base é a mesma; com bases diferentes, compare os valores finais. [pleased, lively voice] A Débora reescreveu a linha três: com preços diferentes, compare o preço final, e não a porcentagem. A loja B é a escolha. [upbeat, encouraging voice] Diga em voz alta em que caso o desconto maior garante o preço menor. [short pause] Quando terminar, clique em Concluir aula.
```
