// Casos próprios da Matemática do Visionário (15 a 17 anos), feitos no Sistema Zero. Não vêm da fonte
// informach-apps. Quem escolhe o caso é o ano: cada modo usa aqui um ano do ensino médio que o acervo
// Missão Saber não usa, e nos outros anos vale o caso da fonte.
// Textos das provas, regras e leitura de estado; sem rubrica e sem avaliação.
import type { ToolLaunch, ToolModule, ToolState } from './types'

const ANO_DO_CASO_PROPRIO: Readonly<Record<string, number>> = {
  'L09.torres-de-hanoi': 12,
  'L13.uniao-complemento-independencia': 12,
  'L13.valor-esperado-e-risco': 12,
  'L15.auto-referencia': 11,
  'L15.validade-falacias': 11,
  'L15.verdade-mentira': 11,
}
const ANO_DAS_PROVAS = 12

export type CenaDeProva = Readonly<{
  claim: string
  givenSteps?: string[]
  cards: string[]
  exemplos: readonly string[]
}>
// As mesmas cenas estão em `mat-construtor/visionario-avancado/mapa.js`; `visionario-matematica.test.ts`
// do Kids confere que a tela e o servidor mostram o mesmo texto.
const cenas: Readonly<Record<string, readonly [CenaDeProva, CenaDeProva]>> = {
  justificar: [
    {
      claim: 'O resto de um polinômio P(x) na divisão por x − 2 é igual a P(2).',
      cards: [
        'Escreva a divisão: P(x) = (x − 2) × Q(x) + r.',
        'O resto r é um número, sem x, porque x − 2 é do 1º grau.',
        'Troque x por 2. O pedaço (x − 2) × Q(x) vale 0.',
        'Sobra P(2) = r. O resto é P(2).',
      ],
      exemplos: [
        'Com P(x) = x² + 1: P(2) = 5, e o resto também é 5.',
        'Com P(x) = x² + 2: P(2) = 6, e o resto também é 6.',
        'Com P(x) = x² + 3: P(2) = 7, e o resto também é 7.',
        'Com P(x) = x² + 4: P(2) = 8, e o resto também é 8.',
        'Com P(x) = x² + 5: P(2) = 9, e o resto também é 9.',
        'Com P(x) = x² + 6: P(2) = 10, e o resto também é 10.',
        'Com P(x) = x² + 7: P(2) = 11, e o resto também é 11.',
      ],
    },
    {
      claim: 'Se P(3) = 0, então a divisão de P(x) por x − 3 não deixa resto.',
      cards: [
        'Escreva a divisão: P(x) = (x − 3) × Q(x) + r.',
        'Troque x por 3. O primeiro pedaço vale 0, e fica P(3) = r.',
        'Como P(3) = 0, o resto r é 0.',
        'Então P(x) = (x − 3) × Q(x), sem resto.',
      ],
      exemplos: [
        'x² − 4x + 3 dá 0 com x = 3. Ele é (x − 3) × (x − 1).',
        'x² − 5x + 6 dá 0 com x = 3. Ele é (x − 3) × (x − 2).',
        'x² − 6x + 9 dá 0 com x = 3. Ele é (x − 3) × (x − 3).',
        'x² − 7x + 12 dá 0 com x = 3. Ele é (x − 3) × (x − 4).',
        'x² − 8x + 15 dá 0 com x = 3. Ele é (x − 3) × (x − 5).',
        'x² − 9x + 18 dá 0 com x = 3. Ele é (x − 3) × (x − 6).',
        'x² − 10x + 21 dá 0 com x = 3. Ele é (x − 3) × (x − 7).',
      ],
    },
  ],
  'base-e-passo': [
    {
      claim: '1 + 3 + … + (2n − 1) = n² para todo n a partir de 1.',
      cards: [
        'Comece no caso n = 1: 1 = 1².',
        'Suponha que os n primeiros ímpares somem n².',
        'O próximo ímpar é 2n + 1.',
        'Some esse ímpar: n² + 2n + 1 = (n + 1)². É a mesma regra para n + 1.',
        'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
      ],
      exemplos: [
        'O primeiro ímpar é 1. O próximo é 3.',
        'Os 2 primeiros ímpares somam 4. O próximo é 5.',
        'Os 3 primeiros ímpares somam 9. O próximo é 7.',
        'Os 4 primeiros ímpares somam 16. O próximo é 9.',
        'Os 5 primeiros ímpares somam 25. O próximo é 11.',
        'Os 6 primeiros ímpares somam 36. O próximo é 13.',
        'Os 7 primeiros ímpares somam 49. O próximo é 15.',
      ],
    },
    {
      claim: '2 + 4 + 6 + … + 2n = n(n + 1) para todo n a partir de 1.',
      cards: [
        'Comece no caso n = 1: 2 = 1 × 2.',
        'Suponha que os n primeiros pares somem n(n + 1).',
        'O próximo par é 2n + 2, ou 2(n + 1).',
        'Some esse par: n(n + 1) + 2(n + 1) = (n + 1)(n + 2). É a mesma regra para n + 1.',
        'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
      ],
      exemplos: [
        'O primeiro par é 2. O próximo é 4.',
        'Os 2 primeiros pares somam 6. O próximo é 6.',
        'Os 3 primeiros pares somam 12. O próximo é 8.',
        'Os 4 primeiros pares somam 20. O próximo é 10.',
        'Os 5 primeiros pares somam 30. O próximo é 12.',
        'Os 6 primeiros pares somam 42. O próximo é 14.',
        'Os 7 primeiros pares somam 56. O próximo é 16.',
      ],
    },
  ],
  inducao: [
    {
      claim: '1 + 2 + … + n = n(n + 1)/2 para todo n a partir de 1.',
      cards: [
        'Comece no caso n = 1: 1 = (1 × 2)/2.',
        'Suponha que 1 + 2 + … + n dê n(n + 1)/2.',
        'No caso seguinte entra mais uma parcela: n + 1.',
        'Junte as duas: n(n + 1)/2 + (n + 1) = (n + 1)(n + 2)/2.',
        'É a mesma regra para n + 1. Então ela vale para todo n a partir de 1.',
      ],
      exemplos: [
        'Até 1, a soma dá 1. Até 2, dá 3.',
        'Até 2, a soma dá 3. Até 3, dá 6.',
        'Até 3, a soma dá 6. Até 4, dá 10.',
        'Até 4, a soma dá 10. Até 5, dá 15.',
        'Até 5, a soma dá 15. Até 6, dá 21.',
        'Até 6, a soma dá 21. Até 7, dá 28.',
        'Até 7, a soma dá 28. Até 8, dá 36.',
      ],
    },
    {
      claim: '1 + 2 + 4 + … + 2ⁿ = 2ⁿ⁺¹ − 1 para todo n a partir de 1.',
      cards: [
        'Comece no caso n = 1: 1 + 2 = 3, e 2² − 1 = 3.',
        'Suponha que a soma até 2ⁿ dê 2ⁿ⁺¹ − 1.',
        'No caso seguinte entra mais uma parcela: 2ⁿ⁺¹.',
        'Junte as duas: 2ⁿ⁺¹ − 1 + 2ⁿ⁺¹ = 2ⁿ⁺² − 1.',
        'É a mesma regra para n + 1. Então ela vale para todo n a partir de 1.',
      ],
      exemplos: [
        'Até 2, a soma dá 3. Até 4, dá 7.',
        'Até 4, a soma dá 7. Até 8, dá 15.',
        'Até 8, a soma dá 15. Até 16, dá 31.',
        'Até 16, a soma dá 31. Até 32, dá 63.',
        'Até 32, a soma dá 63. Até 64, dá 127.',
        'Até 64, a soma dá 127. Até 128, dá 255.',
        'Até 128, a soma dá 255. Até 256, dá 511.',
      ],
    },
  ],
  'inducao-quadrados': [
    {
      claim: '1² + 2² + … + n² = n(n + 1)(2n + 1)/6 para todo n a partir de 1.',
      cards: [
        'Comece no caso n = 1: 1² = (1 × 2 × 3)/6.',
        'Suponha que a soma até n dê n(n + 1)(2n + 1)/6.',
        'No caso seguinte entra mais uma parcela: (n + 1)².',
        'Junte as duas: (n + 1)[n(2n + 1) + 6(n + 1)]/6.',
        'Dentro do colchete fica (n + 2)(2n + 3). É a mesma regra para n + 1.',
        'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
      ],
      exemplos: [
        'Com n = 1, a soma dá 1. A regra dá (1 × 2 × 3)/6 = 1.',
        'Os quadrados de 1 a 2 somam 5. A regra dá (2 × 3 × 5)/6 = 5.',
        'Os quadrados de 1 a 3 somam 14. A regra dá (3 × 4 × 7)/6 = 14.',
        'Os quadrados de 1 a 4 somam 30. A regra dá (4 × 5 × 9)/6 = 30.',
        'Os quadrados de 1 a 5 somam 55. A regra dá (5 × 6 × 11)/6 = 55.',
        'Os quadrados de 1 a 6 somam 91. A regra dá (6 × 7 × 13)/6 = 91.',
        'Os quadrados de 1 a 7 somam 140. A regra dá (7 × 8 × 15)/6 = 140.',
      ],
    },
    {
      claim: '1³ + 2³ + … + n³ = n²(n + 1)²/4 para todo n a partir de 1.',
      cards: [
        'Comece no caso n = 1: 1³ = (1 × 4)/4.',
        'Suponha que a soma até n dê n²(n + 1)²/4.',
        'No caso seguinte entra mais uma parcela: (n + 1)³.',
        'Junte as duas: (n + 1)²[n² + 4(n + 1)]/4.',
        'Dentro do colchete fica (n + 2)². É a mesma regra para n + 1.',
        'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
      ],
      exemplos: [
        'Com n = 1, a soma dá 1. A regra dá (1 × 4)/4 = 1.',
        'Os cubos de 1 a 2 somam 9. A regra dá (4 × 9)/4 = 9.',
        'Os cubos de 1 a 3 somam 36. A regra dá (9 × 16)/4 = 36.',
        'Os cubos de 1 a 4 somam 100. A regra dá (16 × 25)/4 = 100.',
        'Os cubos de 1 a 5 somam 225. A regra dá (25 × 36)/4 = 225.',
        'Os cubos de 1 a 6 somam 441. A regra dá (36 × 49)/4 = 441.',
        'Os cubos de 1 a 7 somam 784. A regra dá (49 × 64)/4 = 784.',
      ],
    },
  ],
  'inducao-somas-desigualdades': [
    {
      claim: 'n³ + 2n é múltiplo de 3 para todo n a partir de 1.',
      cards: [
        'Comece no caso n = 1: 1 + 2 = 3, que é múltiplo de 3.',
        'Suponha que n³ + 2n seja múltiplo de 3.',
        'No caso seguinte, a conta é (n + 1)³ + 2(n + 1).',
        'Abrindo, ela dá (n³ + 2n) + 3(n² + n + 1): dois múltiplos de 3.',
        'O primeiro caso vale, e cada caso leva ao seguinte. Então vale para todos.',
      ],
      exemplos: [
        'Com n = 1, a conta dá 1 + 2 = 3, que é 3 × 1.',
        'Com n = 2, a conta dá 8 + 4 = 12, que é 3 × 4.',
        'Com n = 3, a conta dá 27 + 6 = 33, que é 3 × 11.',
        'Com n = 4, a conta dá 64 + 8 = 72, que é 3 × 24.',
        'Com n = 5, a conta dá 125 + 10 = 135, que é 3 × 45.',
        'Com n = 6, a conta dá 216 + 12 = 228, que é 3 × 76.',
        'Com n = 7, a conta dá 343 + 14 = 357, que é 3 × 119.',
      ],
    },
    {
      claim: '2ⁿ ≥ n + 1 para todo n a partir de 1.',
      cards: [
        'Comece no caso n = 1: 2¹ é 2, e 1 + 1 também é 2.',
        'Suponha que 2ⁿ seja pelo menos n + 1.',
        'Multiplique os dois lados por 2, que é positivo: 2ⁿ⁺¹ é pelo menos 2n + 2.',
        'Como n não é negativo, 2n + 2 é pelo menos n + 2.',
        'Então 2ⁿ⁺¹ é pelo menos n + 2. É a mesma regra para n + 1.',
      ],
      exemplos: [
        'Com n = 1, 2¹ é 2, e 1 + 1 é 2. São iguais.',
        'Com n = 2, 2ⁿ é 4, e 2 + 1 é 3.',
        'Com n = 3, 2ⁿ é 8, e 3 + 1 é 4.',
        'Com n = 4, 2ⁿ é 16, e 4 + 1 é 5.',
        'Com n = 5, 2ⁿ é 32, e 5 + 1 é 6.',
        'Com n = 6, 2ⁿ é 64, e 6 + 1 é 7.',
        'Com n = 7, 2ⁿ é 128, e 7 + 1 é 8.',
      ],
    },
  ],
  'argumento-completo': [
    {
      claim: 'O produto de dois inteiros seguidos é sempre par.',
      cards: [
        'Chame de n um inteiro qualquer. O seguinte é n + 1.',
        'Se n é par, o produto n(n + 1) tem um fator par.',
        'Se n é ímpar, n + 1 é par, e o produto também tem um fator par.',
        'Todo inteiro é par ou ímpar. Então o produto é sempre par.',
      ],
      exemplos: [
        '1 × 2 = 2, que é par.',
        '2 × 3 = 6, que é par.',
        '3 × 4 = 12, que é par.',
        '4 × 5 = 20, que é par.',
        '5 × 6 = 30, que é par.',
        '6 × 7 = 42, que é par.',
        '7 × 8 = 56, que é par.',
      ],
    },
    {
      claim: 'O quadrado de um número ímpar é sempre ímpar.',
      cards: [
        'Escreva o ímpar como 2k + 1, com k inteiro.',
        'O quadrado dele é 4k² + 4k + 1.',
        'Isso é 2(2k² + 2k) + 1: um número par mais 1.',
        'Par mais 1 é ímpar. Então o quadrado é sempre ímpar.',
      ],
      exemplos: [
        '3² = 9, que é ímpar.',
        '5² = 25, que é ímpar.',
        '7² = 49, que é ímpar.',
        '9² = 81, que é ímpar.',
        '11² = 121, que é ímpar.',
        '13² = 169, que é ímpar.',
        '15² = 225, que é ímpar.',
      ],
    },
  ],
  'casos-e-absurdo': [
    {
      claim: 'Não existe uma fração positiva menor que todas as outras.',
      cards: [
        'Suponha que ela exista. Chame essa fração de r.',
        'A metade de r também é uma fração positiva.',
        'Como r é maior que zero, r/2 é menor que r.',
        'Então r não era a menor. A suposição é falsa: essa fração não existe.',
      ],
      exemplos: [
        'Se a menor fosse 1, a metade dela seria 1/2.',
        'Se a menor fosse 1/2, a metade dela seria 1/4.',
        'Se a menor fosse 1/3, a metade dela seria 1/6.',
        'Se a menor fosse 1/4, a metade dela seria 1/8.',
        'Se a menor fosse 1/5, a metade dela seria 1/10.',
        'Se a menor fosse 1/6, a metade dela seria 1/12.',
        'Se a menor fosse 1/7, a metade dela seria 1/14.',
      ],
    },
    {
      claim: 'A soma de √2 com uma fração de inteiros nunca é uma fração de inteiros.',
      cards: [
        'Suponha que √2 + r = s, com r e s frações de inteiros.',
        'Então √2 = s − r.',
        'Uma fração menos outra é sempre uma fração.',
        'Então √2 seria uma fração, e não é. A suposição é falsa.',
      ],
      exemplos: [
        '√2 + 1 ≈ 2,41421. As casas não acabam nem se repetem.',
        '√2 + 2 ≈ 3,41421. As casas não acabam nem se repetem.',
        '√2 + 3 ≈ 4,41421. As casas não acabam nem se repetem.',
        '√2 + 4 ≈ 5,41421. As casas não acabam nem se repetem.',
        '√2 + 5 ≈ 6,41421. As casas não acabam nem se repetem.',
        '√2 + 6 ≈ 7,41421. As casas não acabam nem se repetem.',
        '√2 + 7 ≈ 8,41421. As casas não acabam nem se repetem.',
      ],
    },
  ],
  'escrever-prova': [
    {
      claim: 'O quadrado de um inteiro deixa sempre resto 0 ou 1 na divisão por 4.',
      cards: [
        'Todo inteiro é par ou ímpar: 2k ou 2k + 1.',
        'Se ele é 2k, o quadrado é 4k². O resto é 0.',
        'Se ele é 2k + 1, o quadrado é 4(k² + k) + 1. O resto é 1.',
        'Não há outro caso. Então o resto é sempre 0 ou 1.',
      ],
      exemplos: [
        '2² = 4, que deixa resto 0 por 4.',
        '3² = 9, que deixa resto 1 por 4.',
        '4² = 16, que deixa resto 0 por 4.',
        '5² = 25, que deixa resto 1 por 4.',
        '6² = 36, que deixa resto 0 por 4.',
        '7² = 49, que deixa resto 1 por 4.',
        '8² = 64, que deixa resto 0 por 4.',
      ],
    },
    {
      claim: 'Se n não é múltiplo de 3, então n² deixa resto 1 na divisão por 3.',
      cards: [
        'Se n não é múltiplo de 3, ele é 3k + 1 ou 3k + 2.',
        'Se ele é 3k + 1, o quadrado é 3(3k² + 2k) + 1.',
        'Se ele é 3k + 2, o quadrado é 3(3k² + 4k + 1) + 1.',
        'Nos dois casos sobra 1. Então o resto é sempre 1.',
      ],
      exemplos: [
        '1² = 1, que é 3 × 0 + 1.',
        '2² = 4, que é 3 × 1 + 1.',
        '4² = 16, que é 3 × 5 + 1.',
        '5² = 25, que é 3 × 8 + 1.',
        '7² = 49, que é 3 × 16 + 1.',
        '8² = 64, que é 3 × 21 + 1.',
        '10² = 100, que é 3 × 33 + 1.',
      ],
    },
  ],
  'revisar-prova': [
    {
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
      exemplos: [
        'Com a = 1 e b = 1, a − b é 1 − 1.',
        'Com a = 2 e b = 2, a − b é 2 − 2.',
        'Com a = 3 e b = 3, a − b é 3 − 3.',
        'Com a = 4 e b = 4, a − b é 4 − 4.',
        'Com a = 5 e b = 5, a − b é 5 − 5.',
        'Com a = 6 e b = 6, a − b é 6 − 6.',
        'Com a = 7 e b = 7, a − b é 7 − 7.',
      ],
    },
    {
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
      exemplos: [
        'Com a = 1 e b = 1, a − b é 1 − 1.',
        'Com a = 2 e b = 2, a − b é 2 − 2.',
        'Com a = 3 e b = 3, a − b é 3 − 3.',
        'Com a = 4 e b = 4, a − b é 4 − 4.',
        'Com a = 5 e b = 5, a − b é 5 − 5.',
        'Com a = 6 e b = 6, a − b é 6 − 6.',
        'Com a = 7 e b = 7, a − b é 7 − 7.',
      ],
    },
  ],
  'provas-geometricas': [
    {
      claim: 'Os três ângulos de um triângulo somam sempre 180°.',
      cards: [
        'Trace pelo vértice A uma reta paralela ao lado BC.',
        'Nessa reta, dos dois lados de A, aparecem os ângulos de B e de C.',
        'Juntos, os três ângulos formam meia-volta em A.',
        'Meia-volta tem 180°. Então os três ângulos somam 180°.',
      ],
      exemplos: [
        '21° + 40° + 119° dá 180°.',
        '22° + 40° + 118° dá 180°.',
        '23° + 40° + 117° dá 180°.',
        '24° + 40° + 116° dá 180°.',
        '25° + 40° + 115° dá 180°.',
        '26° + 40° + 114° dá 180°.',
        '27° + 40° + 113° dá 180°.',
      ],
    },
    {
      claim: 'Se AB passa pelo centro do círculo e C está na borda, o ângulo em C mede 90°.',
      cards: [
        'Ligue C ao centro O. OA, OB e OC são raios: medem o mesmo.',
        'Em OAC, os ângulos de A e de C são iguais: chame de a. Em OBC, os de B e de C são iguais: chame de b.',
        'O triângulo ABC soma a + b + (a + b) = 180°.',
        'Então a + b = 90°, que é o ângulo em C.',
      ],
      exemplos: [
        'Com 21° em A e 69° em B, sobram 90° em C.',
        'Com 22° em A e 68° em B, sobram 90° em C.',
        'Com 23° em A e 67° em B, sobram 90° em C.',
        'Com 24° em A e 66° em B, sobram 90° em C.',
        'Com 25° em A e 65° em B, sobram 90° em C.',
        'Com 26° em A e 64° em B, sobram 90° em C.',
        'Com 27° em A e 63° em B, sobram 90° em C.',
      ],
    },
  ],
  prova: [
    {
      claim: 'M = ((x₁ + x₂)/2, (y₁ + y₂)/2) fica no meio de A e B.',
      cards: [
        'De A até M, o x anda (x₂ − x₁)/2 e o y anda (y₂ − y₁)/2.',
        'De M até B, o x e o y andam o mesmo tanto.',
        'Os dois trechos têm a mesma direção e o mesmo tamanho.',
        'Então M está na reta AB, à mesma distância de A e de B.',
      ],
      exemplos: [
        'A = (0, 0) e B = (2, 2). M = (1, 1).',
        'A = (0, 0) e B = (4, 4). M = (2, 2).',
        'A = (0, 0) e B = (6, 6). M = (3, 3).',
        'A = (0, 0) e B = (8, 8). M = (4, 4).',
        'A = (0, 0) e B = (10, 10). M = (5, 5).',
        'A = (0, 0) e B = (12, 12). M = (6, 6).',
        'A = (0, 0) e B = (14, 14). M = (7, 7).',
      ],
    },
    {
      claim: 'Os meios M, N, P e Q dos lados AB, BC, CD e DA formam sempre um paralelogramo.',
      cards: [
        'O meio de dois pontos é a média deles: M = (A + B)/2, N = (B + C)/2, e assim por diante.',
        'De M até N, anda-se (C − A)/2.',
        'De Q até P, anda-se também (C − A)/2.',
        'MN e QP são paralelos e do mesmo tamanho. Então MNPQ é um paralelogramo.',
      ],
      exemplos: [
        'A = (0, 0), B = (4, 0), C = (4, 2) e D = (0, 4). M e N, Q e P: 2 para a direita e 1 para cima.',
        'A = (0, 0), B = (6, 0), C = (6, 2) e D = (0, 4). M e N, Q e P: 3 para a direita e 1 para cima.',
        'A = (0, 0), B = (8, 0), C = (8, 2) e D = (0, 4). M e N, Q e P: 4 para a direita e 1 para cima.',
        'A = (0, 0), B = (10, 0), C = (10, 2) e D = (0, 4). M e N, Q e P: 5 para a direita e 1 para cima.',
        'A = (0, 0), B = (12, 0), C = (12, 2) e D = (0, 4). M e N, Q e P: 6 para a direita e 1 para cima.',
        'A = (0, 0), B = (14, 0), C = (14, 2) e D = (0, 4). M e N, Q e P: 7 para a direita e 1 para cima.',
        'A = (0, 0), B = (16, 0), C = (16, 2) e D = (0, 4). M e N, Q e P: 8 para a direita e 1 para cima.',
      ],
    },
  ],
}

