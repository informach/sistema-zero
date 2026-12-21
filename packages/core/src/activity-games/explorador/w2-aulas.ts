import type { AulasFaiscaDoGrupo } from './aulas-tipos'
import { type PassoVis, temaVisionario, visConfig, visSolucao } from './wr-comum'

/**
 * Os dois momentos das aulas do Visionário com as mecânicas novas do grupo 2 (V19 seno e área com
 * seno, V24 escolhas que revelam a regra, V25 a reta fura o plano), com as falas, os números, as
 * previsões e as fronteiras dos protótipos do canvas de 18/12/2026 (`gen-aulas-vis/v19.py`,
 * `v24.py`, `v25.py`). O `prompt` é a primeira fala do Zappy no momento (depois da previsão);
 * `hints`, a dica do momento; `rever`, a frase do vídeo; a `explanation` da solução e a fala da
 * condição certa da fronteira, a fala da festa (no momento 1, a do fim do brinquedo; no momento 2,
 * a do fim da aula).
 */

// ── V19 · Seno e área com seno ──────────────────────────────────────────────────────────────
const OK_19 = 'Isso! sen θ = 15/25 = 3/5.'
const FIM_19 = 'Área 16: a altura é 8 · sen 30° = 4, e 8 × 4 ÷ 2 = 16.'
const PASSO_19: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'O seno do ângulo oposto ao 15 vai dar mais ou menos que 1/2?',
      ops: ['Mais que 1/2', 'Menos que 1/2'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Neste triângulo 15, 20, 25, todo ângulo agudo tem seno 15/25.',
      casoCerto: 0,
      casos: [
        {
          t: 'ângulo oposto ao 20',
          fala: 'Oposto ao 20: sen = 20/25 = 4/5, não 15/25. A afirmação cai!',
        },
        {
          t: 'ângulo oposto ao 15',
          fala: 'Oposto ao 15: sen = 15/25. É o que já fizemos: só confirma.',
        },
        {
          t: 'o triângulo 30, 40, 50',
          fala: '30, 40, 50 é outro triângulo: nem testa a afirmação.',
        },
      ],
      perg: 'Para o seno ser 15/25, o que precisa valer?',
      certa: 2,
      condicoes: [
        {
          t: 'O triângulo precisa ser retângulo.',
          porque: 'Ele é retângulo, e o ângulo oposto ao 20 tem seno 20/25.',
        },
        {
          t: 'Os lados precisam ser múltiplos de 5.',
          porque: '15, 20 e 25 são múltiplos de 5, e o oposto ao 20 dá 20/25.',
        },
        { t: 'O ângulo precisa ficar de frente para o lado 15.', porque: '' },
      ],
    },
  },
  {
    prever: {
      perg: 'Agora sem ângulo reto: lados 8 e 8 com 30°. A área dá 8 × 8 ÷ 2 = 32?',
      ops: ['Dá 32', 'Dá menos que 32', 'Dá mais que 32'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'Quanto maior o ângulo entre os lados 8 e 8, maior a área.',
      casoCerto: 2,
      casos: [
        {
          t: 'lados 8 e 10, com 30°',
          fala: 'Aqui muda um lado, não o ângulo: nem testa a afirmação.',
        },
        {
          t: 'de 30° para 90°',
          fala: 'Com 90°, a altura é 8 e a área 32, maior que 16. Só confirma.',
        },
        {
          t: 'de 90° para 150°',
          fala: 'Com 150°, a altura volta a ser 4: área 16, menor que 32. A afirmação cai!',
        },
      ],
      perg: 'Quando aumentar o ângulo aumenta mesmo a área?',
      certa: 0,
      condicoes: [
        { t: 'Enquanto o ângulo não passa de 90°.', porque: '' },
        {
          t: 'Quando os dois lados são iguais.',
          porque: '8 e 8 são iguais, e de 90° para 150° a área cai de 32 para 16.',
        },
        {
          t: 'Quando o ângulo cresce de 30° em 30°.',
          porque: 'De 90° para 120° também é +30°, e a altura cai de 8 para quase 6,9.',
        },
      ],
    },
  },
]

