import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import type { KitLacunaSolucao } from './kit-aulas'
import { visRecorrenciaNome, visRecorrenciaTermos } from './w1'
import { type PassoVis, temaVisionario, visConfig, visSolucao } from './wr-comum'

/**
 * Os dois momentos das aulas do Visionário com as mecânicas novas do grupo 1 (V08 valor e resto,
 * V09 a máquina do próximo termo, V10 o quadrado por camadas), com as falas, os números, as
 * previsões e as fronteiras dos protótipos do canvas de 18/12/2026 (`gen-aulas-vis/v08.py`,
 * `v09.py`, `v10.py`). O `prompt` é a primeira fala do Zappy no momento (depois da previsão);
 * `hints`, a dica do momento; `rever`, a frase do vídeo; a `explanation` da solução e a fala da
 * condição certa da fronteira, a fala da festa (no momento 1, `MSG.ok`; no momento 2, `MSG.fim`).
 */

/** Um momento: os textos, a config e a solução do brinquedo, mais o passo do Visionário. */
function momento(
  aula: number,
  textos: Readonly<{ prompt: string; hint: string; rever: string; festa: string }>,
  config: Record<string, unknown>,
  solution: Record<string, unknown>,
  passo: PassoVis,
): AulaFaiscaMomento {
  return {
    prompt: textos.prompt,
    hints: [textos.hint],
    rever: textos.rever,
    config: {
      ...config,
      tema: temaVisionario(aula),
      ...visConfig(passo),
    } as unknown as FaiscaGameConfig,
    solution: {
      ...solution,
      explanation: textos.festa,
      ...visSolucao(passo, textos.festa),
    } as unknown as FaiscaGameSolution,
  }
}

// ── V08 · Valor e resto ─────────────────────────────────────────────────────────────────────
const OK_08 = 'Isso! O resto é P(2) = 8 + 4 + 5 = 17.'
const FIM_08 = 'O resto é P(2) = 8 + 8 + 4 = 20, sem fazer a divisão.'
const PASSO_08: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'O resto por x − 2 vai ser um número ou vai ter x?',
      ops: ['Um número', 'Vai ter x'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Para achar o resto, troque x pelo número do divisor.',
      casoCerto: 1,
      casos: [
        {
          t: 'Dividir por x − 3',
          fala: 'Por x − 3: resto P(3) = 27 + 6 + 5 = 38. Este caso só confirma.',
        },
        {
          t: 'Dividir por x + 2',
          fala: 'x + 2 zera em −2: o resto é P(−2) = −7, não P(2) = 17. A afirmação cai!',
        },
        {
          t: 'Dividir 17 por 5',
          fala: '17 ÷ 5 é conta de números, sem x: nem testa a afirmação.',
        },
      ],
      perg: 'Quando trocar x pelo número do divisor dá o resto?',
      certa: 0,
      condicoes: [
        { t: 'Quando o divisor é x − a: aí o resto é P(a).', porque: '' },
        {
          t: 'Quando o número do divisor é positivo.',
          porque: 'Em x + 2 o 2 é positivo, e o resto é P(−2) = −7, não 17.',
        },
        {
          t: 'Quando P tem só coeficientes positivos.',
          porque: 'x³ + 2x + 5 só tem coeficientes positivos e, por x + 2, o resto é −7.',
        },
      ],
    },
  },
  {
    prever: {
      perg: 'Agora 2x vira 4x e o 5 vira 4. O resto aumenta ou diminui?',
      ops: ['Aumenta', 'Diminui', 'Fica igual'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Se P(2) = Q(2), então P e Q são o mesmo polinômio.',
      casoCerto: 2,
      casos: [
        {
          t: 'x + 3 e 3 + x',
          fala: 'x + 3 e 3 + x são o mesmo polinômio em outra ordem. Este caso só confirma.',
        },
        {
          t: 'x² e x³',
          fala: 'Em x = 2 dão 4 e 8: os valores já diferem. Nem testa a afirmação.',
        },
        {
          t: 'x³ + 4x + 4 e o número 20',
          fala: 'Os dois dão 20 em x = 2, mas em x = 0 dão 4 e 20. A afirmação cai!',
        },
      ],
      perg: 'Quando valores iguais garantem o mesmo polinômio?',
      certa: 1,
      condicoes: [
        {
          t: 'Quando o valor comum é o resto da divisão.',
          porque: '20 é o resto por x − 2, e x³ + 4x + 4 não é o número 20.',
        },
        { t: 'Quando P(x) = Q(x) em todo x, não só em x = 2.', porque: '' },
        {
          t: 'Quando os dois têm termo constante.',
          porque: 'x³ + 4x + 4 e 20 têm termo constante e são diferentes.',
        },
      ],
    },
  },
]
const TRES_FATORES = '2³ não é 3 · 2: são três fatores 2 multiplicados.'

