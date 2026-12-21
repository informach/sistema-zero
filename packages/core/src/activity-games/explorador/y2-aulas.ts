import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { type PassoRea, reaConfig, reaSolucao, temaRealizador } from './rr-comum'

/**
 * Os dois momentos das aulas do Realizador com as mecânicas novas do grupo y2, com as falas, os
 * números, as previsões e as situações dos protótipos do canvas de 19/12/2026
 * (`gen-aulas-rea/r06.py`, `r10.py`, `r14.py`). As três são brinquedos NOVOS (sem base no
 * Visionário, no Arquiteto ou no Inventor):
 *
 * - R06 (nova; ideia do C10 do Construtor): `aula_rea_caminhos` com `passaPor` (M1) e o mapa de
 *   somas (M2).
 * - R10 (nova; ideia do C10 do Construtor): `aula_rea_caminhos`, o caminho e o mapa de somas.
 * - R14 (nova; ideia do C02 do Construtor): `aula_rea_duracao`.
 *
 * O `prompt` é a primeira fala do Zappy no momento (depois da previsão); `hints`, a dica do
 * momento; `rever`, a frase do vídeo; a `explanation` da solução e a fala da razão certa da
 * situação, a fala da festa (no momento 1, `MSG.ok`; no momento 2, `MSG.fim`).
 */

/** Um momento: os textos, a config e a solução do brinquedo, mais o passo do Realizador. */
function momento(
  aula: number,
  textos: Readonly<{ prompt: string; hint: string; rever: string; festa: string }>,
  config: Record<string, unknown>,
  solution: Record<string, unknown>,
  passo: PassoRea,
): AulaFaiscaMomento {
  return {
    prompt: textos.prompt,
    hints: [textos.hint],
    rever: textos.rever,
    config: {
      ...config,
      tema: temaRealizador(aula),
      ...reaConfig(passo),
    } as unknown as FaiscaGameConfig,
    solution: {
      ...solution,
      explanation: textos.festa,
      ...reaSolucao(passo, textos.festa),
    } as unknown as FaiscaGameSolution,
  }
}

const SOME_ENTRADAS = 'Some as duas entradas: a de baixo e a da esquerda.'
const UMA_ENTRADA = (v: number) =>
  `${v} é só uma entrada. Some as duas: a de baixo e a da esquerda.`
const PRODUTO = (a: number, b: number) =>
  `${a} × ${b} não conta caminhos: cada caminho chega por uma entrada. Some.`

