import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos das aulas do Inventor com as mecânicas novas do grupo 2, com as falas, os
 * números, as previsões e os porquês dos protótipos do canvas de 18/12/2026: `I10-Malha`,
 * `I13-Piramide` e `I16-Urna` (`gen-aulas-inv/i10.py`, `i13.py`, `i16.py`). O `prompt` é a primeira
 * fala do Zappy no momento, depois da previsão; `hints`, a dica do momento; `rever`, a frase do
 * vídeo; a `explanation` da solução, a fala da festa (a mesma do porquê certo).
 */
const TEMA_C = '#0b7a54'
const TEMA_D = '#b5470a'

const I10_OK = 'Isso! AB = 20. A reta é mais curta que os 28 pela malha.'
const I10_FIM = 'AB = 40: o triângulo dobrou, e a distância também dobrou.'
const I13_OK = 'Isso! O prisma tem 60, e a pirâmide enche um terço: 20.'
const I13_FIM = 'A pirâmide tem 32: um terço do prisma de 96.'
const I16_OK = 'Isso! 2/7 × 1/6 = 2/42, ou 1/21. Duas A seguidas é bem raro.'
const I16_FIM = '4/8 × 3/7 = 12/56, ou 3/14. Menos que 1/4!'
const URNA_OUTRO_2 = 'Conte só o que ficou na urna: as A em cima, todas embaixo.'

