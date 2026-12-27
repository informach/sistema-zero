import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  cartao,
  certo,
  circ,
  desenho,
  errado,
  linhas,
  ret,
  rosto,
  seta,
  traco,
  txt,
} from '../pecas'
import {
  alturaDaSolucao,
  fracao,
  type Ponto,
  quadro,
  regular,
  retaReal,
  setores,
  solucao,
} from '../pecas-avancadas'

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

const tintas: Cor[] = ['papel', 'amarelo', 'coral', 'verde', 'azul', 'roxo', 'cinza']
/** A prateleira do mostruário: sete cores, cada uma nos três acabamentos. */
const prateleira = (x: number, y: number) =>
  ['fosco', 'acetinado', 'brilho']
    .map((nome, l) => {
      const yl = y + l * 50
      return (
        txt(x + 88, yl + 27, nome, { t: 17, a: 'end' }) +
        tintas
          .map(
            (c, i) =>
              ret(x + 110 + i * 46, yl + 9, 30, 26, { c, b: 'noite', e: 2, r: 3 }) +
              ret(x + 107 + i * 46, yl + 3, 36, 7, { c: 'linha', b: 'noite', e: 1.8, r: 3 }),
          )
          .join('') +
        ret(x + 98, yl + 36, 330, 6, { c: 'madeira', b: 'noite', e: 1.4, r: 2 })
      )
    })
    .join('')

const sobremesas = ['pudim', 'mousse', 'fruta']
/** O cardápio por casos: os seis pratos, com as sobremesas que cada um aceita. */
const cardapio = (x: number, y: number) =>
  ['feijoada', 'peixe', 'prato 3', 'prato 4', 'prato 5', 'prato 6']
    .map((prato, l) => {
      const yl = y + l * 30
      // só as duas primeiras linhas têm uma combinação proibida
      const proibida = l < 2 ? l : -1
      return (
        txt(x + 74, yl + 18, prato, { t: 16, a: 'end' }) +
        sobremesas
          .map((s, c) =>
            c === proibida
              ? ret(x + 88 + c * 78, yl, 70, 25, {
                  c: 'coralClaro',
                  b: 'coral',
                  e: 1.6,
                  r: 12,
                  tracejado: true,
                }) + errado(x + 123 + c * 78, yl + 12.5, 9)
              : ret(x + 88 + c * 78, yl, 70, 25, { c: 'papel', b: 'cinza', e: 1.6, r: 12 }) +
                txt(x + 123 + c * 78, yl + 18, s, { t: 15 }),
          )
          .join('') +
        txt(x + 336, yl + 19, l < 2 ? 2 : 3, { t: 19, c: 'azul' })
      )
    })
    .join('')

/** Os parafusos de uma caixinha: inox em azul, comuns em cinza. */
const caixinha = (x: number, y: number, inox: number, comuns: number) =>
  ret(x, y, 132, 84, { c: 'papel', b: 'noite', e: 2.4, r: 10 }) +
  Array.from({ length: inox }, (_, i) =>
    circ(x + 28 + i * 38, y + 24, 12, { c: 'azul', b: 'noite', e: 2 }),
  ).join('') +
  Array.from({ length: comuns }, (_, i) =>
    circ(x + 28 + i * 38, y + 60, 12, { c: 'linha', b: 'noite', e: 2 }),
  ).join('')

/** Folhas de nota fiscal: as de serviço em amarelo. */
const notas = (x: number, y: number, servico: number, produto: number) =>
  Array.from({ length: servico + produto }, (_, i) => {
    const [a, b] = [x + (i % 5) * 42, y + Math.floor(i / 5) * 48]
    return (
      ret(a, b, 32, 40, { c: i < servico ? 'amarelo' : 'papel', b: 'noite', e: 2, r: 3 }) +
      [12, 20, 28]
        .map((d) =>
          traco(
            [
              [a + 7, b + d],
              [a + 25, b + d],
            ],
            { e: 1.6, b: 'cinza' },
          ),
        )
        .join('')
    )
  }).join('')

