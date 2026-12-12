# Aula 15 · Garantir exige olhar o pior caso

**Objetivo observável:** Explicar e aplicar garantir exige olhar o pior caso, conferindo condições e resultado.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** fala integral, com ilustrações matemáticas próprias. Nenhuma voz ou gravação é declarada pronta.

**Personagens:** toda criança ilustrada é Dedé ou Debinha, conforme as referências oficiais em `matematica-olimpica/assets/personagens/`. Preservar rosto, cabelo, óculos, proporções e estilo. Pose, expressão e figurino podem variar. O Zappy conduz as instruções da atividade; o avatar docente explica a matéria.

**Evolução dos personagens:** usar Dedé e Debinha em transição ou versão adolescente adequada a esta faixa. Preservar a fisionomia reconhecível dos originais; amadurecer proporções, postura, expressão e figurino. Conferir lado a lado com as referências oficiais antes de aprovar a arte.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participacao:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidencia:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Formaderegistro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A ideia que organiza a solução

**Clipe:** `video-15-ideia`

**Na tela:** No "Se há mais objetos que caixas, alguma caixa recebe pelo menos dois objetos", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Se há mais objetos que caixas, alguma caixa recebe pelo menos dois objetos. Para garantir pelo menos k objetos numa das n caixas, são suficientes n vezes k menos um, mais um objeto. A razão é o pior caso: sem atingir k, cada caixa comporta no máximo k menos um. Primeiro defina o que são objetos e o que são caixas; podem ser pessoas e meses, números e restos, ou pontos e regiões. Em retiradas sem olhar, encontre a maior sequência que ainda evita o objetivo e acrescente uma retirada. Mostrar uma situação favorável prova que é possível, mas não que é garantido. Para provar que o limite é mínimo, construa também uma distribuição com uma unidade a menos em que a garantia falha.
```

## Parte 2 · Quando uma repetição é certa

**Clipe:** `video-15-ideia-1`

**Na tela:** No "Vamos começar por um caso concreto e dar significado a cada símbolo usado", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Você distribui 6 peças em 5 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Vamos começar por um caso concreto e dar significado a cada símbolo usado. Identifique os dados, a condição e a pergunta antes de decidir. Você distribui 6 peças em 5 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Se cada caixa tivesse no máximo uma, só caberiam 5 peças. Relacione o resultado ao desenho ou à tabela antes de generalizar. Compare outro caso: Cinco marcadores são guardados em quatro caixas. Qual afirmação é garantida? Pause para tentar. Ao continuar, confira: Se cada caixa tivesse no máximo um, caberiam só quatro marcadores. O quinto força uma repetição.
```

## Parte 3 · Inventar os grupos certos

**Clipe:** `video-15-ideia-2`

**Na tela:** No "Formule uma previsão para este segundo caso e registre por que a espera", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Você distribui 7 peças em 6 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Formule uma previsão para este segundo caso e registre por que a espera. Identifique os dados, a condição e a pergunta antes de decidir. Você distribui 7 peças em 6 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Se cada caixa tivesse no máximo uma, só caberiam 6 peças. Compare previsão e resultado. Separe o que observou da explicação que propôs. Compare outro caso: Cartões de 1 a 8 formam quatro pares cuja soma é 9. Qual é o menor número de cartões distintos suficiente para garantir um par de soma 9? Pause para tentar. Ao continuar, confira: Os pares são (1,8), (2,7), (3,6), (4,5). Quatro escolhas podem pegar só um de cada par; cinco forçam um par completo.
```

## Parte 4 · Quando repetir é inevitável

**Clipe:** `video-15-ideia-3`

**Na tela:** No "Acompanhe a mesma relação numa representação diferente", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 2 caixas? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Acompanhe a mesma relação numa representação diferente. Identifique os dados, a condição e a pergunta antes de decidir. Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 2 caixas? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Sem quatro, cabem no máximo três por caixa: 6; mais uma garante quatro. Indique o que cada parte do registro representa e onde as duas leituras concordam. Compare outro caso: 13 cartões são distribuídos em 12 caixas. Qual é o menor valor possível para a quantidade de cartões na caixa mais cheia? Pause para tentar. Ao continuar, confira: Dividimos e arredondamos para cima: alguma caixa atinge pelo menos o teto da média.
```

## Parte 5 · Garantias no pior caso

**Clipe:** `video-15-ideia-4`

**Na tela:** No "Teste uma mudança por vez e observe quais condições continuam necessárias", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 3 caixas? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Teste uma mudança por vez e observe quais condições continuam necessárias. Identifique os dados, a condição e a pergunta antes de decidir. Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 3 caixas? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Sem quatro, cabem no máximo três por caixa: 9; mais uma garante quatro. Um caso favorável pode apoiar uma hipótese, mas sozinho não prova que ela vale sempre. Compare outro caso: 25 cartões são distribuídos em 8 caixas. Qual é o menor valor possível para a quantidade de cartões na caixa mais cheia? Pause para tentar. Ao continuar, confira: Dividimos e arredondamos para cima: alguma caixa atinge pelo menos o teto da média.
```

## Parte 6 · Distribuições e limites

**Clipe:** `video-15-ideia-5`

**Na tela:** No "Agora a tarefa pede explicar ou justificar", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Qual é a menor quantidade de peças que garante pelo menos 3 numa das 4 caixas? Prove que sua quantidade garante e que uma a menos não garante. Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Agora a tarefa pede explicar ou justificar. Prepare um argumento antes de conferir. Identifique os dados, a condição e a pergunta antes de decidir. Qual é a menor quantidade de peças que garante pelo menos 3 numa das 4 caixas? Prove que sua quantidade garante e que uma a menos não garante. Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. 9. Sem 3, cada caixa comporta no máximo 2, total 8. Essa distribuição é possível; acrescentar uma força o objetivo. Confira se o argumento atende a todos os casos declarados. Uma fala ou um esquema pode preparar a escrita. Compare outro caso: 37 cartões são distribuídos em 9 caixas. Qual é o menor valor possível para a quantidade de cartões na caixa mais cheia? Pause para tentar. Ao continuar, confira: Dividimos e arredondamos para cima: alguma caixa atinge pelo menos o teto da média.
```

## Parte 7 · Uma escolha sua

**Clipe:** `video-15-conferir`

**Na tela:** No "Usar a média como se todos recebessem a mesma quantidade ou confundir possibilidade com certeza", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Usar a média como se todos recebessem a mesma quantidade ou confundir possibilidade com certeza. Antes de calcular, escolha uma representação. Depois, volte à pergunta e confira todas as condições. Na biblioteca, você vai reencontrar essa ideia com apoios diferentes. Quando terminar, clique em Concluir aula.
```

## Verificação formativa

Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 4 caixas?

**Referência para quem acompanha:** Sem quatro, cabem no máximo três por caixa: 12; mais uma garante quatro.

## Experiência ou aplicação breve

Distribuição em caixas com limite ajustável; pedir um contraexemplo abaixo do limite e uma justificativa acima dele.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
