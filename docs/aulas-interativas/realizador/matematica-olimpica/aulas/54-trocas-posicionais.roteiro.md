# Aula 54 · Somar e subtrair entendendo as trocas

**Objetivo observável:** Subtrair no quadro de ordens trocando um de uma ordem por dez da ordem de baixo, inclusive quando a troca vem de mais acima por causa de ordens vazias, conferir somando o resultado com o que foi tirado e comparar com arredondar e compensar.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-54.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O fio que saiu do estoque

**Clipe:** `video-54-ideia`

**Na tela:** No "No estoque da loja em que o André trabalha havia sete mil e quatro metros de fio, e saíram dois mil oitocentos e trinta e seis.", loja de materiais; prateleira de rolos de fio e, no computador, “Estoque 7004 m · Saída 2836 m”. André no balcão. Helena à esquerda. No "Se faz tempo que você não arma conta: cada algarismo vale pela posição.", o quadro de ordens M C D U, com “M: milhar”, “C: centena”, “D: dezena”, “U: unidade” no alto e as fichas de 7004: 7, 0, 0, 4. No "Nas unidades, quatro menos seis não dá.", pausa de 3 s: nada se mexe; a coluna das unidades e as duas vazias pulsam. No "Do milhar: um milhar vira dez centenas, uma centena vira dez dezenas, e uma dezena vira dez unidades.", as trocas em cadeia, uma de cada vez: M 7 → 6, C 0 → 10 → 9, D 0 → 10 → 9, U 4 → 14. No "Ordem por ordem, sobram quatro mil cento e sessenta e oito metros, e somar de volta a saída dá sete mil e quatro.", embaixo: 7004 − 2836 = 4168; depois 4168 + 2836 = 7004 com um visto; ao lado, “base dez” e “o de cima é maior”. No "No quadro de decisão, o carro da empresa da Débora saiu com quarenta mil cento e vinte quilômetros no painel e voltou com quarenta e um mil e três.", o quadro de decisão com as três áreas fixas; na área Situação: “Saída 40 120 km · Volta 41 003 km. Quanto rodou?”. No "Três caminhos: tirar o menor do maior em cada ordem; trocar e conferir somando; ou ver o trajeto no mapa.", na área Caminhos, três cartões: “O menor do maior em cada ordem”; “Trocar e conferir somando”; “Ver o trajeto no mapa”. No "Qual caminho dá os quilômetros, e por quê?", pausa de 3 s: nada se mexe; a área Razão, vazia, pulsa. No "O segundo: dá oitocentos e oitenta e três, e a soma de volta dá o painel da chegada.", na área Razão: “41 003 − 40 120 = 883; 883 + 40 120 = 41 003”; no primeiro cartão, “0 − 2 virou 2 − 0”; no terceiro, “outra pergunta”. No "Explique em voz alta por que trocar um milhar por dez centenas não muda o número.", pausa de 3 s: volta ao quadro de ordens do fio e ao quadro de decisão, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No estoque da loja em que o André trabalha havia sete mil e quatro metros de fio, e saíram dois mil oitocentos e trinta e seis. [confident, clear, unhurried voice] Se faz tempo que você não arma conta: cada algarismo vale pela posição. No quadro de ordens, M é milhar, C centena, D dezena e U unidade, e dez de uma ordem formam um da ordem de cima. [curious] Nas unidades, quatro menos seis não dá. De onde vem a troca, se dezenas e centenas estão vazias? [short pause] [confident, clear, unhurried voice] Do milhar: um milhar vira dez centenas, uma centena vira dez dezenas, e uma dezena vira dez unidades. A troca reorganiza o valor, sem criar nem perder nada. Ordem por ordem, sobram quatro mil cento e sessenta e oito metros, e somar de volta a saída dá sete mil e quatro. Vale porque a numeração é de base dez e o número de cima é o maior. [thoughtful] No quadro de decisão, o carro da empresa da Débora saiu com quarenta mil cento e vinte quilômetros no painel e voltou com quarenta e um mil e três. [engaging, energetic, conversational voice] Três caminhos: tirar o menor do maior em cada ordem; trocar e conferir somando; ou ver o trajeto no mapa. [curious] Qual caminho dá os quilômetros, e por quê? [short pause] [reassuring, encouraging voice] O segundo: dá oitocentos e oitenta e três, e a soma de volta dá o painel da chegada. Tirar o menor do maior troca zero menos dois por dois menos zero; o mapa mostra o caminho, não o painel. [upbeat, encouraging voice] Explique em voz alta por que trocar um milhar por dez centenas não muda o número. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Arredondar ou trocar

