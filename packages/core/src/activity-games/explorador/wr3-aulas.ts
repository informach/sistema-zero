import { AULAS_ARQUITETO_BASE } from '../aulas-arquiteto'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { momentoDe, type PassoVis, temaVisionario, visionario } from './wr-comum'

/**
 * Os dois momentos das aulas do Visionário do grupo wr3, que reaproveitam o brinquedo do Arquiteto:
 * V26←A18 (a pirâmide no prisma), V27←A24 (o código dos símbolos), V28←A25 (a medida do meio),
 * V29←A26 (soma e diferença), V30←A27 (os dois aros), V31←A28 (duas relações em barras) e
 * V32←A29 (a máquina).
 *
 * Os protótipos (`gen-aulas-vis/v26.py` … `v32.py`, canvas de 18/12/2026) são os do Arquiteto com
 * o mesmo brinquedo; mudam o tema (o do módulo do Visionário), a previsão onde o protótipo trocou
 * e o passo final: no lugar da revisão (`REVISAR`), a fronteira (`FRONTEIRA`). Cada momento parte
 * do momento do Arquiteto (`momentoDe`) e passa por `visionario`, com o que mais mudou:
 * - V26: os números da verificação do Visionário no momento 1 (base 10 × 9 = 90, altura 2: o
 *   prisma 180 em 3 caixas e a pirâmide 60), a 1ª fala, a festa, os erros (92, 90; 90, 30) e o
 *   "No vídeo:" dos dois momentos;
 * - V28 e V30: o "No vídeo:" do momento 2.
 * V26 e V31 abrem a fronteira com a fala própria do protótipo (`perg1`).
 *
 * Arquivo do agente deste grupo: só ele mexe aqui.
 */

/** O que muda num momento além do passo do Visionário (o 4º argumento de `visionario`). */
type Muda = NonNullable<Parameters<typeof visionario>[3]>

/** Os dois momentos da aula `aula` do Visionário a partir da aula `base` do Arquiteto. */
const par = (
  aula: number,
  base: number,
  passos: readonly [PassoVis, PassoVis],
  muda: readonly [Muda, Muda] = [{}, {}],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  visionario(momentoDe(AULAS_ARQUITETO_BASE, base, 1), temaVisionario(aula), passos[0], muda[0]),
  visionario(momentoDe(AULAS_ARQUITETO_BASE, base, 2), temaVisionario(aula), passos[1], muda[1]),
]

