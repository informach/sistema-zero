# Aula 23 · Pares, ímpares e impossibilidades

**Objetivo observável:** Escrever um ímpar como 2k + 1 e usar a unidade sozinha para justificar a paridade de uma soma, e provar pela contagem que uma área com número ímpar de casas não pode ser coberta por peças de duas casas, reconhecendo que um total par não garante a cobertura.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-23.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Parafusos em saquinhos de dois

**Clipe:** `video-23-ideia`

**Na tela:** No "Na loja, o André embala parafusos em saquinhos de dois, para vender em par.", loja de materiais; André de uniforme no balcão com as duas caixas: “37” e “45”, e saquinhos de dois. Helena à esquerda. No "Cada caixa sozinha deixa um parafuso sem par.", pausa de 3 s: cada caixa vira fileiras de pares com um parafuso sozinho destacado no fim; um ponto de interrogação entre as duas. No "Todo ímpar se escreve como dois k mais um: dois k é a parte que forma pares, com k um inteiro qualquer, e o mais um é a unidade que fica sozinha.", embaixo: ímpar = 2k + 1; sob as partes, “os pares” e “a sozinha”; ao lado, 37 = 2 · 18 + 1. No "Na soma, dois a mais um, mais dois b mais um, dá dois vezes, a mais b mais um: um número par, para quaisquer inteiros a e b.", (2a + 1) + (2b + 1) = 2(a + b + 1); as duas sozinhas se juntam num saquinho; “82, par”. No "No quadro de decisão: o relógio de ponto registra uma batida na entrada e uma na saída, todo dia.", o quadro de decisão com as três áreas fixas; na área Situação: “Ponto: entrada e saída todo dia. No mês: 43 batidas.”. No "O registro está completo?", pausa de 3 s: na área Caminhos: “a paridade de 43”, “conferir a última semana”, “somar as horas”. No "A paridade.", na área Razão: “Dias completos somam 2 + 2 + …: par. 43 é ímpar: falta batida.”; o primeiro cartão com contorno. No "Escreva quarenta e cinco como dois k mais um e diga quanto vale k.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a notação ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André embala parafusos em saquinhos de dois, para vender em par. Uma caixa veio com trinta e sete parafusos, e outra com quarenta e cinco. [curious] Cada caixa sozinha deixa um parafuso sem par. Juntando as duas caixas, sobra algum? [short pause] [confident, clear, unhurried voice] Todo ímpar se escreve como dois k mais um: dois k é a parte que forma pares, com k um inteiro qualquer, e o mais um é a unidade que fica sozinha. Trinta e sete é dois vezes dezoito, mais um. [pleased, lively voice] Na soma, dois a mais um, mais dois b mais um, dá dois vezes, a mais b mais um: um número par, para quaisquer inteiros a e b. Cada ímpar tem uma unidade sozinha, e duas sozinhas formam um par. As oitenta e duas peças fecham em saquinhos. [thoughtful] No quadro de decisão: o relógio de ponto registra uma batida na entrada e uma na saída, todo dia. No fim do mês, o sistema mostrou quarenta e três batidas do André. [curious] O registro está completo? Três caminhos: ver a paridade do total; conferir só a última semana, que costuma dar problema; ou somar as horas trabalhadas. Qual decide? [short pause] [pleased, lively voice] A paridade. Cada dia completo soma duas batidas, então um mês completo dá um total par. Quarenta e três é ímpar: falta pelo menos uma batida, sem abrir dia por dia. Ela não diz qual dia; a última semana pode estar certa, e as horas respondem outra pergunta. [upbeat, encouraging voice] Escreva quarenta e cinco como dois k mais um e diga quanto vale k. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · O piso que não fecha

**Clipe:** `video-23-ideia-1`

