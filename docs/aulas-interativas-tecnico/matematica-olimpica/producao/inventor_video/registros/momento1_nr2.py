"""Uso único (já aplicado em 22/12/2026): dá ao momento 1 das 12 aulas do nr2-aulas.ts o caso próprio do
Inventor (primeira versão; as aulas 14, 19, 22, 31 e 32 foram revistas pelo momento1_revisao.py, porque os
números coincidiam com os que os vídeos dizem). Não rodar de novo.
"""
import sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[6]
p = RAIZ / 'packages/core/src/activity-games/explorador/nr2-aulas.ts'
L = p.read_text(encoding='utf-8').split('\n')
NB = '${NB}'
C = {}  # aula -> (comentário, texto do m1 sem os colchetes externos)
C[14] = ("  // I14 · A tabela dos pares (base C09). Caso do Inventor: 3 × 6 − 1 = 17; verificação 4 × 4 − 1 = 15.", r"""      {
        pergunta: '3 símbolos e 6 molduras: há mais de 9 pares?',
        opcoes: ['Mais de 9', 'Até 9'],
        certo: 0,
      },
      {
        pergunta: 'Por que 3 × 6 − 1?',
        certo: 0,
        cartoes: [
          ['Cada símbolo vai com 6 molduras; depois sai o par proibido.', ''],
          ['Porque 3 + 6 = 9 pares.', 'Somar conta as peças, não os pares.'],
          ['Tira 1 de cada símbolo.', 'Só um par é proibido, não um por símbolo.'],
        ],
      },
      {
        config: {
          simbolos: ['estrela', 'lua', 'coracao'],
          molduras: ['circulo', 'quadrado', 'triangulo', 'losango', 'hexagono', 'pentagono'],
          proibido: [2, 4],
        },
        solution: {
          lacunas: [
            {
              certo: 18,
              erros: [
                {
                  valor: 9,
                  fala: '3 mais 6 conta as peças, não os pares. Cada linha tem 6 casas.',
                },
                {
                  valor: 17,
                  fala: '17 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
                },
              ],
              outro: 'Conte as casas: 3 linhas de 6.',
            },
            {
              certo: 17,
              erros: [
                { valor: 18, fala: '18 conta o proibido também. Tire ele.' },
                { valor: 15, fala: 'Só um par é proibido. Tire só ele.' },
              ],
              outro: 'Confira: 18 menos o par proibido.',
            },
          ],
          proximos: ['Isso, 18 pares ao todo. Agora tire o proibido: 18 − 1.'],
          explanation: 'Isso! 18 pares ao todo, menos 1 proibido: 17.',
        },
      },""")
C[15] = ("  // I15 · O pior caso (base C15). Caso do Inventor: 5 caixas, 3 numa → 11; verificação 4 caixas → 13.", r"""      {
        pergunta: 'Para garantir 3 numa caixa, com 5 caixas, bastam 3 peças?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      {
        pergunta: 'Por que 11?',
        certo: 1,
        cartoes: [
          ['Com sorte, 3 peças bastam.', 'Garantir é no pior caso, não com sorte.'],
          ['No pior caso ficam 2 em cada caixa; a 11ª peça faz 3.', ''],
          ['Porque 4 × 3 − 1.', 'Conta que bate por acaso. O pior caso é 5 × 2, mais 1.'],
        ],
      },
      {
        prompt: 'Quantas peças garantem 3 numa caixa? Monte o pior caso: 2 em cada.',
        hints: [
          'Espalhe: ponha nas caixas por igual, sem deixar 3 numa.',
          'Toque numa caixa para pôr a próxima peça.',
        ],
        config: {
          caixas: 5,
          limite: 2,
          pecas: 12,
          lacunas: [2, 2],
          plano: ['Pior caso: 2 em cada', 'Mais uma', 'Contar'],
        },
        solution: {
          espalhar: 'Com 3 numa caixa ficou fácil. Espalhe.',
          registro: [
            { certo: 10, outro: 'Conte as peças nas cinco caixas: 2 em cada.' },
            {
              certo: 11,
              erros: [{ valor: 10, fala: 'Com 10 dá para não ter 3. Conte a peça a mais.' }],
              outro: 'Some a peça que fez 3: 10 mais 1.',
            },
          ],
          falas: [
            'Quantas peças garantem 3 numa caixa? Monte o pior caso: 2 em cada.',
            '2 em cada: é o pior caso. Complete o registro: 5 × 2 é quanto?',
            '10 peças e ainda nenhuma caixa com 3. Ponha mais uma.',
            'Mais uma fez 3 numa caixa! Complete: 10 + 1 é quanto?',
          ],
          explanation: 'Isso! No pior caso, 2 em cada: 10. Mais uma garante 3: 11.',
        },
      },""")
