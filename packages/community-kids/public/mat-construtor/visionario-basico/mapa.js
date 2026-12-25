function openQ() {
  return D.open || D.kind === 'justification'
}
const data = [
    {
      hints: [
        'Tire o 7 da soma. Quanto valem juntos os outros dois algarismos?',
        'O primeiro vale duas vezes o último. Juntos, eles são três partes iguais.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um código tem três algarismos. O do meio é 7. O primeiro é o dobro do último. Os três somam 16. Qual é o código?',
      o: [],
      quadro: 'codigo',
    },
    {
      hints: [
        '10⁵ é 100.000. Quanto dá 3 vezes 100.000?',
        'A vírgula do 3,2 anda 5 casas para a direita. Complete com zeros.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma cidade tem 3,2 × 10⁵ habitantes. Escreva esse número por inteiro.',
      o: [],
      quadro: 'virgula',
    },
    {
      hints: [
        'Que algarismos pares podem ficar na centena?',
        'Na dezena e na unidade cabem 0, 2, 4, 6 e 8. Multiplique as escolhas das três casas.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quantos números de três algarismos, maiores que 500, têm todos os algarismos pares?',
      o: [],
      quadro: 'centenas',
    },
    {
      hints: [
        'Quantos algarismos podem ir na 1ª casa?',
        'Na 2ª casa o zero já pode entrar, mas um algarismo foi usado. Quantos restam?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma senha tem três algarismos diferentes e não começa com zero. Quantas senhas existem?',
      o: [],
      quadro: 'senha',
    },
    {
      hints: [
        'Que algarismo precisa ficar no fim para o número ser ímpar?',
        'Com o 3 no fim, ponha os outros do maior para o menor.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Use 0, 3, 4 e 8, uma vez cada. Qual é o maior número ímpar de quatro algarismos?',
      o: [],
      quadro: 'fichasNumero',
    },
    {
      hints: [
        'Em que algarismos um múltiplo de 5 pode terminar?',
        'O menor começa em 3. Compare as opções que terminam em 0 e em 5.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Use 0, 3, 5 e 8, uma vez cada. Qual é o menor múltiplo de 5 com quatro algarismos?',
      o: [],
      quadro: 'fichasNumero',
    },
    {
      hints: [
        'O número que sobra tem três algarismos. Que algarismo grande pode ficar na frente?',
        'Depois do 9 há só dois algarismos. Isso basta para três?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Apague dois algarismos de 73924, sem mudar a ordem dos outros. Qual é o maior número que pode sobrar?',
      o: [],
      quadro: 'apaga',
    },
    {
      hints: [
        'Compare 1 × 14, 2 × 13 e 3 × 12. O que acontece com o produto?',
        'O produto cresce quando os números ficam mais próximos. Quais são os dois mais próximos?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dois números inteiros e positivos somam 15. Qual é o maior produto que eles podem ter?',
      o: [],
      quadro: 'somaFixa',
    },
    {
      hints: [
        'Quantas pessoas estão na frente de Helena? E atrás dela?',
        'São 7 na frente e 12 atrás. Falta contar a própria Helena?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Helena é a 8ª da fila, contando da frente. Contando de trás, ela é a 13ª. Quantas pessoas há na fila?',
      o: [],
      quadro: 'filaDois',
    },
    {
      hints: [
        'Quantas pessoas estão atrás de Júlio?',
        'São 30 − 12 pessoas atrás dele. Contando de trás, ele vem logo depois delas.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Numa fila de 30 pessoas, Júlio é o 12º, contando da frente. Que lugar ele ocupa, contando de trás?',
      o: [],
      quadro: 'filaVolta',
    },
    {
      hints: [
        'Que lugares ocupam as 7 pessoas que vêm logo depois de Dedé?',
        'As 7 pessoas ficam do 6º ao 12º lugar. Quem vem depois?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dedé é o 5º da fila. Debinha está mais atrás, e há 7 pessoas entre os dois. Que lugar ela ocupa?',
      o: [],
      quadro: 'filaEntre',
    },
    {
      hints: [
        'Quantas páginas têm um algarismo só? E quantas têm dois?',
        'São 9 páginas com 1 algarismo e 90 com 2. E de 100 a 120, quantas são?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'As páginas de um livro vão de 1 a 120. Quantos algarismos são usados para numerar todas?',
      o: [],
      quadro: 'paginas',
    },
    {
      hints: [
        'Quantos reais faltavam para o saldo chegar a zero?',
        'São 35 até o zero. E do zero até 120?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O saldo de uma conta era de −35 reais. Depois de um depósito, passou a 120 reais. De quantos reais foi o depósito?',
      o: [],
      quadro: 'saldo',
    },
    {
      hints: [
        'Tire o 14 do total. Quanto valem os dois quadrados juntos?',
        'Os dois juntos valem 36. Quanto vale cada um?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '□ + □ + 14 = 50. O mesmo número vai nos dois quadrados. Qual é ele?',
      o: [],
      quadro: 'doisIguais',
    },
    {
      hints: [
        'Tire 1 caixa de cada lado. O que sobra?',
        'Ficam 2 caixas e 4 kg de um lado e 18 kg do outro. Tire 4 kg dos dois.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma balança está em equilíbrio. De um lado há 3 caixas iguais e 4 kg. Do outro, 1 caixa e 18 kg. Quantos quilos tem cada caixa?',
      o: [],
      quadro: 'balanca',
    },
    {
      hints: [
        'O que a segunda conta tem a mais que a primeira?',
        'Um △ a mais vale 25 − 17. Volte à primeira conta com esse valor.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '△ + □ = 17 e △ + △ + □ = 25. Quanto vale o □?',
      o: [],
      quadro: 'figuras',
    },
    {
      hints: ['Escreva 1,8 com duas casas depois da vírgula.', 'Some casa por casa: 3,75 + 1,80.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma encomenda pesa 3,75 kg. Outra pesa 1,8 kg. Quantos quilos as duas pesam juntas?',
      o: [],
      quadro: 'decimais',
    },
    {
      hints: [
        '25% é um quarto. Quanto é um quarto de 80?',
        'O preço antigo continua lá. Some o aumento a ele.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um fone custava R$ 80 e subiu 25%. Quantos reais ele custa agora?',
      o: [],
      quadro: 'aumento',
    },
    {
      hints: [
        'Ponto percentual é a diferença entre duas porcentagens.',
        'Pense em 100 alunos: antes eram 20, agora são 25.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Numa escola, 20% dos alunos iam de bicicleta. Agora são 25%. Quantos pontos percentuais a mais?',
      o: [],
      quadro: 'cemAlunos',
    },
    {
      hints: [
        'Quantos alunos entraram no grupo?',
        'Entraram 5. Compare com os 20 de antes: 5 é que parte de 20?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O grupo da bicicleta tinha 20 alunos e agora tem 25. De quantos por cento foi o aumento?',
      o: [],
      quadro: 'crescimento',
    },
    {
      hints: [
        'Os dois cantos opostos e o centro formam uma diagonal.',
        'Some o centro e o canto: 5 + 8. Quanto falta para 15?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num quadrado mágico, cada linha, coluna e diagonal soma 15. O centro é 5, e um canto é 8. Que número fica no canto oposto?',
      o: [],
      quadro: 'magico',
      grade: [8, 0, 0, 0, 5, 0, 0, 0, 0],
      alvo: 15,
    },
    {
      hints: [
        'No quadrado mágico de 1 a 9, o centro é 5 e cada linha soma 15. Que conta liga os dois?',
        'O centro é a média dos três números da linha do meio.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O centro de um quadrado mágico é 9. Quanto soma cada linha?',
      o: [],
      quadro: 'magico',
      grade: [0, 0, 0, 0, 9, 0, 0, 0, 0],
    },
    {
      hints: [
        'Quanto soma cada linha quando o centro é 8? A soma é 3 vezes o centro.',
        'Cada linha soma 24. Tire 5 e 12.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O centro de um quadrado mágico é 8. Na linha de cima estão 5, 12 e mais um número. Qual é ele?',
      o: [],
      quadro: 'magico',
      grade: [5, 12, 0, 0, 8, 0, 0, 0, 0],
    },
    {
      hints: [
        'A linha de cima já dá a soma. Use a diagonal que começa no 5.',
        'A diagonal dá o canto de baixo, à direita. Depois some a coluna da direita.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num quadrado mágico, a linha de cima é 5, 12 e 7, e o centro é 8. Que número fica logo abaixo do 7?',
      o: [],
      quadro: 'magico',
      grade: [5, 12, 7, 0, 8, 0, 0, 0, 0],
      alvo: 24,
    },
    {
      hints: ['Quanto é 47 × 10?', 'Some 47 × 10 com 47 × 2.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto é 47 × 12? Separe o 12 em 10 + 2.',
      o: [],
      quadro: 'partesProduto',
    },
    {
      hints: ['Quanto custam 10 ingressos?', 'Some o preço de 10 com o preço de 2.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Cada ingresso custa R$ 18,50. Quantos reais custam 12 ingressos?',
      o: [],
      quadro: 'ingressos',
    },
    {
      hints: [
        'Arredonde para estimar: 2.000 × 1.000. Quantos milhões são?',
        '1.920 × 1.080 dá pouco mais de 2 milhões. Que casa vem depois da vírgula?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma foto tem 1.920 por 1.080 pontos. Quantos milhões de pontos são? Responda com uma casa depois da vírgula.',
      o: [],
      quadro: 'foto',
    },
    {
      hints: [
        'Quais partes da figura têm x só uma vez?',
        'Uma parte é 3x, e a outra é 2x. Junte as duas.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '(x + 3)(x + 2) = x² + □x + 6. Que número vai no □?',
      o: [],
      quadro: 'areasProduto',
    },
    {
      hints: [
        '(x + 4)² é (x + 4) vezes (x + 4). Olhe as quatro partes da figura.',
        'Duas partes medem 4 por x. Quanto dão juntas?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '(x + 4)² = x² + □x + 16. Que número vai no □?',
      o: [],
      quadro: 'areasProduto',
    },
    {
      hints: ['Quanto é 10% de 260?', '15% é 10% mais a metade disso.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto é 15% de 260?',
      o: [],
      quadro: 'blocosPorcento',
    },
    {
      hints: [
        'Com 20% de desconto, a pessoa paga quantos por cento do preço?',
        '240 reais são 80% do preço antigo. Quanto são 10%?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Com 20% de desconto, uma mochila sai por R$ 240. Quantos reais ela custava antes?',
      o: [],
      quadro: 'precoAntes',
    },
    {
      hints: ['Quanto ela valia depois de subir?', 'A queda é de 10% de 220. Quanto é isso?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma ação valia R$ 200. Subiu 10% e depois caiu 10%. Quantos reais ela vale agora?',
      o: [],
      quadro: 'sobeDesce',
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 40 por 6, qual é o resto?',
      o: [],
      hints: [
        'Forme grupos de 6. Quantos grupos completos cabem em 40?',
        '6 × 6 = 36. Quanto falta de 36 até 40?',
      ],
    },
    {
      hints: [
        'Quantos dias inteiros cabem em 100 horas?',
        'Depois de 4 dias, são 10 horas de novo. Quantas horas ainda faltam?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'São 10 horas agora. Que horas o relógio vai marcar daqui a 100 horas? Responda de 0 a 23.',
      o: [],
      quadro: 'voltas24',
    },
    {
      hints: [
        'Invente um número assim: 17, 29, 41… Divida por 4.',
        'Cada grupo de 12 forma grupos de 4 sem sobra. Só o 5 importa.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dividido por 12, um número deixa resto 5. Que resto ele deixa na divisão por 4?',
      o: [],
      quadro: 'restoDuplo',
    },
    {
      hints: [
        'Qual é o maior múltiplo de 7 com três algarismos?',
        '994 é múltiplo de 7. Some o resto pedido.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos que deixa resto 3 na divisão por 7?',
      o: [],
      quadro: 'restoDe',
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos completos de 7 cabem em 1063?',
      o: [],
      hints: [
        '150 × 7 = 1.050. Quanto falta de 1.050 até 1.063?',
        '1.063 − 1.050 = 13. Quantos grupos de 7 ainda cabem em 13?',
      ],
      ns: [1063, 7],
    },
    {
      hints: [
        'Quantas pessoas cabem em 20 ônibus?',
        'Em 22 ônibus cabem 968 pessoas. Todas já têm lugar?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um passeio leva 1.000 pessoas. Cada ônibus tem 44 lugares. Quantos ônibus são precisos?',
      o: [],
      quadro: 'onibus',
    },
    {
      hints: [
        'Quantas figurinhas cada pessoa recebe, no máximo?',
        'Cada uma recebe 142. Quantas foram usadas?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '1.000 figurinhas são divididas em partes iguais entre 7 pessoas. Quantas sobram?',
      o: [],
      quadro: 'figurinhas',
    },
    {
      hints: [
        'Escreva os primeiros: 1, 4, 7, 10… De quanto em quanto eles andam?',
        'O 100 também está na lista. Quantos passos de 3 há do 1 ao 100?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'De 1 a 100, quantos números deixam resto 1 na divisão por 3?',
      o: [],
      quadro: 'listaResto',
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 45 dias?',
      o: ['segunda-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'domingo'],
      hints: [
        'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 45 dias?',
        'Conte só os dias que sobram depois das semanas inteiras. Hoje é segunda: daqui a 1 dia é terça, daqui a 2 é quarta.',
      ],
    },
    {
      hints: [
        'Quantas semanas inteiras cabem em 100 dias? Quantos dias sobram?',
        'São 14 semanas e sobram 2 dias. Volte 2 dias a partir de segunda-feira.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana foi há 100 dias?',
      o: ['segunda-feira', 'quarta-feira', 'sábado', 'domingo', 'sexta-feira'],
      quadro: 'semana',
      semana: { inicio: 0, sentido: -1 },
    },
    {
      hints: [
        'Quantas semanas inteiras cabem em 365 dias?',
        'São 52 semanas, que dão 364 dias. Sobra 1 dia.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'choice',
      q: 'Um ano de 365 dias começa numa quarta-feira. Em que dia da semana começa o ano seguinte?',
      o: ['terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'domingo'],
      quadro: 'semana',
      semana: { inicio: 2, sentido: 1 },
    },
    {
      i: 172,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 1.000 dias?',
      o: ['segunda-feira', 'quarta-feira', 'sexta-feira', 'sábado', 'domingo'],
      hints: [
        'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 1.000 dias?',
        'Conte só os dias que sobram depois das semanas inteiras. Hoje é segunda: daqui a 1 dia é terça, daqui a 2 é quarta.',
      ],
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'Dá para repartir 23 em grupos de 5, sem sobrar nada?',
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
      hints: [
        'Faça grupos completos e olhe se alguma unidade ficou sem grupo.',
        'Conte de 5 em 5: você chega exatamente em 23?',
      ],
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'Dá para repartir 35 em grupos de 6, sem sobrar nada?',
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
      hints: [
        'Faça grupos completos e olhe se alguma unidade ficou sem grupo.',
        'Conte de 6 em 6: você chega exatamente em 35?',
      ],
    },
    {
      hints: [
        'Quantos MB tem o arquivo inteiro?',
        'São 1.500 MB. Quantos grupos de 12 MB cabem neles?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um arquivo de 1,5 GB é baixado a 12 MB por segundo. Quantos segundos leva? Use 1 GB = 1.000 MB.',
      o: [],
      quadro: 'baixar',
    },
    {
      hints: [
        'Quantos metros há em 72 km? E quantos segundos há em 1 hora?',
        'São 72.000 metros em 3.600 segundos. Quanto é em 1 segundo?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um carro anda a 72 km/h. Quantos metros ele anda em 1 segundo?',
      o: [],
      quadro: 'velocidade',
    },
    {
      hints: ['Escreva 90 mil por inteiro.', 'Reparta 90.000 pessoas em 45 partes iguais.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma cidade tem 90 mil habitantes em 45 km². Quantos habitantes há, em média, em cada km²?',
      o: [],
      quadro: 'densidade',
    },
    {
      hints: [
        'Quantas casas a vírgula anda até ficar logo depois do 8?',
        'O número é menor que 1. O expoente é positivo ou negativo?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '0,000008 = 8 × 10ⁿ. Qual é o valor de n?',
      o: [],
      quadro: 'virgulaPeq',
    },
    {
      hints: [
        'Reparta 240 em 8 partes iguais. Quanto tem cada uma?',
        'Cada parte tem 30 alunos. Quantas partes vão a pé?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Numa escola com 240 alunos, 3/8 vão a pé. Quantos alunos vão a pé?',
      o: [],
      quadro: 'partesDe',
    },
    {
      hints: [
        'Que fração do tanque são os 35 litros? Faça 3/4 − 2/5.',
        '3/4 − 2/5 = 7/20. Se 7 partes de 20 têm 35 litros, quanto tem cada parte?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O tanque estava com 2/5 da gasolina. Com mais 35 litros, ficou com 3/4. Quantos litros cabem no tanque?',
      o: [],
      quadro: 'tanque',
    },
    {
      hints: [
        'Que parte do tanque cada torneira enche em 1 hora?',
        'Em 1 hora, elas enchem 1/3 e 1/6. Quanto dá junto?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma torneira enche o tanque em 3 horas. Outra enche em 6 horas. Com as duas abertas, em quantas horas o tanque enche?',
      o: [],
      quadro: 'torneiras',
    },
    {
      hints: [
        'Quantos litros não são polpa? Eles não mudam.',
        'São 1,8 litro sem polpa. No fim, isso será 75% do total. Qual é o total?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'São 2 litros de suco com 10% de polpa. Quantos litros de polpa pura é preciso juntar para chegar a 25%?',
      o: [],
      quadro: 'mistura',
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 18 e 27 sem deixar resto?',
      o: [],
      hints: [
        'Aumente o divisor no quadro. Os restos de 18 e de 27 precisam ser zero juntos.',
        '3 já divide os dois. Teste os divisores de 18 maiores que 3.',
      ],
    },
    {
      hints: [
        'O lado da placa precisa dividir 480 e 360 sem sobra.',
        '60 divide os dois. Há um número maior que também divide?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um piso mede 480 cm por 360 cm. Quantos centímetros tem o lado da maior placa quadrada que cobre tudo sem cortar?',
      o: [],
      quadro: 'piso',
    },
    {
      hints: [
        'Quantas placas cabem no lado de 480 cm? E no de 360 cm?',
        'São 4 em cada fileira. Quantas fileiras há?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um piso mede 480 cm por 360 cm. As placas quadradas têm 120 cm de lado. Quantas são precisas?',
      o: [],
      quadro: 'placas',
    },
    {
      hints: [
        'Teste com 4 e 6: o mdc é 2, o mmc é 12, e o produto é 24. Que conta liga os três?',
        'mdc × mmc dá o produto dos dois números. Use 6 e 432.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dois números têm mdc 6, e o produto deles é 432. Qual é o mmc deles?',
      o: [],
      quadro: 'mdcmmc',
    },
    {
      hints: [
        'Escolha uma entrada. Quantos pratos podem vir com ela?',
        'São 5 × 4 jeitos de escolher entrada e prato. Para cada um, quantas sobremesas?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um restaurante tem 5 entradas, 4 pratos e 3 sobremesas. Quantas refeições dá para montar, com um item de cada?',
      o: [],
      quadro: 'cardapio',
    },
    {
      hints: [
        'Quantas escolhas há para cada letra?',
        'São 26 × 26 pares de letras. Para cada par, quantos algarismos?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um código tem 2 letras e depois 1 algarismo. As 26 letras e os 10 algarismos podem se repetir. Quantos códigos existem?',
      o: [],
      quadro: 'placaCarro',
    },
    {
      hints: [
        'Conte primeiro as viagens que passam por B.',
        'Passando por B são 4 × 3 jeitos. Junte as estradas diretas.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'De A até B há 4 estradas, e de B até C há 3. Há também 2 estradas diretas de A até C. De quantos jeitos dá para ir de A até C?',
      o: [],
      quadro: 'estradas',
    },
    {
      hints: [
        'Quantas cores servem para a 1ª faixa? E para a 2ª?',
        'Na 3ª faixa, a cor da 1ª pode voltar. Quantas cores servem?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma bandeira tem 3 faixas. Há 4 cores, e faixas vizinhas não podem ter a mesma cor. Quantas bandeiras existem?',
      o: [],
      quadro: 'bandeira',
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'De 5 pessoas, quantas duplas diferentes podem ser escolhidas? A ordem na dupla não importa.',
      o: [],
      hints: [
        'A primeira pessoa forma dupla com as outras 4. E a segunda, sem repetir a dupla que já existe?',
        'Cada pessoa tem 4 parceiros. Em 5 × 4, cada dupla aparece duas vezes.',
      ],
    },
    {
      hints: [
        'Quem pode ser o par de Helena?',
        'Ela não faz dupla com ela mesma. Quantas pessoas sobram?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Helena está num grupo de 6 pessoas. De quantas duplas diferentes ela pode fazer parte?',
      o: [],
      quadro: 'turma',
    },
    {
      hints: ['Quantas duplas de times existem?', 'São 28 duplas. Cada dupla joga quantas vezes?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'São 8 times. Cada time joga duas vezes com cada um dos outros. Quantos jogos há ao todo?',
      o: [],
      quadro: 'turma',
    },
    {
      hints: [
        'Com 4 pessoas, são 6 apertos. E com 5?',
        'n pessoas dão n × (n − 1) ÷ 2 apertos. Que n dá 36?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Numa festa, cada pessoa apertou a mão de todas as outras uma vez. Foram 36 apertos. Quantas pessoas havia?',
      o: [],
      quadro: 'apertos',
    },
    {
      hints: [
        'Escolha primeiro as duas casas dos A. De quantos jeitos dá?',
        'São 6 jeitos de pôr os A. Em cada um, o B e o C podem trocar de lugar.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quantas palavras diferentes se formam com as letras A, A, B e C, usando todas?',
      o: [],
      quadro: 'palavras',
    },
    {
      hints: [
        'Quantos passos para a direita leva do x = 1 ao x = 5?',
        'São 4 para a direita. E do y = 2 ao y = 5?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um caminho vai de (1, 2) até (5, 5), só para a direita e para cima, um passo por vez. Quantos passos ele tem?',
      o: [],
      quadro: 'andar',
    },
    {
      hints: [
        'Andar para baixo muda o x ou o y?',
        'O y começa em 4 e diminui 6. Ele passa do zero?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um ponto começa em (3, 4), anda 5 para a esquerda e 6 para baixo. Qual é o y dele agora?',
      o: [],
      quadro: 'andar',
      pontos: [3, 4],
      eixo: -7,
    },
    {
      hints: [
        'Todo caminho sobe uma vez só. Em que lugares ele pode subir?',
        'Ele pode subir em x = 0, 1, 2 ou 3.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Na grade, quantos caminhos diferentes vão de (0, 0) até (3, 1), só para a direita e para cima?',
      o: [],
      quadro: 'caminhos',
    },
    {
      hints: [
        'O eixo y é a linha em pé. O ponto passa para o outro lado dela.',
        'A distância até o eixo não muda. De que lado fica o novo ponto?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O ponto (3, 2) é refletido no eixo y. Qual é o x do novo ponto?',
      o: [],
      quadro: 'espelhoXY',
    },
    {
      hints: [
        'O ponto está à direita e um pouco acima. Depois de um quarto de volta, onde ele fica?',
        'Num giro de 90°, os números trocam de lugar, e um deles troca de sinal.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O ponto (4, 1) gira 90° em volta da origem, no sentido contrário ao do relógio. Qual é o x do novo ponto?',
      o: [],
      quadro: 'giro',
    },
    {
      hints: [
        'Meia volta leva o ponto para o lado oposto da origem.',
        'Os dois números mudam de sinal.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O ponto (2, 5) gira 180° em volta da origem. Qual é o y do novo ponto?',
      o: [],
      quadro: 'giro',
    },
    {
      hints: [
        'A distância até a origem fica 3 vezes maior.',
        'Os dois números são multiplicados por 3.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O ponto (2, 4) é ampliado 3 vezes a partir da origem. Qual é o y do novo ponto?',
      o: [],
      quadro: 'amplia',
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'lab',
      q: 'A está em (−2, 1) e B está em (2, 2). Qual é o x do ponto médio de AB?',
      o: [],
      lab: {
        start: { x: -2, y: 1 },
        target: { x: 2, y: 2 },
        commands: [],
        obstacles: [],
        heading: 0,
        unit: 2,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'O x do ponto médio',
      hints: [
        'Olhe o ponto amarelo no quadro. Sobre qual valor de x ele está?',
        'Some o x de A com o x de B e divida por 2.',
      ],
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'lab',
      q: 'A está em (−3, 1) e B está em (3, 2). Qual é o x do ponto médio de AB?',
      o: [],
      lab: {
        start: { x: -3, y: 1 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'O x do ponto médio',
      transfer: true,
      hints: [
        'Olhe o ponto amarelo no quadro. Sobre qual valor de x ele está?',
        'Some o x de A com o x de B e divida por 2.',
      ],
    },
    {
      hints: [
        'Some 17 e 15. Dá mais que 28. Por quê?',
        'Quem usa os dois foi contado duas vezes. Quanto passou de 28?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '28 pessoas usam o aplicativo A ou o B. 17 usam o A e 15 usam o B. Quantas usam os dois?',
      o: [],
      quadro: 'vennFalta',
    },
    {
      hints: [
        'Quantas pessoas fazem pelo menos um dos dois?',
        '21 + 19 conta os 9 duas vezes. Tire uma vez e compare com 36.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Numa turma de 36 pessoas, 21 leem, 19 jogam e 9 fazem os dois. Quantas não fazem nenhum?',
      o: [],
      quadro: 'vennFora',
    },
    {
      hints: [
        'Quem faz os dois também lê. Quantas pessoas leem?',
        'São 15 pessoas que leem, num total de 25.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '12 pessoas só leem, 8 só jogam, 3 fazem os dois e 2 não fazem nada. Quantos por cento dessas pessoas leem?',
      o: [],
      quadro: 'vennParte',
    },
    {
      hints: [
        'Somando 10, 8 e 7, quantas vezes contamos as pessoas do meio?',
        'Elas foram contadas 3 vezes. Deixe só uma vez.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Três clubes têm 10, 8 e 7 pessoas. Três pessoas estão nos 3 clubes, e as outras, em um só. Quantas pessoas há ao todo?',
      o: [],
      quadro: 'venn3',
      ns: [10, 8, 7, 3],
    },
    {
      hints: [
        'Tente pôr no máximo 2 livros em cada prateleira. Cabem todos?',
        'Com 2 em cada, cabem 6. E o 7º livro?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '7 livros vão para 3 prateleiras. Em qualquer arrumação, sempre há uma prateleira com pelo menos quantos livros?',
      o: [],
      quadro: 'gavetas',
    },
    {
      hints: ['Quais são as gavetas aqui? São 12.', 'Com 2 pessoas em cada mês, quantas cabem?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num grupo de 25 pessoas, sempre há pelo menos quantas que fazem aniversário no mesmo mês?',
      o: [],
      quadro: 'gavetas',
      ns: [25, 12],
    },
    {
      hints: [
        'Qual é o maior número de livros sem nenhuma caixa com 3?',
        'Com 2 em cada caixa são 10 livros. E mais um?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Há 5 caixas. Quantos livros garantem que alguma caixa tenha 3 ou mais?',
      o: [],
      quadro: 'gavetasMin',
    },
    {
      hints: [
        'Quantas notas diferentes há de 0 a 10?',
        'São 11 notas. Com 2 alunos em cada uma, quantos cabem?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '30 alunos tiraram notas inteiras de 0 a 10. Sempre há pelo menos quantos com a mesma nota?',
      o: [],
      quadro: 'gavetas',
      ns: [30, 11],
    },
    {
      hints: ['10% de 40 são 4 pessoas. Quantos grupos de 4 há em 24?', 'São 6 grupos de 10%.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '24 das 40 pessoas votaram em A. Quantos por cento são?',
      o: [],
      quadro: 'parteTodo',
    },
    {
      hints: ['A volta inteira tem 360°. Quanto é 10% dela?', '10% são 36°. E 60%?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num gráfico de setores, a opção A tem 60%. Quantos graus tem o setor de A?',
      o: [],
      quadro: 'setor',
    },
    {
      hints: ['Some as cinco notas.', 'A soma é 90. Reparta igualmente entre 5 notas.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'As notas foram 12, 15, 15, 18 e 30. Qual é a média?',
      o: [],
      quadro: 'nivelar',
    },
    {
      hints: [
        'A mediana é o valor do meio, com as notas em ordem.',
        'São 5 notas em ordem. Qual é a terceira?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'As notas foram 12, 15, 15, 18 e 30. Qual é a mediana?',
      o: [],
      quadro: 'pontas',
    },
    {
      hints: ['Quantas peças há na urna?', 'São 8 peças. Quantas delas são A?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma urna tem 3 peças A e 5 peças B, com a mesma chance de sair. Qual é a chance de sair uma peça A? Responda com uma fração.',
      o: [],
      quadro: 'urna',
    },
    {
      hints: ['Quais faces são maiores que 4?', 'Servem o 5 e o 6. São 2 em quantas faces?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um dado comum é lançado. Qual é a chance de sair um número maior que 4? Responda com uma fração.',
      o: [],
      quadro: 'dado',
      errors: [
        { value: 0.3333, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.333, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      hints: [
        'Se saiu par, quais faces ainda são possíveis?',
        'Podem ter saído 2, 4 ou 6. Quais são maiores que 3?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um dado foi lançado, e saiu um número par. Qual é a chance de ele ser maior que 3? Responda com uma fração.',
      o: [],
      quadro: 'dado',
      errors: [
        { value: 0.6667, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.667, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.67, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      hints: ['Quais faces são maiores que 2?', 'Podem ter saído 3, 4, 5 ou 6. Quais são pares?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um dado foi lançado, e saiu um número maior que 2. Qual é a chance de ele ser par? Responda com uma fração.',
      o: [],
      quadro: 'dado',
    },
    {
      hints: [
        'Escreva os pares que somam 8, com o primeiro e o segundo dado.',
        'São 5 pares: 2 e 6, 3 e 5, 4 e 4, 5 e 3, 6 e 2. Em quantos aparece o 6?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dois dados foram lançados, e a soma deu 8. Qual é a chance de um deles ser 6? Responda com uma fração.',
      o: [],
      quadro: 'doisDados',
      ns: [2, 6, 8],
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'P é verdadeira e Q é falsa. A frase “P e Q” é verdadeira ou falsa?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
      hints: [
        'A frase com “e” diz que as duas partes são verdadeiras. Aqui são?',
        'Basta uma parte falsa para a frase com “e” ser falsa. Alguma parte é falsa?',
      ],
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'P é falsa e Q é verdadeira. A frase “P ou Q” é verdadeira ou falsa?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
      hints: [
        'A frase com “ou” pede pelo menos uma parte verdadeira. Aqui há alguma?',
        'A frase com “ou” só é falsa quando as duas partes são falsas. As duas são?',
      ],
    },
    {
      i: 92,
      j: 0,
      t: 'logica',
      kind: 'justification',
      rubric: [
        'Você disse que o cartão é listrado?',
        'Você usou a regra: todo cartão triangular é listrado?',
      ],
      q: 'Todos os cartões triangulares são listrados. Um cartão é triangular. O que dá para concluir?',
      o: [],
      e: 'Ele é listrado. A regra vale para todo cartão triangular, e este é triangular.',
      limit: 4000,
      hints: [
        'Toque em “Triângulo liso”. Esse cartão respeita a regra?',
        'A regra vale para todo cartão triangular. O que ela diz deste?',
      ],
      antes: {
        q: 'O que dá para dizer do cartão?',
        o: ['É listrado', 'É liso', 'Não dá para saber'],
        e: [
          '',
          'A regra fala de todos os triangulares. Algum deles pode ser liso?',
          'Você sabe que ele é triangular. A regra fala dos triangulares?',
        ],
      },
    },
    {
      i: 91,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: [
        'Você disse que um total par continua par?',
        'Você disse que saem duas peças, uma dupla inteira?',
      ],
      q: 'Você tira duas peças de um monte. O total pode passar de par para ímpar? Explique.',
      o: [],
      e: 'Não. Um número é par quando forma duplas sem sobra. Tirar duas peças tira uma dupla inteira, e a sobra não muda.',
      limit: 4000,
      hints: [
        'Comece com 12 e tire duas. Depois comece com 13. O que acontece?',
        'As peças ficam em duplas. Quando sai uma dupla, a peça sozinha muda?',
      ],
      antes: {
        q: 'Tirando duas peças, um total par pode virar ímpar?',
        o: ['Sim', 'Não', 'Depende do monte'],
        e: [
          'De 12 tire 2: ficam 10. De 10 tire 2: ficam 8. Algum é ímpar?',
          '',
          'Teste montes pares diferentes: 12, 20 e 48. Algum resultado fica ímpar?',
        ],
      },
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número que entra e depois soma 3. Se entra 5, que número sai?',
      o: [],
      hints: [
        'No quadro, ponha 5 na entrada. O que a máquina faz primeiro?',
        'O dobro de 5 é 10. Falta somar 3.',
      ],
    },
    {
      hints: [
        'Volte pelo caminho. Qual foi a última coisa que a máquina fez?',
        'Antes de somar 3, ela tinha 14. Que número foi dobrado?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma máquina dobra o número que entra e depois soma 3. Saiu 17. Que número entrou?',
      o: [],
      quadro: 'maquina',
    },
    {
      hints: [
        'Chame a entrada de x. A saída é 2x + 3. Elas precisam ser iguais.',
        'Com números positivos, a saída é sempre maior. Teste negativos.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma máquina dobra o número que entra e depois soma 3. Que número sai igual ao que entrou?',
      o: [],
      quadro: 'maquina',
    },
    {
      hints: [
        'Teste com 5 nas duas máquinas.',
        'Na B, o 3 também é dobrado. Quanto isso acrescenta?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'A máquina A dobra e depois soma 3. A máquina B soma 3 e depois dobra. Com a mesma entrada, quanto a B dá a mais?',
      o: [],
      quadro: 'duasMaquinas',
    },
    {
      hints: ['Primeiro o quadrado: (−3) × (−3).', '(−3)² = 9. Depois tire 1.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Se f(x) = x² − 1, quanto vale f(−3)?',
      o: [],
      quadro: 'tabelaF',
      coef: [1, 0, -1],
      em: -3,
    },
    {
      hints: ['Que parte dos 3.500 passa de 2.000?', 'Passam 1.500 reais. Quanto é 10% disso?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um imposto cobra 10% só do que passa de R$ 2.000. Quem ganha R$ 3.500 paga quantos reais?',
      o: [],
      quadro: 'impostoParte',
    },
    {
      hints: ['Troque o x por −4.', 'A conta é 3 × (−4). Qual é o sinal?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Se f(x) = 3x, quanto vale f(−4)?',
      o: [],
      quadro: 'tabelaF',
      coef: [0, 3, 0],
      em: -4,
    },
    {
      hints: [
        'Quanto custam os 10 primeiros m³?',
        'Os 10 primeiros custam 40 reais. Quantos passaram de 10?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'A água custa R$ 4 por m³ até 10 m³ e R$ 6 por m³ que passar disso. Quantos reais custam 15 m³?',
      o: [],
      quadro: 'faixasAgua',
    },
    {
      hints: [
        'Comece pela de dentro: quanto vale g(3)?',
        'g(3) = 9. Agora ponha o 9 no lugar do x em f.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'f(x) = 2x + 1 e g(x) = x². Quanto vale f(g(3))?',
      o: [],
      quadro: 'composta',
      ns: [2, 1, 2, 3],
    },
    {
      hints: [
        'Que número não pode ficar embaixo numa divisão?',
        'A parte de baixo não pode ser zero. Quando 2x + 6 dá 0?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Em g(x) = 5/(2x + 6), qual é o único valor de x que não pode entrar?',
      o: [],
      quadro: 'denominador',
    },
    {
      hints: [
        'Um quadrado pode ser negativo?',
        'O menor valor do quadrado é 0. Quanto sobra na conta?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Qual é o menor valor que f(x) = (x + 4)² + 6 pode ter?',
      o: [],
      quadro: 'menorValor',
    },
    {
      hints: ['Agora a saída é 13. Escreva 2x + 1 = 13.', 'Tire 1 dos dois lados. 2x vale quanto?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Se f(x) = 2x + 1, para qual x temos f(x) = 13?',
      o: [],
      quadro: 'tabelaF',
      coef: [0, 2, 1],
      alvo: 13,
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x + 5 = 17. Quanto vale x?',
      o: [],
      hints: ['Tire 5 dos dois lados. Quanto vale 3x?', '3x = 12. Que número, vezes 3, dá 12?'],
    },
    {
      hints: ['O do meio é a média dos três. Quanto é 72 ÷ 3?', 'O do meio é 24. Qual vem depois?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Três números inteiros seguidos somam 72. Qual é o maior deles?',
      o: [],
      quadro: 'seguidos',
    },
    {
      hints: ['Tire 2x dos dois lados.', 'Fica 3x − 8 = 13. Some 8 dos dois lados.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '5x − 8 = 2x + 13. Quanto vale x?',
      o: [],
      quadro: 'doisLados',
      lados: [
        [5, -8],
        [2, 13],
      ],
      rot: ['5x − 8', '2x + 13'],
    },
    {
      hints: ['Multiplique tudo por 12, que serve para 3 e para 4.', 'Fica 4x + 3x = 168.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'x/3 + x/4 = 14. Quanto vale x?',
      o: [],
      quadro: 'doisLados',
      lados: [
        [0.5833333333333334, 0],
        [0, 14],
      ],
      rot: ['x/3 + x/4', '14'],
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 9 e x − y = 3. Quanto vale x?',
      o: [],
      hints: [
        'Escolha dois números que somam 9. A diferença entre eles dá 3?',
        'Some as duas linhas: o y some, e fica 2x = 9 + 3.',
      ],
    },
    {
      hints: [
        'Se todos fossem motos, quantas rodas seriam?',
        'Seriam 40 rodas. Cada carro no lugar de uma moto põe mais 2.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num estacionamento há carros e motos. São 20 veículos e 58 rodas. Quantos carros há?',
      o: [],
      quadro: 'rodas',
    },
    {
      hints: [
        'Pense no menor como 1 parte. O maior tem quantas partes?',
        'São 5 partes iguais que somam 50.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dois números somam 50, e um é o quádruplo do outro. Qual é o maior?',
      o: [],
      quadro: 'quadruplo',
    },
    {
      hints: [
        'Da segunda conta, x é 2 a mais que y.',
        'Troque x por y + 2 na primeira: 3y + 6 + 2y = 16.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '3x + 2y = 16 e x − y = 2. Quanto vale x?',
      o: [],
      quadro: 'sistema',
    },
    {
      i: 2,
      j: 2,
      t: '2',
      kind: 'numeric',
      q: 'Uma máquina faz y = 4x − 7. Que x entra para sair 45?',
      o: [],
      hints: [
        'A máquina multiplica por 4 e depois tira 7. Volte de trás para a frente: o que você desfaz primeiro?',
        '45 + 7 = 52, que é 4x. Que número, vezes 4, dá 52?',
      ],
    },
    {
      i: 0,
      j: 1,
      t: '0',
      kind: 'numeric',
      q: 'Resolva √(3x + 4) = 5. Quanto vale x?',
      o: [],
      hints: [
        'Qual número tem raiz quadrada igual a 5?',
        '3x + 4 = 25. Tire 4 dos dois lados e depois divida por 3.',
      ],
    },
    {
      hints: [
        'Quantas sabem depois de 1 hora? E depois de 2?',
        'Dobrar 5 vezes é multiplicar por 2 × 2 × 2 × 2 × 2.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um boato começa com 3 pessoas. A cada hora, dobra o número de pessoas que sabem. Quantas sabem depois de 5 horas?',
      o: [],
      quadro: 'dobra',
    },
    {
      hints: [
        '2¹⁰ são dez 2 multiplicados. Quantos se cortam com os de baixo?',
        'Sobram 10 − 7 = 3 fatores iguais a 2.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto é 2¹⁰ ÷ 2⁷?',
      o: [],
      quadro: 'cortaDois',
      ns: [10, 7],
    },
    {
      hints: ['Quantas vezes cabem 3 horas em 12?', 'São 4 metades: 800, 400, 200…'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'A cada 3 horas, metade de um remédio sai do corpo. De 800 mg, quantos mg restam depois de 12 horas?',
      o: [],
      quadro: 'metadeCada',
    },
    {
      hints: [
        'Quanto é 2 × 5? Forme pares com um 2 e um 5.',
        'São dez pares, e cada um vale 10. Como se escreve 10¹⁰?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quantos algarismos tem o número 2¹⁰ × 5¹⁰?',
      o: [],
      quadro: 'dezes',
    },
    {
      hints: ['Que número vezes ele mesmo dá 169?', '12 × 12 = 144. Tente o próximo.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um terreno quadrado tem área de 169 m². Quantos metros tem o lado?',
      o: [],
      quadro: 'quadradoLado',
    },
    {
      hints: ['Escreva 72 como um número vezes 2.', '72 = 36 × 2. Qual é a raiz de 36?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '√72 = k√2. Quanto vale k?',
      o: [],
      quadro: 'raizFora',
    },
    {
      hints: [
        'Que número, multiplicado três vezes por ele mesmo, dá 343?',
        '6 × 6 × 6 = 216. Tente o próximo.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um cubo tem volume de 343 cm³. Quantos centímetros tem a aresta?',
      o: [],
      quadro: 'cuboLado',
    },
    {
      hints: ['Calcule as duas raízes e some.', '3 + 4 = 7. E a raiz de 25?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto √9 + √16 dá a mais que √(9 + 16)?',
      o: [],
      quadro: 'duasRaizes',
    },
    {
      i: 0,
      j: 2,
      t: '0',
      kind: 'numeric',
      q: 'Se 3^(x + 1) = 81, quanto vale x?',
      o: [],
      hints: [
        'Escreva 81 como multiplicação de fatores 3. Quantos fatores são?',
        '81 = 3 × 3 × 3 × 3, com 4 fatores. Então x + 1 = 4.',
      ],
    },
    {
      hints: [
        'O 3 de baixo pede a raiz cúbica. Que número vezes ele três vezes dá 8?',
        'A raiz cúbica de 8 é 2. O 2 de cima pede o quadrado.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto vale 8 elevado a 2/3?',
      o: [],
      quadro: 'expFracao',
      ns: [8, 2, 3],
    },
    {
      hints: ['Multiplique as quatro partes. Duas delas são opostas.', '√7 × √7 = 7. E 2 × (−2)?'],
      i: 900,
      j: 1,
      t: 'livre',
      kind: 'numeric',
      q: '(√7 + 2)(√7 − 2) dá um número inteiro. Qual é ele?',
      o: [],
      quadro: 'conjugado',
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 3x + 5. Quanto vale P(1)?',
      o: [],
      hints: ['Troque todo x por 1. Quanto é 1²?', '1² = 1 e 3 × 1 = 3. Faça 1 − 3 + 5.'],
    },
    {
      i: 58,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 3x + 5. Quanto vale P(−2)?',
      o: [],
      hints: [
        'Troque todo x por −2. Quanto é (−2)²?',
        '(−2)² = 4 e −3 × (−2) = 6. Faça 4 + 6 + 5.',
      ],
    },
    {
      i: 59,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 5x + 2. Quanto vale P(4)?',
      o: [],
      hints: ['Troque todo x por 4. Quanto é 4²?', '4² = 16 e 5 × 4 = 20. Faça 16 − 20 + 2.'],
    },
    {
      hints: ['Troque o x por 2: 4 − 12 + k.', 'A conta fica −8 + k = 0.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'P(x) = x² − 6x + k, e P(2) = 0. Quanto vale k?',
      o: [],
      quadro: 'acheK',
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'lab',
      q: 'Qual é o grau do polinômio x² − 5x + 6?',
      o: [],
      lab: {
        a: 1,
        b: -5,
        c: 6,
        d: 11,
        e: 2,
        f: 10,
        p: 2,
        q: 3,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'O grau do polinômio',
      hints: [
        'Procure o x com o maior expoente. O número que o multiplica não pode ser zero.',
        'x² tem expoente 2, x tem expoente 1, e um número sozinho tem grau 0. Se tudo for zero, escreva “indefinido”.',
      ],
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'lab',
      q: 'Qual é o grau do polinômio x² − 7x + 12?',
      o: [],
      lab: {
        a: 1,
        b: -7,
        c: 12,
        d: 19,
        e: 2,
        f: 14,
        p: 3,
        q: 4,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'O grau do polinômio',
      transfer: true,
      hints: [
        'Procure o x com o maior expoente. O número que o multiplica não pode ser zero.',
        'x² tem expoente 2, x tem expoente 1, e um número sozinho tem grau 0. Se tudo for zero, escreva “indefinido”.',
      ],
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'lab',
      q: 'Quais valores de x fazem (x − 2)(x − 3) dar zero? Se forem dois, separe com ponto e vírgula.',
      o: [],
      lab: {
        a: 1,
        b: -5,
        c: 6,
        d: 11,
        e: 2,
        f: 10,
        p: 2,
        q: 3,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'Os valores de x',
      hints: [
        'Uma multiplicação dá zero quando um dos fatores é zero. Que x zera o primeiro fator?',
        'Ache o x que zera cada fator. Se for o mesmo, escreva só uma vez.',
      ],
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'lab',
      q: 'Quais valores de x fazem (x − 3)(x − 4) dar zero? Se forem dois, separe com ponto e vírgula.',
      o: [],
      lab: {
        a: 1,
        b: -7,
        c: 12,
        d: 19,
        e: 2,
        f: 14,
        p: 3,
        q: 4,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'Os valores de x',
      transfer: true,
      hints: [
        'Uma multiplicação dá zero quando um dos fatores é zero. Que x zera o primeiro fator?',
        'Ache o x que zera cada fator. Se for o mesmo, escreva só uma vez.',
      ],
    },
    {
      i: 0,
      j: 0,
      t: '0',
      kind: 'numeric',
      q: 'Quais números resolvem x² − 13x + 36 = 0? Escreva o maior.',
      o: [],
      hints: [
        'Procure dois números que somam 13 e multiplicados dão 36.',
        '4 e 9 somam 13, e 4 × 9 = 36. Qual deles é o maior?',
      ],
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 2 peças claras há 3 escuras. Com 8 claras, quantas escuras são precisas?',
      o: [],
      hints: [
        'De 2 para 8 claras, o lote se repetiu quantas vezes?',
        'São 4 lotes, e cada um tem 3 escuras.',
      ],
    },
    {
      hints: [
        'Cada grupo tem 3 claras e 5 escuras. Quantas peças são?',
        'São grupos de 8 peças. Quantos grupos há em 40?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'A cada 3 peças claras há 5 escuras. São 40 peças ao todo. Quantas são claras?',
      o: [],
      quadro: 'gruposRazao',
    },
    {
      hints: [
        'Com mais torneiras, o tempo aumenta ou diminui?',
        'Uma torneira sozinha levaria 6 × 4 = 24 horas. E 8 juntas?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '6 torneiras iguais enchem uma piscina em 4 horas. Em quantas horas 8 torneiras enchem?',
      o: [],
      quadro: 'inversa',
    },
    {
      hints: [
        'Quantos centímetros são 7 × 200.000?',
        '1 km tem 100.000 cm. Passe 1.400.000 cm para km.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num mapa, 1 cm vale 200.000 cm. Duas cidades ficam a 7 cm no mapa. Quantos quilômetros há entre elas?',
      o: [],
      quadro: 'trocaUnidade',
      unidades: ['cm', 'm', 'km'],
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 3 cm e foi ampliada 3 vezes. Quanto mede esse lado agora, em cm?',
      o: [],
      hints: [
        'Ampliar 3 vezes é multiplicar cada comprimento por 3.',
        'O lado media 3 cm. Quanto dá 3 vezes 3?',
      ],
    },
    {
      hints: [
        'Desenhe um quadrado de lado 1 e outro de lado 3.',
        'Quantos quadrados pequenos cabem no grande?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma figura foi ampliada: cada lado ficou 3 vezes maior. A área ficou quantas vezes maior?',
      o: [],
      quadro: 'areaAmplia',
    },
    {
      hints: [
        'Cada cm da maquete vale 50 cm. Quantos cm são 40 × 50?',
        'São 2.000 cm. Passe para metros.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma maquete usa a escala 1 : 50. Uma parede tem 40 cm na maquete. Quantos metros ela tem de verdade?',
      o: [],
      quadro: 'trocaUnidade',
      unidades: ['cm', 'm'],
    },
    {
      hints: [
        'O volume tem três medidas. Quantas vezes cresce cada uma?',
        'Cresce 10 × 10 × 10 vezes.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma maquete usa a escala 1 : 10. Uma caixa ocupa 2 cm³ na maquete. Quantos cm³ ela ocupa de verdade?',
      o: [],
      quadro: 'volumeEscala',
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'lab',
      q: 'O lado A mede 3 e a escala é 2. Quanto mede A no segundo retângulo?',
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
      label: 'O lado A do segundo retângulo',
      hints: [
        'Olhe a marca A nos dois retângulos. Por quanto ela foi multiplicada?',
        'Multiplique a medida de A pela escala. Dá para conferir com o lado B.',
      ],
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'lab',
      q: 'O lado A mede 3 e a escala é 3. Quanto mede A no segundo retângulo?',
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
      label: 'O lado A do segundo retângulo',
      transfer: true,
      hints: [
        'Olhe a marca A nos dois retângulos. Por quanto ela foi multiplicada?',
        'Multiplique a medida de A pela escala. Dá para conferir com o lado B.',
      ],
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'A reta passa por A (0, 0) e B (1, 2). Qual é a inclinação dela?',
      o: [],
      lab: {
        a: 2,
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
      label: 'A inclinação',
      hints: [
        'A inclinação é quanto o y muda quando o x aumenta 1. De A para B, o x aumenta 1.',
        'Tire o y de A do y de B. Se a reta desce, o resultado é negativo.',
      ],
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'A reta passa por A (0, 0) e B (1, 3). Qual é a inclinação dela?',
      o: [],
      lab: {
        a: 3,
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
      label: 'A inclinação',
      transfer: true,
      hints: [
        'A inclinação é quanto o y muda quando o x aumenta 1. De A para B, o x aumenta 1.',
        'Tire o y de A do y de B. Se a reta desce, o resultado é negativo.',
      ],
    },
    {
      i: 126,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 3 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hints: [
        'O 1º termo é 3. O 2º é 3 + 3. Continue até o 4º.',
        'Do 1º ao 4º termo são três saltos de 3.',
      ],
    },
    {
      hints: [
        'Quantos quadrados novos vêm depois do primeiro?',
        'São 4 palitos do primeiro e 9 vezes 3 dos outros.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quadrados de palito ficam colados em fila. O 1º usa 4 palitos, e cada novo usa mais 3. Quantos palitos há em 10 quadrados?',
      o: [],
      quadro: 'palitos',
      ns: [1, 4, 3, 10],
    },
    {
      hints: [
        'Tire os 4 palitos do primeiro.',
        'Sobram 57. Quantos quadrados de 3 palitos dá para fazer?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quadrados de palito ficam colados em fila. O 1º usa 4 palitos, e cada novo usa mais 3. Com 61 palitos, quantos quadrados saem?',
      o: [],
      quadro: 'palitos',
      meta: 61,
    },
    {
      hints: ['Quanto cada triângulo tem a mais que o anterior?', 'O 8º soma 1 + 2 + 3 + … + 8.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Bolinhas formam triângulos: 1, 3, 6, 10… Quantas bolinhas tem o 8º triângulo?',
      o: [],
      quadro: 'triangular',
      meta: 8,
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 3 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hints: [
        'PA é a progressão aritmética: a cada termo, soma-se sempre o mesmo número, a razão. Do 1º ao 10º termo, quantos saltos há?',
        'São 9 saltos de 3, a partir de 3. Quanto é 9 × 3?',
      ],
    },
    {
      hints: ['Do 1º ao 10º termo são quantos passos?', 'São 9 passos de −3, a partir do 20.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma PA começa em 20 e tem razão −3. Qual é o décimo termo?',
      o: [],
      quadro: 'passosPA',
      ns: [20, -3, 10],
    },
    {
      hints: [
        'Do 5º ao 9º termo são 4 passos. Quanto subiu?',
        'Subiu 16 em 4 passos: a razão é 4. Volte 4 passos do 17.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Numa PA, o 5º termo é 17 e o 9º é 33. Qual é o 1º?',
      o: [],
      quadro: 'paDupla',
    },
    {
      hints: [
        'Qual é o décimo termo?',
        'Some o primeiro com o último, o segundo com o penúltimo… Quantos pares há?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma PA começa com 3, 6, 9… Quanto dá a soma dos 10 primeiros termos?',
      o: [],
      quadro: 'somaPares',
      ns: [3, 6, 9, 10],
    },
    {
      i: 7,
      j: 0,
      t: '7',
      kind: 'numeric',
      q: 'Na PA 7, 11, 15, 19, …, qual é o 20º termo?',
      o: [],
      hints: [
        'Cada termo é o anterior mais 4. Do 1º ao 20º termo, quantos saltos há?',
        'São 19 saltos de 4, a partir do 7. Quanto é 19 × 4?',
      ],
    },
    {
      i: 7,
      j: 1,
      t: '7',
      kind: 'choice',
      q: 'Uma PA tem a₃ = 10 e a₇ = 22. Qual é a razão dela?',
      o: ['3', '4', '12'],
      hints: [
        'De a₃ até a₇, quantos saltos há?',
        'São 4 saltos, que somam 22 − 10 = 12. Quanto vale cada salto?',
      ],
    },
    {
      i: 7,
      j: 2,
      t: '7',
      kind: 'numeric',
      q: 'Na PA 100, 94, 88, …, em que posição está o 40?',
      o: [],
      hints: [
        'De um termo para o outro, a PA perde 6. Quantos saltos de 6 vão de 100 até 40?',
        'São 60 ÷ 6 = 10 saltos. O 100 está na posição 1: onde você chega?',
      ],
    },
    {
      i: 7,
      j: 3,
      t: '7',
      kind: 'choice',
      q: 'x, 2x + 1 e 4x − 3 estão em PA. Quanto vale x?',
      o: ['2', '4', '5'],
      hints: [
        'Numa PA, os dois aumentos são iguais. Teste cada alternativa nos três termos.',
        'O primeiro aumento é x + 1, e o segundo é 2x − 4. Para que x eles são iguais?',
      ],
    },
    {
      i: 7,
      j: 4,
      t: '7',
      kind: 'numeric',
      q: 'Quantos múltiplos de 7 existem entre 100 e 500?',
      o: [],
      hints: [
        'Qual é o primeiro múltiplo de 7 depois de 100? E o último antes de 500?',
        'Vão de 105 até 497. De 105 a 497 são 392 ÷ 7 = 56 saltos. Quantos números isso dá?',
      ],
    },
    {
      i: 7,
      j: 5,
      t: '7',
      kind: 'choice',
      q: 'Uma PA tem 3 termos, e a soma deles é 45. Quanto vale o termo do meio?',
      o: ['45', '22,5', '15'],
      hints: [
        'Numa PA, o que falta ao primeiro termo sobra no último. Os três valem, juntos, 3 vezes o do meio.',
        'Três vezes o termo do meio dá 45.',
      ],
    },
    {
      i: 7,
      j: 6,
      t: '7',
      kind: 'numeric',
      q: 'Os degraus de uma escada têm alturas em PA. O 1º fica a 18 cm do chão, e o 10º, a 180 cm. A que altura fica o 4º, em cm?',
      o: [],
      hints: [
        'Do 1º ao 10º degrau são 9 intervalos iguais. Quanto mede cada um?',
        'Cada intervalo mede (180 − 18) ÷ 9 = 18 cm. Do 1º ao 4º degrau são 3 intervalos.',
      ],
    },
    {
      i: 7,
      j: 7,
      t: '7',
      kind: 'choice',
      q: 'Uma PA começa em 2 e tem razão 5. Qual é o primeiro termo maior que 100?',
      o: ['100', '102', '107'],
      hints: [
        'Os termos são 2, 7, 12, 17, … Em que algarismos eles terminam?',
        'O 97 é termo da PA. Qual é o próximo?',
      ],
    },
    {
      i: 8,
      j: 0,
      t: '8',
      kind: 'numeric',
      q: 'Uma escada tem 10 degraus. O 1º leva 4 peças, o 2º leva 7, o 3º leva 10, e assim por diante. Quantas peças ela leva ao todo?',
      o: [],
      hints: [
        'Quantas peças tem o 10º degrau? São 9 aumentos de 3 a partir de 4.',
        'O 10º degrau tem 31. O primeiro com o último dá 35, e o segundo com o penúltimo também. São 5 pares.',
      ],
    },
    {
      i: 8,
      j: 1,
      t: '8',
      kind: 'numeric',
      q: 'Um cultivo começa com 5 unidades e triplica a cada etapa. Quantas unidades há depois de 4 etapas?',
      o: [],
      hints: [
        'Depois da 1ª etapa há 5 × 3 = 15. E depois da 2ª?',
        '15, 45, 135… Triplique mais uma vez.',
      ],
    },
    {
      i: 8,
      j: 2,
      t: '8',
      kind: 'numeric',
      q: 'A sequência começa em a₁ = 2. Cada termo é o triplo do anterior menos 1. Quanto vale a₄?',
      o: [],
      hints: [
        'Para achar o próximo, multiplique por 3 e tire 1. Começando em 2, quanto vale a₂?',
        'a₂ = 5 e a₃ = 3 × 5 − 1 = 14. Falta um passo.',
      ],
    },
    {
      i: 9,
      j: 0,
      t: '9',
      kind: 'numeric',
      q: 'Um atleta corre 2 km no 1º dia e aumenta 0,5 km a cada dia, durante 9 dias. Quantos km corre ao todo?',
      o: [],
      hints: [
        'Quanto a pessoa corre no 9º dia? São 8 aumentos de 0,5 km a partir de 2.',
        'No 9º dia são 6 km. O primeiro com o último dá 8, e o do meio corre 4 km. Quanto dá 9 dias de 4 km em média?',
      ],
    },
    {
      i: 9,
      j: 1,
      t: '9',
      kind: 'numeric',
      q: 'Uma sequência começa em 96, e cada termo é metade do anterior. Qual é o quinto termo?',
      o: [],
      hints: [
        'O 1º termo é 96, e o 2º é metade dele. Continue até o 5º.',
        '96, 48, 24… Faltam dois termos.',
      ],
    },
    {
      i: 9,
      j: 2,
      t: '9',
      kind: 'numeric',
      q: 'b₁ = 1, b₂ = 4, e cada termo seguinte é a soma dos dois anteriores. Quanto vale b₆?',
      o: [],
      hints: ['b₃ é 1 + 4 = 5. E b₄, que soma b₂ e b₃?', '1, 4, 5, 9, 14… Some os dois últimos.'],
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Somando os primeiros números ímpares, forma-se um quadrado: 1 + 3 = 2² e 1 + 3 + 5 = 3². Quanto dá a soma dos 5 primeiros?',
      o: [],
      hints: [
        'No quadro, cada número ímpar entra como uma borda em L. Quantas casas tem o quadrado com 3 bordas?',
        'Com 5 números ímpares, o quadrado tem lado 5. Quantas casas ele tem?',
      ],
    },
    {
      hints: [
        'Quantos ímpares há de 1 a 19?',
        'São 10 ímpares. Eles cobrem um quadrado de lado 10.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto dá 1 + 3 + 5 + … + 19?',
      o: [],
      quadro: 'quadradoImpar',
    },
    {
      hints: ['Quantos pares há de 2 a 16?', 'São 8 pares. Eles cobrem um retângulo de 8 por 9.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto dá 2 + 4 + 6 + … + 16?',
      o: [],
      quadro: 'paresRet',
    },
    {
      hints: [
        'Quanto dá a soma dos ímpares de 1 a 39?',
        'São 20 ímpares de 1 a 39. Tire os 10 primeiros, que vão até 19.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto dá 21 + 23 + 25 + … + 39?',
      o: [],
      quadro: 'imparesMeio',
    },
    {
      i: 6,
      j: 0,
      t: '6',
      kind: 'numeric',
      q: 'Você quer provar por indução uma regra que vale para todo inteiro n ≥ 4. Qual é o primeiro caso a conferir?',
      o: [],
      hints: [
        'Quais números cumprem n ≥ 4? Escreva o menor deles.',
        'O sinal ≥ quer dizer “maior ou igual”. O próprio 4 entra?',
      ],
    },
    {
      i: 6,
      j: 1,
      t: '6',
      kind: 'choice',
      q: 'A soma 1 + 3 + … + (2k − 1) vale k². Para chegar ao caso k + 1, qual número entra na soma?',
      o: ['2k + 1', '2k − 1', 'k + 1'],
      hints: [
        'Teste com k = 3: a soma é 1 + 3 + 5. Qual é o próximo ímpar?',
        'Com k = 3, o próximo ímpar é 7. Qual das alternativas dá 7 quando k = 3?',
      ],
    },
    {
      i: 6,
      j: 2,
      t: '6',
      kind: 'numeric',
      q: 'Uma torre começa com 3 blocos e ganha 2 em cada etapa. Quantos blocos tem depois de 7 etapas?',
      o: [],
      hints: [
        'Quantos blocos entram nas 7 etapas, de 2 em 2?',
        'Entram 14 blocos. Junte os 3 que já estavam na torre.',
      ],
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 33° e 57°. Quanto mede o terceiro, em graus?',
      o: [],
      hints: [
        'Os três ângulos somam 180°. Quanto já dão 33° e 57°?',
        '33° + 57° = 90°. Quanto falta para 180°?',
      ],
    },
    {
      hints: ['Os três ângulos somam 180°.', '3x + 60 = 180. Quanto vale 3x?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de x, x + 20 e x + 40 graus. Quanto vale x?',
      o: [],
      quadro: 'somaAng',
      partes: [
        [1, 0],
        [1, 20],
        [1, 40],
      ],
      alvo: 180,
    },
    {
      hints: [
        'O ângulo reto usa 90°. Quanto sobra para os outros dois?',
        'Sobram 90° em 3 partes iguais.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num triângulo retângulo, um ângulo agudo é o dobro do outro. Quantos graus tem o menor?',
      o: [],
      quadro: 'somaAng',
      partes: [
        [1, 0],
        [2, 0],
        [0, 90],
      ],
      alvo: 180,
      nome: 'O menor',
    },
    {
      hints: ['Quanto somam os dois ângulos?', 'São 180° em 5 partes iguais.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dois ângulos lado a lado formam uma linha reta. Um é 4 vezes o outro. Quantos graus tem o menor?',
      o: [],
      quadro: 'somaAng',
      partes: [
        [1, 0],
        [4, 0],
      ],
      alvo: 180,
      nome: 'O menor',
      passo: 1,
      cap: 'Juntos, os dois ângulos somam 180°',
    },
    {
      hints: ['Dois ângulos vizinhos formam uma linha reta. Quanto somam?', '3x + 30 = 180.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Duas retas se cruzam. Dois ângulos vizinhos medem 2x + 10 e x + 20 graus. Quanto vale x?',
      o: [],
      quadro: 'somaAng',
      partes: [
        [2, 10],
        [1, 20],
      ],
      alvo: 180,
      cap: 'Juntos, os vizinhos somam 180°',
    },
    {
      i: 3,
      j: 2,
      t: '3',
      kind: 'numeric',
      q: 'Num triângulo isósceles, o ângulo entre os lados iguais mede 40°. Quanto mede cada ângulo da base, em graus?',
      o: [],
      hints: [
        'Tire os 40° do vértice de 180°. Quanto sobra para os dois ângulos da base?',
        'Sobram 140° para dois ângulos iguais.',
      ],
    },
    {
      i: 3,
      j: 3,
      t: '3',
      kind: 'choice',
      q: 'O ângulo externo de um triângulo mede 110°. Um dos dois ângulos de dentro que não encostam nele mede 45°. Quanto mede o outro?',
      o: ['65°', '35°', '70°'],
      hints: [
        'O ângulo externo é igual à soma dos dois ângulos de dentro que não encostam nele.',
        'Um deles mede 45°. Quanto falta para 110°?',
      ],
    },
    {
      i: 3,
      j: 5,
      t: '3',
      kind: 'choice',
      q: 'Duas retas paralelas são cortadas por uma terceira. Um dos oito ângulos mede 70°. Quanto medem os outros sete?',
      o: ['70°, 110° e 90°', 'Todos 70°', '70° ou 110°'],
      hints: [
        'O ângulo de 70° e o vizinho formam uma reta, que tem 180°. Quanto mede o vizinho?',
        'Na outra paralela, os ângulos se repetem nas mesmas posições. Aparece alguma medida nova?',
      ],
    },
    {
      i: 3,
      j: 6,
      t: '3',
      kind: 'numeric',
      q: 'Os ângulos de um triângulo estão na razão 2 : 3 : 4. Quanto mede o maior, em graus?',
      o: [],
      hints: [
        'Quantas partes há ao todo, somando 2, 3 e 4?',
        'São 9 partes em 180°, e cada uma vale 20°. O maior ângulo tem 4 partes.',
      ],
    },
    {
      i: 4,
      j: 0,
      t: '4',
      kind: 'numeric',
      q: 'Os ângulos de um triângulo medem 2x, 3x e 4x graus. Quanto vale x?',
      o: [],
      hints: ['Junte 2x, 3x e 4x. Quantos x há na soma?', 'São 9x, e os três ângulos somam 180°.'],
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'O ângulo azul mede 30°. Quanto mede o vermelho, ao lado dele na mesma reta?',
      o: [],
      lab: {
        a: 3,
        b: 4,
        c: 5,
        angle: 30,
        secondAngle: 60,
        radius: 3,
        distance: 5,
        ratio: 'seno',
        law: 'cossenos',
      },
      label: 'O ângulo vermelho, em graus',
      hints: [
        'Juntos, o azul e o vermelho formam uma reta. Quantos graus tem meia volta?',
        'Meia volta tem 180°. Tire a medida do azul.',
      ],
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'O ângulo azul mede 45°. Quanto mede o vermelho, ao lado dele na mesma reta?',
      o: [],
      lab: {
        a: 5,
        b: 12,
        c: 13,
        angle: 45,
        secondAngle: 60,
        radius: 4,
        distance: 8,
        ratio: 'cosseno',
        law: 'senos',
      },
      label: 'O ângulo vermelho, em graus',
      transfer: true,
      hints: [
        'Juntos, o azul e o vermelho formam uma reta. Quantos graus tem meia volta?',
        'Meia volta tem 180°. Tire a medida do azul.',
      ],
    },
    {
      hints: ['Qual é a área do retângulo inteiro?', 'São 48 m². Tire o canto que falta.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um terreno em L é um retângulo de 8 m por 6 m sem um canto de 3 m por 2 m. Qual é a área dele, em m²?',
      o: [],
      quadro: 'terrenoL',
    },
    {
      hints: [
        'Comece com lado 10. Qual é a área antes e depois?',
        'A área passou de 100 para 11 × 11.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O lado de um quadrado aumentou 10%. Quantos por cento a área aumentou?',
      o: [],
      quadro: 'areaPorcento',
    },
    {
      hints: [
        'O contorno tem quantas partes iguais ao lado menor?',
        'São 6 partes que somam 30 cm. Quanto mede cada lado?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um retângulo tem perímetro de 30 cm, e um lado é o dobro do outro. Qual é a área dele, em cm²?',
      o: [],
      quadro: 'perimetroDobro',
    },
    {
      hints: [
        'Quanto mede cada ângulo de um hexágono regular?',
        'Cada ângulo tem 120°. Quantos completam 360°?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Hexágonos regulares se encaixam em volta de um ponto, sem deixar espaço. Quantos se encontram ali?',
      o: [],
      quadro: 'emVolta',
    },
    {
      i: 3,
      j: 1,
      t: '3',
      kind: 'choice',
      q: 'Quanto somam os ângulos de dentro de um hexágono, que tem 6 lados?',
      o: ['720°', '1.080°', '540°'],
      hints: [
        'No quadro, ajuste para 6 lados. Em quantos triângulos ele se divide?',
        'São 4 triângulos, e os ângulos de cada um somam 180°.',
      ],
    },
    {
      i: 3,
      j: 4,
      t: '3',
      kind: 'numeric',
      q: 'Cada ângulo de dentro de um polígono regular mede 150°. Quantos lados ele tem?',
      o: [],
      hints: [
        'O ângulo de dentro e o de fora somam 180°. Quanto mede o de fora?',
        'O de fora mede 30°. Quantas vezes ele cabe em 360°?',
      ],
    },
    {
      i: 3,
      j: 7,
      t: '3',
      kind: 'choice',
      q: 'Num quadrilátero, três ângulos medem 80°, 95° e 100°. Quanto mede o quarto?',
      o: ['275°', '85°', '95°'],
      hints: [
        'Um quadrilátero se divide em dois triângulos. Quanto somam os quatro ângulos?',
        'Os quatro somam 360°, e os três dados somam 275°.',
      ],
    },
    {
      i: 5,
      j: 0,
      t: '5',
      kind: 'numeric',
      q: 'Cada ângulo de fora de um polígono regular mede 24°. Quantos lados ele tem?',
      o: [],
      hints: [
        'Os ângulos de fora, juntos, completam uma volta de 360°. Quantos de 24° cabem nela?',
        '10 ângulos de 24° dão 240°. Quantos faltam para 360°?',
      ],
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'lab',
      q: 'Cada quadrado tem 1 cm de lado. Qual é a área da figura toda, em cm²?',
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
      label: 'A área, em cm²',
      hints: [
        'Quantos quadrados a figura tem? E qual é a área de um só?',
        'A área de um quadrado é lado × lado. Multiplique pela quantidade de quadrados.',
      ],
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'lab',
      q: 'Cada quadrado tem 2 cm de lado. Qual é a área da figura toda, em cm²?',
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
      label: 'A área, em cm²',
      transfer: true,
      hints: [
        'Quantos quadrados a figura tem? E qual é a área de um só?',
        'A área de um quadrado é lado × lado. Multiplique pela quantidade de quadrados.',
      ],
    },
    {
      i: 4,
      j: 1,
      t: '4',
      kind: 'numeric',
      q: 'Um triângulo tem base de 17 cm e área de 102 cm². Quanto mede a altura, em cm?',
      o: [],
      hints: [
        'O triângulo é metade de um retângulo de mesma base e altura. Qual é a área desse retângulo?',
        'O retângulo tem 204 cm², e a base mede 17 cm.',
      ],
    },
    {
      i: 5,
      j: 1,
      t: '5',
      kind: 'numeric',
      q: 'Um trapézio tem bases de 9 cm e 15 cm e altura de 7 cm. Qual é a área dele, em cm²?',
      o: [],
      hints: [
        'Dois trapézios iguais, um deles girado, formam um paralelogramo. Quanto mede a base dele?',
        'A base é 9 + 15 = 24 cm, e a altura é 7 cm. O trapézio é metade disso.',
      ],
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'A área de um círculo de raio 3 é k × π. Quanto vale k?',
      o: [],
      hints: [
        'A área do círculo é π vezes o raio ao quadrado. Qual parte dessa conta é o k?',
        'k é o raio vezes ele mesmo: 3 × 3.',
      ],
    },
    {
      hints: ['Quanto mede o diâmetro da roda?', 'O contorno é π vezes o diâmetro.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma roda tem raio de 7 cm. O contorno dela mede k × π cm. Quanto vale k?',
      o: [],
      quadro: 'rodaRola',
    },
    {
      hints: ['Quais são os raios? Eleve cada um ao quadrado.', 'As áreas são 400π e 100π.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma pizza tem 40 cm de diâmetro, e outra tem 20 cm. A área da maior é quantas vezes a da menor?',
      o: [],
      quadro: 'duasPizzas',
    },
    {
      hints: [
        'Que raio, multiplicado por ele mesmo, dá 64?',
        'O raio é 8. O contorno é π vezes o diâmetro.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'A área de um círculo é 64π cm². O contorno dele mede k × π cm. Quanto vale k?',
      o: [],
      quadro: 'raioDaArea',
    },
    {
      i: 4,
      j: 2,
      t: '4',
      kind: 'numeric',
      q: 'Um setor de 120° fica num círculo de raio 6 cm. A área do setor é k × π cm². Quanto vale k?',
      o: [],
      hints: [
        '120° é que parte de uma volta de 360°?',
        '120° é um terço da volta. O círculo inteiro tem área 36π.',
      ],
    },
    {
      i: 5,
      j: 2,
      t: '5',
      kind: 'numeric',
      q: 'Uma coroa circular tem raio de fora 8 cm e raio de dentro 3 cm. A área dela é k × π cm². Quanto vale k?',
      o: [],
      hints: [
        'A coroa é o círculo grande sem o círculo de dentro. Qual é a área de cada um?',
        'O grande tem 64π, e o de dentro tem 9π.',
      ],
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 9 cm e 12 cm. Quanto mede a hipotenusa, em cm?',
      o: [],
      hints: [
        'Em todo triângulo retângulo, hipotenusa² = cateto² + cateto². Quanto dá 9² + 12²?',
        '9² + 12² = 81 + 144 = 225. Que número, vezes ele mesmo, dá 225?',
      ],
    },
    {
      hints: [
        'A hipotenusa é o lado maior. O quadrado dela é a soma dos outros dois.',
        '13² − 5² = 169 − 25.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num triângulo retângulo, a hipotenusa mede 13 cm, e um cateto, 5 cm. Quanto mede o outro cateto, em cm?',
      o: [],
      quadro: 'cateto',
    },
    {
      hints: ['A escada é o lado maior do triângulo.', '2,5² − 2,4² = 6,25 − 5,76.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma escada de 2,5 m alcança 2,4 m de altura num muro. A quantos metros do muro está o pé dela?',
      o: [],
      quadro: 'cateto',
      passo: 0.1,
      nome: 'Distância',
    },
    {
      hints: ['A diagonal corta a tela em dois triângulos retângulos.', '8² + 15² = 64 + 225.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma tela mede 8 cm por 15 cm. Quantos centímetros tem a diagonal dela?',
      o: [],
      quadro: 'diagonal',
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos medem 9 e 12. Qual é o seno do ângulo em frente ao cateto 9? Responda com uma fração.',
      o: [],
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Primeiro, quanto mede a hipotenusa?',
        '9² + 12² = 225, então a hipotenusa mede 15. O cateto oposto mede 9.',
      ],
    },
    {
      hints: [
        'A tangente é o cateto oposto dividido pelo cateto vizinho.',
        'O oposto mede 12, e o vizinho, 5.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos medem 12 e 5. Qual é a tangente do ângulo em frente ao cateto 12?',
      o: [],
      quadro: 'razoesTri',
      tri: [12, 5, 13],
    },
    {
      hints: [
        'O cosseno é o cateto vizinho dividido pela hipotenusa. Quanto mede a hipotenusa?',
        '8² + 15² = 289. A hipotenusa mede 17. Qual cateto encosta no ângulo?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos medem 8 e 15. Qual é o cosseno do ângulo em frente ao cateto 8? Responda com uma fração.',
      o: [],
      quadro: 'razoesTri',
      tri: [8, 15, 17],
      falta: 17,
      errors: [
        { value: 0.8824, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.882, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.88, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      hints: [
        'Desenhe o cateto oposto com 20 e a hipotenusa com 29. Quanto mede o outro cateto?',
        '29² − 20² = 441. O outro cateto mede 21.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O seno de um ângulo agudo é 20/29. Qual é a tangente dele? Responda com uma fração.',
      o: [],
      quadro: 'razoesTri',
      tri: [20, 21, 29],
      falta: 21,
      errors: [
        { value: 0.9524, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.952, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.95, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      i: 10,
      j: 0,
      t: '10',
      kind: 'choice',
      q: 'Um triângulo retângulo tem catetos 3 e 4. Qual é o seno do ângulo em frente ao cateto 3?',
      o: ['4/5', '3/5', '3/4'],
      hints: [
        'Primeiro, quanto mede a hipotenusa de catetos 3 e 4?',
        'A hipotenusa mede 5. O seno é o cateto oposto dividido por ela.',
      ],
    },
    {
      i: 10,
      j: 1,
      t: '10',
      kind: 'numeric',
      q: 'Num triângulo retângulo, a hipotenusa mede 10 e um ângulo tem seno 0,6. Quanto mede o cateto em frente a ele?',
      o: [],
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Aqui, cateto ÷ 10 = 0,6.',
        'Para desfazer a divisão por 10, multiplique 0,6 por 10.',
      ],
    },
    {
      i: 10,
      j: 2,
      t: '10',
      kind: 'choice',
      q: 'Quanto vale sen² θ + cos² θ para um ângulo agudo θ?',
      o: ['Depende do ângulo', '2', '1'],
      hints: [
        'Teste com o triângulo de lados 3, 4 e 5: (3/5)² + (4/5)².',
        'As frações somam (a² + b²)/c². O que Pitágoras diz sobre a² + b²?',
      ],
    },
    {
      i: 11,
      j: 0,
      t: '11',
      kind: 'numeric',
      q: 'Num triângulo retângulo, o cateto oposto a θ mede 8 e a hipotenusa mede 17. Quanto vale sen θ? Responda com uma fração.',
      o: [],
      errors: [
        {
          value: 8,
          feedback:
            '8 é só o cateto oposto. O seno compara esse cateto com a hipotenusa: é uma divisão.',
        },
        { value: 2.125, feedback: 'Você inverteu a divisão. No seno, a hipotenusa fica embaixo.' },
        { value: 0.4706, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.471, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.47, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.4705, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Qual número fica embaixo?',
        'Em cima vai o cateto oposto, 8. Embaixo vai a hipotenusa, 17.',
      ],
    },
    {
      i: 10,
      j: 3,
      t: '10',
      kind: 'numeric',
      q: 'Uma rampa sobe 1 metro a cada 8 metros na horizontal. Qual é a tangente do ângulo dela? Use três casas depois da vírgula.',
      o: [],
      hints: [
        'A tangente é a subida dividida pela distância na horizontal.',
        'A rampa sobe 1 e anda 8 na horizontal. Quanto é 1 ÷ 8?',
      ],
    },
    {
      i: 10,
      j: 4,
      t: '10',
      kind: 'choice',
      q: 'θ é um ângulo agudo, e sen θ = 0,8. Quanto vale cos θ?',
      o: ['0,2', '0,8', '0,6'],
      hints: [
        'sen² θ + cos² θ = 1. Quanto é 0,8²?',
        '0,8² = 0,64, então cos² θ = 0,36. Falta tirar a raiz.',
      ],
    },
    {
      i: 10,
      j: 5,
      t: '10',
      kind: 'numeric',
      q: 'Uma escada de 5 m está encostada num muro. O cosseno do ângulo dela com o chão é 0,6. A quantos metros do muro está o pé da escada?',
      o: [],
      hints: [
        'O cosseno é o cateto adjacente dividido pela hipotenusa. Qual deles é a escada?',
        'A escada é a hipotenusa: distância ÷ 5 = 0,6.',
      ],
    },
    {
      i: 10,
      j: 6,
      t: '10',
      kind: 'choice',
      q: 'Num triângulo retângulo, α e β são os dois ângulos agudos. O que é sempre verdade?',
      o: ['sen α = sen β', 'tg α = tg β', 'sen α = cos β'],
      hints: [
        'O cateto que fica em frente a α encosta em qual ângulo?',
        'No triângulo 3, 4 e 5, sen α = 3/5. O que dá 3/5 no ângulo β?',
      ],
    },
    {
      i: 10,
      j: 7,
      t: '10',
      kind: 'numeric',
      q: 'A torre está a 40 m de você. A tangente do ângulo de visão até o topo é 0,75. Quantos metros tem a torre?',
      o: [],
      hints: [
        'A tangente é a altura dividida pela distância no chão.',
        'altura ÷ 40 = 0,75. Para desfazer a divisão, multiplique.',
      ],
    },
    {
      i: 11,
      j: 1,
      t: '11',
      kind: 'numeric',
      q: 'Dois lados de um triângulo medem 5 e 8 e formam um ângulo de 60°. Quanto mede o lado oposto a esse ângulo?',
      o: [],
      hints: [
        'Use a lei dos cossenos: some 5² com 8² e tire 2 × 5 × 8 × cos 60°.',
        'cos 60° vale 1/2, então a conta é 25 + 64 − 40. Depois tire a raiz.',
      ],
      quadro: 'abreAngulo',
    },
    {
      i: 11,
      j: 2,
      t: '11',
      kind: 'numeric',
      q: 'Dois lados de um triângulo medem 9 cm e 14 cm e formam um ângulo de 30°. Qual é a área em cm²?',
      o: [],
      hints: [
        'Primeiro ache a altura sobre o lado de 14 cm: 9 × sen 30°.',
        'sen 30° vale 1/2, então a altura é 4,5 cm. A área é base vezes altura, dividido por 2.',
      ],
    },
    {
      hints: [
        'Em que lugar do cubo ficam os cubinhos com 3 faces à mostra?',
        'Eles ficam nos cantos. Quantos cantos tem um cubo?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um cubo de 3 por 3 por 3 cubinhos foi pintado por fora. Quantos cubinhos têm 3 faces pintadas?',
      o: [],
      quadro: 'cuboPintado',
    },
    {
      hints: [
        'Eles ficam nas arestas, entre dois cantos.',
        'Cada aresta tem 1 cubinho desses. Quantas arestas há?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um cubo de 3 por 3 por 3 cubinhos foi pintado por fora. Quantos cubinhos têm só 2 faces pintadas?',
      o: [],
      quadro: 'cuboPintado',
    },
    {
      hints: [
        'Quantos cubinhos há em cada aresta, sem os cantos?',
        'São 2 em cada aresta, e o cubo tem 12 arestas.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um cubo de 4 por 4 por 4 cubinhos foi pintado por fora. Quantos cubinhos têm só 2 faces pintadas?',
      o: [],
      quadro: 'cuboPintado',
    },
    {
      hints: [
        'Tire a casca de fora. Que tamanho tem o cubo que sobra?',
        'Sai uma camada de cada lado: sobra 2 por 2 por 2.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um cubo de 4 por 4 por 4 cubinhos foi pintado por fora. Quantos cubinhos ficaram sem tinta?',
      o: [],
      quadro: 'cuboPintado',
    },
    {
      hints: [
        'Calcule o volume em m³: 10 × 5 × 1,4.',
        'São 50 m² de fundo. Vezes 1,4, dá quantos m³?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma piscina mede 10 m por 5 m, com 1,4 m de fundo. Quantos mil litros cabem nela? Use 1 m³ = 1.000 litros.',
      o: [],
      quadro: 'piscina',
    },
    {
      hints: ['Alguma carta entrou ou saiu da pilha?', 'Cada carta continua do mesmo tamanho.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma pilha reta de 30 cartas ocupa 90 cm³. As cartas são empurradas, e a pilha fica torta. Quantos cm³ ela ocupa agora?',
      o: [],
      quadro: 'cartas',
    },
    {
      hints: [
        'Dobre uma medida de cada vez. O que acontece com o volume?',
        'São três dobros seguidos: 2 × 2 × 2.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'As três medidas de uma caixa dobram. O volume fica quantas vezes maior?',
      o: [],
      quadro: 'dobraCaixa',
    },
    {
      hints: [
        'A água que subiu tem o mesmo volume da pedra.',
        'Ela forma um bloco de 40 por 25 por 3.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um tanque de 40 cm por 25 cm tem água. Uma pedra entra, fica coberta, e a água sobe 3 cm. Qual é o volume da pedra, em cm³?',
      o: [],
      quadro: 'pedra',
    },
    {
      i: 1,
      j: 0,
      t: '1',
      kind: 'numeric',
      q: 'Um prisma tem bases de 5 lados. Quantas arestas ele tem ao todo?',
      o: [],
      hints: [
        'A base é um pentágono, de 5 lados. Quantas arestas há nas duas bases juntas?',
        'São 10 arestas nas bases. Conte também as que ligam uma base à outra.',
      ],
    },
    {
      i: 1,
      j: 1,
      t: '1',
      kind: 'numeric',
      q: 'Uma pirâmide tem base quadrada de lado 9 cm e altura de 8 cm. Qual é o volume dela, em cm³?',
      o: [],
      hints: [
        'Qual é a área da base, um quadrado de lado 9 cm?',
        '81 × 8 = 648 é o volume da caixa de mesma base e altura. A pirâmide é um terço dela.',
      ],
    },
    {
      i: 1,
      j: 2,
      t: '1',
      kind: 'numeric',
      q: 'Uma caixa mede 4 cm, 4 cm e 7 cm. Quanto mede a diagonal que atravessa a caixa por dentro, em cm?',
      o: [],
      hints: [
        'Some os quadrados das três medidas: 4² + 4² + 7².',
        '16 + 16 + 49 = 81. Agora tire a raiz.',
      ],
    },
    {
      i: 86,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Qual é a distância do ponto (0, 0, 0) até o ponto (2, 3, 6)?',
      o: [],
      hints: [
        'Some os quadrados das três coordenadas: 2² + 3² + 6².',
        '4 + 9 + 36 = 49. Agora tire a raiz.',
      ],
    },
    {
      i: 193,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'As quatro peças têm 6, 8, 6 e 7 cubos. Quantos cubos há ao todo?',
      o: [],
      hints: [
        'Some os cubos das quatro peças: 6, 8, 6 e 7.',
        '6 + 8 = 14 e 6 + 7 = 13. Junte os dois.',
      ],
    },
    {
      i: 193,
      j: 1,
      t: 'oficina-pecas',
      kind: 'pieces',
      q: 'Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',
      o: [],
      hints: [
        'Comece pela peça 2. Tombe uma vez e procure um encaixe que deixe um lado livre.',
        'Na orientação inicial, as peças 1 e 4 são compridas. Experimente girar duas vezes, tombar e girar de novo.',
      ],
    },
    {
      i: 193,
      j: 2,
      t: 'oficina-pecas',
      kind: 'justification',
      rubric: [
        'Você deu um exemplo com duas construções?',
        'As duas ficam iguais vistas de frente?',
        'Você disse de que outro lado dá para ver a diferença?',
      ],
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Dê um exemplo. Que outra vista mostra a diferença?',
      o: [],
      e: 'Sim. Uma fileira de cubos e duas fileiras iguais, uma atrás da outra, têm a mesma frente. A vista de cima mostra quantas fileiras há.',
      limit: 4000,
      hints: [
        'Olhe a frente com 1 fileira. Depois ponha 2 fileiras. A frente muda?',
        'A fileira de trás fica escondida na frente. Toque em “Topo”.',
      ],
      antes: {
        q: 'Duas construções diferentes podem ter a mesma vista de frente?',
        o: ['Sim', 'Não'],
        e: ['', 'Na tela, ponha uma fileira atrás da outra. A frente mudou?'],
      },
    },
    {
      hints: [
        'Quanto é 100 × 15?',
        '100 × 15 conta 2 grupos de 15 a mais. Quanto é preciso tirar?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto é 98 × 15? Pense no 98 como 100 − 2.',
      o: [],
      quadro: 'quaseCem',
    },
    {
      hints: [
        'Na planilha, o sinal * quer dizer vezes. Que conta a fórmula faz?',
        'A conta é 35 × 24. Faça 35 × 20 e depois 35 × 4.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Numa planilha, a célula A2 tem 35 e a B2 tem 24. A célula C2 tem a fórmula = A2 * B2. Que número aparece em C2?',
      o: [],
      quadro: 'planilhaVezes',
      ns: [35, 24],
    },
    {
      hints: [
        'Quantas escolhas há para a 1ª casa? E para a 2ª?',
        'São 2 escolhas em cada uma das 3 casas. Multiplique.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quantas senhas de 3 casas usam só os números 1 e 2? Eles podem se repetir.',
      o: [],
      quadro: 'tresCasas',
    },
    {
      hints: [
        'Em quantas casas o V pode ficar?',
        'Escolhida a casa do V, os dois O ocupam as outras. Muda alguma coisa se trocar um O pelo outro?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Trocando de lugar as letras de OVO, quantas palavras diferentes dá para formar? Elas não precisam existir.',
      o: [],
      quadro: 'casaDoV',
    },
    {
      hints: [
        'A fila tem 5 casas. Escolha só as casas das fichas rosas. As azuis ficam com o resto.',
        'São 5 casas para uma rosa e 4 para a outra. Mas 1ª e 2ª é a mesma escolha que 2ª e 1ª.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Você põe em fila 3 fichas azuis e 2 rosas. As da mesma cor são iguais. Quantas filas diferentes dá para montar?',
      o: [],
      quadro: 'filaFichas',
    },
    {
      hints: [
        'De A até B, quanto o x anda? E o y?',
        'O x anda 3 e o y anda 4. Eles são os catetos de um triângulo retângulo.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'A está em (1, 2) e B está em (4, 6). Qual é a distância de A até B em linha reta?',
      o: [],
      quadro: 'doisPontos',
    },
    {
      hints: [
        'Quanto o x anda de A até M?',
        'De A até M o x anda 3. De M até B ele anda a mesma medida.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'M(5, 4) é o ponto médio de AB. A está em (2, 1). Qual é o x de B?',
      o: [],
      quadro: 'outraPonta',
    },
    {
      hints: [
        'Tente pôr no máximo 1 mensagem em cada dia. Cabem todas?',
        'Com 1 por dia, cabem 5. E a 6ª mensagem?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Chegaram 6 mensagens em 5 dias. Em qualquer caso, sempre há um dia com pelo menos quantas mensagens?',
      o: [],
      quadro: 'gavetas',
      ns: [6, 5],
    },
    {
      hints: [
        'Quais restos podem aparecer na divisão por 3? Eles são as gavetas.',
        'Os restos são 0, 1 e 2. Com 2 números em cada, quantos cabem?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Escolha 8 números inteiros quaisquer. Sempre há pelo menos quantos com o mesmo resto na divisão por 3?',
      o: [],
      quadro: 'gavetas',
      ns: [8, 3],
    },
    {
      hints: [
        'Quantas pessoas cabem com um dia diferente para cada uma?',
        'Com 31 pessoas, todas podem ter dias diferentes. E mais uma?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quantas pessoas é preciso reunir para ter certeza de duas nascidas no mesmo dia do mês, de 1 a 31?',
      o: [],
      quadro: 'diasDoMes',
    },
    {
      hints: [
        'Qual é o maior número de alunos sem nenhuma nota chegar a 6?',
        'Com 5 em cada nota, são 15 alunos. E mais um?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma prova só dá nota A, B ou C. Quantos alunos garantem que 6 tirem a mesma nota?',
      o: [],
      quadro: 'gavetasMin',
      ns: [3, 6],
      nomes: ['Alunos', 'Nota A', 'Nota B', 'Nota C'],
    },
    {
      hints: [
        'Escreva os pares que somam 4, com o primeiro e o segundo dado.',
        'São 3 pares: 1 e 3, 2 e 2, 3 e 1. Em quantos os números são iguais?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dois dados foram lançados, e a soma deu 4. Qual é a chance de os dois números serem iguais? Responda com uma fração.',
      o: [],
      quadro: 'doisDados',
      ns: [0, 0, 4],
      errors: [
        { value: 0.3333, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.333, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      hints: [
        'Quantos alunos podem ser sorteados?',
        'São 24 no sorteio, e 10 deles servem. Escreva a fração.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: '24 alunos estudam inglês, e 10 deles também estudam espanhol. Um aluno de inglês é sorteado. Qual é a chance de ele estudar espanhol? Responda com uma fração.',
      o: [],
      quadro: 'turmaIngles',
      errors: [
        { value: 0.4167, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.417, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      hints: [
        'A mensagem foi marcada. Quantas mensagens o filtro marcou ao todo?',
        'Ele marcou 24 + 6 = 30. Destas, quantas são spam?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'De 100 mensagens, 30 são spam. Um filtro marca 24 das 30 que são spam e 6 das 70 que não são. Uma mensagem foi marcada. Qual é a chance de ela ser spam?',
      o: [],
      quadro: 'filtroSpam',
    },
    {
      hints: [
        'O “e” pede as duas partes verdadeiras. Confira a idade e o convite de cada pessoa.',
        '“Maior ou igual a 16” também aceita quem tem 16.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'choice',
      q: 'Um programa diz: se a idade é maior ou igual a 16 e tem convite, mostre “entra”. Para quem ele mostra “entra”?',
      o: [
        '17 anos, sem convite',
        '16 anos, com convite',
        '15 anos, com convite',
        '14 anos, sem convite',
      ],
      quadro: 'programaE',
    },
    {
      hints: [
        'Com “ou”, basta uma parte verdadeira para a janela fechar.',
        'A janela só continua aberta se as duas partes forem falsas.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'choice',
      q: 'Um programa diz: se chove ou venta, feche a janela. Em que dia a janela continua aberta?',
      o: ['Chove, mas não venta', 'Não chove, mas venta', 'Chove e venta', 'Não chove nem venta'],
      quadro: 'programaOu',
    },
    {
      hints: ['7 é par? Escolha o caminho.', '7 não é par. Siga o “não”: 3 vezes 7, mais 1.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um fluxograma pergunta: n é par? No “sim”, ele divide n por 2. No “não”, ele faz 3 × n + 1. Com n = 7, que número sai?',
      o: [],
      quadro: 'fluxoPar',
      alvo: 7,
    },
    {
      hints: [
        'Imagine que o cartão liso é triangular. A frase deixa?',
        'Todo cartão triangular é listrado. Este não é listrado.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'choice',
      q: '“Se o cartão é triangular, ele é listrado.” Um cartão é liso. O que dá para concluir?',
      o: [
        'Ele é triangular',
        'Ele não é triangular',
        'Ele é quadrado',
        'Não dá para concluir nada',
      ],
      quadro: 'cartoes',
      nota: 'A frase deixa este cartão existir?',
    },
    {
      hints: [
        'Que cartão, sozinho, derruba a frase?',
        'O cartão que derruba a frase é listrado e não é triangular.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'choice',
      q: 'Qual frase é o contrário exato de “todo cartão listrado é triangular”?',
      o: [
        'Nenhum cartão listrado é triangular',
        'Todo cartão triangular é listrado',
        'Existe um cartão listrado que não é triangular',
        'Existe um cartão liso que é triangular',
      ],
      quadro: 'cartoes',
      nota: 'Este cartão derruba a frase?',
    },
    {
      hints: [
        'Quantas duplas dá para tirar de 15?',
        'São 7 duplas, que levam 14 peças. O que fica?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um monte tem 15 peças. Você tira 2 de cada vez, até não dar mais. Quantas peças sobram?',
      o: [],
      quadro: 'tiraDois',
    },
    {
      hints: [
        'Some todos os números antes e depois de uma troca. O que muda?',
        'A soma de todos não muda. No fim, ela está num número só.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Os números 1, 2, 3, 4 e 5 estão no quadro. Você apaga dois e escreve a soma deles, até sobrar um só. Que número sobra?',
      o: [],
      quadro: 'apagaSoma',
      ns: [1, 2, 3, 4, 5],
    },
    {
      hints: [
        'Faça as primeiras voltas: 20, 17, 14… Quando ele para?',
        'Com n = 5, ele ainda tira 3, porque 5 é maior que 3.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um programa começa com n = 20. Enquanto n é maior que 3, ele tira 3 de n. Que valor de n ele mostra no fim?',
      o: [],
      quadro: 'enquantoTira',
      ns: [20, 3, 3],
    },
    {
      hints: [
        'Volte de trás para a frente. Qual foi o último passo?',
        'Antes de dobrar, era 17. E antes de somar 5?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um programa pede um número, soma 5, dobra o resultado e mostra 34. Que número entrou?',
      o: [],
      quadro: 'programaVolta',
      ns: [5, 2, 34],
    },
    {
      hints: [
        'O sinal * quer dizer vezes. A fórmula multiplica por 3 e depois soma 8. O que você desfaz primeiro?',
        '50 − 8 = 42, que é 3 vezes A2.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Numa planilha, a célula B2 tem a fórmula = 3 * A2 + 8 e mostra 50. Que número está na célula A2?',
      o: [],
      quadro: 'planilhaVolta',
      ns: [3, 8, 50],
    },
    {
      hints: [
        'Que termo de cada parêntese tem o maior expoente?',
        'Multiplique x² por x³. O que acontece com os expoentes?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Qual é o grau de (x² + 1)(x³ − x)? O grau é o maior expoente depois da multiplicação.',
      o: [],
      quadro: 'casasProduto',
      casas: [
        ['x²', '1'],
        ['x³', '−x'],
        [
          ['x² × x³', '−x³'],
          ['x³', '−x'],
        ],
      ],
      nota: 'Qual casa tem o maior expoente?',
    },
    {
      hints: [
        'Quais multiplicações dão x²? Procure as duas.',
        'x × (−5x) = −5x² e 2 × x² = 2x². Junte os dois.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Multiplique (x + 2)(x² − 5x + 1). Que número fica na frente do x²?',
      o: [],
      quadro: 'casasProduto',
      casas: [
        ['x', '2'],
        ['x²', '−5x', '1'],
        [
          ['x³', '−5x²', 'x'],
          ['2x²', '−10x', '2'],
        ],
      ],
      nota: 'Quais casas têm x²?',
    },
    {
      hints: [
        'Junte o primeiro com o último: 1 + 10. Depois 2 + 9. Quanto dá cada par?',
        'São 5 pares, e cada um soma 11.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quanto dá 1 + 2 + 3 + … + 10?',
      o: [],
      quadro: 'somaPares',
    },
    {
      hints: [
        'Com k = 1 entra 2. Com k = 2 entra 4. O que entra depois?',
        'Some tudo o que entra: 2 + 4 + 6 + 8 + 10 + 12.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um programa começa com s = 0. Para k de 1 até 6, ele soma 2 × k em s. Quanto vale s no fim?',
      o: [],
      quadro: 'somaDobros',
    },
    {
      hints: [
        'Na 1ª volta, o dobro de 3 é 6. Tirando 1, n passa a valer 5. E na 2ª volta?',
        'Depois de 2 voltas, n vale 9. Faltam mais 2.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um programa começa com n = 3 e repete 4 vezes: dobra n e tira 1. Quanto vale n no fim?',
      o: [],
      quadro: 'dobraTira',
    },
    {
      hints: [
        'Teste n = 1, 2, 3 e 4. Em quais a frase falha?',
        'Com n = 4, os dois lados dão 16. Teste o próximo.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Para n inteiro, 2ⁿ é maior que n² sempre, a partir de um certo n. Qual é esse primeiro n?',
      o: [],
      quadro: 'potenciaQuadrado',
    },
    {
      hints: [
        'A área é π vezes o raio ao quadrado. Que parte da conta é o 49?',
        'Que número vezes ele mesmo dá 49?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'A área de um círculo é 49π. Qual é o raio dele?',
      o: [],
      quadro: 'raioDaArea',
      ns: [49],
    },
    {
      hints: [
        'A volta é 2 × raio × π. O que muda na conta?',
        'Compare o círculo de raio 1 com o de raio 3: 2 × 1 × π e 2 × 3 × π.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'O raio de um círculo fica 3 vezes maior. A volta dele fica quantas vezes maior?',
      o: [],
      quadro: 'voltaCresce',
    },
    {
      hints: [
        'O diâmetro do círculo tem a mesma medida do lado do quadrado. Quanto é?',
        'O diâmetro mede 10 cm. Qual é a área de um quadrado de lado 10?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um círculo de raio 5 cm está dentro de um quadrado e encosta nos 4 lados. Quantos cm² tem o quadrado?',
      o: [],
      quadro: 'circuloDentro',
    },
    {
      hints: [
        'A volta inteira mede 2 × 12 × π. Que parte da volta são 60°?',
        '60° é 1/6 de 360°. Quanto é 24π dividido por 6?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um arco de 60° fica num círculo de raio 12 cm. O arco mede k × π cm. Quanto vale k?',
      o: [],
      quadro: 'arcosNaVolta',
      ns: [60, 12],
    },
    {
      hints: [
        'Que raio tem o maior círculo que cabe no quadrado?',
        'O raio é 5 cm. O círculo tem 3,14 × 25 = 78,5 cm².',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'De um quadrado de lado 10 cm sai o maior círculo possível. Quantos cm² sobram? Use π ≈ 3,14.',
      o: [],
      quadro: 'sobraQuadrado',
      ns: [10],
    },
    {
      hints: [
        'O seno é o cateto em frente dividido pelo lado maior.',
        'sen 30° vale 1/2. O cateto é a metade do lado maior.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num triângulo retângulo, o lado maior mede 20 cm, e um ângulo mede 30°. Quantos cm mede o cateto em frente a ele?',
      o: [],
      quadro: 'anguloSobe',
      ns: [20, 30],
    },
    {
      hints: [
        'O poste e a sombra são os dois catetos. Qual conta usa os dois?',
        'A tangente é o poste dividido pela sombra, e tan 45° = 1.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Os raios do sol fazem 45° com o chão. A sombra de um poste mede 12 m. Quantos metros tem o poste?',
      o: [],
      quadro: 'sombraPoste',
      ns: [45, 12],
    },
    {
      hints: [
        'A área é a base vezes a altura. A altura é 10 × sen 30°.',
        'sen 30° vale 1/2, então a altura é 5 cm.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um losango tem lado de 10 cm e um ângulo de 30°. Quantos cm² ele tem?',
      o: [],
      quadro: 'losango',
      ns: [10, 30],
    },
    {
      hints: [
        'Lei dos cossenos: 5² + 16² − 2 × 5 × 16 × cos 120°. Que sinal tem cos 120°?',
        'cos 120° vale −1/2. A conta fica 25 + 256 + 80.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Dois lados de um triângulo medem 5 e 16 e formam um ângulo de 120°. Quanto mede o lado em frente a esse ângulo?',
      o: [],
      quadro: 'abreAngulo',
      ns: [5, 16, 120],
    },
    {
      hints: ['Quantos cubos há numa camada?', 'São 3 × 4 = 12 em cada camada. E nas 2?'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Uma caixa tem 2 camadas de cubos. Cada camada tem 3 fileiras de 4 cubos. Quantos cubos há?',
      o: [],
      quadro: 'camadasCaixa',
    },
    {
      hints: [
        'Quantos cubinhos tem o cubo inteiro? E quantos cantos ele tem?',
        'São 27 cubinhos e 8 cantos.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'De um cubo de 3 por 3 por 3 cubinhos saíram os cubinhos de todos os cantos. Quantos cubinhos ficaram?',
      o: [],
      quadro: 'semCantos',
      nota: 'Alguns cantos ficam escondidos no desenho.',
    },
    {
      hints: [
        'Quantos quadradinhos o cubo inteiro mostra? São 6 faces.',
        'São 6 × 9 = 54. Quantos saem com o cubinho? E quantos aparecem no buraco?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Um cubo de 3 por 3 por 3 cubinhos perde um cubinho de canto. Quantos quadradinhos aparecem por fora agora?',
      o: [],
      quadro: 'semCantos',
      alvo: 1,
      nota: 'Que quadradinhos o buraco mostra?',
    },
    {
      hints: [
        'Quais dessas peças parecem um triângulo de frente?',
        'O cone e a pirâmide parecem triângulos de frente. Qual tem a base redonda?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'choice',
      q: 'De frente, uma peça parece um triângulo. De cima, parece um círculo. Que peça é?',
      o: ['Cilindro', 'Esfera', 'Pirâmide de base quadrada', 'Cone'],
      quadro: 'solidosVistas',
    },
    {
      hints: [
        'Quatro cubos soltos mostram 4 × 6 quadradinhos. Quantos ficam colados?',
        'São 3 encontros, e cada um esconde 2 quadradinhos.',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quatro cubos colados formam um L: 3 em fila e 1 ao lado da ponta. Quantos quadradinhos aparecem por fora, contando os de baixo?',
      o: [],
      quadro: 'pecaEmL',
    },
    {
      hints: [
        'De frente, a torre da frente esconde a de trás. Qual é a mais alta em cada coluna?',
        'Na esquerda, a mais alta tem 3. E na direita, qual é a mais alta?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Quatro torres de cubos formam um quadrado. No fundo, da esquerda para a direita, elas têm 2 e 3 cubos. Na frente, têm 3 e 1. Quantos quadradinhos mostra a vista de frente?',
      o: [],
      quadro: 'torresVista',
      ns: [2, 3, 3, 1],
    },
    {
      hints: [
        'Mude a latitude no quadro. A latitude diz o quanto um lugar está longe do Equador.',
        'Compare a volta no globo com a largura no mapa. Onde as duas são iguais?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'choice',
      q: 'Para fazer um mapa cilíndrico, um cilindro envolve o globo e encosta no Equador. Onde esse mapa mostra o tamanho certo?',
      o: [
        'Perto dos polos',
        'Perto do Equador',
        'No mapa inteiro',
        'No meio, entre o Equador e os polos',
      ],
      quadro: 'cilindroGlobo',
    },
    {
      hints: ['Quantas Groenlândias cabem na África?', 'Divida 30 milhões por 2 milhões.'],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'Num mapa cilíndrico comum, a África e a Groenlândia parecem iguais. A África tem 30 milhões de km², e a Groenlândia, 2 milhões. A África é quantas vezes maior?',
      o: [],
      quadro: 'duasTerras',
    },
    {
      hints: [
        'No globo, a volta a 60° é metade. No mapa, ela ocupa a largura toda.',
        'Metade do Equador vira um Equador inteiro. Quantas vezes cresceu?',
      ],
      i: 900,
      j: 0,
      t: 'livre',
      kind: 'numeric',
      q: 'No mapa cilíndrico, toda volta do globo ganha a largura do Equador. Na latitude 60°, a volta de verdade é metade da do Equador. Quantas vezes a largura aparece esticada?',
      o: [],
      quadro: 'cilindroGlobo',
      alvo: 60,
    },
  ],
  games = [
    [
      'Códigos e posições',
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11],
      'Para numerar um lote, use 0, 4 e 9 uma vez cada. Qual é o menor código de três algarismos sem zero inicial?',
    ],
    [
      'Somar e equilibrar',
      [12, 13, 14, 15],
      [16, 17, 18, 19],
      [20, 21, 22, 23],
      'O saldo de uma coluna é 30. Dois lançamentos somam 17. Qual valor completa a coluna?',
    ],
    [
      'Produtos em partes',
      [24, 244, 25, 245],
      [26, 27, 28],
      [29, 30, 31],
      'Um estúdio imprime 19 folhas para cada um de 24 kits. Que conta dá o total?',
    ],
    [
      'Divisão e ciclos',
      [32, 33, 34, 35],
      [36, 37, 38, 39],
      [40, 41, 42, 43, 44, 45],
      'Um painel troca de cor a cada dia num ciclo de 6 dias. Após 38 trocas, qual o avanço dentro do ciclo?',
    ],
    [
      'Medidas e lotes',
      [46, 47, 48, 49],
      [50, 51, 52, 53],
      [54, 55, 56, 57],
      'Cabos de 1,2 m e 2 m serão cortados sem sobras. Qual o maior corte comum?',
    ],
    [
      'Pares e escolhas',
      [58, 59, 60, 61],
      [62, 63, 64, 65],
      [246, 247, 66, 248],
      'Há seis candidatos para dois cargos diferentes. Quantas duplas com funções definidas existem?',
    ],
    [
      'Rotas e coordenadas',
      [67, 68, 69],
      [70, 71, 72, 73],
      [249, 74, 75, 250],
      'Um entregador sai de (−2, 1) e termina em (6, 5). Qual é o ponto médio em linha reta?',
    ],
    [
      'Grupos e garantias',
      [76, 77, 78, 79],
      [251, 80, 81, 252],
      [253, 82, 83, 254],
      'Treze estudantes entram em quatro salas. Alguma sala tem ao menos quatro?',
    ],
    [
      'Dados e chances',
      [84, 85, 86, 87],
      [88, 89, 90, 91],
      [255, 92, 256, 257],
      'Um dado justo mostrou um resultado acima de 3. Qual a chance de ser par?',
    ],
    [
      'Condições e lógica',
      [93, 94, 258, 259],
      [260, 95, 261, 262],
      [263, 96, 264, 265],
      'O sistema libera quem tem senha e convite. Uma pessoa com convite e sem senha pode entrar por essa regra?',
    ],
    [
      'Máquinas e funções',
      [97, 98, 99, 100],
      [103, 101, 104, 102],
      [108, 106, 105, 107],
      'Uma plataforma cobra R$ 4 por uso e uma taxa única de R$ 9. Quanto custam cinco usos?',
    ],
    [
      'Equações e sistemas',
      [109, 110, 111, 112],
      [113, 114, 115, 116],
      [266, 117, 267, 118],
      'Uma sessão vendeu 40 ingressos. Houve 8 inteiras a mais que meias. Quantas inteiras foram vendidas?',
    ],
    [
      'Potências e raízes',
      [119, 120, 121, 122],
      [123, 124, 125, 126],
      [127, 128, 129],
      'A versão ampliada de uma imagem quadrada tem o quádruplo de pixels da original. Qual o fator entre os lados?',
    ],
    [
      'Polinômios e zeros',
      [130, 131, 132, 133],
      [134, 135, 268, 269],
      [136, 137, 138],
      'Um modelo de altura é h(t) = (t − 2)(8 − t). Para quais tempos h vale zero?',
    ],
    [
      'Inclinação e escala',
      [139, 140, 141, 142],
      [143, 144, 145, 146],
      [147, 148, 149, 150],
      'Uma reta passa por (0, 4) e (3, 10). Qual é a variação de y por unidade de x?',
    ],
    [
      'Progressões',
      [151, 152, 153, 154],
      [155, 156, 157, 158],
      [159, 160, 161, 162],
      'Uma arquibancada tem 12 lugares na primeira fila e ganha 3 por fila. Quantos há na oitava?',
    ],
    [
      'Sequências em uso',
      [163, 164, 165, 166],
      [167, 168, 169],
      [170, 171, 172],
      'O alcance de um vídeo começa em 40 e dobra a cada ciclo. Qual o alcance após três ciclos?',
    ],
    [
      'Indução e padrões',
      [270, 173, 174, 271],
      [175, 176, 177],
      [178, 179, 272, 273],
      'Uma moldura amplia uma malha de 6 × 6 para 7 × 7. Quantas células novas são necessárias?',
    ],
    [
      'Ângulos e retas',
      [180, 181, 182, 183],
      [184, 185, 186],
      [187, 188, 189, 190, 191],
      'Duas faixas se cruzam formando um ângulo de 38°. Quanto mede o adjacente na mesma reta?',
    ],
    [
      'Áreas e polígonos',
      [192, 193, 194, 195],
      [196, 197, 198, 199],
      [200, 201, 202, 203],
      'Um piso de 6 por 4 metros recebe placas quadradas de 50 cm de lado. Quantas placas inteiras cabem?',
    ],
    [
      'Círculos e setores',
      [204, 274, 205, 275],
      [206, 207, 208],
      [276, 209, 277, 278],
      'Uma praça circular de raio 10 m tem um canteiro concêntrico de raio 6 m. Qual a área livre?',
    ],
    [
      'Triângulos e razões',
      [210, 211, 212, 213],
      [214, 215, 216, 217],
      [218, 219, 220, 221],
      'Um cabo de 13 m sobe 5 m na vertical. Qual é a projeção horizontal do cabo esticado?',
    ],
    [
      'Rampas e distâncias',
      [222, 279, 223, 280],
      [224, 225, 226],
      [227, 228, 281, 282],
      'Uma rampa vence 1,2 m em 15 m horizontais. Qual é a inclinação percentual?',
    ],
    [
      'Sólidos e diagonais',
      [229, 230, 231, 232],
      [233, 234, 235, 236],
      [237, 238, 239, 240],
      'Um sensor vai de (0, 0, 0) a (3, 4, 12) em linha reta. Que distância percorre?',
    ],
    [
      'Oficina de sólidos',
      [283, 241, 284, 285],
      [286, 287, 242, 288],
      [243, 289, 290, 291],
      'Uma maquete tem a frente toda preenchida, com 3 × 3 quadrados. Isso prova que há 27 cubos?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-plus"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 12h14" />\n  <path d="M12 5v14" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-grid-2x2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="M3 12h18" />\n  <rect x="3" y="3" width="18" height="18" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-divide"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="6" r="1" />\n  <line x1="5" x2="19" y1="12" y2="12" />\n  <circle cx="12" cy="18" r="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-users"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />\n  <path d="M16 3.128a4 4 0 0 1 0 7.744" />\n  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />\n  <circle cx="9" cy="7" r="4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-inbox"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />\n  <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-no-axes-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 21v-6" />\n  <path d="M12 21V3" />\n  <path d="M19 21V9" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-network"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="16" y="16" width="6" height="6" rx="1" />\n  <rect x="2" y="16" width="6" height="6" rx="1" />\n  <rect x="9" y="2" width="6" height="6" rx="1" />\n  <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />\n  <path d="M12 12V8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-workflow"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-radical"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 12h3.28a1 1 0 0 1 .948.684l2.298 7.934a.5.5 0 0 0 .96-.044L13.82 4.771A1 1 0 0 1 14.792 4H21" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-spline"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scaling"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />\n  <path d="M14 15H9v-5" />\n  <path d="M16 3h5v5" />\n  <path d="M21 3 9 15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-list-ordered"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 5h10" />\n  <path d="M11 12h10" />\n  <path d="M11 19h10" />\n  <path d="M4 4h1v5" />\n  <path d="M4 9h2" />\n  <path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-trending-up"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 7h6v6" />\n  <path d="m22 7-8.5 8.5-5-5L2 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-pentagon"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10.83 2.38a2 2 0 0 1 2.34 0l8 5.74a2 2 0 0 1 .73 2.25l-3.04 9.26a2 2 0 0 1-1.9 1.37H7.04a2 2 0 0 1-1.9-1.37L2.1 10.37a2 2 0 0 1 .73-2.25z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-circle-dot"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="1" />\n  <circle cx="12" cy="12" r="10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle-right"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M22 18a2 2 0 0 1-2 2H3c-1.1 0-1.3-.6-.4-1.3L20.4 4.3c.9-.7 1.6-.4 1.6.7Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-waypoints"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m10.586 5.414-5.172 5.172" />\n  <path d="m18.586 13.414-5.172 5.172" />\n  <path d="M6 12h12" />\n  <circle cx="12" cy="20" r="2" />\n  <circle cx="12" cy="4" r="2" />\n  <circle cx="20" cy="12" r="2" />\n  <circle cx="4" cy="12" r="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 2, 0],
        [2, 0, 0],
        [2, 1, 0],
        [2, 2, 0],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [0, 0, 2],
        [0, 1, 1],
        [0, 1, 2],
        [1, 1, 1],
        [2, 1, 0],
        [2, 1, 1],
      ],
    },
    {
      id: 'p3',
      nome: 'Peça 3',
      cor: '#a34a00',
      celulas: [
        [0, 1, 0],
        [1, 0, 0],
        [1, 0, 1],
        [1, 0, 2],
        [1, 1, 0],
        [2, 0, 0],
      ],
    },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 0],
        [1, 0, 1],
        [2, 0, 0],
        [2, 0, 1],
        [2, 1, 1],
      ],
    },
  ],
  bridges = [
    [
      'Para numerar um lote, use 0, 4 e 9 uma vez cada. Qual é o menor código de três algarismos sem zero inicial?',
      '409',
      '049',
      'A centena deve ser a menor opção não nula. Depois vem o zero.',
    ],
    [
      'O saldo de uma coluna é 30. Dois lançamentos somam 17. Qual valor completa a coluna?',
      '13',
      '47',
      'A soma das três parcelas precisa fechar em 30.',
    ],
    [
      'Um estúdio imprime 19 folhas para cada um de 24 kits. Que conta dá o total?',
      '480 − 24',
      '480 − 1',
      'Ao estimar 20 por kit, sobra uma folha em cada um dos 24 kits.',
    ],
    [
      'Um painel troca de cor a cada dia num ciclo de 6 dias. Após 38 trocas, qual o avanço dentro do ciclo?',
      '2 posições',
      '6 posições',
      'Seis ciclos usam 36 trocas e sobram duas.',
    ],
    [
      'Cabos de 1,2 m e 2 m serão cortados sem sobras. Qual o maior corte comum?',
      '40 cm',
      '60 cm',
      '120 e 200 são múltiplos de 40 e os quocientes 3 e 5 são coprimos.',
    ],
    [
      'Há seis candidatos para dois cargos diferentes. Quantas duplas com funções definidas existem?',
      '30',
      '15',
      'Há seis escolhas para o primeiro cargo e cinco para o segundo.',
    ],
    [
      'Um entregador sai de (−2, 1) e termina em (6, 5). Qual é o ponto médio em linha reta?',
      '(2, 3)',
      '(4, 2)',
      'Somamos os extremos de cada eixo e dividimos por dois.',
    ],
    [
      'Treze estudantes entram em quatro salas. Alguma sala tem ao menos quatro?',
      'Sim',
      'Não',
      'Com três por sala caberiam no máximo doze.',
    ],
    [
      'Um dado justo mostrou um resultado acima de 3. Qual a chance de ser par?',
      '2/3',
      '1/2',
      'Entre 4, 5 e 6 há dois resultados pares.',
    ],
    [
      'O sistema libera quem tem senha e convite. Uma pessoa com convite e sem senha pode entrar por essa regra?',
      'Não',
      'Sim',
      'A conjunção exige as duas condições ao mesmo tempo.',
    ],
    [
      'Uma plataforma cobra R$ 4 por uso e uma taxa única de R$ 9. Quanto custam cinco usos?',
      'R$ 29',
      'R$ 65',
      'A parcela fixa entra só uma vez, depois dos cinco usos.',
    ],
    [
      'Uma sessão vendeu 40 ingressos. Houve 8 inteiras a mais que meias. Quantas inteiras foram vendidas?',
      '24',
      '32',
      'Ao somar total e diferença, contamos as inteiras duas vezes.',
    ],
    [
      'A versão ampliada de uma imagem quadrada tem o quádruplo de pixels da original. Qual o fator entre os lados?',
      '2',
      '4',
      'O fator de área é o quadrado do fator linear.',
    ],
    [
      'Um modelo de altura é h(t) = (t − 2)(8 − t). Para quais tempos h vale zero?',
      '2 e 8',
      '−2 e 8',
      'Um único fator nulo já zera o produto.',
    ],
    [
      'Uma reta passa por (0, 4) e (3, 10). Qual é a variação de y por unidade de x?',
      '2',
      '10/3',
      'A variação é de 6 em y e 3 em x.',
    ],
    [
      'Uma arquibancada tem 12 lugares na primeira fila e ganha 3 por fila. Quantos há na oitava?',
      '33',
      '36',
      'Da primeira à oitava fila há sete aumentos.',
    ],
    [
      'O alcance de um vídeo começa em 40 e dobra a cada ciclo. Qual o alcance após três ciclos?',
      '320',
      '120',
      'São três multiplicações sucessivas por dois.',
    ],
    [
      'Uma moldura amplia uma malha de 6 × 6 para 7 × 7. Quantas células novas são necessárias?',
      '13',
      '14',
      'São duas bordas de sete células com um canto compartilhado.',
    ],
    [
      'Duas faixas se cruzam formando um ângulo de 38°. Quanto mede o adjacente na mesma reta?',
      '142°',
      '52°',
      'Um par linear completa meia volta.',
    ],
    [
      'Um piso de 6 por 4 metros recebe placas quadradas de 50 cm de lado. Quantas placas inteiras cabem?',
      '96',
      '48',
      'Há 12 placas de comprimento e 8 de largura.',
    ],
    [
      'Uma praça circular de raio 10 m tem um canteiro concêntrico de raio 6 m. Qual a área livre?',
      '64π m²',
      '16π m²',
      'Subtraímos as duas áreas, ambas em metros quadrados.',
    ],
    [
      'Um cabo de 13 m sobe 5 m na vertical. Qual é a projeção horizontal do cabo esticado?',
      '12 m',
      '8 m',
      'O quadrado da projeção é 169 menos 25.',
    ],
    [
      'Uma rampa vence 1,2 m em 15 m horizontais. Qual é a inclinação percentual?',
      '8%',
      '12,5%',
      'A inclinação é a razão entre elevação e avanço horizontal vezes cem.',
    ],
    [
      'Um sensor vai de (0, 0, 0) a (3, 4, 12) em linha reta. Que distância percorre?',
      '13',
      '19',
      'A projeção mede 5 e forma um triângulo retângulo com a altura 12.',
    ],
    [
      'Uma maquete tem a frente toda preenchida, com 3 × 3 quadrados. Isso prova que há 27 cubos?',
      'Não',
      'Sim',
      'Uma única camada com nove cubos produz a mesma vista frontal.',
    ],
  ],
  prompts = [
    'Compare o valor de cada posição da esquerda para a direita.',
    'Confira a soma depois de preencher a lacuna.',
    'Separe um fator em partes e multiplique cada parte pelo outro fator.',
    'Compare o resto com o tamanho do ciclo.',
    'Passe para a mesma unidade e teste se há sobras nos dois comprimentos.',
    'Teste se trocar a ordem gera um resultado diferente.',
    'Confira se a distância até cada extremo é igual.',
    'Monte o caso mais equilibrado possível antes de concluir.',
    'Restrinja a amostra antes de contar os resultados favoráveis.',
    'Procure um caso que diferencie as duas regras.',
    'Identifique qual parte depende da entrada.',
    'Substitua os valores nas duas condições.',
    'Teste a operação inversa e confira as restrições.',
    'Substitua cada possível raiz na expressão.',
    'Compare diferenças de coordenadas, não apenas os valores finais.',
    'Conte intervalos entre os termos.',
    'Distinga um termo da soma acumulada e confira a regra de crescimento.',
    'Compare os casos consecutivos e localize o que foi acrescentado.',
    'Procure uma soma conhecida no desenho.',
    'Confira se a unidade de área também foi convertida.',
    'Marque qual parte da figura entra no cálculo.',
    'Identifique o lado oposto ao ângulo reto.',
    'Faça um esboço e escolha a razão que usa os lados conhecidos.',
    'Calcule a diagonal da base antes da diagonal espacial.',
    'Compare duas construções com a mesma frente e profundidades distintas.',
  ],
  compareIdeas = prompts,
  explainFinal = prompts,
  reasons = [
    [
      'A centena deve ser a menor opção não nula. Depois vem o zero.',
      'O zero pode abrir qualquer número de três algarismos.',
      'A unidade determina qual número é menor.',
    ],
    [
      'A soma das três parcelas precisa fechar em 30.',
      'Somar 17 ao saldo dá a parcela ausente.',
      'A terceira parcela é a média das outras.',
    ],
    [
      'Ao estimar 20 por kit, sobra uma folha em cada um dos 24 kits.',
      'Só se desconta uma folha do pedido inteiro.',
      'A quantidade de kits também cai para 19.',
    ],
    [
      'Seis ciclos usam 36 trocas e sobram duas.',
      'O número de ciclos completos é o avanço final.',
      'Basta dividir 38 por 2.',
    ],
    [
      '120 e 200 são múltiplos de 40 e os quocientes 3 e 5 são coprimos.',
      'Basta verificar o cabo menor.',
      'O maior corte é sempre metade do menor cabo.',
    ],
    [
      'Há seis escolhas para o primeiro cargo e cinco para o segundo.',
      'Inverter as funções não altera o resultado.',
      'Cada pessoa pode ocupar as duas vagas ao mesmo tempo.',
    ],
    [
      'Somamos os extremos de cada eixo e dividimos por dois.',
      'Basta dividir o deslocamento por dois, ignorando a origem.',
      'O ponto médio precisa estar sobre um dos eixos.',
    ],
    [
      'Com três por sala caberiam no máximo doze.',
      'Basta colocar três em cada sala e encerrar a distribuição.',
      'É necessário que as quatro salas tenham o mesmo tamanho de grupo.',
    ],
    [
      'Entre 4, 5 e 6 há dois resultados pares.',
      'Os seis resultados continuam possíveis.',
      'O único resultado par é 6.',
    ],
    [
      'A conjunção exige as duas condições ao mesmo tempo.',
      'Convite e senha são alternativas equivalentes.',
      'Uma condição verdadeira torna qualquer regra verdadeira.',
    ],
    [
      'A parcela fixa entra só uma vez, depois dos cinco usos.',
      'A taxa de R$ 9 se repete por uso.',
      'A parcela fixa também é multiplicada por quatro.',
    ],
    [
      'Ao somar total e diferença, contamos as inteiras duas vezes.',
      'Subtrair a diferença já fornece as inteiras.',
      'O total precisa ser dividido pela diferença.',
    ],
    [
      'O fator de área é o quadrado do fator linear.',
      'Número de pixels e lado sempre crescem pelo mesmo fator.',
      'Para dobrar o lado, a área deve ser dividida por dois.',
    ],
    [
      'Um único fator nulo já zera o produto.',
      'Os dois fatores precisam ser zero ao mesmo tempo.',
      'O sinal da primeira raiz é o mesmo do termo −2.',
    ],
    [
      'A variação é de 6 em y e 3 em x.',
      'A reta sempre passa pela origem.',
      'A inclinação é o valor inicial de y.',
    ],
    [
      'Da primeira à oitava fila há sete aumentos.',
      'Há oito aumentos porque há oito filas.',
      'O aumento de 3 só ocorre uma vez.',
    ],
    [
      'São três multiplicações sucessivas por dois.',
      'Basta multiplicar a quantidade inicial por três.',
      'Cada ciclo acrescenta duas visualizações.',
    ],
    [
      'São duas bordas de sete células com um canto compartilhado.',
      'Cada borda nova tem seis células independentes.',
      'O canto precisa ser contado duas vezes.',
    ],
    [
      'Um par linear completa meia volta.',
      'Ângulos adjacentes sempre somam 90°.',
      'Todo par de ângulos que se toca é igual.',
    ],
    [
      'Há 12 placas de comprimento e 8 de largura.',
      'Cada placa cobre meio metro quadrado.',
      'Basta dobrar o perímetro do piso.',
    ],
    [
      'Subtraímos as duas áreas, ambas em metros quadrados.',
      'Elevamos ao quadrado a diferença dos raios.',
      'O raio menor deve ser subtraído só após a multiplicação por π.',
    ],
    [
      'O quadrado da projeção é 169 menos 25.',
      'Os comprimentos dos catetos somam a hipotenusa.',
      'O cabo é um cateto do triângulo.',
    ],
    [
      'A inclinação é a razão entre elevação e avanço horizontal vezes cem.',
      'A distância horizontal deve ser dividida pela elevação.',
      'A altura em metros já informa a porcentagem.',
    ],
    [
      'A projeção mede 5 e forma um triângulo retângulo com a altura 12.',
      'O trajeto reto soma as três distâncias nos eixos.',
      'A altura não interfere na distância espacial.',
    ],
    [
      'Uma única camada com nove cubos produz a mesma vista frontal.',
      'A vista frontal sempre revela as camadas ocultas.',
      'Qualquer frente quadrada pertence a um cubo maciço.',
    ],
  ]
function menu() {
  send({ type: 'stopNarration' })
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
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Visionário · Básico</strong><h1>Mapa de atividades</h1></div>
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
    'Números e operações',
    'Lógica e dados',
    'Álgebra e funções',
    'Padrões e medidas',
    'Geometria e espaço',
  ],
  library = get('library')
let port,
  narracao = false
// O quadro da resposta certa, guardado enquanto a pessoa mexe à vontade no laboratório.
let parked = null
function send(message) {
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
  send({ type: 'save', book })
}
function say(t) {
  if (narracao) send({ type: 'narrate', text: t.slice(0, 2000) })
}
function readMap() {
  say(
    'Matemática. Visionário. Básico. ' +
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
  send({ type: 'stopNarration' })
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
  if (review) get('answer').scrollIntoView({ block: 'nearest' })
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
    '<h2>Revisar o plano</h2><p>Proponha um plano e confira se ele atende a todas as condições. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Ponte</h3><p>' +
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
const freeText = 'Resposta certa guardada. Mexa à vontade.'
function openLab() {
  parked = S
  S = structuredClone(S)
  draw()
  msg(freeText, 2)
}
function draw() {
  options = before() ? D.antes?.o || [] : D.o
  ready = ''
  detail = (win && S.labFeedback) || D.e || ''
  let art = desk()
  if (D.i === 193 && D.j === 1 && !win) art += pieceButtons()
  if (D.i === 193 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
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
  get('play').dataset.topic = D.i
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
      : openQ()
        ? firstPart()
        : D.label ||
          {
            ordering: 'Toque nos passos em ordem. Toque de novo para retirar.',
            pieces: 'Use todas as peças. Confira as três camadas.',
          }[D.kind] ||
          (options.length ? 'Escolha sua resposta.' : 'Qual é sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Revisão registrada' : ans || 'Montagem conferida') +
      '</strong>'
    : openQ() && !before()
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
                x +
                '</button>',
            )
            .join('')
        : before() || ['pieces', 'ordering'].includes(D.kind)
          ? ''
          : '<input id="num" autocomplete="off" inputmode="text" placeholder="Número ou fração" aria-label="Resposta" value="' +
            esc(ans) +
            '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('play').classList.toggle('reviewMode', review && !win)
  get('play').classList.toggle('assembling', D.kind === 'pieces')
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  get('answer').classList.toggle('long', !win && options.some((x) => x.length > 17))
  if (D.lab && win && !parked)
    get('tray').insertAdjacentHTML('beforeend', btn('Continuar no laboratório', 'openLab()'))
  enhance()
  enrich()
  addLiveTools()
  addReadouts()
  finishStage()
  upgrade()
  fitBoard()
  get('check').classList.toggle('advancing', win || review)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Revisei'
      : openQ() && !before()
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
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  const prior = D.lab ? JSON.stringify(native()) : ''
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
// A primeira parte da pergunta aberta, a que a tela confere, ainda está por fazer?
function before() {
  if (!openQ() || win || review) return false
  return !!D.antes && !S.before
}
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  if (before()) return checkFirst()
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
      get('answer').scrollIntoView({ block: 'start' })
      return
    }
    const gap = reviewGap()
    if (gap) return msg(gap, 1)
    detail = S.labFeedback = 'Autoavaliação registrada. ' + D.e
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
    if (
      D.t === 'probabilidade' &&
      D.q.includes('fração') &&
      !/^[0-9]+\s*\/\s*[1-9]\d*$/.test(String(ans).trim())
    )
      return msg('Escreva a chance como fração, com a barra entre os dois números.')
    if (!options.length && !Number.isFinite(number(ans)))
      return msg('Use um número ou uma fração com denominador diferente de zero.')
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer =
    D.kind === 'numeric' || (D.lab && !openQ() && !options.length)
      ? normalizedAnswer()
      : String(ans).trim()
  get('play').inert = true
  get('check').textContent = 'Conferindo…'
  send({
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
