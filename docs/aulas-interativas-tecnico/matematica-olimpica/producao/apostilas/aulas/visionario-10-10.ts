import type { AulaDoAluno } from '../modelo'
import { circ, desenho, ret, seta, txt } from '../pecas'
import { alturaDaSolucao, quadro, solucao } from '../pecas-avancadas'

const D = 'dede-visionario' as const

/** Quadrado de azulejos montado em camadas em L: a última camada pode ganhar cor. */
const painel = (x: number, y: number, n: number, l: number, cor: (camada: number) => string) =>
  Array.from({ length: n * n }, (_, i) => {
    const [c, li] = [i % n, Math.floor(i / n)]
    return ret(x + c * l, y + (n - 1 - li) * l, l, l, {
      c: cor(Math.max(c, li) + 1),
      b: 'papel',
      e: 2,
      r: 2,
    })
  }).join('')
const tons = ['azul', 'azulClaro']

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Passar de exemplos para uma prova',
    assunto: 'Indução',
    ideia:
      'Exemplos sugerem; não provam. Na prova por indução, a **base** mostra que a afirmação começa certa e o **passo** mostra que ela passa de um número para o seguinte.',
    partes: [
      {
        t: 'O painel de azulejos',
        antes: [
          'Debinha monta um painel quadrado em camadas: 1 azulejo, depois 3, depois 5. As somas dão 1, 4, 9, 16, 25: sempre um quadrado. **Isso vale para 100 camadas também?**',
        ],
        fig: desenho(
          640,
          200,
          'Quadrado de lado 5 em camadas alternadas e, ao lado, um quadrado de lado k que ganha dois braços de k azulejos e um canto',
          painel(40, 12, 5, 32, (c) => tons[c % 2]!),
          txt(120, 194, '1 + 3 + 5 + 7 + 9 = 5^{2}', { t: 18 }),
          ret(380, 44, 128, 128, { c: 'azulClaro', b: 'noite', e: 2 }),
          txt(444, 116, 'k × k', { t: 22 }),
          ret(380, 12, 128, 32, { c: 'amareloClaro', b: 'noite', e: 2 }),
          txt(444, 35, 'k', { t: 20 }),
          ret(508, 44, 32, 128, { c: 'amareloClaro', b: 'noite', e: 2 }),
          txt(524, 115, 'k', { t: 20 }),
          ret(508, 12, 32, 32, { c: 'coralClaro', b: 'noite', e: 2 }),
          txt(524, 35, '1', { t: 20 }),
          txt(460, 194, 'k^{2} + 2k + 1 = (k + 1)^{2}', { t: 18 }),
        ),
        depois: [
          'Conferir até 5 não basta: 3 + 5 = 8 também é soma de ímpares seguidos e não é quadrado. O que convence é a camada nova: ela abraça o quadrado de lado k com dois braços de k e um canto. São 2k + 1 azulejos, e o lado vira k + 1, **qualquer que seja k**.',
        ],
      },
      {
        t: 'Duas provas para a pirâmide de latas',
        antes: [
          'Na gincana, a pirâmide tem 1 lata no topo, 2 na fileira seguinte e n na base. **Quantas latas há em n fileiras?**',
        ],
        fig: desenho(
          640,
          186,
          'À esquerda, a pirâmide de latas somada com uma cópia de cabeça para baixo. À direita, a base e o passo da indução',
          ...Array.from({ length: 4 }, (_, l) =>
            Array.from({ length: 5 }, (_, c) =>
              circ(40 + c * 34, 34 + l * 32, 13, {
                c: c <= l ? 'azul' : 'amareloClaro',
                b: 'noite',
                e: 1.8,
              }),
            ).join(''),
          ),
          txt(108, 172, '2S = n(n + 1)', { t: 19 }),
          quadro(270, 18, 340, ['Base: n = 1', '1 lata, e 1 × 2 ÷ 2 = 1'], {
            t: 17,
            fundo: 'verdeClaro',
          }),
          seta(440, 82, 440, 104, { b: 'noite' }),
          quadro(
            270,
            108,
            340,
            ['Passo: some a fileira k + 1', 'k(k + 1) ÷ 2 + (k + 1) = (k + 1)(k + 2) ÷ 2'],
            {
              t: 16,
              fundo: 'azulClaro',
            },
          ),
        ),
        depois: [
          '**Dedé** somou a pirâmide com uma cópia virada: cada fileira fica com n + 1 latas. **Debinha** provou por indução. O emparelhamento explica de onde sai {{n(n + 1)|2}}, mas pede uma soma que forme pares iguais. A indução precisa da fórmula pronta, e serve para muitas afirmações.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o passo sem a base',
      quem: D,
      diz: 'Cada rodada vale o dobro do número dela. A soma até n é n² + n + 1, e eu provei.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 6,
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada',
        solucao(
          10,
          2,
          620,
          [
            'Suponho que a soma até a rodada k é k^{2} + k + 1.',
            'Somo a rodada k + 1, que vale 2k + 2: dá k^{2} + 3k + 3.',
            '(k + 1)^{2} + (k + 1) + 1 também dá k^{2} + 3k + 3.',
            'Logo, a fórmula vale para todo n.',
          ],
          { t: 16, errada: 4 },
        ),
      ),
      p: [
        'As três primeiras linhas estão certas: o passo funciona. Falta a **base**. Com uma rodada, a soma é 2, e a fórmula dá 1 + 1 + 1 = 3. Sem o primeiro elo, a corrente não começa.',
        'Com n² + n, a base confere (1 + 1 = 2) e o passo também. Aí, sim, vale para todo n.',
      ],
    },
    lembre:
      'Base: confira o primeiro caso. Passo: suponha que vale para k e **mostre** que vale para k + 1.',
    vez: [
      {
        p: 'Um painel quadrado tem lado 12. Quantos azulejos tem a próxima camada em L? E quantos azulejos o painel tem depois dela?',
        onde: 'Camada e total:',
        r: '2 × 12 + 1 = **25** azulejos na camada. O painel fica com 13² = **169**.',
      },
      {
        p: 'Quanto dá 1 + 2 + 3 + … + 60? E 31 + 32 + … + 60?',
        linhas: 2,
        r: 'Até 60: {{60 × 61|2}} = **1 830**. Até 30: {{30 × 31|2}} = 465. De 31 a 60: 1 830 − 465 = **1 365**.',
      },
      {
        p: 'Prove por indução: 2 + 4 + 6 + … + 2n = n(n + 1), para todo n inteiro positivo.',
        linhas: 5,
        onde: 'Prova:',
        r: '**Base:** para n = 1, a soma é 2, e 1 × 2 = 2. **Passo:** suponha 2 + 4 + … + 2k = k(k + 1). Somando 2(k + 1): k(k + 1) + 2(k + 1) = (k + 1)(k + 2), que é a fórmula para k + 1. Logo, vale para todo n inteiro positivo.',
      },
    ],
    jogo: ['avancado', 'Base e passagem para o sucessor'],
  },
]
