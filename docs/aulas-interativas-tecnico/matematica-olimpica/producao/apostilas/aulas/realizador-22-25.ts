import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  chave,
  circ,
  desenho,
  linhas,
  malha,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, quadro, solucao } from '../pecas-avancadas'

/** A solução em linhas do engano. `dados` escreve em cima o que o enunciado diz. */
const passos = (
  alt: string,
  ls: string[],
  errada: number,
  o: { nova?: string; dados?: string; t?: number } = {},
) => {
  const t = o.t ?? 16
  const y = o.dados ? 28 : 2
  return desenho(
    640,
    alturaDaSolucao(ls.length + (o.nova ? 1 : 0), t) + y + 4,
    alt,
    o.dados ? txt(14, 17, o.dados, { t, a: 'start' }) : '',
    solucao(10, y, 620, ls, { t, errada, nova: o.nova }),
  )
}

/** Fileiras de latas vistas de frente: `cheias` fileiras de `n` e as que sobram, à parte. */
const latas = (x: number, y: number, n: number, cheias: number, sobra: number) => {
  const uma = (a: number, b: number, c: Cor) => ret(a, b, 13, 11, { c, b: 'noite', e: 1.2, r: 2 })
  return (
    Array.from({ length: cheias }, (_, l) =>
      Array.from({ length: n }, (_, c) => uma(x + c * 15, y + l * 14, 'azulClaro')).join(''),
    ).join('') +
    Array.from({ length: sobra }, (_, c) => uma(x + 236 + c * 15, y + 62, 'amarelo')).join('')
  )
}

const dias = ['qua', 'qui', 'sex', 'sáb', 'dom', 'seg', 'ter']
/** A roda da semana, começando na quarta, com os passos do resto marcados. */
const roda = (x: number, y: number, r: number, resto: number) => {
  const em = (i: number, d = r): [number, number] => {
    const g = (i / 7) * 2 * Math.PI
    return [x + d * Math.sin(g), y - d * Math.cos(g)]
  }
  return (
    circ(x, y, r, { b: 'linha', e: 4 }) +
    Array.from({ length: resto }, (_, i) => {
      const [a, b] = [em(i + 0.32, r * 0.62), em(i + 0.68, r * 0.62)]
      const [m, n] = em(i + 0.5, r * 0.38)
      return (
        seta(a[0], a[1], b[0], b[1], { b: 'azul', e: 2.4 }) +
        txt(m, n + 6, i + 1, { t: 16, c: 'azul' })
      )
    }).join('') +
    dias
      .map((d, i) => {
        const [a, b] = em(i)
        const c = i === 0 ? 'azulClaro' : i === resto ? 'verdeClaro' : 'papel'
        return circ(a, b, 20, { c, b: 'noite', e: 2 }) + txt(a, b + 5.5, d, { t: 16 })
      })
      .join('')
  )
}

/** `n` parafusos em saquinhos de dois, 11 por fileira, e o que fica sozinho. */
const saquinhos = (x: number, y: number, n: number, c: Cor) => {
  const pares = Math.floor(n / 2)
  const em = (i: number): [number, number] => [x + (i % 11) * 25, y + Math.floor(i / 11) * 22]
  const [a, b] = em(pares)
  return (
    Array.from({ length: pares }, (_, i) => {
      const [p, q] = em(i)
      return (
        ret(p, q, 22, 17, { c: 'papel', b: 'cinza', e: 1.4, r: 5 }) +
        circ(p + 7, q + 8.5, 3.6, { c }) +
        circ(p + 15, q + 8.5, 3.6, { c })
      )
    }).join('') + (n % 2 ? circ(a + 9, b + 8.5, 7, { c: 'coral', b: 'noite', e: 1.6 }) : '')
  )
}