export const N2_AULAS: AulasFaiscaDoGrupo = {
  // I10 · A malha e a distância (nova)
  10: [
    {
      prompt: 'A está em (0, 0). Leve o ponto até B = (12, 16). Cada quadrado vale 4.',
      hints: ['Primeiro x: para a direita até 12. Depois y: para cima até 16.'],
      rever:
        'No vídeo: o primeiro número diz quanto andar para a direita, e o segundo, quanto subir. A reta é mais curta que o caminho pela malha.',
      config: {
        mechanic: 'aula_inv_malha',
        momento: 1,
        unidade: 4,
        alvo: [3, 4],
        lacunas: [
          { caixas: 3, max: 3 },
          { caixas: 2, max: 3 },
        ],
        plano: ['Andar até B', 'Os dois lados', 'A reta AB'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'São 12 para o lado e 16 para cima. O caminho reto de A a B é menor que 28?',
          opcoes: ['Menor', 'Igual', 'Maior'],
        },
        porque: {
          pergunta: 'Por que 20, e não 28?',
          itens: [
            'AB é a reta: 12 × 12 + 16 × 16 = 20 × 20. Os 28 são pela malha.',
            'Porque medi no desenho.',
            'Porque 16 + 4 = 20.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_malha',
        registro: [
          {
            certo: 400,
            erros: [
              {
                valor: 28,
                fala: '12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.',
              },
              { valor: 144, fala: 'Esse é um quadrado só. Some os dois.' },
              { valor: 256, fala: 'Esse é um quadrado só. Some os dois.' },
            ],
            outro: 'Some os números dos dois quadrados: 144 e 256.',
          },
          {
            certo: 20,
            erros: [
              { valor: 28, fala: 'Pela malha são 28. AB é a reta, mais curta.' },
              { valor: 400, fala: '400 é AB vezes AB.' },
            ],
          },
        ],
        realce: [
          { lacuna: 0, valor: 28, marca: 'malha' },
          { lacuna: 0, marca: 'quad' },
          { lacuna: 1, valor: 28, marca: 'malha' },
          { lacuna: 1, marca: 'quad' },
        ],
        explanation: I10_OK,
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            I10_OK,
            'Medir no desenho engana. A conta 144 + 256 = 400 garante.',
            'Esse 4 não vem do problema. Use os dois lados: 12 e 16.',
          ],
        },
      },
    },
    {
      prompt: 'Agora cada quadrado vale 8. Leve o ponto até B = (24, 32) e ache AB.',
      hints: ['Cada quadrado vale 8. O triângulo é o de antes, ampliado.'],
      rever: 'No vídeo: quando o triângulo é ampliado, todos os lados crescem na mesma proporção.',
      config: {
        mechanic: 'aula_inv_malha',
        momento: 2,
        unidade: 8,
        alvo: [3, 4],
        lacunas: [{ caixas: 2, max: 4 }],
        plano: ['Andar até B', 'A reta AB'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'Os dois lados dobraram (24 e 32). E a distância?',
          opcoes: ['Dobra', 'Quadruplica', 'Fica igual'],
        },
        porque: {
          pergunta: 'Por que 40?',
          itens: [
            'Porque a distância quadruplica.',
            'Porque 24 + 16 = 40.',
            'É o mesmo triângulo ampliado 2 vezes: todos os lados dobram.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_malha',
        registro: [
          {
            certo: 40,
            erros: [
              { valor: 56, fala: 'Pela malha são 56. AB é a reta.' },
              { valor: 1600, fala: '1600 é AB vezes AB.' },
            ],
          },
        ],
        realce: [
          { lacuna: 0, valor: 56, marca: 'malha' },
          { lacuna: 0, marca: 'quad' },
        ],
        explanation: I10_FIM,
        previsao: 0,
        porque: {
          certo: 2,
          falas: [
            'Os quadrados quadruplicam; a distância só dobra.',
            'Conta que bate por acaso não prova. 24 × 24 + 32 × 32 = 40 × 40.',
            I10_FIM,
          ],
        },
      },
    },
  ],
  // I13 · A pirâmide no prisma (nova)
  13: [
    {
      prompt: 'Monte o prisma de base 30 e altura 2, uma camada por vez.',
      hints: ['Monte o prisma camada por camada. Depois despeje a pirâmide até encher.'],
      rever: 'No vídeo: o volume do bloco é a área da base vezes a altura.',
      config: {
        mechanic: 'aula_inv_piramide',
        momento: 1,
        largura: 6,
        profundidade: 5,
        altura: 2,
        lacunas: [
          { caixas: 2, max: 2 },
          { caixas: 2, max: 2 },
        ],
        plano: ['O prisma', 'Encher com a pirâmide', 'O volume'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
          opcoes: ['2 vezes', '3 vezes', '4 vezes'],
        },
        porque: {
          pergunta: 'Por que dividir por 3?',
          itens: [
            'Três pirâmides iguais enchem o prisma de mesma base e altura.',
            'Porque a pirâmide tem 3 lados.',
            'Porque 30 ÷ 3 = 10 sempre.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_piramide',
        registro: [
          {
            certo: 60,
            erros: [
              { valor: 32, fala: '30 + 2 soma. São 2 camadas de 30: 30 × 2.' },
              { valor: 30, fala: '30 é uma camada só. O prisma tem 2 camadas.' },
            ],
            outro: 'Conte: são 2 camadas de 30 cubinhos.',
          },
          {
            certo: 20,
            erros: [
              { valor: 30, fala: '30 é a área da base.' },
              { valor: 60, fala: '60 é o prisma todo. A pirâmide enche um terço.' },
              { valor: 57, fala: '60 − 3 tira 3. A pirâmide é um terço: divida 60 em 3.' },
            ],
            outro: 'Três pirâmides fazem 60. Divida 60 em 3 partes iguais.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'prisma' },
          { lacuna: 1, valor: 30, marca: 'base' },
          { lacuna: 1, marca: 'prisma' },
        ],
        explanation: I13_OK,
        previsao: 1,
        porque: {
          certo: 0,
          falas: [
            I13_OK,
            'Esta base é um retângulo. O 3 vem de encher o prisma.',
            'Falta a altura: primeiro 30 × 2, depois ÷ 3.',
          ],
        },
      },
    },
    {
      prompt: 'Agora a base é 8 × 6 = 48, e a altura é 2. Monte o prisma.',
      hints: ['Primeiro o prisma inteiro. A pirâmide enche que parte dele?'],
      rever: 'No vídeo: primeiro o volume do bloco inteiro, depois a fração que o sólido ocupa.',
      config: {
        mechanic: 'aula_inv_piramide',
        momento: 2,
        largura: 8,
        profundidade: 6,
        altura: 2,
        lacunas: [{ caixas: 2, max: 2 }],
        plano: ['O prisma', 'Encher', 'O volume'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'Base de área 48 e altura 2. O volume da pirâmide passa de 20?',
          opcoes: ['Passa', 'Não passa'],
        },
        porque: {
          pergunta: 'Por que 32?',
          itens: [
            'Porque é metade de 64.',
            'O prisma tem 48 × 2 = 96; a pirâmide é um terço: 32.',
            'Porque 48 − 16 = 32.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_piramide',
        registro: [
          {
            certo: 32,
            erros: [
              { valor: 96, fala: '96 é o prisma inteiro.' },
              { valor: 48, fala: '48 é a área da base.' },
              { valor: 16, fala: 'Um terço de 96, e não de 48.' },
            ],
            outro: 'O prisma tem 2 camadas de 48. A pirâmide enche um terço dele.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 96, marca: 'prisma' },
          { lacuna: 0, valor: 48, marca: 'base' },
          { lacuna: 0, valor: 16, marca: 'base' },
          { lacuna: 0, marca: 'prisma' },
        ],
        explanation: I13_FIM,
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            '64 não aparece. O prisma tem 96 e a pirâmide, um terço.',
            I13_FIM,
            'O 16 não vem do problema. É 96 ÷ 3.',
          ],
        },
      },
    },
  ],
  // I16 · A urna (nova; fração)
  16: [
    {
      prompt: 'Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração.',
      hints: ['Em cima, quantas A; embaixo, quantas peças ao todo.'],
      rever:
        'No vídeo: a chance é casos favoráveis sobre casos possíveis. Sem devolver, a urna muda: conte de novo antes da segunda retirada.',
      config: {
        mechanic: 'aula_inv_urna',
        momento: 1,
        urna: 'BABBBAB',
        primeiraPronta: false,
        plano: ['A 1ª retirada', 'A 2ª retirada', 'As duas'],
        tema: TEMA_D,
        previsao: {
          pergunta:
            'Há 2 A e 5 B. Sem devolver, tirar duas A é mais ou menos provável que tirar uma?',
          opcoes: ['Mais', 'Menos'],
        },
        porque: {
          pergunta: 'Por que a 2ª chance é 1/6?',
          itens: [
            'Porque A e B têm a mesma chance.',
            'A primeira A saiu e não voltou: sobra 1 A entre 6 peças.',
            'É igual à primeira, 2/7.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_urna',
        fracoes: [
          {
            certo: [2, 7],
            erros: [
              { fracao: [2, 5], fala: 'O total são 7 peças, A e B juntas.' },
              {
                fracao: [1, 2],
                igual: true,
                fala: 'A e B não têm a mesma chance: são 2 A e 5 B.',
              },
              { fracao: [5, 7], fala: '5 em 7 são as B. Em cima vão as A.' },
            ],
            outro: 'Em cima, quantas A. Embaixo, quantas peças ao todo.',
          },
          {
            certo: [1, 6],
            erros: [
              { fracao: [2, 7], fala: 'A A que saiu não voltou: sobram 6 peças.' },
              { fracao: [1, 7], fala: 'A peça saiu: agora há menos peças na urna.' },
              { fracao: [2, 6], fala: 'Uma A saiu: conte as A que sobraram.' },
            ],
            outro: URNA_OUTRO_2,
          },
          {
            certo: [2, 42],
            erros: [{ fracao: [4, 49], igual: true, fala: 'A 2ª chance não é 2/7: a urna mudou.' }],
          },
        ],
        explanation: I16_OK,
        previsao: 1,
        porque: {
          certo: 1,
          falas: [
            'São 2 A e 5 B: as chances são diferentes.',
            I16_OK,
            'Sem reposição, a urna muda depois de cada retirada.',
          ],
        },
      },
    },
    {
      prompt: 'Agora 4 A e 4 B. A 1ª ser A: 4/8. Tire uma A da urna.',
      hints: ['Tire uma A e conte de novo o que sobrou na urna.'],
      rever: 'No vídeo: a chance das duas juntas é uma fração da chance da primeira.',
      config: {
        mechanic: 'aula_inv_urna',
        momento: 2,
        urna: 'ABBABAAB',
        primeiraPronta: true,
        plano: ['Tirar uma A', 'A 2ª retirada', 'As duas'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'Com 4 A e 4 B, sem devolver, a chance de duas A seguidas é 1/4?',
          opcoes: ['É 1/4', 'Menos que 1/4'],
        },
        porque: {
          pergunta: 'Por que não é 1/4?',
          itens: [
            'Depois da 1ª A sobram 3 A em 7: 4/8 × 3/7 = 3/14.',
            'Metade vezes metade dá 1/4.',
            'Testei 10 vezes e deu menos.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_urna',
        fracoes: [
          { certo: [4, 8] },
          {
            certo: [3, 7],
            erros: [
              {
                fracao: [1, 2],
                igual: true,
                fala: 'A A que saiu não voltou: não é mais metade.',
              },
              { fracao: [4, 7], fala: 'Uma A saiu: conte as A que sobraram.' },
              { fracao: [3, 8], fala: 'A peça saiu: agora há menos peças na urna.' },
            ],
            outro: URNA_OUTRO_2,
          },
          {
            certo: [12, 56],
            erros: [
              {
                fracao: [1, 4],
                igual: true,
                fala: 'Na 2ª retirada não é mais metade: são 3 A em 7.',
              },
            ],
          },
        ],
        explanation: I16_FIM,
        previsao: 1,
        porque: {
          certo: 0,
          falas: [
            I16_FIM,
            'Na 2ª retirada não é mais metade: são 3 A em 7.',
            'Poucos testes variam. O modelo da urna dá o valor exato.',
          ],
        },
      },
    },
  ],
}