C[19] = ("  // I19 · O código dos símbolos (base C17). Caso do Inventor: duas peças + 4 = 18 → 7; verificação estrela 8, lua 5, pista 3 → 18.", r"""      {
        pergunta: 'Duas peças e mais 4 somam 18. Cada peça vale mais que 4?',
        opcoes: ['Mais que 4', 'Menos que 4'],
        certo: 0,
      },
      {
        pergunta: 'Por que tirar o 4 primeiro?',
        certo: 1,
        cartoes: [
          ['Porque 18 ÷ 2 = 9 é cada peça.', '18 ÷ 2 reparte também o 4. Tire o 4: 14 ÷ 2.'],
          ['Sem as unidades soltas, sobram só as duas peças iguais para repartir.', ''],
          ['Porque 4 é o valor da peça.', '4 são as unidades soltas, não a peça.'],
        ],
      },
      {
        prompt: 'As duas peças são iguais. Tire 4 cubinhos dos dois lados, um de cada vez.',
        config: { soltas: 4, total: 18, plano: ['Tirar o 4', 'Repartir', 'Conferir'] },
        solution: {
          registro: [
            {
              certo: 14,
              erros: [
                {
                  valor: 22,
                  fala: '22 é 18 mais 4. Tirar é menos: conte o que ficou do lado do 18.',
                },
                {
                  valor: 18,
                  fala: 'Os 4 já saíram. Conte os cubinhos que ficaram do lado do 18.',
                },
                {
                  valor: 4,
                  fala: 'Os 4 já saíram. Conte os cubinhos que ficaram do lado do 18.',
                },
              ],
              outro: 'Confira: conte os cubinhos que ficaram do lado do 18.',
            },
            {
              certo: 7,
              erros: [
                { valor: 14, fala: '14 é para as duas peças. Reparta o 14 nas duas.' },
                {
                  valor: 28,
                  fala: '28 é 14 vezes 2. Repartir é dividir: 14 em 2 partes iguais.',
                },
                { valor: 9, fala: '9 é metade de 18, com os 4 soltos juntos. Reparta só o 14.' },
                { valor: 6, fala: 'Duas peças de 6 dão 12, não 14.' },
              ],
              outro: 'Confira: duas peças iguais que juntas dão 14.',
            },
            {
              certo: 18,
              erros: [
                { valor: 14, fala: '14 são só as duas peças. Some também o 4.' },
                { valor: 11, fala: 'São duas peças de 7, e mais 4.' },
              ],
              outro: 'Confira: 7 mais 7 mais 4.',
            },
          ],
          explanation: 'Isso! Cada peça vale 7: 7 + 7 + 4 = 18.',
        },
      },""")
