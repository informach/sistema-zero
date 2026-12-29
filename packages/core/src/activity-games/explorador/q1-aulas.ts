import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos das aulas do Arquiteto com as mecânicas novas do grupo 1 (A10 candidatos, A13
 * regras, A15 semelhança, A16 Pitágoras), com as falas, os números, as previsões e as revisões dos
 * protótipos do canvas de 18/12/2026 (`gen-aulas-arq/a10.py`, `a13.py`, `a15.py`, `a16.py`). O
 * `prompt` é a primeira fala do Zappy no momento (depois da previsão); `hints`, a dica do momento;
 * `rever`, a frase do vídeo; a `explanation` da solução e a fala da correção certa da revisão, a
 * fala da festa (no momento 1, a do fim do brinquedo; no momento 2, a do fim da aula).
 */
const TEMA_C = '#7036a7'
const TEMA_D = '#b5470a'

/** A fala de uma linha que só repete o erro de antes. */
const CONSEQUENCIA = 'A resposta vem do erro de antes. Procure onde ele começou.'

const OK_10 = 'Isso! Maior + maior = 10, então o maior é 5. Só o par 5 e 2 serve.'
const FIM_10 = 'O maior é 4: só 4 e 4 somam 8 com diferença 0.'
const OK_13 = 'Isso! x = 5: as duas regras dão 12. A resposta é a entrada.'
const FIM_13 = 'x = 4: as duas regras dão 12. O 12 é a saída; a resposta é a entrada.'
const OK_15 = 'Isso! Área 24: o lado dobrou e a área ficou 4 vezes maior.'
const FIM_15 = 'Área 48: o lado dobrou e cabem 4 cópias de área 12.'
const OK_16 = 'Isso! O outro lado é 24: 24 × 24 = 576 = 676 − 100.'
const FIM_16 = 'O outro lado é 48: 2704 − 400 = 2304 = 48 × 48.'