// ── V09 · A máquina do próximo termo ────────────────────────────────────────────────────────
const OK_09 = 'Isso! a₃ = 4, a₄ = 7 e a₅ = 11.'
const FIM_09 = 'a₅ = 14: a sequência é 1, 4, 5, 9, 14.'
const PASSO_09: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'Com a₁ = 1 e a₂ = 3, o a₅ vai passar de 10?',
      ops: ['Passa de 10', 'Não passa'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Se a sequência só cresce, ela cresce sempre do mesmo tanto.',
      casoCerto: 0,
      casos: [
        {
          t: '1, 3, 4, 7, 11',
          fala: 'Diferenças: 2, 1, 3, 4. Cresce, mas não do mesmo tanto. A afirmação cai!',
        },
        { t: '5, 8, 11, 14', fala: 'Diferenças: 3, 3, 3. É uma PA: este caso só confirma.' },
        { t: '9, 7, 5, 3', fala: '9, 7, 5, 3 diminui, não cresce: nem testa a afirmação.' },
      ],
      perg: 'Para a diferença ser sempre a mesma, o que precisa valer?',
      certa: 2,
      condicoes: [
        {
          t: 'Os dois primeiros termos são ímpares.',
          porque: '1 e 3 são ímpares, e as diferenças foram 2, 1, 3, 4.',
        },
        {
          t: 'Cada termo é maior que o anterior.',
          porque: '1, 3, 4, 7, 11 sobe a cada passo, e as diferenças variam.',
        },
        { t: 'A regra soma sempre o mesmo número ao termo anterior.', porque: '' },
      ],
    },
  },
  {
    prever: {
      perg: 'Agora a₂ = 4 em vez de 3. Quanto o a₅ muda?',
      ops: ['Sobe 1', 'Sobe 3', 'Fica igual'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'Com a regra e o a₁, a sequência fica toda decidida.',
      casoCerto: 1,
      casos: [
        {
          t: 'PA: a₁ = 1, soma 3',
          fala: 'A PA usa só o termo anterior: 1, 4, 7, 10… Este caso só confirma.',
        },
        {
          t: 'a₁ = 1 com a₂ = 3 ou 4',
          fala: 'Mesmo a₁, mesma regra, e o a₅ dá 11 ou 14. A afirmação cai!',
        },
        {
          t: 'a₁ = 1, a₂ = 4 de novo',
          fala: 'Mesmos a₁ e a₂: dá 1, 4, 5, 9, 14 de novo. Este caso só confirma.',
        },
      ],
      perg: 'Para a regra dos dois anteriores fixar tudo, o que é preciso?',
      certa: 0,
      condicoes: [
        { t: 'Conhecer a₁ e a₂: um valor para cada termo que a regra usa.', porque: '' },
        {
          t: 'Conhecer o a₁ e saber que a sequência cresce.',
          porque: 'Com a₁ = 1, as duas sequências crescem e dão a₅ = 11 e 14.',
        },
        {
          t: 'Conhecer o a₅.',
          porque: 'a₅ = 14 vem de a₁ = 1, a₂ = 4 e também de a₁ = 4, a₂ = 2.',
        },
      ],
    },
  },
]

/**
 * O registro da recorrência (a₃, a₄, a₅), com os erros que o protótipo explica (`digitado`): no
 * momento 1, subtrair e juntar os algarismos das entradas; no momento 2, somar o último com ele
 * mesmo, pular um passo e subtrair.
 */