/** As peças de duas lajotas de um dos arranjos da varanda: coluna, linha e se fica em pé. */
const pecas: [number, number, boolean][] = [
  ...[0, 1, 2].flatMap((l) => [0, 2, 4, 6].map((c): [number, number, boolean] => [c, l, false])),
  [8, 0, true],
]
const varanda = (x: number, y: number, l: number) =>
  malha(x, y, 9, 3, l, (c, r) => (c === 8 && r === 2 ? 'coralClaro' : 'papel')) +
  pecas
    .map(([c, r, pe]) =>
      ret(x + c * l + 3, y + r * l + 3, (pe ? l : 2 * l) - 6, (pe ? 2 * l : l) - 6, {
        c: 'madeiraClara',
        b: 'noite',
        e: 1.8,
        r: 5,
      }),
    )
    .join('')

/** Uma linha do tempo em dias, com uma entrega a cada `cada` dias (5 pontos por dia). */
const entregas = (x: number, y: number, nome: string, cada: number, ate: number, c: Cor) =>
  txt(x - 28, y + 6, nome, { t: 17, a: 'end' }) +
  traco(
    [
      [x, y],
      [x + ate * 4.7, y],
    ],
    { e: 2.4, b: 'cinza' },
  ) +
  Array.from({ length: ate / cada + 1 }, (_, i) => {
    const d = i * cada
    const junto = d === 0 || d === ate
    return (
      circ(x + d * 4.7, y, junto ? 10 : 7, { c, b: 'noite', e: 1.8 }) +
      (d ? txt(x + d * 4.7, y + 28, d, { t: 16 }) : '')
    )
  }).join('')