**Clipe:** `video-54-aplicar`

**Na tela:** No "O André juntou sete mil e dois reais para a moto das entregas e pagou dois mil quinhentos e quarenta e nove de entrada.", quarto e sala do André; na escrivaninha, o recibo “Entrada R$ 2.549” e o extrato “Saldo R$ 7.002”. André e Débora à escrivaninha. Helena à esquerda. No "Arredondo para dois mil quinhentos e cinquenta e depois devolvo o um.", André aponta o recibo, escrevendo ao lado “2.550?”; nada mais se mexe. No "É a compensação: sete mil e dois menos dois mil quinhentos e cinquenta dá quatro mil quatrocentos e cinquenta e dois; como tirou um a mais, devolve um, e fica quatro mil quatrocentos e cinquenta e três.", na metade esquerda: 7002 − 2550 = 4452; depois 4452 + 1 = 4453. No "A Débora armou a conta no quadro de ordens: nas unidades, dois menos nove não dá, e a troca desce do milhar até as unidades.", na metade direita, na mesma altura: o quadro de ordens de 7002 com as trocas em cadeia e 7002 − 2549 = 4453; embaixo, 4453 + 2549 = 7002 com um visto. No "E se a entrada fosse dois mil quinhentos e trinta e sete, a compensação ainda ajudaria?", pausa de 3 s: as duas metades paradas; a entrada muda para 2537, piscando. No "Ajuda menos: o número fica longe de um redondo, e a conta de cabeça cresce.", embaixo da do André, “perto de um redondo”; embaixo da da Débora, “quaisquer números”; entre as duas, “a soma de volta confere”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 54; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Trocar quando falta”, “Tirar por ordem”, “Conferir somando”. No "Oito mil e trinta menos quatro mil quinhentos e sessenta e dois.", visual do jogo: o quadro de ordens com as fichas de 8030 e, embaixo, a conta armada 8030 − 4562. No "Antes de trocar, aposte: dá mais ou menos que quatro mil?", pausa de 3 s: nenhuma ficha sai do lugar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André juntou sete mil e dois reais para a moto das entregas e pagou dois mil quinhentos e quarenta e nove de entrada. Quanto sobrou? [confident, clear, unhurried voice] Arredondo para dois mil quinhentos e cinquenta e depois devolvo o um. [engaging, energetic, conversational voice] É a compensação: sete mil e dois menos dois mil quinhentos e cinquenta dá quatro mil quatrocentos e cinquenta e dois; como tirou um a mais, devolve um, e fica quatro mil quatrocentos e cinquenta e três. A Débora armou a conta no quadro de ordens: nas unidades, dois menos nove não dá, e a troca desce do milhar até as unidades. Dá o mesmo, e ela confere somando o resultado com a entrada. [curious] E se a entrada fosse dois mil quinhentos e trinta e sete, a compensação ainda ajudaria? [short pause] [thoughtful] Ajuda menos: o número fica longe de um redondo, e a conta de cabeça cresce. A compensação é ótima perto de números redondos; a conta com trocas serve para quaisquer números, e a soma de volta confere as duas. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: trocar quando falta, tirar por ordem e conferir somando. [engaging, energetic, conversational voice] Oito mil e trinta menos quatro mil quinhentos e sessenta e dois. [curious] Antes de trocar, aposte: dá mais ou menos que quatro mil? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** Calcule 8030 − 4562 no quadro, das unidades para a esquerda. Quando faltar, troque. Rever: “No vídeo: A troca reorganiza o valor, sem criar nem perder nada.”
2. **Agora outro caso:** Agora 6002 − 2747, sem ajuda por coluna. Troque no quadro e escreva o resultado. Rever: “No vídeo: A conta com trocas serve para quaisquer números, e a soma de volta confere.”

**Verificação da apostila:** Calcule 4006−1756 e confira pela operação inversa. Referência para quem acompanha: Reagrupe pelas ordens e subtraia. O resultado é 2250; somando o que foi retirado, reconstrói 4006.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