function registroRecorrencia(a1: number, a2: number, m: 1 | 2): KitLacunaSolucao[] {
  const a = visRecorrenciaTermos({ a1, a2 })
  return [2, 3, 4].map((i) => {
    const ult = a[i - 1] ?? 0
    const pen = a[i - 2] ?? 0
    const erros: { valor: number; fala: string }[] = []
    const poe = (valor: number, fala: string) => {
      if (valor !== ult + pen && valor >= 0 && !erros.some((e) => e.valor === valor))
        erros.push({ valor, fala })
    }
    if (m === 1) {
      poe(Math.abs(ult - pen), 'A máquina soma, não subtrai.')
      for (const v of [Number(`${pen}${ult}`), Number(`${ult}${pen}`)])
        if (v < 100) poe(v, `${v} junta os algarismos. A máquina soma os dois.`)
      return {
        certo: ult + pen,
        erros,
        outro: `Some as duas entradas da máquina: ${pen} + ${ult}.`,
      }
    }
    const n = visRecorrenciaNome(i)
    poe(
      2 * ult,
      `${2 * ult} = ${ult} + ${ult}: somou o último com ele mesmo. A regra soma os dois anteriores.`,
    )
    if (i >= 3) {
      const antes = a[i - 3] ?? 0
      poe(
        ult + antes,
        `${ult + antes} = ${ult} + ${antes}: pulou o ${visRecorrenciaNome(i - 2)}. Use os dois termos logo antes do ${n}.`,
      )
    }
    poe(ult - pen, `${ult - pen} = ${ult} − ${pen}: a regra soma, não subtrai.`)
    return { certo: ult + pen, erros, outro: `Some os dois termos logo antes do ${n}.` }
  })
}

// ── V10 · O quadrado por camadas ────────────────────────────────────────────────────────────
const OK_10 = 'Isso! 1 + 3 + 5 + 7 + 9 + 11 + 13 = 49 = 7².'
const FIM_10 = 'k² + 2k + 1 = (k + 1)². Com k = 4: 16 + 9 = 25 = 5².'
const PASSO_10: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'Somando os 7 primeiros ímpares, o total passa de 40?',
      ops: ['Passa de 40', 'Não passa'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Se vale para n = 1 até 5, então vale para todo n.',
      casoCerto: 1,
      casos: [
        { t: '1 + 3 + … com n = 6', fala: 'Dá 36 = 6²: o padrão segue. Este caso só confirma.' },
        {
          t: 'Regiões no círculo, n = 6',
          fala: 'Dobram até n = 5: 1, 2, 4, 8, 16. Com 6 pontos, 31, não 32. A afirmação cai!',
        },
        {
          t: 'n² = 2n, já em n = 1',
          fala: 'Em n = 1: 1 ≠ 2. Não vale nem no começo: nem testa a afirmação.',
        },
      ],
      perg: 'O que faz "vale nos primeiros" virar "vale para todo n"?',
      certa: 0,
      condicoes: [
        { t: 'Provar a base e o passo: se vale para k, vale para k + 1.', porque: '' },
        {
          t: 'Testar mais casos, até n = 5.',
          porque: 'As regiões passaram até n = 5 e falharam em n = 6.',
        },
        {
          t: 'Os primeiros valores formarem um padrão claro.',
          porque: '1, 2, 4, 8, 16 é um padrão claro e falha em n = 6.',
        },
      ],
    },
  },
  {
    prever: {
      perg: 'Do quadrado 4 × 4 para o 5 × 5, quantos quadradinhos entram?',
      ops: ['8', '9', '5'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'Se o passo de k para k + 1 funciona, a fórmula vale.',
      casoCerto: 0,
      casos: [
        {
          t: 'Soma dos ímpares = n² + 1',
          fala: 'O passo fecha: k² + 1 + 2k + 1 = (k + 1)² + 1. Mas em n = 1, 1 ≠ 2. A afirmação cai!',
        },
        {
          t: 'Soma dos ímpares = n²',
          fala: 'Aqui há o passo e a base, 1 = 1². Este caso só confirma.',
        },
        {
          t: 'Só conferir n = 1: 1 = 1²',
          fala: 'Aqui só há a base, sem o passo: nem testa a afirmação.',
        },
      ],
      perg: 'Para a indução provar a fórmula, o que mais é preciso?',
      certa: 2,
      condicoes: [
        {
          t: 'Conferir o passo com k = 4 no desenho.',
          porque: 'Com k = 4, o passo de n² + 1 também fecha, e a fórmula é falsa.',
        },
        {
          t: 'Partir de (k + 1)² e voltar até k².',
          porque: 'Partir do que se quer provar é usar a conclusão como premissa.',
        },
        { t: 'A base: a fórmula vale no primeiro caso, n = 1.', porque: '' },
      ],
    },
  },
]

