import type { AulaDeAdulto } from '../modelo'
import {
  barra,
  boneco,
  certo,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  linhas,
  relogio,
  repetir,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'

const N = { b: 'noite', e: 2 } as const
const pilha = (px: number, y: number) =>
  repetir(
    9,
    1,
    0,
    -9,
    (a, b, i) => ret(a + (i % 2) * 5, b, 120, 9, { c: 'papel', b: 'noite', e: 1.6, r: 2 }),
    px,
    y,
  )
/** Cartão com título e linhas embaixo. */
const ficha = (
  px: number,
  py: number,
  w: number,
  h: number,
  titulo: string,
  ls: string[],
  fundo: string,
  forte = 'noite',
  t = 16,
) =>
  ret(px, py, w, h, { c: fundo, r: 12 }) +
  txt(px + w / 2, py + 26, titulo, { t: t + 3, c: forte }) +
  linhas(px + w / 2, py + 50, ls, { t, p: 600, c: 'texto' })
const degrau = (px: number, py: number, w: number, h: number, n: number, ls: string[], c: string) =>
  ret(px, py, w, h, { c, ...N }) +
  circ(px + 24, py + 26, 14, { c: 'verde' }) +
  txt(px + 24, py + 32, n, { t: 17, c: 'papel' }) +
  linhas(px + w / 2 + 14, py + 26, ls, { t: 16 })

export const aulas: AulaDeAdulto[] = [
  {
    titulo: 'Preparar sem transformar a casa em uma prova',
    ideia:
      'Preparar para uma olimpíada não é aplicar provas em casa. É ver como a criança pensa diante de um problema novo e escolher por onde começar.',
    partes: [
      {
        t: 'Uma pilha de problemas no sábado',
        antes: [
          'Júlio imprimiu 50 problemas de provas antigas, pôs tudo na mesa e marcou uma hora no relógio. No terceiro problema, Debinha começou a chorar. Dedé fez dez, viu seis erros no gabarito e foi para o quarto.',
          'Helena guardou 49 problemas e ficou com um só.',
        ],
        fig: desenho(
          640,
          170,
          'De um lado, uma pilha de 50 problemas e um relógio; do outro, uma folha só com as etiquetas Ler, Entender e Calcular',
          pilha(40, 128),
          relogio(208, 100, 38, 9, 0),
          txt(125, 162, '50 problemas em uma hora', { t: 16, c: 'coral' }),
          seta(268, 90, 322, 90, { e: 4 }),
          ret(352, 26, 84, 108, { c: 'papel', b: 'noite', e: 2, r: 5 }),
          ...[46, 62, 78, 94].map((y) =>
            traco(
              [
                [366, y],
                [422, y],
              ],
              { b: 'linha', e: 4 },
            ),
          ),
          txt(394, 162, '1 problema', { t: 16, c: 'azul' }),
          etiqueta(545, 42, 'Ler', { w: 150, t: 18 }),
          etiqueta(545, 84, 'Entender', { w: 150, t: 18, fundo: 'verdeClaro' }),
          etiqueta(545, 126, 'Calcular', { w: 150, t: 18, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Antes de concluir que a criança não sabe, separe três coisas: ler o enunciado, entender a situação e fazer a conta. Quando um problema trava, quase sempre é uma delas, e não as três.',
        ],
      },
      {
        t: 'A fila da merenda',
        antes: ['No domingo, Helena sentou com Debinha, de 8 anos, e um problema só:'],
        problema:
          'Na fila da merenda, Ana ocupa a quarta posição contando da frente e a sexta posição contando de trás. Quantas crianças estão na fila?',
        fig: desenho(
          640,
          170,
          'Fila com nove bonecos numerados; Ana é a quarta da frente e a sexta de trás',
          Array.from(
            { length: 9 },
            (_, i) =>
              boneco(62 + i * 64, 50, 62, i === 3 ? 'amarelo' : 'azulClaro') +
              txt(62 + i * 64, 134, i + 1, { t: 18 }),
          ).join(''),
          txt(62 + 3 * 64, 46, 'Ana', { t: 17 }),
          txt(150, 22, '4ª contando da frente', { t: 15, c: 'azul' }),
          seta(40, 30, 236, 30, { e: 2.5 }),
          txt(420, 22, '6ª contando de trás', { t: 15, c: 'roxo' }),
          seta(596, 30, 272, 30, { e: 2.5, b: 'roxo' }),
          txt(320, 162, '3 na frente + Ana + 5 atrás = 9 crianças', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Debinha parou na palavra **posição** e empurrou a folha. Helena leu junto, devagar, sem apertar a voz em nenhum número. Aí Debinha desenhou a fila e contou nove crianças. O problema não era de matemática: era uma palavra.',
        ],
      },
    ],
    guarde: [
      [
        'Ler junto pode',
        'Ler em voz alta é apoio de leitura. Não mexe na matemática, desde que a voz não aponte as pistas.',
      ],
      [
        'Anote o que ela fez',
        '“Desenhou a fila”, “contou um por um”, “parou numa palavra”. Rótulo não ajuda na próxima vez.',
      ],
      ['Um por vez', 'Um problema, sem nota e sem relógio, mostra mais do que uma lista inteira.'],
    ],
    casos: [
      {
        caso: 'Pedro, de 12 anos, acerta porcentagem quando alguém lê em voz alta, mas erra quando lê sozinho as questões longas.',
        pergunta: 'O que investigar primeiro?',
        r: 'A leitura do enunciado longo. Como ele resolve quando ouve, a porcentagem está lá. É a leitura que pede apoio e treino à parte.',
      },
      {
        caso: 'Depois de um problema de troca de figurinhas, ficou anotado só: “Ela é fraca em matemática”.',
        pergunta: 'Que registro ajuda mais?',
        r: '“Entendeu a troca e desenhou; errou ao somar 28 e 15.” Assim dá para ver o que ela já faz e onde está a dificuldade.',
      },
    ],
    semana: {
      t: 'Nesta semana: um problema, três linhas',
      passos: [
        'Escolha um problema da idade da criança: da lição de casa ou das provas antigas da OBMEP, que ficam no site oficial com as soluções.',
        'Leia junto, sem apertar a voz nas pistas. Deixe a criança desenhar.',
        'Escreva uma frase em cada linha do quadro. Se faltar tempo, um problema só já basta.',
      ],
      quadro: {
        cab: ['', 'O que aconteceu'],
        linhas: [
          ['Na leitura', ''],
          ['No entendimento', ''],
          ['Na conta', ''],
        ],
        larguras: '38mm 1fr',
      },
    },
    sinal:
      'As três linhas contam o que a criança fez, sem rótulo e sem nota, e mostram qual delas travou primeiro.',
  },
  {
    titulo: 'Perguntas que ajudam sem entregar a resposta',
    ideia: 'A ajuda que funciona devolve a decisão para quem está resolvendo.',
    partes: [
      {
        t: '“Pai, fala logo a conta”',
        antes: [
          'Dedé travou num problema da lista, e Júlio sentou para ajudar. Leu, mostrou qual era a conta, e Dedé copiou e acertou. No problema seguinte, parecido, ele parou no mesmo lugar: quem tinha decidido o caminho era Júlio.',
          'Pense numa escada. Suba um degrau por vez e deixe um silêncio entre eles.',
        ],
        fig: desenho(
          640,
          190,
          'Escada de três degraus: o que o problema pede, como desenhar ou testar um caso menor, e uma pista com outro exemplo',
          degrau(10, 116, 200, 74, 1, ['O que o', 'problema pede?'], 'verdeClaro'),
          degrau(
            210,
            72,
            200,
            118,
            2,
            ['Como desenhar', 'ou testar um', 'caso menor?'],
            'amareloClaro',
          ),
          degrau(
            410,
            28,
            220,
            162,
            3,
            ['Uma pista sobre', 'a relação, com', 'outro exemplo'],
            'coralClaro',
          ),
          txt(118, 60, 'silêncio', { t: 16, c: 'azul' }),
          seta(150, 104, 226, 64, { e: 3.4, curva: 6 }),
          txt(330, 16, 'silêncio', { t: 16, c: 'azul' }),
          seta(356, 60, 428, 20, { e: 3.4, curva: 6 }),
        ),
        depois: [
          'Pensar leva tempo. Cada silêncio preenchido com uma pista tira uma tentativa da criança.',
        ],
      },
      {
        t: 'O caderno e a caneta',
        antes: [],
        problema:
          'Um caderno e uma caneta custam, juntos, R$ 14. O caderno custa R$ 8 a mais que a caneta. Quanto custa a caneta?',
        fig: desenho(
          640,
          150,
          'Barra da caneta com 3 e barra do caderno com 3 mais 8, somando 14; sem o pedaço de 8 sobram 6 para duas barras iguais',
          txt(96, 34, 'caneta', { a: 'end', t: 18 }),
          barra(110, 10, 38, [[90, 'R$ 3', 'azulClaro']], { t: 17 }),
          txt(96, 84, 'caderno', { a: 'end', t: 18 }),
          barra(
            110,
            60,
            38,
            [
              [90, 'R$ 3', 'azulClaro'],
              [240, 'R$ 8 a mais', 'amareloClaro'],
            ],
            { t: 17 },
          ),
          linhas(466, 36, ['14 − 8 = 6', '6 ÷ 2 = 3'], { a: 'start', t: 21, c: 'azul' }),
          txt(320, 138, '3 + 11 = 14, e 11 é 8 a mais que 3', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Dedé respondeu 6, porque 14 − 8 = 6. Helena não disse que estava errado. Perguntou: “Se a caneta custar 6, quanto custa o caderno?” Ele somou 14, juntou os dois, viu 20 e percebeu sozinho.',
          'Aí veio o segundo degrau: “Como você desenharia o preço dos dois?” O desenho mostrou que a caneta custa **R$ 3**.',
        ],
      },
    ],
    guarde: [
      [
        'Um degrau por vez',
        'Primeiro o que o problema pede. Depois, desenho ou caso menor. A pista fica para o fim.',
      ],
      ['Conte até dez', 'Fez a pergunta? Espere em silêncio antes de falar de novo.'],
      ['Pergunta que entrega', '“Não é para dividir?” parece pergunta, mas é a resposta.'],
    ],
    casos: [
      {
        caso: 'Num problema de repartir 18 figurinhas entre 3 amigos, a sua filha lê e fica parada.',
        pergunta: 'Qual pergunta abre uma tentativa?',
        r: '“Como você mostraria essa história num desenho?” Ela ganha um começo e continua decidindo. “Não é para dividir por 3?” já escolhe o caminho por ela.',
      },
      {
        caso: 'O seu filho diz que 4 grupos de 6 lápis dão 18.',
        pergunta: 'Como ajudar a conferir sem dar a resposta?',
        r: '“Onde estão os 4 grupos no seu desenho?” Ele procura, vê que faltou um grupo e chega a 24.',
      },
    ],
    semana: {
      t: 'Nesta semana: três perguntas no papel',
      passos: [
        'Antes de sentar para ajudar, escreva uma pergunta em cada linha.',
        'Depois de cada pergunta, conte até dez em silêncio.',
        'No fim, marque a pergunta que mais funcionou e repita na próxima vez.',
      ],
      quadro: {
        cab: ['A pergunta é sobre', 'A sua frase'],
        linhas: [
          ['O que o problema pede', ''],
          ['Como desenhar ou testar um caso menor', ''],
          ['Como conferir', ''],
        ],
        larguras: '52mm 1fr',
      },
    },
    sinal: 'As três perguntas seguem a escada e nenhuma contém a conta nem a resposta.',
  },
  {
    titulo: 'Usar a tecnologia para enxergar e depois dispensar o apoio',
    ideia:
      'A tecnologia ajuda quando mostra uma relação. Atrapalha quando entrega a resposta pronta.',
    partes: [
      {
        t: 'O aplicativo que resolve',
        antes: [
          'Dedé fez a lista da olimpíada em dez minutos. O segredo: ele fotografava o problema, e a tela mostrava a solução inteira.',
          'Proibir o celular resolve a cópia, mas joga fora uma coisa boa. Olhe o que o recurso faz:',
        ],
        fig: desenho(
          640,
          150,
          'De um lado, o recurso que mostra a relação: mexer, girar, trocar, comparar; do outro, o que entrega a resposta: fotografar e copiar',
          ficha(
            10,
            6,
            300,
            130,
            'Mostra a relação',
            [
              'mexer, girar, trocar, comparar',
              'a criança prevê e explica',
              'depois refaz no papel',
            ],
            'verdeClaro',
            'verde',
          ),
          certo(34, 30, 14),
          ficha(
            330,
            6,
            300,
            130,
            'Entrega a resposta',
            ['fotografar o problema', 'copiar a solução', 'na prova, não há aparelho'],
            'coralClaro',
            '#a8301f',
          ),
          errado(354, 30, 14),
        ),
        depois: ['A olimpíada pede justamente o que o segundo pula: pensar num problema novo.'],
      },
      {
        t: 'A balança no tablet',
        antes: ['Com Debinha, Helena usou um aplicativo de balança, com este problema:'],
        problema:
          'Um gato pesa o mesmo que 3 coelhos. Um coelho pesa o mesmo que 2 ratinhos. Quantos ratinhos pesam o mesmo que um gato?',
        fig: desenho(
          640,
          140,
          'Três barras do mesmo comprimento: um gato, três coelhos e seis ratinhos',
          barra(20, 6, 38, [[600, '1 gato', 'azulClaro']], { t: 18 }),
          barra(
            20,
            50,
            38,
            [
              [200, '1 coelho', 'amareloClaro'],
              [200, '1 coelho', 'amareloClaro'],
              [200, '1 coelho', 'amareloClaro'],
            ],
            { t: 18 },
          ),
          barra(
            20,
            94,
            38,
            Array.from(
              { length: 6 },
              () => [100, '1 ratinho', 'verdeClaro'] as [number, string, string],
            ),
            { t: 17 },
          ),
        ),
        depois: [
          'Antes de mexer, uma aposta: Debinha apostou 3. Depois, uma troca por vez: 1 coelho por 2 ratinhos, e a balança continuou reta. No fim, **6 ratinhos**. Ela explicou por que a balança não mexeu, e só então o tablet foi para a gaveta.',
          'No papel, um caso novo: um cachorro pesa o mesmo que 2 gatos. Ela desenhou, trocou e contou 12 ratinhos.',
        ],
      },
    ],
    guarde: [
      ['Prever antes', 'Peça uma aposta antes de tocar na tela. A aposta dá o que comparar.'],
      ['Uma coisa por vez', 'Mudou tudo junto, ninguém sabe o que fez diferença.'],
      [
        'Calculadora',
        'Se a conta não é o que se treina, ela libera a cabeça. Se é, fica guardada.',
      ],
    ],
    casos: [
      {
        caso: 'Num aplicativo de retângulos, a sua filha arrasta os lados sem parar e não comenta nada.',
        pergunta: 'O que propor?',
        r: 'Apostar o que vai mudar e mexer só um lado. Assim ela compara a aposta com a área e o perímetro que aparecem.',
      },
      {
        caso: 'O seu filho girou construções de cubinhos no aplicativo e agora conta os cubos com segurança.',
        pergunta: 'Como saber se a ideia ficou?',
        r: 'Peça uma construção nova, desenhada no papel, com o aplicativo fechado. Repetir a mesma na tela só mostra que ele lembra.',
      },
    ],
    semana: {
      t: 'Nesta semana: prever, mudar, explicar, guardar',
      passos: [
        'Escolha um recurso que a criança já usa: um aplicativo, a calculadora, um vídeo ou tampinhas.',
        'Combine a ordem antes de começar e anote uma frase em cada linha.',
      ],
      quadro: {
        cab: ['Passo', 'O que aconteceu'],
        linhas: [
          ['Prever: a aposta', ''],
          ['Mudar uma coisa só', ''],
          ['Explicar o que mudou', ''],
          ['Guardar e refazer no papel, com números novos', ''],
        ],
        larguras: '56mm 1fr',
      },
    },
    sinal: 'A criança refez a ideia no papel, sem o recurso, num caso novo.',
  },
  {
    titulo: 'Erro como informação para o próximo ensino',
    ideia: 'O erro mostra onde está a dificuldade, desde que você pergunte antes de corrigir.',
    partes: [
      {
        t: '“Foi só falta de atenção”',
        antes: [
          'Dedé trouxe um simulado com 12 acertos em 20. “Foi falta de atenção, eu sabia fazer tudo.” A frase não diz o que fazer na semana que vem.',
          'Veja de que tipo é o erro. Cada tipo pede uma ajuda diferente:',
        ],
        fig: desenho(
          640,
          150,
          'Quatro tipos de erro e a ajuda de cada um',
          ...(
            [
              ['Leitura', ['entendeu', 'outra pergunta'], ['ler junto'], 'azulClaro'],
              [
                'Ideia',
                ['usou uma regra que', 'ali não vale'],
                ['desenho ou', 'caso menor'],
                'amareloClaro',
              ],
              [
                'Conta',
                ['caminho certo,', 'operação errada'],
                ['um jeito de', 'conferir'],
                'verdeClaro',
              ],
              [
                'Caso esquecido',
                ['faltou uma', 'possibilidade'],
                ['organizar', 'a lista'],
                'roxoClaro',
              ],
            ] as [string, string[], string[], string][]
          ).map(
            ([s, a, b, c], i) =>
              ret(6 + i * 158, 4, 150, 142, { c, r: 12 }) +
              txt(81 + i * 158, 28, s, { t: 18 }) +
              linhas(81 + i * 158, 50, a, { t: 14, p: 600, c: 'texto' }) +
              traco(
                [
                  [20 + i * 158, 84],
                  [142 + i * 158, 84],
                ],
                { e: 1.6, b: 'cinza' },
              ) +
              linhas(81 + i * 158, 106, b, { t: 16, c: 'verde' }),
          ),
        ),
        depois: ['“Falta de atenção” é um rótulo: esconde qual dos quatro aconteceu.'],
      },
      {
        t: 'O número que faltou',
        antes: [],
        problema: 'Quantos números de dois algarismos têm a soma dos algarismos igual a 5?',
        fig: desenho(
          640,
          130,
          'Lista organizada pelo algarismo das dezenas: 14, 23, 32, 41 e 50; o 50 está em destaque',
          txt(20, 24, 'Dezena', { a: 'start', t: 17, c: 'cinza' }),
          ...[1, 2, 3, 4, 5].map(
            (d, i) =>
              txt(150 + i * 104, 24, d, { t: 20, c: 'cinza' }) +
              ret(108 + i * 104, 38, 84, 56, { c: d === 5 ? 'amarelo' : 'papel', ...N, r: 8 }) +
              txt(150 + i * 104, 76, `${d}${5 - d}`, { t: 30 }),
          ),
          txt(20, 74, 'Número', { a: 'start', t: 17, c: 'cinza' }),
          txt(566, 122, 'o que faltou', { t: 17, c: 'coral' }),
        ),
        depois: [
          'Dedé marcou 4. Helena pediu: “Me conta como você pensou.” Ele listou 14, 23, 32 e 41. A leitura, a ideia e as contas estavam certas: faltou um caso.',
          'A ajuda foi uma pergunta: “Como arrumar a lista para ter certeza de que não faltou nenhum?” Ele começou pelas dezenas e achou o 50. São **5 números**.',
        ],
      },
    ],
    guarde: [
      ['Pergunte antes', '“Me conta como você pensou.” Ouça até o fim, sem completar.'],
      [
        'Ajuda certa',
        'A ajuda combina com o tipo do erro. Explicar tudo de novo nem sempre serve.',
      ],
      [
        'Outro caso',
        'Feche com um problema parecido, de números diferentes. Refazer o mesmo não mostra se ficou.',
      ],
    ],
    casos: [
      {
        caso: 'A sua filha diz que 1/6 de uma pizza é mais que 1/3 da mesma pizza, “porque 6 é maior que 3”.',
        pergunta: 'De que tipo é o erro? Que ajuda combina?',
        r: 'É erro de ideia. Compare duas pizzas iguais, uma em 3 pedaços e a outra em 6: com mais pedaços, cada um fica menor.',
      },
      {
        caso: 'O seu filho resolveu certo um problema de troco, mas escreveu 53 em vez de 35 na resposta.',
        pergunta: 'Que ajuda combina?',
        r: 'Combinar uma conferência entre o rascunho e a resposta. O erro foi na cópia, e não na ideia.',
      },
    ],
    semana: {
      t: 'Nesta semana: pergunte antes de corrigir',
      passos: [
        'No primeiro erro que aparecer, segure a correção por um minuto.',
        'Peça: “Me conta como você pensou.” Se a criança não quiser na hora, deixe para depois.',
        'Anote e ofereça um caso parecido, com números diferentes.',
      ],
      quadro: {
        cab: ['O que a criança contou', 'Tipo do erro', 'A ajuda', 'O caso novo'],
        linhas: [
          ['', '', '', ''],
          ['', '', '', ''],
        ],
        larguras: '1.5fr 1fr 1fr 1fr',
      },
    },
    sinal: 'O tipo do erro veio da explicação da criança, e o caso novo mostrou se a ideia ficou.',
  },
  {
    titulo: 'Organizar uma rotina que pode ser retomada',
    ideia: 'Rotina boa é a que aguenta uma semana corrida.',
    partes: [
      {
        t: 'O plano de uma hora por dia',
        antes: [
          'A família planejou uma hora de matemática por dia, até a prova. Durou três dias. Depois vieram o dentista, o cansaço e o aniversário da vovó, e o plano parou de vez. O que acabou com ele foi o tamanho, e não a falta de vontade.',
        ],
        fig: desenho(
          640,
          140,
          'Duas semanas: na primeira, uma hora por dia, só três dias cumpridos; na segunda, dois encontros de quinze minutos, os dois cumpridos',
          ...['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(
            (s, i) =>
              txt(214 + i * 64, 18, s, { t: 16, c: 'cinza' }) +
              ret(186 + i * 64, 28, 56, 44, {
                c: i < 3 ? 'coralClaro' : 'papel',
                b: 'cinza',
                e: 1.6,
                r: 6,
              }) +
              txt(214 + i * 64, 57, i < 3 ? '1 h' : '', { t: 17 }) +
              (i > 2 ? errado(214 + i * 64, 50, 10) : '') +
              ret(186 + i * 64, 84, 56, 44, {
                c: i === 1 || i === 3 ? 'verdeClaro' : 'papel',
                b: 'cinza',
                e: 1.6,
                r: 6,
              }) +
              (i === 1 || i === 3 ? txt(214 + i * 64, 112, '15 min', { t: 15 }) : ''),
          ),
          txt(170, 56, 'plano grande', { a: 'end', t: 17, c: '#a8301f' }),
          txt(170, 112, 'plano que cabe', { a: 'end', t: 17, c: 'verde' }),
        ),
        depois: [
          'Dois encontros de 15 a 20 minutos rendem mais que uma hora que não acontece. Semana apertada? Encurte em vez de cancelar.',
        ],
      },
      {
        t: 'O colar que ficou pela metade',
        antes: [],
        problema: 'Um colar repete 2 contas vermelhas e 1 azul. De que cor é a 20ª conta?',
        fig: desenho(
          640,
          120,
          'Colar com vinte contas; as azuis ficam nos lugares 3, 6, 9, 12, 15 e 18; a vigésima é vermelha',
          traco(
            [
              [16, 34],
              [624, 34],
            ],
            { e: 3, b: 'cinza' },
          ),
          ...Array.from(
            { length: 20 },
            (_, i) =>
              circ(26 + i * 31, 34, i === 19 ? 15 : 12, {
                c: i % 3 === 2 ? 'azul' : 'coral',
                b: 'noite',
                e: i === 19 ? 3.4 : 1.8,
              }) +
              (i % 3 === 2 || i === 19
                ? txt(26 + i * 31, 70, i + 1, { t: 18, c: i === 19 ? 'coral' : 'azul' })
                : ''),
          ),
          txt(320, 106, 'a azul fecha cada bloco: 3, 6, 9, 12, 15, 18', { t: 18, c: 'azul' }),
        ),
        depois: [
          'Debinha desenhou até a 12ª conta, e o tempo acabou. Ninguém esticou: ela anotou onde parou. Na quinta, começou pela última coluna do caderno, notou que a azul cai de 3 em 3 e foi até a 18ª. A 20ª é **vermelha**.',
          'Na semana seguinte, Helena trouxe o mesmo colar com outra pergunta: a 31ª conta. A 30ª é azul, então a 31ª é vermelha.',
        ],
      },
    ],
    guarde: [
      ['Cabe na semana', 'Dois encontros curtos, em dias que a família aguenta de verdade.'],
      ['Pare no meio', 'Um problema aberto, com a próxima tentativa escrita, é um bom começo.'],
      ['Traga de volta', 'Alguns dias depois, a mesma ideia com números novos. Assim ela fica.'],
    ],
    casos: [
      {
        caso: 'Os 15 minutos acabaram com o problema pela metade. O seu filho já fez um desenho e sabe a próxima tentativa.',
        pergunta: 'O que fazer?',
        r: 'Anotar a próxima tentativa e guardar o desenho. Esticar desgasta o combinado. Apagar joga fora o que ele construiu.',
      },
      {
        caso: 'A semana ficou cheia, e os dois encontros não cabem. Há dez minutos livres na sexta.',
        pergunta: 'O que preserva a rotina?',
        r: 'Um encontro curto na sexta, pela próxima tentativa. Esperar a agenda ideal costuma virar parada de vez.',
      },
    ],
    semana: {
      t: 'Nesta semana: dois encontros e um caderno',
      passos: [
        'Escolha dois dias que aguentam 15 minutos.',
        'Use este quadro ou desenhe as três colunas num caderno.',
        'No segundo encontro, comece pela última coluna.',
      ],
      quadro: {
        cab: ['O problema', 'O que tentou', 'A próxima tentativa'],
        linhas: [
          ['', '', ''],
          ['', '', ''],
          ['', '', ''],
        ],
      },
    },
    sinal: 'Os dois encontros aconteceram, e o segundo começou por onde o primeiro parou.',
  },
  {
    titulo: 'Acompanhar frustração, comparação e pedido de ajuda',
    ideia: 'Primeiro acolha. A conversa sobre o problema vem depois, com calma.',
    partes: [
      {
        t: 'O colega fez em cinco minutos',
        antes: [
          'Dedé chegou do clube de matemática e jogou a mochila no chão: “Eu sou ruim nisso. O Lucas fez em cinco minutos.” No pico da frustração, explicação nenhuma entra.',
          'Helena disse só: “Chateia mesmo, quando parece que todo mundo foi mais rápido. Quer uma pausa, e depois do jantar a gente olha junto?”',
        ],
        fig: desenho(
          640,
          130,
          'Duas comparações: com o colega, que mede velocidade, e com o caderno de um mês atrás, que mostra o que se aprendeu',
          ficha(
            10,
            6,
            300,
            112,
            'Comparar com o colega',
            ['mede só velocidade', 'na prova, contam os acertos,', 'e não quem termina primeiro'],
            'coralClaro',
            '#a8301f',
          ),
          ficha(
            330,
            6,
            300,
            112,
            'Comparar com ele mesmo',
            ['o caderno de um mês atrás', 'mostra o que ele não fazia', 'e hoje faz'],
            'verdeClaro',
            'verde',
          ),
        ),
        depois: [
          'Acolher primeiro não é passar a mão na cabeça. É deixar a conversa para quando ela puder acontecer.',
        ],
      },
      {
        t: 'Até onde você foi?',
        antes: [],
        problema:
          'Um menino gastou um terço da mesada no lanche e um quarto no cinema. Sobraram R$ 25. Quanto era a mesada?',
        fig: desenho(
          640,
          130,
          'Barra de doze partes: quatro do lanche, três do cinema e cinco que sobraram, com cinco reais em cada parte',
          ...Array.from(
            { length: 12 },
            (_, i) =>
              ret(20 + i * 50, 30, 50, 46, {
                c: i < 4 ? 'coralClaro' : i < 7 ? 'amareloClaro' : 'verdeClaro',
                ...N,
              }) + (i > 6 ? txt(45 + i * 50, 60, '5', { t: 20 }) : ''),
          ),
          txt(120, 20, 'lanche: 4 partes', { t: 17 }),
          txt(295, 20, 'cinema: 3 partes', { t: 17 }),
          txt(495, 20, 'sobrou: 5 partes', { t: 17 }),
          chave(372, 618, 82, 'R$ 25', { c: 'verde', t: 18 }),
          txt(170, 112, '12 partes de R$ 5 = R$ 60', { t: 18, c: 'azul' }),
        ),
        depois: [
          'Depois do jantar, Helena pediu: “Me mostra até onde você foi.” Dedé tinha somado 1/3 + 1/4 = 7/12 e travado nos 25. A pergunta foi: “Na barra da mesada, onde ficam os 25?” São 5 partes, e cada parte vale 5. A mesada era de **R$ 60**.',
          'O pedido de ajuda que vale ensinar é este: **“Eu tentei isto, parei aqui.”**',
        ],
      },
    ],
    guarde: [
      ['Acolha e pause', 'Diga que está difícil mesmo e combine quando voltar.'],
      [
        'O ponto exato',
        '“Eu tentei isto, parei aqui” mostra onde ajudar e deixa o próximo passo com a criança.',
      ],
      ['Um dia calmo', 'A frase se combina quando está tudo tranquilo, e não no meio do choro.'],
    ],
    casos: [
      {
        caso: 'Depois de duas tentativas, a sua filha joga o lápis, chora e diz: “Eu sou burra.”',
        pergunta: 'Qual é a primeira reação?',
        r: 'Reconhecer que está difícil e propor uma pausa curta. Argumento e explicação ficam para quando ela se acalmar.',
      },
      {
        caso: 'O irmão mais novo resolve um problema antes do mais velho, e o mais velho fica chateado.',
        pergunta: 'O que dizer depois, com calma?',
        r: 'Abrir o caderno de um mês atrás e comparar com hoje. Prêmio por rapidez reforça a comparação que machuca.',
      },
    ],
    semana: {
      t: 'Nesta semana: a frase do pedido de ajuda',
      passos: [
        'Num momento calmo, combine a frase com a criança e escreva aqui, do jeito dela.',
        'Recorte ou copie e deixe junto do caderno. Quando ela travar, aponte o papel.',
      ],
      quadro: {
        cab: ['', 'Escreva aqui'],
        linhas: [
          ['A frase: “Eu tentei… Parei…”', ''],
          ['A nossa pausa: quanto tempo e onde', ''],
          ['O que o caderno de antes mostra que melhorou', ''],
        ],
        larguras: '56mm 1fr',
      },
    },
    sinal: 'A criança mostrou o ponto exato em que parou, em vez de dizer “não sei nada”.',
  },
  {
    titulo: 'Preparar uma tentativa de prova',
    ideia:
      'Saber como a prova funciona, ensaiar uma estratégia com antecedência e deixar a véspera leve.',
    partes: [
      {
        t: 'Como a prova funciona',
        antes: [
          'Júlio queria uma prova completa, de três horas, na véspera. Dedé chegaria cansado. A preparação começa bem antes, pela escola: na OBMEP, na OBMEP Mirim e no Canguru, **quem inscreve é a escola**.',
        ],
        fig: desenho(
          640,
          130,
          'Tabela: primeira fase da OBMEP, 20 questões em 2 horas e meia; OBMEP Mirim, 15 questões em 1 hora e meia',
          tabela(
            20,
            6,
            [240, 170, 190],
            [
              ['Prova', 'Questões', 'Tempo'],
              ['OBMEP, primeira fase', 20, '2 h 30 min'],
              ['OBMEP Mirim', 15, '1 h 30 min'],
            ],
            { h: 38, t: 18 },
          ),
        ),
        depois: [
          'As questões são de múltipla escolha, e celular não entra. Os números da tabela são do regulamento de 2026. Cada edição tem o seu: antes da prova, confira o do ano no site oficial.',
        ],
      },
      {
        t: 'O ensaio de trinta minutos',
        antes: [
          'Duas semanas antes, Dedé fez 4 questões de provas antigas em 30 minutos. É o ritmo da prova: 20 questões em 150 minutos. Ele ficou 20 minutos na questão 2 e nem leu a 3 e a 4, que eram mais fáceis.',
        ],
        problema:
          'A estratégia: leu e não viu um caminho em alguns minutos? Marque a questão, siga para a próxima e volte no fim.',
        fig: desenho(
          640,
          130,
          'Dois ensaios de trinta minutos: no primeiro, vinte minutos na questão 2; no segundo, a questão 2 marcada e retomada nos dez minutos finais',
          txt(116, 36, '1º ensaio', { a: 'end', t: 17 }),
          barra(
            130,
            10,
            40,
            [
              [160, 'questão 1', 'azulClaro'],
              [320, 'questão 2: 20 minutos', 'coralClaro'],
            ],
            { t: 16 },
          ),
          txt(116, 86, '2º ensaio', { a: 'end', t: 17 }),
          barra(
            130,
            60,
            40,
            [
              [106, '1', 'azulClaro'],
              [34, '2', 'amarelo'],
              [90, '3', 'verdeClaro'],
              [90, '4', 'verdeClaro'],
              [160, 'volta à 2: 10 min', 'amarelo'],
            ],
            { t: 16 },
          ),
          txt(130, 122, '0', { t: 15, c: 'cinza' }),
          txt(610, 122, '30 min', { t: 15, c: 'cinza' }),
          txt(253, 122, 'marcou', { t: 15, c: 'cinza' }),
        ),
        depois: [
          'O ensaio não mede velocidade. Ele treina o que fazer quando trava. Com uma criança de 8 anos, duas questões bastam, e sem relógio na mesa.',
        ],
      },
    ],
    guarde: [
      ['Escola primeiro', 'Pergunte se ela está inscrita, qual é a data e o que levar.'],
      ['Marcar, seguir, voltar', 'Nenhuma questão pode comer o tempo das outras.'],
      [
        'Véspera leve',
        'Material separado, sono de sempre e o caminho combinado. Nada de prova longa.',
      ],
    ],
    casos: [
      {
        caso: 'O seu filho vai para a segunda fase da OBMEP e treinou as contas sempre com calculadora.',
        pergunta: 'O que fazer nas próximas semanas?',
        r: 'Fazer no papel as contas dos próximos problemas. Na segunda fase, calculadora não entra na sala, e o ensaio segue as mesmas condições.',
      },
      {
        caso: 'Na véspera, a sua filha pede mais uma lista de problemas antes de dormir.',
        pergunta: 'Qual é a melhor resposta?',
        r: 'Separar o material e manter o horário de dormir. O que ela praticou nas semanas anteriores não some numa noite.',
      },
    ],
    semana: {
      t: 'Nesta semana: escola, ensaio e véspera',
      passos: [
        'Fale com a escola e preencha as três primeiras linhas.',
        'Marque um ensaio curto para treinar marcar, seguir e voltar.',
      ],
      quadro: {
        cab: ['', 'Anote'],
        linhas: [
          ['A escola está inscrita?', ''],
          ['Data, hora e lugar', ''],
          ['O que levar', ''],
          ['Dia do ensaio e questões escolhidas', ''],
          ['O combinado da véspera', ''],
        ],
        larguras: '60mm 1fr',
      },
    },
    sinal: 'A escola confirmou a data, e o ensaio treinou a estratégia, e não a pressa.',
  },
  {
    titulo: 'Ler o resultado e escolher a próxima etapa',
    ideia: 'A nota diz pouco sobre o que fazer depois. O tipo e a causa de cada erro dizem muito.',
    partes: [
      {
        t: 'Nove acertos em vinte',
        antes: [
          'Dedé fez 9 acertos em 20 e não foi para a segunda fase. Júlio já planejava mais horas de estudo, e Dedé só queria esquecer o assunto.',
        ],
        fig: desenho(
          640,
          90,
          'Vinte questões: nove certas e onze erradas ou em branco',
          ...Array.from({ length: 20 }, (_, i) =>
            i < 9 ? certo(26 + (i % 20) * 31, 28, 13) : errado(26 + i * 31, 28, 13),
          ),
          txt(150, 76, '9 acertos', { t: 18, c: 'verde' }),
          txt(460, 76, '11 para olhar uma por uma', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Passar para a segunda fase da OBMEP depende também de vagas: cada escola classifica um número limitado de alunos por nível, pelas notas. **Não passar não quer dizer não ter aprendido.**',
        ],
      },
      {
        t: 'Onze erros, três causas',
        antes: [
          'No domingo, com a prova e as soluções oficiais, Helena e Dedé separaram os 11 erros:',
        ],
        problema: 'Se você pudesse escolher um foco só para o próximo mês, qual seria?',
        fig: desenho(
          640,
          170,
          'Barras dos onze erros: cinco de geometria, quatro deles por leitura da figura; quatro em branco por falta de tempo; dois de contagem com um caso esquecido',
          ...(
            [
              ['geometria', 5, 'azulClaro', '4 por ler a figura errado'],
              ['em branco', 4, 'amareloClaro', 'acabou o tempo'],
              ['contagem', 2, 'roxoClaro', 'um caso esquecido em cada'],
            ] as [string, number, string, string][]
          ).map(
            ([s, n, c, d], i) =>
              txt(120, 34 + i * 54, s, { a: 'end', t: 18 }) +
              Array.from({ length: n }, (_, k) =>
                ret(134 + k * 44, 8 + i * 54, 44, 40, { c: i === 0 && k < 4 ? 'azul' : c, ...N }),
              ).join('') +
              txt(146 + n * 44, 34 + i * 54, `${n}: ${d}`, {
                a: 'start',
                t: 17,
                p: 700,
                c: 'texto',
              }),
          ),
        ),
        depois: [
          'Eles escolheram a **leitura das figuras**: é o que mais se repete, e dá para treinar. Um problema de geometria por encontro, com uma pergunta antes de calcular: “O que a figura garante, e o que só parece?”',
          'E comemoraram: nas duas questões de contagem que Dedé acertou, ele tinha organizado a lista, como aprendeu em casa.',
        ],
      },
    ],
    guarde: [
      ['Uma por uma', 'Olhe cada questão errada: de que assunto era e por que o erro aconteceu.'],
      [
        'Um foco por vez',
        'Escolha o que mais se repete e dá para treinar. O resto fica para o mês seguinte.',
      ],
      ['Comemore a estratégia', 'Diga o que a criança fez bem na prova, e não só a nota.'],
    ],
    casos: [
      {
        caso: 'A sua filha acertou 8 de 10 questões. As duas erradas eram de leitura de gráfico.',
        pergunta: 'Qual é a próxima ação?',
        r: 'Ver com ela como leu os eixos nas duas. A conversa mostra se a dificuldade foi a escala, a legenda ou outra coisa.',
      },
      {
        caso: 'Na prova do seu filho, um erro veio de um rótulo trocado na figura. O outro, de supor que um triângulo tinha dois lados iguais sem nada garantir isso.',
        pergunta: 'O que registrar?',
        r: 'A causa de cada um: um erro de leitura e um de ideia. As ajudas são diferentes.',
      },
    ],
    semana: {
      t: 'Nesta semana: um foco para quatro semanas',
      passos: [
        'Pegue a última prova ou lição corrigida e separe os erros pela causa, junto com a criança.',
        'Escolha um foco só e escreva também uma estratégia para comemorar.',
      ],
      quadro: {
        cab: ['', 'Anote'],
        linhas: [
          ['Erros de leitura', ''],
          ['Erros de ideia', ''],
          ['Erros de conta', ''],
          ['Casos esquecidos', ''],
          ['Faltou tempo', ''],
          ['O nosso foco', ''],
          ['Para comemorar', ''],
        ],
        larguras: '46mm 1fr',
      },
    },
    sinal: 'Vocês saíram com um foco só e com uma estratégia para comemorar.',
  },
]
