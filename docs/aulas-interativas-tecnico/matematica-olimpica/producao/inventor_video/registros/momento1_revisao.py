"""Uso único (já aplicado em 22/12/2026): revisão do momento 1 das aulas 14, 19, 22, 31 e 32 (números que
colidiam com os dos vídeos). A aula 12 foi revista à mão no nr1-aulas.ts (8 por 7 menos 3 por 3). Não rodar
de novo.
"""
import sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[6]
p = RAIZ / 'packages/core/src/activity-games/explorador/nr2-aulas.ts'
L = p.read_text(encoding='utf-8').split('\n')
C = {}
C[14] = ("  // I14 · A tabela dos pares (base C09). Caso do Inventor: 5 × 4 − 1 = 19; verificação 4 × 4 − 1 = 15.", r"""      {
        pergunta: 'Com 5 símbolos, 4 molduras e um par proibido, há mais de 9 pares possíveis?',
        opcoes: ['Mais de 9', 'Até 9'],
        certo: 0,
      },
      {
        pergunta: 'Por que 5 × 4 − 1?',
        certo: 0,
        cartoes: [
          ['Cada símbolo vai com 4 molduras; depois sai o par proibido.', ''],
          ['Porque 5 + 4 = 9 pares.', 'Somar conta as peças, não os pares.'],
          ['Tira 1 de cada símbolo.', 'Só um par é proibido, não um por símbolo.'],
        ],
      },
      {
        config: {
          simbolos: ['estrela', 'lua', 'coracao', 'gota', 'raio'],
          molduras: ['circulo', 'quadrado', 'triangulo', 'losango'],
          proibido: [4, 1],
        },
        solution: {
          lacunas: [
            {
              certo: 20,
              erros: [
                {
                  valor: 9,
                  fala: '5 mais 4 conta as peças, não os pares. Cada linha tem 4 casas.',
                },
                {
                  valor: 19,
                  fala: '19 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
                },
              ],
              outro: 'Conte as casas: 5 linhas de 4.',
            },
            {
              certo: 19,
              erros: [
                { valor: 20, fala: '20 conta o proibido também. Tire ele.' },
                { valor: 15, fala: 'Só um par é proibido. Tire só ele.' },
              ],
              outro: 'Confira: 20 menos o par proibido.',
            },
          ],
          proximos: ['Isso, 20 pares ao todo. Agora tire o proibido: 20 − 1.'],
          explanation: 'Isso! 20 pares ao todo, menos 1 proibido: 19.',
        },
      },""")
C[19] = ("  // I19 · O código dos símbolos (base C17). Caso do Inventor: duas peças + 9 = 17 → 4; verificação estrela 8, lua 5, pista 3 → 18.", r"""      {
        pergunta: 'Duas peças e mais 9 somam 17. Cada peça vale mais que 9?',
        opcoes: ['Mais que 9', 'Menos que 9'],
        certo: 1,
      },
      {
        pergunta: 'Por que tirar o 9 primeiro?',
        certo: 1,
        cartoes: [
          ['Porque 17 ÷ 2 dá cada peça.', '17 ÷ 2 reparte também o 9. Tire o 9: 8 ÷ 2.'],
          ['Sem as unidades soltas, sobram só as duas peças iguais para repartir.', ''],
          ['Porque 9 é o valor da peça.', '9 são as unidades soltas, não a peça.'],
        ],
      },
      {
        prompt: 'As duas peças são iguais. Tire 9 cubinhos dos dois lados, um de cada vez.',
        config: { soltas: 9, total: 17, plano: ['Tirar o 9', 'Repartir', 'Conferir'] },
        solution: {
          registro: [
            {
              certo: 8,
              erros: [
                {
                  valor: 26,
                  fala: '26 é 17 mais 9. Tirar é menos: conte o que ficou do lado do 17.',
                },
                {
                  valor: 17,
                  fala: 'Os 9 já saíram. Conte os cubinhos que ficaram do lado do 17.',
                },
                {
                  valor: 9,
                  fala: 'Os 9 já saíram. Conte os cubinhos que ficaram do lado do 17.',
                },
              ],
              outro: 'Confira: conte os cubinhos que ficaram do lado do 17.',
            },
            {
              certo: 4,
              erros: [
                { valor: 8, fala: '8 é para as duas peças. Reparta o 8 nas duas.' },
                { valor: 16, fala: '16 é 8 vezes 2. Repartir é dividir: 8 em 2 partes iguais.' },
                { valor: 3, fala: 'Duas peças de 3 dão 6, não 8.' },
                { valor: 5, fala: 'Duas peças de 5 dão 10, não 8.' },
              ],
              outro: 'Confira: duas peças iguais que juntas dão 8.',
            },
            {
              certo: 17,
              erros: [
                { valor: 8, fala: '8 são só as duas peças. Some também o 9.' },
                { valor: 13, fala: 'São duas peças de 4, e mais 9.' },
              ],
              outro: 'Confira: 4 mais 4 mais 9.',
            },
          ],
          explanation: 'Isso! Cada peça vale 4: 4 + 4 + 9 = 17.',
        },
      },""")
