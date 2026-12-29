import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos das aulas do Arquiteto com as mecânicas novas do grupo 2 (A19 separadores, A23
 * raiz, A28 sistema), com as falas, os números, as previsões e as revisões dos protótipos do canvas
 * de 18/12/2026 (`gen-aulas-arq/a19.py`, `a23.py`, `a28.py`). O `prompt` é a primeira fala do
 * Zappy no momento (depois da previsão); `hints`, a dica do momento; `rever`, a frase do vídeo; a
 * `explanation` da solução e a fala da correção certa da revisão, a fala da festa.
 */
const TEMA_E = '#a51957'
const TEMA_F = '#0b6e8a'
const TEMA_G = '#8a5a00'

/** `PREVER[r]` do protótipo: a pergunta, as opções e a que acontece. */
type Prever = Readonly<{ pergunta: string; opcoes: readonly string[]; certo: number }>
/** `REVISAR[r]` do protótipo: as linhas, a errada, a fala de cada linha e os 3 cartões. */
type Revisar = Readonly<{
  titulo: string
  linhas: readonly string[]
  errada: number
  falasLinhas: readonly string[]
  pergunta: string
  /** Cada cartão: o texto e o porquê (vazio no certo: a fala dele é a festa). */
  cartoes: readonly (readonly [string, string])[]
  certo: number
}>

/** Um momento com o passo do Arquiteto: a previsão na config e na solução, e a revisão. */
function momento(
  m: Readonly<{
    prompt: string
    dica: string
    rever: string
    config: Record<string, unknown>
    solution: Record<string, unknown>
    explanation: string
    prever: Prever
    revisar: Revisar
  }>,
): AulaFaiscaMomento {
  const { prever, revisar, explanation } = m
  return {
    prompt: m.prompt,
    hints: [m.dica],
    rever: m.rever,
    config: {
      ...m.config,
      previsao: { pergunta: prever.pergunta, opcoes: prever.opcoes },
      revisao: {
        titulo: revisar.titulo,
        linhas: revisar.linhas,
        pergunta: revisar.pergunta,
        itens: revisar.cartoes.map(([texto]) => texto),
      },
    } as unknown as FaiscaGameConfig,
    solution: {
      ...m.solution,
      explanation,
      previsao: prever.certo,
      revisao: {
        errada: revisar.errada,
        falasLinhas: revisar.falasLinhas,
        certo: revisar.certo,
        falas: revisar.cartoes.map(([, porque], i) => (i === revisar.certo ? explanation : porque)),
      },
    } as unknown as FaiscaGameSolution,
  }
}

const CERTA_PROBLEMA = 'Esta está certa: é o que o problema diz.'
const DO_ERRO = 'Esta vem do erro de antes. Procure onde ele começou.'
const RESPOSTA_DO_ERRO = 'A resposta vem do erro de antes. Procure onde ele começou.'

