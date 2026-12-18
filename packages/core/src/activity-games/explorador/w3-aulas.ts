import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { type PassoVis, temaVisionario, visConfig, visSolucao } from './wr-comum'

/**
 * Os dois momentos das aulas do Visionário com as mecânicas novas do grupo 3 (V33 peças iguais e
 * separadores, V34 entre dois quadrados), com as falas, os números, as previsões e as fronteiras
 * dos protótipos do canvas de 18/12/2026 (`gen-aulas-vis/v33.py`, `v34.py`). O `prompt` é a
 * primeira fala do Zappy no momento (depois da previsão); `hints`, a dica do momento; `rever`, a
 * frase do vídeo; a `explanation` da solução e a fala da condição certa da fronteira, a fala da
 * festa (no momento 1, `MSG.ok`; no momento 2, `MSG.fim`).
 *
 * As duas aulas partiam dos brinquedos do Arquiteto (A19 e A23), mas os protótipos pedem o que a
 * config deles não permite; o passo do Visionário e os textos que o grupo wr3 tinha deixado prontos
 * vieram para cá.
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

// ── V33 · Peças iguais e separadores ──────────────────────────────────────────────────────
const OK_33 = 'Isso! 2 separadores em 8 posições: 8 × 7 ÷ 2 = 28 distribuições.'
const FIM_33 = '21 filas: 2 separadores em 7 posições, 7 × 6 ÷ 2 = 21.'
const PASSO_33: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: '6 peças iguais em 3 caixas, vazia vale. Quantas distribuições?',
      ops: ['Menos de 20', 'De 20 a 40', 'Mais de 40'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'n peças iguais em 3 caixas dão sempre C(n + 2, 2) jeitos.',
      casos: [
        {
          t: '4 peças, vazia vale',
          fala: 'C(6, 2) = 15, como no vídeo: 4 peças dão 15 filas. Este caso só confirma.',
        },
        {
          t: '6 peças, 1 caixa só',
          fala: 'Com 1 caixa só não há separador: é 1 jeito. Nem testa a afirmação.',
        },
        {
          t: '6 peças, sem caixa vazia',
          fala: 'C(8, 2) = 28 conta 6, 0, 0. Sem vazia são só C(5, 2) = 10. A afirmação cai!',
        },
      ],
      casoCerto: 2,
      perg: 'Para a afirmação valer, o que o problema precisa permitir?',
      condicoes: [
        {
          t: 'As peças serem iguais.',
          porque: 'No caso sem caixa vazia as peças são iguais, e 28 ainda erra: são 10.',
        },
        { t: 'Caixa vazia valer.', porque: '' },
        {
          t: 'As caixas serem 3.',
          porque: 'Eram 3 caixas, e sem caixa vazia o certo é 10, não 28.',
        },
      ],
      certa: 1,
    },
  },
  {
    prever: {
      perg: 'De 6 para 5 peças. As distribuições...',
      ops: ['Caem 1', 'Caem 7', 'Não mudam'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'Para contar as filas de P posições, faça sempre P × (P − 1) ÷ 2.',
      casos: [
        {
          t: '5 peças, 3 caixas',
          fala: '7 × 6 ÷ 2 = 21, como na fila de 7 posições. Este caso só confirma.',
        },
        {
          t: '5 peças, 4 caixas',
          fala: '4 caixas pedem 3 separadores: 8 × 7 × 6 ÷ 6 = 56, não 28. A afirmação cai!',
        },
        {
          t: '0 peças, 3 caixas',
          fala: 'Sem peças, 2 posições: 2 × 1 ÷ 2 = 1, tudo vazio. Também só confirma.',
        },
      ],
      casoCerto: 1,
      perg: 'Quando P × (P − 1) ÷ 2 conta as filas certinho?',
      condicoes: [
        { t: 'Quando são 3 caixas: 2 separadores.', porque: '' },
        {
          t: 'Quando há pelo menos 1 peça.',
          porque: 'Com 5 peças e 4 caixas a conta dá 28, e são 56 filas.',
        },
        {
          t: 'Quando caixa vazia vale.',
          porque: 'Com 4 caixas, vazia valendo, são 56 filas, não 28.',
        },
      ],
      certa: 0,
    },
  },
]
const V33: readonly [AulaFaiscaMomento, AulaFaiscaMomento] = [
  momento(
    33,
    {
      prompt:
        '6 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição.',
      hint: 'Ponha os 2 separadores. Cada fila diferente é uma distribuição.',
      rever: 'No vídeo: 6 peças e duas barras. Escolher 2 lugares em 8: C(8, 2) = 28.',
      festa: OK_33,
    },
    {
      mechanic: 'aula_vis_separadores',
      momento: 1,
      pecas: 6,
      listar: 3,
      plano: ['Pôr os separadores', 'Listar algumas', 'Contar sem listar'],
    },
    {
      mechanic: 'aula_vis_separadores',
      filas: 28,
      registro: [
        {
          certo: 28,
          erros: [
            {
              valor: 56,
              fala: '8 × 7 = 56 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
            },
            {
              valor: 10,
              fala: '10 seria sem caixa vazia. Aqui vale: a fila 6, 0, 0 também conta.',
            },
            { valor: 15, fala: '15 era com 4 peças, em 6 posições. Agora são 8 posições.' },
            { valor: 64, fala: '8 × 8 deixa os 2 separadores na mesma posição. Não pode.' },
          ],
          outro: 'Faça 8 × 7 e divida por 2. Cada fila é uma escolha de 2 posições.',
        },
      ],
      realce: [{ lacuna: 0, valor: 10, marca: 'vazia' }],
    },
    PASSO_33[0],
  ),
  momento(
    33,
    {
      prompt: 'Agora 5 peças e 7 posições. Monte uma fila com os 2 separadores.',
      hint: 'Cada fila é uma escolha de 2 posições em 7 para os separadores.',
      rever: 'No vídeo: 4 peças e duas barras em 6 lugares: C(6, 2) = 15.',
      festa: FIM_33,
    },
    {
      mechanic: 'aula_vis_separadores',
      momento: 2,
      pecas: 5,
      plano: ['Pôr os separadores', 'Contar as filas'],
    },
    {
      mechanic: 'aula_vis_separadores',
      filas: 21,
      registro: [
        {
          certo: 21,
          erros: [
            {
              valor: 42,
              fala: '7 × 6 = 42 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
            },
            {
              valor: 6,
              fala: 'Caixa vazia vale: a fila 5, 0, 0 também conta. 6 é sem caixa vazia.',
            },
            { valor: 28, fala: '28 era com 6 peças, em 8 posições. Agora são 7 posições.' },
            { valor: 15, fala: '15 seria com 4 peças, em 6 posições. Agora são 7 posições.' },
            { valor: 49, fala: '7 × 7 deixa os 2 separadores na mesma posição. Não pode.' },
          ],
          outro: 'São 7 posições. Escolha 2 para os separadores: 7 × 6, e divida por 2.',
        },
      ],
      realce: [{ lacuna: 0, valor: 6, marca: 'vazia' }],
    },
    PASSO_33[1],
  ),
]

// ── V34 · Entre dois quadrados ────────────────────────────────────────────────────────────
const OK_34 = 'Isso! 36 < 37 < 49: √37 fica entre 6 e 7. O menor é 6.'
const FIM_34 = '81 < 90 < 100: √90 fica entre 9 e 10. O menor é 9.'
const PASSO_34: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: '√37 é um número inteiro?',
      ops: ['Sim, é inteiro', 'Não: fica entre dois'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'A raiz de um número inteiro sempre fica entre dois inteiros.',
      casos: [
        { t: '√37', fala: '36 < 37 < 49: fica entre 6 e 7. Este caso só confirma.' },
        {
          t: '√36',
          fala: '6 × 6 = 36: √36 = 6 exato, não fica entre dois inteiros. A afirmação cai!',
        },
        { t: '√2,25', fala: '2,25 nem é inteiro: a afirmação não fala dele. Nem testa.' },
      ],
      casoCerto: 1,
      perg: 'Para a afirmação valer, como precisa ser o número?',
      condicoes: [
        { t: 'Ser maior que 30.', porque: '36 é maior que 30, e √36 = 6 é inteiro.' },
        { t: 'Não ser um quadrado perfeito, como 36 = 6 × 6.', porque: '' },
        { t: 'Ser par.', porque: '36 é par, e √36 = 6 não fica entre dois inteiros.' },
      ],
      certa: 1,
    },
  },
  {
    prever: {
      perg: 'De 37 para 90 quadradinhos. A raiz chega a dobrar?',
      ops: ['Chega a dobrar', 'Não chega'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'A raiz de uma soma é a soma das raízes: √(a + b) = √a + √b.',
      casos: [
        {
          t: '√(81 + 9)',
          fala: '√81 + √9 = 9 + 3 = 12, mas 12 × 12 = 144, não 90. A afirmação cai!',
        },
        {
          t: '√(9 + 0)',
          fala: '√9 + √0 = 3 + 0 = 3, que é √9. Com zero dá certo: só confirma.',
        },
        {
          t: '√(9 × 16)',
          fala: 'Aqui é um produto: √144 = 12 = 3 × 4. Nem testa a afirmação da soma.',
        },
      ],
      casoCerto: 0,
      perg: 'Quando √(a + b) = √a + √b vale de verdade?',
      condicoes: [
        {
          t: 'Quando a e b são quadrados perfeitos.',
          porque: '81 e 9 são quadrados perfeitos, e 9 + 3 = 12 não é √90.',
        },
        {
          t: 'Quando a + b é menor que 100.',
          porque: '81 + 9 = 90 é menor que 100, e mesmo assim falha.',
        },
        { t: 'Quando a ou b é 0.', porque: '' },
      ],
      certa: 2,
    },
  },
]
const V34: readonly [AulaFaiscaMomento, AulaFaiscaMomento] = [
  momento(
    34,
    {
      prompt:
        '√37: cresça o quadrado até passar de 37 quadradinhos. Toque em + borda, ou arraste o canto.',
      hint: 'Cresça o quadrado até passar de 37. O de antes ainda cabia.',
      rever: 'No vídeo: 36 < 37 < 49, então a raiz de 37 fica entre 6 e 7.',
      festa: OK_34,
    },
    {
      mechanic: 'aula_vis_entre_quadrados',
      momento: 1,
      numero: 37,
      plano: ['Passar de 37', 'O que cabe', 'Os vizinhos'],
    },
    {
      mechanic: 'aula_vis_entre_quadrados',
      menor: 6,
      registro: [
        {
          certo: 6,
          erros: [
            {
              valor: 7,
              fala: '7 × 7 = 49 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.',
            },
            { valor: 18, fala: '36 ÷ 2 = 18 é a metade, não a raiz. 18 × 18 = 324.' },
            {
              valor: 36,
              fala: '36 é a área, todos os quadradinhos. A raiz é o lado: uma fila só.',
            },
          ],
          outro: 'A raiz de 36 é o lado do quadrado de 36. Conte a fila de cima.',
        },
      ],
      faixas: [
        {
          de: 1,
          ate: 15,
          fala: 'Com lado {n} seriam {n} × {n} = {q}, não 36. Conte a fila de cima.',
          marca: 'fila',
        },
      ],
      abaixo: '6 × 6 = 36 ainda é menos que 37: a raiz passa de 6.',
      acima: '7 × 7 = 49 já passa de 37: a raiz fica antes de 7.',
      realce: [
        { lacuna: 0, valor: 7, marca: 'fila' },
        { lacuna: 0, valor: 36, marca: 'fila' },
        { lacuna: 0, marca: 'fila' },
      ],
    },
    PASSO_34[0],
  ),
  momento(
    34,
    {
      prompt: 'Agora 90 quadradinhos. Cresça até passar e ache o menor inteiro.',
      hint: 'Cresça até passar de 90. Compare com os quadrados vizinhos.',
      rever: 'No vídeo: 16 < 20 < 25, então a raiz de 20 está entre 4 e 5.',
      festa: FIM_34,
    },
    {
      mechanic: 'aula_vis_entre_quadrados',
      momento: 2,
      numero: 90,
      plano: ['Passar de 90', 'O menor inteiro'],
    },
    {
      mechanic: 'aula_vis_entre_quadrados',
      menor: 9,
      registro: [
        {
          certo: 9,
          erros: [
            {
              valor: 10,
              fala: '10 × 10 = 100 já passa de 90: a raiz fica antes de 10. Esse é o maior.',
            },
            { valor: 45, fala: '90 ÷ 2 = 45 é a metade, não a raiz. 45 × 45 = 2.025.' },
            {
              valor: 81,
              fala: '81 é a área do 9 por 9, não o lado. Conte a fila de cima sem a borda.',
            },
            { valor: 90, fala: '90 é a quantidade de quadradinhos. A raiz é um lado.' },
          ],
          outro: 'Sem a borda amarela o quadrado cabe em 90. Conte o lado dele.',
        },
      ],
      faixas: [
        {
          de: 1,
          ate: 8,
          fala: '{n} × {n} = {q} cabe, mas 9 × 9 = 81 também cabe. Há um inteiro maior.',
          marca: 'fila',
        },
        {
          de: 11,
          ate: 15,
          fala: '{n} × {n} = {q} passa bem de 90. Olhe o quadrado que passou primeiro.',
        },
      ],
      realce: [
        { lacuna: 0, valor: 10, marca: 'fila' },
        { lacuna: 0, marca: 'fila' },
      ],
    },
    PASSO_34[1],
  ),
]

/** Os momentos das aulas do Visionário do grupo w3 (V33 e V34). */
export const W3_AULAS: AulasFaiscaDoGrupo = {
  33: V33,
  34: V34,
}
