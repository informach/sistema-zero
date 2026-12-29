"""Uso único (já aplicado em 22/12/2026): dá ao momento 2 das 12 aulas do `nr2-aulas.ts` um caso próprio do
Inventor (o terceiro elemento do par, `CasoProprio`), com a previsão e o porquê refeitos.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/registros/momento2_nr2.py
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[6]
p = RAIZ / 'packages/core/src/activity-games/explorador/nr2-aulas.ts'
L = p.read_text(encoding='utf-8').split('\n')
NB = '${NB}'
C = {}
C[14] = r"""      {
        pergunta: '3 símbolos, 5 molduras, 1 proibido. Passa de 12?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      {
        pergunta: 'Por que 14?',
        certo: 2,
        cartoes: [
          ['Porque 3 × 5 − 3.', 'Só um par é proibido: tira 1.'],
          ['Porque 8 peças dão 14 pares.', '8 é o total de peças. Pares são símbolo com moldura: 3 × 5.'],
          ['3 × 5 = 15 pares, e só um é proibido.', ''],
        ],
      },
      {
        prompt: 'Agora 3 símbolos e 5 molduras. Um par é proibido. Faça a tabela.',
        config: {
          simbolos: ['estrela', 'lua', 'coracao'],
          molduras: ['circulo', 'quadrado', 'triangulo', 'losango', 'hexagono'],
          proibido: [0, 3],
        },
        solution: {
          lacunas: [
            {
              certo: 14,
              erros: [
                { valor: 15, fala: '15 é a tabela toda. Um par é proibido.' },
                { valor: 8, fala: '3 mais 5 conta as peças, não os pares.' },
              ],
              outro: 'Conte os pares de cada linha e some.',
            },
          ],
          explanation: 'Isso! 15 pares na tabela, menos o proibido: 14.',
        },
      },"""
C[15] = r"""      {
        pergunta: 'Com 5 caixas e a meta de 4 numa, bastam 12 peças?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      {
        pergunta: 'Por que 16, e não 15?',
        certo: 0,
        cartoes: [
          ['Com 15 dá para ter 3 em cada caixa; a 16ª força uma caixa com 4.', ''],
          ['Porque 16 é par.', 'Par não importa. Importa o pior caso: 3 em cada uma.'],
          ['Porque 4 × 4 = 16.', 'Conta que bate por acaso. O pior caso é 5 × 3, mais 1.'],
        ],
      },
      {
        prompt: 'Agora 5 caixas e a meta é 4 numa. Pior caso: ponha sem deixar 4 numa. Toque na caixa para pôr.',
        config: { caixas: 5, limite: 3, pecas: 16 },
        solution: {
          registro: [
            {
              certo: 16,
              erros: [
                { valor: 15, fala: 'Com 15 todas ficam com 3.' },
                { valor: 20, fala: '20 é 4 em todas. Basta uma caixa com 4.' },
                { valor: 4, fala: '4 é numa caixa só, se tiver sorte. Garantir é no pior caso.' },
              ],
              outro: 'Conte as peças postas: o pior caso e mais uma.',
            },
          ],
          falas: [
            'Agora 5 caixas e a meta é 4 numa. Pior caso: ponha sem deixar 4 numa. Toque na caixa para pôr.',
            'Todas com 3: é o pior caso. E a próxima peça?',
            'Com mais uma, uma caixa ficou com 4! Quantas peças garantem 4?',
          ],
          explanation: 'Isso! Com 15, todas podem ficar com 3. Com 16, alguma fica com 4.',
        },
      },"""
C[19] = r"""      {
        pergunta: 'Estrela + estrela = 22 e estrela + lua = 15. A lua vale menos que a estrela?',
        opcoes: ['Menos', 'Mais'],
        certo: 0,
      },
      {
        pergunta: 'Como saber que estrela 11 e lua 4 estão certos?',
        certo: 0,
        cartoes: [
          ['Os valores conferem em todas as pistas, até na terceira.', ''],
          ['11 + 4 = 15 numa pista basta.', 'Uma pista só não basta: confira todas.'],
          ['A estrela é maior no desenho.', 'Tamanho do desenho não é valor.'],
        ],
      },
      {
        hints: ['Na pista 1 só há estrelas: duas iguais que dão 22.'],
        config: { pistas: [22, 15] },
        solution: {
          registro: [
            { certo: 11 },
            { certo: 4 },
            {
              certo: 19,
              erros: [{ valor: 15, fala: 'São três símbolos: duas luas e uma estrela.' }],
              outro: 'Use os mesmos valores das outras pistas.',
            },
          ],
          explanation: 'Estrela 11 e lua 4 em todas as pistas. A pista 3 dá 19.',
        },
      },"""
C[22] = r"""      {
        pergunta: 'Agora 21, 16 e 9 nos dois. O total passa de 37?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      {
        pergunta: 'Por que 28?',
        certo: 0,
        cartoes: [
          ['21 + 16 conta os 9 do meio duas vezes: 37 − 9 = 28.', ''],
          ['21 + 16 − 9 − 9.', 'Tirou o meio duas vezes: ele conta uma vez.'],
          ['16 + 9 + 9.', 'Faltou quem usa só A: 21 − 9 = 12.'],
        ],
      },
      {
        prompt: 'Agora: 21 usam A, 16 usam B e 9 usam os dois. Quantos usam pelo menos um?',
        hints: ['Ponha o 9 no meio. Depois pense em só A e só B.'],
        config: { a: 21, b: 16, ab: 9 },
        solution: {
          registro: [
            {
              certo: 28,
              erros: [
                { valor: 37, fala: 'Os 9 do meio foram contados duas vezes.' },
                { valor: 19, fala: 'Tirou o meio duas vezes.' },
              ],
              outro: 'Conte cada região uma vez: só A, o meio e só B.',
            },
          ],
          explanation: 'Isso! 12 + 9 + 7 = 28. O meio conta uma vez só.',
        },
      },"""
C[23] = r"""      {
        pergunta: '7003 − 2468 vai precisar de troca?',
        opcoes: ['Vai', 'Não vai'],
        certo: 0,
      },
      {
        pergunta: 'Como saber que 4535 está certo?',
        certo: 1,
        cartoes: [
          ['Parece perto de 4500.', 'Parecer não confere. A soma inversa confere.'],
          ['4535 + 2468 reconstrói 7003.', ''],
          ['Nos milhares, 7 − 2 = 5.', 'Depois da troca, nos milhares ficou 6 − 2 = 4.'],
        ],
      },
      {
        prompt: 'Agora 7003 − 2468, sem ajuda por coluna. Troque no quadro e escreva o resultado.',
        hints: ['Nas unidades, 3 − 8 não dá. Dezenas e centenas estão vazias: comece pelo milhar.'],
        config: { a: 7003, b: 2468 },
        solution: {
          registro: [
            {
              certo: 4535,
              erros: [
                { valor: 5465, fala: 'Em cada ordem você tirou o menor do maior. Quando falta, troque.' },
                { valor: 4545, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
                { valor: 4635, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              ],
              outro: 'Confira ordem por ordem, das unidades para a esquerda. Quando falta, troque.',
            },
            {
              certo: 7003,
              erros: [{ valor: 2067, fala: 'Para conferir, some: 4535 mais 2468.' }],
              outro:
                'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
            },
          ],
          explanation: 'Isso! 7003 − 2468 = 4535, e 4535 + 2468 volta a 7003.',
        },
      },"""
C[24] = r"""      { pergunta: '27 × 13 passa de 300?', opcoes: ['Passa', 'Não passa'], certo: 0 },
      {
        pergunta: 'Por que 351?',
        certo: 0,
        cartoes: [
          ['200 + 70 + 60 + 21: as 4 partes do retângulo.', ''],
          ['20 × 10 + 7 × 3 = 221.', 'Faltaram 20 × 3 e 7 × 10.'],
          ['27 × 10 + 3.', 'O 3 multiplica o 27 todo: 27 × 3 = 81.'],
        ],
      },
      {
        prompt: 'Agora 27 por 13, sem nenhuma área pronta. Corte os lados.',
        config: {
          largura: 27,
          altura: 13,
          cortesLargura: [
            [14, 13],
            [20, 7],
            [17, 10],
          ],
          cortesAltura: [
            [10, 3],
            [7, 6],
            [12, 1],
          ],
        },
        solution: {
          registro: [
            { certo: 200 },
            { certo: 70 },
            { certo: 60 },
            { certo: 21 },
            {
              certo: 351,
              erros: [
                { valor: 221, fala: 'Faltaram dois retângulos: 20 × 3 e 7 × 10.' },
                { valor: 151, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 281, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 291, fala: 'Faltou um retângulo. Some as quatro áreas.' },
                { valor: 330, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              ],
              outro: 'Some as quatro áreas, uma por uma.',
            },
          ],
          explanation: 'Isso! 200 + 70 + 60 + 21 = 351. Então 27 × 13 = 351.',
        },
      },"""
C[25] = r"""      { pergunta: '860 ÷ 7: o resto pode ser 7?', opcoes: ['Pode', 'Não pode'], certo: 1 },
      {
        pergunta: 'Por que o resto é 6?',
        certo: 1,
        cartoes: [
          ['O resto é o último algarismo.', 'O último é 0, e o resto é 6.'],
          ['860 = 7 × 122 + 6, e 6 é menor que 7.', ''],
          ['Porque 8 + 6 + 0 = 14.', 'Somar os algarismos não dá o resto por 7. Os grupos dão.'],
        ],
      },
      {
        prompt: 'Agora 860 dividido por 7. Tire os grupos e digite só o resto.',
        hints: ['Tire 100 grupos de 7, depois grupos de 10, depois de 1. O que sobra?'],
        config: { dividendo: 860, divisor: 7 },
        solution: {
          registro: [
            {
              certo: 6,
              erros: [{ valor: 122, fala: '122 são os grupos. A pergunta é o resto.' }],
              outro: 'Confira: o resto é o que fica no estoque no fim.',
            },
          ],
          explanation: 'Isso! 860 = 7 × 122 + 6. O resto é 6.',
        },
      },"""
C[26] = r"""      {
        pergunta: 'Com 12 lados, a soma fica menor, igual ou maior que 1080?',
        opcoes: ['Menor', 'Igual', 'Maior'],
        certo: 2,
      },
      {
        pergunta: 'Por que 1800?',
        certo: 2,
        cartoes: [
          ['Cada ângulo vale 180°.', '180° é a soma de um triângulo, não um ângulo do polígono.'],
          ['4 lados a mais: 1080 + 4.', 'Cada lado a mais põe um triângulo: 180°, não 1.'],
          ['12 lados dão 10 triângulos: 10 × 180 = 1800.', ''],
        ],
      },
      {
        prompt:
          'Agora um polígono de 12 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos.',
        config: { lados: 12 },
        solution: {
          registro: [
            {
              certo: 1800,
              erros: [
                {
                  valor: 2160,
                  fala: '12 × 180 conta um por lado. De um canto saem 10 triângulos.',
                },
                { valor: 1440, fala: '1440 é para 10 lados.' },
                { valor: 1620, fala: '9 são as diagonais. Conte os triângulos pintados.' },
              ],
              outro: 'Conte os triângulos pintados. Cada um tem 180°.',
            },
          ],
          explanation: 'Isso! 10 triângulos de 180°: 1800°.',
        },
      },"""
C[29] = r"""      {
        pergunta: '38 em caixas de 6: vai sobrar peça depois das caixas cheias?',
        opcoes: ['Sobra', 'Fica certinho'],
        certo: 0,
      },
      {
        pergunta: 'Por que 7, e não 6?',
        certo: 0,
        cartoes: [
          ['6 caixas guardam 36; as 2 peças que sobram pedem a 7ª.', ''],
          ['Porque sobram 2 caixas.', '2 são as peças que sobram, não as caixas.'],
          ['Porque 38 termina em 8.', 'O 8 do 38 não conta caixas: veja as peças fora.'],
        ],
      },
      {
        prompt: 'Agora são 38 peças e cabem 6 em cada caixa. Guarde todas.',
        config: { pecas: 38, cabe: 6, caixas: 9 },
        solution: {
          registro: [
            {
              certo: 7,
              erros: [
                { valor: 6, fala: 'Sobraram 2 peças fora. Elas também precisam de caixa.' },
                { valor: 2, fala: '2 são as peças que sobram, não as caixas.' },
                { valor: 9, fala: 'A 8ª e a 9ª ficariam vazias.' },
                { valor: 38, fala: '38 são as peças, não as caixas.' },
              ],
              outro: 'Conte as caixas cheias. E as peças que sobram?',
            },
          ],
          explanation: 'Isso! 6 caixas guardam 36. As 2 que sobram precisam da caixa 7.',
        },
      },"""
C[30] = r"""      {
        pergunta: 'Agora aguenta 9 kg e já tem 8375 g. Cabe mais de 1 kg?',
        opcoes: ['Mais de 1 kg', 'Menos de 1 kg'],
        certo: 1,
      },
      {
        pergunta: 'Por que 625?',
        certo: 1,
        cartoes: [
          ['Porque 8375 − 9 = 8366.', 'Unidades diferentes: passe 9 kg para gramas.'],
          ['9 kg = 9000 g; 9000 − 8375 = 625.', ''],
          ['Porque 9000 − 8375 = 725.', 'Confira: 8375 + 725 passa de 9000.'],
        ],
      },
      {
        prompt: 'Agora aguenta 9 kg e já tem 8375 g. Quantos gramas ainda cabem?',
        config: { kg: 9, ja: 8375, escala: 8000 },
        solution: {
          registro: [
            {
              certo: 9000,
              erros: [
                { valor: 90, fala: '1 kg são 1000 g. 90 g não chega nem a 1 kg.' },
                { valor: 900, fala: '1 kg são 1000 g. 900 g não chega nem a 1 kg.' },
                { valor: 9, fala: '9 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
              ],
              outro: 'Lembre: 1 kg são 1000 g.',
            },
            {
              certo: 625,
              erros: [
                { valor: 8991, fala: '9 está em quilos e 8375 em gramas.' },
                { valor: 8366, fala: '9 está em quilos e 8375 em gramas.' },
              ],
              outro: 'Some os pesos que você pôs na caixa.',
            },
          ],
          explanation: 'Isso! 9 kg são 9000 g. Cabem mais 625 g.',
        },
      },"""
C[31] = r"""      {
        pergunta: 'O filme passa das 15h por mais de 1 hora?',
        opcoes: ['Mais', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que 105?',
        certo: 1,
        cartoes: [
          ['Porque 120 − 45 = 75.', '45 são os minutos do relógio às 14h45. Antes das 15h faltam 15.'],
          ['15 minutos ficam antes das 15h: 120 − 15.', ''],
          ['Porque o filme dura 120.', '120 é o filme todo; a pergunta é o que passa das 15h.'],
        ],
      },
      {
        prompt: 'O filme começa às 14h45 e dura 120 minutos. Em quantos minutos passa das 15h?',
        config: {
          inicio: 885,
          passo: 15,
          blocos: 8,
          marco: 900,
          lacunas: [{ caixas: 3, max: 3 }],
        },
        solution: {
          registro: [
            {
              certo: 105,
              erros: [
                { valor: 120, fala: '120 é o filme todo.' },
                { valor: 15, fala: '15 é antes das 15h.' },
              ],
              outro: 'Conte só os pedaços depois da linha das 15h.',
            },
          ],
          explanation: 'Isso! 15 minutos até as 15h. Depois: 120 − 15 = 105 minutos.',
        },
      },"""
C[32] = r"""      {
        pergunta: 'Com 20, o menor contorno vai ser o mais parecido com um quadrado?',
        opcoes: ['Sim', 'Não'],
        certo: 0,
      },
      {
        pergunta: `Por que 4${NB}×${NB}5?`,
        certo: 0,
        cartoes: [
          [
            `Na lista completa (1${NB}×${NB}20, 2${NB}×${NB}10, 4${NB}×${NB}5), 18 é o menor.`,
            '',
          ],
          ['O mais comprido sempre ganha.', 'O mais comprido tem o maior contorno: 42.'],
          ['Porque 4 + 5 = 9.', 'O contorno soma os 4 lados: 4 + 5 + 4 + 5 = 18.'],
        ],
      },
      {
        prompt:
          'Agora são 20 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo.',
        config: { quadradinhos: 20, linhasMax: 8, prontos: [] },
        solution: {
          registro: [
            {
              certo: 42,
              erros: [
                {
                  valor: 20,
                  fala: '20 são os quadradinhos de dentro. Some os 4 lados: 1 + 20 + 1 + 20.',
                },
                { valor: 21, fala: 'Isso é só a metade. Some os 4 lados: 1 + 20 + 1 + 20.' },
              ],
              outro: 'Some os 4 lados: 1 + 20 + 1 + 20.',
            },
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
          explanation: 'Isso! 4 × 5 tem o menor contorno: 18. Nenhum é melhor.',
        },
      },"""
for aula in sorted(C, reverse=True):
    i = L.index(f'  {aula}: par(')
    j = L.index('    ],', i + 4)      # fim do momento 1
    assert L[j + 1] == '    ['
    k = L.index('    ],', j + 1)      # fim do momento 2
    L[j + 2:k] = C[aula].split('\n')
t = '\n'.join(L)
for a, b in [
    ("  m2: readonly [Prever, Razoes],\n", "  m2: readonly [Prever, Razoes, CasoProprio],\n"),
    ("/** Os dois momentos: o 1, com o caso próprio do Inventor; o 2, com os números do Construtor. */",
     "/** Os dois momentos, cada um com o caso próprio do Inventor no lugar dos números do Construtor. */"),
]:
    assert t.count(a) == 1, a
    t = t.replace(a, b)
p.write_text(t, encoding='utf-8', newline='\n')
print('ok')