**Na tela:** No "A Débora e a colega querem cobrir o piso da varanda, de nove por três lajotas, com peças de madeira que cobrem duas lajotas cada, sem cortar nenhuma.", apartamento da Débora; a varanda com o piso de 9 × 3 lajotas desenhado no chão; André agachado com algumas peças de madeira; Débora em pé com o celular. Helena à esquerda. No "O André tenta no chão: peças deitadas, em pé, misturadas.", na metade esquerda, três tentativas do André, cada uma com uma lajota descoberta destacada. No "A Débora conta: nove vezes três, vinte e sete lajotas.", na metade direita, na mesma altura: 9 · 3 = 27; “as peças cobrem 2, 4, 6, …: sempre par”; “27 é ímpar”. No "As tentativas do André provam que é impossível?", pausa de 3 s: as duas metades paradas; um ponto de interrogação sobre as tentativas. No "Não provam: mostram que três arranjos falharam, e existem muitos outros.", embaixo da esquerda, o rótulo “Mostra alguns arranjos”; embaixo da direita, “Vale para todos, se cada peça cobre duas”. No "E o limite da contagem: um piso de quatro por seis tem um número par de lajotas, e isso não garante que dá.", na direita: “4 · 6 = 24, par → pode dar, falta mostrar”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 23; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Juntar dois”, “Juntar o terceiro”, “Concluir”. No "Os cartões são cinco, onze e treze, todos ímpares.", visual do jogo: os três cartões 5, 11 e 13, cada um desenhado como pares de bolinhas e uma sozinha. No "Antes de juntar, aposte: a soma dos três pode ser par?", pausa de 3 s: nenhum cartão é juntado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora e a colega querem cobrir o piso da varanda, de nove por três lajotas, com peças de madeira que cobrem duas lajotas cada, sem cortar nenhuma. O André veio ajudar. [engaging, energetic, conversational voice] O André tenta no chão: peças deitadas, em pé, misturadas. Em todo arranjo, sobra uma lajota. A Débora conta: nove vezes três, vinte e sete lajotas. Cada peça cobre duas casas, então o total coberto é sempre par. Vinte e sete é ímpar: nenhum arranjo fecha. [curious] As tentativas do André provam que é impossível? [short pause] [pleased, lively voice] Não provam: mostram que três arranjos falharam, e existem muitos outros. A contagem vale para todos os arranjos de uma vez, com uma condição: cada peça cobre exatamente duas lajotas, sem corte. [thoughtful] E o limite da contagem: um piso de quatro por seis tem um número par de lajotas, e isso não garante que dá. A paridade prova o impossível; o total par só deixa a pergunta aberta. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: juntar dois, juntar o terceiro e concluir. [engaging, energetic, conversational voice] Os cartões são cinco, onze e treze, todos ímpares. [curious] Antes de juntar, aposte: a soma dos três pode ser par? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Junte dois cartões: toque num e depois no outro, ou arraste um sobre o outro. Rever: “No vídeo: cada ímpar tem uma unidade sozinha, e duas sozinhas formam um par.”
2. **Agora outro caso:** Toque numa casa para pôr um dominó. "Girar" deixa o dominó deitado ou em pé. Rever: “No vídeo: cada peça cobre duas casas, então o total coberto é sempre par.”

**Verificação da apostila:** É possível que a soma de três números ímpares seja par? Explique por pares ou por expressões. Referência para quem acompanha: Não. Dois ímpares somam um par; somar outro ímpar produz ímpar.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o combo de três itens

**Clipe:** `video-23-conferir`

**Na tela:** No "Na loja, o André monta uma promoção: o cliente leva três itens diferentes da tabela de ferragens.", loja de materiais; André de uniforme diante da tabela de preços das ferragens: “R$ 7, R$ 9, R$ 12, R$ 13”; a placa “Leve 3 itens”. Helena à esquerda. No "Para a placa da promoção, ele escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Preços: 7, 9, 12, 13.” 2. “Três ímpares somam ímpar.” 3. “Logo, todo combo de 3 itens custa um valor ímpar.” 4. “Placa: o combo sempre dá valor ímpar.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "É a linha três.", a linha 3 ganha contorno; ao lado, “7 + 9 + 12 = 28, par” com um X sobre “todo combo”; o 12 da tabela destacado. No "A regra que vale para qualquer combo olha quantos preços ímpares entram: o total é ímpar quando entra um número ímpar de preços ímpares.", embaixo: “3 ímpares → ímpar; 2 ímpares e 1 par → par; 1 ímpar e 2 pares → ímpar”. No "O André reescreveu a linha três: o combo custa um valor ímpar quando os três preços são ímpares; com o doze, dá par.", André risca as linhas 3 e 4 e escreve “3. Ímpar só se os três preços forem ímpares; com o 12, dá par.” e “4. Sem a frase na placa.”. No "Diga em voz alta, sem somar, se o combo de nove, doze e treze reais custa um valor par ou ímpar, e por quê.", pausa de 3 s: a solução reescrita parada, com a tabela embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André monta uma promoção: o cliente leva três itens diferentes da tabela de ferragens. Os preços são sete, nove, doze e treze reais. [engaging, energetic, conversational voice] Para a placa da promoção, ele escreveu em linhas. Um: os preços da tabela. Dois: três ímpares somam ímpar. Três: então todo combo de três itens diferentes custa um valor ímpar. Quatro: a placa vai dizer que o combo sempre dá um valor ímpar. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] É a linha três. A linha dois está certa, mas só fala de três ímpares, e a tabela tem um preço par, o doze. Sete, nove e doze dão vinte e oito, par. O argumento usou, sem dizer, que os três itens seriam ímpares: faltou o caso com o doze. [thoughtful] A regra que vale para qualquer combo olha quantos preços ímpares entram: o total é ímpar quando entra um número ímpar de preços ímpares. [pleased, lively voice] O André reescreveu a linha três: o combo custa um valor ímpar quando os três preços são ímpares; com o doze, dá par. E tirou a frase da placa. [upbeat, encouraging voice] Diga em voz alta, sem somar, se o combo de nove, doze e treze reais custa um valor par ou ímpar, e por quê. [short pause] Quando terminar, clique em Concluir aula.
```
