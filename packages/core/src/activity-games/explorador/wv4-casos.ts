import type { CasosDoVisionario } from './visionario-casos'

/**
 * O caso próprio do Visionário nas aulas 16 a 19 (revisão de 22/12/2026; ver `visionario-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os números saem da mecânica (`q1.ts` para a aula 16, `n2.ts` para a 17 e a 18, `w2.ts` para a
 * 19) e são conferidos em `tests/aulas-visionario-casos-4.test.ts`. As dicas, os retornos de
 * resposta errada e as previsões apontam o que conferir, sem dizer a resposta de uma lacuna ainda
 * vazia nem o resultado; a festa (`explanation`) e as falas da fronteira (que só aparecem depois
 * do acerto) podem.
 */

// Aula 16 · Distâncias com triângulos retângulos (`aula_arq_pitagoras`).
// Antes: lado 10 e diagonal 26 (outro lado 24) e lado 20 e diagonal 52 (48), os números do
// protótipo que o Realizador 37 herda; a dica do momento 2 dava a conta ("2704 − 400").
// O Arquiteto 16 usa 8 e 17 (15) e 20 e 29 (21).
// Agora: lado 12 e diagonal 37 → 1369 − 144 = 1225 = 35 × 35: o outro lado é 35 (e não
// 37 − 12 = 25). Momento 2: lado 60 e diagonal 61, quase iguais → 3721 − 3600 = 121 = 11 × 11: o
// outro lado é 11 (e não 61 − 60 = 1).
// `semAntecipar` (`q1.ts`, só a tela): o pedido do lado não diz o quadrado antes de ele ser
// registrado.
const V16_M1 = {
  prompt:
    'Um retângulo tem lado 12 e diagonal 37. Qual é o outro lado? Toque primeiro na hipotenusa.',
  hints: ['A hipotenusa fica de frente para o ângulo reto. Qual lado do triângulo é esse?'],
  config: { lado: 12, diagonal: 37, semAntecipar: true },
  solution: {
    outroLado: 35,
    registro: [
      {
        certo: 1225,
        erros: [
          { valor: 25, fala: 'Isso tira os lados. Aqui são os quadrados, não os lados.' },
          {
            valor: 1513,
            fala: 'Você somou. A hipotenusa tem o quadrado maior: tire o quadrado do lado.',
          },
        ],
        outro: 'Confira a subtração: o quadrado da diagonal menos o quadrado do lado.',
      },
      {
        certo: 35,
        erros: [{ valor: 25, fala: '25 = 37 − 12 tira os lados. 25 × 25 = 625, não 1225.' }],
      },
    ],
    explanation: 'Isso! O outro lado é 35: 35 × 35 = 1225 = 1369 − 144.',
  },
  prever: {
    pergunta:
      'Um retângulo tem um lado de 12 e diagonal de 37. O outro lado mede mais ou menos que 37 − 12 = 25?',
    opcoes: ['Mais que 25', 'Exatamente 25', 'Menos que 25'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Em todo triângulo, a² + b² = c² (c é o maior lado).',
    casos: [
      {
        t: 'Retângulo 12 × 35',
        fala: 'Diagonal 37: 144 + 1225 = 1369 = 37². Este caso só confirma.',
      },
      {
        t: 'Lados 2, 3 e 9',
        fala: 'Com 2, 3 e 9 nem dá triângulo: 2 + 3 é menos que 9. Nem testa.',
      },
      {
        t: 'Lados 6, 7 e 8',
        fala: '36 + 49 = 85, e 8² = 64: sem ângulo reto não vale. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    pergunta: 'Para a afirmação valer, o que o triângulo precisa ter?',
    condicoes: [
      { t: 'Lados inteiros.', porque: '6, 7 e 8 são inteiros, e 36 + 49 = 85, não 64.' },
      { t: 'Um ângulo reto, com c de frente para ele.', porque: '' },
      { t: 'Três lados diferentes.', porque: '6, 7 e 8 são diferentes, e 36 + 49 = 85, não 64.' },
    ],
    certa: 1,
  },
} as const
const V16_M2 = {
  prompt: 'Agora lado 60 e diagonal 61. Toque na hipotenusa.',
  hints: ['Os dois lados dados são quase iguais. Mesmo assim, tire os quadrados antes de decidir.'],
  config: { lado: 60, diagonal: 61, semAntecipar: true },
  solution: {
    outroLado: 11,
    registro: [
      {
        certo: 11,
        erros: [
          {
            valor: 1,
            fala: '61 − 60 = 1 tira os lados. O teorema tira os quadrados.',
          },
          { valor: 60, fala: '60 é o lado que já está no retângulo. Falta o outro lado.' },
        ],
      },
    ],
    explanation: 'O outro lado é 11: 3721 − 3600 = 121 = 11 × 11.',
  },
  prever: {
    pergunta: 'Lado 60 e diagonal 61, quase iguais. Quanto mede o outro lado?',
    opcoes: ['Menos que 5', 'Entre 5 e 20', 'Mais que 20'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'No triângulo retângulo, o lado que falta é √(maior² − menor²).',
    casos: [
      { t: 'Lado 60, diagonal 61', fala: '√(3721 − 3600) = √121 = 11. Este caso só confirma.' },
      { t: 'Lados 11, 60 e 61', fala: 'Aqui nenhum lado falta: nem testa a afirmação.' },
      {
        t: 'Catetos 11 e 60',
        fala: 'Tirando dá √3479, mas a hipotenusa é √(121 + 3600) = 61. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    pergunta: 'Quando tirar os quadrados acha o lado que falta?',
    condicoes: [
      { t: 'Quando o maior lado dado é a hipotenusa.', porque: '' },
      {
        t: 'Quando os lados dados são inteiros.',
        porque: '11 e 60 são inteiros, e tirar dá √3479, não 61.',
      },
      {
        t: 'Quando o lado que falta é o maior.',
        porque: 'Se falta o maior, a hipotenusa, os quadrados se somam: 121 + 3600.',
      },
    ],
    certa: 0,
  },
} as const

// Aula 17 · Escolher coordenadas para revelar relações (`aula_inv_malha`).
// Antes: B = (12, 16), cada quadrado 4 (AB = 20), e B = (24, 32), cada quadrado 8 (AB = 40), os
// números do Inventor 10 (e do Realizador 43). O Arquiteto 14 usa (20, 15) e (60, 45); o
// Realizador 27, (18, 24) e (24, 32).
// Agora: B = (36, 27), 4 quadrados para a direita e 3 para cima, cada quadrado 9 → 1296 + 729 =
// 2025 = 45 × 45: AB = 45 (pela malha, 63). Momento 2: cada quadrado 12, B = (48, 36) → AB = 60:
// os lados cresceram na razão 12 ÷ 9 = 4/3, e a distância também (só as áreas crescem 16/9).
const V17_M1 = {
  prompt: 'Leve o ponto de A até B = (36, 27). Cada quadrado vale 9.',
  hints: ['Primeiro x: para a direita até 36. Depois y: para cima até 27.'],
  config: {
    unidade: 9,
    alvo: [4, 3],
    lacunas: [
      { caixas: 4, max: 4 },
      { caixas: 2, max: 4 },
    ],
  },
  solution: {
    registro: [
      {
        certo: 2025,
        erros: [
          { valor: 63, fala: '36 + 27 soma os lados. Aqui some os quadrados dos lados.' },
          { valor: 1296, fala: 'Esse é um quadrado só. Some os dois.' },
          { valor: 729, fala: 'Esse é um quadrado só. Some os dois.' },
        ],
        outro: 'Some os números dos dois quadrados.',
      },
      {
        certo: 45,
        erros: [
          { valor: 63, fala: 'Pela malha são 63. AB é a reta, mais curta.' },
          { valor: 2025, fala: '2025 é AB vezes AB.' },
          { valor: 36, fala: '36 é só o lado de baixo. AB é a reta, mais longa que cada lado.' },
        ],
      },
    ],
    realce: [
      { lacuna: 0, valor: 63, marca: 'malha' },
      { lacuna: 0, marca: 'quad' },
      { lacuna: 1, valor: 63, marca: 'malha' },
      { lacuna: 1, marca: 'quad' },
    ],
    explanation: 'Isso! AB = 45. A reta é mais curta que os 63 pela malha.',
  },
  prever: {
    pergunta:
      'De A = (0, 0) a B = (36, 27), a distância em linha reta fica mais perto de 63 ou de 36?',
    opcoes: ['Mais perto de 63', 'Mais perto de 36'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Com B fora de A, a reta AB é sempre maior que o maior dos dois lados.',
    casos: [
      { t: 'B = (0, 0)', fala: 'B = A: a afirmação fala de B fora de A. Nem testa.' },
      { t: 'B = (36, 0)', fala: 'AB = 36, igual ao maior lado: empatou. A afirmação cai!' },
      { t: 'B = (27, 36)', fala: 'Os lados medem 27 e 36: AB = 45, mais que 36. Só confirma.' },
    ],
    casoCerto: 1,
    pergunta: 'Quando a reta é maior que os dois lados de verdade?',
    condicoes: [
      { t: 'Quando x é maior que y.', porque: '(36, 0) tem x maior que y, e AB = 36 empata.' },
      { t: 'Quando AB é um número inteiro.', porque: 'Em (36, 0), AB = 36 é inteiro e empata.' },
      { t: 'Quando x e y de B são, os dois, diferentes de 0.', porque: '' },
    ],
    certa: 2,
  },
} as const
const V17_M2 = {
  prompt: 'Agora cada quadrado vale 12. Leve o ponto até B = (48, 36).',
  hints: ['Compare com o triângulo de antes: os dois lados cresceram na mesma razão.'],
  config: {
    unidade: 12,
    alvo: [4, 3],
    lacunas: [{ caixas: 2, max: 4 }],
  },
  solution: {
    registro: [
      {
        certo: 60,
        erros: [
          { valor: 84, fala: 'Pela malha são 84. AB é a reta.' },
          { valor: 3600, fala: '3600 é AB vezes AB.' },
          {
            valor: 80,
            fala: '80 = 45 × 16 ÷ 9 usa o fator da área. AB é um comprimento, como os lados.',
          },
          { valor: 45, fala: '45 é a AB de antes. Os lados agora são maiores.' },
          { valor: 48, fala: '48 é só o lado de baixo. AB é a reta de A até B.' },
        ],
      },
    ],
    realce: [
      { lacuna: 0, valor: 84, marca: 'malha' },
      { lacuna: 0, marca: 'quad' },
    ],
    explanation:
      'AB = 60: os lados cresceram na razão 12 ÷ 9, e a distância também, de 45 para 60.',
  },
  prever: {
    pergunta: 'Cada quadrado passou de 9 para 12. A distância AB muda em que razão?',
    opcoes: ['12 ÷ 9, como os lados', '(12 ÷ 9)², como as áreas', 'Fica igual'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Se AB = 60, então B tem de ser (48, 36).',
    casos: [
      { t: 'B = (48, 36)', fala: 'É o B do brinquedo: AB = 60. Este caso só confirma.' },
      {
        t: 'B = (36, 48)',
        fala: '36 × 36 + 48 × 48 = 1296 + 2304 = 3600 = 60 × 60. A afirmação cai!',
      },
      { t: 'B = (36, 27)', fala: 'Aqui AB = 45, e não 60: este caso nem testa a afirmação.' },
    ],
    casoCerto: 1,
    pergunta: 'Que dado a mais garante que B é (48, 36)?',
    condicoes: [
      { t: 'AB é um número inteiro.', porque: '60 é inteiro, e (36, 48) também dá AB = 60.' },
      { t: 'B tem x e y positivos.', porque: '(36, 48) tem x e y positivos e também dá AB = 60.' },
      { t: 'B tem x = 48 e y positivo.', porque: '' },
    ],
    certa: 2,
  },
} as const

// Aula 18 · Construções, vistas, planificações e volume (`aula_inv_piramide`).
// Antes: base 6 × 5 = 30 e altura 2 (prisma 60, pirâmide 20) e base 8 × 6 = 48 e altura 2 (32),
// os números do Inventor 13 (e do Realizador 29); o momento 2 era igual ao do Visionário 26. O
// Arquiteto 18 usa as bases 42 e 81. Combinado com o módulo 6: a aula 26 fica com base de área par
// até 60; aqui as bases são ímpares.
// Agora: base 9 × 7 = 63 e altura 2 → prisma 126, pirâmide 42. Momento 2: base 9 × 3 = 27, a
// mesma altura 2 → prisma 54, pirâmide 18 (a base caiu a menos da metade, e o volume também).
const V18_M1 = {
  prompt: 'Monte o prisma de base 63 e altura 2, uma camada por vez.',
  hints: ['Monte o prisma camada por camada. Depois despeje a pirâmide até encher.'],
  config: {
    largura: 9,
    profundidade: 7,
    altura: 2,
    lacunas: [
      { caixas: 3, max: 3 },
      { caixas: 2, max: 3 },
    ],
  },
  solution: {
    registro: [
      {
        certo: 126,
        erros: [
          { valor: 65, fala: '63 + 2 soma. O prisma tem 2 camadas iguais de 63.' },
          { valor: 63, fala: '63 é uma camada só. O prisma tem 2 camadas.' },
        ],
        outro: 'Conte as camadas e os cubinhos de cada uma.',
      },
      {
        certo: 42,
        erros: [
          { valor: 63, fala: '63 é a área da base. A pirâmide é um terço do prisma.' },
          { valor: 126, fala: '126 é o prisma todo. A pirâmide enche um terço.' },
          {
            valor: 123,
            fala: '126 − 3 tira 3. A pirâmide é uma parte do prisma, e não o prisma menos 3.',
          },
          {
            valor: 21,
            fala: '21 = 63 ÷ 3 usa só a base. A pirâmide é um terço do prisma inteiro, com as 2 camadas.',
          },
        ],
        outro: 'Três pirâmides iguais enchem o prisma. Que parte dele é uma pirâmide?',
      },
    ],
    realce: [
      { lacuna: 0, marca: 'prisma' },
      { lacuna: 1, valor: 63, marca: 'base' },
      { lacuna: 1, valor: 21, marca: 'base' },
      { lacuna: 1, marca: 'prisma' },
    ],
    explanation: 'Isso! O prisma tem 126, e a pirâmide enche um terço: 42.',
  },
  prever: {
    pergunta:
      'Uma pirâmide tem base de 63 unidades de área e altura 2. Seu volume é maior ou menor que uma camada de 63 cubinhos unitários?',
    opcoes: ['Mais que uma camada', 'Menos que uma camada', 'Exatamente uma camada'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Toda pirâmide de base 63 tem volume 42.',
    casos: [
      { t: 'Pirâmide de altura 2', fala: '63 × 2 ÷ 3 = 42. Este caso só confirma.' },
      {
        t: 'Pirâmide de base 45',
        fala: 'A afirmação fala da base 63: este caso nem testa a afirmação.',
      },
      {
        t: 'Pirâmide de altura 1',
        fala: '63 × 1 ÷ 3 = 21: só um sexto do prisma de 126. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    pergunta: 'Para a afirmação valer, o que a pirâmide precisa ter?',
    condicoes: [
      { t: 'A mesma altura do prisma: 2.', porque: '' },
      {
        t: 'A ponta bem em cima do centro da base.',
        porque: 'A de altura 1 também pode ter a ponta no centro, e dá 21.',
      },
      {
        t: 'A base 63, igual à do prisma.',
        porque: 'A de altura 1 tem base 63 e dá 21, e não 42.',
      },
    ],
    certa: 0,
  },
} as const
const V18_M2 = {
  prompt: 'Agora a base é 9 × 3 = 27, e a altura é 2. Monte o prisma.',
  hints: ['Primeiro o prisma inteiro. A pirâmide enche que parte dele?'],
  config: {
    largura: 9,
    profundidade: 3,
    altura: 2,
    lacunas: [{ caixas: 2, max: 2 }],
  },
  solution: {
    registro: [
      {
        certo: 18,
        erros: [
          { valor: 54, fala: '54 é o prisma inteiro. A pirâmide enche um terço.' },
          { valor: 27, fala: '27 é a área da base.' },
          { valor: 9, fala: '9 = 27 ÷ 3 usa só a base. O prisma tem 2 camadas.' },
        ],
        outro: 'O prisma tem 2 camadas de 27. A pirâmide enche um terço dele.',
      },
    ],
    realce: [
      { lacuna: 0, valor: 54, marca: 'prisma' },
      { lacuna: 0, valor: 27, marca: 'base' },
      { lacuna: 0, valor: 9, marca: 'base' },
      { lacuna: 0, marca: 'prisma' },
    ],
    explanation: 'A pirâmide tem 18: um terço do prisma de 54.',
  },
  prever: {
    pergunta:
      'Mesma altura 2 e base 27, menos da metade de 63. O volume fica abaixo da metade de 42?',
    opcoes: ['Fica abaixo', 'Não fica abaixo'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Base menor que 63 sempre dá volume menor que 42.',
    casos: [
      {
        t: 'Base 27 e altura 2',
        fala: '27 × 2 ÷ 3 = 18, menos que 42. Este caso só confirma.',
      },
      { t: 'Base 45 e altura 3', fala: '45 × 3 ÷ 3 = 45, mais que 42. A afirmação cai!' },
      { t: 'Base 63 e altura 1', fala: 'A base é 63, e não menor que 63: nem testa a afirmação.' },
    ],
    casoCerto: 1,
    pergunta: 'Quando a base menor garante volume menor?',
    condicoes: [
      {
        t: 'Quando a base é um número ímpar.',
        porque: '45 é ímpar, e com altura 3 dá 45, mais que 42.',
      },
      { t: 'Quando a altura fica igual ou diminui.', porque: '' },
      {
        t: 'Quando a base fica abaixo de 50.',
        porque: '45 fica abaixo de 50, e com altura 3 dá 45, mais que 42.',
      },
    ],
    certa: 1,
  },
} as const

// Aula 19 · Relacionar ângulos e medidas (`aula_vis_trigonometria`, mecânica só do Visionário).
// Antes: catetos 15 e 20 (hipotenusa 25, sen θ = 15/25 = 3/5) e lados 8 e 8 com 30° (altura 4,
// área 16), os números que o Realizador 44 herda.
// Agora: catetos 32 e 24, θ de frente para o 32 → 1024 + 576 = 1600 = 40 × 40: hipotenusa 40;
// sen θ = 32/40 = 4/5 (simplificar até o fim, dividindo por 8). Momento 2: lados 14 e 14 com 30°
// → altura 14 · sen 30° = 7 e área 14 × 7 ÷ 2 = 49.
const V19_M1 = {
  prompt: 'Catetos 32 e 24. Qual é o seno de θ, o ângulo oposto ao 32? Primeiro, a hipotenusa.',
  hints: ['Ache o ângulo θ primeiro: o oposto fica de frente para ele.'],
  config: { oposto: 32, adjacente: 24 },
  solution: {
    registro: [
      {
        certo: 40,
        erros: [
          { valor: 56, fala: '32 + 24 soma os lados. A hipotenusa vem da soma dos quadrados.' },
        ],
      },
      {
        certo: 4,
        erros: [
          {
            valor: 8,
            fala: '8 vem de dividir por um número pequeno demais. Use o maior número que divide 32 e 40.',
          },
          { valor: 3, fala: 'Em cima fica o oposto: é o 32 que você divide, e não o 24.' },
          { valor: 5, fala: 'Em cima fica o oposto: é o 32 que você divide.' },
        ],
        outro: 'Que número divide 32 e 40 ao mesmo tempo? Use o maior deles.',
      },
      {
        certo: 5,
        erros: [{ valor: 3, fala: '3 = 24 ÷ 8 viria do adjacente. Embaixo fica a hipotenusa 40.' }],
        outro: 'Divida o 40 pelo mesmo número que dividiu o 32.',
      },
    ],
    explanation: 'Isso! sen θ = 32/40 = 4/5.',
  },
  prever: {
    pergunta:
      'Num triângulo retângulo de catetos 32 e 24, o seno do ângulo oposto ao lado de 32 fica mais perto de 1/2 ou de 1?',
    opcoes: ['Mais perto de 1/2', 'Mais perto de 1'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Só os catetos 32 e 24 dão sen θ = 4/5.',
    casos: [
      { t: 'Catetos 32 e 24', fala: '32/40 = 4/5: é o triângulo do brinquedo. Só confirma.' },
      {
        t: 'Catetos 8 e 6, θ oposto ao 8',
        fala: 'Hipotenusa 10: 8/10 = 4/5 com outros catetos. A afirmação cai!',
      },
      {
        t: 'Catetos 8 e 15, θ oposto ao 8',
        fala: 'Hipotenusa 17: 8/17 não é 4/5. Este caso nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Que dado a mais garante os catetos 32 e 24?',
    condicoes: [
      { t: 'A hipotenusa é 40.', porque: '' },
      { t: 'Os catetos são pares.', porque: '8 e 6 são pares e também dão sen θ = 4/5.' },
      {
        t: 'θ fica de frente para o maior cateto.',
        porque: 'Em 8 e 6, θ também fica de frente para o maior cateto, e dá 4/5.',
      },
    ],
    certa: 0,
  },
} as const
const V19_M2 = {
  prompt: 'Lados 14 e 14 com 30° entre eles. Qual é a área? Comece pela altura.',
  hints: ['No triângulo pequeno, a altura fica de frente para o 30°, e a hipotenusa é 14.'],
  config: { lado: 14 },
  solution: {
    registro: [
      {
        certo: 7,
        erros: [
          {
            valor: 14,
            fala: '14 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
          },
          {
            valor: 12,
            fala: 'Perto de 12,1 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
          },
        ],
        outro: 'No triângulo pequeno: sen 30° = altura ÷ 14.',
      },
      {
        certo: 49,
        erros: [
          { valor: 98, fala: '14 × 7 = 98 é o retângulo. O triângulo é metade dele.' },
          { valor: 21, fala: '14 + 7 soma. A área do triângulo é base × altura ÷ 2.' },
        ],
        outro: 'Área do triângulo: base × altura ÷ 2, com base 14 e a altura que você achou.',
      },
    ],
    explanation: 'Área 49: a altura é 14 · sen 30° = 7, e 14 × 7 ÷ 2 = 49.',
  },
  prever: {
    pergunta: 'Lados 14 e 14 com 30°, sem ângulo reto. A área dá 14 × 14 ÷ 2 = 98?',
    opcoes: ['Dá 98', 'Dá menos que 98', 'Dá mais que 98'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Ângulos diferentes entre os lados 14 e 14 dão áreas diferentes.',
    casos: [
      {
        t: '30° e 60°',
        fala: 'Com 60°, a altura é quase 12,1: área perto de 85, mais que 49. Só confirma.',
      },
      {
        t: '30° e 150°',
        fala: 'Com 150°, a altura também é 7: área 49 nos dois. A afirmação cai!',
      },
      {
        t: 'lados 14 e 10, com 30°',
        fala: 'Aqui muda um lado, e não o ângulo: nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Quando ângulos diferentes dão mesmo áreas diferentes?',
    condicoes: [
      {
        t: 'Quando os ângulos são múltiplos de 30°.',
        porque: '30° e 150° são múltiplos de 30°, e os dois dão área 49.',
      },
      { t: 'Quando os dois ângulos não somam 180°.', porque: '' },
      { t: 'Quando um dos ângulos é agudo.', porque: '30° é agudo, e 150° dá a mesma área 49.' },
    ],
    certa: 1,
  },
} as const

export const CASOS_WV4: CasosDoVisionario = {
  16: [V16_M1, V16_M2],
  17: [V17_M1, V17_M2],
  18: [V18_M1, V18_M2],
  19: [V19_M1, V19_M2],
}
