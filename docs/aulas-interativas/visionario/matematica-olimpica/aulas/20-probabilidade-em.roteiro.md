# Aula 20 · Dependência, condicionamento e equiprobabilidade

**Objetivo observável:** Explicar e aplicar dependência, condicionamento e equiprobabilidade, conferindo condições e resultado.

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

**Clipe:** `video-20-ideia`

**Na tela:** No "O espaço amostral precisa corresponder ao experimento", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] O espaço amostral precisa corresponder ao experimento. Resultados ordenados de dois lançamentos são pares, e suas somas não são equiprováveis. Para a união de eventos, some probabilidades e retire a interseção contada duas vezes. Uma probabilidade condicional restringe o universo aos casos em que a condição ocorreu; divida a interseção pela probabilidade da condição quando ela for positiva. Independência significa que conhecer um evento não altera a chance do outro; não é o mesmo que eventos disjuntos. Em retiradas sem reposição, a composição muda a cada etapa. Para ensaios independentes com duas saídas e chance fixa, a lei binomial combina a escolha das posições com o produto das probabilidades. Uma simulação pode apoiar a intuição, mas a justificativa depende do modelo e de suas hipóteses.
```

## Parte 2 · Casos favoráveis, casos possíveis

**Clipe:** `video-20-ideia-1`

**Na tela:** No "Explicite domínio, dados e conclusão desejada antes de escolher um método", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Explicite domínio, dados e conclusão desejada antes de escolher um método. Atualize o conjunto de possibilidades pela informação recebida. Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. O novo universo é {2,4,6}, três possibilidades equiprováveis. Identifique quais transformações preservaram as condições do problema. Compare outro caso: Lançando dois dados, qual é a probabilidade de a soma ser 7? Responda o denominador b da fração irredutível 1/b. Pause para tentar. Ao continuar, confira: Há 6 pares com soma 7 entre 36: 6 dividido por 36 é igual a 1 dividido por 6.
```

## Parte 3 · Contar para calcular

**Clipe:** `video-20-ideia-2`

**Na tela:** No "Escolha uma estratégia e justifique por que ela é adequada aos dados", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Escolha uma estratégia e justifique por que ela é adequada aos dados. Atualize o conjunto de possibilidades pela informação recebida. Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. O novo universo é {2,4,6}, três possibilidades equiprováveis. Compare com a resolução e examine o papel de cada hipótese. Compare outro caso: De uma turma com 6 meninas e 4 meninos, sorteiam-se 2 alunos. A probabilidade de serem duas meninas é: Pause para tentar. Ao continuar, confira: C(6, 2)/C(10, 2) é igual a 15 dividido por 45 é igual a 1 dividido por 3.
```

## Parte 4 · Ou, e, não

**Clipe:** `video-20-ideia-3`

**Na tela:** No "Procure uma representação alternativa ou uma maneira de conferir o resultado", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Procure uma representação alternativa ou uma maneira de conferir o resultado. Atualize o conjunto de possibilidades pela informação recebida. Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. O contrário é nenhuma cara, com chance 1 dividido por 4. Logo, 1 menos 1 dividido por 4 é igual a 3 dividido por 4. Compare o alcance dos métodos; uma representação numérica ou gráfica não substitui toda demonstração. Compare outro caso: A probabilidade de chover em cada um de dois dias é 30%, de forma independente. Qual é a probabilidade de não chover em nenhum dos dois? Responda em porcentagem. Pause para tentar. Ao continuar, confira: 0,7 vezes 0,7 é igual a 0,49.
```

## Parte 5 · Dado que...

**Clipe:** `video-20-ideia-4`

**Na tela:** No "Antes de conferir, teste uma fronteira ou uma hipótese que poderia deixar de valer", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Antes de conferir, teste uma fronteira ou uma hipótese que poderia deixar de valer. Atualize o conjunto de possibilidades pela informação recebida. Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. O contrário é nenhuma cara, com chance 1 dividido por 4. Logo, 1 menos 1 dividido por 4 é igual a 3 dividido por 4. Registre o limite da conclusão e o que precisaria ser provado para ampliá-la.
```

## Parte 6 · Decidir com probabilidade

**Clipe:** `video-20-ideia-5`

**Na tela:** No "Prepare uma demonstração ou uma refutação, de acordo com a pergunta", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Num lançamento de dado justo, A é sair par e B é sair múltiplo de três. Eles são independentes? E são disjuntos? Justifique. Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Prepare uma demonstração ou uma refutação, de acordo com a pergunta. Atualize o conjunto de possibilidades pela informação recebida. Num lançamento de dado justo, A é sair par e B é sair múltiplo de três. Eles são independentes? E são disjuntos? Justifique. Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. P(A) é igual a 1 dividido por 2; P(B) é igual a 1 dividido por 3; interseção é igual a {6}, chance 1 dividido por 6, igual ao produto. São independentes e não disjuntos, pois 6 pertence a ambos. Confira o argumento completo, inclusive domínio e casos especiais, e selecione outro contexto para aplicar a ideia.
```

## Parte 7 · Uma escolha sua

**Clipe:** `video-20-conferir`

**Na tela:** No "Tratar somas equiprováveis porque os dados são justos, ou confundir independência com impossibilidade de acontecer junto", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Tratar somas equiprováveis porque os dados são justos, ou confundir independência com impossibilidade de acontecer junto. Antes de calcular, escolha uma representação. Depois, volte à pergunta e confira todas as condições. Na biblioteca, você vai reencontrar essa ideia com apoios diferentes. Quando terminar, clique em Concluir aula.
```

## Verificação formativa

Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara?

**Referência para quem acompanha:** O contrário é nenhuma cara, com chance 1/4. Logo, 1−1/4=3/4.

## Experiência ou aplicação breve

Urna, árvore e tabela de pares; comparar modelo teórico e simulação mantendo visíveis as hipóteses.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
