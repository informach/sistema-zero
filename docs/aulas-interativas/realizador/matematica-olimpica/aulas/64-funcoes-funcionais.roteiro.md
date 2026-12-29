# Aula 64 · Equações funcionais: escolhas que revelam a regra

**Objetivo observável:** Escolher entradas que revelam valores novos de uma função com f(x + y) = f(x) + f(y), registrar cada valor na tabela, chegar a f(n) = n · f(1) para n inteiro positivo e reconhecer quando a regra não vale para uma cobrança real (a parte fixa não soma).

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-64.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Escolhas que revelam a regra

**Clipe:** `video-64-ideia`

**Na tela:** No "No escritório de contabilidade, a Débora repara que o sistema cobra a taxa de dois lotes de notas juntos somando a taxa de cada lote.", escritório da Débora; no monitor, o relatório: “taxa de 2 lotes = taxa de 1 + taxa de 1”, “1 lote: R$ 7”. Débora à mesa; Helena à esquerda. No "Se faz tempo que você não vê função: f de x é a saída quando a entrada é x, aqui a taxa de x lotes.", embaixo: f(x + y) = f(x) + f(y); f(1) = 7; a legenda: x, y = número de lotes, inteiros; f(x) = a taxa de x lotes. No "A Débora fez uma tabela e escolheu entradas que ela já tinha: com x e y iguais a um, sai f de dois, sete mais sete, catorze.", a tabela n = 0 a 6 com f(1) = 7; acendem, uma de cada vez, f(2) = 7 + 7 = 14 e f(3) = 14 + 7 = 21. No "E se ela escolher x igual a zero e y igual a um, o que a tabela ganha?", pausa de 3 s: os cartões x = 0 e y = 1 acendem; a coluna f(0) fica com um ponto de interrogação. No "Só f de zero, que é zero, porque f de zero mais um é f de zero mais f de um.", f(0 + 1) = f(0) + f(1) ⇒ f(0) = 0; a coluna f(0) ganha 0 em cinza. No "Repetindo, cada passo soma f de um mais uma vez.", f(n) = f(n − 1) + f(1) = … = n · f(1); f(6) = 6 × 7 = 42; a legenda: n inteiro positivo; ao lado, f(½) + f(½) = f(1) ⇒ f(½) = 3,5; para todos os reais, falta uma hipótese. No "Explique do seu jeito por que f de n é n vezes f de um, e para quais entradas isso está garantido.", pausa de 3 s: volta ao escritório com a tabela e a prova, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório de contabilidade, a Débora repara que o sistema cobra a taxa de dois lotes de notas juntos somando a taxa de cada lote. Um lote sozinho paga sete reais. [confident, clear, unhurried voice] Se faz tempo que você não vê função: f de x é a saída quando a entrada é x, aqui a taxa de x lotes. A regra do sistema se escreve f de x mais y igual a f de x mais f de y, e f de um é sete. [engaging, energetic, conversational voice] A Débora fez uma tabela e escolheu entradas que ela já tinha: com x e y iguais a um, sai f de dois, sete mais sete, catorze. Com x igual a dois e y igual a um, sai f de três, catorze mais sete, vinte e um. [curious] E se ela escolher x igual a zero e y igual a um, o que a tabela ganha? [short pause] [thoughtful] Só f de zero, que é zero, porque f de zero mais um é f de zero mais f de um. É verdade, mas não aproxima de nenhum valor novo. A escolha que revela usa saídas que a tabela já tem. Repetindo, cada passo soma f de um mais uma vez. Por isso f de n é n vezes f de um, para n inteiro positivo: f de seis é seis vezes sete, quarenta e dois. Nas frações também vale: f de meio é metade de f de um. Para todos os reais, falta uma condição, como ser contínua. [upbeat, encouraging voice] Explique do seu jeito por que f de n é n vezes f de um, e para quais entradas isso está garantido. [short pause] Escolha entradas que revelem a regra.
```

## Parte 2 · Somar um de cada vez ou dobrar

**Clipe:** `video-64-aplicar`

**Na tela:** No "Na mesa de estudo, o André e a Débora treinam para o vestibular: a mesma regra da soma, f de um igual a três, e a pergunta é f de oito.", mesa de estudo; no caderno: f(x + y) = f(x) + f(y), f(1) = 3, f(8) = ?. André e Débora sentados; Helena à esquerda. No "O André somou um de cada vez, de f de dois até f de oito: sete escolhas.", metade esquerda: a cadeia 1 + 1, 2 + 1, 3 + 1, … , 7 + 1, com a tabela enchendo até f(8) = 24. No "A Débora dobrou: um mais um, dois mais dois, quatro mais quatro.", metade direita, o mesmo f(1) = 3 de partida: 1 + 1 → f(2) = 6; 2 + 2 → f(4) = 12; 4 + 4 → f(8) = 24. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "O passo a passo do André mostra a tabela inteira.", embaixo do André, o rótulo “Mostra a tabela inteira”; embaixo da Débora, “Poucas escolhas, qualquer alvo”. No "No quadro de decisão, um frete de quinze reais fixos mais quatro por quilômetro.", quadro de decisão. Situação: “Frete = R$ 15 fixos + R$ 4 por km.” Caminhos: “Somar os fretes de 2 km e de 3 km”; “Separar a taxa e somar só os km”; “Trocar de transportadora”. Razão: vazia. No "Qual caminho dá o frete de cinco quilômetros?", pausa de 3 s: os três caminhos pulsam, um de cada vez. No "Separar a taxa: quinze mais vinte, trinta e cinco reais.", na área Razão: 15 + 5 × 4 = 35; a soma dos dois fretes com as duas taxas de 15 destacadas, riscada. No "Agora é a sua vez.", fusão para o palco do jogo da aula 64; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Escolher x e y”, “Registrar o novo”, “Chegar a f(5)”. No "No jogo, f de um é dezoito, e o alvo é f de cinco.", visual do jogo: a tabela n = 0 a 5 só com f(1) = 18, o alvo f(5) marcado e os cartões de entrada 0 a 4. No "Faça a sua aposta: f de cinco é dezoito mais quatro, cinco vezes dezoito, ou não dá para saber?", pausa de 3 s: nenhum cartão sai do lugar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na mesa de estudo, o André e a Débora treinam para o vestibular: a mesma regra da soma, f de um igual a três, e a pergunta é f de oito. [confident, clear, unhurried voice] O André somou um de cada vez, de f de dois até f de oito: sete escolhas. [engaging, energetic, conversational voice] A Débora dobrou: um mais um, dois mais dois, quatro mais quatro. Três escolhas. [curious] Os dois chegaram a vinte e quatro. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] O passo a passo do André mostra a tabela inteira. O dobro da Débora chega longe com poucas escolhas: escreva o alvo como soma de entradas que a tabela já tem. [thoughtful] No quadro de decisão, um frete de quinze reais fixos mais quatro por quilômetro. O frete de dois quilômetros mais o de três dá o de cinco? Os caminhos: somar os dois fretes; separar a taxa e somar só os quilômetros; ou trocar de transportadora. [curious] Qual caminho dá o frete de cinco quilômetros? [short pause] [pleased, lively voice] Separar a taxa: quinze mais vinte, trinta e cinco reais. Somar os fretes cobra a taxa duas vezes: a regra da soma só vale para a parte que cresce com os quilômetros. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, escolher x e y; depois, registrar o novo; e, por fim, chegar a f de cinco. [engaging, energetic, conversational voice] No jogo, f de um é dezoito, e o alvo é f de cinco. [curious] Faça a sua aposta: f de cinco é dezoito mais quatro, cinco vezes dezoito, ou não dá para saber? [short pause] [upbeat, encouraging voice] Experimente e revise sua previsão.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** f(x + y) = f(x) + f(y) e f(1) = 18. Escolha x e y para revelar f(5). Rever: “No vídeo: a escolha que revela usa saídas que a tabela já tem.”
2. **Agora outro caso:** Agora f(1) = 16. Escolha x e y até revelar f(3). Rever: “No vídeo: escreva o alvo como soma de entradas que a tabela já tem.”

**Verificação da apostila:** f é definida nos inteiros, satisfaz f(x+y)=f(x)+f(y) e f(1)=6. Quanto vale f(5)? Referência para quem acompanha: Somar 1 a si mesmo 5 vezes dá f(5)=5f(1)=30.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
