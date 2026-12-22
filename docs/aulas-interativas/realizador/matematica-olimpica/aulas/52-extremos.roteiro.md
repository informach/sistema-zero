# Aula 52 · Como saber que não existe uma escolha melhor

**Objetivo observável:** Listar todos os retângulos de lados inteiros com uma área dada, testando o lado menor até ele passar do maior, medir o contorno de cada um como duas vezes a soma dos lados e justificar que a lista completa prova o menor contorno.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-52.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A horta de quarenta metros quadrados

**Clipe:** `video-52-ideia`

**Na tela:** No "O André vai cercar uma horta retangular de quarenta metros quadrados no quintal da mãe, com lados inteiros em metros, gastando o mínimo de tela.", quarto e sala do André; no notebook, a planta do quintal com um retângulo pontilhado e “40 m²”. André à escrivaninha. Helena à esquerda. No "Área é o que cabe dentro, em quadrados de um metro; o contorno é a volta.", embaixo da planta: a área em quadrados de 1 m e a volta em destaque; depois P = 2 · (a + b), com “a, b: lados” e “P: contorno” embaixo de cada símbolo. No "Como ter certeza de que nenhum retângulo ficou de fora?", pausa de 3 s: nada se mexe; a lista ao lado, vazia, pulsa. No "Testando o lado menor de um em um.", a lista cresce uma linha por vez: 1 × 40 → 82; 2 × 20 → 44; 4 × 10 → 28; 5 × 8 → 26; ao lado, 3 e 6 riscados e “7 × 7 > 40: para”. No "Só a lista completa garante que não há escolha melhor: cinco por oito, com vinte e seis metros de tela.", o 5 × 8 ganha contorno; embaixo, “lista completa: o menor é 26 m”, com “lados inteiros” ao lado. No "No quadro de decisão, o André tem três entregas no sábado e quer a ordem que roda menos quilômetros.", o quadro de decisão com as três áreas fixas; na área Situação: “3 entregas. Qual ordem roda menos?”, com um mapinha de três pontos. No "Três caminhos: somar os quilômetros de todas as ordens; ir sempre à entrega mais perto; ou escolher a rua com menos trânsito.", na área Caminhos, três cartões: “Somar todas as ordens”; “Sempre a mais perto”; “Rua com menos trânsito”. No "Qual caminho garante a menor, e por quê?", pausa de 3 s: nada se mexe; a área Razão, vazia, pulsa. No "O primeiro: com três entregas há só seis ordens, e somar todas garante a menor.", na área Razão: as seis ordens em lista, com a menor marcada; no segundo cartão, “a última pode ficar longe”; no terceiro, “outra pergunta”. No "Explique em voz alta por que a lista da horta pode parar quando o lado menor passaria do maior.", pausa de 3 s: volta à lista da horta e ao quadro de decisão, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André vai cercar uma horta retangular de quarenta metros quadrados no quintal da mãe, com lados inteiros em metros, gastando o mínimo de tela. [confident, clear, unhurried voice] Área é o que cabe dentro, em quadrados de um metro; o contorno é a volta. Em símbolos, P é igual a dois vezes a mais b: a e b são os lados, e P é o contorno. [curious] Como ter certeza de que nenhum retângulo ficou de fora? [short pause] [confident, clear, unhurried voice] Testando o lado menor de um em um. Um por quarenta, contorno oitenta e dois; dois por vinte, quarenta e quatro; quatro por dez, vinte e oito; cinco por oito, vinte e seis. Três e seis não dividem quarenta, e com sete o lado menor já passaria do maior. [thoughtful] Só a lista completa garante que não há escolha melhor: cinco por oito, com vinte e seis metros de tela. Isso vale para lados inteiros; com lados quebrados, a lista seria outra. No quadro de decisão, o André tem três entregas no sábado e quer a ordem que roda menos quilômetros. [engaging, energetic, conversational voice] Três caminhos: somar os quilômetros de todas as ordens; ir sempre à entrega mais perto; ou escolher a rua com menos trânsito. [curious] Qual caminho garante a menor, e por quê? [short pause] [reassuring, encouraging voice] O primeiro: com três entregas há só seis ordens, e somar todas garante a menor. Ir sempre à mais perto pode deixar a última lá longe, e o trânsito responde outra pergunta. [upbeat, encouraging voice] Explique em voz alta por que a lista da horta pode parar quando o lado menor passaria do maior. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · O tapete de placas da sala

