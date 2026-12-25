function initialBoard() {
  return structuredClone(D.lab || {})
}
const neg = (x) => fmt(x).replace('-', '−')
const poly2 = ({ a, b, c }) =>
  [
    [a, 'x²'],
    [b, 'x'],
    [c, ''],
  ]
    .filter(([n]) => n)
    .map(
      ([n, x], k) =>
        (n < 0 ? (k ? ' − ' : '−') : k ? ' + ' : '') +
        (Math.abs(n) === 1 && x ? '' : neg(Math.abs(n))) +
        x,
    )
    .join('') || '0'
const reta = (a, b) => poly2({ a: 0, b: a, c: b })
/** `x − 2`, `x + 1` ou só `x`: o que dá zero quando x vale r. */
const menos = (r) => reta(1, -r)
const alto = (n) => [...String(n)].map((d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])).join('')
/** A regra de f(x) como se lê no quadro, sem `1x`, `0x` nem `+ −3`. */
function regra({ a, b, c, shape }) {
  if (D.i === 66 || D.i === 69 || (D.i === 74 && shape === 'linear')) return reta(a, b)
  if (![71, 74].includes(D.i)) return poly2({ a, b, c })
  if (!a) return neg(c)
  const vezes = Math.abs(a) === 1 ? '' : Math.abs(a),
    parte = D.i === 74 ? '√' + (b ? '(' + menos(b) + ')' : 'x') : b ? '(' + menos(b) + ')²' : 'x²'
  return (a < 0 ? '−' : '') + vezes + parte + (c ? sig(c).replace('-', '−') : '')
}
const chance = (s) => (s.replacement ? 'volta' : 'não volta') + ' para a urna'
const jeito = (u) => Math.sin((u * Math.PI) / 180)
/** O valor certo do laboratório, para reconhecer quem só arredondou. */
function labValue(s) {
  const n = s.red + s.blue,
    out = Number(!s.replacement),
    u = (s.angle * Math.PI) / 180,
    pi = Math.PI,
    { width: w, depth: d, height: h, radius: r } = s,
    pares = () => range(36).map((k) => [1 + (k % 6), 1 + Math.floor(k / 6)]),
    soma = () => pares().filter(([x, y]) => x + y === s.sum)
  return {
    49: () => (s.sideA * s.far) / s.near,
    50: () => Math.hypot(s.target.x - s.start.x, s.target.y - s.start.y),
    52: () => Math.log(s.b) / Math.log(s.a),
    81: () => {
      const all = cardOutcomes(s).filter(({ red }) => s.given !== 'red' || red)
      return (
        all.filter(({ red, rank }) => rank % 2 === 0 && (s.event === 'even' || red)).length /
        all.length
      )
    },
    82: () => s.red / (n - out),
    83: () => (s.red * (s.red - 1)) / (n * (n - 1)),
    84: () => soma().filter((p) => p.includes(s.face)).length / soma().length,
    85: () => soma().length / 36,
    86: () => (2 * s.red * s.blue) / (n * (n - out)),
    90: () => s.distance * Math.tan(u),
    91: () => Math.sin(u),
    92: () => (s.a * s.b * Math.sin(u)) / 2,
    93: () => Math.sqrt(s.distance ** 2 - s.radius ** 2),
    94: () =>
      ({
        circumference: 2 * pi * r,
        area: pi * r * r,
        arc: r * u,
        sector: (r * r * u) / 2,
        inscribed: s.angle / 2,
      })[s.circleMetric],
    95: () => {
      const p = (s.a + s.b + s.c) / 2
      return Math.sqrt(p * (p - s.a) * (p - s.b) * (p - s.c))
    },
    96: () =>
      s.law === 'senos'
        ? (s.a * jeito(s.secondAngle)) / Math.sin(u)
        : Math.sqrt(s.a ** 2 + s.b ** 2 - 2 * s.a * s.b * Math.cos(u)),
    97: () =>
      ({
        sum: 180 * (s.sides - 2),
        regular: (180 * (s.sides - 2)) / s.sides,
        exterior: 360 / s.sides,
        missing: 180 - s.firstAngle - s.secondAngle,
      })[s.polygonMetric],
    98: () =>
      ({
        seno: s.a / Math.hypot(s.a, s.b),
        cosseno: s.b / Math.hypot(s.a, s.b),
        tangente: s.a / s.b,
      })[s.ratio],
    101: () =>
      ({
        bloco: 2 * (w * d + w * h + d * h),
        cilindro: 2 * pi * r * (r + h),
        cone: pi * r * (r + Math.hypot(r, h)),
        esfera: 4 * pi * r * r,
        piramide: w * d + w * Math.hypot(h, d / 2) + d * Math.hypot(h, w / 2),
        'prisma-triangular': w * d + h * (w + d + Math.hypot(w, d)),
      })[s.shape],
    102: () =>
      ({
        bloco: w * d * h,
        cilindro: pi * r * r * h,
        cone: (pi * r * r * h) / 3,
        esfera: (4 * pi * r ** 3) / 3,
        piramide: (w * d * h) / 3,
        'prisma-triangular': (w * d * h) / 2,
      })[s.shape],
  }[D.i]?.()
}
/** O sólido do quadro por extenso, com as medidas. */
function solido({ shape, width: w, depth: d, height: h, radius: r }) {
  return {
    bloco: 'um bloco de ' + w + ' × ' + d + ' × ' + h + ' cm',
    cilindro: 'um cilindro de raio ' + r + ' cm e altura ' + h + ' cm',
    cone: 'um cone de raio ' + r + ' cm e altura ' + h + ' cm',
    esfera: 'uma esfera de raio ' + r + ' cm',
    piramide: 'uma pirâmide de base ' + w + ' × ' + d + ' cm e altura ' + h + ' cm',
    'prisma-triangular':
      'um prisma de altura ' + h + ' cm, com base em triângulo reto de ' + w + ' e ' + d + ' cm',
  }[shape]
}
/** Quantas casas pedir, só quando a conta não termina. */
function casas(s) {
  const n = [50, 101, 102].includes(D.i) ? 4 : 3,
    v = labValue(s)
  return Math.abs(v * 10 ** n - Math.round(v * 10 ** n)) < 1e-6
    ? ''
    : ' Arredonde para ' + n + ' casas.'
}
/** A pergunta do laboratório, com os números que estão no quadro. */
function labQuestion(s) {
  const at = ({ x, y }) => '(' + neg(x) + ', ' + neg(y) + ')',
    f = regra(s),
    g = reta(s.secondSlope, s.secondIntercept),
    lados = 'Dois lados medem ' + s.a + ' e ' + s.b + ' e formam ' + s.angle + '°. '
  return {
    49: () =>
      'As retas verdes são paralelas. A de cima fica a ' +
      s.near +
      ' do topo e mede ' +
      s.sideA +
      '. A de baixo fica a ' +
      s.far +
      ' do topo. Quanto ela mede?',
    50: () =>
      'A está em ' +
      at(s.start) +
      ' e B está em ' +
      at(s.target) +
      '. Qual é a distância em linha reta entre eles?' +
      casas(s),
    51: () => 'Divida ' + poly2(s) + ' por ' + menos(s.p) + '. Qual é o resto?',
    52: () => 'Que expoente x faz ' + s.a + 'ˣ dar ' + s.b + '?' + casas(s),
    53: () =>
      '(' +
      menos(s.p) +
      ')(' +
      menos(s.q) +
      ') tem duas raízes' +
      (s.p === s.q ? ' iguais' : '') +
      '. Quanto elas somam?',
    54: () =>
      'Abra (x + ' + s.p + ')² e junte os termos iguais. Que número fica multiplicando o x?',
    55: () => 'Para quais valores de x vale ' + reta(s.a, s.b) + ' < ' + s.c + '?',
    56: () =>
      'Divida x' +
      (s.exponent === 1 ? '' : alto(s.exponent)) +
      ' − 1 por ' +
      menos(s.root) +
      '. Qual é o resto?',
    57: () => 'Quais valores de x fazem ' + poly2(s) + ' dar zero?',
    58: () => 'x + y = ' + s.c + ' e x − y = ' + s.f + '. Quanto valem x e y?',
    59: () =>
      'O 1º termo é ' +
      s.start +
      '. Cada termo é o anterior vezes ' +
      s.ratio +
      '. Quanto vale o ' +
      s.position +
      'º?',
    60: () =>
      'O 1º termo é ' +
      s.start +
      '. Cada termo é o anterior vezes ' +
      s.ratio +
      '. ' +
      (s.showSum
        ? 'Quanto dá a soma dos ' + s.position + ' primeiros?'
        : 'Quanto vale o ' + s.position + 'º?'),
    61: () =>
      'Os dois primeiros termos são ' +
      s.start +
      ' e ' +
      s.second +
      '. Cada termo novo soma os dois anteriores. Quanto vale o ' +
      s.position +
      'º?',
    63: () => 'Como se escreve ' + s.n + ' na base ' + s.base + '?',
    64: () =>
      'Qual é o ' +
      (s.findLcm ? 'menor múltiplo comum (MMC)' : 'maior divisor comum (MDC)') +
      ' de ' +
      s.n +
      ' e ' +
      s.other +
      '?',
    65: () => 'Quantos divisores positivos o ' + s.n + ' tem?',
    66: () => 'f(x) = ' + f + '. Quanto vale f(' + neg(s.input) + ')?',
    67: () =>
      'A circunferência tem centro ' +
      at({ x: s.a, y: s.b }) +
      ' e raio ' +
      s.c +
      '. O ponto P ' +
      at({ x: s.input, y: s.secondIntercept }) +
      ' fica dentro, sobre ou fora dela?',
    68: () => 'f(x) = ' + f + ' e g(x) = ' + g + '. Em quais valores de x elas são iguais?',
    70: () => 'f(x) = ' + f + '. Em x = ' + neg(s.input) + ', f(x) é positiva, negativa ou zero?',
    72: () =>
      'Quais valores de x fazem ' +
      f +
      ' dar zero?' +
      (raizes(s)?.some((x) => !Number.isInteger(x * 1000)) ? ' Arredonde para 3 casas.' : ''),
    75: () => 'Numa função, cada x tem uma saída só. Os pares do quadro formam uma função?',
    76: () => {
      const p = poly2(s),
        alta = s.a < 0
      return s.target === 'type'
        ? 'A parábola ' + p + ' tem um ponto mais alto (máximo) ou mais baixo (mínimo)?'
        : s.target === 'x'
          ? 'Em qual x a parábola ' + p + ' chega ao ponto mais ' + (alta ? 'alto?' : 'baixo?')
          : 'Qual é ' + (alta ? 'a maior' : 'a menor') + ' altura da parábola ' + p + '?'
    },
    77: () =>
      s.ordered
        ? 'Num grupo de ' +
          s.size +
          ', uma pessoa vira capitã e outra vira vice. De quantos jeitos?'
        : 'Num grupo de ' +
          s.size +
          ', duas pessoas formam uma dupla, sem cargos. Quantas duplas há?',
    78: () => 'Há ' + s.boxes + ' caixas. Quantas fichas garantem uma caixa com duas ou mais?',
    79: () =>
      'Com ' +
      range(s.size)
        .map((k) => letters[k])
        .join(', ')
        .replace(/, (?=.$)/, ' e ') +
      ', monte filas de duas pessoas. Marque as filas que têm A. Quantas são?',
    80: () =>
      'A ala A tem ' +
      s.first +
      ' atrações e a B tem ' +
      s.second +
      '. O ingresso vale para uma atração só. Quantas escolhas há?',
    81: () =>
      s.given === 'red'
        ? 'A carta sorteada é vermelha. Marque as vermelhas que são pares. Qual é a chance de ser uma delas?'
        : 'Marque as cartas que são vermelhas e pares. Qual é a chance de tirar uma delas deste baralho de ' +
          4 * s.ranks +
          ' cartas?',
    82: () =>
      'A primeira ficha saiu azul e ' +
      (s.replacement ? 'voltou para a urna' : 'ficou de fora') +
      '. Qual é a chance de a segunda ser vermelha?',
    83: () =>
      'Saem duas fichas, sem voltar para a urna. Qual é a chance de as duas serem vermelhas?',
    84: () =>
      'Dois dados somaram ' + s.sum + '. Qual é a chance de algum deles mostrar ' + s.face + '?',
    85: () => 'Você lança dois dados. Qual é a chance de a soma dar ' + s.sum + '?',
    86: () =>
      'Sai uma ficha, que ' +
      chance(s) +
      '. Depois sai outra. Qual é a chance de sair exatamente uma vermelha?',
    87: () => 'Arrume os animais até as duas pistas valerem. Quem tem o gato?',
    88: () =>
      'P é ' +
      (s.p ? 'verdadeira' : 'falsa') +
      ' e Q é ' +
      (s.q ? 'verdadeira' : 'falsa') +
      '. “Não (P e Q)” e “não P ou não Q” têm o mesmo valor. Verdadeiro ou falso?',
    89: () => 'Arrume a fila até as duas pistas valerem. Quem fica no meio?',
    90: () =>
      'Você está a ' +
      s.distance +
      ' m da torre e vê o topo com um ângulo de ' +
      s.angle +
      '°. Quantos metros ela sobe acima dos seus olhos?' +
      casas(s),
    91: () => 'Quanto vale o seno de ' + s.angle + '°?' + casas(s),
    92: () => lados + 'Qual é a área do triângulo?' + casas(s),
    93: () =>
      'O raio mede ' +
      s.radius +
      ' e o ponto P está a ' +
      s.distance +
      ' do centro. Quanto mede a tangente rosa?' +
      casas(s),
    94: () =>
      'O raio mede ' +
      s.radius +
      '. ' +
      {
        circumference: 'Quanto mede o contorno do círculo?',
        area: 'Qual é a área do círculo?',
        arc: 'Quanto mede o arco de ' + s.angle + '°?',
        sector: 'Qual é a área do setor (fatia) de ' + s.angle + '°?',
        inscribed:
          'O ângulo no centro tem ' + s.angle + '°. Quanto tem o ângulo na borda, no mesmo arco?',
      }[s.circleMetric] +
      casas(s),
    95: () =>
      'Um triângulo tem lados ' +
      s.a +
      ', ' +
      s.b +
      ' e ' +
      s.c +
      '. Qual é a área dele?' +
      casas(s),
    96: () =>
      s.law === 'senos'
        ? 'A mede ' +
          s.angle +
          '° e B mede ' +
          s.secondAngle +
          '°. O lado em frente a A mede ' +
          s.a +
          '. Quanto mede o lado em frente a B?' +
          casas(s)
        : lados + 'Quanto mede o lado em frente a esse ângulo?' + casas(s),
    97: () =>
      s.polygonMetric === 'missing'
        ? 'Num triângulo, A mede ' +
          s.firstAngle +
          '° e B mede ' +
          s.secondAngle +
          '°. Quantos graus mede C?'
        : 'Um polígono tem ' +
          s.sides +
          ' lados iguais e ângulos iguais. ' +
          {
            sum: 'Quantos graus somam os ângulos de dentro?',
            regular: 'Quantos graus tem cada ângulo de dentro?',
            exterior: 'Quantos graus tem cada ângulo de fora?',
          }[s.polygonMetric] +
          casas(s),
    98: () =>
      'Em frente ao ângulo A há um cateto de ' +
      s.a +
      '. O outro cateto mede ' +
      s.b +
      '. Quanto vale ' +
      (s.ratio === 'tangente' ? 'a ' : 'o ') +
      s.ratio +
      ' de A?' +
      casas(s),
    99: () =>
      'Quantos cubos de aresta ' +
      s.packing +
      ' cm cabem inteiros num bloco de ' +
      [s.width, s.depth, s.height].join(' × ') +
      ' cm?',
    100: () => 'O plano corta este bloco. Quantos lados tem o contorno amarelo?',
    101: () => 'Some as faces de ' + solido(s) + '. Qual é a área total, em cm²?' + casas(s),
    102: () => 'Qual é o volume de ' + solido(s) + ', em cm³?' + casas(s),
  }[{ 62: 61, 69: 68, 71: 66, 74: 66, 73: 72 }[D.i] ?? D.i]()
}
/** Onde f(x) dá zero, ou onde encontra g(x). `null` quando todo x serve. */
function raizes(s) {
  const linha = D.i === 69,
    outra = [68, 69].includes(D.i),
    A = linha ? 0 : s.a,
    B = (linha ? s.a : s.b) - (outra ? s.secondSlope : 0),
    C = (linha ? s.b : s.c) - (outra ? s.secondIntercept : 0)
  if (!A) return B ? [-C / B] : C ? [] : null
  const k = B * B - 4 * A * C
  if (k < 0) return []
  return [...new Set([-1, 1].map((m) => (-B + m * Math.sqrt(k)) / (2 * A)))]
}
/** Troca o x numa conta de reta: primeiro a multiplicação, depois o número sozinho. */
const passosDaReta = ({ a, b, input }) => [
  Math.abs(a) === 1
    ? 'Troque o x por ' + neg(input) + '.'
    : neg(a) + 'x quer dizer ' + neg(a) + ' × x. Quanto é ' + neg(a) + ' × ' + neg(input) + '?',
  b
    ? 'Agora ' + (b < 0 ? 'tire ' + -b : 'some ' + b) + '.'
    : 'Não há mais nada para somar. Escreva o que deu.',
]
/** Os dois próximos passos do laboratório, com os números que estão no quadro. */
function labHints(s) {
  const n = s.red + s.blue,
    out = Number(!s.replacement),
    f = regra(s),
    x = neg(s.input ?? 0)
  return {
    49: () => [
      'De ' + s.near + ' para ' + s.far + ', a distância até o topo cresceu quantas vezes?',
      'A largura cresce o mesmo tanto. Multiplique ' +
        s.sideA +
        ' por ' +
        s.far +
        ' ÷ ' +
        s.near +
        '.',
    ],
    50: () => [
      'De A até B, quanto se anda para o lado? E para cima ou para baixo?',
      'Esses dois números são os catetos. Some os quadrados e tire a raiz.',
    ],
    51: () => [
      'Que valor de x faz ' + menos(s.p) + ' dar zero?',
      'Ponha esse valor no lugar do x em ' + poly2(s) + '.',
    ],
    52: () => [
      'Faça ' + s.a + '¹, ' + s.a + '², ' + s.a + '³… até chegar perto de ' + s.b + '.',
      Number.isInteger(+labValue(s).toFixed(9))
        ? 'Conte quantas vezes o ' + s.a + ' se multiplica para dar ' + s.b + '.'
        : 'O expoente é log ' + s.b + ' ÷ log ' + s.a + '. Use a calculadora.',
    ],
    53: () => [
      'Que valor de x zera o primeiro parêntese? E o segundo?',
      'Esses dois valores são as raízes. Some os dois.',
    ],
    54: () => [
      'No quadro, cada retângulo verde vale ' + s.p + 'x. Quantos retângulos verdes há?',
      'Some os retângulos verdes. Que número acompanha o x?',
    ],
    55: () => [
      (s.b < 0 ? 'Some ' + -s.b + ' nos' : 'Tire ' + s.b + ' dos') + ' dois lados. O que sobra?',
      s.a < 0
        ? 'Divida os dois lados por ' + neg(s.a) + '. Com número negativo, o sinal vira.'
        : 'Divida os dois lados por ' + s.a + '.',
    ],
    56: () => [
      'Que valor de x faz ' + menos(s.root) + ' dar zero? Ponha esse valor no lugar do x.',
      'O −1 se multiplica ' + s.exponent + ' vezes. O resultado fica positivo ou negativo?',
    ],
    57: () => [
      'Mude “Teste x” no quadro. Em quais valores a conta dá zero?',
      'Procure dois números com soma ' + neg(-s.b / s.a) + ' e produto ' + neg(s.c / s.a) + '.',
    ],
    58: () => [
      'Some as duas contas. O y some, e sobra 2x.',
      '2x = ' + neg(s.c + s.f) + '. Ache x e ponha em x + y = ' + s.c + '.',
    ],
    59: () => [
      'Do 1º ao ' + s.position + 'º termo, quantas vezes você multiplica por ' + s.ratio + '?',
      'Comece em ' + s.start + ' e multiplique por ' + s.ratio + ' esse número de vezes.',
    ],
    60: () =>
      s.showSum
        ? [
            'Escreva os ' + s.position + ' termos, multiplicando sempre por ' + s.ratio + '.',
            'Some todos, do 1º ao ' + s.position + 'º.',
          ]
        : [
            'Do 1º ao ' +
              s.position +
              'º termo, quantas vezes você multiplica por ' +
              s.ratio +
              '?',
            'Comece em ' + s.start + ' e multiplique por ' + s.ratio + ' esse número de vezes.',
          ],
    61: () => [
      'O 3º termo é ' + s.start + ' + ' + s.second + '. E o 4º?',
      'Escreva um termo por vez, até o ' + s.position + 'º. Some sempre os dois últimos.',
    ],
    63: () => [
      'Divida ' + s.n + ' por ' + s.base + ' e guarde o resto. Divida de novo o que deu.',
      'Quando der zero, leia os restos do último para o primeiro.',
    ],
    64: () =>
      s.findLcm
        ? [
            'Escreva os múltiplos de ' + Math.max(s.n, s.other) + '.',
            'Qual é o primeiro deles que também é múltiplo de ' + Math.min(s.n, s.other) + '?',
          ]
        : [
            'Escreva os divisores de ' + Math.min(s.n, s.other) + '.',
            'Qual é o maior deles que também divide ' + Math.max(s.n, s.other) + '?',
          ],
    65: () => [
      'Todo número se divide por 1 e por ele mesmo. Que outros dividem ' + s.n + '?',
      'Teste no quadro os divisores 2, 3, 5 e 7. Cada um que serve traz um par.',
    ],
    66: () => passosDaReta(s),
    67: () => [
      'A que distância P está do centro?',
      'Compare essa distância com o raio, que é ' + s.c + '.',
    ],
    68: () => [
      'Escreva ' +
        f +
        ' = ' +
        reta(s.secondSlope, s.secondIntercept) +
        ' e leve tudo para um lado.',
      'Mude “Entrada” no quadro. Em quais valores f(x) e g(x) ficam iguais?',
    ],
    70: () => [
      'Troque o x por ' + x + ' em ' + f + '.',
      'O resultado ficou acima de zero, abaixo de zero ou igual a zero?',
    ],
    71: () => [
      s.b
        ? 'Troque o x por ' + x + '. Faça antes a conta de dentro dos parênteses.'
        : 'Troque o x por ' + x + ' e eleve ao quadrado.',
      'Eleve ao quadrado. Só no fim ' + (s.c < 0 ? 'tire ' + -s.c : 'some ' + s.c) + '.',
    ],
    72: () => [
      'Mude “Entrada” no quadro. Onde o gráfico toca o eixo deitado?',
      s.b
        ? 'Procure dois números com soma ' + neg(-s.b / s.a) + ' e produto ' + neg(s.c / s.a) + '.'
        : 'Deixe o x² sozinho: x² = ' + neg(-s.c / s.a) + '. Lembre do valor negativo também.',
    ],
    74: () =>
      s.shape === 'linear'
        ? passosDaReta(s)
        : [
            'Troque o x por ' + x + '. Que número fica dentro da raiz?',
            'Tire a raiz. Só no fim ' + (s.c < 0 ? 'tire ' + -s.c : 'some ' + s.c) + '.',
          ],
    75: () => [
      'Olhe só os valores de x. Algum aparece duas vezes?',
      'Se um x se repete, as saídas dele são iguais ou diferentes?',
    ],
    76: () =>
      s.target === 'type'
        ? [
            'Olhe o número que multiplica o x²: ' + neg(s.a) + '. Ele é positivo ou negativo?',
            'Com número positivo, a parábola abre para cima. Aí ela tem fundo ou topo?',
          ]
        : [
            'A ponta da parábola fica em x = −b ÷ (2 × a), com a = ' +
              neg(s.a) +
              ' e b = ' +
              neg(s.b) +
              '.',
            s.target === 'x'
              ? 'Faça ' + neg(-s.b) + ' ÷ ' + neg(2 * s.a) + '.'
              : 'Ponha esse x no lugar do x em ' + poly2(s) + '.',
          ],
    77: () =>
      s.ordered
        ? [
            'Quantas pessoas podem ser a capitã? Depois disso, quantas podem ser a vice?',
            'Multiplique os dois números.',
          ]
        : [
            'Escolhendo em ordem, são ' + s.size + ' × ' + (s.size - 1) + '.',
            'A e B é a mesma dupla que B e A. Então divida por 2.',
          ],
    78: () => [
      'Tente evitar: ponha uma ficha em cada caixa. Quantas são?',
      'E a próxima ficha, onde ela cai?',
    ],
    79: () => [
      'Marque as filas que começam por A. Quantas são?',
      'Marque também as filas em que A fica atrás.',
    ],
    80: () => [
      'O ingresso vale na ala A ou na ala B. Dá para ir às duas?',
      'Conte juntas as atrações das duas alas.',
    ],
    81: () => [
      s.given === 'red'
        ? 'Olhe só copas e ouros. Quantas cartas são?'
        : 'Olhe só copas e ouros, que são vermelhas. Marque os números pares.',
      s.given === 'red'
        ? 'Quantas dessas são pares? Divida pelo total de vermelhas.'
        : 'Divida as marcadas pelas ' + 4 * s.ranks + ' cartas.',
    ],
    82: () => [
      'Quantas fichas há na urna na hora da segunda retirada?',
      'Quantas dessas são vermelhas? Divida.',
    ],
    83: () => [
      'A primeira é vermelha com chance ' +
        s.red +
        '/' +
        n +
        '. Quantas vermelhas sobram? E quantas fichas?',
      'Multiplique a chance da primeira pela da segunda.',
    ],
    84: () => [
      'Marque no quadro só as casas de soma ' + s.sum + '. Quantas são?',
      'Em quantas dessas um dos dados mostra ' + s.face + '?',
    ],
    85: () => [
      'O quadro tem 36 casas. Em quantas a soma é ' + s.sum + '?',
      'Divida essa quantidade por 36.',
    ],
    86: () => [
      'Vermelha e depois azul: ' +
        s.red +
        '/' +
        n +
        ' × ' +
        s.blue +
        '/' +
        (n - out) +
        '. Quanto dá?',
      'Some com azul e depois vermelha.',
    ],
    87: () => [
      'Comece pela pista que diz quem tem o peixe.',
      'Com o peixe no lugar, veja quem não pode ficar com o outro animal.',
    ],
    88: () => [
      'Olhe no quadro o valor de “não (P e Q)”.',
      'Agora olhe o valor de “não P ou não Q”. São iguais?',
    ],
    89: () => [
      'Arrume a fila pela primeira pista.',
      'Confira a segunda pista sem desfazer a primeira.',
    ],
    90: () => [
      'A tangente é a altura ÷ a distância no chão.',
      'Então a altura é ' + s.distance + ' × tg ' + s.angle + '°. Use a calculadora.',
    ],
    91: () => [
      'O seno é o cateto em frente ao ângulo ÷ a hipotenusa.',
      'Leia os dois números embaixo do desenho e divida.',
    ],
    92: () => [
      'A altura é ' + s.b + ' × sen ' + s.angle + '°. Quanto dá?',
      'Agora faça ' + s.a + ' × altura ÷ 2.',
    ],
    93: () => [
      'O raio encontra a tangente em ângulo reto. A hipotenusa é a distância ' + s.distance + '.',
      'Faça ' + s.distance + '² − ' + s.radius + '² e tire a raiz.',
    ],
    94: () =>
      ({
        circumference: [
          'O contorno é 2 × π × raio.',
          'Faça 2 × ' + s.radius + ' e multiplique por π.',
        ],
        area: [
          'A área é π × raio × raio.',
          'Faça ' + s.radius + ' × ' + s.radius + ' e multiplique por π.',
        ],
        arc: [
          'O contorno inteiro é 2 × π × ' + s.radius + '.',
          'O arco é ' + s.angle + '/360 desse contorno.',
        ],
        sector: [
          'O círculo inteiro tem área π × ' + s.radius + '².',
          'A fatia é ' + s.angle + '/360 dessa área.',
        ],
        inscribed: [
          'O vértice foi do centro para a borda. O ângulo abre ou fecha?',
          'O ângulo na borda é metade do ângulo no centro.',
        ],
      })[s.circleMetric],
    95: () => {
      const p = (s.a + s.b + s.c) / 2
      return s.a ** 2 + s.b ** 2 === s.c ** 2
        ? [
            'Compare ' + s.a + '² + ' + s.b + '² com ' + s.c + '². Que ângulo esse triângulo tem?',
            'Com ângulo reto entre ' +
              s.a +
              ' e ' +
              s.b +
              ', um lado é a base e o outro é a altura.',
          ]
        : [
            'Some os três lados e divida por 2. Dá ' + neg(p) + '.',
            'Multiplique ' +
              neg(p) +
              ' × ' +
              [s.a, s.b, s.c].map((x) => neg(p - x)).join(' × ') +
              ' e tire a raiz.',
          ]
    },
    96: () =>
      s.law === 'senos'
        ? [
            'Lei dos senos: ' +
              s.a +
              ' ÷ sen ' +
              s.angle +
              '° = lado ÷ sen ' +
              s.secondAngle +
              '°.',
            'Multiplique ' +
              s.a +
              ' por sen ' +
              s.secondAngle +
              '° e divida por sen ' +
              s.angle +
              '°.',
          ]
        : [
            'Lei dos cossenos: some ' +
              s.a +
              '² e ' +
              s.b +
              '² e tire 2 × ' +
              s.a +
              ' × ' +
              s.b +
              ' × cos ' +
              s.angle +
              '°.',
            'Esse resultado é o quadrado do lado. Tire a raiz.',
          ],
    97: () =>
      ({
        sum: [
          'De um vértice, corte o polígono em triângulos. Quantos aparecem?',
          'Cada triângulo soma 180°. Some todos.',
        ],
        regular: [
          'De um vértice, corte o polígono em triângulos. Cada um soma 180°.',
          'Divida a soma pelos ' + s.sides + ' ângulos.',
        ],
        exterior: [
          'Dando a volta no polígono, você gira 360° ao todo.',
          'Essa volta se divide em ' + s.sides + ' giros iguais.',
        ],
        missing: [
          'Os três ângulos de um triângulo somam 180°.',
          'Some ' + s.firstAngle + ' e ' + s.secondAngle + '. Quanto falta para 180?',
        ],
      })[s.polygonMetric],
    98: () => [
      s.ratio === 'tangente'
        ? 'A tangente é o cateto em frente ÷ o cateto vizinho.'
        : 'Ache a hipotenusa: some ' + s.a + '² e ' + s.b + '² e tire a raiz.',
      s.ratio === 'tangente'
        ? 'Divida ' + s.a + ' por ' + s.b + '.'
        : s.ratio === 'seno'
          ? 'O seno é o cateto em frente ÷ a hipotenusa.'
          : 'O cosseno é o cateto vizinho ÷ a hipotenusa.',
    ],
    99: () => [
      'Quantos cubos de ' +
        s.packing +
        ' cm cabem na largura ' +
        s.width +
        '? Só os inteiros contam.',
      'Faça o mesmo com o fundo ' +
        s.depth +
        ' e com a altura ' +
        s.height +
        '. Multiplique os três.',
    ],
    100: () => [
      'Comece numa ponta do contorno amarelo e dê a volta.',
      'Conte cada lado até voltar à mesma ponta.',
    ],
    101: () =>
      ({
        bloco: [
          'As faces medem ' +
            s.width +
            ' × ' +
            s.depth +
            ', ' +
            s.width +
            ' × ' +
            s.height +
            ' e ' +
            s.depth +
            ' × ' +
            s.height +
            '.',
          'Some as três e dobre: cada face tem outra igual do lado oposto.',
        ],
        cilindro: [
          'Cada tampa tem área π × ' + s.radius + '². São duas.',
          'A lateral é um retângulo: 2 × π × ' + s.radius + ' por ' + s.height + '. Some tudo.',
        ],
        cone: [
          'Ache o lado inclinado: some ' + s.radius + '² e ' + s.height + '² e tire a raiz.',
          'A lateral é π × ' + s.radius + ' × esse lado. Some com a base, π × ' + s.radius + '².',
        ],
        esfera: [
          'A área da esfera é 4 × π × raio².',
          'Faça 4 × ' + s.radius + ' × ' + s.radius + ' e multiplique por π.',
        ],
        piramide: [
          'Ache a altura de cada triângulo da lateral, com Pitágoras.',
          'Some a base ' + s.width + ' × ' + s.depth + ' com os quatro triângulos.',
        ],
        'prisma-triangular': [
          'Ache o terceiro lado da base: some ' + s.width + '² e ' + s.depth + '² e tire a raiz.',
          'Some os dois triângulos e os três retângulos de altura ' + s.height + '.',
        ],
      })[s.shape],
    102: () =>
      ({
        bloco: [
          'Quantos cubinhos cabem no chão do bloco?',
          'Multiplique pelas ' + s.height + ' camadas.',
        ],
        cilindro: [
          'A base é um círculo: π × ' + s.radius + '².',
          'Multiplique a base pela altura ' + s.height + '.',
        ],
        cone: [
          'Ache antes o cilindro de mesma base e altura: π × ' + s.radius + '² × ' + s.height + '.',
          'Três cones iguais enchem esse cilindro.',
        ],
        esfera: [
          'O volume da esfera é 4 × π × raio³ ÷ 3.',
          'Quanto é ' + s.radius + ' × ' + s.radius + ' × ' + s.radius + '?',
        ],
        piramide: [
          'Ache antes o bloco de mesma base e altura: ' +
            s.width +
            ' × ' +
            s.depth +
            ' × ' +
            s.height +
            '.',
          'Três pirâmides iguais enchem esse bloco.',
        ],
        'prisma-triangular': [
          'A base é um triângulo: ' + s.width + ' × ' + s.depth + ' ÷ 2.',
          'Multiplique a base pela altura ' + s.height + '.',
        ],
      })[s.shape],
  }[{ 62: 61, 69: 68, 73: 72 }[D.i] ?? D.i]()
}
/** O que esta resposta do laboratório confundiu. Vazio quando não há engano conhecido. */
function labMiss(s, x) {
  const say = (...pairs) => pairs.find(([yes]) => yes)?.[1] ?? '',
    v = labValue(s),
    perto = (y) => Math.abs(x - y) < Math.max(0.006, Math.abs(y) * 0.0006),
    n = s.red + s.blue,
    out = Number(!s.replacement),
    text = String(ans).trim().toLowerCase(),
    f = regra(s),
    u = (s.angle * Math.PI) / 180,
    { width: w, depth: d, height: h, radius: r } = s,
    prob = [81, 82, 83, 84, 85, 86].includes(D.i)
  // Resposta certa, só que arredondada: as casas escritas batem com as do valor certo.
  const escritas = /^-?\d*[.,](\d+)%?$/.exec(String(ans).trim())?.[1].length ?? 0,
    arredondou = (y, k = escritas) => k > 0 && x !== y && Math.abs(x - y) < 10 ** -k
  if (v !== undefined && Number.isFinite(x) && Math.abs(x - v) > 1e-6) {
    if (prob && Math.abs(x - 100 * v) < 1e-9)
      return 'A conta está certa. Escreva ' + ans + ' com o sinal de % ou use uma fração.'
    if (
      prob &&
      (arredondou(v, String(ans).includes('%') ? 2 : escritas) || Math.abs(x - 100 * v) < 0.7)
    )
      return 'A conta está certa, só que arredondada. Escreva em fração.'
    if (!prob && casas(s) && arredondou(v) && Math.abs(x - v) > 0.0009)
      return (
        'A conta está certa. Agora escreva com ' +
        ([50, 101, 102].includes(D.i) ? 4 : 3) +
        ' casas decimais.'
      )
  }
  const lista = () => {
    const bons = raizes(s),
      vals = String(ans).split(';').map(number),
      dois = [68, 69].includes(D.i),
      conta = (t) => (D.i === 69 ? s.a * t + s.b : s.a * t * t + s.b * t + s.c),
      outra = (t) => s.secondSlope * t + s.secondIntercept
    if (['nenhuma', 'nenhum'].includes(text))
      return dois
        ? 'Os dois gráficos se encontram. Olhe onde.'
        : 'O gráfico toca o eixo deitado. Olhe onde.'
    if (text === 'todos') return 'Nem todo x serve. Mude o x no quadro e compare.'
    if (bons === null) return 'As duas retas são uma só. Quantos valores de x servem?'
    if (vals.some((t) => !Number.isFinite(t)))
      return 'Escreva só os valores de x, separados por ponto e vírgula.'
    const perto = (b, t) => Math.abs(b - t) < (Number.isInteger(b * 1000) ? 0.0006 : 0.06),
      ruim = vals.find((t) => !bons.some((b) => perto(b, t)))
    if (ruim !== undefined)
      return dois
        ? 'Com x = ' +
            neg(ruim) +
            ', f(x) dá ' +
            neg(conta(ruim)) +
            ' e g(x) dá ' +
            neg(outra(ruim)) +
            '.'
        : 'Com x = ' + neg(ruim) + ', a conta dá ' + neg(conta(ruim)) + ', e não zero.'
    if (vals.some((t) => !bons.some((b) => Math.abs(b - t) < 0.0006)))
      return 'Os valores estão certos. Agora escreva com 3 casas decimais.'
    if (vals.length < bons.length) return neg(vals[0]) + ' é um deles. Falta outro valor.'
    return vals.length > bons.length ? 'Escreva cada valor uma vez só.' : ''
  }
  const daReta = () => {
    const t = s.input
    if (text === 'fora do domínio')
      return 'Essa conta existe para todo x. Troque o x por ' + neg(t) + '.'
    return say(
      [t && x === Number(s.a + '' + Math.abs(t)) && t > 0, s.a + 'x quer dizer ' + s.a + ' × x.'],
      [x === s.a + t + s.b, s.a + 'x é uma multiplicação. Você somou.'],
      [s.b && x === s.a * t, 'Falta a última parte da conta: ' + sig(s.b).trim() + '.'],
      [x === t, 'Esse é o x. Falta fazer a conta com ele.'],
      [x === -s.a * t + s.b, 'Confira o sinal da multiplicação.'],
    )
  }
  return {
    49: () =>
      say(
        [
          x === s.sideA + s.far - s.near,
          'Você somou ' + (s.far - s.near) + '. Aqui as medidas crescem multiplicando.',
        ],
        [
          x === (s.sideA * s.near) / s.far,
          'Você dividiu ao contrário. A reta de baixo é maior que a de cima.',
        ],
        [x === s.sideA, 'Essa é a reta de cima. A de baixo é maior.'],
        [x === s.far, 'Essa é a distância até o topo. A pergunta é a medida da reta.'],
        [
          x === s.sideA * s.far,
          'Falta dividir pela distância da reta de cima, que é ' + s.near + '.',
        ],
      ),
    50: () => {
      const X = Math.abs(s.target.x - s.start.x),
        Y = Math.abs(s.target.y - s.start.y)
      return say(
        [x === X + Y, 'Esse é o caminho pelos lados. A linha reta é mais curta.'],
        [x === X * X + Y * Y, 'Essa é a soma dos quadrados. Falta tirar a raiz.'],
        [x === Math.abs(X - Y), 'Você subtraiu os dois lados. Some os quadrados deles.'],
      )
    },
    51: () => {
      const P = (t) => s.a * t * t + s.b * t + s.c
      return say(
        [
          s.p && x === P(-s.p),
          'Você usou x = ' + neg(-s.p) + '. Esse valor faz ' + menos(s.p) + ' dar zero?',
        ],
        [x === s.c, 'Esse é o valor com x = 0. Ele faz ' + menos(s.p) + ' dar zero?'],
        [x === s.p, 'Esse é o valor de x. Falta fazer a conta com ele.'],
      )
    },
    52: () =>
      say(
        [
          x === s.b / s.a && Math.abs(v - x) > 1e-9,
          'Você dividiu ' +
            s.b +
            ' por ' +
            s.a +
            '. O expoente conta quantas vezes o ' +
            s.a +
            ' se multiplica.',
        ],
        [
          Number.isInteger(x) && x > 0 && x < 9,
          s.a + alto(x) + ' dá ' + neg(s.a ** x) + ', e não ' + s.b + '.',
        ],
      ),
    53: () =>
      say(
        [x === -(s.p + s.q), 'O sinal está trocado. Em ' + menos(s.p) + ', que x dá zero?'],
        [x === s.p * s.q, 'Você multiplicou as raízes. A pergunta é a soma.'],
        [x === s.p || x === s.q, 'Essa é uma raiz só. Some as duas.'],
      ),
    54: () =>
      say(
        [x === s.p, 'Esse é um retângulo verde só. Quantos há no quadro?'],
        [x === s.p * s.p, 'Esse é o quadrado amarelo. O x está nos retângulos verdes.'],
        [x === 1, 'O 1 é do x². A pergunta é o número do x.'],
        [x === 0, 'Faltaram os retângulos verdes. Cada um vale ' + s.p + 'x.'],
      ),
    55: () => {
      const m = /^x\s*([<>])(=?)\s*(.+)$/.exec(text.replace('≤', '<=').replace('≥', '>=')),
        L = (s.c - s.b) / s.a
      if (!m) return 'Escreva o x, o sinal e o número, como em x < 1.'
      const t = number(m[3])
      return say(
        [
          t === L && m[2],
          'Com x = ' + neg(L) + ', os dois lados ficam iguais. Esse valor não entra.',
        ],
        [
          t === L,
          s.a < 0
            ? 'O número está certo. Ao dividir por número negativo, o sinal vira.'
            : 'O número está certo. Teste x = ' + neg(m[1] === '>' ? L + 1 : L - 1) + ' na conta.',
        ],
        [
          t === (s.c + s.b) / s.a,
          'Para o ' + Math.abs(s.b) + ' sair da esquerda, faça a conta contrária nos dois lados.',
        ],
        [t === s.c - s.b, 'Falta dividir por ' + neg(s.a) + '.'],
        [t === -L, 'Confira o sinal: a divisão é por ' + neg(s.a) + '.'],
      )
    },
    56: () => {
      const y = s.root ** s.exponent
      return say(
        [x === y, 'Esse é o valor de (−1)' + alto(s.exponent) + '. Falta tirar 1.'],
        [
          x === -y - 1,
          s.exponent % 2
            ? 'Com expoente ímpar, sobra um sinal de menos. Refaça a potência.'
            : 'Com expoente par, os sinais de menos se cancelam. Refaça a potência.',
        ],
        [x === -s.exponent || x === -s.exponent - 1, 'Elevar não é multiplicar pelo expoente.'],
      )
    },
    57: lista,
    58: () => {
      const [p, q, z] = String(ans).split(';').map(number)
      if (z !== undefined || !Number.isFinite(p) || !Number.isFinite(q))
        return 'Escreva os dois valores nesta ordem: x; y.'
      return say(
        [
          p + q === s.c && q - p === s.f,
          'Os números estão certos, na ordem trocada. Escreva x; y.',
        ],
        [p + q !== s.c, neg(p) + ' + ' + neg(q) + ' dá ' + neg(p + q) + ', e não ' + s.c + '.'],
        [p - q !== s.f, neg(p) + ' − ' + neg(q) + ' dá ' + neg(p - q) + ', e não ' + s.f + '.'],
      )
    },
    59: () => {
      const k = s.position,
        termo = s.start * s.ratio ** (k - 1),
        todos = sum(range(k).map((j) => s.start * s.ratio ** j))
      return say(
        [s.showSum && x === termo, 'Esse é o ' + k + 'º termo. A pergunta é a soma de todos.'],
        [
          !s.showSum && x === todos && x !== termo,
          'Essa é a soma de todos. A pergunta é só o ' + k + 'º termo.',
        ],
        [x === s.start * s.ratio ** k, 'Você foi um termo além. Conte de novo a partir do 1º.'],
        [x === s.start * s.ratio ** (k - 2), 'Você parou um termo antes.'],
        [
          x === s.start + s.ratio * (k - 1),
          'Você somou ' +
            s.ratio +
            ' a cada vez. Aqui cada termo é multiplicado por ' +
            s.ratio +
            '.',
        ],
        [
          x === s.start * s.ratio * k || x === s.start * s.ratio * (k - 1),
          'O ' + s.ratio + ' multiplica de novo a cada termo, e não uma vez só.',
        ],
      )
    },
    61: () => {
      const a = [s.start, s.second]
      while (a.length <= s.position) a.push(a.at(-1) + a.at(-2))
      return say(
        [x === a[s.position - 2], 'Esse é o ' + (s.position - 1) + 'º termo. Falta mais um.'],
        [x === a[s.position], 'Esse é o ' + (s.position + 1) + 'º termo. Você passou um.'],
        [
          x === sum(a.slice(0, s.position)),
          'Você somou todos os termos. Cada termo soma só os dois anteriores.',
        ],
        [
          x === s.start + (s.position - 1) * (s.second - s.start),
          'Você somou sempre ' +
            (s.second - s.start) +
            '. Aqui se somam os dois termos anteriores.',
        ],
      )
    },
    63: () => {
      const certo = s.n.toString(s.base)
      if (!/^\d+$/.test(text)) return 'Escreva só os algarismos, sem espaço.'
      return say(
        [text === String(s.n), 'Esse é o número na base 10. Troque para a base ' + s.base + '.'],
        [
          text === [...certo].reverse().join(''),
          'Você leu os restos ao contrário. Comece pelo último.',
        ],
        [
          [...text].some((k) => +k >= s.base),
          'Na base ' + s.base + ', os algarismos vão só até ' + (s.base - 1) + '.',
        ],
        [
          true,
          'Na base ' +
            s.base +
            ', ' +
            text +
            ' vale ' +
            Number.parseInt(text, s.base) +
            ', e não ' +
            s.n +
            '.',
        ],
      )
    },
    64: () => {
      const p = s.n,
        q = s.other
      if (!Number.isInteger(x) || x < 1) return ''
      if (s.findLcm)
        return say(
          [x % p || x % q, neg(x) + ' não é múltiplo de ' + (x % p ? p : q) + '.'],
          [true, neg(x) + ' é múltiplo dos dois. Há um menor.'],
        )
      return say(
        [p % x || q % x, neg(x) + ' não divide ' + (p % x ? p : q) + ' sem sobra.'],
        [true, neg(x) + ' divide os dois. Há um maior.'],
      )
    },
    65: () => {
      const primos = new Set(factorize(s.n).split(' × ')).size,
        total = range(s.n).filter((k) => s.n % (k + 1) === 0).length
      return say(
        [x === primos, 'Você contou só os primos. O 1 também divide ' + s.n + '.'],
        [x === total - 1, 'Faltou um. O 1 e o próprio ' + s.n + ' também contam.'],
        [x === total - 2, 'O 1 e o próprio ' + s.n + ' também contam.'],
        [x === 2 * total, 'Conte só os positivos.'],
      )
    },
    66: daReta,
    67: () => {
      const dist = Math.hypot(s.input - s.a, s.secondIntercept - s.b)
      return (
        'Você disse “' +
        text +
        '”. De P até o centro são ' +
        neg(dist) +
        ', e o raio é ' +
        s.c +
        '.'
      )
    },
    68: lista,
    70: () =>
      ({
        positiva: 'Positiva seria com o ponto acima do eixo deitado.',
        negativa: 'Negativa seria com o ponto abaixo do eixo deitado.',
        zero: 'Zero seria com o ponto em cima do eixo deitado.',
      })[text] ?? 'Essa conta existe para todo x. Troque o x por ' + neg(s.input) + '.',
    71: () => {
      const t = s.input - s.b
      if (text === 'fora do domínio')
        return 'Essa conta existe para todo x. Troque o x por ' + neg(s.input) + '.'
      return say(
        [
          x === s.a * t * 2 + s.c,
          'Elevar ao quadrado é multiplicar o número por ele mesmo, e não por 2.',
        ],
        [
          s.c && x === s.a * t * t,
          'Falta a última parte da conta: ' + sig(s.c).trim().replace('-', '−') + '.',
        ],
        [
          s.b && x === s.a * (s.input ** 2 - s.b ** 2) + s.c,
          'Você elevou cada número sozinho. Faça antes a conta dos parênteses.',
        ],
        [
          s.b && x === s.a * (s.input + s.b) ** 2 + s.c,
          'Dentro dos parênteses a conta é ' + neg(s.input) + ' − ' + neg(s.b) + '.',
        ],
        [x === s.a * t + s.c, 'Faltou elevar ao quadrado.'],
      )
    },
    72: lista,
    74: () => {
      const q = s.input - s.b
      if (s.shape === 'linear') return daReta()
      if (text === 'fora do domínio')
        return 'Dentro da raiz fica ' + neg(q) + '. A raiz desse número existe.'
      if (q < 0) return 'Dentro da raiz fica ' + neg(q) + '. Existe raiz real de número negativo?'
      return say(
        [
          s.c && x === s.a * Math.sqrt(q),
          'Essa é só a parte da raiz. Falta ' + (s.c < 0 ? 'tirar ' + -s.c : 'somar ' + s.c) + '.',
        ],
        [q !== 1 && x === s.a * q + s.c, 'Faltou tirar a raiz de ' + neg(q) + '.'],
        [q !== 4 && x === (s.a * q) / 2 + s.c, 'A raiz não é a metade.'],
      )
    },
    75: () => {
      const dup = s.pairs.find((p) => s.pairs.some((z) => z.x === p.x && z.y !== p.y))
      return text === 'sim' && dup
        ? 'O x = ' + neg(dup.x) + ' aparece mais de uma vez. Olhe as saídas dele.'
        : 'Duas entradas podem ter a mesma saída. Algum x tem duas saídas diferentes?'
    },
    76: () => {
      const vx = -s.b / (2 * s.a),
        vy = s.a * vx * vx + s.b * vx + s.c
      if (s.target === 'type')
        return s.a < 0
          ? 'O número do x² é negativo. A parábola abre para baixo.'
          : 'O número do x² é positivo. A parábola abre para cima.'
      return s.target === 'x'
        ? say(
            [x === vy, 'Essa é a altura. A pergunta é o x.'],
            [x === -vx, 'O sinal está trocado. A conta começa por −b.'],
            [x === 2 * vx, 'Faltou dividir por 2.'],
            [x === s.b, 'Esse é o número do x na conta. Ainda falta dividir.'],
          )
        : say(
            [x === vx, 'Esse é o x. A pergunta é a altura.'],
            [
              x === s.c,
              'Essa é a altura em x = 0. A parábola ainda ' +
                (s.a < 0 ? 'sobe' : 'desce') +
                ' depois.',
            ],
            [x === -vy, 'O tamanho está certo. Confira o sinal.'],
          )
    },
    77: () => {
      const k = s.size,
        certa = s.ordered ? k * (k - 1) : (k * (k - 1)) / 2
      return say(
        [x === certa, 'A conta está certa. Complete as marcas do quadro ou limpe todas.'],
        [
          s.ordered && x === (k * (k - 1)) / 2,
          'Trocar a capitã com a vice dá outro resultado. Conte os dois.',
        ],
        [!s.ordered && x === k * (k - 1), 'Cada dupla entrou duas vezes, uma em cada ordem.'],
        [x === k * k, 'A mesma pessoa não pode ser escolhida duas vezes.'],
        [
          x === 2 * k - 1 || x === 2 * k,
          'Você somou. Cada primeira pessoa combina com todas as outras.',
        ],
      )
    },
    78: () =>
      say(
        [x === s.boxes, s.boxes + ' fichas ainda cabem uma em cada caixa.'],
        [x === 2 * s.boxes, 'Assim todas as caixas teriam duas. Basta uma.'],
        [x === 2, 'Duas fichas podem cair em caixas diferentes.'],
      ),
    79: () => {
      const k = s.size
      return say(
        [
          x === 2 * (k - 1),
          'A conta está certa. No quadro, marque só as filas com A, e todas elas.',
        ],
        [x === k - 1, 'A pessoa A pode ficar na frente ou atrás. Conte os dois casos.'],
        [x === k * (k - 1), 'Essas são todas as filas. Só valem as que têm A.'],
        [s.selected.some((id) => !id.includes('A')), 'Há uma fila marcada sem a pessoa A.'],
        [s.selected.length < 2 * (k - 1), 'Ainda falta marcar alguma fila com A.'],
      )
    },
    80: () =>
      say(
        [
          x === s.first + s.second,
          'A conta está certa. Complete as marcas do quadro ou limpe todas.',
        ],
        [
          x === s.first * s.second,
          'Multiplicar serve para visitar as duas alas. O ingresso vale para uma atração só.',
        ],
        [x === s.first || x === s.second, 'Essa é uma ala só. O ingresso vale nas duas.'],
      ),
    81: () => {
      const all = cardOutcomes(s),
        boas = all.filter((k) => k.red && k.rank % 2 === 0),
        ruim = all.find((k) => s.selected.includes(k.id) && !boas.includes(k)),
        base = s.given === 'red' ? all.length / 2 : all.length
      return say(
        [ruim, ruim?.label + ' ' + (ruim?.red ? 'não é par.' : 'não é vermelha.')],
        [s.selected.length < boas.length, 'Falta marcar uma carta vermelha e par.'],
        [x === boas.length, 'Essas são as que servem. Falta comparar com as ' + base + ' cartas.'],
        [
          s.given === 'red' && x === boas.length / all.length,
          'Você dividiu por todas as cartas. Já se sabe que ela é vermelha.',
        ],
        [x === 1 / 2, 'Metade das cartas é vermelha. Falta também ser par.'],
      )
    },
    82: () =>
      say(
        [out && x === s.red / n, 'A azul que saiu não voltou. Quantas fichas sobraram?'],
        [!out && x === s.red / (n - 1), 'A ficha voltou. A urna tem de novo ' + n + ' fichas.'],
        [x === (s.red - 1) / (n - 1), 'Quem saiu foi uma azul. As vermelhas continuam todas lá.'],
        [
          Math.abs(x - (s.red * s.blue) / (n * (n - out))) < 1e-9,
          'A primeira já saiu azul. Olhe só a segunda retirada.',
        ],
        [Math.abs(x - (1 - v)) < 1e-9, 'Essa é a chance de sair azul.'],
      ),
    83: () =>
      say(
        [
          Math.abs(x - (s.red / n) ** 2) < 1e-9,
          'Assim a primeira ficha teria voltado para a urna.',
        ],
        [x === s.red / n, 'Essa é a chance da primeira. Falta a segunda.'],
        [x === (s.red - 1) / (n - 1), 'Essa é a chance da segunda. Falta a primeira.'],
      ),
    84: () => {
      const casos = range(36)
          .map((k) => [1 + (k % 6), 1 + Math.floor(k / 6)])
          .filter(([p, q]) => p + q === s.sum),
        bons = casos.filter((p) => p.includes(s.face)).length
      return say(
        [
          x === bons / 36,
          'A soma já saiu ' + s.sum + '. Divida só pelos pares que somam ' + s.sum + '.',
        ],
        [x === 11 / 36, 'Essa conta esquece a soma. Use só os pares que somam ' + s.sum + '.'],
        [x === 1 / casos.length, 'Troque a ordem dos dados: aparece outro par.'],
        [
          x === bons,
          'Esses são os pares que servem. Falta comparar com todos os de soma ' + s.sum + '.',
        ],
      )
    },
    85: () => {
      const k = 36 * v
      return say(
        [x === 1 / 11, 'As somas vão de 2 a 12, mas não têm a mesma chance. Conte as casas.'],
        [x === Math.round(k), 'Essas são as casas que servem. Falta comparar com as 36.'],
        [x === Math.ceil(k / 2) / 36, 'Conte também com os dados na ordem trocada.'],
        [x === Math.ceil(k / 2) / 21, 'Assim a ordem dos dados não conta. Use as 36 casas.'],
      )
    },
    86: () =>
      say(
        [
          Math.abs(x - v / 2) < 1e-9,
          'Você contou uma ordem só. A vermelha pode ser a primeira ou a segunda.',
        ],
        [Math.abs(x - (1 - v)) < 1e-9, 'Essa é a chance de saírem duas da mesma cor.'],
        [
          Math.abs(x - (2 * s.red * s.blue) / (n * (n - 1 + out))) < 1e-9,
          out
            ? 'A primeira não volta. Na segunda há uma ficha a menos.'
            : 'A primeira volta. Na segunda há ' + n + ' fichas de novo.',
        ],
        [x === s.red / n, 'Essa é a chance de a primeira ser vermelha. Falta olhar a segunda.'],
      ),
    87: () => 'No quadro, ' + ans + ' está com o ' + s.pets[D.o.indexOf(ans)] + '.',
    88: () => 'Olhe as duas últimas linhas do quadro. Os valores são iguais ou diferentes?',
    89: () =>
      'No quadro, ' +
      (ans === 'Raposa' ? 'a raposa' : 'o ' + ans.toLowerCase()) +
      ' está em ' +
      (s.order.indexOf(ans) + 1) +
      'º lugar.',
    90: () =>
      say(
        [
          perto(s.distance * Math.sin(u)),
          'Você usou o seno. Ele pede o lado inclinado, que aqui não se conhece.',
        ],
        [perto(s.distance * Math.cos(u)), 'Você usou o cosseno. Ele não envolve a altura.'],
        [
          perto(s.distance / Math.tan(u)),
          'Você dividiu pela tangente. Aqui ela multiplica a distância.',
        ],
        [x === s.distance, 'Essa é a distância no chão. Seria igual à altura só com 45°.'],
      ),
    91: () =>
      say(
        [x === s.angle, 'Esse é o ângulo. O seno é uma divisão de dois lados.'],
        [perto(Math.cos(u)), 'Esse é o cosseno, com o cateto vizinho.'],
        [perto(Math.tan(u)), 'Essa é a tangente. O seno divide pela hipotenusa.'],
        [perto(s.b * Math.sin(u)), 'Esse é o cateto em frente. Falta dividir pela hipotenusa.'],
        [perto(1 / Math.sin(u)), 'Você inverteu a divisão. O seno nunca passa de 1.'],
      ),
    92: () =>
      say(
        [x === (s.a * s.b) / 2, 'Assim seria com ângulo reto. Aqui são ' + s.angle + '°.'],
        [perto(2 * v), 'Essa é a área do paralelogramo. O triângulo é metade dele.'],
        [perto((s.a * s.b * Math.cos(u)) / 2), 'Você usou o cosseno. A altura sai do seno.'],
        [perto(s.b * Math.sin(u)), 'Essa é a altura. Falta calcular a área.'],
        [x === s.a * s.b, 'Você multiplicou os lados. Entra a altura, e depois divide por 2.'],
      ),
    93: () =>
      say(
        [x === s.distance - r, 'Você tirou o raio da distância. Subtraia os quadrados.'],
        [x === s.distance ** 2 - r * r, 'Esse é o quadrado da tangente. Falta tirar a raiz.'],
        [
          perto(Math.hypot(s.distance, r)),
          'Você somou os quadrados. A distância até o centro é a hipotenusa.',
        ],
      ),
    94: () => {
      const volta = 2 * Math.PI * r,
        area = Math.PI * r * r
      return {
        circumference: () =>
          say(
            [perto(area), 'Essa é a área. A pergunta é o contorno.'],
            [perto(volta / 2), 'Você usou π × raio. A volta inteira é o dobro.'],
            [x === 2 * r, 'Esse é o diâmetro. Falta multiplicar por π.'],
          ),
        area: () =>
          say(
            [perto(volta), 'Esse é o contorno. A pergunta é a área.'],
            [x === r * r, 'Falta multiplicar por π.'],
            [perto(area * 4), 'Você usou o diâmetro no lugar do raio.'],
          ),
        arc: () =>
          say(
            [perto(volta), 'Esse é o contorno inteiro. O arco é uma parte dele.'],
            [perto((area * s.angle) / 360), 'Essa é a área da fatia. A pergunta é o arco.'],
          ),
        sector: () =>
          say(
            [perto(area), 'Esse é o círculo inteiro. A fatia é uma parte dele.'],
            [perto((volta * s.angle) / 360), 'Esse é o arco. A pergunta é a área da fatia.'],
          ),
        inscribed: () =>
          say(
            [x === s.angle, 'Esse é o ângulo no centro. Na borda ele é menor.'],
            [x === 2 * s.angle, 'Na borda o ângulo fecha, e não abre.'],
            [x === 180 - s.angle, 'Você completou 180°. A relação é com o ângulo no centro.'],
          ),
      }[s.circleMetric]()
    },
    95: () =>
      say(
        [x === s.a + s.b + s.c, 'Esse é o contorno. A pergunta é a área.'],
        [perto(2 * v), 'Faltou dividir por 2.'],
        [
          [s.a * s.c, s.b * s.c, s.a * s.b].some((k) => x === k / 2),
          'Um dos lados que você usou é inclinado. Ele não é a altura.',
        ],
      ),
    96: () =>
      s.law === 'senos'
        ? say(
            [
              perto((s.a * Math.sin(u)) / jeito(s.secondAngle)),
              'Você inverteu a divisão. O maior ângulo fica em frente ao maior lado.',
            ],
            [
              perto((s.a * s.secondAngle) / s.angle),
              'Você usou os ângulos na conta. Entram os senos deles.',
            ],
            [x === s.a, 'Os ângulos são diferentes. Os lados também são.'],
          )
        : say(
            [perto(Math.hypot(s.a, s.b)), 'Você usou Pitágoras. O ângulo não é reto.'],
            [perto(v * v), 'Esse é o quadrado do lado. Falta tirar a raiz.'],
            [x === s.a + s.b, 'Somar os lados serve só quando eles ficam em linha reta.'],
            [x === Math.abs(s.a - s.b), 'Subtrair serve só quando os lados têm a mesma direção.'],
          ),
    97: () => {
      const k = s.sides,
        todos = 180 * (k - 2)
      return {
        sum: () =>
          say(
            [
              x === 180 * k,
              'Contando do centro, sobra uma volta de 360° que não é ângulo do polígono.',
            ],
            [x === 360, 'Essa é a soma dos ângulos de fora.'],
            [perto(todos / k), 'Esse é um ângulo só. A pergunta é a soma dos ' + k + '.'],
          ),
        regular: () =>
          say(
            [x === todos, 'Essa é a soma dos ' + k + ' ângulos. A pergunta é um só.'],
            [perto(360 / k), 'Esse é o ângulo de fora.'],
          ),
        exterior: () =>
          say(
            [perto(todos / k), 'Esse é o ângulo de dentro.'],
            [x === 360, 'Essa é a soma dos de fora. A pergunta é um só.'],
          ),
        missing: () =>
          say(
            [
              x === s.firstAngle + s.secondAngle,
              'Essa é a soma de A e B. Falta o que completa 180°.',
            ],
            [
              x === 360 - s.firstAngle - s.secondAngle,
              'Você completou 360°. Os ângulos do triângulo somam 180°.',
            ],
          ),
      }[s.polygonMetric]()
    },
    98: () => {
      const H = Math.hypot(s.a, s.b)
      return say(
        [
          s.ratio !== 'seno' && perto(s.a / H),
          'Esse é o seno, com o cateto em frente e a hipotenusa.',
        ],
        [
          s.ratio !== 'cosseno' && perto(s.b / H),
          'Esse é o cosseno, com o cateto vizinho e a hipotenusa.',
        ],
        [s.ratio !== 'tangente' && perto(s.a / s.b), 'Essa é a tangente. Falta usar a hipotenusa.'],
        [perto(1 / v), 'Você inverteu a divisão.'],
        [perto(H), 'Essa é a hipotenusa. Falta fazer a divisão.'],
      )
    },
    99: () => {
      const k = s.packing,
        [A, B, C] = [w, d, h].map((t) => Math.floor(t / k))
      return say(
        [x === w * d * h, 'Esse é o volume em cm³. Cada cubo tem aresta ' + k + ' cm.'],
        [
          x === Math.floor((w * d * h) / k ** 3) || x === (w * d * h) / k ** 3,
          'Você dividiu os volumes. Assim entram pedaços de cubo que não cabem.',
        ],
        [x === A * B, 'Essa é uma camada só. Quantas cabem na altura?'],
        [x === A + B + C, 'Você somou as três direções. Elas se multiplicam.'],
      )
    },
    100: () =>
      Number.isFinite(x)
        ? 'Você contou ' + neg(x) + '. Marque uma ponta do contorno e dê a volta a partir dela.'
        : '',
    101: () =>
      say(
        [s.shape === 'bloco' && x === w * d * h, 'Esse é o volume. A pergunta é a área das faces.'],
        [
          s.shape === 'bloco' && x === v / 2,
          'Você contou três faces. Cada uma tem outra igual do lado oposto.',
        ],
        [s.shape === 'bloco' && x === 2 * h * (w + d), 'Faltaram a face de cima e a de baixo.'],
        [
          s.shape === 'cilindro' && perto(2 * Math.PI * r * h),
          'Essa é a lateral. Faltam as duas tampas.',
        ],
        [
          s.shape === 'cilindro' && perto(Math.PI * r * r * h),
          'Esse é o volume. A pergunta é a área.',
        ],
        [
          s.shape === 'cone' && perto(Math.PI * r * Math.hypot(r, h)),
          'Essa é a lateral. Falta a base.',
        ],
        [
          s.shape === 'esfera' && perto(Math.PI * r * r),
          'Essa é a área de um círculo. A esfera tem quatro vezes isso.',
        ],
      ),
    102: () =>
      say(
        [
          s.shape === 'cone' && perto(3 * v),
          'Esse é o volume do cilindro de mesma base e altura. O cone ocupa um terço dele.',
        ],
        [
          s.shape === 'piramide' && perto(3 * v),
          'Esse é o volume do bloco de mesma base e altura. A pirâmide ocupa um terço dele.',
        ],
        [
          s.shape === 'cone' && perto(1.5 * v),
          'Você dividiu por 2. Quantos cones enchem o cilindro?',
        ],
        [
          s.shape === 'cilindro' && perto(2 * Math.PI * r * h),
          'Essa é a área da lateral. O volume usa a área da base.',
        ],
        [s.shape === 'cilindro' && perto(Math.PI * r * h), 'O raio entra duas vezes: raio × raio.'],
        [s.shape === 'cilindro' && x === r * r * h, 'Falta multiplicar por π.'],
        [
          s.shape === 'bloco' && x === 2 * (w * d + w * h + d * h),
          'Essa é a área das faces. A pergunta é o volume.',
        ],
      ),
  }[{ 60: 59, 62: 61, 69: 68, 73: 72 }[D.i] ?? D.i]()
}
/** O engano que o servidor não reconhece: laboratório, porcentagem, denominador e decimal arredondado. */
function responseTip() {
  const x = number(cleanAnswer(ans))
  if (D.lab) return labMiss(S, x)
  if (D.unit === '%' && x > 0 && x < 1)
    return 'Você escreveu a chance entre 0 e 1. Como ela fica em porcentagem?'
  if (D.format === 'Denominador' && String(ans).includes('/'))
    return 'A pergunta pede só o número de baixo da fração. Simplifique e escreva esse número.'
  return rounded() ? 'O valor está certo, só que arredondado. Escreva em fração.' : ''
}
function guidance() {
  return D.lab ? labHints(S) : D.hints
}
/** A linha acima do campo: como escrever a resposta. */
const labForm = {
  55: 'Escreva o x, o sinal e o número.',
  57: 'Separe com ; ou escreva nenhuma.',
  58: 'Escreva x; y, nessa ordem.',
  68: 'Separe com ; ou escreva nenhuma ou todos.',
  69: 'Separe com ; ou escreva nenhuma ou todos.',
  72: 'Separe com ; ou escreva nenhuma.',
  73: 'Separe com ; ou escreva nenhuma.',
  74: 'Se a raiz não existir, escreva fora do domínio.',
}
function fillAnswer(x) {
  ans = x
  save()
  draw()
}
function evidence() {
  return get('board').querySelector('.meterText')?.innerText || ''
}
const numbers = () =>
  D.ns || D.q.match(/\d+(?:,\d+)?/g)?.map((x) => Number(x.replace(',', '.'))) || []
const row = (...v) => flex(v.join('')),
  noteV = (t) => '<div class="meterText">' + t + '</div>',
  join = (n, f) => range(n).map(f).join(''),
  cursor = (k, l, v, min, max) => step(k, l, v, min, max)
function tester(title, variable, start, lo, hi, calc, goal = '', inc = 1) {
  const v = S.probeX ?? start,
    z = calc(v)
  return panel(
    title,
    big(z) + noteV(goal),
    row(
      num('probeX', variable, v, lo, hi, inc),
      btn(
        '−',
        'edit({probeX:' + Math.max(lo, v - inc) + '})',
        false,
        'aria-label="Diminuir valor"',
      ),
      btn(
        '+',
        'edit({probeX:' + Math.min(hi, v + inc) + '})',
        false,
        'aria-label="Aumentar valor"',
      ),
    ),
  )
}
function cols(values, labels, active = 0, flag = false) {
  const hi = Math.max(0, ...values),
    lo = Math.min(0, ...values),
    m = Math.max(1, hi - lo),
    w = 336 / values.length,
    zero = lo < 0 ? 37 + (90 * hi) / m : 151
  return svg(
    line(22, zero, 378, zero, '#aab9d6', 2) +
      values
        .map((v, k) => {
          const x = 32 + w * (k + 0.5),
            h = (Math.abs(v) / m) * (lo < 0 ? 90 : 104)
          return (
            box(
              x - w * 0.33,
              v < 0 ? zero : zero - h,
              w * 0.66,
              h,
              k === active ? 'var(--berry)' : flag ? teal : '#b4c9ea',
            ) +
            txt(x, v < 0 ? zero + h + 17 : zero - h - 10, fmt(v)) +
            txt(x, 173, labels[k])
          )
        })
        .join(''),
  )
}
function trend(vals, k, offset = 1) {
  const start = Math.max(0, k - 6),
    a = vals.slice(start, k + 1)
  return cols(
    a,
    a.map((_, i) => start + i + offset),
    a.length - 1,
  )
}
function brief() {
  return (
    '<div class="briefV"><b>Missão da equipe</b><br>' +
    esc(bridges[game][0]) +
    '<br>Use as rodadas para testar uma ideia antes de decidir.</div>'
  )
}
function reportLink() {
  return '<button class="memoLink" onclick="makeReport()">Revisar meu registro</button>'
}
function makeReport() {
  const n = book.notes[game],
    a = reportV(n)
  const end = !!get('claim')
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button><h2>Registro para a equipe</h2><p>Revise as evidências e explique a decisão com suas palavras. Este registro fica no navegador.</p><div class="memoV">' +
    esc(a.join('\n\n')) +
    '</div>' +
    flex(btn('Voltar ao diário', 'diary(' + end + ')') + btn('Salvar texto', 'exportMemo()')) +
    '</div>'
  library.scrollTop = 0
}
function exportMemo() {
  postToApp({
    type: 'exportDiary',
    game: game + 1,
    text: library.querySelector('.memoV').innerText,
  })
}
function boardText() {
  const b = get('board'),
    selector =
      '.vmCalc div,.vmGrid button.on,.meterText,.formula,.slopeV,.machineV>div,.trialLine,.truthV button.on,.freq tr,.arow:last-child,.flex>b,.slotsV .filled'
  const text = [...b.querySelectorAll(selector)]
    .map((el) => el.innerText.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  if (D.kind === 'pieces') {
    const arr = S.ar || Array(27).fill(0)
    return ['Base', 'Meio', 'Topo']
      .map(
        (label, k) =>
          label +
          ' · ' +
          arr
            .slice(k * 9, k * 9 + 9)
            .map((x) => x || '–')
            .join(' '),
      )
      .join('\n')
  }
  if (D.i === 269 && !D.j)
    text.push('Peça ' + ((S.v || 0) + 1) + ' com ' + pieces[S.v || 0].celulas.length + ' cubos')
  for (const x of b.querySelectorAll('input'))
    text.push(x.parentElement.innerText.trim() + ' ' + x.value)
  return (
    [...new Set(text.filter(Boolean))].join(' · ') ||
    b.querySelector('.cap')?.innerText ||
    'Estado inicial'
  )
}
function speakBoard() {
  return stageEvidence()
}
function upgrade() {
  const board = get('board')
  for (const field of board.querySelectorAll('input[type=number]')) {
    field.title = 'De ' + field.min + ' a ' + field.max
    field.setAttribute(
      'aria-label',
      field.parentElement.innerText.trim() + ', de ' + field.min + ' a ' + field.max,
    )
  }
  const art = board.querySelector('svg.model')
  if (art) {
    const labels = [...art.querySelectorAll('text')].map((t) => t.textContent).join(', ')
    art.removeAttribute('aria-hidden')
    art.setAttribute('role', 'img')
    art.setAttribute(
      'aria-label',
      board.querySelector('.cap').innerText + '. ' + (labels || boardText()),
    )
  }
  for (const b of board.querySelectorAll('button')) {
    const glyph = b.textContent.trim()
    if ((glyph === '−' || glyph === '+') && !b.hasAttribute('aria-label'))
      b.setAttribute('aria-label', glyph === '+' ? 'Aumentar valor' : 'Diminuir valor')
    if (b.closest('.slotKeys') && glyph !== 'Desfazer')
      b.setAttribute(
        'aria-pressed',
        String((S.used || []).includes([...b.parentNode.children].indexOf(b))),
      )
    if (b.closest('.strip2,.matrix,.truthV'))
      b.setAttribute('aria-pressed', String(b.classList.contains('on')))
  }
  inputSetup()
}
function useModel(el) {
  const n = get('num')
  ans = n.value = el.dataset.v
  el.remove()
  save()
  repeatQ()
  mobileCheck()
  get('check').focus({ preventScroll: true })
}
function journalRecord() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    tests = n.tests || [],
    last = tests.at(-1)
  if (
    last &&
    last.id === id &&
    last.ans === ans &&
    last.strategy === n.strategy &&
    last.evidence === stageEvidence()
  ) {
    if (library.open && get('records'))
      announce('Este teste já está guardado. Mude um valor para comparar.')
    else msg('Este teste já está guardado. Mude um valor para comparar.')
    return false
  }
  delete n.pick
  n.tests = [
    ...tests,
    structuredClone({
      id,
      S,
      ans,
      evidence: stageEvidence(),
      strategy: n.strategy,
      hints: book.aid?.[id] || 0,
    }),
  ].slice(-2)
  save()
  if (library.open && get('records')) {
    get('records').innerHTML = snapshots()
    announce('Teste guardado no diário.')
  }
  return true
}
function announce(text) {
  let node = get('journalStatus')
  if (!node) {
    node = document.createElement('span')
    node.id = 'journalStatus'
    node.className = 'saveStatus'
    node.setAttribute('role', 'status')
    get('records').appendChild(node)
  }
  node.innerText = text
}
function reportV(n) {
  const lines = ['Matemática · Visionário · Intermediário', games[game][0], bridges[game][0]]
  if (n.strategy != null) lines.push('Estratégia escolhida · ' + strategyNames[n.strategy])
  if (n[0]) lines.push('Previsão\n' + n[0])
  for (const [j, x] of (n.tests || []).entries())
    lines.push(
      [
        'Teste ' + letters[j] + ' · ' + data[x.id].q,
        x.strategy != null ? 'Estratégia · ' + strategyNames[x.strategy] : '',
        x.evidence,
        x.hints ? 'Apoio · ' + x.hints + (x.hints === 1 ? ' dica' : ' dicas') : '',
        x.ans ? 'Resposta · ' + x.ans : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  if (n[1]) lines.push('O que mudei\n' + n[1])
  if (n.pick != null)
    lines.push('Evidência escolhida · ' + ['Teste A', 'Teste B', 'Os dois testes'][n.pick])
  if (n[2]) lines.push('Minha análise e os apoios que usei\n' + n[2])
  if (n.solved)
    lines.push('Decisão · ' + bridges[game][1] + '\nArgumento selecionado · ' + reasons[game][0])
  lines.push(...extraEvidence(n))
  if (n.final) lines.push('Minha explicação\n' + n.final)
  return lines
}
const vmGrid = (n, arr, extra = '') =>
  '<div class="vmGrid ' + extra + '" style="--cols:' + n + '">' + arr.join('') + '</div>'
const calc = (...pairs) =>
  '<div class="vmCalc">' +
  pairs.map(([k, v]) => '<div><small>' + k + '</small>' + v + '</div>').join('') +
  '</div>'
const opts = (key, dict) =>
  flex(
    Object.entries(dict)
      .map(([k, v]) => choice(key, v, k))
      .join(''),
  )
const pick = (key, arr) => flex(arr.map(([v, l]) => choice(key, l, v)).join(''))
const sig = (x) => (x < 0 ? ' − ' + Math.abs(x) : ' + ' + x)
const sq = (x) => x * x,
  rad = (x) => (x * Math.PI) / 180,
  dec = (x) => Number(x.toFixed(4)).toLocaleString('pt-BR', { maximumFractionDigits: 4 })
const gm = (n, a, b) =>
  num(
    n,
    {
      near: 'Próxima',
      far: 'Distante',
      first: 'Ala A',
      a: 'a',
      b: 'b',
      c: 'c',
      p: 'p',
      q: 'q',
      x: 'x',
      y: 'y',
      probe: 'Teste x',
      start: 'Início',
      second: '2º termo',
      ratio: 'Razão',
      position: 'Posição',
      base: 'Base',
      n: 'n',
      input: 'Entrada',
      other: '2º número',
      radius: 'Raio',
      sides: 'Lados',
      angle: 'Ângulo (°)',
      width: 'Largura',
      height: 'Altura',
      depth: 'Fundo',
      cut: 'Corte (%)',
      packing: 'Aresta',
      distance: 'Distância',
      secondSlope: 'Inclinação g',
      secondIntercept: 'Início g',
      exponent: 'Expoente',
      red: 'Vermelhas',
      blue: 'Azuis',
      sum: 'Soma',
      face: 'Face',
    }[n] || n,
    S[n],
    a,
    b,
  )
function inputSetup() {
  const x = get('num')
  if (!x) return
  if (D.i === 76 && S.target === 'type') {
    x.placeholder = 'Máximo ou mínimo'
    return
  }
  x.placeholder =
    {
      55: 'Ex. x < 3',
      57: 'Ex. 1; 4',
      58: 'Ex. 2; 5',
      68: 'Ex. −1; 4',
      69: 'Ex. −1',
      72: 'Ex. −1; 4',
      73: 'Ex. −1; 4',
    }[D.i] ||
    (/chance|probabilidade/i.test(D.q) && !/(denominador|numerador)/i.test(D.q)
      ? 'Ex. 2/5'
      : 'Sua resposta')
  const value = get('board').querySelector('[data-send]')?.dataset.send
  if (value && ans !== value)
    x.insertAdjacentHTML(
      'afterend',
      '<button type="button" class="fromPanel" data-v="' +
        esc(value) +
        '" onclick="useModel(this)">Usar ' +
        esc(value) +
        '</button>',
    )
}
const send = (v) => '<span data-send="' + esc(v) + '"></span>'
function orderTool() {
  const seq = S.seq || []
  return panel(
    'Organize o raciocínio',
    vmGrid(
      1,
      D.order.map((o, j) =>
        btn(
          '<span class="numTag">' +
            (seq.includes(j) ? seq.indexOf(j) + 1 : '·') +
            '</span>' +
            esc(o.label),
          "mark('seq'," + j + ')',
          seq.includes(j),
        ),
      ),
      'steps',
    ) + noteV(seq.length + ' de ' + D.order.length + ' passos escolhidos'),
    seq.length ? btn('Desfazer último', 'edit({seq:S.seq.slice(0,-1)})') : '',
  )
}
function desk() {
  if (D.quadro) return quadros[D.quadro](lidos())
  if (D.kind === 'ordering') return orderTool()
  if (D.i === 269) return workshop(D.j)
  if (D.lab) return labDesk()
  return improve(D.i, D.j) ?? task()
}
function graph(f, g, probe = 0, extent = 8) {
  const a = extent,
    x = (t) => 200 + (t * 162) / a,
    y = (t) => 95 - (t * 79) / a
  let h =
    join(
      9,
      (i) =>
        line(38 + i * 40.5, 16, 38 + i * 40.5, 174, '#d6dfef', 1) +
        line(38, i * 19.75 + 16, 362, i * 19.75 + 16, '#d6dfef', 1),
    ) +
    line(28, 95, 372, 95, '#77869f', 1.7) +
    line(200, 8, 200, 180, '#77869f', 1.7)
  for (const [fn, color] of [
    [f, blue],
    [g, pink],
  ])
    if (fn) {
      let path = '',
        move = true
      for (let j = 0; j <= 256; j++) {
        const t = a * (j / 128 - 1),
          v = fn(t)
        if (!Number.isFinite(v) || Math.abs(v) > a) {
          move = true
          continue
        }
        path += (move ? 'M' : 'L') + x(t).toFixed(1) + ' ' + y(v).toFixed(1)
        move = false
      }
      h += '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="3.4"/>'
      if (Number.isFinite(fn(probe)) && Math.abs(fn(probe)) <= a && Math.abs(probe) <= a)
        h += point(x(probe), y(fn(probe)), 6, color)
    }
  return svg(h + txt(18, 99, '−' + a) + txt(384, 99, a) + txt(217, 18, a) + txt(217, 179, '−' + a))
}
function planePlot(X, Y, U, V) {
  const scale = Math.min(
      151 / Math.max(1, Math.abs(X), Math.abs(U)),
      69 / Math.max(1, Math.abs(Y), Math.abs(V)),
    ),
    x = (t) => 200 + t * scale,
    y = (t) => 95 - t * scale
  return svg(
    line(20, 95, 378, 95, '#a0afc7', 2) +
      line(200, 9, 200, 180, '#a0afc7', 2) +
      line(x(X), y(Y), x(U), y(Y), teal) +
      line(x(U), y(Y), x(U), y(V), teal) +
      line(x(X), y(Y), x(U), y(V), blue) +
      point(x(X), y(Y)) +
      point(x(U), y(V)) +
      txt(x(X) - 12, y(Y) + 19, 'A') +
      txt(x(U) + 13, y(V) - 9, 'B'),
  )
}
/**
 * Triângulo com a base embaixo. O lado `a` fica sempre em frente ao canto A, e assim com os outros.
 * `corners`: letras da esquerda, da direita e do topo. `sides`: nomes da base, do lado que sobe da
 * esquerda e do que sobe da direita. `angles`: o que escrever nos cantos da esquerda e da direita.
 * `height`: mostra a altura em rosa.
 */
function tri(
  base,
  x,
  h,
  { corners = ['B', 'A', 'C'], sides = [], angles = [], height = true } = {},
) {
  const k = Math.min(292 / (Math.max(base, x) - Math.min(0, x)), 127 / h),
    sx = 200 - (k * (Math.max(base, x) + Math.min(0, x))) / 2,
    L = [sx, 154],
    R = [sx + k * base, 154],
    T = [sx + k * x, 154 - k * h]
  // O nome do lado vai do lado de fora. Se a altura passa rente a ele, vai para dentro.
  const name = (p, q, far, t, gap) => {
    if (!t) return ''
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      size = Math.hypot(q[0] - p[0], q[1] - p[1])
    let n = [(p[1] - q[1]) / size, (q[0] - p[0]) / size]
    if (
      n[0] * (far[0] - mid[0]) + n[1] * (far[1] - mid[1]) > 0 !==
      (gap > 0 && gap < 22 + 8 * t.length)
    )
      n = [-n[0], -n[1]]
    const d = 11 + Math.abs(n[0]) * t.length * 4
    return txt(mid[0] + n[0] * d, mid[1] + n[1] * d + 5, t)
  }
  const mark = ([X, Y], way, turn, t) => {
    if (!t) return ''
    const at = (r, z) => X + way * r * Math.cos(z) + ' ' + (Y - r * Math.sin(z)),
      [tx, ty] = at(
        turn > 1.6 ? 34 : Math.min(110, Math.max(42, 15 / Math.tan(turn / 2))),
        turn / 2,
      ).split(' ')
    return (
      '<path d="M' +
      at(23, 0) +
      'A23 23 0 0 ' +
      (way > 0 ? 0 : 1) +
      ' ' +
      at(23, turn) +
      '" fill="none" stroke="#bb7200" stroke-width="3"/>' +
      txt(tx, +ty + 5, t)
    )
  }
  return svg(
    poly([L, R, T].map((p) => p.join(',')).join(' '), blue) +
      (height ? line(...T, T[0], 154, pink, 2) : '') +
      mark(L, 1, Math.atan2(h, x), angles[0]) +
      mark(R, -1, Math.atan2(h, base - x), angles[1]) +
      txt((L[0] + R[0]) / 2, 178, sides[0] ?? 'Base ' + dec(base)) +
      name(L, T, R, sides[1], height ? (-k * x) / 2 : 0) +
      name(R, T, L, sides[2], height ? (k * (x - base)) / 2 : 0) +
      txt(T[0], T[1] - 11, corners[2]) +
      txt(sx - 14, 158, corners[0]) +
      txt(R[0] + 14, 158, corners[1]),
  )
}
/** O triângulo menor e, ao lado, o maior cortado em triângulos iguais a ele. */
function similarArt(n) {
  const w = Math.min(64, 210 / n),
    h = Math.min(58, 148 / n),
    // Um triângulo com a ponta em (x, y); `down` é o de cabeça para baixo.
    one = (x, y, down) =>
      poly(
        down
          ? [x - w / 2, y, x + w / 2, y, x, y + h].join(' ')
          : [x, y, x - w / 2, y + h, x + w / 2, y + h].join(' '),
        down ? teal : blue,
      ),
    X = 268,
    Y = 86 - (n * h) / 2
  return svg(
    one(66, 86 - h / 2) +
      join(
        n,
        (r) =>
          join(r + 1, (c) => one(X + (c - r / 2) * w, Y + r * h)) +
          join(r, (c) => one(X + (c - (r - 1) / 2) * w, Y + r * h, true)),
      ) +
      txt(66, 184, 'Menor') +
      txt(X, 184, 'Maior'),
  )
}
function sector(r, a) {
  const t = rad(a - 90),
    k = 45 + Math.min(r, 14) * 2,
    X = 200 + k * Math.cos(t),
    Y = 94 + k * Math.sin(t)
  return svg(
    circle(200, 94, k, blue) +
      '<path d="M200 94 L200 ' +
      (94 - k) +
      ' A' +
      k +
      ' ' +
      k +
      ' 0 ' +
      (a > 180 ? 1 : 0) +
      ' 1 ' +
      X +
      ' ' +
      Y +
      ' Z" fill="#ffbe38ad" stroke="#bb7200" stroke-width="2"/>' +
      txt(200, 99, a + '°') +
      txt(315, 98, 'r = ' + r),
  )
}
/** Retângulo a × b em quadradinhos, com o recorte c × d no canto de cima. */
function squares(a, b, c, d, cut) {
  const u = Math.min(270 / a, 166 / b),
    X = 200 - (a * u) / 2,
    Y = 95 - (b * u) / 2
  return svg(
    join(a * b, (j) => {
      const x = j % a,
        y = Math.floor(j / a)
      return box(X + x * u, Y + y * u, u - 2, u - 2, cut && x < c && y < d ? gold : blue)
    }),
  )
}
function polygonArt(n) {
  const pts = range(n).map((i) => [
    200 + 80 * Math.cos(rad((i * 360) / n - 90)),
    94 + 80 * Math.sin(rad((i * 360) / n - 90)),
  ])
  return svg(
    poly(pts.map((p) => p.join(',')).join(' '), blue) +
      pts
        .slice(2, -1)
        .map(([x, y]) => line(...pts[0], x, y, teal, 2))
        .join(''),
  )
}
function swapAt(key, i, j) {
  const a = [...S[key]]
  ;[a[i], a[j]] = [a[j], a[i]]
  edit({ [key]: a })
}
function sequenceArt(start, second, n, kind, ratio = 2) {
  const a = [start, second]
  for (let i = 2; i < n; i++)
    a.push(
      kind === 'rec'
        ? a[i - 1] + a[i - 2]
        : kind === 'pg'
          ? a[i - 1] * ratio
          : a[i - 1] + second - start,
    )
  let v = S.until ?? Math.min(n - 1, 3)
  v = Math.min(v, n)
  return (
    (v <= 8 && Math.max(...a.slice(0, v)) < 10000
      ? cols(
          a.slice(0, v),
          range(v).map((i) => i + 1),
          v - 1,
        )
      : '') +
    noteV(a.slice(Math.max(0, v - 6), v).join(' · ') + (v < n ? ' · ?' : '')) +
    row(
      btn('Anterior', 'edit({until:' + Math.max(1, v - 1) + '})', false, v <= 1 ? 'disabled' : ''),
      btn('Revelar termo', 'edit({until:' + (v + 1) + '})', false, v >= n ? 'disabled' : ''),
    )
  )
}
function factorize(n) {
  const arr = []
  for (let k = 2; k * k <= n; k++)
    while (n % k === 0) {
      arr.push(k)
      n /= k
    }
  if (n > 1) arr.push(n)
  return arr.join(' × ') || '1'
}
function solidArt(shape, w, d, h, r) {
  if (shape === 'bloco') return blocks(w, d, h)
  const R = 30 + 6 * r,
    H = 34 + 8 * h,
    Y = 88 + H / 2,
    T = Y - H
  if (shape === 'esfera')
    return svg(
      circle(200, 95, R, blue) +
        '<ellipse cx="200" cy="95" rx="' +
        R +
        '" ry="16" stroke="' +
        teal +
        '" fill="none" stroke-dasharray="5 4"/>',
    )
  if (shape === 'piramide' || shape === 'prisma-triangular') {
    const p = 38 + 7 * w,
      q = 9 + 3 * d
    return svg(
      shape === 'piramide'
        ? poly(
            [200 - p, Y, 200, Y + q, 200 + p, Y, 200, Y - q]
              .join(' ')
              .replace(/(\d+) (\d+) /g, '$1,$2 '),
            blue,
          ) +
            join(4, (i) =>
              line(200, T, [200 - p, 200, 200 + p, 200][i], [Y, Y + q, Y, Y - q][i], blue, 2),
            )
        : poly('78,154 185,154 78,' + T, blue) +
            poly('215,130 322,130 215,' + (T - 24), blue) +
            line(78, 154, 215, 130) +
            line(185, 154, 322, 130) +
            line(78, T, 215, T - 24),
    )
  }
  return svg(
    '<ellipse cx="200" cy="' +
      Y +
      '" rx="' +
      R +
      '" ry="13" fill="#cce9ff" stroke="' +
      blue +
      '" stroke-width="3"/>' +
      (shape === 'cone'
        ? poly(200 - R + ',' + Y + ' 200,' + T + ' ' + (200 + R) + ',' + Y, blue)
        : line(200 - R, T, 200 - R, Y, blue) +
          line(200 + R, T, 200 + R, Y, blue) +
          '<ellipse cx="200" cy="' +
          T +
          '" rx="' +
          R +
          '" ry="13" fill="#cce9ff" stroke="' +
          blue +
          '" stroke-width="3"/>') +
      line(200, T, 200, Y, pink, 2) +
      line(200, Y, 200 + R, Y, teal, 3),
  )
}
function addReadouts() {
  if (review && get('written')) get('written').readOnly = true
}

// Representações para o palco isolado. O Core avalia a resposta e os dois estados fora do iframe.
function graphModel(i, { a, b, c, shape }) {
  if (i === 66 || i === 69 || (i === 74 && shape === 'linear')) return (x) => a * x + b
  if (i === 74) return (x) => (x < b ? undefined : a * Math.sqrt(x - b) + c)
  if (i === 71) return (x) => a * (x - b) ** 2 + c
  return (x) => a * x * x + b * x + c
}
function countCases(s) {
  if (s.kind === 'tree')
    return [
      ...range(s.first).map((i) => 'A' + (i + 1)),
      ...range(s.second).map((i) => 'B' + (i + 1)),
    ].map((id) => ({ id, label: id }))
  const people = range(s.size).map((i) => letters[i])
  return people.flatMap((a, j) =>
    people
      .filter((b, k) => (s.ordered ? a !== b : k > j))
      .map((b) => ({ id: a + b, label: a + ' → ' + b })),
  )
}
const fichas = (v, a) =>
  v + (v === 1 ? ' vermelha e ' : ' vermelhas e ') + a + (a === 1 ? ' azul' : ' azuis')
function cardOutcomes(s) {
  return [
    ['copas', 'Copas', '♥'],
    ['ouros', 'Ouros', '♦'],
    ['paus', 'Paus', '♣'],
    ['espadas', 'Espadas', '♠'],
  ].flatMap(([suit, name, symbol], j) =>
    range(s.ranks).map((i) => ({
      id: suit + '-' + (i + 1),
      rank: i + 1,
      symbol,
      red: j < 2,
      label: i + 1 + ' de ' + name,
    })),
  )
}
function triangleMeasures(i, { a, b, c, angle, secondAngle, distance, law }) {
  const rad = (degrees) => (degrees * Math.PI) / 180,
    u = rad(angle)
  if (i === 90) return { base: distance, x: 0, height: distance * Math.tan(u) }
  if (i === 91) return { base: b * Math.cos(u), x: 0, height: b * Math.sin(u), third: b }
  if (i === 98) return { base: b, x: 0, height: a }
  if (i === 95 || (i === 96 && law === 'senos')) {
    if (i === 96) {
      b = (a * Math.sin(rad(secondAngle))) / Math.sin(u)
      c = (a * Math.sin(rad(180 - angle - secondAngle))) / Math.sin(u)
    }
    const x = (b * b + c * c - a * a) / (2 * c)
    return { base: c, x, height: Math.sqrt(Math.max(0, b * b - x * x)) }
  }
  return { base: a, x: b * Math.cos(u), height: b * Math.sin(u) }
}
/** Letras e nomes dos lados nos laboratórios: `a` em frente a A, `b` em frente a B, `c` em frente a C. */
function labTriangle(i, { a, b, c, angle, secondAngle, distance, law }) {
  if (i === 90) return { sides: ['Distância ' + distance], angles: ['', angle + '°'] }
  if (i === 91) return { sides: ['', '', 'Hipotenusa'], angles: ['', angle + '°'] }
  if (i === 98) return { sides: ['b = ' + b, 'a = ' + a, ''] }
  if (i === 95) return { corners: ['A', 'B', 'C'], sides: ['c = ' + c, 'b = ' + b, 'a = ' + a] }
  if (i === 96 && law === 'senos')
    return {
      corners: ['A', 'B', 'C'],
      sides: ['c', 'b = ?', 'a = ' + a],
      height: false,
      angles: [angle + '°', secondAngle + '°'],
    }
  return {
    corners: ['C', 'B', 'A'],
    sides: ['a = ' + a, 'b = ' + b, i === 96 ? 'c = ?' : 'c'],
    height: i !== 96,
    angles: [angle + '°'],
  }
}
function validModel(i, s) {
  if (i === 75) return s.pairs.every((p) => Math.abs(p.x) <= 4 && Math.abs(p.y) <= 4)
  if (i === 96 && s.law === 'senos') return s.angle + s.secondAngle < 180
  if (i === 100) return s.normalX + s.normalY + s.normalZ > 0
  return true
}
const solidNames = {
  bloco: 'Bloco retangular',
  cilindro: 'Cilindro',
  cone: 'Cone',
  piramide: 'Pirâmide de base retangular',
  esfera: 'Esfera',
  'prisma-triangular': 'Prisma de base triangular retângula',
  tetraedro: 'Tetraedro regular',
}
function cuboidSection(state) {
  const normal = { x: state.normalX, y: state.normalY, z: state.normalZ }
  const norm = Math.hypot(normal.x, normal.y, normal.z)
  if (norm === 0) throw new Error('Escolha uma direção não nula para o plano.')
  const dot = (point) => point.x * normal.x + point.y * normal.y + point.z * normal.z
  const offset =
    ((normal.x * state.width + normal.y * state.depth + normal.z * state.height) * state.cut) / 100
  const vertices = Array.from({ length: 8 }, (_, mask) => ({
    x: mask & 1 ? state.width : 0,
    y: mask & 2 ? state.depth : 0,
    z: mask & 4 ? state.height : 0,
  }))
  const points = []
  const add = (point) => {
    if (
      !points.some(
        (existing) =>
          Math.hypot(point.x - existing.x, point.y - existing.y, point.z - existing.z) <
          0.000000001,
      )
    )
      points.push(point)
  }
  vertices.forEach((from, index) => {
    for (const bit of [1, 2, 4]) {
      if (index & bit) continue
      const to = vertices[index | bit]
      if (!to) continue
      const a = dot(from) - offset
      const b = dot(to) - offset
      if (Math.abs(a) < 0.000000001) add(from)
      if (Math.abs(b) < 0.000000001) add(to)
      if (a * b < 0) {
        const fraction = a / (a - b)
        add({
          x: from.x + (to.x - from.x) * fraction,
          y: from.y + (to.y - from.y) * fraction,
          z: from.z + (to.z - from.z) * fraction,
        })
      }
    }
  })
  if (points.length < 3) return points
  const center = points.reduce(
    (sum, point) => ({
      x: sum.x + point.x / points.length,
      y: sum.y + point.y / points.length,
      z: sum.z + point.z / points.length,
    }),
    { x: 0, y: 0, z: 0 },
  )
  const first = points[0]
  if (!first) return []
  const ux = first.x - center.x
  const uy = first.y - center.y
  const uz = first.z - center.z
  const uLength = Math.hypot(ux, uy, uz)
  const u = { x: ux / uLength, y: uy / uLength, z: uz / uLength }
  const v = {
    x: (normal.y * u.z - normal.z * u.y) / norm,
    y: (normal.z * u.x - normal.x * u.z) / norm,
    z: (normal.x * u.y - normal.y * u.x) / norm,
  }
  const angle = (point) =>
    Math.atan2(
      (point.x - center.x) * v.x + (point.y - center.y) * v.y + (point.z - center.z) * v.z,
      (point.x - center.x) * u.x + (point.y - center.y) * u.y + (point.z - center.z) * u.z,
    )
  return points.sort((a, b) => angle(a) - angle(b))
}

function labDesk() {
  const { i, transfer: f } = D,
    s = S,
    { a, b, c, p, q, angle: u, radius: r, distance: d } = s,
    x = s.test ?? 0
  const model = (t, h, ctrl) => panel(t, h, row(ctrl))
  if (i === 49) {
    const y = 24 + (140 * s.near) / s.far,
      w = (142 * s.near) / s.far
    return model(
      'Paralelas e segmentos',
      svg(
        line(200, 24, 58, 164, blue) +
          line(200, 24, 342, 164, blue) +
          line(200 - w, y, 200 + w, y, teal, 5) +
          line(58, 164, 342, 164, teal, 5) +
          txt(200, y - 8, s.sideA) +
          txt(200, 183, '?') +
          txt(42, y, s.near) +
          txt(32, 168, s.far),
      ),
      num('sideA', 'Largura', s.sideA, 1, 5) +
        gm('near', 1, Math.min(s.far - 1, 5)) +
        gm('far', s.near + 1, 10),
    )
  }
  if (i === 50) {
    const m = s.start,
      n = s.target,
      k = s.which ? 'target' : 'start',
      z = s[k]
    return panel(
      'A (' + m.x + ', ' + m.y + ')  ·  B (' + n.x + ', ' + n.y + ')',
      planePlot(m.x, m.y, n.x, n.y) +
        noteV('Pelos eixos · ' + (Math.abs(n.x - m.x) + Math.abs(n.y - m.y)) + ' unidades'),
      tab(['Mover A', 'Mover B'], 'which') +
        row(
          ...[
            [0, 1, '↑'],
            [-1, 0, '←'],
            [1, 0, '→'],
            [0, -1, '↓'],
          ].map(([dx, dy, t]) =>
            btn(t, 'edit({' + k + ':{x:' + (z.x + dx) + ',y:' + (z.y + dy) + '}})'),
          ),
        ),
    )
  }
  if (i === 51 || i === 57) {
    const fn = (t) => a * t * t + b * t + c
    return model(
      i === 51 ? 'Divisor: ' + menos(p) : 'Procure onde a conta dá zero',
      graph(fn, null, s.probe) +
        noteV(poly2(s) + '<br>Com x = ' + neg(s.probe) + ', dá ' + neg(fn(s.probe))),
      gm('b', -8, 8) + gm('c', -12, 12) + (i === 51 ? gm('p', -5, 5) : '') + gm('probe', -8, 8),
    )
  }
  if (i === 52)
    return model(
      'Alvo · ' + a + 'ˣ = ' + b,
      cols(
        range(5).map((i) => a ** i),
        range(5),
        s.probe,
      ) + noteV('Expoente ' + s.probe + ' → ' + dec(a ** s.probe)),
      gm('a', 2, 5) + gm('b', 1, 30) + gm('probe', -3, 6),
    )
  if (i === 53)
    return model(
      'Compare a forma fatorada',
      graph((t) => (t - p) * (t - q), null, p) +
        noteV('(' + menos(p) + ')(' + menos(q) + ') = ' + poly2({ a: 1, b: -p - q, c: p * q })),
      gm('p', 1, 6) + gm('q', 1, 6),
    )
  if (i === 54)
    return model(
      'Quadrado de lado x + ' + p,
      svg(
        box(113, 10, 92, 92, blue) +
          box(210, 10, p * 12, 92, teal) +
          box(113, 107, 92, p * 12, teal) +
          box(210, 107, p * 12, p * 12, gold),
      ) + noteV('Azul · x²　 Verde · ' + p + 'x por região　 Amarelo · ' + p + '²'),
      step('p', 'p', p, 1, 6),
    )
  if (i === 55)
    return model(
      'Teste os dois lados',
      big(reta(a, b) + ' &lt; ' + c) +
        calc(['Esquerda', a * s.probe + b], ['Direita', c]) +
        noteV(
          a * s.probe + b < c
            ? 'A desigualdade vale neste ponto.'
            : 'A desigualdade não vale neste ponto.',
        ),
      choice('a', 'a = 2', 2) + choice('a', 'a = −2', -2) + gm('probe', -10, 10),
    )
  if (i === 56)
    return model(
      'Divisor: ' + menos(s.root),
      big('P(x) = x<sup>' + s.exponent + '</sup> − 1') +
        calc(['Potência par', '(−1)² = 1'], ['Potência ímpar', '(−1)³ = −1']),
      step('exponent', 'Expoente', s.exponent, 1, 120),
    )
  if (i === 58) {
    const y = s.testY ?? 1
    return model(
      'Interseção das duas retas',
      graph(
        (t) => c - t,
        (t) => t - s.f,
        s.probe,
      ) + calc(['x + y = ' + c, s.probe + y], ['x − y = ' + s.f, s.probe - y]),
      gm('probe', -10, 10) + num('testY', 'Teste y', y, -10, 10),
    )
  }
  if (i <= 62) {
    const pg = i < 61
    return panel(
      (s.showSum ? 'Soma até ' : 'Termo na posição ') + s.position,
      sequenceArt(
        s.start,
        pg ? s.start * s.ratio : s.second,
        s.position,
        pg ? 'pg' : 'rec',
        s.ratio,
      ),
      row(gm('start', 1, 8), pg ? gm('ratio', 1, 3) : gm('second', 1, 10), gm('position', 3, 12)) +
        (i === 60
          ? pick('showSum', [
              [false, 'Termo'],
              [true, 'Soma'],
            ])
          : ''),
    )
  }
  if (i === 63) {
    let z = s.n,
      vals = []
    while (z) {
      vals.push(z + ' ÷ ' + s.base + ' → ' + Math.floor(z / s.base) + ' · resto ' + (z % s.base))
      z = Math.floor(z / s.base)
    }
    return model(
      'Divisões sucessivas',
      noteV(vals.slice(0, (s.v ?? 0) + 1).join('<br>')) +
        btn(
          'Próxima divisão',
          'edit({v:' + (1 + (s.v ?? 0)) + '})',
          false,
          s.v >= vals.length - 1 || vals.length === 1 ? 'disabled' : '',
        ),
      gm('n', 2, 120) + gm('base', 2, 9),
    )
  }
  if (i === 64 || i === 65)
    return model(
      i === 65 ? 'Investigue os divisores' : 'Compare os fatores primos',
      big(s.n + ' = ' + factorize(s.n)) +
        (i === 64
          ? big(s.other + ' = ' + factorize(s.other)) +
            pick('findLcm', [
              [false, 'MDC'],
              [true, 'MMC'],
            ])
          : noteV('Resto ao dividir por ' + (s.div ?? 2) + ' · ' + (s.n % (s.div ?? 2)))),
      gm('n', 2, 120) + (i === 64 ? gm('other', 2, 90) : num('div', 'Divisor', s.div ?? 2, 1, 120)),
    )
  if (i === 67) {
    const z = s.secondIntercept
    return model(
      'Centro (' + a + ', ' + b + ') · raio ' + c,
      svg(
        line(30, 95, 370, 95, '#abb9d5') +
          line(200, 12, 200, 178, '#abb9d5') +
          [-12, -8, -4, 4, 8, 12]
            .map(
              (t) =>
                line(200 + t * 11, 91, 200 + t * 11, 99, '#abb9d5', 2) + txt(200 + t * 11, 113, t),
            )
            .join('') +
          [-4, 4]
            .map(
              (t) =>
                line(196, 95 - t * 11, 204, 95 - t * 11, '#abb9d5', 2) + txt(184, 100 - t * 11, t),
            )
            .join('') +
          circle(200 + a * 11, 95 - b * 11, c * 11, blue) +
          point(200 + a * 11, 95 - b * 11, 4, blue) +
          point(200 + s.input * 11, 95 - z * 11, 6, pink),
      ) + noteV('Ponto P (' + s.input + ', ' + z + ')'),
      num('a', 'Centro x', a, -4, 4) +
        num('b', 'Centro y', b, -2, 2) +
        num('c', 'Raio', c, 1, 5) +
        num('input', 'x de P', s.input, -8, 8) +
        num('secondIntercept', 'y de P', z, -6, 6),
    )
  }
  if (i <= 74) {
    const f = graphModel(i, s),
      g = [68, 69].includes(i) ? (t) => s.secondSlope * t + s.secondIntercept : null,
      // Quando a pergunta é o valor de f(x), o quadro só mostra o número depois do acerto.
      pedido = !win && [66, 70, 71, 74].includes(i)
    return model(
      'Gráfico de f(x), com x de −8 a 8',
      graph(f, g, s.input) +
        noteV(
          'f(x) = ' +
            regra(s) +
            (g ? '　 g(x) = ' + reta(s.secondSlope, s.secondIntercept) : '') +
            '<br>x = ' +
            neg(s.input) +
            '　 f(x) = ' +
            (pedido ? '?' : f(s.input) == null ? 'fora do domínio' : neg(f(s.input))) +
            (g ? '　 g(x) = ' + neg(g(s.input)) : ''),
        ),
      gm('a', -4, 4) +
        gm('b', -6, 6) +
        ([66, 69].includes(i) || (i === 74 && s.shape === 'linear') ? '' : gm('c', -8, 8)) +
        gm('input', -8, 8) +
        (g ? gm('secondSlope', -4, 4) + gm('secondIntercept', -6, 6) : ''),
    )
  }
  if (i === 75) {
    const k = s.sel ?? 0,
      v = s.pairs[k]
    return panel(
      'Toque em um par para editá-lo',
      svg(
        line(58, 95, 342, 95, '#8191b5', 2) +
          line(200, 7, 200, 183, '#8191b5', 2) +
          s.pairs
            .map(({ x, y }, j) =>
              point(200 + 28 * x, 95 - 19 * y, j === k ? 8 : 5, j === k ? pink : blue),
            )
            .join(''),
      ) +
        vmGrid(
          2,
          s.pairs.map(({ x, y }, j) => btn(x + ' → ' + y, 'edit({sel:' + j + '})', j === k)),
        ) +
        noteV('Entradas · ' + [...new Set(s.pairs.map((z) => z.x))].join(', ')),
      row(
        ...['x', 'y'].map(
          (key) =>
            btn(key + ' −', 'changePair(' + k + ",'" + key + "',-1)") +
            btn(key + ' +', 'changePair(' + k + ",'" + key + "',1)"),
        ),
      ),
    )
  }
  if (i === 76)
    return model(
      'f(x) = ' + poly2(s),
      graph((t) => a * t * t + b * t + c, null, -b / (2 * a), 12) +
        opts('target', { x: 'O x da ponta', y: 'A altura', type: 'Máximo ou mínimo' }),
      pick(
        'a',
        [-3, -2, -1, 1, 2, 3].map((n) => [n, 'a = ' + n]),
      ) +
        gm('b', -6, 6) +
        gm('c', -8, 8),
    )
  if (i === 78)
    return panel(
      'Mova cada ficha para a próxima caixa',
      vmGrid(
        s.boxes,
        range(s.boxes).map((k) =>
          chip(letters[k] + ' · ' + s.positions.filter((j) => j === k).length),
        ),
      ) +
        vmGrid(
          5,
          s.positions.map((v, k) =>
            btn(
              k + 1 + ' → ' + letters[v],
              'edit({positions:S.positions.map((v,j)=>j===' + k + '?(v+1)%S.boxes:v)})',
            ),
          ),
        ) +
        noteV('Tente evitar a primeira repetição.'),
    )
  if (i <= 80) {
    const list = countCases(s)
    if (i === 79 && !s.selected.length)
      ready = 'Falta marcar as filas no painel. Toque em cada fila que tem a pessoa A.'
    return panel(
      i === 80
        ? 'Atrações das duas alas'
        : i === 79
          ? 'Marque todas as filas permitidas'
          : 'Equipes ou cargos?',
      vmGrid(
        5,
        list.map(({ id, label }) =>
          btn(
            id,
            "mark('selected','" + id + "')",
            s.selected.includes(id),
            'aria-label="' + esc(label) + '"',
          ),
        ),
      ) +
        noteV('Marcados · ' + s.selected.length) +
        (s.selected.length ? send(s.selected.length) : ''),
      i === 77
        ? row(
            btn('Com cargos', 'edit({ordered:true,selected:[]})', s.ordered),
            btn('Sem cargos', 'edit({ordered:false,selected:[]})', !s.ordered),
          )
        : i === 80
          ? row(gm('first', 2, 5), num('second', 'Ala B', s.second, 2, 5))
          : '',
    )
  }
  if (i === 81) {
    if (!s.selected.length) ready = 'Falta marcar as cartas no painel. Toque em cada carta pedida.'
    return panel(
      s.given === 'red'
        ? 'Já se sabe: a carta é vermelha'
        : 'Baralho de ' + 4 * s.ranks + ' cartas',
      vmGrid(
        s.ranks,
        cardOutcomes(s).map((v) =>
          cell(
            v.symbol + ' ' + v.rank,
            "mark('selected','" + v.id + "')",
            s.selected.includes(v.id),
            v.red ? 'red' : '',
            v.label,
          ),
        ),
      ) + noteV('Marcadas · ' + s.selected.length + '　 Total · ' + 4 * s.ranks),
    )
  }
  if (i === 84 || i === 85) {
    const n = s.faces
    return model(
      'Cada casa mostra a soma de dois dados',
      vmGrid(
        n,
        range(n * n).map((k) => {
          const a = (k % n) + 1,
            b = 1 + Math.floor(k / n)
          return cell(
            a + b,
            "mark('marks'," + k + ')',
            s.marks?.includes(k),
            a + b === s.sum ? 'flagged' : '',
            a + ' e ' + b + ' · soma ' + (a + b),
          )
        }),
      ) + noteV('Selecionadas · ' + (s.marks || []).length),
      gm('sum', 2, 12) + (i === 84 ? gm('face', 1, 6) : ''),
    )
  }
  if ([82, 83, 86].includes(i)) {
    const n = s.red + s.blue
    return model(
      s.replacement ? 'A ficha volta para a urna' : 'A ficha não volta para a urna',
      flex(dots(s.red, 0, 'V') + dots(s.blue, 1, 'A')) +
        calc(
          ['Se sair vermelha, ficam', fichas(s.red - Number(!s.replacement), s.blue)],
          ['Se sair azul, ficam', fichas(s.red, s.blue - Number(!s.replacement))],
        ) +
        noteV('Início · ' + n + ' fichas'),
      gm('red', 1, 6) +
        gm('blue', 1, 6) +
        (i === 83
          ? ''
          : btn(
              s.replacement ? 'Deixar a ficha fora' : 'Devolver a ficha',
              'edit({replacement:!S.replacement})',
            )),
    )
  }
  if (i === 87 || i === 89) {
    const pets = i === 87,
      k = pets ? 'pets' : 'order',
      names = pets ? D.o : ['1º', '2º', '3º'],
      has = (name) => s.pets[D.o.indexOf(name)],
      place = (name) => s.order.indexOf(name),
      both = pets
        ? f
          ? has(D.o[2]) !== 'cão' && has(D.o[0]) === 'peixe'
          : has(D.o[0]) !== 'gato' && has(D.o[1]) === 'peixe'
        : f
          ? place('Panda') < place('Raposa') && place('Raposa') < place('Gato')
          : place('Gato') < place('Panda') && place('Panda') < place('Raposa')
    if (!both)
      ready =
        (pets ? 'Falta montar o painel' : 'Falta montar a fila') +
        ': as duas pistas ainda não valem juntas. Troque os animais de lugar.'
    return panel(
      'Troque os elementos de posição',
      noteV(
        pets
          ? f
            ? D.o[2] + ' não tem o cão. ' + D.o[0] + ' tem o peixe.'
            : D.o[0] + ' não tem o gato. ' + D.o[1] + ' tem o peixe.'
          : f
            ? 'O panda fica antes da raposa. O gato fica depois da raposa.'
            : 'O gato fica antes do panda. A raposa fica depois do panda.',
      ) + big(s[k].map((v, j) => names[j] + ' · ' + v).join('<br>')),
      row(
        ...[
          [0, 1],
          [1, 2],
          [0, 2],
        ].map(([u, v]) => btn(u + 1 + ' ↔ ' + (v + 1), "swapAt('" + k + "'," + u + ',' + v + ')')),
      ),
    )
  }
  if (i === 88) return logicTool()
  if (i === 94)
    return panel(
      'Medidas do círculo',
      circleChoice(r, u) +
        opts('circleMetric', {
          circumference: 'Contorno',
          area: 'Área',
          arc: 'Arco',
          sector: 'Setor',
          inscribed: 'Ângulo inscrito',
        }),
      row(gm('radius', 1, 10), gm('angle', 10, 350)),
    )
  if (i === 97) return angleChoice()
  if (i === 93) {
    const L = Math.min(176, (76 * d) / r),
      R = (L * r) / d,
      X = 146 + (R * R) / L,
      Y = 96 - Math.sqrt(R * R - (X - 146) ** 2)
    return model(
      'Raio e tangente',
      svg(
        circle(146, 96, R, blue) +
          line(146, 96, 146 + L, 96, blue) +
          line(146, 96, X, Y, teal) +
          line(X, Y, 146 + L, 96, pink) +
          point(146 + L, 96) +
          txt(164 + L, 101, 'P'),
      ) + noteV('Raio ' + r + ' · distância ao centro ' + d),
      gm('radius', 1, Math.min(d - 1, 10)) + gm('distance', r + 1, 25),
    )
  }
  if (i <= 98) {
    const m = triangleMeasures(i, s),
      sen = i === 96 && s.law === 'senos'
    const ctrl =
      i === 90
        ? gm('distance', 2, 25) + gm('angle', 15, 85)
        : i === 91
          ? pick('angle', [
              [30, '30°'],
              [45, '45°'],
              [60, '60°'],
            ]) + num('b', 'Hipotenusa', b, 1, 20)
          : i === 98
            ? opts('ratio', { seno: 'Seno', cosseno: 'Cosseno', tangente: 'Tangente' }) +
              row(gm('a', 1, 15), gm('b', 1, 15))
            : i === 95
              ? gm('a', Math.abs(b - c) + 1, Math.min(20, b + c - 1)) +
                gm('b', Math.abs(a - c) + 1, Math.min(20, a + c - 1)) +
                gm('c', Math.abs(a - b) + 1, Math.min(30, a + b - 1))
              : gm('a', 1, 20) +
                (sen ? num('secondAngle', 'B (°)', s.secondAngle, 15, 179 - u) : gm('b', 1, 20)) +
                gm('angle', 15, sen ? 179 - s.secondAngle : 150)
    return panel(
      i === 90
        ? 'Altura da torre'
        : i === 91
          ? 'Seno de ' + u + '°'
          : i === 95
            ? 'Três lados'
            : i === 98
              ? 'Ângulo de referência em A'
              : sen
                ? 'Lado a oposto a A'
                : 'Ângulo entre os lados',
      tri(m.base, m.x, m.height, labTriangle(i, s)) +
        (i === 96 ? opts('law', { cossenos: 'Cossenos', senos: 'Senos' }) : '') +
        noteV(
          i === 98
            ? 'Oposto ' + a + ' · adjacente ' + b + ' · hipotenusa ' + dec(Math.hypot(a, b))
            : i === 91
              ? 'Hipotenusa ' + dec(m.third) + ' · oposto ' + dec(m.height)
              : i === 90
                ? 'Elevação ' + u + '°'
                : sen
                  ? 'A = ' + u + '° · B = ' + s.secondAngle + '°'
                  : i === 95
                    ? 'Lados ' + [a, b, c].join(' · ')
                    : 'Ângulo incluído ' + u + '°',
        ),
      row(ctrl),
    )
  }
  return solidLab()
}
function changePair(i, k, d) {
  const pairs = structuredClone(S.pairs)
  pairs[i][k] += d
  edit({ pairs })
}
function solidLab() {
  const { width: w, height: h, depth: d, radius: r, shape: t } = S,
    i = D.i
  const dims = row(gm('width', 1, 8), gm('depth', 1, 8), gm('height', 1, 8))
  if (i === 100 || i === 99) {
    let scale = Math.min(290 / (w + d), 148 / (h + 0.35 * (w + d))),
      xy = ({ x, y, z }) => [
        200 + scale * (x - y - (w - d) / 2),
        94 + scale * (0.35 * (x + y - (w + d) / 2) - z + h / 2),
      ],
      edges = ''
    for (let m = 0; m < 8; m++)
      for (const j of [1, 2, 4])
        if (!(m & j)) {
          const p = (v) => xy({ x: v & 1 ? w : 0, y: v & 2 ? d : 0, z: v & 4 ? h : 0 })
          edges += line(...p(m), ...p(m | j), blue, 2)
        }
    const z =
      i === 100
        ? '<polygon points="' +
          cuboidSection(S)
            .map((v) => xy(v).join(','))
            .join(' ') +
          '" fill="#ffc62aab" stroke="#af7000" stroke-width="3"/>'
        : point(...xy({ x: S.spaceX, y: S.spaceY, z: S.spaceZ }), 7, pink) +
          txt(xy({ x: 1, y: 1, z: 1 })[0] + 15, xy({ x: 1, y: 1, z: 1 })[1] + 5, 'P')
    return panel(
      'Bloco · ' + w + ' × ' + d + ' × ' + h + ' cm',
      svg(
        edges +
          (i === 99 ? layerBoxes(xy, w, d, h) : '') +
          z +
          (i === 99
            ? point(...xy({ x: 0, y: 0, z: 0 }), 4, blue) +
              txt(xy({ x: 0, y: 0, z: 0 })[0] - 15, xy({ x: 0, y: 0, z: 0 })[1], 'O')
            : ''),
      ) +
        (i === 99
          ? noteV('P (1, 1, 1) · cubos de aresta ' + S.packing + ' cm') +
            step(
              'stackLevel',
              'Camadas',
              Math.min(S.stackLevel || 0, Math.floor(h / S.packing)),
              0,
              Math.floor(h / S.packing),
            )
          : ''),
      i === 100
        ? row(
            gm('cut', 0, 100),
            num('normalX', 'Direção x', S.normalX, 0, 3),
            num('normalY', 'Direção y', S.normalY, 0, 3),
            num('normalZ', 'Direção z', S.normalZ, 0, 3),
          )
        : dims + step('packing', 'Aresta', S.packing, 1, 6),
    )
  }
  const examine = {
    bloco: 'Três pares de faces retangulares',
    cilindro: 'Duas bases circulares e a lateral retangular',
    esfera: 'Uma superfície curva contínua',
    cone: 'Uma base circular e um setor de raio igual à geratriz',
    piramide: 'Base retangular e quatro triângulos laterais',
    'prisma-triangular': 'Dois triângulos retângulos e três faces retangulares',
  }[t]
  const round = ['cilindro', 'cone', 'esfera'].includes(t)
  return panel(
    solidNames[t] + ' · cm',
    solidArt(t, w, d, h, r) +
      (i === 101 ? noteV(examine) : '') +
      opts('shape', {
        bloco: 'Bloco',
        cilindro: 'Cilindro',
        cone: 'Cone',
        esfera: 'Esfera',
        piramide: 'Pirâmide',
        'prisma-triangular': 'Prisma triangular',
      }),
    round ? row(gm('radius', 1, 6), t === 'esfera' ? '' : gm('height', 1, 8)) : dims,
  )
}
const simNao = (t) => (t ? 'sim' : 'não')
/** As partes da afirmação que ligam e desligam, e as frases que respondem V ou F. */
const frasesDoCaso = {
  '30.0': [['A', 'B'], (a, b) => [['A e B', a && b]]],
  30.1: [['A', 'B'], (a, b) => [['Se A, então B', !a || b]]],
  30.3: [
    ['A', 'B'],
    (a, b) => [
      ['A e B', a && b],
      ['Não A e não B', !a && !b],
      ['A ou B', a || b],
      ['Não A ou não B', !a || !b],
    ],
  ],
  30.5: [
    ['Chove', 'Levo'],
    (a, b) => [
      ['Se chover, levo', !a || b],
      ['Não chove ou levo', !a || b],
      ['Se levo, chove', !b || a],
      ['Chove e levo', a && b],
    ],
  ],
  30.7: [
    ['A'],
    (a) => [
      ['Não A', !a],
      ['A ou não A', true],
    ],
  ],
  '34.0': [
    ['P', 'Q'],
    (p, q) => [
      ['P ou Q', p || q],
      ['Não P', !p],
      ['(P ou Q) e não P', (p || q) && !p],
    ],
  ],
  34.2: [['Estudei', 'Aprendi'], (a, b) => [['A regra vale?', !a || b]]],
  '35.0': [['P', 'Q'], (p, q) => [['Se P, então Q', !p || q]]],
  0.3: [['Chove', 'Rua molhada'], (a, b) => [['A regra vale?', !a || b]]],
  0.4: [['Chove', 'Rua molhada'], (a, b) => [['A regra vale?', !a || b]]],
  '2.0': [['x > 5', 'f(x) > 2'], (a, b) => [['A frase vale?', !a || b]]],
  '33.0': [['Estudei', 'Passei'], (a, b) => [['A regra vale?', !a || b]]],
  33.1: [['Estudei', 'Passei'], (a, b) => [['A regra vale?', !a || b]]],
  33.3: [['A', 'B'], (a, b) => [['Se A, então B', !a || b]]],
  33.5: [['A', 'B'], (a, b) => [['A ou B', a || b]]],
  33.9: [['Estudei', 'Passei'], (a, b) => [['A regra vale?', !a || b]]],
}
/** Um conjunto dentro do outro, ou os dois separados, com o nome de cada um. */
const conjuntos = (fora, dentro, junto = true) =>
  svg(
    junto
      ? circle(200, 95, 88, blue) +
          circle(200, 122, 50, pink) +
          txt(200, 42, fora) +
          txt(200, 127, dentro)
      : circle(105, 95, 76, blue) +
          circle(295, 95, 76, pink) +
          txt(105, 100, fora) +
          txt(295, 100, dentro),
  )
/** Duas frases de um argumento, uma por vez, em desenho. */
const duasFrases = (a, b) =>
  panel(
    S.frase ? b[0] : a[0],
    conjuntos(...(S.frase ? b : a).slice(1)),
    toggleRow('frase', ['1ª frase', '2ª frase'], S.frase ?? 0),
  )
/** O quadro de lógica fala do assunto do caso, e abre fora da resposta. */
function logicTool() {
  const caso = D.i + '.' + D.j,
    cabe = (t) => (t ? 'V' : 'F'),
    legenda = noteV('V · verdadeiro　 F · falso'),
    n = S.n,
    marcados = S.marks || [],
    turma = (titulo, sim, nao, linhas, quantos = 8) =>
      panel(
        titulo,
        vmGrid(
          4,
          range(quantos).map((k) =>
            btn(
              letters[k] + '<br>' + (marcados.includes(k) ? sim : nao),
              "mark('marks'," + k + ')',
              marcados.includes(k),
            ),
          ),
        ) + calc(...linhas(marcados.length, quantos)),
      )
  if (D.i === 88) {
    const { p, q } = S
    return panel(
      'Mude P e Q e compare',
      calc(
        ['P', cabe(p)],
        ['Q', cabe(q)],
        ['não (P e Q)', cabe(!(p && q))],
        ['não P ou não Q', cabe(!p || !q)],
      ) + legenda,
      row(
        btn('P = ' + cabe(p), 'edit({p:' + !p + '})', p),
        btn('Q = ' + cabe(q), 'edit({q:' + !q + '})', q),
      ),
    )
  }
  switch (caso) {
    case '31.0':
      return turma('Quem passou?', 'passou', 'não passou', (k, total) => [
        ['Passaram', k],
        ['Não passaram', total - k],
        ['Todos passaram?', simNao(k === total)],
      ])
    case '31.4':
      return turma(
        'Quais peixes andam?',
        'anda',
        'não anda',
        (k, total) => [
          ['Andam', k],
          ['Nenhum anda?', simNao(!k)],
          ['Algum não anda?', simNao(k < total)],
        ],
        4,
      )
    case '33.4':
      return panel(
        'Você conhece A, B e C',
        vmGrid(
          4,
          range(8).map((k) =>
            k < 3
              ? btn(letters[k] + '<br>torce', '', true, 'disabled')
              : btn(
                  letters[k] + '<br>' + (marcados.includes(k) ? 'torce' : 'não torce'),
                  "mark('marks'," + k + ')',
                  marcados.includes(k),
                ),
          ),
        ) + calc(['Torcem', 3 + marcados.length], ['Não torcem', 5 - marcados.length]),
      )
    case '31.1': {
      const pares = [2, 4, 6, 8, 10, 12, 14, 16]
      return panel(
        'Marque os pares que são primos',
        vmGrid(
          4,
          pares.map((x, k) =>
            btn(
              x + (marcados.includes(k) ? ' ✓' : ''),
              "mark('marks'," + k + ')',
              marcados.includes(k),
            ),
          ),
        ) + noteV('Um primo só se divide por 1 e por ele mesmo.'),
      )
    }
    case '31.2':
      return panel(
        S.frase ? 'Assim as duas frases também valem' : 'Assim as duas frases valem',
        svg(
          circle(200, 95, 90, blue) +
            circle(150, 105, 38, pink) +
            circle(S.frase ? 210 : 300, 105, 44, gold) +
            txt(200, 28, 'mamíferos') +
            txt(144, 110, 'gatos') +
            txt(S.frase ? 218 : 312, 110, 'voam'),
        ),
        toggleRow('frase', ['Um jeito', 'Outro jeito'], S.frase ?? 0),
      )
    case '34.1': {
      const x = S.x ?? 3,
        y = S.y ?? 1
      return panel(
        'Escolha x. Depois procure um y maior',
        calc(['x', neg(x)], ['y', neg(y)], ['y é maior que x?', simNao(y > x)]),
        row(num('x', 'x', x, -100, 100), num('y', 'y', y, -100, 100)),
      )
    }
    case '31.5':
      return duasFrases(
        ['Todo quadrado é losango', 'losangos', 'quadrados'],
        ['Todo losango é paralelogramo', 'paralelogramos', 'losangos'],
      )
    case '35.2':
      return duasFrases(['Todo A é B', 'B', 'A'], ['Nenhum B é C', 'B', 'C', false])
    case '33.2':
    case '32.9':
      return duasFrases(
        ['Toda ave voa', 'voam', 'aves'],
        ['O pinguim é uma ave', 'aves', 'pinguim'],
      )
    case '31.7': {
      const x = n ?? 3
      return panel(
        'Teste um número ímpar',
        big(x) +
          calc([
            'Divide-se por',
            range(x)
              .map((k) => k + 1)
              .filter((k) => x % k === 0)
              .join(', '),
          ]) +
          noteV('Um primo só se divide por 1 e por ele mesmo.'),
        step('n', 'Ímpar', x, 3, 25, 2),
      )
    }
    case '0.6': {
      const k = S.k ?? 0
      return panel(
        'Escolha uma figura',
        svg(
          k === 2
            ? circle(200, 95, 70, blue)
            : poly(k ? '80,45 320,45 320,145 80,145' : '135,30 265,30 265,160 135,160', blue),
        ) + calc(['É quadrado?', simNao(k === 0)], ['É retângulo?', simNao(k < 2)]),
        toggleRow('k', ['Figura 1', 'Figura 2', 'Figura 3'], k),
      )
    }
    case '0.7': {
      const x = n ?? 1
      return panel(
        'Frase de teste: n + 5 é menor que 12',
        big(x + ' + 5 = ' + (x + 5)) + calc(['A frase vale para este n?', simNao(x + 5 < 12)]),
        step('n', 'n', x, 1, 20),
      )
    }
    case '0.0':
    case '0.1':
    case '1.0': {
      const m = D.i ? 6 : 4,
        x = n ?? 2 * m
      return panel(
        'Teste um número',
        big(x) +
          calc(['Múltiplo de ' + m + '?', simNao(x % m === 0)], ['É par?', simNao(x % 2 === 0)]),
        step('n', 'Número', x, 1, 40),
      )
    }
    case '1.1': {
      const x = n ?? 3
      return panel(
        'Teste um número inteiro',
        big(neg(x) + ' × ' + (x < -1 ? '(' + neg(x + 1) + ')' : neg(x + 1)) + ' = ' + x * (x + 1)) +
          calc(
            ['n', neg(x)],
            ['n é', x % 2 ? 'ímpar' : 'par'],
            ['n + 1 é', x % 2 ? 'par' : 'ímpar'],
          ),
        step('n', 'n', x, -12, 12),
      )
    }
    case '2.2': {
      const x = n ?? 3
      return panel(
        'Mude a. O b muda junto',
        calc(['a', x], ['b', x], ['a − b', 0], ['a + b', 2 * x]),
        step('n', 'a', x, 1, 20),
      )
    }
    case '33.7': {
      const k = S.k ?? 0
      return panel(
        k ? 'Todo peixe voa. O salmão é peixe' : 'Todo cachorro late. Rex é um cachorro',
        big(k ? 'Logo, o salmão voa.' : 'Logo, Rex late.') +
          noteV('A forma do raciocínio mudou de um exemplo para o outro?'),
        toggleRow('k', ['Exemplo 1', 'Exemplo 2'], k),
      )
    }
  }
  const [partes, frases] = frasesDoCaso[caso],
    valores = partes.map((_, k) => S['pq'[k]] ?? true)
  return panel(
    partes[1] ? 'Mude as partes e veja as frases' : 'Mude A e veja as frases',
    calc(
      ...partes.map((nome, k) => [nome, cabe(valores[k])]),
      ...frases(...valores).map(([texto, vale]) => [texto, cabe(vale)]),
    ) + legenda,
    row(
      ...partes.map((nome, k) =>
        btn(
          nome + ' = ' + cabe(valores[k]),
          'edit({' + 'pq'[k] + ':' + !valores[k] + '})',
          valores[k],
        ),
      ),
    ),
  )
}
function arrangements(n) {
  const s = S,
    marks = s.saved || [],
    p = s.pos ?? 0,
    q = s.q ?? 0,
    k = n - p - q,
    line = [p, q, k].join(' · ')
  return panel(
    'Distribua as ' + n + ' peças nas caixas',
    calc(['A', p], ['B', q], ['C', k], ['Casos distintos', marks.length]) +
      noteV('Registrados · ' + (marks.slice(-3).join('　/　') || 'nenhum')),
    row(step('pos', 'A', p, 0, n - q), step('q', 'B', q, 0, n - p)) +
      row(
        btn(
          'Registrar caso',
          "edit({saved:[...(S.saved||[]),'" + line + "']})",
          false,
          marks.includes(line) ? 'disabled' : '',
        ),
        btn('Desfazer', 'edit({saved:S.saved.slice(0,-1)})', false, marks.length ? '' : 'disabled'),
      ),
  )
}
function testPaths(a, b) {
  const path = S.path || '',
    paths = S.paths || [],
    x = path.split('→').length - 1,
    y = path.length - x,
    k = 188 / (a + b),
    pts = [[200 - (a * k) / 2, 95 + (b * k) / 2]]
  for (const d of path) {
    const [u, v] = pts.at(-1)
    pts.push([u + (d === '→' ? k : 0), v - (d === '↑' ? k : 0)])
  }
  return panel(
    'Construa trajetos diferentes',
    svg(
      join(a + 1, (i) =>
        line(pts[0][0] + i * k, pts[0][1], pts[0][0] + i * k, pts[0][1] - b * k, '#9eb2d8', 2),
      ) +
        join(b + 1, (i) =>
          line(pts[0][0], pts[0][1] - i * k, pts[0][0] + a * k, pts[0][1] - i * k, '#9eb2d8', 2),
        ) +
        join(path.length, (i) => line(...pts[i], ...pts[i + 1], blue, 6)) +
        point(...pts.at(-1), 7, pink),
    ) + noteV('Caminhos guardados · ' + paths.length + '　' + path),
    row(
      btn('→', "edit({path:(S.path||'')+'→'})", false, x === a ? 'disabled' : ''),
      btn('↑', "edit({path:(S.path||'')+'↑'})", false, y === b ? 'disabled' : ''),
      btn('Desfazer', 'edit({path:S.path.slice(0,-1)})', false, !path ? 'disabled' : ''),
      btn(
        'Guardar',
        "edit({paths:[...(S.paths||[]),S.path],path:''})",
        false,
        path.length < a + b || paths.includes(path) ? 'disabled' : '',
      ),
    ),
  )
}
function task() {
  let { t, i, j, q } = D,
    s = S,
    ns = numbers(),
    [a, b, c, d] = ns,
    v = s.v ?? 1,
    k = s.k ?? 0,
    m = s.marks || [],
    u = s.used || []
  const tryX = (title, expr, txt = prompts[game], lo = 0, hi = 100, start = 1, inc = 1) =>
    tester(title, 'Teste', start, lo, hi, expr, txt, inc)
  switch (t) {
    case 'decimal': {
      const digits = [a, c, b],
        z = u.map((v) => digits[v]).join('')
      return panel(
        'Monte o maior número',
        '<div class="placesVm">' +
          ['Centenas', 'Dezenas', 'Unidades']
            .map(
              (t, i) =>
                '<div class="' +
                (z[i] ? 'placed' : '') +
                '">' +
                t +
                '<strong>' +
                (z[i] || '·') +
                '</strong></div>',
            )
            .join('') +
          '</div>' +
          noteV(
            !z
              ? 'Escolha o algarismo das centenas.'
              : z
                  .split('')
                  .map((v, i) => v + ' × ' + [100, 10, 1][i])
                  .join(' + '),
          ) +
          (z.length === 3 ? send(z) : ''),
        '<div class="flex digitPadVm">' +
          digits
            .map((x, j) =>
              btn(
                x,
                'edit({used:[...(S.used||[]),' + j + ']})',
                u.includes(j),
                u.includes(j) || (!x && !u.length) ? 'disabled' : '',
              ),
            )
            .join('') +
          btn('Desfazer', 'edit({used:S.used.slice(0,-1)})', false, !u.length ? 'disabled' : '') +
          '</div>',
      )
    }
    case 'trocas-posicionais': {
      const x = s.x ?? 2000
      return panel(
        'Confira pela soma',
        big(a + ' − ' + b + ' = ?') +
          calc(['Minha diferença', x], ['Soma de volta', b + x]) +
          noteV('Compare a soma com ' + a + '.') +
          send(x),
        row(
          num('x', 'Diferença', x, 0, 9999),
          ...[-100, -10, -1, 1, 10, 100].map((v) =>
            btn(v > 0 ? '+' + v : v, 'edit({x:' + Math.max(0, x + v) + '})'),
          ),
        ),
      )
    }
    case 'multiplicar-decompor': {
      const vals = [
        [20, 10],
        [a - 20, 10],
        [20, b - 10],
        [a - 20, b - 10],
      ]
      return panel(
        'Recomponha a área',
        vmGrid(
          2,
          vals.map(([x, y], i) =>
            btn(
              x + ' × ' + y + (m.includes(i) ? ' = ' + x * y : ''),
              "mark('marks'," + i + ')',
              m.includes(i),
            ),
          ),
        ) +
          noteV('Toque nas regiões para incluir cada produto.') +
          big('Subtotal · ' + sum(m.map((j) => vals[j][0] * vals[j][1]))),
      )
    }
    case 'divisao-euclidiana':
      return tryX(
        'Aproxime sem ultrapassar',
        (x) => a + ' − ' + b + ' × ' + x + ' = ' + (a - b * x),
        'Ajuste o quociente até sobrar menos de ' + b + '.',
        0,
        250,
        150,
      )
    case 'divisibilidade':
      return tryX(
        'Construa números de resto 2',
        (x) => 'n = 5 × ' + x + ' + 2 = ' + (5 * x + 2),
        'Triplique o número escolhido e acrescente uma unidade.',
      )
    case 'ciclo':
      return panel(
        'Localize o término de cada ciclo',
        vmGrid(
          3,
          range(9).map((j) =>
            btn(
              k * 3 + j + 1 + ' · ' + ['★', '●', '■'][j % 3],
              'edit({pick:' + j + '})',
              s.pick === j,
            ),
          ),
        ) + noteV('Ciclos anteriores · ' + k),
        step('k', 'Ciclos', k, 0, 17) +
          row(btn('Avançar 10 ciclos', 'edit({k:Math.min(17,(S.k||0)+10)})')),
      )
    case 'mdc':
      return panel(
        'Toques de cada sinal em segundos',
        vmGrid(
          4,
          range(8).map((i) =>
            btn(a * (i + 1), 'edit({x:' + a * (i + 1) + '})', s.x === a * (i + 1)),
          ),
        ) +
          vmGrid(
            4,
            range(8).map((i) =>
              btn(b * (i + 1), 'edit({x:' + b * (i + 1) + '})', s.x === b * (i + 1)),
            ),
          ) +
          noteV('Selecione um tempo e procure coincidências nas duas listas.') +
          (s.x ? send(s.x) : ''),
      )
    case 'invariante':
      return panel(
        'Teste as jogadas',
        big((s.v ?? 5) + ' peças') + noteV('Restos por 2 · início 1 · agora ' + (v % 2)),
        row(
          btn('Retirar 2', 'edit({v:(S.v??5)-2})', false, s.v < 2 ? 'disabled' : ''),
          btn('Adicionar 2', 'edit({v:(S.v??5)+2})'),
        ),
      )
    case 'quadrados-magicos':
      return panel(
        'Compare linhas e colunas',
        vmGrid(
          3,
          [8, 1, 6, 3, 5, 7, 4, 9, 2].map((x, i) =>
            btn(x, "mark('marks'," + i + ')', m.includes(i)),
          ),
        ) + noteV('Soma dos marcados · ' + sum(m.map((j) => [8, 1, 6, 3, 5, 7, 4, 9, 2][j]))),
        btn('Limpar marcas', 'edit({marks:[]})'),
      )
    case 'fracoes':
      return panel(
        'Separe a quantidade em sextos',
        strip(6) +
          noteV('Cada parte vale ' + a / 6 + ' peças.') +
          calc(
            ['Retiradas', ((s.pa || []).length * a) / 6],
            ['Restantes', a - ((s.pa || []).length * a) / 6],
          ),
        btn('Retirar metade', 'edit({pa:[0,1,2]})'),
      )
    case 'operacoes':
      return panel(
        'Simule a capacidade',
        flex(join(v, () => chip(b))) + noteV(v * b + ' vagas para ' + a + ' peças'),
        step('v', 'Caixas', v, 1, 12),
      )
    case 'medidas-unidades':
      return tryX(
        'Teste uma carga em gramas',
        (x) => b + ' + ' + x + ' = ' + (b + x) + ' g',
        'Limite da caixa · ' + a * 1000 + ' g',
        0,
        2000,
        100,
      )
    case 'calendario': {
      const x = 585 + (s.min ?? 0)
      return panel(
        'Avance no relógio',
        big(Math.floor(x / 60) + 'h' + String(x % 60).padStart(2, '0')) +
          noteV(x - 585 + ' minutos desde 9h45'),
        row(
          ...[-15, -5, 5, 15, 30].map((j) =>
            btn((j > 0 ? '+' : '') + j + ' min', 'edit({min:' + Math.max(0, x - 585 + j) + '})'),
          ),
        ),
      )
    }
    case 'proporcao':
      return tryX(
        'Do mapa para a realidade',
        (x) => x + ' cm → ' + x * b + ' cm',
        'Compare a medida em centímetros com o mesmo valor em metros.',
        1,
        10,
      )
    case 'recorrencia':
      return panel('Some os dois termos anteriores', sequenceArt(1, ns[3], 5, 'rec'))
    case 'inducao':
      return tryX(
        'Do caso k ao próximo quadrado',
        (x) => x + '² + ' + (2 * x + 1) + ' = ' + sq(x + 1),
        'Que expressão representa o próximo número ímpar em qualquer etapa?',
        1,
        20,
      )
    case 'radicais':
    case 'potencias':
      return panel(
        'Compare quadrados consecutivos',
        calc([v + '²', sq(v)], [v + 1 + '²', sq(v + 1)]) +
          noteV('Número investigado · ' + a) +
          send(v),
        step('v', 'Lado', v, 1, 14),
      )
    case 'sistemas':
      return tryX(
        'Escolha o preço do inteiro',
        (x) => 'Inteiro ' + x + ' · reduzido ' + (b - x) + '<br>Pacote maior · ' + (b + x),
        'Compare o valor encontrado com o custo dos três ingressos.',
        0,
        b,
      )
    case 'equacao':
      return tryX(
        'Um total e duas partes',
        (x) =>
          fmt(x) +
          ' + ' +
          (a < x ? '(' + fmt(a - x) + ')' : fmt(a - x)) +
          ' = ' +
          fmt(a) +
          '<br>Diferença · ' +
          fmt(Math.abs(2 * x - a)),
        'Ajuste uma parte e observe a diferença.',
        a < b ? -10 : 0,
        a < b ? 15 : a,
        1,
        Number.isInteger(a) ? 1 : 0.5,
      )
    case 'igualdade':
    case 'algoritmos':
      return tryX(
        'Teste a entrada',
        (x) => x + ' → ' + 2 * x + ' → ' + (2 * x + a),
        'Dobre a entrada e acrescente ' + a + '. Compare com ' + b + '.',
      )
    case 'funcional':
      return tryX(
        'Teste somas de parcelas iguais',
        (x) => x + ' × f(1) = ' + x + ' × ' + b + ' = ' + x * b,
        'Compare os inteiros positivos com os múltiplos de f(1).',
        1,
        12,
      )
    case 'funcao':
      return panel(
        'Desloque x até o encontro',
        graph(
          (x) => a * x + b,
          (x) => x + c,
          v,
          24,
        ) +
          calc(['f(' + v + ')', a * v + b], ['g(' + v + ')', v + c]) +
          send(v),
        step('v', 'x', v, -3, 12),
      )
    case 'polinomio':
      return tryX(
        'Substitua a entrada em P',
        (x) => '(' + x + ')³ + ' + a + ' × ' + x + ' + ' + b + ' = ' + (x ** 3 + a * x + b),
        'Que entrada anula o divisor?',
        -8,
        8,
        0,
      )
    case 'logica':
      return panel(
        'Procure um cartão que teste a recíproca',
        vmGrid(
          2,
          ['△ listrado', '△ liso', '□ listrado', '□ liso'].map((t, j) =>
            btn(t, 'edit({test:' + j + '})', s.test === j),
          ),
        ) +
          noteV(
            s.test == null
              ? 'Selecione um cartão.'
              : s.test === 1
                ? 'Esse cartão viola a regra.'
                : 'Esse cartão é compatível com a regra.',
          ),
      )
    case 'fila':
      return panel(
        'Conte as posições entre A e B',
        vmGrid(
          5,
          range(a).map((j) =>
            btn(
              j === b - 1 ? 'A' : j === a - c ? 'B' : j + 1,
              "mark('marks'," + j + ')',
              m.includes(j),
              j === b - 1 || j === a - c ? 'disabled' : '',
            ),
          ),
        ) +
          noteV('Marcadas · ' + m.length) +
          send(m.length),
      )
    case 'gavetas': {
      const n = ns.at(-1),
        bins = s.bins || Array(n).fill(0)
      return panel(
        'Distribua peças sem formar um grupo de quatro',
        vmGrid(
          3,
          bins.map((v, j) => btn(letters[j] + ' · ' + v, 'addBox(' + n + ',' + j + ')', v >= 4)),
        ) + noteV('Peças usadas · ' + sum(bins)),
        row(
          btn('Três em cada', 'edit({bins:Array(' + n + ').fill(3)})'),
          btn('Zerar', 'edit({bins:null})'),
        ),
      )
    }
    case 'contagem':
      return panel(
        'Marque cada par permitido',
        vmGrid(
          a,
          range(a * b).map((j) =>
            btn(
              j ? letters[Math.floor(j / b)] + ((j % b) + 1) : '×',
              "mark('marks'," + j + ')',
              m.includes(j),
              !j ? 'disabled' : '',
            ),
          ),
        ) +
          noteV('Marcados · ' + m.length) +
          send(m.length),
      )
    case 'caminhos':
      return testPaths(a, b)
    case 'combinatoria':
    case 'repeticao-combinatoria':
      return arrangements(a)
    case 'conjuntos':
      return panel(
        'Separe os grupos sem repetir pessoas',
        svg(
          circle(150, 94, 76, blue) +
            circle(250, 94, 76, pink) +
            txt(112, 100, a - k) +
            txt(200, 100, k) +
            txt(288, 100, b - k),
        ) + noteV('Só A · ambos · só B'),
        step('k', 'Em ambos', k, 0, Math.min(a, b)),
      )
    case 'dados':
      return panel(
        'Marque o valor central',
        cols([a, b, c], ['A', 'B', 'C'], s.sel ?? -1) +
          noteV('Compare quantos valores ficam de cada lado.'),
        row(...[a, b, c].map((x, j) => btn(x, 'edit({sel:' + j + '})', s.sel === j))) +
          (s.sel != null ? send(ns[s.sel]) : ''),
      )
    case 'probabilidade':
      return panel(
        'Retire uma peça sem devolver',
        flex(dots(a - (k === 1), 0, 'A') + dots(b - (k === 2), 1, 'B')) +
          calc(['Antes', a + ' A · ' + b + ' B'], ['Restantes', a + b - Number(!!k)]),
        tab(['Início', 'Saiu A', 'Saiu B'], 'k'),
      )
    case 'condicional':
      return panel(
        'Marque os pares com pelo menos uma cara',
        vmGrid(
          2,
          ['Cara · cara', 'Cara · coroa', 'Coroa · cara', 'Coroa · coroa'].map((x, i) =>
            btn(x, "mark('marks'," + i + ')', m.includes(i)),
          ),
        ) +
          big(m.length + ' / 4') +
          send(m.length + '/4'),
      )
    case 'coordenadas':
      ;[c, d] = q.match(/\d+/g).map(Number).slice(-2)
      return panel(
        'Dois deslocamentos e uma diagonal',
        planePlot(0, 0, c, d) +
          calc(['Horizontal', c], ['Vertical', d]) +
          (k ? big(c + '² + ' + d + '² = ' + (c * c + d * d)) : ''),
        tab(['Projeções', 'Quadrados'], 'k'),
      )
    case 'semelhanca':
      return panel(
        'Cubra o triângulo grande',
        similarArt(s.v ?? a) +
          noteV('Cada triângulo pequeno tem área ' + b + '. Quantos cobrem o grande?'),
        step('v', 'Fator linear', s.v ?? a, 1, 4),
      )
    case 'pitagoras':
      return tryX(
        'Compare com a diagonal',
        (x) => a + '² + ' + x + '² = ' + (a * a + x * x),
        'O quadrado da diagonal vale ' + b * b + '.',
        1,
        100,
        10,
      )
    case 'area':
      return panel(
        'Recorte de um canto',
        squares(a, b, c, d, k) + noteV('Painel ' + a + ' × ' + b + ' · recorte ' + c + ' × ' + d),
        tab(['Painel inteiro', 'Destacar recorte'], 'k'),
      )
    case 'extremos': {
      const n = [1, 2, 3, 4, 6, 12][k]
      return panel(
        'Mude a largura e preserve a área',
        svg(
          join(12, (j) =>
            box(
              200 + ((j % n) - n / 2) * Math.min(26, n * 14),
              95 + (Math.floor(j / n) - 6 / n) * Math.min(26, n * 14),
              Math.min(26, n * 14) - 2,
              Math.min(26, n * 14) - 2,
              blue,
            ),
          ),
        ) + noteV('Retângulo ' + n + ' × ' + 12 / n),
        tab(['1', '2', '3', '4', '6', '12'], 'k'),
      )
    }
    case 'angulos':
      return panel(
        'Triangulação a partir de um vértice',
        polygonArt(s.n ?? a),
        step('n', 'Lados', s.n ?? a, 3, 12),
      )
    case 'circulo':
      return panel(
        'Fração de uma volta',
        sector(a, 90 * (k + 1)),
        tab(['90°', '180°', '270°'], 'k'),
      )
    case 'trigonometria':
      return panel(
        'Altura por projeção',
        tri(a, b * Math.cos(rad(c)), b * Math.sin(rad(c)), {
          corners: ['C', 'B', 'A'],
          sides: ['a = ' + a, 'b = ' + b, ''],
          angles: [c + '°'],
        }) +
          noteV(
            'Lados ' +
              a +
              ' e ' +
              b +
              ' · ' +
              c +
              '°' +
              (k ? ' · altura ' + dec(b * Math.sin(rad(c))) : ''),
          ),
        tab(['Triângulo', 'Exibir altura'], 'k'),
      )
    case 'cubos': {
      const h = s.h ?? c
      return panel(
        'Conte uma camada por vez',
        blocks(
          3,
          1,
          h,
          range(3 * h).map((i) => (Math.floor(i / 3) < ns[i % 3] ? 1 + (i % 3) : 0)),
        ) + noteV('Alturas · ' + [a, b, c].join(', ')),
        step('h', 'Até a camada', h, 1, c),
      )
    }
    case 'espacial':
      return panel(
        'Compare com o prisma de mesma base',
        solidArt(k ? 'bloco' : 'piramide', 4, 4, b, 0) +
          noteV('Base ' + a + ' · altura ' + b + ' · esquema sem escala'),
        tab(['Pirâmide', 'Prisma'], 'k'),
      )
    case 'analitica3d':
      return panel(
        'Percorra a reta',
        big('(' + v + ', ' + v * 2 + ', ' + v * 3 + ')') +
          calc(['x + y + z', 6 * v], ['Plano', ns.at(-1)]) +
          send(v),
        step('v', 't', v, 0, 10),
      )
  }
  return custom(i, j) ?? practice(i, j)
}
function addBox(n, j) {
  const bins = S.bins || Array(n).fill(0)
  bins[j]++
  edit({ bins })
}
function practice(i, j) {
  let s = S,
    q = D.q,
    v = s.v ?? 1,
    k = s.k ?? 0,
    x = s.x ?? 1,
    y = s.y ?? 2,
    ns = numbers(),
    [a, b, c, d] = ns
  const demo = (t, h, controls) => panel(t, h, controls),
    XY = row(num('x', 'x', x, -99, 99), num('y', 'y', y, -99, 99))
  if (i === 32 && j < 8) {
    if (j === 5)
      return tester(
        'Idades em cinco anos',
        'Filho hoje',
        8,
        0,
        25,
        (x) => 'Filho ' + (x + 5) + ' · pai ' + (55 - x),
        'Compare a idade do pai com o triplo da idade do filho.',
      )
    const names = [
        ['Helena', 'Júlio', 'Dedé'],
        ['Júlio', 'Dedé', 'Helena', 'Debinha'],
        ['Dedé', 'Júlio', 'Helena', 'Debinha'],
        ['1', '2', '3', '4', '5'],
        ['Bolas', 'Cubos', 'Mista'],
        [],
        ['Vermelho', 'Azul', 'Verde', 'Amarelo'],
        ['A', 'B', 'C'],
      ][j],
      a = s.list || names
    return panel(
      j === 0
        ? 'Ordem dos donos · gato, cão, peixe'
        : j === 3
          ? 'Do mais leve ao mais pesado'
          : 'Teste uma ordem',
      vmGrid(
        a.length,
        a.map((name, u) => btn(name, 'reorder(' + u + ')', s.pos === u)),
      ) +
        noteV('Escolha dois elementos para trocar de lugar.') +
        noteV(a.join(' → ')),
    )
  }
  if (i < 3 || (i >= 30 && i <= 35)) {
    return logicTool()
  }
  if (i <= 8) {
    // O quadro abre em outro exemplo: quem joga põe os números do enunciado.
    const n = s.n ?? 3,
      r = s.r ?? 2,
      mode = s.mode ?? 1
    const fac = (n) => (n ? fac(n - 1) * n : 1),
      factors = range(r).map((k) => (mode ? n - k : n)),
      den = mode === 2 ? fac(r) : 1
    return demo(
      'Compare formas de contar',
      big(factors.join(' × ') + (mode === 2 ? ' ÷ ' + den : '')) +
        noteV(
          'Casos · ' + Math.round(factors.reduce((a, b) => a * b, 1) / den).toLocaleString('pt-BR'),
        ) +
        toggleRow('mode', ['Repetir', 'Ordenar', 'Escolher'], mode),
      row(num('n', 'Opções', n, r, 30), num('r', 'Vagas', r, 1, Math.min(n, 9))),
    )
  }
  if (i <= 12) {
    if ((i === 10 && j !== 9) || (j === 1 && i > 10)) {
      const [m, b, n, d] =
        i === 11
          ? [4, -9, 1, 6]
          : i === 12
            ? [-1, 11, 2, -7]
            : [
                [1, 1, 3, -5],
                [2, 1, 2, 1],
                [20, 0, 10, 30],
                [-1, 5, 1, -1],
                [1, 2, 3, -1],
                [-1, 6, 0, 0],
                [1, 2, -1, 6],
                [2, 3, 2, 7],
              ][j]
      return twoLines(m, b, n, d)
    }
    const pts =
      q
        .replaceAll('−', '-')
        .match(/\(-?\d+,\s*-?\d+\)/g)
        ?.map((v) => v.match(/-?\d+/g).map(Number)) || []
    const [A, B] = [pts[0] || [0, 0], pts[1] || [4, 3]],
      X = s.x ?? B[0],
      Y = s.y ?? B[1]
    return demo(
      'Plano de teste · A (' + A.join(', ') + ')',
      planePlot(...A, X, Y) + calc(['Δx', X - A[0]], ['Δy', Y - A[1]]),
      row(num('x', 'Bₓ', X, -50, 50), num('y', 'Bᵧ', Y, -50, 50)),
    )
  }
  if (i === 13) {
    const eq = [
      [
        ['2x + 3y', 2 * x + 3 * y],
        ['x − y', x - y],
      ],
      [
        ['x + y', x + y],
        ['xy', x * y],
      ],
      [
        ['x + 1', x + 1],
        ['x² + y²', x * x + y * y],
      ],
      [
        ['x + 2y', x + 2 * y],
        ['2x + 4y', 2 * x + 4 * y],
      ],
      null,
      [
        ['x + y', x + y],
        ['2x + 2y', 2 * x + 2 * y],
      ],
      [
        ['x² − y²', x * x - y * y],
        ['x − y', x - y],
      ],
    ][j]
    return demo('Substitua o par nas expressões', calc(...eq), XY)
  }
  if (i === 14 || (i === 15 && j === 2)) {
    const n = s.n ?? (i === 15 ? 2 : [3, 2, 4, 10, 2, 3, 2, 2][j] || 2)
    return demo(
      'Da potência ao logaritmo',
      big(n + '<sup>' + v + '</sup> = ' + dec(n ** v)) +
        noteV('log na base ' + n + ' de ' + dec(n ** v) + ' ≈ ' + v),
      row(num('n', 'Base', n, 2, 10), num('v', 'Expoente', v, -3, 9, 0.5)),
    )
  }
  if (i === 15 || (i === 23 && j !== 9)) {
    const [a, b, c] =
      i === 15
        ? [1, -10, s.c ?? 1]
        : j === 3
          ? [-2, 8, 0]
          : j === 4
            ? [1, -10, 16]
            : j === 5
              ? [1, 4, s.c ?? 1]
              : j === 6
                ? [-1, 10, 0]
                : [1, -6, 5]
    const f = (t) => a * t * t + b * t + c
    return demo(
      'Investigue a simetria',
      graph(f, null, x, j === 6 ? 28 : 12) +
        noteV('f(t) = ' + a + 't²' + sig(b) + 't' + sig(c)) +
        calc(['f(' + x + ')', f(x)], ['f(' + (x + 1) + ')', f(x + 1)]),
      row(num('x', 'Entrada', x, -10, 10), i === 15 || j === 5 ? num('c', 'k', c, -6, 30) : ''),
    )
  }
  if (i === 16 || i === 17) {
    const t =
        s.shape ??
        (/esfera/.test(q)
          ? 'esfera'
          : /cilindro/.test(q)
            ? 'cilindro'
            : /cone/.test(q)
              ? 'cone'
              : /pirâmide/.test(q)
                ? 'piramide'
                : 'bloco'),
      w = s.w ?? 3,
      h = s.h ?? (i === 17 && j === 9 ? 3 : 4)
    return demo(
      'Modelo de teste · ' + solidNames[t],
      solidArt(t, w, w, h, w) + toggleShape(t),
      row(
        num('w', ['bloco', 'piramide'].includes(t) ? 'Base quadrada · lado' : 'Raio', w, 1, 6),
        t === 'esfera' ? '' : num('h', 'Altura', h, 1, 8),
      ),
    )
  }
  if (i <= 20) {
    const z = s.n ?? Math.min(9999, Math.max(2, a || 12))
    return demo(
      'Investigue um inteiro',
      big(z + ' = ' + factorize(z)) + calc(['Quociente', Math.floor(z / y)], ['Resto', z % y]),
      row(num('n', 'Inteiro', z, 2, 9999), num('y', 'Divisor', y, 1, 999)),
    )
  }
  if ((i === 21 && [3, 7].includes(j)) || i === 23 || (i === 24 && j === 0)) {
    if (i === 24)
      return tester(
        'Teste o radicando',
        'Entrada',
        3,
        -10,
        15,
        (t) => t + ' − 7 = ' + (t - 7),
        'A raiz quadrada real exige um radicando não negativo.',
      )
    return demo(
      'Mude as saídas de uma relação',
      vmGrid(
        3,
        [1, 2, 3].map((t, u) =>
          btn(t + ' → ' + (s.out?.[u] ?? [4, 4, 5][u]), 'outputAt(' + u + ')'),
        ),
      ) + noteV('Toque nas setas. Dois números podem chegar à mesma saída?'),
      btn(s.extra ? 'Remover 1 → 9' : 'Incluir 1 → 9', 'edit({extra:!S.extra})', s.extra),
    )
  }
  if (i === 21 || i === 24) {
    const f =
        i === 24
          ? (t) => (t - 3) ** 2 + 1
          : [
              (t) => 3 * t - 5,
              (t) => t * t - 2 * t,
              (t) => 2 * t + 1,
              null,
              (t) => 1 / (t - 3),
              (t) => t * t + 1,
              (t) => (t + 2) ** 2,
            ][j],
      // O valor pedido no enunciado aparece depois do acerto.
      pedido = !win && i === 21 && j === 6 && x === 1
    return demo(
      'Observe a saída em cada entrada',
      graph(f, null, x, 16) +
        big(neg(x) + ' → ' + (pedido ? '?' : Number.isFinite(f(x)) ? neg(f(x)) : 'não existe')),
      step('x', 'Entrada', x, -12, 12),
    )
  }
  if (i === 22) {
    const args = [
      [1, 3, 0, 11],
      [1, 0, 0, 1],
      [3, 5, 0, 35],
      [-1, 2, 0, 0],
      [2, -6, 0, 0],
      [3, 1, 3, -4],
      [-8, 200, 0, 40],
      [1, 2, -1, 6],
    ][j]
    return twoLines(...args)
  }
  if (i === 25 && j === 5) {
    const n = s.tri ?? 0,
      A = [80, 164],
      B = [320, 164],
      C = [270, 24],
      E = [110, 24],
      t = 0.6,
      Q = [A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t],
      face = (p, q, on, c) => (on ? poly([p, q, Q].map((v) => v.join(',')).join(' '), c) : '')
    return demo(
      'Trapézio de bases 4 e 6',
      svg(
        poly([A, B, C, E].map((v) => v.join(',')).join(' '), blue) +
          face(A, B, n !== 1, gold) +
          face(E, C, n !== 0, pink) +
          line(...A, ...C, teal) +
          line(...E, ...B, teal) +
          point(...Q, 5, blue) +
          txt(Q[0] + 20, Q[1] + 5, 'P') +
          txt(200, 184, '6') +
          txt(190, 17, '4'),
      ) + noteV('Bases paralelas. Compare os ângulos dos dois triângulos.'),
      toggleRow('tri', ['Base 6', 'Base 4', 'Os dois'], n),
    )
  }
  if (i === 25) {
    const n = s.n ?? 1
    return demo(
      'Amplie sem deformar',
      svg(
        poly('40,125 108,125 40,74', blue) +
          poly('157,160 ' + (157 + 50 * n) + ',160 157,' + (160 - 37.5 * n), teal),
      ) + calc(['Lados ×', n], ['Área ×', n * n]),
      step('n', 'Razão', n, 1, 4),
    )
  }
  if (i === 26) {
    const h = s.h ?? 5,
      w = s.w ?? 6,
      u = s.u ?? 2
    return demo(
      'Desloque o vértice sobre uma paralela',
      tri(w, u, h) + noteV('Altura perpendicular · ' + h),
      row(
        num('w', 'Base', w, 1, 18),
        num('h', 'Altura', h, 1, 18),
        num('u', 'Projeção', u, -10, 18),
      ),
    )
  }
  if (i === 27) {
    if (j === 9)
      return demo(
        'Lados iguais e ângulos diferentes',
        svg(
          poly(
            85 +
              20 * k +
              ',28 ' +
              (225 + 20 * k) +
              ',28 225,' +
              (28 + Math.sqrt(19600 - 400 * k * k)) +
              ' 85,' +
              (28 + Math.sqrt(19600 - 400 * k * k)),
            teal,
          ),
        ) + noteV('Os quatro lados preservam o comprimento.'),
        step('k', 'Deslocamento', k, 0, 6),
      )
    return demo(
      'Altere o ângulo central',
      sector(s.r ?? (j === 4 ? 6 : 4), s.angle ?? (j === 4 ? 60 : 90)),
      row(
        num('r', 'Raio', s.r ?? (j === 4 ? 6 : 4), 1, 12),
        num('angle', 'Ângulo', s.angle ?? (j === 4 ? 60 : 90), 5, 355),
      ),
    )
  }
  if (i === 28 || i === 29) {
    if (j === 2 && s.v == null) v = 3
    const f =
      [
        (t) => t * t,
        (t) => 1 + (t * (t + 1)) / 2,
        (t) => (t * (t - 3)) / 2,
        (t) => (t * (t + 1)) / 2,
        (t) => (t * (t - 1)) / 2,
        (t) => 2 ** (t - 1),
        (t) => 2 ** t - 1,
      ][j] || ((t) => t * t)
    if (i === 29 && j === 0)
      return panel(
        'Marque os índices alcançados',
        vmGrid(
          5,
          range(15).map((z) => btn(z + 1, "mark('marks'," + z + ')', s.marks?.includes(z))),
        ) + noteV('Comece em 2. Cada passo avança duas posições.'),
      )
    if (i === 28 && j === 5) return circleRegions()
    return demo(
      'Teste casos antes de generalizar',
      cols(
        range(6).map((t) => f(v + t)),
        range(6).map((t) => v + t),
      ) + noteV('Primeiro índice · ' + v),
      step('v', 'Início', v, j === 2 ? 3 : 1, 12),
    )
  }
  if (i <= 39) {
    if (i === 37 || (i === 38 && j === 2) || (i === 39 && j === 2)) {
      const u = s.x ?? (j === 0 ? 5 : 8),
        v = s.y ?? 3
      return demo(
        'Duas formas de calcular',
        calc(
          ['x + y', u + v],
          ['x − y', u - v],
          ['x² − y²', u * u - v * v],
          ['(x + y)(x − y)', (u + v) * (u - v)],
        ),
        row(num('x', 'x', u, -2000, 2000), num('y', 'y', v, -2000, 2000)),
      )
    }
    return demo(
      'Compare um par de raízes',
      graph((t) => (t - x) * (t - y), null, x) +
        noteV('P(t) = (t − ' + x + ')(t − ' + y + ')') +
        calc(['Soma', x + y], ['Produto', x * y]),
      XY,
    )
  }
  if (i <= 43) {
    if (/dado|moeda/.test(q)) {
      const n = /moeda/.test(q) ? 2 : 6
      return demo(
        'Marque os resultados favoráveis',
        vmGrid(
          n,
          range(n * n).map((j) =>
            btn(
              n === 2 ? ['CC', 'CK', 'KC', 'KK'][j] : Math.floor(j / n) + 1 + '·' + ((j % n) + 1),
              "mark('marks'," + j + ')',
              s.marks?.includes(j),
            ),
          ),
        ) +
          noteV(
            (n === 2 ? 'Dois lançamentos · C cara, K coroa · ' : '') +
              (s.marks?.length || 0) +
              ' de ' +
              n * n,
          ),
        btn('Limpar', 'edit({marks:[]})'),
      )
    }
    if (i === 43 && j === 0)
      return panel(
        '12 pessoas com bicicleta',
        svg(
          join(12, (z) => {
            const X = 65 + (z % 6) * 54,
              Y = z < 6 ? 34 : 122,
              both = z < 5
            return (
              circle(X, Y, 13, both ? pink : blue) +
              poly(
                [X - 18, Y + 50, X - 13, Y + 18, X + 13, Y + 18, X + 18, Y + 50].join(' '),
                both ? pink : blue,
              ) +
              (both ? txt(X, Y + 41, 'P') : '')
            )
          }),
        ) + noteV('P · também tem patins'),
      )
    if (i === 41 && j === 2) {
      const pairs = range(5).flatMap((u) => range(4 - u).map((w) => [u + 1, u + w + 2]))
      return panel(
        'Marque os pares de lugares vizinhos',
        flex(join(5, (u) => chip(u + 1))) +
          noteV('Helena e Júlio ocupam dois destes cinco lugares.') +
          vmGrid(
            5,
            pairs.map((p, u) =>
              btn(p.join(' e '), "mark('marks'," + u + ')', s.marks?.includes(u)),
            ),
          ) +
          noteV('Marcados · ' + (s.marks?.length || 0) + ' de 10 pares'),
        btn('Limpar', 'edit({marks:[]})'),
      )
    }
    if (i === 41 && j === 6) {
      const n = s.picks ?? 1,
        ways = [60, 1770, 34220, 487635, 5461512],
        above = range(n).map((z) => 60 - z)
      return panel(
        'Quantos cartões diferentes?',
        big(n + (n > 1 ? ' números' : ' número')) +
          noteV(
            n === 1
              ? 'Um cartão para cada número.'
              : n < 6 || win
                ? above.join(' × ') +
                  ' ÷ ' +
                  range(n).reduce((t, z) => t * (z + 1), 1) +
                  ' (ordens dos ' +
                  n +
                  ')'
                : 'Trocar a ordem dos 6 números muda o cartão?',
          ) +
          big(n < 6 || win ? (ways[n - 1] ?? 50063860).toLocaleString('pt-BR') : '?'),
        step('picks', 'Números no cartão', n, 1, 6),
      )
    }
    const good = s.g ?? Math.max(1, Math.min(30, a || 3)),
      total = s.n ?? Math.max(10, good + b || 10, good)
    return demo(
      'Compare casos equiprováveis',
      bar(good, total, 'Casos') +
        big(good + ' de ' + total + ' ≈ ' + dec((100 * good) / total) + '%'),
      row(num('g', 'Favoráveis', good, 0, total), num('n', 'Possíveis', total, good || 1, 1000000)),
    )
  }
  if (i === 44 || i === 45) {
    const p = i === 45 && j !== 9,
      first = s.first ?? (j === 0 && p ? 3 : 1),
      r = s.r ?? (p ? 2 : 1),
      n = s.n ?? 8
    return demo(
      p ? 'Multiplicação constante' : 'Acréscimo constante',
      sequenceArt(first, p ? first * r : first + r, n, p ? 'pg' : 'pa', r),
      row(
        num('first', 'Início', first, 1, 100),
        num('r', 'Razão', r, p ? 0.5 : 1, 8, p ? 0.5 : 1),
        num('n', 'Termos', n, 3, 20),
      ),
    )
  }
  let A = s.a ?? (j === 0 ? a : 5),
    B = s.b ?? (j === 0 ? b : 7),
    u = s.angle ?? (j === 0 ? c : 60)
  if (i === 48) {
    A = s.a ?? (j === 1 ? 4 : 6)
    B = s.b ?? (j === 1 ? 4 : 10)
    u = s.angle ?? 90
  }
  return demo(
    'Compare lados e ângulo incluído',
    tri(A, B * Math.cos(rad(u)), B * Math.sin(rad(u)), {
      corners: ['A', 'B', 'C'],
      sides: ['c = ' + A, 'b = ' + B, 'a'],
      height: j !== 1,
      angles: [u + '°'],
    }) + calc(['sen ' + u + '°', dec(Math.sin(rad(u)))], ['cos ' + u + '°', dec(Math.cos(rad(u)))]),
    row(
      num('a', 'Lado 1', A, 1, 50),
      num('b', 'Lado 2', B, 1, 50),
      num('angle', 'Ângulo', u, 5, 175),
    ),
  )
}
/** 6.3: pontos na circunferência ligados dois a dois. O 6º número só aparece depois do acerto. */
function circleRegions() {
  const n = win ? 6 : Math.min(5, S.dots ?? 3),
    pts = [8, 62, 131, 184, 251, 303]
      .slice(0, n)
      .map((t) => [200 + 82 * Math.cos(rad(t)), 95 - 82 * Math.sin(rad(t))])
  return panel(
    'Ligue os pontos de um círculo',
    svg(
      circle(200, 95, 82, blue) +
        pts.flatMap((p, j) => pts.slice(j + 1).map((q) => line(...p, ...q, teal, 2))).join('') +
        pts.map((p) => point(...p, 5, pink)).join(''),
    ) +
      vmGrid(
        6,
        [1, 2, 4, 8, 16, win ? 31 : '?'].map((v, j) =>
          chip(j + 1 + ' · ' + v, j + 1 === n ? gold : undefined),
        ),
      ) +
      noteV(
        win
          ? 'Com 6 pontos são 31 regiões, não 32.'
          : 'Com ' + n + (n > 1 ? ' pontos' : ' ponto') + ', conte as regiões do círculo.',
      ),
    win ? '' : step('dots', 'Pontos', n, 1, 5),
  )
}
function twoLines(a, b, c, d) {
  const m = S.m ?? a,
    n = S.n ?? b,
    t = S.t ?? c,
    r = S.r ?? d,
    x = S.x ?? 1
  return panel(
    'Compare as duas retas',
    graph(
      (v) => m * v + n,
      (v) => t * v + r,
      x,
      Math.max(10, Math.abs(b), Math.abs(d)),
    ) + calc([reta(m, n), neg(m * x + n)], [reta(t, r), neg(t * x + r)]),
    row(
      num('m', 'a', m, -30, 30),
      num('n', 'b', n, -200, 200),
      num('t', 'c', t, -30, 30),
      num('r', 'd', r, -200, 200),
      num('x', 'x', x, -50, 50),
    ),
  )
}
function toggleShape(shape) {
  return flex(
    ['bloco', 'cilindro', 'cone', 'piramide', 'esfera']
      .map((t) =>
        btn(
          t === 'bloco' ? 'Bloco' : solidNames[t].split(' ')[0],
          "edit({shape:'" + t + "'})",
          shape === t,
        ),
      )
      .join(''),
  )
}
function reorder(u) {
  const list = [...get('board').querySelectorAll('.vmGrid button')].map((b) => b.textContent)
  if (S.pos == null) return edit({ pos: u })
  ;[list[u], list[S.pos]] = [list[S.pos], list[u]]
  edit({ list, pos: null })
}
function outputAt(k) {
  const out = S.out || [4, 4, 5]
  out[k] = (out[k] % 5) + 1
  edit({ out })
}
function custom(i, j) {
  const s = S,
    x = s.x ?? 1,
    y = s.y ?? 2,
    v = s.v ?? 1,
    k = s.k ?? 0
  if ((i === 7 && j === 2) || (i === 6 && j === 9)) {
    const arr = s.letters || [...'BANANA']
    return panel(
      'Permute as letras de BANANA',
      vmGrid(
        6,
        arr.map((v, j) => btn(v, 'swapLetters(' + j + ')', s.pos === j)),
      ) +
        noteV('Escolha duas letras. O que muda se elas forem iguais?') +
        calc(['Disposições registradas', s.words?.length || 0], ['Atual', arr.join('')]),
      btn(
        'Registrar palavra',
        "edit({words:[...(S.words||[]),'" + arr.join('') + "']})",
        false,
        s.words?.includes(arr.join('')) ? 'disabled' : '',
      ),
    )
  }
  if ((i === 3 && [2, 3, 4, 7].includes(j)) || (i === 6 && j === 0)) {
    const list =
      i === 6
        ? [
            ['Início', 5],
            ['Final', 5],
            ['Meio', 8],
          ]
        : {
            2: [
              ['Entradas', 3],
              ['Pratos', 4],
              ['Sobremesas', 2],
            ],
            3: [
              ['Unidades', 2],
              ['Centenas', 4],
              ['Dezenas', 3],
            ],
            4: [
              ['Letras', 26 ** 3],
              ['Dígitos', 100],
            ],
            7: [
              ['Ida A–B', 3],
              ['Ida B–C', 2],
              ['Volta C–B', 1],
              ['Volta B–A', 2],
            ],
          }[j]
    return panel(
      'Escolhas em etapas',
      vmGrid(
        2,
        list.map(([key, val], n) =>
          btn(
            key + (s.marks?.includes(n) ? ' · ' + val : ''),
            "mark('marks'," + n + ')',
            s.marks?.includes(n),
          ),
        ),
      ) +
        noteV('Revele os fatores e justifique cada quantidade.') +
        big(
          'Produto parcial · ' +
            (s.marks || []).reduce((p, n) => p * list[n][1], 1).toLocaleString('pt-BR'),
        ),
    )
  }
  if ((i === 5 && [0, 4].includes(j)) || (i === 8 && j === 1)) {
    const n = i === 8 ? 4 : 3,
      r = i === 5 && j === 0 ? 10 : 2
    return panel(
      'Conte o complemento',
      calc(['Opções por posição', r], ['Sem o símbolo escolhido', r - 1]) +
        big(r + '<sup>' + v + '</sup> − ' + (r - 1) + '<sup>' + v + '</sup>') +
        noteV('Compare com o total de ' + n + ' posições do enunciado.'),
      step('v', 'Posições', v, 1, 5),
    )
  }
  if (i === 9 && j === 4)
    return panel(
      'Teste P no eixo horizontal',
      calc(['PA²', (x - 1) ** 2 + 9], ['PB²', (x - 5) ** 2 + 1]) + noteV('P = (' + x + ', 0)'),
      step('x', 'x', x, -5, 9),
    )
  if ((i === 11 || i === 12) && j === 2) {
    const a = i === 11 ? 5 : -3,
      b = i === 11 ? -2 : 7
    return panel(
      'Centro e raio',
      big('(x' + sig(-a) + ')² + (y' + sig(-b) + ')² = ' + v * v) +
        noteV('Mude o raio. O centro sai do lugar?'),
      step('v', 'Raio', v, 1, 12),
    )
  }
  if (i === 13 && [4, 7].includes(j))
    return j === 4
      ? tester(
          'Do primeiro ao terceiro',
          'Primeiro',
          1,
          1,
          10,
          (t) => t + ' + ' + 2 * t + ' + ' + 3 * t + ' = ' + 6 * t,
          'Qual soma coincide com o total informado?',
        )
      : panel(
          'Reta e parábola',
          graph(
            (t) => t * t,
            (t) => 2 * t - 1,
            x,
          ) + calc(['x²', x * x], ['2x − 1', 2 * x - 1]),
          step('x', 'x', x, -5, 5),
        )
  if (i === 15 && j === 1)
    return panel(
      'Compare distâncias até zero',
      graph(
        (t) => Math.abs(2 * t - 3),
        () => 7,
        x,
        10,
      ) + big('|2 × (' + x + ') − 3| = ' + Math.abs(2 * x - 3)),
      step('x', 'x', x, -8, 8),
    )
  if ((i === 19 && j === 2) || (i === 20 && j === 2)) {
    const a = i === 20 ? 2 : x,
      b = y
    return panel(
      'Troque dezenas e unidades',
      calc(
        ['Número', 10 * a + b],
        ['Invertido', 10 * b + a],
        ['Soma dos algarismos', a + b],
        ['Diferença', 9 * (a - b)],
      ),
      row(i === 19 ? num('x', 'Dezena', a, 1, 9) : '', num('y', 'Unidade', b, 0, 9)),
    )
  }
  if ((i === 19 && j === 1) || (i === 20 && j === 1)) {
    const a = i === 19 ? 84 : 14,
      b = i === 19 ? 126 : 20,
      n = s.n ?? 2
    return panel(
      i === 19 ? 'Cortes sem sobra' : 'Tempos de coincidência',
      calc([a + ' · resto', i === 19 ? a % n : n % a], [b + ' · resto', i === 19 ? b % n : n % b]) +
        noteV('Compare os dois restos com zero.'),
      num('n', i === 19 ? 'Comprimento' : 'Minutos', n, 1, 300),
    )
  }
  if (i === 24 && j === 1)
    return panel(
      'Receita no intervalo permitido',
      graph((t) => (t >= 0 && t <= 14 ? -t * t + 14 * t : NaN), null, x, 50) +
        big('R(' + x + ') = ' + (-x * x + 14 * x)),
      step('x', 'x', x, 0, 14),
    )
  if (i === 29 && j === 1)
    return tester(
      'Compare somas consecutivas',
      'n',
      5,
      1,
      12,
      (n) =>
        'S(' +
        n +
        ') = ' +
        (5 * n * (n + 1)) / 2 +
        '<br>S(' +
        (n + 1) +
        ') = ' +
        (5 * (n + 1) * (n + 2)) / 2,
      'Qual parcela aparece apenas na segunda soma?',
    )
  if (i === 29 && j === 2)
    return panel(
      'Crescimento da árvore',
      calc(['Vértices', v], ['Arestas', v - 1]),
      step('v', 'Vértices', v, 1, 30),
    )
  if ((i === 38 || i === 39) && j === 0) {
    const f = (t) => (i === 38 ? t ** 3 - 4 * t + 9 : t ** 3 + y * t + 2)
    return panel(
      'Resto pela substituição',
      graph(f, null, x, 12) + noteV('P(' + x + ') = ' + f(x)),
      row(num('x', 'x', x, -10, 10), i === 39 ? num('y', 'k', y, -10, 10) : ''),
    )
  }
  if ((i === 40 && j === 7) || (i === 41 && j === 5) || (i === 42 && j === 0)) {
    const n = i === 40 ? 6 : i === 41 ? 16 : 24,
      m = s.marks || []
    return panel(
      i === 40
        ? 'Selecione as faces em comum'
        : i === 41
          ? 'Quatro lançamentos · C cara, K coroa'
          : 'Marque os múltiplos de 3',
      vmGrid(
        n === 16 ? 4 : 6,
        range(n).map((t) =>
          btn(
            i === 41
              ? t.toString(2).padStart(4, '0').replaceAll('0', 'C').replaceAll('1', 'K')
              : t + 1,
            "mark('marks'," + t + ')',
            m.includes(t),
          ),
        ),
      ) + noteV('Marcados · ' + m.length + ' de ' + n),
    )
  }
  if ((i === 42 && j === 1) || (i === 43 && j === 1)) {
    const u = s.u ?? (i === 42 ? 45 : 20),
      v = s.v ?? (i === 42 ? 35 : 10),
      both = i === 42 ? 15 : (u * v) / 100
    return panel(
      'Interseção e união',
      calc(
        ['P(A)', u + '%'],
        ['P(B)', v + '%'],
        ['P(A e B)', dec(both) + '%'],
        ['Soma antes do ajuste', u + v + '%'],
      ) +
        noteV(
          i === 42
            ? 'Desconte a região comum uma vez.'
            : 'Como os sensores são independentes, multiplique as probabilidades para obter a interseção.',
        ),
      row(num('u', 'A (%)', u, i === 42 ? 15 : 1, 50), num('v', 'B (%)', v, i === 42 ? 15 : 1, 50)),
    )
  }
  if (i === 44) {
    const n = s.n ?? [100, 20, 50, 15, 8, 10, 5, 7][j],
      a = s.a ?? [1, 3, 1, 12, 5, 2, 1, 3][j],
      r = s.r ?? [1, 4, 2, 2, 3, 1, 3, 3][j]
    return panel(
      'Forme pares com os extremos',
      calc(
        ['Primeiro', a],
        ['Último', a + r * (n - 1)],
        ['Segundo', a + r],
        ['Penúltimo', a + r * (n - 2)],
      ) + noteV('A soma do primeiro com o último coincide com a do segundo com o penúltimo?'),
      row(
        num('a', 'Início', a, 1, 100),
        num('r', 'Razão', r, 1, 12),
        num('n', 'Termos', n, 3, 120),
      ),
    )
  }
  if (i === 45 && [4, 6].includes(j))
    return tester(
      j === 4 ? 'Altura após cada quique' : 'Crescimento acumulado',
      j === 4 ? 'Quiques' : 'Anos',
      1,
      0,
      16,
      (t) => (j === 4 ? dec(81 / 3 ** t) + ' metros' : dec(100 * 1.1 ** t) + '% do valor inicial'),
      j === 4 ? 'Divida por 3 a cada salto.' : 'A cada ano, aplique o aumento ao novo valor.',
    )
  if (i === 48 && j === 0)
    return tester(
      'Triângulos proporcionais',
      'Escala',
      1,
      1,
      8,
      (t) => 'Hipotenusa ' + 13 * t + ' · adjacente ' + 12 * t,
      'O cosseno é constante quando ambos os lados mudam pelo mesmo fator.',
    )
}
function swapLetters(u) {
  const list = S.letters || [...'BANANA']
  if (S.pos == null) return edit({ pos: u })
  ;[list[u], list[S.pos]] = [list[S.pos], list[u]]
  edit({ letters: list, pos: null })
}

function responseLabel() {
  const unit =
    D.unit === 'π'
      ? 'Coeficiente de π'
      : D.unit === '%'
        ? 'Porcentagem (%)'
        : D.unit
          ? 'Resposta em ' + D.unit
          : ''
  if (D.lab) {
    if (D.i === 76 && S.target === 'type') return 'Escreva máximo ou mínimo.'
    if (D.i === 74 && S.shape === 'linear') return 'Sua resposta'
    if ([81, 82, 83, 84, 85, 86].includes(D.i)) return 'Fração, decimal ou porcentagem'
    return labForm[D.i] ?? (options.length ? 'Escolha sua resposta.' : 'Sua resposta')
  }
  if (D.format || unit) return [D.format, unit].filter(Boolean).join(' · ')
  if (D.fraction) return 'Use uma fração exata'
  return D.label
}
function cleanAnswer(x) {
  let t = String(x).trim().replaceAll('−', '-')
  if (D.unit === 'π') t = t.replace(/\s*π$/i, '')
  if (D.unit === 'graus') t = t.replace(/\s*(°|graus?)$/i, '')
  if (['s', 'm', 'g', 'min', '%'].includes(D.unit) && t.toLowerCase().endsWith(D.unit))
    t = t.slice(0, -D.unit.length)
  return t.trim()
}
/** O decimal escrito é a resposta exata arredondada ou cortada? (`errors` guarda quatro casas dela.) */
function rounded() {
  const near = D.errors?.find((m) => m.feedback.includes('só que arredondado'))?.value,
    [, places] = /^-?\d*[.,](\d+)$/.exec(cleanAnswer(ans)) || []
  if (near == null || !places) return false
  if (places.length > 4) return Math.abs(number(cleanAnswer(ans)) - near) < 1e-4
  const k = 10 ** places.length,
    x = Math.trunc(number(cleanAnswer(ans)) * k + 1e-9)
  return x === Math.round(near * k) || (places.length > 1 && x === Math.trunc(near * k + 1e-9))
}
function stageEvidence() {
  const board = get('board')
  const pairs = [...board.querySelectorAll('.vmCalc div')].map((n) =>
    n.innerText.trim().replace(/\s+/g, ' '),
  )
  const active = [...board.querySelectorAll('button.on')]
    .map((n) => n.ariaLabel || n.innerText.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  const vals = [...board.querySelectorAll('.field input')].map(
    (n) => n.parentElement.textContent.trim() + ' ' + n.value,
  )
  const more = D.quadro
    ? [...board.querySelectorAll('.readout,.meterText,.freq tr')].map((n) =>
        n.innerText.trim().replace(/\s+/g, ' '),
      )
    : []
  if (D.kind === 'ordering')
    return (
      (S.seq || []).map((n, j) => j + 1 + '. ' + D.order[n].label).join('\n') ||
      'Nenhum passo selecionado.'
    )
  if (D.kind === 'pieces') return boardText()
  if (D.nets) more.push('Arranjo ' + D.nets[S.net ?? 0].label + ' · dobra ' + (S.fold ?? 0) + '°')
  if (D.t === 'decimal')
    more.push(
      'Número montado · ' +
        [...board.querySelectorAll('.placesVm strong')].map((n) => n.innerText).join(''),
    )
  if (D.i === 84 || D.i === 85)
    more.push(
      'Pares marcados · ' +
        (S.marks || [])
          .map((t) => [1 + Math.floor(t / S.faces), 1 + (t % S.faces)].join(' e '))
          .join(', '),
    )
  if (S.sample?.total)
    more.push(
      'Amostra · ' +
        S.sample.hit +
        ' favoráveis em ' +
        S.sample.valid +
        ' casos elegíveis de ' +
        S.sample.total,
    )
  if (D.i === 78) more.push(S.positions.map((v, j) => j + 1 + '→' + letters[v]).join(', '))
  if (D.i === 50)
    more.push(
      'A (' + S.start.x + ', ' + S.start.y + ') a B (' + S.target.x + ', ' + S.target.y + ')',
    )
  if (D.i === 87) more.push(S.pets.join(', '))
  if (D.i === 89) more.push(S.order.join(' → '))
  if (S.words) more.push(S.words.join(', '))
  if (S.paths) more.push(S.paths.join(', '))
  if (S.saved) more.push(S.saved.join(' / '))
  return [
    ...new Set(
      [
        board.querySelector('.cap')?.innerText,
        ...pairs,
        ...more,
        ...vals,
        ...active,
        ...[...board.querySelectorAll('.meterText,.formula,.flex>b')].map((x) =>
          x.innerText.replace(/\s+/g, ' ').trim(),
        ),
      ].filter(Boolean),
    ),
  ].join(' · ')
}
function testDifference(tests) {
  if (tests.length !== 2) return ''
  const [a, b] = tests,
    diff = []
  if (a.id !== b.id)
    return '<p class="differences">São etapas diferentes. Qual parte do primeiro método também funcionou na segunda?</p>'
  const A = a.evidence.split(' · '),
    B = b.evidence.split(' · ')
  if (a.ans !== b.ans)
    diff.push('Resposta · ' + (a.ans || 'sem registro') + ' → ' + (b.ans || 'sem registro'))
  if (a.strategy !== b.strategy)
    diff.push(
      'Método · ' +
        (strategyNames[a.strategy] || 'livre') +
        ' → ' +
        (strategyNames[b.strategy] || 'livre'),
    )
  if (A.length === B.length)
    for (let j = 0; j < A.length && diff.length < 3; j++)
      if (A[j] !== B[j] && A[j].length < 45 && B[j].length < 45 && A[j] && B[j])
        diff.push(A[j] + ' → ' + B[j])
  return (
    '<div class="differences"><b>O que mudou de A para B?</b><br>' +
    esc(diff.join('\n') || 'Compare as duas montagens abaixo e explique o efeito da mudança.') +
    '</div>'
  )
}
function selfCheck() {
  if (!openQ() || !review || win) return
  const n = get('answer').querySelector('.self')
  if (n)
    n.insertAdjacentHTML(
      'beforeend',
      '<small class="reflect">Se faltar uma parte, edite a sua ideia antes de avançar.</small>',
    )
}
function extraEvidence(n) {
  const rows = all(game),
    used = rows.filter((k) => book.aid?.[k])
  const notes = []
  if (used.length)
    notes.push('Dicas consultadas em ' + used.length + ' de ' + rows.length + ' etapas.')
  for (const k of rows) {
    const r = book.draft[k],
      d = data[k]
    if (!r?.ans || d.kind !== 'justification' || !complete(k)) continue
    const changed = r.S?.firstTry && r.S.firstTry !== r.ans
    notes.push(
      [
        'Justificativa · ' + d.q,
        changed ? 'Primeira ideia · ' + r.S.firstTry : '',
        'Registro · ' + r.ans,
        r.S?.reviewed?.length
          ? 'Critérios que identifiquei · ' +
            r.S.reviewed
              .map((i) => d.rubric[i])
              .filter(Boolean)
              .join(' ')
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  }
  return notes
}
function revealSuccess() {
  if (!win) return
  if (openQ())
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<small class="reflect">Você fez uma autoavaliação. A explicação acima é uma possibilidade.</small>',
    )
}
function trialRows() {
  if (![82, 83, 84, 85, 86].includes(D.i)) return ''
  const r = S.sample || { total: 0, valid: 0, hit: 0 }
  return (
    '<div class="sampleBar">' +
    btn('Simular 50 vezes', 'experiment()') +
    (r.total ? btn('Zerar', 'edit({sample:null})') : '') +
    '</div>' +
    noteV(
      r.total
        ? (r.valid
            ? 'Frequência · ' +
              r.hit +
              ' de ' +
              r.valid +
              ' (' +
              dec((100 * r.hit) / r.valid) +
              '%)'
            : 'A condição ainda não ocorreu.') +
            ' · ' +
            r.total +
            ' testes no total'
        : 'Compare uma amostra com a chance exata.',
    )
  )
}
function experiment() {
  const r = { ...(S.sample || { total: 0, valid: 0, hit: 0 }) }
  for (let z = 0; z < 50; z++) {
    let hit = false
    r.total++
    if ([84, 85].includes(D.i)) {
      const a = 1 + Math.floor(Math.random() * S.faces),
        b = 1 + Math.floor(Math.random() * S.faces)
      if (D.i === 84 && a + b !== S.sum) continue
      hit = D.i === 84 ? a === S.face || b === S.face : a + b === S.sum
    } else {
      const n = S.red + S.blue,
        first = Math.random() * n < S.red
      if (D.i === 82 && first) continue
      const second =
        Math.random() * (n - Number(!S.replacement)) < S.red - Number(first && !S.replacement)
      hit = D.i === 82 ? second : D.i === 83 ? first && second : first !== second
    }
    r.valid++
    if (hit) r.hit++
  }
  edit({ sample: r })
}
function annotate() {
  selfCheck()
  revealSuccess()
  const b = get('board')
  if ([82, 83, 84, 85, 86].includes(D.i) && !win) b.insertAdjacentHTML('beforeend', trialRows())
  if ([77, 80].includes(D.i) && S.selected.length)
    b.insertAdjacentHTML('beforeend', btn('Limpar marcas', 'edit({selected:[]})'))
  if (D.i === 32 && D.j === 6) b.classList.add('bookSort')
  else b.classList.remove('bookSort')
  if (b.classList.contains('bookSort'))
    b.querySelectorAll('.vmGrid button').forEach((n) => {
      n.dataset.color = n.innerText.trim()
    })
  if (D.kind === 'ordering')
    b.querySelectorAll('.steps button').forEach((n, j) => {
      n.ariaLabel =
        ((S.seq || []).includes(j) ? 'Passo ' + (S.seq.indexOf(j) + 1) : 'Sem posição') +
        ' · ' +
        D.order[j].label
    })
  if (!win && get('num')) {
    const n = get('num')
    n.setAttribute('aria-label', responseLabel() || 'Resposta')
    if (D.unit === '%') n.placeholder = 'Ex. 12,5%'
    if (D.format === 'Denominador') n.placeholder = 'Número inteiro'
    if (D.unit === 'π') n.placeholder = 'Só o número'
    if (D.unit === 'graus') n.placeholder = 'Ângulo em graus'
    if (D.fraction) n.placeholder = 'Ex. 3/8'
  }
}

function circleChoice(r, u) {
  if (S.circleMetric !== 'inscribed') return sector(r, u)
  const pt = (t) => [200 + 78 * Math.cos(rad(t)), 96 + 78 * Math.sin(rad(t))],
    a = pt(-90),
    b = pt(u - 90),
    p = pt(u / 2 + 90)
  return svg(
    circle(200, 96, 78, blue) +
      line(200, 96, ...a, pink) +
      line(200, 96, ...b, pink) +
      line(...a, ...p, teal) +
      line(...b, ...p, teal) +
      point(...p, 5, teal) +
      txt(54, 94, u + '°'),
  )
}
function angleChoice() {
  const missing = S.polygonMetric === 'missing',
    a = S.firstAngle,
    b = S.secondAngle
  return panel(
    missing ? 'Descubra o ângulo C' : 'Polígono regular',
    (missing
      ? tri(
          1,
          (Math.sin(rad(a)) * Math.cos(rad(b))) / Math.sin(rad(180 - a - b)),
          (Math.sin(rad(a)) * Math.sin(rad(b))) / Math.sin(rad(180 - a - b)),
        ) + noteV('A = ' + a + '° · B = ' + b + '°')
      : polygonArt(S.sides)) +
      opts('polygonMetric', {
        sum: 'Soma interna',
        regular: 'Um interno',
        exterior: 'Um externo',
        missing: 'Ângulo que falta',
      }),
    missing
      ? row(
          num('firstAngle', 'A (°)', a, 10, Math.min(150, 179 - b)),
          num('secondAngle', 'B (°)', b, 10, Math.min(150, 179 - a)),
        )
      : step('sides', 'Lados', S.sides, 3, 12),
  )
}
function layerBoxes(xy, w, d, h) {
  const u = S.packing,
    n = Math.min(S.stackLevel || 0, Math.floor(h / u)),
    p = (x, y, z) => xy({ x: x * u, y: y * u, z: z * u }).join(',')
  let a = ''
  for (let z = 0; z < n; z++)
    for (let y = 0; y < Math.floor(d / u); y++)
      for (let x = 0; x < Math.floor(w / u); x++) {
        const A = p(x, y, z + 1),
          B = p(x + 1, y, z + 1),
          C = p(x + 1, y + 1, z + 1),
          D = p(x, y + 1, z + 1),
          E = p(x + 1, y, z),
          F = p(x + 1, y + 1, z),
          G = p(x, y + 1, z)
        for (const [t, c] of [
          [[B, C, F, E], blue],
          [[C, D, G, F], teal],
          [[A, B, C, D], '#81d6ef'],
        ])
          a +=
            '<polygon points="' +
            t.join(' ') +
            '" fill="' +
            c +
            '" stroke="white" stroke-width=".8"/>'
      }
  return a
}

function netModel() {
  const active = S.net ?? 0,
    fold = S.fold ?? 0,
    net = D.nets[active]
  function flat(n) {
    const w = 1 + Math.max(...n.cells.map((a) => a[0])),
      h = 1 + Math.max(...n.cells.map((a) => a[1])),
      u = Math.min(22, 105 / w, 80 / h)
    return (
      '<svg viewBox="0 0 120 92" aria-hidden="true">' +
      n.cells
        .map(
          ([x, y]) =>
            '<rect x="' +
            (60 + u * (x - w / 2)) +
            '" y="' +
            (46 + u * (y - h / 2)) +
            '" width="' +
            u +
            '" height="' +
            u +
            '" stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity=".18"/>',
        )
        .join('') +
      '</svg>'
    )
  }
  const angle = rad(fold),
    c = Math.cos(angle),
    s = Math.sin(angle)
  const add = (a, b) => a.map((t, j) => t + b[j]),
    mul = (a, v) => a.map((t) => t * v)
  const root = active === 0 ? 2 : 1,
    queue = [root],
    state = []
  state[root] = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  while (queue.length) {
    const n = queue.shift(),
      [center, u, v, norm] = state[n],
      [a, b] = net.cells[n]
    net.cells.forEach(([x, y], j) => {
      const dx = x - a,
        dy = y - b
      if (Math.abs(dx) + Math.abs(dy) !== 1 || state[j]) return
      const axis = dx ? u : v,
        t = dx || dy,
        move = add(mul(axis, c), mul(norm, t * s)),
        next = add(mul(norm, c), mul(axis, -t * s))
      state[j] = [add(center, mul(add(axis, move), t * 0.5)), dx ? move : u, dx ? v : move, next]
      queue.push(j)
    })
  }
  const project = ([x, y, z]) => [x - y * 0.57, 0.37 * x + 0.65 * y - z, 0.57 * x + y + 0.86 * z]
  const shapes = state
    .map(([p, u, v], idx) => ({
      idx,
      z: project(p)[2],
      corners: [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([x, y]) => project(add(p, add(mul(u, x / 2), mul(v, y / 2))))),
    }))
    .sort((a, b) => a.z - b.z)
  const corners = shapes.flatMap((t) => t.corners),
    [xmin, ymin] = [0, 1].map((i) => Math.min(...corners.map((p) => p[i]))),
    [xmax, ymax] = [0, 1].map((i) => Math.max(...corners.map((p) => p[i]))),
    z = Math.min(308 / (xmax - xmin), 163 / (ymax - ymin))
  const shape = svg(
    shapes
      .map(
        (t) =>
          '<polygon points="' +
          t.corners
            .map(([x, y]) =>
              [200 + (x - (xmin + xmax) / 2) * z, 95 + (y - (ymin + ymax) / 2) * z].join(','),
            )
            .join(' ') +
          '" fill="' +
          (t.idx === root ? gold : [blue, teal, '#7146cf'][t.idx % 3]) +
          '" fill-opacity=".82" stroke="white" stroke-width="2"/>',
      )
      .join(''),
  )
  const text =
    fold === 0
      ? 'Escolha um arranjo e teste as dobras.'
      : fold < 90
        ? 'A face amarela serve de base. Observe como as vizinhas se aproximam.'
        : [
            'Confira se cada face ocupa uma direção diferente.',
            'O bloco 2 × 2 força dobras incompatíveis. Observe a ligação entre as duas fileiras.',
            'Observe se as extremidades da faixa ocupam o mesmo lugar.',
          ][active]
  return panel(
    'Seis quadrados · arranjo ' + net.label,
    vmGrid(
      3,
      D.nets.map((n, j) =>
        btn(
          flat(n) + n.label,
          'edit({net:' + j + ',fold:0})',
          active === j,
          'aria-label="Examinar ' +
            n.label +
            ' · ' +
            ['cruz com extensão', 'retângulo de três por dois', 'faixa reta'][j] +
            '"',
        ),
      ),
      'netOptions',
    ) +
      (fold === 0 ? '' : shape) +
      noteV(text),
    pick('fold', [
      [0, 'Plano'],
      [45, 'Dobrar 45°'],
      [90, 'Dobrar 90°'],
    ]),
  )
}
function coordsPanel(j) {
  const vs = [
    [
      [0, 0],
      [4, 0],
      [2, 3],
    ],
    [
      [0, 0],
      [4, 0],
      [4, 3],
    ],
    null,
    [
      [-1, 3],
      [2, 5],
      [5, 7],
    ],
    [
      [0, 0],
      [3, 0],
      [3, 4],
      [0, 4],
    ],
    [
      [0, 0],
      [2, 1],
      [4, 2],
    ],
  ][j - 2]
  const k = S.segment ?? 0,
    labels = j === 5 ? 'AMB' : 'ABCD',
    pts = vs.map(([x, y]) => [115 + 26 * x, 164 - y * (j === 5 ? 19 : 32)]),
    a = k,
    b = (k + 1) % pts.length
  const view = svg(
    line(38, 164, 355, 164, '#94a4bf', 1) +
      line(115, 12, 115, 180, '#94a4bf', 1) +
      pts
        .map(([x, y], t) =>
          line(x, y, ...pts[(t + 1) % pts.length], t === k ? pink : blue, t === k ? 5 : 2),
        )
        .join('') +
      pts
        .map(
          ([x, y], t) =>
            point(x, y, 5, teal) +
            txt(
              x + (x < 148 ? -25 : 26),
              y > 150 ? y + 17 : y - 7,
              labels[t] +
                (j === 5 && t === 2 && !win
                  ? ' (?)'
                  : ' (' + vs[t].join(', ').replaceAll('-', '−') + ')'),
            ),
        )
        .join(''),
  )
  return panel(
    'Inspecione os segmentos',
    view + calc(['Δx', vs[b][0] - vs[a][0]], ['Δy', vs[b][1] - vs[a][1]]),
    toggleRow(
      'segment',
      (j === 5 ? pts.slice(0, 2) : pts).map((p, u) => labels[u] + labels[(u + 1) % pts.length]),
      k,
    ),
  )
}
function areaTools(j) {
  const k = S.percent ?? 50,
    r = k / 100,
    u = 70 + 260 * r
  if (j === 1 || j === 9 || j === 5)
    return panel(
      'Mova M ao longo da base',
      svg(
        poly('70,149 160,22 330,149', blue) +
          poly('70,149 160,22 ' + u + ',149', teal) +
          line(160, 22, u, 149, teal) +
          txt(160, 16, 'A') +
          txt(57, 164, 'B') +
          txt(344, 164, 'C') +
          txt(u, 170, 'M'),
      ) + noteV('BM · ' + k + '% da base　 MC · ' + (100 - k) + '%'),
      step('percent', 'BM (%)', k, 10, 90, 10),
    )
  if (j === 2) {
    const cut = S.cuts ?? 0
    return panel(
      'Quadrado de lado 10',
      svg(
        box(120, 15, 160, 160, blue) +
          join(
            4,
            (t) =>
              '<path transform="rotate(' +
              t * 90 +
              ' 200 95)" d="M120 15h48l-48 48Z" fill="' +
              (t < cut ? '#fff' : gold) +
              '" stroke="#fff" stroke-width="2"/>',
          ),
      ) + noteV('Cantos retirados · ' + cut + ' de 4　 Catetos · 3 e 3'),
      step('cuts', 'Recortes', cut, 0, 4),
    )
  }
  if (j === 3)
    return panel(
      'Duplique o trapézio',
      svg(
        poly('33,158 63,34 182,34 212,158', blue) +
          (S.twice ? poly('182,34 361,34 331,158 212,158', teal) : '') +
          txt(121, 25, 8) +
          txt(121, 178, 12) +
          line(63, 34, 63, 158, pink, 2) +
          txt(79, 99, 5),
      ) +
        noteV(
          S.twice
            ? 'A altura se mantém. Compare as duas bases com a do paralelogramo.'
            : 'Encaixe uma cópia após um giro de meia-volta.',
        ),
      btn(S.twice ? 'Separar' : 'Juntar cópia girada', 'edit({twice:!S.twice})', S.twice),
    )
  if (j === 4) {
    const n = S.dm ?? 6,
      x = 86 + 19 * n
    return panel(
      'Ponto M em CD',
      svg(
        poly('86,18 314,18 314,170 86,170', blue) +
          poly('86,18 86,170 ' + x + ',170', teal) +
          txt(69, 21, 'A') +
          txt(331, 21, 'B') +
          txt(331, 174, 'C') +
          txt(69, 174, 'D') +
          txt(x, 186, 'M'),
      ) + noteV('AD = 8　 DM = ' + n + '　 MC = ' + (12 - n)),
      step('dm', 'DM', n, 1, 11),
    )
  }
  if (j === 6)
    return panel(
      'Diagonais perpendiculares',
      svg(
        poly('20,95 200,20 380,95 200,170', blue) +
          (S.show ? line(20, 95, 380, 95, pink) + line(200, 20, 200, 170, teal) : ''),
      ) + noteV('Diagonal maior · 24　 Diagonal menor · 10'),
      btn(S.show ? 'Ocultar diagonais' : 'Traçar diagonais', 'edit({show:!S.show})', S.show),
    )
  if (j === 7) {
    const x = (S.offset ?? 4) * 10
    return panel(
      'Varie a inclinação',
      svg(
        poly('56,157 ' + (56 + x) + ',32 ' + (284 + x) + ',32 284,157', blue) +
          line(56, 157, 284 + x, 32, teal) +
          line(56 + x, 32, 284, 157, pink),
      ) + noteV('Compare as bases e as alturas dos triângulos opostos.'),
      step('offset', 'Deslocamento (cm)', x / 10, 0, 8),
    )
  }
}
function circleTools(j) {
  const x = S.n ?? (j === 1 ? 80 : 50),
    t = rad(x),
    u = 200 + 76 * Math.cos(t),
    v = 95 - 76 * Math.sin(t)
  if (j === 1 || j === 3) {
    const z = j === 1 ? [200, 171] : [124, 95]
    return panel(
      j === 1 ? 'Dois ângulos sobre o mesmo arco' : 'Mova C sobre a circunferência',
      svg(
        circle(200, 95, 76, blue) +
          line(276, 95, ...z, teal) +
          line(...z, u, v, teal) +
          line(276, 95, u, v, teal) +
          point(u, v, 5, pink) +
          (j === 1
            ? line(200, 95, 276, 95, pink) + line(200, 95, u, v, pink)
            : txt(107, 101, 'A') + txt(294, 101, 'B') + txt(u, v - 9, 'C')),
      ) + noteV(j === 1 ? 'Ângulo central · ' + x + '°' : 'AB é um diâmetro fixo.'),
      step('n', 'Ângulo central', x, 10, 170, 10),
    )
  }
  if (j === 2)
    return tester(
      'Distância acumulada',
      'Voltas',
      1,
      1,
      100,
      (v) => '2 × 3,14 × 0,5 × ' + v + ' m',
      'O comprimento de uma volta é o perímetro da roda.',
    )
  if (j === 5) {
    const d = (S.dist ?? 18) * 10,
      dx = 3600 / d,
      dy = Math.sqrt(3600 - dx * dx)
    return panel(
      'Desloque o ponto externo',
      svg(
        circle(130, 95, 60, blue) +
          [-1, 1]
            .map(
              (s, j) =>
                line(130 + d, 95, 130 + dx, 95 + s * dy, teal) +
                line(130, 95, 130 + dx, 95 + s * dy, pink, 2) +
                txt(144 + dx, 99 + s * (dy + 9), j ? 'B' : 'A'),
            )
            .join('') +
          point(130 + d, 95) +
          txt(145 + d, 99, 'P'),
      ) + noteV('Raio · 6 cm. Compare os segmentos PA e PB.'),
      step('dist', 'Distância de P ao centro (cm)', d / 10, 8, 22, 2),
    )
  }
  if (j === 6)
    return panel(
      'Disco inscrito em um quadrado',
      svg(
        box(120, 15, 160, 160, gold) +
          '<circle cx="200" cy="95" r="80" fill="white" stroke="' +
          blue +
          '" stroke-width="2"/>' +
          txt(200, 104, '') +
          (S.show ? line(120, 95, 280, 95, pink) + txt(200, 82, '4') : ''),
      ) + noteV('A região amarela fica fora do disco.'),
      btn('Comparar diâmetro e lado', 'edit({show:!S.show})', S.show),
    )
  if (j === 0 || j === 7) {
    const a = S.rad ?? 3
    return panel(
      'Compare o raio e a área',
      svg(
        circle(200, 94, 6.8 * a, blue) + line(200, 94, 200 + 6.8 * a, 94, pink) + point(200, 94),
      ) + noteV('r = ' + a + '　 Área = ' + a + '² × π'),
      step('rad', 'Raio', a, 1, 12),
    )
  }
}
function anglesLab(i, j) {
  const pair = {
    46: [
      [5, 8, 60],
      [5, 8, 90],
      null,
      [7, 8, 90],
      [3, 5, 90],
      null,
      [3, 8, 60],
      [4, 7, 60],
      null,
      [5, 8, 90],
    ],
    47: [
      [6, 10, 30],
      [4, 4, 60],
      [8, 5, 30],
      [5, 7, 60],
      null,
      [5, 7, 30],
      [20, 30, 45],
      [5, 7, 60],
      null,
      [5, 7, 30],
    ],
  }[i][j]
  if (i === 46 && [2, 5, 7].includes(j)) {
    const a = S.A ?? 30,
      b = S.B ?? 90
    return panel(
      'Compare os lados opostos',
      tri(
        (4 * Math.sin(rad(180 - a - b))) / Math.sin(rad(a)),
        4 * Math.cos(rad(b)),
        4 * Math.sin(rad(b)),
        { sides: ['', 'a = 4', 'b = ?'], angles: [b + '°', a + '°'] },
      ) +
        noteV('A = ' + a + '°　 B = ' + b + '°　 a = 4') +
        big('4 / sen A = b / sen B'),
      row(num('A', 'A (°)', a, 10, 179 - b), num('B', 'B (°)', b, 10, 179 - a)),
    )
  }
  if (i === 47 && j === 4) {
    const k = S.count ?? 1,
      pts = range(6).map((t) => [200 + 79 * Math.cos(rad(t * 60)), 95 + 79 * Math.sin(rad(t * 60))])
    return panel(
      'Decomponha o hexágono regular',
      svg(
        poly(pts.map((z) => z.join(',')).join(' '), blue) +
          join(k, (t) =>
            poly('200,95 ' + pts[t].join(',') + ' ' + pts[(t + 1) % 6].join(','), teal),
          ),
      ) + noteV('Triângulos equiláteros de lado 2'),
      step('count', 'Partes', k, 1, 6),
    )
  }
  if (!pair) return
  const [a, b, u] = pair,
    t = S.degrees ?? u,
    op = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad(t)))
  const h = b * Math.sin(rad(t)),
    dx = b * Math.cos(rad(t)),
    // 30.x: a² = b² + c² − 2bc · cos A. O cosseno do lado 7 (30.2) e as áreas (31.x) usam o canto C.
    names =
      i === 46 && j !== 4
        ? {
            corners: ['A', 'B', 'C'],
            sides: ['c = ' + a, 'b = ' + b, [0, 6].includes(j) ? 'a = ?' : 'a'],
            height: false,
            angles: [t + '°'],
          }
        : {
            corners: ['C', 'B', 'A'],
            sides: ['a = ' + a, 'b = ' + b, 'c'],
            height: i !== 46,
            angles: [t + '°'],
          }
  const view =
    i === 47 && j === 2
      ? svg(
          poly(
            '40,155 256,155 ' +
              (256 + dx * 23) +
              ', ' +
              (155 - h * 23) +
              ' ' +
              (40 + dx * 23) +
              ',' +
              (155 - h * 23),
            blue,
          ) + line(40 + dx * 23, 155, 40 + dx * 23, 155 - h * 23, pink, 2),
        )
      : tri(a, dx, h, names)
  return panel(
    i === 46 && j === 3
      ? 'Mude o ângulo e compare os lados'
      : 'Lados ' + a + ' e ' + b + ' · ângulo de ' + t + '°',
    view +
      calc(
        i === 46
          ? ['Lado oposto ≈', [0, 6].includes(j) && !win ? '?' : dec(op)]
          : ['Altura ≈', dec(h)],
        [
          i === 46 ? 'Cosseno ≈' : 'Seno ≈',
          neg(+(i === 46 ? Math.cos(rad(t)) : Math.sin(rad(t))).toFixed(3)),
        ],
      ),
    pick('degrees', [
      [30, '30°'],
      [45, '45°'],
      [60, '60°'],
      [90, '90°'],
      [120, '120°'],
      [150, '150°'],
    ]),
  )
}

function improve(i, j) {
  const { t, q } = D,
    s = S,
    v = s.val ?? 1,
    k = s.index ?? 0,
    marks = s.marks || [],
    z = s.z ?? 3
  if (D.nets) return netModel()
  if (i === 9 && [2, 3, 5, 6, 7].includes(j)) return coordsPanel(j)
  if (i === 26) return areaTools(j)
  if (i === 27) return circleTools(j)
  if (i === 46 || i === 47) return anglesLab(i, j)
  if (i === 12 && j === 0)
    return panel(
      'Ponto sobre o eixo horizontal',
      planePlot(0, 6, z, 0) + calc(['Projeção vertical', 6], ['Projeção horizontal', z]),
      step('z', 'x', z, 1, 12),
    )
  if (i === 10 && j === 9)
    return panel(
      'Trace as projeções',
      planePlot(0, 0, v, z) + noteV('Os deslocamentos horizontal e vertical são perpendiculares.'),
      row(step('val', 'Δx', v, 1, 8), step('z', 'Δy', z, 1, 8)),
    )
  if ((i === 0 && [2, 5].includes(j)) || (i === 1 && j === 2)) {
    const odd = i === 0 && j === 2
    return panel(
      odd ? 'Marque os ímpares que falham no teste' : 'Marque as soluções de x² = x',
      vmGrid(
        odd ? 5 : 4,
        range(odd ? 10 : 7).map((l) => {
          const n = odd ? 2 * l + 1 : l - 3
          return btn(odd ? n : n + ' → ' + n * n, "mark('marks'," + l + ')', marks.includes(l))
        }),
      ) +
        noteV(
          odd
            ? 'Um primo tem exatamente dois divisores positivos.'
            : 'A seta liga cada inteiro ao seu quadrado.',
        ) +
        noteV('Selecionados · ' + marks.length) +
        (i === 0 ? send(marks.length) : ''),
      btn('Limpar', 'edit({marks:[]})'),
    )
  }
  if ((i === 2 && j === 1) || (i === 35 && j === 1))
    return tester(
      'Procure um sucessor',
      'Inteiro',
      10,
      -100000,
      100000,
      (n) => n + ' + 1 = ' + (n + 1),
      'O que acontece se você aumentar muito o número que escolheu?',
    )
  if ((i === 30 && [2, 4, 6].includes(j)) || (i === 33 && j === 6)) {
    const three = j === 2 || i === 33,
      inputs = three ? 8 : 4
    return panel(
      three ? 'Combinações de A, B e C' : 'Combinações de A e B',
      vmGrid(
        2,
        range(inputs).map((n) => {
          const [a, b, c] = range(3).map((k) => !!(n & (1 << k))),
            label = [a, b, ...(three ? [c] : [])].map((t) => (t ? 'V' : 'F')).join(' · ')
          return btn(
            label +
              (marks.includes(n)
                ? three
                  ? ' ✓'
                  : ' → ' + ((j === 4 ? a || b : !a || b) ? 'V' : 'F')
                : ''),
            "mark('marks'," + n + ')',
            marks.includes(n),
          )
        }),
      ) + noteV('Linhas marcadas · ' + marks.length),
      btn('Limpar', 'edit({marks:[]})'),
    )
  }
  if ((i === 31 && [3, 6].includes(j)) || (i === 5 && j === 1)) {
    const [a, b, n] = i === 5 ? [18, 15, 30] : j === 3 ? [18, 20, 30] : [70, 60, 100],
      h = s.overlap ?? (i === 5 ? 8 : 0),
      used = a + b - h
    return panel(
      'Compare os dois grupos',
      svg(
        circle(150, 94, 76, blue) +
          circle(250, 94, 76, pink) +
          txt(112, 100, a - h) +
          txt(200, 100, h) +
          txt(288, 100, b - h),
      ) +
        noteV('Só A · ambos · só B') +
        noteV(
          used > n
            ? 'O total ultrapassa ' + n + '. Aumente a interseção.'
            : 'União · ' + used + ' de ' + n,
        ),
      step('overlap', 'Em ambos', h, 0, Math.min(a, b)),
    )
  }
  if ((i === 3 && j === 6) || (i === 6 && [2, 7].includes(j))) {
    const n = i === 3 ? 3 : 4,
      values = n === 3 ? [9, 9, 9] : [9, 9, 8, 7]
    return panel(
      'Quantas opções por posição?',
      vmGrid(
        n,
        values.map((v, j) =>
          btn(
            j + 1 + 'ª<br>' + (marks.includes(j) ? v : '?'),
            "mark('marks'," + j + ')',
            marks.includes(j),
          ),
        ),
      ) +
        noteV('Toque nas posições para conferir os fatores.') +
        noteV(
          n === 3
            ? 'Exclua o zero de todas as casas.'
            : 'O zero só pode aparecer depois da primeira casa. Os algarismos usados saem da lista.',
        ),
    )
  }
  if ((i === 4 && j === 2) || (i === 28 && j === 2)) {
    const n = i === 4 ? 12 : 6,
      pts = range(n).map((t) => [
        200 + 82 * Math.cos(rad((t * 360) / n)),
        95 + 82 * Math.sin(rad((t * 360) / n)),
      ])
    return panel(
      'Diagonais a partir de um vértice',
      svg(
        poly(pts.map((p) => p.join(',')).join(' '), blue) +
          join(n - 3, (j) => line(...pts[k], ...pts[(k + j + 2) % n], teal, 2)) +
          point(...pts[k], 6, pink),
      ) + noteV('Cada diagonal liga dois vértices não vizinhos.'),
      btn('Mudar vértice', 'edit({index:' + ((k + 1) % n) + '})'),
    )
  }
  if (i === 5 && [2, 5].includes(j)) {
    const [n, a, b] = j === 2 ? [1000, 2, 5] : [100, 3, 5]
    return panel(
      'Conte as interseções',
      calc(
        ['Múltiplos de ' + a, Math.floor(n / a)],
        ['Múltiplos de ' + b, Math.floor(n / b)],
        ['Divisíveis por ambos', Math.floor(n / (a * b))],
        ['Até', n],
      ) + noteV('Compare os dois primeiros grupos. Onde há repetição?'),
      toggleRow('index', ['Primeiro grupo', 'Segundo grupo', 'Ambos'], k) +
        noteV(
          'Exemplos · ' +
            range(5)
              .map((j) => [a, b, a * b][k] * (j + 1))
              .join(', '),
        ),
    )
  }
  if (i === 6 && j === 5) {
    const h = s.h ?? 1,
      w = s.w ?? 1
    return panel(
      'Escolha o tamanho do retângulo',
      svg(
        join(9, (t) =>
          box(
            110 + (t % 3) * 60,
            5 + Math.floor(t / 3) * 60,
            58,
            58,
            t % 3 < w && t < 3 * h ? blue : '#d3e1f1',
          ),
        ),
      ) + noteV('Posições possíveis · ' + (4 - w) + ' × ' + (4 - h)),
      row(step('w', 'Base', w, 1, 3), step('h', 'Altura', h, 1, 3)),
    )
  }
  if ((i === 8 && j === 2) || (i === 6 && j === 4)) {
    const n = i === 8 ? 6 : 10
    return panel(
      i === 8 ? 'Escolha as posições das fichas brancas' : 'Escolha as posições dos dois erros',
      vmGrid(
        n === 6 ? 3 : 5,
        range(n).map((j) =>
          btn(
            1 + j,
            "mark('marks'," + j + ')',
            marks.includes(j),
            marks.length >= 2 && !marks.includes(j) ? 'disabled' : '',
          ),
        ),
      ) +
        noteV(
          'Posições · ' +
            (marks
              .map((j) => 1 + j)
              .sort((a, b) => a - b)
              .join(' e ') || 'nenhuma'),
        ) +
        noteV('Trocar a ordem de seleção muda a sequência?'),
      btn('Limpar', 'edit({marks:[]})'),
    )
  }
  if ((i === 16 && [0, 2, 4, 7].includes(j)) || (i === 17 && [2, 4, 6, 7].includes(j)))
    return spatialModel(i, j)
  if (i === 18 && j === 2)
    return panel(
      'Fatores de 5 em 25!',
      vmGrid(
        5,
        range(25).map((n) => btn(n + 1, "mark('marks'," + n + ')', marks.includes(n))),
      ) + noteV('Marque os múltiplos de 5. Algum deles contém mais de um fator 5?'),
      btn('Limpar', 'edit({marks:[]})'),
    )
  if (i === 25 && j === 3)
    return panel(
      'Perímetros correspondentes',
      tri(10, 2.5, 2.5 * Math.sqrt(3)) + noteV('Compare as hipotenusas e simplifique a razão.'),
      step('factorDiv', 'Divisor', S.factorDiv ?? 1, 1, 5) +
        big(dec(10 / (S.factorDiv ?? 1)) + ' para ' + dec(25 / (S.factorDiv ?? 1))),
    )
  if (i === 25 && [1, 2, 4, 6].includes(j)) {
    const [a, b, c, unit] = {
      1: [4, 6, 10, 'm'],
      2: [10, 15, 4, ''],
      3: [10, 1, 25, ''],
      4: [1, 50000, 3, 'cm'],
      6: [10, 15, 24, 'cm'],
    }[j]
    const factor = s.factor ?? 1
    return panel(
      'Escalas equivalentes',
      calc(
        ['Referência', a + ' → ' + b],
        ['Meta', c + ' → ?'],
        ['Primeira medida', dec(a * factor) + ' ' + unit],
        ['Segunda medida', dec(b * factor) + ' ' + unit],
      ) + noteV('Ajuste as duas medidas pelo mesmo fator.'),
      row(
        num('factor', 'Fator', factor, 0.1, 5, 0.1),
        btn('− 0,1', 'edit({factor:' + Math.max(0.1, Math.round((factor - 0.1) * 10) / 10) + '})'),
        btn('+ 0,1', 'edit({factor:' + Math.min(5, Math.round((factor + 0.1) * 10) / 10) + '})'),
      ),
    )
  }
  if (i === 36 && [2, 6, 9].includes(j)) {
    if (j === 9)
      return tester(
        'Compare com a soma dos coeficientes',
        'x',
        0,
        -10,
        10,
        (t) => '2x² − 3x + 5 = ' + (2 * t * t - 3 * t + 5),
        'Em qual entrada cada potência de x vale 1?',
      )
    return j === 2
      ? panel(
          'Marque os produtos de raízes distintas',
          vmGrid(
            3,
            ['1 × 2', '1 × 3', '2 × 3'].map((label, t) =>
              btn(label, "mark('marks'," + t + ')', marks.includes(t)),
            ),
          ) + noteV('Pares selecionados · ' + marks.length),
        )
      : tester(
          'Produto das três raízes',
          'Produto das outras',
          1,
          -20,
          20,
          (t) => '2 × (' + t + ') = ' + 2 * t,
          'Compare com o oposto do termo constante do polinômio mônico.',
        )
  }
  if (i === 37 && [1, 2, 3, 4, 5, 7].includes(j)) {
    if (j === 3)
      return tester(
        'Procure divisores de 1.023',
        'Divisor',
        2,
        1,
        1023,
        (x) => 'Resto · ' + (1023 % x),
        'Experimente os divisores que aparecem nas alternativas.',
      )
    if (j === 4)
      return tester(
        'Fatores simétricos em torno de 1.000',
        'Distância',
        2,
        1,
        99,
        (x) => 1000 - x + ' × ' + (1000 + x) + ' = 1.000² − ' + x + '²',
        'Quanto falta para um milhão?',
      )
    if (j === 5)
      return tester(
        'Três inteiros consecutivos',
        'n',
        3,
        -40,
        40,
        (t) => '(' + (t - 1) + ') × (' + t + ') × (' + (t + 1) + ') = ' + (t ** 3 - t),
        'Procure um fator par e um múltiplo de 3.',
      )
    const a = s.ax ?? 3,
      b = s.bx ?? 4
    if (j === 1)
      return tester(
        'Quadrado de uma soma',
        'x + 1/x',
        3,
        2,
        12,
        (t) => t + '² = x² + 2 + 1/x²',
        'Qual parcela vem do produto de x pelo seu inverso?',
      )
    return panel(
      j === 7 ? 'Quadrado da diferença' : 'Cubo da soma',
      calc(
        ['a + b', a + b],
        ['ab', a * b],
        ...(j === 7
          ? [
              ['(a − b)²', (a - b) ** 2],
              ['a² − 2ab + b²', a * a - 2 * a * b + b * b],
            ]
          : [
              ['(a + b)³', (a + b) ** 3],
              ['a³ + b³', a ** 3 + b ** 3],
            ]),
      ),
      row(num('ax', 'a', a, -10, 10), num('bx', 'b', b, -10, 10)),
    )
  }
  if (
    (i === 40 && [2, 3, 5, 6].includes(j)) ||
    (i === 41 && [0, 1, 3, 4, 7].includes(j)) ||
    (i === 42 && j === 2)
  )
    return probabilityModel(i, j)
  if (i === 45 && [0, 1, 2, 3, 5, 7].includes(j)) {
    const [first, r, n] = {
      0: [3, 2, 8],
      1: [2, 2, 4],
      2: [1, 2, 10],
      3: [100, 2, 9],
      5: [1, 3, 3],
      7: [2, 3, 3],
    }[j]
    const a = s.startAt ?? first,
      b = s.ratioAt ?? r
    return panel(
      'PG · ' + n + ' termos',
      sequenceArt(a, a * b, n, 'pg', b) +
        noteV(
          j === 3
            ? 'O primeiro termo corresponde à hora zero.'
            : 'Compare a posição com o número de multiplicações.',
        ),
      row(num('startAt', '1º termo', a, 1, 100), num('ratioAt', 'Razão', b, 1, 4)),
    )
  }
  if (i === 14 && j === 9)
    return tester(
      'Substitua y por x²',
      'x',
      0,
      -4,
      4,
      (t) => 'y = ' + t * t + '　 y² − 5y + 4 = ' + (t ** 4 - 5 * t * t + 4),
      'Compare entradas opostas. Cada y positivo dá quantos valores reais de x?',
    )
  if (t === 'multiplicar-decompor') {
    const [a, b] = numbers(),
      w = 290 / a,
      h = 146 / b,
      values = [
        [0, 0, 20, 10],
        [20, 0, a - 20, 10],
        [0, 10, 20, b - 10],
        [20, 10, a - 20, b - 10],
      ]
    return panel(
      'Reconstrua o retângulo por partes',
      svg(
        values
          .map(
            ([x, y, u, v], k) =>
              box(
                55 + x * w,
                22 + y * h,
                w * u - 3,
                h * v - 3,
                marks.includes(k) ? teal : '#c3d7f6',
              ) + txt(55 + (x + u / 2) * w, 28 + (y + v / 2) * h, letters[k]),
          )
          .join(''),
      ) +
        vmGrid(
          2,
          values.map(([, , u, v], k) =>
            btn(letters[k] + ' · ' + u + ' × ' + v, "mark('marks'," + k + ')', marks.includes(k)),
          ),
        ) +
        noteV('Subtotal · ' + sum(marks.map((k) => values[k][2] * values[k][3]))),
    )
  }
  if (t === 'calendario') {
    const m = 585 + (s.time ?? 0),
      a = rad((m % 60) * 6 - 90),
      b = rad((m % 720) / 2 - 90)
    return panel(
      'Acompanhe a passagem da hora',
      svg(
        circle(200, 94, 85, blue) +
          join(12, (n) =>
            txt(200 + 69 * Math.sin(rad(n * 30)), 99 - 69 * Math.cos(rad(n * 30)), n || 12),
          ) +
          line(200, 94, 200 + 42 * Math.cos(b), 94 + 42 * Math.sin(b), blue, 6) +
          line(200, 94, 200 + 59 * Math.cos(a), 94 + 59 * Math.sin(a), pink, 4) +
          point(200, 94),
      ) +
        noteV(
          Math.floor(m / 60) +
            'h' +
            String(m % 60).padStart(2, '0') +
            ' · ' +
            (m - 585) +
            ' min desde 9h45',
        ),
      row(
        ...[-15, -5, 5, 15, 30].map((t) =>
          btn(
            (t > 0 ? '+' : '') + t + ' min',
            'edit({time:' + (m - 585 + t) + '})',
            false,
            m + t < 585 || m + t > 765 ? 'disabled' : '',
          ),
        ),
      ),
    )
  }
}
function spatialModel(i, j) {
  const s = S
  if (i === 17 && j === 7) {
    const n = s.lvl ?? 6,
      x = n * 8,
      y = 171 - 12 * n
    return panel(
      'Altura da água no cone',
      svg(
        poly('200,171 104,27 296,27', blue) +
          poly('200,171 ' + (200 - x) + ',' + y + ' ' + (200 + x) + ',' + y, teal) +
          line(200, y, 200, 171, pink) +
          txt(326, 95, 'h = 12'),
      ) + noteV('Altura relativa · ' + n + '/12　 Raio relativo · ' + n + '/12'),
      step('lvl', 'Água', n, 1, 12),
    )
  }
  if (i === 17 && j === 6) {
    const n = s.layers ?? 1
    return panel(
      'Camadas de cubos de 2 cm',
      blocks(5, 5, n) + noteV('Em cada aresta cabem 10 ÷ 2 cubos.'),
      step('layers', 'Camadas', n, 1, 5),
    )
  }
  if (i === 17 && j === 4)
    return panel(
      'Caixa de 2 m × 1,5 m × 1 m',
      blocks(4, 3, 2) + noteV('Cada cubo tem aresta de 0,5 m.'),
      btn(s.u ? 'Usar metros' : 'Usar centímetros', 'edit({u:!S.u})', s.u) +
        noteV(s.u ? '200 × 150 × 100 cm' : '2 × 1,5 × 1 m'),
    )
  if (j === 4 || i === 17) {
    const h = i === 17 ? 10 : 5,
      top = i === 17 ? 200 : 211
    return panel(
      'Pirâmide de base quadrada',
      svg(
        poly('84,137 185,174 311,129 211,102', teal) +
          poly('84,137 185,174 ' + top + ',18', blue) +
          poly('185,174 311,129 ' + top + ',18', blue) +
          line(top, 18, i === 17 ? 200 : 134, i === 17 ? 136 : 156, pink, 3) +
          (i === 17 ? txt(214, 92, h) : txt(145, 87, h)) +
          txt(260, 170, 6),
      ) +
        noteV(
          i === 17
            ? 'A altura liga o vértice ao plano da base.'
            : 'O segmento rosa é a altura da face lateral.',
        ),
      btn(s.show ? 'Ocultar medidas' : 'Examinar partes', 'edit({show:!S.show})') +
        (s.show
          ? noteV(
              i === 17
                ? 'Base · 6 × 6　 altura · 10'
                : 'Quatro triângulos de base 6 e altura 5, mais a base quadrada.',
            )
          : ''),
    )
  }
  const a = j === 2 ? 2 : j === 0 ? 5 : 3,
    b = j === 2 ? 3 : a,
    h = j === 2 ? 4 : a,
    p = s.pair ?? 0
  return panel(
    'Bloco de ' + a + ' × ' + b + ' × ' + h,
    blocks(a, b, h) +
      noteV('Examine um par de faces opostas.') +
      big(['2 × ' + a + ' × ' + b, '2 × ' + b + ' × ' + h, '2 × ' + a + ' × ' + h][p]),
    toggleRow('pair', ['Bases', 'Laterais', 'Frente e fundo'], p),
  )
}
function probabilityModel(i, j) {
  const s = S,
    m = s.marks || []
  if (i === 40 && j === 5)
    return panel(
      'Setores equiprováveis',
      vmGrid(
        4,
        range(8).map((t) => btn(t + 1, "mark('marks'," + t + ')', m.includes(t))),
      ) + noteV('Marque os primos · ' + m.length + ' de 8'),
    )
  if (i === 40 && j === 6)
    return panel(
      'Dezenas e unidades',
      vmGrid(
        5,
        range(10).map((t) => btn(t, 'edit({ten:' + t + '})', s.ten === t)),
      ) +
        noteV('Primeiro dígito · ' + (s.ten ?? 'escolha acima')) +
        noteV(
          s.ten != null
            ? range(10)
                .map((t) => (t === s.ten ? '<b>[' + t + t + ']</b>' : '' + s.ten + t))
                .join('　')
            : 'Qual unidade repete a dezena?',
        ),
    )
  if (i === 40 && j === 3)
    return panel(
      'Reis e copas',
      calc(['Reis', 4], ['Copas', 13]) +
        noteV('Quantos reis já estão entre as copas?') +
        noteV('Cartas contadas · ' + (17 - (s.over ?? 0))),
      step('over', 'Sobreposição', s.over ?? 0, 0, 4),
    )
  if (i === 41 && j === 1)
    return panel(
      'Teste o evento complementar',
      big('12/12 × 11/12 × 10/12') +
        noteV('Aniversários em meses distintos') +
        noteV(s.more ? 'Compare esse produto com 1.' : 'Considere uma pessoa por vez.'),
      btn('Calcular produto', 'edit({more:true})') + (s.more ? big(dec((11 * 10) / 144)) : ''),
    )
  if (i === 41 && j === 3)
    return tester(
      'Acertos independentes',
      'Questões',
      1,
      1,
      4,
      (n) => '1 / 5<sup>' + n + '</sup>',
      'Cada questão tem cinco alternativas e uma correta.',
    )
  const [x, y, name] =
    i === 42
      ? [4, 3, ['Vermelha', 'Azul']]
      : i === 40
        ? [5, 3, ['Vermelha', 'Azul']]
        : j === 4
          ? [4, 48, ['Ás', 'Outra carta']]
          : j === 0
            ? [6, 4, ['Menina', 'Menino']]
            : [4, 2, ['Branca', 'Preta']]
  const k = s.firstDraw ?? 0
  return panel(
    i === 40 ? 'Uma retirada' : 'Retiradas sem reposição',
    calc([name[0], x - Number(k === 1)], [name[1], y - Number(k === 2)]) +
      noteV('Restam ' + (x + y - Number(!!k)) + ' possibilidades.'),
    toggleRow('firstDraw', ['Início', ...name], k),
  )
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, stored, completed } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = get('readagain').hidden = !narracao
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  port.onmessage = (event) => result(event.data)
  menu()
})
// —— Quadros das rodadas novas. Cada um lê os números da pergunta. ——
const quadros = {
  porExtenso: ([m, e]) =>
    testar(
      'Cada vez 10 leva a vírgula uma casa',
      'Expoente',
      2,
      2,
      12,
      (k) =>
        big(milhar(m * 10 ** k)) +
        linhas(
          [
            milhar(m) + ' × 10' + sobrescrito(k),
            'tem ' + String(Math.round(m * 10 ** k)).length + ' algarismos',
          ],
          ['Na pergunta, o expoente é', e],
        ),
      1,
      false,
    ),
  divideCientifica: ([a, x, b, y]) =>
    revela(
      'Separe os números das potências de 10',
      ['Parte', 'Conta'],
      [
        ['Números', milhar(b) + ' ÷ ' + milhar(a) + ' = ' + milhar(b / a)],
        ['Expoentes', neg(y) + ' − ' + (x < 0 ? '(' + neg(x) + ')' : x) + ' = ' + neg(y - x)],
        [
          'Junto',
          milhar(b / a) + ' × 10' + sobrescrito(y - x) + ' = ' + milhar((b / a) * 10 ** (y - x)),
        ],
      ],
    ),
  multiplicaCientifica: ([a, x, b, y]) =>
    revela(
      'Separe os números das potências de 10',
      ['Parte', 'Conta'],
      [
        ['Números', a + ' × ' + b + ' = ' + a * b],
        [
          'Potências',
          '10' + sobrescrito(x) + ' × 10' + sobrescrito(y) + ' = 10' + sobrescrito(x + y),
        ],
        ['Ajuste', a * b + ' = ' + milhar((a * b) / 10) + ' × 10. O expoente fica ' + (x + y + 1)],
      ],
    ),
  tiraCientifica: ([a, x, b, y]) =>
    revela(
      'Escreva os dois por inteiro',
      ['Número', 'Por inteiro'],
      [
        [milhar(a) + ' × 10' + sobrescrito(x), milhar(a * 10 ** x)],
        [milhar(b) + ' × 10' + sobrescrito(y), milhar(b * 10 ** y)],
        ['Diferença', milhar(Math.round(a * 10 ** x - b * 10 ** y))],
      ],
    ),
  significativos: () => {
    const ds = [...D.medida]
    return panel(
      'Marque os algarismos que contam',
      row(ds.map((d, i) => (d === ',' ? big(',') : select('marks', i, d))).join('')) +
        linhas(
          ['Marcados', (S.marks || []).length],
          'Zero que só marca o lugar da vírgula não conta.',
        ),
    )
  },
  queda: ([a, b]) =>
    testar(
      'Tire uma parte dos ' + a + '%',
      'Queda (%)',
      0,
      0,
      100,
      (x) =>
        cols(
          [a, Number((a - (a * x) / 100).toFixed(2)), b],
          ['Antes', '− ' + x + '%', 'Depois'],
          1,
        ),
      5,
    ),
  quadradoMenos: ([n, m]) => {
    const k = S.k ?? 0,
      d = m - n
    return panel(
      'Um quadrado de ' + m + ' sem as beiradas',
      svg(
        box(115, 6, 170, 170, teal) +
          (k > 0 ? box(265, 6, 20, 170, pink) : '') +
          (k > 1 ? box(115, 156, 170, 20, pink) + box(265, 156, 20, 20, gold) : ''),
      ) +
        linhas(
          k === 0
            ? [m + ' × ' + m, milhar(m * m)]
            : k === 1
              ? ['Saiu uma faixa', '− ' + m * d]
              : ['Saíram duas faixas', '− ' + 2 * m * d],
          k > 1 ? 'O canto amarelo saiu duas vezes: devolva ' + d * d + '.' : '',
        ),
      toggleRow('k', ['Inteiro', 'Uma faixa', 'Duas faixas'], k),
    )
  },
  somaDiferenca: () => {
    const [m, d] = D.meio
    return revela(
      'Os dois ficam à mesma distância de ' + m,
      ['Parte', 'Conta'],
      [
        ['O quadrado do meio', m + ' × ' + m + ' = ' + milhar(m * m)],
        ['O quadrado da distância', d + ' × ' + d + ' = ' + d * d],
        ['A diferença', milhar(m * m - d * d)],
      ],
    )
  },
  produtoTabela: () => {
    const { a, b, q } = D.tabela,
      k = S.k ?? 0
    return panel(
      'Cada parte vezes cada parte',
      tabelaDe(
        ['×', ...b],
        a.map((l, i) => [l, ...q[i].map((v, j) => (k || i === j ? v : '·'))]),
      ) + linhas(k ? (D.frase ?? 'Junte as partes que têm só um x.') : 'Faltam duas partes.'),
      btn(k ? 'Esconder' : 'Completar a tabela', 'edit({k:' + (k ? 0 : 1) + '})', !!k),
    )
  },
  doisQuadrados: ([a, b, m]) =>
    testar(
      'Compare os dois quadrados',
      'x',
      1,
      1,
      10,
      (x) =>
        svg(
          box(70, 160 - (x + a) * 9, (x + a) * 9, (x + a) * 9, teal) +
            box(240, 160 - (x - b) * 9, (x - b) * 9, (x - b) * 9, gold) +
            txt(110, 180, 'lado ' + (x + a)) +
            txt(270, 180, 'lado ' + (x - b)),
        ) + linhas(['Diferença das áreas', (x + a) ** 2 - (x - b) ** 2 + ' · meta ' + m]),
    ),
  cicloRestos: ([b, d, n]) =>
    testar(
      'Multiplique por ' + b + ' e guarde só o resto por ' + d,
      'Expoente',
      1,
      1,
      Math.min(n, 9),
      (k) =>
        row(
          range(k)
            .map((i) => chip(i + 1 === n ? fecha(b ** (i + 1) % d) : b ** (i + 1) % d))
            .join(''),
        ) +
        linhas(
          ['Expoente ' + k, k === n ? fecha('resto ' + (b ** k % d)) : 'resto ' + (b ** k % d)],
          n > 9 ? 'Quando o 1 aparece, a lista recomeça.' : '',
        ),
      1,
      false,
    ),
  somaRestos: ([a, d, b]) => {
    const p = S.a ?? 0,
      q = S.b ?? 0
    return panel(
      'Invente dois números assim',
      linhas(
        ['Primeiro', p + ' × ' + d + ' + ' + a + ' = ' + (p * d + a)],
        ['Segundo', q + ' × ' + d + ' + ' + b + ' = ' + (q * d + b)],
        ['Soma', p * d + a + q * d + b],
      ),
      regua('a', 'Grupos no 1º', p, 0, 12) + regua('b', 'Grupos no 2º', q, 0, 12),
    )
  },
  tresRestos: () =>
    testar('Olhe os três restos', 'Número', 2, 2, 62, (n) =>
      tabelaDe(
        ['Divisão', 'Resto'],
        D.ds.map((d) => ['por ' + d, n % d]),
      ),
    ),
  semaforo: ([a, b, c, t]) =>
    testar(
      'Tire os ciclos inteiros',
      'Ciclos',
      0,
      0,
      Math.floor(t / (a + b + c)),
      (k) =>
        svg(
          fitaPartes([
            [a, 'verde ' + a, teal],
            [b, b, gold],
            [c, 'vermelho ' + c, pink],
          ]),
        ) + linhas([t + ' − ' + k + ' × ' + (a + b + c), t - k * (a + b + c) + ' segundos']),
      1,
      false,
    ),
  casaPeriodica: ([, , , casa]) =>
    testar(
      'Tire os grupos inteiros',
      'Grupos de ' + D.grupo.length,
      0,
      0,
      Math.floor(casa / D.grupo.length),
      (k) =>
        row([...D.grupo].map((x) => chip(x)).join('')) +
        linhas([
          casa + ' − ' + k + ' × ' + D.grupo.length,
          'faltam ' + (casa - k * D.grupo.length) + ' casas',
        ]),
      1,
      false,
    ),
  saltosRoda: ([n, , , p]) =>
    testar(
      'Pule de ' + p + ' em ' + p,
      'Pulos',
      0,
      0,
      n,
      (k) =>
        relogioDe(
          n,
          range(k).map((i) => [(i * p) % n, ((i + 1) * p) % n]),
          [(k * p) % n],
        ) + linhas(['Está no ponto', (k * p) % n]),
    ),
  voltasJuntas: ([a, b]) =>
    testar('Conte as voltas da mais rápida', 'Voltas', 1, 0, 10, (k) =>
      linhas(
        ['Tempo', k * a + ' segundos'],
        [
          'Voltas da mais lenta',
          Math.floor((k * a) / b) + ((k * a) % b ? ' e mais um pedaço' : ', certinho'),
        ],
      ),
    ),
  piscam: (v) =>
    testar(
      'Procure um tempo que serve para todas',
      'Segundos',
      2,
      2,
      120,
      (t) =>
        tabelaDe(
          ['Luz', 'Pisca aos ' + t + ' s?'],
          v.map((x) => ['a cada ' + x, t % x ? 'não' : 'sim']),
        ),
      2,
    ),
  toques: ([a, b, m]) => {
    const g = D.passo
    return testar('O 1º toque é agora', 'Toque nº', 1, 1, Math.floor((m * 60) / g) + 3, (k) =>
      linhas(
        ['Acontece aos', (k - 1) * g + ' segundos'],
        ['10 minutos são', m * 60 + ' segundos'],
        (k - 1) * g > m * 60
          ? 'Este já passou.'
          : 'a cada ' + a + ' e a cada ' + b + ', juntos a cada ' + g,
      ),
    )
  },
  maosDadas: ([n, g]) =>
    testar(
      'Cada linha usa duas mãos',
      'Pessoas',
      4,
      4,
      9,
      (k) =>
        tresCada(k) +
        linhas(
          ['Mãos ao todo', k + ' × ' + g + ' = ' + k * g],
          ['Apertos', milhar((k * g) / 2)],
          k % 2 ? 'Uma pessoa ficou com 2 apertos.' : 'Todas têm ' + g + '.',
        ),
      1,
      false,
    ),
  porGrupo: ([m, c, g]) =>
    testar(
      'São ' + m / g + ' grupos de ' + g + ' mil',
      'Casos em cada grupo',
      1,
      0,
      60,
      (x) =>
        svg(fitaPartes(range(m / g).map(() => [1, x]))) +
        linhas(['Total', (m / g) * x + ' · meta ' + c]),
    ),
  litros: ([a, b, d, e]) =>
    revela(
      'Quanto gasta em cada trecho?',
      ['Trecho', 'Litros'],
      [
        ['Cidade', d + ' ÷ ' + a + ' = ' + d / a],
        ['Estrada', e + ' ÷ ' + b + ' = ' + e / b],
        ['Ao todo', d / a + e / b],
      ],
    ),
  kmPorLitro: ([d, l]) =>
    testar(
      'Teste quantos km por litro',
      'km por litro',
      12,
      10,
      16,
      (x) => cols([Number((x * l).toFixed(1)), d], [l + ' litros', 'Viagem'], 0),
      0.5,
      false,
    ),
  sobeDesce: ([a, b]) =>
    revela(
      'Comece com 100',
      ['Momento', 'Valor'],
      [
        ['Começo', 100],
        ['Subiu ' + a + '%', 100 + a],
        ['Caiu ' + b + '% de ' + (100 + a), milhar((100 + a) * (1 - b / 100))],
      ],
    ),
  idaVolta: ([a, b]) => {
    const d = (a * b) / mdc(a, b)
    return revela(
      'Imagine um caminho de ' + d + ' km',
      ['Trecho', 'Tempo'],
      [
        ['Ida, a ' + a + ' km/h', d / a + ' horas'],
        ['Volta, a ' + b + ' km/h', d / b + ' horas'],
        ['Tudo: ' + 2 * d + ' km', d / a + d / b + ' horas'],
        ['Em cada hora', (2 * d) / (d / a + d / b) + ' km'],
      ],
    )
  },
  misturaDois: () => {
    const [l, p, q, alvo] = D.ns
    return testar(D.cap, D.nome, 0, 0, 20, (x) => {
      const bom = (l * p) / 100 + (x * q) / 100
      return (
        svg(
          fitaPartes([
            [bom, D.partes[0] + ' ' + milhar(Number(bom.toFixed(2))), gold],
            [l + x - bom, D.partes[1] + ' ' + milhar(Number((l + x - bom).toFixed(2))), blue],
          ]),
        ) +
        linhas([
          'Parte de ' + D.partes[0],
          milhar(Number(((bom / (l + x)) * 100).toFixed(1))) + '% · meta ' + alvo + '%',
        ])
      )
    })
  },
  poderCompra: ([a, b]) =>
    revela(
      'Comece com 100 reais',
      ['O que muda', 'Valor'],
      [
        ['Salário, + ' + a + '%', 100 + a],
        ['A mesma compra, + ' + b + '%', 100 + b],
        [
          'Quanto da compra cabe',
          100 + a + ' ÷ ' + (100 + b) + ' = ' + milhar((100 + a) / (100 + b)),
        ],
        ['Perdeu', milhar(100 - ((100 + a) / (100 + b)) * 100) + '%'],
      ],
    ),
  malas: ([lim, a, b, c]) =>
    revela(
      'Tudo em gramas',
      ['Peso', 'Gramas'],
      [
        [milhar(a) + ' kg', milhar(a * 1000)],
        [milhar(b) + ' kg', milhar(b * 1000)],
        ['A de ' + milhar(c) + ' g', milhar(c)],
        ['Limite de ' + lim + ' kg', milhar(lim * 1000)],
        ['Passou', milhar(a * 1000 + b * 1000 + c - lim * 1000)],
      ],
    ),
  cabemFotos: ([f, t, , mb]) =>
    revela(
      'Tudo em MB',
      ['O quê', 'MB'],
      [
        ['1 TB', milhar(mb)],
        [t + ' TB', milhar(t * mb)],
        ['Fotos de ' + f + ' MB', milhar((t * mb) / f)],
      ],
    ),
  velocidadeVideo: ([h, m, v]) =>
    testar(
      'Em 1 minuto de relógio passam ' + milhar(v) + ' de vídeo',
      'Minutos',
      60,
      0,
      140,
      (x) => cols([Number((x * v).toFixed(2)), h * 60 + m], ['Já passou', 'Vídeo'], 0),
      4,
    ),
  gotas: ([, , g, , l]) =>
    revela(
      'Um passo por vez',
      ['Conta', 'Valor'],
      [
        ['Segundos em 1 dia', '24 × 3.600 = 86.400'],
        ['mL', '86.400 ÷ ' + g + ' = ' + milhar(86400 / g)],
        ['Litros', milhar(86400 / g / 1000)],
      ],
    ),
  voo: ([a, b, c, d, f]) => {
    const h = (m) => Math.floor((m / 60) % 24) + 'h' + String(m % 60).padStart(2, '0'),
      s = a * 60 + b,
      v = c * 60 + d
    return revela(
      'Um passo por vez',
      ['Momento', 'Relógio'],
      [
        ['Saída', h(s)],
        ['Chegada, na hora da saída', h(s + v)],
        ['Chegada, na hora de lá', h(s + v + f * 60)],
      ],
    )
  },
  giroTerra: ([v, h]) =>
    testar('Cada hora gira o mesmo tanto', 'Graus por hora', 5, 0, 30, (x) =>
      linhas([h + ' × ' + x + '°', h * x + '° · meta ' + v + '°']),
    ),
  fuso: ([g, , d]) =>
    testar(
      'Ande de hora em hora',
      'Horas',
      0,
      0,
      12,
      (x) =>
        relogioDe(24, [[0, x]], [0, x]) +
        linhas([x + ' × ' + g + '°', x * g + '° · meta ' + d + '°']),
    ),
  hectares: ([a, b, , ha]) =>
    revela(
      'Área em m², depois em hectares',
      ['O quê', 'Valor'],
      [
        ['Terreno', a + ' × ' + b + ' = ' + milhar(a * b) + ' m²'],
        ['1 hectare', milhar(ha) + ' m²'],
        ['Hectares', milhar((a * b) / ha)],
      ],
    ),
  mapaCm: ([, e, km]) =>
    revela(
      'Tudo em centímetros',
      ['O quê', 'Centímetros'],
      [
        [km + ' km', milhar(km * 100000)],
        ['1 cm do mapa vale', milhar(e)],
        ['No mapa', milhar((km * 100000) / e)],
      ],
    ),
  plantaArea: ([, e, a]) =>
    revela(
      'A escala vale para os dois lados',
      ['Na planta', 'De verdade'],
      [
        ['1 cm', e / 100 + ' m'],
        ['1 cm por 1 cm', e / 100 + ' m por ' + e / 100 + ' m'],
        [a + ' cm²', milhar(a * (e / 100) ** 2) + ' m²'],
      ],
    ),
  areaAmplia: ([z]) =>
    testar(
      'Quantas figuras de antes cabem na nova?',
      'Vezes',
      1,
      1,
      5,
      (k) =>
        svg(
          range(k)
            .map((y) =>
              range(k)
                .map((x) =>
                  box(
                    200 - k * 16 + x * 32,
                    94 - k * 16 + y * 32,
                    30,
                    30,
                    x || y ? '#b4c9ea' : teal,
                  ),
                )
                .join(''),
            )
            .join(''),
        ) +
        linhas(
          ['Lado', k + (k > 1 ? ' vezes' : ' vez')],
          ['Área', k === z ? fecha(k * k + ' vezes') : k * k + (k > 1 ? ' vezes' : ' vez')],
        ),
      1,
      false,
    ),
  jurosDois: ([c, p, n]) =>
    testar(
      'Os dois jeitos de render',
      'Meses',
      0,
      0,
      n,
      (k) =>
        cols(
          [c + (c * p * k) / 100, Math.round(c * (1 + p / 100) ** k)],
          ['Simples', 'Sobre juros'],
          1,
        ) +
        linhas(
          'Simples: sempre ' + p + '% de ' + milhar(c),
          k > 1 ? 'Sobre juros: ' + p + '% do que já tem' : '',
        ),
      1,
      false,
    ),
  listaPassos: () =>
    testar(
      D.cap,
      'Lugar na lista',
      1,
      1,
      D.lista.length,
      (k) =>
        row(
          D.lista
            .slice(0, k)
            .slice(-7)
            .map((v, i, a) =>
              chip(i + 1 === a.length && k === D.lugar ? fecha(milhar(v)) : milhar(v)),
            )
            .join(''),
        ) +
        linhas(
          ['Lugar ' + k, k === D.lugar ? fecha(milhar(D.lista[k - 1])) : milhar(D.lista[k - 1])],
          D.pe,
        ),
      1,
      false,
    ),
  primeiroNegativo: ([a, r]) =>
    testar(
      'Tire ' + r + ' de cada vez',
      'Número de vezes',
      0,
      0,
      20,
      (k) =>
        retaDe(-20, 100, [[Math.max(-20, a - r * k), milhar(a - r * k)]], 20) +
        linhas([a + ' − ' + k + ' × ' + r, neg(a - r * k)], 'É o ' + (k + 1) + 'º termo.'),
    ),
  escada: ([n]) =>
    testar(
      'Os jeitos de subir',
      'Degraus',
      1,
      1,
      n,
      (k) => {
        const f = [1, 1]
        for (let i = 2; i <= n; i++) f.push(f[i - 1] + f[i - 2])
        return (
          svg(
            range(k)
              .map((i) =>
                box(200 - (k * 44) / 2 + i * 44, 170 - (i + 1) * 24, 44, (i + 1) * 24, teal),
              )
              .join(''),
          ) +
          linhas(
            [
              k + (k > 1 ? ' degraus' : ' degrau'),
              k === n ? fecha(f[k] + ' jeitos') : f[k] + (f[k] > 1 ? ' jeitos' : ' jeito'),
            ],
            k > 2 ? 'O último passo vem do degrau ' + (k - 1) + ' ou do ' + (k - 2) + '.' : '',
          )
        )
      },
      1,
      false,
    ),
  entreQuadrados: ([n]) =>
    testar(
      'Procure a área mais perto de ' + n,
      'Lado',
      5,
      5,
      9,
      (x) =>
        svg(box(200 - x * 9, 175 - x * 18, x * 18, x * 18, teal)) +
        linhas(['Área', x + ' × ' + x + ' = ' + x * x + ' · meta ' + n]),
    ),
  tiraDaRaiz: ([n, d]) =>
    testar('Procure um quadrado que divide ' + n, 'Número', 1, 1, 7, (k) =>
      linhas(
        [k + ' × ' + k, k * k],
        [n + ' ÷ ' + k * k, n % (k * k) ? 'não dá certo' : 'dá ' + n / (k * k)],
        'Queremos que sobre √' + d + '.',
      ),
    ),
  expoenteFracao: () => {
    const [b, n, d, r] = D.ns
    return revela(
      'O número de baixo é a raiz',
      ['Parte', 'Conta'],
      [
        ['Raiz ' + ['', '', 'quadrada', 'cúbica', 'quarta'][d] + ' de ' + b, r],
        ['Elevar a ' + n, Array(n).fill(r).join(' × ') + ' = ' + r ** n],
      ],
    )
  },
  raizDecimal: ([alvo]) =>
    testar(
      'Teste um lado',
      'Lado',
      0.1,
      0,
      1,
      (x) => linhas([milhar(x) + ' × ' + milhar(x), milhar(x * x) + ' · meta ' + milhar(alvo)]),
      0.1,
    ),
  cubos: ([alvo]) =>
    testar('Teste um número', 'Número', 0, -5, 5, (x) =>
      linhas([
        (x < 0 ? '(' + neg(x) + ')' : x) + ' três vezes',
        neg(x ** 3) + ' · meta ' + neg(alvo),
      ]),
    ),
  semRaizEmbaixo: () => {
    const k = S.k ?? 0
    return panel(
      'Multiplique em cima e embaixo por √2',
      linhas(
        ['Em cima', k ? '1 × √2 = √2' : '1'],
        ['Embaixo', k ? '√2 × √2 = ' + fecha(2) : '√2'],
        k ? 'A fração vale o mesmo: √2 ÷ √2 é 1.' : '',
      ),
      toggleRow('k', ['Antes', '× √2'], k),
    )
  },
  elevaDois: ([a, b]) =>
    revela(
      'Eleve os dois lados ao quadrado',
      ['Lado', 'Ao quadrado'],
      [
        ['√x', 'x'],
        [a + '√' + b, a + ' × ' + a + ' × √' + b + ' × √' + b],
        ['x', a * a + ' × ' + b + ' = ' + a * a * b],
      ],
    ),
  escalaDez: () => {
    const { de, ate, passo, nome, meta } = D.escala
    return testar(
      D.cap,
      nome,
      de,
      Math.min(de, ate),
      Math.max(de, ate),
      (x) => {
        const k = Math.abs(x - de) / passo
        return (
          svg(
            fitaPartes(
              range(Math.abs(ate - de) / passo).map((i) => [
                1,
                i < k ? '× 10' : '',
                i < k ? teal : '#d5dbe8',
              ]),
            ),
          ) +
          linhas([
            meta,
            x === ate
              ? fecha(milhar(10 ** k) + ' vezes')
              : k
                ? milhar(10 ** k) + ' vezes'
                : 'igual',
          ])
        )
      },
      passo,
      false,
    )
  },
  corrida: ([f, p, t]) =>
    testar('Teste a distância', 'Quilômetros', 10, 0, 50, (x) =>
      cols([f + p * x, t], ['Com ' + x + ' km', 'Pago'], 0),
    ),
  cabecasPes: () => {
    const [a, pa, pb, t] = D.ns
    return testar(D.cap, D.nome, 4, 0, 23, (x) =>
      D.tira
        ? linhas(
            [pa + ' × ' + x, pa * x],
            [pb + ' × (' + x + ' − ' + a + ')', neg(pb * (x - a))],
            ['Soma', neg(pa * x + pb * (x - a)) + ' · meta ' + t],
          )
        : linhas(
            [pa + ' × ' + x, pa * x],
            [pb + ' × ' + (a - x), pb * (a - x)],
            ['Soma', pa * x + pb * (a - x) + ' · meta ' + t],
          ),
    )
  },
  doisPratos: () => {
    const [a, b, c, d] = D.ns,
      f = (m, n) => (m === 1 ? '' : m) + 'n' + (n < 0 ? ' − ' + -n : ' + ' + n)
    return testar('Os dois lados precisam ficar iguais', 'n', 4, 0, 20, (x) =>
      cols([a * x + b, c * x + d], [f(a, b), f(c, d)], 0),
    )
  },
  somaFracoes: ([, d, , e, t]) =>
    testar('Teste um valor para x', 'x', 1, 0, 12, (x) =>
      linhas(
        ['(x − 1) ÷ ' + d, milhar(Number(((x - 1) / d).toFixed(2)))],
        ['(x + 1) ÷ ' + e, milhar(Number(((x + 1) / e).toFixed(2)))],
        ['Soma', milhar(Number(((x - 1) / d + (x + 1) / e).toFixed(2))) + ' · meta ' + t],
      ),
    ),
  idades: () => {
    const [m, k, d] = D.ns
    return testar('Teste a idade do filho', 'Filho hoje', 8, 0, 30, (x) =>
      tabelaDe(
        ['', 'Mãe', 'Filho'],
        [
          ['Hoje', m * x, x],
          ['Em ' + k + ' anos', m * x + k, x + k],
          [d + ' vezes o filho', m * x + k === d * (x + k) ? 'sim' : 'não', d * (x + k)],
        ],
      ),
    )
  },
  tresPares: ([a, b, c]) =>
    testar(
      'Some os três pares',
      'x',
      1,
      0,
      10,
      (x) =>
        linhas(
          ['y', a + ' − ' + x + ' = ' + neg(a - x)],
          ['z', c + ' − ' + x + ' = ' + neg(c - x)],
          ['y + z', neg(a + c - 2 * x) + ' · meta ' + b],
          'Cada letra aparece em duas somas.',
        ),
      1,
      false,
    ),
  correnteza: ([d, a, b]) =>
    testar('O barco sozinho faz ' + (d / a + d / b) / 2 + ' km/h', 'Rio, em km/h', 0, 0, 6, (x) => {
      const v = (d / a + d / b) / 2
      return linhas(
        ['A favor, em ' + a + ' h', (v + x) * a + ' km'],
        ['Contra, em ' + b + ' h', (v - x) * b + ' km'],
        'Os dois caminhos têm ' + d + ' km.',
      )
    }),
  duasCompras: () => {
    const [a, b, t, c, d, u] = D.ns
    return testar('Teste o preço do caderno', 'Caderno (R$)', 4, 0, 16, (x) => {
      const y = (t - a * x) / b
      return linhas(
        ['1ª compra pede caneta de', emReais(y)],
        ['2ª compra daria', emReais(c * x + d * y) + ' · meta ' + emReais(u)],
      )
    })
  },
  faixasPreco: ([lim, p, q, x]) =>
    revela(
      'Separe os ' + x + ' m³ em duas faixas',
      ['Faixa', 'Conta'],
      [
        ['Até ' + lim, lim + ' × ' + p + ' = ' + lim * p],
        ['Acima de ' + lim, x - lim + ' × ' + q + ' = ' + (x - lim) * q],
        ['Total', lim * p + (x - lim) * q],
      ],
      svg(
        fitaPartes(
          [
            [lim, lim + ' m³', teal],
            [x - lim, x - lim + ' m³', gold],
          ],
          90,
          56,
        ),
      ),
    ),
  faixasVolta: ([lim, p, q, t]) =>
    testar('Teste o consumo', 'm³', 10, 0, 30, (x) => {
      const v = Math.min(x, lim) * p + Math.max(0, x - lim) * q
      return cols([v, t], ['Com ' + x + ' m³', 'Conta'], 0)
    }),
  estaciona: () => {
    const [p, q] = D.ns
    return testar(
      'Cada hora começada conta inteira',
      'Horas cobradas',
      1,
      1,
      6,
      (k) =>
        svg(
          fitaPartes([
            ...range(k).map((i) => [1, 'R$ ' + (i ? q : p), i ? blue : teal]),
            ...range(6 - k).map(() => [1, '', '#d5dbe8']),
          ]),
        ) + linhas(['Vale até', k + ' h'], ['Conta', p + ' + ' + (k - 1) + ' × ' + q]),
      1,
      false,
    )
  },
  duasRegras: () =>
    testar(
      'Qual regra vale para este x?',
      'x',
      0,
      -3,
      3,
      (x) =>
        linhas(
          ['x é', x < 0 ? 'negativo: use 1 − x' : 'zero ou mais: use x² + 1'],
          [
            'f(' + neg(x) + ')',
            Math.abs(x) === 2 ? fecha(x < 0 ? 1 - x : x * x + 1) : x < 0 ? 1 - x : x * x + 1,
          ],
        ),
      1,
      false,
    ),
  dobraFuncao: () =>
    testar(
      'Junte de 1 em 1',
      'x',
      1,
      1,
      5,
      (k) =>
        linhas(
          ['f(' + k + ')', k === 1 ? '2' : 'f(' + (k - 1) + ') × f(1)'],
          ['Vale', k === 5 ? fecha(2 ** k) : 2 ** k],
        ),
      1,
      false,
    ),
  saltaFuncao: ([, r, i, v, alvo]) =>
    testar(
      'Cada passo de 2 soma ' + r,
      'Passos',
      0,
      0,
      (alvo - i) / 2,
      (k) =>
        row(
          range(k + 1)
            .map((j) => chip('f(' + (i + 2 * j) + ')'))
            .join(''),
        ) + linhas(['f(' + (i + 2 * k) + ')', i + 2 * k === alvo ? fecha(v + r * k) : v + r * k]),
      1,
      false,
    ),
  periodo: ([p, , v, alvo]) =>
    testar(
      'Volte de ' + p + ' em ' + p,
      'Voltas',
      0,
      0,
      8,
      (k) =>
        linhas(
          [alvo + ' − ' + k + ' × ' + p, alvo - k * p],
          ['f(' + (alvo - k * p) + ')', alvo - k * p === 2 ? v : '?'],
          'De ' + p + ' em ' + p + ', o valor se repete.',
        ),
      1,
      false,
    ),
  velas: ([a, p, b]) =>
    testar(
      'As duas queimam juntas',
      'Horas',
      0,
      0,
      10,
      (h) =>
        svg(
          box(130, 170 - (a - p * h) * 7, 40, (a - p * h) * 7, teal) +
            box(230, 170 - Math.max(0, b - h) * 7, 40, Math.max(0, b - h) * 7, gold),
        ) + linhas(['Alturas', a - p * h + ' cm e ' + (b - h) + ' cm']),
    ),
  tendencia: ([m, c, h]) =>
    testar(
      'Compare duas pessoas',
      'Horas da 1ª',
      2,
      0,
      8,
      (x) =>
        svg(
          line(40, 170, 360, 40, blue, 4) +
            point(40 + 26 * x, 170 - 10.56 * x, 8, teal) +
            point(40 + 26 * (x + h), 170 - 10.56 * (x + h), 8, pink),
        ) +
        linhas(['Nota com ' + x + ' h', milhar(m * x + c)], ['Cada hora a mais soma', milhar(m)]),
      1,
      false,
    ),
  nuvem: () => {
    const k = S.k ?? 0,
      P = [
        [60, 40],
        [95, 62],
        [130, 58],
        [165, 84],
        [200, 92],
        [235, 90],
        [270, 122],
        [305, 128],
        [340, 150],
      ]
    return panel(
      'Cada ponto é um carro',
      svg(
        line(30, 166, 375, 166, '#667393', 2) +
          line(30, 166, 30, 12, '#667393', 2) +
          P.map(([x, y]) => point(x, y, 7, teal)).join('') +
          (k ? line(45, 36, 355, 156, pink, 3) : '') +
          txt(355, 184, 'idade') +
          txt(62, 14, 'preço'),
      ),
      btn(k ? 'Tirar a reta' : 'Traçar uma reta', 'edit({k:' + (k ? 0 : 1) + '})', !!k),
    )
  },
  restoPolinomio: () =>
    testar('Coloque x = 2 na conta', 'k', 0, -5, 10, (k) =>
      linhas(
        ['2³', 8],
        ['k × 2', neg(2 * k)],
        [
          '8 + ' + (k < 0 ? '(' + neg(2 * k) + ')' : 2 * k) + ' + 4',
          neg(12 + 2 * k) + ' · meta 20',
        ],
      ),
    ),
  raizCubica: () =>
    testar('Teste um x', 'x', 1, -5, 5, (x) =>
      linhas(
        ['x³ − 7x + 6', neg(x ** 3 - 7 * x + 6) + (x ** 3 - 7 * x + 6 ? '' : ' · é raiz')],
        'As três raízes somam 0.',
      ),
    ),
  potenciaMenosUm: ([n]) =>
    testar(
      'Multiplique −1 por ele mesmo',
      'Vezes',
      1,
      1,
      8,
      (k) =>
        row(
          range(k)
            .map((i) => chip(i % 2 ? '1' : '−1'))
            .join(''),
        ) +
        linhas(
          ['(−1)' + sobrescrito(k), k % 2 ? '−1' : '1'],
          'Na pergunta, o expoente é ' + n + '.',
        ),
      1,
      false,
    ),
  filaInversa: ([n, a, b]) => {
    const x = S.a,
      y = S.b
    return panel(
      'Marque as duas pessoas na fila de ' + n,
      filaDe(n, [x, y].filter(Boolean)) +
        linhas(
          ['Da esquerda', x ? x + 'ª' : '?'],
          ['Da direita', y ? n + 1 - y + 'ª' : '?'],
          'Uma é a ' + a + 'ª da esquerda. A outra, a ' + b + 'ª da direita.',
        ),
      regua('a', 'Uma', x ?? 1, 1, n) + regua('b', 'Outra', y ?? n, 1, n),
    )
  },
  mesaFrente: ([n, a]) =>
    testar(
      'Ande em volta da mesa',
      'Passos',
      0,
      0,
      n - 1,
      (k) =>
        relogioDe(n, [[a - 1, (a - 1 + k) % n]], [a - 1, (a - 1 + k) % n], 1) +
        linhas([
          'Está na cadeira',
          k === n / 2 ? fecha(((a - 1 + k) % n) + 1) : ((a - 1 + k) % n) + 1,
        ]),
      1,
      false,
    ),
  dobroDireita: ([n]) =>
    testar(
      'Mude Dedé de lugar',
      'Lugar',
      1,
      1,
      n,
      (k) => filaDe(n, [k]) + linhas(['À esquerda', k - 1], ['À direita', n - k]),
    ),
  gavetasDe: () => {
    const { nomes, cada } = D.gavetas
    return testar(
      D.cap,
      'Peças',
      0,
      0,
      nomes * cada + 3,
      (x) =>
        svg(
          range(nomes)
            .map((i) => {
              const u = Math.floor(x / nomes) + (i < x % nomes ? 1 : 0),
                w = 360 / nomes
              return (
                box(22 + i * w, 40, w - 4, 120, '#eef2fa') +
                range(Math.min(u, 6))
                  .map((j) => box(26 + i * w, 142 - j * 18, w - 12, 14, u > cada ? pink : teal))
                  .join('')
              )
            })
            .join(''),
        ) + linhas(['Mais cheia', Math.ceil(x / nomes)], 'Espalhadas por igual: o pior caso.'),
    )
  },
  piorCaso: ([a]) =>
    testar(
      'O azar: primeiro saem só pretas',
      'Retiradas',
      0,
      0,
      14,
      (x) =>
        row(
          range(x)
            .map(
              (i) =>
                '<span class="tokenV ' +
                (i < a ? 'dim' : '') +
                '">' +
                (i < a ? 'P' : 'B') +
                '</span>',
            )
            .join(''),
        ) + linhas(['Pretas', Math.min(x, a)], ['Brancas', Math.max(0, x - a)]),
    ),
  casasEscolhas: () => contaCasas(D.cap, D.casas, 10),
  cadeado: ([, , c]) =>
    testar(
      'De 0 a 9 são 10 algarismos em cada roda',
      'Rodas',
      1,
      1,
      3,
      (k) =>
        linhas(
          ['Códigos', Array(k).fill(10).join(' × ') + ' = ' + milhar(10 ** k)],
          ['Segundos', milhar(10 ** k * c)],
          '1 minuto tem 60 segundos.',
        ),
      1,
      false,
    ),
  grade3: ([a, , p, q]) => {
    const v = (x, y) => (x === 0 || y === 0 ? 1 : v(x - 1, y) + v(x, y - 1)),
      k = S.k ?? 0
    return panel(
      'Os caminhos que chegam em cada ponto',
      svg(
        range(a + 1)
          .map((y) =>
            range(a + 1)
              .map((x) => {
                const X = 125 + x * 50,
                  Y = 170 - y * 50,
                  passa =
                    k && x >= p && y >= q
                      ? v(p, q) * v(x - p, y - q)
                      : k && (x > p || y > q)
                        ? 0
                        : v(x, y)
                return (
                  (x < a ? line(X, Y, X + 50, Y, '#c5cee0', 3) : '') +
                  (y < a ? line(X, Y, X, Y - 50, '#c5cee0', 3) : '') +
                  point(
                    X,
                    Y,
                    14,
                    x === p && y === q ? gold : x === a && y === a ? pink : '#dfe7f5',
                  ) +
                  txt(X, Y + 4, x === a && y === a ? fecha(passa) : passa)
                )
              })
              .join(''),
          )
          .join(''),
      ),
      toggleRow('k', ['Todos', 'Só os que passam em (' + p + ', ' + q + ')'], k),
    )
  },
  morse: () => {
    const a = S.marks ?? []
    return panel(
      'Escolha os lugares dos traços',
      row(
        range(5)
          .map((i) => select('marks', i, a.includes(i) ? '—' : '•'))
          .join(''),
      ) + linhas(['Traços', a.length + ' de 2']),
    )
  },
  divisorias: () => {
    const [n, c, min] = D.ns,
      livre = n - c * min,
      a = S.a ?? 0,
      b = S.b ?? 0,
      partes = [a, b, livre - a - b]
    return panel(
      D.cap,
      row(
        partes
          .map(
            (p, i) =>
              chip(
                '•'.repeat(min) +
                  '<b>' +
                  '•'.repeat(Math.max(0, p)) +
                  '</b>' +
                  (p + min ? '' : ' '),
              ) + (i < 2 ? big('|') : ''),
          )
          .join(''),
      ) +
        linhas(
          ['Cada parte', partes.map((p) => p + min).join(' + ')],
          min
            ? 'Cada parte já tem 1. Sobram ' + livre + ' para repartir.'
            : 'Duas barras separam as três partes.',
        ),
      regua('a', '1ª', a, 0, livre - b) + regua('b', '2ª', b, 0, livre - a),
    )
  },
  quatroCaixas: () => {
    const v = range(3).map((i) => S['c' + i] ?? 0),
      resto = 4 - sum(v)
    return panel(
      'Quatro objetos iguais e três barras',
      big([...v, resto].map((k) => '•'.repeat(k) || '–').join(' | ')) +
        linhas(
          ['Símbolos na fila', '4 objetos + 3 barras = 7'],
          'Escolher os lugares das barras decide tudo.',
        ),
      v.map((x, i) => regua('c' + i, 'Caixa ' + 'ABC'[i], x, 0, x + resto)).join(''),
    )
  },
  histograma: () => {
    const { faixas, qtd } = D.histo,
      marcadas = S.marks ?? []
    return panel(
      D.cap,
      cols(qtd, faixas, marcadas.length ? marcadas.at(-1) : -1) +
        linhas(['Marcadas', marcadas.length ? marcadas.map((i) => qtd[i]).join(' + ') : '–']),
      marcar(faixas),
    )
  },
  ramos: () => {
    const { linhasR } = D.ramos,
      todos = linhasR.flatMap(([d, f]) => f.map((u) => d * 10 + u)),
      k = S.v ?? 0,
      n = todos.length
    return testar(
      'Cada linha: a dezena e as unidades',
      'Riscar de cada ponta',
      0,
      0,
      Math.floor((n - 1) / 2),
      () =>
        tabelaDe(
          ['Dezena', 'Unidades'],
          (() => {
            let i = -1
            return linhasR.map(([d, f]) => [
              d,
              f
                .map((u) => (i++, i < k || i >= n - k ? '<s>' + u + '</s>' : '<b>' + u + '</b>'))
                .join(' '),
            ])
          })(),
        ) + linhas(['Sobram', n - 2 * k]),
      1,
      false,
    )
  },
  caixaGrafico: () => {
    const [a, b, c, d, e] = D.cinco,
      X = (v) => 30 + ((v - D.de) * 340) / (D.ate - D.de),
      k = S.k ?? 0
    return panel(
      'A caixa guarda a metade do meio',
      svg(
        line(X(a), 80, X(e), 80, '#667393', 3) +
          box(X(b), 50, X(c) - X(b), 60, teal) +
          box(X(c), 50, X(d) - X(c), 60, blue) +
          line(X(a), 62, X(a), 98, '#667393', 3) +
          line(X(e), 62, X(e), 98, '#667393', 3) +
          range((D.ate - D.de) / 5 + 1)
            .map(
              (i) =>
                txt(X(D.de + i * 5), 150, D.de + i * 5) +
                line(X(D.de + i * 5), 126, X(D.de + i * 5), 134, '#8594ad', 2),
            )
            .join('') +
          line(30, 130, 370, 130, '#8594ad', 2) +
          (k ? line(X(b), 110, X(b), 130, pink, 3) + line(X(d), 110, X(d), 130, pink, 3) : ''),
      ),
      btn(
        k ? 'Tirar as linhas' : 'Descer as pontas da caixa',
        'edit({k:' + (k ? 0 : 1) + '})',
        !!k,
      ),
    )
  },
  doisConjuntos: () => {
    const { A, B } = D.pares,
      k = S.k ?? 0,
      v = k ? B : A,
      meio = (v[1] + v[2]) / 2
    return panel(
      'Compare os dois grupos',
      retaDe(
        0,
        12,
        v.map((x) => [x, '', k ? pink : teal]),
        2,
      ) +
        linhas(
          [k ? 'Grupo B' : 'Grupo A', v.join(', ')],
          ['Os dois do meio', v[1] + ' e ' + v[2]],
          ['Do menor ao maior', v[3] - v[0]],
        ),
      toggleRow('k', ['Grupo A', 'Grupo B'], k),
    )
  },
  mediaPeso: () => {
    const [a, p, b, q] = D.ns
    return revela(
      'A nota com peso ' + q + ' conta ' + q + ' vezes',
      ['O quê', 'Conta'],
      [
        ['Peso ' + p, p + ' × ' + a + ' = ' + p * a],
        ['Peso ' + q, q + ' × ' + b + ' = ' + q * b],
        ['Notas contadas', p + q],
        ['Média', p * a + q * b + ' ÷ ' + (p + q) + ' = ' + milhar((p * a + q * b) / (p + q))],
      ],
    )
  },
  variancia: () => {
    const v = D.valores,
      m = sum(v) / v.length,
      q = v.map((x) => (x - m) ** 2),
      k = S.k ?? 0
    return panel(
      D.cap,
      tabelaDe(
        ['Número', 'Distância da média', 'Ao quadrado'],
        [...new Set(v)].map((x) => [
          x +
            (v.filter((y) => y === x).length > 1
              ? ' (' + v.filter((y) => y === x).length + ' vezes)'
              : ''),
          k > 0 ? Math.abs(x - m) : '·',
          k > 1 ? (x - m) ** 2 : '·',
        ]),
      ) + linhas(['Média', m], k > 2 && ['Soma dos quadrados', sum(q)]),
      toggleRow('k', ['Média', 'Distâncias', 'Quadrados', 'Soma'], k),
    )
  },
  eixoCortado: ([lo, a, b]) => {
    const k = S.k ?? 0,
      z = k ? 0 : lo,
      h = (v) => ((v - z) * 130) / (100 - z)
    return panel(
      k ? 'O eixo começa em 0' : 'O eixo começa em ' + lo,
      svg(
        line(60, 160, 340, 160, '#667393', 2) +
          box(110, 160 - h(a), 60, h(a), blue) +
          box(230, 160 - h(b), 60, h(b), teal) +
          txt(140, 180, 'antes: ' + a) +
          txt(260, 180, 'depois: ' + b) +
          txt(44, 164, z),
      ),
      toggleRow('k', ['Eixo em ' + lo, 'Eixo em 0'], k),
    )
  },
  amostra: ([a, n, mil]) =>
    testar(
      'A cidade segue a mesma parte',
      'Na cidade (mil)',
      5,
      0,
      mil,
      (x) =>
        cols([(100 * a) / n, (100 * x) / mil], ['Na pesquisa (%)', 'Na cidade (%)'], 1) +
        linhas([x + ' mil de ' + mil + ' mil', milhar((100 * x) / mil) + '%']),
      1,
      false,
    ),
  salarios: () => {
    const v = D.valores,
      k = S.k ?? 0
    return panel(
      'Cinco salários',
      cols(v, ['1º', '2º', '3º', '4º', '5º'], k ? 2 : -1) +
        linhas(
          k === 0
            ? ['Soma', milhar(sum(v))]
            : k === 1
              ? ['O do meio', milhar(v[2])]
              : ['Média', milhar(sum(v)) + ' ÷ 5'],
        ),
      toggleRow('k', ['Soma', 'O do meio', 'Média'], k),
    )
  },
  tiraDuas: ([a, b]) => {
    const volta = D.volta,
      k = S.k ?? 0
    return panel(
      volta ? 'A primeira volta para a urna' : 'Já saiu uma. Qual falta?',
      row(
        [...range(a).map((i) => [i, 'A']), ...range(b).map((i) => [i + a, 'B'])]
          .map(
            ([i, r]) =>
              '<span class="tokenV ' +
              (r === 'B' || (k && !volta && !i) ? 'dim' : '') +
              '">' +
              (k && !volta && !i ? '×' : r) +
              '</span>',
          )
          .join(''),
      ) +
        linhas(
          ['Na urna', k && !volta ? a + b - 1 : a + b],
          [volta ? 'São A' : k ? 'São do outro tipo' : 'São A', volta || !k ? a : b],
        ),
      toggleRow('k', ['1ª retirada', '2ª retirada'], k),
    )
  },
  rifa: ([p, n, v]) =>
    testar(
      'Imagine comprar vários números',
      'Números',
      1,
      1,
      n,
      (k) =>
        cols([k * p, v], ['Paga', 'Prêmio'], 0) +
        linhas(k === n ? 'Com todos, o prêmio é certo.' : ['Chance de ganhar', k + ' em ' + n]),
      9,
      false,
    ),
  distancia: () => {
    const [[x1, y1], [x2, y2]] = D.pontos,
      { lo, hi } = D.lim,
      k = S.k ?? 0
    return panel(
      D.cap,
      gradeDe(
        lo,
        hi,
        (X, Y) =>
          (D.volta
            ? circle(X(x1), Y(y1), Math.abs(X(Math.hypot(x2 - x1, y2 - y1)) - X(0)), blue)
            : '') +
          (k
            ? line(X(x1), Y(y1), X(x2), Y(y1), gold, 4) + line(X(x2), Y(y1), X(x2), Y(y2), gold, 4)
            : '') +
          line(X(x1), Y(y1), X(x2), Y(y2), pink, 4) +
          point(X(x1), Y(y1), 7, teal) +
          point(X(x2), Y(y2), 7, teal),
      ) +
        linhas(
          k
            ? ['Os dois lados', Math.abs(x2 - x1) + ' e ' + Math.abs(y2 - y1)]
            : 'A linha rosa é a distância.',
        ),
      btn(k ? 'Tirar o triângulo' : 'Fazer o triângulo', 'edit({k:' + (k ? 0 : 1) + '})', !!k),
    )
  },
  toqueRio: ([, a, c]) =>
    testar(
      'Onde tocar o rio?',
      'Lugar do toque',
      0,
      0,
      c,
      (x) => {
        const X = (v) => 90 + v * 28,
          Y = (v) => 100 - v * 24,
          d = Math.hypot(x, a) + Math.hypot(c - x, a)
        return (
          svg(
            box(60, Y(0) - 3, 290, 6, blue) +
              line(X(0), Y(a), X(x), Y(0), pink, 4) +
              line(X(x), Y(0), X(c), Y(a), pink, 4) +
              line(X(x), Y(0), X(c), Y(-a), '#c5cee0', 3) +
              point(X(0), Y(a), 7, teal) +
              point(X(c), Y(a), 7, teal) +
              point(X(c), Y(-a), 7, '#c5cee0'),
          ) +
          linhas(
            ['Caminho', 2 * x === c ? fecha(d) : milhar(Number(d.toFixed(2)))],
            'O ponto cinza é o destino refletido no rio.',
          )
        )
      },
      1,
      false,
    ),
  tresLados: () => {
    const [w, h] = D.ns
    return testar(
      D.cap,
      D.nome,
      D.ini,
      1,
      D.max,
      (x) =>
        D.ver === 'quadrado'
          ? svg(
              line(80, 175, 80 + w * 19, 175, '#667393', 3) +
                line(80, 175, 80 + w * 8, 175 - h * 19, '#667393', 3) +
                line(80 + w * 19, 175, 80 + w * 8, 175 - h * 19, '#667393', 3) +
                box(80 + (w * 8 * x) / h, 175 - x * 19, x * 19, x * 19, teal),
            ) +
            linhas(
              [
                'Largura do triângulo na altura ' + milhar(x),
                milhar(Number(((w * (h - x)) / h).toFixed(2))),
              ],
              ['Lado do quadrado', milhar(x)],
            )
          : '',
      D.inc,
    )
  },
  escalaLado: ([a, b]) =>
    testar(
      'Aumente os lados',
      'Razão',
      1,
      1,
      6,
      (k) =>
        svg(
          '<polygon points="' +
            [
              [200 - 12 * k, 180],
              [200 + 14 * k, 180],
              [200 - 4 * k, 180 - 26 * k],
            ]
              .map((p) => p.join())
              .join(' ') +
            '" fill="' +
            teal +
            '"/>',
        ) +
        linhas(
          ['Lados', k + (k > 1 ? ' vezes' : ' vez')],
          ['Área', a + ' × ' + k + ' × ' + k + ' = ' + a * k * k + ' · meta ' + b],
        ),
    ),
  volumeRazao: ([, e]) =>
    testar(
      'Experimente escalas menores',
      'Aumento de cada lado',
      1,
      1,
      5,
      (k) =>
        svg(
          range(k)
            .map((z) =>
              range(k)
                .map((x) => box(150 + x * 20 + z * 10, 160 - z * 20, 18, 18, z % 2 ? blue : teal))
                .join(''),
            )
            .join(''),
        ) +
        linhas(
          ['Volume', k + ' × ' + k + ' × ' + k + ' = ' + k ** 3 + (k > 1 ? ' vezes' : ' vez')],
          'Na maquete, cada lado aumenta ' + e + ' vezes.',
        ),
      1,
      false,
    ),
  esticaPonto: ([k, x, y]) =>
    testar(
      'Afaste o ponto da origem',
      'Vezes',
      1,
      1,
      3,
      (t) =>
        gradeDe(
          0,
          18,
          (X, Y) =>
            line(X(0), Y(0), X(x * k), Y(y * k), '#c5cee0', 3) +
            point(X(x), Y(y), 7, teal) +
            point(X(x * t), Y(y * t), 7, pink),
        ) +
        linhas([
          'Vezes ' + milhar(t),
          t === k
            ? fecha('(' + x * t + '; ' + y * t + ')')
            : '(' + milhar(x * t) + '; ' + milhar(y * t) + ')',
        ]),
      0.5,
      false,
    ),
  amostraOnde: () => {
    const k = S.k ?? 0,
      v = [
        [80, 20],
        [35, 65],
      ][k]
    return panel(
      ['Cem pessoas na porta da biblioteca', 'Cem pessoas da escola toda'][k],
      cols(v, ['Lê toda semana', 'Não lê'], 0),
      toggleRow('k', ['Na biblioteca', 'Na escola toda'], k),
    )
  },
  alturaMeio: ([p, q]) =>
    testar('Os dois triângulos pequenos têm os mesmos ângulos', 'Altura', 2, 1, 8, (x) => {
      const X = (v) => 80 + v * 24
      return (
        svg(
          line(X(0), 160, X(p + q), 160, '#667393', 3) +
            line(X(0), 160, X(p), 160 - x * 16, teal, 4) +
            line(X(p), 160 - x * 16, X(p + q), 160, teal, 4) +
            line(X(p), 160, X(p), 160 - x * 16, pink, 4) +
            txt(X(p / 2), 180, p) +
            txt(X(p + q / 2), 180, q),
        ) +
        linhas(
          ['Altura ÷ ' + p, milhar(x / p)],
          [q + ' ÷ altura', milhar(Number((q / x).toFixed(2)))],
        )
      )
    }),
  tales: ([a, b, c]) =>
    testar(
      'As linhas cinza são paralelas',
      'Pedaço de baixo',
      10,
      1,
      24,
      (x) =>
        svg(
          [
            [24, 0],
            [24 + a * 14, 1],
            [24 + (a + b) * 14, 2],
          ]
            .map(([y]) => line(70, y, 330, y, '#8594ad', 3))
            .join('') +
            line(120, 14, 120, 176, teal, 4) +
            line(220, 14, 290, 176, pink, 4) +
            txt(100, 24 + a * 7 + 5, a) +
            txt(100, 24 + a * 14 + b * 7 + 5, b) +
            txt(262, 24 + a * 7 + 5, c) +
            txt(300, 24 + a * 14 + b * 7 + 5, x),
        ) + linhas([b + ' ÷ ' + a, milhar(b / a)], [milhar(x) + ' ÷ ' + c, milhar(x / c)]),
    ),
  folhaMeio: () =>
    testar(
      'Teste a razão entre os lados',
      'Lado maior ÷ menor',
      1.2,
      1,
      2,
      (k) =>
        svg(
          box(200 - 60 * k, 30, 60 * k, 120, teal) +
            box(200, 30, 60 * k, 120, blue) +
            txt(200, 172, 'cortada ao meio'),
        ) +
        linhas(
          ['Tela inteira', milhar(k)],
          [
            'Metade',
            '1 ÷ ' +
              milhar(Number((k / 2).toFixed(2))) +
              ' = ' +
              milhar(Number((2 / k).toFixed(3))),
          ],
        ),
      0.1,
      false,
    ),
  moldura: ([w, a, b]) => {
    const k = S.k ?? 0,
      u = 4
    return panel(
      'A moldura fica dos quatro lados',
      svg(
        box(200 - (a / 2 + w) * u, 92 - (b / 2 + w) * u, (a + 2 * w) * u, (b + 2 * w) * u, gold) +
          (k === 1 ? '' : box(200 - (a / 2) * u, 92 - (b / 2) * u, a * u, b * u, '#ffffff')) +
          (k ? '' : txt(200, 96, a + ' por ' + b)),
      ) +
        linhas(
          k
            ? ['Com moldura', a + 2 * w + ' por ' + (b + 2 * w)]
            : ['Foto', a + ' × ' + b + ' = ' + a * b],
        ),
      toggleRow('k', ['Foto', 'Com moldura', 'Só a moldura'], k),
    )
  },
  areaFixa: ([a]) => {
    const ds = range(a)
        .map((i) => i + 1)
        .filter((d) => a % d === 0 && d * d <= a),
      k = S.k ?? 0,
      x = ds[k],
      y = a / x,
      u = 170 / Math.max(y / 2, x)
    return panel(
      'Retângulos de área ' + a,
      svg(box(200 - (y * u) / 2, 95 - (x * u) / 2, y * u, x * u, teal)) +
        linhas(
          ['Lados', x + ' e ' + y],
          ['Contorno', k === ds.length - 1 ? fecha(2 * (x + y)) : 2 * (x + y)],
        ),
      toggleRow(
        'k',
        ds.map((d) => d + ' × ' + a / d),
        k,
      ),
    )
  },
  quadradoIgual: () =>
    testar(
      'Compare os dois números',
      'Lado',
      1,
      1,
      8,
      (x) =>
        cols([4 * x, x * x], ['Contorno', 'Área'], 0) +
        linhas(['Lado ' + x, '4 × ' + x + ' e ' + x + ' × ' + x]),
    ),
  somaLados: ([t]) =>
    testar('Corte o polígono em triângulos', 'Lados', 3, 3, 12, (n) => {
      const P = range(n).map((i) => [
        200 + 80 * Math.sin((2 * Math.PI * i) / n),
        95 - 80 * Math.cos((2 * Math.PI * i) / n),
      ])
      return (
        svg(
          '<polygon points="' +
            P.map((p) => p.join()).join(' ') +
            '" fill="' +
            blue +
            '"/>' +
            range(n - 3)
              .map((i) => line(P[0][0], P[0][1], P[i + 2][0], P[i + 2][1], '#ffffff', 2))
              .join(''),
        ) +
        linhas(
          ['Triângulos', n - 2],
          ['Soma', milhar((n - 2) * 180) + '° · meta ' + milhar(t) + '°'],
        )
      )
    }),
  ladrilha: () => {
    const n = [3, 4, 5, 6, 8][S.k ?? 0],
      a = ((n - 2) * 180) / n,
      c = Math.floor(360 / a),
      nomes = ['Triângulo', 'Quadrado', 'Pentágono', 'Hexágono', 'Octógono'],
      R = 40 / Math.sin(Math.PI / n),
      vez = (i) => {
        const g0 = ((i * a - 90) * Math.PI) / 180
        let x = 200,
          y = 95,
          g = g0
        return range(n).map(() => {
          const p = [x, y]
          x += 80 * Math.cos(g)
          y += 80 * Math.sin(g)
          g += (2 * Math.PI) / n
          return p
        })
      }
    return panel(
      'Junte cantos no mesmo ponto',
      svg(
        '<g transform="translate(200 95) scale(' +
          Math.min(1, 95 / (2 * R)) +
          ') translate(-200 -95)">' +
          range(c)
            .map(
              (i) =>
                '<polygon points="' +
                vez(i)
                  .map((p) => p.join())
                  .join(' ') +
                '" fill="' +
                [teal, blue, gold][i % 3] +
                '" stroke="#ffffff" stroke-width="3"/>',
            )
            .join('') +
          '</g>',
      ) + linhas(['Cada canto', milhar(a) + '°'], [c + ' cantos', milhar(c * a) + '° de 360°']),
      toggleRow('k', nomes, S.k ?? 0),
    )
  },
  cantoPoligono: ([n]) => {
    const k = S.k ?? 0
    return panel(
      'Volta completa: 360°',
      tabelaDe(
        ['Passo', 'Graus'],
        [
          ['Giro em cada canto', '360 ÷ ' + n + ' = ' + 360 / n],
          ['Canto de dentro', k ? '180 − ' + 360 / n + ' = ' + fecha(180 - 360 / n) : '·'],
        ],
      ),
      toggleRow('k', ['Lado de fora', 'Lado de dentro'], k),
    )
  },
  coroa: ([a, b]) => {
    const k = S.k ?? 0
    return panel(
      'Tire o círculo de dentro',
      svg(circle(200, 95, b * 12, gold) + (k ? circle(200, 95, a * 12, '#ffffff') : '')) +
        linhas(
          ['Círculo grande', b + ' × ' + b + ' × π = ' + b * b + 'π'],
          k && ['Círculo pequeno', a + ' × ' + a + ' × π = ' + a * a + 'π'],
        ),
      toggleRow('k', ['Inteiro', 'Sem o meio'], k),
    )
  },
  arco: ([g, r]) =>
    testar(
      'Que parte da volta é o arco?',
      'Graus',
      30,
      0,
      360,
      (x) =>
        svg(setorDe(x)) +
        linhas(
          ['Volta inteira', '2 × ' + r + ' × π = ' + 2 * r + 'π'],
          ['Parte da volta', x + ' de 360'],
        ),
      30,
      false,
    ),
  radianos: () =>
    testar(
      'π radianos são 180°',
      'Graus',
      0,
      0,
      180,
      (x) =>
        svg(setorDe(x)) +
        linhas(
          ['Vale', x ? 'π ÷ ' + milhar(Number((180 / x).toFixed(2))) : '0'],
          ['Queremos', 'π ÷ 3'],
        ),
      15,
    ),
  aviao: ([g, d]) =>
    testar(
      'Teste a altura',
      'Altura (m)',
      100,
      0,
      800,
      (x) => {
        const a = Math.asin(x / d)
        return (
          svg(
            line(60, 170, 60 + 260 * Math.cos(a), 170, '#8594ad', 3) +
              line(60, 170, 60 + 260 * Math.cos(a), 170 - 260 * Math.sin(a) * 0.6, pink, 4) +
              line(
                60 + 260 * Math.cos(a),
                170,
                60 + 260 * Math.cos(a),
                170 - 260 * Math.sin(a) * 0.6,
                teal,
                4,
              ),
          ) +
          linhas(
            ['Altura ÷ caminho', milhar(x / d)],
            ['Ângulo', milhar(Math.round((a * 180) / Math.PI)) + '° · meta ' + g + '°'],
          )
        )
      },
      100,
    ),
  mare: () => {
    const { max, busca } = D.mare
    return testar(
      'A altura da água durante o dia',
      'Hora',
      0,
      0,
      max,
      (t) => {
        const h = (x) => 3 + 2 * Math.sin((Math.PI * x) / 6),
          X = (x) => 30 + (x * 340) / max,
          Y = (v) => 170 - v * 28,
          v = Number(h(t).toFixed(2))
        return (
          svg(
            line(30, 170, 370, 170, '#667393', 2) +
              '<polyline points="' +
              range(97)
                .map((i) => X((i * max) / 96) + ',' + Y(h((i * max) / 96)))
                .join(' ') +
              '" fill="none" stroke="' +
              teal +
              '" stroke-width="4"/>' +
              point(X(t), Y(h(t)), 8, pink),
          ) + linhas(['Às ' + t + ' h', milhar(v) + ' m'], busca)
        )
      },
      1,
      false,
    )
  },
  rodaGigante: ([a, b]) =>
    testar(
      'Teste a altura do centro',
      'Altura (m)',
      5,
      2,
      22,
      (x) =>
        svg(
          line(60, 180, 340, 180, '#667393', 3) +
            circle(200, 180 - ((a + b) / 2) * 7.6, ((b - a) / 2) * 7.6, blue) +
            point(200, 180 - x * 7.6, 7, pink),
        ) +
        linhas(['Até o ponto mais baixo', x - a + ' m'], ['Até o ponto mais alto', b - x + ' m']),
    ),
  cubosFila: ([, a]) =>
    testar(
      'Conte as faces que ficam para fora',
      'Cubos colados',
      1,
      1,
      3,
      (n) =>
        svg(
          range(n)
            .map((i) => box(200 - n * 32 + i * 64, 60, 62, 62, teal))
            .join(''),
        ) +
        linhas(
          ['Faces de fora', '6 × ' + n + ' − ' + 2 * (n - 1) + ' = ' + (4 * n + 2)],
          ['Cada face', a + ' × ' + a + ' = ' + a * a],
        ),
      1,
      false,
    ),
  semTampa: ([a, b, h]) =>
    revela(
      'Conte só as faces que existem',
      ['Faces', 'Área'],
      [
        ['Fundo', a + ' × ' + b + ' = ' + a * b],
        ['Cada lateral', a + ' × ' + h + ' = ' + a * h],
        ['4 laterais', 4 * a * h],
        ['Fundo e laterais', a * b + 4 * a * h],
      ],
    ),
  furo: () =>
    revela(
      'O furo tira faces e cria outras',
      ['O quê', 'Área'],
      [
        ['Cubo sem furo', '6 × 9 = 54'],
        ['Duas entradas do furo', '54 − 2 = 52'],
        ['Paredes de dentro', '4 × 3 = 12'],
        ['Ao todo', '52 + 12 = 64'],
      ],
    ),
  pilhaTorta: () =>
    testar(
      'Empurre a pilha',
      'Quanto entorta',
      0,
      0,
      6,
      (x) =>
        svg(
          range(9)
            .map((i) => box(150 + i * x * 1.8, 160 - i * 16, 80, 14, i % 2 ? blue : teal))
            .join(''),
        ) +
        linhas(['Moedas', 9], ['Volume', x ? fecha(D.ns[0]) : D.ns[0]], 'As moedas são as mesmas.'),
      1,
      false,
    ),
  prismaBase: ([a, b, , h]) =>
    revela(
      'Primeiro a base, depois a altura',
      ['O quê', 'Conta'],
      [
        ['Área da base', a + ' × ' + b + ' ÷ 2 = ' + (a * b) / 2],
        ['Volume', (a * b) / 2 + ' × ' + h + ' = ' + ((a * b) / 2) * h],
      ],
      svg(
        '<polygon points="130,40 130,120 236,120" fill="' +
          teal +
          '"/>' +
          txt(116, 84, a) +
          txt(183, 140, b),
      ),
    ),
  lata: ([r, h]) =>
    revela(
      'Um passo por vez',
      ['O quê', 'Conta'],
      [
        ['Área da base', '3,14 × ' + r + ' × ' + r + ' = ' + milhar(3.14 * r * r)],
        ['Volume em cm³', milhar(3.14 * r * r) + ' × ' + h + ' = ' + milhar(3.14 * r * r * h)],
        ['Em litros', milhar((3.14 * r * r * h) / 1000)],
      ],
    ),
  retaPlano: ([x, y, z, , p]) =>
    testar(
      'Ande com o ponto',
      'Segundos',
      0,
      0,
      8,
      (t) =>
        svg(
          line(50, 40, 320, 40, blue, 5) +
            line(50, 120, 320, 120, '#c5cee0', 2) +
            point(65 + t * 30, 120, 8, pink) +
            txt(352, 45, 'z = ' + p) +
            txt(352, 125, 'z = ' + z),
        ) + linhas(['Ponto', '(' + (x + t) + ', ' + (y + t) + ', ' + z + ')']),
    ),
  distanciaEspaco: ([a, b, c]) => {
    const k = S.k ?? 0
    return panel(
      'Dois triângulos retângulos',
      tabelaDe(
        ['Passo', 'Conta'],
        [
          ['No chão, ao quadrado', a * a + ' + ' + b * b + ' = ' + (a * a + b * b)],
          [
            'Subindo ' + c + ', ao quadrado',
            k ? a * a + b * b + ' + ' + c * c + ' = ' + (a * a + b * b + c * c) : '·',
          ],
          ['Distância', k > 1 ? fecha(Math.sqrt(a * a + b * b + c * c)) : '·'],
        ],
      ),
      toggleRow('k', ['Chão', 'Altura', 'Raiz'], k),
    )
  },
  pontoPlano: ([m, t, x, y]) =>
    testar('Coloque o ponto na conta', 'z', 0, -5, 10, (z) =>
      linhas([
        m + ' × ' + x + ' + ' + y + ' + ' + (z < 0 ? '(' + neg(z) + ')' : z),
        m * x + y + z + ' · meta ' + t,
      ]),
    ),
  facesFora: () => {
    const k = S.k ?? 0
    return panel(
      'Gire o cubo montado',
      svg(
        range(3)
          .map((y) =>
            range(3)
              .map((x) => box(146 + x * 36, 42 + y * 36, 34, 34, [teal, blue, gold][k >> 1]))
              .join(''),
          )
          .join(''),
      ) + linhas(['Face ' + (k + 1) + ' de 6', '3 × 3 quadradinhos']),
      toggleRow('k', ['Frente', 'Atrás', 'Esquerda', 'Direita', 'Cima', 'Baixo'], k),
    )
  },
  cuboTinta: ([n]) =>
    testar(
      'Cada quadradinho é um cubinho da camada',
      'Camada',
      1,
      1,
      n,
      (z) =>
        matrix(
          n,
          n * n,
          (k) => {
            const x = k % n,
              y = Math.floor(k / n),
              f = [x, y, z - 1]
                .map((v) => (v === 0 || v === n - 1 ? 1 : 0))
                .reduce((p, q) => p + q, 0)
            return '<b>' + f + '</b>'
          },
          34,
        ) +
        linhas(
          'O número diz quantas faces dele têm tinta.',
          z === 1
            ? 'Esta é a camada de cima.'
            : z === n
              ? 'Esta é a camada de baixo.'
              : 'Esta é uma camada do meio.',
        ),
      1,
      false,
    ),
  /** Uma conta que se abre linha por linha: [título, cabeçalho, linhas]. */
  contas: () => revela(...D.contas),
  bola: ([a, b]) =>
    testar(
      'A altura da bola',
      'Tempo',
      0,
      0,
      a / b,
      (t) => {
        const h = (x) => a * x - b * x * x,
          X = (x) => 60 + (x * 280 * b) / a,
          Y = (v) => 165 - (v * 140 * 4 * b) / (a * a)
        return (
          svg(
            line(40, 165, 360, 165, '#667393', 2) +
              '<polyline points="' +
              range(41)
                .map((i) => X(((a / b) * i) / 40) + ',' + Y(h(((a / b) * i) / 40)))
                .join(' ') +
              '" fill="none" stroke="' +
              teal +
              '" stroke-width="4"/>' +
              point(X(t), Y(h(t)), 9, pink),
          ) + linhas(['Com t = ' + milhar(t), milhar(h(t)) + ' m'])
        )
      },
      1,
      false,
    ),
  cruzaRetas: () => {
    const [[m, n], [p, q]] = D.retas
    return testar(
      'O mesmo x nas duas retas',
      'x',
      0,
      0,
      9,
      (x) =>
        gradeDe(
          0,
          10,
          (X, Y) =>
            D.retas
              .map(([a, b], i) => {
                const v = [0, 10]
                  .map((x) => [x, a * x + b])
                  .map(([x, y]) => (y > 10 ? [(10 - b) / a, 10] : y < 0 ? [-b / a, 0] : [x, y]))
                return line(X(v[0][0]), Y(v[0][1]), X(v[1][0]), Y(v[1][1]), [teal, blue][i], 4)
              })
              .join('') +
            point(X(x), Y(m * x + n), 7, pink) +
            point(X(x), Y(p * x + q), 7, pink),
        ) + linhas(['Alturas', m * x + n + ' e ' + (p * x + q)]),
      1,
      false,
    )
  },
  leiCossenos: ([b, c, g]) =>
    revela(
      'O ângulo de ' + g + '° fica entre os dois lados',
      ['Parte', 'Conta'],
      [
        ['Quadrados dos lados', b * b + ' + ' + c * c + ' = ' + (b * b + c * c)],
        ['O que o ângulo tira', b * b + c * c + ' − ' + b * c + ' = ' + (b * b + c * c - b * c)],
        ['Terceiro lado', Math.sqrt(b * b + c * c - b * c)],
      ],
      svg(
        line(110, 150, 110 + 13 * c, 150, teal, 4) +
          line(110, 150, 110 + 6.5 * b, 150 - 11.3 * b, teal, 4) +
          line(110 + 6.5 * b, 150 - 11.3 * b, 110 + 13 * c, 150, pink, 4) +
          txt(110 + 6.5 * c, 174, c) +
          txt(96 + 3.2 * b, 146 - 5.6 * b, b),
      ),
    ),
  metadeSeno: ([a, b, g]) =>
    revela(
      'A altura fica em frente ao ângulo de ' + g + '°',
      ['Parte', 'Conta'],
      [
        ['Altura', a + ' × 0,5 = ' + milhar(a / 2)],
        ['Base × altura', b + ' × ' + milhar(a / 2) + ' = ' + milhar((b * a) / 2)],
        ['Metade', milhar((a * b) / 4)],
      ],
      svg(
        line(90, 140, 90 + b * 18, 140, teal, 4) +
          line(90, 140, 90 + a * 15.6, 140 - a * 9, teal, 4) +
          line(90 + a * 15.6, 140 - a * 9, 90 + b * 18, 140, teal, 4) +
          line(90 + a * 15.6, 140 - a * 9, 90 + a * 15.6, 140, pink, 4) +
          txt(90 + b * 9, 164, b) +
          txt(84 + a * 7.8, 126 - a * 4.5, a),
      ),
    ),
  doisDados: ([, , soma]) =>
    testar(
      'Os pares com a mesma soma',
      'Soma',
      2,
      2,
      12,
      (x) =>
        matrix(
          6,
          36,
          (h) => {
            const a = (h % 6) + 1,
              b = Math.floor(h / 6) + 1
            return a + b === x ? '<b>' + a + '+' + b + '</b>' : '<span>·</span>'
          },
          34,
        ) +
        linhas(
          [
            'Pares com soma ' + x,
            sum(range(36).map((h) => ((h % 6) + Math.floor(h / 6) + 2 === x ? 1 : 0))),
          ],
          x === soma ? '' : 'A pergunta fala da soma ' + soma + '.',
        ),
      1,
      false,
    ),
  /** O gráfico de f e o de g, que é f(x − a) + b. As réguas andam a cópia. */
  deslizaGrafico: ([a, b, p, q]) => {
    const u = S.u ?? 0,
      w = S.w ?? 0,
      f = (x, d, s) => q - ((x - d - p) * (x - d - p)) / 2 + s,
      curva = (X, Y, d, s, cor) =>
        '<polyline points="' +
        range(25)
          .map((i) => p - 2 + d + i / 6)
          .map((x) => X(x) + ',' + Y(f(x, d, s)))
          .join(' ') +
        '" fill="none" stroke="' +
        cor +
        '" stroke-width="3"/>' +
        point(X(p + d), Y(q + s), 6, cor)
    return panel(
      'Ande com a cópia do gráfico',
      gradeDe(-1, 8, (X, Y) => curva(X, Y, 0, 0, blue) + (u || w ? curva(X, Y, u, w, pink) : '')) +
        linhas([
          'O ponto (' + p + ', ' + q + ') foi para',
          u === a && w === b
            ? fecha('(' + (p + u) + ', ' + (q + w) + ')')
            : '(' + (p + u) + ', ' + (q + w) + ')',
        ]),
      regua('u', 'Para a direita', u, 0, 3) + regua('w', 'Para cima', w, 0, 4),
    )
  },
  /** A parábola y = (x − a)² e a reta y = b. O ponto anda pela curva. */
  cortaReta: ([a, b]) => {
    const x = S.v ?? a,
      y = (x - a) ** 2,
      r = Math.sqrt(b)
    return testar(
      'Ande até a parábola encontrar a reta',
      'x',
      a,
      a - r - 1,
      a + r + 1,
      () =>
        gradeDe(-3, 17, (X, Y) => {
          const m = Math.sqrt(17)
          return (
            '<polyline points="' +
            range(41)
              .map((i) => a - m + (i * m) / 20)
              .map((t) => X(t) + ',' + Y((t - a) ** 2))
              .join(' ') +
            '" fill="none" stroke="' +
            blue +
            '" stroke-width="3"/>' +
            line(X(-3), Y(b), X(17), Y(b), pink, 3) +
            point(X(x), Y(y), 6, blue)
          )
        }) + linhas(['(' + neg(x) + ' − ' + a + ')²', y + ' · meta ' + b]),
      1,
      false,
    )
  },
  /** A parábola deitada y² = x, com uma reta em pé que anda. */
  deitada: () => {
    const x = S.u ?? 0,
      r = Math.sqrt(x)
    return panel(
      'Ande com a reta em pé',
      gradeDe(
        -4,
        10,
        (X, Y) =>
          '<polyline points="' +
          range(41)
            .map((i) => -3.15 + (i * 6.3) / 40)
            .map((y) => X(y * y) + ',' + Y(y))
            .join(' ') +
          '" fill="none" stroke="' +
          blue +
          '" stroke-width="3"/>' +
          line(X(x), Y(-4), X(x), Y(4), pink, 3) +
          point(X(x), Y(r), 6, pink) +
          point(X(x), Y(-r), 6, pink),
      ) + linhas('Em quantos pontos a reta corta a curva?'),
      regua('u', 'x', x, 0, 9),
    )
  },
  fluxoRepete: ([a]) => {
    const v = [a]
    while (v.at(-1) > 1) v.push(v.at(-1) % 2 ? 3 * v.at(-1) + 1 : v.at(-1) / 2)
    const k = S.k ?? 0,
      n = v[k]
    return panel(
      'Siga a cor, uma repetição por vez',
      fluxoDe('n = ' + n, 'n é par?', 'n ÷ 2', '3 × n + 1', n === 1 ? null : n % 2) +
        linhas(
          ['Já passou por', v.slice(0, k + 1).join(', ')],
          ['Repetições', k === v.length - 1 ? fecha(k) : k],
        ),
      row(
        btn('← Voltar', 'edit({k:' + (k - 1) + '})', false, k ? '' : 'disabled'),
        btn('Repetir', 'edit({k:' + (k + 1) + '})', false, k < v.length - 1 ? '' : 'disabled'),
      ),
    )
  },
  somaAlgarismos: ([a]) => {
    const v = [a]
    while (v.at(-1) > 9) v.push(sum([...String(v.at(-1))].map(Number)))
    const fim = v.length - 1
    return rodaPrograma(
      'Uma volta de cada vez',
      ['n = ' + milhar(a), 'enquanto n > 9', 'n = soma dos algarismos de n', 'mostre n'],
      v.map((n, i) => [i ? (i === fim ? 3 : 2) : 0, ['n', i === fim ? fecha(n) : milhar(n)]]),
    )
  },
  tartaruga: ([n]) =>
    testar(
      'Teste um giro',
      'Giro',
      60,
      10,
      90,
      (g) => {
        const P = [[0, 0]]
        for (let i = 0; i < n; i++) {
          const r = (g * i * Math.PI) / 180,
            [x, y] = P.at(-1)
          P.push([x + Math.cos(r), y - Math.sin(r)])
        }
        const xs = P.map((p) => p[0]),
          ys = P.map((p) => p[1]),
          u = Math.min(
            340 / (Math.max(...xs) - Math.min(...xs) || 1),
            160 / (Math.max(...ys) - Math.min(...ys) || 1),
            60,
          ),
          X = (x) => 200 + (x - (Math.max(...xs) + Math.min(...xs)) / 2) * u,
          Y = (y) => 95 + (y - (Math.max(...ys) + Math.min(...ys)) / 2) * u
        return (
          svg(
            P.slice(1)
              .map((p, i) => line(X(P[i][0]), Y(P[i][1]), X(p[0]), Y(p[1]), teal, 4))
              .join('') +
              point(X(P[0][0]), Y(P[0][1]), 6, blue) +
              point(X(P.at(-1)[0]), Y(P.at(-1)[1]), 6, pink),
          ) +
          linhas(
            ['Giros somados', milhar(n * g) + '° · volta inteira 360°'],
            n * g === 360 ? 'O fim chegou no começo.' : 'O fim ainda não caiu no começo.',
          )
        )
      },
      10,
    ),
  estrelaGiro: ([n, , g]) =>
    testar(
      'Dê um passo de cada vez',
      'Passos',
      0,
      0,
      n,
      (k) => {
        const P = [[0, 0]]
        for (let i = 0; i < k; i++) {
          const r = (g * i * Math.PI) / 180,
            [x, y] = P.at(-1)
          P.push([x + 150 * Math.cos(r), y - 150 * Math.sin(r)])
        }
        return (
          svg(
            P.slice(1)
              .map((p, i) => line(125 + P[i][0], 100 + P[i][1], 125 + p[0], 100 + p[1], teal, 4))
              .join('') + point(125 + P.at(-1)[0], 100 + P.at(-1)[1], 6, pink),
          ) + linhas(['Graus girados', milhar(k * g) + ' · cada volta tem 360'])
        )
      },
      1,
      false,
    ),
  bolasCaixa: ([, a, b, c]) =>
    contaCasas(
      'Quantas bolas cabem em cada direção?',
      ['Em ' + a + ' cm', 'Em ' + b + ' cm', 'Em ' + c + ' cm'],
      12,
    ),
  planilhaCaixa: ([l]) =>
    testar(
      'Mude a célula A2',
      'A2',
      1,
      1,
      l / 2 - 1,
      (x) =>
        tabelaDe(
          ['', 'A', 'B', 'C'],
          [
            ['1', 'Corte', 'Fundo', 'Volume'],
            ['2', x, l - 2 * x, milhar(x * (l - 2 * x) ** 2)],
          ],
        ) + linhas(['Fórmula em B2', '= ' + l + ' - 2 * A2'], ['Fórmula em C2', '= A2 * B2 * B2']),
    ),
  cantoCortado: () => {
    const k = S.k ?? 0,
      A = [120, 60],
      f = ([x, y]) => x + ',' + y,
      q = [A, [230, 60], [230, 170], [120, 170]],
      t = [
        [170, 20],
        [280, 20],
        [280, 130],
      ],
      viz = [q[0], t[1], q[2]]
    return panel(
      'O canto rosa e os três vizinhos dele',
      svg(
        '<polygon points="' +
          q.map(f).join(' ') +
          '" fill="#dbe8f7" stroke="' +
          blue +
          '" stroke-width="3"/>' +
          '<polygon points="' +
          [q[0], t[0], t[1], q[1]].map(f).join(' ') +
          '" fill="#eaf2fb" stroke="' +
          blue +
          '" stroke-width="3"/>' +
          '<polygon points="' +
          [q[1], t[1], t[2], q[2]].map(f).join(' ') +
          '" fill="#cfe0f3" stroke="' +
          blue +
          '" stroke-width="3"/>' +
          (k === 2
            ? '<polygon points="' +
              viz.map(f).join(' ') +
              '" fill="' +
              gold +
              '" fill-opacity=".75" stroke="' +
              pink +
              '" stroke-width="4"/>'
            : '') +
          (k ? viz.map((p) => point(p[0], p[1], 7, teal)).join('') : '') +
          (k < 2 ? point(230, 60, 8, pink) : ''),
      ),
      toggleRow('k', ['Um canto', 'Os 3 vizinhos', 'O corte'], k),
    )
  },
  cortePiramide: ([l, h, d]) =>
    testar(
      'Desça o corte',
      'Distância da ponta',
      9,
      0,
      h,
      (x) => {
        const y = 16 + (150 * x) / h,
          w = (110 * x) / h
        return (
          svg(
            '<polygon points="200,16 90,166 310,166" fill="' +
              blue +
              '" fill-opacity=".2" stroke="' +
              blue +
              '" stroke-width="3"/>' +
              line(200 - w, y, 200 + w, y, pink, 5) +
              txt(200, 184, l + ' cm'),
          ) +
          linhas(
            ['Parte da altura', x + ' de ' + h],
            [
              'Lado do corte',
              x === d ? fecha(milhar((l * x) / h)) : milhar(Number(((l * x) / h).toFixed(2))),
            ],
          )
        )
      },
      1,
      false,
    ),
  cruzCubos: () =>
    testar(
      'Cole um cubo de cada vez no do meio',
      'Cubos',
      1,
      1,
      5,
      (k) =>
        blocks(3, 3, 1, [
          0,
          k > 3 ? 4 : 0,
          0,
          k > 1 ? 2 : 0,
          1,
          k > 2 ? 3 : 0,
          0,
          k > 4 ? 2 : 0,
          0,
        ]) + linhas(['Faces coladas', 2 * (k - 1)]),
      1,
      false,
    ),
  blocoTinta: ([a, b, c]) =>
    testar(
      'Cada quadradinho é um cubinho da camada',
      'Camada',
      1,
      1,
      a,
      (z) =>
        matrix(
          c,
          b * c,
          (k) => {
            const x = k % c,
              y = Math.floor(k / c),
              f =
                (x === 0 ? 1 : 0) +
                (x === c - 1 ? 1 : 0) +
                (y === 0 ? 1 : 0) +
                (y === b - 1 ? 1 : 0) +
                (z === 1 ? 1 : 0) +
                (z === a ? 1 : 0)
            return '<b>' + f + '</b>'
          },
          34,
        ) +
        linhas(
          'O número diz quantas faces dele têm tinta.',
          z === 1
            ? 'Esta é a camada de cima.'
            : z === a
              ? 'Esta é a camada de baixo.'
              : 'Esta é uma camada do meio.',
        ),
      1,
      false,
    ),
  pecasVistas: () => {
    const k = S.k ?? 0,
      quad = (x, c) => box(x - 45, 45, 90, 90, c),
      bola = (x, c) => circle(x, 90, 45, c),
      tri = (x, c) =>
        '<polygon points="' + [x, 45, x - 48, 135, x + 48, 135].join(' ') + '" fill="' + c + '"/>',
      [f, l, c] = [
        [quad, quad, quad],
        [bola, bola, bola],
        [quad, quad, bola],
        [tri, tri, bola],
      ][k]
    return panel(
      'Veja a peça de três lados',
      svg(
        f(75, teal) +
          l(200, blue) +
          c(325, gold) +
          txt(75, 170, 'De frente') +
          txt(200, 170, 'De lado') +
          txt(325, 170, 'De cima'),
      ),
      toggleRow('k', ['Cubo', 'Esfera', 'Cilindro', 'Cone'], k),
    )
  },
  duasVistas: () => {
    const k = S.k ?? 0,
      v = range(4).map((i) => S['c' + i] ?? 1),
      F = [Math.max(v[0], v[2]), Math.max(v[1], v[3])],
      L = [Math.max(v[0], v[1]), Math.max(v[2], v[3])]
    return panel(
      'Monte a pilha e confira as vistas',
      blocks(
        2,
        2,
        3,
        range(12).map((i) => (v[i % 4] > Math.floor(i / 4) ? (i % 4) + 1 : 0)),
      ) +
        linhas(
          ['De frente', F.join(' e ') + ' · meta 2 e 3'],
          ['De lado', L.join(' e ') + ' · meta 3 e 1'],
        ),
      toggleRow(
        'k',
        ['Fundo, esquerda', 'Fundo, direita', 'Frente, esquerda', 'Frente, direita'],
        k,
      ) + regua('c' + k, 'Cubos nesta torre', v[k], 0, 3),
    )
  },
  mercator: () =>
    testar(
      'Suba do Equador para o polo',
      'Latitude',
      0,
      0,
      75,
      (g) => {
        const e = 1 / Math.cos((g * Math.PI) / 180)
        return (
          svg(
            box(66, 72, 36, 36, blue) +
              txt(84, 180, 'No globo') +
              box(270 - 18 * e, 90 - 18 * e, 36 * e, 36 * e, pink) +
              txt(270, 180, 'No mapa'),
          ) +
          linhas(
            ['Estica a largura', milhar(Number(e.toFixed(2))) + (g ? ' vezes' : ' vez')],
            ['Estica a altura', milhar(Number(e.toFixed(2))) + (g ? ' vezes' : ' vez')],
          )
        )
      },
      15,
      false,
    ),
  coneGlobo: ([lat]) =>
    testar(
      'Suba do Equador para o polo',
      'Latitude',
      10,
      10,
      80,
      (g) => {
        const r = (g * Math.PI) / 180,
          a = (lat * Math.PI) / 180,
          R = 60,
          cx = 120,
          cy = 112,
          ponta = cy - R / Math.sin(a),
          y = cy - R * Math.sin(r),
          base = cy + 8,
          W = (base - ponta) * Math.tan(a)
        return (
          svg(
            circle(cx, cy, R, blue) +
              line(cx, ponta, cx - W, base, gold, 4) +
              line(cx, ponta, cx + W, base, gold, 4) +
              line(cx - R * Math.cos(r), y, cx + R * Math.cos(r), y, pink, 4) +
              txt(cx, 186, 'Cone em volta do globo'),
          ) +
          linhas(
            ['Volta no globo', milhar(Number(Math.cos(r).toFixed(2)))],
            ['Volta no cone', milhar(Number((((y - ponta) * Math.tan(a)) / R).toFixed(2)))],
          )
        )
      },
      10,
      false,
    ),
  regraNavio: ([lat, , cm, km]) => {
    const k = S.k ?? 0
    return panel(
      'O mesmo trecho em duas latitudes',
      tabelaDe(
        ['', 'No mapa', 'De verdade'],
        [
          ['No Equador', cm + ' cm', milhar(cm * km) + ' km'],
          ['Na latitude ' + lat + '°', cm + ' cm', k ? 'a metade' : '·'],
        ],
      ) +
        linhas(
          k
            ? 'O mapa esticou 2 vezes. De verdade, é menos.'
            : 'O mapa mostra os dois do mesmo tamanho.',
        ),
      toggleRow('k', ['O que o mapa mostra', 'O que ele esticou'], k),
    )
  },
}
// —— Fim dos quadros das rodadas novas ——
