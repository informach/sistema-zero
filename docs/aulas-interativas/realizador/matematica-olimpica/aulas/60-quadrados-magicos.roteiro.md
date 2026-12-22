# Aula 60 · Somar linhas, colunas e diagonais sem tentar às cegas

**Objetivo observável:** Achar a soma de cada linha de um quadrado mágico 3 × 3 somando todos os números e dividindo por três, escrever 3S = T e justificar pela partilha do total entre as linhas, prever como a soma muda quando todos os números crescem igual e completar a grade sem tentar às cegas.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-60.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A grade da prova de raciocínio

**Clipe:** `video-60-ideia`

**Na tela:** No "Estudando para o concurso, a Débora encontra uma grade três por três para completar com os números de um a nove, uma vez cada, com a mesma soma nas linhas, nas colunas e nas diagonais.", apartamento da Débora; Débora à mesa com a apostila do concurso aberta na grade 3 × 3 vazia e os números 1 a 9. Helena à esquerda. No "Tentar às cegas pode levar a noite inteira.", os números 1 a 9 em fila; arcos ligam 1 e 9, 2 e 8, 3 e 7, 4 e 6, cada um com “10”; o 5 sozinho; embaixo, 4 × 10 + 5 = 45. No "Se as três linhas usam os nove números uma vez, quanto soma cada linha?", pausa de 3 s: a grade com as três linhas contornadas, sem números. No "Quinze.", o 45 se divide em três partes iguais, uma em cada linha: 15, 15, 15. No "Em símbolos: T é a soma de todos e S a soma de cada linha.", embaixo da grade: 3S = T e S = T ÷ 3; a legenda: T = soma de todos, S = soma de cada linha. No "No quadro de decisão, outra questão da mesma prova: a grade usa os números de dez a dezoito.", quadro de decisão. Situação: “Grade com 10 a 18: soma de cada linha?”. Caminhos: “Somar todos e ÷ 3”, “Testar até uma linha fechar”, “Achar o maior número”. No "Qual caminho dá a soma com certeza?", pausa de 3 s: os três caminhos parados, sem marca. No "Somar todos e dividir por três: cento e vinte e seis, e quarenta e dois em cada linha.", em Razão: 10 + … + 18 = 126 e 126 ÷ 3 = 42; “testar até fechar” riscado. No "Explique em voz alta por que a Débora divide o total por três, e não por nove.", pausa de 3 s: volta à mesa com a grade, a notação e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Estudando para o concurso, a Débora encontra uma grade três por três para completar com os números de um a nove, uma vez cada, com a mesma soma nas linhas, nas colunas e nas diagonais. [engaging, energetic, conversational voice] Tentar às cegas pode levar a noite inteira. Antes de pôr qualquer número, ela calcula a soma dos nove. Se faz tempo que você não soma uma sequência, junte as pontas: um com nove, dois com oito, três com sete, quatro com seis dão dez cada, e o cinco sobra: quarenta e cinco. [curious] Se as três linhas usam os nove números uma vez, quanto soma cada linha? [short pause] [pleased, lively voice] Quinze. As três linhas usam todos os números uma vez, então cada linha leva um terço do total. [confident, clear, unhurried voice] Em símbolos: T é a soma de todos e S a soma de cada linha. Três S é igual a T, então S é T dividido por três. Vale porque as linhas não se cruzam e cobrem a grade inteira. [engaging, energetic, conversational voice] No quadro de decisão, outra questão da mesma prova: a grade usa os números de dez a dezoito. Os caminhos: somar todos e dividir por três; testar números até uma linha fechar; ou achar o maior número da grade. [curious] Qual caminho dá a soma com certeza? [short pause] [pleased, lively voice] Somar todos e dividir por três: cento e vinte e seis, e quarenta e dois em cada linha. Uma linha que fecha por tentativa não garante as colunas. [upbeat, encouraging voice] Explique em voz alta por que a Débora divide o total por três, e não por nove. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Somar de novo ou ver o que cresceu

**Clipe:** `video-60-aplicar`

**Na tela:** No "Na mesa de estudo, o André pega a mesma questão, numa versão que troca os números de um a nove pelos de seis a catorze.", mesa de estudo à noite; André e Débora sentados com a grade 3 × 3 e a fila 6 a 14. Helena à esquerda. No "O André somou tudo de novo: seis com catorze, sete com treze, oito com doze, nove com onze, quatro pares de vinte, mais o dez do meio: noventa.", metade esquerda: a fila 6 a 14 com os arcos dos pares de 20 e o 10 sozinho; embaixo, 90 ÷ 3 = 30. No "A Débora olhou o que cresceu: cada número subiu cinco.", metade direita, a mesma grade de partida: cada número com “+ 5”; embaixo, 15 + 3 × 5 = 30. No "Quando o atalho da Débora funciona, e quando só a soma do André serve?", pausa de 3 s: as duas metades paradas, lado a lado. No "O atalho mostra a estrutura: se cada número cresce o mesmo tanto, cada linha cresce três vezes esse tanto.", embaixo do atalho, o rótulo “Todos crescem igual”; embaixo da soma, “Qualquer conjunto”. No "Agora é a sua vez, com a grade.", fusão para o palco do jogo da aula 60; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Somar todos”, “Repartir em 3”, “Completar”. No "A grade agora usa os números de vinte e um a vinte e nove.", visual do jogo: a grade 3 × 3 com quatro números dados e as peças soltas embaixo. No "Antes de somar, aposte: a soma de cada linha passa de setenta?", pausa de 3 s: nenhuma peça entra na grade.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na mesa de estudo, o André pega a mesma questão, numa versão que troca os números de um a nove pelos de seis a catorze. Quanto soma cada linha agora? [engaging, energetic, conversational voice] O André somou tudo de novo: seis com catorze, sete com treze, oito com doze, nove com onze, quatro pares de vinte, mais o dez do meio: noventa. Noventa dividido por três, trinta. [confident, clear, unhurried voice] A Débora olhou o que cresceu: cada número subiu cinco. Cada linha tem três números, então cresce três vezes cinco: quinze mais quinze, trinta. [curious] Os dois acharam trinta. Quando o atalho da Débora funciona, e quando só a soma do André serve? [short pause] [pleased, lively voice] O atalho mostra a estrutura: se cada número cresce o mesmo tanto, cada linha cresce três vezes esse tanto. Mas ele pede uma soma conhecida e os nove crescendo igual. Somar todos e dividir por três vale para qualquer conjunto de nove números que forme o quadrado. [upbeat, encouraging voice] Agora é a sua vez, com a grade. O plano tem três passos: somar todos, repartir em três e completar. [engaging, energetic, conversational voice] A grade agora usa os números de vinte e um a vinte e nove. [curious] Antes de somar, aposte: a soma de cada linha passa de setenta? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 21 a 29. Rever: “No vídeo: as três linhas usam todos os números uma vez, então cada linha leva um terço do total.”
2. **Agora outro caso:** Agora os números vão de 34 a 42. Quanto soma cada linha? Use o teclado. Rever: “No vídeo: se cada número cresce o mesmo tanto, cada linha cresce três vezes esse tanto.”

**Verificação da apostila:** Usando os números de 1 a 9 uma vez em um quadrado mágico 3×3, qual é a soma de cada linha? Referência para quem acompanha: A soma de todos é 45; as três linhas têm a mesma soma: 45/3=15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
