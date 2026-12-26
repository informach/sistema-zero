import type { AulaDoAluno } from '../modelo'
import {
  balanca,
  barra,
  type Cor,
  chave,
  desenho,
  errado,
  poli,
  relogio,
  ret,
  reta,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, armada, solucao } from '../pecas-avancadas'

/** A solução em linhas. Com `w` menor, sobra lugar à direita para a figura de `ao`. */
const passos = (
  alt: string,
  ls: string[],
  errada: number,
  nova: string,
  o: { w?: number; ao?: string[] } = {},
) =>
  desenho(
    640,
    alturaDaSolucao(ls.length + 1, 16) + 4,
    alt,
    solucao(o.w ? 4 : 10, 2, o.w ?? 620, ls, { t: 16, errada, nova }),
    ...(o.ao ?? []),
  )

// ── Aula 47 ──
/** Uma parte da prova: o nome dela à esquerda e o que se escreve à direita. */
const parteDaProva = (i: number, nome: string, s: string, c: Cor = 'papel') =>
  ret(10, 4 + i * 37, 190, 37, { c: c === 'papel' ? 'azulClaro' : c, b: 'cinza', e: 1.6 }) +
  txt(24, 28 + i * 37, nome, { t: 18, a: 'start' }) +
  ret(200, 4 + i * 37, 430, 37, { c, b: 'cinza', e: 1.6 }) +
  txt(218, 28 + i * 37, s, { t: 18, a: 'start', p: 700 })

// ── Aula 48 ──
/** Caixinha apoiada no prato da balança. */
const peso = (x: number, w: number, s: string, c: Cor) =>
  ret(x, -36, w, 36, { c, b: 'noite', e: 2, r: 4 }) + txt(x + w / 2, -11, s, { t: 18 })
const balde = (x: number, y: number, s: string, c: Cor) =>
  poli(
    [
      [x, y],
      [x + 80, y],
      [x + 73, y + 46],
      [x + 7, y + 46],
    ],
    { c, b: 'noite', e: 2 },
  ) +
  ret(x - 3, y - 7, 86, 9, { c: 'papel', b: 'noite', e: 2, r: 3 }) +
  txt(x + 40, y + 30, s, { t: 16 })

// ── Aula 49 ──
/** Pacote de 24 telhas, 4 por linha; só as `usadas` ficam pintadas. */
const pacoteDeTelhas = (x: number, y: number, usadas: number) =>
  Array.from({ length: 24 }, (_, i) =>
    ret(x + (i % 4) * 20, y + Math.floor(i / 4) * 15, 20, 15, {
      c: i < usadas ? 'coralClaro' : 'papel',
      b: i < usadas ? 'noite' : 'linha',
      e: 1.4,
    }),
  ).join('') + ret(x, y, 80, 90, { b: 'noite', e: 3 })

// ── Aula 50 ──
const g = (v: number) => 34 + v * 0.114
const mil = (v: number) =>
  v >= 1000 ? `${Math.floor(v / 1000)} ${`${v % 1000}`.padStart(3, '0')}` : `${v}`