/** Os múltiplos em caixinhas; o do encontro fica pintado. */
const multiplos = (x: number, y: number, n: number, ate: number) =>
  Array.from({ length: ate / n }, (_, i) => {
    const m = (i + 1) * n
    return (
      ret(x + i * 52, y, 46, 36, {
        c: m === ate ? 'verdeClaro' : 'papel',
        b: 'noite',
        e: 1.8,
        r: 6,
      }) + txt(x + i * 52 + 23, y + 25, m, { t: 19 })
    )
  }).join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Divisibilidade e o que sobra',
    assunto: 'Restos',
    ideia:
      'Dividir é formar grupos iguais e ver o que sobra. O que sobra é o **resto**, sempre menor que o tamanho do grupo. Em tudo o que se repete em ciclo, é o resto que mostra onde se parou.',
    partes: [
      {
        t: 'Latas na prateleira',
        antes: [
          'Chegaram 138 latas de tinta. André monta fileiras de 12, e o que não fecha uma fileira vai para o balcão. **Quantas fileiras ficam cheias, e quantas latas vão para o balcão?**',
        ],
        fig: desenho(
          640,
          164,
          'Onze fileiras de doze latas e seis latas soltas. Ao lado, 138 igual a 12 vezes 11 mais 6, com o nome de cada número',
          latas(10, 4, 12, 11, 6),
          txt(290, 50, 'balcão', { t: 16, c: 'cinza' }),
          txt(290, 100, 'sobram 6', { t: 17 }),
          txt(505, 62, '138 = 12 × 11 + 6', { t: 25 }),
          txt(505, 98, 'n = d × q + r', { t: 23, c: 'azul' }),
          linhas(
            505,
            128,
            ['n é o total; d, o tamanho do grupo;', 'q, os grupos cheios; r, o resto'],
            {
              t: 15,
              c: 'cinza',
            },
          ),
        ),
        depois: [
          'São 11 fileiras, com 12 × 11 = 132 latas, e sobram 6. O resto nunca chega a 12: com 12 latas soltas, daria para montar **outra fileira**. Por isso, para n e d inteiros positivos, r vai de 0 a d − 1, e cada divisão tem um só q e um só r.',
        ],
      },
      {
        t: 'O dia da semana do boleto',
        antes: [
          'Hoje é quarta-feira, e o boleto de um cliente vence daqui a 180 dias. Débora avança mês a mês no calendário e cai numa segunda-feira. **Dá para saber sem abrir o calendário?**',
        ],
        fig: desenho(
          640,
          196,
          'Roda dos dias da semana: cinco passos depois de quarta chegam a segunda. Ao lado, 180 igual a 7 vezes 25 mais 5',
          roda(120, 98, 76, 5),
          quadro(250, 20, 370, ['180 = 7 × 25 + 5', '25 semanas inteiras não mudam o dia'], {
            t: 18,
            fundo: 'azulClaro',
          }),
          quadro(
            250,
            112,
            370,
            ['três prazos seguidos: 5 + 5 + 5 = 15', '15 = 7 × 2 + 1: quinta-feira'],
            {
              t: 18,
              fundo: 'amareloClaro',
            },
          ),
        ),
        depois: [
          'Dá. André divide por 7, e **só o resto anda**: 5 dias depois de quarta é segunda. Com três prazos de 180 dias, um depois do outro, ele soma os restos em vez dos prazos. Trocar cada número pelo seu resto vale em somas e produtos de inteiros, e no fim se divide por 7 outra vez.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o rodízio do café',
      quem: 'debora',
      diz: 'Dia útil 40? Resto zero: quem faz o café é a primeira da lista.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'São 4 pessoas em rodízio. A primeira começa no dia útil 1.',
          '40 = 4 × 10 + 0.',
          'Resto 0 é a posição 0, a primeira da lista.',
          'Avisar a primeira.',
        ],
        3,
        { nova: 'Resto 0: o dia 40 fecha o rodízio. É a quarta da lista.' },
      ),
      p: [
        'A lista começa na posição 1, e não na 0. Teste num caso pequeno: 4 também deixa resto 0, e o dia 4 é da **quarta** pessoa, a própria Débora.',
        'Os restos 1, 2 e 3 são da primeira, da segunda e da terceira. Quando o ciclo começa em 1, o resto 0 é sempre do **último**.',
      ],
    },
    lembre: 'No ciclo que começa em 1, resto 0 é o **último**. Confira com um caso pequeno.',
    vez: [
      {
        p: 'Júlio vai montar um álbum com 200 fotos, 9 por página. Quantas páginas ficam cheias, e quantas fotos sobram? Escreva na forma n = d × q + r.',
        r: '200 = 9 × 22 + 2: **22 páginas cheias**, e **sobram 2 fotos**.',
      },
      {
        p: 'Hoje é sexta-feira, e uma garantia vence daqui a 100 dias. Em que dia da semana ela vence?',
        r: '100 = 7 × 14 + 2. As 14 semanas não mudam o dia; o resto anda 2 depois de sexta: **domingo**.',
      },
      {
        p: 'Cinco vizinhos regam a horta em rodízio, um por dia. O primeiro começa no dia 1. Júlio diz: “O dia 35 é do primeiro, porque o resto é 0”. Confira.',
        linhas: 3,
        r: 'A divisão está certa, 35 = 5 × 7 + 0, mas a conclusão não. O dia 5 também tem resto 0 e é do quinto vizinho. O dia 35 fecha o rodízio: é do **quinto**.',
      },
    ],
    jogo: ['basico', 'Daqui a cinquenta horas'],
  },
  {
    titulo: 'Pares, ímpares e impossibilidades',
    assunto: 'Paridade',
    ideia:
      '**Par** é o número que se separa em duplas sem sobra: 2k, com k inteiro. **Ímpar** deixa um sem dupla: 2k + 1. Olhar só essa sobra, a **paridade**, prova que certas coisas são impossíveis.',
    partes: [
      {
        t: 'Parafusos em saquinhos de dois',
        antes: [
          'André embala parafusos em saquinhos de dois. Uma caixa veio com 37, e outra, com 45. Cada caixa sozinha deixa um parafuso sem par. **Juntando as duas, sobra algum?**',
        ],
        fig: desenho(
          640,
          150,
          'Trinta e sete parafusos em 18 saquinhos e um sozinho; quarenta e cinco em 22 saquinhos e um sozinho. Os dois sozinhos formam mais um saquinho',
          txt(142, 18, '37 = 2 × 18 + 1', { t: 19 }),
          saquinhos(6, 32, 37, 'azul'),
          txt(494, 18, '45 = 2 × 22 + 1', { t: 19 }),
          saquinhos(358, 32, 45, 'verde'),
          seta(208, 66, 288, 104, { b: 'coral', e: 2.6 }),
          seta(360, 98, 346, 106, { b: 'coral', e: 2.6 }),
          ret(296, 96, 44, 30, { c: 'papel', b: 'coral', e: 2.6, r: 8 }),
          circ(308, 111, 7, { c: 'coral', b: 'noite', e: 1.6 }),
          circ(328, 111, 7, { c: 'coral', b: 'noite', e: 1.6 }),
          txt(318, 148, '82 = 2 × 41', { t: 19, c: 'azul' }),
        ),
        depois: [
          'Não sobra: os dois sozinhos formam um saquinho, e os 82 fecham em 41. Com letras, (2a + 1) + (2b + 1) = 2 × (a + b + 1). Isso é um número par para quaisquer inteiros a e b. Portanto, **ímpar mais ímpar dá sempre par**.',
        ],
      },
      {
        t: 'O piso que não fecha',
        antes: [
          'Débora quer cobrir a varanda, de 9 por 3 lajotas, com peças que cobrem duas lajotas cada, sem cortar. André tenta três arranjos, e em todos sobra uma. **Isso prova que é impossível?**',
        ],
        fig: desenho(
          640,
          146,
          'Varanda de 9 por 3 lajotas com 13 peças de duas lajotas e uma lajota descoberta. Ao lado, 27 é igual a 2 vezes 13 mais 1',
          varanda(10, 6, 44),
          linhas(524, 40, ['9 × 3 = 27 lajotas', '13 peças cobrem 26'], { t: 18 }),
          txt(524, 104, '27 = 2 × 13 + 1', { t: 22, c: 'azul' }),
        ),
        depois: [
          'Três arranjos que falham não provam nada: existem muitos outros. O que prova é a contagem. Cada peça cobre 2 lajotas, então o total coberto é **sempre par**, e 27 é ímpar. A volta não vale: um piso de 4 por 6 tem total par, e isso só deixa a pergunta aberta.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o combo de três itens',
      quem: 'andre',
      diz: 'A placa vai dizer: três itens diferentes, sempre um valor ímpar!',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'Preços da tabela: R$ 7, R$ 9, R$ 12 e R$ 13.',
          'Três ímpares somam ímpar.',
          'Então todo combo de três itens diferentes custa um valor ímpar.',
          'A placa vai dizer que o combo sempre dá um valor ímpar.',
        ],
        3,
        { nova: 'O combo é ímpar com três preços ímpares. Com o 12, dá par.' },
      ),
      p: [
        'A linha 2 está certa, mas só fala de três ímpares, e a tabela tem um preço par. Com 7, 9 e 12, o combo custa R$ 28.',
        'Para qualquer combo, conte **quantos preços ímpares entram**. Se for uma quantidade ímpar deles, o total é ímpar. Se for uma quantidade par, o total é par.',
      ],
    },
    lembre: 'Tentativa que falha não prova. Prove com algo que vale em **toda** tentativa.',
    vez: [
      {
        p: 'Sem fazer a soma, diga se 128 + 57 + 93 + 41 é par ou ímpar. Explique pela quantidade de parcelas ímpares.',
        r: 'As ímpares são três: 57, 93 e 41. Três é uma quantidade ímpar, então a soma é **ímpar**.',
      },
      {
        p: 'Mostre com letras que um ímpar mais um par dá sempre ímpar. Use 2a + 1 para o ímpar e 2b para o par.',
        linhas: 2,
        r: '(2a + 1) + 2b = 2(a + b) + 1. É o dobro de um inteiro, mais 1: **ímpar**, para quaisquer inteiros a e b.',
      },
      {
        p: 'Um painel de 5 por 7 casas tem uma tomada em uma casa. Júlio diz: “Restam 34 casas, número par. Então dá para cobrir com peças de duas casas”. A conta prova isso?',
        linhas: 3,
        r: '**Não prova.** Total ímpar garante que não dá; total par só deixa a pergunta aberta. Para afirmar que dá, Júlio precisa mostrar um arranjo que cubra as 34 casas.',
      },
    ],
    jogo: ['basico', 'Nove torres ligadas por cabos'],
  },
  {
    titulo: 'Fatores, primos, representações e relações',
    assunto: 'Primos e MMC',
    ideia:
      '**Primo** é o inteiro maior que 1 que só se divide por 1 e por ele mesmo: 2, 3, 5, 7… Todo inteiro maior que 1 é primo ou é um produto de primos, de um jeito só.',
    partes: [
      {
        t: 'Dois fornecedores, um pátio',
        antes: [
          'O cimento chega a cada 21 dias, e a areia, a cada 35. Hoje os dois caminhões vieram juntos. **Daqui a quantos dias André precisa reservar o pátio para os dois de novo?**',
        ],
        fig: desenho(
          640,
          196,
          'Duas linhas do tempo de 0 a 105 dias, com entregas a cada 21 e a cada 35 dias, que coincidem em 105. Embaixo, a decomposição dos números',
          ret(87, 6, 42, 104, { c: 'amareloClaro', r: 10 }),
          ret(580.5, 6, 42, 104, { c: 'amareloClaro', r: 10 }),
          entregas(108, 28, 'cimento', 21, 105, 'azul'),
          entregas(108, 78, 'areia', 35, 105, 'amarelo'),
          txt(108, 130, 'hoje', { t: 16 }),
          quadro(120, 146, 128, ['21 = 3 × 7'], { t: 19, h: 40, fundo: 'azulClaro' }),
          quadro(262, 146, 128, ['35 = 5 × 7'], { t: 19, h: 40, fundo: 'amareloClaro' }),
          quadro(404, 146, 200, ['3 × 5 × 7 = 105'], { t: 21, h: 40, fundo: 'verdeClaro' }),
        ),
        depois: [
          'Um dia de encontro é múltiplo de 21 e de 35. Então a decomposição dele precisa ter o 3, o 5 e o 7, e o 7 comum entra uma vez só. O menor número assim é **105**, o mínimo múltiplo comum, ou **MMC**. Ele dá o primeiro encontro quando os dois ciclos começam juntos.',
        ],
      },
      {
        t: 'Listar ou decompor',
        antes: [
          'No cronograma de André, a revisão de matemática volta a cada 18 dias, e a de química, a cada 27. Hoje ele fez as duas. **Quando elas caem no mesmo dia de novo?**',
        ],
        fig: desenho(
          640,
          160,
          'Débora lista os múltiplos de 18 e de 27 até o 54. André monta uma tabela com os expoentes dos primos 2 e 3',
          rosto('debora', 30, 30, 26),
          txt(66, 36, 'lista os múltiplos', { t: 17, a: 'start' }),
          multiplos(66, 60, 18, 54),
          multiplos(66, 110, 27, 54),
          txt(54, 85, '18', { t: 17, a: 'end', c: 'cinza' }),
          txt(54, 135, '27', { t: 17, a: 'end', c: 'cinza' }),
          rosto('andre', 296, 30, 26),
          txt(332, 36, 'decompõe', { t: 17, a: 'start' }),
          tabela(
            332,
            54,
            [148, 70, 70],
            [
              ['', 'primo 2', 'primo 3'],
              ['18 = 2 × 3 × 3', '2^{1}', '3^{2}'],
              ['27 = 3 × 3 × 3', '', '3^{3}'],
              ['MMC = 54', '2^{1}', '3^{3}'],
            ],
            {
              h: 26,
              t: 16,
              marca: (l, c) =>
                l === 3 || (l === 1 && c === 1) || (l === 2 && c === 2) ? 'verdeClaro' : null,
            },
          ),
        ),
        depois: [
          'O **expoente** é o número pequeno que diz quantas vezes o primo aparece: 3^{3} = 3 × 3 × 3. No MMC, cada primo entra com o maior expoente: 2 × 3^{3} = **54** dias. A lista mostra cada encontro, mas cresce até o MMC. Com 88 e 120 dias, ela iria até 1 320; a decomposição chega direto.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: os dois ônibus',
      quem: 'debora',
      diz: 'Vou marcar às 8h30: o MMC de 10 e 15 é 30.',
      fig: passos(
        'Os horários do aplicativo e a solução de Débora em quatro linhas, com a terceira marcada como errada',
        [
          'A linha A passa a cada 10 minutos; a B, a cada 15.',
          '10 = 2 × 5 e 15 = 3 × 5. O MMC é 2 × 3 × 5 = 30.',
          'Então as duas passam juntas às 8h30.',
          'Marcar com a colega às 8h30.',
        ],
        3,
        { dados: 'No aplicativo: a linha A passou às 8h; a linha B, às 8h05.' },
      ),
      p: [
        'A linha 3 supõe que as duas passaram juntas às 8h. Pelos horários, a A passa às 8h, 8h10 e 8h20; a B, às 8h05 e 8h20. O primeiro encontro é às **8h20**.',
        'O MMC continua certo, mas responde a outra pergunta: quanto tempo há entre um encontro e o seguinte. Depois das 8h20, as duas se encontram a cada 30 minutos.',
      ],
    },
    lembre:
      'O MMC dá o **intervalo** entre encontros. O primeiro depende de onde cada ciclo começa.',
    vez: [
      {
        p: 'Decomponha 24 e 36 em primos e ache o MMC dos dois.',
        linhas: 2,
        r: '24 = 2^{3} × 3 e 36 = 2^{2} × 3^{2}. Com os maiores expoentes: 2^{3} × 3^{2} = 8 × 9 = **72**.',
      },
      {
        p: 'Numa oficina, o filtro de ar é trocado a cada 45 dias, e o óleo da máquina, a cada 60. Hoje trocaram os dois. Daqui a quantos dias as trocas coincidem?',
        r: '45 = 3^{2} × 5 e 60 = 2^{2} × 3 × 5. O MMC é 2^{2} × 3^{2} × 5 = **180 dias**.',
      },
      {
        p: 'Um alarme toca às 7h e depois a cada 12 minutos. Outro toca às 7h04 e depois a cada 8. Júlio diz que tocam juntos às 7h24, por causa do MMC. Confira pelos horários.',
        linhas: 3,
        r: 'O primeiro toca às 7h, 7h12, 7h24…; o segundo, às 7h04, 7h12, 7h20, 7h28… Eles tocam juntos às **7h12**, e não às 7h24. O MMC, 24, dá o encontro seguinte: 7h36.',
      },
    ],
    jogo: ['basico', 'Dois ônibus saindo juntos'],
  },
  {
    titulo: 'Transformar relações em equações',
    assunto: 'Equações',
    ideia:
      '**Equação** é uma igualdade com um valor desconhecido, escrito como letra. Diga o que cada letra representa, use todas as condições do problema e volte a elas para conferir.',
    partes: [
      {
        t: 'Dois pedidos, uma diferença',
        antes: [
          'André separa dois pedidos de cimento que somam 46 sacos. O da obra tem 10 a mais que o da reforma. **Quantos sacos vão em cada pedido?**',
        ],
        fig: desenho(
          640,
          160,
          'Duas barras: a da reforma e a da obra, que é igual com um pedaço de 10 a mais. Ao lado, 46 menos 10, dividido por 2 e mais 10',
          txt(78, 34, 'obra', { t: 18, a: 'end' }),
          ret(88, 10, 180, 36, { c: 'azulClaro', b: 'noite', e: 2 }),
          ret(268, 10, 100, 36, { c: 'amarelo', b: 'noite', e: 2 }),
          txt(178, 34, 'y', { t: 20 }),
          txt(318, 34, '10', { t: 20 }),
          txt(78, 90, 'reforma', { t: 18, a: 'end' }),
          ret(88, 66, 180, 36, { c: 'azulClaro', b: 'noite', e: 2 }),
          txt(178, 90, 'y', { t: 20 }),
          chave(88, 368, 112, 'juntos: 46 sacos', { t: 18 }),
          linhas(520, 32, ['46 − 10 = 36', '36 ÷ 2 = 18', '18 + 10 = 28'], { t: 22 }),
          txt(520, 128, 'reforma 18, obra 28', { t: 19, c: 'azul' }),
        ),
        depois: [
          'Sem o pedaço da diferença, sobram **duas partes iguais**: 36, ou 18 para cada. Em geral, seja x o maior e y o menor, com x + y = S (soma) e x − y = D (diferença). Então 2y = S − D. Em sacos inteiros, S e D têm de ser os dois pares ou os dois ímpares, e D não passa de S.',
        ],
      },
      {
        t: 'Testar valores ou somar as equações',
        antes: [
          'No escritório, duas notas fiscais somam R$ 840, e uma é R$ 160 mais cara que a outra. **Qual é o valor de cada nota?**',
        ],
        fig: desenho(
          640,
          160,
          'Débora testa pares de soma 840 numa tabela até a diferença dar 160. André soma as duas equações e acha x igual a 500',
          rosto('debora', 30, 30, 26),
          txt(66, 36, 'testa pares de soma 840', { t: 17, a: 'start' }),
          tabela(
            20,
            64,
            [90, 90, 100],
            [
              ['maior', 'menor', 'diferença'],
              [420, 420, 0],
              [460, 380, 80],
              [500, 340, 160],
            ],
            { h: 24, t: 16, marca: (l) => (l === 3 ? 'verdeClaro' : null) },
          ),
          rosto('andre', 366, 30, 26),
          txt(402, 36, 'soma as equações', { t: 17, a: 'start' }),
          txt(560, 82, 'x + y = 840', { t: 21, a: 'end' }),
          txt(560, 108, 'x − y = 160', { t: 21, a: 'end' }),
          traco(
            [
              [430, 118],
              [570, 118],
            ],
            { e: 2.6 },
          ),
          txt(560, 142, '2x = 1 000', { t: 21, a: 'end', c: 'azul' }),
          txt(416, 100, '+', { t: 22 }),
        ),
        depois: [
          'Ao somar as duas equações, lado com lado, o + y e o − y se anulam: 2x = 1 000, x = 500 e y = **340**. A tabela mostra cada tentativa. A soma chega direto e **avisa quando os dados não fecham**: se a diferença passasse da soma, y daria negativo, e nota não tem valor negativo.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: as duas turmas do cursinho',
      quem: 'debora',
      diz: 'Deu 19,5: arredondo para 20 e fecho a lista das salas.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'Exatas x, humanas y: x + y = 35 e x − y = 4.',
          'Somando: 2x = 39.',
          'x = 19,5. Arredondo para 20, e y fica 15.',
          'Exatas com 20 alunos, humanas com 15.',
        ],
        3,
        { nova: 'Não há resposta inteira: conferir a contagem das turmas.' },
      ),
      p: [
        'Volte às duas condições: 20 + 15 = 35, mas 20 − 15 = 5, e não 4. Arredondar quebrou a segunda.',
        'Aluno é número inteiro, então 2x tem de ser par, e 39 é ímpar. A conta não errou: ela avisou que **um dos dados da lista está trocado**. Soma e diferença precisam ser as duas pares ou as duas ímpares.',
      ],
    },
    lembre: 'Confira **cada** condição do enunciado. Pessoas e objetos não se arredondam.',
    vez: [
      {
        p: 'Débora e André gravaram, juntos, 54 minutos de áudio. Débora gravou 12 minutos a mais. Quantos minutos gravou cada um?',
        r: '54 − 12 = 42, e 42 ÷ 2 = 21. **André gravou 21 minutos; Débora, 33**. Confere: 33 + 21 = 54 e 33 − 21 = 12.',
      },
      {
        p: 'Uma agenda e uma caneta custam, juntas, R$ 31. A agenda custa R$ 22 a mais. Quanto custa cada uma? Por que aqui a resposta pode ter centavos?',
        linhas: 2,
        r: '31 − 22 = 9, e 9 ÷ 2 = 4,50. **Caneta R$ 4,50 e agenda R$ 26,50**. Preço não precisa ser inteiro: existe meio real, mas não existe meio aluno.',
      },
      {
        p: 'Uma van levou 27 pessoas em duas viagens, com 6 a mais na primeira. O motorista anotou 17 e 10. Confira as duas condições e decida: os dados podem estar certos?',
        linhas: 3,
        r: '17 + 10 = 27, mas 17 − 10 = 7, e não 6. A soma é ímpar e a diferença é par: não existe resposta inteira. **Algum dado está errado**, o total ou a diferença.',
      },
    ],
    jogo: ['basico', 'Soma dezesseis, diferença seis'],
  },
]
