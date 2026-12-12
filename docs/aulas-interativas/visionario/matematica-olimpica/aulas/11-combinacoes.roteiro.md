# Aula 11 · Ordem, repetição e restrições

**Objetivo observável:** Explicar e aplicar ordem, repetição e restrições, conferindo condições e resultado.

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

**Clipe:** `video-11-ideia`

**Na tela:** No "Pergunte se trocar a ordem altera o resultado e se um elemento pode ser repetido", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Pergunte se trocar a ordem altera o resultado e se um elemento pode ser repetido. Uma fila de pessoas distingue posições; uma comissão distingue apenas os escolhidos. Permutações de n elementos distintos têm n fatorial possibilidades. Se elementos iguais foram rotulados temporariamente, divida pelas permutações internas de cada grupo igual. Para escolher k entre n distintos sem ordem, cada conjunto foi contado k fatorial vezes nas escolhas ordenadas. Nas combinações com repetição, distribuir n objetos idênticos entre k caixas identificadas equivale a colocar k menos um separadores entre n objetos, admitindo caixas vazias; se todas precisarem receber, reserve um objeto por caixa primeiro. Restrições de vizinhança, início ou repetição exigem casos, blocos ou complementar. Não aplique uma fórmula sem definir o objeto contado.
```

## Parte 2 · Multiplicar escolhas

**Clipe:** `video-11-ideia-1`

**Na tela:** No "Explicite domínio, dados e conclusão desejada antes de escolher um método", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Entre 7 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Confira ordem, repetição e restrições antes de escolher uma contagem.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Explicite domínio, dados e conclusão desejada antes de escolher um método. Confira ordem, repetição e restrições antes de escolher uma contagem. Entre 7 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. C(7,2) é igual a 7 vezes 6 dividido por 2 é igual a 21. Identifique quais transformações preservaram as condições do problema. Compare outro caso: Quantas senhas de 4 algarismos existem, permitindo repetição? Pause para tentar. Ao continuar, confira: 10 vezes 10 vezes 10 vezes 10 é igual a 10.000.
```

## Parte 3 · Ordem importa ou não?

**Clipe:** `video-11-ideia-2`

**Na tela:** No "Escolha uma estratégia e justifique por que ela é adequada aos dados", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Entre 8 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Confira ordem, repetição e restrições antes de escolher uma contagem.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Escolha uma estratégia e justifique por que ela é adequada aos dados. Confira ordem, repetição e restrições antes de escolher uma contagem. Entre 8 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. C(8,2) é igual a 8 vezes 7 dividido por 2 é igual a 28. Compare com a resolução e examine o papel de cada hipótese. Compare outro caso: De quantas maneiras podemos escolher 3 alunos de uma turma de 10 para uma comissão? Pause para tentar. Ao continuar, confira: C(10, 3) é igual a 10 vezes 9 vezes 8 dividido por 6 é igual a 120.
```

## Parte 4 · Contar pelo complementar

**Clipe:** `video-11-ideia-3`

**Na tela:** No "Procure uma representação alternativa ou uma maneira de conferir o resultado", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Distribua 2 objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Confira ordem, repetição e restrições antes de escolher uma contagem.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Procure uma representação alternativa ou uma maneira de conferir o resultado. Confira ordem, repetição e restrições antes de escolher uma contagem. Distribua 2 objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Objetos e dois separadores: escolher duas posições em 4, total 6. Compare o alcance dos métodos; uma representação numérica ou gráfica não substitui toda demonstração. Compare outro caso: Quantas senhas de 3 algarismos têm pelo menos um algarismo 7? Pause para tentar. Ao continuar, confira: 1.000 menos 9 ao cubo é igual a 1.000 menos 729 é igual a 271.
```

## Parte 5 · Repetições e arrumações

**Clipe:** `video-11-ideia-4`

**Na tela:** No "Antes de conferir, teste uma fronteira ou uma hipótese que poderia deixar de valer", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Distribua 3 objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Confira ordem, repetição e restrições antes de escolher uma contagem.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Antes de conferir, teste uma fronteira ou uma hipótese que poderia deixar de valer. Confira ordem, repetição e restrições antes de escolher uma contagem. Distribua 3 objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Objetos e dois separadores: escolher duas posições em 5, total 10. Registre o limite da conclusão e o que precisaria ser provado para ampliá-la. Compare outro caso: Quantos anagramas tem a palavra BANANA? Pause para tentar. Ao continuar, confira: 6! dividido por (3! vezes 2!) é igual a 720 dividido por 12 é igual a 60.
```

## Parte 6 · Contar com estratégia

**Clipe:** `video-11-ideia-5`

**Na tela:** No "Prepare uma demonstração ou uma refutação, de acordo com a pergunta", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Quantos grupos de três podem ser escolhidos entre 8 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar. Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Confira ordem, repetição e restrições antes de escolher uma contagem.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Prepare uma demonstração ou uma refutação, de acordo com a pergunta. Confira ordem, repetição e restrições antes de escolher uma contagem. Quantos grupos de três podem ser escolhidos entre 8 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar. Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Total C(8,3) é igual a 56. Proibidos: as duas fixas e uma entre 6, total 6. Permitidos é igual a 50. Confira o argumento completo, inclusive domínio e casos especiais, e selecione outro contexto para aplicar a ideia. Compare outro caso: Quantos números de 3 algarismos distintos, formados com 0 a 9, começam com algarismo ímpar e terminam com algarismo par? Pause para tentar. Ao continuar, confira: Primeiro: 5 ímpares; último: 5 pares; meio: 8 restantes. 5 vezes 5 vezes 8 é igual a 200.
```

## Parte 7 · Uma escolha sua

**Clipe:** `video-11-conferir`

**Na tela:** No "Usar combinação numa fila, permitir repetição quando os objetos são únicos ou dividir por simetrias com", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Usar combinação numa fila, permitir repetição quando os objetos são únicos ou dividir por simetrias com órbitas de tamanhos diferentes. Antes de calcular, escolha uma representação. Depois, volte à pergunta e confira todas as condições. Na biblioteca, você vai reencontrar essa ideia com apoios diferentes. Quando terminar, clique em Concluir aula.
```

## Verificação formativa

Distribua 4 objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem?

**Referência para quem acompanha:** Objetos e dois separadores: escolher duas posições em 6, total 15.

## Experiência ou aplicação breve

Árvores, caixas e separadores; listar um caso pequeno antes de generalizar a contagem.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
