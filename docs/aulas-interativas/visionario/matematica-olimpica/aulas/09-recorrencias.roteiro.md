# Aula 9 · Sequências definidas pelo próximo passo

**Objetivo observável:** Explicar e aplicar sequências definidas pelo próximo passo, conferindo condições e resultado.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** fala integral, com ilustrações matemáticas próprias. Nenhuma voz ou gravação é declarada pronta.

**Personagens:** toda criança ilustrada é Dedé ou Debinha, conforme as referências oficiais em `matematica-olimpica/assets/personagens/`. Preservar rosto, cabelo, óculos, proporções e estilo. Pose, expressão e figurino podem variar. O Zappy conduz as instruções da atividade; o avatar docente explica a matéria.

**Evolução dos personagens:** usar Dedé e Debinha em transição ou versão adolescente adequada a esta faixa. Preservar a fisionomia reconhecível dos originais; amadurecer proporções, postura, expressão e figurino. Conferir lado a lado com as referências oficiais antes de aprovar a arte.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participacao:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidencia:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Formaderegistro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A ideia que organiza a solução

**Clipe:** `video-9-ideia`

**Na tela:** No "Uma recorrência define termos usando termos anteriores e precisa de condições iniciais suficientes", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Uma recorrência define termos usando termos anteriores e precisa de condições iniciais suficientes. Numa progressão aritmética, a diferença é fixa; do primeiro ao enésimo termo existem n menos um passos. Numa geométrica, a razão multiplicativa é fixa. Para somar uma PA, emparelhe primeiro e último; a soma de cada par é constante. Para somar uma PG finita, multiplique a soma pela razão e subtraia, tratando razão igual a um separadamente. Recorrências mais gerais podem conservar uma soma, uma diferença ou um resto, e isso pode ser mais útil que encontrar fórmula explícita. Calcule os primeiros estados com cuidado, procure um ciclo completo e demonstre por que ele recomeça. Uma relação que usa dois termos anteriores precisa dos dois para determinar a sequência.
```

## Parte 2 · Progressões aritméticas

**Clipe:** `video-9-ideia-1`

**Na tela:** No "Explicite domínio, dados e conclusão desejada antes de escolher um método", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma PA começa em 5 e tem razão 3. Qual é o décimo termo? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Explicite domínio, dados e conclusão desejada antes de escolher um método. Identifique os dados, a condição e a pergunta antes de decidir. Uma PA começa em 5 e tem razão 3. Qual é o décimo termo? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. a10 é igual a 5 mais 9 vezes 3 é igual a 32. Identifique quais transformações preservaram as condições do problema. Compare outro caso: Na PA 7, 11, 15, 19, ..., qual é o 20º termo? Pause para tentar. Ao continuar, confira: a₂₀ é igual a 7 mais 19 vezes 4 é igual a 83.
```

## Parte 3 · Somas de progressões

**Clipe:** `video-9-ideia-2`

**Na tela:** No "Escolha uma estratégia e justifique por que ela é adequada aos dados", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma PA começa em 6 e tem razão 3. Qual é o décimo termo? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Escolha uma estratégia e justifique por que ela é adequada aos dados. Identifique os dados, a condição e a pergunta antes de decidir. Uma PA começa em 6 e tem razão 3. Qual é o décimo termo? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. a10 é igual a 6 mais 9 vezes 3 é igual a 33. Compare com a resolução e examine o papel de cada hipótese. Compare outro caso: Qual é a soma 1 mais 2 mais 3 mais ... mais 100? Pause para tentar. Ao continuar, confira: 100 vezes (1 mais 100) dividido por 2 é igual a 5.050.
```

## Parte 4 · Progressões geométricas

**Clipe:** `video-9-ideia-3`

**Na tela:** No "Procure uma representação alternativa ou uma maneira de conferir o resultado", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma sequência tem a1=1, a2=2; depois cada termo é a soma dos dois anteriores. Qual é a5? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Procure uma representação alternativa ou uma maneira de conferir o resultado. Identifique os dados, a condição e a pergunta antes de decidir. Uma sequência tem a1 é igual a 1, a2 é igual a 2; depois cada termo é a soma dos dois anteriores. Qual é a5? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. a3 é igual a 3; a4 é igual a 5; a5 é igual a 8. Compare o alcance dos métodos; uma representação numérica ou gráfica não substitui toda demonstração. Compare outro caso: Na PG 3, 6, 12, 24, ..., qual é o 8º termo? Pause para tentar. Ao continuar, confira: 3 vezes 2⁷ é igual a 384.
```

## Parte 5 · Relações de recorrência

**Clipe:** `video-9-ideia-4`

**Na tela:** No "Antes de conferir, teste uma fronteira ou uma hipótese que poderia deixar de valer", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma sequência tem a1=1, a2=3; depois cada termo é a soma dos dois anteriores. Qual é a5? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Antes de conferir, teste uma fronteira ou uma hipótese que poderia deixar de valer. Identifique os dados, a condição e a pergunta antes de decidir. Uma sequência tem a1 é igual a 1, a2 é igual a 3; depois cada termo é a soma dos dois anteriores. Qual é a5? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. a3 é igual a 4; a4 é igual a 7; a5 é igual a 11. Registre o limite da conclusão e o que precisaria ser provado para ampliá-la.
```

## Parte 6 · Sequências para decidir

**Clipe:** `video-9-ideia-5`

**Na tela:** No "Prepare uma demonstração ou uma refutação, de acordo com a pergunta", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma sequência começa em 1 e 2. Cada novo termo é o resto da soma dos dois anteriores na divisão por 3. Encontre um ciclo e explique por que a repetição de um par determina o futuro. Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Identifique os dados, a condição e a pergunta antes de decidir.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Prepare uma demonstração ou uma refutação, de acordo com a pergunta. Identifique os dados, a condição e a pergunta antes de decidir. Uma sequência começa em 1 e 2. Cada novo termo é o resto da soma dos dois anteriores na divisão por 3. Encontre um ciclo e explique por que a repetição de um par determina o futuro. Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Termos: 1,2,0,2,2,1,0,1,1,2,... O par (1,2) reaparece nas posições 9 e 10. Como a regra depende só do par anterior, os oito termos se repetem. Confira o argumento completo, inclusive domínio e casos especiais, e selecione outro contexto para aplicar a ideia. Compare outro caso: Um salário sobe R$ 100 por ano; outro sobe 5% ao ano. Os dois começam em R$ 2.000. Depois de muitos anos: Pause para tentar. Ao continuar, confira: 5% de 2.000 é 100 no primeiro ano; depois o percentual incide sobre valores maiores.
```

## Parte 7 · Uma escolha sua

**Clipe:** `video-9-conferir`

**Na tela:** No "Usar n saltos do primeiro ao enésimo termo, ou supor que qualquer sequência com crescimento segue", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Usar n saltos do primeiro ao enésimo termo, ou supor que qualquer sequência com crescimento segue uma PA. Antes de calcular, escolha uma representação. Depois, volte à pergunta e confira todas as condições. Na biblioteca, você vai reencontrar essa ideia com apoios diferentes. Quando terminar, clique em Concluir aula.
```

## Verificação formativa

Uma sequência tem a1=1, a2=4; depois cada termo é a soma dos dois anteriores. Qual é a5?

**Referência para quem acompanha:** a3=5; a4=9; a5=14.

## Experiência ou aplicação breve

Tabela de estados, gráfico de termos e controle de regra; conservar as condições iniciais durante a comparação.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
