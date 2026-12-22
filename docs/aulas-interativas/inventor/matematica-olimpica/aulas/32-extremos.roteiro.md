# Aula 32 · Como saber que não existe uma escolha melhor

**Objetivo observável:** Listar em ordem todos os retângulos que se formam com uma quantidade de quadradinhos, saber quando a lista está completa e escolher o de menor contorno com a certeza de não ter esquecido nenhum.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-32.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena sem voz própria; todo jovem ilustrado é um dos dois. O Zappy não aparece nem fala no vídeo: ele acompanha o Faça você na página.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Quando a lista está completa

**Clipe:** `video-32-ideia`

**Na tela:** No "A Debinha organiza o palco da banda da escola com dezoito placas quadradas iguais, e vai passar uma fita de luz em volta.", pátio da escola; Debinha com o crachá de organização ao lado da pilha de 18 placas e do rolo de fita de LED; Dedé carrega uma caixa de som. Helena à esquerda. No "O Dedé apostou numa passarela comprida, de uma placa de largura.", vista de cima: as 18 placas numa fila só, comprida; a área Hipótese do quadro de investigação mostra “a passarela?”. No "E você, que formato aposta?", pausa de 3 s: nada se mexe. No "Para testar, a Debinha fez uma lista em ordem pelo número de linhas: uma linha de dezoito, duas de nove, três de seis.", os três retângulos aparecem um de cada vez, na mesma escala, e cada um entra numa linha da tabela: 1 × 18, 2 × 9, 3 × 6. No "E com seis linhas de três?", pausa de 3 s: tentativas tracejadas de 4 e 5 linhas mostram placas sobrando e somem; o retângulo de 6 linhas de 3 aparece. No "É o três por seis virado.", o retângulo de 6 por 3 gira e cai em cima do de 3 por 6; a tabela ganha uma linha de fechamento. No "O contorno tem dois lados de cada tamanho, então é duas vezes a soma dos lados.", ao lado da tabela, 2 × (1 + 18) = 38, 2 × (2 + 9) = 22 e 2 × (3 + 6) = 18; o parêntese ganha o rótulo “os dois lados”. No "A passarela do Dedé teve o maior contorno.", Helena de volta; o Dedé ri e desfaz a passarela; Debinha marca o 3 × 6 na prancheta. No "Explique em voz alta como a Debinha soube que a lista tinha acabado.", pausa de 3 s: a tabela parada com os três retângulos e os contornos.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha organiza o palco da banda da escola com dezoito placas quadradas iguais, e vai passar uma fita de luz em volta. A fita é cara, então ela quer o palco com o menor contorno. [thoughtful] O Dedé apostou numa passarela comprida, de uma placa de largura. [curious] E você, que formato aposta? [short pause] [confident, clear, unhurried voice] Para testar, a Debinha fez uma lista em ordem pelo número de linhas: uma linha de dezoito, duas de nove, três de seis. [curious] Com quatro ou cinco linhas não dá, porque sobram placas. E com seis linhas de três? [short pause] [pleased, lively voice] É o três por seis virado. Por isso, liste em ordem, linha por linha, até os retângulos começarem a se repetir virados: aí todos já apareceram. [confident, clear, unhurried voice] O contorno tem dois lados de cada tamanho, então é duas vezes a soma dos lados. A passarela tem trinta e oito, o dois por nove tem vinte e dois, e o três por seis tem dezoito. [engaging, energetic, conversational voice] A passarela do Dedé teve o maior contorno. E, como a lista está completa, a Debinha sabe que não existe palco com menos fita. [upbeat, encouraging voice] Explique em voz alta como a Debinha soube que a lista tinha acabado. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Dois testes ou a lista toda

**Clipe:** `video-32-aplicar`

**Na tela:** No "Na horta do bairro, o Dedé vai cercar um canteiro retangular de trinta e seis quadradinhos de terra, e a tela da cerca vem por metro.", horta comunitária; Dedé de luvas e boné ao lado do rolo de tela; Debinha com uma folha de contas. Helena à esquerda. No "O Dedé testou dois canteiros: um de dois por dezoito, com contorno quarenta, e o seis por seis, com vinte e quatro.", na metade esquerda, os dois canteiros do Dedé desenhados na malha, com os contornos 40 e 24. No "A Debinha fez a lista toda, em ordem: um por trinta e seis, dois por dezoito, três por doze, quatro por nove e seis por seis.", na metade direita, na mesma altura, a tabela da Debinha com cinco linhas e os contornos 74, 40, 30, 26 e 24. No "Quem pode afirmar que não existe um canteiro com menos cerca?", pausa de 3 s: as duas metades paradas. No "Só a Debinha.", embaixo dos testes, o rótulo “Dois testes”; embaixo da lista, “Todos os casos”, com contorno. No "Nas duas listas da aula, o retângulo mais parecido com um quadrado teve o menor contorno.", Helena de volta; ao lado dela, as duas tabelas da aula, com a última linha de cada uma acesa. No "Agora é a sua vez.", fusão para o palco do jogo da aula 32; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Listar todos”, “Medir o contorno”, “Escolher o menor”. No "São dezesseis quadradinhos, e o um por dezesseis já está na lista.", visual do jogo: os dezesseis quadradinhos soltos e a tabela só com a linha de 1 × 16, sem o contorno. No "Antes de testar, aposte: esse retângulo mais comprido tem o menor contorno?", pausa de 3 s: nenhum quadradinho se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na horta do bairro, o Dedé vai cercar um canteiro retangular de trinta e seis quadradinhos de terra, e a tela da cerca vem por metro. [engaging, energetic, conversational voice] O Dedé testou dois canteiros: um de dois por dezoito, com contorno quarenta, e o seis por seis, com vinte e quatro. Escolheu o seis por seis. A Debinha fez a lista toda, em ordem: um por trinta e seis, dois por dezoito, três por doze, quatro por nove e seis por seis. [curious] Os dois escolheram o mesmo canteiro. Quem pode afirmar que não existe um canteiro com menos cerca? [short pause] [reassuring, encouraging voice] Só a Debinha. O Dedé acertou, mas dois testes não bastam: algum canteiro fora da conta podia ser melhor. Só a lista completa prova que não existe escolha melhor. [thoughtful] Nas duas listas da aula, o retângulo mais parecido com um quadrado teve o menor contorno. É uma boa hipótese para prever, mas, num caso novo, quem prova é a lista. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: listar todos, medir o contorno e escolher o menor. [engaging, energetic, conversational voice] São dezesseis quadradinhos, e o um por dezesseis já está na lista. [curious] Antes de testar, aposte: esse retângulo mais comprido tem o menor contorno? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões.

1. **Como no vídeo:** Com 16 quadradinhos, que retângulos dá para fazer? 1 × 16 já está na lista. Mude as linhas e guarde. Rever: “No vídeo: liste em ordem, linha por linha, até os retângulos começarem a se repetir virados.”
2. **Agora outro caso:** Agora são 24 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo. Rever: “No vídeo: só a lista completa prova que não existe escolha melhor.”

**Verificação da apostila:** Com 12 quadradinhos, forme um retângulo com lados inteiros. Qual é o menor perímetro? Referência para quem acompanha: Os pares de lados são 1×12, 2×6 e 3×4, com perímetros 26, 16 e 14.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