C[22] = ("  // I22 · Os dois aros (base C16). Caso do Inventor: 24, 19, 7 → 36; verificação 15, 12, 5 → 22.", r"""      {
        pergunta: 'Quem usa pelo menos um: dá 24 + 19 = 43?',
        opcoes: ['Dá 43', 'Dá menos'],
        certo: 1,
      },
      {
        pergunta: 'Por que tirar 7?',
        certo: 1,
        cartoes: [
          ['Porque 7 não usam nenhum.', 'Os 7 usam os dois: estão no meio dos aros.'],
          ['Os 7 que usam os dois foram contados em A e em B.', ''],
          ['Porque sempre se tira 7.', 'Tira-se o meio, que muda de caso para caso.'],
        ],
      },
      {
        prompt: '24 usam A, 19 usam B e 7 usam os dois. Onde ficam os 7? Toque na região.',
        config: { a: 24, b: 19, ab: 7, lacunas: [2, 2, 2] },
        solution: {
          registro: [
            {
              certo: 17,
              erros: [{ valor: 24, fala: '24 conta também os 7 do meio. Só A é sem eles.' }],
              outro: 'Confira: 24 usam A; tire os 7 que estão no meio.',
            },
            {
              certo: 12,
              erros: [{ valor: 19, fala: '19 conta também os 7 do meio. Só B é sem eles.' }],
              outro: 'Confira: 19 usam B; tire os 7 que estão no meio.',
            },
            {
              certo: 36,
              erros: [
                { valor: 43, fala: 'Os 7 do meio foram contados duas vezes.' },
                { valor: 29, fala: 'Faltou o meio: os 7 que usam os dois.' },
              ],
              outro: 'Some as três regiões: 17, 7 e 12.',
            },
          ],
          explanation: 'Isso! 17 + 7 + 12 = 36. Os 7 do meio contam uma vez só.',
        },
      },""")
C[23] = ("  // I23 · O quadro das trocas (base C19). Caso do Inventor: 5007 − 1382 = 3625; verificação 3005 − 1248 = 1757.", r"""      {
        pergunta: '5007 − 1382 dá mais ou menos que 4000?',
        opcoes: ['Mais', 'Menos'],
        certo: 1,
      },
      {
        pergunta: 'Por que trocar um milhar?',
        certo: 0,
        cartoes: [
          ['Nas centenas e dezenas havia 0: sem trocar, não dá para tirar.', ''],
          ['Porque 0 − 8 = 8.', 'De 0 não se tiram 8. A troca traz 10 da ordem de cima.'],
          [
            'Em cada ordem, tira o menor do maior.',
            'Isso daria 4385. Tira-se o de baixo do de cima, trocando quando falta.',
          ],
        ],
      },
      {
        prompt: 'Comece pelas unidades: 7 − 2. Escreva o resultado embaixo da conta.',
        config: { a: 5007, b: 1382 },
        solution: {
          registro: [
            { certo: 5 },
            { certo: 2 },
            { certo: 6 },
            { certo: 3 },
            {
              certo: 5007,
              erros: [{ valor: 2243, fala: 'Para conferir, some: 3625 mais 1382.' }],
              outro:
                'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
            },
          ],
          explanation: 'Isso! 5007 − 1382 = 3625, e 3625 + 1382 volta a 5007.',
        },
      },""")
C[24] = ("  // I24 · O retângulo dos produtos (base C20). Caso do Inventor: 43 × 16 = 688; verificação 34 × 12 = 408.", r"""      { pergunta: '43 × 16 passa de 600?', opcoes: ['Passa', 'Não passa'], certo: 0 },
      {
        pergunta: 'Por que somar 4 áreas?',
        certo: 2,
        cartoes: [
          ['40 × 10 + 3 × 6 basta.', 'Faltam dois retângulos: 3 × 10 e 40 × 6.'],
          ['43 + 16 = 59, vezes 10.', 'Somar os lados não dá a área.'],
          ['Cortar os lados divide o retângulo em 4 partes que formam o todo.', ''],
        ],
      },
      {
        prompt: 'O retângulo mede 43 por 16. Corte cada lado em dezenas e unidades.',
        config: {
          largura: 43,
          altura: 16,
          cortesLargura: [
            [21, 22],
            [40, 3],
            [42, 1],
          ],
          cortesAltura: [
            [8, 8],
            [15, 1],
            [10, 6],
          ],
        },
        solution: {
          registro: [
            { certo: 400 },
            { certo: 30 },
            { certo: 240 },
            { certo: 18 },
            {
              certo: 688,
              erros: [
                { valor: 418, fala: 'Faltaram dois retângulos.' },
                { valor: 288, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 658, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 448, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 670, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              ],
              outro: 'Some as quatro áreas, uma por uma.',
            },
          ],
          explanation: 'Isso! 400 + 240 + 30 + 18 = 688. Então 43 × 16 = 688.',
        },
      },""")
