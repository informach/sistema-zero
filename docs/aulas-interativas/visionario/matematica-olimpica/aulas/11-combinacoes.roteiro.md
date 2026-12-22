# Aula 11 · Ordem, repetição e restrições

**Objetivo observável:** Representar cada distribuição de objetos iguais em três caixas como uma fila de objetos e dois separadores, contar as filas escolhendo as posições dos separadores, justificar a divisão por dois e dizer quando a contagem com ordem ou com objetos diferentes não serve.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-11.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Dois avisos iguais em seis ganchos

**Clipe:** `video-11-ideia`

**Na tela:** No "No mural do grêmio há seis ganchos, e a Debinha vai prender dois avisos iguais em dois deles.", sala do grêmio; Debinha diante do mural de cortiça com seis ganchos numerados, dois avisos iguais na mão. Helena à esquerda. No "De quantos jeitos ela pode escolher os dois ganchos?", pausa de 3 s: os seis ganchos vazios em fila, com um ponto de interrogação em cima. No "Primeiro ela pensou em avisos de cores diferentes: o vermelho tem seis ganchos, e o azul, os cinco que sobram.", uma tabela de pares: seis linhas para o aviso vermelho, cinco casas em cada linha para o azul; embaixo, 6 × 5 = 30. No "Com os avisos iguais, gancho dois e gancho cinco é a mesma escolha que gancho cinco e gancho dois.", na tabela, as casas (2, 5) e (5, 2) acendem juntas, ligadas por um arco; outros pares espelhados acendem em seguida. No "Então as escolhas são P vezes P menos um, dividido por dois.", embaixo da tabela: P(P − 1) ÷ 2; sob o P, “ganchos”; sob o P − 1, “os que sobram”; sob o ÷ 2, “cada par contado duas vezes”. No "Com seis ganchos, quinze escolhas.", a notação vira 6 · 5 ÷ 2 = 15; ao lado, “P inteiro, P ≥ 2”. No "No quadro de fronteira, a afirmação: toda contagem de duplas se divide por dois.", o quadro de fronteira aparece ao lado do mural com as três áreas fixas; Afirmação: “Toda contagem de duplas se divide por dois.”; Casos: “avisos iguais: 30 ÷ 2 = 15”, com um visto. No "Mas presidente e vice do grêmio, entre seis candidatos, dão trinta chapas, sem dividir: trocar os dois troca os cargos.", na área Casos, embaixo: “presidente e vice: 30”, com um X sobre o ÷ 2. No "A condição que salva a afirmação: os dois escolhidos têm o mesmo papel.", na área Condição: “os dois têm o mesmo papel”. No "Diga em voz alta de quantos jeitos dá para escolher dois ganchos entre oito, e se a conta se divide por dois.", pausa de 3 s: volta ao mural com a notação e o quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No mural do grêmio há seis ganchos, e a Debinha vai prender dois avisos iguais em dois deles. [curious] De quantos jeitos ela pode escolher os dois ganchos? [short pause] [engaging, energetic, conversational voice] Primeiro ela pensou em avisos de cores diferentes: o vermelho tem seis ganchos, e o azul, os cinco que sobram. São seis vezes cinco, trinta jeitos. [thoughtful] Com os avisos iguais, gancho dois e gancho cinco é a mesma escolha que gancho cinco e gancho dois. Cada par de ganchos aparece duas vezes na conta com ordem. [confident, clear, unhurried voice] Então as escolhas são P vezes P menos um, dividido por dois. O P é o número de ganchos, e P menos um, os que sobram para o segundo aviso. [pleased, lively voice] Com seis ganchos, quinze escolhas. E vale para todo P inteiro maior ou igual a dois, porque trocar os dois avisos sempre junta exatamente duas escolhas da conta com ordem. [thoughtful] No quadro de fronteira, a afirmação: toda contagem de duplas se divide por dois. Os dois avisos iguais confirmam. [engaging, energetic, conversational voice] Mas presidente e vice do grêmio, entre seis candidatos, dão trinta chapas, sem dividir: trocar os dois troca os cargos. [pleased, lively voice] A condição que salva a afirmação: os dois escolhidos têm o mesmo papel. [upbeat, encouraging voice] Diga em voz alta de quantos jeitos dá para escolher dois ganchos entre oito, e se a conta se divide por dois. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Sessões iguais, matérias com nome