export const W1_AULAS: AulasFaiscaDoGrupo = {
  // V08 · Valor e resto (nova; tabela de valores + teorema do resto)
  8: [
    momento(
      8,
      {
        prompt: 'Qual é o resto de x³ + 2x + 5 por x − 2? Toque no x que zera o divisor.',
        hint: 'Procure na tabela o x em que x − 2 vale zero.',
        rever: 'No vídeo: pelo teorema do resto, P(2) = 8 + 4 + 5 = 17.',
        festa: OK_08,
      },
      {
        mechanic: 'aula_vis_polinomio',
        momento: 1,
        linear: 2,
        constante: 5,
        plano: ['Zerar o divisor', 'Somar as parcelas', 'Ler o resto'],
      },
      {
        mechanic: 'aula_vis_polinomio',
        resto: 17,
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 6, fala: TRES_FATORES },
              { valor: 5, fala: '2³ não é 2 + 3: são três fatores 2 multiplicados.' },
            ],
            outro: '2³ é 2 · 2 · 2.',
          },
          {
            certo: 4,
            erros: [{ valor: 22, fala: '2x é 2 vezes x, não o número 22.' }],
            outro: '2x com x = 2 é 2 vezes 2.',
          },
          {
            certo: 17,
            erros: [
              { valor: 13, fala: 'Faltou a parcela 2 · 2: são três parcelas.' },
              { valor: 12, fala: 'Faltou o 5: o termo constante também entra.' },
              { valor: 9, fala: 'Faltou a parcela 2³: são três parcelas.' },
            ],
            outro: 'Some as três parcelas do registro: 8, 4 e 5.',
          },
        ],
      },
      PASSO_08[0],
    ),
    momento(
      8,
      {
        prompt: 'Agora x³ + 4x + 4 por x − 2, sem as parcelas. Ache o x e o resto.',
        hint: 'O resto por x − 2 é o valor de P onde x − 2 zera.',
        rever: 'No vídeo: dividir por x − a deixa resto igual a P(a).',
        festa: FIM_08,
      },
      {
        mechanic: 'aula_vis_polinomio',
        momento: 2,
        linear: 4,
        constante: 4,
        plano: ['Zerar o divisor', 'Calcular P(2)', 'Ler o resto'],
      },
      {
        mechanic: 'aula_vis_polinomio',
        resto: 20,
        registro: [
          {
            certo: 20,
            erros: [
              { valor: 9, fala: '9 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.' },
              {
                valor: 17,
                fala: '17 era o resto de x³ + 2x + 5. Aqui as parcelas mudaram.',
              },
              { valor: 18, fala: TRES_FATORES },
              { valor: 16, fala: 'Confira as três parcelas em x = 2: x³, 4x e o 4 do fim.' },
              { valor: 12, fala: 'Confira as três parcelas em x = 2: x³, 4x e o 4 do fim.' },
            ],
            outro: 'Troque x por 2 em cada parcela de x³ + 4x + 4 e some.',
          },
        ],
      },
      PASSO_08[1],
    ),
  ],
  // V09 · A máquina do próximo termo (nova; tabela de estados + máquina de duas entradas)
  9: [
    momento(
      9,
      {
        prompt: 'a₁ = 1 e a₂ = 3. Leve à máquina os dois termos que geram o próximo.',
        hint: 'Leve à máquina os dois termos logo antes do próximo.',
        rever: 'No vídeo: a₁ = 1, a₂ = 3; depois a₃ = 4, a₄ = 7 e a₅ = 11.',
        festa: OK_09,
      },
      {
        mechanic: 'aula_vis_recorrencia',
        momento: 1,
        a1: 1,
        a2: 3,
        plano: ['Gerar o a₃', 'Gerar o a₄', 'Gerar o a₅'],
      },
      {
        mechanic: 'aula_vis_recorrencia',
        termos: [1, 3, 4, 7, 11],
        registro: registroRecorrencia(1, 3, 1),
      },
      PASSO_09[0],
    ),
    momento(
      9,
      {
        prompt: 'Agora a₁ = 1 e a₂ = 4, sem as entradas da máquina. Digite a₃, a₄ e a₅.',
        hint: 'Some os dois termos logo antes do próximo.',
        rever: 'No vídeo: cada termo é a soma dos dois anteriores.',
        festa: FIM_09,
      },
      {
        mechanic: 'aula_vis_recorrencia',
        momento: 2,
        a1: 1,
        a2: 4,
        plano: ['Gerar o a₃', 'Gerar o a₄', 'Gerar o a₅'],
      },
      {
        mechanic: 'aula_vis_recorrencia',
        termos: [1, 4, 5, 9, 14],
        registro: registroRecorrencia(1, 4, 2),
      },
      PASSO_09[1],
    ),
  ],
  // V10 · O quadrado por camadas (nova; camadas em L + o passo da indução)
  10: [
    momento(
      10,
      {
        prompt: 'Monte o quadrado por camadas. Cada camada é um ímpar: toque nela e no quadrado.',
        hint: 'A camada nova abraça o quadrado: um braço de cada lado e o canto.',
        rever: 'No vídeo: a soma dos 7 primeiros ímpares é 7² = 49.',
        festa: OK_10,
      },
      {
        mechanic: 'aula_vis_inducao',
        momento: 1,
        cartoes: [5, 1, 11, 3, 13, 7, 9],
        plano: ['Camada nova em L', 'Até o lado 7', 'Somar tudo'],
      },
      {
        mechanic: 'aula_vis_inducao',
        total: 49,
        registro: [
          {
            certo: 49,
            erros: [
              { valor: 14, fala: '14 = 7 + 7 só conta dois lados. O quadrado tem 7 linhas de 7.' },
              { valor: 13, fala: '13 é só a última camada. Some todas, ou conte o quadrado.' },
              { valor: 36, fala: '36 é o quadrado 6 × 6: falta a camada 13.' },
              { valor: 64, fala: '64 é 8 × 8, mas o quadrado tem lado 7.' },
            ],
            outro: 'Conte os quadradinhos do quadrado: são 7 linhas iguais.',
          },
        ],
      },
      PASSO_10[0],
    ),
    momento(
      10,
      {
        prompt: 'O quadrado antigo tem lado k = 4. Qual camada leva ao lado k + 1?',
        hint: 'Conte a camada nova: dois braços de k e o canto.',
        rever: 'No vídeo: o termo novo é 2k + 1, e k² + 2k + 1 = (k + 1)².',
        festa: FIM_10,
      },
      {
        mechanic: 'aula_vis_inducao',
        momento: 2,
        k: 4,
        plano: ['Camada nova', 'Fechar o quadrado', 'Conferir com k = 4'],
      },
      {
        mechanic: 'aula_vis_inducao',
        total: 25,
        registro: [
          {
            certo: 25,
            erros: [
              { valor: 81, fala: '81 é (2k + 1)² = 9 × 9, não o quadrado novo.' },
              { valor: 17, fala: '17 = 16 + 1: a camada nova tem 9 quadradinhos, não 1.' },
              { valor: 24, fala: '16 + 8 esquece o canto: a camada tem 9.' },
            ],
            outro: 'Some os 16 da parte antiga com os 9 da camada nova.',
          },
        ],
      },
      PASSO_10[1],
    ),
  ],
}