C[22] = ("  // I22 · Os dois aros (base C16). Caso do Inventor: 26, 18, 6 → 38; verificação 15, 12, 5 → 22.", r"""      {
        pergunta: '26 usam A, 18 usam B e 6 usam ambos. Há 44 pessoas diferentes?',
        opcoes: ['Dá 44', 'Dá menos'],
        certo: 1,
      },
      {
        pergunta: 'Por que tirar 6?',
        certo: 1,
        cartoes: [
          ['Porque 6 não usam nenhum.', 'Os 6 usam os dois: estão no meio dos aros.'],
          ['Os 6 que usam os dois foram contados em A e em B.', ''],
          ['Porque sempre se tira 6.', 'Tira-se o meio, que muda de caso para caso.'],
        ],
      },
      {
        prompt: '26 usam A, 18 usam B e 6 usam os dois. Onde ficam os 6? Toque na região.',
        config: { a: 26, b: 18, ab: 6, lacunas: [2, 2, 2] },
        solution: {
          registro: [
            {
              certo: 20,
              erros: [{ valor: 26, fala: '26 conta também os 6 do meio. Só A é sem eles.' }],
              outro: 'Confira: 26 usam A; tire os 6 que estão no meio.',
            },
            {
              certo: 12,
              erros: [{ valor: 18, fala: '18 conta também os 6 do meio. Só B é sem eles.' }],
              outro: 'Confira: 18 usam B; tire os 6 que estão no meio.',
            },
            {
              certo: 38,
              erros: [
                { valor: 44, fala: 'Os 6 do meio foram contados duas vezes.' },
                { valor: 32, fala: 'Faltou o meio: os 6 que usam os dois.' },
              ],
              outro: 'Some as três regiões: 20, 6 e 12.',
            },
          ],
          explanation: 'Isso! 20 + 6 + 12 = 38. Os 6 do meio contam uma vez só.',
        },
      },""")
C[31] = ("  // I31 · A linha do tempo (base C23). Caso do Inventor: 8h30 + 150 min → 120 depois das 9h; verificação 14h50 + 100 → 90.", r"""      {
        pergunta: 'O ensaio passa das 9h por mais ou menos de 1 hora?',
        opcoes: ['Mais de 1 hora', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que passam 120 minutos das 9h?',
        certo: 0,
        cartoes: [
          ['Dos 150 minutos, 30 ficam antes das 9h: 150 − 30.', ''],
          [
            'Porque o ensaio começa às 9h e dura 2 horas.',
            'O ensaio começa às 8h30. Que parte dos 150 minutos já passou às 9h?',
          ],
          ['Porque 150 − 60 = 90.', 'Antes das 9h faltam 30, não 60.'],
        ],
      },
      {
        prompt:
          'O ensaio começa às 8h30 e dura 150 minutos. Em quantos minutos passa das 9h? Ande até as 9h.',
        hints: ['Ande até a linha das 9h.', 'Quanto andou até ela?'],
        config: {
          inicio: 510,
          passo: 30,
          blocos: 5,
          marco: 540,
          nome: 'ensaio',
          lacunas: [
            { caixas: 2, max: 2 },
            { caixas: 3, max: 3 },
          ],
          plano: ['Até as 9h', 'O que passa das 9h'],
        },
        solution: {
          registro: [
            {
              certo: 30,
              erros: [{ valor: 60, fala: '60 é uma hora inteira. Conte de 8h30 até 9h.' }],
              outro: 'Conte os minutos do pedaço amarelo, até a linha das 9h.',
            },
            {
              certo: 120,
              erros: [
                { valor: 150, fala: '150 é o ensaio todo.' },
                { valor: 30, fala: '30 é antes das 9h.' },
              ],
              outro: 'Conte só os pedaços depois da linha das 9h.',
            },
          ],
          explanation: 'Isso! 30 minutos até as 9h. Depois das 9h: 150 − 30 = 120 minutos.',
        },
      },""")
C[32] = ("  // I32 · O menor contorno (base C24). Caso do Inventor: 16 quadradinhos → 16; verificação 24 → 20.", r"""      {
        pergunta: `O retângulo mais comprido, 1${NB}×${NB}16, tem o menor contorno?`,
        opcoes: ['Tem', 'Não tem'],
        certo: 1,
      },
      {
        pergunta: 'Como saber que 16 é o menor?',
        certo: 1,
        cartoes: [
          [
            `Porque 4${NB}×${NB}4 é um quadrado.`,
            'Ser quadrado ajuda a prever, mas a lista completa prova.',
          ],
          ['A lista tem todos os retângulos de 16, e 16 é o menor contorno dela.', ''],
          ['Testei dois e o 16 ganhou.', 'Dois testes não bastam: confira todos os retângulos.'],
        ],
      },
      {
        prompt:
          'Com 16 quadradinhos, que retângulos dá para fazer? 1 × 16 já está na lista. Mude as linhas e guarde.',
        config: { quadradinhos: 16, linhasMax: 8, prontos: [[1, 16]] },
        solution: {
          registro: [
            {
              certo: 20,
              erros: [
                {
                  valor: 16,
                  fala: '16 são os quadradinhos de dentro. Some os 4 lados: 2 + 8 + 2 + 8.',
                },
                { valor: 10, fala: 'Isso é só a metade. Some os 4 lados: 2 + 8 + 2 + 8.' },
              ],
              outro: 'Some os 4 lados: 2 + 8 + 2 + 8.',
            },
            {
              certo: 16,
              erros: [
                { valor: 8, fala: 'Isso é só a metade. Some os 4 lados: 4 + 4 + 4 + 4.' },
                { valor: 4, fala: '4 é só um lado. Some os 4 lados: 4 + 4 + 4 + 4.' },
              ],
              outro: 'Some os 4 lados: 4 + 4 + 4 + 4.',
            },
          ],
          explanation: 'Isso! 4 × 4 tem o menor contorno: 16. Conferimos todas as escolhas.',
        },
      },""")
for aula in sorted(C, reverse=True):
    com, m1 = C[aula]
    i = L.index(f'  {aula}: par(')
    L[i - 1] = com
    assert L[i + 4] == '    ['
    j = L.index('    ],', i + 4)
    L[i + 5:j] = m1.split('\n')
p.write_text('\n'.join(L), encoding='utf-8', newline='\n')
print('ok')