C[25] = ("  // I25 · Dividir em etapas (base C21). Caso do Inventor: 1647 ÷ 8 = 205, resto 7; verificação 950 ÷ 6, resto 2.", r"""      {
        pergunta: '1647 ÷ 8: dá mais de 200 grupos?',
        opcoes: ['Mais de 200', 'Menos de 200'],
        certo: 0,
      },
      {
        pergunta: 'Por que o resto é 7?',
        certo: 0,
        cartoes: [
          ['Depois de 205 grupos sobram 7, e 7 é menos que 8.', ''],
          ['Porque 1647 termina em 7.', '1657 também termina em 7 e sobra 1.'],
          ['Porque são 205 grupos.', '205 são os grupos. O resto é o que não forma grupo.'],
        ],
      },
      {
        prompt: 'Qual é o resto de 1647 dividido por 8? Tire grupos de 8 do estoque.',
        config: { dividendo: 1647, divisor: 8 },
        solution: {
          registro: [
            {
              certo: 205,
              erros: [
                {
                  valor: 1640,
                  fala: '1640 é o que os grupos usaram. Aqui vai quantos grupos.',
                },
                {
                  valor: 25,
                  fala: 'Os 2 toques de 100 grupos valem 200. Veja o contador de grupos.',
                },
                { valor: 8, fala: '8 é o tamanho do grupo. Aqui vai quantos grupos.' },
                { valor: 7, fala: '7 é o que sobrou. Aqui vai quantos grupos.' },
              ],
              outro: 'Confira: some os grupos de cada etapa.',
            },
            { certo: 7, outro: 'Confira: o resto é o que fica no estoque no fim.' },
          ],
          explanation: 'Isso! 1647 = 8 × 205 + 7. Sobram 7: o resto é 7.',
        },
      },""")
C[26] = ("  // I26 · Triângulos no polígono (base C25). Caso do Inventor: 8 lados → 1080; verificação 7 lados → 900.", r"""      {
        pergunta: 'De um canto do polígono de 8 lados saem quantos triângulos?',
        opcoes: ['8', '6', '5'],
        certo: 1,
      },
      {
        pergunta: 'Por que 6 triângulos?',
        certo: 0,
        cartoes: [
          ['De um canto, 5 diagonais separam a figura em 5 + 1 triângulos.', ''],
          [
            'Cada lado faz um triângulo.',
            'Cada diagonal cria mais uma região. Comece com uma e conte os cinco cortes.',
          ],
          [
            'Porque cada uma das 5 diagonais forma um único triângulo.',
            'Antes do primeiro corte já há uma região. Cada corte acrescenta mais uma.',
          ],
        ],
      },
      {
        prompt:
          'Qual é a soma dos ângulos de um polígono de 8 lados? Do canto amarelo, trace as diagonais.',
        config: { lados: 8 },
        solution: {
          registro: [
            {
              certo: 6,
              erros: [{ valor: 5, fala: '5 são as diagonais. Conte os triângulos pintados.' }],
              outro: 'Conte os triângulos pintados.',
            },
            {
              certo: 1080,
              erros: [{ valor: 1440, fala: '1440 usa os 8 lados. Use os 6 triângulos: 6 × 180.' }],
              outro: 'Confira a conta: 6 × 100 + 6 × 80.',
            },
          ],
          explanation: 'Isso! 6 triângulos de 180°: 6 × 180 = 1080°.',
        },
      },""")
