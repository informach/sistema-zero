# Aula 22 · Divisibilidade e o que sobra

**Objetivo observável:** Escrever uma divisão como n = d · q + r com o resto entre zero e d − 1, explicar por que o resto é sempre menor que o divisor e mostrar que, em somas e produtos, só o resto de cada número decide o resto do resultado.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-22.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Latas na prateleira

**Clipe:** `video-22-ideia`

**Na tela:** No "Chegaram cento e trinta e oito latas de tinta na loja.", loja de materiais; André de uniforme diante da prateleira, com as caixas de latas no chão; uma etiqueta: “138 latas · fileiras de 12”. Helena à esquerda. No "Se faz tempo que você não divide com resto: cento e trinta e oito dividido por doze dá onze fileiras cheias, que são cento e trinta e duas latas, e sobram seis.", a prateleira com 11 fileiras de 12 acesas, uma a uma, e 6 latas no balcão; embaixo, “11 · 12 = 132; 138 − 132 = 6”. No "Na notação, n igual a d vezes q, mais r: n é o total, d é o tamanho do grupo, q é quantos grupos cheios, e r é o resto, entre zero e d menos um.", embaixo: n = d · q + r, com 0 ≤ r ≤ d − 1; sob cada letra, o nome: “total”, “tamanho do grupo”, “grupos cheios”, “resto”; ao lado, 138 = 12 · 11 + 6. No "Por que o resto não pode ser doze ou mais?", pausa de 3 s: o 6 do balcão pisca; ao lado, “e se fossem 12 ou mais?”. No "Com doze latas soltas ou mais, cabe outra fileira cheia, e q aumenta.", doze latas soltas formam outra fileira e voltam para a prateleira: q vira q + 1; “r < d” com contorno. No "No quadro de decisão: uma granja produziu quatrocentos e setenta ovos, e só bandeja completa, de trinta, vai para o mercado.", o quadro de decisão com as três áreas fixas; na área Situação: “470 ovos. Bandejas de 30. Só bandeja completa vai ao mercado.”. No "Três caminhos: escrever quatrocentos e setenta como trinta vezes q, mais r; dividir na calculadora e arredondar para cima; ou contar quantos ovos faltam para a próxima bandeja.", pausa de 3 s: na área Caminhos: “470 = 30 · q + r”, “470 ÷ 30 ≈ 15,7 → 16”, “quanto falta para a próxima bandeja”. No "O primeiro: trinta vezes quinze, mais vinte.", na área Razão: “470 = 30 · 15 + 20; o resto 20 < 30 não completa bandeja.”; o primeiro cartão com contorno. No "Diga em voz alta como ficam cento e quarenta e cinco latas em fileiras de doze, na forma n igual a d vezes q, mais r.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a notação ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Chegaram cento e trinta e oito latas de tinta na loja. O André arruma na prateleira em fileiras de doze, e o que não fecha uma fileira vai para o balcão. [confident, clear, unhurried voice] Se faz tempo que você não divide com resto: cento e trinta e oito dividido por doze dá onze fileiras cheias, que são cento e trinta e duas latas, e sobram seis. Na notação, n igual a d vezes q, mais r: n é o total, d é o tamanho do grupo, q é quantos grupos cheios, e r é o resto, entre zero e d menos um. [curious] Por que o resto não pode ser doze ou mais? [short pause] [pleased, lively voice] Com doze latas soltas ou mais, cabe outra fileira cheia, e q aumenta. Por isso o resto é sempre menor que o tamanho do grupo, e cada divisão tem um só par de quociente e resto, para n e d inteiros positivos. [thoughtful] No quadro de decisão: uma granja produziu quatrocentos e setenta ovos, e só bandeja completa, de trinta, vai para o mercado. Quantas bandejas vão? [curious] Três caminhos: escrever quatrocentos e setenta como trinta vezes q, mais r; dividir na calculadora e arredondar para cima; ou contar quantos ovos faltam para a próxima bandeja. Qual responde? [short pause] [pleased, lively voice] O primeiro: trinta vezes quinze, mais vinte. Vão quinze bandejas, e os vinte ovos, menos que trinta, não completam outra. Arredondar mandaria uma bandeja incompleta; o terceiro responde outra pergunta. [upbeat, encouraging voice] Diga em voz alta como ficam cento e quarenta e cinco latas em fileiras de doze, na forma n igual a d vezes q, mais r. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · O dia da semana do boleto

**Clipe:** `video-22-ideia-1`

