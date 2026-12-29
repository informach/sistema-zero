import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos das aulas do Inventor com as mecânicas novas do grupo 3 (I18 invariante, I27
 * quadrado mágico, I28 máquina), dos protótipos `I18-Invariante`, `I27-Magico` e `I28-Maquina`
 * (canvas de 18/12/2026). `prompt` é a primeira fala do Zappy depois da previsão; `hints`, a dica do
 * momento; `rever`, a frase do vídeo; o `plano`, o `tema`, a `previsao` e o `porque` vão na config;
 * a fala da festa, em `explanation` (e é a fala do porquê certo).
 */
const TEMA_E = '#a51957'
const TEMA_G = '#8a5a00'

const I18_OK = 'Isso! A sobra é sempre 1: todo número do jogo é ímpar. 12 é par: não dá.'
const I18_FIM = 'Isso! A soma fica sempre 12, e (5, 8) soma 13. Não dá para chegar.'
const I27_OK = 'Isso! Todas as linhas, colunas e diagonais somam 15.'
const I27_FIM = 'Isso! Com 2 a 10, cada linha, coluna e diagonal soma 18.'
const I28_OK = 'Isso! (17 − 5) ÷ 2 = 6, e 6 × 2 + 5 = 17. A entrada era 6.'
const I28_FIM = 'Isso! 33 ÷ 3 = 11 e 11 − 3 = 8. A entrada era 8.'