// ── Aula 51 ──
const minutos = (v: number) => 20 + v * 2.8

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Escrever para que outra pessoa possa conferir',
    assunto: 'Argumentação',
    ideia:
      'Uma **prova** mostra o que nunca muda, diz por quê e compara isso com o alvo. Quem lê confere cada passo, sem precisar confiar em quem escreveu.',
    partes: [
      {
        t: 'Uma prova que outra pessoa confere',
        antes: [
          'Débora tem R$ 300 na conta corrente e R$ 500 na poupança, e só passa dinheiro de uma para a outra. **Dá para ficar com R$ 450 em cada?**',
        ],
        fig: desenho(
          640,
          194,
          'As cinco partes da prova: o que provar, o que não muda, por que não muda, o alvo e a resposta',
          parteDaProva(0, '1. O que provar', 'As contas nunca ficam com 450 cada.'),
          parteDaProva(1, '2. O que não muda', 'A soma: 300 + 500 = 800.'),
          parteDaProva(2, '3. Por quê', '(a + x) + (b − x) = a + b', 'amarelo'),
          parteDaProva(3, '4. O alvo', '450 + 450 = 900'),
          parteDaProva(4, '5. A resposta', '900 não é 800: não dá.'),
        ),
        depois: [
          'Chame de a a conta corrente e de b a poupança. Os x reais que entram numa saem da outra, e a soma continua 800. **Não dá**, com nenhuma transferência. A parte 3 é a que convence: sem o porquê, sobra uma opinião. Fazer três testes não diz nada sobre os outros.',
        ],
      },
      {
        t: 'Testar ou provar',
        antes: [
          'No estoque, as luvas entram e saem só em pares. No começo, havia 31 luvas. **Algum dia pode haver exatamente 40?**',
        ],
        fig: desenho(
          640,
          168,
          'Fila de números de 27 a 41. Do 31, os saltos de 2 em 2 caem sempre em ímpares, pintados de amarelo. O 40 é par e fica fora do alcance',
          ...Array.from({ length: 15 }, (_, i) => {
            const n = 27 + i
            const x = 12 + i * 41
            return (
              ret(x, 70, 41, 44, {
                c: n === 40 ? 'coralClaro' : n % 2 ? 'amarelo' : 'papel',
                b: 'noite',
                e: n === 31 ? 4 : 1.8,
              }) + txt(x + 20.5, 99, n, { t: 19 })
            )
          }),
          ...[31, 33, 35, 37, 39].map((n) => {
            const x = 32.5 + (n - 27) * 41
            return (
              seta(x + 4, 64, x + 78, 64, { curva: 16, e: 2.6 }) +
              txt(x + 41, 36, '+ 2', { t: 17, c: 'azul' })
            )
          }),
          ...[31, 29].map((n) => {
            const x = 32.5 + (n - 27) * 41
            return (
              seta(x - 4, 64, x - 78, 64, { curva: 16, e: 2.6, b: 'cinza' }) +
              txt(x - 41, 36, '− 2', { t: 17, c: 'cinza' })
            )
          }),
          errado(12 + 13.5 * 41, 128, 11),
          txt(196.5, 142, 'começo', { t: 17 }),
          txt(545, 158, 'par: fora do alcance', { t: 17, c: 'coral' }),
        ),
        depois: [
          'André fez dez movimentos na planilha, e nenhum deu 40. Isso não fala do próximo. Débora prova: 31 é **ímpar**, e somar ou tirar 2 mantém ímpar. Como 40 é **par**, nunca dá. A prova depende da condição “só em pares”: uma luva avulsa já mudaria tudo.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: três testes não provam nunca',
      quem: 'andre',
      diz: 'Testei três jeitos e nenhum deu. Vou recusar o pedido.',
      fig: passos(
        'A solução de André em quatro linhas, com a quarta marcada como errada, e a linha certa embaixo',
        [
          'Caixas fechadas de 8 e de 14 parafusos. O pedido é de 44.',
          'Testes: 3 × 14 = 42; 3 × 8 + 14 = 38; 2 × 14 + 8 = 36.',
          'Nenhum teste deu 44.',
          'Logo, nunca dá.',
        ],
        4,
        'Dá: 2 × 8 + 2 × 14 = 16 + 28 = 44.',
      ),
      p: [
        'Testes que falham não provam **nunca**: falta algo que não muda. Aqui, 8 e 14 são pares, e toda soma deles é par. Mas 44 também é par, e isso não barra o pedido.',
        'O que se prova é outra coisa: **pedido ímpar nunca sai**, com qualquer número de caixas. Um pedido de 51 pode ser recusado sem nenhum teste.',
      ],
    },
    lembre: 'Para dizer “nunca”, mostre o que **não muda** e por que o alvo fica de fora.',
    vez: [
      {
        p: 'Duas gavetas têm 18 e 27 canetas, e cada passo leva uma caneta de uma para a outra. Qual destes finais é possível: 20 e 25, ou 22 e 24?',
        r: 'A soma é sempre 18 + 27 = 45. Só **20 e 25** soma 45, e bastam 2 passos. O outro final soma 46.',
      },
      {
        p: 'Num depósito há 26 cadeiras, e elas entram e saem só de 4 em 4. Algum dia pode haver 41? Justifique.',
        linhas: 2,
        r: '**Não.** 26 é par, e somar ou tirar 4 mantém par. 41 é ímpar.',
      },
      {
        p: 'Júlio vende envelopes em pacotes fechados de 6 e de 10. Testou quatro combinações, nenhuma deu 45, e ele recusou o pedido. A resposta está certa? E a justificativa?',
        linhas: 3,
        r: 'A **resposta está certa**, mas a justificativa não: quatro testes não falam dos outros. O que prova é que 6 e 10 são pares, toda soma deles é par, e 45 é ímpar.',
      },
    ],
    jogo: ['intermediario', 'De cinco até doze peças'],
  },
  {
    titulo: 'Códigos e números escondidos',
    assunto: 'Equações',
    ideia:
      'Uma letra marca o lugar do número que falta. Fazer o **mesmo nos dois lados** mantém a igualdade. O valor achado precisa valer em todas as condições do problema.',
    partes: [
      {
        t: 'A matrícula e as duas mensalidades',
        antes: [
          'No curso de inglês, Débora pagou R$ 380 pela matrícula, de R$ 40, e por duas mensalidades iguais. **Quanto é cada mensalidade?**',
        ],
        fig: desenho(
          640,
          184,
          'Duas balanças em equilíbrio. Na primeira, duas caixas m e uma de 40 pesam 380. Na segunda, sem os 40 dos dois lados, duas caixas m pesam 340',
          balanca(
            160,
            88,
            peso(-57, 38, 'm', 'amarelo') +
              peso(-19, 38, 'm', 'amarelo') +
              peso(19, 38, '40', 'coralClaro'),
            peso(-38, 76, '380', 'azulClaro'),
            0,
            92,
            54,
          ),
          balanca(
            480,
            88,
            peso(-38, 38, 'm', 'amarelo') + peso(0, 38, 'm', 'amarelo'),
            peso(-38, 76, '340', 'azulClaro'),
            0,
            92,
            54,
          ),
          txt(320, 26, 'tire 40 dos dois lados', { t: 17, c: 'coral' }),
          seta(301, 58, 338, 58, { b: 'coral' }),
          txt(160, 172, '2m + 40 = 380', { t: 20 }),
          txt(480, 172, '2m = 340, então m = 170', { t: 20 }),
        ),
        depois: [
          'Numa balança reta, tirar o mesmo peso dos dois pratos mantém o equilíbrio. Sem os 40, sobra 2m = 340, e cada mensalidade é **R$ 170**. Confere: 170 + 170 + 40 = 380. Dividir por 2 só vale porque elas são **iguais**. Se fossem diferentes, a metade não daria nenhuma delas.',
        ],
      },
      {
        t: 'Dois preços em duas pistas',
        antes: [
          'Na loja, dois galões de massa corrida saem por R$ 90. Um galão de massa com uma lata de selador sai por R$ 71. **Quanto custa cada um?**',
        ],
        fig: desenho(
          640,
          168,
          'Pista 1: massa mais massa, 90 reais. Pista 2: massa mais selador, 71 reais. Na tabela de tentativas, o selador a 30 dá dois galões por 82, e a 26, por 90',
          balde(14, 18, 'massa', 'amarelo'),
          txt(110, 48, '+', { t: 20 }),
          balde(126, 18, 'massa', 'amarelo'),
          txt(218, 48, '= R$ 90', { t: 19, a: 'start' }),
          balde(14, 102, 'massa', 'amarelo'),
          txt(110, 132, '+', { t: 20 }),
          balde(126, 102, 'selador', 'azulClaro'),
          txt(218, 132, '= R$ 71', { t: 19, a: 'start' }),
          traco(
            [
              [318, 6],
              [318, 160],
            ],
            { e: 1.4, b: 'linha' },
          ),
          txt(484, 24, 'as tentativas de André', { t: 18, c: 'cinza' }),
          tabela(
            338,
            40,
            [90, 82, 120],
            [
              ['selador', 'massa', '2 galões'],
              ['30', '41', '82, e não 90'],
              ['26', '45', '90'],
            ],
            { h: 36, t: 17, marca: (l) => (l === 2 ? 'verdeClaro' : null) },
          ),
        ),
        depois: [
          'Débora começa pela pista que tem um produto só: 2m = 90, e m = **45**. O mesmo valor entra na outra: 45 + s = 71, e s = **26**. André tenta preços que somem 71 até dois galões darem 90. Também chega, mas demora quando os preços são quebrados.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: só uma parte foi dividida',
      quem: 'debora',
      diz: 'Cada diária do pintor saiu por R$ 185.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a segunda marcada como errada, e a linha certa embaixo',
        [
          'Duas diárias iguais e R$ 30 de material: 2d + 30 = 430.',
          'Divido por 2: d + 30 = 215.',
          'Tiro 30 dos dois lados: d = 185.',
          'Cada diária é R$ 185.',
        ],
        2,
        'Divido tudo por 2: d + 15 = 215, e d = 200.',
      ),
      p: [
        'Dividir um lado por 2 é dividir **cada parte** dele. O 30 ficou inteiro. A conferência mostra o erro: 185 + 185 + 30 = 400, e a nota é de 430.',
        'O caminho mais curto tira o material antes: 2d = 400, e cada diária é **R$ 200**. Confere: 200 + 200 + 30 = 430.',
      ],
    },
    lembre: 'Faça o mesmo nos **dois lados**, em cada parte. Depois, confira no começo.',
    vez: [
      {
        p: 'Três passagens iguais e um lanche de R$ 14 custaram R$ 71. Quanto custa cada passagem?',
        r: '3p + 14 = 71. Sem o lanche, 3p = 57, e cada passagem custa **R$ 19**. Confere: 57 + 14 = 71.',
      },
      {
        p: 'Dois cadernos iguais custam R$ 36. Um caderno desses e uma caneta custam R$ 23,50. Quanto custa a caneta?',
        linhas: 2,
        r: 'Cada caderno custa 36 ÷ 2 = 18. A caneta custa 23,50 − 18 = **R$ 5,50**.',
      },
      {
        p: 'Quatro almoços iguais e R$ 20 de entrega custaram R$ 100. Júlio dividiu por 4, escreveu x + 20 = 25 e achou R$ 5 por almoço. Confira e corrija.',
        linhas: 3,
        r: 'Com R$ 5, seriam 4 × 5 + 20 = 40, e não 100. Ele não dividiu o 20. O certo: 4x = 80, e x = **R$ 20**. Confere: 80 + 20 = 100.',
      },
    ],
    jogo: ['basico', 'Três x mais cinco'],
  },
  {
    titulo: 'Escolher e conferir as quatro operações',
    assunto: 'Operações',
    ideia:
      'Dividir é perguntar quantos grupos cabem e quanto sobra: total = tamanho × grupos + **resto**. Quem decide a resposta é o que essa sobra significa.',
    partes: [
      {
        t: 'As telhas em pacotes fechados',
        antes: [
          'Um cliente precisa de 134 telhas, e André só vende pacotes fechados de 24. **Quantos pacotes ele separa?**',
        ],
        fig: desenho(
          640,
          174,
          'Seis pacotes de 24 telhas. Cinco estão inteiros pintados, e no sexto só 14 telhas são usadas',
          ...Array.from({ length: 6 }, (_, i) =>
            pacoteDeTelhas(14 + i * 100 + (i === 5 ? 28 : 0), 6, i === 5 ? 14 : 24),
          ),
          chave(14, 494, 104, '5 pacotes cheios: 24 × 5 = 120', { t: 18 }),
          txt(582, 120, 'faltam 14', { t: 18, c: 'coral' }),
          txt(582, 141, '10 a mais', { t: 17, c: 'cinza' }),
          txt(254, 168, '134 = 24 × 5 + 14', { t: 21 }),
        ),
        depois: [
          'Cabem 5 pacotes cheios, e ainda faltam 14 telhas. Elas também precisam vir num pacote: são **6 pacotes**, com 10 telhas a mais. O resto é sempre menor que o tamanho do pacote. Se sobrassem 24 ou mais, caberia outro pacote cheio.',
        ],
      },
      {
        t: 'A calculadora e o resto',
        antes: [
          'Débora tem R$ 320 para comprar cadeiras de R$ 45. Na calculadora, 320 ÷ 45 dá 7,111… **Quantas cadeiras ela compra, e quanto sobra?**',
        ],
        fig: desenho(
          640,
          184,
          'Barra de 320 reais com sete pedaços de 45 e uma sobra de 5. Embaixo, o visor da calculadora com 7,111…: o 7 são cadeiras inteiras, e o resto da vírgula é parte de uma cadeira',
          barra(
            20,
            10,
            42,
            [
              ...Array.from({ length: 7 }, (): [number, string, Cor] => [84, '45', 'azulClaro']),
              [10, '', 'amarelo'],
            ],
            { t: 19 },
          ),
          chave(20, 608, 58, '7 × 45 = 315', { t: 18 }),
          txt(632, 86, 'troco: 5', { t: 18, a: 'end', c: 'coral' }),
          ret(20, 116, 150, 52, { c: 'noite', r: 8 }),
          ret(28, 124, 134, 36, { c: 'verdeClaro', r: 4 }),
          txt(152, 150, '7,111…', { t: 24, a: 'end' }),
          txt(196, 136, '7: cadeiras inteiras', { t: 18, a: 'start' }),
          txt(196, 164, '0,111…: parte de uma cadeira, e não reais', { t: 18, a: 'start' }),
        ),
        depois: [
          'Ela compra **7** e fica com 320 − 315 = **R$ 5**, que não pagam outra cadeira: 8 custariam R$ 360. Para conferir, multiplique e junte o resto: 45 × 7 + 5 = 320. Nas telhas, a sobra pedia mais um pacote. Aqui, ela é troco.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: cinco pessoas na calçada',
      quem: 'andre',
      diz: 'Deu 7,3. O inteiro mais perto é 7: chamo 7 vans.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'São 110 pessoas, em vans de 15 lugares.',
          '110 ÷ 15 = 7,333…',
          'Arredondo para o mais perto: 7 vans.',
          'Todos chegam ao simulado.',
        ],
        3,
        'Sobram 5 pessoas, e elas também viajam: 8 vans.',
      ),
      p: [
        'Sete vans levam 7 × 15 = 105 pessoas, e 110 − 105 = **5** ficam na calçada. O 0,333… parece pouco, mas é um terço de uma van.',
        'São **8 vans**: 8 × 15 = 120 lugares, 10 deles vazios. Se todos precisam ir, qualquer sobra pede mais uma. Arredondar para o mais perto não olha para quem ficou de fora.',
      ],
    },
    lembre: 'Ache o resto e pergunte: a sobra pede **mais um** ou fica **de fora**?',
    vez: [
      {
        p: 'Uma gráfica põe 200 folhetos em caixas de 36. Quantas caixas ficam cheias, e quantos folhetos sobram?',
        r: '200 = 36 × 5 + 20: **5 caixas cheias**, e sobram **20 folhetos**.',
      },
      {
        p: 'Com R$ 250, quantas camisetas de R$ 38 uma equipe compra? Qual é o troco?',
        linhas: 2,
        r: '250 = 38 × 6 + 22: **6 camisetas**, com **R$ 22** de troco. Sete custariam R$ 266.',
      },
      {
        p: 'Um jantar tem 95 convidados, e cada mesa recebe 8. Júlio fez 95 ÷ 8 = 11,875 e ficou só com a parte inteira: 11 mesas. Confira e corrija.',
        linhas: 3,
        r: 'Em 11 mesas cabem 88 pessoas, e 7 ficam sem lugar. Todos precisam sentar: são **12 mesas**, com 96 lugares.',
      },
    ],
    jogo: ['basico', 'Pedaços inteiros de um rolo'],
  },
  {
    titulo: 'Comprimento, massa e capacidade: a unidade importa',
    assunto: 'Medidas',
    ideia:
      'Antes de somar ou subtrair duas medidas, passe as duas para a **mesma unidade**. Isso só vale para medidas do mesmo tipo: massa com massa, capacidade com capacidade.',
    partes: [
      {
        t: 'A caixa térmica da bicicleta',
        antes: [
          'A caixa térmica da bicicleta de André aguenta 5 kg, e os pedidos já somam 3 750 g. **Quanto ainda cabe?**',
        ],
        fig: desenho(
          640,
          166,
          'Barra de 0 a 5 quilos, com a mesma escala em gramas embaixo. Até 3 750 gramas está ocupada; sobram 1 250 gramas',
          barra(g(0), 38, 46, [
            [3750 * 0.114, '3 750 g', 'azulClaro'],
            [1250 * 0.114, '1 250 g', 'amarelo'],
          ]),
          ...[0, 1, 2, 3, 4, 5].map(
            (k) =>
              traco(
                [
                  [g(k * 1000), 30],
                  [g(k * 1000), 38],
                ],
                { e: 2.4 },
              ) +
              txt(g(k * 1000), 22, `${k} kg`, { t: 17 }) +
              traco(
                [
                  [g(k * 1000), 84],
                  [g(k * 1000), 92],
                ],
                { e: 2.4 },
              ) +
              txt(g(k * 1000), 110, mil(k * 1000), { t: 17, c: 'cinza' }),
          ),
          txt(320, 134, 'a mesma escala, em gramas', { t: 17, c: 'cinza', p: 700 }),
          txt(320, 162, '5 000 − 3 750 = 1 250', { t: 21 }),
        ),
        depois: [
          '**Quilo** quer dizer mil: 1 kg são 1 000 g, como 1 km são 1 000 m. Então 5 kg são 5 000 g, e ainda cabem **1 250 g**. A conta 5 − 3 750 misturaria as unidades. Já litro e grama medem coisas diferentes: um não vira o outro sem saber o que vai dentro.',
        ],
      },
      {
        t: 'O galão do escritório',
        antes: [
          'O galão de água leva 20 L e ainda tem 13 L e 400 mL. Um litro (L) são 1 000 mililitros (mL). **Quanto falta para encher?**',
        ],
        fig: desenho(
          640,
          176,
          'Galão com água até 13 400 mililitros. Na reta, de 13 400 a 14 000 faltam 600, e daí a 20 000, mais 6 000. Ao lado, a conta 20 000 menos 13 400 igual a 6 600',
          ret(42, 4, 32, 16, { c: 'azul', b: 'noite', e: 2, r: 3 }),
          ret(12, 20, 92, 148, { c: 'papel', b: 'noite', e: 2.6, r: 14 }),
          ret(14, 20 + 148 * 0.33, 88, 148 * 0.67 - 2, { c: 'azulClaro', r: 12 }),
          txt(58, 50, 'falta', { t: 17, c: 'coral' }),
          txt(58, 126, '13 400', { t: 18 }),
          reta(
            152,
            110,
            258,
            [
              [0, '13 400'],
              [0.28, '14 000'],
              [1, '20 000'],
            ],
            [
              { de: 0, ate: 0.28, rotulo: '600' },
              { de: 0.28, ate: 1, rotulo: '6 000' },
            ],
          ),
          txt(281, 166, '600 + 6 000 = 6 600', { t: 18 }),
          traco(
            [
              [458, 10],
              [458, 166],
            ],
            { e: 1.4, b: 'linha' },
          ),
          armada(612, 62, '−', ['20 000', '13 400', '6 600'], { t: 27 }),
        ),
        depois: [
          'André conta para cima, como quem dá troco: 600 até 14 000 e mais 6 000 até 20 000. Débora subtrai em mililitros. Os dois acham **6 600 mL**, ou 6 L e 600 mL. Contar para cima ajuda quando há números redondos no caminho. Com 13 L e 487 mL, subtrair é mais direto.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: metro menos centímetro',
      quem: 'andre',
      diz: 'Faltam 177,5. Já vou encomendar o resto da tela.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo. Ao lado, uma faixa de 250 centímetros: 180 do rolo e 70 que faltam',
        [
          'A obra pede 2,5 m de altura de tela.',
          'O rolo que sobrou tem 180 cm.',
          '180 − 2,5 = 177,5.',
          'Faltam 177,5 cm.',
        ],
        3,
        '2,5 m = 250 cm, e 250 − 180 = 70 cm.',
        {
          w: 404,
          ao: [
            ret(466, 14 + 39, 44, 100, { c: 'azulClaro', b: 'noite', e: 2 }),
            ret(466, 14, 44, 39, { c: 'coralClaro', b: 'coral', e: 2.4 }),
            txt(520, 39, 'faltam 70 cm', { t: 17, a: 'start', c: 'coral' }),
            txt(520, 109, 'rolo: 180 cm', { t: 17, a: 'start' }),
          ],
        },
      ),
      p: [
        'O 180 conta centímetros, e o 2,5 conta metros: a linha 3 mistura as duas unidades. O resultado já era estranho, pois 180 + 177,5 passa de 3 m, e a obra pede 2,5 m.',
        'Um metro tem 100 cm. Com tudo em centímetros, faltam **70 cm**. Em metros dá o mesmo: 2,5 − 1,8 = 0,7 m.',
      ],
    },
    lembre: 'Primeiro a **mesma unidade**, depois a conta. Na resposta, escreva a unidade.',
    vez: [
      {
        p: 'A mala de Helena pode ter 10 kg e já está com 7 kg e 350 g. Quantos gramas ainda cabem?',
        r: '10 000 − 7 350 = **2 650 g**.',
      },
      {
        p: 'Uma equipe vai instalar 3 km de cabo e já instalou 2 180 m. Quantos metros faltam?',
        linhas: 2,
        r: '3 km são 3 000 m, e 3 000 − 2 180 = **820 m**.',
      },
      {
        p: 'Uma receita pede 1,5 L de leite. Há uma caixa com 900 mL e uma jarra com 550 mL. Débora diz que falta leite, e André, que sobra. Quem tem razão? Falta ou sobra quanto?',
        linhas: 3,
        r: '1,5 L são 1 500 mL, e há 900 + 550 = 1 450 mL. **Débora** tem razão: faltam **50 mL**.',
      },
    ],
    jogo: ['basico', 'Prateleira quase no limite'],
  },
  {
    titulo: 'Semanas, meses e intervalos de tempo',
    assunto: 'Tempo',
    ideia:
      'Uma hora tem **60 minutos**, e não 100. Para somar tempo, pare na hora cheia: complete até ela, veja quanto sobrou e troque cada 60 minutos por 1 hora.',
    partes: [
      {
        t: 'As entregas de sábado',
        antes: [
          'No sábado, André começa as entregas às 10h40 e pedala por 95 minutos. **A que horas ele termina?**',
        ],
        fig: desenho(
          640,
          190,
          'Linha do tempo de 10h40 a 12h15, com saltos de 20, 60 e 15 minutos. Embaixo, dois relógios: 10h40 e 12h15',
          reta(
            40,
            62,
            560,
            [
              [0, '10h40'],
              [20 / 95, '11h'],
              [80 / 95, '12h'],
              [1, '12h15'],
            ],
            [
              { de: 0, ate: 20 / 95, rotulo: '20 min' },
              { de: 20 / 95, ate: 80 / 95, rotulo: '60 min' },
              { de: 80 / 95, ate: 1, rotulo: '15 min' },
            ],
            20,
          ),
          relogio(66, 146, 46, 10, 40),
          relogio(574, 146, 46, 12, 15),
          txt(320, 136, '95 − 20 = 75', { t: 20 }),
          txt(320, 164, '75 min = 1 h 15 min', { t: 20 }),
        ),
        depois: [
          'Das 10h40 às 11h vão 20 minutos. Sobram 75, que são 1 h 15 min: ele termina às **12h15**. Somar direto daria 40 + 95 = 135, e “10h135” não existe: no relógio, os minutos vão de 0 a 59. Parar na hora cheia já faz a troca de 60 minutos por 1 hora.',
        ],
      },
      {
        t: 'Quanto da prova passa das nove',
        antes: [
          'A prova do concurso de Débora começa às 8h50 e dura 210 minutos. **Quantos minutos dela passam das 9h?**',
        ],
        fig: desenho(
          640,
          178,
          'Barra de 210 minutos: 10 antes das 9h e 200 depois, até 12h20. Embaixo, se começasse às 8h44, seriam 16 antes e 194 depois',
          barra(minutos(0), 30, 40, [
            [minutos(10) - minutos(0), '10', 'coralClaro'],
            [minutos(70) - minutos(10), '60', 'azulClaro'],
            [minutos(130) - minutos(70), '60', 'azulClaro'],
            [minutos(190) - minutos(130), '60', 'azulClaro'],
            [minutos(210) - minutos(190), '20', 'azulClaro'],
          ]),
          ...(
            [
              [10, '9h'],
              [70, '10h'],
              [130, '11h'],
              [190, '12h'],
              [210, '12h20'],
            ] as [number, string][]
          ).map(([v, s]) => txt(minutos(v), 22, s, { t: 17 })),
          txt(4, 90, '8h50', { t: 17, a: 'start', c: 'coral' }),
          chave(minutos(15), minutos(210), 76, '210 − 10 = 200 min', { t: 18 }),
          barra(minutos(0), 128, 40, [
            [minutos(16) - minutos(0), '16', 'coralClaro'],
            [minutos(210) - minutos(16), 'começando às 8h44: 210 − 16 = 194 min', 'papel'],
          ]),
        ),
        depois: [
          'Débora vai de hora em hora até 12h20 e soma 60 + 60 + 60 + 20. André faz uma conta só: a duração menos o pedaço antes das 9h, **200 minutos**. Nos prazos em dias, o **fim do mês** faz o papel da hora cheia, e cada mês tem o seu número de dias.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a hora de cem minutos',
      quem: 'debora',
      diz: 'A roupa fica pronta às 20h25. Desço nessa hora.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo. Ao lado, o relógio às 21h05',
        [
          'Começo às 19h40, num ciclo de 85 min.',
          '40 + 85 = 125 minutos.',
          '125 minutos são 1 h 25 min.',
          '19 h + 1 h 25 min: 20h25.',
        ],
        3,
        '125 = 60 + 60 + 5: são 2 h 5 min.',
        { w: 404, ao: [relogio(530, 66, 58, 21, 5), txt(530, 152, '21h05', { t: 20 })] },
      ),
      p: [
        'A linha 3 fez a hora com 100 minutos. De 125 saem duas horas de **60**, e sobram 5: 19\u00a0h + 2\u00a0h\u00a05\u00a0min dá **21h05**.',
        'Pela hora cheia dá o mesmo: 20 minutos até as 20h, e sobram 65, que são 1 h 5 min. Às 20h25, a máquina ainda teria 40 minutos de ciclo.',
      ],
    },
    lembre:
      'Troque de **60 em 60** minutos. Nas horas, pare na hora cheia; nos dias, no fim do mês.',
    vez: [
      {
        p: 'Uma reunião começa às 14h35 e dura 80 minutos. A que horas termina?',
        r: 'São 25 minutos até as 15h, e sobram 55: termina às **15h55**.',
      },
      {
        p: 'Um boleto de 18 de abril vence 30 dias depois. Abril tem 30 dias. Em que dia ele vence?',
        r: 'São 12 dias até 30 de abril, e sobram 18: vence em **18 de maio**.',
      },
      {
        p: 'O ônibus de Júlio sai às 16h50 e leva 140 minutos. Ele somou 50 + 140 = 190 e escreveu que chega às 17h90. Confira e diga a hora certa.',
        linhas: 3,
        r: 'O relógio não tem 90 minutos. 190 minutos são 3 h 10 min, e 16 h + 3 h 10 min dá **19h10**. Pela hora cheia: 10 minutos até as 17h, e sobram 130, que são 2 h 10 min.',
      },
    ],
    jogo: ['intermediario', 'Evento que passa das dez'],
  },
]