**Clipe:** `video-52-aplicar`

**Na tela:** No "A Débora vai montar no chão da sala um tapete retangular de trinta e quatro placas quadradas de borracha, e quer a menor borda de acabamento.", sala do apartamento da Débora; uma pilha de placas quadradas com “34 placas” e um rolo de borda. Débora e André no chão. Helena à esquerda. No "O André usou a regra prática de quem monta piso: o formato mais parecido com um quadrado tem a menor borda.", na metade esquerda, o André monta 6 × 6 e conta 36, com um x; ao lado, “mais quadrado = menor borda?”. No "A Débora listou os pares: um por trinta e quatro, borda setenta; dois por dezessete, borda trinta e oito.", na metade direita, na mesma altura: 1 × 34 → 70; 2 × 17 → 38; 3, 4 e 5 riscados; “6 × 6 > 34: para”. No "Aqui, a regra prática do André acerta ou erra?", pausa de 3 s: as duas metades paradas; o 2 × 17 piscando nas duas. No "Acerta: o dois por dezessete é o par mais parecido com um quadrado e tem a menor borda.", embaixo da do André, “onde olhar”; embaixo da da Débora, “quais existem”; o 2 × 17 com um visto nas duas. No "A regra prática poupa tempo e serve de conferência.", as duas metades lado a lado; embaixo da do André, “poupa tempo”; embaixo da da Débora, “prova”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 52; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Listar todos”, “Medir o contorno”, “Escolher o menor”. No "Com quinze quadradinhos, o um por quinze já está na lista.", visual do jogo: o quadriculado com 15 quadradinhos numa linha, o controle de linhas em 1 e a lista com “1 × 15”. No "Antes de mudar as linhas, aposte: além do um por quinze, dá para fazer um retângulo de duas linhas?", pausa de 3 s: o controle de linhas parado em 1.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora vai montar no chão da sala um tapete retangular de trinta e quatro placas quadradas de borracha, e quer a menor borda de acabamento. [engaging, energetic, conversational voice] O André usou a regra prática de quem monta piso: o formato mais parecido com um quadrado tem a menor borda. Ele tentou seis por seis, mas isso dá trinta e seis placas, não trinta e quatro. A Débora listou os pares: um por trinta e quatro, borda setenta; dois por dezessete, borda trinta e oito. Três, quatro e cinco não dividem trinta e quatro, e com seis o lado menor passaria do maior. [curious] Aqui, a regra prática do André acerta ou erra? [short pause] [thoughtful] Acerta: o dois por dezessete é o par mais parecido com um quadrado e tem a menor borda. Mas foi a lista que mostrou que ele existe. A regra prática diz onde olhar; a lista diz quais pares existem. [pleased, lively voice] A regra prática poupa tempo e serve de conferência. A lista completa prova, para qualquer número de placas. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: listar todos, medir o contorno e escolher o menor. [engaging, energetic, conversational voice] Com quinze quadradinhos, o um por quinze já está na lista. [curious] Antes de mudar as linhas, aposte: além do um por quinze, dá para fazer um retângulo de duas linhas? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** Com 15 quadradinhos, que retângulos dá para fazer? 1 × 15 já está na lista. Mude as linhas e guarde. Rever: “No vídeo: Só a lista completa garante que não há escolha melhor.”
2. **Agora outro caso:** Agora são 14 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo. Rever: “No vídeo: A regra prática diz onde olhar; a lista diz quais pares existem.”

**Verificação da apostila:** Com 12 quadradinhos, forme um retângulo com lados inteiros. Qual é o menor perímetro? Referência para quem acompanha: Os pares de lados são 1×12, 2×6 e 3×4, com perímetros 26, 16 e 14.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
