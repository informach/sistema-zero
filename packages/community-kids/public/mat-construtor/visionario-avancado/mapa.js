function openQ() {
  return D.open || D.kind === 'justification'
}
const data = [
    {
      hints: [
        'Escolha primeiro a centena. Quais dos três algarismos podem ficar nela?',
        'Fixe uma centena e troque as duas últimas posições. Depois repita com a outra centena.',
      ],
      i: 102,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Com 0, 3 e 4, forme números de três algarismos sem repetir nenhum. Quantos existem?',
      o: [],
      why: 'Por que não falta nenhum número na sua conta?',
    },
    {
      hints: [
        'Conte as escolhas de cada posição. O que não pode ficar na centena?',
        'Podendo repetir, quantos algarismos cabem na dezena? E na unidade?',
      ],
      i: 103,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Com 0, 4 e 5, forme números de três algarismos. Os algarismos podem repetir. Quantos existem?',
      o: [],
      why: 'Por que a centena tem menos escolhas que a dezena?',
    },
    {
      hints: [
        'Chame a unidade de u. O número é 10 + u, e a soma dos algarismos é 1 + u.',
        'Monte 10 + u = 4 × (1 + u). Quanto vale u?',
      ],
      i: 4,
      j: 0,
      t: '4',
      kind: 'numeric',
      q: 'Um número de dois algarismos começa com 1. Ele é igual a 4 vezes a soma dos seus algarismos. Qual é o número?',
      o: [],
    },
    {
      hints: ['Some os algarismos que você já tem: 5 + 3.', 'Quanto falta para a soma chegar a 9?'],
      i: 4,
      j: 1,
      t: '4',
      kind: 'choice',
      q: 'Que algarismo d faz o número 5d3 ser divisível por 9?',
      o: ['1', '8', '0'],
    },
    {
      hints: [
        'O que a unidade precisa ter para o número ser par?',
        'Separe em dois grupos: os que terminam em 0 e os que terminam em 6.',
      ],
      i: 104,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Com 0, 5 e 6, forme números pares de três algarismos sem repetir nenhum. Quantos existem?',
      o: [],
      why: 'Por que o total muda quando o número termina em 0 e quando termina em 6?',
    },
    {
      hints: [
        'Conte as escolhas de cada posição. O que não pode ficar na centena?',
        'Para o número ser par, o que pode ficar na unidade?',
      ],
      i: 105,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Com 0, 6 e 7, forme números pares de três algarismos. Os algarismos podem repetir. Quantos existem?',
      o: [],
      why: 'Por que dá para multiplicar as escolhas das três posições?',
    },
    {
      hints: ['Na base 2, as casas valem 8, 4, 2 e 1.', '1011 = 1 × 8 + 0 × 4 + … Termine a soma.'],
      i: 4,
      j: 2,
      t: '4',
      kind: 'numeric',
      q: 'Quanto vale na base 10 o número 1011 da base 2?',
      o: [],
    },
    {
      hints: [
        'Teste com 52 e 25. Depois com 41 e 14.',
        'O primeiro número vale 10 × dezena + unidade. E o trocado?',
      ],
      i: 4,
      j: 3,
      t: '4',
      kind: 'choice',
      q: 'Troque de lugar os algarismos de um número de dois algarismos e subtraia um do outro. A diferença é sempre múltiplo de:',
      o: ['9', '10', '11'],
    },
    {
      hints: [
        'A centena pode ser 1, 2 ou 3. Comece por 3.',
        'Com centena 1, faltam 2 para dividir entre a dezena e a unidade. De quantos jeitos?',
      ],
      i: 4,
      j: 4,
      t: '4',
      kind: 'numeric',
      q: 'Quantos números de três algarismos têm a soma dos algarismos igual a 3?',
      o: [],
    },
    {
      hints: [
        'O último algarismo é o resto da divisão por 5.',
        '5 × 404 = 2.020. Quanto falta para 2.024?',
      ],
      i: 4,
      j: 5,
      t: '4',
      kind: 'choice',
      q: 'Quando se escreve 2.024 na base 5, qual é o último algarismo?',
      o: ['0', '2', '4'],
    },
    {
      hints: [
        'Conte primeiro o 7 nas unidades: 7, 17, 27…',
        'Agora conte o 7 nas dezenas: 70, 71, 72…',
      ],
      i: 4,
      j: 6,
      t: '4',
      kind: 'numeric',
      q: 'Você numera as páginas de 1 a 100. Quantas vezes escreve o algarismo 7?',
      o: [],
    },
    {
      hints: [
        'Teste cada regra com 121 e com 132.',
        'Na divisão por 11, o 10 deixa o mesmo resto que −1. O que isso faz com o sinal de cada algarismo?',
      ],
      i: 4,
      j: 7,
      t: '4',
      kind: 'choice',
      q: 'Qual regra mostra se um número é divisível por 11?',
      o: [
        'Somar os algarismos trocando o sinal (+ − +) dá múltiplo de 11',
        'Somar os algarismos dá múltiplo de 11',
        'Os dois últimos algarismos formam múltiplo de 11',
      ],
    },
    {
      hints: [
        'Qual conta usa o próprio 13?',
        'Cada divisão usa o quociente da anterior. Quando o quociente chega a 0, o que falta fazer?',
      ],
      i: 4,
      j: 8,
      t: '4',
      kind: 'ordering',
      q: 'Ponha em ordem os passos para escrever 13 na base 2.',
      o: [],
      order: [
        { label: '3 ÷ 2 dá quociente 1 e resto 1' },
        { label: 'Ler os restos do último para o primeiro: 1101' },
        { label: '1 ÷ 2 dá quociente 0 e resto 1' },
        { label: '13 ÷ 2 dá quociente 6 e resto 1' },
        { label: '6 ÷ 2 dá quociente 3 e resto 0' },
      ],
    },
    {
      hints: [
        'Quantas unidades há em uma centena?',
        'E em dez dezenas, quantas unidades há? Compare.',
      ],
      i: 145,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'justification',
      rubric: [
        'Disse que uma centena tem 100 unidades?',
        'Disse que dez dezenas também têm 100?',
        'Concluí que o valor não muda, só o jeito de agrupar?',
      ],
      q: 'Numa subtração, você troca uma centena por dez dezenas. O número muda de valor? Explique.',
      o: [],
      e: 'Não. Uma centena tem 100 unidades, e dez dezenas também. Muda o jeito de agrupar, e o valor continua o mesmo.',
      limit: 4000,
    },
    {
      hints: [
        'Olhe para as 3 unidades que sobraram. Dá para formar mais um grupo?',
        'Monte dois grupos de 3 e deixe 3 de resto. O que você faria com as que sobraram?',
      ],
      i: 138,
      j: 0,
      t: 'operacoes',
      kind: 'choice',
      q: 'Uma divisão de um número natural por 3 deixou resto 3. Essa divisão terminou?',
      o: [
        'Não: ainda cabe mais um grupo de 3',
        'Sim: o resto pode ser igual ao divisor',
        'Só dá para saber conhecendo o número dividido',
      ],
      why: 'Como corrigir o quociente e o resto sem conhecer o número dividido?',
    },
    {
      hints: [
        'As 4 unidades que sobraram formam quantos grupos de 4?',
        'Some esse grupo novo aos 7 que já existiam.',
      ],
      i: 139,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Numa divisão por 4, o quociente ficou 7 e o resto ficou 4. Qual é o quociente certo?',
      o: [],
      why: 'Por que o quociente aumenta só 1?',
    },
    {
      hints: [
        'Quantas unidades há nos 6 grupos de 5?',
        'Junte as unidades dos grupos com as que sobraram.',
      ],
      i: 140,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Numa divisão por 5, o quociente ficou 6 e o resto ficou 5. Qual número foi dividido?',
      o: [],
      why: 'Escreva a divisão certa. Por que o número dividido continua o mesmo?',
    },
    {
      hints: [
        'Aumente o resto de um em um. Quando dá para formar mais um grupo?',
        'O resto ainda não pode formar um grupo inteiro de 6.',
      ],
      i: 141,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Qual é o maior resto possível numa divisão por 6?',
      o: [],
      why: 'O que acontece com a divisão quando sobram 6 unidades?',
    },
    {
      hints: [
        'Divida 1.234 por 7 e olhe para o resto.',
        'As pessoas do resto também precisam viajar. O que falta para elas?',
      ],
      i: 147,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Há 1.234 passageiros, e cada veículo tem 7 lugares. Quantos veículos são necessários para levar todos?',
      o: [],
      why: 'Por que o quociente da divisão não basta como resposta?',
    },
    {
      hints: [
        'Que tamanhos dividem 18 sem deixar resto? E 27?',
        'Entre os tamanhos que servem nas duas tiras, procure o maior.',
      ],
      i: 120,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Você tem duas tiras, de 18 cm e de 27 cm. Quer cortar as duas em pedaços iguais, do maior tamanho inteiro possível, sem sobra. Quantos centímetros tem cada pedaço?',
      o: [],
      why: 'Por que um pedaço maior não serve?',
    },
    {
      hints: [
        'Que tamanhos dividem 24 sem deixar resto? E 36?',
        'Entre os tamanhos que servem nas duas tiras, procure o maior.',
      ],
      i: 121,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Você tem duas tiras, de 24 cm e de 36 cm. Quer cortar as duas em pedaços iguais, do maior tamanho inteiro possível, sem sobra. Quantos centímetros tem cada pedaço?',
      o: [],
      why: 'Por que um pedaço maior não serve?',
    },
    {
      hints: [
        'Primeiro ache o maior tamanho que divide 30 e 45 sem resto.',
        'Divida cada tira por esse tamanho e junte os pedaços.',
      ],
      i: 122,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Uma tira de 30 cm e outra de 45 cm são cortadas em pedaços iguais, do maior tamanho inteiro possível, sem sobra. Quantos pedaços saem ao todo?',
      o: [],
      why: 'Por que o maior pedaço dá o menor número de pedaços?',
    },
    {
      hints: [
        'O lado da placa precisa dividir 36 e também dividir 54.',
        'Entre as medidas que servem nos dois lados, procure a maior.',
      ],
      i: 123,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Uma sala mede 36 dm por 54 dm. O chão será coberto com placas quadradas iguais e inteiras, as maiores possíveis. Quantos decímetros tem o lado de cada placa?',
      o: [],
      why: 'Por que uma placa maior não serve?',
    },
    {
      hints: [
        '48 = 2 × 18 + 12. Quem divide 48 e 18 também divide o 12?',
        'E ao contrário: quem divide 18 e 12 também divide 48?',
      ],
      i: 99,
      j: 0,
      t: 'algoritmos',
      kind: 'justification',
      rubric: [
        'Mostrei que quem divide os dois números divide o resto?',
        'Mostrei o caminho de volta?',
        'Concluí que o maior divisor comum é o mesmo?',
      ],
      q: 'Em 48 e 18, dá para trocar o 48 pelo resto 12 sem mudar o maior divisor comum. Por que isso sempre funciona? Explique.',
      o: [],
      e: 'O resto é 48 − 2 × 18. Quem divide 48 e 18 divide essa conta, então divide o 12. De volta, 48 = 2 × 18 + 12: quem divide 18 e 12 divide o 48. Os dois pares têm os mesmos divisores comuns, e o maior é igual. A mesma conta vale para quaisquer números.',
      limit: 4000,
    },
    {
      hints: [
        'Comece por 12: 1 × 12, 2 × 6 e 3 × 4. Quantos divisores são?',
        'Use os fatores: 12 = 2² × 3. Some 1 a cada expoente e multiplique: 3 × 2.',
      ],
      i: 12,
      j: 0,
      t: '12',
      kind: 'justification',
      rubric: [
        'Contei os divisores de cada número de 1 a 60?',
        'Expliquei a conta com um exemplo?',
        'Conferi três números listando os divisores?',
      ],
      q: 'Quantos divisores tem cada número de 1 a 60? Monte a tabela e conte como você achou.',
      o: [],
      e: 'Some 1 a cada expoente e multiplique. 60 = 2² × 3 × 5 tem 3 × 2 × 2 = 12 divisores.',
      limit: 4000,
    },
    {
      hints: [
        'Junte os divisores em pares. Em 12: 1 × 12, 2 × 6 e 3 × 4.',
        'Em que número um divisor faz par com ele mesmo? Teste 9 e 10.',
      ],
      i: 12,
      j: 1,
      t: '12',
      kind: 'justification',
      rubric: [
        'Listei os números com quantidade ímpar?',
        'Juntei os divisores em pares?',
        'Expliquei por que um divisor fica sem par diferente?',
      ],
      q: 'De 1 a 60, quais números têm quantidade ímpar de divisores? Por que são só esses?',
      o: [],
      e: 'São 1, 4, 9, 16, 25, 36 e 49. Os divisores andam em pares, e só nos quadrados um deles faz par com ele mesmo: 3 × 3 = 9.',
      limit: 4000,
    },
    {
      hints: [
        'Somando 1 a cada expoente e multiplicando, dá 12. Que expoentes servem?',
        'Ponha os expoentes maiores nos primos menores e compare os candidatos.',
      ],
      i: 12,
      j: 2,
      t: '12',
      kind: 'justification',
      rubric: [
        'Achei os expoentes que dão 12 divisores?',
        'Comparei os candidatos?',
        'Expliquei por que os outros são maiores?',
      ],
      q: 'Qual é o menor número com 12 divisores? Explique por que não há outro menor.',
      o: [],
      e: '60 = 2² × 3 × 5 tem 3 × 2 × 2 = 12 divisores. Os outros jeitos dão 72 = 2³ × 3², 96 = 2⁵ × 3 e 2.048 = 2¹¹.',
      limit: 4000,
    },
    {
      hints: ['4a é par ou ímpar? E 6b?', 'Somando os dois, o resultado pode ser 25?'],
      i: 4,
      j: 9,
      t: '4',
      kind: 'justification',
      rubric: [
        'Disse que 4a e 6b são sempre pares?',
        'Disse que a soma de dois pares é par?',
        'Concluí que 25 é ímpar e não aparece?',
      ],
      q: 'Por que não existem inteiros a e b com 4a + 6b = 25? Explique.',
      o: [],
      e: '4a é par e 6b é par para qualquer inteiro. A soma de dois pares é par. Como 25 é ímpar, a igualdade nunca acontece. Não é preciso testar valores.',
      limit: 800,
    },
    {
      hints: [
        'Chame os números de n, n + 1 e n + 2. Quanto dá a soma?',
        'Entre três números seguidos, quantos são múltiplos de 3?',
      ],
      i: 55,
      j: 0,
      t: 'divisibilidade',
      kind: 'justification',
      rubric: [
        'Escrevi os três números com uma letra?',
        'Mostrei que a soma é 3 vezes um número?',
        'Expliquei por que o produto também se divide por 3?',
      ],
      q: 'Some três inteiros seguidos, como 4 + 5 + 6. Por que a soma sempre se divide por 3? E o produto?',
      o: [],
      e: 'A soma é n + (n + 1) + (n + 2) = 3 × (n + 1), que é múltiplo de 3. Entre três números seguidos há sempre um múltiplo de 3, então o produto também se divide por 3.',
      limit: 4000,
    },
    {
      hints: [
        'Misture os pulos. Onde ele para com um de cada?',
        'Dê mais um pulo para a direita. Onde ele para agora?',
      ],
      i: 1,
      j: 7,
      t: '1',
      kind: 'choice',
      q: 'Um sapo sai do 0. Cada pulo é de 3 para a direita ou de 5 para a esquerda. Ele consegue chegar ao 1?',
      o: [
        'Sim: por exemplo 3 + 3 − 5 = 1',
        'Não, porque só anda em múltiplos de 15',
        'Não, porque 1 não é múltiplo de 3 nem de 5',
      ],
    },
    {
      hints: [
        'Divida 23 e 18 por 2. Que resto cada um deixa?',
        'Some 2 ao 23. O resto na divisão por 2 mudou?',
      ],
      i: 31,
      j: 0,
      t: '31',
      kind: 'lab',
      q: 'O robô parte do 23 e só pode andar 2 para a frente ou para trás, quantas vezes quiser. Ele chega ao 18?',
      o: ['sim', 'não'],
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
      hints: [
        'Divida 35 e 24 por 3. Que resto cada um deixa?',
        'Some 3 ao 35. O resto na divisão por 3 mudou?',
      ],
      i: 31,
      j: 0,
      t: '31',
      kind: 'lab',
      q: 'O robô parte do 35 e só pode andar 3 para a frente ou para trás, quantas vezes quiser. Ele chega ao 24?',
      o: ['sim', 'não'],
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
        'Divida 23 e 18 por 2. Que resto cada um deixa?',
        'Some 2 ao 23. O resto na divisão por 2 mudou?',
      ],
      i: 32,
      j: 0,
      t: '32',
      kind: 'lab',
      q: 'O visor mostra 23. Cada toque soma 2 ou tira 2. Dá para o visor mostrar 18?',
      o: ['sim', 'não'],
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
      hints: [
        'Divida 35 e 24 por 3. Que resto cada um deixa?',
        'Some 3 ao 35. O resto na divisão por 3 mudou?',
      ],
      i: 32,
      j: 0,
      t: '32',
      kind: 'lab',
      q: 'O visor mostra 35. Cada toque soma 3 ou tira 3. Dá para o visor mostrar 24?',
      o: ['sim', 'não'],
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
        'Faça duas jogadas a partir de (3, 9). Que pares aparecem?',
        'Some os dois números de cada par. O que acontece com a soma?',
      ],
      i: 92,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: [
        'Disse que a soma fica sempre 12?',
        'Mostrei que 5 + 8 dá 13?',
        'Dei um par que dá para alcançar?',
      ],
      q: 'Cada jogada troca (a, b) por (a + 1, b − 1). Saindo de (3, 9), dá para chegar a (5, 8)? A que outro par dá?',
      o: [],
      e: 'Não dá. Um número aumenta 1 e o outro diminui 1, então a soma fica sempre 12. Em (5, 8) a soma é 13. Dá para chegar a (5, 7), em duas jogadas.',
      limit: 4000,
    },
    {
      hints: [
        'Apague 2 e 3 e escreva 5. A soma de tudo na lousa mudou?',
        'Então o último número é a soma de 1 a 10. Quanto dá?',
      ],
      i: 1,
      j: 4,
      t: '1',
      kind: 'numeric',
      q: 'Na lousa estão os números de 1 a 10. Você apaga dois deles e escreve a soma dos dois. Repete até sobrar um. Que número sobra?',
      o: [],
    },
    {
      hints: [
        'Apague 7 e 4 e escreva 3. A soma de tudo caiu quanto?',
        'A soma cai sempre um número par. Ela começa em 55. Termina par ou ímpar?',
      ],
      i: 1,
      j: 5,
      t: '1',
      kind: 'choice',
      q: 'Na lousa estão os números de 1 a 10. Você apaga dois e escreve o maior menos o menor. Repete até sobrar um. Ele é:',
      o: ['Sempre zero', 'Sempre par', 'Sempre ímpar'],
    },
    {
      hints: [
        'Troque o 23 pelo resto dele: 23 dividido por 6 deixa 5.',
        '23³ deixa resto 5. Multiplique por 5 e divida por 6 de novo.',
      ],
      i: 33,
      j: 0,
      t: '33',
      kind: 'lab',
      q: 'Qual é o resto de 23⁴ na divisão por 6?',
      o: [],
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
      hints: [
        'Troque o 35 pelo resto dele: 35 dividido por 8 deixa 3.',
        '35⁴ deixa resto 1. Multiplique por 3 e divida por 8 de novo.',
      ],
      i: 33,
      j: 0,
      t: '33',
      kind: 'lab',
      q: 'Qual é o resto de 35⁵ na divisão por 8?',
      o: [],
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
        'Os termos começam com 1, 2, 0, 2, 2… Continue.',
        'Procure o par 1, 2 de novo. Por que o que vem depois fica igual?',
      ],
      i: 80,
      j: 0,
      t: 'recorrencia',
      kind: 'justification',
      rubric: [
        'Escrevi os termos até o par 1, 2 voltar?',
        'Disse que a repetição é de um par, e não de um número só?',
        'Expliquei que cada par decide o termo seguinte?',
      ],
      q: 'Uma sequência começa com 1 e 2. Cada termo novo é o resto da soma dos dois anteriores na divisão por 3. Quando ela se repete, e por quê?',
      o: [],
      e: '1, 2, 0, 2, 2, 1, 0, 1, 1, 2… O par 1, 2 volta no 9º e no 10º termos. Cada termo depende só dos dois anteriores. Quando o par volta, tudo o que vem depois também volta.',
      limit: 4000,
    },
    {
      hints: [
        'Chame a menor de x. A maior tem 3x. O que acontece com cada uma quando 3 peças mudam de lugar?',
        'Depois da troca, 3x − 3 e x + 3 são iguais.',
      ],
      i: 106,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Uma coleção tem o triplo de peças de outra. Passando 3 peças da maior para a menor, as duas ficam iguais. Quantas peças havia na menor?',
      o: [],
      why: 'Por que a troca muda a diferença entre as duas em 6, e não em 3?',
    },
    {
      hints: [
        'Chame a menor de x. A maior tem 3x. O que acontece com cada uma quando 4 peças mudam de lugar?',
        'Depois da troca, 3x − 4 e x + 4 são iguais. Ache x e volte à maior.',
      ],
      i: 107,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Uma coleção tem o triplo de peças de outra. Passando 4 peças da maior para a menor, as duas ficam iguais. Quantas peças havia na maior?',
      o: [],
      why: 'Como conferir que 12 e 4 servem?',
    },
    {
      hints: [
        'Chame a menor de x. A maior tem 3x. O que acontece com cada uma quando 5 peças mudam de lugar?',
        'Ache x com 3x − 5 = x + 5. Depois some a menor e a maior.',
      ],
      i: 108,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Uma coleção tem o triplo de peças de outra. Passando 5 peças da maior para a menor, as duas ficam iguais. Quantas peças há nas duas juntas?',
      o: [],
      why: 'Por que o total é o mesmo antes e depois da troca?',
    },
    {
      hints: [
        'Chame a menor de x. A maior tem 3x. O que acontece com cada uma quando 6 peças mudam de lugar?',
        'Ache x com 3x − 6 = x + 6. Depois faça a troca.',
      ],
      i: 109,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Uma coleção tem o triplo de peças de outra. Passando 6 peças da maior para a menor, as duas ficam iguais. Com quantas peças cada uma ficou?',
      o: [],
      why: 'Por que cada uma termina com metade do total?',
    },
    {
      hints: [
        'A segunda retirada é uma parte do que restou, e não das 36.',
        'Calcule quanto sobra depois de cada retirada, primeiro para A e depois para B.',
      ],
      i: 111,
      j: 0,
      t: 'fracoes',
      kind: 'choice',
      q: 'Duas pessoas têm 36 peças cada uma. A usa metade e depois um terço do que restou. B usa um terço e depois metade do que restou. Quem fica com mais peças?',
      o: ['A fica com mais', 'B fica com mais', 'As duas ficam com a mesma quantidade'],
      why: 'Por que trocar a ordem não muda o que sobra?',
    },
    {
      hints: [
        'Quantas peças restam depois da primeira retirada?',
        'Calcule um terço das que restaram, e não das 48.',
      ],
      i: 112,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma pessoa usa metade de 48 peças e depois um terço do que restou. Quantas peças sobram?',
      o: [],
      why: 'Um terço de 48 é 16, mas a segunda retirada foi de 8. Por quê?',
    },
    {
      hints: [
        'Quantas peças sobram no fim? Compare com as 60.',
        'Se você tira um terço do que restou, que parte do que restou fica?',
      ],
      i: 113,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma pessoa usa metade de 60 peças e depois um terço do que restou. Que fração das 60 peças sobra? Use uma fração exata.',
      o: [],
      why: 'A fração que sobra depende de serem 60 peças?',
    },
    {
      hints: [
        'Volte de trás para a frente. 24 é que parte do que restou depois da metade?',
        'Ache o que restou depois da metade e depois dobre.',
      ],
      i: 114,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma pessoa usa metade das suas peças e depois um terço do que restou. Sobram 24 peças. Quantas havia no começo?',
      o: [],
      why: 'Por que as 24 peças são dois terços, e não um terço, do que restou?',
    },
    {
      hints: [
        'Quantas pessoas há antes dela? E depois?',
        'Some as que vêm antes, as que vêm depois e a própria pessoa.',
      ],
      i: 110,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Uma pessoa é a quinta da esquerda e a sétima da direita na mesma fila. Quantas pessoas há na fila?',
      o: [],
      why: 'Por que 5 + 7 não é o total?',
    },
    {
      hints: [
        'Os 6 blocos grandes ocupam o mesmo espaço que os 12 pequenos.',
        'Reparta os 12 pequenos igualmente entre os 6 grandes.',
      ],
      i: 142,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Uma fita mede 12 blocos pequenos. A mesma fita mede 6 blocos grandes, sem espaço e sem sobreposição. Quantos blocos pequenos cabem em um bloco grande?',
      o: [],
      why: 'O bloco grande é maior. Por que a medida da fita ficou menor?',
    },
    {
      hints: [
        'Abril tem 30 dias. Quantos dias faltam para o mês acabar?',
        'Conte os passos entre as datas, e não as datas.',
      ],
      i: 143,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Uma viagem começou em 28 de abril e terminou em 3 de maio. Quantos dias se passaram do começo ao fim?',
      o: [],
      why: 'Outra pessoa contou 6. O que ela contou de diferente?',
    },
    {
      hints: [
        'Pense em 14 grupos de 26. Separe 10 deles.',
        'Quantos grupos sobram? Algum ficou de fora ou entrou duas vezes?',
      ],
      i: 146,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'justification',
      rubric: [
        'Separei 14 em 10 e 4?',
        'Disse que nenhum grupo falta nem se repete?',
        'Conferi com 260 + 104 = 364?',
      ],
      q: 'Por que 26 × 14 dá o mesmo que 26 × 10 + 26 × 4? Explique com grupos ou com um desenho.',
      o: [],
      e: '14 grupos de 26 são 10 grupos mais 4 grupos. Nenhum grupo falta nem se repete, então o total é o mesmo: 260 + 104 = 364.',
      limit: 4000,
    },
    {
      hints: [
        'A soma de 1 a 9 é 45. Quanto soma cada linha?',
        'Quatro linhas passam pelo centro. Some as quatro: quantas vezes o centro entra?',
      ],
      i: 148,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'justification',
      rubric: [
        'Mostrei que cada linha soma 15?',
        'Contei as quatro linhas que passam pelo centro?',
        'Disse que o centro entra 4 vezes e cheguei a 5?',
      ],
      q: 'Um quadrado mágico 3 × 3 usa os números de 1 a 9. Por que o centro tem de ser 5? Explique.',
      o: [],
      e: 'As três linhas deitadas somam 45, então cada uma soma 15. Quatro linhas passam pelo centro e somam 60. Nelas, cada número entra uma vez e o centro entra quatro: 45 + 3 × centro = 60. O centro é 5.',
      limit: 4000,
    },
    {
      hints: ['(a + b)² é a² + 2ab + b². Quanto dá 5²?', 'Dá 25. Agora tire 2ab, que é 2 × 1.'],
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'a + b = 5 e a × b = 1. Quanto dá a² + b²?',
      o: [],
      lab: { kind: 'identity', sum: 5, product: 1, left: 11, right: 9, target: 'squares' },
      label: 'Sua resposta',
    },
    {
      hints: ['(a + b)³ é a³ + b³ + 3ab(a + b). Quanto dá 7³?', 'Dá 343. Agora tire 3 × 10 × 7.'],
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'a + b = 7 e a × b = 10. Quanto dá a³ + b³?',
      o: [],
      lab: { kind: 'identity', sum: 7, product: 10, left: 11, right: 9, target: 'cubes' },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        '48 × 52 está em volta de 50: (50 − 2) × (50 + 2). Quanto dá?',
        '1.003 é 1.000 + 3. E 75² − 25² é a soma vezes a diferença.',
      ],
      i: 14,
      j: 0,
      t: '14',
      kind: 'justification',
      rubric: [
        'Resolvi três contas?',
        'Escrevi o atalho de cada uma?',
        'Mostrei os números que pus no atalho?',
      ],
      q: 'Escolha três contas, como 48 × 52, 1.003² e 75² − 25². Que atalho resolve cada uma de cabeça?',
      o: [],
      e: '48 × 52 = 50² − 2² = 2.496. 1.003² = 1.000.000 + 6.000 + 9 = 1.006.009. 75² − 25² = 100 × 50 = 5.000.',
      limit: 4000,
    },
    {
      hints: [
        'Procure dois números iguais com soma 6 e produto 9.',
        'Escreva P(x) como um quadrado: (x − ?)².',
      ],
      i: 76,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 6x + 9 tem uma raiz dupla. Que número é essa raiz?',
      o: [],
      why: 'Como a soma 6 e o produto 9 confirmam a raiz dupla 3?',
    },
    {
      hints: [
        'Procure dois números com soma 8 e produto 16.',
        'Multiplique os fatores de cada alternativa e compare o termo do meio.',
      ],
      i: 77,
      j: 0,
      t: 'polinomio',
      kind: 'choice',
      q: 'Qual é a fatoração de P(x) = x² − 8x + 16?',
      o: ['(x + 4)²', '(x − 4)²', '(x − 4)(x + 4)', '(x − 2)(x − 8)'],
      why: 'Como a soma e o produto das raízes ajudam a fatorar?',
    },
    {
      hints: [
        'Fatore: x² − 10x + 25 é o quadrado de quê?',
        'Qual é o menor valor que um quadrado pode ter?',
      ],
      i: 78,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Para x real, qual é o menor valor de P(x) = x² − 10x + 25?',
      o: [],
      why: 'Por que P(x) nunca fica negativo?',
    },
    {
      hints: [
        'Resolva P(x) = 0. Quantos valores de x servem?',
        'Fatore: x² − 12x + 36 é o quadrado de quê?',
      ],
      i: 79,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Em quantos pontos o gráfico de P(x) = x² − 12x + 36 toca o eixo x?',
      o: [],
      why: 'O que mudaria no gráfico se as duas raízes fossem diferentes?',
    },
    {
      hints: ['48 × 52 com atalho é 2.500 − 4.', 'Por outro caminho: 48 × 50 + 48 × 2. Quanto dá?'],
      i: 14,
      j: 1,
      t: '14',
      kind: 'justification',
      rubric: [
        'Fiz a conta com o atalho?',
        'Fiz a mesma conta por outro caminho?',
        'Comparei os dois resultados?',
      ],
      q: 'Faça uma das suas contas com o atalho e depois por outro caminho. Os dois resultados são iguais? Mostre.',
      o: [],
      e: '48 × 52 com atalho: 2.500 − 4 = 2.496. Por partes: 2.400 + 96 = 2.496.',
      limit: 4000,
    },
    {
      hints: [
        'Teste 37 × 58. Os dois ficam à mesma distância de algum número redondo?',
        'O meio entre 37 e 58 é 47,5. Com ele a conta fica mais fácil?',
      ],
      i: 14,
      j: 2,
      t: '14',
      kind: 'justification',
      rubric: [
        'Inventei uma conta?',
        'Tentei pelo menos um atalho nela?',
        'Expliquei por que ele não facilita?',
      ],
      q: 'Invente uma conta em que nenhum atalho ajuda. Por que ele não ajuda nela?',
      o: [],
      e: 'Em 37 × 58, o meio é 47,5. Ficaria 47,5² − 10,5², que é mais difícil do que multiplicar direto.',
      limit: 4000,
    },
    {
      hints: ['São três pares. O primeiro é 1 × 2.', 'Some 2 + 3 + 6, um número de cada par.'],
      i: 25,
      j: 0,
      t: '25',
      kind: 'lab',
      q: 'As raízes são 1, 2 e 3. Multiplique de duas em duas e some. Quanto dá?',
      o: [],
      lab: { kind: 'roots', roots: [1, 2, 3], leading: 1, target: 'pairs', coefficient: 1 },
      label: 'Sua resposta',
    },
    {
      hints: [
        'Multiplique os dois primeiros parênteses. Depois, o terceiro.',
        'O número do x é a soma das raízes multiplicadas de duas em duas: 1 + (−2) + (−2).',
      ],
      i: 25,
      j: 0,
      t: '25',
      kind: 'lab',
      q: 'Abra (x − 1)(x − 1)(x + 2). Que número multiplica o x?',
      o: [],
      lab: { kind: 'roots', roots: [1, 1, -2], leading: 1, target: 'coefficient', coefficient: 1 },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Que outro número, multiplicado por ele mesmo, também dá 9?',
        'Teste os números negativos.',
      ],
      i: 60,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Uma pessoa resolve x² = 9 e escreve só x = 3. Que solução real ficou faltando?',
      o: [],
      why: 'Se x fosse a medida de um lado, quais soluções serviriam?',
    },
    {
      hints: [
        'Que número ao quadrado dá 16? Existe outro?',
        'No gráfico, veja onde a curva x² encontra a altura 16.',
      ],
      i: 61,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Quantas soluções reais tem a equação x² = 16?',
      o: [],
      why: 'Por que não existe uma terceira solução?',
    },
    {
      hints: [
        'Ache as duas soluções de x² = 25.',
        'Agora pergunte: esse número pode ser a medida de um lado?',
      ],
      i: 62,
      j: 0,
      t: 'equacao',
      kind: 'choice',
      q: 'x é a medida do lado de um quadrado, e x² = 25. Quais valores de x servem?',
      o: ['Só 5', '5 e −5', 'Só 12,5'],
      why: 'E se x fosse um número real qualquer, o que mudaria?',
    },
    {
      hints: ['Quais são as duas soluções de x² = 36?', 'Uma solução é o oposto da outra.'],
      i: 63,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Some todas as soluções reais de x² = 36. Quanto dá?',
      o: [],
      why: 'Por que a soma das soluções de x² = a, com a positivo, é sempre 0?',
    },
    {
      hints: [
        'Calcule primeiro o que está dentro da raiz.',
        'O símbolo √ nunca dá um número negativo.',
      ],
      i: 101,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Quanto vale √((−3)²)?',
      o: [],
      why: 'A igualdade √(x²) = x vale para todo x real? Escreva a forma certa.',
    },
    {
      hints: [
        'Quanto vale √9 + √9? Eleve o resultado ao quadrado.',
        'Compare esse quadrado com 9 + 9.',
      ],
      i: 64,
      j: 0,
      t: 'potencias',
      kind: 'choice',
      q: 'Compare √(9 + 9) com √9 + √9. O que é verdade?',
      o: ['√(9 + 9) é menor', 'Os dois são iguais', '√(9 + 9) é maior'],
      why: 'Por que não se pode separar a raiz de uma soma em duas raízes?',
    },
    {
      hints: [
        'Some primeiro o que está dentro da raiz.',
        'Entre quais quadrados perfeitos fica 32?',
      ],
      i: 65,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Qual é o maior número inteiro menor que √(16 + 16)?',
      o: [],
      why: 'Uma pessoa respondeu 8. Que erro ela cometeu?',
    },
    {
      hints: [
        'Some dentro da raiz e escreva o resultado como um quadrado perfeito vezes 2.',
        'A raiz de um produto é o produto das raízes.',
      ],
      i: 66,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: '√(25 + 25) é quantas vezes √2?',
      o: [],
      why: 'A raiz de um produto se separa. Por que a raiz de uma soma não?',
    },
    {
      hints: [
        'Some as duas raízes e eleve o resultado ao quadrado.',
        'Divida esse quadrado por 36 + 36.',
      ],
      i: 67,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: '(√36 + √36)² é quantas vezes 36 + 36?',
      o: [],
      why: 'De onde vem essa diferença? Use (a + b)² = a² + 2ab + b².',
    },
    {
      hints: ['Que número tem raiz quadrada 3?', 'x + 5 precisa ser 9. Quanto vale o x?'],
      i: 22,
      j: 0,
      t: '22',
      kind: 'lab',
      q: 'Para que x a conta √(x + 5) = 3 dá certo?',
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
      hints: [
        'Que números têm módulo 4? São dois.',
        'x + 6 pode ser 4 ou −4. Resolva os dois casos.',
      ],
      i: 22,
      j: 0,
      t: '22',
      kind: 'lab',
      q: 'Para que x a conta |x + 6| = 4 dá certo?',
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
      hints: [
        'Eleve os dois lados ao quadrado. A raiz some e fica x + 6 = x².',
        'Ache o x em x² − x − 6 = 0. Depois teste cada um na conta do começo.',
      ],
      i: 24,
      j: 0,
      t: '24',
      kind: 'lab',
      q: 'Para que x a conta √(x + 6) = x dá certo?',
      o: [],
      lab: { kind: 'radical', a: 1, b: 6, c: 1, d: 0 },
      label: 'Sua resposta',
    },
    {
      hints: [
        'Eleve os dois lados ao quadrado. A raiz some e fica x = (x − 6)².',
        'Ache o x em x² − 13x + 36 = 0. Depois teste cada um na conta do começo.',
      ],
      i: 24,
      j: 0,
      t: '24',
      kind: 'lab',
      q: 'Para que x a conta √x = x − 6 dá certo?',
      o: [],
      lab: { kind: 'radical', a: 1, b: 0, c: 1, d: -6 },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Exemplo com raiz: √(x + 3) = x − 3. Eleve os dois lados ao quadrado.',
        'Exemplo com módulo: |x − 2| = 5 vira dois casos.',
      ],
      i: 11,
      j: 0,
      t: '11',
      kind: 'justification',
      rubric: [
        'Montei as três equações?',
        'Resolvi cada uma com todos os passos?',
        'Conferi cada resposta na equação?',
      ],
      q: 'Monte três equações: uma com raiz, uma com módulo e uma do 2º grau com uma letra a mais, como x² = kx. Resolva as três.',
      o: [],
      e: 'Um exemplo de cada: √(x + 3) = x − 3 dá x = 6. |x − 2| = 5 dá x = 7 e x = −3. x² = kx dá x = 0 e x = k.',
      limit: 4000,
    },
    {
      hints: [
        'Em √(x + 3) = x − 3, elevar ao quadrado traz x = 1. Ele serve?',
        'Em x² = kx, que solução some quando se divide por x?',
      ],
      i: 11,
      j: 1,
      t: '11',
      kind: 'justification',
      rubric: [
        'Mostrei um descuido em cada equação?',
        'Apontei o passo em que ele acontece?',
        'Escrevi a resposta errada que ele dá?',
      ],
      q: 'Nas suas três equações, que descuido daria uma resposta errada? Mostre o passo.',
      o: [],
      e: 'Na raiz, elevar ao quadrado traz x = 1, que não serve. No módulo, esquecer o caso negativo perde uma solução. Em x² = kx, dividir por x perde x = 0.',
      limit: 4000,
    },
    {
      hints: [
        'Troque x por 1 em √(x + 3) = x − 3. Os dois lados ficam iguais?',
        'Agora troque por 6. O que muda?',
      ],
      i: 11,
      j: 2,
      t: '11',
      kind: 'justification',
      rubric: [
        'Testei cada solução na equação do começo?',
        'Mostrei uma resposta que não serve?',
        'Expliquei por que ela apareceu?',
      ],
      q: 'Teste as suas soluções nas equações do começo. O que essa conferência descobre?',
      o: [],
      e: 'Com x = 1, √4 = 2 e 1 − 3 = −2: não serve. Com x = 6, os dois lados dão 3: serve. Elevar ao quadrado escondeu o sinal.',
      limit: 4000,
    },
    {
      hints: [
        'Que números têm módulo 5? São dois.',
        'x − 3 pode ser 5 ou −5. Resolva os dois casos.',
      ],
      i: 21,
      j: 0,
      t: '21',
      kind: 'lab',
      q: 'Para que x a conta |x − 3| = 5 dá certo?',
      o: [],
      lab: { kind: 'absolute', a: 1, b: -3, radius: 5, p: 1, q: 5, probe: 3, target: 'equation' },
      label: 'Sua resposta',
    },
    {
      hints: [
        'Ache as pontas: quais x fazem |2x − 1| dar 5?',
        'As pontas são −2 e 3. Na ponta a conta dá 5. O sinal < aceita?',
      ],
      i: 21,
      j: 0,
      t: '21',
      kind: 'lab',
      q: 'Para que valores de x vale |2x − 1| < 5?',
      o: [],
      lab: { kind: 'absolute', a: 2, b: -1, radius: 5, p: 1, q: 5, probe: 3, target: 'strict' },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Teste números negativos. Quanto é (−1)²?',
        'Procure um x menor que 2 com x² maior que 4.',
      ],
      i: 2,
      j: 2,
      t: '2',
      kind: 'choice',
      q: '“Se x² > 4, então x > 2.” Por que essa frase está errada?',
      o: [
        'A conclusão deveria ser x > 4',
        'x = −3 tem x² = 9 > 4 e x < 2',
        'x² > 4 nunca acontece',
      ],
    },
    {
      hints: [
        'Quais x fazem x² − 4 dar zero? Esses são as pontas.',
        'As pontas são −2 e 2. Teste um x entre elas e um x fora.',
      ],
      i: 34,
      j: 0,
      t: '34',
      kind: 'lab',
      q: 'Para que valores de x vale x² − 4 < 0?',
      o: [],
      lab: { kind: 'inequality', a: 1, b: 0, c: -4, relation: '<' },
      label: 'Sua resposta',
    },
    {
      hints: [
        'Qual x faz −x² + 2x − 1 dar zero? É um só.',
        'Só em x = 1 dá zero. Nos outros x a conta é menor que zero. O sinal ≥ aceita o zero.',
      ],
      i: 34,
      j: 0,
      t: '34',
      kind: 'lab',
      q: 'Para que valores de x vale −x² + 2x − 1 ≥ 0?',
      o: [],
      lab: { kind: 'inequality', a: -1, b: 2, c: -1, relation: '≥' },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Com a = 3 e b = 2, dá 9 > 4. E com números negativos?',
        'Escolha a = −1 e b = −2. Quem tem o maior quadrado?',
      ],
      i: 2,
      j: 5,
      t: '2',
      kind: 'choice',
      q: '“Se a > b, então a² > b².” Essa frase vale para todos os números reais?',
      o: ['Falso em geral: −1 > −2, mas 1 < 4', 'Verdadeiro sempre', 'Verdadeiro só para inteiros'],
    },
    {
      hints: [
        'Qual é o menor valor que um quadrado pode ter?',
        'Quando (x − 3)² vale 0, o que sobra?',
      ],
      i: 72,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Para x real, qual é o menor valor de (x − 3)² + 5?',
      o: [],
      why: 'Por que nenhum x dá um valor menor que 5?',
    },
    {
      hints: [
        'Que valor de x faz o quadrado valer 0?',
        'Teste valores perto de 4, dos dois lados.',
      ],
      i: 73,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Para qual x real a expressão (x − 4)² + 2 tem o menor valor?',
      o: [],
      why: 'O que acontece com a expressão quando x se afasta de 4?',
    },
    {
      hints: [
        'A expressão começa em 7 e perde um quadrado. Quando ela perde menos?',
        'Qual é o menor valor que (x − 5)² pode ter?',
      ],
      i: 74,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Para x real, qual é o maior valor de 7 − (x − 5)²?',
      o: [],
      why: 'Por que aqui existe um maior valor, e não um menor?',
    },
    {
      hints: [
        'x² − 12x é o começo de um quadrado. Que número falta para completar?',
        'Escreva 40 como 36 mais alguma coisa.',
      ],
      i: 75,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Para x real, qual é o menor valor de x² − 12x + 40?',
      o: [],
      why: 'Como escrever a expressão com um quadrado mostra o menor valor?',
    },
    {
      hints: ['Teste x = 0 na equação do começo.', 'Escreva x² − 5x = 0 e ponha o x em evidência.'],
      i: 2,
      j: 0,
      t: '2',
      kind: 'choice',
      q: 'Para resolver x² = 5x, alguém dividiu os dois lados por x e achou só x = 5. Qual é o erro?',
      o: [
        'Dividir por x, que pode ser zero; perdeu-se x = 0',
        'Faltou a raiz negativa, x = −5',
        'Nenhum: dividir os dois lados por x é permitido',
      ],
    },
    {
      hints: [
        'A parábola corta o eixo deitado em quantos pontos, no máximo?',
        'Com raízes r e s, a conta é (x − r)(x − s). Cabe mais um parêntese?',
      ],
      i: 2,
      j: 3,
      t: '2',
      kind: 'numeric',
      q: 'Alguém achou 3 raízes reais diferentes numa equação do 2º grau. Qual é o máximo que ela pode ter?',
      o: [],
    },
    {
      hints: [
        'Divida a segunda equação por 2 e compare com a primeira.',
        'Teste x = 1 e x = 2. Quanto vale y em cada caso?',
      ],
      i: 98,
      j: 0,
      t: 'sistemas',
      kind: 'choice',
      q: 'Quantas soluções reais tem o sistema x + y = 4 e 2x + 2y = 8?',
      o: ['Nenhuma', 'Uma só', 'Infinitas'],
      why: 'E se a segunda equação fosse 2x + 2y = 9, quantas soluções haveria? Por quê?',
    },
    {
      hints: [
        'Se a soma é 5, então y = 5 − x. Troque o y no produto.',
        'Fica x² − 5x + 6 = 0. Quantos valores de x servem?',
      ],
      i: 26,
      j: 0,
      t: '26',
      kind: 'lab',
      q: 'Quantos pares (x, y) têm soma 5 e produto 6?',
      o: [],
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
      hints: [
        'No círculo, troque y por x + 1.',
        'Fica 2x² + 2x − 24 = 0. Quantos valores de x servem?',
      ],
      i: 26,
      j: 0,
      t: '26',
      kind: 'lab',
      q: 'Em quantos pontos a reta y = x + 1 encontra o círculo x² + y² = 25?',
      o: [],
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
      hints: [
        'Ache primeiro o t em t² − 5t + 4 = 0.',
        't pode ser 1 ou 4. Resolva x² = 1 e depois o outro.',
      ],
      i: 27,
      j: 0,
      t: '27',
      kind: 'lab',
      q: 't = x² e t² − 5t + 4 = 0. Que valores de x servem?',
      o: [],
      lab: { kind: 'substitution', a: 1, b: -5, c: 4, innerLinear: 0 },
      label: 'Sua resposta',
    },
    {
      hints: [
        'Ache primeiro o t em t² − 2t − 8 = 0.',
        't pode ser −2 ou 4. Resolva x² − 3x = −2 e depois o outro.',
      ],
      i: 27,
      j: 0,
      t: '27',
      kind: 'lab',
      q: 't = x² − 3x e t² − 2t − 8 = 0. Que valores de x servem?',
      o: [],
      lab: { kind: 'substitution', a: 1, b: -2, c: -8, innerLinear: -3 },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Que x faz x − 2 dar zero?',
        'É 2. Ponha esse x em x³ + 2x − 5. O resultado é o resto.',
      ],
      i: 23,
      j: 0,
      t: '23',
      kind: 'lab',
      q: 'Divida x³ + 2x − 5 por x − 2. Qual é o resto?',
      o: [],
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
      hints: [
        'Que x faz x − 1 dar zero?',
        'É 1. Ponha esse x em 2x³ − 3x² + x − 4. O resultado é o resto.',
      ],
      i: 23,
      j: 0,
      t: '23',
      kind: 'lab',
      q: 'Divida 2x³ − 3x² + x − 4 por x − 1. Qual é o resto?',
      o: [],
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
      hints: [
        'O que sai primeiro: o + 3 ou o 2 que multiplica o x?',
        'E se você quiser voltar à primeira equação? Dá para desfazer cada passo?',
      ],
      i: 49,
      j: 0,
      t: '49',
      kind: 'lab',
      q: 'Por que 2x + 3 = 13 e x = 5 têm a mesma solução? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: '2x + 3 = 13 e x = 5 têm a mesma solução.',
        cards: [
          'Tire 3 dos dois lados. A igualdade continua: 2x = 10.',
          'O número que multiplica o x é 2, e ele não é zero.',
          'Por isso dá para dividir os dois lados por 2: x = 5.',
          'Dá para desfazer cada passo. Então nenhuma solução some e nenhuma aparece.',
        ],
        rubric: [
          'Disse que a mesma conta é feita dos dois lados?',
          'Disse por que dá para dividir por 2?',
          'Disse que cada passo pode ser desfeito?',
        ],
        examples: [
          'Com x = 1, 2x + 3 dá 5.',
          'Com x = 2, 2x + 3 dá 7.',
          'Com x = 3, 2x + 3 dá 9.',
          'Com x = 4, 2x + 3 dá 11.',
          'Com x = 5, 2x + 3 dá 13.',
          'Com x = 6, 2x + 3 dá 15.',
          'Com x = 7, 2x + 3 dá 17.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'O que sai primeiro: o + 4 ou o 3 que multiplica o x?',
        'E se você quiser voltar à primeira equação? Dá para desfazer cada passo?',
      ],
      i: 49,
      j: 0,
      t: '49',
      kind: 'lab',
      q: 'Por que 3x + 4 = 19 e x = 5 têm a mesma solução? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: '3x + 4 = 19 e x = 5 têm a mesma solução.',
        cards: [
          'Tire 4 dos dois lados. A igualdade continua: 3x = 15.',
          'O número que multiplica o x é 3, e ele não é zero.',
          'Por isso dá para dividir os dois lados por 3: x = 5.',
          'Dá para desfazer cada passo. Então nenhuma solução some e nenhuma aparece.',
        ],
        rubric: [
          'Disse que a mesma conta é feita dos dois lados?',
          'Disse por que dá para dividir por 3?',
          'Disse que cada passo pode ser desfeito?',
        ],
        examples: [
          'Com x = 1, 3x + 4 dá 7.',
          'Com x = 2, 3x + 4 dá 10.',
          'Com x = 3, 3x + 4 dá 13.',
          'Com x = 4, 3x + 4 dá 16.',
          'Com x = 5, 3x + 4 dá 19.',
          'Com x = 6, 3x + 4 dá 22.',
          'Com x = 7, 3x + 4 dá 25.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'f multiplica por 2 e depois soma 3. O que se desfaz primeiro?',
        'Comece tirando 3. E depois?',
      ],
      i: 5,
      j: 1,
      t: '5',
      kind: 'choice',
      q: 'Se f(x) = 2x + 3, qual é a função inversa?',
      o: ['f⁻¹(x) = (x − 3)/2', 'f⁻¹(x) = 1/(2x + 3)', 'f⁻¹(x) = (x + 3)/2'],
    },
    {
      hints: ['Comece pelo de dentro: f(x) = x + 1.', 'g dobra o que recebe. Dobre x + 1 inteiro.'],
      i: 5,
      j: 3,
      t: '5',
      kind: 'choice',
      q: 'f(x) = x + 1 e g(x) = 2x. Quanto dá g(f(x))?',
      o: ['x + 2', '2x + 1', '2x + 2'],
    },
    {
      hints: ['Comece tirando 32 de 212.', 'Depois divida por 1,8.'],
      i: 5,
      j: 4,
      t: '5',
      kind: 'numeric',
      q: 'A temperatura em Fahrenheit é F = 1,8 × C + 32. Quantos graus Celsius são 212 °F?',
      o: [],
    },
    {
      hints: ['Comece por dentro. Quanto dá g(4)?', 'g dá 1. Agora faça f(1).'],
      i: 35,
      j: 0,
      t: '35',
      kind: 'lab',
      q: 'f(x) = 2x + 1 e g(x) = x − 3. Quanto dá f(g(4))?',
      o: [],
      lab: {
        a: 2,
        b: 1,
        c: -4,
        input: 4,
        secondSlope: 1,
        secondIntercept: -3,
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
      hints: ['Que x faz 3x − 2 dar 7?', 'Some 2 e depois divida por 3.'],
      i: 35,
      j: 0,
      t: '35',
      kind: 'lab',
      q: 'f(x) = 3x − 2. A inversa desfaz f. Quanto dá f⁻¹(7)?',
      o: [],
      lab: {
        a: 3,
        b: -2,
        c: -6,
        input: 7,
        secondSlope: 1,
        secondIntercept: 0,
        domainMin: -8,
        domainMax: 8,
        includeMin: true,
        includeMax: true,
        expression: '1/(x-1)',
        shape: 'sqrt',
        operation: 'inverse',
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Some f(1/5) cinco vezes. Que valor de f aparece?',
        'Depois de achar f(1/5), escreva 2/5 como 1/5 + 1/5.',
      ],
      i: 91,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Para racionais, f(x + y) = f(x) + f(y) e f(1) = 3. Quanto vale f(2/5)?',
      o: [],
      why: 'E f(p/q), com p inteiro e q inteiro positivo? Escreva a fórmula e diga por que ela vale.',
    },
    {
      hints: [
        'Com 0 camisetas ou com 50, quanto ela recebe?',
        'O maior valor fica no meio desses dois números.',
      ],
      i: 5,
      j: 0,
      t: '5',
      kind: 'numeric',
      q: 'Uma loja vende x camisetas por dia a 50 − x reais cada. Com quantas camisetas ela recebe mais?',
      o: [],
    },
    {
      hints: [
        'No chão, a altura é zero. Monte −5t² + 20t = 0.',
        'Ponha 5t em evidência: 5t × (4 − t) = 0.',
      ],
      i: 5,
      j: 5,
      t: '5',
      kind: 'choice',
      q: 'A altura de uma bola é h(t) = −5t² + 20t. Em que instante ela volta ao chão?',
      o: ['t = 2', 't = 20', 't = 4'],
    },
    {
      hints: [
        'A bola sai em t = 0 e volta em t = 4. O ponto mais alto fica no meio.',
        'Ponha t = 2 na conta da altura.',
      ],
      i: 5,
      j: 6,
      t: '5',
      kind: 'numeric',
      q: 'A altura de uma bola é h(t) = −5t² + 20t, em metros. Qual é a altura máxima?',
      o: [],
    },
    {
      hints: [
        'A cada minuto, o segundo plano cobra quanto a mais?',
        'Quantas vezes 0,30 cabe em 30?',
      ],
      i: 5,
      j: 2,
      t: '5',
      kind: 'numeric',
      q: 'Um plano custa R$ 30 fixos mais R$ 0,50 por minuto. Outro custa R$ 0,80 por minuto. Com quantos minutos os dois custam o mesmo?',
      o: [],
    },
    {
      hints: ['Em 10 anos, que altura a planta teria?', 'Por quanto tempo o modelo funciona?'],
      i: 5,
      j: 7,
      t: '5',
      kind: 'choice',
      q: 'Um modelo diz que uma planta cresce 2 cm por semana para sempre. Qual é o maior problema dele?',
      o: [
        'Funções lineares não servem para plantas',
        'Nenhuma planta cresce para sempre; o modelo vale por um período',
        'Deveria ser um crescimento exponencial sem fim',
      ],
    },
    {
      hints: [
        'Como se calcula a receita a partir do preço e da quantidade?',
        'O maior valor da parábola fica no meio dos dois zeros. Eles precisam vir antes.',
      ],
      i: 5,
      j: 8,
      t: '5',
      kind: 'ordering',
      q: 'Uma loja vende 50 − x peças por dia quando o preço é x reais. Ponha em ordem os passos para achar a maior receita.',
      o: [],
      order: [
        { label: 'O maior valor fica no meio: x = 25' },
        { label: 'Receita = preço × quantidade' },
        { label: 'R(25) = 25 × 25 = 625 reais' },
        { label: 'A receita é zero em x = 0 e em x = 50' },
        { label: 'R(x) = x(50 − x)' },
      ],
    },
    {
      hints: [
        'Invente números: R$ 100 mais R$ 50 por dia, ou R$ 70 por dia. Quanto custam 2 dias?',
        'Em que dia os dois custam o mesmo?',
      ],
      i: 5,
      j: 9,
      t: '5',
      kind: 'justification',
      rubric: [
        'Escrevi a conta de cada locadora?',
        'Achei o número de dias em que empatam?',
        'Disse qual é melhor antes e depois do empate?',
      ],
      q: 'Uma locadora cobra uma taxa fixa mais um valor por dia. Outra cobra só um valor por dia, que é maior. Como decidir qual é melhor?',
      o: [],
      e: 'Com R$ 100 mais R$ 50 por dia, ou R$ 70 por dia, as duas empatam em 5 dias. Para menos dias, a segunda custa menos. Para mais dias, a primeira. A escolha depende de quantos dias serão usados.',
      limit: 800,
    },
    {
      hints: [
        'Calcule a média das três medidas e depois a das quatro.',
        'A mediana de quatro medidas é a média das duas do meio.',
      ],
      i: 94,
      j: 0,
      t: 'dados',
      kind: 'choice',
      q: 'As medidas são 3, 5 e 10. Entra mais uma: 103. O que muda mais, a média ou a mediana?',
      o: ['A média', 'A mediana', 'As duas mudam igual'],
      why: 'Por que o 103 puxa a média muito mais que a mediana?',
    },
    {
      hints: [
        'Calcule a média antes: some as três medidas e divida por 3.',
        'Agora some as quatro, divida por 4 e compare as duas médias.',
      ],
      i: 95,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 4, 6 e 11. Entra mais uma: 104. Quanto a média sobe?',
      o: [],
      why: 'A mediana foi de 6 para 8,5. Por que ela subiu tão pouco?',
    },
    {
      hints: [
        'Ponha as quatro medidas em ordem. Quais ficam no meio?',
        'Some as duas do meio e divida por 2.',
      ],
      i: 96,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 5, 7 e 12. Entra mais uma: 105. Qual é a mediana nova?',
      o: [],
      why: 'Se a medida nova fosse 1.000 em vez de 105, a mediana mudaria? Por quê?',
    },
    {
      hints: [
        'Qual era a mediana das três medidas?',
        'Ache a mediana das quatro e compare com a antiga.',
      ],
      i: 97,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 6, 8 e 13. Entra mais uma: 106. Quanto a mediana sobe?',
      o: [],
      why: 'A média subiu 24,25. Qual das duas descreve melhor as três primeiras medidas?',
    },
    {
      hints: [
        '5% de 2.000 são 100. E 5% de 2.100?',
        'O aumento de 5% fica maior a cada ano. E o outro?',
      ],
      i: 17,
      j: 0,
      t: '17',
      kind: 'choice',
      q: 'Um salário sobe R$ 100 por ano. Outro sobe 5% por ano. Os dois começam em R$ 2.000. Qual é maior depois de muitos anos?',
      o: [
        'Os dois ficam sempre iguais',
        'O que sobe 5%, porque o aumento cresce a cada ano',
        'O que sobe R$ 100, porque 100 é mais que 5% de 2.000',
      ],
    },
    {
      hints: ['Depois de um ano, sobram 80%. Quanto dá?', 'Multiplique por 0,8 mais duas vezes.'],
      i: 17,
      j: 5,
      t: '17',
      kind: 'numeric',
      q: 'Um carro custa R$ 50.000 e perde 20% do valor a cada ano. Quanto vale depois de 3 anos, em reais?',
      o: [],
    },
    {
      hints: [
        'Uma população que dobra todo ano ocupa quanto espaço?',
        'A conta está certa. O que falta na vida real para ela continuar?',
      ],
      i: 17,
      j: 7,
      t: '17',
      kind: 'choice',
      q: 'Um valor é multiplicado pelo mesmo número todo ano (uma PG). Por que não confiar nessa previsão por muito tempo?',
      o: [
        'Porque, na prática, o crescimento encontra limites',
        'Porque toda PG acaba diminuindo',
        'Porque a fórmula vai juntando erro a cada ano',
      ],
    },
    {
      hints: [
        'Exemplo: um plano começa em 100 e soma 20 por mês. Quanto tem no 4º mês?',
        'O outro começa em 100 e multiplica por 1,1. Escreva a conta do mês n.',
      ],
      i: 15,
      j: 0,
      t: '15',
      kind: 'justification',
      rubric: [
        'Escolhi o valor inicial dos dois planos?',
        'Escrevi a conta do que soma?',
        'Escrevi a conta do que multiplica?',
      ],
      q: 'Invente dois planos de poupança. Um soma sempre o mesmo valor, e o outro multiplica sempre pelo mesmo número. Qual é a conta de cada mês?',
      o: [],
      e: 'Exemplo: somando 20, o mês n tem 100 + 20 × (n − 1). Multiplicando por 1,1, tem 100 × 1,1ⁿ⁻¹.',
      limit: 4000,
    },
    {
      hints: [
        'Use a mesma tabela para os dois: do mês 1 ao mês 10.',
        'Um gráfico sobe sempre igual. E o outro?',
      ],
      i: 15,
      j: 1,
      t: '15',
      kind: 'justification',
      rubric: [
        'Calculei dez meses de cada plano?',
        'Pus os dois no mesmo gráfico?',
        'Disse como cada um cresce?',
      ],
      q: 'Calcule os dez primeiros meses dos seus dois planos. Como fica o gráfico de cada um?',
      o: [],
      e: 'O que soma sobe em linha reta. O que multiplica sobe cada vez mais depressa.',
      limit: 4000,
    },
    {
      hints: [
        'Compare as duas colunas mês a mês.',
        'Se ninguém passa até o 10º mês, escreva isso. O que mudaria depois?',
      ],
      i: 15,
      j: 2,
      t: '15',
      kind: 'justification',
      rubric: [
        'Disse em que mês acontece, ou que não acontece?',
        'Mostrei os números dos dois nesse mês?',
        'Disse até quando a previsão vale?',
      ],
      q: 'Nos dez meses, um plano passa o outro? Em que mês? E até quando dá para confiar nessa previsão?',
      o: [],
      e: 'Em 100 + 20 por mês contra 100 × 1,1 por mês, o segundo só passa no 16º mês. Em dez meses, ninguém passa.',
      limit: 4000,
    },
    {
      hints: [
        'Quantos símbolos tem o bloco?',
        'Depois de quantas posições a estrela aparece de novo?',
      ],
      i: 115,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A posição 49 de um padrão é estrela. O bloco estrela, círculo, quadrado se repete sem parar. Qual é a próxima posição com estrela?',
      o: [],
      why: 'Como saber se há estrela numa posição bem distante, sem desenhar tudo?',
    },
    {
      hints: [
        'Quantos passos há da posição 50 até a 100?',
        'Divida os passos por 3. O resto diz quantos símbolos você ainda anda.',
      ],
      i: 116,
      j: 0,
      t: 'ciclo',
      kind: 'choice',
      q: 'A posição 50 de um padrão é círculo. O bloco estrela, círculo, quadrado se repete sem parar. Que símbolo fica na posição 100?',
      o: ['Estrela', 'Círculo', 'Quadrado'],
      why: 'Por que só o resto da divisão por 3 importa?',
    },
    {
      hints: ['Quantos blocos inteiros há em 51 posições?', 'Cada bloco tem quantos quadrados?'],
      i: 117,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A posição 51 de um padrão é quadrado. O bloco estrela, círculo, quadrado se repete desde a posição 1. Quantos quadrados há nas posições de 1 a 51?',
      o: [],
      why: 'Por que os quadrados ficam sempre nas posições múltiplas de 3?',
    },
    {
      hints: [
        'Em que posição está a primeira estrela? E a segunda?',
        'Da 1ª à 20ª estrela, quantos passos de 3 há?',
      ],
      i: 118,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A posição 52 de um padrão é estrela. O bloco estrela, círculo, quadrado se repete desde a posição 1. Em que posição fica a 20ª estrela?',
      o: [],
      why: 'Escreva uma regra para a posição da estrela de número n.',
    },
    {
      hints: [
        'No 12º mês, o aumento de R$ 10 já entrou 11 vezes. Quanto dá?',
        'Some o 1º com o 12º mês. Quantos pares iguais a esse há?',
      ],
      i: 17,
      j: 1,
      t: '17',
      kind: 'numeric',
      q: 'Alguém guarda R$ 50 no 1º mês, R$ 60 no 2º, R$ 70 no 3º, e assim por diante. Quanto guardou em 12 meses, em reais?',
      o: [],
    },
    {
      hints: [
        'Cada dobra multiplica por 2. Depois de 10 dobras, quantas camadas?',
        'São cerca de 1.000 camadas em 10 dobras. E em 20?',
      ],
      i: 17,
      j: 2,
      t: '17',
      kind: 'choice',
      q: 'Uma folha de 0,1 mm é dobrada ao meio 20 vezes. Qual é a grossura, mais ou menos?',
      o: ['2 milímetros', '100 metros', '1 metro'],
    },
    {
      hints: [
        'No dia 30 ela cobre tudo. Que tamanho tinha um dia antes?',
        'Dobrar para a frente é dividir por 2 para trás.',
      ],
      i: 17,
      j: 3,
      t: '17',
      kind: 'numeric',
      q: 'Uma planta dobra de tamanho a cada dia e cobre o lago inteiro no dia 30. Em que dia ela cobria metade do lago?',
      o: [],
    },
    {
      hints: ['Escreva as duas, uma embaixo da outra.', 'Continue: 1, 4, 7, 10… e 1, 2, 4, 8…'],
      i: 17,
      j: 4,
      t: '17',
      kind: 'choice',
      q: 'Uma sequência é 1, 4, 7… e soma 3. A outra é 1, 2, 4… e dobra. Em que termo a que dobra passa a outra pela primeira vez?',
      o: ['No 5º termo', 'No 10º termo', 'No 3º termo'],
    },
    {
      hints: ['Que regra dá 16? E que regra dá 14?', 'As duas regras começam com 2, 4, 8?'],
      i: 17,
      j: 6,
      t: '17',
      kind: 'choice',
      q: 'Uma sequência começa com 2, 4, 8. Só com isso, qual é o próximo termo?',
      o: [
        'Não dá para saber: pode ser 16, 14 ou outro',
        '14, com certeza: soma 2, soma 4, soma 6',
        '16, com certeza: cada um é o dobro',
      ],
    },
    {
      hints: [
        'Quanto dá a regra A na posição 6? Comece em 2 e some 2, 5 vezes.',
        'A dá 12. Some 5 × 4 × 3.',
      ],
      i: 28,
      j: 0,
      t: '28',
      kind: 'lab',
      q: 'A regra A começa em 2 e soma 2 por vez. B é A mais (n − 1)(n − 2)(n − 3). Quanto dá B na posição 6?',
      o: [],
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
      hints: [
        'Quanto dá a regra A na posição 7? Comece em 3 e some 3, 6 vezes.',
        'A dá 21. Some 6 × 5 × 4.',
      ],
      i: 28,
      j: 0,
      t: '28',
      kind: 'lab',
      q: 'A regra A começa em 3 e soma 3 por vez. B é A mais (n − 1)(n − 2)(n − 3). Quanto dá B na posição 7?',
      o: [],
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
        'O que muda de um termo para o seguinte?',
        'Para formar os pares, é preciso conhecer o último termo.',
      ],
      i: 17,
      j: 8,
      t: '17',
      kind: 'ordering',
      q: 'Ponha em ordem os passos para somar os 20 primeiros termos de 5, 8, 11, …',
      o: [],
      order: [
        { label: 'Achar o 20º termo: 5 + 57 = 62' },
        { label: 'Somar o primeiro e o último: 5 + 62 = 67' },
        { label: 'Contar 19 aumentos até o 20º termo: 19 × 3 = 57' },
        { label: 'Juntar os 10 pares: 10 × 67 = 670' },
        { label: 'Achar o aumento: 8 − 5 = 3' },
      ],
    },
    {
      hints: [
        'Uma regra dobra. Que número vem depois?',
        'Outra soma 2, depois 4. O que ela soma agora?',
      ],
      i: 17,
      j: 9,
      t: '17',
      kind: 'justification',
      rubric: [
        'Dei uma regra e o próximo termo dela?',
        'Dei outra regra com o mesmo começo?',
        'Concluí que três termos não decidem?',
      ],
      q: 'Por que 2, 4, 8 não basta para saber o próximo termo? Explique com duas regras.',
      o: [],
      e: 'Dobrar dá 2, 4, 8, 16. Somar 2, depois 4, depois 6 dá 2, 4, 8, 14. As duas começam igual e se separam. Seria preciso saber a regra ou ter mais termos.',
      limit: 800,
    },
    {
      hints: ['Some os cinco quadrados: 1 + 4 + 9 + …', 'Na fórmula, n é 5: 5 × 6 × 11 ÷ 6.'],
      i: 7,
      j: 0,
      t: '7',
      kind: 'numeric',
      q: 'Quanto é 1² + 2² + 3² + 4² + 5²? Confira com a fórmula n × (n + 1) × (2n + 1) ÷ 6.',
      o: [],
    },
    {
      hints: ['Escreva a fórmula com k + 1 no lugar de cada n.', 'Quanto é 2 × (k + 1) + 1?'],
      i: 7,
      j: 1,
      t: '7',
      kind: 'choice',
      q: 'Para provar 1² + … + n² = n(n + 1)(2n + 1)/6, soma-se (k + 1)² ao caso k. Aonde se deve chegar?',
      o: ['(k + 1)(k + 2)(2k + 3)/6', 'k(k + 1)(2k + 3)/6', '(k + 1)(k + 2)(2k + 1)/6'],
    },
    {
      hints: ['Faça os quatro produtos e some.', 'Na fórmula, n é 4: 4 × 5 × 6 ÷ 3.'],
      i: 7,
      j: 2,
      t: '7',
      kind: 'numeric',
      q: 'Quanto é 1 × 2 + 2 × 3 + 3 × 4 + 4 × 5? Confira com a fórmula n × (n + 1) × (n + 2) ÷ 3.',
      o: [],
    },
    {
      hints: [
        'Qual é o termo que vem depois de 1/(k(k + 1))?',
        'Some esse termo a k/(k + 1). Embaixo fica (k + 1)(k + 2).',
      ],
      i: 7,
      j: 3,
      t: '7',
      kind: 'choice',
      q: 'Para provar 1/(1 × 2) + 1/(2 × 3) + … + 1/(n(n + 1)) = n/(n + 1), qual conta se usa no passo?',
      o: [
        'k/(k + 1) + 1/((k + 1)(k + 2)) = (k + 1)/(k + 2)',
        'k/(k + 1) × 1/((k + 1)(k + 2))',
        'k/(k + 1) + 1/(k + 2) = (k + 1)/(k + 2)',
      ],
    },
    {
      hints: ['Some primeiro as parcelas até 3².', 'Até aí dá 14. Falta somar 4².'],
      i: 29,
      j: 0,
      t: '29',
      kind: 'lab',
      q: 'Quanto dá 1² + 2² + 3² + 4²?',
      o: [],
      lab: { kind: 'sum', count: 4, rule: 'squares', factor: 5 },
      label: 'Sua resposta',
    },
    {
      hints: ['Some primeiro as parcelas até 4 × 5.', 'Até aí dá 40. Falta somar 5 × 6.'],
      i: 29,
      j: 0,
      t: '29',
      kind: 'lab',
      q: 'Quanto dá 1 × 2 + 2 × 3 + … + 5 × 6?',
      o: [],
      lab: { kind: 'sum', count: 5, rule: 'products', factor: 5 },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: [
        'Antes de provar, o que precisa estar escrito?',
        'Depois do primeiro caso, o que se supõe para chegar ao próximo?',
      ],
      i: 7,
      j: 8,
      t: '7',
      kind: 'ordering',
      q: 'Ponha em ordem os passos de uma prova por indução.',
      o: [],
      order: [
        { label: 'Verificar o caso base' },
        { label: 'Supor P(k) para um k qualquer a partir da base' },
        { label: 'Provar P(k + 1) usando a hipótese e concluir' },
        { label: 'Enunciar claramente a afirmação P(n) e o n inicial' },
      ],
    },
    {
      hints: ['O próximo ímpar é 2k + 1. Some aos dois lados.', 'k² + 2k + 1 é o quadrado de quê?'],
      i: 7,
      j: 9,
      t: '7',
      kind: 'justification',
      rubric: [
        'Supus que a soma até k dá k²?',
        'Somei o próximo ímpar, 2k + 1?',
        'Cheguei a (k + 1)²?',
      ],
      q: 'Suponha que 1 + 3 + 5 + … + (2k − 1) = k². Some o próximo ímpar. Por que o resultado é (k + 1)²?',
      o: [],
      e: 'O próximo ímpar é 2k + 1. Somando aos dois lados: k² + 2k + 1 = (k + 1)². É a mesma regra, agora para k + 1. Como 1 = 1², a regra vale para todo n.',
      limit: 800,
    },
    {
      hints: [
        'Com n = 1, quanto dá cada lado?',
        'Some k + 1 à fórmula de k: k(k + 1)/2 + (k + 1). Ponha k + 1 em evidência.',
      ],
      i: 81,
      j: 0,
      t: 'inducao',
      kind: 'justification',
      rubric: [
        'Conferi o caso n = 1?',
        'Supus que vale para k?',
        'Somei k + 1 e cheguei a (k + 1)(k + 2)/2?',
      ],
      q: 'Prove que 1 + 2 + … + n = n(n + 1)/2 para todo n. Mostre o primeiro caso e como se passa de k para k + 1.',
      o: [],
      e: 'Com n = 1: 1 = 1 × 2 ÷ 2. Suponho que vale para k. Somando k + 1: k(k + 1)/2 + (k + 1) = (k + 1)(k + 2)/2, que é a fórmula para k + 1. Então vale para todo n a partir de 1.',
      limit: 4000,
    },
    {
      hints: [
        'Quanto dá a soma com um ímpar só? E 1²?',
        'Se os n primeiros somam n², quanto fica depois de somar 2n + 1?',
      ],
      i: 43,
      j: 0,
      t: '43',
      kind: 'lab',
      q: 'Por que 1 + 3 + … + (2n − 1) dá sempre n²? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: '1 + 3 + … + (2n − 1) = n² para todo n a partir de 1.',
        cards: [
          'Comece no caso n = 1: 1 = 1².',
          'Suponha que os n primeiros ímpares somem n².',
          'O próximo ímpar é 2n + 1.',
          'Some esse ímpar: n² + 2n + 1 = (n + 1)². É a mesma regra para n + 1.',
          'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
        ],
        rubric: [
          'Mostrei que a regra vale para n = 1?',
          'Supus a regra só para n, e não para todos?',
          'Mostrei que somar 2n + 1 leva ao caso seguinte?',
          'Disse a partir de que n a regra vale?',
        ],
        examples: [
          'O primeiro ímpar é 1. O próximo é 3.',
          'Os 2 primeiros ímpares somam 4. O próximo é 5.',
          'Os 3 primeiros ímpares somam 9. O próximo é 7.',
          'Os 4 primeiros ímpares somam 16. O próximo é 9.',
          'Os 5 primeiros ímpares somam 25. O próximo é 11.',
          'Os 6 primeiros ímpares somam 36. O próximo é 13.',
          'Os 7 primeiros ímpares somam 49. O próximo é 15.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Quanto dá a soma com um ímpar só? E 1²?',
        'Se os n primeiros somam n², quanto fica depois de somar 2n + 1?',
      ],
      i: 43,
      j: 0,
      t: '43',
      kind: 'lab',
      q: 'Por que 1 + 3 + … + (2n − 1) dá sempre n²? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: '1 + 3 + … + (2n − 1) = n² para todo n a partir de 1.',
        cards: [
          'Comece no caso n = 1: 1 = 1².',
          'Suponha que os n primeiros ímpares somem n².',
          'O próximo ímpar é 2n + 1.',
          'Some esse ímpar: n² + 2n + 1 = (n + 1)². É a mesma regra para n + 1.',
          'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
        ],
        rubric: [
          'Mostrei que a regra vale para n = 1?',
          'Supus a regra só para n, e não para todos?',
          'Mostrei que somar 2n + 1 leva ao caso seguinte?',
          'Disse a partir de que n a regra vale?',
        ],
        examples: [
          'O primeiro ímpar é 1. O próximo é 3.',
          'Os 2 primeiros ímpares somam 4. O próximo é 5.',
          'Os 3 primeiros ímpares somam 9. O próximo é 7.',
          'Os 4 primeiros ímpares somam 16. O próximo é 9.',
          'Os 5 primeiros ímpares somam 25. O próximo é 11.',
          'Os 6 primeiros ímpares somam 36. O próximo é 13.',
          'Os 7 primeiros ímpares somam 49. O próximo é 15.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Confira o primeiro caso: quanto dá a regra com n = 1?',
        'Some n + 1 a n(n + 1)/2. O que aparece nas duas partes?',
      ],
      i: 46,
      j: 0,
      t: '46',
      kind: 'lab',
      q: 'Por que 1 + 2 + … + n dá sempre n(n + 1)/2? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: '1 + 2 + … + n = n(n + 1)/2 para todo n a partir de 1.',
        cards: [
          'Comece no caso n = 1: 1 = (1 × 2)/2.',
          'Suponha que 1 + 2 + … + n dê n(n + 1)/2.',
          'No caso seguinte entra mais uma parcela: n + 1.',
          'Junte as duas: n(n + 1)/2 + (n + 1) = (n + 1)(n + 2)/2.',
          'É a mesma regra para n + 1. Então ela vale para todo n a partir de 1.',
        ],
        rubric: [
          'Mostrei que a regra vale para n = 1?',
          'Somei n + 1 ao que já estava suposto?',
          'Fiz a conta até chegar a (n + 1)(n + 2)/2?',
        ],
        examples: [
          'Até 1, a soma dá 1. Até 2, dá 3.',
          'Até 2, a soma dá 3. Até 3, dá 6.',
          'Até 3, a soma dá 6. Até 4, dá 10.',
          'Até 4, a soma dá 10. Até 5, dá 15.',
          'Até 5, a soma dá 15. Até 6, dá 21.',
          'Até 6, a soma dá 21. Até 7, dá 28.',
          'Até 7, a soma dá 28. Até 8, dá 36.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Confira o primeiro caso: quanto dá a regra com n = 1?',
        'Some n + 1 a n(n + 1)/2. O que aparece nas duas partes?',
      ],
      i: 46,
      j: 0,
      t: '46',
      kind: 'lab',
      q: 'Por que 1 + 2 + … + n dá sempre n(n + 1)/2? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: '1 + 2 + … + n = n(n + 1)/2 para todo n a partir de 1.',
        cards: [
          'Comece no caso n = 1: 1 = (1 × 2)/2.',
          'Suponha que 1 + 2 + … + n dê n(n + 1)/2.',
          'No caso seguinte entra mais uma parcela: n + 1.',
          'Junte as duas: n(n + 1)/2 + (n + 1) = (n + 1)(n + 2)/2.',
          'É a mesma regra para n + 1. Então ela vale para todo n a partir de 1.',
        ],
        rubric: [
          'Mostrei que a regra vale para n = 1?',
          'Somei n + 1 ao que já estava suposto?',
          'Fiz a conta até chegar a (n + 1)(n + 2)/2?',
        ],
        examples: [
          'Até 1, a soma dá 1. Até 2, dá 3.',
          'Até 2, a soma dá 3. Até 3, dá 6.',
          'Até 3, a soma dá 6. Até 4, dá 10.',
          'Até 4, a soma dá 10. Até 5, dá 15.',
          'Até 5, a soma dá 15. Até 6, dá 21.',
          'Até 6, a soma dá 21. Até 7, dá 28.',
          'Até 7, a soma dá 28. Até 8, dá 36.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: ['O lado direito é só 1 + nx.', 'Quanto é 10 × 0,1? Depois some 1.'],
      i: 7,
      j: 4,
      t: '7',
      kind: 'numeric',
      q: 'Para x ≥ −1, vale (1 + x)ⁿ ≥ 1 + nx. Com x = 0,1 e n = 10, quanto dá o lado direito?',
      o: [],
    },
    {
      hints: ['O que se supõe que vale para k?', 'A partir de 4, k + 1 é maior ou menor que 2?'],
      i: 7,
      j: 5,
      t: '7',
      kind: 'choice',
      q: 'Para provar n! > 2ⁿ a partir de n = 4, o passo escreve (k + 1)! = (k + 1) × k!. O que mais ele usa?',
      o: ['k! > 2ᵏ e k + 1 = 2', '(k + 1)! = 2 × k!', 'k! > 2ᵏ e k + 1 > 2'],
    },
    {
      hints: ['Faça uma tabela com n, n! e 2ⁿ, começando em 1.', 'Com n = 3, são 6 e 8. Continue.'],
      i: 7,
      j: 6,
      t: '7',
      kind: 'numeric',
      q: 'n! é 1 × 2 × … × n. Qual é o menor n, a partir de 1, em que n! é maior que 2ⁿ?',
      o: [],
    },
    {
      hints: [
        'Escreva o que você tem com k e o que quer com k + 1.',
        'Que conta curta liga os dois lados? Pense em 2k ≥ k + 1.',
      ],
      i: 7,
      j: 7,
      t: '7',
      kind: 'choice',
      q: 'Numa prova por indução de uma desigualdade, você já usou o que vale para k. O que costuma faltar?',
      o: [
        'Nada: o que vale para k já fecha a prova',
        'Uma desigualdade simples, que vale a partir do primeiro caso',
        'Outra prova por indução dentro do passo',
      ],
    },
    {
      hints: [
        'Confira o primeiro caso: quanto dá a regra com n = 1?',
        'Some (n + 1)² à conta suposta. Dá para pôr n + 1 em evidência?',
      ],
      i: 47,
      j: 0,
      t: '47',
      kind: 'lab',
      q: 'Por que 1² + 2² + … + n² dá sempre n(n + 1)(2n + 1)/6? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: '1² + 2² + … + n² = n(n + 1)(2n + 1)/6 para todo n a partir de 1.',
        cards: [
          'Comece no caso n = 1: 1² = (1 × 2 × 3)/6.',
          'Suponha que a soma até n dê n(n + 1)(2n + 1)/6.',
          'No caso seguinte entra mais uma parcela: (n + 1)².',
          'Junte as duas: (n + 1)[n(2n + 1) + 6(n + 1)]/6.',
          'Dentro do colchete fica (n + 2)(2n + 3). É a mesma regra para n + 1.',
          'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
        ],
        rubric: [
          'Mostrei que a regra vale para n = 1?',
          'Supus a regra só para n?',
          'Somei (n + 1)² ao que já estava suposto?',
          'Mostrei como a conta chega à regra de n + 1?',
        ],
        examples: [
          'Com n = 1, a soma dá 1. A regra dá (1 × 2 × 3)/6 = 1.',
          'Os quadrados de 1 a 2 somam 5. A regra dá (2 × 3 × 5)/6 = 5.',
          'Os quadrados de 1 a 3 somam 14. A regra dá (3 × 4 × 7)/6 = 14.',
          'Os quadrados de 1 a 4 somam 30. A regra dá (4 × 5 × 9)/6 = 30.',
          'Os quadrados de 1 a 5 somam 55. A regra dá (5 × 6 × 11)/6 = 55.',
          'Os quadrados de 1 a 6 somam 91. A regra dá (6 × 7 × 13)/6 = 91.',
          'Os quadrados de 1 a 7 somam 140. A regra dá (7 × 8 × 15)/6 = 140.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Confira o primeiro caso: quanto dá a regra com n = 1?',
        'Some (n + 1)² à conta suposta. Dá para pôr n + 1 em evidência?',
      ],
      i: 47,
      j: 0,
      t: '47',
      kind: 'lab',
      q: 'Por que 1² + 2² + … + n² dá sempre n(n + 1)(2n + 1)/6? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: '1² + 2² + … + n² = n(n + 1)(2n + 1)/6 para todo n a partir de 1.',
        cards: [
          'Comece no caso n = 1: 1² = (1 × 2 × 3)/6.',
          'Suponha que a soma até n dê n(n + 1)(2n + 1)/6.',
          'No caso seguinte entra mais uma parcela: (n + 1)².',
          'Junte as duas: (n + 1)[n(2n + 1) + 6(n + 1)]/6.',
          'Dentro do colchete fica (n + 2)(2n + 3). É a mesma regra para n + 1.',
          'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
        ],
        rubric: [
          'Mostrei que a regra vale para n = 1?',
          'Supus a regra só para n?',
          'Somei (n + 1)² ao que já estava suposto?',
          'Mostrei como a conta chega à regra de n + 1?',
        ],
        examples: [
          'Com n = 1, a soma dá 1. A regra dá (1 × 2 × 3)/6 = 1.',
          'Os quadrados de 1 a 2 somam 5. A regra dá (2 × 3 × 5)/6 = 5.',
          'Os quadrados de 1 a 3 somam 14. A regra dá (3 × 4 × 7)/6 = 14.',
          'Os quadrados de 1 a 4 somam 30. A regra dá (4 × 5 × 9)/6 = 30.',
          'Os quadrados de 1 a 5 somam 55. A regra dá (5 × 6 × 11)/6 = 55.',
          'Os quadrados de 1 a 6 somam 91. A regra dá (6 × 7 × 13)/6 = 91.',
          'Os quadrados de 1 a 7 somam 140. A regra dá (7 × 8 × 15)/6 = 140.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Quanto dá a soma com um ímpar só? E 1²?',
        'Se os n primeiros somam n², quanto fica depois de somar 2n + 1?',
      ],
      i: 48,
      j: 0,
      t: '48',
      kind: 'lab',
      q: 'Por que 1 + 3 + … + (2n − 1) dá sempre n²? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: '1 + 3 + … + (2n − 1) = n² para todo n a partir de 1.',
        cards: [
          'Comece no caso n = 1: 1 = 1².',
          'Suponha que os n primeiros ímpares somem n².',
          'O próximo ímpar é 2n + 1.',
          'Some esse ímpar: n² + 2n + 1 = (n + 1)². É a mesma regra para n + 1.',
          'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
        ],
        rubric: [
          'Mostrei que a regra vale para n = 1?',
          'Supus a regra só para n, e não para todos?',
          'Mostrei que somar 2n + 1 leva ao caso seguinte?',
          'Disse a partir de que n a regra vale?',
        ],
        examples: [
          'O primeiro ímpar é 1. O próximo é 3.',
          'Os 2 primeiros ímpares somam 4. O próximo é 5.',
          'Os 3 primeiros ímpares somam 9. O próximo é 7.',
          'Os 4 primeiros ímpares somam 16. O próximo é 9.',
          'Os 5 primeiros ímpares somam 25. O próximo é 11.',
          'Os 6 primeiros ímpares somam 36. O próximo é 13.',
          'Os 7 primeiros ímpares somam 49. O próximo é 15.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Confira o primeiro caso: quanto dão 2¹ e 1 + 1?',
        'Dobre os dois lados de 2ⁿ ≥ n + 1. O novo lado direito pode ser menor que n + 2?',
      ],
      i: 48,
      j: 0,
      t: '48',
      kind: 'lab',
      q: 'Com n = 1, 2, 3 e assim por diante, por que 2ⁿ nunca é menor que n + 1? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: '2ⁿ ≥ n + 1 para todo n a partir de 1.',
        cards: [
          'Comece no caso n = 1: 2¹ é 2, e 1 + 1 também é 2.',
          'Suponha que 2ⁿ seja pelo menos n + 1.',
          'Multiplique os dois lados por 2, que é positivo: 2ⁿ⁺¹ é pelo menos 2n + 2.',
          'Como n não é negativo, 2n + 2 é pelo menos n + 2.',
          'Então 2ⁿ⁺¹ é pelo menos n + 2. É a mesma regra para n + 1.',
        ],
        rubric: [
          'Mostrei que a regra vale para n = 1?',
          'Supus a regra só para n?',
          'Disse por que pode multiplicar os dois lados por 2?',
          'Comparei 2n + 2 com n + 2?',
          'Cheguei à regra de n + 1?',
        ],
        examples: [
          'Com n = 1, 2¹ é 2, e 1 + 1 é 2. São iguais.',
          'Com n = 2, 2ⁿ é 4, e 2 + 1 é 3.',
          'Com n = 3, 2ⁿ é 8, e 3 + 1 é 4.',
          'Com n = 4, 2ⁿ é 16, e 4 + 1 é 5.',
          'Com n = 5, 2ⁿ é 32, e 5 + 1 é 6.',
          'Com n = 6, 2ⁿ é 64, e 6 + 1 é 7.',
          'Com n = 7, 2ⁿ é 128, e 7 + 1 é 8.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Em qual delas o caso n depende de casos bem menores?',
        'O 60 se quebra em 6 × 10. De que casos ele depende?',
      ],
      i: 8,
      j: 7,
      t: '8',
      kind: 'choice',
      q: 'Numa prova por indução, dá para usar todos os casos anteriores, e não só o último. Para provar qual destas isso é preciso?',
      o: [
        'Que 1 + 2 + ... + n = n(n + 1)/2',
        'Que todo inteiro maior que 1 é produto de primos',
        'Que 2ⁿ > n',
      ],
    },
    {
      hints: [
        'O disco maior só se move quando não há nada em cima dele.',
        'Depois que o maior chega ao lugar, o que falta mover?',
      ],
      i: 8,
      j: 8,
      t: '8',
      kind: 'ordering',
      q: 'Uma torre com n discos precisa de h movimentos. Ponha em ordem os passos para levar uma torre com n + 1 discos.',
      o: [],
      order: [
        { label: 'Levar os n discos menores para cima do maior: mais h movimentos' },
        { label: 'Somar tudo: 2h + 1 movimentos' },
        { label: 'Levar os n discos menores para a haste do meio: h movimentos' },
        { label: 'Levar o disco maior para a última haste: 1 movimento' },
      ],
    },
    {
      hints: [
        'O primeiro dominó é qual parte da prova?',
        'E se um dominó não derrubar o seguinte?',
      ],
      i: 8,
      j: 9,
      t: '8',
      kind: 'justification',
      rubric: [
        'Liguei o primeiro dominó ao primeiro caso?',
        'Liguei “um derruba o outro” ao passo de k para k + 1?',
        'Disse que, sem um dos dois, a prova para?',
      ],
      q: 'Numa fila de dominós, o primeiro cai e cada um derruba o seguinte. O que isso mostra sobre a prova por indução?',
      o: [],
      e: 'O primeiro caso é o primeiro dominó que cai. O passo de k para k + 1 garante que cada um derruba o seguinte. Assim caem todos, um por um. Sem o primeiro caso, nenhum cai. Sem o passo, a queda para.',
      limit: 800,
    },
    {
      hints: [
        'O passo de k para k + 1 serve para quais k?',
        'Se cada caso leva ao seguinte, onde a fila para?',
      ],
      i: 9,
      j: 7,
      t: '9',
      kind: 'choice',
      q: 'Você provou uma afirmação por indução. O que dá para dizer dela?',
      o: [
        'Vale para todo n a partir do primeiro caso',
        'Vale só até onde foi testada',
        'Provavelmente vale',
      ],
    },
    {
      hints: ['Quanto é 2 × 2 × 2 × 2 × 2 × 2?', 'Depois tire 1.'],
      i: 8,
      j: 0,
      t: '8',
      kind: 'numeric',
      q: 'Uma torre de Hanói com n discos pede no mínimo 2ⁿ − 1 movimentos. Quantos são com 6 discos?',
      o: [],
    },
    {
      hints: [
        'Para mover o disco maior, onde os outros precisam estar?',
        'Depois que o maior chega, o que falta fazer com os outros?',
      ],
      i: 8,
      j: 1,
      t: '8',
      kind: 'choice',
      q: 'Com um disco a mais, a torre de Hanói pede o dobro dos movimentos de antes, mais 1. Por quê?',
      o: [
        'Cada disco se move duas vezes, mais um movimento extra',
        'A torre menor muda de lugar duas vezes, e o disco maior, uma',
        'O maior disco se move n vezes e os demais, uma vez',
      ],
    },
    {
      hints: [
        'Para mover o disco 3, onde precisam estar os menores?',
        'Os menores mudam de lugar duas vezes, com 3 movimentos em cada uma. O disco 3 anda uma vez.',
      ],
      i: 30,
      j: 0,
      t: '30',
      kind: 'lab',
      q: 'Leve a torre de 3 discos para a haste 3. Qual é o menor número de movimentos?',
      o: [],
      lab: { kind: 'hanoi', disks: 3, moves: [] },
      label: 'Sua resposta',
    },
    {
      hints: [
        'Para mover o disco 4, onde precisam estar os menores?',
        'Os menores mudam de lugar duas vezes, com 7 movimentos em cada uma. O disco 4 anda uma vez.',
      ],
      i: 30,
      j: 0,
      t: '30',
      kind: 'lab',
      q: 'Leve a torre de 4 discos para a haste 3. Qual é o menor número de movimentos?',
      o: [],
      lab: { kind: 'hanoi', disks: 4, moves: [] },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      hints: ['Quantas casas sobram depois de tirar uma?', 'Cada peça cobre 3 casas. Divida.'],
      i: 8,
      j: 2,
      t: '8',
      kind: 'numeric',
      q: 'Um tabuleiro 8 × 8 sem uma das casas é coberto com peças em L de 3 casas. Quantas peças são usadas?',
      o: [],
    },
    {
      hints: [
        'Divida em 4 partes iguais. Quantas têm uma casa a menos?',
        'Como tirar uma casa de cada uma das outras três com uma peça só?',
      ],
      i: 8,
      j: 3,
      t: '8',
      kind: 'choice',
      q: 'Um tabuleiro 2ⁿ × 2ⁿ sem uma casa pode ser coberto com peças em L. Como o passo da prova faz isso?',
      o: [
        'Divide em 4 quadrantes e usa o caso anterior direto em cada um',
        'Divide em 4 quadrantes, põe um L no centro e usa o caso anterior',
        'Mostra que 4ⁿ − 1 é múltiplo de 3',
      ],
    },
    {
      hints: [
        'São 16 casas. Quantas sobram sem a casa marcada?',
        'Cada peça cobre 3 casas. Divida 15 por 3.',
      ],
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'Cubra o tabuleiro 4 × 4 com peças em L, menos a casa marcada. Quantas peças são?',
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
      hints: [
        'São 64 casas. Quantas sobram sem a casa marcada?',
        'Cada peça cobre 3 casas. Divida 63 por 3.',
      ],
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'Cubra o tabuleiro 8 × 8 com peças em L, menos a casa marcada. Quantas peças são?',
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
      hints: ['Quanto é 6 × 7 ÷ 2?', 'Some a parte que já existia sem nenhuma reta.'],
      i: 8,
      j: 4,
      t: '8',
      kind: 'numeric',
      q: 'Com n retas, sem paralelas e sem três no mesmo ponto, o plano fica com 1 + n(n + 1)/2 partes. Quantas são com 6 retas?',
      o: [],
    },
    {
      hints: [
        'A 3ª reta cruza 2 retas. Em quantos pedaços ela fica cortada?',
        'Cada pedaço passa por dentro de uma parte. O que acontece com ela?',
      ],
      i: 8,
      j: 5,
      t: '8',
      kind: 'choice',
      q: 'Já há k − 1 retas no plano. Por que a reta seguinte cria exatamente k partes novas?',
      o: [
        'Ela divide ao meio cada parte que já existia',
        'Ela fica cortada em k pedaços, e cada pedaço divide uma parte',
        'Cada cruzamento com outra reta cria uma parte nova',
      ],
    },
    {
      hints: ['Conte só os jogos do time novo.', 'Contra quantos times ele joga?'],
      i: 8,
      j: 6,
      t: '8',
      kind: 'numeric',
      q: 'Num torneio, cada par de times joga uma vez. Passando de 7 para 8 times, quantos jogos há a mais?',
      o: [],
    },
    {
      hints: [
        'Desenhe 6 pontos e todas as ligações. Conte as partes.',
        'As partes são 1 + as ligações + os cruzamentos de dentro. Quantas ligações há entre 6 pontos?',
      ],
      i: 9,
      j: 0,
      t: '9',
      kind: 'choice',
      q: 'Ligue todos os pontos de um círculo. Com 1 a 5 pontos, o máximo de partes é 1, 2, 4, 8, 16. E com 6 pontos?',
      o: ['64', '31', '32'],
    },
    {
      hints: [
        'Seis testes falam de quantos números?',
        'Com n = 40, a conta vira 40 × 41 + 41. Esse número é primo?',
      ],
      i: 2,
      j: 1,
      t: '2',
      kind: 'choice',
      q: '“Testei n = 1 até 6, e n² + n + 41 deu número primo. Logo, dá sempre.” Qual é o erro?',
      o: [
        'Algum dos seis testes está errado',
        'Concluir para todos a partir de alguns exemplos',
        'Faltou testar até n = 10',
      ],
    },
    {
      hints: [
        'n² + n é n × (n + 1). Quando esse produto tem o fator 41?',
        'n ou n + 1 tem de ser múltiplo de 41. Qual acontece primeiro?',
      ],
      i: 9,
      j: 1,
      t: '9',
      kind: 'numeric',
      q: 'n² + n + 41 dá número primo para n = 0, 1, 2… Qual é o menor n em que ela não dá primo?',
      o: [],
    },
    {
      hints: [
        'Quantos casos ficaram sem teste?',
        'Um único caso que falhe derruba a frase. Dá para garantir que não há?',
      ],
      i: 9,
      j: 2,
      t: '9',
      kind: 'choice',
      q: '“A fórmula vale para n de 1 a 1.000, logo vale sempre.” Isso é:',
      o: [
        'Uma prova que testou todos os casos',
        'Uma prova por indução',
        'Um bom palpite, mas não uma prova',
      ],
    },
    {
      hints: ['A contagem começa em n = 0.', 'Conte os valores de n que deram certo, um por um.'],
      i: 9,
      j: 6,
      t: '9',
      kind: 'numeric',
      q: '2 elevado a 2ⁿ, mais 1, dá primo para n = 0, 1, 2, 3 e 4. Com n = 5, falha. Quantos casos seguidos deram certo?',
      o: [],
    },
    {
      hints: [
        'Somar 3 pula de três em três. Quantos começos são precisos?',
        'Que começo leva ao 13?',
      ],
      i: 9,
      j: 3,
      t: '9',
      kind: 'choice',
      q: 'Notas de 3 e 5 pagam qualquer valor de 8 reais em diante. A prova passa de um valor para outro com mais uma nota de 3. Quais casos é preciso conferir antes?',
      o: ['Só 8 = 3 + 5', '8 = 3 + 5 e 9 = 3 + 3 + 3', '8 = 3 + 5, 9 = 3 + 3 + 3 e 10 = 5 + 5'],
    },
    {
      hints: [
        'Veja quais valores dão certo: 3, 5, 6, 8…',
        'Se 8, 9 e 10 dão certo, o que acontece daí em diante?',
      ],
      i: 9,
      j: 4,
      t: '9',
      kind: 'numeric',
      q: 'Qual é o maior valor em reais, sem centavos, que não dá para pagar com notas de 3 e 5?',
      o: [],
    },
    {
      hints: [
        'A indução passa de um caso para o seguinte. Que afirmação não tem “o seguinte”?',
        'Pense numa frase sobre todos os triângulos. Qual é o próximo triângulo?',
      ],
      i: 9,
      j: 5,
      t: '9',
      kind: 'choice',
      q: 'Quando a prova por indução não é um bom caminho?',
      o: [
        'Quando não existe um “próximo caso”',
        'Quando n é muito grande',
        'Quando a afirmação é uma desigualdade',
      ],
    },
    {
      hints: [
        'O que fazer com o n para testar um caso?',
        'Procure um número que apareça nos dois termos da soma.',
      ],
      i: 9,
      j: 8,
      t: '9',
      kind: 'ordering',
      q: 'A regra n² + n + 41 dá números primos de n = 0 até n = 39. Ponha em ordem os passos para mostrar que ela falha em n = 40.',
      o: [],
      order: [
        { label: 'Pôr o 41 em evidência: 41 × 41' },
        { label: 'Trocar n por 40: 40² + 40 + 41' },
        { label: 'Concluir: 1.681 tem o divisor 41, então não é primo' },
        { label: 'Juntar os dois primeiros termos: 40 × 41 + 41' },
      ],
    },
    {
      hints: [
        'Se a regra valesse, quantas partes haveria com 6 pontos?',
        'Com 6 pontos são 31 partes. O que isso mostra?',
      ],
      i: 9,
      j: 9,
      t: '9',
      kind: 'justification',
      rubric: [
        'Disse qual regra parecia valer?',
        'Mostrei o caso em que ela falha?',
        'Concluí que poucos casos não provam?',
      ],
      q: 'Nas partes do círculo, 1, 2, 4, 8, 16 pareciam dobrar sempre. Por que esses cinco casos não provam a regra?',
      o: [],
      e: 'Os cinco casos sugerem que o número dobra. Com 6 pontos, daria 32, mas o máximo é 31. Cinco casos formavam um padrão que não continua. Só uma prova vale para todos.',
      limit: 800,
    },
    {
      hints: [
        'Divida esse número por um primo da lista. Que resto sobra?',
        'Todo número maior que 1 tem um fator primo. Ele pode estar na lista?',
      ],
      i: 0,
      j: 3,
      t: '0',
      kind: 'choice',
      q: 'Suponha que exista só uma lista limitada de primos. Multiplique todos e some 1. Por que surge uma contradição?',
      o: [
        'Nenhum primo da lista divide esse número, então falta um',
        'O número é par, porque o produto tem o fator 2',
        'O número é sempre primo e maior que todos',
      ],
    },
    {
      hints: [
        'Quantas escolhas há para a primeira letra?',
        'Escolhida a primeira, quantas letras restam para a segunda?',
      ],
      i: 124,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Com 5 letras diferentes, forme códigos de duas letras distintas. Trocar a ordem muda o código. Quantos códigos existem?',
      o: [],
      why: 'E se AB e BA fossem o mesmo? Quantos seriam, e por quê?',
    },
    {
      hints: [
        'A letra A pode ficar em quais posições?',
        'Conte os códigos com A na frente. Depois conte os códigos com A no fim.',
      ],
      i: 125,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Com 6 letras diferentes, forme códigos de duas letras distintas. Trocar a ordem muda o código. Quantos códigos usam a letra A?',
      o: [],
      why: 'Por que nenhum código foi contado duas vezes?',
    },
    {
      hints: [
        'Conte primeiro como se a ordem importasse.',
        'Quantas vezes cada par apareceu nessa conta?',
      ],
      i: 126,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Com 7 letras diferentes, forme pares de letras distintas. AB e BA são o mesmo par. Quantos pares existem?',
      o: [],
      why: 'Por que dividir por 2 dá a conta certa?',
    },
    {
      hints: [
        'Tire a letra A. Quantas letras restam?',
        'Com as que restam, conte as escolhas da primeira e da segunda letra.',
      ],
      i: 127,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Com 8 letras diferentes, forme códigos de duas letras distintas. Trocar a ordem muda o código. Quantos códigos não usam a letra A?',
      o: [],
      why: 'Os dois caminhos dão 42. Qual você prefere, e por quê?',
    },
    {
      hints: [
        'Escolha as casas dos dois 1. Os 2 vão no que sobra.',
        'De quantos jeitos se escolhem 2 casas entre 4?',
      ],
      i: 3,
      j: 5,
      t: '3',
      kind: 'choice',
      q: 'Quantos números diferentes se formam com os quatro algarismos 1, 1, 2 e 2?',
      o: ['4', '24', '6'],
    },
    {
      hints: [
        'Com seis letras diferentes seriam 720 ordens. Aqui há letras iguais?',
        'Divida pelas trocas dos três A, que são 6, e pelas dos dois N, que são 2.',
      ],
      i: 3,
      j: 0,
      t: '3',
      kind: 'numeric',
      q: 'Quantas ordens diferentes têm as letras da palavra BANANA?',
      o: [],
    },
    {
      hints: [
        'Ponha um R no começo. Que letras sobram?',
        'Sobram A, A, A e R. Em quantas casas esse R pode ficar?',
      ],
      i: 3,
      j: 2,
      t: '3',
      kind: 'numeric',
      q: 'Quantas ordens das letras de ARARA começam com R?',
      o: [],
    },
    {
      hints: [
        'Escolha as duas casas do A. As outras ficam com B.',
        'Há 5 casas para o primeiro A e 4 para o segundo. A ordem da escolha importa?',
      ],
      i: 3,
      j: 4,
      t: '3',
      kind: 'numeric',
      q: 'Quantas sequências de 5 letras, só com A e B, têm exatamente dois A?',
      o: [],
    },
    {
      hints: [
        'Deixe uma pessoa parada. Assim, os giros não contam de novo.',
        'De quantos jeitos sentam as outras 5?',
      ],
      i: 3,
      j: 6,
      t: '3',
      kind: 'numeric',
      q: 'De quantos jeitos 6 pessoas sentam numa mesa redonda? Mesas que só giraram contam como iguais.',
      o: [],
    },
    {
      hints: [
        'Que números você precisa conhecer antes de usar o fatorial?',
        'Olhe o resultado de cada conta. Qual passo usa esse resultado?',
      ],
      i: 3,
      j: 8,
      t: '3',
      kind: 'ordering',
      q: 'Quantas ordens diferentes têm as letras de ARARA? Ponha em ordem os passos da conta.',
      o: [],
      order: [
        { label: 'Dividir por 2!, porque trocar os R não muda a palavra: 20 ÷ 2 = 10' },
        { label: 'Dividir por 3!, porque trocar os A não muda a palavra: 120 ÷ 6 = 20' },
        { label: 'Contar as letras: 3 A e 2 R, 5 ao todo' },
        { label: 'Contar como se todas fossem diferentes: 5! = 120' },
      ],
    },
    {
      hints: [
        'Quantas senhas não têm nenhum 7? Pense em cada casa.',
        'Na conta 3 × 100, quantas vezes entra a senha 777?',
      ],
      i: 3,
      j: 9,
      t: '3',
      kind: 'justification',
      rubric: [
        'Contei as senhas sem nenhum 7?',
        'Tirei esse número de 1.000?',
        'Mostrei uma senha que 3 × 100 conta mais de uma vez?',
      ],
      q: 'De 000 a 999, quantas senhas têm pelo menos um 7? Por que 3 × 100 não serve? Explique.',
      o: [],
      e: 'Sem nenhum 7 são 9 × 9 × 9 = 729. Com pelo menos um são 1.000 − 729 = 271. A conta 3 × 100 olha uma casa por vez, e a senha 777 entra três vezes.',
      limit: 800,
    },
    {
      hints: [
        'Exemplo: 3 camisetas e 4 calças. Quantas roupas diferentes?',
        'Escreva quantas opções há em cada passo e multiplique.',
      ],
      i: 10,
      j: 0,
      t: '10',
      kind: 'justification',
      rubric: [
        'Disse quais são os passos?',
        'Disse quantas opções há em cada um?',
        'Multipliquei e escrevi o total?',
      ],
      q: 'Escolha algo da sua rotina feito em passos, como montar um lanche. De quantos jeitos dá para fazer?',
      o: [],
      e: 'Exemplo: 3 camisetas e 4 calças dão 3 × 4 = 12 roupas.',
      limit: 4000,
    },
    {
      hints: [
        'Exemplo: uma das camisetas não combina com uma das calças.',
        'Conte os jeitos proibidos e tire do total.',
      ],
      i: 10,
      j: 1,
      t: '10',
      kind: 'justification',
      rubric: [
        'Disse o que ficou proibido ou obrigatório?',
        'Mostrei a conta?',
        'Escrevi o total novo?',
      ],
      q: 'Agora ponha uma regra na sua situação, como duas opções que não podem ir juntas. Quantos jeitos sobram?',
      o: [],
      e: 'Exemplo: das 12 roupas, 1 fica proibida. Sobram 11.',
      limit: 4000,
    },
    {
      hints: [
        'Diminua: 2 opções no primeiro passo e 2 no segundo.',
        'Escreva os quatro jeitos e risque os proibidos.',
      ],
      i: 10,
      j: 2,
      t: '10',
      kind: 'justification',
      rubric: [
        'Escrevi todos os jeitos do caso pequeno?',
        'Fiz a conta para o mesmo caso?',
        'Disse se a lista e a conta dão igual?',
      ],
      q: 'Teste a sua conta num caso pequeno, com duas opções em cada passo. A lista dá o mesmo total?',
      o: [],
      e: 'Exemplo: A1, A2, B1 e B2 são 4 jeitos. Com um proibido, sobram 3, na lista e na conta.',
      limit: 4000,
    },
    {
      hints: [
        'Conte todos os caminhos. Depois conte os que passam pelo ponto amarelo.',
        'Para evitar o ponto, por onde o caminho precisa ir?',
      ],
      i: 128,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Numa malha, vá de (0, 0) até (2, 2) andando só para a direita ou para cima. Quantos caminhos evitam o ponto (1, 1)?',
      o: [],
      why: 'Descreva os dois caminhos que evitam o ponto. Por que só existem esses?',
    },
    {
      hints: [
        'Divida a rota em duas partes no ponto amarelo.',
        'Conte os jeitos de chegar ao ponto e os jeitos de sair dele.',
      ],
      i: 129,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Numa malha, vá de (0, 0) até (3, 2) andando só para a direita ou para cima. Quantos caminhos passam pelo ponto (2, 1)?',
      o: [],
      why: 'Por que multiplicar, e não somar, os dois trechos?',
    },
    {
      hints: [
        'Conte todos os caminhos e depois tire os que passam pelo ponto amarelo.',
        'Para os que passam, multiplique os jeitos de chegar pelos jeitos de sair.',
      ],
      i: 130,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Numa malha, vá de (0, 0) até (4, 2) andando só para a direita ou para cima. Quantos caminhos evitam o ponto (3, 1)?',
      o: [],
      why: 'Por que é mais fácil contar primeiro os que passam pelo ponto?',
    },
    {
      hints: [
        'Todo caminho tem 7 passos. Quantos são para cima?',
        'Escolha quais 3 dos 7 passos vão para cima.',
      ],
      i: 3,
      j: 1,
      t: '3',
      kind: 'choice',
      q: 'Numa malha de 3 por 4 casas, você vai de um canto ao outro só para a direita e para cima. Quantos caminhos há?',
      o: ['7', '12', '35'],
    },
    {
      hints: [
        'Ponha as 7 balas em fila e use 2 traços para separar as crianças.',
        'São 9 lugares. Escolha onde ficam os 2 traços.',
      ],
      i: 3,
      j: 3,
      t: '3',
      kind: 'choice',
      q: 'De quantos jeitos se dividem 7 balas iguais entre 3 crianças? Alguma pode ficar sem bala.',
      o: ['2.187', '15', '36'],
    },
    {
      hints: [
        'Se x = 5, sobra quanto para y e z?',
        'Com x = 4, são 2 jeitos. Com x = 3, são 3. Continue.',
      ],
      i: 3,
      j: 7,
      t: '3',
      kind: 'choice',
      q: 'x, y e z são inteiros de 0 para cima, com x + y + z = 5. Quantas soluções há?',
      o: ['21', '15', '125'],
    },
    {
      hints: [
        'Ponha uma peça em A e três em B. Quantas escolhas em ordem dão nisso?',
        'Trocar uma peça por outra igual muda o que está nas caixas?',
      ],
      i: 100,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'justification',
      rubric: [
        'Disse que as peças são iguais?',
        'Mostrei escolhas diferentes que dão as mesmas caixas?',
        'Cheguei a 15 divisões?',
      ],
      q: 'Você põe 4 peças iguais em 3 caixas. Por que o total não é 3 × 3 × 3 × 3 = 81? Explique.',
      o: [],
      e: 'A conta 81 trata cada peça como diferente. Uma peça em A e três em B aparece 4 vezes, uma para cada peça que vai para A. Como as peças são iguais, é uma divisão só. São 15 divisões.',
      limit: 4000,
    },
    {
      hints: [
        'Ponha as 4 na caixa A. Quantos jeitos há? E com 3 na caixa A?',
        'Com 4 em A há 1 jeito, e com 3 há 2. Continue até A ficar vazia e some.',
      ],
      i: 38,
      j: 0,
      t: '38',
      kind: 'lab',
      q: 'Você divide 4 fichas iguais em 3 caixas. Quantas divisões diferentes há? Uma caixa pode ficar vazia.',
      o: [],
      lab: { kind: 'distribution', balls: 4, boxes: 3, minimum: 0, selected: [] },
      label: 'Quantidade de casos ou fichas',
    },
    {
      hints: [
        'Ponha as 5 na caixa A. Quantos jeitos há? E com 4 na caixa A?',
        'Com 5 em A há 1 jeito, e com 4 há 2. Continue até A ficar vazia e some.',
      ],
      i: 38,
      j: 0,
      t: '38',
      kind: 'lab',
      q: 'Você divide 5 fichas iguais em 3 caixas. Quantas divisões diferentes há? Uma caixa pode ficar vazia.',
      o: [],
      lab: { kind: 'distribution', balls: 5, boxes: 3, minimum: 0, selected: [] },
      label: 'Quantidade de casos ou fichas',
      transfer: true,
    },
    {
      hints: [
        'Conte todos os trios. Depois tire os que têm A e B juntas.',
        'Se A e B já estão no trio, quantas escolhas há para a terceira pessoa?',
      ],
      i: 82,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 7 pessoas, A e B não podem ficar no mesmo grupo. Quantos grupos de três podem ser formados?',
      o: [],
      why: 'Por que contar os proibidos é mais rápido que contar os permitidos?',
    },
    {
      hints: [
        'Conte todos os trios. Depois tire os que têm A e B juntas.',
        'Se A e B já estão no trio, quantas escolhas há para a terceira pessoa?',
      ],
      i: 83,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 8 pessoas, A e B não podem ficar no mesmo grupo. Quantos grupos de três podem ser formados?',
      o: [],
      why: 'Por que contar os proibidos é mais rápido que contar os permitidos?',
    },
    {
      hints: [
        'Comece pelos trios que têm A e não têm B.',
        'Quem entra com A? Escolha 2 pessoas entre as outras 7.',
      ],
      i: 84,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 9 pessoas, estão A e B. Quantos grupos de três têm uma das duas, mas não as duas juntas?',
      o: [],
      why: 'Como conferir o 42 a partir do total de 84 trios?',
    },
    {
      hints: [
        'Conte todos os trios. Depois tire os que têm A e B juntas.',
        'Se A e B já estão no trio, quantas escolhas há para a terceira pessoa?',
      ],
      i: 85,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 10 pessoas, A e B não podem ficar no mesmo grupo. Quantos grupos de três podem ser formados?',
      o: [],
      why: 'Por que contar os proibidos é mais rápido que contar os permitidos?',
    },
    {
      hints: [
        'Imagine a pior sorte: uma pessoa em cada mês. Quantas são?',
        'Chega mais uma. Sobrou mês livre para ela?',
      ],
      i: 1,
      j: 0,
      t: '1',
      kind: 'numeric',
      q: 'Quantas pessoas são precisas para ter certeza de que duas fazem aniversário no mesmo mês? Dê o menor número.',
      o: [],
    },
    {
      hints: [
        'Imagine a pior sorte: sai uma de cada cor. Quantas são?',
        'Tire mais uma. Que cores ela pode ter?',
      ],
      i: 1,
      j: 1,
      t: '1',
      kind: 'choice',
      q: 'Numa gaveta há meias pretas, brancas e cinzas. No escuro, quantas é preciso tirar para ter certeza de um par da mesma cor?',
      o: ['6', '4', '3'],
    },
    {
      hints: [
        'Junte 1 com 100, 2 com 99… Quantos pares há?',
        'Pegue um número de cada par. São 50. E o 51º?',
      ],
      i: 1,
      j: 2,
      t: '1',
      kind: 'numeric',
      q: 'Você escolhe 51 números diferentes de 1 a 100. Quantas duplas com soma 101 aparecem com certeza?',
      o: [],
    },
    {
      hints: [
        'Numa turma de 10, o número de amigos vai de 0 a 9.',
        'O 0 e o 9 podem aparecer juntos?',
      ],
      i: 1,
      j: 6,
      t: '1',
      kind: 'numeric',
      q: 'Em 10 pessoas, se A é amigo de B, B é amigo de A. Cada uma conta os seus amigos. Quantos números diferentes podem aparecer, no máximo?',
      o: [],
    },
    {
      hints: [
        'Espalhe as fichas do jeito mais igual que der.',
        'Com 2 em cada caixa cabem 6. Onde entram as que faltam?',
      ],
      i: 37,
      j: 0,
      t: '37',
      kind: 'lab',
      q: 'Você põe 7 fichas em 3 caixas. A caixa mais cheia tem pelo menos quantas?',
      o: [],
      lab: { kind: 'drawers', boxes: 3, positions: [0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantidade de casos ou fichas',
    },
    {
      hints: [
        'Espalhe as fichas do jeito mais igual que der.',
        'Com 2 em cada caixa cabem 8. Onde entram as que faltam?',
      ],
      i: 37,
      j: 0,
      t: '37',
      kind: 'lab',
      q: 'Você põe 10 fichas em 4 caixas. A caixa mais cheia tem pelo menos quantas?',
      o: [],
      lab: { kind: 'drawers', boxes: 4, positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantidade de casos ou fichas',
      transfer: true,
    },
    {
      hints: [
        'Ponha 2 em cada caixa. Quantas fichas são?',
        'São 6, e nenhuma caixa tem 3. O que acontece com mais uma?',
      ],
      i: 36,
      j: 0,
      t: '36',
      kind: 'lab',
      q: 'Há 3 caixas. Qual é o menor número de fichas que garante uma caixa com 3 ou mais?',
      o: [],
      lab: { kind: 'quota', boxes: 3, quota: 3, extra: false },
      label: 'Quantidade',
    },
    {
      hints: [
        'Ponha 3 em cada caixa. Quantas fichas são?',
        'São 12, e nenhuma caixa tem 4. O que acontece com mais uma?',
      ],
      i: 36,
      j: 0,
      t: '36',
      kind: 'lab',
      q: 'Há 4 caixas. Qual é o menor número de fichas que garante uma caixa com 4 ou mais?',
      o: [],
      lab: { kind: 'quota', boxes: 4, quota: 4, extra: false },
      label: 'Quantidade',
      transfer: true,
    },
    {
      hints: [
        'Monte o pior caso: o máximo de peças sem nenhuma caixa chegar ao número pedido.',
        'Se cada caixa tem no máximo 2 peças, quantas cabem ao todo?',
      ],
      i: 56,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Há 3 caixas. Qual é o menor número de peças que garante uma caixa com pelo menos 3 peças, em qualquer distribuição?',
      o: [],
      why: 'Por que 6 peças não bastam e 7 bastam?',
    },
    {
      hints: [
        'Monte o pior caso: o máximo de peças sem nenhuma caixa chegar ao número pedido.',
        'Se cada caixa tem no máximo 3 peças, quantas cabem ao todo?',
      ],
      i: 57,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Há 4 caixas. Qual é o menor número de peças que garante uma caixa com pelo menos 4 peças, em qualquer distribuição?',
      o: [],
      why: 'Por que uma peça a mais que 12 muda tudo?',
    },
    {
      hints: [
        'Quantas peças cada caixa pode ter, no máximo?',
        'Encha todas as caixas até esse limite.',
      ],
      i: 58,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Há 5 caixas, e nenhuma pode ter 5 peças ou mais. Qual é o maior número de peças que cabe nelas?',
      o: [],
      why: 'Qual é o menor número de peças que garante uma caixa com 5? Por quê?',
    },
    {
      hints: [
        'Monte o pior caso: o máximo de peças sem nenhuma caixa chegar ao número pedido.',
        'Se cada caixa tem no máximo 5 peças, quantas cabem ao todo?',
      ],
      i: 59,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Há 6 caixas. Qual é o menor número de peças que garante uma caixa com pelo menos 6 peças, em qualquer distribuição?',
      o: [],
      why: 'Mostre uma distribuição de 30 peças que não chega a 6 em nenhuma caixa.',
    },
    {
      hints: [
        'Separe em regiões: só A, só B e os dois.',
        'Some as três regiões e compare com o total do grupo.',
      ],
      i: 134,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Em um grupo de 18 pessoas, 10 usam A, 9 usam B e 3 usam os dois. Quantas não usam nenhum?',
      o: [],
      why: 'Por que 10 + 9 passa de 18?',
    },
    {
      hints: [
        'Somando 11 e 10, quem foi contado duas vezes?',
        'Tire uma dessas contagens repetidas.',
      ],
      i: 135,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Em um grupo de 20 pessoas, 11 usam A, 10 usam B e 3 usam os dois. Quantas usam pelo menos um dos dois?',
      o: [],
      why: 'Por que se tira o 3 uma vez, e não duas?',
    },
    {
      hints: [
        'Das 12 que usam A, quantas não usam B?',
        'Faça o mesmo com B e junte os dois grupos.',
      ],
      i: 136,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Em um grupo de 22 pessoas, 12 usam A, 11 usam B e 3 usam os dois. Quantas usam só um dos dois?',
      o: [],
      why: 'Qual é a diferença entre “pelo menos um” e “só um”?',
    },
    {
      hints: [
        'Separe em regiões: só A, só B e os dois.',
        'Some as três regiões e compare com o total do grupo.',
      ],
      i: 137,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Em um grupo de 24 pessoas, 13 usam A, 12 usam B e 5 usam os dois. Quantas não usam nenhum?',
      o: [],
      why: 'Mostre as quatro regiões do grupo e confira que elas somam 24.',
    },
    {
      hints: [
        'Some os dois grupos. Quem entrou duas vezes?',
        'Tire uma vez os 15% que falam os dois.',
      ],
      i: 16,
      j: 2,
      t: '16',
      kind: 'numeric',
      q: '40% falam inglês, 30% falam espanhol e 15% falam os dois. Que porcentagem fala pelo menos um dos dois?',
      o: [],
    },
    {
      hints: ['Os dois podem acontecer juntos?', 'Então nada é contado duas vezes. Some.'],
      i: 16,
      j: 3,
      t: '16',
      kind: 'choice',
      q: 'A e B nunca acontecem juntos. A chance de A é 0,3 e a de B é 0,5. Qual é a chance de acontecer A ou B?',
      o: ['0,65', '0,15', '0,8'],
    },
    {
      hints: ['Independentes: uma não muda a chance da outra.', 'Multiplique 0,5 por 0,4.'],
      i: 16,
      j: 5,
      t: '16',
      kind: 'choice',
      q: 'A e B são independentes. A chance de A é 0,5 e a de B é 0,4. Qual é a chance de acontecerem os dois?',
      o: ['0,2', '0,9', '0,1'],
    },
    {
      hints: [
        'Se A acontece, qual é a chance de B?',
        'A chance dos dois juntos é 0. E a multiplicação das duas chances?',
      ],
      i: 16,
      j: 7,
      t: '16',
      kind: 'choice',
      q: 'A e B nunca acontecem juntos, e cada um pode acontecer. Eles podem ser independentes?',
      o: [
        'Sim, porque um não muda a chance do outro',
        'Não, porque se um acontece o outro não pode',
        'Depende da chance de cada um',
      ],
    },
    {
      hints: [
        'Que números do dado são pares e múltiplos de 3 ao mesmo tempo?',
        'A chance desse número é 1/6. Compare com 1/2 × 1/3.',
      ],
      i: 87,
      j: 0,
      t: 'condicional',
      kind: 'justification',
      rubric: [
        'Achei a chance de cada um?',
        'Comparei a chance dos dois juntos com a multiplicação?',
        'Disse se eles podem acontecer juntos?',
      ],
      q: 'Num dado, A é sair par e B é sair múltiplo de 3. Um muda a chance do outro? Eles podem acontecer juntos? Explique.',
      o: [],
      e: 'A tem chance 1/2 e B tem 1/3. Os dois juntos são só o 6, com chance 1/6. Como 1/2 × 1/3 = 1/6, um não muda a chance do outro. Podem acontecer juntos: no 6.',
      limit: 4000,
    },
    {
      hints: [
        'Qual é a chance de não chover em um dia?',
        'São dois dias, e um não muda o outro. Multiplique 0,7 por 0,7.',
      ],
      i: 16,
      j: 0,
      t: '16',
      kind: 'numeric',
      q: 'A chance de chuva é 30% em cada um de dois dias, e um dia não muda o outro. Qual é a chance, em %, de não chover em nenhum?',
      o: [],
    },
    {
      hints: [
        'Qual é a chance de não sair 6 em um lançamento?',
        'E em três lançamentos seguidos? Tire esse valor de 1.',
      ],
      i: 16,
      j: 1,
      t: '16',
      kind: 'choice',
      q: 'Você joga um dado 3 vezes. Qual é a chance de sair pelo menos um 6?',
      o: ['3/6 = 50%', '1 − (5/6)³ ≈ 42%', '(1/6)³'],
    },
    {
      hints: [
        'O contrário de “pelo menos um” é “nenhum”. O que é preciso saber primeiro?',
        'Com a chance de falhar em uma, como se acha a de falhar em todas?',
      ],
      i: 16,
      j: 8,
      t: '16',
      kind: 'ordering',
      q: 'Várias tentativas, uma sem mudar a outra. Ponha em ordem os passos para achar a chance de acertar pelo menos uma.',
      o: [],
      order: [
        { label: "Elevar essa probabilidade ao número de tentativas para obter 'nenhum'" },
        { label: 'Subtrair o resultado de 1' },
        { label: 'Conferir se o valor faz sentido comparado com uma tentativa só' },
        { label: 'Achar a probabilidade de falhar em uma tentativa' },
      ],
    },
    {
      hints: [
        'O contrário é não sair nenhuma vermelha. Qual é a chance de a primeira ser azul?',
        'Duas azuis: 3/5 × 3/5. Tire esse valor de 1.',
      ],
      i: 39,
      j: 0,
      t: '39',
      kind: 'lab',
      q: 'Saem duas fichas, e a primeira volta para a urna. Qual é a chance de sair pelo menos uma vermelha?',
      o: [],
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
      hints: [
        'O contrário é não sair nenhuma vermelha. Qual é a chance de a primeira ser azul?',
        'Duas azuis: 2/5 × 1/4. Tire esse valor de 1.',
      ],
      i: 39,
      j: 0,
      t: '39',
      kind: 'lab',
      q: 'Saem duas fichas, e a primeira não volta para a urna. Qual é a chance de sair pelo menos uma vermelha?',
      o: [],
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
        'Marque no painel os pares que dão soma 2 e os que dão soma 7.',
        'Trocar os dados de lugar dá outro par: (1, 6) e (6, 1) são dois.',
      ],
      i: 86,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Dois dados justos são lançados. A chance de a soma dar 7 é quantas vezes a chance de a soma dar 2?',
      o: [],
      why: 'Uma pessoa diz que as somas de 2 a 12 têm a mesma chance. O que você responde?',
    },
    {
      hints: [
        'Escreva os quatro resultados possíveis das duas moedas.',
        'Em quantos desses quatro resultados aparece uma cara só?',
      ],
      i: 16,
      j: 9,
      t: '16',
      kind: 'choice',
      q: 'Duas moedas justas são lançadas. Qual é a chance de sair exatamente uma cara?',
      o: ['1/3', '1/2', '1/4'],
      why: 'Uma pessoa respondeu 1/3. Que erro ela cometeu?',
    },
    {
      hints: ['Qual é a chance de as duas funcionarem?', 'Tire 0,9 × 0,9 de 1.'],
      i: 16,
      j: 4,
      t: '16',
      kind: 'numeric',
      q: 'Uma máquina tem duas peças. Cada uma falha com chance de 10%, sem mudar a outra. A máquina para se uma falhar. Qual é a chance, em %, de ela parar?',
      o: [],
    },
    {
      hints: [
        'Acertar e depois errar: 0,8 × 0,2.',
        'E errar e depois acertar? Some as duas ordens.',
      ],
      i: 16,
      j: 6,
      t: '16',
      kind: 'numeric',
      q: 'A Helena acerta 80% dos lances livres. Em 2 lances, um sem mudar o outro, qual é a chance, em %, de acertar exatamente um?',
      o: [],
    },
    {
      hints: [
        'Qual é a chance de saírem duas vermelhas? Faça 2/5 × 2/5.',
        'A chance é 4/25. Multiplique por 10 e tire 1.',
      ],
      i: 40,
      j: 0,
      t: '40',
      kind: 'lab',
      q: 'A rodada custa R$ 1. Se saírem duas vermelhas, o prêmio é R$ 10. Quanto se ganha, em média, por rodada?',
      o: [],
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
      hints: [
        'Qual é a chance de saírem duas vermelhas? Faça 3/5 × 1/2.',
        'A chance é 3/10. Multiplique por 12 e tire 1,5.',
      ],
      i: 40,
      j: 0,
      t: '40',
      kind: 'lab',
      q: 'A rodada custa R$ 1,50. Se saírem duas vermelhas, o prêmio é R$ 12. Quanto se ganha, em média, por rodada?',
      o: [],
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
        'Teste n = 4 e n = 5 em n × (n + 1). Qual fator é par?',
        'Que divisão em casos não deixa nenhum número de fora?',
      ],
      i: 0,
      j: 0,
      t: '0',
      kind: 'choice',
      q: 'Para provar que n² + n é sempre par, em que casos convém dividir?',
      o: ['n par ou n ímpar', 'n positivo ou n negativo', 'n primo ou n composto'],
    },
    {
      hints: ['Quais são os restos possíveis na divisão por 4?', 'Comece no 0 e pare antes do 4.'],
      i: 0,
      j: 4,
      t: '0',
      kind: 'numeric',
      q: 'Para estudar n² na divisão por 4, você separa os casos pelo resto de n na divisão por 4. Quantos casos há?',
      o: [],
    },
    {
      hints: ['Pode sobrar algum número fora dos casos?', 'E em cada caso, basta um exemplo?'],
      i: 0,
      j: 5,
      t: '0',
      kind: 'choice',
      q: 'Quando uma prova dividida em casos está completa?',
      o: [
        'Os casos cobrem tudo e cada um foi testado com um exemplo',
        'Há pelo menos dois casos e cada um foi provado',
        'Os casos cobrem todas as possibilidades e cada um foi provado',
      ],
    },
    {
      hints: [
        'Troque a frase por: “se n é ímpar, então n² é ímpar”. Escreva n = 2k + 1.',
        'Eleve ao quadrado: 4k² + 4k + 1. Isso é par ou ímpar?',
      ],
      i: 1,
      j: 9,
      t: '1',
      kind: 'justification',
      rubric: [
        'Escrevi a frase trocada?',
        'Escrevi n = 2k + 1 e fiz o quadrado?',
        'Concluí que a primeira frase também vale?',
      ],
      q: '“Se n² é par, então n é par.” Prove, começando por um n ímpar.',
      o: [],
      e: 'A frase diz o mesmo que “se n é ímpar, então n² é ímpar”. Com n = 2k + 1, n² = 4k² + 4k + 1 = 2 × (2k² + 2k) + 1, que é ímpar. Então, se n² é par, n não pode ser ímpar.',
      limit: 800,
    },
    {
      hints: [
        'Para provar pelo absurdo, supõe-se o contrário do que se quer.',
        'Se √2 fosse racional, como se escreveria?',
      ],
      i: 0,
      j: 1,
      t: '0',
      kind: 'choice',
      q: '√2 não é uma fração de inteiros. Para provar pelo absurdo, o que se supõe no começo?',
      o: [
        'Que √2 não é uma fração',
        'Que √2 é um decimal que acaba, como 1,4142',
        'Que √2 = p/q, com p e q inteiros e a fração já simplificada',
      ],
    },
    {
      hints: [
        'p² = 2q² é par. Então p é par ou ímpar?',
        'Troque p por 2k: 4k² = 2q². E q, é par ou ímpar?',
      ],
      i: 0,
      j: 2,
      t: '0',
      kind: 'numeric',
      q: 'Supondo √2 = p/q já simplificada, chega-se a p² = 2q². Que número maior que 1 divide p e q, contra o combinado?',
      o: [],
    },
    {
      hints: [
        'Para contrariar “M é o maior”, que tipo de número é preciso achar?',
        'Some 1 a M. O que acontece?',
      ],
      i: 0,
      j: 6,
      t: '0',
      kind: 'choice',
      q: 'Suponha que M é o maior número inteiro. O que contradiz isso?',
      o: [
        'M − 1 é inteiro e menor que M',
        'M + 1 é inteiro e maior que M',
        'M/2 pode não ser inteiro',
      ],
    },
    {
      hints: [
        'Uma começa em “B é falso” e chega a “A é falso”. A outra supõe o quê?',
        'Na prova pelo absurdo, o que se procura no fim?',
      ],
      i: 0,
      j: 7,
      t: '0',
      kind: 'choice',
      q: 'Para provar “se A, então B”, há o caminho do absurdo e o da frase trocada: “se não B, então não A”. Qual é a diferença?',
      o: [
        'Nenhuma: só muda o jeito de escrever o fim',
        'O absurdo prova “se B, então A”, e a frase trocada prova “se A, então B”',
        'A frase trocada é provada direto, e o absurdo supõe A e “não B” e acha uma contradição',
      ],
    },
    {
      hints: [
        'Para supor o contrário, o que precisa estar escrito antes?',
        'A contradição vem depois de qual passo?',
      ],
      i: 1,
      j: 8,
      t: '1',
      kind: 'ordering',
      q: 'Ponha em ordem os passos de uma prova pelo absurdo.',
      o: [],
      order: [
        { label: 'Supor que a afirmação é falsa' },
        { label: 'Deduzir consequências até chegar a uma contradição' },
        { label: 'Concluir que a suposição era falsa e a afirmação é verdadeira' },
        { label: 'Escrever claramente o que se quer provar' },
      ],
    },
    {
      hints: [
        'De dois inteiros seguidos, quantos são pares?',
        'Separe em dois casos: e se o primeiro for par? E se for ímpar?',
      ],
      i: 41,
      j: 0,
      t: '41',
      kind: 'lab',
      q: 'Por que o produto de dois inteiros seguidos é sempre par? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'O produto de dois inteiros seguidos é sempre par.',
        cards: [
          'Chame de n um inteiro qualquer. O seguinte é n + 1.',
          'Se n é par, o produto n(n + 1) tem um fator par.',
          'Se n é ímpar, n + 1 é par, e o produto também tem um fator par.',
          'Todo inteiro é par ou ímpar. Então o produto é sempre par.',
        ],
        rubric: [
          'Usei uma letra para um inteiro qualquer, e não um número só?',
          'Falei do caso par e do caso ímpar?',
          'Disse por que um fator par já basta?',
        ],
        examples: [
          '1 × 2 = 2, que é par.',
          '2 × 3 = 6, que é par.',
          '3 × 4 = 12, que é par.',
          '4 × 5 = 20, que é par.',
          '5 × 6 = 30, que é par.',
          '6 × 7 = 42, que é par.',
          '7 × 8 = 56, que é par.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Como se escreve um ímpar qualquer usando k?',
        'Abra (2k + 1)². Quais partes são pares?',
      ],
      i: 41,
      j: 0,
      t: '41',
      kind: 'lab',
      q: 'Por que o quadrado de um número ímpar é sempre ímpar? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'O quadrado de um número ímpar é sempre ímpar.',
        cards: [
          'Escreva o ímpar como 2k + 1, com k inteiro.',
          'O quadrado dele é 4k² + 4k + 1.',
          'Isso é 2(2k² + 2k) + 1: um número par mais 1.',
          'Par mais 1 é ímpar. Então o quadrado é sempre ímpar.',
        ],
        rubric: [
          'Escrevi o ímpar com uma letra, como 2k + 1?',
          'Abri o quadrado inteiro?',
          'Disse por que par mais 1 é ímpar?',
        ],
        examples: [
          '3² = 9, que é ímpar.',
          '5² = 25, que é ímpar.',
          '7² = 49, que é ímpar.',
          '9² = 81, que é ímpar.',
          '11² = 121, que é ímpar.',
          '13² = 169, que é ímpar.',
          '15² = 225, que é ímpar.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Suponha que ela exista e se chame r. Que fração é menor que r?',
        'A metade de r é positiva e menor que r. O que isso diz da suposição?',
      ],
      i: 44,
      j: 0,
      t: '44',
      kind: 'lab',
      q: 'Existe uma fração positiva menor que todas as outras? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Não existe uma fração positiva menor que todas as outras.',
        cards: [
          'Suponha que ela exista. Chame essa fração de r.',
          'A metade de r também é uma fração positiva.',
          'Como r é maior que zero, r/2 é menor que r.',
          'Então r não era a menor. A suposição é falsa: essa fração não existe.',
        ],
        rubric: [
          'Comecei supondo que a menor fração existe?',
          'Mostrei outra fração positiva, menor que ela?',
          'Disse por que isso derruba a suposição?',
        ],
        examples: [
          'Se a menor fosse 1, a metade dela seria 1/2.',
          'Se a menor fosse 1/2, a metade dela seria 1/4.',
          'Se a menor fosse 1/3, a metade dela seria 1/6.',
          'Se a menor fosse 1/4, a metade dela seria 1/8.',
          'Se a menor fosse 1/5, a metade dela seria 1/10.',
          'Se a menor fosse 1/6, a metade dela seria 1/12.',
          'Se a menor fosse 1/7, a metade dela seria 1/14.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Suponha que ela exista e se chame r. Que fração é menor que r?',
        'A metade de r é positiva e menor que r. O que isso diz da suposição?',
      ],
      i: 44,
      j: 0,
      t: '44',
      kind: 'lab',
      q: 'Existe uma fração positiva menor que todas as outras? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Não existe uma fração positiva menor que todas as outras.',
        cards: [
          'Suponha que ela exista. Chame essa fração de r.',
          'A metade de r também é uma fração positiva.',
          'Como r é maior que zero, r/2 é menor que r.',
          'Então r não era a menor. A suposição é falsa: essa fração não existe.',
        ],
        rubric: [
          'Comecei supondo que a menor fração existe?',
          'Mostrei outra fração positiva, menor que ela?',
          'Disse por que isso derruba a suposição?',
        ],
        examples: [
          'Se a menor fosse 1, a metade dela seria 1/2.',
          'Se a menor fosse 1/2, a metade dela seria 1/4.',
          'Se a menor fosse 1/3, a metade dela seria 1/6.',
          'Se a menor fosse 1/4, a metade dela seria 1/8.',
          'Se a menor fosse 1/5, a metade dela seria 1/10.',
          'Se a menor fosse 1/6, a metade dela seria 1/12.',
          'Se a menor fosse 1/7, a metade dela seria 1/14.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'De dois inteiros seguidos, quantos são pares?',
        'Separe em dois casos: e se o primeiro for par? E se for ímpar?',
      ],
      i: 45,
      j: 0,
      t: '45',
      kind: 'lab',
      q: 'Por que o produto de dois inteiros seguidos é sempre par? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'O produto de dois inteiros seguidos é sempre par.',
        cards: [
          'Chame de n um inteiro qualquer. O seguinte é n + 1.',
          'Se n é par, o produto n(n + 1) tem um fator par.',
          'Se n é ímpar, n + 1 é par, e o produto também tem um fator par.',
          'Todo inteiro é par ou ímpar. Então o produto é sempre par.',
        ],
        rubric: [
          'Usei uma letra para um inteiro qualquer, e não um número só?',
          'Falei do caso par e do caso ímpar?',
          'Disse por que um fator par já basta?',
        ],
        examples: [
          '1 × 2 = 2, que é par.',
          '2 × 3 = 6, que é par.',
          '3 × 4 = 12, que é par.',
          '4 × 5 = 20, que é par.',
          '5 × 6 = 30, que é par.',
          '6 × 7 = 42, que é par.',
          '7 × 8 = 56, que é par.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Como se escreve um ímpar qualquer usando k?',
        'Abra (2k + 1)². Quais partes são pares?',
      ],
      i: 45,
      j: 0,
      t: '45',
      kind: 'lab',
      q: 'Por que o quadrado de um número ímpar é sempre ímpar? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'O quadrado de um número ímpar é sempre ímpar.',
        cards: [
          'Escreva o ímpar como 2k + 1, com k inteiro.',
          'O quadrado dele é 4k² + 4k + 1.',
          'Isso é 2(2k² + 2k) + 1: um número par mais 1.',
          'Par mais 1 é ímpar. Então o quadrado é sempre ímpar.',
        ],
        rubric: [
          'Escrevi o ímpar com uma letra, como 2k + 1?',
          'Abri o quadrado inteiro?',
          'Disse por que par mais 1 é ímpar?',
        ],
        examples: [
          '3² = 9, que é ímpar.',
          '5² = 25, que é ímpar.',
          '7² = 49, que é ímpar.',
          '9² = 81, que é ímpar.',
          '11² = 121, que é ímpar.',
          '13² = 169, que é ímpar.',
          '15² = 225, que é ímpar.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Para derrubar “todo triângulo é listrado”, quantos cartões sem listras são precisos?',
        '“Nenhum é listrado” fala de quantos cartões?',
      ],
      i: 93,
      j: 0,
      t: 'logica',
      kind: 'justification',
      rubric: [
        'Disse que basta um triângulo sem listras?',
        'Escrevi a frase contrária começando com “existe”?',
        'Expliquei por que “nenhum” diz mais?',
      ],
      q: '“Todo cartão triangular é listrado.” Qual é o contrário exato dessa frase? Por que “nenhum é listrado” diz mais do que isso?',
      o: [],
      e: 'O contrário é: existe pelo menos um cartão triangular sem listras. Os outros ainda podem ter listras. “Nenhum” tira as listras de todos, e isso é mais do que o preciso.',
      limit: 4000,
    },
    {
      hints: [
        'P → Q só é falsa quando P é verdadeiro e Q é falso.',
        'A frase toda só é falsa quando o começo é verdadeiro e o P do fim é falso.',
      ],
      i: 53,
      j: 0,
      t: '53',
      kind: 'lab',
      q: 'Ache uma linha em que ((P → Q) e Q) → P dá falso. Depois diga o valor da frase nessa linha.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      hints: [
        'P → Q só é falsa quando P é verdadeiro e Q é falso.',
        'A frase toda só é falsa quando o começo é verdadeiro e o P do fim é falso.',
      ],
      i: 53,
      j: 0,
      t: '53',
      kind: 'lab',
      q: 'Ache uma linha em que ((P → Q) e Q) → P dá falso. Depois diga o valor da frase nessa linha.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      hints: [
        'Isósceles garante quantos ângulos iguais?',
        'Tente achar um isósceles com um ângulo de 40°.',
      ],
      i: 2,
      j: 4,
      t: '2',
      kind: 'choice',
      q: '“A soma é 180° e o triângulo é isósceles. Logo, os ângulos são 60°, 60° e 60°.” O que falta nessa solução?',
      o: [
        'Nada: todo isósceles tem três ângulos iguais',
        'Falta mostrar que os três são iguais, porque isósceles garante só dois',
        'A soma dos ângulos deveria ser 360°',
      ],
    },
    {
      hints: [
        'Na linha marcada, a Helena fala a verdade. Então a fala dela precisa ser verdadeira.',
        'Quem fala sempre a verdade diria “eu sempre minto”?',
      ],
      i: 42,
      j: 0,
      t: '42',
      kind: 'lab',
      q: 'A Helena diz “eu sempre minto”. O Júlio diz “a Helena fala a verdade”. As falas combinam com a linha marcada: verdadeiro ou falso?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      hints: [
        'Na linha marcada, a Helena mente. Então a fala dela precisa ser falsa.',
        'Se ela mente sempre, “eu sempre minto” é verdade. Quem mente diria uma verdade?',
      ],
      i: 42,
      j: 0,
      t: '42',
      kind: 'lab',
      q: 'A Helena diz “eu sempre minto”. O Júlio diz “a Helena fala a verdade”. As falas combinam com a linha marcada: verdadeiro ou falso?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      hints: [
        'Na linha marcada, o Júlio mente. A fala da Helena, “o Júlio mente”, é verdadeira?',
        'Agora veja a do Júlio: “nós dois mentimos”. Ela combina com o que a linha diz dele?',
      ],
      i: 54,
      j: 0,
      t: '54',
      kind: 'lab',
      q: 'A Helena diz “o Júlio mente”. O Júlio diz “nós dois mentimos”. As falas combinam com a linha marcada: verdadeiro ou falso?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      hints: [
        'Na linha marcada, o Júlio fala a verdade. A fala da Helena, “o Júlio mente”, é verdadeira?',
        'Agora veja a do Júlio: “nós dois mentimos”. Ela combina com o que a linha diz dele?',
      ],
      i: 54,
      j: 0,
      t: '54',
      kind: 'lab',
      q: 'A Helena diz “o Júlio mente”. O Júlio diz “nós dois mentimos”. As falas combinam com a linha marcada: verdadeiro ou falso?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      hints: [
        'O problema pode pedir, por exemplo, um número ímpar. O 12 serviria?',
        'O que faltou fazer com o 12?',
      ],
      i: 2,
      j: 6,
      t: '2',
      kind: 'choice',
      q: 'Uma solução termina com “logo, é 12” e não confere o que o problema pedia. Qual é o risco?',
      o: [
        'Só o de ter errado uma conta',
        'O 12 pode não cumprir uma condição do enunciado',
        'Nenhum: conta certa garante a resposta',
      ],
    },
    {
      hints: [
        'Os casos escritos continuam valendo?',
        'O que falta para nenhum número ficar de fora?',
      ],
      i: 2,
      j: 7,
      t: '2',
      kind: 'choice',
      q: 'Uma prova separa os casos “n positivo” e “n negativo”. O n = 0 não aparece. O que dizer dela?',
      o: [
        'Está toda errada',
        'Está certa, porque o zero é fácil',
        'Está incompleta até tratar o zero',
      ],
    },
    {
      hints: [
        'O que fazer para a raiz desaparecer?',
        'Elevar ao quadrado pode criar solução falsa. O que fazer com os candidatos?',
      ],
      i: 2,
      j: 8,
      t: '2',
      kind: 'ordering',
      q: 'Ponha em ordem a solução de √(x + 2) = x.',
      o: [],
      order: [
        { label: 'Achar os candidatos: x = 2 e x = −1' },
        { label: 'Fatorar: (x − 2)(x + 1) = 0' },
        { label: 'Testar na equação do começo: só x = 2 serve' },
        { label: 'Elevar os dois lados ao quadrado: x + 2 = x²' },
        { label: 'Passar tudo para um lado: x² − x − 2 = 0' },
      ],
    },
    {
      hints: [
        'Troque a e b por 1 em cada linha. Os dois lados ficam iguais?',
        'Quanto vale a − b quando os dois são 1? Dá para dividir por esse número?',
      ],
      i: 52,
      j: 0,
      t: '52',
      kind: 'lab',
      q: 'Esta conta chega a 2 = 1. Qual é a primeira linha errada? Marque e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Uma conta com a = b = 1 chega a 2 = 1.',
        givenSteps: [
          'Comece com a = b = 1 e multiplique por a: a² = ab.',
          'Tire b² dos dois lados: a² − b² = ab − b².',
          'Ponha em evidência: (a − b)(a + b) = b(a − b).',
          'Divida os dois lados por a − b: a + b = b.',
          'Troque a e b por 1: 2 = 1.',
        ],
        cards: [
          'A primeira linha errada é a quarta: ela divide os dois lados por a − b.',
          'Como a e b são iguais, a − b é zero.',
          'Não existe divisão por zero. As três linhas de cima estão certas.',
        ],
        rubric: [
          'Apontei a linha que divide por a − b?',
          'Disse quanto vale a − b nesta conta?',
          'Disse por que não dá para dividir por esse número?',
        ],
        examples: [
          'Com a = 1 e b = 1, a − b é 1 − 1.',
          'Com a = 2 e b = 2, a − b é 2 − 2.',
          'Com a = 3 e b = 3, a − b é 3 − 3.',
          'Com a = 4 e b = 4, a − b é 4 − 4.',
          'Com a = 5 e b = 5, a − b é 5 − 5.',
          'Com a = 6 e b = 6, a − b é 6 − 6.',
          'Com a = 7 e b = 7, a − b é 7 − 7.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Troque a e b por 2 em cada linha. Os dois lados ficam iguais?',
        'Quanto vale a − b quando os dois são 2? Dá para dividir por esse número?',
      ],
      i: 52,
      j: 0,
      t: '52',
      kind: 'lab',
      q: 'Esta conta chega a 4 = 2. Qual é a primeira linha errada? Marque e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Uma conta com a = b = 2 chega a 4 = 2.',
        givenSteps: [
          'Comece com a = b = 2 e multiplique por a: a² = ab.',
          'Tire b² dos dois lados: a² − b² = ab − b².',
          'Ponha em evidência: (a − b)(a + b) = b(a − b).',
          'Divida os dois lados por a − b: a + b = b.',
          'Troque a e b por 2: 4 = 2.',
        ],
        cards: [
          'A primeira linha errada é a quarta: ela divide os dois lados por a − b.',
          'Como a e b são iguais, a − b é zero.',
          'Não existe divisão por zero. As três linhas de cima estão certas.',
        ],
        rubric: [
          'Apontei a linha que divide por a − b?',
          'Disse quanto vale a − b nesta conta?',
          'Disse por que não dá para dividir por esse número?',
        ],
        examples: [
          'Com a = 1 e b = 1, a − b é 1 − 1.',
          'Com a = 2 e b = 2, a − b é 2 − 2.',
          'Com a = 3 e b = 3, a − b é 3 − 3.',
          'Com a = 4 e b = 4, a − b é 4 − 4.',
          'Com a = 5 e b = 5, a − b é 5 − 5.',
          'Com a = 6 e b = 6, a − b é 6 − 6.',
          'Com a = 7 e b = 7, a − b é 7 − 7.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Os dois triângulos novos têm um lado em comum. Que outros lados são iguais?',
        'E o ângulo entre esses dois lados? Quem o dividiu ao meio?',
      ],
      i: 6,
      j: 0,
      t: '6',
      kind: 'choice',
      q: 'Num triângulo isósceles, uma linha divide ao meio o ângulo de cima. Como provar que os ângulos da base são iguais?',
      o: [
        'Usando que a linha faz 90° com a base',
        'Usando que os ângulos somam 180°',
        'Mostrando que os dois triângulos têm dois lados iguais e o mesmo ângulo entre eles',
      ],
    },
    {
      hints: [
        'Mude os ângulos sem mudar os lados. O que aparece?',
        'Que figura tem quatro lados iguais e ângulos que não são retos?',
      ],
      i: 6,
      j: 1,
      t: '6',
      kind: 'choice',
      q: '“Toda figura de quatro lados iguais é um quadrado.” Essa frase é:',
      o: [
        'Falsa: um retângulo mostra isso',
        'Verdadeira',
        'Falsa: um losango inclinado mostra isso',
      ],
    },
    {
      hints: [
        'O terceiro lado é menor que 7 + 10 e maior que 10 − 7.',
        'Conte os inteiros entre 3 e 17, sem os dois.',
      ],
      i: 6,
      j: 2,
      t: '6',
      kind: 'numeric',
      q: 'Um triângulo tem lados 7 e 10. O terceiro lado é um número inteiro. Quantos valores ele pode ter?',
      o: [],
    },
    {
      hints: [
        'Onde está o ângulo: entre os dois lados ou fora deles?',
        'Compare AC e AD no desenho. As medidas dadas mudaram?',
      ],
      i: 6,
      j: 3,
      t: '6',
      kind: 'choice',
      q: 'Dois triângulos têm dois lados e um ângulo iguais. Eles são sempre iguais?',
      o: [
        'Não: é sempre preciso ter os três lados iguais',
        'Não: se o ângulo não fica entre os dois lados, pode falhar',
        'Sim: dois lados e um ângulo bastam sempre',
      ],
    },
    {
      hints: [
        'Qual é o maior lado? Faça o quadrado dele.',
        'Some os quadrados dos outros dois: 36 + 64.',
      ],
      i: 69,
      j: 0,
      t: 'pitagoras',
      kind: 'justification',
      rubric: [
        'Achei o maior lado?',
        'Comparei 36 + 64 com 100?',
        'Concluí pelo teorema de Pitágoras, e não pelo desenho?',
      ],
      q: 'Por que todo triângulo de lados 6, 8 e 10 é retângulo? Explique sem usar o desenho.',
      o: [],
      e: '6² + 8² = 36 + 64 = 100, e 10² = 100. Quando os quadrados dos dois lados menores somam o quadrado do maior, o triângulo é retângulo. O ângulo reto fica em frente ao lado 10.',
      limit: 4000,
    },
    {
      hints: [
        'De um canto, quantas diagonais saem? Tire ele mesmo e os dois vizinhos.',
        'São 10 × 7. Cada diagonal foi contada quantas vezes?',
      ],
      i: 6,
      j: 4,
      t: '6',
      kind: 'numeric',
      q: 'Quantas diagonais tem um polígono convexo de 10 lados?',
      o: [],
    },
    {
      hints: [
        'Os triângulos ABD e BAC têm o lado AB em comum. Que outros lados são iguais?',
        'E o ângulo entre esses lados, em A e em B?',
      ],
      i: 6,
      j: 5,
      t: '6',
      kind: 'choice',
      q: 'ABCD é um retângulo. Como provar que as diagonais AC e BD são iguais?',
      o: [
        'Usando que elas se cortam ao meio',
        'Mostrando que ABD e BAC têm dois lados iguais e um ângulo reto entre eles',
        'Usando que os quatro lados são iguais',
      ],
    },
    {
      hints: [
        'A altura forma dois triângulos semelhantes. Num deles, 4 está para h.',
        'No outro, h está para 9. Então h × h = 4 × 9.',
      ],
      i: 6,
      j: 6,
      t: '6',
      kind: 'numeric',
      q: 'Num triângulo retângulo, a altura divide o lado maior em 4 e 9. Quanto mede a altura?',
      o: [],
    },
    {
      hints: [
        'Veja 89° e 90° lado a lado. Dá para ter certeza só olhando?',
        'De onde pode vir a certeza: do desenho ou do que o problema diz?',
      ],
      i: 6,
      j: 7,
      t: '6',
      kind: 'choice',
      q: 'No desenho, um ângulo parece reto. Dá para usar isso numa prova?',
      o: [
        'Sim, se o desenho estiver bem feito',
        'Não: o problema precisa dizer, ou é preciso provar',
        'Só se for medido com transferidor',
      ],
    },
    {
      hints: [
        'Que reta nova ajuda a trazer os ângulos A e B para perto de C?',
        'Os três ângulos só se juntam depois que A e B têm cópias em C.',
      ],
      i: 6,
      j: 8,
      t: '6',
      kind: 'ordering',
      q: 'Ponha em ordem a prova de que os ângulos de um triângulo ABC somam 180°.',
      o: [],
      order: [
        { label: 'Juntar os três ângulos em C: eles formam um ângulo raso' },
        { label: 'Concluir: A + B + C = 180°' },
        { label: 'Traçar por C uma reta paralela ao lado AB' },
        { label: 'Ver em C ângulos iguais a A e a B, por causa das paralelas' },
      ],
    },
    {
      hints: [
        'O ângulo de fora e o de dentro, juntos, dão quantos graus?',
        'Os três de dentro também somam 180°. Compare as duas somas.',
      ],
      i: 68,
      j: 0,
      t: 'angulos',
      kind: 'justification',
      rubric: [
        'Disse que o de fora e o vizinho somam 180°?',
        'Disse que os três de dentro somam 180°?',
        'Comparei as duas somas?',
      ],
      q: 'Prolongue um lado de um triângulo. Por que o ângulo de fora é igual à soma dos dois ângulos de dentro que não encostam nele?',
      o: [],
      e: 'O ângulo de fora e o vizinho dele somam 180°. Os três de dentro também somam 180°. Tirando o vizinho das duas somas, sobra o de fora de um lado e os outros dois do outro.',
      limit: 4000,
    },
    {
      hints: [
        'Trace por A uma reta paralela ao lado BC. Que ângulos se repetem?',
        'Os três ângulos ficam lado a lado em A. Juntos, que volta eles formam?',
      ],
      i: 51,
      j: 0,
      t: '51',
      kind: 'lab',
      q: 'Por que os três ângulos de um triângulo somam sempre 180°? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'Os três ângulos de um triângulo somam sempre 180°.',
        cards: [
          'Trace pelo vértice A uma reta paralela ao lado BC.',
          'Nessa reta, dos dois lados de A, aparecem os ângulos de B e de C.',
          'Juntos, os três ângulos formam meia-volta em A.',
          'Meia-volta tem 180°. Então os três ângulos somam 180°.',
        ],
        rubric: [
          'Tracei a reta paralela ao lado BC?',
          'Disse por que os ângulos de B e de C aparecem em A?',
          'Expliquei para qualquer triângulo, e não para um só?',
        ],
        examples: [
          '21° + 40° + 119° dá 180°.',
          '22° + 40° + 118° dá 180°.',
          '23° + 40° + 117° dá 180°.',
          '24° + 40° + 116° dá 180°.',
          '25° + 40° + 115° dá 180°.',
          '26° + 40° + 114° dá 180°.',
          '27° + 40° + 113° dá 180°.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Trace por A uma reta paralela ao lado BC. Que ângulos se repetem?',
        'Os três ângulos ficam lado a lado em A. Juntos, que volta eles formam?',
      ],
      i: 51,
      j: 0,
      t: '51',
      kind: 'lab',
      q: 'Por que os três ângulos de um triângulo somam sempre 180°? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'Os três ângulos de um triângulo somam sempre 180°.',
        cards: [
          'Trace pelo vértice A uma reta paralela ao lado BC.',
          'Nessa reta, dos dois lados de A, aparecem os ângulos de B e de C.',
          'Juntos, os três ângulos formam meia-volta em A.',
          'Meia-volta tem 180°. Então os três ângulos somam 180°.',
        ],
        rubric: [
          'Tracei a reta paralela ao lado BC?',
          'Disse por que os ângulos de B e de C aparecem em A?',
          'Expliquei para qualquer triângulo, e não para um só?',
        ],
        examples: [
          '21° + 50° + 109° dá 180°.',
          '22° + 50° + 108° dá 180°.',
          '23° + 50° + 107° dá 180°.',
          '24° + 50° + 106° dá 180°.',
          '25° + 50° + 105° dá 180°.',
          '26° + 50° + 104° dá 180°.',
          '27° + 50° + 103° dá 180°.',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Quanto o x anda de A até M? E de M até B?',
        'Faça M menos A e depois B menos M. O que você nota nos dois resultados?',
      ],
      i: 50,
      j: 0,
      t: '50',
      kind: 'lab',
      q: 'A média dos x e a média dos y de A e B dão o ponto M. Por que M fica no meio de A e B? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Seu argumento (revise com a rubrica)',
      scene: {
        claim: 'M = ((x₁ + x₂)/2, (y₁ + y₂)/2) fica no meio de A e B.',
        cards: [
          'De A até M, o x anda (x₂ − x₁)/2 e o y anda (y₂ − y₁)/2.',
          'De M até B, o x e o y andam o mesmo tanto.',
          'Os dois trechos têm a mesma direção e o mesmo tamanho.',
          'Então M está na reta AB, à mesma distância de A e de B.',
        ],
        rubric: [
          'Calculei quanto se anda de A até M?',
          'Comparei com o caminho de M até B?',
          'Disse que M está na mesma reta de A e B?',
        ],
        examples: [
          'A = (0, 0) e B = (2, 2). M = (1, 1).',
          'A = (0, 0) e B = (4, 4). M = (2, 2).',
          'A = (0, 0) e B = (6, 6). M = (3, 3).',
          'A = (0, 0) e B = (8, 8). M = (4, 4).',
          'A = (0, 0) e B = (10, 10). M = (5, 5).',
          'A = (0, 0) e B = (12, 12). M = (6, 6).',
          'A = (0, 0) e B = (14, 14). M = (7, 7).',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'Quanto o x anda de A até M? E de M até B?',
        'Faça M menos A e depois B menos M. O que você nota nos dois resultados?',
      ],
      i: 50,
      j: 0,
      t: '50',
      kind: 'lab',
      q: 'A média dos x e a média dos y de A e B dão o ponto M. Por que M fica no meio de A e B? Ponha as ideias em ordem e explique.',
      o: [],
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Seu argumento (revise com a rubrica)',
      transfer: true,
      scene: {
        claim: 'M = ((x₁ + x₂)/2, (y₁ + y₂)/2) fica no meio de A e B.',
        cards: [
          'De A até M, o x anda (x₂ − x₁)/2 e o y anda (y₂ − y₁)/2.',
          'De M até B, o x e o y andam o mesmo tanto.',
          'Os dois trechos têm a mesma direção e o mesmo tamanho.',
          'Então M está na reta AB, à mesma distância de A e de B.',
        ],
        rubric: [
          'Calculei quanto se anda de A até M?',
          'Comparei com o caminho de M até B?',
          'Disse que M está na mesma reta de A e B?',
        ],
        examples: [
          'A = (0, 1) e B = (2, 3). M = (1, 2).',
          'A = (0, 1) e B = (4, 5). M = (2, 3).',
          'A = (0, 1) e B = (6, 7). M = (3, 4).',
          'A = (0, 1) e B = (8, 9). M = (4, 5).',
          'A = (0, 1) e B = (10, 11). M = (5, 6).',
          'A = (0, 1) e B = (12, 13). M = (6, 7).',
          'A = (0, 1) e B = (14, 15). M = (7, 8).',
        ],
      },
      open: true,
      limit: 1000,
    },
    {
      hints: [
        'O ponto do meio tem a média das coordenadas. Qual é ele?',
        'Meça dele até A e até B. Use 2 e 1,5.',
      ],
      i: 132,
      j: 0,
      t: 'coordenadas',
      kind: 'justification',
      rubric: [
        'Achei o ponto (2; 1,5)?',
        'Calculei as três distâncias?',
        'Disse que as três dão 2,5?',
      ],
      q: 'A é (0, 0), B é (4, 0) e C é (4, 3). Qual é o ponto do meio de AC? Mostre que ele está à mesma distância de A, B e C.',
      o: [],
      e: 'O meio de AC é (2; 1,5). Dele até A, a distância é a raiz de 4 + 2,25, que é 2,5. Até C também. Até B, também são 2 na horizontal e 1,5 na vertical: 2,5. As três são iguais.',
      limit: 4000,
    },
    {
      hints: [
        'Escolha um retângulo 3 × 2. Qual é a área? E a do 6 × 4?',
        'Quantas vezes o retângulo pequeno cabe no grande?',
      ],
      i: 119,
      j: 0,
      t: 'proporcao',
      kind: 'justification',
      rubric: [
        'Calculei a área antes e depois?',
        'Comparei as duas áreas?',
        'Expliquei que os dois lados dobram?',
      ],
      q: 'Todos os lados de uma figura dobram. O Júlio diz que a área também dobra. Ele tem razão? Explique.',
      o: [],
      e: 'Não. Um retângulo 3 × 2 tem área 6. Com os lados dobrados, 6 × 4 tem área 24, que é 4 vezes 6. Dobram a largura e a altura: 2 × 2 = 4. O mesmo vale para qualquer figura.',
      limit: 4000,
    },
    {
      hints: [
        'Pense num triângulo de base 4 e altura 2. Triplique as duas medidas.',
        'Compare as áreas: 4 × 2 ÷ 2 e 12 × 6 ÷ 2.',
      ],
      i: 6,
      j: 9,
      t: '6',
      kind: 'justification',
      rubric: [
        'Disse que a base fica 3 vezes maior?',
        'Disse que a altura também fica 3 vezes maior?',
        'Concluí que 3 × 3 = 9?',
      ],
      q: 'Os lados de um triângulo ficam 3 vezes maiores. Por que a área fica 9 vezes maior? Explique.',
      o: [],
      e: 'A base fica 3 vezes maior, e a altura também. A área é base vezes altura dividido por 2. Então ela fica 3 × 3 = 9 vezes maior.',
      limit: 800,
    },
    {
      hints: ['Quanto mede cada lado novo? Multiplique 3 e 2 por 2.', 'Agora multiplique 6 por 4.'],
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'Um retângulo tem lados 3 e 2. Você multiplica os dois lados por 2. Qual é a área nova?',
      o: [],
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
      hints: ['Quanto mede cada lado novo? Multiplique 3 e 2 por 3.', 'Agora multiplique 9 por 6.'],
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'Um retângulo tem lados 3 e 2. Você multiplica os dois lados por 3. Qual é a área nova?',
      o: [],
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
        'O lado do triângulo menor é que parte do lado do maior?',
        'A altura dele também é a metade. Multiplique as duas metades.',
      ],
      i: 71,
      j: 0,
      t: 'semelhanca',
      kind: 'justification',
      rubric: [
        'Disse que a base do menor é metade?',
        'Disse que a altura também é metade?',
        'Concluí que 1/2 × 1/2 = 1/4?',
      ],
      q: 'Uma linha liga os meios de dois lados de um triângulo. Por que o triângulo menor tem 1/4 da área do maior?',
      o: [],
      e: 'A linha é paralela ao terceiro lado e mede a metade dele. A altura do menor também é a metade. A área fica 1/2 × 1/2 = 1/4.',
      limit: 4000,
    },
    {
      hints: ['Troque r por 2r na área πr².', 'Quanto é (2r)²?'],
      i: 70,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'O raio de um círculo dobra. A área fica multiplicada por quanto?',
      o: [],
      why: 'E o contorno do círculo? Por que os dois fatores são diferentes?',
    },
    {
      hints: [
        'Deixe o lado 5 como base e gire o lado 7. Quando a altura é maior?',
        'Com a maior altura, calcule base vezes altura dividido por 2.',
      ],
      i: 88,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Dois lados de um triângulo medem 5 e 7. Qual é a maior área que ele pode ter?',
      o: [],
      why: 'Por que a altura nunca passa de 7?',
    },
    {
      hints: [
        'Compare o triângulo com os pedaços do retângulo que ficaram de fora.',
        'Que figura se forma com duas cópias do triângulo?',
      ],
      i: 131,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um triângulo e um retângulo têm a mesma base e a mesma altura. A área do triângulo é que fração da área do retângulo?',
      o: [],
      why: 'Por que o resultado não muda quando o vértice vai para o lado?',
    },
    {
      hints: [
        'Procure os pares de números inteiros com produto 12.',
        'Comece com uma fila só e vá aumentando as filas.',
      ],
      i: 144,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Com 12 quadradinhos, quantos retângulos diferentes dá para montar, sem buraco? 3 × 4 e 4 × 3 contam como um só.',
      o: [],
      why: 'O de 3 × 4 tem perímetro 14. O que falta conferir para dizer que 14 é o menor?',
    },
    {
      hints: [
        'Mude a largura, o fundo e o canto cortado. Quais são as medidas?',
        'Na escala 1 : 50, 1 cm da planta são 50 cm de verdade. Quanto mede cada lado no desenho?',
      ],
      i: 13,
      j: 0,
      t: '13',
      kind: 'justification',
      rubric: [
        'Escrevi as medidas de verdade, com a unidade?',
        'Escrevi a escala?',
        'Escrevi quanto cada lado mede na planta?',
      ],
      q: 'Monte na tela a planta de uma sala com um canto cortado. Quais são as medidas de verdade e as da planta?',
      o: [],
      e: 'Exemplo: 3 m por 4 m, com um canto de 1 m por 2 m. Na escala 1 : 50, os lados ficam com 6 cm e 8 cm.',
      limit: 4000,
    },
    {
      hints: [
        'Primeiro jeito: corte a planta em dois retângulos e some.',
        'Segundo jeito: faça o retângulo inteiro e tire o canto.',
      ],
      i: 13,
      j: 1,
      t: '13',
      kind: 'justification',
      rubric: [
        'Somei as partes?',
        'Tirei o canto do retângulo inteiro?',
        'Comparei os dois resultados?',
      ],
      q: 'Ache a área da sua sala de dois jeitos: somando partes e tirando o canto. Os dois dão o mesmo?',
      o: [],
      e: 'Exemplo: 3 × 4 − 1 × 2 = 10 m². Em partes: 2 × 2 + 3 × 2 = 10 m².',
      limit: 4000,
    },
    {
      hints: [
        'Quanto vale um quadradinho? Na escala 1 : 50, ele tem 0,5 m de lado.',
        'Aumente um lado em 0,1 m. Quanto a área muda?',
      ],
      i: 13,
      j: 2,
      t: '13',
      kind: 'justification',
      rubric: [
        'Contei os quadradinhos e passei para metros quadrados?',
        'Comparei com a conta?',
        'Disse quanto a área muda com 10 cm a mais?',
      ],
      q: 'Conte os quadradinhos da planta. Dá a mesma área da conta? E se um lado tivesse 10 cm a mais?',
      o: [],
      e: 'Exemplo: 40 quadradinhos de 0,25 m² são 10 m². Com 3,1 m no lugar de 3 m, a área passa a 10,4 m².',
      limit: 4000,
    },
    {
      hints: [
        'Que cores um dominó cobre?',
        'Os dois cantos opostos têm a mesma cor. Quantas casas de cada cor sobram?',
      ],
      i: 1,
      j: 3,
      t: '1',
      kind: 'choice',
      q: 'Um tabuleiro 8 × 8 perde dois cantos opostos. Dá para cobrir o resto com dominós 2 × 1?',
      o: [
        'Não: sobram 32 casas de uma cor e 30 da outra',
        'Sim: são 62 casas, e 31 dominós cobrem 62',
        'Depende da ordem em que os dominós são postos',
      ],
    },
    {
      hints: [
        'Tire dois cantos opostos no tabuleiro. Que cor eles têm?',
        'Cada dominó cobre uma casa de cada cor. Quantas sobram de cada?',
      ],
      i: 2,
      j: 9,
      t: '2',
      kind: 'justification',
      rubric: [
        'Disse que os dois cantos têm a mesma cor?',
        'Contei 32 casas de uma cor e 30 da outra?',
        'Disse que cada dominó cobre uma de cada cor?',
      ],
      q: 'Por que um tabuleiro 8 × 8 sem dois cantos opostos não pode ser coberto por dominós? Explique com as cores.',
      o: [],
      e: 'Os dois cantos opostos têm a mesma cor. Sobram 32 casas de uma cor e 30 da outra. Cada dominó cobre uma casa de cada cor. Então 31 dominós pediriam 31 e 31, e isso não existe ali.',
      limit: 800,
    },
    {
      hints: [
        'O volume é a área da base vezes a altura. A área da base muda quanto?',
        'A base fica 4 vezes maior, e a altura cai pela metade. E o volume?',
      ],
      i: 89,
      j: 0,
      t: 'espacial',
      kind: 'justification',
      rubric: [
        'Disse que a base fica 4 vezes maior?',
        'Disse que a altura fica a metade?',
        'Concluí que o volume dobra?',
      ],
      q: 'O raio de um cilindro dobra, e a altura cai pela metade. O volume aumenta, diminui ou fica igual? Explique.',
      o: [],
      e: 'Com o raio dobrado, a área da base fica 2 × 2 = 4 vezes maior. A altura fica a metade. 4 ÷ 2 = 2, então o volume dobra.',
      limit: 4000,
    },
    {
      hints: [
        'Mude o t na tela. O que acontece com o z?',
        'O plano z = 2 pede z igual a 2. Algum ponto da reta tem isso?',
      ],
      i: 90,
      j: 0,
      t: 'analitica3d',
      kind: 'justification',
      rubric: [
        'Disse que z é sempre 0 na reta?',
        'Concluí que ela não encontra z = 2?',
        'Disse que ela fica inteira no plano z = 0?',
      ],
      q: 'Uma reta passa pelos pontos (1 + t, t, 0). Ela encontra o plano z = 2? E o plano z = 0? Explique.',
      o: [],
      e: 'Em todos os pontos da reta, z é 0, qualquer que seja o t. Por isso ela nunca encontra o plano z = 2. No plano z = 0, ela está inteira.',
      limit: 4000,
    },
    {
      hints: [
        'Tire cubos sem mudar a pilha mais alta de cada vista.',
        'Deixe duas pilhas em cantos opostos. As duas vistas mudam?',
      ],
      i: 133,
      j: 0,
      t: 'cubos',
      kind: 'justification',
      rubric: [
        'Mostrei uma montagem com 8 cubos?',
        'Mostrei outra com as mesmas vistas?',
        'Contei os cubos das duas?',
      ],
      q: 'De frente e de lado, você vê alturas 2 e 2. A base é 2 × 2. São sempre 8 cubos? Mostre duas montagens.',
      o: [],
      e: 'Não. Quatro pilhas de 2 dão 8 cubos. Duas pilhas de 2 em cantos opostos dão 4 cubos e mostram as mesmas vistas de frente e de lado.',
      limit: 4000,
    },
    {
      hints: ['Junte a de 11 com a de 4. Quanto dá?', 'Some 3, 2, 2 e 5 ao que você já tem.'],
      i: 149,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'As peças têm 11, 4, 3, 2, 2 e 5 cubos. Quantos cubos há ao todo?',
      o: [],
    },
    {
      hints: [
        'Comece pela peça de 11 cubos. Em que canto ela cabe?',
        'Depois ponha a de 3 em pé, numa coluna. Gire o cubo para ver atrás.',
      ],
      i: 149,
      j: 1,
      t: 'oficina-pecas',
      kind: 'pieces',
      q: 'Monte o cubo com todas as peças, sem deixar buraco nem passar da borda.',
      o: [],
    },
    {
      hints: [
        'Ponha uma fileira atrás da outra. A frente muda?',
        'Olhe de cima. O que aparece agora?',
      ],
      i: 149,
      j: 2,
      t: 'oficina-pecas',
      kind: 'justification',
      rubric: [
        'Mostrei duas construções?',
        'Disse que as duas são iguais de frente?',
        'Disse que vista mostra a diferença?',
      ],
      q: 'Duas construções diferentes podem ser iguais vistas de frente? Mostre um exemplo e diga de onde se vê a diferença.',
      o: [],
      e: 'Sim. Uma fileira de dois cubos e duas fileiras, uma atrás da outra, são iguais de frente. De cima, ou de lado, aparece a segunda fileira.',
      limit: 4000,
    },
  ],
  roundGroups = [
    ['Códigos e bases', [0, 1, 2, 3], [4, 5, 6, 7, 8, 9], [10, 11, 12, 13]],
    ['Divisão e cortes', [14, 15, 16, 17, 18], [19, 20, 21, 22, 23], [24, 25, 26, 27]],
    ['Restos e saltos', [28, 29, 30, 31], [32, 33, 34, 35, 36], [37, 38, 39]],
    ['Trocas e partes', [40, 41, 42, 43], [44, 45, 46, 47], [48, 49, 50, 51, 52]],
    ['Identidades', [53, 54, 55], [56, 57, 58, 59], [60, 61, 62, 63]],
    ['Raízes sob teste', [64, 65, 66, 67, 68], [69, 70, 71, 72, 73, 74], [75, 76, 77, 78, 79]],
    ['Intervalos e sinais', [80, 81, 82], [83, 84, 85], [86, 87, 88, 89]],
    ['Sistemas e fatores', [90, 91, 92], [93, 94, 95, 96], [97, 98, 99, 100]],
    ['Máquinas de funções', [101, 102, 103], [104, 105, 106], [107, 108, 109]],
    [
      'Decisões e modelos',
      [110, 111, 112, 113],
      [114, 115, 116, 117],
      [118, 119, 120, 121, 122, 123],
    ],
    ['Prever padrões', [124, 125, 126, 127], [128, 129, 130, 131, 132], [133, 134, 135, 136]],
    ['Camadas e somas', [137, 138, 139, 140, 141, 142], [143, 144, 145], [146, 147, 148, 149]],
    ['Indução e limites', [150, 151, 152, 153], [154, 155, 156, 157], [158, 159, 160, 161]],
    ['Dividir para resolver', [162, 163, 164, 165], [166, 167, 168, 169], [170, 171, 172, 173]],
    ['Conjecturas', [174, 175, 176, 177], [178, 179, 180], [181, 182, 183]],
    [
      'Ordem e repetição',
      [184, 185, 186, 187, 188],
      [189, 190, 191, 192],
      [193, 194, 195, 196, 197],
    ],
    ['Rotas e grupos', [198, 199, 200, 201], [202, 203, 204, 205, 206], [207, 208, 209, 210]],
    ['Garantias', [211, 212, 213, 214], [215, 216, 217, 218], [219, 220, 221, 222]],
    [
      'Eventos e conjuntos',
      [223, 224, 225, 226, 227],
      [228, 229, 230, 231],
      [232, 233, 234, 235, 236],
    ],
    ['Risco e retorno', [237, 238], [239, 240], [241, 242]],
    [
      'Provas por casos',
      [243, 244, 245, 246],
      [247, 248, 249, 250, 251],
      [252, 253, 254, 255, 256, 257],
    ],
    ['Lógica em revisão', [258, 259, 260, 261], [262, 263, 264, 265], [266, 267, 268, 269, 270]],
    [
      'Argumentos na figura',
      [271, 272, 273, 274, 275],
      [276, 277, 278, 279, 280, 281],
      [282, 283, 284, 285, 286],
    ],
    ['Escalas e áreas', [287, 288, 289, 290, 291], [292, 293, 294, 295], [296, 297, 298, 299, 300]],
    ['Oficina 3D', [301, 302, 303], [304, 305], [306]],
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
      'Um tabuleiro de 16 × 16 perdeu uma casa. Para cobrir as restantes sem sobreposição, quantas peças de três casas seriam necessárias?',
      '85',
      '84',
      'Restam 255 casas. Dividir por 3 dá 85 peças. A contagem sozinha não prova que elas se encaixam.',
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
      'Na malha, parta de (0, 0) e chegue a (4, 2) com passos unitários para a direita ou para cima. O ponto (0, 1) está bloqueado. Quantas rotas restam?',
      '10',
      '5',
      'Das 15 rotas, 5 começam subindo e passam pelo bloqueio. Nas demais, o primeiro passo é à direita. Escolha dois dos cinco passos restantes para subir.',
    ],
    [
      'Qual é o menor número de mensagens que garante pelo menos quatro recebidas no mesmo dia da semana, independentemente da distribuição?',
      '22',
      '21',
      'Com três mensagens em cada um dos sete dias, chegamos a 21 sem reunir quatro em um dia. A mensagem seguinte garante a quarta em algum dia.',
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
  distractors = [
    ['Cada algarismo 1 vale a mesma coisa.', 'Basta somar as duas primeiras posições.'],
    ['O menor divisor primo é sempre a melhor escolha.', 'Um divisor de 56 sempre serve para 42.'],
    [
      'Os dois números são pares, então basta continuar.',
      'Qualquer quantidade de saltos muda o resto.',
    ],
    ['Só a maior mudou de tamanho.', 'A soma das duas turmas diminuiu em 6.'],
    ['O produto aparece uma única vez na expansão.', 'A soma dos quadrados é o quadrado da soma.'],
    [
      'Elevar ao quadrado preserva qualquer igualdade nos dois sentidos.',
      'Todo valor inteiro é válido no domínio.',
    ],
    [
      'O sinal estrito inclui os pontos onde a expressão zera.',
      'O quadrado é negativo entre −3 e 3.',
    ],
    ['Só se pode cancelar um número positivo.', 'O fator que sobra após cancelar x é sempre zero.'],
    ['A ordem nunca altera uma composição.', 'Somamos três depois de aplicar a função externa.'],
    ['Só a tarifa por hora importa.', 'Dividimos a diferença inicial pelo preço maior.'],
    ['Todo padrão crescente é geométrico.', 'Três pontos determinam qualquer sequência.'],
    [
      'Duas bordas de n casas bastam para fechar o canto.',
      'A diferença entre quadrados é constante.',
    ],
    [
      'A implicação torna a hipótese automaticamente verdadeira.',
      'Um passo vale como teste de todos os casos iniciais.',
    ],
    ['A casa removida elimina uma linha inteira.', 'Cada quadrante perde quatro casas.'],
    [
      'Os dez primeiros valores bastam para demonstrar a regra.',
      'Somar um primo sempre gera outro primo.',
    ],
    [
      'Cada posição tem quatro opções independentes.',
      'Letras repetidas sempre podem ser ignoradas.',
    ],
    [
      'Cada rota é identificada só pelo primeiro passo.',
      'O número de rotas coincide com o número de passos.',
    ],
    [
      'Uma média de três mensagens por dia garante que um dia tenha quatro.',
      'Só precisamos preencher um dia por vez.',
    ],
    [
      'Quem usa dois serviços deve entrar duas vezes no total de pessoas.',
      'A interseção sempre é metade do menor grupo.',
    ],
    ['Só há custo quando o prêmio é recebido.', 'O prêmio médio já desconta a entrada.'],
    [
      'Somente números positivos têm paridade.',
      'Testar dois números substitui a análise dos dois casos.',
    ],
    [
      'Podemos sempre trocar a hipótese pela conclusão.',
      'Uma conclusão verdadeira verifica todas as premissas.',
    ],
    ['O maior lado é ímpar.', 'O desenho parece formar um canto reto.'],
    ['Uma área é ampliada como se fosse uma linha.', 'A área real do cômodo dobra.'],
    [
      'Uma vista mostra necessariamente todas as camadas.',
      'Altura e largura definem qualquer volume.',
    ],
  ],
  games = roundGroups.map((group, index) => [...group, bridges[index][0]]),
  reasons = bridges.map((bridge, index) => [bridge[3], ...distractors[index]])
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
// O quadro da resposta certa, guardado enquanto a pessoa mexe à vontade no laboratório.
let parked = null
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
  if (game >= 0 && id != null) book.draft[id] = { S: parked ?? S, ans, review: !!review && !win }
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
// A pergunta do laboratório usa os números que estão no quadro.
function asked() {
  return (D.lab && labQuestion(parked ?? S)) || D.q
}
function msg(s, p = 0) {
  const f = get('feedback')
  f.hidden = s === asked()
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  updateSpeech()
  get('zappy').src = pics[p]
}
function repeatQ() {
  msg(asked(), 1)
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
  parked = null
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
  if (!draft) {
    delete S.reviewed
    delete S.lacking
  }
  delete S.asking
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
    '<h2>Revisar o plano</h2><p>Proponha um plano e confira se ele atende a todas as condições. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Missão da equipe</h3><p>' +
      esc(bridges[game][0]) +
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
const freeText = 'Resposta certa guardada. Mexa à vontade.'
function openLab() {
  parked = S
  S = structuredClone(S)
  draw()
  msg(freeText, 2)
}
function draw() {
  options = D.o
  ready = ''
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
  get('board').inert = (win && !parked) || review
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
    ? explaining()
      ? D.why
      : detail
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
      '</strong>' +
      whyBox()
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
  // Três botões lado a lado partem palavras compridas no tablet: "Nenhum-a", "Quadrad-o".
  get('answer').classList.toggle(
    'long',
    !win && options.some((x) => x.length > 17 || (options.length === 3 && /[a-zà-ú]{7}/i.test(x))),
  )
  if (D.lab && win && !parked)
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
  get('check').textContent = explaining()
    ? 'Comparar'
    : win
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
  if (parked) {
    Object.assign(S, o)
    draw()
    msg(freeText, 2)
    board.querySelectorAll('button')[idx]?.focus({ preventScroll: true })
    document.querySelector('article').scrollTop = pos
    return
  }
  Object.assign(S, o)
  if (!('unfold' in o)) S.unfold = false
  if (review) {
    review = false
    S.reviewed = []
    S.lacking = []
  }
  if (!openQ() && D.lab && prior !== JSON.stringify(native())) {
    delete S.labFeedback
    delete S.said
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
  if (win) return explaining() ? compareWhy() : proceed()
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
      msg('Compare a sua ideia com a resposta possível. Depois marque cada parte.', 1)
      focusReview()
      return
    }
    const gap = reviewGap()
    if (gap) return msg(gap, 1)
    detail = S.labFeedback = 'Autoavaliação registrada. ' + D.e
  } else if (D.kind === 'ordering') {
    const falta = D.order.length - (S.seq?.length || 0)
    if (falta)
      return msg('Falta pôr ' + falta + (falta === 1 ? ' passo' : ' passos') + ' em ordem.')
    ans = 'Ordem conferida'
  } else if (D.lab) {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Escreva a sua resposta antes de conferir.',
      )
    }
  } else if (D.kind !== 'pieces') {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Escreva a sua resposta antes de conferir.',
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
function result({ error, passed: accepted, feedback }) {
  get('play').inert = false
  if (error || !accepted) {
    draw()
    if (error) return msg('Não consegui salvar. Confira a conexão e tente novamente.')
    return msg(mistake(feedback))
  }
  if (!openQ() && feedback) S.labFeedback = feedback
  const earned =
    !passed(id) &&
    rounds(game)
      .find((a) => a.includes(id))
      .every((k) => k === id || passed(k))
  book.done[id] = true
  S.asking = !!D.why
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
    D.why
      ? (lastStep() ? 'Três estrelas!' : earned ? 'Estrela conquistada!' : 'Certo!') +
          ' Agora explique o porquê.'
      : lastStep()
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
