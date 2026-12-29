# Aula 42 · Somar linhas, colunas e diagonais sem tentar às cegas

**Objetivo observável:** Achar a soma de cada linha de um quadrado mágico 3 × 3 somando todos os números e repartindo pelas três linhas, provar que ela é três vezes o número do centro e completar a grade a partir de uma linha com uma casa só vazia, sem tentar às cegas.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-42.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A soma antes do primeiro número

**Clipe:** `video-42-ideia`

**Na tela:** No "O Dedé quer pôr um quadrado mágico como enigma no jogo dele no Estúdio, com os números de vinte e um a vinte e nove, uma vez cada.", quarto do Dedé; no monitor, uma grade 3 × 3 vazia e as peças 21 a 29 na bandeja. Debinha de pé ao lado. Helena à esquerda. No "Ele começou tentando: põe um número, confere uma linha, desfaz.", a grade se enche e se esvazia três vezes; o relógio do canto avança 10 minutos. No "Dez minutos tentando e nenhuma grade fecha: deve ter um jeito melhor.", Dedé fala, largando a caneta diante da grade vazia; nada mais se mexe. No "Antes de pôr qualquer número, dá para saber quanto cada linha precisa somar?", pausa de 3 s: a grade vazia, parada. No "A Debinha somou todos em pares: vinte e um com vinte e nove, vinte e dois com vinte e oito, quatro pares de cinquenta e o vinte e cinco, duzentos e vinte e cinco.", os pares se ligam por arcos: 21 + 29, 22 + 28, 23 + 27, 24 + 26 e o 25 sozinho; T = 225; S = T ÷ 3 = 75; a legenda: T = soma de todos; S = soma de cada linha. No "E o centro?", as quatro linhas pelo centro acendem; a prova em linhas: 4S = T + 3c; T = 3S; logo S = 3c, e c = T ÷ 9; para 21 a 29, c = 25. No "No quadro de fronteira, a Debinha testou: com nove números seguidos, a soma mágica é sempre ímpar.", quadro de fronteira. Afirmação: “Nove seguidos dão soma mágica ímpar.” Casos: 21 a 29 → 75 (confirma); 22 a 30 → 78 (derruba, com contorno laranja); 2, 4, …, 18 (nem testa). Condição: “o número do meio é ímpar”, porque S = 3c. No "Explique em voz alta, com a linha do meio e as diagonais, por que o centro tem de ser um terço da soma.", pausa de 3 s: volta ao quarto com a grade, a prova e o quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé quer pôr um quadrado mágico como enigma no jogo dele no Estúdio, com os números de vinte e um a vinte e nove, uma vez cada. [engaging, energetic, conversational voice] Ele começou tentando: põe um número, confere uma linha, desfaz. [thoughtful] Dez minutos tentando e nenhuma grade fecha: deve ter um jeito melhor. [curious] Antes de pôr qualquer número, dá para saber quanto cada linha precisa somar? [short pause] [confident, clear, unhurried voice] A Debinha somou todos em pares: vinte e um com vinte e nove, vinte e dois com vinte e oito, quatro pares de cinquenta e o vinte e cinco, duzentos e vinte e cinco. As três linhas usam cada número uma vez, então cada linha soma um terço: setenta e cinco. Em geral, S é igual a T sobre três. [thoughtful] E o centro? Some a linha do meio, a coluna do meio e as duas diagonais: são quatro somas S. Elas usam todos os números uma vez, e o centro mais três vezes. Então quatro S é igual a T mais três vezes o centro, que é três S mais três c. Logo S é igual a três c: o centro é um terço da soma e a média dos nove. No quadro de fronteira, a Debinha testou: com nove números seguidos, a soma mágica é sempre ímpar. De vinte e um a vinte e nove confirma. De vinte e dois a trinta derruba, com setenta e oito. Números de dois em dois nem testam. A condição que salva é o número do meio da lista ser ímpar. [upbeat, encouraging voice] Explique em voz alta, com a linha do meio e as diagonais, por que o centro tem de ser um terço da soma. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Somar tudo de novo ou usar o centro

**Clipe:** `video-42-aplicar`

**Na tela:** No "A Debinha propôs ao Dedé um desafio para o mural do grêmio: um quadrado mágico com os números de cinquenta e um a cinquenta e nove.", sala do Ensino Médio; no mural, um cartaz com a grade 3 × 3 e “51 a 59”. Helena à esquerda. No "O Dedé somou todos de novo, quatrocentos e noventa e cinco, e dividiu por três: cento e sessenta e cinco.", metade esquerda: 51 + 52 + … + 59 = 495; 495 ÷ 3 = 165. No "A Debinha usou o que já estava provado: a soma da linha é três vezes o centro, e o centro é o número do meio da lista, cinquenta e cinco.", metade direita, a mesma lista de partida: a lista 51 a 59 com o 55 no meio, aceso; S = 3c = 3 × 55 = 165. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A soma do Dedé confere tudo e serve para qualquer lista de nove números.", embaixo do Dedé, o rótulo “Vale para qualquer lista”; embaixo da Debinha, “Mostra de onde vem a soma”; uma linha da grade com duas casas cheias e a terceira acesa. No "Agora é a sua vez.", fusão para o palco do jogo da aula 42; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Somar todos”, “Repartir em 3”, “Completar”. No "Os números vão de onze a dezenove, e quatro deles já estão na grade.", visual do jogo: a grade 3 × 3 com 18, 15, 17 e 19 nos lugares e as peças 11, 12, 13, 14 e 16 na bandeja. No "Faça a sua aposta: a soma de cada linha passa de quarenta?", pausa de 3 s: nenhuma peça sai da bandeja.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha propôs ao Dedé um desafio para o mural do grêmio: um quadrado mágico com os números de cinquenta e um a cinquenta e nove. [confident, clear, unhurried voice] O Dedé somou todos de novo, quatrocentos e noventa e cinco, e dividiu por três: cento e sessenta e cinco. [engaging, energetic, conversational voice] A Debinha usou o que já estava provado: a soma da linha é três vezes o centro, e o centro é o número do meio da lista, cinquenta e cinco. Três vezes cinquenta e cinco, cento e sessenta e cinco. [curious] Os dois chegaram à mesma soma. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A soma do Dedé confere tudo e serve para qualquer lista de nove números. A ideia da Debinha mostra de onde vem a soma, mas o centro é o número do meio só quando a lista é simétrica em volta dele, como nove números seguidos. Com a soma na mão, comece por uma linha com uma casa só vazia: ela diz o número que falta, sem tentar às cegas. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, somar todos; depois, repartir em três; e, por fim, completar. [engaging, energetic, conversational voice] Os números vão de onze a dezenove, e quatro deles já estão na grade. [curious] Faça a sua aposta: a soma de cada linha passa de quarenta? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 11 a 19. Rever: “No vídeo: as três linhas usam cada número uma vez, então cada linha soma um terço.”
2. **Agora outro caso:** Agora os números vão de 26 a 34. Quanto soma cada linha? Use o teclado. Rever: “No vídeo: a soma da linha é três vezes o centro. Comece por uma linha com uma casa só vazia.”

**Verificação da apostila:** Usando os números de 1 a 9 uma vez em um quadrado mágico 3×3, qual é a soma de cada linha? Referência para quem acompanha: A soma de todos é 45; as três linhas têm a mesma soma: 45/3=15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