export const N3_AULAS: AulasFaiscaDoGrupo = {
  // I18 · O que não muda
  18: [
    {
      prompt: 'Comece com 5 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 12.',
      hints: ['Jogue e olhe o histórico: o que todos os números têm em comum?'],
      rever: 'No vídeo: procure o que nenhuma jogada consegue mudar.',
      config: {
        mechanic: 'aula_inv_invariante',
        momento: 1,
        montes: [5],
        alvo: [12],
        jogadas: 4,
        lacunas: [1, 1],
        plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
        tema: TEMA_E,
        previsao: {
          pergunta: 'Começando em 5, com +2 e −2, dá para chegar a 12?',
          opcoes: ['Dá', 'Não dá'],
        },
        porque: {
          pergunta: 'Por que nunca chega a 12?',
          itens: [
            'Porque 12 está longe de 5.',
            '5 é ímpar, e somar ou tirar 2 mantém ímpar; 12 é par.',
            'Porque testei e não deu.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_invariante',
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 2, fala: '2 são os pares. A sobra é a peça sem par.' },
              { valor: 5, fala: '5 são todas as peças. Quantas ficam sem par?' },
              { valor: 0, fala: 'Olhe o desenho: uma peça ficou sem par.' },
            ],
            outro: 'Se sobrassem 2, elas formariam mais um par.',
          },
          {
            certo: 1,
            erros: [
              { valor: 0, fala: '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.' },
              { valor: 3, fala: 'Os 2 que entram formam um par novo: a sobra não muda.' },
            ],
            outro: 'A jogada mexe só em pares: a sobra continua a de antes.',
          },
        ],
        explanation: I18_OK,
        previsao: 1,
        porque: {
          certo: 1,
          falas: [
            'Longe não é impossível: 13 está mais longe e dá para chegar.',
            I18_OK,
            'Testes não bastam. Diga o que nunca muda.',
          ],
        },
      },
    },
    {
      prompt: 'Agora dois montes: a = 3 e b = 9. Passe 1 de b para a, 3 vezes. Alvo: (5, 8).',
      hints: ['Some cada dupla do histórico. Essa soma muda quando você passa 1?'],
      rever: 'No vídeo: o que sai de um monte entra no outro, então a soma dos dois nunca muda.',
      config: {
        mechanic: 'aula_inv_invariante',
        momento: 2,
        montes: [3, 9],
        alvo: [5, 8],
        jogadas: 3,
        lacunas: [2, 2],
        plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
        tema: TEMA_E,
        previsao: {
          pergunta: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
          opcoes: ['Dá', 'Não dá'],
        },
        porque: {
          pergunta: 'Por que não dá?',
          itens: [
            'Toda jogada conserva a soma 12, e 5 + 8 = 13.',
            'Fiz 3 jogadas e não cheguei.',
            'Porque 8 é par.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_invariante',
        registro: [
          {
            certo: 12,
            erros: [{ valor: 27, fala: 'Aqui é somar, não multiplicar: 3 mais 9.' }],
            outro: 'Some as duas quantidades da 1ª dupla: 3 e 9.',
          },
          {
            certo: 13,
            erros: [
              { valor: 12, fala: '5 + 8 não dá 12. Conte de novo: 5 mais 8.' },
              { valor: 40, fala: 'Aqui é somar, não multiplicar: 5 mais 8.' },
            ],
            outro: 'Confira: some 5 e 8.',
          },
        ],
        explanation: I18_FIM,
        previsao: 1,
        porque: {
          certo: 0,
          falas: [
            I18_FIM,
            'Tentar não prova. A soma que nunca muda prova.',
            'Par não decide aqui. O que não muda é a soma.',
          ],
        },
      },
    },
  ],
  // I27 · O quadrado mágico
  27: [
    {
      prompt: 'Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 1 a 9.',
      hints: ['Siga o plano: some todos, reparta em 3 e complete a grade.'],
      rever:
        'No vídeo: as três linhas usam todos os números, uma vez cada, então a soma de todos se reparte igualmente entre elas.',
      config: {
        mechanic: 'aula_inv_magico',
        momento: 1,
        primeiro: 1,
        grade: [2, null, 6, null, 5, null, 4, null, 8],
        pecas: [1, 3, 7, 9],
        lacunas: [2, 2],
        plano: ['Somar todos', 'Repartir em 3', 'Completar'],
        tema: TEMA_G,
        previsao: {
          pergunta: 'De 1 a 9, sem repetir, em três linhas de mesma soma. Cada linha passa de 10?',
          opcoes: ['Passa', 'Não passa'],
        },
        porque: {
          pergunta: 'Por que cada linha soma 15?',
          itens: [
            'Porque 1 + 5 + 9 = 15.',
            'As 3 linhas usam todos os números uma vez: 45 em 3 partes iguais.',
            'Porque 9 + 6 = 15.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_magico',
        grade: [2, 7, 6, 9, 5, 1, 4, 3, 8],
        registro: [
          {
            certo: 45,
            erros: [
              { valor: 36, fala: 'Faltou o 9.' },
              { valor: 9, fala: '9 é o último número. Some todos, de 1 a 9.' },
            ],
            outro: 'Some de novo: 1 + 9, 2 + 8… dá para juntar de 10 em 10.',
          },
          {
            certo: 15,
            erros: [
              { valor: 9, fala: '9 é o maior número, não a soma da linha.' },
              { valor: 45, fala: '45 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 42, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
              { valor: 48, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
            ],
            outro: 'Reparta 45 em 3 partes iguais.',
          },
        ],
        explanation: I27_OK,
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            'Uma linha é um caso. Por que todas? Os 45 repartidos em 3.',
            I27_OK,
            'Cada linha tem 3 números, não 2.',
          ],
        },
      },
    },
    {
      prompt: 'Agora os números vão de 2 a 10. Quanto soma cada linha? Use o teclado.',
      hints: [
        'Some de 2 até 10 e reparta em 3. Depois comece por uma linha com uma casa só vazia.',
      ],
      rever:
        'No vídeo: cada linha tem três números, então, se cada número cresce, a linha cresce três vezes isso.',
      config: {
        mechanic: 'aula_inv_magico',
        momento: 2,
        primeiro: 2,
        grade: [3, null, 7, null, 6, null, null, null, 9],
        pecas: [2, 4, 5, 8, 10],
        lacunas: [2],
        plano: ['Achar a soma', 'Completar'],
        tema: TEMA_G,
        previsao: {
          pergunta: 'Com 2 a 10, cada número cresceu 1. A soma de cada linha cresce quanto?',
          opcoes: ['1', '3', '9'],
        },
        porque: {
          pergunta: 'Por que 18?',
          itens: [
            'Cada linha tem 3 números, e cada um cresceu 1: 15 + 3 = 18.',
            'Porque 15 + 1.',
            'Porque 2 + 6 + 10 = 18 numa linha.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_magico',
        grade: [3, 8, 7, 10, 6, 2, 5, 4, 9],
        registro: [
          {
            certo: 18,
            erros: [
              { valor: 15, fala: 'Os números agora vão de 2 a 10: a soma de todos é 54.' },
              { valor: 54, fala: '54 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 10, fala: '10 é o maior número, não a soma da linha.' },
            ],
            outro: 'Some de 2 até 10 e reparta em 3 partes iguais.',
          },
        ],
        explanation: I27_FIM,
        previsao: 1,
        porque: {
          certo: 0,
          falas: [
            I27_FIM,
            'São 3 números por linha, e cada um cresceu 1.',
            'Uma linha é um caso. Some todos (54) e reparta em 3.',
          ],
        },
      },
    },
  ],
  // I28 · A máquina
  28: [
    {
      prompt: 'A máquina dobra e depois soma 5. Saiu 17. Qual era a entrada? Desfaça um passo.',
      hints: ['Qual foi o último passo da máquina? Comece por ele.'],
      rever: 'No vídeo: desfazer é usar a operação inversa, do último passo para o primeiro.',
      config: {
        mechanic: 'aula_inv_maquina',
        momento: 1,
        passos: [
          { op: 'vezes', n: 2 },
          { op: 'mais', n: 5 },
        ],
        saida: 17,
        lacunas: [2, 1, 2],
        plano: ['Desfazer o último', 'Desfazer o primeiro', 'Conferir'],
        tema: TEMA_G,
        previsao: {
          pergunta:
            'A máquina dobra e depois soma 5. Para achar a entrada, o que você desfaz primeiro?',
          opcoes: ['O × 2', 'O + 5'],
        },
        porque: {
          pergunta: 'Por que desfazer o + 5 primeiro?',
          itens: [
            'O + 5 foi o último passo; desfaz-se do fim para o começo.',
            'Porque somar é mais fácil.',
            'Porque 17 é ímpar.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_maquina',
        registro: [
          {
            certo: 12,
            erros: [{ valor: 22, fala: 'Desfazer o + 5 é tirar 5, não somar.' }],
            outro: 'Confira: 17 menos 5.',
          },
          {
            certo: 6,
            // A lacuna tem 1 casa (como no protótipo): 24 e 10 ficam para uma lacuna maior.
            erros: [
              { valor: 24, fala: 'Desfazer o × 2 é dividir por 2, não dobrar.' },
              { valor: 10, fala: 'Desfazer o × 2 é dividir por 2, não tirar 2.' },
            ],
            outro: 'Reparta 12 em 2 partes iguais.',
          },
          {
            certo: 17,
            erros: [{ valor: 12, fala: 'Falta o + 5: 6 × 2 dá 12, e depois soma 5.' }],
            outro: 'Rode na ordem da máquina: primeiro × 2, depois + 5.',
          },
        ],
        explanation: I28_OK,
        previsao: 1,
        porque: {
          certo: 0,
          falas: [
            I28_OK,
            'Não é questão de fácil: a ordem é do fim para o começo.',
            'Mesmo com saída par, o + 5 continua sendo o último.',
          ],
        },
      },
    },
    {
      prompt: 'Nova máquina: + 3 e depois × 3. Saiu 33. Desfaça os passos e ache a entrada.',
      hints: ['A máquina terminou com × 3. Desfaça esse primeiro.'],
      rever: 'No vídeo: confira voltando pela máquina.',
      config: {
        mechanic: 'aula_inv_maquina',
        momento: 2,
        passos: [
          { op: 'mais', n: 3 },
          { op: 'vezes', n: 3 },
        ],
        saida: 33,
        lacunas: [2],
        plano: ['Desfazer o último', 'Desfazer o primeiro', 'A entrada'],
        tema: TEMA_G,
        previsao: {
          pergunta: 'Nova máquina: + 3 e depois × 3. Saiu 33. Desfaz primeiro o quê?',
          opcoes: ['O × 3', 'O + 3'],
        },
        porque: {
          pergunta: 'Por que a entrada é 8?',
          itens: [
            'Porque (33 − 3) ÷ 3 = 10.',
            'Porque 33 ÷ 3 = 11.',
            '33 ÷ 3 = 11 e 11 − 3 = 8; conferindo, (8 + 3) × 3 = 33.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_maquina',
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 10, fala: 'Confira: (10 + 3) × 3 = 39. O último passo foi × 3.' },
              { valor: 11, fala: '11 é o meio do caminho: falta desfazer o + 3.' },
              { valor: 30, fala: '33 − 3 desfaz o + 3 primeiro. O último passo foi × 3.' },
              { valor: 14, fala: 'Desfazer o + 3 é tirar 3, não somar.' },
              { valor: 36, fala: 'Desfazer o + 3 é tirar 3, não somar.' },
            ],
            outro: 'Desfaça os dois passos: primeiro o × 3, depois o + 3.',
          },
        ],
        explanation: I28_FIM,
        previsao: 0,
        porque: {
          certo: 2,
          falas: [
            'Essa ordem desfaz errado: (10 + 3) × 3 = 39.',
            '11 é o meio do caminho; falta desfazer o + 3.',
            I28_FIM,
          ],
        },
      },
    },
  ],
}