C[29] = ("  // I29 · Guardar em caixas (base C18). Caso do Inventor: 26 em caixas de 5 → 6; verificação 47 em caixas de 6 → 8.", r"""      {
        pergunta: '26 peças em caixas de 5: bastam 5 caixas?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      {
        pergunta: 'Por que 6 caixas?',
        certo: 1,
        cartoes: [
          ['26 ÷ 5 dá 5, então 5 caixas.', '5 caixas deixam 1 peça fora.'],
          ['5 caixas guardam 25; a peça que sobra também precisa de caixa.', ''],
          ['Porque 26 termina em 6.', 'O 6 do 26 não conta caixas. Veja a peça que sobrou.'],
        ],
      },
      {
        prompt: 'Guarde as 26 peças. Cabem 5 em cada caixa. Toque numa caixa para encher.',
        config: { pecas: 26, cabe: 5, caixas: 8 },
        solution: {
          registro: [
            {
              certo: 1,
              erros: [
                { valor: 0, fala: 'Olhe o montinho: ainda tem peça fora das caixas.' },
                { valor: 25, fala: '25 já estão nas caixas. Quantas ficaram fora?' },
                { valor: 5, fala: '5 são as caixas cheias. Quantas peças ficaram fora?' },
              ],
              outro: 'Conte as peças que ficaram no montinho.',
            },
            {
              certo: 6,
              erros: [
                { valor: 5, fala: 'A peça que sobrou também precisa de caixa.' },
                { valor: 8, fala: 'A 7ª e a 8ª ficaram vazias.' },
                { valor: 26, fala: '26 são as peças, não as caixas.' },
              ],
              outro: 'Conte as caixas que têm peças.',
            },
          ],
          explanation: 'Isso! 5 caixas guardam 25. A peça que sobrou precisa da caixa 6.',
        },
      },""")
C[30] = ("  // I30 · A unidade importa (base C22). Caso do Inventor: 8 kg, 7350 g → 650 g; verificação 3 kg, 2475 g → 525 g.", r"""      {
        pergunta: 'A caixa aguenta 8 kg e já tem 7350 g. Ainda cabe mais de meio quilo?',
        opcoes: ['Mais de meio quilo', 'Menos de meio quilo'],
        certo: 0,
      },
      {
        pergunta: 'Por que passar 8 kg para gramas?',
        certo: 0,
        cartoes: [
          ['Só dá para subtrair na mesma unidade: 8 kg = 8000 g.', ''],
          ['Porque 7350 − 8 = 7342.', 'O 8 está em quilos: essa conta mistura unidades.'],
          ['Porque 1 kg = 100 g.', '1 kg são 1000 g.'],
        ],
      },
      {
        prompt:
          'A caixa aguenta 8 kg e já tem 7350 g. Primeiro, tudo em gramas: 8 kg são quantos gramas?',
        config: { kg: 8, ja: 7350, escala: 7000 },
        solution: {
          registro: [
            {
              certo: 8000,
              erros: [
                { valor: 80, fala: '1 kg são 1000 g. 80 g não chega nem a 1 kg.' },
                { valor: 800, fala: '1 kg são 1000 g. 800 g não chega nem a 1 kg.' },
                { valor: 8, fala: '8 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
              ],
              outro: 'Lembre: 1 kg são 1000 g.',
            },
            {
              certo: 650,
              erros: [
                { valor: 7992, fala: '8 está em quilos e 7350 em gramas.' },
                { valor: 7342, fala: '8 está em quilos e 7350 em gramas.' },
              ],
              outro: 'Some os pesos que você pôs na caixa.',
            },
          ],
          explanation: 'Isso! 8000 − 7350 = 650. A caixa ainda recebe 650 g.',
        },
      },""")