// ── A19 · Caixas e separadores ────────────────────────────────────────────────────────────
const OK_19 = 'Isso! 2 separadores em 4 posições: 4 × 3 ÷ 2 = 6 filas.'
const FIM_19 = '15 filas: 2 separadores em 6 posições, 6 × 5 ÷ 2 = 15.'
const A19: readonly [AulaFaiscaMomento, AulaFaiscaMomento] = [
  momento({
    prompt: 'Ponha os 2 separadores na fila: toque num separador e depois numa posição.',
    dica: 'Ponha os 2 separadores. Cada fila diferente é uma distribuição.',
    rever: 'No vídeo: 2 objetos e 2 separadores. Escolher 2 posições em 4: total 6.',
    config: {
      mechanic: 'aula_arq_separadores',
      momento: 1,
      objetos: 2,
      plano: ['Pôr os separadores', 'Listar todas', 'Contar sem listar'],
      tema: TEMA_E,
    },
    solution: {
      mechanic: 'aula_arq_separadores',
      filas: 6,
      registro: [
        {
          certo: 6,
          erros: [
            {
              valor: 12,
              fala: '4 × 3 = 12 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
            },
            {
              valor: 9,
              fala: '3 × 3 = 9 trata os 2 objetos como diferentes. Confira na lista.',
            },
          ],
          outro: 'Faça 4 × 3 e divida por 2. Confira com a lista.',
        },
      ],
    },
    explanation: OK_19,
    prever: {
      pergunta: '2 objetos iguais em 3 caixas. Quantas distribuições?',
      opcoes: ['Menos de 9', '9', 'Mais de 9'],
      certo: 0,
    },
    revisar: {
      titulo: 'A solução de um colega para 2 objetos e 3 caixas',
      linhas: [
        'São 2 objetos iguais e 3 caixas; caixa vazia vale.',
        'Cada objeto escolhe uma caixa: 3 × 3 = 9.',
        'Então são 9 distribuições.',
        'Resposta: 9.',
      ],
      errada: 1,
      falasLinhas: [CERTA_PROBLEMA, '', DO_ERRO, RESPOSTA_DO_ERRO],
      pergunta: 'Como fica a linha 2 certa?',
      cartoes: [
        [
          'Cada objeto escolhe, mas sem caixa vazia: 3 × 2 = 6.',
          'Dá 6 por acaso: 3 × 2 ainda trata os objetos como diferentes, e caixa vazia vale.',
        ],
        [
          '3 × 3 = 9, e mais 3 filas com caixa vazia: 12.',
          'Os objetos são iguais: 1 na caixa 1 e 1 na caixa 2 é uma fila só, não duas.',
        ],
        ['Objetos iguais: escolher 2 posições em 4 para os separadores, 4 × 3 ÷ 2 = 6.', ''],
      ],
      certo: 2,
    },
  }),
  momento({
    prompt: 'Agora 4 objetos e 6 posições. Monte uma fila com os 2 separadores.',
    dica: 'Cada fila é uma escolha de 2 posições em 6 para os separadores.',
    rever: 'No vídeo: 3 objetos, 2 separadores, 2 posições em 5: total 10.',
    config: {
      mechanic: 'aula_arq_separadores',
      momento: 2,
      objetos: 4,
      plano: ['Pôr os separadores', 'Contar as filas'],
      tema: TEMA_E,
    },
    solution: {
      mechanic: 'aula_arq_separadores',
      filas: 15,
      registro: [
        {
          certo: 15,
          erros: [
            {
              valor: 30,
              fala: '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
            },
            {
              valor: 81,
              fala: '3 × 3 × 3 × 3 trata os objetos como diferentes. Aqui eles são iguais.',
            },
            {
              valor: 3,
              fala: 'Caixa vazia vale: a fila 4, 0, 0 também conta. 3 é sem caixa vazia.',
            },
            { valor: 6, fala: '6 era com 2 objetos, em 4 posições. Agora são 6 posições.' },
            {
              valor: 10,
              fala: '10 seria com 3 objetos, em 5 posições. Agora são 6 posições.',
            },
            { valor: 36, fala: '6 × 6 deixa os 2 separadores na mesma posição. Não pode.' },
          ],
          outro: 'São 6 posições. Escolha 2 para os separadores: 6 × 5, e divida por 2.',
        },
      ],
      realce: [{ lacuna: 0, valor: 3, marca: 'vazia' }],
    },
    explanation: FIM_19,
    prever: {
      pergunta: 'De 2 para 4 objetos. As distribuições...',
      opcoes: ['Dobram', 'Mais que dobram', 'Menos que dobram'],
      certo: 1,
    },
    revisar: {
      titulo: 'Outra solução, para 4 objetos e 3 caixas',
      linhas: [
        'São 4 objetos iguais e 3 caixas; caixa vazia vale.',
        'Fila: 4 objetos e 2 separadores, 6 posições.',
        'Separador na ponta ou colado deixa caixa vazia: corta.',
        'Sem essas filas, sobram 3. Resposta: 3.',
      ],
      errada: 2,
      falasLinhas: [
        CERTA_PROBLEMA,
        'Esta está certa: 3 caixas pedem 2 separadores, e 4 + 2 = 6.',
        '',
        RESPOSTA_DO_ERRO,
      ],
      pergunta: 'O que está errado na linha 3?',
      cartoes: [
        ['O problema deixa caixa vazia: essas filas valem. 6 × 5 ÷ 2 = 15.', ''],
        [
          'Caixa vazia só vale no meio, não na ponta.',
          'Vale em qualquer caixa: a fila 0, 0, 4 também é uma distribuição.',
        ],
        [
          'Precisa reservar 1 objeto por caixa antes.',
          'Reservar é para quando nenhuma caixa pode ficar vazia. Aqui pode.',
        ],
      ],
      certo: 0,
    },
  }),
]

