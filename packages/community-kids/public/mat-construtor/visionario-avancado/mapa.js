function openQ() {
  return D.open || D.kind === 'justification'
}
const data = [
    {
      hints: [
        'Relacione cada algarismo ao valor da posição que ocupa.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 102,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 3 e 4, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      limit: 4000,
    },
    {
      hints: [
        'Relacione cada algarismo ao valor da posição que ocupa.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 103,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 4 e 5, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Um número de dois algarismos ab vale 10a + b.',
        'Confira cada etapa. 10 + b = 4(1 + b) dá 10 + b = 4 + 4b, b = 2.',
      ],
      i: 4,
      j: 0,
      t: '4',
      kind: 'numeric',
      q: 'Um número de dois algarismos é igual a 4 vezes a soma de seus algarismos. Se o algarismo das dezenas é 1, qual é o número?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Um número de dois algarismos ab vale 10a + b.',
        'Confira cada etapa. 5 + d + 3 = 8 + d deve ser múltiplo de 9: d = 1.',
      ],
      i: 4,
      j: 1,
      t: '4',
      kind: 'choice',
      q: 'Qual dígito d faz 5d3 (um número de três algarismos) ser divisível por 9?',
      o: ['1', '8', '0'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Relacione cada algarismo ao valor da posição que ocupa.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 104,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 5 e 6, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      limit: 4000,
    },
    {
      hints: [
        'Relacione cada algarismo ao valor da posição que ocupa.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 105,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 6 e 7, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Um número de dois algarismos ab vale 10a + b.',
        'Confira cada etapa. 8 + 0 + 2 + 1 = 11.',
      ],
      i: 4,
      j: 2,
      t: '4',
      kind: 'numeric',
      q: 'O número 1011 na base 2 vale quanto na base 10?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Um número de dois algarismos ab vale 10a + b.',
        'Confira cada etapa. (10a + b) − (10b + a) = 9(a − b).',
      ],
      i: 4,
      j: 3,
      t: '4',
      kind: 'choice',
      q: 'Trocando os algarismos de um número de dois dígitos, a diferença entre o número e o trocado é sempre múltiplo de:',
      o: ['9', '10', '11'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Um número de dois algarismos ab vale 10a + b.',
        'Confira cada etapa. Centena de 1 a 3: 102, 111, 120, 201, 210, 300.',
      ],
      i: 4,
      j: 4,
      t: '4',
      kind: 'numeric',
      q: 'Quantos números de três algarismos têm a soma dos algarismos igual a 3?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Um número de dois algarismos ab vale 10a + b.',
        'Confira cada etapa. O último dígito na base 5 é o resto por 5: 2.024 = 5 × 404 + 4.',
      ],
      i: 4,
      j: 5,
      t: '4',
      kind: 'choice',
      q: 'O número 2.024 escrito na base 5 termina em:',
      o: ['0', '2', '4'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Um número de dois algarismos ab vale 10a + b.',
        'Confira cada etapa. Nas unidades: 7, 17, ..., 97 (10 vezes); nas dezenas: 70 a 79 (10 vezes).',
      ],
      i: 4,
      j: 6,
      t: '4',
      kind: 'numeric',
      q: 'Quantas vezes o algarismo 7 é escrito ao numerar as páginas de 1 a 100?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Um número de dois algarismos ab vale 10a + b.',
        'Confira cada etapa. 10 ≡ −1 módulo 11, então os dígitos alternam sinal: a diferença entre a soma dos dígitos de posição ímpar e a dos de posição par deve ser múltiplo de 11.',
      ],
      i: 4,
      j: 7,
      t: '4',
      kind: 'choice',
      q: 'Um número é divisível por 11 quando:',
      o: [
        'A soma alternada dos dígitos (+ − + ...) é múltiplo de 11',
        'A soma dos dígitos é múltiplo de 11',
        'Os dois últimos dígitos formam múltiplo de 11',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'O que precisa vir primeiro, antes de fazer qualquer conta?',
        'A conferência termina olhando a resposta de novo.',
        'A ordem completa é: retomar a pergunta e a unidade esperada, depois refazer a relação usada na solução, depois recalcular e testar um caso simples, depois comparar com a primeira resposta e corrigir a etapa que diverge.',
      ],
      i: 4,
      j: 8,
      t: '4',
      kind: 'ordering',
      q: 'Depois de resolver uma atividade da missão “Dígitos e representações”, coloque em ordem os passos para conferir a resposta.',
      o: [],
      hint: 'O que precisa vir primeiro, antes de fazer qualquer conta?',
      order: [
        { label: 'Recalcular e testar um caso simples' },
        { label: 'Comparar com a primeira resposta e corrigir a etapa que diverge' },
        { label: 'Retomar a pergunta e a unidade esperada' },
        { label: 'Refazer a relação usada na solução' },
      ],
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 145,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'justification',
      rubric: [
        'Relaciona as unidades das duas ordens.',
        'Mostra equivalência de cem unidades.',
        'Distingue valor e forma de registrar.',
      ],
      q: 'Ao trocar uma centena por dez dezenas durante uma subtração, o número muda de valor? Justifique.',
      o: [],
      e: 'Não. Uma centena e dez dezenas representam cem unidades; a decomposição muda, mas o total é conservado.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 138,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 3 deixou resto 3. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 139,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 4 deixou resto 4. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 140,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 5 deixou resto 5. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 141,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 6 deixou resto 6. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 147,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'justification',
      rubric: ['Obtém quociente e resto.', 'Interpreta o resto.', 'Justifica o veículo adicional.'],
      q: 'Há 1234 passageiros e cada veículo tem sete lugares. Por que usar o quociente inteiro da divisão não basta para decidir a quantidade de veículos?',
      o: [],
      e: '1234=7×176+2. Cento e setenta e seis veículos deixam duas pessoas sem lugar; são necessários 177 para transportar todos.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 120,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 18 e 27 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '9 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 121,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 24 e 36 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '12 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 122,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 30 e 45 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '15 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 123,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 36 e 54 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '18 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Registre o estado a cada ação e respeite a ordem e a parada.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 99,
      j: 0,
      t: 'algoritmos',
      kind: 'justification',
      rubric: [
        'Prova um sentido.',
        'Prova a recíproca.',
        'Conclui igualdade do maior divisor comum.',
      ],
      q: 'Por que o algoritmo de Euclides preserva o MDC ao trocar o par (a,b) por (b,r), com a=qb+r e b positivo?',
      o: [],
      e: 'Um divisor comum de a e b divide a−qb=r. Reciprocamente, um divisor comum de b e r divide qb+r=a. Os conjuntos de divisores comuns são iguais.',
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
      limit: 4000,
    },
    {
      hints: [],
      i: 12,
      j: 0,
      t: '12',
      kind: 'justification',
      rubric: [
        'Tabela correta com a fatoração usada (0–3)',
        'Prova de que só quadrados perfeitos têm número ímpar de divisores (0–3)',
        'Menor número com 12 divisores com justificativa de minimalidade (0–3)',
        'Escrita clara e organizada (0–1)',
      ],
      q: 'Investigue os números de 1 a 60: quantos divisores cada um tem, quais têm quantidade ímpar de divisores e por quê, e qual é o menor número com 12 divisores. Escreva a justificativa de cada descoberta.\n\nMonte a tabela do número de divisores de 1 a 60 usando a fatoração.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 12,
      j: 1,
      t: '12',
      kind: 'justification',
      rubric: [
        'Tabela correta com a fatoração usada (0–3)',
        'Prova de que só quadrados perfeitos têm número ímpar de divisores (0–3)',
        'Menor número com 12 divisores com justificativa de minimalidade (0–3)',
        'Escrita clara e organizada (0–1)',
      ],
      q: 'Investigue os números de 1 a 60: quantos divisores cada um tem, quais têm quantidade ímpar de divisores e por quê, e qual é o menor número com 12 divisores. Escreva a justificativa de cada descoberta.\n\nIdentifique os que têm quantidade ímpar de divisores e prove por que são exatamente esses.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 12,
      j: 2,
      t: '12',
      kind: 'justification',
      rubric: [
        'Tabela correta com a fatoração usada (0–3)',
        'Prova de que só quadrados perfeitos têm número ímpar de divisores (0–3)',
        'Menor número com 12 divisores com justificativa de minimalidade (0–3)',
        'Escrita clara e organizada (0–1)',
      ],
      q: 'Investigue os números de 1 a 60: quantos divisores cada um tem, quais têm quantidade ímpar de divisores e por quê, e qual é o menor número com 12 divisores. Escreva a justificativa de cada descoberta.\n\nEncontre o menor número com 12 divisores e justifique que não há menor.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 4,
      j: 9,
      t: '4',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a estrutura que decide todos os casos.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que não existem inteiros a e b com 4a + 6b = 25.',
      o: [],
      e: '4a é par e 6b é par, então 4a + 6b = 2(2a + 3b) é par para quaisquer inteiros a e b. Como 25 é ímpar, a igualdade nunca acontece. Não é preciso testar valores: a paridade decide todos os casos de uma vez.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 55,
      j: 0,
      t: 'divisibilidade',
      kind: 'justification',
      rubric: [
        'Representa os três consecutivos.',
        'Demonstra a soma.',
        'Justifica a existência de um fator múltiplo de três.',
      ],
      q: 'Prove que a soma de três inteiros consecutivos é divisível por três. Depois diga se o produto deles também é divisível por três e por quê.',
      o: [],
      e: 'A soma é n+(n+1)+(n+2)=3(n+1). Entre três consecutivos há um múltiplo de três, então o produto também é divisível por três.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Se há mais objetos que gavetas, alguma gaveta recebe dois.',
        'Confira cada etapa. Combinações inteiras de 3 e 5 dão qualquer inteiro, pois mdc = 1.',
      ],
      i: 1,
      j: 7,
      t: '1',
      kind: 'choice',
      q: 'Um sapo pula num eixo, sempre 3 unidades para a direita ou 5 para a esquerda, começando em 0. Ele pode chegar a 1?',
      o: [
        'Sim: por exemplo 3 + 3 − 5 = 1',
        'Não, porque só anda em múltiplos de 15',
        'Não, porque 1 não é múltiplo de 3 nem de 5',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 31,
      j: 0,
      t: '31',
      kind: 'lab',
      q: 'Um processo começa em n e permite somar ou subtrair exatamente o passo escolhido, qualquer número inteiro de vezes. É possível chegar ao alvo indicado em “outro número”? Responda “sim” ou “não” e explique o resto que se conserva. A sequência de exemplos ajuda a investigar, mas não substitui o argumento geral.',
      o: ['sim', 'não'],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        n: 23,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 18,
        base: 2,
        step: 2,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 31,
      j: 0,
      t: '31',
      kind: 'lab',
      q: 'Um processo começa em n e permite somar ou subtrair exatamente o passo escolhido, qualquer número inteiro de vezes. É possível chegar ao alvo indicado em “outro número”? Responda “sim” ou “não” e explique o resto que se conserva. A sequência de exemplos ajuda a investigar, mas não substitui o argumento geral.',
      o: ['sim', 'não'],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        n: 35,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 24,
        base: 3,
        step: 3,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [],
      i: 32,
      j: 0,
      t: '32',
      kind: 'lab',
      q: 'Um processo começa em n e permite somar ou subtrair exatamente o passo escolhido, qualquer número inteiro de vezes. É possível chegar ao alvo indicado em “outro número”? Responda “sim” ou “não” e explique o resto que se conserva. A sequência de exemplos ajuda a investigar, mas não substitui o argumento geral.',
      o: ['sim', 'não'],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        n: 23,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 18,
        base: 2,
        step: 2,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 32,
      j: 0,
      t: '32',
      kind: 'lab',
      q: 'Um processo começa em n e permite somar ou subtrair exatamente o passo escolhido, qualquer número inteiro de vezes. É possível chegar ao alvo indicado em “outro número”? Responda “sim” ou “não” e explique o resto que se conserva. A sequência de exemplos ajuda a investigar, mas não substitui o argumento geral.',
      o: ['sim', 'não'],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        n: 35,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 24,
        base: 3,
        step: 3,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Compare uma operação com a propriedade que ela pode preservar.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 92,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: [
        'Demonstra conservação da soma.',
        'Exclui o objetivo incompatível.',
        'Apresenta e verifica um objetivo alcançável.',
      ],
      q: 'Numa operação, dois inteiros a e b são trocados por a+1 e b−1. Partindo de (3,9), é possível chegar a (5,8)? Justifique. Depois descreva um objetivo alcançável.',
      o: [],
      e: 'Não: a soma inicial é 12, o objetivo soma 13 e toda operação conserva a soma. (5,7) é alcançável em duas operações.',
      hint: 'Compare uma operação com a propriedade que ela pode preservar.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Se há mais objetos que gavetas, alguma gaveta recebe dois.',
        'Confira cada etapa. A soma dos números na lousa é invariante: 1 + 2 + ... + 10 = 55.',
      ],
      i: 1,
      j: 4,
      t: '1',
      kind: 'numeric',
      q: 'Numa lousa estão os números de 1 a 10. Repetidamente apagam-se dois números a e b e escreve-se a + b. Que número fica ao final?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Se há mais objetos que gavetas, alguma gaveta recebe dois.',
        'Confira cada etapa. A paridade da soma não muda (a + b e |a − b| têm a mesma paridade); a soma inicial é 55, ímpar.',
      ],
      i: 1,
      j: 5,
      t: '1',
      kind: 'choice',
      q: 'Numa lousa estão os números de 1 a 10. Apagam-se dois, a e b, e escreve-se |a − b|. O número final é:',
      o: ['Sempre zero', 'Sempre par', 'Sempre ímpar'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 33,
      j: 0,
      t: '33',
      kind: 'lab',
      q: 'Calcule o resto de n elevado ao expoente indicado, usando o módulo escolhido. Acompanhe os restos das potências; não é necessário calcular uma potência enorme. Módulo 10 revela o algarismo das unidades.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        n: 23,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 18,
        base: 2,
        step: 2,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 33,
      j: 0,
      t: '33',
      kind: 'lab',
      q: 'Calcule o resto de n elevado ao expoente indicado, usando o módulo escolhido. Acompanhe os restos das potências; não é necessário calcular uma potência enorme. Módulo 10 revela o algarismo das unidades.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        n: 35,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 24,
        base: 3,
        step: 3,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 80,
      j: 0,
      t: 'recorrencia',
      kind: 'justification',
      rubric: [
        'Calcula restos em cada etapa.',
        'Identifica repetição do par e não de um termo isolado.',
        'Justifica determinação do futuro pela regra.',
      ],
      q: 'Uma sequência começa em 1 e 2. Cada novo termo é o resto da soma dos dois anteriores na divisão por 3. Encontre um ciclo e explique por que a repetição de um par determina o futuro.',
      o: [],
      e: 'Termos: 1,2,0,2,2,1,0,1,1,2,... O par (1,2) reaparece nas posições 9 e 10. Como a regra depende só do par anterior, os oito termos se repetem.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Mostre o que os dois lados representam e preserve a equivalência.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 106,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 3 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 3; na maior, 9. Se a menor é x, 3x−3=x+3, então x=3.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      limit: 4000,
    },
    {
      hints: [
        'Mostre o que os dois lados representam e preserve a equivalência.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 107,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 4 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 4; na maior, 12. Se a menor é x, 3x−4=x+4, então x=4.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      limit: 4000,
    },
    {
      hints: [
        'Mostre o que os dois lados representam e preserve a equivalência.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 108,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 5 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 5; na maior, 15. Se a menor é x, 3x−5=x+5, então x=5.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      limit: 4000,
    },
    {
      hints: [
        'Mostre o que os dois lados representam e preserve a equivalência.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 109,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 6 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 6; na maior, 18. Se a menor é x, 3x−6=x+6, então x=6.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      limit: 4000,
    },
    {
      hints: [
        'Marque qual é o todo antes e depois de cada ação.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 111,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 36 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 12. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      limit: 4000,
    },
    {
      hints: [
        'Marque qual é o todo antes e depois de cada ação.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 112,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 48 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 16. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      limit: 4000,
    },
    {
      hints: [
        'Marque qual é o todo antes e depois de cada ação.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 113,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 60 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 20. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      limit: 4000,
    },
    {
      hints: [
        'Marque qual é o todo antes e depois de cada ação.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 114,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 72 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 24. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 110,
      j: 0,
      t: 'fila',
      kind: 'justification',
      rubric: [
        'Interpreta as duas posições.',
        'Retira a dupla contagem.',
        'Confere com uma representação.',
      ],
      q: 'Uma pessoa é a quinta da esquerda e a sétima da direita na mesma fila. Quantas pessoas há? Explique por que não se somam simplesmente as duas posições.',
      o: [],
      e: 'Há 11: 5+7−1. A pessoa foi contada nas duas posições, então deve ser retirada uma contagem.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 142,
      j: 0,
      t: 'medidas-unidades',
      kind: 'justification',
      rubric: [
        'Mantém a mesma fita.',
        'Relaciona as duas contagens.',
        'Distingue grandeza e unidade.',
      ],
      q: 'Uma fita medida em blocos pequenos tem medida 12. A mesma fita mede 6 blocos grandes. O que se pode concluir sobre as unidades, se não há espaços nem sobreposição?',
      o: [],
      e: 'Um bloco grande equivale a dois pequenos. O comprimento é o mesmo; a quantidade de unidades varia inversamente com o tamanho de cada unidade.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 143,
      j: 0,
      t: 'calendario',
      kind: 'justification',
      rubric: [
        'Lista ou representa as datas.',
        'Distingue intervalos de pontos.',
        'Responde à duração solicitada.',
      ],
      q: 'De 28 de abril a 3 de maio passaram cinco dias, mas alguém contou seis datas. Como as duas contagens podem ser explicadas?',
      o: [],
      e: 'Há cinco intervalos de um dia. Contando ambas as datas extremas, aparecem seis datas. A duração não conta a partida como um dia já transcorrido.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 146,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'justification',
      rubric: [
        'Decompõe catorze em dez e quatro.',
        'Evita repetição ou omissão.',
        'Relaciona a representação à conta.',
      ],
      q: 'Explique por que 26×14 pode ser calculado como 26×10+26×4. Use grupos ou um desenho.',
      o: [],
      e: 'Os catorze grupos se separam em dez e quatro, sem faltar nem repetir grupo. A distributividade conserva o total: 260+104=364.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 148,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'justification',
      rubric: [
        'Obtém soma 15.',
        'Controla a multiplicidade do centro.',
        'Conclui pela equação ou argumento equivalente.',
      ],
      q: 'No quadrado mágico 3×3 com 1 a 9, prove que o centro vale 5.',
      o: [],
      e: 'As quatro linhas que passam pelo centro somam 4×15=60. Contam os demais números uma vez e o centro quatro vezes. Logo 60=45+3c, de onde c=5.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [],
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'Escolha a identidade investigada. Quando você conhece a+b e ab, calcule a expressão selecionada sem precisar descobrir a e b separadamente. Compare com diferença de quadrados, que transforma subtração em produto.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'identity', sum: 5, product: 1, left: 11, right: 9, target: 'squares' },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'Escolha a identidade investigada. Quando você conhece a+b e ab, calcule a expressão selecionada sem precisar descobrir a e b separadamente. Compare com diferença de quadrados, que transforma subtração em produto.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'identity', sum: 7, product: 10, left: 11, right: 9, target: 'cubes' },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [],
      i: 14,
      j: 0,
      t: '14',
      kind: 'justification',
      rubric: [
        'Três contas resolvidas com a identidade nomeada (0–3)',
        'Conferência por outro caminho (0–2)',
        'Contraexemplo bem explicado (0–3)',
        'Clareza da escrita algébrica (0–2)',
      ],
      q: 'Escolha três contas grandes (como 48 × 52, 1.003², 75² − 25²) e mostre como identidades algébricas resolvem cada uma de cabeça. Depois invente uma conta em que a identidade não ajuda e explique por quê.\n\nPara cada conta, escreva a identidade usada e a substituição feita.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 76,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Apresenta produto equivalente.',
        'Encontra as raízes.',
        'Confere coeficientes por expansão ou soma e produto.',
      ],
      q: 'P(x)=x²−6x+9. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x)=(x−3)(x−3); raízes 3 e 3, com multiplicidade se forem iguais. Soma=6, produto=9.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 77,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Apresenta produto equivalente.',
        'Encontra as raízes.',
        'Confere coeficientes por expansão ou soma e produto.',
      ],
      q: 'P(x)=x²−8x+16. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x)=(x−4)(x−4); raízes 4 e 4, com multiplicidade se forem iguais. Soma=8, produto=16.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 78,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Apresenta produto equivalente.',
        'Encontra as raízes.',
        'Confere coeficientes por expansão ou soma e produto.',
      ],
      q: 'P(x)=x²−10x+25. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x)=(x−5)(x−5); raízes 5 e 5, com multiplicidade se forem iguais. Soma=10, produto=25.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 79,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Apresenta produto equivalente.',
        'Encontra as raízes.',
        'Confere coeficientes por expansão ou soma e produto.',
      ],
      q: 'P(x)=x²−12x+36. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x)=(x−6)(x−6); raízes 6 e 6, com multiplicidade se forem iguais. Soma=12, produto=36.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [],
      i: 14,
      j: 1,
      t: '14',
      kind: 'justification',
      rubric: [
        'Três contas resolvidas com a identidade nomeada (0–3)',
        'Conferência por outro caminho (0–2)',
        'Contraexemplo bem explicado (0–3)',
        'Clareza da escrita algébrica (0–2)',
      ],
      q: 'Escolha três contas grandes (como 48 × 52, 1.003², 75² − 25²) e mostre como identidades algébricas resolvem cada uma de cabeça. Depois invente uma conta em que a identidade não ajuda e explique por quê.\n\nConfira o resultado por outro caminho.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 14,
      j: 2,
      t: '14',
      kind: 'justification',
      rubric: [
        'Três contas resolvidas com a identidade nomeada (0–3)',
        'Conferência por outro caminho (0–2)',
        'Contraexemplo bem explicado (0–3)',
        'Clareza da escrita algébrica (0–2)',
      ],
      q: 'Escolha três contas grandes (como 48 × 52, 1.003², 75² − 25²) e mostre como identidades algébricas resolvem cada uma de cabeça. Depois invente uma conta em que a identidade não ajuda e explique por quê.\n\nApresente a conta em que nenhuma identidade simples ajuda e justifique.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 25,
      j: 0,
      t: '25',
      kind: 'lab',
      q: 'Mova as raízes e observe os fatores e coeficientes. Responda a tarefa escolhida. Somas e produtos contam multiplicidades; a lista de soluções inclui cada raiz distinta uma vez. Na soma de produtos dois a dois, cada par de posições entra uma única vez.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'roots', roots: [1, 2, 3], leading: 1, target: 'pairs', coefficient: 1 },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 25,
      j: 0,
      t: '25',
      kind: 'lab',
      q: 'Mova as raízes e observe os fatores e coeficientes. Responda a tarefa escolhida. Somas e produtos contam multiplicidades; a lista de soluções inclui cada raiz distinta uma vez. Na soma de produtos dois a dois, cada par de posições entra uma única vez.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'roots', roots: [1, 1, -2], leading: 1, target: 'coefficient', coefficient: 1 },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Diga o domínio e substitua a resposta nas condições originais.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 60,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=9 e conclui que x=3. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 3 e −3. Se x representa comprimento positivo, só 3 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      limit: 4000,
    },
    {
      hints: [
        'Diga o domínio e substitua a resposta nas condições originais.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 61,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=16 e conclui que x=4. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 4 e −4. Se x representa comprimento positivo, só 4 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      limit: 4000,
    },
    {
      hints: [
        'Diga o domínio e substitua a resposta nas condições originais.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 62,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=25 e conclui que x=5. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 5 e −5. Se x representa comprimento positivo, só 5 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      limit: 4000,
    },
    {
      hints: [
        'Diga o domínio e substitua a resposta nas condições originais.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 63,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=36 e conclui que x=6. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 6 e −6. Se x representa comprimento positivo, só 6 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 101,
      j: 0,
      t: 'radicais',
      kind: 'justification',
      rubric: ['Apresenta contraexemplo negativo.', 'Usa a raiz principal.', 'Formula com módulo.'],
      q: 'A igualdade raiz de x²=x vale para todo número real x? Justifique e apresente a forma correta.',
      o: [],
      e: 'Não: com x=−3, raiz de 9=3. A forma correta é raiz de x²=|x|, porque a raiz principal é não negativa.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 64,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Compara quadrados ou dá contraexemplo correto.',
        'Explica a parcela 2ab.',
        'Não distribui raiz sobre soma.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (9+9) é sempre 6. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 65,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Compara quadrados ou dá contraexemplo correto.',
        'Explica a parcela 2ab.',
        'Não distribui raiz sobre soma.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (16+16) é sempre 8. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 66,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Compara quadrados ou dá contraexemplo correto.',
        'Explica a parcela 2ab.',
        'Não distribui raiz sobre soma.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (25+25) é sempre 10. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 67,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Compara quadrados ou dá contraexemplo correto.',
        'Explica a parcela 2ab.',
        'Não distribui raiz sobre soma.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (36+36) é sempre 12. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [],
      i: 22,
      j: 0,
      t: '22',
      kind: 'lab',
      q: 'Escolha √(x + a) = b ou |x + a| = b. Resolva nos reais. Raiz e módulo nunca são negativos; se b for negativo, escreva “nenhuma”. No módulo podem existir duas soluções: separe valores distintos por ponto e vírgula. Confira candidatos na equação original, sem ignorar o domínio.',
      o: [],
      lab: {
        a: 5,
        b: 3,
        c: 0,
        d: 11,
        e: 2,
        f: 10,
        p: 4,
        q: 6,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 22,
      j: 0,
      t: '22',
      kind: 'lab',
      q: 'Escolha √(x + a) = b ou |x + a| = b. Resolva nos reais. Raiz e módulo nunca são negativos; se b for negativo, escreva “nenhuma”. No módulo podem existir duas soluções: separe valores distintos por ponto e vírgula. Confira candidatos na equação original, sem ignorar o domínio.',
      o: [],
      lab: {
        a: 6,
        b: 4,
        c: 0,
        d: 19,
        e: 2,
        f: 14,
        p: 5,
        q: 7,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [],
      i: 24,
      j: 0,
      t: '24',
      kind: 'lab',
      q: 'Resolva a equação com raiz e incógnita nos dois lados. Liste todas as soluções reais por ponto e vírgula ou “nenhuma”. Eleve ao quadrado e confira cada candidato no domínio e na equação original; use até 3 casas decimais.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'radical', a: 1, b: 6, c: 1, d: 0 },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 24,
      j: 0,
      t: '24',
      kind: 'lab',
      q: 'Resolva a equação com raiz e incógnita nos dois lados. Liste todas as soluções reais por ponto e vírgula ou “nenhuma”. Eleve ao quadrado e confira cada candidato no domínio e na equação original; use até 3 casas decimais.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'radical', a: 1, b: 0, c: 1, d: -6 },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [],
      i: 11,
      j: 0,
      t: '11',
      kind: 'justification',
      rubric: [
        'Três equações resolvidas corretamente (0–3)',
        'Descuido plausível identificado em cada uma (0–3)',
        'Conferência na original feita e explicada (0–3)',
        'Clareza da escrita (0–1)',
      ],
      q: 'Monte três equações (uma com raiz quadrada, uma com módulo e uma de 2º grau com parâmetro) em que um descuido leva a uma resposta errada. Resolva cada uma, mostre onde o descuido apareceria e como a conferência o evita.\n\nEscreva as três equações e resolva cada uma com todos os passos.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 11,
      j: 1,
      t: '11',
      kind: 'justification',
      rubric: [
        'Três equações resolvidas corretamente (0–3)',
        'Descuido plausível identificado em cada uma (0–3)',
        'Conferência na original feita e explicada (0–3)',
        'Clareza da escrita (0–1)',
      ],
      q: 'Monte três equações (uma com raiz quadrada, uma com módulo e uma de 2º grau com parâmetro) em que um descuido leva a uma resposta errada. Resolva cada uma, mostre onde o descuido apareceria e como a conferência o evita.\n\nMostre a resposta errada que um descuido produziria e o passo onde ele aconteceria.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 11,
      j: 2,
      t: '11',
      kind: 'justification',
      rubric: [
        'Três equações resolvidas corretamente (0–3)',
        'Descuido plausível identificado em cada uma (0–3)',
        'Conferência na original feita e explicada (0–3)',
        'Clareza da escrita (0–1)',
      ],
      q: 'Monte três equações (uma com raiz quadrada, uma com módulo e uma de 2º grau com parâmetro) em que um descuido leva a uma resposta errada. Resolva cada uma, mostre onde o descuido apareceria e como a conferência o evita.\n\nConfira as soluções na equação original e explique por que a conferência resolve.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 21,
      j: 0,
      t: '21',
      kind: 'lab',
      q: 'Escolha equação, inequação ou soma de distâncias. Na equação, liste as soluções; na inequação, use [a; b] para incluir as pontas ou ]a; b[ para excluí-las, ou “vazio”. Na soma de distâncias, informe o menor valor possível ao mover x. Valores de fronteira são mostrados na reta.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'absolute', a: 1, b: -3, radius: 5, p: 1, q: 5, probe: 3, target: 'equation' },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 21,
      j: 0,
      t: '21',
      kind: 'lab',
      q: 'Escolha equação, inequação ou soma de distâncias. Na equação, liste as soluções; na inequação, use [a; b] para incluir as pontas ou ]a; b[ para excluí-las, ou “vazio”. Na soma de distâncias, informe o menor valor possível ao mover x. Valores de fronteira são mostrados na reta.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'absolute', a: 2, b: -1, radius: 5, p: 1, q: 5, probe: 3, target: 'strict' },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Ler uma solução é conferir cada passo: de onde veio, o que usa, se cobre tudo.',
        'Confira cada etapa. Esqueceu o caso negativo.',
      ],
      i: 2,
      j: 2,
      t: '2',
      kind: 'choice',
      q: "Uma prova de que 'se x² > 4 então x > 2' está errada porque:",
      o: [
        'A conclusão deveria ser x > 4',
        'x = −3 tem x² = 9 > 4 e x < 2',
        'x² > 4 nunca acontece',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 34,
      j: 0,
      t: '34',
      kind: 'lab',
      q: 'Resolva a inequação para todos os reais. Use intervalos: ]a; b[ exclui as pontas e [a; b] inclui. Separe intervalos por ∪ ou U, use −∞ e +∞, ou escreva “vazio”/“reais”. Uma solução isolada pode ser escrita [a; a]. Confira raiz dupla e sinais nas fronteiras; use até 3 casas decimais.',
      o: [],
      hint: 'Exemplo: ]−∞; −2] ∪ [2; +∞[. Frações são aceitas nas fronteiras.',
      lab: { kind: 'inequality', a: 1, b: 0, c: -4, relation: '<' },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 34,
      j: 0,
      t: '34',
      kind: 'lab',
      q: 'Resolva a inequação para todos os reais. Use intervalos: ]a; b[ exclui as pontas e [a; b] inclui. Separe intervalos por ∪ ou U, use −∞ e +∞, ou escreva “vazio”/“reais”. Uma solução isolada pode ser escrita [a; a]. Confira raiz dupla e sinais nas fronteiras; use até 3 casas decimais.',
      o: [],
      hint: 'Exemplo: ]−∞; −2] ∪ [2; +∞[. Frações são aceitas nas fronteiras.',
      lab: { kind: 'inequality', a: -1, b: 2, c: -1, relation: '≥' },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Ler uma solução é conferir cada passo: de onde veio, o que usa, se cobre tudo.',
        'Confira cada etapa. Vale para não negativos.',
      ],
      i: 2,
      j: 5,
      t: '2',
      kind: 'choice',
      q: "Uma solução usa 'se a > b então a² > b²' para números reais quaisquer. Isso é:",
      o: ['Falso em geral: −1 > −2, mas 1 < 4', 'Verdadeiro sempre', 'Verdadeiro só para inteiros'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Relacione entrada, saída e domínio antes de interpretar a expressão.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 72,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usa não negatividade do quadrado.',
        'Exibe o ponto que atinge o limite.',
        'Informa valor mínimo e entrada.',
      ],
      q: 'Para x real, qual é o menor valor de (x−3)²+3? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 3, em x=3, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      limit: 4000,
    },
    {
      hints: [
        'Relacione entrada, saída e domínio antes de interpretar a expressão.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 73,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usa não negatividade do quadrado.',
        'Exibe o ponto que atinge o limite.',
        'Informa valor mínimo e entrada.',
      ],
      q: 'Para x real, qual é o menor valor de (x−4)²+4? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 4, em x=4, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      limit: 4000,
    },
    {
      hints: [
        'Relacione entrada, saída e domínio antes de interpretar a expressão.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 74,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usa não negatividade do quadrado.',
        'Exibe o ponto que atinge o limite.',
        'Informa valor mínimo e entrada.',
      ],
      q: 'Para x real, qual é o menor valor de (x−5)²+5? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 5, em x=5, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      limit: 4000,
    },
    {
      hints: [
        'Relacione entrada, saída e domínio antes de interpretar a expressão.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 75,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usa não negatividade do quadrado.',
        'Exibe o ponto que atinge o limite.',
        'Informa valor mínimo e entrada.',
      ],
      q: 'Para x real, qual é o menor valor de (x−6)²+6? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 6, em x=6, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Ler uma solução é conferir cada passo: de onde veio, o que usa, se cobre tudo.',
        'Confira cada etapa. x² − 5x = x(x − 5) = 0 dá x = 0 ou x = 5.',
      ],
      i: 2,
      j: 0,
      t: '2',
      kind: 'choice',
      q: 'Uma solução resolve x² = 5x dividindo os dois lados por x e conclui x = 5. O erro é:',
      o: [
        'Dividir por x, que pode ser zero; perdeu-se x = 0',
        'Faltou a raiz negativa, x = −5',
        'Nenhum: dividir os dois lados por x é permitido',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Ler uma solução é conferir cada passo: de onde veio, o que usa, se cobre tudo.',
        'Confira cada etapa. Uma equação do 2º grau tem no máximo 2 raízes.',
      ],
      i: 2,
      j: 3,
      t: '2',
      kind: 'numeric',
      q: 'Uma solução conclui que uma equação do 2º grau tem 3 raízes reais distintas. Sem ler o resto, quantas raízes reais distintas ela pode ter no máximo?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Confira o mesmo par de valores nas duas condições.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 98,
      j: 0,
      t: 'sistemas',
      kind: 'justification',
      rubric: [
        'Reconhece equações dependentes.',
        'Justifica a contradição do segundo.',
        'Especifica o domínio real.',
      ],
      q: 'O sistema x+y=4 e 2x+2y=8 tem uma única solução real? E x+y=4 junto de 2x+2y=9? Justifique.',
      o: [],
      e: 'O primeiro descreve duas vezes a mesma reta e tem infinitas soluções reais. No segundo, dobrar a primeira condição dá soma 8, incompatível com 9: não há solução.',
      hint: 'Confira o mesmo par de valores nas duas condições.',
      limit: 4000,
    },
    {
      hints: [],
      i: 26,
      j: 0,
      t: '26',
      kind: 'lab',
      q: 'Escolha um sistema e investigue quantos pares reais satisfazem as duas condições. Na tarefa “pares”, escreva x; y e separe pares por |, por exemplo 2; 3 | 3; 2. Se não houver, escreva “nenhuma”. Use até 3 casas decimais; pontos de tangência contam uma vez.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: {
        kind: 'nonlinear',
        model: 'sum-product',
        sum: 5,
        product: 6,
        slope: 1,
        intercept: 1,
        radius: 5,
        centerX: 0,
        centerY: 0,
        target: 'count',
      },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 26,
      j: 0,
      t: '26',
      kind: 'lab',
      q: 'Escolha um sistema e investigue quantos pares reais satisfazem as duas condições. Na tarefa “pares”, escreva x; y e separe pares por |, por exemplo 2; 3 | 3; 2. Se não houver, escreva “nenhuma”. Use até 3 casas decimais; pontos de tangência contam uma vez.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: {
        kind: 'nonlinear',
        model: 'line-circle',
        sum: 5,
        product: 6,
        slope: 1,
        intercept: 1,
        radius: 5,
        centerX: 0,
        centerY: 0,
        target: 'count',
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [],
      i: 27,
      j: 0,
      t: '27',
      kind: 'lab',
      q: 'Substitua x²+kx por t e resolva a equação em t. Depois retorne a x: alguns t não produzem x real, e cada t pode produzir duas soluções. Liste todas as raízes reais distintas por ponto e vírgula ou “nenhuma”; use até 3 casas decimais.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'substitution', a: 1, b: -5, c: 4, innerLinear: 0 },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 27,
      j: 0,
      t: '27',
      kind: 'lab',
      q: 'Substitua x²+kx por t e resolva a equação em t. Depois retorne a x: alguns t não produzem x real, e cada t pode produzir duas soluções. Liste todas as raízes reais distintas por ponto e vírgula ou “nenhuma”; use até 3 casas decimais.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: { kind: 'substitution', a: 1, b: -2, c: -8, innerLinear: -3 },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [],
      i: 23,
      j: 0,
      t: '23',
      kind: 'lab',
      q: 'Monte um polinômio de grau até 5 e escolha a tarefa. Para P(x), Q(x) e R(x), responda o valor na entrada marcada; para grau, responda um inteiro ou “indefinido”. O quadro de divisão mostra coeficientes em ordem crescente. Para candidatos a raízes racionais, liste todos por ponto e vírgula: candidato não é raiz confirmada.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: {
        kind: 'polynomial',
        coefficients: [-5, 2, 0, 1, 0, 0],
        divisor: [-2, 1, 0],
        input: 0,
        target: 'remainder',
        coefficient: 2,
      },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 23,
      j: 0,
      t: '23',
      kind: 'lab',
      q: 'Monte um polinômio de grau até 5 e escolha a tarefa. Para P(x), Q(x) e R(x), responda o valor na entrada marcada; para grau, responda um inteiro ou “indefinido”. O quadro de divisão mostra coeficientes em ordem crescente. Para candidatos a raízes racionais, liste todos por ponto e vírgula: candidato não é raiz confirmada.',
      o: [],
      hint: 'Use frações ou decimais; separe valores por ;. Respeite a tarefa selecionada no painel.',
      lab: {
        kind: 'polynomial',
        coefficients: [-4, 1, -3, 2, 0, 0],
        divisor: [-1, 1, 0],
        input: 0,
        target: 'remainder',
        coefficient: 2,
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [],
      i: 49,
      j: 0,
      t: '49',
      kind: 'lab',
      rubric: ['Operar nos dois lados', 'Justificar divisor não nulo', 'Explicar reversibilidade'],
      q: 'Organize uma justificativa da equivalência de uma equação. Verificar apenas a resposta final não justifica cada transformação. A equação 2x + 3 = 13 é equivalente à equação obtida subtraindo 3 dos dois lados e dividindo por 2.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim:
          'A equação 2x + 3 = 13 é equivalente à equação obtida subtraindo 3 dos dois lados e dividindo por 2.',
        cards: [
          'Subtrair a mesma quantidade de ambos os lados preserva a igualdade.',
          'O coeficiente de x é diferente de zero.',
          'Dividir ambos os lados por esse coeficiente preserva a igualdade.',
          'As operações são reversíveis, logo não se perdem nem se criam soluções.',
        ],
        rubric: [
          'Operar nos dois lados',
          'Justificar divisor não nulo',
          'Explicar reversibilidade',
        ],
        examples: [
          'Para x = 1, o lado esquerdo é 5. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 2, o lado esquerdo é 7. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 3, o lado esquerdo é 9. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 4, o lado esquerdo é 11. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 5, o lado esquerdo é 13. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 6, o lado esquerdo é 15. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 7, o lado esquerdo é 17. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 49,
      j: 0,
      t: '49',
      kind: 'lab',
      rubric: ['Operar nos dois lados', 'Justificar divisor não nulo', 'Explicar reversibilidade'],
      q: 'Organize uma justificativa da equivalência de uma equação. Verificar apenas a resposta final não justifica cada transformação. A equação 3x + 4 = 19 é equivalente à equação obtida subtraindo 4 dos dois lados e dividindo por 3.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim:
          'A equação 3x + 4 = 19 é equivalente à equação obtida subtraindo 4 dos dois lados e dividindo por 3.',
        cards: [
          'Subtrair a mesma quantidade de ambos os lados preserva a igualdade.',
          'O coeficiente de x é diferente de zero.',
          'Dividir ambos os lados por esse coeficiente preserva a igualdade.',
          'As operações são reversíveis, logo não se perdem nem se criam soluções.',
        ],
        rubric: [
          'Operar nos dois lados',
          'Justificar divisor não nulo',
          'Explicar reversibilidade',
        ],
        examples: [
          'Para x = 1, o lado esquerdo é 7. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 2, o lado esquerdo é 10. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 3, o lado esquerdo é 13. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 4, o lado esquerdo é 16. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 5, o lado esquerdo é 19. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 6, o lado esquerdo é 22. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
          'Para x = 7, o lado esquerdo é 25. A equivalência de operações é geral, mesmo quando esse x não resolve a equação.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Modelar é escolher a função que descreve a situação e depois perguntar a ela.',
        'Confira cada etapa. Trocando x e y: x = 2y + 3, y = (x − 3)/2.',
      ],
      i: 5,
      j: 1,
      t: '5',
      kind: 'choice',
      q: 'Se f(x) = 2x + 3, a função inversa é:',
      o: ['f⁻¹(x) = (x − 3)/2', 'f⁻¹(x) = 1/(2x + 3)', 'f⁻¹(x) = (x + 3)/2'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Modelar é escolher a função que descreve a situação e depois perguntar a ela.',
        'Confira cada etapa. g(f(x)) = 2(x + 1) = 2x + 2.',
      ],
      i: 5,
      j: 3,
      t: '5',
      kind: 'choice',
      q: 'Se f(x) = x + 1 e g(x) = 2x, então (g ∘ f)(x) = g(f(x)) é:',
      o: ['x + 2', '2x + 1', '2x + 2'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Modelar é escolher a função que descreve a situação e depois perguntar a ela.',
        'Confira cada etapa. 1,8C = 180 dá C = 100.',
      ],
      i: 5,
      j: 4,
      t: '5',
      kind: 'numeric',
      q: 'A temperatura em Fahrenheit é F = 1,8C + 32. Qual temperatura em Celsius corresponde a 212 °F?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 35,
      j: 0,
      t: '35',
      kind: 'lab',
      q: 'Escolha composição f(g(x)) ou inversa f⁻¹(x). Qual é o resultado na entrada indicada? Confira as etapas e o domínio. Uma função constante não tem inversa: nesse caso, escreva “sem inversa”; se a entrada ou resultado exigido não pertencer ao domínio, escreva “fora do domínio”.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        a: 1,
        b: 0,
        c: -4,
        input: 3,
        secondSlope: 0,
        secondIntercept: 0,
        domainMin: -8,
        domainMax: 8,
        includeMin: true,
        includeMax: true,
        expression: '1/(x-1)',
        shape: 'linear',
        operation: 'compose',
      },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 35,
      j: 0,
      t: '35',
      kind: 'lab',
      q: 'Escolha composição f(g(x)) ou inversa f⁻¹(x). Qual é o resultado na entrada indicada? Confira as etapas e o domínio. Uma função constante não tem inversa: nesse caso, escreva “sem inversa”; se a entrada ou resultado exigido não pertencer ao domínio, escreva “fora do domínio”.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        a: 1,
        b: 0,
        c: -6,
        input: 4,
        secondSlope: 1,
        secondIntercept: 0,
        domainMin: -8,
        domainMax: 8,
        includeMin: true,
        includeMax: true,
        expression: '1/(x-1)',
        shape: 'sqrt',
        operation: 'compose',
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 91,
      j: 0,
      t: 'funcional',
      kind: 'justification',
      rubric: [
        'Usa aditividade e domínio.',
        'Trata frações por soma q vezes.',
        'Inclui zero e negativos ou explica sua extensão.',
      ],
      q: 'Nos racionais, f(x+y)=f(x)+f(y) e f(1)=3. Determine f(p/q), com p inteiro e q inteiro positivo, e justifique.',
      o: [],
      e: 'Aditividade dá f(0)=0 e f(−x)=−f(x). Como q·f(1/q)=f(1)=3, f(1/q)=3/q; somando ou usando sinal, f(p/q)=3p/q.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Modelar é escolher a função que descreve a situação e depois perguntar a ela.',
        'Confira cada etapa. Parábola com raízes 0 e 50: vértice em 25.',
      ],
      i: 5,
      j: 0,
      t: '5',
      kind: 'numeric',
      q: 'Uma loja vende x unidades a R$ (50 − x) cada. Qual é a quantidade que maximiza a receita x(50 − x)?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Modelar é escolher a função que descreve a situação e depois perguntar a ela.',
        'Confira cada etapa. −5t² + 20t = 0 dá t = 0 ou t = 4.',
      ],
      i: 5,
      j: 5,
      t: '5',
      kind: 'choice',
      q: 'Uma bola é lançada e sua altura é h(t) = −5t² + 20t. Em que instante ela volta ao chão?',
      o: ['t = 2', 't = 20', 't = 4'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Modelar é escolher a função que descreve a situação e depois perguntar a ela.',
        'Confira cada etapa. Em t = 2: −20 + 40 = 20.',
      ],
      i: 5,
      j: 6,
      t: '5',
      kind: 'numeric',
      q: 'Na mesma bola, h(t) = −5t² + 20t, qual é a altura máxima, em metros?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Modelar é escolher a função que descreve a situação e depois perguntar a ela.',
        'Confira cada etapa. 30 + 0,5m = 0,8m dá m = 100; com mais minutos que isso, o primeiro fica mais barato.',
      ],
      i: 5,
      j: 2,
      t: '5',
      kind: 'numeric',
      q: 'Um plano de celular cobra R$ 30 fixos mais R$ 0,50 por minuto. Outro cobra R$ 0,80 por minuto sem taxa fixa. Com quantos minutos os dois planos custam o mesmo?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Modelar é escolher a função que descreve a situação e depois perguntar a ela.',
        'Confira cada etapa. Todo modelo tem um intervalo de validade.',
      ],
      i: 5,
      j: 7,
      t: '5',
      kind: 'choice',
      q: 'Um modelo linear prevê que uma planta cresce 2 cm por semana para sempre. Qual é a limitação mais importante?',
      o: [
        'Funções lineares não servem para plantas',
        'Nenhuma planta cresce para sempre; o modelo vale por um período',
        'Deveria ser um crescimento exponencial sem fim',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'O que precisa vir primeiro, antes de fazer qualquer conta?',
        'A escolha vem só depois de comparar.',
        'A ordem completa é: descrever duas estratégias possíveis, depois executar as duas com os mesmos dados, depois comparar etapas e resultados, depois escolher uma conclusão e justificar a escolha.',
      ],
      i: 5,
      j: 8,
      t: '5',
      kind: 'ordering',
      q: 'Na missão “Funções para modelar”, coloque em ordem os passos para resolver uma atividade por dois caminhos e comparar.',
      o: [],
      hint: 'O que precisa vir primeiro, antes de fazer qualquer conta?',
      order: [
        { label: 'Escolher uma conclusão e justificar a escolha' },
        { label: 'Descrever duas estratégias possíveis' },
        { label: 'Executar as duas com os mesmos dados' },
        { label: 'Comparar etapas e resultados' },
      ],
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 5,
      j: 9,
      t: '5',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a leitura do modelo.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Duas empresas de aluguel: uma cobra taxa fixa mais um valor por dia, a outra só um valor maior por dia. Explique como decidir qual é melhor.',
      o: [],
      e: 'Escrevo o custo de cada uma como função dos dias: C1 = F + a·d e C2 = b·d, com b > a. Igualo para achar o ponto de empate: d = F/(b − a). Para menos dias que isso, a segunda é mais barata; para mais dias, a primeira. A decisão depende de quantos dias serão usados.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Leia categorias, unidade e escala antes de comparar números.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 94,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 3, 5 e 10. Acrescenta-se 103. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'Média inicial=6.0; final=30.25. Mediana inicial=5; final=7.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      limit: 4000,
    },
    {
      hints: [
        'Leia categorias, unidade e escala antes de comparar números.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 95,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 4, 6 e 11. Acrescenta-se 104. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'Média inicial=7.0; final=31.25. Mediana inicial=6; final=8.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      limit: 4000,
    },
    {
      hints: [
        'Leia categorias, unidade e escala antes de comparar números.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 96,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 5, 7 e 12. Acrescenta-se 105. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'Média inicial=8.0; final=32.25. Mediana inicial=7; final=9.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      limit: 4000,
    },
    {
      hints: [
        'Leia categorias, unidade e escala antes de comparar números.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 97,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 6, 8 e 13. Acrescenta-se 106. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'Média inicial=9.0; final=33.25. Mediana inicial=8; final=10.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Muitas situações são PA (acréscimo fixo) ou PG (fator fixo).',
        'Confira cada etapa. 5% de 2.000 é 100 no primeiro ano; depois o percentual incide sobre valores maiores.',
      ],
      i: 17,
      j: 0,
      t: '17',
      kind: 'choice',
      q: 'Um salário sobe R$ 100 por ano; outro sobe 5% ao ano. Os dois começam em R$ 2.000. Depois de muitos anos:',
      o: [
        'Os dois ficam sempre iguais',
        'O que sobe 5% será maior, porque cresce como PG',
        'O que sobe R$ 100 será sempre maior, porque 100 é mais que 5% de 2.000',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Muitas situações são PA (acréscimo fixo) ou PG (fator fixo).',
        'Confira cada etapa. 50.000 × 0,8³ = 25.600.',
      ],
      i: 17,
      j: 5,
      t: '17',
      kind: 'numeric',
      q: 'Um carro perde 20% do valor por ano. Comprado por R$ 50.000, quanto vale depois de 3 anos, em reais?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Muitas situações são PA (acréscimo fixo) ou PG (fator fixo).',
        'Confira cada etapa. Na vida real o crescimento encontra limites, e a regra de multiplicar deixa de valer: populações, dinheiro e epidemias saturam ou mudam de regime.',
      ],
      i: 17,
      j: 7,
      t: '17',
      kind: 'choice',
      q: 'Por que uma previsão baseada em PG deve ser usada com cautela para prazos longos?',
      o: [
        'Porque, na prática, o crescimento encontra limites',
        'Porque toda PG acaba diminuindo com o tempo',
        'Porque a fórmula do termo geral acumula erro com n',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 15,
      j: 0,
      t: '15',
      kind: 'justification',
      rubric: [
        'Termos gerais corretos para as duas situações (0–3)',
        'Dez termos e gráfico coerentes (0–3)',
        'Presença ou ausência de ultrapassagem no intervalo justificada pelos termos (0–2)',
        'Discussão dos limites do modelo (0–2)',
      ],
      q: 'Escolha duas situações comparáveis, medidas na mesma unidade e nos mesmos períodos: uma com acréscimo fixo e outra com fator fixo, como dois planos de poupança. Modele as duas como sequências, calcule dez termos de cada e investigue no gráfico se há ultrapassagem nesse intervalo.\n\nEscreva o termo geral de cada sequência a partir dos dados escolhidos.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 15,
      j: 1,
      t: '15',
      kind: 'justification',
      rubric: [
        'Termos gerais corretos para as duas situações (0–3)',
        'Dez termos e gráfico coerentes (0–3)',
        'Presença ou ausência de ultrapassagem no intervalo justificada pelos termos (0–2)',
        'Discussão dos limites do modelo (0–2)',
      ],
      q: 'Escolha duas situações comparáveis, medidas na mesma unidade e nos mesmos períodos: uma com acréscimo fixo e outra com fator fixo, como dois planos de poupança. Modele as duas como sequências, calcule dez termos de cada e investigue no gráfico se há ultrapassagem nesse intervalo.\n\nCalcule os dez primeiros termos e monte o gráfico das duas no mesmo eixo.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 15,
      j: 2,
      t: '15',
      kind: 'justification',
      rubric: [
        'Termos gerais corretos para as duas situações (0–3)',
        'Dez termos e gráfico coerentes (0–3)',
        'Presença ou ausência de ultrapassagem no intervalo justificada pelos termos (0–2)',
        'Discussão dos limites do modelo (0–2)',
      ],
      q: 'Escolha duas situações comparáveis, medidas na mesma unidade e nos mesmos períodos: uma com acréscimo fixo e outra com fator fixo, como dois planos de poupança. Modele as duas como sequências, calcule dez termos de cada e investigue no gráfico se há ultrapassagem nesse intervalo.\n\nIdentifique se há ultrapassagem nos dez termos; se não houver, registre essa ausência. Discuta os limites do modelo e o que seria necessário para prever além do intervalo observado.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [
        'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 115,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 49 de um padrão está no símbolo estrela. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 49, 50, 51, 52, 53, 54 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 49 e 52. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
    },
    {
      hints: [
        'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 116,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 50 de um padrão está no símbolo círculo. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 50, 51, 52, 53, 54, 55 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 50 e 53. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
    },
    {
      hints: [
        'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 117,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 51 de um padrão está no símbolo quadrado. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 51, 52, 53, 54, 55, 56 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 51 e 54. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
    },
    {
      hints: [
        'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 118,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 52 de um padrão está no símbolo estrela. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 52, 53, 54, 55, 56, 57 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 52 e 55. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Muitas situações são PA (acréscimo fixo) ou PG (fator fixo).',
        'Confira cada etapa. PA com a₁ = 50, a₁₂ = 160: 12 × (50 + 160) ÷ 2 = 1.260.',
      ],
      i: 17,
      j: 1,
      t: '17',
      kind: 'numeric',
      q: 'Uma pessoa guarda R$ 50 no 1º mês, R$ 60 no 2º, R$ 70 no 3º, e assim por diante. Quanto terá guardado depois de 12 meses, em reais?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Muitas situações são PA (acréscimo fixo) ou PG (fator fixo).',
        'Confira cada etapa. 0,1 mm × 2²⁰ ≈ 0,1 × 1.000.000 mm = 100 m.',
      ],
      i: 17,
      j: 2,
      t: '17',
      kind: 'choice',
      q: 'Uma folha de papel de 0,1 mm é dobrada ao meio 20 vezes. A espessura fica em torno de:',
      o: ['2 milímetros', '100 metros', '1 metro'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Muitas situações são PA (acréscimo fixo) ou PG (fator fixo).',
        'Confira cada etapa. Se dobra por dia, um dia antes de cobrir tudo cobria metade.',
      ],
      i: 17,
      j: 3,
      t: '17',
      kind: 'numeric',
      q: 'Um lago tem uma planta que dobra de área a cada dia e cobre o lago inteiro no dia 30. Em que dia ela cobria metade do lago?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Muitas situações são PA (acréscimo fixo) ou PG (fator fixo).',
        'Confira cada etapa. PA: 1, 4, 7, 10, 13. PG: 1, 2, 4, 8, 16. Em n = 5, 16 > 13.',
      ],
      i: 17,
      j: 4,
      t: '17',
      kind: 'choice',
      q: 'A PA 1, 4, 7, ... e a PG 1, 2, 4, ... têm o mesmo primeiro termo. Qual é o primeiro n em que a PG ultrapassa a PA?',
      o: ['n = 5', 'n = 10', 'n = 3'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Muitas situações são PA (acréscimo fixo) ou PG (fator fixo).',
        'Confira cada etapa. Regras diferentes coincidem nos primeiros termos: 16 (PG de razão 2), 14 (diferenças 2, 4, 6) ou outro valor. Três termos não determinam a regra.',
      ],
      i: 17,
      j: 6,
      t: '17',
      kind: 'choice',
      q: 'Uma sequência começa 2, 4, 8. Sem mais informação, o próximo termo:',
      o: [
        'Não está determinado: pode ser 16, 14 ou outro',
        'É com certeza 14, pois as diferenças crescem de 2',
        'É com certeza 16, pois a razão é 2',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 28,
      j: 0,
      t: '28',
      kind: 'lab',
      q: 'Duas regras coincidem nas três primeiras posições. Qual será o valor da regra B na posição indicada? Um número finito de exemplos não determina uma única regra; investigue onde elas deixam de coincidir.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'competing',
        start: 2,
        step: 2,
        ratio: 2,
        position: 6,
        visible: 6,
        second: 3,
        period: 3,
        multiplyFirst: false,
        showSum: false,
      },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 28,
      j: 0,
      t: '28',
      kind: 'lab',
      q: 'Duas regras coincidem nas três primeiras posições. Qual será o valor da regra B na posição indicada? Um número finito de exemplos não determina uma única regra; investigue onde elas deixam de coincidir.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'competing',
        start: 3,
        step: 3,
        ratio: 3,
        position: 7,
        visible: 6,
        second: 4,
        period: 4,
        multiplyFirst: true,
        showSum: false,
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'O que precisa vir primeiro, antes de fazer qualquer conta?',
        'A escolha vem só depois de comparar.',
        'A ordem completa é: descrever duas estratégias possíveis, depois executar as duas com os mesmos dados, depois comparar etapas e resultados, depois escolher uma conclusão e justificar a escolha.',
      ],
      i: 17,
      j: 8,
      t: '17',
      kind: 'ordering',
      q: 'Na missão “Sequências para decidir”, coloque em ordem os passos para resolver uma atividade por dois caminhos e comparar.',
      o: [],
      hint: 'O que precisa vir primeiro, antes de fazer qualquer conta?',
      order: [
        { label: 'Escolher uma conclusão e justificar a escolha' },
        { label: 'Descrever duas estratégias possíveis' },
        { label: 'Executar as duas com os mesmos dados' },
        { label: 'Comparar etapas e resultados' },
      ],
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 17,
      j: 9,
      t: '17',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a escolha entre acréscimo fixo e fator fixo.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que 2, 4, 8 não determina sozinho o próximo termo.',
      o: [],
      e: 'Existem regras diferentes que começam com 2, 4, 8. Dobrar dá 16. Somar diferenças crescentes 2, 4, 6 dá 14. Com três termos não dá para separar essas regras; precisaríamos de mais termos ou de a regra ser dada.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        "Retome a ideia da missão. Para somas, o passo é 'somar o próximo termo e reorganizar'.",
        'Confira cada etapa. 5 × 6 × 11 ÷ 6 = 55. Conferindo: 1 + 4 + 9 + 16 + 25 = 55.',
      ],
      i: 7,
      j: 0,
      t: '7',
      kind: 'numeric',
      q: 'A fórmula 1² + 2² + ... + n² = n(n + 1)(2n + 1)/6 dá que valor para n = 5?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        "Retome a ideia da missão. Para somas, o passo é 'somar o próximo termo e reorganizar'.",
        'Confira cada etapa. Substituindo n por k + 1: (k + 1)(k + 2)(2(k + 1) + 1)/6.',
      ],
      i: 7,
      j: 1,
      t: '7',
      kind: 'choice',
      q: 'No passo indutivo de 1² + ... + n² = n(n + 1)(2n + 1)/6, soma-se (k + 1)² e deve-se chegar a:',
      o: ['(k + 1)(k + 2)(2k + 3)/6', 'k(k + 1)(2k + 3)/6', '(k + 1)(k + 2)(2k + 1)/6'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        "Retome a ideia da missão. Para somas, o passo é 'somar o próximo termo e reorganizar'.",
        'Confira cada etapa. 2 + 6 + 12 + 20 = 40; fórmula: 4 × 5 × 6 ÷ 3 = 40.',
      ],
      i: 7,
      j: 2,
      t: '7',
      kind: 'numeric',
      q: 'Calcule 1 × 2 + 2 × 3 + 3 × 4 + 4 × 5 e confira com a fórmula n(n + 1)(n + 2)/3. Qual é o valor?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        "Retome a ideia da missão. Para somas, o passo é 'somar o próximo termo e reorganizar'.",
        'Confira cada etapa. Somando frações: (k(k + 2) + 1)/((k + 1)(k + 2)) = (k + 1)²/((k + 1)(k + 2)).',
      ],
      i: 7,
      j: 3,
      t: '7',
      kind: 'choice',
      q: 'Para provar 1/(1×2) + 1/(2×3) + ... + 1/(n(n+1)) = n/(n + 1), o passo usa:',
      o: [
        'k/(k + 1) + 1/((k + 1)(k + 2)) = (k + 1)/(k + 2)',
        'k/(k + 1) × 1/((k + 1)(k + 2))',
        'k/(k + 1) + 1/(k + 2) = (k + 1)/(k + 2)',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 29,
      j: 0,
      t: '29',
      kind: 'lab',
      q: 'Escolha uma família de termos e some até n. Qual é S(n)? Acompanhe as parcelas e a nova camada. Para justificar uma fórmula por indução, além da base, mostre que acrescentar o termo n+1 produz a fórmula seguinte.',
      o: [],
      hint: 'Decimais e frações são aceitos. A unidade já está no enunciado.',
      lab: { kind: 'sum', count: 4, rule: 'squares', factor: 5 },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 29,
      j: 0,
      t: '29',
      kind: 'lab',
      q: 'Escolha uma família de termos e some até n. Qual é S(n)? Acompanhe as parcelas e a nova camada. Para justificar uma fórmula por indução, além da base, mostre que acrescentar o termo n+1 produz a fórmula seguinte.',
      o: [],
      hint: 'Decimais e frações são aceitos. A unidade já está no enunciado.',
      lab: { kind: 'sum', count: 5, rule: 'products', factor: 5 },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Descubra qual passo define o objetivo antes da execução.',
        'Coloque a representação antes do cálculo e a conferência depois dele.',
        'A ordem completa é: Enunciar claramente a afirmação P(n) e o n inicial → Verificar o caso base → Supor P(k) para um k qualquer a partir da base → Provar P(k + 1) usando a hipótese e concluir.',
      ],
      i: 7,
      j: 8,
      t: '7',
      kind: 'ordering',
      q: 'Organize os passos de uma prova por indução.',
      o: [],
      hint: 'Descubra qual passo define o objetivo antes da execução.',
      order: [
        { label: 'Verificar o caso base' },
        { label: 'Supor P(k) para um k qualquer a partir da base' },
        { label: 'Provar P(k + 1) usando a hipótese e concluir' },
        { label: 'Enunciar claramente a afirmação P(n) e o n inicial' },
      ],
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 7,
      j: 9,
      t: '7',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a estrutura de base e passo da indução.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Escreva o passo indutivo da prova de que 1 + 3 + 5 + ... + (2n − 1) = n².',
      o: [],
      e: 'Suponha que 1 + 3 + ... + (2k − 1) = k². Somando o próximo ímpar, 2k + 1, dos dois lados: 1 + 3 + ... + (2k − 1) + (2k + 1) = k² + 2k + 1 = (k + 1)². Isso é exatamente a fórmula para n = k + 1. Com a base 1 = 1², a fórmula vale para todo n.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 81,
      j: 0,
      t: 'inducao',
      kind: 'justification',
      rubric: ['Verifica a base.', 'Declara e usa a hipótese.', 'Demonstra o passo e o domínio.'],
      q: 'Prove por indução que 1+2+...+n=n(n+1)/2 para todo inteiro n≥1. Explicite base, hipótese e passo.',
      o: [],
      e: 'Base n=1: 1=1·2/2. Hipótese até k. Para k+1: k(k+1)/2+(k+1)=(k+1)(k+2)/2. A indução conclui para todo n≥1.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [],
      i: 43,
      j: 0,
      t: '43',
      kind: 'lab',
      rubric: [
        'Verificar a base n = 1',
        'Usar a hipótese apenas para n',
        'Demonstrar o passo n → n + 1',
        'Explicitar o domínio n ≥ 1',
      ],
      q: 'Separe base, hipótese de indução e passo. Não use a conclusão para justificar a própria hipótese. Para todo inteiro n ≥ 1, 1 + 3 + ... + (2n − 1) = n².',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Para todo inteiro n ≥ 1, 1 + 3 + ... + (2n − 1) = n².',
        cards: [
          'Base: para n = 1, 1 = 1².',
          'Hipótese: suponha que a soma dos n primeiros ímpares seja n².',
          'O próximo ímpar é 2(n + 1) − 1 = 2n + 1.',
          'Somar esse termo à hipótese dá n² + 2n + 1 = (n + 1)².',
          'Base e passo garantem a afirmação para todos os inteiros n ≥ 1.',
        ],
        rubric: [
          'Verificar a base n = 1',
          'Usar a hipótese apenas para n',
          'Demonstrar o passo n → n + 1',
          'Explicitar o domínio n ≥ 1',
        ],
        examples: [
          '1 primeiros ímpares somam 1; o próximo ímpar é 3.',
          '2 primeiros ímpares somam 4; o próximo ímpar é 5.',
          '3 primeiros ímpares somam 9; o próximo ímpar é 7.',
          '4 primeiros ímpares somam 16; o próximo ímpar é 9.',
          '5 primeiros ímpares somam 25; o próximo ímpar é 11.',
          '6 primeiros ímpares somam 36; o próximo ímpar é 13.',
          '7 primeiros ímpares somam 49; o próximo ímpar é 15.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 43,
      j: 0,
      t: '43',
      kind: 'lab',
      rubric: [
        'Verificar a base n = 1',
        'Usar a hipótese apenas para n',
        'Demonstrar o passo n → n + 1',
        'Explicitar o domínio n ≥ 1',
      ],
      q: 'Separe base, hipótese de indução e passo. Não use a conclusão para justificar a própria hipótese. Para todo inteiro n ≥ 1, 1 + 3 + ... + (2n − 1) = n².',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Para todo inteiro n ≥ 1, 1 + 3 + ... + (2n − 1) = n².',
        cards: [
          'Base: para n = 1, 1 = 1².',
          'Hipótese: suponha que a soma dos n primeiros ímpares seja n².',
          'O próximo ímpar é 2(n + 1) − 1 = 2n + 1.',
          'Somar esse termo à hipótese dá n² + 2n + 1 = (n + 1)².',
          'Base e passo garantem a afirmação para todos os inteiros n ≥ 1.',
        ],
        rubric: [
          'Verificar a base n = 1',
          'Usar a hipótese apenas para n',
          'Demonstrar o passo n → n + 1',
          'Explicitar o domínio n ≥ 1',
        ],
        examples: [
          '1 primeiros ímpares somam 1; o próximo ímpar é 3.',
          '2 primeiros ímpares somam 4; o próximo ímpar é 5.',
          '3 primeiros ímpares somam 9; o próximo ímpar é 7.',
          '4 primeiros ímpares somam 16; o próximo ímpar é 9.',
          '5 primeiros ímpares somam 25; o próximo ímpar é 11.',
          '6 primeiros ímpares somam 36; o próximo ímpar é 13.',
          '7 primeiros ímpares somam 49; o próximo ímpar é 15.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 46,
      j: 0,
      t: '46',
      kind: 'lab',
      rubric: [
        'Identificar base e hipótese',
        'Acrescentar o termo n + 1',
        'Fatorar sem supor o resultado desejado',
      ],
      q: 'Organize base, hipótese e passo para justificar a soma 1 + 2 + ... + n. Explique por que os dois requisitos são necessários. Para todo inteiro n ≥ 1, 1 + 2 + ... + n = n(n + 1)/2.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Para todo inteiro n ≥ 1, 1 + 2 + ... + n = n(n + 1)/2.',
        cards: [
          'Base: 1 = 1·2/2.',
          'Hipótese: S(n) = n(n + 1)/2.',
          'S(n + 1) = S(n) + (n + 1).',
          'Substituir a hipótese: S(n + 1) = (n + 1)(n + 2)/2.',
          'Pela base e pelo passo, a igualdade vale para todo n ≥ 1.',
        ],
        rubric: [
          'Identificar base e hipótese',
          'Acrescentar o termo n + 1',
          'Fatorar sem supor o resultado desejado',
        ],
        examples: [
          'S(1) = 1; S(2) = 3.',
          'S(2) = 3; S(3) = 6.',
          'S(3) = 6; S(4) = 10.',
          'S(4) = 10; S(5) = 15.',
          'S(5) = 15; S(6) = 21.',
          'S(6) = 21; S(7) = 28.',
          'S(7) = 28; S(8) = 36.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 46,
      j: 0,
      t: '46',
      kind: 'lab',
      rubric: [
        'Identificar base e hipótese',
        'Acrescentar o termo n + 1',
        'Fatorar sem supor o resultado desejado',
      ],
      q: 'Organize base, hipótese e passo para justificar a soma 1 + 2 + ... + n. Explique por que os dois requisitos são necessários. Para todo inteiro n ≥ 1, 1 + 2 + ... + n = n(n + 1)/2.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Para todo inteiro n ≥ 1, 1 + 2 + ... + n = n(n + 1)/2.',
        cards: [
          'Base: 1 = 1·2/2.',
          'Hipótese: S(n) = n(n + 1)/2.',
          'S(n + 1) = S(n) + (n + 1).',
          'Substituir a hipótese: S(n + 1) = (n + 1)(n + 2)/2.',
          'Pela base e pelo passo, a igualdade vale para todo n ≥ 1.',
        ],
        rubric: [
          'Identificar base e hipótese',
          'Acrescentar o termo n + 1',
          'Fatorar sem supor o resultado desejado',
        ],
        examples: [
          'S(1) = 1; S(2) = 3.',
          'S(2) = 3; S(3) = 6.',
          'S(3) = 6; S(4) = 10.',
          'S(4) = 10; S(5) = 15.',
          'S(5) = 15; S(6) = 21.',
          'S(6) = 21; S(7) = 28.',
          'S(7) = 28; S(8) = 36.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        "Retome a ideia da missão. Para somas, o passo é 'somar o próximo termo e reorganizar'.",
        'Confira cada etapa. 1 + 10 × 0,1 = 2; o lado esquerdo é 1,1¹⁰ ≈ 2,59.',
      ],
      i: 7,
      j: 4,
      t: '7',
      kind: 'numeric',
      q: 'A desigualdade de Bernoulli diz (1 + x)ⁿ ≥ 1 + nx para x ≥ −1. Para x = 0,1 e n = 10, quanto vale o lado direito?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        "Retome a ideia da missão. Para somas, o passo é 'somar o próximo termo e reorganizar'.",
        'Confira cada etapa. (k + 1) × k! > 2 × 2ᵏ = 2ᵏ⁺¹.',
      ],
      i: 7,
      j: 5,
      t: '7',
      kind: 'choice',
      q: 'Para provar n! > 2ⁿ para n ≥ 4, o passo indutivo escreve (k + 1)! = (k + 1) × k! e usa:',
      o: ['k! > 2ᵏ e k + 1 = 2', '(k + 1)! = 2 × k!', 'k! > 2ᵏ e k + 1 > 2'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        "Retome a ideia da missão. Para somas, o passo é 'somar o próximo termo e reorganizar'.",
        'Confira cada etapa. 3! = 6 < 8; 4! = 24 > 16.',
      ],
      i: 7,
      j: 6,
      t: '7',
      kind: 'numeric',
      q: 'Qual é o menor n para o qual n! > 2ⁿ?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        "Retome a ideia da missão. Para somas, o passo é 'somar o próximo termo e reorganizar'.",
        'Confira cada etapa. A hipótese dá o lado de k; para chegar ao lado de k + 1 costuma faltar uma desigualdade simples, como 2k ≥ k + 1 para k ≥ 1.',
      ],
      i: 7,
      j: 7,
      t: '7',
      kind: 'choice',
      q: 'Numa prova por indução de uma desigualdade, depois de usar a hipótese costuma faltar:',
      o: [
        'Nada, pois a hipótese sozinha já fecha a prova',
        'Uma desigualdade simples válida a partir da base',
        'Outra indução completa dentro do passo',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 47,
      j: 0,
      t: '47',
      kind: 'lab',
      rubric: [
        'Conferir a base',
        'Separar hipótese e conclusão',
        'Somar o quadrado do sucessor',
        'Justificar a fatoração',
      ],
      q: 'Justifique a fórmula da soma dos quadrados. Organize base, hipótese e passo; no passo, acrescente exatamente (n + 1)². Para todo inteiro n ≥ 1, 1² + 2² + ... + n² = n(n + 1)(2n + 1)/6.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Para todo inteiro n ≥ 1, 1² + 2² + ... + n² = n(n + 1)(2n + 1)/6.',
        cards: [
          'Base n = 1: 1² = 1·2·3/6.',
          'Hipótese: S(n) = n(n + 1)(2n + 1)/6.',
          'O próximo termo é (n + 1)²: S(n + 1) = S(n) + (n + 1)².',
          'Substitua a hipótese e fatore: (n + 1)[n(2n + 1) + 6(n + 1)]/6.',
          'O colchete é (n + 2)(2n + 3), obtendo a fórmula para n + 1.',
          'Base e passo cobrem todos os inteiros n ≥ 1.',
        ],
        rubric: [
          'Conferir a base',
          'Separar hipótese e conclusão',
          'Somar o quadrado do sucessor',
          'Justificar a fatoração',
        ],
        examples: [
          'Os quadrados de 1 a 1 somam 1. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 2 somam 5. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 3 somam 14. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 4 somam 30. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 5 somam 55. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 6 somam 91. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 7 somam 140. A fórmula precisa ser justificada para todo n, além desses exemplos.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 47,
      j: 0,
      t: '47',
      kind: 'lab',
      rubric: [
        'Conferir a base',
        'Separar hipótese e conclusão',
        'Somar o quadrado do sucessor',
        'Justificar a fatoração',
      ],
      q: 'Justifique a fórmula da soma dos quadrados. Organize base, hipótese e passo; no passo, acrescente exatamente (n + 1)². Para todo inteiro n ≥ 1, 1² + 2² + ... + n² = n(n + 1)(2n + 1)/6.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Para todo inteiro n ≥ 1, 1² + 2² + ... + n² = n(n + 1)(2n + 1)/6.',
        cards: [
          'Base n = 1: 1² = 1·2·3/6.',
          'Hipótese: S(n) = n(n + 1)(2n + 1)/6.',
          'O próximo termo é (n + 1)²: S(n + 1) = S(n) + (n + 1)².',
          'Substitua a hipótese e fatore: (n + 1)[n(2n + 1) + 6(n + 1)]/6.',
          'O colchete é (n + 2)(2n + 3), obtendo a fórmula para n + 1.',
          'Base e passo cobrem todos os inteiros n ≥ 1.',
        ],
        rubric: [
          'Conferir a base',
          'Separar hipótese e conclusão',
          'Somar o quadrado do sucessor',
          'Justificar a fatoração',
        ],
        examples: [
          'Os quadrados de 1 a 1 somam 1. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 2 somam 5. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 3 somam 14. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 4 somam 30. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 5 somam 55. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 6 somam 91. A fórmula precisa ser justificada para todo n, além desses exemplos.',
          'Os quadrados de 1 a 7 somam 140. A fórmula precisa ser justificada para todo n, além desses exemplos.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 48,
      j: 0,
      t: '48',
      kind: 'lab',
      rubric: [
        'Verificar a base n = 1',
        'Usar a hipótese apenas para n',
        'Demonstrar o passo n → n + 1',
        'Explicitar o domínio n ≥ 1',
      ],
      q: 'Complete a prova por indução da afirmação indicada. O passo precisa partir da hipótese para n e obter o caso n + 1; justifique também qualquer desigualdade usada. Para todo inteiro n ≥ 1, 1 + 3 + ... + (2n − 1) = n².',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Para todo inteiro n ≥ 1, 1 + 3 + ... + (2n − 1) = n².',
        cards: [
          'Base: para n = 1, 1 = 1².',
          'Hipótese: suponha que a soma dos n primeiros ímpares seja n².',
          'O próximo ímpar é 2(n + 1) − 1 = 2n + 1.',
          'Somar esse termo à hipótese dá n² + 2n + 1 = (n + 1)².',
          'Base e passo garantem a afirmação para todos os inteiros n ≥ 1.',
        ],
        rubric: [
          'Verificar a base n = 1',
          'Usar a hipótese apenas para n',
          'Demonstrar o passo n → n + 1',
          'Explicitar o domínio n ≥ 1',
        ],
        examples: [
          '1 primeiros ímpares somam 1; o próximo ímpar é 3.',
          '2 primeiros ímpares somam 4; o próximo ímpar é 5.',
          '3 primeiros ímpares somam 9; o próximo ímpar é 7.',
          '4 primeiros ímpares somam 16; o próximo ímpar é 9.',
          '5 primeiros ímpares somam 25; o próximo ímpar é 11.',
          '6 primeiros ímpares somam 36; o próximo ímpar é 13.',
          '7 primeiros ímpares somam 49; o próximo ímpar é 15.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 48,
      j: 0,
      t: '48',
      kind: 'lab',
      rubric: [
        'Verificar a base n = 1',
        'Usar a hipótese apenas para n',
        'Demonstrar o passo n → n + 1',
        'Explicitar o domínio n ≥ 1',
      ],
      q: 'Complete a prova por indução da afirmação indicada. O passo precisa partir da hipótese para n e obter o caso n + 1; justifique também qualquer desigualdade usada. Para todo inteiro n ≥ 1, 2ⁿ ≥ n + 1.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Para todo inteiro n ≥ 1, 2ⁿ ≥ n + 1.',
        cards: [
          'Base n = 1: 2¹ = 2 ≥ 1 + 1.',
          'Hipótese: suponha 2ⁿ ≥ n + 1 para um inteiro n ≥ 1.',
          'Multiplicar por 2, que é positivo, preserva a desigualdade: 2ⁿ⁺¹ ≥ 2n + 2.',
          'Como n ≥ 1, também n ≥ 0; logo 2n + 2 ≥ n + 2.',
          'Assim 2ⁿ⁺¹ ≥ (n + 1) + 1. Base e passo demonstram a afirmação para todo n ≥ 1.',
        ],
        rubric: [
          'Verificar a base',
          'Usar a hipótese somente para n',
          'Justificar o sinal do multiplicador',
          'Comparar 2n + 2 com n + 2 usando o domínio',
          'Concluir o caso n + 1',
        ],
        examples: [
          '2 elevado a 1 é 2; 1 + 1 = 2. Um exemplo não substitui o passo geral.',
          '2 elevado a 2 é 4; 2 + 1 = 3. Um exemplo não substitui o passo geral.',
          '2 elevado a 3 é 8; 3 + 1 = 4. Um exemplo não substitui o passo geral.',
          '2 elevado a 4 é 16; 4 + 1 = 5. Um exemplo não substitui o passo geral.',
          '2 elevado a 5 é 32; 5 + 1 = 6. Um exemplo não substitui o passo geral.',
          '2 elevado a 6 é 64; 6 + 1 = 7. Um exemplo não substitui o passo geral.',
          '2 elevado a 7 é 128; 7 + 1 = 8. Um exemplo não substitui o passo geral.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Indução também prova propriedades de objetos construídos passo a passo: torres de Hanói, coberturas de tabuleiro, grafos e jogos.',
        'Confira cada etapa. Um número composto n = ab usa a hipótese para a e b, ambos menores que n.',
      ],
      i: 8,
      j: 7,
      t: '8',
      kind: 'choice',
      q: 'A indução forte (usar todos os casos anteriores, não só o k) é o caminho natural para provar:',
      o: [
        'Que 1 + 2 + ... + n = n(n + 1)/2',
        'Que todo inteiro maior que 1 é produto de primos',
        'Que 2ⁿ > n',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'O que precisa vir primeiro, antes de fazer qualquer conta?',
        'A conferência termina olhando a resposta de novo.',
        'A ordem completa é: retomar a pergunta e a unidade esperada, depois refazer a relação usada na solução, depois recalcular e testar um caso simples, depois comparar com a primeira resposta e corrigir a etapa que diverge.',
      ],
      i: 8,
      j: 8,
      t: '8',
      kind: 'ordering',
      q: 'Depois de resolver uma atividade da missão “Processos que se repetem”, coloque em ordem os passos para conferir a resposta.',
      o: [],
      hint: 'O que precisa vir primeiro, antes de fazer qualquer conta?',
      order: [
        { label: 'Recalcular e testar um caso simples' },
        { label: 'Comparar com a primeira resposta e corrigir a etapa que diverge' },
        { label: 'Retomar a pergunta e a unidade esperada' },
        { label: 'Refazer a relação usada na solução' },
      ],
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 8,
      j: 9,
      t: '8',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a estrutura de base e passo da indução.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique com a imagem dos dominós por que base e passo juntos provam P(n) para todo n.',
      o: [],
      e: 'Imagine uma fila infinita de dominós, um para cada n. O caso base derruba o primeiro. O passo indutivo garante que, sempre que um dominó cai, ele derruba o seguinte. Então o primeiro derruba o segundo, que derruba o terceiro, e assim por diante: nenhum fica em pé. Sem a base, nenhum cai; sem o passo, a queda para.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Generalizar é poderoso e perigoso.',
        'Confira cada etapa. A indução é uma prova completa.',
      ],
      i: 9,
      j: 7,
      t: '9',
      kind: 'choice',
      q: 'Depois de provar P(n) por indução, o que se pode afirmar?',
      o: [
        'P(n) vale para todo n a partir da base, sem exceção',
        'P(n) vale para n até onde testamos',
        'P(n) provavelmente vale',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Indução também prova propriedades de objetos construídos passo a passo: torres de Hanói, coberturas de tabuleiro, grafos e jogos.',
        'Confira cada etapa. 2⁶ − 1 = 63.',
      ],
      i: 8,
      j: 0,
      t: '8',
      kind: 'numeric',
      q: 'Na torre de Hanói com n discos, o número mínimo de movimentos é 2ⁿ − 1. Quantos movimentos para 6 discos?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Indução também prova propriedades de objetos construídos passo a passo: torres de Hanói, coberturas de tabuleiro, grafos e jogos.',
        'Confira cada etapa. Para mover o maior disco, a torre de n − 1 discos sai de cima dele (Hₙ₋₁ movimentos), o maior se move (1) e a torre volta para cima dele (Hₙ₋₁): 2Hₙ₋₁ + 1.',
      ],
      i: 8,
      j: 1,
      t: '8',
      kind: 'choice',
      q: 'A recorrência da torre de Hanói é Hₙ = 2Hₙ₋₁ + 1 porque:',
      o: [
        'Cada disco se move duas vezes, mais um movimento extra',
        'A torre de n − 1 muda de lugar duas vezes; o maior, uma',
        'O maior disco se move n vezes e os demais, uma vez',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 30,
      j: 0,
      t: '30',
      kind: 'lab',
      q: 'Mova a torre da haste 1 para a 3: um disco por vez e nunca um maior sobre um menor. Qual é o número mínimo de movimentos? Antes de mover o maior, é preciso liberar os menores; depois, reconstruí-los sobre ele.',
      o: [],
      hint: 'Decimais e frações são aceitos. A unidade já está no enunciado.',
      lab: { kind: 'hanoi', disks: 3, moves: [] },
      label: 'Sua resposta',
    },
    {
      hints: [],
      i: 30,
      j: 0,
      t: '30',
      kind: 'lab',
      q: 'Mova a torre da haste 1 para a 3: um disco por vez e nunca um maior sobre um menor. Qual é o número mínimo de movimentos? Antes de mover o maior, é preciso liberar os menores; depois, reconstruí-los sobre ele.',
      o: [],
      hint: 'Decimais e frações são aceitos. A unidade já está no enunciado.',
      lab: { kind: 'hanoi', disks: 4, moves: [] },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Indução também prova propriedades de objetos construídos passo a passo: torres de Hanói, coberturas de tabuleiro, grafos e jogos.',
        'Confira cada etapa. (64 − 1) ÷ 3 = 21.',
      ],
      i: 8,
      j: 2,
      t: '8',
      kind: 'numeric',
      q: 'Um tabuleiro 2ⁿ × 2ⁿ com uma casa removida pode ser coberto com peças em L de 3 casas. Para n = 3, quantas peças são usadas?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Indução também prova propriedades de objetos construídos passo a passo: torres de Hanói, coberturas de tabuleiro, grafos e jogos.',
        'Confira cada etapa. O L no centro cobre uma casa de cada um dos 3 quadrantes sem a casa removida. Assim, cada quadrante fica com exatamente uma casa faltando e a hipótese vale para os quatro.',
      ],
      i: 8,
      j: 3,
      t: '8',
      kind: 'choice',
      q: 'Na prova de que um tabuleiro 2ⁿ × 2ⁿ menos uma casa é coberto por L-triminós, o passo indutivo:',
      o: [
        'Divide em 4 quadrantes e aplica a hipótese direto a cada um',
        'Divide em 4 quadrantes, põe um L no centro e aplica a hipótese',
        'Usa que 4ⁿ − 1 é múltiplo de 3 para contar as peças',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'Escolha um tabuleiro de lado 2, 4 ou 8 e remova uma casa. Construa a cobertura com peças L: a primeira peça deixa um buraco em cada um dos quatro quadrantes. Repita a ideia nos quadrantes. Complete a montagem e diga quantas peças foram usadas. Os exemplos apoiam a conjectura; a prova por indução exige justificar o passo para qualquer tamanho 2^n.',
      o: [],
      lab: {
        cells: [
          true,
          true,
          true,
          false,
          false,
          false,
          true,
          true,
          true,
          false,
          false,
          false,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ],
        side: 1,
        shape: 'triangulo',
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 2, y: 4 },
        ],
        pieceRow: 0,
        pieceColumn: 1,
        pieceTurn: 0,
        tilingPower: 2,
        missingRow: 0,
        missingColumn: 0,
        tilingStep: 0,
      },
      label: 'Quantidade de peças L na cobertura',
    },
    {
      hints: [],
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'Escolha um tabuleiro de lado 2, 4 ou 8 e remova uma casa. Construa a cobertura com peças L: a primeira peça deixa um buraco em cada um dos quatro quadrantes. Repita a ideia nos quadrantes. Complete a montagem e diga quantas peças foram usadas. Os exemplos apoiam a conjectura; a prova por indução exige justificar o passo para qualquer tamanho 2^n.',
      o: [],
      lab: {
        cells: [
          true,
          true,
          true,
          true,
          false,
          false,
          true,
          true,
          true,
          true,
          false,
          false,
          true,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ],
        side: 2,
        shape: 'pentagono',
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 2, y: 5 },
        ],
        pieceRow: 1,
        pieceColumn: 1,
        pieceTurn: 1,
        tilingPower: 3,
        missingRow: 1,
        missingColumn: 1,
        tilingStep: 0,
      },
      label: 'Quantidade de peças L na cobertura',
      transfer: true,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Indução também prova propriedades de objetos construídos passo a passo: torres de Hanói, coberturas de tabuleiro, grafos e jogos.',
        'Confira cada etapa. 1 + 21 = 22.',
      ],
      i: 8,
      j: 4,
      t: '8',
      kind: 'numeric',
      q: 'n retas em posição geral (nenhuma paralela, três nunca concorrentes) dividem o plano em 1 + n(n + 1)/2 regiões. Quantas regiões com 6 retas?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Indução também prova propriedades de objetos construídos passo a passo: torres de Hanói, coberturas de tabuleiro, grafos e jogos.',
        'Confira cada etapa. A reta nova cruza as k − 1 anteriores em k − 1 pontos, que a dividem em k pedaços. Cada pedaço atravessa uma região e a corta em duas: k regiões novas.',
      ],
      i: 8,
      j: 5,
      t: '8',
      kind: 'choice',
      q: 'Por que a k-ésima reta nova acrescenta exatamente k regiões?',
      o: [
        'Ela divide ao meio cada uma das regiões que já existiam',
        'Ela fica cortada em k pedaços, e cada pedaço divide uma região',
        'Cada cruzamento com uma reta anterior cria uma região nova',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Indução também prova propriedades de objetos construídos passo a passo: torres de Hanói, coberturas de tabuleiro, grafos e jogos.',
        'Confira cada etapa. O time novo joga contra os 7 existentes; 28 − 21 = 7.',
      ],
      i: 8,
      j: 6,
      t: '8',
      kind: 'numeric',
      q: 'Num torneio em que cada par de n times joga uma vez, o número de jogos é n(n − 1)/2. Passando de 7 para 8 times, quantos jogos a mais?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Generalizar é poderoso e perigoso.',
        'Confira cada etapa. A fórmula é C(n, 4) + C(n, 2) + 1 = 15 + 15 + 1 = 31.',
      ],
      i: 9,
      j: 0,
      t: '9',
      kind: 'choice',
      q: 'Ligando n pontos num círculo com todas as cordas, o número máximo de regiões (sem três cordas passando pelo mesmo ponto interior) é 1, 2, 4, 8, 16 para n = 1 a 5. Para n = 6 é:',
      o: ['64', '31', '32'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Ler uma solução é conferir cada passo: de onde veio, o que usa, se cobre tudo.',
        'Confira cada etapa. n = 40 dá 41², que não é primo.',
      ],
      i: 2,
      j: 1,
      t: '2',
      kind: 'choice',
      q: "Uma solução afirma: 'testei n = 1 até 6 e n² + n + 41 deu primo; logo é primo para todo n'. O erro é:",
      o: [
        'Algum dos testes de n = 1 a 6 está errado',
        'Concluir uma afirmação geral a partir de exemplos',
        'Deveria ter testado até n = 10 para concluir',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Generalizar é poderoso e perigoso.',
        'Confira cada etapa. 40² + 40 + 41 = 41 × 41.',
      ],
      i: 9,
      j: 1,
      t: '9',
      kind: 'numeric',
      q: 'A expressão n² + n + 41 parece ser sempre prima: vale para n = 0, 1, 2, ... Qual é o menor n positivo para o qual ela é composta?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Generalizar é poderoso e perigoso.',
        'Confira cada etapa. Exaustão só vale para conjuntos finitos.',
      ],
      i: 9,
      j: 2,
      t: '9',
      kind: 'choice',
      q: "A frase 'a fórmula vale para n de 1 a 1.000, logo vale sempre' é:",
      o: ['Uma prova por exaustão', 'Uma prova por indução', 'Uma conjectura forte, não uma prova'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Generalizar é poderoso e perigoso.',
        'Confira cada etapa. n = 0, 1, 2, 3, 4: cinco casos.',
      ],
      i: 9,
      j: 6,
      t: '9',
      kind: 'numeric',
      q: 'Fermat conjecturou que 2 elevado a 2ⁿ, mais 1, é sempre primo; vale para n = 0 a 4. Para n = 5 o número é 4.294.967.297 = 641 × 6.700.417. Quantos casos verdadeiros seguidos precederam o primeiro contraexemplo?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Generalizar é poderoso e perigoso.',
        'Confira cada etapa. Com o passo de 3, cada valor n ≥ 11 vem de n − 3; os três primeiros valores precisam ser verificados diretamente.',
      ],
      i: 9,
      j: 3,
      t: '9',
      kind: 'choice',
      q: 'Para provar que toda quantia de 8 ou mais reais pode ser paga com notas de 3 e 5, usando o passo de n − 3 para n (acrescentando uma nota de 3), quais casos base são necessários?',
      o: ['Só 8 = 3 + 5', '8 = 3 + 5 e 9 = 3 + 3 + 3', '8 = 3 + 5, 9 = 3 + 3 + 3 e 10 = 5 + 5'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Generalizar é poderoso e perigoso.',
        'Confira cada etapa. 1, 2, 4, 7 não podem; a partir de 8 todos podem.',
      ],
      i: 9,
      j: 4,
      t: '9',
      kind: 'numeric',
      q: 'Qual é o maior valor inteiro que NÃO pode ser pago com notas de 3 e 5?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Generalizar é poderoso e perigoso.',
        'Confira cada etapa. A indução pede uma afirmação sobre inteiros sucessivos, em que cada caso se apoia no anterior. Uma propriedade de todos os triângulos, por exemplo, não vem indexada por n.',
      ],
      i: 9,
      j: 5,
      t: '9',
      kind: 'choice',
      q: 'Quando a indução NÃO é o método natural?',
      o: [
        "Quando a afirmação não tem estrutura de 'próximo passo'",
        'Quando os valores de n envolvidos são muito grandes',
        'Quando a afirmação é uma desigualdade, não uma igualdade',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'O que precisa vir primeiro, antes de fazer qualquer conta?',
        'A escolha vem só depois de comparar.',
        'A ordem completa é: descrever duas estratégias possíveis, depois executar as duas com os mesmos dados, depois comparar etapas e resultados, depois escolher uma conclusão e justificar a escolha.',
      ],
      i: 9,
      j: 8,
      t: '9',
      kind: 'ordering',
      q: 'Na missão “Generalizar com cuidado”, coloque em ordem os passos para resolver uma atividade por dois caminhos e comparar.',
      o: [],
      hint: 'O que precisa vir primeiro, antes de fazer qualquer conta?',
      order: [
        { label: 'Escolher uma conclusão e justificar a escolha' },
        { label: 'Descrever duas estratégias possíveis' },
        { label: 'Executar as duas com os mesmos dados' },
        { label: 'Comparar etapas e resultados' },
      ],
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 9,
      j: 9,
      t: '9',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a estrutura de base e passo da indução.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: "Explique por que 'vale para n de 1 a 5' não prova uma fórmula, usando o exemplo das regiões do círculo.",
      o: [],
      e: 'Ligando n pontos de um círculo, o número máximo de regiões é 1, 2, 4, 8, 16 para n de 1 a 5, o que sugere 2ⁿ⁻¹. Mas para n = 6 o máximo é 31 regiões, não 32. Cinco casos formavam um padrão convincente e falso. Só uma prova, ou uma fórmula deduzida da estrutura, decide o caso geral.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Prova por casos: divide-se o universo em casos que cobrem tudo e prova-se cada um.',
        'Confira cada etapa. N deixa resto 1 por cada pᵢ, então nenhum deles divide N; um fator primo de N fica fora da lista.',
      ],
      i: 0,
      j: 3,
      t: '0',
      kind: 'choice',
      q: 'Para provar que existem infinitos primos, supõe-se que são finitos, p₁, ..., pₙ, e considera-se N = p₁·p₂·...·pₙ + 1. A contradição vem de:',
      o: [
        'Nenhum pᵢ divide N, logo há um primo fora da lista',
        'N é par, pois o produto contém o fator 2',
        'N é sempre primo e maior que todos os pᵢ',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Defina o que distingue dois resultados e organize os casos sem repetição.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 124,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 5 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 20. Sem ordem: 10. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      limit: 4000,
    },
    {
      hints: [
        'Defina o que distingue dois resultados e organize os casos sem repetição.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 125,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 6 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 30. Sem ordem: 15. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      limit: 4000,
    },
    {
      hints: [
        'Defina o que distingue dois resultados e organize os casos sem repetição.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 126,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 7 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 42. Sem ordem: 21. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      limit: 4000,
    },
    {
      hints: [
        'Defina o que distingue dois resultados e organize os casos sem repetição.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 127,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 8 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 56. Sem ordem: 28. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Quando há objetos iguais, permutações que só trocam iguais entre si não são novas: divide-se pelo fatorial de cada repetição.',
        'Confira cada etapa. 4! ÷ (2! × 2!) = 6: 1122, 1212, 1221, 2112, 2121, 2211.',
      ],
      i: 3,
      j: 5,
      t: '3',
      kind: 'choice',
      q: 'Quantos números de 4 algarismos podem ser formados usando os algarismos 1, 1, 2, 2?',
      o: ['4', '24', '6'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Quando há objetos iguais, permutações que só trocam iguais entre si não são novas: divide-se pelo fatorial de cada repetição.',
        'Confira cada etapa. 6! ÷ (3! × 2!) = 720 ÷ 12 = 60.',
      ],
      i: 3,
      j: 0,
      t: '3',
      kind: 'numeric',
      q: 'Quantos anagramas tem a palavra BANANA?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Quando há objetos iguais, permutações que só trocam iguais entre si não são novas: divide-se pelo fatorial de cada repetição.',
        'Confira cada etapa. Fixando R, sobram A, A, A, R: 4! ÷ 3! = 4.',
      ],
      i: 3,
      j: 2,
      t: '3',
      kind: 'numeric',
      q: 'Quantos anagramas da palavra ARARA começam com R?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Quando há objetos iguais, permutações que só trocam iguais entre si não são novas: divide-se pelo fatorial de cada repetição.',
        'Confira cada etapa. Escolher as 2 posições do A: C(5, 2) = 10.',
      ],
      i: 3,
      j: 4,
      t: '3',
      kind: 'numeric',
      q: 'Quantas sequências de 5 letras usando só A e B têm exatamente 2 letras A?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Quando há objetos iguais, permutações que só trocam iguais entre si não são novas: divide-se pelo fatorial de cada repetição.',
        'Confira cada etapa. (6 − 1)! = 120.',
      ],
      i: 3,
      j: 6,
      t: '3',
      kind: 'numeric',
      q: 'De quantas maneiras 6 pessoas podem sentar em torno de uma mesa redonda, considerando iguais as disposições que só giram?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'O que precisa vir primeiro, antes de fazer qualquer conta?',
        'A conferência termina olhando a resposta de novo.',
        'A ordem completa é: retomar a pergunta e a unidade esperada, depois refazer a relação usada na solução, depois recalcular e testar um caso simples, depois comparar com a primeira resposta e corrigir a etapa que diverge.',
      ],
      i: 3,
      j: 8,
      t: '3',
      kind: 'ordering',
      q: 'Depois de resolver uma atividade da missão “Repetições e arrumações”, coloque em ordem os passos para conferir a resposta.',
      o: [],
      hint: 'O que precisa vir primeiro, antes de fazer qualquer conta?',
      order: [
        { label: 'Recalcular e testar um caso simples' },
        { label: 'Comparar com a primeira resposta e corrigir a etapa que diverge' },
        { label: 'Retomar a pergunta e a unidade esperada' },
        { label: 'Refazer a relação usada na solução' },
      ],
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 3,
      j: 9,
      t: '3',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: reconhecer o que foi contado mais de uma vez.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: "Explique por que contar 'pelo menos um 7' entre 000 e 999 por 1.000 − 9³ é correto e por que 3 × 100 não é.",
      o: [],
      e: 'O total é 1.000 senhas. As que não têm nenhum 7 usam 9 algarismos em cada posição: 9 × 9 × 9 = 729. O resto, 271, tem pelo menos um 7. Já 3 × 100 conta as senhas com 7 na primeira posição, com 7 na segunda e com 7 na terceira, mas uma senha como 777 é contada três vezes.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [],
      i: 10,
      j: 0,
      t: '10',
      kind: 'justification',
      rubric: [
        'Total correto com o princípio multiplicativo (0–2)',
        'Contagem com restrição correta e método nomeado (0–3)',
        'Conferência com caso pequeno listado (0–3)',
        'Explicação clara de por que os métodos coincidem (0–2)',
      ],
      q: 'Escolha uma situação da sua rotina com escolhas em sequência (um cardápio, uma senha, a ordem de tarefas) e conte de quantas maneiras ela pode acontecer. Depois acrescente uma restrição realista e conte de novo, explicando o método.\n\nDescreva a situação e conte o total pelo princípio multiplicativo.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 10,
      j: 1,
      t: '10',
      kind: 'justification',
      rubric: [
        'Total correto com o princípio multiplicativo (0–2)',
        'Contagem com restrição correta e método nomeado (0–3)',
        'Conferência com caso pequeno listado (0–3)',
        'Explicação clara de por que os métodos coincidem (0–2)',
      ],
      q: 'Escolha uma situação da sua rotina com escolhas em sequência (um cardápio, uma senha, a ordem de tarefas) e conte de quantas maneiras ela pode acontecer. Depois acrescente uma restrição realista e conte de novo, explicando o método.\n\nAcrescente uma restrição (algo obrigatório ou proibido) e conte por casos ou pelo complementar.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 10,
      j: 2,
      t: '10',
      kind: 'justification',
      rubric: [
        'Total correto com o princípio multiplicativo (0–2)',
        'Contagem com restrição correta e método nomeado (0–3)',
        'Conferência com caso pequeno listado (0–3)',
        'Explicação clara de por que os métodos coincidem (0–2)',
      ],
      q: 'Escolha uma situação da sua rotina com escolhas em sequência (um cardápio, uma senha, a ordem de tarefas) e conte de quantas maneiras ela pode acontecer. Depois acrescente uma restrição realista e conte de novo, explicando o método.\n\nConfira com um caso pequeno listado à mão e explique a diferença entre os dois métodos.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [
        'Marque partida, destino e movimentos permitidos antes de contar.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 128,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (2,2), só para a direita ou para cima. Quantos caminhos passam por (1,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 4: C(2,1) até o ponto e duas ordens depois. Totais C(4,2)=6. Evitam 2.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      limit: 4000,
    },
    {
      hints: [
        'Marque partida, destino e movimentos permitidos antes de contar.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 129,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (3,2), só para a direita ou para cima. Quantos caminhos passam por (2,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 6: C(3,1) até o ponto e duas ordens depois. Totais C(5,2)=10. Evitam 4.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      limit: 4000,
    },
    {
      hints: [
        'Marque partida, destino e movimentos permitidos antes de contar.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 130,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (4,2), só para a direita ou para cima. Quantos caminhos passam por (3,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 8: C(4,1) até o ponto e duas ordens depois. Totais C(6,2)=15. Evitam 7.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Quando há objetos iguais, permutações que só trocam iguais entre si não são novas: divide-se pelo fatorial de cada repetição.',
        'Confira cada etapa. 7 passos, 3 para cima: C(7, 3) = 35.',
      ],
      i: 3,
      j: 1,
      t: '3',
      kind: 'choice',
      q: 'Numa malha, quantos caminhos mais curtos há de um canto ao canto oposto de um retângulo de 3 por 4 casas, andando pelas linhas da malha só para a direita e para cima?',
      o: ['7', '12', '35'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Quando há objetos iguais, permutações que só trocam iguais entre si não são novas: divide-se pelo fatorial de cada repetição.',
        'Confira cada etapa. Barras e bolas: C(7 + 2, 2) = C(9, 2) = 36.',
      ],
      i: 3,
      j: 3,
      t: '3',
      kind: 'choice',
      q: 'De quantas maneiras podemos distribuir 7 balas iguais entre 3 crianças, podendo alguma ficar sem?',
      o: ['2.187', '15', '36'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Quando há objetos iguais, permutações que só trocam iguais entre si não são novas: divide-se pelo fatorial de cada repetição.',
        'Confira cada etapa. C(5 + 2, 2) = C(7, 2) = 21.',
      ],
      i: 3,
      j: 7,
      t: '3',
      kind: 'choice',
      q: 'Quantas soluções inteiras não negativas tem x + y + z = 5?',
      o: ['21', '15', '125'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 100,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'justification',
      rubric: [
        'Identifica o que 3⁴ distingue.',
        'Evita sobrecontagem.',
        'Apresenta correspondência ou lista completa válida.',
      ],
      q: 'Explique por que distribuir quatro peças idênticas em três caixas identificadas não equivale a escolher quatro vezes uma caixa e obter 3⁴ resultados.',
      o: [],
      e: 'A sequência de escolhas distingue peças ou ordens que a distribuição final esquece. As distribuições correspondem a quatro estrelas e duas barras, C(6,2)=15; 3⁴ conta atribuições de quatro peças identificadas.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [],
      i: 38,
      j: 0,
      t: '38',
      kind: 'lab',
      q: 'Distribua fichas iguais em caixas identificadas. Uma distribuição é a quantidade em cada caixa; a ordem de colocar as fichas não cria outra distribuição.',
      o: [],
      lab: { kind: 'distribution', balls: 4, boxes: 3, minimum: 0, selected: [] },
      label: 'Quantidade de casos ou fichas',
    },
    {
      hints: [],
      i: 38,
      j: 0,
      t: '38',
      kind: 'lab',
      q: 'Distribua fichas iguais em caixas identificadas. Uma distribuição é a quantidade em cada caixa; a ordem de colocar as fichas não cria outra distribuição.',
      o: [],
      lab: { kind: 'distribution', balls: 5, boxes: 3, minimum: 0, selected: [] },
      label: 'Quantidade de casos ou fichas',
      transfer: true,
    },
    {
      hints: [
        'Confira ordem, repetição e restrições antes de escolher uma contagem.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 82,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Conta grupos sem ordem.',
        'Identifica exatamente os proibidos.',
        'Justifica ausência de dupla contagem.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 7 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(7,3)=35. Proibidos: as duas fixas e uma entre 5, total 5. Permitidos=30.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      limit: 4000,
    },
    {
      hints: [
        'Confira ordem, repetição e restrições antes de escolher uma contagem.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 83,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Conta grupos sem ordem.',
        'Identifica exatamente os proibidos.',
        'Justifica ausência de dupla contagem.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 8 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(8,3)=56. Proibidos: as duas fixas e uma entre 6, total 6. Permitidos=50.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      limit: 4000,
    },
    {
      hints: [
        'Confira ordem, repetição e restrições antes de escolher uma contagem.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 84,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Conta grupos sem ordem.',
        'Identifica exatamente os proibidos.',
        'Justifica ausência de dupla contagem.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 9 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(9,3)=84. Proibidos: as duas fixas e uma entre 7, total 7. Permitidos=77.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      limit: 4000,
    },
    {
      hints: [
        'Confira ordem, repetição e restrições antes de escolher uma contagem.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 85,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Conta grupos sem ordem.',
        'Identifica exatamente os proibidos.',
        'Justifica ausência de dupla contagem.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 10 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(10,3)=120. Proibidos: as duas fixas e uma entre 8, total 8. Permitidos=112.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Se há mais objetos que gavetas, alguma gaveta recebe dois.',
        'Confira cada etapa. 12 gavetas (meses); 13 pessoas garantem repetição.',
      ],
      i: 1,
      j: 0,
      t: '1',
      kind: 'numeric',
      q: 'Quantas pessoas são necessárias, no mínimo, para garantir que duas façam aniversário no mesmo mês?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Se há mais objetos que gavetas, alguma gaveta recebe dois.',
        'Confira cada etapa. 3 cores: com 4 meias, duas têm a mesma cor.',
      ],
      i: 1,
      j: 1,
      t: '1',
      kind: 'choice',
      q: 'Numa gaveta há meias pretas, brancas e cinzas misturadas. Quantas é preciso tirar no escuro, no mínimo, para garantir um par da mesma cor?',
      o: ['6', '4', '3'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Se há mais objetos que gavetas, alguma gaveta recebe dois.',
        'Confira cada etapa. Há 50 pares {1, 100}, {2, 99}, ...; com 51 números, algum par vem completo.',
      ],
      i: 1,
      j: 2,
      t: '1',
      kind: 'numeric',
      q: 'Escolhem-se 51 números distintos de 1 a 100. Quantas duplas de números escolhidos com soma 101 estão garantidas, no mínimo?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Se há mais objetos que gavetas, alguma gaveta recebe dois.',
        'Confira cada etapa. Os valores vão de 0 a 9, mas 0 e 9 não aparecem juntos: quem tem 9 amigos é amigo de todos. São no máximo 9 valores para 10 pessoas, então duas repetem.',
      ],
      i: 1,
      j: 6,
      t: '1',
      kind: 'numeric',
      q: 'Num grupo de 10 pessoas, em que a amizade é sempre recíproca, quantos valores diferentes o número de amigos de cada pessoa pode assumir ao mesmo tempo, no máximo?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 37,
      j: 0,
      t: '37',
      kind: 'lab',
      q: 'Construa o pior caso. Qual ocupação mínima é garantida para a caixa mais cheia? Justifique por que menos não comportaria todas as fichas.',
      o: [],
      lab: { kind: 'drawers', boxes: 3, positions: [0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantidade de casos ou fichas',
    },
    {
      hints: [],
      i: 37,
      j: 0,
      t: '37',
      kind: 'lab',
      q: 'Construa o pior caso. Qual ocupação mínima é garantida para a caixa mais cheia? Justifique por que menos não comportaria todas as fichas.',
      o: [],
      lab: { kind: 'drawers', boxes: 4, positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantidade de casos ou fichas',
      transfer: true,
    },
    {
      hints: [],
      i: 36,
      j: 0,
      t: '36',
      kind: 'lab',
      q: 'Quantas fichas garantem que alguma caixa tenha pelo menos a cota indicada? Construa primeiro o maior total que ainda evita a cota em todas as caixas.',
      o: [],
      lab: { kind: 'quota', boxes: 3, quota: 3, extra: false },
      label: 'Quantidade',
    },
    {
      hints: [],
      i: 36,
      j: 0,
      t: '36',
      kind: 'lab',
      q: 'Quantas fichas garantem que alguma caixa tenha pelo menos a cota indicada? Construa primeiro o maior total que ainda evita a cota em todas as caixas.',
      o: [],
      lab: { kind: 'quota', boxes: 4, quota: 4, extra: false },
      label: 'Quantidade',
      transfer: true,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 56,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 3 numa das 3 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '7. Sem 3, cada caixa comporta no máximo 2, total 6. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 57,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 4 numa das 4 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '13. Sem 4, cada caixa comporta no máximo 3, total 12. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 58,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 5 numa das 5 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '21. Sem 5, cada caixa comporta no máximo 4, total 20. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 59,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 6 numa das 6 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '31. Sem 6, cada caixa comporta no máximo 5, total 30. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 134,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 18, 10 usam A, 9 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 16. Nenhum: 2. Só A=7; só B=6; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 135,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 20, 11 usam A, 10 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 18. Nenhum: 2. Só A=8; só B=7; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 136,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 22, 12 usam A, 11 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 20. Nenhum: 2. Só A=9; só B=8; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 137,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 24, 13 usam A, 12 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 22. Nenhum: 2. Só A=10; só B=9; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. P(não A) = 1 − P(A).',
        'Confira cada etapa. 40 + 30 − 15 = 55.',
      ],
      i: 16,
      j: 2,
      t: '16',
      kind: 'numeric',
      q: 'Num grupo, 40% falam inglês, 30% falam espanhol e 15% falam os dois. Que porcentagem fala pelo menos um dos dois?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. P(não A) = 1 − P(A).',
        'Confira cada etapa. Exclusivos: sem interseção, soma direta.',
      ],
      i: 16,
      j: 3,
      t: '16',
      kind: 'choice',
      q: 'Dois eventos A e B são mutuamente exclusivos com P(A) = 0,3 e P(B) = 0,5. Então P(A ou B) é:',
      o: ['0,65', '0,15', '0,8'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. P(não A) = 1 − P(A).',
        'Confira cada etapa. 0,5 × 0,4 = 0,2.',
      ],
      i: 16,
      j: 5,
      t: '16',
      kind: 'choice',
      q: 'Se A e B são independentes com P(A) = 0,5 e P(B) = 0,4, então P(A e B) é:',
      o: ['0,2', '0,9', '0,1'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. P(não A) = 1 − P(A).',
        'Confira cada etapa. Se um acontece, o outro não pode acontecer: P(A e B) = 0, enquanto P(A) × P(B) é positivo. Exclusividade é dependência forte.',
      ],
      i: 16,
      j: 7,
      t: '16',
      kind: 'choice',
      q: 'Eventos mutuamente exclusivos com probabilidades positivas podem ser independentes?',
      o: [
        'Sim, pois um não altera a chance do outro',
        'Não, pois P(A e B) = 0 ≠ P(A) × P(B)',
        'Depende dos valores de P(A) e P(B)',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Atualize o conjunto de possibilidades pela informação recebida.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 87,
      j: 0,
      t: 'condicional',
      kind: 'justification',
      rubric: [
        'Calcula marginais e interseção.',
        'Usa o critério de independência.',
        'Distingue disjunção.',
      ],
      q: 'Num lançamento de dado justo, A é sair par e B é sair múltiplo de três. Eles são independentes? E são disjuntos? Justifique.',
      o: [],
      e: 'P(A)=1/2; P(B)=1/3; interseção={6}, chance 1/6, igual ao produto. São independentes e não disjuntos, pois 6 pertence a ambos.',
      hint: 'Atualize o conjunto de possibilidades pela informação recebida.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. P(não A) = 1 − P(A).',
        'Confira cada etapa. 0,7 × 0,7 = 0,49.',
      ],
      i: 16,
      j: 0,
      t: '16',
      kind: 'numeric',
      q: 'A probabilidade de chover em cada um de dois dias é 30%, de forma independente. Qual é a probabilidade de não chover em nenhum dos dois? Responda em porcentagem.',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. P(não A) = 1 − P(A).',
        "Confira cada etapa. Complementar de 'nenhum 6'.",
      ],
      i: 16,
      j: 1,
      t: '16',
      kind: 'choice',
      q: 'Lançando um dado 3 vezes, a probabilidade de sair pelo menos um 6 é:',
      o: ['3/6 = 50%', '1 − (5/6)³ ≈ 42%', '(1/6)³'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Descubra qual passo define o objetivo antes da execução.',
        'Coloque a representação antes do cálculo e a conferência depois dele.',
        "A ordem completa é: Achar a probabilidade de falhar em uma tentativa → Elevar essa probabilidade ao número de tentativas para obter 'nenhum' → Subtrair o resultado de 1 → Conferir se o valor faz sentido comparado com uma tentativa só.",
      ],
      i: 16,
      j: 8,
      t: '16',
      kind: 'ordering',
      q: "Organize os passos para calcular a probabilidade de 'pelo menos um' em tentativas independentes.",
      o: [],
      hint: 'Descubra qual passo define o objetivo antes da execução.',
      order: [
        { label: "Elevar essa probabilidade ao número de tentativas para obter 'nenhum'" },
        { label: 'Subtrair o resultado de 1' },
        { label: 'Conferir se o valor faz sentido comparado com uma tentativa só' },
        { label: 'Achar a probabilidade de falhar em uma tentativa' },
      ],
    },
    {
      hints: [],
      i: 39,
      j: 0,
      t: '39',
      kind: 'lab',
      q: 'Qual é a probabilidade de pelo menos uma R em duas retiradas? Compare R na primeira, R na segunda e a interseção. Independência só vale com reposição neste modelo.',
      o: [],
      hint: 'Use fração, decimal ou percentual: 1/2, 0,5 e 50% representam a mesma probabilidade.',
      lab: {
        red: 2,
        blue: 3,
        replacement: true,
        trials: 0,
        seed: 1837,
        prizeCents: 1000,
        ticketCents: 100,
      },
      label: 'Probabilidade (de 0 a 1)',
    },
    {
      hints: [],
      i: 39,
      j: 0,
      t: '39',
      kind: 'lab',
      q: 'Qual é a probabilidade de pelo menos uma R em duas retiradas? Compare R na primeira, R na segunda e a interseção. Independência só vale com reposição neste modelo.',
      o: [],
      hint: 'Use fração, decimal ou percentual: 1/2, 0,5 e 50% representam a mesma probabilidade.',
      lab: {
        red: 3,
        blue: 2,
        replacement: false,
        trials: 0,
        seed: 2808,
        prizeCents: 1200,
        ticketCents: 150,
      },
      label: 'Probabilidade (de 0 a 1)',
      transfer: true,
    },
    {
      hints: [
        'Defina os resultados possíveis e confira se têm a mesma chance.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 86,
      j: 0,
      t: 'probabilidade',
      kind: 'justification',
      rubric: [
        'Define pares ordenados.',
        'Conta os dois eventos.',
        'Distingue resultados elementares e somas.',
      ],
      q: 'Dois dados justos são lançados. Um colega diz que as somas 2 a 12 têm a mesma chance. Refute calculando as chances de soma 2 e soma 7.',
      o: [],
      e: 'Há 36 pares ordenados equiprováveis. Soma 2 só tem (1,1): 1/36. Soma 7 tem seis pares: 6/36=1/6. As somas não são equiprováveis.',
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
      limit: 4000,
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 16,
      j: 9,
      t: '16',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: o espaço amostral certo.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que a probabilidade de exatamente uma cara em duas moedas é 1/2 e não 1/3.',
      o: [],
      e: "Os resultados igualmente prováveis são CC, CK, KC e KK, quatro ao todo. 'Exatamente uma cara' acontece em CK e KC, dois deles: 2/4 = 1/2. Contar 'duas caras, uma cara, nenhuma cara' como três casos iguais está errado, porque 'uma cara' pode acontecer de dois jeitos.",
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. P(não A) = 1 − P(A).',
        'Confira cada etapa. 1 − 0,9 × 0,9 = 0,19.',
      ],
      i: 16,
      j: 4,
      t: '16',
      kind: 'numeric',
      q: 'Uma máquina tem duas peças independentes que falham com probabilidade 10% cada. A máquina para se qualquer uma falhar. Qual é a probabilidade de a máquina parar? Responda em porcentagem.',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. P(não A) = 1 − P(A).',
        'Confira cada etapa. 0,8 × 0,2 + 0,2 × 0,8 = 0,32.',
      ],
      i: 16,
      j: 6,
      t: '16',
      kind: 'numeric',
      q: 'Um atirador acerta o alvo com probabilidade 80%. Em 2 tiros independentes, qual é a probabilidade de acertar exatamente um? Responda em porcentagem.',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 40,
      j: 0,
      t: '40',
      kind: 'lab',
      q: 'Uma rodada retira duas fichas. O prêmio só é pago se ambas forem R; a entrada é paga sempre. Qual é o ganho líquido esperado por rodada, em reais? Uma rodada pode terminar com perda mesmo com média positiva.',
      o: [],
      hint: 'Aceita valor negativo; use reais, sem precisar escrever R$.',
      lab: {
        red: 2,
        blue: 3,
        replacement: true,
        trials: 0,
        seed: 1837,
        prizeCents: 1000,
        ticketCents: 100,
      },
      label: 'Ganho líquido esperado em R$',
    },
    {
      hints: [],
      i: 40,
      j: 0,
      t: '40',
      kind: 'lab',
      q: 'Uma rodada retira duas fichas. O prêmio só é pago se ambas forem R; a entrada é paga sempre. Qual é o ganho líquido esperado por rodada, em reais? Uma rodada pode terminar com perda mesmo com média positiva.',
      o: [],
      hint: 'Aceita valor negativo; use reais, sem precisar escrever R$.',
      lab: {
        red: 3,
        blue: 2,
        replacement: false,
        trials: 0,
        seed: 2808,
        prizeCents: 1200,
        ticketCents: 150,
      },
      label: 'Ganho líquido esperado em R$',
      transfer: true,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Prova por casos: divide-se o universo em casos que cobrem tudo e prova-se cada um.',
        'Confira cada etapa. n(n + 1) é o produto de consecutivos; em cada caso de paridade um fator é par.',
      ],
      i: 0,
      j: 0,
      t: '0',
      kind: 'choice',
      q: 'Para provar que n² + n é par para todo inteiro n, a divisão em casos adequada é:',
      o: ['n par ou n ímpar', 'n positivo ou n negativo', 'n primo ou n composto'],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Prova por casos: divide-se o universo em casos que cobrem tudo e prova-se cada um.',
        'Confira cada etapa. Restos 0, 1, 2, 3; os quadrados dão 0, 1, 0, 1.',
      ],
      i: 0,
      j: 4,
      t: '0',
      kind: 'numeric',
      q: 'Para provar que o resto de n² na divisão por 4 é 0 ou 1, dividimos em casos pelo resto de n por 4. Quantos casos há?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Prova por casos: divide-se o universo em casos que cobrem tudo e prova-se cada um.',
        'Confira cada etapa. Exaustividade e prova em cada caso.',
      ],
      i: 0,
      j: 5,
      t: '0',
      kind: 'choice',
      q: 'Uma prova por casos está completa quando:',
      o: [
        'Os casos cobrem tudo e cada um foi testado com um exemplo',
        'Há pelo menos dois casos e cada um foi provado',
        'Os casos cobrem todas as possibilidades e cada um foi provado',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 1,
      j: 9,
      t: '1',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a estrutura lógica do argumento.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: "Explique por que 'se n² é par então n é par' é mais fácil de provar pela contrapositiva, e escreva a prova.",
      o: [],
      e: "A contrapositiva é 'se n é ímpar então n² é ímpar'. Se n é ímpar, n = 2k + 1 para algum inteiro k. Então n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1, que é ímpar. Como a contrapositiva é equivalente à afirmação original, ela está provada. Tentar direto exigiria tirar raiz quadrada e pensar em fatoração, o que é mais trabalhoso.",
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Prova por casos: divide-se o universo em casos que cobrem tudo e prova-se cada um.',
        'Confira cada etapa. Supõe-se o contrário e deriva-se que p e q seriam ambos pares, contradição.',
      ],
      i: 0,
      j: 1,
      t: '0',
      kind: 'choice',
      q: 'A prova clássica de que √2 é irracional começa supondo:',
      o: [
        'Que √2 é irracional, e busca-se uma contradição',
        'Que √2 é um decimal finito, como 1,4142',
        'Que √2 = p/q com p e q inteiros sem fator comum',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Prova por casos: divide-se o universo em casos que cobrem tudo e prova-se cada um.',
        'Confira cada etapa. p² par ⇒ p par ⇒ p = 2k ⇒ 4k² = 2q² ⇒ q² par ⇒ q par.',
      ],
      i: 0,
      j: 2,
      t: '0',
      kind: 'numeric',
      q: 'Na prova de que √2 é irracional, supõe-se √2 = p/q irredutível e chega-se a p² = 2q². Que número se conclui que divide p e q ao mesmo tempo, gerando a contradição?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Prova por casos: divide-se o universo em casos que cobrem tudo e prova-se cada um.',
        'Confira cada etapa. A suposição gera um inteiro maior que o suposto maior.',
      ],
      i: 0,
      j: 6,
      t: '0',
      kind: 'choice',
      q: "Numa prova por absurdo de 'não existe maior inteiro', supõe-se que M é o maior inteiro. A contradição é:",
      o: [
        'M − 1 é inteiro e menor que M',
        'M + 1 é inteiro e maior que M',
        'M/2 pode não ser inteiro',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Prova por casos: divide-se o universo em casos que cobrem tudo e prova-se cada um.',
        "Confira cada etapa. Ambas são válidas; a estrutura é diferente: a contrapositiva é uma prova direta de 'não B ⇒ não A', e o absurdo supõe A e não B e deriva qualquer contradição.",
      ],
      i: 0,
      j: 7,
      t: '0',
      kind: 'choice',
      q: 'Qual é a diferença entre provar por absurdo e provar a contrapositiva?',
      o: [
        'São a mesma técnica; só muda a forma de escrever a conclusão',
        "O absurdo prova a recíproca 'B ⇒ A'; a contrapositiva prova 'A ⇒ B'",
        "A contrapositiva prova 'não B ⇒ não A' direto; o absurdo supõe A e não B",
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Descubra qual passo define o objetivo antes da execução.',
        'Coloque a representação antes do cálculo e a conferência depois dele.',
        'A ordem completa é: Escrever claramente o que se quer provar → Supor que a afirmação é falsa → Deduzir consequências até chegar a uma contradição → Concluir que a suposição era falsa e a afirmação é verdadeira.',
      ],
      i: 1,
      j: 8,
      t: '1',
      kind: 'ordering',
      q: 'Organize os passos para escrever uma prova por absurdo.',
      o: [],
      hint: 'Descubra qual passo define o objetivo antes da execução.',
      order: [
        { label: 'Supor que a afirmação é falsa' },
        { label: 'Deduzir consequências até chegar a uma contradição' },
        { label: 'Concluir que a suposição era falsa e a afirmação é verdadeira' },
        { label: 'Escrever claramente o que se quer provar' },
      ],
    },
    {
      hints: [],
      i: 41,
      j: 0,
      t: '41',
      kind: 'lab',
      rubric: [
        'Declarar um inteiro arbitrário',
        'Cobrir todos os casos do domínio',
        'Conectar cada etapa à conclusão',
      ],
      q: 'Monte o argumento, confira suas hipóteses e escreva uma justificativa que cubra todos os inteiros do domínio. O produto de dois inteiros consecutivos é sempre par.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'O produto de dois inteiros consecutivos é sempre par.',
        cards: [
          'Seja n um inteiro qualquer.',
          'Se n é par, n(n + 1) tem um fator par.',
          'Se n é ímpar, n + 1 é par, e o produto também tem um fator par.',
          'Os dois casos cobrem todos os inteiros; o produto é par.',
        ],
        rubric: [
          'Declarar um inteiro arbitrário',
          'Cobrir todos os casos do domínio',
          'Conectar cada etapa à conclusão',
        ],
        examples: [
          '1·2 = 2, par. Esse exemplo não substitui o argumento geral.',
          '2·3 = 6, par. Esse exemplo não substitui o argumento geral.',
          '3·4 = 12, par. Esse exemplo não substitui o argumento geral.',
          '4·5 = 20, par. Esse exemplo não substitui o argumento geral.',
          '5·6 = 30, par. Esse exemplo não substitui o argumento geral.',
          '6·7 = 42, par. Esse exemplo não substitui o argumento geral.',
          '7·8 = 56, par. Esse exemplo não substitui o argumento geral.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 41,
      j: 0,
      t: '41',
      kind: 'lab',
      rubric: [
        'Declarar um inteiro arbitrário',
        'Cobrir todos os casos do domínio',
        'Conectar cada etapa à conclusão',
      ],
      q: 'Monte o argumento, confira suas hipóteses e escreva uma justificativa que cubra todos os inteiros do domínio. O quadrado de qualquer inteiro ímpar é ímpar.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'O quadrado de qualquer inteiro ímpar é ímpar.',
        cards: [
          'Escreva um inteiro ímpar como 2k + 1, com k inteiro.',
          'Seu quadrado é 4k² + 4k + 1.',
          'Isso é 2(2k² + 2k) + 1, com 2k² + 2k inteiro.',
          'Logo o quadrado é ímpar.',
        ],
        rubric: [
          'Declarar um inteiro arbitrário',
          'Cobrir todos os casos do domínio',
          'Conectar cada etapa à conclusão',
        ],
        examples: [
          '3² = 9, ímpar. Esse exemplo não substitui a expressão geral.',
          '5² = 25, ímpar. Esse exemplo não substitui a expressão geral.',
          '7² = 49, ímpar. Esse exemplo não substitui a expressão geral.',
          '9² = 81, ímpar. Esse exemplo não substitui a expressão geral.',
          '11² = 121, ímpar. Esse exemplo não substitui a expressão geral.',
          '13² = 169, ímpar. Esse exemplo não substitui a expressão geral.',
          '15² = 225, ímpar. Esse exemplo não substitui a expressão geral.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 44,
      j: 0,
      t: '44',
      kind: 'lab',
      rubric: [
        'Declarar a suposição',
        'Construir outro racional positivo',
        'Identificar a contradição exata',
      ],
      q: 'Organize uma prova por absurdo e identifique precisamente onde aparece a contradição. Não existe um menor número racional positivo.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Não existe um menor número racional positivo.',
        cards: [
          'Suponha, por absurdo, que r seja o menor racional positivo.',
          'r/2 é racional e também é positivo.',
          'Como r > 0, temos r/2 < r.',
          'Isso contradiz a minimalidade de r; portanto tal menor número não existe.',
        ],
        rubric: [
          'Declarar a suposição',
          'Construir outro racional positivo',
          'Identificar a contradição exata',
        ],
        examples: [
          'Se o candidato fosse 1/1, então 1/2 seria positivo e menor.',
          'Se o candidato fosse 1/2, então 1/4 seria positivo e menor.',
          'Se o candidato fosse 1/3, então 1/6 seria positivo e menor.',
          'Se o candidato fosse 1/4, então 1/8 seria positivo e menor.',
          'Se o candidato fosse 1/5, então 1/10 seria positivo e menor.',
          'Se o candidato fosse 1/6, então 1/12 seria positivo e menor.',
          'Se o candidato fosse 1/7, então 1/14 seria positivo e menor.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 44,
      j: 0,
      t: '44',
      kind: 'lab',
      rubric: [
        'Declarar a suposição',
        'Construir outro racional positivo',
        'Identificar a contradição exata',
      ],
      q: 'Organize uma prova por absurdo e identifique precisamente onde aparece a contradição. Não existe um menor número racional positivo.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Não existe um menor número racional positivo.',
        cards: [
          'Suponha, por absurdo, que r seja o menor racional positivo.',
          'r/2 é racional e também é positivo.',
          'Como r > 0, temos r/2 < r.',
          'Isso contradiz a minimalidade de r; portanto tal menor número não existe.',
        ],
        rubric: [
          'Declarar a suposição',
          'Construir outro racional positivo',
          'Identificar a contradição exata',
        ],
        examples: [
          'Se o candidato fosse 1/1, então 1/2 seria positivo e menor.',
          'Se o candidato fosse 1/2, então 1/4 seria positivo e menor.',
          'Se o candidato fosse 1/3, então 1/6 seria positivo e menor.',
          'Se o candidato fosse 1/4, então 1/8 seria positivo e menor.',
          'Se o candidato fosse 1/5, então 1/10 seria positivo e menor.',
          'Se o candidato fosse 1/6, então 1/12 seria positivo e menor.',
          'Se o candidato fosse 1/7, então 1/14 seria positivo e menor.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 45,
      j: 0,
      t: '45',
      kind: 'lab',
      rubric: [
        'Declarar um inteiro arbitrário',
        'Cobrir todos os casos do domínio',
        'Conectar cada etapa à conclusão',
      ],
      q: 'Escreva uma prova geral usando as peças como apoio. Explicite o domínio, as hipóteses e por que a conclusão segue. O produto de dois inteiros consecutivos é sempre par.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'O produto de dois inteiros consecutivos é sempre par.',
        cards: [
          'Seja n um inteiro qualquer.',
          'Se n é par, n(n + 1) tem um fator par.',
          'Se n é ímpar, n + 1 é par, e o produto também tem um fator par.',
          'Os dois casos cobrem todos os inteiros; o produto é par.',
        ],
        rubric: [
          'Declarar um inteiro arbitrário',
          'Cobrir todos os casos do domínio',
          'Conectar cada etapa à conclusão',
        ],
        examples: [
          '1·2 = 2, par. Esse exemplo não substitui o argumento geral.',
          '2·3 = 6, par. Esse exemplo não substitui o argumento geral.',
          '3·4 = 12, par. Esse exemplo não substitui o argumento geral.',
          '4·5 = 20, par. Esse exemplo não substitui o argumento geral.',
          '5·6 = 30, par. Esse exemplo não substitui o argumento geral.',
          '6·7 = 42, par. Esse exemplo não substitui o argumento geral.',
          '7·8 = 56, par. Esse exemplo não substitui o argumento geral.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 45,
      j: 0,
      t: '45',
      kind: 'lab',
      rubric: [
        'Declarar um inteiro arbitrário',
        'Cobrir todos os casos do domínio',
        'Conectar cada etapa à conclusão',
      ],
      q: 'Escreva uma prova geral usando as peças como apoio. Explicite o domínio, as hipóteses e por que a conclusão segue. O quadrado de qualquer inteiro ímpar é ímpar.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'O quadrado de qualquer inteiro ímpar é ímpar.',
        cards: [
          'Escreva um inteiro ímpar como 2k + 1, com k inteiro.',
          'Seu quadrado é 4k² + 4k + 1.',
          'Isso é 2(2k² + 2k) + 1, com 2k² + 2k inteiro.',
          'Logo o quadrado é ímpar.',
        ],
        rubric: [
          'Declarar um inteiro arbitrário',
          'Cobrir todos os casos do domínio',
          'Conectar cada etapa à conclusão',
        ],
        examples: [
          '3² = 9, ímpar. Esse exemplo não substitui a expressão geral.',
          '5² = 25, ímpar. Esse exemplo não substitui a expressão geral.',
          '7² = 49, ímpar. Esse exemplo não substitui a expressão geral.',
          '9² = 81, ímpar. Esse exemplo não substitui a expressão geral.',
          '11² = 121, ímpar. Esse exemplo não substitui a expressão geral.',
          '13² = 169, ímpar. Esse exemplo não substitui a expressão geral.',
          '15² = 225, ímpar. Esse exemplo não substitui a expressão geral.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Confira cada pista sem trocar possível por necessário.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 93,
      j: 0,
      t: 'logica',
      kind: 'justification',
      rubric: [
        'Troca todo por existe um contraexemplo.',
        'Nega a propriedade corretamente.',
        'Distingue um contraexemplo da exclusão de todos.',
      ],
      q: 'Neste conjunto há cartões triangulares. Negue corretamente: todo cartão triangular é listrado. Depois explique por que nenhum cartão triangular é listrado é uma afirmação mais forte que a negação.',
      o: [],
      e: 'Negação: existe ao menos um cartão triangular que não é listrado. Isso permite outros triângulos listrados; nenhum excluiria todos.',
      hint: 'Confira cada pista sem trocar possível por necessário.',
      limit: 4000,
    },
    {
      hints: [],
      i: 53,
      j: 0,
      t: '53',
      kind: 'lab',
      q: 'Avalie ((P → Q) e Q) → P na linha selecionada. Uma linha falsa basta para mostrar que essa forma de argumento não é válida para todas as interpretações.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      hints: [],
      i: 53,
      j: 0,
      t: '53',
      kind: 'lab',
      q: 'Avalie ((P → Q) e Q) → P na linha selecionada. Uma linha falsa basta para mostrar que essa forma de argumento não é válida para todas as interpretações.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Ler uma solução é conferir cada passo: de onde veio, o que usa, se cobre tudo.',
        'Confira cada etapa. Isósceles tem pelo menos dois ângulos iguais, não necessariamente três.',
      ],
      i: 2,
      j: 4,
      t: '2',
      kind: 'choice',
      q: "Uma solução escreve: 'como a soma dos ângulos é 180°, e o triângulo é isósceles, os ângulos são 60°, 60°, 60°'. O que falta?",
      o: [
        'Nada, pois todo triângulo isósceles é equilátero',
        'Isósceles não garante equilátero; falta hipótese ou passo',
        'A soma dos ângulos internos deveria ser 360°',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [],
      i: 42,
      j: 0,
      t: '42',
      kind: 'lab',
      q: 'Ana diz “eu sempre minto”; Beto diz “Ana fala a verdade”. P afirma que Ana fala a verdade e Q que Beto fala a verdade. A atribuição selecionada é coerente com ambas as falas, supondo que cada pessoa sempre mente ou sempre fala a verdade?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      hints: [],
      i: 42,
      j: 0,
      t: '42',
      kind: 'lab',
      q: 'Ana diz “eu sempre minto”; Beto diz “Ana fala a verdade”. P afirma que Ana fala a verdade e Q que Beto fala a verdade. A atribuição selecionada é coerente com ambas as falas, supondo que cada pessoa sempre mente ou sempre fala a verdade?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      hints: [],
      i: 54,
      j: 0,
      t: '54',
      kind: 'lab',
      q: 'Ana diz: “Beto mente”. Beto diz: “Ana e eu mentimos”. P indica que Ana fala a verdade e Q indica que Beto fala a verdade. A atribuição selecionada é coerente com as duas falas?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      hints: [],
      i: 54,
      j: 0,
      t: '54',
      kind: 'lab',
      q: 'Ana diz: “Beto mente”. Beto diz: “Ana e eu mentimos”. P indica que Ana fala a verdade e Q indica que Beto fala a verdade. A atribuição selecionada é coerente com as duas falas?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Ler uma solução é conferir cada passo: de onde veio, o que usa, se cobre tudo.',
        'Confira cada etapa. Soluções algébricas podem gerar valores estranhos ao problema: o valor encontrado pode não satisfazer uma condição que não entrou nas contas, como ser ímpar, ser menor que 10 ou caber num intervalo dado. Só a verificação final pega isso.',
      ],
      i: 2,
      j: 6,
      t: '2',
      kind: 'choice',
      q: "Uma solução termina com 'portanto o valor é 12' sem verificar as condições do problema. Qual é o risco?",
      o: [
        'Só o risco de ter errado alguma conta',
        'O 12 pode não cumprir uma condição do enunciado',
        'Nenhum, contas certas garantem a resposta',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Ler uma solução é conferir cada passo: de onde veio, o que usa, se cobre tudo.',
        'Confira cada etapa. Exaustividade é requisito.',
      ],
      i: 2,
      j: 7,
      t: '2',
      kind: 'choice',
      q: "Numa prova por casos, um leitor percebe que o caso 'n = 0' não está em nenhum dos casos listados. A prova:",
      o: [
        'Está errada em todos os casos',
        'Está correta, porque n = 0 é trivial',
        'Está incompleta até esse caso ser tratado',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'O que precisa vir primeiro, antes de fazer qualquer conta?',
        'A conferência termina olhando a resposta de novo.',
        'A ordem completa é: retomar a pergunta e a unidade esperada, depois refazer a relação usada na solução, depois recalcular e testar um caso simples, depois comparar com a primeira resposta e corrigir a etapa que diverge.',
      ],
      i: 2,
      j: 8,
      t: '2',
      kind: 'ordering',
      q: 'Depois de resolver uma atividade da missão “Ler uma solução”, coloque em ordem os passos para conferir a resposta.',
      o: [],
      hint: 'O que precisa vir primeiro, antes de fazer qualquer conta?',
      order: [
        { label: 'Recalcular e testar um caso simples' },
        { label: 'Comparar com a primeira resposta e corrigir a etapa que diverge' },
        { label: 'Retomar a pergunta e a unidade esperada' },
        { label: 'Refazer a relação usada na solução' },
      ],
    },
    {
      hints: [],
      i: 52,
      j: 0,
      t: '52',
      kind: 'lab',
      rubric: [
        'Apontar o passo exato',
        'Verificar as condições de cada operação sob a hipótese',
        'Explicar por que as etapas anteriores não autorizam essa passagem',
      ],
      q: 'Revise a suposta prova. Identifique a primeira passagem que não é justificada e explique qual hipótese falha. Uma suposta prova começa com a = b = 1 e conclui 2 = 1. Onde está o erro?',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Uma suposta prova começa com a = b = 1 e conclui 2 = 1. Onde está o erro?',
        givenSteps: [
          'Partindo de a = b = 1, multiplicamos a = b por a: a² = ab.',
          'Subtraindo b² dos dois lados: a² − b² = ab − b².',
          'Fatorando: (a − b)(a + b) = b(a − b).',
          'Dividindo os dois lados por a − b, obtemos a + b = b.',
          'Substituindo a = b = 1, obtemos 2 = 1.',
        ],
        cards: [
          'a = b = 1, então a² = ab.',
          'Subtraindo b²: a² − b² = ab − b².',
          'Fatorando: (a − b)(a + b) = b(a − b).',
          'Passo inválido: dividir os dois lados por a − b.',
          'Aqui a − b = 0; divisão por zero não é definida.',
        ],
        rubric: [
          'Apontar o passo exato',
          'Verificar as condições de cada operação sob a hipótese',
          'Explicar por que as etapas anteriores não autorizam essa passagem',
        ],
        examples: [
          'Com a = b = 1, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 2, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 3, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 4, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 5, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 6, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 7, a − b continua igual a zero; a mesma divisão permanece inválida.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 52,
      j: 0,
      t: '52',
      kind: 'lab',
      rubric: [
        'Apontar o passo exato',
        'Verificar as condições de cada operação sob a hipótese',
        'Explicar por que as etapas anteriores não autorizam essa passagem',
      ],
      q: 'Revise a suposta prova. Identifique a primeira passagem que não é justificada e explique qual hipótese falha. Uma suposta prova começa com a = b = 2 e conclui 4 = 2. Onde está o erro?',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Uma suposta prova começa com a = b = 2 e conclui 4 = 2. Onde está o erro?',
        givenSteps: [
          'Partindo de a = b = 2, multiplicamos a = b por a: a² = ab.',
          'Subtraindo b² dos dois lados: a² − b² = ab − b².',
          'Fatorando: (a − b)(a + b) = b(a − b).',
          'Dividindo os dois lados por a − b, obtemos a + b = b.',
          'Substituindo a = b = 2, obtemos 4 = 2.',
        ],
        cards: [
          'a = b = 2, então a² = ab.',
          'Subtraindo b²: a² − b² = ab − b².',
          'Fatorando: (a − b)(a + b) = b(a − b).',
          'Passo inválido: dividir os dois lados por a − b.',
          'Aqui a − b = 0; divisão por zero não é definida.',
        ],
        rubric: [
          'Apontar o passo exato',
          'Verificar as condições de cada operação sob a hipótese',
          'Explicar por que as etapas anteriores não autorizam essa passagem',
        ],
        examples: [
          'Com a = b = 1, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 2, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 3, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 4, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 5, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 6, a − b continua igual a zero; a mesma divisão permanece inválida.',
          'Com a = b = 7, a − b continua igual a zero; a mesma divisão permanece inválida.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Uma justificativa geométrica nomeia o que se usa: um caso de congruência, um teorema de ângulos, uma razão de semelhança.',
        'Confira cada etapa. Lados iguais, ângulo bissectado igual, lado comum: LAL.',
      ],
      i: 6,
      j: 0,
      t: '6',
      kind: 'choice',
      q: 'Para provar que os ângulos da base de um triângulo isósceles são iguais, traça-se a bissetriz do ângulo do vértice e usa-se:',
      o: [
        'Que a bissetriz é perpendicular à base',
        'Que todo triângulo tem ângulos somando 180°',
        'Congruência LAL entre os dois triângulos formados',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Uma justificativa geométrica nomeia o que se usa: um caso de congruência, um teorema de ângulos, uma razão de semelhança.',
        'Confira cada etapa. Lados iguais não garantem ângulos retos.',
      ],
      i: 6,
      j: 1,
      t: '6',
      kind: 'choice',
      q: "A afirmação 'todo quadrilátero com quatro lados iguais é um quadrado' é:",
      o: [
        'Falsa: um retângulo é contraexemplo',
        'Verdadeira',
        'Falsa: um losango não quadrado é contraexemplo',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Uma justificativa geométrica nomeia o que se usa: um caso de congruência, um teorema de ângulos, uma razão de semelhança.',
        'Confira cada etapa. Deve ficar entre 3 e 17, exclusivos: de 4 a 16, 13 valores.',
      ],
      i: 6,
      j: 2,
      t: '6',
      kind: 'numeric',
      q: 'Num triângulo com lados 7 e 10, o terceiro lado é inteiro. Quantos valores ele pode assumir?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Uma justificativa geométrica nomeia o que se usa: um caso de congruência, um teorema de ângulos, uma razão de semelhança.',
        'Confira cada etapa. Com o ângulo entre os dois lados (LAL), há congruência. Com o ângulo oposto a um dos lados pode haver dois triângulos diferentes, então a congruência não é garantida.',
      ],
      i: 6,
      j: 3,
      t: '6',
      kind: 'choice',
      q: 'Dois triângulos têm dois lados e um ângulo iguais. Eles são necessariamente congruentes?',
      o: [
        'Não: a congruência sempre exige os três lados iguais',
        'Não: se o ângulo não fica entre os dois lados, pode falhar',
        'Sim, sempre: dois lados e um ângulo fixam o triângulo',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 69,
      j: 0,
      t: 'pitagoras',
      kind: 'justification',
      rubric: [
        'Identifica o maior lado.',
        'Confere a igualdade dos quadrados.',
        'Usa a recíproca e não uma aparência.',
      ],
      q: 'Um colega afirma que qualquer triângulo de lados 6, 8 e 10 é retângulo. Justifique a conclusão sem depender do desenho.',
      o: [],
      e: '6²+8²=36+64=100=10². Pela recíproca de Pitágoras, o triângulo é retângulo, com hipotenusa 10.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Uma justificativa geométrica nomeia o que se usa: um caso de congruência, um teorema de ângulos, uma razão de semelhança.',
        'Confira cada etapa. 10 × 7 ÷ 2 = 35.',
      ],
      i: 6,
      j: 4,
      t: '6',
      kind: 'numeric',
      q: 'Quantas diagonais tem um polígono convexo de 10 lados?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Uma justificativa geométrica nomeia o que se usa: um caso de congruência, um teorema de ângulos, uma razão de semelhança.',
        'Confira cada etapa. Os triângulos ABD e BAC têm AB comum, AD = BC e ângulos retos em A e B.',
      ],
      i: 6,
      j: 5,
      t: '6',
      kind: 'choice',
      q: 'Para mostrar que as diagonais de um retângulo são iguais, o argumento certo compara os triângulos formados por um lado e as duas diagonais usando:',
      o: [
        'Que as diagonais se cortam ao meio',
        'LAL: lado comum, lados opostos iguais e ângulos retos iguais',
        'Que retângulos têm quatro lados iguais',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Uma justificativa geométrica nomeia o que se usa: um caso de congruência, um teorema de ângulos, uma razão de semelhança.',
        'Confira cada etapa. h² = 4 × 9 = 36, h = 6.',
      ],
      i: 6,
      j: 6,
      t: '6',
      kind: 'numeric',
      q: 'Num triângulo retângulo, a altura relativa à hipotenusa divide-a em segmentos de 4 e 9. Quanto mede essa altura?',
      o: [],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Uma justificativa geométrica nomeia o que se usa: um caso de congruência, um teorema de ângulos, uma razão de semelhança.',
        'Confira cada etapa. Desenhos ilustram; provas dependem de hipóteses e deduções. O ângulo reto precisa ser dado pelo enunciado ou demonstrado.',
      ],
      i: 6,
      j: 7,
      t: '6',
      kind: 'choice',
      q: "Um desenho parece mostrar que um ângulo é reto. Isso basta para usar 'ângulo reto' numa prova?",
      o: [
        'Sim, se o desenho estiver bem feito',
        'Não; precisa vir do enunciado ou ser demonstrado',
        'Não, a não ser que seja medido com transferidor',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'O que precisa vir primeiro, antes de fazer qualquer conta?',
        'A escolha vem só depois de comparar.',
        'A ordem completa é: descrever duas estratégias possíveis, depois executar as duas com os mesmos dados, depois comparar etapas e resultados, depois escolher uma conclusão e justificar a escolha.',
      ],
      i: 6,
      j: 8,
      t: '6',
      kind: 'ordering',
      q: 'Na missão “Argumentar com figuras”, coloque em ordem os passos para resolver uma atividade por dois caminhos e comparar.',
      o: [],
      hint: 'O que precisa vir primeiro, antes de fazer qualquer conta?',
      order: [
        { label: 'Escolher uma conclusão e justificar a escolha' },
        { label: 'Descrever duas estratégias possíveis' },
        { label: 'Executar as duas com os mesmos dados' },
        { label: 'Comparar etapas e resultados' },
      ],
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 68,
      j: 0,
      t: 'angulos',
      kind: 'justification',
      rubric: [
        'Usa suplementares.',
        'Usa a soma interna do triângulo.',
        'Relaciona as duas igualdades.',
      ],
      q: 'Em um triângulo, o ângulo externo num vértice é igual à soma dos dois internos não adjacentes. Prove essa relação.',
      o: [],
      e: 'O externo e o interno adjacente somam 180°. Os três internos também somam 180°. Subtrair o adjacente nas duas expressões deixa a soma dos outros dois.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [],
      i: 51,
      j: 0,
      t: '51',
      kind: 'lab',
      rubric: [
        'Declarar a construção auxiliar',
        'Citar a relação de paralelas',
        'Evitar usar medidas de um único desenho como prova',
      ],
      q: 'Organize a prova da soma dos ângulos de um triângulo no plano euclidiano. Medir uma figura é uma observação, não a prova para todos os triângulos. A soma dos ângulos internos de qualquer triângulo euclidiano é 180°.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'A soma dos ângulos internos de qualquer triângulo euclidiano é 180°.',
        cards: [
          'Trace pelo vértice A uma paralela ao lado BC.',
          'Ângulos alternos internos reproduzem nessa reta os ângulos de B e C.',
          'Esses dois ângulos e o ângulo de A formam um ângulo raso.',
          'Logo a soma dos três ângulos internos é 180°.',
        ],
        rubric: [
          'Declarar a construção auxiliar',
          'Citar a relação de paralelas',
          'Evitar usar medidas de um único desenho como prova',
        ],
        examples: [
          'Exemplo: ângulos 21°, 40° e 119° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 22°, 40° e 118° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 23°, 40° e 117° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 24°, 40° e 116° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 25°, 40° e 115° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 26°, 40° e 114° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 27°, 40° e 113° somam 180°. A prova precisa cobrir outros triângulos.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 51,
      j: 0,
      t: '51',
      kind: 'lab',
      rubric: [
        'Declarar a construção auxiliar',
        'Citar a relação de paralelas',
        'Evitar usar medidas de um único desenho como prova',
      ],
      q: 'Organize a prova da soma dos ângulos de um triângulo no plano euclidiano. Medir uma figura é uma observação, não a prova para todos os triângulos. A soma dos ângulos internos de qualquer triângulo euclidiano é 180°.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'A soma dos ângulos internos de qualquer triângulo euclidiano é 180°.',
        cards: [
          'Trace pelo vértice A uma paralela ao lado BC.',
          'Ângulos alternos internos reproduzem nessa reta os ângulos de B e C.',
          'Esses dois ângulos e o ângulo de A formam um ângulo raso.',
          'Logo a soma dos três ângulos internos é 180°.',
        ],
        rubric: [
          'Declarar a construção auxiliar',
          'Citar a relação de paralelas',
          'Evitar usar medidas de um único desenho como prova',
        ],
        examples: [
          'Exemplo: ângulos 21°, 50° e 109° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 22°, 50° e 108° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 23°, 50° e 107° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 24°, 50° e 106° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 25°, 50° e 105° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 26°, 50° e 104° somam 180°. A prova precisa cobrir outros triângulos.',
          'Exemplo: ângulos 27°, 50° e 103° somam 180°. A prova precisa cobrir outros triângulos.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 50,
      j: 0,
      t: '50',
      kind: 'lab',
      rubric: [
        'Demonstrar colinearidade',
        'Comparar os dois deslocamentos',
        'Incluir segmentos horizontais, verticais e oblíquos',
      ],
      q: 'Justifique a fórmula do ponto médio por deslocamentos iguais, sem depender de um desenho particular. O ponto M = ((x₁ + x₂)/2, (y₁ + y₂)/2) é o ponto médio do segmento AB.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'O ponto M = ((x₁ + x₂)/2, (y₁ + y₂)/2) é o ponto médio do segmento AB.',
        cards: [
          'O deslocamento A → M é ((x₂ − x₁)/2, (y₂ − y₁)/2).',
          'O deslocamento M → B tem exatamente as mesmas coordenadas.',
          'Os deslocamentos são iguais e têm o mesmo sentido.',
          'Portanto A, M e B são colineares e AM = MB.',
        ],
        rubric: [
          'Demonstrar colinearidade',
          'Comparar os dois deslocamentos',
          'Incluir segmentos horizontais, verticais e oblíquos',
        ],
        examples: [
          'A = (0, 0), B = (2, 2); M = (1, 1).',
          'A = (0, 0), B = (4, 4); M = (2, 2).',
          'A = (0, 0), B = (6, 6); M = (3, 3).',
          'A = (0, 0), B = (8, 8); M = (4, 4).',
          'A = (0, 0), B = (10, 10); M = (5, 5).',
          'A = (0, 0), B = (12, 12); M = (6, 6).',
          'A = (0, 0), B = (14, 14); M = (7, 7).',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [],
      i: 50,
      j: 0,
      t: '50',
      kind: 'lab',
      rubric: [
        'Demonstrar colinearidade',
        'Comparar os dois deslocamentos',
        'Incluir segmentos horizontais, verticais e oblíquos',
      ],
      q: 'Justifique a fórmula do ponto médio por deslocamentos iguais, sem depender de um desenho particular. O ponto M = ((x₁ + x₂)/2, (y₁ + y₂)/2) é o ponto médio do segmento AB.',
      o: [],
      e: 'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'O ponto M = ((x₁ + x₂)/2, (y₁ + y₂)/2) é o ponto médio do segmento AB.',
        cards: [
          'O deslocamento A → M é ((x₂ − x₁)/2, (y₂ − y₁)/2).',
          'O deslocamento M → B tem exatamente as mesmas coordenadas.',
          'Os deslocamentos são iguais e têm o mesmo sentido.',
          'Portanto A, M e B são colineares e AM = MB.',
        ],
        rubric: [
          'Demonstrar colinearidade',
          'Comparar os dois deslocamentos',
          'Incluir segmentos horizontais, verticais e oblíquos',
        ],
        examples: [
          'A = (0, 1), B = (2, 3); M = (1, 2).',
          'A = (0, 1), B = (4, 5); M = (2, 3).',
          'A = (0, 1), B = (6, 7); M = (3, 4).',
          'A = (0, 1), B = (8, 9); M = (4, 5).',
          'A = (0, 1), B = (10, 11); M = (5, 6).',
          'A = (0, 1), B = (12, 13); M = (6, 7).',
          'A = (0, 1), B = (14, 15); M = (7, 8).',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 132,
      j: 0,
      t: 'coordenadas',
      kind: 'justification',
      rubric: [
        'Calcula o ponto médio.',
        'Compara as três distâncias.',
        'Explica a relação geométrica ou algébrica.',
      ],
      q: 'Os pontos A=(0,0), B=(4,0), C=(4,3) formam um triângulo. Encontre o ponto médio de AC e explique por que ele equidista dos três vértices.',
      o: [],
      e: 'M=(2; 1,5), onde 1,5 é a coordenada vertical. MA=MC=2,5; MB também é raiz de 2²+1,5²=2,5. É o ponto médio da hipotenusa de um triângulo retângulo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 119,
      j: 0,
      t: 'proporcao',
      kind: 'justification',
      rubric: [
        'Distingue comprimento e área.',
        'Apresenta uma demonstração ou decomposição.',
        'Explica o fator quadrático.',
      ],
      q: 'Uma figura é ampliada com todos os comprimentos dobrados. Um colega diz que a área também dobra. Mostre se isso é correto e explique.',
      o: [],
      e: 'Não: a área quadruplica. Um retângulo de lados x,y passa a 2x,2y e sua área vira 4xy; a decomposição em unidades quadradas mostra o mesmo fator.',
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
      limit: 4000,
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 6,
      j: 9,
      t: '6',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: nomear o que se usa em cada passo.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que dois triângulos semelhantes com razão 3 têm áreas na razão 9.',
      o: [],
      e: 'Se a razão de semelhança é 3, cada lado do maior é 3 vezes o correspondente do menor, e a altura correspondente também é 3 vezes maior. A área é base vezes altura dividido por 2, então fica 3 × 3 = 9 vezes maior.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [],
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'Construa retângulos semelhantes. Multiplique cada comprimento pelo mesmo fator. Qual é a área da imagem? Justifique por que a razão das áreas é o quadrado do fator.',
      o: [],
      hint: 'Use decimal ou fração; arredonde para 4 casas quando necessário.',
      lab: {
        x: 2,
        y: 1,
        tx: 2,
        ty: -1,
        turns: 1,
        axis: 'vertical',
        secondReflection: false,
        figure: 'quadrado',
        axisAngle: 45,
        scale: 2,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 4,
      },
      label: 'Área do retângulo resultante',
    },
    {
      hints: [],
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'Construa retângulos semelhantes. Multiplique cada comprimento pelo mesmo fator. Qual é a área da imagem? Justifique por que a razão das áreas é o quadrado do fator.',
      o: [],
      hint: 'Use decimal ou fração; arredonde para 4 casas quando necessário.',
      lab: {
        x: 3,
        y: 2,
        tx: 2,
        ty: -1,
        turns: 2,
        axis: 'vertical',
        secondReflection: false,
        figure: 'retangulo',
        axisAngle: 45,
        scale: 3,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 5,
      },
      label: 'Área do retângulo resultante',
      transfer: true,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 71,
      j: 0,
      t: 'semelhanca',
      kind: 'justification',
      rubric: [
        'Justifica semelhança.',
        'Identifica razão dos lados.',
        'Aplica razão quadrática às áreas.',
      ],
      q: 'Em um triângulo, um segmento une os pontos médios de dois lados. Explique por que o triângulo menor tem um quarto da área do maior.',
      o: [],
      e: 'O segmento é paralelo ao terceiro lado; os triângulos são semelhantes com razão linear 1/2. A razão de áreas é (1/2)²=1/4.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 70,
      j: 0,
      t: 'circulo',
      kind: 'justification',
      rubric: [
        'Usa as duas relações corretas.',
        'Identifica fator linear e quadrático.',
        'Distingue as grandezas e unidades.',
      ],
      q: 'O raio de um círculo dobra. Compare o comprimento da circunferência e a área e explique por que os fatores são diferentes.',
      o: [],
      e: 'Comprimento dobra: 2π·2r=2(2πr). Área quadruplica: π(2r)²=4πr².',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 88,
      j: 0,
      t: 'trigonometria',
      kind: 'justification',
      rubric: [
        'Usa o ângulo entre os lados.',
        'Demonstra um limite superior.',
        'Exibe a configuração que atinge o limite.',
      ],
      q: 'Dois lados de um triângulo medem 5 e 7. Qual é a maior área possível? Justifique e diga quando ocorre.',
      o: [],
      e: 'A=5·7·senθ/2≤35/2. O máximo é 17,5, quando o ângulo entre os lados é 90°.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Marque a superfície contada e explique a unidade quadrada.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 131,
      j: 0,
      t: 'area',
      kind: 'justification',
      rubric: [
        'Usa altura perpendicular.',
        'Apresenta composição ou decomposição válida.',
        'Conclui a razão de metade.',
      ],
      q: 'Um triângulo e um retângulo têm a mesma base e a mesma altura perpendicular. Compare suas áreas e explique usando uma composição.',
      o: [],
      e: 'O triângulo tem metade da área do retângulo. Duas cópias congruentes do triângulo formam um paralelogramo com essa base e altura; a área total é base×altura.',
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 144,
      j: 0,
      t: 'extremos',
      kind: 'justification',
      rubric: [
        'Distingue exemplo de prova do mínimo.',
        'Esgota os pares ou prova limite.',
        'Mantém o domínio de lados inteiros.',
      ],
      q: 'Encontrar uma montagem de perímetro 14 com doze quadradinhos prova que 14 é o menor perímetro de um retângulo de lados inteiros? O que falta conferir?',
      o: [],
      e: 'É preciso examinar todos os pares de fatores de doze ou provar um limite. Os pares 1×12, 2×6, 3×4 esgotam os retângulos, com perímetros 26,16,14.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [],
      i: 13,
      j: 0,
      t: '13',
      kind: 'justification',
      rubric: [
        'Medidas e escala registradas com unidades (0–2)',
        'Duas decomposições corretas e bem justificadas (0–3)',
        'Comparação com a contagem na malha (0–2)',
        'Discussão das fontes de erro (0–1)',
      ],
      q: 'Meça um cômodo da casa, ou o pátio da escola, e desenhe a planta em escala numa folha quadriculada. Calcule a área de dois jeitos diferentes, compare os resultados e estime o erro da medida.\n\nMeça os lados com trena ou com passos de tamanho conhecido e desenhe a planta em escala, anotando a escala usada.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 13,
      j: 1,
      t: '13',
      kind: 'justification',
      rubric: [
        'Medidas e escala registradas com unidades (0–2)',
        'Duas decomposições corretas e bem justificadas (0–3)',
        'Comparação com a contagem na malha (0–2)',
        'Discussão das fontes de erro (0–1)',
      ],
      q: 'Meça um cômodo da casa, ou o pátio da escola, e desenhe a planta em escala numa folha quadriculada. Calcule a área de dois jeitos diferentes, compare os resultados e estime o erro da medida.\n\nCalcule a área dividindo a planta em retângulos e triângulos e, depois, tirando partes de um retângulo maior que a contém.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [],
      i: 13,
      j: 2,
      t: '13',
      kind: 'justification',
      rubric: [
        'Medidas e escala registradas com unidades (0–2)',
        'Duas decomposições corretas e bem justificadas (0–3)',
        'Comparação com a contagem na malha (0–2)',
        'Discussão das fontes de erro (0–1)',
      ],
      q: 'Meça um cômodo da casa, ou o pátio da escola, e desenhe a planta em escala numa folha quadriculada. Calcule a área de dois jeitos diferentes, compare os resultados e estime o erro da medida.\n\nCompare as duas contas com a contagem de quadradinhos da folha e explique de onde vêm as diferenças.',
      o: [],
      e: 'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
      limit: 4000,
    },
    {
      hints: [
        'Separe os dados da pergunta antes de calcular.',
        'Retome a ideia da missão. Se há mais objetos que gavetas, alguma gaveta recebe dois.',
        'Confira cada etapa. A cor é o invariante: os cantos opostos têm a mesma cor, então sobram 32 casas de uma cor e 30 da outra, e cada dominó cobre uma casa de cada cor.',
      ],
      i: 1,
      j: 3,
      t: '1',
      kind: 'choice',
      q: 'Num tabuleiro 8 × 8 removem-se dois cantos opostos. É possível cobrir o resto com dominós 2 × 1?',
      o: [
        'Não: sobram 32 casas de uma cor e 30 da outra',
        'Sim: são 62 casas, e 31 dominós cobrem 62',
        'Depende da ordem em que os dominós são postos',
      ],
      hint: 'Separe os dados da pergunta antes de calcular.',
    },
    {
      hints: [
        'Declare primeiro a relação que você vai usar.',
        'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
        'Conclua retomando exatamente o que precisava ser explicado.',
      ],
      i: 2,
      j: 9,
      t: '2',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a estrutura lógica do argumento.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que retirar dois cantos opostos de um tabuleiro 8 × 8 impede a cobertura por dominós.',
      o: [],
      e: 'Pinte o tabuleiro como um tabuleiro de xadrez. Dois cantos opostos têm a mesma cor, digamos preta. Ficam 30 casas pretas e 32 brancas. Cada dominó cobre exatamente uma preta e uma branca, então 31 dominós cobririam 31 de cada cor. Como não há 31 pretas, a cobertura é impossível.',
      hint: 'Declare primeiro a relação que você vai usar.',
      limit: 800,
    },
    {
      hints: [
        'Identifique base, altura perpendicular e a grandeza pedida.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 89,
      j: 0,
      t: 'espacial',
      kind: 'justification',
      rubric: [
        'Aplica os dois fatores.',
        'Distingue área da base e altura.',
        'Explica a razão de volumes.',
      ],
      q: 'Um recipiente cilíndrico tem raio dobrado e altura reduzida à metade. Compare os volumes e explique.',
      o: [],
      e: 'Vnovo=π(2r)²(h/2)=2πr²h: o volume dobra.',
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
      limit: 4000,
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 90,
      j: 0,
      t: 'analitica3d',
      kind: 'justification',
      rubric: [
        'Substitui as coordenadas no plano.',
        'Distingue ausência de interseção e inclusão.',
        'Justifica para todo parâmetro.',
      ],
      q: 'Uma reta é (x,y,z)=(1,0,0)+t(1,1,0). Ela encontra o plano z=2? Justifique e explique o que aconteceria com o plano z=0.',
      o: [],
      e: 'Não encontra z=2 porque todos os pontos da reta têm z=0. No plano z=0, a reta inteira está contida.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      hints: [
        'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 133,
      j: 0,
      t: 'cubos',
      kind: 'justification',
      rubric: [
        'Constrói duas montagens sem cubos suspensos.',
        'Confere as duas projeções.',
        'Distingue informação de vista e contagem total.',
      ],
      q: 'Uma vista de frente mostra alturas 2 e 2; uma vista de lado também mostra 2 e 2. O alvo é uma base 2×2, sem cubos suspensos. As vistas obrigam a existência de oito cubos? Dê duas montagens e justifique.',
      o: [],
      e: 'Não. Quatro colunas de altura 2 usam oito cubos. Duas colunas de altura 2 em cantos diagonais e as outras vazias usam quatro e produzem as mesmas alturas máximas em cada vista.',
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
      limit: 4000,
    },
    {
      hints: [
        'Represente as quantidades e identifique a pergunta.',
        'Procure a relação que permanece ou organize os casos.',
      ],
      i: 149,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'Antes de montar, as peças têm, respectivamente, 11, 4, 3, 2, 2, 5 unidades. Quantas unidades há ao todo? Conte todas as camadas.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      hints: [
        'Procure os cantos e as bordas do alvo.',
        'Compare a peça escolhida em outra orientação.',
        'Nos sólidos, confira também uma vista diferente antes de concluir.',
      ],
      i: 149,
      j: 1,
      t: 'oficina-pecas',
      kind: 'pieces',
      q: 'Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',
      o: [],
      hint: 'Procure os cantos e as bordas do alvo.',
    },
    {
      hints: [
        'Teste um caso pequeno e registre sua estratégia.',
        'Explique por que a ideia funciona para todos os casos permitidos.',
      ],
      i: 149,
      j: 2,
      t: 'oficina-pecas',
      kind: 'justification',
      rubric: [
        'Constrói ou descreve dois exemplos válidos.',
        'Confere a mesma projeção frontal.',
        'Aponta uma informação que distingue os exemplos.',
      ],
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.',
      o: [],
      e: 'Sim. Uma fileira de dois cubos e duas fileiras idênticas colocadas uma atrás da outra têm a mesma vista frontal de altura um. Uma vista superior ou lateral pode revelar a profundidade.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
  ],
  games = [
    [
      'Códigos e bases',
      [0, 1, 2, 3],
      [4, 5, 6, 7, 8, 9],
      [10, 11, 12, 13],
      'O código 1101 na base 2 representa qual número na base 10?',
    ],
    [
      'Divisão e cortes',
      [14, 15, 16, 17, 18],
      [19, 20, 21, 22, 23],
      [24, 25, 26, 27],
      'Para cortar fitas de 42 e 56 cm sem sobras, qual é o maior comprimento comum?',
    ],
    [
      'Restos e saltos',
      [28, 29, 30, 31],
      [32, 33, 34, 35, 36],
      [37, 38, 39],
      'Um robô parte de 8 e só dá saltos de 6 para a frente ou para trás. Chega a 100?',
    ],
    [
      'Trocas e partes',
      [40, 41, 42, 43],
      [44, 45, 46, 47],
      [48, 49, 50, 51, 52],
      'Uma turma tem o triplo de alunos da outra. Quando 6 mudam da maior para a menor, ficam iguais. Quantos havia na menor?',
    ],
    [
      'Identidades',
      [53, 54, 55],
      [56, 57, 58, 59],
      [60, 61, 62, 63],
      'Se a + b = 8 e ab = 10, quanto vale a² + b²?',
    ],
    [
      'Raízes sob teste',
      [64, 65, 66, 67, 68],
      [69, 70, 71, 72, 73, 74],
      [75, 76, 77, 78, 79],
      'Na equação √(x+2) = x, a raiz −1 da equação elevada ao quadrado serve?',
    ],
    [
      'Intervalos e sinais',
      [80, 81, 82],
      [83, 84, 85],
      [86, 87, 88, 89],
      'Em que intervalo x² − 9 é estritamente negativo?',
    ],
    [
      'Sistemas e fatores',
      [90, 91, 92],
      [93, 94, 95, 96],
      [97, 98, 99, 100],
      'Uma equipe dividiu x² = 8x por x. Que solução perdeu?',
    ],
    [
      'Máquinas de funções',
      [101, 102, 103],
      [104, 105, 106],
      [107, 108, 109],
      'Se f(x) = 2x e g(x) = x + 3, quanto vale f(g(4))?',
    ],
    [
      'Decisões e modelos',
      [110, 111, 112, 113],
      [114, 115, 116, 117],
      [118, 119, 120, 121, 122, 123],
      'Um aluguel custa R$ 20 mais R$ 3 por hora. Outro custa R$ 8 mais R$ 5 por hora. Em que duração empatam?',
    ],
    [
      'Prever padrões',
      [124, 125, 126, 127],
      [128, 129, 130, 131, 132],
      [133, 134, 135, 136],
      'Os três termos 1, 2 e 4 obrigam o próximo a ser 8?',
    ],
    [
      'Camadas e somas',
      [137, 138, 139, 140, 141, 142],
      [143, 144, 145],
      [146, 147, 148, 149],
      'Uma soma de ímpares até o termo de posição n forma n². Quanto acrescentar para chegar a (n+1)²?',
    ],
    [
      'Indução e limites',
      [150, 151, 152, 153],
      [154, 155, 156, 157],
      [158, 159, 160, 161],
      'Alguém provou apenas que P(n) implica P(n+1). Isso prova P(n) para todo n maior ou igual a 1?',
    ],
    [
      'Dividir para resolver',
      [162, 163, 164, 165],
      [166, 167, 168, 169],
      [170, 171, 172, 173],
      'Em um tabuleiro 16 × 16 com uma casa removida, quantas peças de três casas são necessárias?',
    ],
    [
      'Conjecturas',
      [174, 175, 176, 177],
      [178, 179, 180],
      [181, 182, 183],
      'A expressão n² + n + 11 é prima para todo inteiro não negativo?',
    ],
    [
      'Ordem e repetição',
      [184, 185, 186, 187, 188],
      [189, 190, 191, 192],
      [193, 194, 195, 196, 197],
      'Quantas palavras distintas são possíveis reorganizando as letras de CASA?',
    ],
    [
      'Rotas e grupos',
      [198, 199, 200, 201],
      [202, 203, 204, 205, 206],
      [207, 208, 209, 210],
      'Em uma malha, uma rota mínima usa três passos para a direita e dois para cima. Quantas rotas há?',
    ],
    [
      'Garantias',
      [211, 212, 213, 214],
      [215, 216, 217, 218],
      [219, 220, 221, 222],
      'Quantas mensagens garantem que ao menos quatro chegaram no mesmo dia da semana?',
    ],
    [
      'Eventos e conjuntos',
      [223, 224, 225, 226, 227],
      [228, 229, 230, 231],
      [232, 233, 234, 235, 236],
      'Em uma amostra, 60% usam A, 50% usam B e 20% usam ambos. Qual parcela usa ao menos um?',
    ],
    [
      'Risco e retorno',
      [237, 238],
      [239, 240],
      [241, 242],
      'Um jogo cobra R$ 2 e paga R$ 9 em um terço das rodadas. Qual é o ganho líquido esperado por rodada?',
    ],
    [
      'Provas por casos',
      [243, 244, 245, 246],
      [247, 248, 249, 250, 251],
      [252, 253, 254, 255, 256, 257],
      'Para provar que n(n+1) é par, basta separar n par e n ímpar?',
    ],
    [
      'Lógica em revisão',
      [258, 259, 260, 261],
      [262, 263, 264, 265],
      [266, 267, 268, 269, 270],
      'Se estudar implica aprender, e alguém aprendeu, isso garante que estudou?',
    ],
    [
      'Argumentos na figura',
      [271, 272, 273, 274, 275],
      [276, 277, 278, 279, 280, 281],
      [282, 283, 284, 285, 286],
      'Um triângulo com lados 5, 12 e 13 é retângulo?',
    ],
    [
      'Escalas e áreas',
      [287, 288, 289, 290, 291],
      [292, 293, 294, 295],
      [296, 297, 298, 299, 300],
      'Uma planta passa de 1:100 para 1:50. Como fica a área desenhada do mesmo cômodo?',
    ],
    [
      'Oficina 3D',
      [301, 302, 303],
      [304, 305],
      [306],
      'Duas maquetes têm a mesma vista frontal. É possível que uma tenha o dobro do volume da outra?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-divide"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="6" r="1" />\n  <line x1="5" x2="19" y1="12" y2="12" />\n  <circle cx="12" cy="18" r="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-footprints"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0" />\n  <path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0" />\n  <path d="M16 17h4" />\n  <path d="M4 13h4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-arrow-left-right"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M8 3 4 7l4 4" />\n  <path d="M4 7h16" />\n  <path d="m16 21 4-4-4-4" />\n  <path d="M20 17H4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-equal"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <line x1="5" x2="19" y1="9" y2="9" />\n  <line x1="5" x2="19" y1="15" y2="15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-radical"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 12h3.28a1 1 0 0 1 .948.684l2.298 7.934a.5.5 0 0 0 .96-.044L13.82 4.771A1 1 0 0 1 14.792 4H21" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-between-horizontal-start"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="13" height="7" x="8" y="3" rx="1" />\n  <path d="m2 9 3 3-3 3" />\n  <rect width="13" height="7" x="8" y="14" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-waypoints"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m10.586 5.414-5.172 5.172" />\n  <path d="m18.586 13.414-5.172 5.172" />\n  <path d="M6 12h12" />\n  <circle cx="12" cy="20" r="2" />\n  <circle cx="12" cy="4" r="2" />\n  <circle cx="20" cy="12" r="2" />\n  <circle cx="4" cy="12" r="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-workflow"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-no-axes-combined"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 16v5" />\n  <path d="M16 14.639V21" />\n  <path d="M20 10.656V21" />\n  <path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15" />\n  <path d="M4 18.463V21" />\n  <path d="M8 14.656V21" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-repeat"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m17 2 4 4-4 4" />\n  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />\n  <path d="m7 22-4-4 4-4" />\n  <path d="M21 13v1a4 4 0 0 1-4 4H3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-trending-up"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 7h6v6" />\n  <path d="m22 7-8.5 8.5-5-5L2 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layout-grid"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="7" height="7" x="3" y="3" rx="1" />\n  <rect width="7" height="7" x="14" y="3" rx="1" />\n  <rect width="7" height="7" x="14" y="14" rx="1" />\n  <rect width="7" height="7" x="3" y="14" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scan-search"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />\n  <circle cx="12" cy="12" r="3" />\n  <path d="m16 16-1.9-1.9" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-shuffle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m18 14 4 4-4 4" />\n  <path d="m18 2 4 4-4 4" />\n  <path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" />\n  <path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" />\n  <path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-inbox"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />\n  <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-component"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M15.536 11.293a1 1 0 0 0 0 1.414l2.376 2.377a1 1 0 0 0 1.414 0l2.377-2.377a1 1 0 0 0 0-1.414l-2.377-2.377a1 1 0 0 0-1.414 0z" />\n  <path d="M2.297 11.293a1 1 0 0 0 0 1.414l2.377 2.377a1 1 0 0 0 1.414 0l2.377-2.377a1 1 0 0 0 0-1.414L6.088 8.916a1 1 0 0 0-1.414 0z" />\n  <path d="M8.916 17.912a1 1 0 0 0 0 1.415l2.377 2.376a1 1 0 0 0 1.414 0l2.377-2.376a1 1 0 0 0 0-1.415l-2.377-2.376a1 1 0 0 0-1.414 0z" />\n  <path d="M8.916 4.674a1 1 0 0 0 0 1.414l2.377 2.376a1 1 0 0 0 1.414 0l2.377-2.376a1 1 0 0 0 0-1.414l-2.377-2.377a1 1 0 0 0-1.414 0z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-dices"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="12" height="12" x="2" y="10" rx="2" ry="2" />\n  <path d="m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6" />\n  <path d="M6 18h.01" />\n  <path d="M10 14h.01" />\n  <path d="M15 6h.01" />\n  <path d="M18 9h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-split"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 3h5v5" />\n  <path d="M8 3H3v5" />\n  <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />\n  <path d="m15 9 6-6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-messages-square"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />\n  <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [0, 0, 2],
        [0, 1, 0],
        [0, 1, 1],
        [1, 0, 0],
        [1, 1, 0],
        [1, 1, 1],
        [2, 0, 0],
        [2, 1, 0],
        [2, 1, 1],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 1],
        [2, 0, 1],
      ],
    },
    {
      id: 'p3',
      nome: 'Peça 3',
      cor: '#a34a00',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
      ],
    },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    },
    {
      id: 'p5',
      nome: 'Peça 5',
      cor: '#0b7a3e',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    },
    {
      id: 'p6',
      nome: 'Peça 6',
      cor: '#a3271f',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, 1],
        [1, 1, 1],
        [2, 0, 0],
      ],
    },
  ],
  bridges = [
    [
      'O código 1101 na base 2 representa qual número na base 10?',
      '13',
      '11',
      'As posições ocupadas valem 8, 4 e 1.',
    ],
    [
      'Para cortar fitas de 42 e 56 cm sem sobras, qual é o maior comprimento comum?',
      '14 cm',
      '7 cm',
      'Um divisor comum também divide 56 − 42, e 14 divide as duas medidas.',
    ],
    [
      'Um robô parte de 8 e só dá saltos de 6 para a frente ou para trás. Chega a 100?',
      'Não',
      'Sim',
      'O deslocamento 92 deixa resto 2 ao dividir por 6.',
    ],
    [
      'Uma turma tem o triplo de alunos da outra. Quando 6 mudam da maior para a menor, ficam iguais. Quantos havia na menor?',
      '6',
      '12',
      'A diferença inicial era 12, o dobro do tamanho da menor.',
    ],
    [
      'Se a + b = 8 e ab = 10, quanto vale a² + b²?',
      '44',
      '54',
      'Do quadrado da soma, retiramos duas vezes o produto.',
    ],
    [
      'Na equação √(x+2) = x, a raiz −1 da equação elevada ao quadrado serve?',
      'Não',
      'Sim',
      'A raiz quadrada é não negativa e o lado direito seria negativo.',
    ],
    [
      'Em que intervalo x² − 9 é estritamente negativo?',
      ']−3; 3[',
      '[−3; 3]',
      'Entre as raízes os fatores têm sinais opostos. Nas raízes o valor é zero.',
    ],
    [
      'Uma equipe dividiu x² = 8x por x. Que solução perdeu?',
      '0',
      '8',
      'A divisão excluiu x = 0, que satisfaz a igualdade original.',
    ],
    [
      'Se f(x) = 2x e g(x) = x + 3, quanto vale f(g(4))?',
      '14',
      '11',
      'Primeiro calculamos 4 + 3, depois dobramos o resultado.',
    ],
    [
      'Um aluguel custa R$ 20 mais R$ 3 por hora. Outro custa R$ 8 mais R$ 5 por hora. Em que duração empatam?',
      '6 horas',
      '4 horas',
      'A vantagem de R$ 12 diminui R$ 2 por hora.',
    ],
    [
      'Os três termos 1, 2 e 4 obrigam o próximo a ser 8?',
      'Não',
      'Sim',
      'Dobrar dá 8, mas somar 1, depois 2, depois 3 dá 7.',
    ],
    [
      'Uma soma de ímpares até o termo de posição n forma n². Quanto acrescentar para chegar a (n+1)²?',
      '2n + 1',
      '2n',
      'A diferença entre os quadrados inclui o canto das duas novas bordas.',
    ],
    [
      'Alguém provou apenas que P(n) implica P(n+1). Isso prova P(n) para todo n maior ou igual a 1?',
      'Não',
      'Sim',
      'O passo propaga uma verdade, mas ainda é preciso estabelecer um caso inicial.',
    ],
    [
      'Em um tabuleiro 16 × 16 com uma casa removida, quantas peças de três casas são necessárias?',
      '85',
      '84',
      'São 255 casas livres. Cada peça ocupa três casas.',
    ],
    [
      'A expressão n² + n + 11 é prima para todo inteiro não negativo?',
      'Não',
      'Sim',
      'Para n = 10 o resultado é 121, que é 11².',
    ],
    [
      'Quantas palavras distintas são possíveis reorganizando as letras de CASA?',
      '12',
      '24',
      'Cada arranjo é contado duas vezes se distinguirmos os dois As.',
    ],
    [
      'Em uma malha, uma rota mínima usa três passos para a direita e dois para cima. Quantas rotas há?',
      '10',
      '5',
      'Basta escolher duas das cinco posições para os passos para cima.',
    ],
    [
      'Quantas mensagens garantem que ao menos quatro chegaram no mesmo dia da semana?',
      '22',
      '21',
      'Com 21 ainda cabem três por dia. A próxima força uma quarta.',
    ],
    [
      'Em uma amostra, 60% usam A, 50% usam B e 20% usam ambos. Qual parcela usa ao menos um?',
      '90%',
      '110%',
      'Ao somar os dois grupos, a interseção foi contada duas vezes.',
    ],
    [
      'Um jogo cobra R$ 2 e paga R$ 9 em um terço das rodadas. Qual é o ganho líquido esperado por rodada?',
      'R$ 1',
      'R$ 3',
      'O prêmio médio é R$ 3 e o custo de R$ 2 ocorre sempre.',
    ],
    [
      'Para provar que n(n+1) é par, basta separar n par e n ímpar?',
      'Sim',
      'Não',
      'Todo inteiro está em um dos casos e em cada caso há um fator par.',
    ],
    [
      'Se estudar implica aprender, e alguém aprendeu, isso garante que estudou?',
      'Não',
      'Sim',
      'A premissa admite que se aprenda por outra via.',
    ],
    [
      'Um triângulo com lados 5, 12 e 13 é retângulo?',
      'Sim',
      'Não',
      'A soma dos quadrados de 5 e 12 é 13². Vale a recíproca de Pitágoras.',
    ],
    [
      'Uma planta passa de 1:100 para 1:50. Como fica a área desenhada do mesmo cômodo?',
      'Quadruplica',
      'Duplica',
      'Cada dimensão desenhada dobra, e a área é produto de duas dimensões.',
    ],
    [
      'Duas maquetes têm a mesma vista frontal. É possível que uma tenha o dobro do volume da outra?',
      'Sim',
      'Não',
      'É possível duplicar todas as fileiras em profundidade sem mudar o perfil.',
    ],
  ],
  prompts = [
    'Compare o peso de uma posição com o da posição à direita.',
    'Teste a maior medida possível e justifique por que nenhuma maior serve.',
    'Identifique o que permanece constante depois de um movimento.',
    'Compare o total e a diferença antes e depois de uma troca.',
    'Teste a identidade com números pequenos antes de generalizar.',
    'Substitua cada candidato na equação original.',
    'Teste um ponto de cada região e examine as fronteiras.',
    'Registre as condições de validade antes de simplificar.',
    'Acompanhe a saída de uma operação até a entrada da próxima.',
    'Explicite as unidades e diga até quando o modelo é confiável.',
    'Crie uma segunda regra que coincida no início e divirja depois.',
    'Isole a camada que transforma um caso no seguinte.',
    'Separe o que foi verificado do que foi assumido no passo.',
    'Descreva os subproblemas menores que aparecem após o primeiro movimento.',
    'Procure o menor exemplo que possa derrubar a afirmação.',
    'Explique quais trocas criam resultados novos.',
    'Escolha uma maneira de registrar cada resultado uma única vez.',
    'Construa o maior exemplo que ainda evita a condição desejada.',
    'Nomeie os casos que pertencem aos dois eventos.',
    'Distinga a média de muitas rodadas do resultado de uma rodada.',
    'Explique por que a lista de casos cobre todo o domínio.',
    'Procure uma situação em que a premissa seja verdadeira e a conclusão falhe.',
    'Diga qual propriedade sustenta a conclusão sem depender da aparência.',
    'Compare uma dimensão linear e uma superfície na mesma mudança de escala.',
    'Compare duas vistas e indique qual informação sobre a profundidade ficou oculta.',
  ],
  compareIdeas = prompts,
  explainFinal = prompts,
  reasons = [
    [
      'As posições ocupadas valem 8, 4 e 1.',
      'Cada algarismo 1 vale a mesma coisa.',
      'Basta somar as duas primeiras posições.',
    ],
    [
      'Um divisor comum também divide 56 − 42, e 14 divide as duas medidas.',
      'O menor divisor primo é sempre a melhor escolha.',
      'Um divisor de 56 sempre serve para 42.',
    ],
    [
      'O deslocamento 92 deixa resto 2 ao dividir por 6.',
      'Os dois números são pares, então basta continuar.',
      'Qualquer quantidade de saltos muda o resto.',
    ],
    [
      'A diferença inicial era 12, o dobro do tamanho da menor.',
      'Só a maior mudou de tamanho.',
      'A soma das duas turmas diminuiu em 6.',
    ],
    [
      'Do quadrado da soma, retiramos duas vezes o produto.',
      'O produto aparece uma única vez na expansão.',
      'A soma dos quadrados é o quadrado da soma.',
    ],
    [
      'A raiz quadrada é não negativa e o lado direito seria negativo.',
      'Elevar ao quadrado preserva qualquer igualdade nos dois sentidos.',
      'Todo valor inteiro é válido no domínio.',
    ],
    [
      'Entre as raízes os fatores têm sinais opostos. Nas raízes o valor é zero.',
      'O sinal estrito inclui os pontos onde a expressão zera.',
      'O quadrado é negativo entre −3 e 3.',
    ],
    [
      'A divisão excluiu x = 0, que satisfaz a igualdade original.',
      'Só se pode cancelar um número positivo.',
      'O fator que sobra após cancelar x é sempre zero.',
    ],
    [
      'Primeiro calculamos 4 + 3, depois dobramos o resultado.',
      'A ordem nunca altera uma composição.',
      'Somamos três depois de aplicar a função externa.',
    ],
    [
      'A vantagem de R$ 12 diminui R$ 2 por hora.',
      'Só a tarifa por hora importa.',
      'Dividimos a diferença inicial pelo preço maior.',
    ],
    [
      'Dobrar dá 8, mas somar 1, depois 2, depois 3 dá 7.',
      'Todo padrão crescente é geométrico.',
      'Três pontos determinam qualquer sequência.',
    ],
    [
      'A diferença entre os quadrados inclui o canto das duas novas bordas.',
      'Duas bordas de n casas bastam para fechar o canto.',
      'A diferença entre quadrados é constante.',
    ],
    [
      'O passo propaga uma verdade, mas ainda é preciso estabelecer um caso inicial.',
      'A implicação torna a hipótese automaticamente verdadeira.',
      'Um passo vale como teste de todos os casos iniciais.',
    ],
    [
      'São 255 casas livres. Cada peça ocupa três casas.',
      'A casa removida elimina uma linha inteira.',
      'Cada quadrante perde quatro casas.',
    ],
    [
      'Para n = 10 o resultado é 121, que é 11².',
      'Os dez primeiros valores bastam para demonstrar a regra.',
      'Somar um primo sempre gera outro primo.',
    ],
    [
      'Cada arranjo é contado duas vezes se distinguirmos os dois As.',
      'Cada posição tem quatro opções independentes.',
      'Letras repetidas sempre podem ser ignoradas.',
    ],
    [
      'Basta escolher duas das cinco posições para os passos para cima.',
      'Cada rota é identificada só pelo primeiro passo.',
      'O número de rotas coincide com o número de passos.',
    ],
    [
      'Com 21 ainda cabem três por dia. A próxima força uma quarta.',
      'A média três garante que uma caixa tenha quatro.',
      'Só precisamos preencher um dia por vez.',
    ],
    [
      'Ao somar os dois grupos, a interseção foi contada duas vezes.',
      'Quem usa dois serviços deve entrar duas vezes no total de pessoas.',
      'A interseção sempre é metade do menor grupo.',
    ],
    [
      'O prêmio médio é R$ 3 e o custo de R$ 2 ocorre sempre.',
      'Só há custo quando o prêmio é recebido.',
      'O prêmio médio já desconta a entrada.',
    ],
    [
      'Todo inteiro está em um dos casos e em cada caso há um fator par.',
      'Somente números positivos têm paridade.',
      'Testar dois números substitui a análise dos dois casos.',
    ],
    [
      'A premissa admite que se aprenda por outra via.',
      'Podemos sempre trocar a hipótese pela conclusão.',
      'Uma conclusão verdadeira verifica todas as premissas.',
    ],
    [
      'A soma dos quadrados de 5 e 12 é 13². Vale a recíproca de Pitágoras.',
      'O maior lado é ímpar.',
      'O desenho parece formar um canto reto.',
    ],
    [
      'Cada dimensão desenhada dobra, e a área é produto de duas dimensões.',
      'Uma área é ampliada como se fosse uma linha.',
      'A área real do cômodo dobra.',
    ],
    [
      'É possível duplicar todas as fileiras em profundidade sem mudar o perfil.',
      'Uma vista mostra necessariamente todas as camadas.',
      'Altura e largura definem qualquer volume.',
    ],
  ]
function menu() {
  postToApp({ type: 'stopNarration' })
  if (library.open) library.close()
  const home = get('trail'),
    recent = book.recent?.[0]
  const total = games.reduce((n, _, g) => n + totalDone(g), 0)
  const next = recent != null && isActive(recent) ? recent : games.findIndex((_, j) => isActive(j))
  const focus = next < 0 ? (recent ?? 24) : next
  const action = next < 0 ? 'Refazer' : book.last[focus] ? 'Continuar' : 'Começar'
  get('play').hidden = true
  home.hidden = false
  document.body.dataset.theme = 0
  if (location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Visionário · Avançado</strong><h1>Mapa de atividades</h1></div>
 <button id="goMap" onclick="resumeGame(${focus})"><img src="${pics[next < 0 ? 2 : 1]}" alt=""><span>${next < 0 ? 'Rever · ' + (focus + 1) : action + ' · ' + (focus + 1)}<br><b>${games[focus][0]}</b></span>➜</button>
 <div class="score" aria-label="${total} de 75 estrelas"><span>★</span> ${total} / 75</div>
 <button class="mapAudio" onclick="readMap()" aria-label="Ouvir" ${narracao ? '' : 'hidden'}>${get('audio').innerHTML}</button></div>
 <div class="isles">${islands
   .map(
     (
       name,
       k,
     ) => `<section data-theme="${k}" aria-label="${name}"><h2>${name}</h2><div class="route">
 <svg class="road" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"><path d="M10 56 Q20 20 30 40 T50 56 T70 40 Q80 22 90 56" fill="none" stroke="var(--edge)" stroke-width="5" stroke-dasharray="5 10" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
 ${games
   .slice(k * 5, k * 5 + 5)
   .map(([title, ...sets], idx) => {
     const j = k * 5 + idx
     return `<button class="stop" aria-label="${j + 1}. ${title}, ${totalDone(j)} de 3 estrelas" ${j === next ? 'aria-current="step"' : ''} onclick="resumeGame(${j})">
 <span class="disc">${mapIcons[j]}<b>${j + 1}</b><span class="mapStars">${sets
   .slice(0, 3)
   .map(
     (ids) =>
       '<i class="' +
       (ids.every(complete) ? 'earned' : ids.some(complete) ? 'partial' : '') +
       '">★</i>',
   )
   .join('')}</span></span><span>${title}</span></button>`
   })
   .join('')}</div></section>`,
   )
   .join('')}</div><div class="mapFoot"></div>`
  finishFlags()
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game]?.focus({ preventScroll: true })
}
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Números e relações',
    'Álgebra e funções',
    'Sequências e indução',
    'Contagem e risco',
    'Provas e geometria',
  ],
  library = get('library')
let port,
  narracao = false
const activeLabs = new Set()
function postToApp(message) {
  port.postMessage(message)
}
let book = { last: {}, done: {}, notes: {}, draft: {} },
  mapY = 0,
  game = -1,
  id,
  D,
  S,
  ans,
  ready,
  tip,
  detail,
  options,
  win = false,
  review = false

const complete = (k) => !!book.done[k],
  rounds = (g) => games[g].slice(1, 4),
  totalDone = (g) => rounds(g).filter((r) => r.every(complete)).length,
  all = (g) => rounds(g).flat(),
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;')
function save() {
  if (game >= 0 && id != null) book.draft[id] = { S, ans, review: !!review && !win }
  postToApp({ type: 'save', book })
}
function say(t) {
  if (narracao) postToApp({ type: 'narrate', text: t.slice(0, 2000) })
}
function readMap() {
  say(
    'Matemática. Visionário. Avançado. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
}
function speak(one) {
  readQuestion(one)
}
function msg(s, p = 0) {
  get('normal').textContent = D.q
  const f = get('feedback')
  f.hidden = s === D.q
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  updateSpeech()
  get('zappy').src = pics[p]
}
function repeatQ() {
  msg(D.q, 1)
}
let replay = false,
  redone = new Set(),
  fresh = new Set()
book.retests ??= {}
function isActive(g) {
  return totalDone(g) < 3 || !!book.retests[g] || !book.notes[g]?.solved
}
function storeReplay() {
  if (replay) book.retests[game] = { done: [...redone], visited: [...fresh] }
}
function revisit(k) {
  enter(k, replay && !fresh.has(k))
}

function passed(k) {
  return replay ? redone.has(k) : complete(k)
}
function jump(j) {
  const cases = rounds(game)[j]
  if (cases.includes(id)) return
  const k = cases.find((x) => !passed(x)) ?? cases[0]
  revisit(k)
  get('progress').querySelectorAll('button')[j].focus({ preventScroll: true })
}
function resumeGame(g) {
  if (!get('trail').hidden) mapY = get('trail').scrollTop
  game = g
  const session = book.retests[g]
  replay = !!session
  redone = new Set(session?.done)
  fresh = new Set(session?.visited)
  const saved = book.last[g]?.id,
    first = all(g).includes(saved) && !passed(saved) ? saved : all(g).find((k) => !passed(k))
  if (first == null) {
    enter(all(g).at(-1))
    win = true
    review = false
    draw()
    diary(true)
  } else revisit(first)
}
function replayGame() {
  replay = true
  redone.clear()
  fresh.clear()
  enter(all(game)[0], true)
}
function lastStep() {
  return all(game).every(passed)
}
function proceed() {
  if (lastStep()) return diary(true)
  const list = all(game)
  revisit(
    list
      .slice(list.indexOf(id) + 1)
      .concat(list)
      .find((k) => !passed(k)),
  )
}
function enter(k, reset = false) {
  postToApp({ type: 'stopNarration' })
  library.close()
  id = k
  D = data[k]
  if (replay) {
    fresh.add(id)
    storeReplay()
  }
  const draft = reset ? null : book.draft[k]
  S = draft?.S || initialBoard(k, reset)
  if (!draft) delete S.reviewed
  ans = draft?.ans ?? ''
  win = false
  review = !!draft?.review && openQ()
  book.last[game] = { id }
  book.recent = [game]
  save()
  get('trail').hidden = true
  get('play').hidden = false
  get('play').classList.remove('showMore')
  document.body.dataset.theme = Math.floor(game / 5)
  get('no').textContent = game + 1
  get('nameTitle').textContent = games[game][0]
  get('play').classList.remove('dense')
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
  if (review) focusReview()
  mobileCheck()
  get('normal').setAttribute('tabindex', '-1')
  get('normal').focus({ preventScroll: true })
}
function again() {
  resetTest()
}
function openBox(html) {
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button>' +
    html +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
function adult() {
  openBox(
    '<h2>Trabalho em dupla</h2><p>Em dupla, uma pessoa propõe um plano e outra verifica se ele atende às condições. Invertam os papéis no segundo teste. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Missão da equipe</h3><p>' +
      games[game][4] +
      '</p><p>' +
      all(game).filter(complete).length +
      ' de ' +
      all(game).length +
      ' etapas concluídas. As explicações abertas são autoavaliadas. Os registros ficam neste navegador.</p><button onclick="library.close()">Voltar</button>',
  )
}
function restoreBackup() {
  const n = book.notes[game]
  if (n?.backup?.id === id) {
    book.draft[id] = structuredClone(n.backup)
    delete n.backup
    enter(id)
  }
}
function restoreTest(j) {
  const r = book.notes[game].tests[j]
  if (r.id !== id) return
  book.draft[r.id] = structuredClone(r)
  enter(r.id)
  msg('Teste ' + letters[j] + ' reaberto. Você pode alterar os valores.')
}
function diary(end = false) {
  book.notes[game] ??= {}
  const n = book.notes[game]
  openBox(
    '<h2>' +
      (end ? 'Desafio final' : 'Diário de testes') +
      '</h2><p>' +
      games[game][0] +
      '</p>' +
      (end ? '' : brief()) +
      (end ? bridge() + '<details><summary>Consultar o diário de testes</summary>' : '') +
      '<div id=records>' +
      snapshots() +
      '</div>' +
      [
        'O que quero testar e qual resultado espero?',
        'O que mudei entre os testes?',
        'Que evidência sustenta minha escolha? Que apoio usei?',
      ]
        .map(
          (t, j) =>
            '<label>' +
            t +
            '<textarea maxlength="750" oninput="book.notes[game][' +
            j +
            ']=this.value;save()">' +
            esc(n[j]) +
            '</textarea></label>',
        )
        .join('') +
      '<small>Registro opcional neste navegador. Você também pode explicar em voz alta.</small>' +
      (end ? '</details>' : '') +
      reportLink() +
      '<div class="flex"><button onclick="library.close();' +
      (end ? 'menu()' : '') +
      '">' +
      (end ? 'Mapa' : 'Voltar ao teste') +
      '</button>' +
      (end ? '<button onclick="solveAgain()">Refazer</button>' : '') +
      (end && game < 24
        ? '<button class="purple" onclick="library.close();resumeGame(game+1)">Próximo jogo →</button>'
        : '') +
      '</div>',
  )
  if (end) syncFinal()
}
function openLab() {
  if (activeLabs.has(id)) postToApp({ type: 'lab', id })
}
function draw() {
  options = D.o
  ready = ''
  tip = ''
  detail = (win && S.labFeedback) || D.e || ''
  let art = desk()
  if (D.i === 149 && D.j === 1 && !win) art += pieceButtons()
  if (D.i === 149 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
    art += flex(btn(S.rot ? 'Vista inicial' : 'Girar 180°', 'edit({rot:!S.rot})', S.rot))
  const r = rounds(game),
    idx = r.findIndex((a) => a.includes(id)),
    list = r[idx]
  get('progress').innerHTML =
    '<div class="stars" role="group" aria-label="Rodada ' +
    (idx + 1) +
    ' de 3">' +
    r
      .map(
        (a, j) =>
          '<button type="button" onclick="jump(' +
          j +
          ')" aria-label="Rodada ' +
          (j + 1) +
          (a.every(passed) ? ', concluída' : '') +
          '" aria-current="' +
          (idx === j ? 'step' : 'false') +
          '" class="orb ' +
          (idx === j ? 'current ' : '') +
          (a.every(passed) ? 'won' : '') +
          '"><svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z"/></svg></button>',
      )
      .join('<i></i>') +
    '</div>'
  get('board').innerHTML = art
  get('board').inert = win || review
  get('play').dataset.topic = 'vm' + D.i
  get('board').classList.toggle('studyPairs', false)
  get('question').innerHTML =
    '<span class="roundLabel">Rodada ' +
    (idx + 1) +
    ' de 3</span><span class="caseLabel">' +
    (D.transfer ? 'Novo caso' : D.lab ? 'Laboratório' : 'Etapa') +
    ' ' +
    (list.indexOf(id) + 1) +
    ' de ' +
    list.length +
    '</span>'
  get('instruction').textContent = win
    ? detail
    : review
      ? 'Revise sua explicação.'
      : responseLabel() ||
        {
          ordering: 'Toque nos passos em ordem. Toque de novo para retirar.',
          pieces: 'Use todas as peças. Confira as três camadas.',
          justification: 'Justifique sua conclusão.',
        }[D.kind] ||
        (options.length ? 'Escolha sua resposta.' : 'Qual é sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Revisão registrada' : ans || 'Montagem conferida') +
      '</strong>'
    : openQ()
      ? '<textarea id="written" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
        esc(ans) +
        '</textarea>' +
        (review ? sample() : '')
      : options.length
        ? options
            .map(
              (x, j) =>
                '<button class="' +
                (ans === x ? 'on' : '') +
                '" onclick="choose(' +
                j +
                ')">' +
                esc(x) +
                '</button>',
            )
            .join('')
        : ['pieces', 'ordering'].includes(D.kind)
          ? ''
          : '<input id="num" autocomplete="off" inputmode="text" placeholder="Número ou fração" aria-label="Resposta" value="' +
            esc(ans) +
            '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('play').classList.toggle('reviewMode', review && !win)
  get('play').classList.toggle('assembling', D.kind === 'pieces')
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  get('answer').classList.toggle('long', !win && options.some((x) => x.length > 17))
  if (D.lab && activeLabs.has(id))
    get('tray').insertAdjacentHTML('beforeend', btn('Continuar no laboratório', 'openLab()'))
  enhance()
  enrich()
  addLiveTools()
  addReadouts()
  finishStage()
  annotate()
  upgrade()
  fitBoard()
  get('check').classList.toggle('advancing', win || review)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Revisei'
      : openQ()
        ? 'Comparar'
        : 'Conferir'
  get('check').setAttribute('aria-label', get('check').textContent.replace(' →', ''))
  mobileCheck()
}
function choose(j) {
  ans = options[j]
  repeatQ()
  save()
  draw()
  get('answer').children[j].focus({ preventScroll: true })
  mobileCheck()
}
function edit(o) {
  remapGrid(o)
  if (D.i === 38 && ('first' in o || 'second' in o)) o.selected = []
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  const prior = D.lab ? JSON.stringify(native()) : ''
  if (D.i === 20 && (o.sum ?? S.sum) ** 2 < 4 * (o.product ?? S.product)) {
    draw()
    return msg('Essa combinação não é válida. Confira as medidas e os limites do modelo.')
  }
  if (['sum', 'face', 'red', 'blue', 'replacement'].some((k) => k in o)) {
    delete S.sample
    delete S.marks
  }
  Object.assign(S, o)
  if (!('unfold' in o)) S.unfold = false
  if (review) {
    review = false
    S.reviewed = []
  }
  if (!openQ() && D.lab && prior !== JSON.stringify(native())) {
    delete S.labFeedback
    if (ans !== '') {
      S.previous = ans
      ans = ''
    }
  }
  S.touched = true
  win = false
  repeatQ()
  draw()
  save()
  board.querySelectorAll('button')[idx]?.focus({ preventScroll: true })
  document.querySelector('article').scrollTop = pos
}
function showHint() {
  if (!win && !review) {
    S.helped = true
    save()
    learnHint()
  } else msg(win ? detail : 'Releia sua ideia e compare com o exemplo.')
}
function number(x) {
  const s = String(x).trim().replaceAll('−', '-').replace(',', '.')
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+)?$/.test(s)) return NaN
  const [a, b = 1] = s.split('/')
  return +a / +b
}
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  if (openQ()) {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg('Escreva sua ideia ou escolha “Expliquei em voz alta”.')
    }
    if (!review) {
      S.firstTry ??= String(ans)
      review = true
      save()
      draw()
      msg('Compare sua ideia com os critérios. Você pode ajustá-la.')
      focusReview()
      return
    }
    detail = S.labFeedback = 'Autoavaliação registrada. ' + D.e
  } else if (D.kind === 'ordering') {
    if (S.seq?.length !== D.order.length) return msg('Inclua todas as etapas.')
    ans = 'Ordem conferida'
  } else if (D.lab) {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Registre sua previsão antes de conferir.',
      )
    }
  } else if (D.kind !== 'pieces') {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Registre sua previsão antes de conferir.',
      )
    }
    if (!options.length && String(ans).trim().length > 40)
      return msg('Use uma forma mais curta para a resposta.')
    if (!options.length && !Number.isFinite(number(cleanAnswer(ans))))
      return msg('Use um número ou uma fração com denominador diferente de zero.')
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer =
    D.kind === 'ordering'
      ? JSON.stringify(S.seq)
      : D.kind === 'numeric'
        ? cleanAnswer(ans)
        : D.lab && !openQ() && !options.length
          ? normalizedAnswer()
          : String(ans).trim()
  get('play').inert = true
  get('check').textContent = 'Conferindo…'
  postToApp({
    type: 'submit',
    id,
    answer,
    pieces: placement,
    labState: D.lab ? native() : undefined,
    helped: !!S.helped,
  })
}
function result({ error, passed: accepted, lab: attempt, feedback }) {
  get('play').inert = false
  if (error || !accepted) {
    draw()
    if (error) return msg('Não consegui salvar. Confira a conexão e tente novamente.')
    return msg(responseTip() || feedback || (D.lab ? labMistake() : clue()))
  }
  if (attempt) activeLabs.add(id)
  if (!openQ() && feedback) S.labFeedback = feedback
  const earned =
    !passed(id) &&
    rounds(game)
      .find((a) => a.includes(id))
      .every((k) => k === id || passed(k))
  book.done[id] = true
  if (replay) {
    redone.add(id)
    storeReplay()
    if (lastStep()) {
      delete book.retests[game]
      replay = false
    }
  }
  win = true
  save()
  draw()
  document.querySelector('.side').scrollIntoView({ block: 'nearest' })
  msg(
    lastStep()
      ? 'Três estrelas! Teste sua ideia no desafio final.'
      : earned
        ? 'Estrela conquistada! Continue para a próxima rodada.'
        : openQ()
          ? 'Revisão registrada.'
          : 'Conferido! Compare seu raciocínio com a explicação.',
    2,
  )
}
const sum = (a) => a.reduce((s, v) => s + v, 0),
  flex = (h) => '<div class="flex">' + h + '</div>',
  big = (h) => '<div class="formula">' + h + '</div>',
  btn = (h, f, on = false, at = '') =>
    '<button ' + at + ' onclick="' + f + '" class="' + (on ? 'on' : '') + '">' + h + '</button>',
  panel = (t, h, b = '') => '<div class="viz"><div class="cap">' + t + '</div>' + h + '</div>' + b,
  svg = (h) => '<svg class="model" viewBox="0 0 400 190" aria-hidden="true">' + h + '</svg>',
  line = (x, y, X, Y, c = 'var(--berry)', w = 3) =>
    '<path d="M' +
    x +
    ' ' +
    y +
    'L' +
    X +
    ' ' +
    Y +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" stroke-linecap="round"/>',
  txt = (x, y, t) => '<text x="' + x + '" y="' + y + '" text-anchor="middle">' + t + '</text>',
  step = (k, l, v, min, max, d = 1) =>
    flex(
      btn(
        '−',
        'edit({' + k + ':' + (v - d) + '})',
        false,
        (v <= min ? 'disabled ' : '') + 'aria-label="Diminuir ' + l + '"',
      ) +
        '<b>' +
        l +
        ' ' +
        v +
        '</b>' +
        btn(
          '+',
          'edit({' + k + ':' + (v + d) + '})',
          false,
          (v >= max ? 'disabled ' : '') + 'aria-label="Aumentar ' + l + '"',
        ),
    ),
  dots = (n, c = 0, lab = '') =>
    range(n)
      .map((j) => '<span class="bead c' + c + '">' + lab + '</span>')
      .join(''),
  strip = (n, k = 'pa', weights = range(n).map(() => 1)) =>
    '<div class="strip2">' +
    weights
      .map((w, j) =>
        btn(
          '',
          "mark('" + k + "'," + j + ')',
          S[k]?.includes(j),
          'aria-label="Parte ' +
            (j + 1) +
            ' de ' +
            n +
            '" aria-pressed="' +
            !!S[k]?.includes(j) +
            '" style="flex:' +
            w +
            '"',
        ),
      )
      .join('') +
    '</div>',
  grid = (w, h, f) =>
    '<div class="lattice" style="--n:' +
    w +
    '">' +
    range(w * h)
      .map(f)
      .join('') +
    '</div>'