// ── V24 · Escolhas que revelam a regra ─────────────────────────────────────────────────────
const OK_24 = 'Isso! f(5) = 30: cada escolha somou saídas que a tabela já tinha.'
const FIM_24 = 'f(4) = 28: as escolhas certas revelaram a regra, 4 × 7.'
const PASSO_24: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'f(1) = 6. Quanto você acha que vale f(5)?',
      ops: ['6 + 5 = 11', '5 × 6 = 30', 'Não dá para saber'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'Se f(1) = 6, então f(5) = 30.',
      casoCerto: 1,
      casos: [
        { t: 'f(x) = 2x', fala: 'Em 2x, f(1) = 2, não 6: nem testa a afirmação.' },
        {
          t: 'f(x) = x + 5',
          fala: 'x + 5 tem f(1) = 6, mas f(5) = 10. E f(1 + 1) = 7, não 12. A afirmação cai!',
        },
        { t: 'f(x) = 6x', fala: '6x tem f(1) = 6 e f(5) = 30. Este caso só confirma.' },
      ],
      perg: 'Para a afirmação valer, o que f precisa cumprir?',
      certa: 2,
      condicoes: [
        {
          t: 'O gráfico de f precisa ser uma reta.',
          porque: 'x + 5 é uma reta com f(1) = 6, e f(5) = 10.',
        },
        {
          t: 'f(5) precisa ser maior que f(1).',
          porque: 'Em x + 5, f(5) = 10 é maior que 6 e não é 30.',
        },
        { t: 'f(x + y) = f(x) + f(y) para todos os inteiros.', porque: '' },
      ],
    },
  },
  {
    prever: {
      perg: 'Agora f(1) vira 7 e o alvo é f(4). Como fica f(4)?',
      ops: ['4 × 7 = 28', '7 + 4 = 11', '4 × 6 = 24'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Toda escolha de x e y revela um valor novo de f.',
      casoCerto: 0,
      casos: [
        {
          t: 'x = 0, y = 4',
          fala: 'f(0 + 4) = f(0) + f(4) só repete f(4): nada novo. A afirmação cai!',
        },
        {
          t: 'x = 2, y = 2',
          fala: 'f(2 + 2) = 14 + 14 revela f(4) = 28. Este caso só confirma.',
        },
        {
          t: 'x = 3, y = 1',
          fala: 'f(3 + 1) = 21 + 7 = 28 também revela f(4). Só confirma.',
        },
      ],
      perg: 'Quando uma escolha revela mesmo um valor novo?',
      certa: 0,
      condicoes: [
        { t: 'Quando f(x) e f(y) são conhecidos e f(x + y) ainda não.', porque: '' },
        {
          t: 'Quando x e y são diferentes.',
          porque: '0 e 4 são diferentes, e f(0 + 4) só repete f(4).',
        },
        {
          t: 'Quando x + y cabe na tabela.',
          porque: '0 + 4 = 4 cabe na tabela e não revela nada.',
        },
      ],
    },
  },
]
/** f(0) … f(5) com f(1) = `f1`: o valor certo de cada coluna da tabela. */
const tabelaDe = (f1: number) => [0, 1, 2, 3, 4, 5].map((n) => ({ certo: n * f1 }))

// ── V25 · A reta fura o plano ───────────────────────────────────────────────────────────────
const OK_25 = 'Isso! t = 6: P = (6, 12, 18) e 6 + 12 + 18 = 36.'
const FIM_25 = 'Com t = 4, P = (4, 8, 12) e 4 + 8 + 12 = 24: P está no plano.'
const PASSO_25: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'O t que leva P ao plano x + y + z = 36 é:',
      ops: ['t = 36', 'Menor que 36', 'Maior que 36'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'Toda reta t·v encontra o plano x + y + z = 36 em um ponto.',
      casoCerto: 2,
      casos: [
        {
          t: 'v = (1, 2, 3)',
          fala: 't + 2t + 3t = 6t = 36 dá t = 6. É o que fizemos: só confirma.',
        },
        {
          t: 'v = (0, 0, 0)',
          fala: 'Com v = (0, 0, 0), P fica parado: não é reta. Nem testa a afirmação.',
        },
        {
          t: 'v = (1, −1, 0)',
          fala: 't − t + 0 = 0 para todo t: nunca chega a 36. A afirmação cai!',
        },
      ],
      perg: 'Quando a reta t·v encontra o plano em um ponto?',
      certa: 2,
      condicoes: [
        {
          t: 'Quando v não é o vetor nulo.',
          porque: '(1, −1, 0) não é nulo, e t − t + 0 = 0 nunca chega a 36.',
        },
        {
          t: 'Quando v não tem coordenada 0.',
          porque: '(1, −2, 1) não tem zero, e t − 2t + t = 0 nunca chega a 36.',
        },
        { t: 'Quando a soma das coordenadas de v não é 0.', porque: '' },
      ],
    },
  },
  {
    prever: {
      perg: 'Agora o plano é x + y + z = 24. O t fica:',
      ops: ['Menor que 6', 'Igual a 6', 'Maior que 6'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Dobrar o número do plano (24 → 48) sempre dobra o t.',
      casoCerto: 1,
      casos: [
        {
          t: '2x + 2y + 2z = 48',
          fala: '2x + 2y + 2z = 48 é o mesmo plano x + y + z = 24: nem testa.',
        },
        {
          t: 'reta (6, 0, 0) + t(1, 2, 3)',
          fala: 'Aqui x + y + z = 6 + 6t: 24 dá t = 3 e 48 dá t = 7. A afirmação cai!',
        },
        {
          t: 'reta t(1, 2, 3), plano 48',
          fala: '6t = 48 dá t = 8, o dobro de 4. Este caso só confirma.',
        },
      ],
      perg: 'Quando dobrar o número do plano dobra o t?',
      certa: 1,
      condicoes: [
        {
          t: 'Quando a direção é (1, 2, 3).',
          porque: '(6, 0, 0) + t(1, 2, 3) tem essa direção, e t vai de 3 para 7.',
        },
        { t: 'Quando a reta passa pela origem (0, 0, 0).', porque: '' },
        {
          t: 'Quando o t dá inteiro.',
          porque: 'Em (6, 0, 0) + t(1, 2, 3), t = 3 e t = 7 são inteiros, e 7 não é o dobro.',
        },
      ],
    },
  },
]

