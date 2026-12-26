import type { AulaDoAluno } from '../modelo'
import { type Cor, caminho, circ, desenho, ret, rosto, traco, txt } from '../pecas'

/** Cobrinha de massinha, do rabo (x) à cabeça. */
const cobrinha = (x: number, y: number, w: number, c: Cor, clara: Cor) =>
  caminho(`M${x} ${y} H${x + w - 26}`, { b: 'noite', e: 34 }) +
  caminho(`M${x} ${y} H${x + w - 26}`, { b: c, e: 28 }) +
  Array.from({ length: Math.floor((w - 60) / 46) }, (_, i) =>
    circ(x + 24 + i * 46, y, 6, { c: clara }),
  ).join('') +
  circ(x + w - 24, y, 25, { c, b: 'noite', e: 3 }) +
  circ(x + w - 16, y - 7, 4.5, { c: 'noite' }) +
  caminho(`M${x + w - 24} ${y + 9} q8 7 16 0`, { b: 'noite', e: 3 })
const partida = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { b: 'azul', e: 5, tracejado: true },
  )
const blocos = (x: number, y: number, n: number, l: number, cor: (i: number) => Cor) =>
  Array.from({ length: n }, (_, i) =>
    ret(x + i * l, y, l, 34, { c: cor(i), b: 'noite', e: 3, r: 5 }),
  ).join('')
const ROSA = ['#e87aa4', '#f9cfe0'] as const
const AZUL = ['#4f8df5', '#c9dafc'] as const

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Comparar com o mesmo começo',
    assunto: 'Medir',
    ideia: 'Para comparar, as duas começam na mesma linha.',
    partes: [
      {
        t: 'Começar na mesma linha',
        antes: ['Debinha fez a cobrinha rosa. Dedé fez a azul. **Qual é a mais comprida?**'],
        fig: desenho(
          640,
          250,
          'Em cima, a cobrinha rosa começa mais à frente que a azul. Embaixo, as duas começam na mesma linha e a azul vai mais longe',
          cobrinha(230, 34, 300, ...ROSA),
          cobrinha(60, 90, 400, ...AZUL),
          partida(48, 130, 250),
          cobrinha(64, 160, 300, ...ROSA),
          cobrinha(64, 218, 400, ...AZUL),
        ),
        depois: ['Na mesma linha, a gente vê: a azul vai mais longe.'],
      },
      {
        t: 'Medir com blocos iguais',
        antes: ['Quantos blocos cabem em cada cobrinha? Conte com o dedo.'],
        fig: desenho(
          640,
          250,
          'A cobrinha rosa com 3 blocos embaixo e a azul com 4 blocos embaixo; o quarto bloco é amarelo',
          cobrinha(54, 34, 300, ...ROSA),
          blocos(40, 66, 3, 105, () => 'papel'),
          cobrinha(54, 156, 405, ...AZUL),
          blocos(40, 188, 4, 105, (i) => (i === 3 ? 'amarelo' : 'papel')),
          txt(480, 92, '3', { t: 46, f: 'titulo' }),
          txt(560, 214, '4', { t: 46, f: 'titulo' }),
        ),
        depois: ['A azul tem 1 bloco a mais.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'debinha-crianca',
      diz: 'A minha cobrinha está lá na frente. Então ela é a mais comprida!',
      fig: desenho(
        640,
        130,
        'A cobrinha rosa começa na frente, mas é mais curta que a azul',
        rosto('debinha-crianca', 590, 36, 30),
        rosto('dede-crianca', 590, 98, 30, 'azulClaro'),
        cobrinha(250, 36, 280, ...ROSA),
        cobrinha(40, 98, 400, ...AZUL),
      ),
      p: ['Ela só começou mais à frente. Ponha as duas na mesma linha e olhe de novo.'],
    },
    lembre: 'Mesma linha primeiro. Depois, olhe até onde cada uma vai.',
    vez: [
      {
        p: 'Aponte para a fita mais comprida.',
        fig: desenho(
          640,
          120,
          'Fita verde com 3 partes e fita rosa com 5 partes, começando na mesma linha',
          partida(40, 0, 120),
          ret(52, 14, 270, 34, { c: 'verde', b: 'noite', e: 3, r: 6 }),
          ret(52, 72, 450, 34, { c: ROSA[0], b: 'noite', e: 3, r: 6 }),
        ),
        linhas: 0,
        r: '**A fita rosa**. As duas começam na mesma linha, e ela vai mais longe.',
      },
      {
        p: 'Quantos blocos a fita de baixo tem a mais?',
        fig: desenho(
          640,
          190,
          'Fita azul com 3 blocos e fita amarela com 5 blocos',
          ret(40, 6, 300, 30, { c: 'azul', b: 'noite', e: 3, r: 6 }),
          blocos(40, 42, 3, 100, () => 'papel'),
          ret(40, 104, 500, 30, { c: 'amarelo', b: 'noite', e: 3, r: 6 }),
          blocos(40, 140, 5, 100, () => 'papel'),
        ),
        linhas: 0,
        r: '**2 blocos a mais**. Conte só os que passam da outra.',
      },
    ],
    jogo: ['basico', 'Qual cobrinha é maior?'],
  },
]
