// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é o caso que empresta o desenho; `tela` é o que muda nele a cada passo.
const exemplos = (() => {
  // O desenho do jogo com outros números: a linha da tabela muda só enquanto ele desenha.
  const com =
    (tabela, linha, depois = '') =>
    () => {
      const antes = tabela[i]
      tabela[i] = linha
      try {
        render()
        return get('board').innerHTML + depois
      } finally {
        tabela[i] = antes
      }
    }
  const rodas = (contagem) =>
    emColunas(
      5,
      range(9).map((j) =>
        j < contagem.length
          ? '<div>' + (j < 5 ? GRUPO.triciclo() : GRUPO.bicicleta()) + tag(contagem[j]) + '</div>'
          : '',
      ),
    )
  const quadrado = (lado) =>
    svg(
      260,
      200,
      rect(60, 30, 140, 140, '#def6ed', 0) +
        [
          [130, 22],
          [130, 192],
          [32, 106],
          [228, 106],
        ]
          .map(([x, y]) => tx(x, y, lado + ' cm'))
          .join(''),
    )
  // A fila em duas linhas de 7, com o lugar de cada criança embaixo e os nomes em cima.
  const fila = (nomes, marcadas = []) =>
    svg(
      7 * 58,
      236,
      rep(14, (j) => {
        const x = 29 + (j % 7) * 58,
          y = Math.floor(j / 7) * 118
        return (
          (nomes[j] || marcadas.includes(j)
            ? rect(x - 26, y + 26, 52, 56, nomes[j] ? gold : '#b2f2dd', 8)
            : '') +
          coisa(j % 2 ? 'crianca' : 'menina', x, y + 52, 1.2) +
          tx(x, y + 104, j + 1 + 'º', 17) +
          (nomes[j] ? tx(x, y + 18, nomes[j], 17) : '')
        )
      }),
    )
  const circulos = (soBola, dois, soNada, fora) =>
    svg(
      400,
      220,
      rect(3, 3, 394, 214, 'white', 14) +
        pt(155, 112, 86, '#def6ed') +
        '<g fill-opacity=".6">' +
        pt(245, 112, 86, '#d9e6ff') +
        '</g>' +
        pt(155, 112, 86, 'none') +
        tx(114, 104, 'Só bola', 16) +
        tx(114, 136, soBola, 28) +
        tx(287, 104, 'Só nadam', 15) +
        tx(287, 136, soNada, 28) +
        tx(200, 104, 'Os dois', 15) +
        tx(200, 136, dois, 28) +
        tx(362, 184, 'Fora', 16) +
        tx(362, 208, fora, 24),
    )
  const caixasEmPartes = (valor, conta = '') =>
    svg(
      440,
      150,
      ['Pequena', 'Grande']
        .map(
          (nome, j) =>
            tx(52, 48 + j * 66, nome, 18) +
            rep(
              j + 1,
              (k) =>
                rect(110 + k * 150, 18 + j * 66, 146, 46, j ? mint : gold, 4) +
                tx(183 + k * 150, 49 + j * 66, valor, 24),
            ),
        )
        .join(''),
    ) + conta
  const senha = (lugares) =>
    emColunas(
      4,
      lugares.map((t, j) => box(j + 1 + 'ª carta', big(t))),
    ) + row([0, 2, 6, 7].map((t) => btn(big(t), '', lugares.includes(t))).join(''))
  const diagonais = (cantos) =>
    poly(
      7,
      cantos.flatMap((j) => [2, 3, 4, 5].map((k) => [j, (j + k) % 7])),
      true,
    )
  const mapa = (trilha) =>
    mapaDeCasas({ colunas: 6, linhas: 5, letras: true, trilha, estrela: [4, 2] })
  const numeros = range(8).map((j) => 6 + 5 * j)
  const lugares = range(8).map((j) => j + 1 + 'º')
  return [
    {
      como: 4,
      q: 'Na garagem há 5 triciclos e 4 bicicletas. Quantas rodas há ao todo?',
      r: '23',
      passos: [
        {
          fala: 'Cada triciclo tem 3 rodas. Conte de 3 em 3: 3, 6, 9, 12, 15.',
          desenho: () => rodas([3, 6, 9, 12, 15]),
        },
        {
          fala: 'Cada bicicleta tem 2 rodas. Siga de 2 em 2: 17, 19, 21, 23.',
          desenho: () => rodas([3, 6, 9, 12, 15, 17, 19, 21, 23]),
        },
        {
          fala: 'Confira: 15 rodas dos triciclos e 8 das bicicletas. 15 + 8 = 23 rodas.',
          desenho: () => rodas([3, 3, 3, 3, 3, 2, 2, 2, 2]) + tag('15 + 8 = 23'),
        },
      ],
    },
    {
      como: 51,
      q: 'O jogo começou às 9h35 e terminou às 10h15. Quanto tempo durou?',
      r: '40 minutos',
      passos: [
        {
          fala: 'Comece com o relógio nas 9h35. Ande até a próxima hora cheia.',
          desenho: () => clock(35) + tag('9h35'),
        },
        {
          fala: 'De 9h35 até as 10h passaram 25 minutos.',
          desenho: () => clock(60) + tag('10h: andou 25 minutos'),
        },
        {
          fala: 'Das 10h até as 10h15 são mais 15. 25 + 15 = 40. O jogo durou 40 minutos.',
          desenho: () => clock(75) + tag('10h15: andou 40 minutos'),
        },
      ],
    },
    {
      como: 43,
      q: 'Uma fila de números começa no 6 e sobe de 5 em 5. Qual é o oitavo número?',
      r: '41',
      passos: [
        {
          fala: 'O 6 já é o primeiro número. Ainda não houve nenhum salto.',
          desenho: () => pista(numeros, lugares, 1),
        },
        {
          fala: 'No quarto número foram só 3 saltos de 5: 11, 16 e 21.',
          desenho: () => pista(numeros, lugares, 4),
        },
        {
          fala: 'Até o oitavo são 7 saltos: 7 × 5 = 35. Some com o começo: 6 + 35 = 41.',
          desenho: () => pista(numeros, lugares, 8),
        },
      ],
    },
    {
      como: 60,
      q: 'Uma fita foi cortada em 5 partes iguais. 2 partes juntas medem 14 cm. Quanto media a fita inteira?',
      r: '35',
      passos: [
        {
          fala: 'A tira vermelha mostra 2 partes juntas: 14 cm. Descubra primeiro quanto mede 1 parte.',
          desenho: com(FITA, [5, 14, 2, 2]),
        },
        {
          fala: 'Reparta os 14 cm em 2 partes iguais: 14 ÷ 2 = 7. Cada parte mede 7 cm.',
          tela: { n: 7 },
          desenho: com(FITA, [5, 14, 2, 2]),
        },
        {
          fala: 'A fita tem 5 partes de 7 cm: 5 × 7 = 35. A fita inteira media 35 cm.',
          tela: { n: 7 },
          desenho: com(FITA, [5, 14, 2, 5], tag('5 × 7 = 35 cm')),
        },
      ],
    },
    {
      como: 39,
      q: '4 caixas iguais e 3 bolinhas pesam o mesmo que 23 bolinhas. Uma caixa pesa quantas bolinhas?',
      r: '5',
      passos: [
        {
          fala: 'Os dois lados pesam igual. Há 3 bolinhas soltas junto das caixas.',
          desenho: () =>
            balanca(
              [...Array(3).fill('bolinha'), ...Array(4).fill('caixa:?')],
              Array(23).fill('bolinha'),
            ),
        },
        {
          fala: 'Tire 3 bolinhas de cada lado. A balança continua reta: 23 − 3 = 20.',
          desenho: () => balanca(Array(4).fill('caixa:?'), Array(20).fill('bolinha')),
        },
        {
          fala: 'Reparta as 20 bolinhas entre as 4 caixas: 20 ÷ 4 = 5. Cada caixa pesa 5 bolinhas.',
          desenho: () => balanca(Array(4).fill('caixa:5'), Array(20).fill('bolinha')),
        },
      ],
    },
    {
      como: 80,
      q: 'Uma caixa mede 4 cubinhos de comprimento, 3 de largura e 2 de altura. Já há 15 cubinhos dentro. Quantos ainda cabem?',
      r: '9',
      passos: [
        {
          fala: 'Olhe só a camada de baixo. São 3 fileiras de 4: 3 × 4 = 12 cubinhos.',
          desenho: () => cubos(bloco(4, 3, 1)),
        },
        {
          fala: 'A caixa tem 2 camadas iguais: 2 × 12 = 24 lugares.',
          desenho: () => cubos(bloco(4, 3, 2), 34),
        },
        {
          fala: 'Já há 15 cubinhos. Os lugares vazios são 24 − 15 = 9. Ainda cabem 9.',
          desenho: () =>
            cubos(
              bloco(4, 3, 2).map((c, j) => (j < 15 ? c : [...c.slice(0, 3), 'vazio'])),
              34,
            ),
        },
      ],
    },
    {
      como: 81,
      q: 'Uma seta aponta para cima. Ela dá 6 quartos de volta, no sentido do relógio. Para onde aponta no fim?',
      r: 'para baixo',
      passos: [
        {
          fala: 'A seta começa para cima. 4 quartos de volta são uma volta inteira.',
          desenho: () => giro('seta', 0, 0),
        },
        {
          fala: 'Depois de 4 quartos ela volta para cima. Faltam 6 − 4 = 2 quartos.',
          desenho: () => giro('seta', 0, 4) + tag('4 quartos de volta'),
        },
        {
          fala: 'Mais 2 quartos são meia volta. No fim, a seta aponta para baixo.',
          desenho: () => giro('seta', 0, 6) + tag('6 quartos de volta'),
        },
      ],
    },
    {
      como: 72,
      q: 'O contorno de um quadrado mede 28 cm. Quanto mede cada lado?',
      r: '7',
      passos: [
        {
          fala: 'Contorno é a volta toda. No quadrado, ela passa por 4 lados iguais.',
          desenho: () => quadrado('?') + tag('Contorno: 28 cm'),
        },
        {
          fala: 'Reparta os 28 cm entre os 4 lados: 28 ÷ 4 = 7.',
          desenho: () =>
            svg(
              460,
              96,
              tx(230, 22, '28 cm') +
                rep(
                  4,
                  (j) =>
                    rect(10 + j * 110, 36, 110, 46, j % 2 ? mint : gold, 3) +
                    tx(65 + j * 110, 66, '7 cm', 20),
                ),
            ),
        },
        {
          fala: 'Confira a volta: 7 + 7 + 7 + 7 = 28. Cada lado mede 7 cm.',
          desenho: () => quadrado(7) + tag('7 + 7 + 7 + 7 = 28'),
        },
      ],
    },
    {
      como: 89,
      q: 'Há 4 símbolos e 3 molduras. A estrela não pode usar a moldura quadrada. Quantos adesivos diferentes dá para fazer?',
      r: '11',
      passos: [1, 4, 5].map((ate) => ({
        fala: {
          1: 'Cada símbolo pode ir com 3 molduras. Uma linha da tabela tem 3 adesivos.',
          4: 'São 4 linhas de 3 adesivos: 4 × 3 = 12.',
          5: 'A estrela com a moldura quadrada não vale. Tire esse par: 12 − 1 = 11 adesivos.',
        }[ate],
        desenho: () =>
          tabelaDePares(SIMBOLOS.slice(0, 4).map(big), range(3).map(formaDaCasa), (r, c) =>
            btn(
              ate > 4 && !r && !c ? '✗' : r < ate ? '✓' : '·',
              '',
              r < ate && !(ate > 4 && !r && !c),
            ),
          ),
      })),
    },
    {
      como: 92,
      q: 'O robô vai da casa B1 até a casa E3 e anda uma casa por vez. Quantos passos tem o caminho mais curto?',
      r: '5',
      passos: [
        {
          fala: 'O robô está na B1. A estrela marca a E3.',
          desenho: () => mapa([[1, 0]]),
        },
        {
          fala: 'Da coluna B até a coluna E são 3 passos para a direita: C, D, E.',
          desenho: () => mapa([1, 2, 3, 4].map((x) => [x, 0])),
        },
        {
          fala: 'Da linha 1 até a linha 3 são 2 passos para cima. Ao todo: 3 + 2 = 5 passos.',
          desenho: () =>
            mapa([
              [1, 0],
              [2, 0],
              [3, 0],
              [4, 0],
              [4, 1],
              [4, 2],
            ]),
        },
      ],
    },
    {
      como: 97,
      q: 'Numa votação, 25 crianças escolheram um bicho: gato 8, cão 9, peixe 3 e as outras coelho. Quantas escolheram coelho?',
      r: '5',
      passos: [
        [
          'Três colunas já têm número. Falta descobrir a do coelho.',
          [8, 9, 3, null],
          [],
          'Ao todo: 25 crianças',
        ],
        [
          'Some as colunas que você conhece: 8 + 9 + 3 = 20 crianças.',
          [8, 9, 3, null],
          [0, 1, 2],
          '8 + 9 + 3 = 20',
        ],
        ['As outras escolheram coelho: 25 − 20 = 5 crianças.', [8, 9, 3, 5], [3], '25 − 20 = 5'],
      ].map(([fala, valores, marcadas, conta]) => ({
        fala,
        desenho: () => grafico(['Gato', 'Cão', 'Peixe', 'Coelho'], valores, marcadas) + tag(conta),
      })),
    },
    {
      como: 48,
      q: 'Há 14 crianças em fila. Debinha é a quinta a partir da frente. Dedé é o terceiro a partir do fim. Quantas crianças há entre os dois?',
      r: '6',
      passos: [
        {
          fala: 'A frente da fila é o 1º. Conte 5 lugares: Debinha está no 5º.',
          desenho: () => fila({ 4: 'Debinha' }),
        },
        {
          fala: 'Agora conte 3 a partir do fim: 14º, 13º, 12º. Dedé está no 12º.',
          desenho: () => fila({ 4: 'Debinha', 11: 'Dedé' }),
        },
        {
          fala: 'Conte quem está no meio, do 6º ao 11º lugar. São 6 crianças.',
          desenho: () => fila({ 4: 'Debinha', 11: 'Dedé' }, [5, 6, 7, 8, 9, 10]),
        },
      ],
    },
    {
      como: 63,
      q: '75% são 3 de 4 partes iguais. Quanto é 75% de 60?',
      r: '45',
      passos: [
        {
          fala: 'A barra inteira vale 60. Ela tem 4 partes iguais, e 75% são as 3 amarelas.',
          desenho: com(PARTES, [60, 4, 3]),
        },
        {
          fala: 'Reparta 60 nas 4 partes: 60 ÷ 4 = 15. Cada parte vale 15.',
          tela: { n: 15 },
          desenho: com(PARTES, [60, 4, 3]),
        },
        {
          fala: 'Junte as 3 partes amarelas: 3 × 15 = 45. Então 75% de 60 é 45.',
          tela: { n: 15 },
          desenho: com(PARTES, [60, 4, 3], tag('3 × 15 = 45')),
        },
      ],
    },
    {
      como: 68,
      q: 'Para cada 5 peças claras há 2 escuras. Com 8 peças escuras, quantas são as claras?',
      r: '20',
      passos: [
        {
          fala: 'Um modelo tem 5 claras e 2 escuras. A pergunta diz que há 8 escuras.',
          desenho: com(MODELO, [5, 2]),
        },
        {
          fala: 'Ponha modelos até chegar a 8 escuras: 4 × 2 = 8. São 4 modelos.',
          tela: { n: 3 },
          desenho: com(MODELO, [5, 2]),
        },
        {
          fala: 'Conte as claras dos 4 modelos: 4 × 5 = 20 peças claras.',
          tela: { n: 3 },
          desenho: com(MODELO, [5, 2], tag('Claras: 4 × 5 = 20')),
        },
      ],
    },
    {
      como: 132,
      q: 'Guarde 11 bolinhas em 3 caixas. A caixa mais cheia deve ter o menor número possível. Quantas bolinhas ela terá?',
      r: '4',
      passos: [
        {
          fala: 'Espalhe o mais igual que der. Comece com 1 bolinha em cada caixa.',
          tela: { a: [0, 1, 2] },
          desenho: com(CAIXAS, [11, 3]),
        },
        {
          fala: 'Com 3 em cada caixa você usa 3 × 3 = 9. Ainda faltam 2 bolinhas.',
          tela: { a: [0, 1, 2, 0, 1, 2, 0, 1, 2] },
          desenho: com(CAIXAS, [11, 3]),
        },
        {
          fala: 'As 2 vão para caixas diferentes. A mais cheia fica com 3 + 1 = 4.',
          tela: { a: [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1] },
          desenho: com(CAIXAS, [11, 3]),
        },
      ],
    },
    {
      como: 84,
      q: 'O clube tem 16 crianças. 9 jogam bola, 6 nadam e 4 fazem os dois. Quantas não fazem nenhum dos dois?',
      r: '5',
      passos: [
        {
          fala: 'Comece pelo meio dos círculos: 4 crianças fazem os dois.',
          desenho: () => circulos('?', 4, '?', '?'),
        },
        {
          fala: 'Tire essas 4 de cada grupo. Só bola: 9 − 4 = 5. Só nadam: 6 − 4 = 2.',
          desenho: () => circulos(5, 4, 2, '?'),
        },
        {
          fala: 'Dentro dos círculos: 5 + 4 + 2 = 11. Fora deles: 16 − 11 = 5 crianças.',
          desenho: () => circulos(5, 4, 2, 5),
        },
      ],
    },
    {
      como: 36,
      q: 'Um número tem 3 milhares, 14 centenas e 6 unidades. Que número é esse?',
      r: '4.406',
      passos: [
        {
          fala: 'Ponha as placas da pergunta. Há 14 centenas, e em cada lugar só cabe até 9.',
          tela: { v: [0, 3, 14, 0, 6] },
          desenho: com(COFRE, [0, 3, 14, 0, 6]),
        },
        {
          fala: 'Troque 10 centenas por 1 milhar. Ficam 4 milhares e 4 centenas.',
          tela: { v: [0, 4, 4, 0, 6] },
          desenho: com(COFRE, [0, 3, 14, 0, 6]),
        },
        {
          fala: 'Não há dezenas: escreva 0 no lugar delas. O número é 4.406.',
          tela: { v: [0, 4, 4, 0, 6] },
          desenho: com(COFRE, [0, 3, 14, 0, 6], big('4.406')),
        },
      ],
    },
    {
      como: 100,
      q: 'Debinha guardou 27 conchas em 2 caixas. A caixa grande ficou com o dobro da pequena. Quantas conchas há na caixa pequena?',
      r: '9',
      passos: [
        {
          fala: 'O dobro são 2 vezes. A pequena tem 1 parte, e a grande tem 2 partes iguais a ela.',
          desenho: () => caixasEmPartes('?', tag('Ao todo: 27 conchas')),
        },
        {
          fala: 'São 3 partes iguais ao todo: 27 ÷ 3 = 9. Cada parte tem 9 conchas.',
          desenho: () => caixasEmPartes(9, tag('27 ÷ 3 = 9')),
        },
        {
          fala: 'A grande tem 2 × 9 = 18. Confira: 9 + 18 = 27. A pequena tem 9 conchas.',
          desenho: () => caixasEmPartes(9, tag('9 + 18 = 27')),
        },
      ],
    },
    {
      como: 104,
      q: 'Debinha tinha R$ 7,00 e comprou um lanche de R$ 4,25. Com quanto ela ficou?',
      r: 'R$ 2,75',
      passos: [
        {
          fala: 'São 7 reais e nenhuma moeda. Para tirar 25 centavos, é preciso trocar.',
          tela: { v: [7, 0, 0] },
          desenho: com(CONTAS, [700, -425]),
        },
        {
          fala: 'Troque 1 real por 10 moedas de 10 centavos. Uma delas vira 10 de 1 centavo.',
          tela: { v: [6, 9, 10] },
          desenho: com(CONTAS, [700, -425]),
        },
        {
          fala: 'Tire em cada coluna: 6 − 4 = 2, 9 − 2 = 7 e 10 − 5 = 5. Ela ficou com R$ 2,75.',
          tela: { v: [6, 9, 10] },
          desenho: com(CONTAS, [700, -425], tag('Ficaram R$ 2,75')),
        },
      ],
    },
    {
      como: 108,
      q: 'Quanto é 26 × 29? Faça em duas partes: 26 × 20 e 26 × 9.',
      r: '754',
      passos: [
        {
          fala: 'O 29 é 20 e mais 9. Por isso a conta pode ser feita em duas partes.',
          desenho: com(PRODUTO, [26, 20, 9]),
        },
        {
          fala: 'Primeira parte: 26 × 2 = 52. Com 20, é dez vezes maior: 26 × 20 = 520.',
          tela: { a: [0] },
          desenho: com(PRODUTO, [26, 20, 9]),
        },
        {
          fala: 'Segunda parte: 26 × 9 = 234. Junte as duas: 520 + 234 = 754.',
          tela: { a: [0, 1] },
          desenho: com(PRODUTO, [26, 20, 9], tag('520 + 234 = 754')),
        },
      ],
    },
    {
      como: 111,
      q: 'São 58 crianças. Cada van leva 9. Quantas vans são necessárias para levar todas?',
      r: '7',
      passos: [
        {
          fala: 'Cada van leva 9 crianças. Encha uma de cada vez e olhe quantas ainda faltam.',
          tela: { n: 1 },
          desenho: com(SOBRA, [58, 9, 'van', 'vans', 'crianças', [1]]),
        },
        {
          fala: 'Com 6 vans cheias vão 6 × 9 = 54 crianças. Sobram 58 − 54 = 4.',
          tela: { n: 6 },
          desenho: com(SOBRA, [58, 9, 'van', 'vans', 'crianças', [1]]),
        },
        {
          fala: 'As 4 que sobraram também precisam ir. É mais uma van: 6 + 1 = 7 vans.',
          tela: { n: 6 },
          desenho: com(
            SOBRA,
            [58, 9, 'van', 'vans', 'crianças', [1]],
            box('Van 7', '<div class=shares>' + dots(4) + '</div>'),
          ),
        },
      ],
    },
    {
      como: 55,
      q: 'Uma fita começa na marca 4 da régua e termina em 11,5. Quantos centímetros ela mede?',
      r: '7,5',
      passos: [
        {
          fala: 'A fita não começa no zero. Conte só os espaços embaixo dela, a partir do 4.',
          desenho: com(REGUA, [4, 11.5, 13]),
        },
        {
          fala: 'Do 4 ao 11 são 7 espaços inteiros: 7 cm.',
          tela: { a: [4, 5, 6, 7, 8, 9, 10] },
          desenho: com(REGUA, [4, 11.5, 13]),
        },
        {
          fala: 'Do 11 ao 11,5 é meio espaço: 0,5 cm. Junte: 7 + 0,5 = 7,5 cm.',
          tela: { a: [4, 5, 6, 7, 8, 9, 10, 11] },
          desenho: com(REGUA, [4, 11.5, 13], tag('7 + 0,5 = 7,5 cm')),
        },
      ],
    },
    {
      como: 121,
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 26 dias?',
      r: 'sábado',
      passos: [
        {
          fala: 'Cada bolinha é 1 dia. A cada 7 dias volta a ser segunda-feira.',
          desenho: com(DIAS, 26),
        },
        {
          fala: 'Separe as semanas inteiras: 3 × 7 = 21. Sobram 26 − 21 = 5 dias.',
          tela: { n: 3 },
          desenho: com(DIAS, 26),
        },
        {
          fala: 'Ande 5 dias depois de segunda: terça, quarta, quinta, sexta, sábado. Será sábado.',
          tela: { n: 3, m: 5 },
          desenho: com(DIAS, 26),
        },
      ],
    },
    {
      como: 125,
      q: 'Use as cartas 0, 2, 6 e 7, uma vez cada. Qual é o maior número ímpar de quatro algarismos?',
      r: '6.207',
      passos: [
        {
          fala: 'Número ímpar termina em 1, 3, 5, 7 ou 9. Aqui só o 7 pode ficar no fim.',
          desenho: () => senha(['?', '?', '?', 7]),
        },
        {
          fala: 'Para o número ser grande, ponha na frente a maior carta que sobrou: o 6.',
          desenho: () => senha([6, '?', '?', 7]),
        },
        {
          fala: 'Entre o 2 e o 0, o 2 vem antes. O maior número ímpar é 6.207.',
          desenho: () => senha([6, 2, 0, 7]),
        },
      ],
    },
    {
      como: 128,
      q: 'Diagonal é a linha que liga dois cantos que não são vizinhos. Quantas diagonais tem uma figura de 7 cantos?',
      r: '14',
      passos: [
        {
          fala: 'Do canto 1 saem 4 diagonais. Ele não se liga aos vizinhos, o 2 e o 7.',
          desenho: () => diagonais([0]),
        },
        {
          fala: 'De cada canto saem 4 linhas: 7 × 4 = 28. Mas cada linha foi contada nas duas pontas.',
          desenho: () => diagonais([0, 1, 2]),
        },
        {
          fala: 'Conte cada linha uma vez só: 28 ÷ 2 = 14 diagonais.',
          desenho: () => diagonais(range(7)),
        },
      ],
    },
  ]
})()