// ── A23 · O lado do quadrado ──────────────────────────────────────────────────────────────
const OK_23 = 'Isso! 12 × 12 = 144, e 12 não é negativo: √144 = 12.'
const FIM_23 = '√196 = 14: 14 × 14 = 196, exato.'
/**
 * O erro do vídeo (a metade) e o porquê de outro número. O protótipo também explica a área (144),
 * mas o teclado do lado aceita só 2 algarismos: a área não chega a ser digitada.
 */
const lado = (area: number, metade: string) => ({
  erros: [{ valor: area / 2, fala: metade }],
  outro: 'O lado é quantos quadradinhos tem uma fila. Conte a de cima.',
})
const ladoErrado = (area: number) =>
  `Com lado {n} seriam {n} × {n} = {q}, não ${area}. Conte a fila de cima.`
const REALCE_FILA = [{ lacuna: 0, marca: 'fila' }]
const A23: readonly [AulaFaiscaMomento, AulaFaiscaMomento] = [
  momento({
    prompt: 'Monte um quadrado de 144 quadradinhos: toque em + borda, ou arraste o canto.',
    dica: 'A raiz de 144 é o lado do quadrado com 144 quadradinhos.',
    rever: 'No vídeo: 12 ao quadrado é 144; a raiz principal é não negativa.',
    config: {
      mechanic: 'aula_arq_raiz',
      momento: 1,
      area: 144,
      plano: ['Montar 144', 'Ler o lado', 'Raiz principal'],
      tema: TEMA_F,
    },
    solution: {
      mechanic: 'aula_arq_raiz',
      lado: 12,
      registro: [
        { certo: 12, ...lado(144, '144 ÷ 2 = 72 é a metade, não o lado. 72 × 72 = 5.184.') },
      ],
      ladoErrado: ladoErrado(144),
      negativa:
        '−12 × −12 também dá 144, mas a raiz principal não é negativa. E um lado não mede −12.',
      realce: REALCE_FILA,
    },
    explanation: OK_23,
    prever: {
      pergunta: 'Um quadrado com 144 quadradinhos. O lado tem 72?',
      opcoes: ['Tem 72', 'Bem menos', 'Bem mais'],
      certo: 1,
    },
    revisar: {
      titulo: 'A solução de um colega para √144',
      linhas: [
        'Quero o lado de um quadrado com 144 quadradinhos.',
        'Raiz é a metade: 144 ÷ 2 = 72.',
        'Então o lado do quadrado é 72.',
        'Resposta: √144 = 72.',
      ],
      errada: 1,
      falasLinhas: [
        'Esta está certa: a raiz de 144 é o lado desse quadrado.',
        '',
        DO_ERRO,
        RESPOSTA_DO_ERRO,
      ],
      pergunta: 'Como fica a linha 2 certa?',
      cartoes: [
        [
          'Raiz é a metade da metade: 144 ÷ 4 = 36.',
          '36 × 36 = 1.296, bem mais que 144. Confira: lado vezes lado.',
        ],
        ['Raiz é o número que vezes ele mesmo dá 144: 12 × 12.', ''],
        [
          'Também −12 × −12 = 144, então a raiz é −12.',
          'A raiz principal não é negativa. E um lado não mede −12.',
        ],
      ],
      certo: 1,
    },
  }),
  momento({
    prompt: 'Agora 196 quadradinhos. Monte o quadrado e leia o lado.',
    dica: 'Cresça o quadrado até 196 e conte o lado.',
    rever: 'No vídeo: a raiz é o lado do quadrado. Confira lado × lado.',
    config: {
      mechanic: 'aula_arq_raiz',
      momento: 2,
      area: 196,
      plano: ['Montar 196', 'Ler o lado'],
      tema: TEMA_F,
    },
    solution: {
      mechanic: 'aula_arq_raiz',
      lado: 14,
      registro: [
        { certo: 14, ...lado(196, '196 ÷ 2 = 98 é a metade, não o lado. 98 × 98 = 9.604.') },
      ],
      ladoErrado: ladoErrado(196),
      realce: REALCE_FILA,
    },
    explanation: FIM_23,
    prever: {
      pergunta: 'De 144 para 196 quadradinhos. O lado cresce 52?',
      opcoes: ['Cresce 52', 'Cresce pouco'],
      certo: 1,
    },
    revisar: {
      titulo: 'Outra solução, para √196',
      linhas: [
        'Quero o lado de um quadrado com 196 quadradinhos.',
        '10 × 10 = 100 e 20 × 20 = 400: fica entre 10 e 20.',
        '196 fica perto de 13 × 13 = 169: o lado é 13.',
        'Resposta: √196 = 13.',
      ],
      errada: 2,
      falasLinhas: [
        'Esta está certa: a raiz de 196 é o lado desse quadrado.',
        'Esta está certa: 100 < 196 < 400, então o lado fica entre 10 e 20.',
        '',
        RESPOSTA_DO_ERRO,
      ],
      pergunta: 'O que está errado na linha 3?',
      cartoes: [
        [
          'Deveria ser o mais perto de 225: lado 15.',
          '15 × 15 = 225, também não é 196. Perto não basta: precisa dar 196.',
        ],
        [
          'Nada: 13 é uma boa aproximação.',
          'A pergunta pede o valor exato. 13 × 13 = 169: faltam 27 quadradinhos.',
        ],
        ['Perto não basta: 14 × 14 = 196 exato, então o lado é 14.', ''],
      ],
      certo: 2,
    },
  }),
]

