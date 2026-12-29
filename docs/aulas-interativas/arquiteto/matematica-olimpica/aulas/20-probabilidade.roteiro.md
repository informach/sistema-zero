# Aula 20 · Contar chances sem supor igualdade indevida

**Objetivo observável:** Calcular a chance de duas retiradas seguidas sem reposição como o produto da chance da primeira pela da segunda, contando de novo a urna depois da primeira, e explicar por que dois tipos de peça não querem dizer metade de chance para cada um.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-20.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Dois anos, metade de chance?

**Clipe:** `video-20-ideia`

**Na tela:** No "O grêmio vai sortear duas camisetas autografadas entre os inscritos: quatro do nono ano e oito do oitavo.", sala do grêmio; um saco com 12 papéis dobrados, 4 amarelos do 9º ano e 8 azuis do 8º; duas camisetas autografadas na mesa; Dedé e Debinha de uniforme. Helena à esquerda. No "São dois anos, então o nono tem metade da chance na primeira.", Debinha fala, olhando o saco do sorteio; no quadro de investigação, área Hipótese: “2 anos → 1/2 para o 9º?”; nada mais se mexe. No "Dois resultados possíveis querem dizer metade de chance para cada um?", pausa de 3 s: nada se mexe; a área Teste pulsa. No "Só se os dois tivessem a mesma chance.", na área Teste, os 12 papéis enfileirados, 4 amarelos acesos; embaixo, P = favoráveis ÷ possíveis = 4/12 = 1/3; sob o 4, “papéis do 9º”; sob o 12, “todos os papéis”; a hipótese 1/2 ganha um traço. No "Agora, a segunda camiseta.", um papel amarelo sai do saco e fica fora, sobre a camiseta; o saco fica com 11 papéis, 3 amarelos. No "Qual é a chance de a segunda também ir para o nono?", pausa de 3 s: nada se mexe; uma fração vazia ☐/☐ aparece ao lado do saco. No "O saco mudou: sobraram onze papéis, três do nono.", a fração se completa: 3/11; ao lado, 4/12 com um traço. No "O limite: contar casos só funciona quando cada caso tem a mesma chance.", Helena de frente; ao lado, uma roleta com uma fatia grande e duas pequenas, e um ponto de interrogação. No "Diga em voz alta, para a Debinha, o que mudou no saco entre a primeira e a segunda camiseta.", pausa de 3 s: volta ao saco com o papel fora e as duas frações, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai sortear duas camisetas autografadas entre os inscritos: quatro do nono ano e oito do oitavo. Quem ganha a primeira não concorre à segunda. [confident, clear, unhurried voice] São dois anos, então o nono tem metade da chance na primeira. [curious] Dois resultados possíveis querem dizer metade de chance para cada um? [short pause] [confident, clear, unhurried voice] Só se os dois tivessem a mesma chance. A regra geral: a chance é casos favoráveis sobre casos possíveis, quando cada peça tem a mesma chance. Aqui, cada papel é uma peça: quatro em doze, um terço, e não metade. [engaging, energetic, conversational voice] Agora, a segunda camiseta. Se a primeira saiu para alguém do nono, o papel dessa pessoa não volta para o saco. [curious] Qual é a chance de a segunda também ir para o nono? [short pause] [pleased, lively voice] O saco mudou: sobraram onze papéis, três do nono. A segunda chance é três em onze, e não quatro em doze de novo. [thoughtful] O limite: contar casos só funciona quando cada caso tem a mesma chance. Numa roleta com fatias de tamanhos diferentes, contar fatias engana. [upbeat, encouraging voice] Diga em voz alta, para a Debinha, o que mudou no saco entre a primeira e a segunda camiseta. [short pause] Uma camiseta saiu. A segunda escolha tem um item a menos.
```

## Parte 2 · A tabela de pares ou a árvore

**Clipe:** `video-20-ideia-1`

**Na tela:** No "Na aula de hoje, vou sortear duas pessoas de um grupo de seis para apresentar o trabalho: quatro são da robótica e duas do teatro.", sala do 9º ano; na mesa da professora, 6 fichas com nome, 4 com o selo da robótica e 2 com o do teatro; Dedé e Debinha nas carteiras. Helena à frente. No "A Debinha fez uma tabela com todos os pares em ordem: seis para a primeira ficha, cinco para a segunda, trinta pares.", na metade esquerda, a tabela de pares da Debinha: 6 linhas por 6 colunas, com a diagonal vazia; 12 casas acesas; embaixo, 12/30. No "O Dedé escreveu em linhas.", na metade direita, a árvore do Dedé com dois níveis e, embaixo, a solução em linhas: “1. 1ª da robótica: 4/6.” “2. Saiu uma: 2ª da robótica, 3/5.” “3. As duas: 4/6 × 3/5 = 12/30.”. No "A linha dois está certa?", pausa de 3 s: nada se mexe; a linha 2 pulsa. No "O critério: depois da primeira retirada, conte de novo a urna que sobrou.", na árvore, a ficha sorteada sai e o grupo fica com 5 fichas, 3 com o selo da robótica; a linha 2 ganha um visto verde. No "Os dois chegaram a doze em trinta.", o 12/30 acende ao mesmo tempo na tabela e na árvore; embaixo da tabela, “mostra os casos iguais”; embaixo da árvore, “atualiza a urna”. No "Agora é a sua vez, com uma urna.", fusão para o palco do jogo da aula 20; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “A 1ª retirada”, “A 2ª retirada”, “As duas”. No "Na urna há peças A, amarelas, e peças B, azuis.", visual do jogo: a urna transparente com 3 peças A amarelas e 4 B azuis, nenhuma fora. No "Antes de tirar, faça a sua aposta: sem devolver a peça, duas A seguidas ficam mais ou menos prováveis do que com a peça devolvida?", pausa de 3 s: nenhuma peça sai da urna.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na aula de hoje, vou sortear duas pessoas de um grupo de seis para apresentar o trabalho: quatro são da robótica e duas do teatro. Qual é a chance de as duas serem da robótica? [engaging, energetic, conversational voice] A Debinha fez uma tabela com todos os pares em ordem: seis para a primeira ficha, cinco para a segunda, trinta pares. Desses, quatro vezes três, doze, são de duas pessoas da robótica. O Dedé escreveu em linhas. Um: primeira da robótica, quatro em seis. Dois: saiu uma, e a segunda da robótica é três em cinco. Três: as duas, quatro sextos vezes três quintos, doze trinta avos. [curious] A linha dois está certa? Que critério confere? [short pause] [reassuring, encouraging voice] O critério: depois da primeira retirada, conte de novo a urna que sobrou. A ficha sorteada não volta: ficam cinco fichas, três da robótica. A linha dois confere. [pleased, lively voice] Os dois chegaram a doze em trinta. A tabela da Debinha mostra que cada par tem a mesma chance, e por isso pode ser contado; só que ela cresce rápido. A árvore do Dedé atualiza a urna em cada passo e serve para grupos de qualquer tamanho. [upbeat, encouraging voice] Agora é a sua vez, com uma urna. O plano tem três passos: a primeira retirada, a segunda retirada e as duas. [engaging, energetic, conversational voice] Na urna há peças A, amarelas, e peças B, azuis. [curious] Antes de tirar, faça a sua aposta: sem devolver a peça, duas A seguidas ficam mais ou menos prováveis do que com a peça devolvida? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração. Rever: “No vídeo: a chance é casos favoráveis sobre casos possíveis, quando cada peça tem a mesma chance.”
2. **Agora outro caso:** Agora 5 A e 5 B, e a chance da 1ª já está pronta. Tire uma A da urna. Rever: “No vídeo: depois da primeira retirada, conte de novo a urna que sobrou.”

**Verificação da apostila:** Uma urna tem 4 peças A e 4 peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A? Referência para quem acompanha: Primeira A: 4/8. Segunda A, após A: 3/7. Multiplique.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: a urna que sobrou

**Clipe:** `video-20-conferir`

**Na tela:** No "Na rifa da formatura, foram vendidos doze bilhetes, e a Debinha comprou três.", quarto da Debinha; 3 bilhetes de rifa presos no quadro de cortiça; ela sentada com o celular; Dedé ao lado. Helena à esquerda. No "Linha um: tenho três dos doze bilhetes.", o celular da Debinha; a solução em linhas: “1. 3 dos 12 bilhetes.” “2. 1º prêmio: 3/12.” “3. A urna continua igual: 2º prêmio, 3/12.” “4. Os dois: 3/12 × 3/12 = 9/144.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Na linha três.", a linha 3 ganha um contorno laranja; ao lado, a urna da rifa com 12 bilhetes; um bilhete da Debinha sai e fica fora; a urna fica com 11, e 2 dela acesos. No "A Debinha corrigiu: o segundo prêmio é dois em onze, e os dois juntos dão três doze avos vezes dois onze avos, seis em cento e trinta e dois, ou um em vinte e dois.", ao lado da linha 3 riscada: 2/11; embaixo, 3/12 × 2/11 = 6/132 = 1/22, com contorno verde. No "Explique em voz alta, como se fosse a Debinha, o que muda na segunda retirada e por quê.", pausa de 3 s: a cena parada na solução corrigida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na rifa da formatura, foram vendidos doze bilhetes, e a Debinha comprou três. Serão sorteados dois prêmios, e o bilhete sorteado não volta. Ela calculou a chance de ganhar os dois e escreveu em linhas. [confident, clear, unhurried voice] Linha um: tenho três dos doze bilhetes. Linha dois: primeiro prêmio, três em doze. Linha três: a urna continua igual, então o segundo prêmio também é três em doze. Linha quatro: os dois, três doze avos vezes três doze avos, nove em cento e quarenta e quatro. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha três. Multiplicar, na linha quatro, está certo; o problema é o que entra na conta. O critério: depois de cada retirada, reconte a urna. Para ganhar os dois, o primeiro bilhete sorteado é da Debinha e não volta: sobram onze bilhetes, dois dela. [confident, clear, unhurried voice] A Debinha corrigiu: o segundo prêmio é dois em onze, e os dois juntos dão três doze avos vezes dois onze avos, seis em cento e trinta e dois, ou um em vinte e dois. [upbeat, encouraging voice] Explique em voz alta, como se fosse a Debinha, o que muda na segunda retirada e por quê. [short pause] Se o primeiro bilhete era dela, restam dois dela entre onze bilhetes.
```