C[31] = ("  // I31 · A linha do tempo (base C23). Caso do Inventor: 8h40 + 100 min → 80 depois das 9h; verificação 14h50 + 100 → 90.", r"""      {
        pergunta: 'O ensaio passa das 9h por mais ou menos de 1 hora?',
        opcoes: ['Mais de 1 hora', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que 80?',
        certo: 0,
        cartoes: [
          ['Dos 100 minutos, 20 ficam antes das 9h: 100 − 20.', ''],
          ['Porque 8h40 + 100 = 9h80.', 'Uma hora tem 60 minutos: não existe 9h80.'],
          ['Porque 100 − 40 = 60.', '40 são os minutos depois das 8h. Antes das 9h faltam 20.'],
        ],
      },
      {
        prompt:
          'O ensaio começa às 8h40 e dura 100 minutos. Em quantos minutos passa das 9h? Ande até as 9h.',
        hints: ['Ande até a linha das 9h.', 'Quanto andou até ela?'],
        config: {
          inicio: 520,
          passo: 20,
          blocos: 5,
          marco: 540,
          nome: 'ensaio',
          lacunas: [
            { caixas: 2, max: 2 },
            { caixas: 2, max: 3 },
          ],
          plano: ['Até as 9h', 'O que passa das 9h'],
        },
        solution: {
          registro: [
            {
              certo: 20,
              erros: [{ valor: 40, fala: '40 é o minuto do começo. Conte de 8h40 até 9h.' }],
              outro: 'Conte os minutos do pedaço amarelo, até a linha das 9h.',
            },
            {
              certo: 80,
              erros: [
                { valor: 100, fala: '100 é o ensaio todo.' },
                { valor: 20, fala: '20 é antes das 9h.' },
              ],
              outro: 'Conte só os pedaços depois da linha das 9h.',
            },
          ],
          explanation: 'Isso! 20 minutos até as 9h. Depois das 9h: 100 − 20 = 80 minutos.',
        },
      },""")
C[32] = ("  // I32 · O menor contorno (base C24). Caso do Inventor: 20 quadradinhos → 18; verificação 24 → 20.", r"""      {
        pergunta: `O retângulo mais comprido, 1${NB}×${NB}20, tem o menor contorno?`,
        opcoes: ['Tem', 'Não tem'],
        certo: 1,
      },
      {
        pergunta: 'Como saber que 18 é o menor?',
        certo: 1,
        cartoes: [
          [
            `Porque 4${NB}×${NB}5 parece um quadrado.`,
            'Parecer ajuda a prever, mas a lista completa prova.',
          ],
          ['A lista tem todos os retângulos de 20, e 18 é o menor contorno dela.', ''],
          ['Testei dois e o 18 ganhou.', 'Dois testes não bastam: confira todos os retângulos.'],
        ],
      },
      {
        prompt:
          'Com 20 quadradinhos, que retângulos dá para fazer? 1 × 20 já está na lista. Mude as linhas e guarde.',
        config: { quadradinhos: 20, linhasMax: 6, prontos: [[1, 20]] },
        solution: {
          registro: [
            {
              certo: 24,
              erros: [
                {
                  valor: 20,
                  fala: '20 são os quadradinhos de dentro. Some os 4 lados: 2 + 10 + 2 + 10.',
                },
                { valor: 12, fala: 'Isso é só a metade. Some os 4 lados: 2 + 10 + 2 + 10.' },
              ],
              outro: 'Some os 4 lados: 2 + 10 + 2 + 10.',
            },
            {
              certo: 18,
              erros: [
                {
                  valor: 20,
                  fala: '20 são os quadradinhos de dentro. Some os 4 lados: 4 + 5 + 4 + 5.',
                },
                { valor: 9, fala: 'Isso é só a metade. Some os 4 lados: 4 + 5 + 4 + 5.' },
              ],
              outro: 'Some os 4 lados: 4 + 5 + 4 + 5.',
            },
          ],
          explanation: 'Isso! 4 × 5 tem o menor contorno: 18. Conferimos todas as escolhas.',
        },
      },""")
for aula in sorted(C, reverse=True):
    com, m1 = C[aula]
    i = L.index(f'  {aula}: par(')
    assert L[i - 1].startswith(f'  // I{aula} ·'), L[i - 1]
    L[i - 1] = com
    assert L[i + 4] == '    ['
    j = L.index('    ],', i + 4)
    L[i + 5:j] = m1.split('\n')
t = '\n'.join(L)
def troca(v, n):
    global t
    assert t.count(v) == 1, v
    t = t.replace(v, n)
troca("pergunta: 'Com 7 lados, a soma é menor que 1260?',", "pergunta: 'Com 7 lados, a soma é menor que 1080?',")
troca("['2 lados a menos: 1260 − 2.', 'Cada lado a menos tira um triângulo: 180°, não 1.'],", "['1 lado a menos: 1080 − 1.', 'Cada lado a menos tira um triângulo: 180°, não 1.'],")
p.write_text(t, encoding='utf-8', newline='\n')
print('ok')