// ── A28 · Duas relações em barras ─────────────────────────────────────────────────────────
const OK_28 = 'Isso! Inteiro 11, reduzido 6: 22 + 6 = 28 e 11 + 6 = 17.'
const FIM_28 = 'Inteiro 13, reduzido 8: 26 + 8 = 34 e 13 + 8 = 21.'
/** O registro do inteiro e do reduzido, com os erros do protótipo (`digitado`). */
function registroSistema(i: number, r: number) {
  const s1 = 2 * i + r
  const s2 = i + r
  return [
    {
      certo: i,
      erros: [
        { valor: s1 + s2, fala: `Tire, não some: sobra ${s1} − ${s2}.` },
        {
          valor: Math.floor(s1 / 3),
          fala: `Dividir ${s1} por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.`,
        },
        { valor: s1 / 2, fala: `${s1} ÷ 2 trata o reduzido como um inteiro. Olhe o que sobrou.` },
        { valor: s2, fala: `${s2} é a 2ª barra toda: inteiro mais reduzido.` },
      ],
      outro: `Olhe o que sobrou na 1ª barra: ${s1} menos ${s2}.`,
    },
    {
      certo: r,
      erros: [
        { valor: s2, fala: `${s2} é o inteiro mais o reduzido juntos. Tire o inteiro.` },
        { valor: i, fala: `${i} é o inteiro. O reduzido é o resto da 2ª barra.` },
        { valor: s2 + i, fala: `Tire, não some: ${s2} − ${i}.` },
      ],
      outro: `Na 2ª barra: inteiro + reduzido = ${s2}. Tire o ${i}.`,
    },
  ]
}
/** O que treme em cada erro, como no protótipo (`tremer`). */
function realceSistema(i: number, r: number) {
  const s1 = 2 * i + r
  const s2 = i + r
  return [
    { lacuna: 0, valor: s1 + s2, marca: 'sobra' },
    { lacuna: 0, valor: Math.floor(s1 / 3), marca: 'b1' },
    { lacuna: 0, valor: s1 / 2, marca: 'b1' },
    { lacuna: 0, valor: s2, marca: 'b2' },
    { lacuna: 0, marca: 'sobra' },
    { lacuna: 1, valor: s2, marca: 'b2' },
    { lacuna: 1, valor: i, marca: 'b2' },
    { lacuna: 1, valor: s2 + i, marca: 'b2' },
    { lacuna: 1, marca: 'b2' },
  ]
}
const CERTA_RELACOES = 'Esta está certa: são as duas relações do problema.'
const A28: readonly [AulaFaiscaMomento, AulaFaiscaMomento] = [
  momento({
    prompt:
      '2 inteiros e 1 reduzido custam 28; 1 inteiro e 1 reduzido, 17. Leve a 2ª barra até a 1ª.',
    dica: 'Leve a 2ª barra até a 1ª: a parte igual some e sobra 1 inteiro.',
    rever: 'No vídeo: subtraia as duas relações: resta um ingresso inteiro, de valor 11.',
    config: {
      mechanic: 'aula_arq_sistema',
      momento: 1,
      inteiro: 11,
      reduzido: 6,
      plano: ['Tirar a 2ª da 1ª', 'Achar o inteiro', 'Achar o reduzido'],
      tema: TEMA_G,
    },
    solution: {
      mechanic: 'aula_arq_sistema',
      registro: registroSistema(11, 6),
      realce: realceSistema(11, 6),
    },
    explanation: OK_28,
    prever: {
      pergunta: 'Tirando a 2ª barra da 1ª, o que sobra?',
      opcoes: ['1 inteiro', '1 reduzido', 'Nada'],
      certo: 0,
    },
    revisar: {
      titulo: 'A solução de um colega para 28 e 17',
      linhas: [
        '2 inteiros + 1 reduzido = 28; 1 inteiro + 1 reduzido = 17.',
        'Na 1ª são 3 ingressos: 28 ÷ 3 dá uns 9 cada.',
        'Na 2ª: 9 + 8 = 17, então o reduzido é 8.',
        'Resposta: o inteiro custa 9.',
      ],
      errada: 1,
      falasLinhas: [CERTA_RELACOES, '', DO_ERRO, RESPOSTA_DO_ERRO],
      pergunta: 'Como fica a linha 2 certa?',
      cartoes: [
        [
          '28 ÷ 3 = 9 e sobra 1: o 1 vai para o reduzido.',
          'Ainda supõe 3 preços quase iguais. O reduzido custa menos que o inteiro.',
        ],
        [
          'Os 3 ingressos são diferentes: 28 ÷ 2 = 14.',
          'Dividir por 2 também mistura os preços. Compare as duas barras.',
        ],
        ['Os preços não são iguais: tire a 2ª da 1ª, 28 − 17 = 11.', ''],
      ],
      certo: 2,
    },
  }),
  momento({
    prompt: 'Agora 34 e 21. Tire a 2ª da 1ª e ache os dois preços.',
    dica: 'Tire a 2ª da 1ª: o que sobra é 1 inteiro.',
    rever: 'No vídeo: confira o mesmo par de valores nas duas condições.',
    config: {
      mechanic: 'aula_arq_sistema',
      momento: 2,
      inteiro: 13,
      reduzido: 8,
      plano: ['Tirar a 2ª da 1ª', 'Inteiro e reduzido'],
      tema: TEMA_G,
    },
    solution: {
      mechanic: 'aula_arq_sistema',
      registro: registroSistema(13, 8),
      realce: realceSistema(13, 8),
    },
    explanation: FIM_28,
    prever: {
      pergunta: 'Agora 34 e 21. A conta 34 − 21 ainda dá o inteiro?',
      opcoes: ['Ainda dá', 'Não dá mais'],
      certo: 0,
    },
    revisar: {
      titulo: 'Outra solução, para 34 e 21',
      linhas: [
        '2 inteiros + 1 reduzido = 34; 1 inteiro + 1 reduzido = 21.',
        'Testei inteiro 15 e reduzido 4: 15 + 15 + 4 = 34.',
        'Deu 34, então serve: inteiro 15, reduzido 4.',
        'Resposta: o inteiro custa 15.',
      ],
      errada: 2,
      falasLinhas: [
        CERTA_RELACOES,
        'Esta conta está certa: 15 + 15 + 4 = 34.',
        '',
        RESPOSTA_DO_ERRO,
      ],
      pergunta: 'O que está errado na linha 3?',
      cartoes: [
        ['Faltou a 2ª relação: 15 + 4 = 19, não 21. Esse par não serve.', ''],
        [
          'Nada: se deu 34, o par serve.',
          'Deu 34 na 1ª, mas na 2ª dá 15 + 4 = 19. As duas precisam valer.',
        ],
        [
          'Faltou testar mais preços na 1ª relação.',
          'Muitos pares dão 34 na 1ª. Só a 2ª separa o par certo.',
        ],
      ],
      certo: 0,
    },
  }),
]

/** Os dois momentos das aulas do Arquiteto com as mecânicas novas do grupo 2 (A19 separadores, A23 raiz, A28 sistema). */
export const Q2_AULAS: AulasFaiscaDoGrupo = { 19: A19, 23: A23, 28: A28 }
