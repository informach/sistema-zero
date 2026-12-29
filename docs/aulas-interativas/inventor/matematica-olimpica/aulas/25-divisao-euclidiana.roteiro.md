# Aula 25 · Dividir em etapas e interpretar o resto

**Objetivo observável:** Dividir uma quantidade grande tirando primeiro os grupos grandes e depois os menores, escrever o resultado como grupos vezes o tamanho do grupo mais o resto, e explicar por que o resto é sempre menor que o grupo.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-25.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Grupos grandes primeiro

**Clipe:** `video-25-ideia`

**Na tela:** No "O clube de robótica do Dedé e da Debinha recebeu seiscentos e oitenta e três parafusos, e cada kit de montagem leva quatro.", bancada do laboratório; Dedé e Debinha de avental diante de um pote enorme de parafusos e de uma fila de kits vazios. Helena à esquerda. No "Quantos kits completos dá para montar, e sobra algum parafuso?", pausa de 3 s: na área Problema do quadro de investigação: 683 parafusos, kits de 4; a área Hipótese pulsa. No "Eu separo de quatro em quatro; só vai levar a tarde inteira!", o Zappy aparece ao lado do pote, longe do quadro de investigação, e fala; nada mais se mexe. No "Tem jeito mais rápido, Zappy: tire primeiro os grupos grandes e depois os menores.", um quadro de registro aparece embaixo do pote, com três linhas vazias. No "Cem kits usam quatrocentos parafusos, e sobram duzentos e oitenta e três.", no registro, a linha 100 kits → 400 acende e o pote baixa; depois a linha 70 kits → 280, e o pote fica só com 3 parafusos. No "Dá para montar mais um kit com esses três parafusos?", pausa de 3 s: os três parafusos parados no fundo do pote. No "Não dá, porque um kit precisa de quatro.", o 170 aparece somando as duas linhas do registro; o 3 ganha contorno com o rótulo “resto”. No "Dá para escrever tudo numa linha só: seiscentos e oitenta e três é igual a quatro vezes cento e setenta, mais três.", embaixo do registro aparece 683 = 4 × 170 + 3, e cada número ganha um rótulo curto: total, por kit, kits, resto. No "É como pagar uma compra com as notas maiores primeiro: só no fim entram as moedas.", desenho de 2 a 3 s no mesmo traço: uma mão separa duas notas grandes, depois uma nota pequena e, por último, algumas moedas sobre o balcão. No "Aponte cada número da conta e pense o que ele conta: o total, o kit, os kits ou a sobra.", pausa de 3 s: volta ao registro com a conta 683 = 4 × 170 + 3, parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O clube de robótica do Dedé e da Debinha recebeu seiscentos e oitenta e três parafusos, e cada kit de montagem leva quatro. [curious] Quantos kits completos dá para montar, e sobra algum parafuso? [short pause] [interested, animated voice] Eu separo de quatro em quatro; só vai levar a tarde inteira! [engaging, energetic, conversational voice] Tem jeito mais rápido, Zappy: tire primeiro os grupos grandes e depois os menores. [confident, clear, unhurried voice] Cem kits usam quatrocentos parafusos, e sobram duzentos e oitenta e três. Mais cem kits já não cabem, mas setenta cabem: usam duzentos e oitenta, e sobram três. [curious] Dá para montar mais um kit com esses três parafusos? [short pause] [pleased, lively voice] Não dá, porque um kit precisa de quatro. São cento e setenta kits, e o resto é três. [confident, clear, unhurried voice] Dá para escrever tudo numa linha só: seiscentos e oitenta e três é igual a quatro vezes cento e setenta, mais três. Cada número conta uma coisa: o total, o tamanho do kit, quantos kits e o que sobrou. [engaging, energetic, conversational voice] É como pagar uma compra com as notas maiores primeiro: só no fim entram as moedas. [upbeat, encouraging voice] Aponte cada número da conta e pense o que ele conta: o total, o kit, os kits ou a sobra. [short pause] O resto conta as peças que não completam outro kit.
```

## Parte 2 · Um resto grande demais

**Clipe:** `video-25-aplicar`

**Na tela:** No "No dia da corrida da escola, o Dedé e a Debinha precisavam guardar quinhentas e trinta garrafinhas de água em caixas de nove.", depósito da escola; Dedé e Debinha de uniforme, cada um com uma prancheta, diante de uma montanha de garrafinhas e de caixas de papelão vazias. Helena à esquerda. No "O Dedé foi de dez em dez caixas: cinquenta caixas usaram quatrocentas e cinquenta garrafinhas, e sobraram oitenta.", na metade esquerda, a prancheta do Dedé, uma linha de cada vez: 50 caixas → 450, sobram 80; 7 caixas → 63, sobram 17. No "Sobraram dezessete, então anoto aqui: resto dezessete.", Dedé fala e circula o 17 na prancheta; nada mais se mexe. No "A Debinha também começou com cinquenta caixas e as oitenta que sobraram.", na metade direita, na mesma altura, a prancheta da Debinha: 50 caixas → 450, sobram 80; 8 caixas → 72, sobram 8. No "Os dois partiram do mesmo começo e chegaram a sobras diferentes. Qual sobra pode ser o resto, e como dá para saber sem refazer a conta?", pausa de 3 s: as duas pranchetas paradas, lado a lado; o 17 e o 8 com contorno. No "Dezessete garrafinhas ainda enchem mais uma caixa de nove.", nove das 17 garrafinhas do Dedé pulam para uma caixa nova; sobram 8, igual à prancheta da Debinha. No "O Dedé acrescentou a caixa que faltava, e as duas pranchetas passaram a dizer a mesma coisa.", volta ao depósito: Dedé corrige a prancheta e mostra para a Debinha, que confere; os dois sorriem. No "Agora é a sua vez.", fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos grandes”, “Grupos menores”, “O que sobra”. No "O estoque tem mil seiscentos e quarenta e sete peças, e cada grupo leva oito.", visual do jogo: o estoque com 1647 peças e o grupo de 8, sem nenhum grupo tirado. No "Antes de tirar, aposte: cabem mais ou menos que duzentos grupos?", pausa de 3 s: nenhum grupo sai do estoque.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No dia da corrida da escola, o Dedé e a Debinha precisavam guardar quinhentas e trinta garrafinhas de água em caixas de nove. [engaging, energetic, conversational voice] O Dedé foi de dez em dez caixas: cinquenta caixas usaram quatrocentas e cinquenta garrafinhas, e sobraram oitenta. Depois, mais sete caixas usaram sessenta e três, e sobraram dezessete. [confident, clear, unhurried voice] Sobraram dezessete, então anoto aqui: resto dezessete. [engaging, energetic, conversational voice] A Debinha também começou com cinquenta caixas e as oitenta que sobraram. Depois, oito caixas usaram setenta e duas, e sobraram oito. [curious] Os dois partiram do mesmo começo e chegaram a sobras diferentes. Qual sobra pode ser o resto, e como dá para saber sem refazer a conta? [short pause] [reassuring, encouraging voice] Dezessete garrafinhas ainda enchem mais uma caixa de nove. Por isso, o resto é sempre menor que o tamanho do grupo: se sobrar nove ou mais, ainda cabe mais um grupo. [pleased, lively voice] O Dedé acrescentou a caixa que faltava, e as duas pranchetas passaram a dizer a mesma coisa. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: grupos grandes, grupos menores e o que sobra. [engaging, energetic, conversational voice] O estoque tem mil seiscentos e quarenta e sete peças, e cada grupo leva oito. [curious] Antes de tirar, aposte: cabem mais ou menos que duzentos grupos? [short pause] [upbeat, encouraging voice] Forme os grupos e confira o resto.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões.

1. **Como no vídeo:** Qual é o resto de 1647 dividido por 8? Tire grupos de 8 do estoque. Rever: “No vídeo: tire primeiro os grupos grandes e depois os menores.”
2. **Agora outro caso:** Agora 860 dividido por 7. Tire os grupos e digite só o resto. Rever: “No vídeo: o resto é sempre menor que o tamanho do grupo.”

**Verificação da apostila:** Qual é o resto de 1125 dividido por 7? Referência para quem acompanha: 1125=7×160+5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