**Na tela:** No "No escritório, hoje é quarta-feira.", escritório da Débora; ela diante dos monitores com o calendário aberto; André, de visita, sentado ao lado. No quadro: “hoje: quarta · vence em 180 dias”. Helena à esquerda. No "A Débora abre o calendário do computador e avança mês a mês até a data.", na metade esquerda, o calendário da Débora avançando mês a mês, até uma segunda-feira marcada. No "O André usa o resto: cento e oitenta é sete vezes vinte e cinco, mais cinco.", na metade direita, na mesma altura: 180 = 7 · 25 + 5; uma roda de sete dias anda 5 casas, de quarta a segunda. No "E se o cliente tiver três boletos seguidos, cada um cento e oitenta dias depois do outro?", pausa de 3 s: as duas metades paradas; embaixo, “3 × 180 dias?”. No "O André não refaz a conta grande: em somas e produtos, dá para trocar cada número pelo seu resto.", na direita: 3 · 180 → 3 · 5 = 15 = 7 · 2 + 1; a roda anda 1 casa: quinta. No "O calendário mostra a data inteira e não erra, mas é uma conta por vez.", embaixo da esquerda, o rótulo “Mostra a data inteira”; embaixo da direita, “Qualquer prazo: só somas e produtos, e reduzir de novo”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 22; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos de 6”, “Ver a sobra”, “Registrar”. No "São vinte peças soltas, para fazer grupos de seis.", visual do jogo: 20 peças soltas e as bandejas vazias, com o botão “+1 grupo de 6”. No "Antes de agrupar, aposte: vinte peças em grupos de seis, vai sobrar alguma peça?", pausa de 3 s: nenhuma peça vai para as bandejas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, hoje é quarta-feira. Um cliente tem um boleto que vence daqui a cento e oitenta dias, e a Débora quer saber o dia da semana para avisar. [engaging, energetic, conversational voice] A Débora abre o calendário do computador e avança mês a mês até a data. Cai numa segunda-feira. O André usa o resto: cento e oitenta é sete vezes vinte e cinco, mais cinco. As semanas inteiras não mudam o dia; só o resto anda: cinco dias depois de quarta, segunda. [curious] E se o cliente tiver três boletos seguidos, cada um cento e oitenta dias depois do outro? Qual método você usaria? [short pause] [confident, clear, unhurried voice] O André não refaz a conta grande: em somas e produtos, dá para trocar cada número pelo seu resto. Três vezes cinco dá quinze, que deixa resto um por sete: o último boleto cai um dia depois de quarta, numa quinta. [pleased, lively voice] O calendário mostra a data inteira e não erra, mas é uma conta por vez. O resto chega direto para qualquer prazo, com uma condição: a troca pelo resto só vale em somas e produtos de inteiros, e o resultado é reduzido de novo por sete. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: grupos de seis, ver a sobra e registrar. [engaging, energetic, conversational voice] São vinte peças soltas, para fazer grupos de seis. [curious] Antes de agrupar, aposte: vinte peças em grupos de seis, vai sobrar alguma peça? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** 20 peças. Faça grupos de 6: toque em "+1 grupo de 6". Rever: “No vídeo: o resto é sempre menor que o tamanho do grupo.”
2. **Agora outro caso:** Os cartões deixam resto 2 por 6. Toque num deles e veja a máquina. Rever: “No vídeo: em somas e produtos, dá para trocar cada número pelo seu resto.”

**Verificação da apostila:** Um número deixa resto 2 na divisão por 5. Qual resto seu triplo mais 1 deixa por 5? Referência para quem acompanha: 3×2+1=7, cujo resto por 5 é 2.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o rodízio do café

**Clipe:** `video-22-conferir`

**Na tela:** No "No escritório, quatro colegas fazem o café em rodízio, um dia útil cada, na ordem da lista, e a Débora é a quarta.", escritório; Débora junto à copa, com a lista do rodízio presa no quadro de avisos: “1, 2, 3, 4 (Débora)”; a garrafa térmica na mesa. Helena à esquerda. No "Ela quer saber quem faz o café no dia útil quarenta e escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “4 pessoas; a 1ª começa no dia 1.” 2. “40 = 4 · 10 + 0.” 3. “Resto 0: posição 0, a 1ª da lista.” 4. “Avisar a 1ª.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "É a linha três.", a linha 3 ganha contorno; embaixo, a fila dos dias 1 a 8 com as posições 1, 2, 3, 4, 1, 2, 3, 4; o dia 4 e o dia 8 marcados “resto 0 → a 4ª”. No "A linha três usou, sem dizer, uma contagem que começa no zero.", ao lado: “começa em 1: resto 0 → o último; resto r → a posição r”. No "A Débora reescreveu.", Débora risca as linhas 3 e 4 e escreve “3. Resto 0: fecha o rodízio, a 4ª.” e “4. O dia 40 é meu.”. No "Diga em voz alta quem faz o café no dia útil quarenta e um, e como o resto mostra isso.", pausa de 3 s: a solução reescrita parada, com a fila dos dias embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, quatro colegas fazem o café em rodízio, um dia útil cada, na ordem da lista, e a Débora é a quarta. O dia útil um foi da primeira da lista. [engaging, energetic, conversational voice] Ela quer saber quem faz o café no dia útil quarenta e escreveu em linhas. Um: quatro pessoas, e a primeira começa no dia um. Dois: quarenta é quatro vezes dez, mais zero. Três: resto zero é a posição zero, a primeira da lista. Quatro: avisar a primeira. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] É a linha três. A lista começa na posição um, não na zero. Resto zero quer dizer que o dia quarenta fecha um rodízio inteiro: é o último da lista, a quarta. Confira no começo: o dia quatro também tem resto zero, e é da Débora. [thoughtful] A linha três usou, sem dizer, uma contagem que começa no zero. Quando o ciclo começa em um, o resto zero corresponde ao último do ciclo. [pleased, lively voice] A Débora reescreveu. Três: resto zero, o dia fecha o rodízio, é a quarta da lista. Quatro: o dia quarenta é meu. [upbeat, encouraging voice] Diga em voz alta quem faz o café no dia útil quarenta e um, e como o resto mostra isso. [short pause] Quando terminar, clique em Concluir aula.
```