**Clipe:** `video-11-ideia-1`

**Na tela:** No "A Debinha vai dividir cinco sessões iguais de estudo entre Matemática, Física e Química, no cronograma do simulado.", quarto da Debinha; ela à escrivaninha com o cronograma de estudos no mural de cortiça; Dedé sentado na cama com o notebook. Helena à esquerda. No "O Dedé foi por casos, pelas sessões de Matemática: com cinco, há um jeito; com quatro, dois; com três, três; e assim até zero, com seis jeitos.", na metade esquerda, a lista do Dedé cresce linha a linha: Mat 5: 1; Mat 4: 2; Mat 3: 3; Mat 2: 4; Mat 1: 5; Mat 0: 6; embaixo, 1 + 2 + 3 + 4 + 5 + 6 = 21. No "A Debinha pôs as cinco sessões em fila, com dois separadores entre as matérias.", na metade direita, na mesma altura, sete posições: cinco círculos e duas barras; a fila ● ● | ● | ● ● acende, com “2, 1, 2” embaixo. No "Com n sessões, a fila tem n mais duas posições, e basta escolher as duas dos separadores: n mais dois vezes n mais um, dividido por dois.", embaixo da fila: (n + 2)(n + 1) ÷ 2; sob o n, “sessões iguais”; sob o + 2, “os dois separadores”; ao lado, 7 · 6 ÷ 2 = 21. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A lista do Dedé mostra cada cronograma e por que a soma cresce de um em um.", embaixo da lista, “mostra cada caso”; embaixo da fila, “qualquer n”; entre as duas, “sessões iguais, matérias com nome”. No "Agora é a sua vez, num caso pequeno.", fusão para o palco do jogo da aula 11; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar todas”, “Contar sem listar”. No "Um objeto e três caixas: a fila tem três posições, e os dois separadores esperam na bandeja.", visual do jogo: as três caixas no alto, a fila de três posições vazia e os dois separadores na bandeja. No "Antes de montar: com um objeto, a lista vai ter mais filas que caixas, menos ou o mesmo número?", pausa de 3 s: nenhum separador sai da bandeja.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha vai dividir cinco sessões iguais de estudo entre Matemática, Física e Química, no cronograma do simulado. Pode sobrar matéria sem sessão. [engaging, energetic, conversational voice] O Dedé foi por casos, pelas sessões de Matemática: com cinco, há um jeito; com quatro, dois; com três, três; e assim até zero, com seis jeitos. Somou um mais dois até seis: vinte e um. A Debinha pôs as cinco sessões em fila, com dois separadores entre as matérias. Cada distribuição vira uma fila de objetos e separadores. [confident, clear, unhurried voice] Com n sessões, a fila tem n mais duas posições, e basta escolher as duas dos separadores: n mais dois vezes n mais um, dividido por dois. Aqui, sete vezes seis dividido por dois, vinte e um. [curious] O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A lista do Dedé mostra cada cronograma e por que a soma cresce de um em um. A fila da Debinha dá a conta para qualquer número de sessões, sem listar. As duas valem com sessões iguais e matérias com nome. [upbeat, encouraging voice] Agora é a sua vez, num caso pequeno. O plano tem três passos: pôr os separadores, listar todas e contar sem listar. [engaging, energetic, conversational voice] Um objeto e três caixas: a fila tem três posições, e os dois separadores esperam na bandeja. [curious] Antes de montar: com um objeto, a lista vai ter mais filas que caixas, menos ou o mesmo número? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** 1 objeto e 3 caixas, caixa vazia vale. Ponha os 2 separadores na fila: toque num separador e depois numa posição. Rever: “No vídeo: cada par de ganchos aparece duas vezes na conta com ordem.”
2. **Agora outro caso:** Agora 3 objetos e 5 posições. Monte uma fila com os 2 separadores. Rever: “No vídeo: cada distribuição vira uma fila de objetos e separadores.”

