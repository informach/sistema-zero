import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { type PassoVis, temaVisionario, visConfig, visSolucao } from './wr-comum'

/**
 * Os dois momentos das aulas do Visionário com a mecânica nova do grupo 4 (V20 a tabela das
 * moedas, `aula_vis_tabela_casos`), com as falas, os números, as previsões e as fronteiras do
 * protótipo do canvas de 18/12/2026 (`gen-aulas-vis/v20.py`, `V20-Moeda.dc.html`). O `prompt` é a
 * primeira fala do Zappy no momento (depois da previsão); `hints`, a dica do momento; `rever`, a
 * frase do vídeo; a `explanation` da solução e a fala da condição certa da fronteira, a fala da
 * festa (no momento 1, `MSG.ok`; no momento 2, `MSG.fim`).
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

// ── V20 · A tabela das moedas ───────────────────────────────────────────────────────────────
const OK_20 = 'Isso! 4 casos com a mesma chance; só coroa-coroa fica sem cara: 3/4.'
const FIM_20 = 'Isso! A soma 7 ocupa 6 das 36 casas: 6/36 = 1/6.'
const V20_M1: PassoVis = {
  prever: {
    perg: 'Lançando duas moedas justas de forma independente, a chance de sair pelo menos uma cara passa de 1/2?',
    ops: ['Passa', 'Não passa'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'A chance de "A ou B" é sempre a de A mais a de B.',
    casos: [
      {
        t: '2 caras ou 2 coroas',
        fala: '1/4 + 1/4 = 2/4, e a tabela tem 2 casas assim. Este caso só confirma.',
      },
      {
        t: '1ª cara ou 2ª cara',
        fala: '1/2 + 1/2 = 1, mas a tabela mostra 3 casas de 4. A afirmação cai!',
      },
      {
        t: '1ª cara ou 1ª coroa',
        fala: '1/2 + 1/2 = 1: uma das duas sempre sai. Também só confirma.',
      },
    ],
    casoCerto: 1,
    perg: 'Quando dá para somar as chances de A e de B?',
    condicoes: [
      {
        t: 'Quando as moedas são justas.',
        porque: 'As moedas são justas, e 1/2 + 1/2 = 1 passa de 3/4.',
      },
      {
        t: 'Quando A e B têm a mesma chance.',
        porque: '1ª cara e 2ª cara têm 1/2 cada, e a soma 1 passa de 3/4.',
      },
      { t: 'Quando A e B não podem acontecer juntos.', porque: '' },
    ],
    certa: 2,
  },
}
const V20_M2: PassoVis = {
  prever: {
    perg: 'Agora 2 dados. A soma 7 e a soma 2 têm a mesma chance?',
    ops: ['Mesma chance', 'A 7 tem mais', 'A 2 tem mais'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Resultados que dá para listar têm sempre a mesma chance.',
    casos: [
      {
        t: 'Os 36 pares da tabela',
        fala: 'Cada par é uma casa: 1/36 para cada um. Este caso só confirma.',
      },
      {
        t: 'As 6 faces de 1 dado',
        fala: 'Dado justo: 1/6 para cada face. Este caso também só confirma.',
      },
      {
        t: 'As 11 somas de 2 dados',
        fala: 'A soma 2 tem 1 casa e a soma 7 tem 6: chances diferentes. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Quando os resultados listados têm a mesma chance?',
    condicoes: [
      { t: 'Quando cada resultado ocupa uma só casa da tabela.', porque: '' },
      {
        t: 'Quando os dados são justos.',
        porque: 'Os dados são justos, e a soma 7 tem 6 casas contra 1 da soma 2.',
      },
      {
        t: 'Quando há menos de 12 resultados.',
        porque: 'São só 11 somas, e a 7 tem 6 casas contra 1 da soma 2.',
      },
    ],
    certa: 0,
  },
}

export const W4_AULAS: AulasFaiscaDoGrupo = {
  // V20 · A tabela das moedas (nova; base A04): 2 moedas, 2 × 2 = 4 e 4 − 1 = 3 (3/4); 2 dados,
  // as 6 casas da soma 7 em 36 (1/6).
  20: [
    momento(
      20,
      {
        prompt: 'Duas moedas. Toque numa face da 1ª moeda para testar as faces da 2ª.',
        hint: 'Toque numa face da 1ª moeda: ela testa as duas faces da 2ª.',
        rever: 'No vídeo: o contrário é nenhuma cara, com chance 1/4. Logo, 1 − 1/4 = 3/4.',
        festa: OK_20,
      },
      {
        mechanic: 'aula_vis_tabela_casos',
        momento: 1,
        objeto: 'moedas',
        plano: ['Todos os casos', 'Tirar sem cara', 'A chance'],
      },
      {
        mechanic: 'aula_vis_tabela_casos',
        registro: [
          {
            certo: 4,
            erros: [
              {
                valor: 3,
                fala: '3 conta 2 caras, 1 cara e 0 cara. Mas cara-coroa e coroa-cara são 2 casas.',
              },
              {
                valor: 2,
                fala: '2 são as moedas. Cada uma tem 2 faces: conte as casas, 2 linhas de 2.',
              },
            ],
            outro: 'Conte as casas da tabela: 2 linhas de 2.',
          },
          {
            certo: 3,
            erros: [
              {
                valor: 4,
                fala: '4 conta também coroa-coroa, que não tem cara. Tire esse caso.',
              },
              {
                valor: 2,
                fala: 'Cara-coroa e coroa-cara são casos diferentes, e os dois têm cara.',
              },
              {
                valor: 1,
                fala: 'Ao menos uma cara vale também para as casas com uma cara só.',
              },
            ],
            outro: 'Confira: 4 menos o caso sem cara.',
          },
        ],
        // O que o protótipo acende: qualquer erro em “2 × 2” mostra 2 casas por linha; em
        // “4 − 1”, o 4 pisca o X e o 2 e o 1 mostram as casas com cara de cada linha.
        realce: [
          { lacuna: 0, valor: 3, marca: 'contas-todas' },
          { lacuna: 0, valor: 2, marca: 'contas-todas' },
          { lacuna: 0, marca: 'contas-todas' },
          { lacuna: 1, valor: 4, marca: 'sem-cara' },
          { lacuna: 1, valor: 2, marca: 'contas' },
          { lacuna: 1, valor: 1, marca: 'contas' },
        ],
      },
      V20_M1,
    ),
    momento(
      20,
      {
        prompt: 'Agora dois dados. Toque num número do 1º dado: a linha ganha as somas.',
        hint: 'Preencha a tabela e procure as casas com soma 7.',
        rever: 'No vídeo: há 6 pares com soma 7 entre os 36. 6/36 = 1/6.',
        festa: FIM_20,
      },
      {
        mechanic: 'aula_vis_tabela_casos',
        momento: 2,
        objeto: 'dados',
        soma: 7,
        plano: ['Todos os pares', 'Marcar soma 7', 'A chance'],
      },
      {
        mechanic: 'aula_vis_tabela_casos',
        registro: [
          {
            certo: 6,
            erros: [
              {
                valor: 11,
                fala: 'Há 11 somas, de 2 a 12, mas não valem igual: a 7 tem 6 casas; a 2, só 1.',
              },
              {
                valor: 36,
                fala: '36 são todos os pares. A soma 7 tem 6 deles: 6 em 36 é 1 em quantas?',
              },
              { valor: 7, fala: '7 é a soma pedida. A chance vem das casas: 6 em 36.' },
            ],
            outro: 'Separe as 36 casas em grupos de 6, um para cada soma 7 marcada.',
          },
        ],
        // Qualquer número errado faz as casas da soma 7 piscarem.
        realce: [
          { lacuna: 0, valor: 11, marca: 'soma' },
          { lacuna: 0, valor: 36, marca: 'soma' },
          { lacuna: 0, valor: 7, marca: 'soma' },
          { lacuna: 0, marca: 'soma' },
        ],
      },
      V20_M2,
    ),
  ],
}