export function cenaDoVisionario(launch: ToolLaunch) {
  if (launch.family !== 'L15' || launch.grade !== ANO_DAS_PROVAS) return undefined
  const cena = cenas[launch.mode]?.[launch.variant]
  return (
    cena && {
      claim: cena.claim,
      ...(cena.givenSteps ? { givenSteps: cena.givenSteps } : {}),
      cards: cena.cards,
      example: (n: number) => cena.exemplos[(n - 1) % cena.exemplos.length] ?? '',
    }
  )
}

export type CasoDoVisionario = Readonly<{
  /** A pergunta inteira: a do caso da fonte não serve, porque a condição é outra. */
  pergunta: string
  resposta: string
  choices?: readonly string[]
}>
// O segundo caso de cada laboratório muda a condição ou a pergunta, e não só o número.
const casos: Readonly<Record<string, CasoDoVisionario>> = {
  'L09.torres-de-hanoi': {
    pergunta:
      'Leve a torre da haste 1 para a haste 3. Agora cada disco só pode ir para a haste do lado. Qual é o menor número de movimentos?',
    resposta: 'Sua resposta',
  },
  'L13.uniao-complemento-independencia': {
    pergunta: 'Saem duas fichas. Qual é a chance de as duas terem a mesma cor?',
    resposta: 'Probabilidade (de 0 a 1)',
  },
  'L13.valor-esperado-e-risco': {
    pergunta:
      'O prêmio só sai com duas vermelhas, e a entrada é paga sempre. Que prêmio, em reais, deixa o ganho médio em zero?',
    resposta: 'Prêmio em R$',
  },
  'L15.auto-referencia': {
    pergunta:
      'Helena diz “eu sempre falo a verdade”. Júlio diz “Helena mente”. Em quantas das 4 linhas as duas falas combinam?',
    resposta: 'Quantidade de linhas',
  },
  'L15.validade-falacias': {
    pergunta:
      'Ache uma linha em que ((P ou Q) e P) → não Q dá falso. Depois diga o valor da frase nessa linha.',
    resposta: 'Sua conclusão',
    choices: ['Verdadeiro', 'Falso'],
  },
  'L15.verdade-mentira': {
    pergunta:
      'Helena diz “Júlio fala a verdade”. Júlio diz “só um de nós mente”. Ache a linha em que as duas falas combinam. Quem mente?',
    resposta: 'Quem mente',
    choices: ['Só Helena', 'Só Júlio', 'Os dois', 'Ninguém'],
  },
}
export function casoDoVisionario(launch: ToolLaunch): CasoDoVisionario | undefined {
  const chave = `${launch.family}.${launch.mode}`
  return launch.variant === 1 && launch.grade === ANO_DO_CASO_PROPRIO[chave]
    ? casos[chave]
    : undefined
}

