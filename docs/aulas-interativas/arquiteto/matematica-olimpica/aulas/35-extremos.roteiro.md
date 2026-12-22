# Aula 35 · Como saber que não existe uma escolha melhor

**Objetivo observável:** Listar em ordem todos os retângulos de lados inteiros com uma área dada, medir o contorno de cada um pela soma dos quatro lados e justificar pela lista completa que nenhum outro tem contorno menor.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-35.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A cerca do canteiro

**Clipe:** `video-35-ideia`

**Na tela:** No "Na horta comunitária, a Debinha e o Dedé vão montar um canteiro retangular com trinta e seis placas quadradas de um metro, e a cerca vai em volta.", horta comunitária; uma pilha de 36 placas quadradas e um rolo de cerca; Dedé segura a prancheta, Debinha agachada ao lado do canteiro vazio. Helena à esquerda. No "Aposto que o canteiro comprido gasta menos cerca, porque é fininho.", Dedé fala, com a prancheta na mão; no quadro de investigação, área Hipótese: “o mais comprido gasta menos”; nada mais se mexe. No "Ele mediu o de um por trinta e seis: setenta e quatro metros.", ao lado da hipótese, a faixa 1 × 36 com o contorno 74 m. No "Com a área fixa, a vezes b é trinta e seis, e o contorno é P igual a dois vezes a mais b: a é o número de linhas, b o de colunas, e cada lado aparece duas vezes na volta.", embaixo: a × b = 36 e P = 2(a + b), com a legenda: a = linhas; b = colunas; 2 = cada lado aparece duas vezes. No "Depois ele escreveu em linhas: um por trinta e seis, setenta e quatro; dois por dezoito, quarenta; quatro por nove, vinte e seis.", a solução do Dedé em linhas numeradas: 1. 1 × 36 → 74. 2. 2 × 18 → 40. 3. 4 × 9 → 26. 4. O menor é 26. No "O critério da prova: a lista não pode pular nenhuma linha.", pausa de 3 s: nada se mexe; entre as linhas 2 e 3, um espaço pulsa. No "Não passa: faltaram três por doze, com trinta, e seis por seis, com vinte e quatro.", a lista da Debinha cresce linha a linha: 1 × 36 (74), 2 × 18 (40), 3 × 12 (30), 4 × 9 (26), 5 × ? (não fecha), 6 × 6 (24); o 9 × 4 aparece apagado como “o 4 × 9 girado”. No "O seis por seis vence, e quem prova é a lista completa, não o palpite de que o mais quadrado ganha.", o 6 × 6 ganha contorno verde; ao lado, “lista completa = prova” e “lados inteiros”. No "Explique em voz alta por que a lista pode parar no seis.", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na horta comunitária, a Debinha e o Dedé vão montar um canteiro retangular com trinta e seis placas quadradas de um metro, e a cerca vai em volta. [confident, clear, unhurried voice] Aposto que o canteiro comprido gasta menos cerca, porque é fininho. [engaging, energetic, conversational voice] Ele mediu o de um por trinta e seis: setenta e quatro metros. [confident, clear, unhurried voice] Com a área fixa, a vezes b é trinta e seis, e o contorno é P igual a dois vezes a mais b: a é o número de linhas, b o de colunas, e cada lado aparece duas vezes na volta. [engaging, energetic, conversational voice] Depois ele escreveu em linhas: um por trinta e seis, setenta e quatro; dois por dezoito, quarenta; quatro por nove, vinte e seis. O menor é vinte e seis. [curious] O critério da prova: a lista não pode pular nenhuma linha. A lista do Dedé passa? [short pause] [reassuring, encouraging voice] Não passa: faltaram três por doze, com trinta, e seis por seis, com vinte e quatro. A Debinha refez em ordem: liste os pares de lados em ordem, sem pular nenhuma linha. Com cinco linhas não fecha, e depois do seis os pares só se repetem girados. [thoughtful] O seis por seis vence, e quem prova é a lista completa, não o palpite de que o mais quadrado ganha. O limite: a prova vale para lados inteiros. [upbeat, encouraging voice] Explique em voz alta por que a lista pode parar no seis. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Até onde testar

