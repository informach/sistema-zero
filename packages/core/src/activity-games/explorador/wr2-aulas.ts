import { AULAS_ARQUITETO_BASE } from '../aulas-arquiteto'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { momentoDe, type PassoVis, temaVisionario, visionario } from './wr-comum'

/**
 * Os dois momentos das aulas do Visionário do grupo wr2, que reaproveitam o brinquedo do Arquiteto:
 * V14←A17, V15←A15, V16←A16, V17←A14, V18←A18, V21←A21, V22←A22 e V23←A22 (momentos trocados).
 *
 * Os protótipos (`gen-aulas-vis/vNN.py`, canvas de 18/12/2026), conferidos linha a linha contra
 * `gen-aulas-arq/aNN.py`, têm o mesmo brinquedo, os mesmos números, falas, dicas, plano e previsão
 * do Arquiteto; mudam o tema (o do módulo do Visionário) e o passo final: no lugar da revisão
 * (`REVISAR`), a fronteira (`FRONTEIRA`). Por isso cada momento parte do momento do Arquiteto e
 * passa por `visionario` com o tema, a previsão e a fronteira do protótipo (a fala da condição
 * certa é a da festa, `explanation`). O que muda além disso:
 * - V17, momento 2: o "No vídeo:" é o caso do vídeo do Visionário, de (1, 2) a (7, 10).
 * - V21, momento 2: o 3º passo do plano passa de "Revisar" a "Concluir".
 * - V23: o brinquedo da A22 com os momentos trocados. O momento 1 é o jogo dos dois montes (o
 *   exemplo do vídeo de argumentação) e o momento 2, o monte de 5 (a verificação), com a 1ª fala,
 *   o "No vídeo:" e a festa do protótipo. O momento 2 tira a 1ª lacuna ("2 pares e a sobra": o
 *   desenho já mostra a sobra) e pede só "a sobra ☐ fica" (`sobraNoDesenho` do
 *   `aula_inv_invariante`, com uma lacuna só e a fala do protótipo depois das 4 jogadas).
 *
 * A V20 (base A04, com moedas e dados) tem brinquedo próprio, `aula_vis_tabela_casos` (`./w4`), e
 * fica em `./w4-aulas`.
 */

const par = (
  aula: number,
  aulaArquiteto: number,
  [m1, m2]: readonly [PassoVis, PassoVis],
  muda: Readonly<{
    m1?: Parameters<typeof visionario>[3]
    m2?: Parameters<typeof visionario>[3]
  }> = {},
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  visionario(momentoDe(AULAS_ARQUITETO_BASE, aulaArquiteto, 1), temaVisionario(aula), m1, muda.m1),
  visionario(momentoDe(AULAS_ARQUITETO_BASE, aulaArquiteto, 2), temaVisionario(aula), m2, muda.m2),
]

/** A lacuna "a sobra ☐ fica" do registro do monte (a 2ª da A22): na V23, a única. */
const sobraQueFica = (base: AulaFaiscaMomento) =>
  (base.solution as unknown as Readonly<{ registro: readonly unknown[] }>).registro.slice(1)