export const Q1_AULAS: AulasFaiscaDoGrupo = {
  // A10 · Os candidatos (nova; tabela + gráfico)
  10: [
    {
      prompt: 'Estes pares somam 7. Toque num par para testar a diferença.',
      hints: ['Toque nos pares da tabela e olhe a diferença de cada um.'],
      rever: 'No vídeo: somam 7, diferença 3. Somando, 2 × maior = 10: o maior é 5.',
      config: {
        mechanic: 'aula_arq_candidatos',
        momento: 1,
        soma: 7,
        diferenca: 3,
        plano: ['Testar os pares', 'Voltar ao enunciado', 'Só um par?'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'Quantos pares somam 7 e têm diferença 3?',
          opcoes: ['Nenhum', 'Um só', 'Vários'],
        },
        revisao: {
          titulo: 'A solução de um colega para soma 7 e diferença 3',
          linhas: [
            'Os números somam 7; a diferença é 3.',
            'Tiro a diferença: 7 − 3 = 4.',
            'Então o maior é 4.',
            'Resposta: o maior é 4.',
          ],
          pergunta: 'Como fica a linha 3 certa?',
          itens: [
            'Então o maior é 4 + 3 = 7.',
            'O 4 são dois menores iguais: menor 2, maior 2 + 3 = 5.',
            'Então o maior é 4 ÷ 2 = 2.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_arq_candidatos',
        maior: 5,
        registro: [
          {
            certo: 7,
            erros: [{ valor: 3, fala: '3 é a diferença. Aqui é a soma: o maior mais o menor.' }],
            outro: 'Some os dois números da linha marcada: 5 e 2.',
          },
          {
            certo: 3,
            erros: [{ valor: 7, fala: '7 é a soma. A diferença é o maior menos o menor.' }],
            outro: 'Tire o menor do maior, na linha marcada.',
          },
          {
            certo: 10,
            erros: [
              {
                valor: 4,
                fala: '7 − 3 = 4 tira a diferença: dá menor + menor. Aqui é maior + maior.',
              },
              { valor: 5, fala: '5 é um maior só. Aqui são dois: maior + maior.' },
              { valor: 7, fala: '7 é só a soma. Junte as duas condições: 7 + 3.' },
              { valor: 21, fala: 'Junte as condições somando, não multiplicando.' },
            ],
            outro: 'Some as duas condições: a soma e a diferença.',
          },
        ],
        explanation: OK_10,
        previsao: 1,
        revisao: {
          errada: 2,
          falasLinhas: [
            'Esta está certa: são os dados do enunciado.',
            'Esta está certa: sem a diferença, sobram dois números iguais.',
            '',
            CONSEQUENCIA,
          ],
          certo: 1,
          falas: [
            'Com maior 7, o menor é 0: a diferença daria 7, não 3.',
            OK_10,
            '2 é o menor: cada parte igual. O maior tem 3 a mais.',
          ],
        },
      },
    },
    {
      prompt: 'Agora os pares somam 8 e a diferença é 0. Teste os pares.',
      hints: ['Procure o par com diferença 0: o ponto cai no eixo.'],
      rever: 'No vídeo: depois de achar, substitua a resposta nas duas condições.',
      config: {
        mechanic: 'aula_arq_candidatos',
        momento: 2,
        soma: 8,
        diferenca: 0,
        plano: ['Testar os pares', 'O maior'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'Agora a diferença é 0. Os dois números vão ser…',
          opcoes: ['Iguais', 'Diferentes'],
        },
        revisao: {
          titulo: 'Outra solução, para soma 8 e diferença 0',
          linhas: [
            'Os números somam 8; a diferença é 0.',
            'Testei 5 e 3: 5 + 3 = 8. Serve.',
            'O maior desse par é 5.',
            'Resposta: 5.',
          ],
          pergunta: 'O que está errado na linha 2?',
          itens: [
            'A conta: 5 + 3 não dá 8.',
            'Faltou testar 6 e 2 também.',
            'Esqueceu a diferença: 5 − 3 = 2, não 0. Só 4 e 4 cumpre as duas.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_arq_candidatos',
        maior: 4,
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 8, fala: '8 é a soma dos dois. O maior é um número só.' },
              { valor: 0, fala: '0 é a diferença. O maior é um dos números do par.' },
            ],
            outro: 'Leia o maior na linha com diferença 0.',
          },
        ],
        explanation: FIM_10,
        previsao: 0,
        revisao: {
          errada: 1,
          falasLinhas: [
            'Esta está certa: são os dados do enunciado.',
            '',
            CONSEQUENCIA,
            CONSEQUENCIA,
          ],
          certo: 2,
          falas: [
            '5 + 3 = 8 está certo. O problema é outro.',
            '6 − 2 = 4, não 0. Somar 8 não basta: falta a diferença.',
            FIM_10,
          ],
        },
      },
    },
  ],
  // A13 · Duas regras (nova; tabela ligada ao gráfico)
  13: [
    {
      prompt: 'Em x = 0, f dá 2 e g dá 7. Avance x, um passo por vez.',
      hints: ['Avance x e compare as duas saídas de cada coluna.'],
      rever: 'No vídeo: 2x + 2 = x + 7 dá x = 5. As duas saídas valem 12.',
      config: {
        mechanic: 'aula_arq_regras',
        momento: 1,
        fMais: 2,
        gMais: 7,
        plano: ['Avançar x', 'Achar o empate', 'Pela regra'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'f começa em 2 e g em 7. A saída de f vai alcançar a de g?',
          opcoes: ['Vai alcançar', 'Nunca alcança'],
        },
        revisao: {
          titulo: 'A solução de um colega para 2x + 2 e x + 7',
          linhas: [
            'f(x) = 2x + 2 e g(x) = x + 7.',
            'Avancei x: 0, 1, 2, 3, 4, 5.',
            'Em x = 5, f e g dão 12.',
            'Resposta: x = 12.',
          ],
          pergunta: 'Como fica a linha 4 certa?',
          itens: [
            'Resposta: x = 6, que é 12 ÷ 2.',
            'Resposta: 24, as duas saídas juntas.',
            'Resposta: x = 5. O 12 é a saída, não a entrada.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_arq_regras',
        entrada: 5,
        saida: 12,
        registro: [
          {
            certo: 7,
            erros: [
              { valor: 12, fala: '12 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.' },
              { valor: 14, fala: 'Tire x dos dois lados, não some.' },
            ],
            outro: 'Do lado direito, x + 7 menos x: o que sobra?',
          },
          {
            certo: 5,
            erros: [
              { valor: 12, fala: '12 é a saída. A pergunta pede a entrada x.' },
              { valor: 9, fala: 'Tire 2, não some: 7 menos 2.' },
            ],
            outro: 'x + 2 = 7: que x mais 2 dá 7?',
          },
        ],
        explanation: OK_13,
        previsao: 0,
        revisao: {
          errada: 3,
          falasLinhas: [
            'Esta está certa: são as duas regras do enunciado.',
            'Esta está certa: um x por vez mostra as saídas.',
            'Esta está certa: 2 × 5 + 2 = 12 e 5 + 7 = 12.',
            '',
          ],
          certo: 2,
          falas: [
            'Em x = 6, f dá 14 e g dá 13: saídas diferentes.',
            'Somar as saídas não responde. A pergunta pede a entrada x.',
            OK_13,
          ],
        },
      },
    },
    {
      prompt: 'Agora f(x) = 2x + 4 e g(x) = x + 8. Avance x e ache o empate.',
      hints: ['f sobe 2 por passo e g sobe 1: a distância cai 1 a cada passo.'],
      rever: 'No vídeo: f(x) = 2x + 3 e g(x) = x + 9 empatam em x = 6.',
      config: {
        mechanic: 'aula_arq_regras',
        momento: 2,
        fMais: 4,
        gMais: 8,
        plano: ['Avançar x', 'Achar o empate', 'Responder x'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'Agora 2x + 4 e x + 8. O empate vem antes de x = 5?',
          opcoes: ['Antes', 'Em x = 5', 'Depois'],
        },
        revisao: {
          titulo: 'Outra solução, para 2x + 4 e x + 8',
          linhas: [
            'f(x) = 2x + 4 e g(x) = x + 8.',
            'Em x = 0, f dá 4 e g dá 8: g é maior.',
            'Em x = 1, g ainda é maior. Então g é sempre maior.',
            'Resposta: as saídas nunca se encontram.',
          ],
          pergunta: 'O que está errado na linha 3?',
          itens: [
            'Dois casos não provam "sempre": em x = 4, as duas dão 12.',
            'Em x = 1 é f que é maior.',
            'Faltou testar x = 2: aí elas se encontram.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_arq_regras',
        entrada: 4,
        saida: 12,
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 12, fala: '12 é a saída das duas regras. A pergunta pede a entrada x.' },
              { valor: 8, fala: '8 é a saída de g em x = 0. Leia o x da coluna do empate.' },
            ],
            outro: 'Leia o x da coluna onde f e g dão o mesmo.',
          },
        ],
        explanation: FIM_13,
        previsao: 0,
        revisao: {
          errada: 2,
          falasLinhas: [
            'Esta está certa: são as duas regras do enunciado.',
            'Esta está certa: 2 × 0 + 4 = 4 e 0 + 8 = 8.',
            '',
            CONSEQUENCIA,
          ],
          certo: 0,
          falas: [
            FIM_13,
            'Em x = 1, f dá 6 e g dá 9: g é maior mesmo. O erro é outro.',
            'Em x = 2, f dá 8 e g dá 10: ainda diferentes.',
          ],
        },
      },
    },
  ],
  // A15 · Mesma forma (nova; figura ampliada e cópias)
  15: [
    {
      prompt:
        'O maior é o menor ampliado e girado. Toque num lado do menor e no lado que corresponde a ele no maior.',
      hints: ['Ligue cada lado do menor ao lado do maior que é o dobro dele.'],
      rever: 'No vídeo: razão 2, área do menor 6. A razão das áreas é 2 × 2 = 4: área 24.',
      config: {
        mechanic: 'aula_arq_semelhanca',
        momento: 1,
        figura: 'retangulo',
        plano: ['Ligar os lados', 'Cobrir com cópias', 'Área do maior'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'O lado dobra. Quantas cópias do menor cobrem o maior?',
          opcoes: ['2 cópias', '4 cópias', '8 cópias'],
        },
        revisao: {
          titulo: 'A solução de um colega para razão 2 e área 6',
          linhas: [
            'Os lados do maior são o dobro: 6, 8 e 10.',
            'O lado dobrou, então a área também dobra.',
            'Área do maior: 6 × 2 = 12.',
            'Resposta: 12.',
          ],
          pergunta: 'Como fica a linha 2 certa?',
          itens: [
            'O lado dobrou: a área fica 2 × 2 = 4 vezes maior.',
            'O lado dobrou: a área soma 2, fica 6 + 2.',
            'O lado dobrou: a área fica 3 vezes maior, pelos 3 lados.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_arq_semelhanca',
        areaMaior: 24,
        registro: [
          {
            certo: 4,
            erros: [{ valor: 8, fala: 'Conte só as cópias dentro do maior.' }],
            outro: 'O lado é que dobrou. Conte as cópias que cobrem o maior.',
          },
          {
            certo: 24,
            erros: [
              { valor: 12, fala: '12 = 6 × 2 usa o fator do lado. São 4 cópias de 6.' },
              { valor: 10, fala: '6 + 4 soma. São 4 cópias, cada uma de área 6.' },
              { valor: 36, fala: '36 = 6 × 6. São 4 cópias de 6.' },
            ],
            outro: 'Cada cópia tem área 6. Junte as 4.',
          },
        ],
        explanation: OK_15,
        previsao: 1,
        revisao: {
          errada: 1,
          falasLinhas: [
            'Esta está certa: 3 × 2 = 6, 4 × 2 = 8 e 5 × 2 = 10.',
            '',
            CONSEQUENCIA,
            CONSEQUENCIA,
          ],
          certo: 0,
          falas: [
            OK_15,
            'Somar não segue a ampliação: cabem 4 cópias de área 6 no maior.',
            'Os 3 lados não multiplicam a área. Conte as cópias no maior: são 4.',
          ],
        },
      },
    },
    {
      prompt:
        'Agora o menor tem área 12. Ligue cada lado do menor ao lado correspondente do maior.',
      hints: ['O lado dobrou. Quantas cópias do menor cobrem o maior?'],
      rever: 'No vídeo: razão 2 e área 9 → 36. A área multiplica por 4, não por 2.',
      config: {
        mechanic: 'aula_arq_semelhanca',
        momento: 2,
        figura: 'isosceles',
        plano: ['Ligar os lados', 'Área do maior'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'Agora o menor tem área 12. O número de cópias muda?',
          opcoes: ['Continua 4', 'Vira 8'],
        },
        revisao: {
          titulo: 'Outra solução, para razão 2 e área 12',
          linhas: [
            'A razão dos lados é 2; o menor tem área 12.',
            'O perímetro do maior é o dobro do menor.',
            'Se o perímetro dobra, a área também dobra.',
            'Resposta: 12 × 2 = 24.',
          ],
          pergunta: 'O que está errado na linha 3?',
          itens: [
            'Nada: perímetro e área crescem pela mesma razão.',
            'Perímetro é medida de lado; a área cresce 2 × 2 = 4 vezes: 48.',
            'O perímetro não dobra: ele fica 4 vezes maior.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_arq_semelhanca',
        areaMaior: 48,
        registro: [
          {
            certo: 48,
            erros: [
              {
                valor: 24,
                fala: '24 = 12 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.',
              },
              { valor: 36, fala: '36 = 12 × 3: três cópias ainda não cobrem o maior.' },
            ],
            outro: 'O lado dobrou. Quantas cópias de área 12 cobrem o maior?',
          },
        ],
        explanation: FIM_15,
        previsao: 0,
        revisao: {
          errada: 2,
          falasLinhas: [
            'Esta está certa: são os dados do enunciado.',
            'Esta está certa: cada lado dobra, então a soma dos lados dobra.',
            '',
            CONSEQUENCIA,
          ],
          certo: 1,
          falas: [
            'Não crescem igual: no maior cabem 4 cópias do menor, não 2.',
            FIM_15,
            'O perímetro dobra mesmo: 10 + 10 + 12 = 2 × (5 + 5 + 6).',
          ],
        },
      },
    },
  ],
  // A16 · Os quadrados dos lados (nova; quadrados sobre os lados)
  16: [
    {
      prompt:
        'Um retângulo tem lado 10 e diagonal 26. Qual é o outro lado? Toque primeiro na hipotenusa.',
      hints: ['A hipotenusa fica de frente para o ângulo reto: é a diagonal.'],
      rever: 'No vídeo: lado 10 e diagonal 26. 676 − 100 = 576; o outro lado é 24.',
      config: {
        mechanic: 'aula_arq_pitagoras',
        momento: 1,
        lado: 10,
        diagonal: 26,
        plano: ['Achar a hipotenusa', 'Tirar os quadrados', 'O outro lado'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'O outro lado vai dar mais ou menos que 26 − 10 = 16?',
          opcoes: ['Mais que 16', 'Exatamente 16', 'Menos que 16'],
        },
        revisao: {
          titulo: 'A solução de um colega para lado 10 e diagonal 26',
          linhas: [
            'A diagonal 26 é a hipotenusa; 10 é um cateto.',
            'Outro lado = 26 − 10 = 16.',
            'Confiro: 16 é menor que 26, faz sentido.',
            'Resposta: 16.',
          ],
          pergunta: 'Como fica a linha 2 certa?',
          itens: [
            'Outro lado = 26 + 10 = 36.',
            'Outro lado = (26 − 10) × 2 = 32.',
            'Tirar os quadrados: 676 − 100 = 576, e 24 × 24 = 576.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_arq_pitagoras',
        outroLado: 24,
        registro: [
          {
            certo: 576,
            erros: [
              { valor: 16, fala: 'Isso tira os lados. Aqui são os quadrados: 676 − 100.' },
              {
                valor: 776,
                fala: 'Você somou. A hipotenusa tem o quadrado maior: tire 100 de 676.',
              },
            ],
            outro: 'Confira a conta: 676 − 100.',
          },
          {
            certo: 24,
            erros: [{ valor: 16, fala: '16 = 26 − 10 tira os lados. 16 × 16 = 256, não 576.' }],
          },
        ],
        explanation: OK_16,
        previsao: 0,
        revisao: {
          errada: 1,
          falasLinhas: [
            'Esta está certa: a diagonal fica de frente para o ângulo reto.',
            '',
            'Essa conferência vem do erro de antes. Procure onde ele começou.',
            CONSEQUENCIA,
          ],
          certo: 2,
          falas: [
            'O outro lado é cateto: é menor que a hipotenusa 26.',
            '32 passa da hipotenusa 26. Um cateto é sempre menor.',
            OK_16,
          ],
        },
      },
    },
    {
      prompt: 'Agora lado 20 e diagonal 52. Toque na hipotenusa.',
      hints: ['Tire os quadrados, não os lados: 2704 − 400.'],
      rever: 'No vídeo: lado 15 e diagonal 39. 1521 − 225 = 1296; o outro lado é 36.',
      config: {
        mechanic: 'aula_arq_pitagoras',
        momento: 2,
        lado: 20,
        diagonal: 52,
        plano: ['Achar a hipotenusa', 'O outro lado'],
        tema: TEMA_D,
        previsao: {
          pergunta: 'Agora lado 20 e diagonal 52: o dobro de 10 e 26. O outro lado também dobra?',
          opcoes: ['Dobra', 'Não dobra'],
        },
        revisao: {
          titulo: 'Outra solução, para lado 20 e diagonal 52',
          linhas: [
            'O lado 20 e a diagonal 52 formam um triângulo retângulo.',
            '20 × 20 = 400 e 52 × 52 = 2704.',
            'Os quadrados dos catetos somam: 400 + 2704 = 3104.',
            'Resposta: o outro lado é quase 56.',
          ],
          pergunta: 'O que está errado na linha 3?',
          itens: [
            'A conta: 400 + 2704 não dá 3104.',
            '52 é a hipotenusa, não cateto: 2704 − 400 = 2304 = 48 × 48.',
            'Devia somar os lados: 20 + 52 = 72.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_arq_pitagoras',
        outroLado: 48,
        registro: [
          {
            certo: 48,
            erros: [
              {
                valor: 32,
                fala: '52 − 20 = 32 tira os lados. 32 × 32 = 1024, e o quadrado do outro lado é 2704 − 400.',
              },
              {
                valor: 72,
                fala: '52 + 20 soma os lados. Um cateto é menor que a hipotenusa 52.',
              },
            ],
          },
        ],
        explanation: FIM_16,
        previsao: 0,
        revisao: {
          errada: 2,
          falasLinhas: [
            'Esta está certa: o canto do retângulo é reto.',
            'Esta está certa: são os quadrados dos dois lados dados.',
            '',
            CONSEQUENCIA,
          ],
          certo: 1,
          falas: [
            '400 + 2704 = 3104 está certo. O erro é usar a soma aqui.',
            FIM_16,
            'Pitágoras usa os quadrados. E 72 passa da diagonal 52.',
          ],
        },
      },
    },
  ],
}