**Verificação da apostila:** Distribua 4 objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem? Referência para quem acompanha: Objetos e dois separadores: escolher duas posições em 6, total 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: cada amigo com pelo menos uma

**Clipe:** `video-11-conferir`

**Na tela:** No "No intervalo, o Dedé vai dividir balas iguais entre três amigos, e cada um precisa ganhar pelo menos uma.", sala do Ensino Médio; Dedé de uniforme à carteira com um pacote de balas; Debinha ao lado. Helena à esquerda. No "Já sei: é a mesma conta das sessões, com fila e separadores.", Dedé fala, abrindo o pacote de balas sobre a carteira; nada mais se mexe. No "Ele escreveu a contagem em linhas.", prova em linhas numeradas, uma de cada vez: 1. “Cada divisão é uma fila de balas e 2 separadores.” 2. “A fila tem n + 2 posições.” 3. “Escolho 2 posições: (n + 2)(n + 1) ÷ 2.” 4. “Vale sempre, também com pelo menos 1 para cada.”. No "Procure um número de balas que derruba a linha quatro.", pausa de 3 s: as quatro linhas paradas. No "Com quatro balas, a conta dá seis vezes cinco dividido por dois, quinze.", ao lado da linha 4: 6 · 5 ÷ 2 = 15, riscado; embaixo, as três filas ●● | ● | ●, ● | ●● | ● e ● | ● | ●●. No "O argumento usou, sem dizer, que os separadores podem ficar lado a lado ou na ponta, e é isso que deixa um amigo sem bala.", na fila, dois separadores lado a lado piscam, com o rótulo “amigo sem bala”; a linha 4 ganha contorno. No "O Dedé reescreveu a linha quatro: se cada um precisa de pelo menos uma, dou uma a cada amigo antes e distribuo as n menos três que sobram, com n maior ou igual a três.", Dedé risca a linha 4 e escreve: “Pelo menos 1 para cada: reservo 3 e conto as n − 3 que sobram (n ≥ 3).”; Debinha confere. No "Complete em voz alta: com quatro balas e pelo menos uma para cada, quantas posições tem a fila do que sobra, e quantos jeitos existem?", pausa de 3 s: a prova corrigida parada, com a fila ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No intervalo, o Dedé vai dividir balas iguais entre três amigos, e cada um precisa ganhar pelo menos uma. [confident, clear, unhurried voice] Já sei: é a mesma conta das sessões, com fila e separadores. [engaging, energetic, conversational voice] Ele escreveu a contagem em linhas. Linha um: cada divisão vira uma fila de balas e dois separadores. Linha dois: com n balas, a fila tem n mais duas posições. Linha três: escolho as posições dos separadores, n mais dois vezes n mais um, dividido por dois. Linha quatro: vale sempre, também com pelo menos uma para cada amigo. [curious] Procure um número de balas que derruba a linha quatro. [short pause] [reassuring, encouraging voice] Com quatro balas, a conta dá seis vezes cinco dividido por dois, quinze. Mas com todo amigo ganhando, só há três jeitos: dois, um e um; um, dois e um; um, um e dois. O argumento usou, sem dizer, que os separadores podem ficar lado a lado ou na ponta, e é isso que deixa um amigo sem bala. A conta da linha três vale quando caixa vazia vale. [pleased, lively voice] O Dedé reescreveu a linha quatro: se cada um precisa de pelo menos uma, dou uma a cada amigo antes e distribuo as n menos três que sobram, com n maior ou igual a três. [upbeat, encouraging voice] Complete em voz alta: com quatro balas e pelo menos uma para cada, quantas posições tem a fila do que sobra, e quantos jeitos existem? [short pause] Quando terminar, clique em Concluir aula.
```
