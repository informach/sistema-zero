# Aula 4 · Contagem em etapas e por casos

**Objetivo observável:** Contar os pares de uma tabela pelo princípio multiplicativo, tirar só os pares proibidos, cada um uma vez, e comparar o complemento com a contagem por casos, dizendo quando cada um é mais curto.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-04.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A camiseta da formatura

**Clipe:** `video-4-ideia`

**Na tela:** No "O grêmio vai escolher a camiseta da formatura do nono ano.", sala do grêmio; Dedé e Debinha à mesa com amostras de camiseta em quatro cores e duas estampas. Helena à esquerda. No "A Debinha quer saber quantos modelos diferentes vão para a votação.", o quadro de investigação aparece com as três áreas fixas; na área Problema, “quantos modelos?”. No "Para mim são oito modelos: quatro mais dois mais dois.", Dedé fala, contando as amostras na mesa; na área Hipótese aparece 4 + 2 + 2 = 8. No "Essa soma conta modelos ou conta peças?", pausa de 3 s: nada se mexe; a soma pulsa. No "No teste, a Debinha desenhou uma árvore: cada camiseta abre dois galhos de estampa, e cada estampa abre dois de posição.", na área Teste, uma árvore cresce: 4 galhos de camiseta, cada um com 2 de estampa e cada um desses com 2 de posição; as 16 pontas acendem; na área Hipótese, o 8 é riscado. No "A árvore mostra o princípio multiplicativo: a vezes b vezes c.", embaixo da árvore, a · b · c = 4 · 2 · 2; sob cada letra, o nome da etapa: “camiseta”, “estampa”, “posição”. No "Mas a estampa branca some na camiseta branca, e esses modelos não valem.", Helena de frente; ao lado dela, uma camiseta branca com a estampa branca quase invisível e um ponto de interrogação. No "Então conte todas as combinações e tire só as proibidas: estampa branca na camiseta branca, na frente ou nas costas, são um vezes um vezes dois, dois modelos.", na árvore, as duas pontas da camiseta branca com estampa branca são riscadas; embaixo, 16 − 1 · 1 · 2 = 14. No "Diga em voz alta quantos modelos haveria se a estampa também pudesse ir na manga.", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai escolher a camiseta da formatura do nono ano. São quatro cores de camiseta, duas cores de estampa e a estampa na frente ou nas costas. [engaging, energetic, conversational voice] A Debinha quer saber quantos modelos diferentes vão para a votação. [confident, clear, unhurried voice] Para mim são oito modelos: quatro mais dois mais dois. [curious] Essa soma conta modelos ou conta peças? [short pause] [confident, clear, unhurried voice] No teste, a Debinha desenhou uma árvore: cada camiseta abre dois galhos de estampa, e cada estampa abre dois de posição. São dezesseis pontas, dezesseis modelos. A árvore mostra o princípio multiplicativo: a vezes b vezes c. O a conta as escolhas da primeira etapa, e, para cada uma delas, há b escolhas na segunda e c na terceira. [thoughtful] Mas a estampa branca some na camiseta branca, e esses modelos não valem. Agora as escolhas da estampa dependem da camiseta, e o produto sozinho deixa de contar só o que vale. [pleased, lively voice] Então conte todas as combinações e tire só as proibidas: estampa branca na camiseta branca, na frente ou nas costas, são um vezes um vezes dois, dois modelos. Ficam catorze. [upbeat, encouraging voice] Diga em voz alta quantos modelos haveria se a estampa também pudesse ir na manga. [short pause] São sete pares de cores permitidos em três posições. Vinte e um modelos.
```

## Parte 2 · Complemento ou casos

**Clipe:** `video-4-ideia-1`

**Na tela:** No "Na feira de ciências, a turma vai vender lanche: cinco sabores de suco e três de sanduíche.", sala do 9º ano; Dedé e Debinha de uniforme montando o cardápio da feira num cartaz: 5 sucos e 3 sanduíches, com dois pares marcados com X. Helena à esquerda. No "A Debinha contou por casos, sanduíche por sanduíche: o de atum vai com três sucos, e os outros dois, com cinco cada.", na metade esquerda, os casos da Debinha, uma linha por sanduíche: atum 3, queijo 5, frango 5; embaixo, 3 + 5 + 5 = 13. No "O Dedé usou o complemento: cinco vezes três, quinze combos ao todo, menos os dois proibidos, treze.", na metade direita, na mesma altura, a tabela 3 × 5 do Dedé com duas casas de cadeado; embaixo, 5 · 3 − 2 = 13. No "Ele escreveu em linhas e conferiu a linha dois por um critério: cada par proibido é uma casa da tabela, e sai uma vez só.", solução em linhas numeradas do Dedé: 1. “5 · 3 = 15 combos.” 2. “Saem os 2 proibidos: atum com laranja, atum com uva.” 3. “15 − 2 = 13.” A linha 2 ganha contorno, e as duas casas de cadeado da tabela acendem. No "Se fossem dez sanduíches e um só par proibido, qual estratégia você escolheria?", pausa de 3 s: as duas metades paradas, lado a lado. No "Os casos mostram, linha por linha, onde está cada proibição.", embaixo dos casos, o rótulo “Onde está cada proibição”; embaixo da tabela, “Curto com poucos proibidos”. No "Então eu risco a linha inteira do atum e pronto?", o Zappy aparece no canto de cima da metade esquerda, longe das casas de cadeado, e fala; a linha inteira do atum, na tabela, pisca. No "Boa tentativa, Zappy, mas atenção: o complemento tira só os pares proibidos, cada um uma vez, e não a linha nem a coluna inteira.", a linha do atum é riscada e volta; só as duas casas de cadeado ficam riscadas. No "Agora é a sua vez.", fusão para o palco do jogo da aula 4; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os pares”, “Tirar o proibido”, “Contar”. No "São três símbolos e quatro molduras, e a casa do coração no losango tem cadeado.", visual do jogo: a tabela vazia com estrela, lua e coração nas linhas, círculo, quadrado, triângulo e losango nas colunas, e o cadeado na casa do coração com o losango. No "Antes de tocar, aposte: há mais de dez pares permitidos?", pausa de 3 s: nenhuma casa é feita.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na feira de ciências, a turma vai vender lanche: cinco sabores de suco e três de sanduíche. Mas o sanduíche de atum não combina com o suco de laranja nem com o de uva. [engaging, energetic, conversational voice] A Debinha contou por casos, sanduíche por sanduíche: o de atum vai com três sucos, e os outros dois, com cinco cada. Três mais cinco mais cinco, treze combos. O Dedé usou o complemento: cinco vezes três, quinze combos ao todo, menos os dois proibidos, treze. [confident, clear, unhurried voice] Ele escreveu em linhas e conferiu a linha dois por um critério: cada par proibido é uma casa da tabela, e sai uma vez só. [curious] Se fossem dez sanduíches e um só par proibido, qual estratégia você escolheria? [short pause] [pleased, lively voice] Os casos mostram, linha por linha, onde está cada proibição. O complemento fica curto quando os proibidos são poucos. [curious] Então eu risco a linha inteira do atum e pronto? [reassuring, encouraging voice] Boa tentativa, Zappy, mas atenção: o complemento tira só os pares proibidos, cada um uma vez, e não a linha nem a coluna inteira. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: todos os pares, tirar o proibido e contar. [engaging, energetic, conversational voice] São três símbolos e quatro molduras, e a casa do coração no losango tem cadeado. [curious] Antes de tocar, aposte: há mais de dez pares permitidos? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Toque num símbolo para testar cada moldura. A casa do cadeado é proibida. Rever: “No vídeo: conte todas as combinações e tire só as proibidas.”
2. **Agora outro caso:** Agora a tabela é maior, e de novo um par é proibido. Faça a tabela. Rever: “No vídeo: o complemento tira só os pares proibidos, cada um uma vez.”

**Verificação da apostila:** Há 4 símbolos e 4 molduras. Exatamente um par é proibido e todos os outros são permitidos. Quantos pares podem ser feitos? Referência para quem acompanha: 16 pares totais menos um proibido: 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: tirar o proibido, e só ele

**Clipe:** `video-4-conferir`

**Na tela:** No "A Debinha organiza o plantão de dúvidas da olimpíada: cinco monitores e três horários, e cada monitor pode ficar em qualquer horário.", bancada do laboratório; Debinha com uma folha da escala do plantão; Dedé ao lado com o notebook. Helena à esquerda. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Cada monitor tem 3 horários.” 2. “5 · 3 = 15.” 3. “Um par não pode.” 4. “Tiro 1 de cada monitor: 15 − 5 = 10.”. No "Qual linha tem a falha?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha quatro.", a linha 4 ganha contorno; ao lado, a tabela 5 × 3 com cinco casas riscadas, uma por linha; quatro voltam e fica riscada só uma. No "A Debinha refez a linha quatro: quinze menos um, quatorze plantões.", Debinha risca a linha 4 e escreve 15 − 1 = 14; Dedé confere a tabela. No "Refaça em voz alta, como se fosse para a Debinha: e se dois monitores não pudessem no horário das sete?", pausa de 3 s: a cena parada na solução corrigida, com a tabela ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha organiza o plantão de dúvidas da olimpíada: cinco monitores e três horários, e cada monitor pode ficar em qualquer horário. Mas um dos monitores não pode no horário das sete. [engaging, energetic, conversational voice] Ela escreveu em linhas. Linha um: cada monitor tem três horários. Linha dois: cinco vezes três, quinze plantões. Linha três: um par não pode. Linha quatro: tiro um horário de cada monitor, quinze menos cinco, dez. [curious] Qual linha tem a falha? [short pause] [reassuring, encouraging voice] A linha quatro. Tirar um de cada monitor tira cinco pares, mas só um par é proibido. O critério é apontar na tabela cada casa que sai: só a do monitor que não pode às sete. [pleased, lively voice] A Debinha refez a linha quatro: quinze menos um, quatorze plantões. [upbeat, encouraging voice] Refaça em voz alta, como se fosse para a Debinha: e se dois monitores não pudessem no horário das sete? [short pause] Saem dois dos quinze pares. Restam treze plantões.
```