export const W2_AULAS: AulasFaiscaDoGrupo = {
  // V19 · Seno e área com seno (nova; triângulo com etiquetas dos lados)
  19: [
    {
      prompt: 'Catetos 15 e 20. Qual é o seno de θ, o ângulo oposto ao 15? Primeiro, a hipotenusa.',
      hints: ['Ache o ângulo θ primeiro: o oposto fica de frente para ele.'],
      rever: 'No vídeo: catetos 15 e 20, hipotenusa 25. Seno = oposto/hipotenusa = 3/5.',
      config: {
        mechanic: 'aula_vis_trigonometria',
        momento: 1,
        oposto: 15,
        adjacente: 20,
        plano: ['A hipotenusa', 'Oposto e hipotenusa', 'Simplificar'],
        tema: temaVisionario(19),
        ...visConfig(PASSO_19[0]),
      },
      solution: {
        mechanic: 'aula_vis_trigonometria',
        registro: [
          {
            certo: 25,
            erros: [{ valor: 35, fala: '15 + 20 soma os lados: 35 × 35 = 1225, não 625.' }],
          },
          {
            certo: 3,
            erros: [{ valor: 5, fala: 'Em cima fica o oposto: é o 15 que você divide.' }],
            outro: 'Que número divide 15 e 25 ao mesmo tempo? Divida o 15 por ele.',
          },
          {
            certo: 5,
            erros: [
              { valor: 4, fala: '4 = 20 ÷ 5 viria do adjacente. Embaixo fica a hipotenusa 25.' },
            ],
            outro: 'Divida o 25 pelo mesmo número que dividiu o 15.',
          },
        ],
        explanation: OK_19,
        ...visSolucao(PASSO_19[0], OK_19),
      },
    },
    {
      prompt: 'Lados 8 e 8 com 30° entre eles. Qual é a área? Comece pela altura.',
      hints: ['No triângulo pequeno, a altura fica de frente para o 30°, e a hipotenusa é 8.'],
      rever: 'No vídeo: lados 6 e 12 com 30°. Área = 6 × 12 × 1/2 ÷ 2 = 18.',
      config: {
        mechanic: 'aula_vis_trigonometria',
        momento: 2,
        lado: 8,
        plano: ['A altura', 'A área'],
        tema: temaVisionario(19),
        ...visConfig(PASSO_19[1]),
      },
      solution: {
        mechanic: 'aula_vis_trigonometria',
        registro: [
          {
            certo: 4,
            erros: [
              {
                valor: 8,
                fala: '8 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
              },
              {
                valor: 7,
                fala: 'Perto de 6,9 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
              },
              {
                valor: 6,
                fala: 'Perto de 6,9 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
              },
            ],
            outro: 'No triângulo pequeno: sen 30° = altura ÷ 8.',
          },
          {
            certo: 16,
            erros: [
              { valor: 32, fala: '8 × 4 = 32 é o retângulo. O triângulo é metade dele.' },
              {
                valor: 64,
                fala: '8 × 8 usa o lado inclinado como altura. A altura é a medida em pé: 4.',
              },
              { valor: 12, fala: '8 + 4 soma. A área do triângulo é base × altura ÷ 2.' },
            ],
            outro: 'Área do triângulo: base × altura ÷ 2, com base 8 e altura 4.',
          },
        ],
        explanation: FIM_19,
        ...visSolucao(PASSO_19[1], FIM_19),
      },
    },
  ],
  // V24 · Escolhas que revelam a regra (nova; tabela de entradas escolhidas)
  24: [
    {
      prompt: 'f(x + y) = f(x) + f(y) e f(1) = 6. Escolha x e y para revelar f(5).',
      hints: ['Use entradas que a tabela já tem. Com x = 1 e y = 1, sai f(2).'],
      rever: 'No vídeo: f(1) = 6. Somar 1 a si mesmo 5 vezes dá f(5) = 5 · f(1) = 30.',
      config: {
        mechanic: 'aula_vis_funcional',
        momento: 1,
        f1: 6,
        alvo: 5,
        plano: ['Escolher x e y', 'Registrar o novo', 'Chegar a f(5)'],
        tema: temaVisionario(24),
        ...visConfig(PASSO_24[0]),
      },
      solution: {
        mechanic: 'aula_vis_funcional',
        tabela: tabelaDe(6),
        explanation: OK_24,
        ...visSolucao(PASSO_24[0], OK_24),
      },
    },
    {
      prompt: 'Agora f(1) = 7. Escolha x e y até revelar f(4).',
      hints: ['Some saídas que você já conhece até chegar a f(4).'],
      rever: 'No vídeo: f(5) = 5 · f(1). Aqui f(1) = 7 e o alvo é f(4).',
      config: {
        mechanic: 'aula_vis_funcional',
        momento: 2,
        f1: 7,
        alvo: 4,
        plano: ['Escolher x e y', 'Chegar a f(4)'],
        tema: temaVisionario(24),
        ...visConfig(PASSO_24[1]),
      },
      solution: {
        mechanic: 'aula_vis_funcional',
        tabela: tabelaDe(7),
        explanation: FIM_24,
        ...visSolucao(PASSO_24[1], FIM_24),
      },
    },
  ],
  // V25 · A reta fura o plano (nova; vista em perspectiva com controle de t)
  25: [
    {
      prompt:
        'P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = 36? Substitua primeiro.',
      hints: ['Troque x, y e z da equação do plano por t, 2t e 3t.'],
      rever: 'No vídeo: t + 2t + 3t = 36, então t = 6.',
      config: {
        mechanic: 'aula_vis_reta3d',
        momento: 1,
        total: 36,
        plano: ['Substituir', 'Achar t', 'Conferir no desenho'],
        tema: temaVisionario(25),
        ...visConfig(PASSO_25[0]),
      },
      solution: {
        mechanic: 'aula_vis_reta3d',
        registro: [
          {
            certo: 6,
            erros: [{ valor: 3, fala: 'Só 3t olha o z. Junte os três: t + 2t + 3t.' }],
            outro: 'Junte os termos: t, 2t e 3t são quantos t ao todo?',
          },
          {
            certo: 6,
            erros: [
              {
                valor: 36,
                fala: '36 é o lado direito. A reta dá t + 2t + 3t = 6t = 36: t é bem menor.',
              },
              { valor: 30, fala: '36 − 6 tira. 6t quer dizer 6 vezes t.' },
            ],
          },
        ],
        explanation: OK_25,
        ...visSolucao(PASSO_25[0], OK_25),
      },
    },
    {
      prompt: 'Agora o plano é x + y + z = 24. Qual t põe P nele?',
      hints: ['A reta é a mesma: x + y + z continua sendo 6t.'],
      rever: 'No vídeo: t + 2t + 3t = 36 deu t = 6. Agora o plano é x + y + z = 24.',
      config: {
        mechanic: 'aula_vis_reta3d',
        momento: 2,
        total: 24,
        plano: ['Achar t', 'Conferir no desenho'],
        tema: temaVisionario(25),
        ...visConfig(PASSO_25[1]),
      },
      solution: {
        mechanic: 'aula_vis_reta3d',
        registro: [
          {
            certo: 4,
            erros: [
              {
                valor: 24,
                fala: '24 é o lado direito. A reta dá t + 2t + 3t = 6t = 24: t é bem menor.',
              },
              { valor: 18, fala: '24 − 6 tira. 6t quer dizer 6 vezes t.' },
              { valor: 8, fala: '3t = 24 olha só o z. A soma toda é t + 2t + 3t.' },
              { valor: 12, fala: '2t = 24 olha só o y. A soma toda é t + 2t + 3t.' },
            ],
          },
        ],
        explanation: FIM_25,
        ...visSolucao(PASSO_25[1], FIM_25),
      },
    },
  ],
}