/** O valor da linha marcada, com p de Helena e q de Júlio (ou P e Q na frase). */
export function linhaDoVisionario(launch: ToolLaunch, p: boolean, q: boolean): boolean | undefined {
  if (!casoDoVisionario(launch)) return undefined
  if (launch.mode === 'validade-falacias') return !((p || q) && p) || !q
  if (launch.mode === 'auto-referencia') return q === !p
  if (launch.mode === 'verdade-mentira') return p === q && q === (p !== q)
  return undefined
}

/** Na torre com hastes vizinhas, 4 discos já pedem 80 movimentos. */
export const DISCOS_COM_HASTES_VIZINHAS = 4
type Torre = { disks: number; moves: readonly { from: number; to: number }[] }
function conferirTorre(estado: Torre) {
  if (estado.disks > DISCOS_COM_HASTES_VIZINHAS)
    throw new Error('Com a regra da haste do lado, use até 4 discos.')
  if (estado.moves.some((passo) => Math.abs(passo.from - passo.to) !== 1))
    throw new Error('O disco só pode ir para a haste do lado.')
}
/** O resumo da fonte termina com a conta da torre comum, que não vale com hastes vizinhas. */
export function resumoDoVisionario(launch: ToolLaunch, resumo: string) {
  return launch.family === 'L09' && casoDoVisionario(launch)
    ? resumo.replace(/ H\(n\)=.*$/, ' Cada disco só vai para a haste do lado.')
    : resumo
}
/** Acrescenta a regra do caso próprio à leitura da montagem, sem mudar os outros anos. */
export function lerComoVisionario(ferramenta: ToolModule, launch: ToolLaunch, raw: unknown) {
  const estado: ToolState = ferramenta.parse(launch, raw)
  if (launch.family === 'L09' && casoDoVisionario(launch)) conferirTorre(estado as Torre)
  return estado
}
export function comCasosDoVisionario(ferramenta: ToolModule): ToolModule {
  return { ...ferramenta, parse: (launch, raw) => lerComoVisionario(ferramenta, launch, raw) }
}
