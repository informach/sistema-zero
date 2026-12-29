# Aula 5 · Divisibilidade e o que sobra

**Objetivo observável:** Dividir uma quantidade em grupos iguais escrevendo o total como grupos vezes tamanho, mais o resto, conferir que o resto é menor que o grupo e explicar por que, numa conta com o número, só o resto importa.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-05.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O resto é menor que o grupo

**Clipe:** `video-5-ideia`

**Na tela:** No "A Debinha está organizando o torneio de vôlei do grêmio: vinte e três pessoas se inscreveram, e cada time tem quatro jogadores.", quadra da escola; Debinha de uniforme, com a prancheta de inscrições, ao lado da rede de vôlei. Helena à esquerda. No "Quantos times completos dá para formar, e vai sobrar alguém?", pausa de 3 s: o quadro de investigação com as três áreas fixas; na área Problema, 23 bolinhas e o rótulo “times de 4”. No "O primeiro rascunho da Debinha foi quatro times e sete pessoas sobrando.", na área Hipótese, quatro grupos de 4 bolinhas cercados por arcos e 7 bolinhas soltas. No "Esse rascunho pode estar certo?", pausa de 3 s: nada se mexe; as 7 bolinhas soltas pulsam. No "Não pode, porque com sete pessoas soltas ainda cabe mais um time de quatro.", quatro das 7 bolinhas soltas ganham um arco e formam o quinto grupo; 3 ficam soltas. No "Repare na conta: vinte e três é igual a quatro vezes cinco, mais três.", na área Teste, 23 = 4 × 5 + 3; cada número ganha o rótulo quando é falado: total, tamanho, times, resto. No "E aqui está a condição que confere qualquer divisão: o resto precisa ser menor que o grupo, senão cabe mais um grupo.", o 3 do resto e o 4 do tamanho ganham contorno, com o sinal de menor entre eles. No "Com trinta pessoas, quantos times de quatro dá para formar? Quantas ficam de fora?", pausa de 3 s: volta ao quadro de investigação completo, parado; Helena ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha está organizando o torneio de vôlei do grêmio: vinte e três pessoas se inscreveram, e cada time tem quatro jogadores. [curious] Quantos times completos dá para formar, e vai sobrar alguém? [short pause] [thoughtful] O primeiro rascunho da Debinha foi quatro times e sete pessoas sobrando. [curious] Esse rascunho pode estar certo? [short pause] [reassuring, encouraging voice] Não pode, porque com sete pessoas soltas ainda cabe mais um time de quatro. São cinco times, e sobram três. [confident, clear, unhurried voice] Repare na conta: vinte e três é igual a quatro vezes cinco, mais três. O vinte e três é o total, o quatro é o tamanho do time, o cinco é o número de times, e o três é o resto. [pleased, lively voice] E aqui está a condição que confere qualquer divisão: o resto precisa ser menor que o grupo, senão cabe mais um grupo. [upbeat, encouraging voice] Com trinta pessoas, quantos times de quatro dá para formar? Quantas ficam de fora? [short pause] Sete times. Sobram duas pessoas.
```

## Parte 2 · Só o resto importa

**Clipe:** `video-5-ideia-1`

**Na tela:** No "Na feira de ciências, o Dedé e a Debinha montaram um truque: a pessoa pensa num número que deixa resto três na divisão por quatro, dobra esse número e soma um.", estande da feira com o cartaz “Adivinho o resto”; Dedé e Debinha de jaleco atrás da mesa. Helena à esquerda. No "Eles prometem dizer o resto do resultado na divisão por quatro sem saber o número pensado. Dá para ter certeza?", pausa de 3 s: nada se mexe. No "A Debinha testou com sete: o dobro mais um dá quinze, que deixa resto três.", na metade esquerda, a tabela de testes da Debinha, uma linha de cada vez: 7 → 15 → resto 3; 11 → 23 → resto 3. No "Dois testes deram certo. Isso prova o truque para qualquer número?", pausa de 3 s: a tabela parada; um ponto de interrogação ao lado dela. No "O Dedé pensou nos grupos: um número que deixa resto três é feito de grupos de quatro, mais três soltos.", na metade direita, na mesma altura, um número desenhado como vários grupos de 4 bolinhas e 3 bolinhas soltas. No "Dobrando, os grupos de quatro continuam grupos de quatro, e as três soltas viram seis.", os grupos se copiam e continuam grupos; as soltas viram 6 e depois 7; quatro delas fecham um grupo novo e 3 ficam soltas. No "Os grupos inteiros continuam grupos inteiros, então só o resto importa.", embaixo da tabela, o rótulo “Dá confiança”; embaixo dos grupos, “Vale para todos”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 5; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos de 3”, “Ver a sobra”, “Registrar”. No "São dezesseis peças, em grupos de três. Antes de agrupar, aposte: vai sobrar alguma peça?", pausa de 3 s: visual do jogo: as 16 peças soltas, sem nenhum grupo formado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na feira de ciências, o Dedé e a Debinha montaram um truque: a pessoa pensa num número que deixa resto três na divisão por quatro, dobra esse número e soma um. [curious] Eles prometem dizer o resto do resultado na divisão por quatro sem saber o número pensado. Dá para ter certeza? [short pause] [engaging, energetic, conversational voice] A Debinha testou com sete: o dobro mais um dá quinze, que deixa resto três. Testou com onze: dá vinte e três, resto três de novo. [curious] Dois testes deram certo. Isso prova o truque para qualquer número? [short pause] [engaging, energetic, conversational voice] O Dedé pensou nos grupos: um número que deixa resto três é feito de grupos de quatro, mais três soltos. [confident, clear, unhurried voice] Dobrando, os grupos de quatro continuam grupos de quatro, e as três soltas viram seis. Somando um, ficam sete soltas: mais um grupo de quatro, e sobram três. [pleased, lively voice] Os grupos inteiros continuam grupos inteiros, então só o resto importa. Os testes da Debinha deram confiança, e o argumento do Dedé vale para todos os números. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: grupos de três, ver a sobra e registrar. [curious] São dezesseis peças, em grupos de três. Antes de agrupar, aposte: vai sobrar alguma peça? [short pause] [upbeat, encouraging voice] Forme os grupos e confira a sobra.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** 16 peças. Faça grupos de 3: toque em "+1 grupo de 3". Rever: “No vídeo: o resto precisa ser menor que o grupo, senão cabe mais um grupo.”
2. **Agora outro caso:** Os cartões deixam resto 2 por 5. Toque num deles e veja a máquina. Rever: “No vídeo: os grupos inteiros continuam grupos inteiros, então só o resto importa.”

**Verificação da apostila:** Um número deixa resto 2 na divisão por 5. Qual resto seu triplo mais 1 deixa por 5? Referência para quem acompanha: 3×2+1=7, cujo resto por 5 é 2.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: o último algarismo

**Clipe:** `video-5-conferir`

**Na tela:** No "Na excursão ao parque de diversões, cada carrinho da montanha-russa leva três pessoas, e a turma tem vinte e dois alunos.", plataforma da montanha-russa; Dedé e Debinha na fila, com a turma desenhada como silhuetas atrás; os carrinhos de três lugares parados. Helena à esquerda. No "A Debinha nem fez conta.", um balão de pensamento sobre a Debinha: 22 termina em 2 → sobram 2. No "Vinte e dois termina em dois: sobram duas pessoas para o último carrinho.", Debinha fala, apontando os carrinhos; nada mais se mexe. No "Onde está a falha nesse atalho?", pausa de 3 s: nada se mexe. No "O último algarismo conta o que sobra em grupos de dez, e não de três.", 22 bolinhas se arrumam em 7 grupos de 3 e 1 solta; embaixo, 22 = 3 × 7 + 1. No "O atalho funciona para grupos de dez, de cinco e de dois, porque esses grupos cabem certinho em dez.", uma dezena de bolinhas: separa-se em 2 grupos de 5 e em 5 grupos de 2, sem sobra; em grupos de 3, sobra 1. No "No fim, a pessoa que sobrou foi no carrinho seguinte, com outra turma.", Debinha ri e aponta o último carrinho, com um lugar ocupado e dois vazios; Dedé acena. No "Como você explicaria à Debinha por que terminar em dois não diz a sobra em grupos de três?", pausa de 3 s: a cena parada nos grupos de 3 e na conta.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na excursão ao parque de diversões, cada carrinho da montanha-russa leva três pessoas, e a turma tem vinte e dois alunos. [thoughtful] A Debinha nem fez conta. [confident, clear, unhurried voice] Vinte e dois termina em dois: sobram duas pessoas para o último carrinho. [curious] Onde está a falha nesse atalho? [short pause] [reassuring, encouraging voice] O último algarismo conta o que sobra em grupos de dez, e não de três. Em grupos de três, vinte e dois é igual a três vezes sete, mais um: sete carrinhos cheios, e sobra uma pessoa. [confident, clear, unhurried voice] O atalho funciona para grupos de dez, de cinco e de dois, porque esses grupos cabem certinho em dez. Para grupos de três, não cabem. [pleased, lively voice] No fim, a pessoa que sobrou foi no carrinho seguinte, com outra turma. [upbeat, encouraging voice] Como você explicaria à Debinha por que terminar em dois não diz a sobra em grupos de três? [short pause] Teste o resto pelo tamanho do grupo.
```