// ── R06 · Passar ou não por (1,1) ─────────────────────────────────────────────────────────────
const OK_06 = 'Isso! Passam 4 por (1,1), de 6 caminhos: 2 evitam o ponto.'
const FIM_06 = 'Isso! 15 caminhos de 6 passos chegam à estrela.'
const R06_M1: PassoRea = {
  prever: {
    perg: 'De (0,0) a (2,2), só → ou ↑: todos os caminhos passam por (1,1)?',
    ops: ['Todos passam', 'Nem todos'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Um entregador vai 2 quadras a leste e 2 ao norte, sem voltar. A esquina do meio está em obras. Quantos trajetos a evitam?',
    metodos: [
      {
        t: 'Seguir o desvio que o aplicativo mostrar',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos trajetos evitam a esquina.',
      },
      {
        t: 'Total menos os que passam: 6 − 2 × 2',
        fala: 'É a mesma matemática da aula: 6 trajetos, 2 × 2 = 4 passam pela obra. Evitam 2.',
      },
      {
        t: 'Nenhum: todo trajeto cruza o meio',
        fala: 'Nem todos cruzam o meio: pela borda, leste, leste, norte, norte desvia da obra.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que são 2 trajetos?',
    razoes: [
      {
        t: 'Porque a obra fica bem no meio do caminho.',
        porque: 'A posição sozinha não conta trajetos. A conta é total menos os que passam: 6 − 4.',
      },
      {
        t: 'Porque metade dos trajetos desvia.',
        porque: 'Não é metade: dos 6, só 2 desviam. Com a obra em outra esquina, o número muda.',
      },
      { t: 'Cada trajeto passa ou não pela obra: 6 − 4 = 2, sem contar duas vezes.', porque: '' },
    ],
    certa: 2,
  },
}
const R06_M2: PassoRea = {
  prever: {
    perg: 'Antes, 2 → e 2 ↑ davam 6 caminhos. Com 4 → e 2 ↑, quantos são?',
    ops: ['Até 8', 'Entre 9 e 12', 'Mais de 12'],
    certo: 2,
  },
  situacao: {
    contexto:
      'Um time vai jogar 6 partidas. De quantas maneiras pode terminar com exatamente 2 vitórias e 4 derrotas, em qualquer ordem?',
    metodos: [
      {
        t: 'Como na malha: 4 de um tipo e 2 do outro',
        fala: 'É a mesma matemática da aula: cada ordem é um caminho de 4 → e 2 ↑. São 15 maneiras.',
      },
      {
        t: 'Multiplicar: 4 × 2 = 8',
        fala: '4 × 2 não conta as ordens: as 2 vitórias podem cair em 15 pares de jogos diferentes.',
      },
      {
        t: 'Ver o resultado da temporada passada',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas ordens são possíveis.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dá para confiar em 15?',
    razoes: [
      {
        t: 'Porque 6 partidas dão sempre 15 ordens.',
        porque: 'Não sempre: com 3 vitórias e 3 derrotas, as mesmas 6 partidas dão 20 ordens.',
      },
      {
        t: 'Porque o time costuma ganhar 1 em cada 3 jogos.',
        porque: 'Isso é o histórico do time, não a conta. A pergunta é quantas ordens existem.',
      },
      { t: 'Cada ordem é um caminho de 4 → e 2 ↑ na malha: são os 15 da aula.', porque: '' },
    ],
    certa: 2,
  },
}

// ── R10 · O mapa dos caminhos ────────────────────────────────────────────────────────────────
const OK_10 = 'Isso! 10 caminhos chegam à estrela: 3 para a direita e 2 para cima.'
const FIM_10 = 'Isso! 15 caminhos chegam à estrela.'
const R10_M1: PassoRea = {
  prever: {
    perg: 'Todo caminho até a estrela tem 5 passos. Quantos caminhos diferentes existem?',
    ops: ['5, um por passo', 'Mais que 5'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Numa pizzaria, você escolhe 2 coberturas diferentes entre 5. Quantas pizzas de 2 coberturas dá para montar?',
    metodos: [
      {
        t: 'Escolher 2 lugares entre 5: C(5,2)',
        fala: 'É a mesma matemática da aula: como os 2 passos para cima entre 5. C(5,2) = 10 pizzas.',
      },
      {
        t: 'Multiplicar 5 × 4',
        fala: '5 × 4 = 20 conta cada pizza duas vezes: tomate com milho é a mesma que milho com tomate.',
      },
      {
        t: 'Pedir a sugestão do garçom',
        fala: 'Faz sentido na pizzaria, mas não responde: a sugestão não diz quantas pizzas existem.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que garante as 10 pizzas?',
    razoes: [
      {
        t: 'Cada cobertura combina com 4, e 5 × 4 dá o total.',
        porque: '5 × 4 conta cada pizza 2 vezes, uma em cada ordem: 20 ÷ 2 = 10.',
      },
      { t: 'A ordem não importa: é escolher 2 lugares em 5, como os passos.', porque: '' },
      {
        t: 'São 5 coberturas, então dá 5 pizzas.',
        porque:
          'Isso confunde o tamanho com a contagem: cada pizza usa 2 coberturas, e as duplas são 10.',
      },
    ],
    certa: 1,
  },
}
const R10_M2: PassoRea = {
  prever: {
    perg: 'Agora são 4 para a direita, e não 3. Os 10 caminhos passam a ser…',
    ops: ['11, só um a mais', 'Bem mais que 11'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Numa semana de 6 dias de trabalho, cada pessoa escolhe 2 dias de folga. De quantas formas dá para escolher?',
    metodos: [
      {
        t: 'Folgar nos dias de menos movimento',
        fala: 'Faz sentido no trabalho, mas não responde: a pergunta é quantas escolhas existem.',
      },
      {
        t: 'Escolher 2 dias entre 6: C(6,2)',
        fala: 'É a mesma matemática da aula: 2 dias entre 6, como 2 passos para cima entre 6. São 15.',
      },
      {
        t: 'Multiplicar 6 dias × 2 folgas',
        fala: '6 × 2 = 12 não conta pares de dias: cada escolha é uma dupla de dias entre os 6.',
      },
    ],
    metodoCerto: 1,
    perg: 'Por que confiar em 15 formas?',
    razoes: [
      {
        t: 'A folga ocupa 2 dos 6 dias: 6 − 2 = 4 formas.',
        porque: '4 são os dias de trabalho, não as escolhas. Isso confunde tamanho com contagem.',
      },
      {
        t: 'Um dia a mais dá 1 forma a mais: de 5 para 6 dias, 10 vira 11.',
        porque: 'O dia novo faz par com cada um dos 5 dias antigos: 10 + 5 = 15, não 11.',
      },
      { t: 'Listando: o 1º dia faz par com 5, o 2º com mais 4… 5+4+3+2+1 = 15.', porque: '' },
    ],
    certa: 2,
  },
}

// ── R14 · Quanto dura? ───────────────────────────────────────────────────────────────────────
const OK_14 = 'Isso! 40 + 60 + 10 = 110 minutos, de 8h20 até 10h10.'
const FIM_14 = '100 minutos! 30 até as 9h, mais 60, mais 10.'
const HORA_100 = 'Isso conta a hora como 100 minutos. Uma hora tem 60.'
const TRES_TRECHOS = 'Some os três trechos da linha.'
const R14_M1: PassoRea = {
  prever: {
    perg: 'De 8h20 até 10h10: dura mais ou menos que 2 horas?',
    ops: ['Mais de 2 h', 'Menos de 2 h'],
    certo: 1,
  },
  situacao: {
    contexto: 'Um ônibus sai às 7h45 e chega às 9h20. Quanto tempo dura a viagem, em minutos?',
    metodos: [
      {
        t: 'Fazer 9,20 − 7,45 = 1,75 hora',
        fala: 'Hora não é base 100: 1 hora tem 60 minutos. 9,20 − 7,45 mistura as unidades.',
      },
      {
        t: 'Ir até as 8h, somar a hora inteira e o resto',
        fala: 'É a mesma matemática da aula: 15 até as 8h, mais 60, mais 20. São 95 minutos.',
      },
      {
        t: 'Olhar o tempo que o aplicativo mostra',
        fala: 'Faz sentido na vida, mas não responde: os horários de saída e chegada já dão a duração.',
      },
    ],
    metodoCerto: 1,
    perg: 'Por que parar na hora cheia ajuda?',
    razoes: [
      {
        t: 'Na hora cheia os minutos zeram: dali em diante, cada hora vale 60 minutos.',
        porque: '',
      },
      {
        t: 'Porque o ônibus faz uma parada às 8h.',
        porque: 'A hora cheia é um marco da conta, não da viagem: serve para qualquer horário.',
      },
      {
        t: 'Porque toda viagem dura menos de 2 horas.',
        porque: 'Não há essa regra: de 7h45 até 10h20 são 155 minutos, mais de 2 horas.',
      },
    ],
    certa: 0,
  },
}
const R14_M2: PassoRea = {
  prever: {
    perg: 'Agora começa às 8h30, 10 minutos depois. A duração…',
    ops: ['Aumenta 10 min', 'Diminui 10 min', 'Fica igual'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma pessoa entra no trabalho às 13h50 e sai às 18h05. Quantos minutos ela trabalhou?',
    metodos: [
      {
        t: 'Até as 14h, mais as horas inteiras, mais o resto',
        fala: 'É a mesma matemática da aula: 10 até as 14h, mais 240, mais 5. São 255 minutos.',
      },
      {
        t: 'Fazer 18,05 − 13,50 = 4,55 horas',
        fala: 'Isso trata a hora como 100 minutos. De 13h50 até 18h05 não são 4h55.',
      },
      {
        t: 'Confiar no registro do ponto',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é conferir a conta dos minutos.',
      },
    ],
    metodoCerto: 0,
    perg: 'Como conferir os 255 minutos?',
    razoes: [
      {
        t: 'Porque 4 horas são 400 minutos.',
        porque: '1 hora tem 60 minutos: 4 horas são 240, não 400.',
      },
      {
        t: 'Porque o expediente da tarde sempre tem 4 horas.',
        porque: 'Não há essa regra: de 13h50 até 17h05 são 195 minutos.',
      },
      { t: 'Voltando ao início: 13h50 + 255 min = 13h50 + 4h15 = 18h05.', porque: '' },
    ],
    certa: 2,
  },
}

export const Y2_AULAS: AulasFaiscaDoGrupo = {
  // R06 · Passar ou não por (1,1) (nova, inspirada no C10): de (0,0) a (2,2), passam 2 × 2 = 4,
  // total 6, evitam 6 − 4 = 2; depois o mapa de 4 → e 2 ↑, só as bordas com 1: 15.
  6: [
    momento(
      6,
      {
        prompt: 'Caminhos de (0,0) a (2,2), só → ou ↑. Primeiro, toque no ponto (1,1).',
        hint: 'Conte em dois trechos: até (1,1) e de (1,1) até a estrela. Depois junte.',
        rever: 'No vídeo: 2 caminhos até (1,1) e 2 depois: passam 4. São 6 ao todo; evitam 2.',
        festa: OK_06,
      },
      {
        mechanic: 'aula_rea_caminhos',
        momento: 1,
        direita: 2,
        cima: 2,
        passaPor: [1, 1],
        somar:
          '2 + 2 dá 4 só por acaso. Com 3 trechos antes e 2 depois, somar daria 5, mas são 3 × 2 = 6.',
        dados: [],
        toque: [],
        pontos: [],
        registro: [1, 1, 1, 2, 2],
        plano: ['Marcar (1,1)', 'Passam por ele', 'Total e evitam'],
      },
      {
        mechanic: 'aula_rea_caminhos',
        lacunas: [
          {
            certo: 2,
            erros: [
              {
                valor: 1,
                fala: '1 é só uma entrada. Ao (1,1) se chega por baixo e pela esquerda: some as duas.',
              },
            ],
            outro: 'Some as duas entradas de (1,1): a de baixo e a da esquerda.',
          },
          {
            certo: 2,
            erros: [
              {
                valor: 1,
                fala: '1 é só uma entrada. À estrela se chega por baixo e pela esquerda: some as duas.',
              },
              {
                valor: 4,
                fala: '4 conta desde a partida. Aqui é só de (1,1) até a estrela: o (1,1) vale 1.',
              },
            ],
            outro: 'Recomece em (1,1) com 1 e some as entradas da estrela.',
          },
          {
            certo: 4,
            erros: [
              {
                valor: 2,
                fala: '2 é um trecho só. Cada um dos 2 trechos até (1,1) segue por 2 depois: 2 × 2.',
              },
            ],
            outro: 'Multiplique: 2 trechos antes vezes 2 depois.',
          },
          {
            certo: 6,
            erros: [
              {
                valor: 4,
                fala: '4 são só os que passam por (1,1). O total conta também os caminhos pela borda.',
              },
              { valor: 3, fala: '3 é só uma entrada. Some as duas: a de baixo e a da esquerda.' },
              {
                valor: 9,
                fala: '3 × 3 não conta caminhos: cada caminho chega por uma entrada só. Some.',
              },
            ],
            outro: 'Some as duas entradas da estrela: a de baixo e a da esquerda.',
          },
          {
            certo: 2,
            erros: [
              {
                valor: 0,
                fala: '0 seria se todos passassem por (1,1). Há caminhos pela borda: →→↑↑ e ↑↑→→.',
              },
              {
                valor: 10,
                fala: '6 + 4 conta duas vezes: os 4 já estão dentro dos 6. Tire: 6 − 4.',
              },
              { valor: 6, fala: '6 é o total. Tire os 4 que passam por (1,1).' },
              { valor: 4, fala: '4 são os que passam. Os que evitam são o resto: 6 − 4.' },
            ],
            outro: 'Do total, tire os que passam por (1,1): 6 − 4.',
          },
        ],
      },
      R06_M1,
    ),
    momento(
      6,
      {
        prompt:
          'Agora 4 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar.',
        hint: 'Some o número de baixo com o da esquerda, linha por linha, até a estrela.',
        rever: 'No vídeo: marque partida, destino e os movimentos permitidos antes de contar.',
        festa: FIM_06,
      },
      {
        mechanic: 'aula_rea_caminhos',
        momento: 2,
        direita: 4,
        cima: 2,
        dados: [],
        toque: [
          [1, 1],
          [2, 1],
          [3, 1],
          [4, 1],
        ],
        pontos: [
          [1, 2],
          [2, 2],
          [3, 2],
          [4, 2],
        ],
        registro: [2, 2, 2, 2],
        plano: ['Somar as entradas', 'Chegar à estrela'],
      },
      {
        mechanic: 'aula_rea_caminhos',
        // Cada ponto da linha de cima: a de baixo + a da esquerda. Os erros na ordem do protótipo:
        // o tamanho do caminho (na estrela), uma entrada só, o produto das entradas.
        lacunas: [
          {
            certo: 3,
            erros: [
              { valor: 2, fala: UMA_ENTRADA(2) },
              { valor: 1, fala: UMA_ENTRADA(1) },
            ],
            outro: SOME_ENTRADAS,
          },
          {
            certo: 6,
            erros: [
              { valor: 3, fala: UMA_ENTRADA(3) },
              { valor: 9, fala: PRODUTO(3, 3) },
            ],
            outro: SOME_ENTRADAS,
          },
          {
            certo: 10,
            erros: [
              { valor: 4, fala: UMA_ENTRADA(4) },
              { valor: 6, fala: UMA_ENTRADA(6) },
              { valor: 24, fala: PRODUTO(4, 6) },
            ],
            outro: SOME_ENTRADAS,
          },
          {
            certo: 15,
            erros: [
              {
                valor: 6,
                fala: '6 é o tamanho de um caminho: 4 + 2 passos. Aqui é quantos caminhos.',
              },
              { valor: 5, fala: UMA_ENTRADA(5) },
              { valor: 10, fala: UMA_ENTRADA(10) },
              { valor: 50, fala: PRODUTO(5, 10) },
            ],
            outro: SOME_ENTRADAS,
          },
        ],
      },
      R06_M2,
    ),
  ],
  // R10 · O mapa dos caminhos (nova, inspirada no C10): um caminho de 5 passos; o mapa de 3 → e
  // 2 ↑ com 2, 3 e 3 dados: 4, 6 e 10 na estrela; depois 4 → e 2 ↑, só as bordas: 15.
  10: [
    momento(
      10,
      {
        prompt:
          'Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima.',
        hint: 'Some o número de baixo com o da esquerda.',
        rever:
          'No vídeo: ponha 1 no ponto inicial e, em cada encontro, some as contagens das entradas.',
        festa: OK_10,
      },
      {
        mechanic: 'aula_rea_caminhos',
        momento: 1,
        direita: 3,
        cima: 2,
        caminho: true,
        dados: [
          [1, 1],
          [2, 1],
          [1, 2],
        ],
        toque: [],
        pontos: [
          [3, 1],
          [2, 2],
          [3, 2],
        ],
        registro: [2, 2, 2],
        plano: ['Um caminho', 'Somar as entradas', 'Chegar à estrela'],
      },
      {
        mechanic: 'aula_rea_caminhos',
        lacunas: [
          { certo: 4, outro: SOME_ENTRADAS },
          { certo: 6, outro: SOME_ENTRADAS },
          { certo: 10, outro: SOME_ENTRADAS },
        ],
      },
      R10_M1,
    ),
    momento(
      10,
      {
        prompt:
          'Agora 4 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar.',
        hint: 'Some o número de baixo com o da esquerda.',
        rever: 'No vídeo: em cada encontro, some as contagens das entradas possíveis.',
        festa: FIM_10,
      },
      {
        mechanic: 'aula_rea_caminhos',
        momento: 2,
        direita: 4,
        cima: 2,
        dados: [],
        toque: [
          [1, 1],
          [2, 1],
          [3, 1],
          [4, 1],
        ],
        pontos: [
          [1, 2],
          [2, 2],
          [3, 2],
          [4, 2],
        ],
        registro: [2, 2, 2, 2],
        plano: ['Somar as entradas', 'Chegar à estrela'],
      },
      {
        mechanic: 'aula_rea_caminhos',
        lacunas: [
          { certo: 3, outro: SOME_ENTRADAS },
          { certo: 6, outro: SOME_ENTRADAS },
          { certo: 10, outro: SOME_ENTRADAS },
          {
            certo: 15,
            erros: [{ valor: 6, fala: '6 é só para 2 e 2. Continue somando até a estrela.' }],
            outro: SOME_ENTRADAS,
          },
        ],
      },
      R10_M2,
    ),
  ],
  // R14 · Quanto dura? (nova, ideia do C02): 8h20 → 10h10 = 40 + 60 + 10 = 110; depois 8h30 →
  // 10h10 = 100, sem os números dos trechos.
  14: [
    momento(
      14,
      {
        prompt:
          'A sessão começa às 8h20 e termina às 10h10. Ande pela linha do tempo até a bandeira.',
        hint: 'Ande de 10 em 10 até as 9h. Depois use o +1 hora.',
        rever: 'No vídeo: das 8h20 às 9h são 40 minutos; mais 70 até 10h10: 110.',
        festa: OK_14,
      },
      {
        mechanic: 'aula_rea_duracao',
        momento: 1,
        hora: 8,
        inicio: 20,
        fim: 130,
        ate: 150,
        trechos: true,
        plano: ['Até a hora cheia', 'Horas inteiras', 'Minutos que faltam'],
      },
      {
        mechanic: 'aula_rea_duracao',
        minutos: 110,
        registro: [
          {
            certo: 110,
            erros: [
              { valor: 190, fala: HORA_100 },
              { valor: 150, fala: '1h50 não são 150 minutos: 1 hora tem 60. Some os trechos.' },
              { valor: 50, fala: '40 + 10 deixa de fora a hora inteira, de 9h a 10h.' },
            ],
            outro: TRES_TRECHOS,
          },
        ],
        realce: [
          { valor: 190, marca: 'hora' },
          { valor: 150, marca: 'hora' },
          { valor: 50, marca: 'hora' },
          { marca: 'trechos' },
        ],
      },
      R14_M1,
    ),
    momento(
      14,
      {
        prompt: 'Agora começa às 8h30 e termina às 10h10. Ande e depois digite o total.',
        hint: 'Primeiro chegue à hora cheia. Uma hora tem 60 minutos, não 100.',
        rever: 'No vídeo: avance até a hora cheia, conte as horas e complete os minutos restantes.',
        festa: FIM_14,
      },
      {
        mechanic: 'aula_rea_duracao',
        momento: 2,
        hora: 8,
        inicio: 30,
        fim: 130,
        ate: 150,
        trechos: false,
        plano: ['Até a hora cheia', 'Horas inteiras', 'Minutos que faltam'],
      },
      {
        mechanic: 'aula_rea_duracao',
        minutos: 100,
        registro: [
          {
            certo: 100,
            erros: [
              { valor: 180, fala: HORA_100 },
              { valor: 140, fala: '1h40 não são 140 minutos: 1 hora tem 60. Some os trechos.' },
              { valor: 110, fala: '110 era o caso anterior. Agora a sessão começa às 8h30.' },
            ],
            outro: TRES_TRECHOS,
          },
        ],
        realce: [
          { valor: 180, marca: 'hora' },
          { valor: 140, marca: 'hora' },
          { valor: 110, marca: 'inicio' },
          { marca: 'trechos' },
        ],
      },
      R14_M2,
    ),
  ],
}