/** As duas caixinhas do banco numa barra só (0,28 ponto por real). */
const caixinhas = (x: number, y: number, viagem: number, reserva: number, alvo = false) => {
  const e = 0.28
  return (
    ret(x, y, viagem * e, 28, { c: 'azulClaro', b: 'noite', e: 2 }) +
    txt(x + (viagem * e) / 2, y + 20, viagem, { t: 17 }) +
    ret(x + viagem * e, y, reserva * e, 28, {
      c: alvo ? 'coralClaro' : 'amareloClaro',
      b: 'noite',
      e: 2,
    }) +
    txt(x + viagem * e + (reserva * e) / 2, y + 20, reserva, { t: 17 })
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Contagem em etapas e por casos',
    assunto: 'Contagem',
    ideia:
      'Numa escolha em **etapas**, multiplique as opções, se cada opção da primeira combina com todas as da segunda. Se isso muda de um caso para outro, conte cada caso e some.',
    partes: [
      {
        t: 'Cada cor com cada acabamento',
        antes: [
          'Uma tinta sai em 7 cores e 3 acabamentos: fosco, acetinado e brilho. André quer uma lata de cada no mostruário. **Quantas latas diferentes ele precisa pedir?**',
        ],
        fig: desenho(
          640,
          148,
          'Prateleira com três fileiras de sete latas, uma fileira para cada acabamento',
          prateleira(0, 0),
          linhas(540, 44, ['7 cores,', '3 acabamentos cada'], { t: 18 }),
          txt(540, 112, '7 × 3 = 21', { t: 26, c: 'azul' }),
        ),
        depois: [
          'São **21 latas**. Primeiro se escolhe a cor; depois, o acabamento. Nenhuma lata se repete nem fica de fora, porque cada uma é uma cor com um acabamento. A condição é que toda cor saia nos três acabamentos. Se uma cor só saísse em dois, seriam dois casos: 6 × 3 + 2 = 20.',
        ],
      },
      {
        t: 'Contar o que pode ou tirar o que não pode',
        antes: [
          'No almoço do escritório há 6 pratos e 3 sobremesas. A cozinha não serve feijoada com pudim nem peixe com mousse. **Quantas combinações de prato e sobremesa dá para pedir?**',
        ],
        fig: desenho(
          640,
          180,
          'Seis pratos, cada um com as sobremesas que aceita: duas para a feijoada, duas para o peixe e três para os outros quatro',
          cardapio(0, 2),
          rosto('andre', 394, 48, 26),
          linhas(430, 34, ['prato por prato:', '2 + 2 + 3 + 3 + 3 + 3 = 16'], {
            t: 17,
            a: 'start',
          }),
          rosto('debora', 394, 134, 26),
          linhas(430, 120, ['todas menos as proibidas:', '6 × 3 − 2 = 16'], { t: 17, a: 'start' }),
        ),
        depois: [
          'Os dois acham **16**. Contar por casos mostra cada prato e serve bem numa tabela pequena. Com 20 pratos, 10 sobremesas e 3 combinações proibidas, André somaria 20 números; Débora faria 200 − 3 = 197. O jeito dela exige que cada combinação proibida saia uma vez só.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: as duplas do rodízio',
      quem: 'andre',
      diz: 'Cinco jeitos e depois quatro: vinte duplas para a escala do mês.',
      fig: (() => {
        const p = regular(538, 80, 62, 5)
        return desenho(
          640,
          150,
          'A solução de André em quatro linhas, com a terceira marcada como errada. Ao lado, cinco entregadores e as dez linhas que ligam cada dupla uma vez',
          solucao(
            6,
            6,
            424,
            [
              'O primeiro da dupla: 5 jeitos.',
              'O parceiro: 4 jeitos.',
              '5 × 4 = 20 duplas.',
              'A escala tem 20 duplas diferentes.',
            ],
            { t: 16, errada: 3 },
          ),
          ...p.flatMap((a, i) =>
            p.slice(i + 1).map((b) => traco([a, b] as Ponto[], { e: 2.4, b: 'azul' })),
          ),
          ...p.map(([a, b]) => circ(a, b, 11, { c: 'amarelo', b: 'noite', e: 2 })),
        )
      })(),
      p: [
        'Numa dupla, a **ordem não importa**: “André e colega” e “colega e André” são a mesma. A linha 3 contou cada dupla duas vezes. São 20 ÷ 2 = **10 duplas**, uma para cada linha do desenho.',
        'Se cada um tivesse uma função, como motorista e ajudante, a ordem importaria: seriam 20.',
      ],
    },
    lembre: 'Trocar a ordem muda o resultado? Se não muda, cada dupla foi contada **duas vezes**.',
    vez: [
      {
        p: 'Um formulário pede a escolaridade, com 6 opções, e a faixa de idade, com 5. De quantos jeitos diferentes dá para preencher os dois campos?',
        r: 'Cada escolaridade combina com as mesmas 5 faixas: 6 × 5 = **30** jeitos.',
      },
      {
        p: 'Um código de estoque tem uma letra, A, B ou C, e um algarismo de 0 a 9. Com a letra C, o algarismo só pode ser par. Quantos códigos existem?',
        linhas: 2,
        r: 'Dois casos. Com A ou B: 2 × 10 = 20. Com C, só 0, 2, 4, 6 e 8: 5. No total, 20 + 5 = **25** códigos.',
      },
      {
        p: 'Num grupo de 8 pessoas, Helena vai escolher quem faz a ata e quem revisa. Júlio vai formar duplas de estudo. Os dois calcularam 8 × 7 = 56. Quem acertou? Corrija o outro.',
        linhas: 3,
        r: '**Helena acertou**: ata e revisão são funções diferentes, e a ordem importa. Na dupla de estudo, a ordem não importa: são 56 ÷ 2 = **28 duplas**.',
      },
    ],
    jogo: ['basico', 'Duplas entre sete pessoas'],
  },
  {
    titulo: 'Contar chances sem supor igualdade indevida',
    assunto: 'Probabilidade',
    ideia:
      'A **chance** é uma fração: em cima, os casos que interessam; embaixo, todos os possíveis. Essa conta só vale quando todos os casos têm **a mesma chance** de acontecer.',
    partes: [
      {
        t: 'Casos com a mesma chance',
        antes: [
          'Débora vai sortear uma nota fiscal da pasta para a auditoria. São 5 notas de serviço e 10 de produto. **Qual é a chance de sair uma nota de serviço?**',
        ],
        fig: desenho(
          640,
          166,
          'Quinze notas, cinco delas de serviço. Ao lado, uma roleta com um setor de meia volta e três setores pequenos',
          notas(10, 10, 5, 10),
          fracao(272, 52, 5, 15, { t: 26 }),
          txt(306, 60, '=', { t: 24 }),
          fracao(338, 52, 1, 3, { t: 26 }),
          txt(305, 112, 'nota de serviço', { t: 17 }),
          traco(
            [
              [404, 8],
              [404, 150],
            ],
            { e: 1.6, b: 'linha' },
          ),
          setores(492, 80, 68, [
            [3, 'amarelo'],
            [1, 'azulClaro'],
            [1, 'verdeClaro'],
            [1, 'coralClaro'],
          ]),
          fracao(604, 64, 1, 2, { t: 26 }),
          linhas(604, 112, ['setor', 'grande'], { t: 17 }),
        ),
        depois: [
          'São 5 casos em 15: a chance é {{5|15}}, ou **{{1|3}}**. A conta vale porque toda nota tem a mesma chance de sair. Na roleta, há 4 setores, mas o grande ocupa meia volta. A chance dele é {{1|2}}, e não {{1|4}}: quando os casos são desiguais, compare o **tamanho** de cada um.',
        ],
      },
      {
        t: 'A caixinha que muda',
        antes: [
          'Uma caixinha tem 3 parafusos de inox e 3 comuns. André pega dois, sem olhar e sem devolver. **Qual é a chance de os dois serem de inox?**',
        ],
        fig: desenho(
          640,
          172,
          'Primeira retirada com três de inox em seis. Depois que sai um de inox, a caixinha fica com dois em cinco. O produto é um quinto',
          txt(76, 18, '1.ª retirada', { t: 17 }),
          caixinha(10, 30, 3, 3),
          fracao(76, 146, 3, 6, { t: 22 }),
          seta(152, 72, 236, 72),
          txt(194, 58, 'sai 1', { t: 16, c: 'azul' }),
          txt(194, 96, 'de inox', { t: 16, c: 'azul' }),
          txt(312, 18, '2.ª retirada', { t: 17 }),
          caixinha(246, 30, 2, 3),
          fracao(312, 146, 2, 5, { t: 22 }),
          fracao(430, 72, 3, 6, { t: 24 }),
          txt(458, 80, '×', { t: 22 }),
          fracao(486, 72, 2, 5, { t: 24 }),
          txt(516, 80, '=', { t: 22 }),
          fracao(552, 72, 6, 30, { t: 24 }),
          txt(588, 80, '=', { t: 22 }),
          fracao(616, 72, 1, 5, { t: 24, c: 'azul' }),
        ),
        depois: [
          'Débora multiplica as duas chances: **{{1|5}}**. André lista os pares em ordem: são 6 × 5 = 30, e 3 × 2 = 6 deles são de inox com inox. Dá o mesmo. A multiplicação tem uma condição: a segunda chance é a da caixinha **depois** da primeira retirada, com um parafuso a menos.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a segunda chance que não mudou',
      quem: 'andre',
      diz: 'Cada disjuntor tem 2 em 7 de chance de defeito: multiplico e pronto.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'São 7 disjuntores, 2 com defeito. Separo dois, sem devolver.',
          'A chance de os dois terem defeito é o produto das chances.',
          '2/7 × 2/7 = 4/49.',
          'É menos de 1 em 10: mando os dois sem testar.',
        ],
        3,
        { nova: '2/7 × 1/6 = 2/42 = 1/21, com a caixa atualizada.' },
      ),
      p: [
        'Quando o primeiro com defeito sai, restam 6 disjuntores e só 1 com defeito. A segunda chance é {{1|6}}. A linha 3 só valeria se o primeiro **voltasse** para a caixa.',
        'Chance pequena também não dispensa o teste: ela não diz qual disjuntor está com defeito.',
      ],
    },
    lembre: 'Os casos têm a mesma chance? E, sem devolução, você **atualizou** o total?',
    vez: [
      {
        p: 'Numa gaveta há 8 pilhas novas e 12 usadas, misturadas e iguais por fora. Júlio pega uma sem olhar. Qual é a chance de ela ser nova?',
        r: 'São 8 casos em 20, todos com a mesma chance: {{8|20}} = **{{2|5}}**.',
      },
      {
        p: 'Numa pasta há 4 contratos assinados e 5 sem assinatura. Helena pega dois ao acaso, sem devolver. Qual é a chance de os dois estarem assinados?',
        linhas: 2,
        r: 'Primeiro, {{4|9}}. Com um assinado fora, sobram 3 em 8: {{3|8}}. O produto é {{12|72}} = **{{1|6}}**.',
      },
      {
        p: 'Uma roleta tem 5 setores. Um ocupa 40% da volta, e os outros quatro são iguais entre si. Júlio diz: “São 5 setores, então cada um tem 1 em 5”. Confira e corrija.',
        linhas: 3,
        r: 'Os setores não são iguais, então contar setores não serve. O grande tem **40%**. Sobram 60% para quatro iguais: 60% ÷ 4 = **15%** para cada um.',
      },
    ],
    jogo: ['basico', 'Um prêmio a cada quatro'],
  },
  {
    titulo: 'O que uma transformação não consegue mudar',
    assunto: 'Invariantes',
    ideia:
      '**Invariante** é o que continua igual em toda jogada permitida. Se o começo e o alvo têm invariantes diferentes, nenhuma sequência de jogadas leva de um ao outro.',
    partes: [
      {
        t: 'A sobra que fica',
        antes: [
          'Na sala do simulado há 15 carteiras: 7 duplas presas e uma solta. Só entram ou saem duplas. **A sala pode ficar com 10 carteiras?**',
        ],
        fig: (() => {
          const m = retaReal(40, 98, 560, 8, 18)
          return desenho(
            640,
            136,
            'Reta de 8 a 18. Saindo do 15, os saltos de duas carteiras passam por 17, 13, 11 e 9, e nunca pelo 10',
            m.svg,
            seta(m.em(15) + 4, 84, m.em(17) - 4, 84, { b: 'azul', curva: 20 }),
            ...[15, 13, 11].map((n) =>
              seta(m.em(n) - 4, 84, m.em(n - 2) + 4, 84, { b: 'azul', curva: 20 }),
            ),
            txt(m.em(16), 48, '+ 2', { t: 17, c: 'azul' }),
            ...[14, 12, 10].map((n) => txt(m.em(n), 48, '− 2', { t: 17, c: 'azul' })),
            ...[9, 11, 13, 17].map((n) =>
              circ(m.em(n), 98, 8, { c: 'azulClaro', b: 'azul', e: 3 }),
            ),
            circ(m.em(15), 98, 10, { c: 'azul', b: 'noite', e: 2 }),
            errado(m.em(10), 98, 11),
            txt(m.em(15), 18, 'começo', { t: 17 }),
            seta(m.em(15), 26, m.em(15), 80, { b: 'noite', e: 2.4 }),
          )
        })(),
        depois: [
          'Não pode. Escreva o total como 2k + 1: k conta as duplas, e o + 1 é a carteira sem dupla. Pôr ou tirar uma dupla **só muda o k**; a carteira que sobra continua lá. Assim, o total será sempre ímpar, em qualquer sequência, e 10 é par. Os testes de André (17, 13, 15, 11) sugeriam isso, mas não provavam.',
        ],
      },
      {
        t: 'A soma que não muda',
        antes: [
          'Débora tem duas caixinhas no banco: R$ 600 para a viagem e R$ 900 de reserva. Ela só move dinheiro de uma para a outra. **Dá para deixar R$ 800 em cada uma?**',
        ],
        fig: desenho(
          640,
          194,
          'Barras com o dinheiro das duas caixinhas. Todas as divisões possíveis somam 1 500 e têm o mesmo comprimento; o alvo de 800 e 800 soma 1 600 e passa da linha',
          ...(
            [
              [600, 900],
              [700, 800],
              [800, 700],
              [900, 600],
            ] as const
          ).map(([a, b], i) => caixinhas(106, 24 + i * 34, a, b)),
          txt(96, 44, 'começo', { t: 17, a: 'end' }),
          caixinhas(106, 166, 800, 800, true),
          txt(96, 186, 'alvo', { t: 17, a: 'end', c: 'coral' }),
          traco(
            [
              [526, 18],
              [526, 200],
            ],
            { e: 2.6, b: 'azul', tracejado: true },
          ),
          txt(526, 12, 'soma 1 500', { t: 17, c: 'azul' }),
          txt(566, 186, '1 600', { t: 17, a: 'start', c: 'coral' }),
        ),
        depois: [
          'Não dá. Com a na viagem e b na reserva, mover t reais deixa a + t e b − t. A soma continua a + b, **qualquer que seja t**, até em centavos. Ela começa em 1 500, e o alvo pede 1 600. A condição é que nenhum dinheiro entre nem saia das duas. O desenho mostra alguns casos; a soma, todos.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a soma igual que não basta',
      quem: 'debora',
      diz: 'As somas batem. Então dá para chegar ao que eu quero.',
      fig: passos(
        'Os dados do aplicativo e a solução de Débora em quatro linhas, com a quarta marcada como errada',
        [
          'Começo: 300 na viagem e 500 na reserva.',
          'Mover dinheiro não muda a soma.',
          '300 + 500 = 800, e 410 + 390 = 800.',
          'As somas batem, então dá para chegar.',
        ],
        4,
        { dados: 'O aplicativo só move de R$ 40 em R$ 40. Alvo: 410 na viagem e 390 na reserva.' },
      ),
      p: [
        'A soma igual é **necessária**, mas não basta. Cada movimento muda a viagem em R$ 40: 300, 340, 380, 420. Para chegar a 410 faltam 110, e 110 não é múltiplo de 40.',
        'Um alvo que dá certo precisa das duas coisas: a mesma soma e uma distância múltipla de 40. Por exemplo, 380 e 420.',
      ],
    },
    lembre:
      'Invariante diferente: **impossível**. Invariante igual: ainda falta mostrar as jogadas.',
    vez: [
      {
        p: 'Um elevador de carga sobe ou desce sempre 5 andares e está no andar 3. Olhe o resto na divisão por 5: ele pode parar no andar 18? E no 25?',
        linhas: 2,
        r: 'O resto por 5 nunca muda, e o do 3 é 3. O 18 também deixa resto 3: **pode** (3, 8, 13, 18). O 25 deixa resto 0: **não pode**.',
      },
      {
        p: 'Três potes têm 12, 7 e 5 parafusos. Júlio só passa parafusos de um pote para outro. Ele pode terminar com 9 em cada pote? E com 8 em cada?',
        linhas: 2,
        r: 'A soma é sempre 24. Com 9 em cada, seriam 27: **impossível**. Com 8 em cada, são 24, e dá: do pote de 12 saem 1 para o de 7 e 3 para o de 5.',
      },
      {
        p: 'Duas contas têm R$ 250 e R$ 650, e o aplicativo só move R$ 60 por vez. Helena quer R$ 450 em cada. A soma bate. Dá para chegar? Se não der, sugira um alvo possível.',
        linhas: 3,
        r: 'De 250 a 450 faltam 200, que não é múltiplo de 60: **não dá**. Um alvo possível é 430 e 470: 430 − 250 = 180 = 3 × 60, e a soma continua 900.',
      },
    ],
    jogo: ['basico', 'Duas peças a menos'],
  },
  {
    titulo: 'Equações, restrições e soluções que precisam voltar ao início',
    assunto: 'Equações',
    ideia:
      'Resolver a conta não encerra o problema. A resposta precisa **voltar ao enunciado**: cumprir todas as condições e fazer sentido como medida, quantidade ou preço.',
    partes: [
      {
        t: 'Somar as duas condições',
        antes: [
          'Dois boletos de um cliente somam R$ 700. O do cartão é R$ 150 maior que o da internet. **Quanto vale cada um, sem testar um por um?**',
        ],
        fig: desenho(
          640,
          166,
          'Três quadros em sequência: as condições do enunciado, a conta e a resposta. Uma seta volta da resposta ao enunciado para conferir',
          quadro(10, 8, 184, ['enunciado', 'c + i = 700', 'c − i = 150'], {
            t: 19,
            fundo: 'azulClaro',
          }),
          seta(200, 48, 226, 48, { b: 'noite' }),
          quadro(234, 8, 172, ['conta', '2c = 850', 'c = 425'], { t: 19 }),
          seta(412, 48, 438, 48, { b: 'noite' }),
          quadro(446, 8, 184, ['resposta', 'cartão: 425', 'internet: 275'], {
            t: 19,
            fundo: 'verdeClaro',
          }),
          traco(
            [
              [538, 104],
              [538, 124],
              [102, 124],
            ],
            { e: 3, b: 'azul' },
          ),
          seta(102, 125, 102, 104, { b: 'azul' }),
          txt(320, 152, '425 + 275 = 700 e 425 − 275 = 150', { t: 19, c: 'azul' }),
          certo(500, 146, 12),
        ),
        depois: [
          'Dê nome ao que falta: c é o boleto do cartão; i, o da internet. Some as duas igualdades, lado com lado: + i e − i se anulam, e sobra **o dobro do maior**. Depois volte ao enunciado com os dois valores e confira as duas condições. Só aí a resposta está pronta.',
        ],
      },
      {
        t: 'A solução que não serve',
        antes: [
          'Um tapete retangular tem 10 m^{2}, e o comprimento é 3 m maior que a largura. **Qual é a largura?** Chame a largura de x: x × (x + 3) = 10.',
        ],
        fig: (() => {
          const m = retaReal(312, 116, 306, -6, 3)
          return desenho(
            640,
            168,
            'Tapete de largura x e comprimento x mais 3, com área 10. Ao lado, a reta com as soluções menos 5, que não serve, e 2, que serve',
            ret(56, 34, 175, 70, { c: 'amareloClaro', b: 'noite', e: 3 }),
            txt(143, 76, '10 m^{2}', { t: 21 }),
            txt(143, 128, 'x + 3', { t: 20 }),
            txt(44, 76, 'x', { t: 20, a: 'end' }),
            txt(465, 24, '(x + 5) × (x − 2) = 0', { t: 21 }),
            m.svg,
            circ(m.em(-5), 116, 8, { c: 'coral', b: 'noite', e: 2 }),
            circ(m.em(2), 116, 8, { c: 'verde', b: 'noite', e: 2 }),
            linhas(m.em(-5) + 8, 66, ['x = −5', 'não é largura'], { t: 17, c: 'coral' }),
            linhas(m.em(2) - 10, 66, ['x = 2', 'serve'], { t: 17, c: 'verde' }),
          )
        })(),
        depois: [
          'A equação é a mesma que x^{2} + 3x − 10 = 0, ou (x + 5)(x − 2) = 0. Um produto só dá zero se um dos fatores for zero: x = −5 ou x = 2. As duas resolvem a conta, mas largura não é negativa. O tapete tem **2 m por 5 m**, e 2 × 5 = 10.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a lata que não existe',
      quem: 'andre',
      diz: 'A conta fechou: eu levei 17 latas, e anoto isso na nota.',
      fig: passos(
        'Os dados da nota e a solução de André em quatro linhas, com a quarta marcada como errada',
        [
          'Eu levei a latas; o colega, b: a + b = 15 e a − b = 19.',
          'Somando: 2a = 34.',
          'a = 17.',
          'Eu levei 17 latas, e anoto isso na nota.',
        ],
        4,
        { dados: 'A nota diz: 15 latas ao todo, e André levou 19 a mais que o colega.' },
      ),
      p: [
        'As linhas 2 e 3 estão certas. Faltou voltar ao enunciado: se André levou 17 de 15 latas, o colega levou 15 − 17 = −2, e não existe lata negativa.',
        'O problema está nos dados, e não na álgebra. Entre quantidades, a diferença **não pode passar da soma**. André precisa conferir o total ou a diferença anotada.',
      ],
    },
    lembre: 'Resolveu? Volte ao enunciado, confira **cada condição** e descarte o que não serve.',
    vez: [
      {
        p: 'Dois fretes somam R$ 380, e um custa R$ 90 a mais que o outro. Ache os dois valores e escreva a conferência das duas condições.',
        linhas: 2,
        r: 'O dobro do maior é 380 + 90 = 470: **R$ 235** e **R$ 145**. Confere: 235 + 145 = 380 e 235 − 145 = 90.',
      },
      {
        p: 'Um canteiro retangular tem 24 m^{2}, e o comprimento é 2 m maior que a largura x. Isso dá (x + 6)(x − 4) = 0. Quais são as duas soluções? Qual é a largura?',
        linhas: 2,
        r: 'x + 6 = 0 dá x = −6; x − 4 = 0 dá x = 4. Largura não é negativa: **4 m**. O comprimento é 6 m, e 4 × 6 = 24.',
      },
      {
        p: 'Júlio comprou caixas com 6 copos cada e mais 5 copos soltos. A nota diz 40 copos. Ele achou 5,83… e anotou 6 caixas. Volte ao enunciado e decida: a nota pode estar certa?',
        linhas: 3,
        r: 'Com 6 caixas seriam 6 × 6 + 5 = 41 copos, e não 40. Com 5 caixas, 35. Caixa é número inteiro, e nenhum serve: **a nota tem algum dado errado**.',
      },
    ],
    jogo: ['intermediario', 'Ele vezes ele dá cem'],
  },
  {
    titulo: 'Bases diferentes e porcentagens de trás para frente',
    assunto: 'Porcentagem',
    ideia:
      'Subir ou descer uma porcentagem é **multiplicar** por um fator. Para descobrir o valor de antes, faça o caminho de volta: **divida** pelo mesmo fator.',
    partes: [
      {
        t: 'Por cento de quê?',
        antes: [
          'O metro quadrado de um piso custava R$ 50. Subiu 10% e, nesta semana, entrou em promoção com 10% de desconto. **Voltou ao preço de antes?**',
        ],
        fig: (() => {
          const coluna = (x: number, v: number, s: string, c: Cor) =>
            ret(x, 150 - v * 2, 62, v * 2, { c, b: 'noite', e: 2 }) +
            txt(x + 31, 142 - v * 2, s, { t: 18 })
          return desenho(
            640,
            176,
            'Colunas de 50, 55 e 49,50 reais, com os fatores 1,1 e 0,9 entre elas. Ao lado, dois aumentos de 5% multiplicados',
            traco(
              [
                [8, 150],
                [338, 150],
              ],
              { e: 3 },
            ),
            coluna(20, 50, 'R$ 50', 'azulClaro'),
            coluna(142, 55, 'R$ 55', 'verdeClaro'),
            coluna(264, 49.5, 'R$ 49,50', 'coralClaro'),
            seta(88, 100, 136, 100),
            txt(112, 90, '× 1,1', { t: 17, c: 'azul' }),
            seta(210, 100, 258, 100),
            txt(234, 90, '× 0,9', { t: 17, c: 'azul' }),
            quadro(370, 14, 262, ['sobe 10%, desce 10%', '1,1 × 0,9 = 0,99'], {
              t: 18,
              fundo: 'coralClaro',
            }),
            quadro(370, 92, 262, ['sobe 5% duas vezes', '1,05 × 1,05 = 1,1025'], {
              t: 18,
              fundo: 'verdeClaro',
            }),
          )
        })(),
        depois: [
          'Não voltou: 10% de 50 são R$ 5, mas 10% de 55 são R$ 5,50. O fator 0,99 deixa **qualquer** preço 1% abaixo. Pelo mesmo motivo, dois aumentos seguidos de 5% num salário não dão 10%. Dão 10,25%, porque o segundo é calculado sobre o salário já aumentado.',
        ],
      },
      {
        t: 'De trás para frente',
        antes: [
          'A conta de luz de Débora veio com a tarifa 20% mais cara e o mesmo consumo: R$ 156. **Quanto ela pagava antes do aumento?**',
        ],
        fig: desenho(
          640,
          160,
          'O valor de antes vezes 1,2 dá 156; dividindo 156 por 1,2 volta a 130. Embaixo, tirar 20% de 156 dá 124,80, que não é o valor de antes',
          cartao(60, 34, 'R$ 130', { w: 130, h: 54, t: 25, c: 'verdeClaro' }),
          txt(125, 22, 'antes', { t: 17 }),
          cartao(330, 34, 'R$ 156', { w: 130, h: 54, t: 25, c: 'azulClaro' }),
          txt(395, 22, 'agora', { t: 17 }),
          seta(200, 48, 320, 48),
          txt(260, 38, '× 1,2', { t: 18, c: 'azul' }),
          seta(320, 74, 200, 74, { b: 'verde' }),
          txt(260, 98, '÷ 1,2', { t: 18, c: 'verde' }),
          linhas(560, 54, ['156 ÷ 1,2', '= 130'], { t: 20 }),
          errado(76, 134, 12),
          txt(98, 140, 'tirar 20% de 156: 156 − 31,20 = 124,80, abaixo dos 130', {
            t: 18,
            a: 'start',
          }),
        ),
        depois: [
          'Se o novo é o antigo × 1,2, o antigo é o novo ÷ 1,2: **R$ 130**. Tirar 20% de 156 não serve, porque o aumento foi calculado sobre a conta **antiga**, que era menor. Débora também chegou lá testando 120 e 130. A divisão vale para qualquer taxa, se você souber a base dela.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o desconto maior',
      quem: 'debora',
      diz: 'A loja A dá 20%, e a loja B, só 5%. Vou comprar na A.',
      fig: passos(
        'Os preços das lojas e a solução de Débora em quatro linhas, com a terceira marcada como errada',
        [
          'Loja A, 20% de desconto. Loja B, 5% de desconto.',
          '20% é quatro vezes 5%.',
          'Desconto maior, preço menor.',
          'Vou comprar na loja A.',
        ],
        3,
        { dados: 'A mesma cadeira custa R$ 280 na loja A e R$ 230 na loja B, sem desconto.' },
      ),
      p: [
        'As porcentagens são de preços diferentes. Na loja A, a cadeira sai por 280 − 56 = R$ 224. Na loja B, por 230 − 11,50 = **R$ 218,50**, mais barata.',
        'Desconto maior só garante preço menor quando a **base é a mesma**, ou seja, quando as duas partem do mesmo preço.',
      ],
    },
    lembre: 'Para desfazer, **divida pelo fator**. Para comparar ofertas, compare o preço final.',
    vez: [
      {
        p: 'Um salário de R$ 2 000 teve dois aumentos seguidos de 10%. Qual é o salário novo? Quantos por cento ele subiu ao todo?',
        onde: 'Salário e aumento:',
        r: '2 000 × 1,1 × 1,1 = 2 000 × 1,21 = **R$ 2 420**. Subiu **21%** ao todo, e não 20%.',
      },
      {
        p: 'Com 25% de desconto, um curso está saindo por R$ 360. Quanto ele custava antes do desconto? Confira a resposta.',
        linhas: 2,
        r: 'O fator do desconto é 0,75, e 360 ÷ 0,75 = **R$ 480**. Confere: 25% de 480 são 120, e 480 − 120 = 360.',
      },
      {
        p: 'O mesmo fone custa R$ 150 na loja X, com 30% de desconto, e R$ 120 na loja Y, com 10%. Onde sai mais barato? A resposta mudaria se o desconto da Y fosse de 15%?',
        linhas: 3,
        r: 'Na X, 150 × 0,7 = 105. Na Y, 120 × 0,9 = 108. Sai mais barato na **X**. Com 15% na Y, 120 × 0,85 = 102: aí **mudaria** para a Y.',
      },
    ],
    jogo: ['basico', 'O preço antes do desconto'],
  },
]