**Clipe:** `video-35-aplicar`

**Na tela:** No "Na aula, a professora pediu todos os retângulos com trinta e dois quadradinhos, de lados inteiros.", sala do 9º ano; Dedé e Debinha de uniforme, cada um com uma folha quadriculada; no quadro branco: “32 quadradinhos”. Helena à esquerda. No "O Dedé testou todas as linhas, de uma até trinta e duas: trinta e dois testes, e só três pares fecharam.", metade esquerda: uma tabela longa de 1 a 32 linhas, a maioria riscada; ficam 1 × 32, 2 × 16 e 4 × 8, e os mesmos girados lá embaixo. No "A Debinha testou as linhas uma a uma até elas passarem das colunas.", metade direita, mesma altura: as linhas 1 a 5; 1 × 32, 2 × 16 e 4 × 8 fecham; 3 e 5 não fecham. No "Mas por que parar no seis, se ainda sobra linha para testar?", o Zappy aparece no canto do quadro branco, longe das duas listas, e fala; Helena e a dupla olham para ele. No "Boa pergunta, Zappy!", na metade direita, o 6 aparece com 6 × 6 = 36 > 32 e uma barreira. No "O que cada estratégia mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A tabela do Dedé não precisa de argumento, mas cresce com o número.", embaixo do Dedé, o rótulo “Testa tudo”; embaixo da Debinha, “Para cedo, com um porquê”; o 8 × 4 do Dedé ganha uma seta até o 4 × 8 da Debinha. No "Agora é a sua vez.", fusão para o palco do jogo da aula 35; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Listar todos”, “Medir o contorno”, “Escolher o menor”. No "São dezoito quadradinhos, e o um por dezoito já está na lista.", visual do jogo: 18 quadradinhos numa linha, o controle de linhas em 1 e a lista com 1 × 18 e o contorno dele. No "Faça a sua aposta: quantos retângulos diferentes cabem na lista de dezoito, contando o um por dezoito?", pausa de 3 s: o controle de linhas não se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na aula, a professora pediu todos os retângulos com trinta e dois quadradinhos, de lados inteiros. [engaging, energetic, conversational voice] O Dedé testou todas as linhas, de uma até trinta e duas: trinta e dois testes, e só três pares fecharam. A Debinha testou as linhas uma a uma até elas passarem das colunas. [curious] Mas por que parar no seis, se ainda sobra linha para testar? [engaging, energetic, conversational voice] Boa pergunta, Zappy! Teste as linhas uma a uma até elas passarem das colunas: com seis linhas já não cabe, porque seis vezes seis passa de trinta e dois. [curious] As duas listas têm os mesmos retângulos. O que cada estratégia mostra que a outra não mostra? [short pause] [pleased, lively voice] A tabela do Dedé não precisa de argumento, mas cresce com o número. A da Debinha para cedo e precisa de um porquê: depois das linhas passarem das colunas, cada par é um par antigo girado. Os dois provam que a lista está completa. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, listar todos; depois, medir o contorno; e, por fim, escolher o menor. [engaging, energetic, conversational voice] São dezoito quadradinhos, e o um por dezoito já está na lista. [curious] Faça a sua aposta: quantos retângulos diferentes cabem na lista de dezoito, contando o um por dezoito? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Com 18 quadradinhos, que retângulos dá para fazer? 1 × 18 já está na lista. Mude as linhas e guarde. Rever: “No vídeo: liste os pares de lados em ordem, sem pular nenhuma linha.”
2. **Agora outro caso:** Agora são 21 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo. Rever: “No vídeo: teste as linhas uma a uma até elas passarem das colunas.”

**Verificação da apostila:** Com 12 quadradinhos, forme um retângulo com lados inteiros. Qual é o menor perímetro? Referência para quem acompanha: Os pares de lados são 1×12, 2×6 e 3×4, com perímetros 26, 16 e 14.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