// ── O passo do Visionário dos protótipos (`PREVER` e `FRONTEIRA`), momento a momento ──────────
// V14 · Os ângulos do polígono
const V14_M1: PassoVis = {
  prever: {
    perg: 'Quantos triângulos saem de um canto do pentágono?',
    ops: ['5, um por lado', 'Menos de 5'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'De qualquer canto, as diagonais ficam dentro do polígono.',
    casos: [
      { t: 'Triângulo', fala: 'O triângulo não tem diagonal: nem testa a afirmação.' },
      {
        t: 'Pentágono regular',
        fala: 'Do canto amarelo, as 2 diagonais ficam dentro. Este caso só confirma.',
      },
      {
        t: 'Seta: um canto para dentro',
        fala: 'Na seta, a diagonal entre as duas pontas de trás passa por fora. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Para a afirmação valer, como precisa ser o polígono?',
    condicoes: [
      {
        t: 'Com um número par de lados.',
        porque: 'A seta tem 4 lados, par, e a diagonal sai para fora.',
      },
      { t: 'Sem nenhum canto para dentro (convexo).', porque: '' },
      {
        t: 'Desenhado bem grande.',
        porque: 'Ampliar a seta não adianta: a diagonal continua por fora.',
      },
    ],
    certa: 1,
  },
}
const V14_M2: PassoVis = {
  prever: {
    perg: 'Um lado a mais (6 lados). A soma cresce quanto?',
    ops: ['Mais 180°', 'Mais 360°', 'Não muda'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Num hexágono, cada ângulo interno mede 120°.',
    casos: [
      {
        t: 'Hexágono regular',
        fala: 'Os 6 ângulos são iguais: 720 ÷ 6 = 120°. Este caso só confirma.',
      },
      {
        t: 'Hexágono em forma de L',
        fala: 'O L tem cantos de 90° e um de 270°: soma 720, mas nenhum mede 120°. A afirmação cai!',
      },
      {
        t: 'Pentágono regular',
        fala: 'O pentágono tem 5 lados: nem testa a afirmação sobre o hexágono.',
      },
    ],
    casoCerto: 1,
    perg: 'Quando cada ângulo mede mesmo 120°?',
    condicoes: [
      { t: 'Quando a soma dá 720°.', porque: 'O L soma 720° e tem cantos de 90° e de 270°.' },
      {
        t: 'Quando o hexágono tem 6 cantos.',
        porque: 'O L tem 6 cantos e nenhum deles mede 120°.',
      },
      { t: 'Quando os 6 ângulos são iguais entre si.', porque: '' },
    ],
    certa: 2,
  },
}
// V15 · Mesma forma
const V15_M1: PassoVis = {
  prever: {
    perg: 'O lado dobra. Quantas cópias do menor cobrem o maior?',
    ops: ['2 cópias', '4 cópias', '8 cópias'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Dobrar os lados dobra qualquer medida da figura.',
    casos: [
      {
        t: 'Um lado: 3 vira 6',
        fala: 'Um lado é comprimento: 3 vira 6, dobra. Este caso só confirma.',
      },
      {
        t: 'Perímetro: 12 vira 24',
        fala: 'O perímetro soma os lados: 12 vira 24, dobra. Também só confirma.',
      },
      {
        t: 'Área do triângulo de 6',
        fala: 'No maior cabem 4 cópias: a área vai de 6 a 24, não 12. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Para a afirmação valer, que medida pode ser?',
    condicoes: [
      {
        t: 'Só medidas de triângulos.',
        porque: 'O 3-4-5 é triângulo, e a área foi de 6 a 24, não 12.',
      },
      { t: 'Só comprimentos: lados e perímetro.', porque: '' },
      {
        t: 'Só figuras com ângulo reto.',
        porque: 'O 3-4-5 tem ângulo reto, e a área foi de 6 a 24, não 12.',
      },
    ],
    certa: 1,
  },
}
const V15_M2: PassoVis = {
  prever: {
    perg: 'Agora o menor tem área 12. O número de cópias muda?',
    ops: ['Continua 4', 'Vira 8'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Se um lado dobra, a área fica 4 vezes maior.',
    casos: [
      {
        t: 'Quadrado de lado 3 → 6',
        fala: 'Os 2 lados dobram: 9 vira 36, 4 vezes. Este caso só confirma.',
      },
      {
        t: 'Retângulo 2 × 3 → 4 × 3',
        fala: 'Só a base dobra: 6 vira 12, só 2 vezes. A afirmação cai!',
      },
      {
        t: 'Triângulo de área 12',
        fala: 'Todos os lados dobram: 12 vira 48, 4 vezes. Também só confirma.',
      },
    ],
    casoCerto: 1,
    perg: 'Quando dobrar o lado multiplica a área por 4?',
    condicoes: [
      {
        t: 'Quando a figura é um retângulo.',
        porque: '2 × 3 virou 4 × 3, é retângulo, e a área só dobrou: 12.',
      },
      {
        t: 'Quando o lado que dobra é a base.',
        porque: 'No 2 × 3 a base dobrou, e a área foi de 6 a 12, não 24.',
      },
      { t: 'Quando todos os lados dobram: a mesma forma.', porque: '' },
    ],
    certa: 2,
  },
}
// V16 · Os quadrados dos lados
const V16_M1: PassoVis = {
  prever: {
    perg: 'O outro lado vai dar mais ou menos que 26 − 10 = 16?',
    ops: ['Mais que 16', 'Exatamente 16', 'Menos que 16'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Em todo triângulo, a² + b² = c² (c é o maior lado).',
    casos: [
      {
        t: 'Retângulo 10 × 24',
        fala: 'Diagonal 26: 100 + 576 = 676 = 26². Este caso só confirma.',
      },
      {
        t: 'Lados 1, 2 e 5',
        fala: 'Com 1, 2 e 5 nem dá triângulo: 1 + 2 é menos que 5. Nem testa.',
      },
      {
        t: 'Lados 5, 5 e 5',
        fala: '25 + 25 = 50, não 25: sem ângulo reto não vale. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Para a afirmação valer, o que o triângulo precisa ter?',
    condicoes: [
      { t: 'Um ângulo reto, com c de frente para ele.', porque: '' },
      { t: 'Lados inteiros.', porque: '5, 5 e 5 são inteiros, e 25 + 25 = 50, não 25.' },
      { t: 'Dois lados iguais.', porque: '5, 5 e 5 tem lados iguais, e 25 + 25 = 50, não 25.' },
    ],
    certa: 0,
  },
}
const V16_M2: PassoVis = {
  prever: {
    perg: 'Agora lado 20 e diagonal 52: o dobro de 10 e 26. O outro lado também dobra?',
    ops: ['Dobra', 'Não dobra'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'No triângulo retângulo, o lado que falta é √(maior² − menor²).',
    casos: [
      { t: 'Lado 20, diagonal 52', fala: '√(2704 − 400) = √2304 = 48. Este caso só confirma.' },
      {
        t: 'Catetos 15 e 20',
        fala: 'Tirando dá √175, mas a hipotenusa é √(225 + 400) = 25. A afirmação cai!',
      },
      { t: 'Lados 6, 8 e 10', fala: 'Aqui nenhum lado falta: nem testa a afirmação.' },
    ],
    casoCerto: 1,
    perg: 'Quando tirar os quadrados acha o lado que falta?',
    condicoes: [
      {
        t: 'Quando os lados dados são inteiros.',
        porque: '15 e 20 são inteiros, e tirar dá √175, não 25.',
      },
      { t: 'Quando o maior lado dado é a hipotenusa.', porque: '' },
      {
        t: 'Quando o lado que falta é o maior.',
        porque: 'Se falta o maior, a hipotenusa, os quadrados se somam: 225 + 400.',
      },
    ],
    certa: 1,
  },
}
// V17 · A malha e a distância
const V17_M1: PassoVis = {
  prever: { perg: 'A reta AB é menor que 12 + 16?', ops: ['Menor', 'Igual', 'Maior'], certo: 0 },
  fronteira: {
    afirmacao: 'A reta AB é sempre mais curta que o caminho pela malha.',
    casos: [
      { t: 'B = (12, 16)', fala: 'AB = 20 e o caminho é 12 + 16 = 28. Este caso só confirma.' },
      { t: 'B = (12, 0)', fala: 'AB = 12 e o caminho é 12 + 0 = 12: empatou. A afirmação cai!' },
      {
        t: 'B = (−12, 16)',
        fala: 'Os lados ainda medem 12 e 16: AB = 20, menos que 28. Só confirma.',
      },
    ],
    casoCerto: 1,
    perg: 'Quando a reta é mais curta de verdade?',
    condicoes: [
      {
        t: 'Quando B está longe de A.',
        porque: '(12, 0) está a 12 de A, e a reta empata com o caminho.',
      },
      {
        t: 'Quando x e y de B são números pares.',
        porque: '12 e 0 são pares, e em (12, 0) a reta empata com o caminho.',
      },
      { t: 'Quando x e y de B são, os dois, diferentes de 0.', porque: '' },
    ],
    certa: 2,
  },
}
const V17_M2: PassoVis = {
  prever: {
    perg: 'Os dois lados dobraram (24 e 32). E a distância?',
    ops: ['Dobra', 'Quadruplica', 'Fica igual'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Se AB = 40, então B tem de ser (24, 32).',
    casos: [
      {
        t: 'B = (32, 24)',
        fala: '32 × 32 + 24 × 24 = 1024 + 576 = 1600 = 40 × 40. A afirmação cai!',
      },
      { t: 'B = (24, 32)', fala: 'É o B do brinquedo: AB = 40. Este caso só confirma.' },
      { t: 'B = (12, 16)', fala: 'Aqui AB = 20, e não 40: este caso nem testa a afirmação.' },
    ],
    casoCerto: 0,
    perg: 'Que dado a mais garante que B é (24, 32)?',
    condicoes: [
      { t: 'B tem x e y positivos.', porque: '(32, 24) tem x e y positivos e também dá AB = 40.' },
      { t: 'B tem x = 24 e y positivo.', porque: '' },
      { t: 'AB é um número inteiro.', porque: '40 é inteiro, e (32, 24) também dá AB = 40.' },
    ],
    certa: 1,
  },
}
// V18 · A pirâmide no prisma
const V18_M1: PassoVis = {
  prever: {
    perg: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    ops: ['2 vezes', '3 vezes', '4 vezes'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Uma pirâmide de base 30 é sempre um terço do prisma de 60.',
    casos: [
      {
        t: 'Pirâmide de altura 2',
        fala: '30 × 2 ÷ 3 = 20, um terço de 60. Este caso só confirma.',
      },
      {
        t: 'Pirâmide de altura 1',
        fala: '30 × 1 ÷ 3 = 10: só um sexto do prisma de 60. A afirmação cai!',
      },
      {
        t: 'Pirâmide de base 48',
        fala: 'A afirmação fala da base 30: este caso nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    perg: 'Para a afirmação valer, o que a pirâmide precisa ter?',
    condicoes: [
      { t: 'A mesma altura do prisma: 2.', porque: '' },
      {
        t: 'A base 30, igual à do prisma.',
        porque: 'A de altura 1 tem base 30 e dá 10, e não 20.',
      },
      {
        t: 'Uma ponta só, bem no alto.',
        porque: 'A de altura 1 também tem uma ponta só, e dá 10.',
      },
    ],
    certa: 0,
  },
}
const V18_M2: PassoVis = {
  prever: {
    perg: 'Base maior (48), mesma altura. O volume passa de 20?',
    ops: ['Passa', 'Não passa'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Base maior que 30 sempre dá volume maior que 20.',
    casos: [
      {
        t: 'Base 30 e altura 4',
        fala: 'A base é 30, não maior que 30: o 40 nem testa a afirmação.',
      },
      { t: 'Base 48 e altura 2', fala: '48 × 2 ÷ 3 = 32, mais que 20. Este caso só confirma.' },
      { t: 'Base 48 e altura 1', fala: '48 × 1 ÷ 3 = 16, menos que 20. A afirmação cai!' },
    ],
    casoCerto: 2,
    perg: 'Quando a base maior garante volume maior?',
    condicoes: [
      {
        t: 'Quando a base passa de 40.',
        porque: '48 passa de 40, mas com altura 1 dá 16, menos que 20.',
      },
      {
        t: 'Quando a base é um número par.',
        porque: '48 é par, e com altura 1 dá 16, menos que 20.',
      },
      { t: 'Quando a altura fica igual ou cresce.', porque: '' },
    ],
    certa: 2,
  },
}
// V21 · Pistas e contraexemplo
const V21_M1: PassoVis = {
  prever: {
    perg: 'A regra fala de todo triângulo. Ela diz algo dos quadrados?',
    ops: ['Diz', 'Não diz'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Pela regra, um cartão que não é triângulo é liso.',
    casos: [
      { t: 'Círculo liso', fala: 'Não é triângulo e é liso: este caso só confirma.' },
      {
        t: 'Triângulo listrado',
        fala: 'É triângulo: a afirmação fala dos outros. Este caso nem testa.',
      },
      {
        t: 'Círculo listrado',
        fala: 'Não é triângulo, é listrado e respeita a regra. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Para a afirmação valer, o que a regra teria de dizer?',
    condicoes: [
      { t: 'Só os triângulos são listrados.', porque: '' },
      {
        t: 'Todos os triângulos são listrados.',
        porque: 'Essa é a regra de agora, e o círculo listrado a respeita.',
      },
      {
        t: 'Há pelo menos um triângulo na mesa.',
        porque: 'Com triângulos na mesa, o círculo listrado ainda respeita a regra.',
      },
    ],
    certa: 0,
  },
}
const V21_M2: PassoVis = {
  prever: {
    perg: 'Um cartão listrado precisa ser triângulo?',
    ops: ['Precisa', 'Não precisa'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Para negar "todo triângulo é listrado", diga "nenhum é listrado".',
    casos: [
      {
        t: '1 triângulo liso, 1 listrado',
        fala: 'A regra falha, e "nenhum é listrado" também: há 1 listrado. A afirmação cai!',
      },
      {
        t: '2 triângulos listrados',
        fala: 'A regra vale e "nenhum é listrado" falha. Este caso só confirma.',
      },
      {
        t: '2 triângulos lisos',
        fala: 'A regra falha e "nenhum é listrado" vale. Também só confirma.',
      },
    ],
    casoCerto: 0,
    perg: 'Quando "nenhum é listrado" nega a regra de verdade?',
    condicoes: [
      {
        t: 'Quando há triângulos na mesa.',
        porque: 'Com 1 liso e 1 listrado há triângulos, e "nenhum" não nega a regra.',
      },
      {
        t: 'Quando todos os cartões são triângulos.',
        porque: '1 liso e 1 listrado são todos triângulos, e "nenhum" não nega.',
      },
      { t: 'Quando há um só triângulo na mesa.', porque: '' },
    ],
    certa: 2,
  },
}
// V22 · O que não muda
const V22_M1: PassoVis = {
  prever: {
    perg: 'Começando em 5, com +2 e −2, dá para chegar a 12?',
    ops: ['Dá', 'Não dá'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Com +2 e −2, o monte nunca chega a um número par.',
    casos: [
      {
        t: 'Começar com 5, alvo 12',
        fala: '5, 7, 9, 11, 13…: o 12 nunca aparece. Este caso só confirma.',
      },
      { t: 'Começar com 6, alvo 12', fala: '6, 8, 10, 12: chegou a um par. A afirmação cai!' },
      { t: 'Começar com 7, alvo 9', fala: 'O 9 é ímpar: este caso nem testa a afirmação.' },
    ],
    casoCerto: 1,
    perg: 'Para a afirmação valer, como o monte precisa começar?',
    condicoes: [
      { t: 'Com um número ímpar de peças.', porque: '' },
      { t: 'Com mais de 4 peças.', porque: '6 é mais que 4, e de 6 se chega a 12: 6, 8, 10, 12.' },
      { t: 'Só usando o +2, sem o −2.', porque: 'Só com +2, de 6 se chega a 12: 6, 8, 10, 12.' },
    ],
    certa: 0,
  },
}
const V22_M2: PassoVis = {
  prever: {
    perg: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
    ops: ['Dá', 'Não dá'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Toda jogada que mexe em a e em b conserva a soma.',
    casos: [
      { t: 'a + 1 e b − 1', fala: '(3, 9) vira (4, 8): a soma fica 12. Este caso só confirma.' },
      { t: 'a − 1 e b + 1', fala: '(3, 9) vira (2, 10): soma 12 de novo. Também só confirma.' },
      { t: 'a + 2 e b − 1', fala: '(3, 9) vira (5, 8): a soma passa a 13. A afirmação cai!' },
    ],
    casoCerto: 2,
    perg: 'Quando a jogada conserva a soma de verdade?',
    condicoes: [
      {
        t: 'Quando a jogada mexe nos dois montes.',
        porque: 'a + 2 e b − 1 mexe nos dois, e a soma vira 13.',
      },
      { t: 'Quando o que entra em a é o que sai de b.', porque: '' },
      {
        t: 'Quando a cresce e b diminui.',
        porque: 'a + 2 e b − 1 faz isso, e (3, 9) vira (5, 8): soma 13.',
      },
    ],
    certa: 1,
  },
}
// V23 · O argumento que se confere (os momentos da A22 trocados)
const V23_M1: PassoVis = {
  prever: {
    perg: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
    ops: ['Dá', 'Não dá'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Toda dupla que soma 12 pode ser alcançada de (3, 9).',
    casos: [
      { t: '(5, 8)', fala: '5 + 8 = 13, e não 12: este caso nem testa a afirmação.' },
      { t: '(5, 7)', fala: '(3, 9), (4, 8), (5, 7): chegou em 2 jogadas. Este caso só confirma.' },
      {
        t: '(2, 10)',
        fala: 'Soma 12, mas a teria de descer de 3 para 2, e a só sobe. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    perg: 'Além da soma 12, o que a dupla precisa ter?',
    condicoes: [
      { t: 'O número a entre 3 e 12.', porque: '' },
      {
        t: 'Os dois números positivos.',
        porque: '(2, 10) tem os dois positivos, e a teria de descer de 3 para 2.',
      },
      { t: 'Os dois números pares.', porque: '2 e 10 são pares, e não dá: a nunca desce de 3.' },
    ],
    certa: 0,
  },
}
const V23_M2: PassoVis = {
  prever: {
    perg: 'Agora um monte de 5 e jogadas de +2 ou −2. Dá para chegar a 12?',
    ops: ['Dá', 'Não dá'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Se não chegou ao alvo em 10 jogadas, nunca vai chegar.',
    casos: [
      { t: 'Alvo 9', fala: '5, 7, 9: chegou em 2 jogadas. Este caso nem testa a afirmação.' },
      {
        t: 'Alvo 31',
        fala: 'Em 10 jogadas, no máximo 25. Com 13 jogadas de +2: 5 + 26 = 31. A afirmação cai!',
      },
      { t: 'Alvo 12', fala: 'Não chega mesmo: 12 é par, e o jogo só tem ímpares. Só confirma.' },
    ],
    casoCerto: 1,
    perg: 'Quando "não chegou" prova "nunca chega"?',
    condicoes: [
      {
        t: 'Depois de testar 20 jogadas.',
        porque: 'O alvo 51 pede 23 jogadas de +2: 20 testes ainda não chegam lá.',
      },
      {
        t: 'Quando o alvo é maior que 5.',
        porque: '31 é maior que 5 e o jogo chega lá, com 13 jogadas de +2.',
      },
      { t: 'Quando o alvo é par: o jogo só tem ímpares.', porque: '' },
    ],
    certa: 2,
  },
}

export const WR2_AULAS: AulasFaiscaDoGrupo = {
  // V14 · Os ângulos do polígono (base A17): pentágono 540°; hexágono 720°.
  14: par(14, 17, [V14_M1, V14_M2]),
  // V15 · Mesma forma (base A15): razão 2, área 6 → 24; área 12 → 48.
  15: par(15, 15, [V15_M1, V15_M2]),
  // V16 · Os quadrados dos lados (base A16): lado 10 e diagonal 26 → 24; 20 e 52 → 48.
  16: par(16, 16, [V16_M1, V16_M2]),
  // V17 · A malha e a distância (base A14): B = (12, 16) → 20; (24, 32) → 40.
  17: par(17, 14, [V17_M1, V17_M2], {
    m2: { rever: 'No vídeo: de (1, 2) a (7, 10), os lados são 6 e 8: √(36 + 64) = 10.' },
  }),
  // V18 · A pirâmide no prisma (base A18): base 30 e altura 2 → 20; base 48 → 32.
  18: par(18, 18, [V18_M1, V18_M2]),
  // V21 · Pistas e contraexemplo (base A21): o contraexemplo abre a fronteira; plano "Concluir".
  21: par(21, 21, [V21_M1, V21_M2], {
    m2: { config: { plano: ['Montar cartões', 'Conferir a regra', 'Concluir'] } },
  }),
  // V22 · O que não muda (base A22): 5 peças e o 12; de (3, 9) até (5, 8).
  22: par(22, 22, [V22_M1, V22_M2]),
  // V23 · O argumento que se confere (base A22, momentos trocados): (3, 9) e (5, 8); 5 peças e o 12.
  23: [
    visionario(momentoDe(AULAS_ARQUITETO_BASE, 22, 2), temaVisionario(23), V23_M1, {
      prompt: 'Dois montes: a = 3 e b = 9. Passe 1 de b para a, 3 vezes. Alvo: (5, 8).',
      rever: 'No vídeo: de (3, 9), a + 1 e b − 1 conservam a soma 12; (5, 8) soma 13. (5, 7) dá.',
      config: { momento: 1 },
    }),
    visionario(momentoDe(AULAS_ARQUITETO_BASE, 22, 1), temaVisionario(23), V23_M2, {
      prompt: 'Agora um monte de 5 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes; alvo 12.',
      explanation: 'Isso! Todo número do jogo é ímpar, e 12 é par: não dá.',
      // Só "a sobra ☐ fica": o desenho já mostra a 1ª sobra (a lacuna 2 da A22 vira a única).
      config: { momento: 2, lacunas: [1], sobraNoDesenho: true },
      solution: { registro: sobraQueFica(momentoDe(AULAS_ARQUITETO_BASE, 22, 1)) },
    }),
  ],
}