// ── V26 · A pirâmide no prisma (base A18) ───────────────────────────────────────────────────────
const V26_M1: PassoVis = {
  prever: {
    perg: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    ops: ['2 vezes', '3 vezes', '4 vezes'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'A pirâmide sempre tem um terço do volume do prisma.',
    perg1:
      'Base 90 nos dois sólidos; o caso diz as alturas. Isso vale sempre? Toque no caso que testa.',
    casos: [
      {
        t: 'pirâmide 2, prisma 2',
        fala: 'Prisma 180, pirâmide 60: um terço. Este caso só confirma.',
      },
      {
        t: 'pirâmide 2, prisma 6',
        fala: 'Pirâmide 60, prisma 540: é um nono, não um terço. A afirmação cai!',
      },
      {
        t: 'pirâmide 6, prisma 6',
        fala: 'Prisma 540, pirâmide 180: um terço de novo. Também só confirma.',
      },
    ],
    casoCerto: 1,
    perg: 'Para a pirâmide ser um terço do prisma, o que precisa?',
    condicoes: [
      { t: 'Mesma base e mesma altura nos dois sólidos.', porque: '' },
      {
        t: 'A mesma base nos dois sólidos.',
        porque: 'No caso, os dois têm base 90 e a pirâmide é um nono: as alturas diferem.',
      },
      {
        t: 'Altura de no máximo 6.',
        porque: 'O prisma tem altura 6, e a pirâmide de 60 é só um nono dele.',
      },
    ],
    certa: 0,
  },
}
const V26_M2: PassoVis = {
  prever: {
    perg: 'Base menor (48), mesma altura. O volume passa de 60?',
    ops: ['Passa', 'Não passa'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Dobrar as medidas da base dobra o volume da pirâmide.',
    casos: [
      {
        t: '8 × 6 vira 16 × 12',
        fala: 'Base 192, altura 2: volume 128, quatro vezes 32. A afirmação cai!',
      },
      {
        t: '8 × 6 vira 16 × 6',
        fala: 'Só um lado dobra: base 96, volume 64, o dobro de 32. Só confirma.',
      },
      { t: 'a altura 2 vira 4', fala: 'Aqui muda a altura, não a base: nem testa a afirmação.' },
    ],
    casoCerto: 0,
    perg: 'Quando mexer na base dobra mesmo o volume?',
    condicoes: [
      {
        t: 'Quando a altura fica a mesma.',
        porque: 'Em 16 × 12 a altura é 2, e o volume vira 128: quatro vezes 32.',
      },
      {
        t: 'Quando as duas medidas mudam juntas.',
        porque: '16 × 12 muda as duas, e o volume fica 4 vezes maior.',
      },
      { t: 'Quando só uma medida da base dobra.', porque: '' },
    ],
    certa: 2,
  },
}

/** V26: no momento 1, os números da verificação do Visionário (base 90, altura 2 → 180 e 60). */
const V26_MUDA: readonly [Muda, Muda] = [
  {
    prompt: 'Monte o prisma de base 90 e altura 2, uma camada por vez.',
    rever: 'No vídeo: a pirâmide tem base 90 e altura 2. V = 90 × 2 ÷ 3 = 60.',
    explanation: 'Isso! O prisma tem 180, e a pirâmide enche um terço: 60.',
    config: {
      largura: 10,
      profundidade: 9,
      lacunas: [
        { caixas: 3, max: 3 },
        { caixas: 2, max: 2 },
      ],
    },
    solution: {
      registro: [
        {
          certo: 180,
          erros: [
            { valor: 92, fala: '90 + 2 soma. São 2 camadas de 90: 90 × 2.' },
            { valor: 90, fala: '90 é uma camada só. O prisma tem 2 camadas.' },
          ],
          outro: 'Conte: são 2 camadas de 90 cubinhos.',
        },
        {
          certo: 60,
          erros: [
            {
              valor: 90,
              fala: '90 é a área da base, e também a metade do prisma. A pirâmide enche um terço.',
            },
            { valor: 30, fala: '30 é um terço da base. A pirâmide é um terço do prisma todo.' },
          ],
          outro: 'Três pirâmides fazem 180. Divida 180 em 3 partes iguais.',
        },
      ],
      realce: [
        { lacuna: 0, marca: 'prisma' },
        { lacuna: 1, valor: 90, marca: 'base' },
        { lacuna: 1, valor: 30, marca: 'base' },
        { lacuna: 1, marca: 'prisma' },
      ],
    },
  },
  { rever: 'No vídeo: identifique a base e a altura perpendicular. V = Ab × h ÷ 3.' },
]

// ── V27 · O código dos símbolos (base A24) ──────────────────────────────────────────────────────
const V27_M1: PassoVis = {
  prever: {
    perg: 'Duas peças e mais 6 somam 16. Cada peça vale mais que 6?',
    ops: ['Mais que 6', 'Menos que 6'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Dividir os dois lados pelo mesmo número mantém a igualdade.',
    casos: [
      {
        t: '2 peças + 6 = 16: tirar 6',
        fala: 'Aqui se tira 6, não se divide: este caso nem testa a afirmação.',
      },
      {
        t: '2 peças = 10: dividir por 2',
        fala: '10 ÷ 2 = 5 dos dois lados: cada peça vale 5. Este caso só confirma.',
      },
      {
        t: '0 × peça = 0: dividir por 0',
        fala: '0 ÷ 0 não é um número, e 0 × peça = 0 vale para qualquer peça. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Para dividir os dois lados, o que precisa valer?',
    condicoes: [
      { t: 'O número que divide não é zero.', porque: '' },
      {
        t: 'O número que divide é par.',
        porque: '0 é par, e dividir 0 × peça = 0 por 0 não dá valor nenhum.',
      },
      {
        t: 'Os dois lados são iguais antes de dividir.',
        porque: 'Em 0 × peça = 0 os lados são iguais, e dividir por 0 não dá.',
      },
    ],
    certa: 0,
  },
}
const V27_M2: PassoVis = {
  prever: {
    perg: 'Estrela + estrela = 16 e estrela + lua = 13. A lua vale menos que a estrela?',
    ops: ['Menos', 'Mais'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Se os valores conferem uma pista, servem para o código todo.',
    casos: [
      {
        t: 'estrela 8, lua 5',
        fala: '8 + 8 = 16, 8 + 5 = 13 e 5 + 5 + 8 = 18: confere tudo. Este caso só confirma.',
      },
      {
        t: 'estrela 7, lua 6',
        fala: '7 + 6 = 13 confere a pista 2, mas 7 + 7 = 14 na pista 1, não 16. A afirmação cai!',
      },
      {
        t: 'só a estrela 8',
        fala: 'Sem a lua não dá para conferir as pistas 2 e 3: nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    perg: 'Quando um par de valores resolve mesmo o código?',
    condicoes: [
      {
        t: 'Quando confere a pista que tem a lua.',
        porque: '7 e 6 conferem a pista 2, que tem a lua, e falham na pista 1.',
      },
      { t: 'Quando confere todas as pistas.', porque: '' },
      {
        t: 'Quando os dois valores somam 13.',
        porque: '7 + 6 = 13 e mesmo assim falha: 7 + 7 = 14 na pista 1.',
      },
    ],
    certa: 1,
  },
}

// ── V28 · A medida do meio (base A25) ───────────────────────────────────────────────────────────
const V28_M1: PassoVis = {
  prever: {
    perg: 'A mediana vai ser um dos três números?',
    ops: ['Sim, um deles', 'Outro número'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'A mediana é sempre um dos valores medidos.',
    casos: [
      { t: '6, 8 e 13', fala: 'Em ordem, o do meio é 8, um dos valores. Este caso só confirma.' },
      {
        t: '13, 6 e 8',
        fala: 'São as mesmas medidas fora de ordem: dá 8 de novo. Nem testa a afirmação.',
      },
      {
        t: '6, 8, 12 e 13',
        fala: '4 medidas: o meio fica entre 8 e 12, e a mediana é 10, fora da lista. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Quando a mediana é mesmo um dos valores?',
    condicoes: [
      {
        t: 'Quando as medidas estão em ordem.',
        porque: '6, 8, 12 e 13 está em ordem, e a mediana 10 não está na lista.',
      },
      {
        t: 'Quando nenhuma medida se repete.',
        porque: 'Em 6, 8, 12 e 13 nada se repete, e a mediana 10 fica fora.',
      },
      { t: 'Quando o número de medidas é ímpar.', porque: '' },
    ],
    certa: 2,
  },
}
const V28_M2: PassoVis = {
  prever: { perg: 'Se o 13 virar 31, o que muda mais?', ops: ['A mediana', 'A média'], certo: 1 },
  fronteira: {
    afirmacao: 'Se uma medida muda, a mediana fica a mesma.',
    casos: [
      {
        t: '6, 8, 13: o 8 vira 20',
        fala: 'Em ordem, 6, 13, 20: a mediana passa de 8 para 13. A afirmação cai!',
      },
      {
        t: '6, 8, 13: o 13 vira 31',
        fala: 'Em ordem, 6, 8, 31: a mediana fica 8. Este caso só confirma.',
      },
      {
        t: '6, 8, 13: o 6 vira 2',
        fala: 'Em ordem, 2, 8, 13: a mediana fica 8. Este caso também só confirma.',
      },
    ],
    casoCerto: 0,
    perg: 'Quando mudar uma medida deixa a mediana igual?',
    condicoes: [
      { t: 'Quando só a maior medida muda e continua sendo a maior.', porque: '' },
      {
        t: 'Quando a medida nova é maior que a antiga.',
        porque: 'O 8 virou 20, que é maior, e a mediana passou para 13.',
      },
      {
        t: 'Quando a média também muda.',
        porque: 'Com o 8 virando 20, a média muda e a mediana também: vai a 13.',
      },
    ],
    certa: 0,
  },
}

// ── V29 · Soma e diferença (base A26) ───────────────────────────────────────────────────────────
const V29_M1: PassoVis = {
  prever: {
    perg: 'Soma 11, diferença 1: os dois números são quase iguais?',
    ops: ['Quase iguais', 'Bem diferentes'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Com soma e diferença inteiras, os dois números são inteiros.',
    casos: [
      {
        t: 'soma 10, diferença 1',
        fala: '10 − 1 = 9, e 9 ÷ 2 = 4,5: os números são 5,5 e 4,5. A afirmação cai!',
      },
      {
        t: 'soma 11, diferença 1',
        fala: '11 − 1 = 10, e 10 ÷ 2 = 5: os números são 6 e 5. Este caso só confirma.',
      },
      {
        t: 'soma 12, diferença 0',
        fala: 'Diferença 0: os dois são 6. Este caso também só confirma.',
      },
    ],
    casoCerto: 0,
    perg: 'Quando os dois números saem inteiros?',
    condicoes: [
      {
        t: 'Quando a soma é maior que a diferença.',
        porque: '10 é maior que 1, e mesmo assim saem 5,5 e 4,5.',
      },
      {
        t: 'Quando a diferença é 1.',
        porque: 'Soma 10 e diferença 1 dá 5,5 e 4,5: não são inteiros.',
      },
      { t: 'Quando soma e diferença são as duas pares ou as duas ímpares.', porque: '' },
    ],
    certa: 2,
  },
}
const V29_M2: PassoVis = {
  prever: {
    perg: 'Soma 14, diferença 4. O maior passa de 7?',
    ops: ['Passa', 'Não passa'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Metade da soma é sempre o maior dos dois números.',
    casos: [
      {
        t: 'soma 8, diferença 0',
        fala: 'Metade de 8 é 4, e os dois são 4. Este caso só confirma.',
      },
      {
        t: 'soma 14, diferença 4',
        fala: 'Metade de 14 é 7, mas o maior é 9: 9 + 5 = 14 e 9 − 5 = 4. A afirmação cai!',
      },
      {
        t: 'soma 14, sem a diferença',
        fala: 'Sem a diferença, o maior pode ser 8, 10, 13… Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    perg: 'Quando metade da soma é mesmo o maior?',
    condicoes: [
      { t: 'Quando a diferença é 0.', porque: '' },
      { t: 'Quando a soma é par.', porque: '14 é par, e metade dá 7; o maior é 9.' },
      { t: 'Quando a soma passa de 10.', porque: '14 passa de 10, e metade dá 7; o maior é 9.' },
    ],
    certa: 0,
  },
}

// ── V30 · Os dois aros (base A27) ───────────────────────────────────────────────────────────────
const V30_M1: PassoVis = {
  prever: {
    perg: 'Quem usa pelo menos um: dá 13 + 11 = 24?',
    ops: ['Dá 24', 'Dá menos'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Para contar quem usa pelo menos um, sempre se tira o meio.',
    casos: [
      {
        t: 'A 13, B 11, os dois 3',
        fala: '13 + 11 − 3 = 21: tirar o meio acerta. Este caso só confirma.',
      },
      {
        t: 'só A 10, só B 8, os dois 3',
        fala: 'Já são grupos sem o meio: 10 + 3 + 8 = 21. Tirar 3 daria 18. A afirmação cai!',
      },
      {
        t: 'A 13, B 11, os dois 0',
        fala: 'Sem ninguém no meio, tirar 0 não muda nada: nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    perg: 'Quando é preciso tirar o meio?',
    condicoes: [
      {
        t: 'Quando há gente nos dois aros.',
        porque: 'Em só A 10, só B 8, há 3 nos dois, e tirar o meio dá 18, não 21.',
      },
      { t: 'Quando os dados são os totais de A e de B.', porque: '' },
      {
        t: 'Quando o total passa de 20.',
        porque: 'Em só A 10, só B 8, o total é 21, e tirar o meio erra: dá 18.',
      },
    ],
    certa: 1,
  },
}
const V30_M2: PassoVis = {
  prever: {
    perg: 'Agora 15, 12 e 5 nos dois. O total passa de 27?',
    ops: ['Passa', 'Não passa'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Quem usa pelo menos um é sempre mais que o maior grupo.',
    casos: [
      { t: 'A 15, B 12, os dois 5', fala: '15 + 12 − 5 = 22, mais que 15. Este caso só confirma.' },
      {
        t: 'A 15, B 12, os dois 0',
        fala: 'Sem meio, 15 + 12 = 27, mais que 15. Também só confirma.',
      },
      {
        t: 'A 15, B 5, os dois 5',
        fala: '15 + 5 − 5 = 15: os 5 de B estão todos em A. Não passa de 15. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Quando o total passa mesmo do maior grupo?',
    condicoes: [
      { t: 'Quando o menor tem gente fora do maior.', porque: '' },
      {
        t: 'Quando o meio é menor que o grupo A.',
        porque: '5 é menor que 15, e o total fica 15: B está todo dentro de A.',
      },
      {
        t: 'Quando o grupo A tem mais de 10.',
        porque: 'A tem 15, e o total fica 15: os 5 de B estão dentro de A.',
      },
    ],
    certa: 0,
  },
}

// ── V31 · Duas relações em barras (base A28) ────────────────────────────────────────────────────
const V31_M1: PassoVis = {
  prever: {
    perg: 'Tirando a 2ª barra da 1ª, o que sobra?',
    ops: ['1 inteiro', '1 reduzido', 'Nada'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Duas relações sempre fixam um preço só para cada ingresso.',
    perg1: 'x é o inteiro e y, o reduzido. Isso vale sempre? Toque no caso que testa.',
    casos: [
      {
        t: 'só x + y = 17',
        fala: 'Com uma relação só não há duas para comparar: nem testa a afirmação.',
      },
      {
        t: '2x + y = 28 e x + y = 17',
        fala: 'Só x = 11 e y = 6 servem nas duas. Este caso só confirma.',
      },
      {
        t: '2x + 2y = 34 e x + y = 17',
        fala: '2x + 2y = 34 é x + y = 17 dobrada: 11 e 6, 10 e 7… servem. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Quando as duas relações fixam um preço só?',
    condicoes: [
      {
        t: 'Quando os dois totais são diferentes.',
        porque: '34 e 17 são diferentes, mas 2x + 2y = 34 é só a outra dobrada.',
      },
      { t: 'Quando x e y não vêm na mesma proporção.', porque: '' },
      {
        t: 'Quando há duas relações.',
        porque: 'Há duas, e mesmo assim 11 e 6 ou 10 e 7 servem nas duas.',
      },
    ],
    certa: 1,
  },
}
const V31_M2: PassoVis = {
  prever: {
    perg: 'Agora 34 e 21. A conta 34 − 21 ainda dá o inteiro?',
    ops: ['Ainda dá', 'Não dá mais'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Tirar uma relação da outra sempre deixa um tipo de ingresso só.',
    perg1: 'x é o inteiro e y, o reduzido. Isso vale sempre? Toque no caso que testa.',
    casos: [
      {
        t: '2x + y = 34 e x + y = 21',
        fala: '34 − 21: sobra x = 13, só o inteiro. Este caso só confirma.',
      },
      {
        t: '2x + y = 34 e x + 2y = 29',
        fala: 'Tirando uma da outra, sobra x − y = 5: os dois tipos continuam. A afirmação cai!',
      },
      {
        t: 'x + y = 21 e y = 8',
        fala: 'Tirando, sobra x = 13: o y já estava sozinho. Também só confirma.',
      },
    ],
    casoCerto: 1,
    perg: 'Quando tirar uma da outra deixa um tipo só?',
    condicoes: [
      {
        t: 'Quando a 1ª relação tem o total maior.',
        porque: '34 é maior que 29, e tirando sobra x − y = 5: dois tipos.',
      },
      {
        t: 'Quando os preços são números inteiros.',
        porque: '13 e 8 são inteiros, e tirando ainda sobra x − y = 5.',
      },
      { t: 'Quando um tipo aparece o mesmo número de vezes nas duas.', porque: '' },
    ],
    certa: 2,
  },
}

// ── V32 · A máquina (base A29) ──────────────────────────────────────────────────────────────────
const V32_M1: PassoVis = {
  prever: {
    perg: 'Para achar a entrada, você desfaz primeiro qual passo?',
    ops: ['O × 2', 'O + 5'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Desfazer na mesma ordem da máquina também acha a entrada.',
    casos: [
      {
        t: '× 4 só: saída 20',
        fala: 'Com um passo só não há ordem para trocar: 20 ÷ 4 = 5. Nem testa a afirmação.',
      },
      {
        t: '+ 5, + 3: saída 20',
        fala: '20 − 5 − 3 = 12 e 20 − 3 − 5 = 12: com duas somas dá igual. Só confirma.',
      },
      {
        t: '+ 1, × 2: saída 10',
        fala: 'Mesma ordem: (10 − 1) ÷ 2 = 4,5. Mas (4 + 1) × 2 = 10: era 4. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Quando a ordem de desfazer não importa?',
    condicoes: [
      { t: 'Quando os passos são só somas ou só multiplicações.', porque: '' },
      {
        t: 'Quando a saída é um número par.',
        porque: '10 é par, e desfazer na mesma ordem deu 4,5 em vez de 4.',
      },
      {
        t: 'Quando a entrada é um número inteiro.',
        porque: 'A entrada 4 é inteira, e mesmo assim a mesma ordem errou.',
      },
    ],
    certa: 0,
  },
}
const V32_M2: PassoVis = {
  prever: {
    perg: 'Nova máquina: + 3 e depois × 3. Saiu 33. O primeiro a desfazer muda?',
    ops: ['Muda: agora é o × 3', 'Não: ainda é a soma'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Toda máquina de + e × pode ser desfeita a partir da saída.',
    casos: [
      {
        t: '+ 3, × 3: saída 33',
        fala: '33 ÷ 3 = 11 e 11 − 3 = 8: volta certinho. Este caso só confirma.',
      },
      {
        t: '× 0, + 5: saída 5',
        fala: '× 0 apaga a entrada: 1, 2 ou 9 saem 5. Não há como voltar. A afirmação cai!',
      },
      { t: '× 3, + 3: saída 33', fala: '33 − 3 = 30 e 30 ÷ 3 = 10: volta também. Só confirma.' },
    ],
    casoCerto: 1,
    perg: 'Quando dá para desfazer e achar uma só entrada?',
    condicoes: [
      {
        t: 'Quando a saída é um número inteiro.',
        porque: 'Na máquina × 0, + 5 a saída 5 é inteira, e a entrada não volta.',
      },
      { t: 'Quando nenhum passo multiplica por 0.', porque: '' },
      {
        t: 'Quando a máquina tem só 2 passos.',
        porque: '× 0, + 5 tem só 2 passos e mesmo assim não volta.',
      },
    ],
    certa: 1,
  },
}

/** Os momentos das aulas do Visionário do grupo wr3 (V26 a V32). */
export const WR3_AULAS: AulasFaiscaDoGrupo = {
  26: par(26, 18, [V26_M1, V26_M2], V26_MUDA),
  27: par(27, 24, [V27_M1, V27_M2]),
  28: par(
    28,
    25,
    [V28_M1, V28_M2],
    [{}, { rever: 'No vídeo: um valor extremo costuma mudar mais a média que a mediana.' }],
  ),
  29: par(29, 26, [V29_M1, V29_M2]),
  30: par(
    30,
    27,
    [V30_M1, V30_M2],
    [{}, { rever: 'No vídeo: o desenho precisa distinguir só A, ambos, só B e nenhum.' }],
  ),
  31: par(31, 28, [V31_M1, V31_M2]),
  32: par(32, 29, [V32_M1, V32_M2]),
}
