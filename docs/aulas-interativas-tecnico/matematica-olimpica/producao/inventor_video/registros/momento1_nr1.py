"""Uso único (já aplicado em 22/12/2026): troca o momento 1 das aulas 1, 2, 3, 4, 9, 12 e 17 do nr1-aulas.ts pelo
caso próprio do Inventor (primeira versão; as aulas 12 foram revistas depois pelo momento1_revisao.py) e
ajusta a previsão do momento 2 das aulas 1 a 4. Não rodar de novo.
"""
import sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[6]
p = RAIZ / 'packages/core/src/activity-games/explorador/nr1-aulas.ts'
t = p.read_text(encoding='utf-8')
L = t.split('\n')

NOVO = {}
NOVO[1] = r"""    {
      prompt: 'Forme o maior número com 0, 4 e 8. Siga o plano: comece pela centena.',
      hints: [
        'A casa das centenas vale mais: comece por ela, com o maior cartão.',
        'Toque num cartão e depois na casa.',
      ],
      rever: 'No vídeo: o maior algarismo vai na casa que vale mais.',
      config: {
        mechanic: 'aula_con_casas',
        momento: 1,
        cartas: [4, 0, 8],
        lacunas: [3],
        plano: ['Maior na centena', 'Depois a dezena', 'Ler o número'],
        tema: TEMA_A,
        previsao: {
          pergunta: 'Com 0, 4 e 8, o maior número vai passar de 800?',
          opcoes: ['Passa de 800', 'Não passa'],
        },
        porque: {
          pergunta: 'Por que 840 é o maior?',
          itens: [
            'Porque 8 + 4 + 0 dá o maior total.',
            'Porque a centena vale mais: o maior cartão vai nela.',
            'Porque o zero na frente deixa o número maior.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_casas',
        numero: 840,
        registro: [
          {
            certo: 840,
            erros: [
              {
                valor: 12,
                fala: '8 + 4 + 0 soma os algarismos. Cada um vale pela casa: 800, 40 e 0.',
              },
              { valor: 804, fala: CASAS },
              { valor: 480, fala: CASAS },
              { valor: 408, fala: CASAS },
              { valor: 84, fala: CASAS },
              { valor: 48, fala: CASAS },
            ],
            outro: 'Confira: 800 mais 40 mais 0.',
          },
        ],
        explanation: 'Isso! 800 + 40 + 0 = 840, o maior número com 0, 4 e 8.',
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            'Somar dá 12 em qualquer ordem. O que muda é a casa de cada cartão.',
            'Isso! 800 + 40 + 0 = 840, o maior número com 0, 4 e 8.',
            'Zero na frente nem é centena: 048 é só 48.',
          ],
        },
      },
    },"""
NOVO[2] = r"""    {
      prompt: 'A barra tem 18 peças. Use a metade: corte a barra em 2 partes iguais.',
      hints: ['Corte a barra no meio e use uma metade. Depois o resto vira o novo inteiro.'],
      rever: 'No vídeo: depois do primeiro passo, o que sobrou vira o novo inteiro.',
      config: {
        mechanic: 'aula_con_fracoes',
        momento: 1,
        pecas: 18,
        tesouras: true,
        lacunas: [1, 1, 1],
        plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
        tema: TEMA_A,
        previsao: {
          pergunta: 'De 18, tire metade e depois um terço do resto. Sobram mais ou menos que 9?',
          opcoes: ['Mais que 9', 'Menos que 9'],
        },
        porque: {
          pergunta: 'Por que o terço é de 9, e não de 18?',
          itens: [
            'Porque um terço é sempre 3.',
            'Porque 1/2 + 1/3 = 2/5.',
            'Depois de usar a metade, o inteiro passa a ser o que restou.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_fracoes',
        sobram: 6,
        registro: [
          { certo: 9, outro: 'Conte as peças de uma metade.' },
          {
            certo: 3,
            erros: [{ valor: 6, fala: '6 é o terço de 18. O inteiro agora é o resto: 9.' }],
            outro: 'Conte as peças da parte que você usou agora.',
          },
          {
            certo: 6,
            erros: [
              { valor: 3, fala: 'Esse é o terço que você usou. Conte as que ficaram.' },
              { valor: 9, fala: 'Falta tirar o terço que você usou.' },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'usada' },
          { lacuna: 1, valor: 6, marca: 'resto' },
          { lacuna: 1, marca: 'terco' },
          { lacuna: 2, valor: 3, marca: 'terco' },
          { lacuna: 2, valor: 9, marca: 'terco' },
          { lacuna: 2, marca: 'sobra' },
        ],
        explanation: 'Isso! Metade de 18 é 9. Um terço de 9 é 3. Sobram 6.',
        previsao: 1,
        porque: {
          certo: 2,
          falas: [
            'Um terço de 18 seria 6. Aqui o terço é do resto.',
            'Não se somam denominadores. Cada fração tem o seu inteiro.',
            'Isso! Metade de 18 é 9. Um terço de 9 é 3. Sobram 6.',
          ],
        },
      },
    },"""
NOVO[3] = r"""    {
      prompt: 'A barra toda é 100% = 800. Aumente 20%: toque nas colunas novas.',
      hints: [
        'Cada coluna da barra é 10% de 800.',
        'Depois do aumento, a nova barra é o novo valor: tire um quarto dela.',
      ],
      rever: 'No vídeo: depois do aumento, a base passou a ser o valor novo.',
      config: {
        mechanic: 'aula_con_porcento',
        momento: 1,
        base: 800,
        aumento: 20,
        desconto: 25,
        lacunas: [3, 3, 3, 3],
        plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
        tema: TEMA_A,
        previsao: {
          pergunta: 'Aumenta 20% e depois diminui 25%. Volta a 800?',
          opcoes: ['Volta a 800', 'Fica acima', 'Fica abaixo'],
        },
        porque: {
          pergunta: 'Por que não voltou a 800?',
          itens: [
            'Aumentar e diminuir sempre se anulam.',
            'Os 25% são do novo valor, 960, que é maior que 800.',
            'Porque 20% de 800 é 80.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_porcento',
        registro: [
          {
            certo: 160,
            erros: [{ valor: 80, fala: '80 é 10%, uma coluna só. 20% são duas colunas.' }],
            outro: 'Cada coluna é 10% de 800. Quanto valem duas?',
          },
          { certo: 960, outro: 'Confira: 800 mais os 160 do aumento.' },
          {
            certo: 240,
            erros: [{ valor: 200, fala: 'Os 25% são do novo valor, 960.' }],
            outro: '25% é um quarto: reparta 960 em 4 partes iguais.',
          },
          { certo: 720, outro: 'Confira: 960 menos os 240 que saíram.' },
        ],
        falas: [
          'A barra toda é 100% = 800. Aumente 20%: toque nas colunas novas.',
          'Duas colunas novas: 20%. Quanto é 20% de 800? Use o teclado.',
          'Isso: 20% de 800 é 160. Agora 800 + 160.',
          '800 aumentou para 960. A base mudou: toque em Nova barra.',
          'Agora 100% são 960. Tire 25%, um quarto: toque num quarto da barra.',
          'Você tirou um quarto. Quanto é 25% de 960?',
          'Isso: um quarto de 960 é 240. Agora 960 − 240.',
        ],
        explanation: 'Isso! 800 virou 960, e 25% de 960 é 240: sobram 720.',
        previsao: 2,
        porque: {
          certo: 1,
          falas: [
            'Se anulassem, voltaria a 800. Deu 720.',
            'Isso! 800 virou 960, e 25% de 960 é 240: sobram 720.',
            '20% de 800 são 160: duas colunas de 80.',
          ],
        },
      },
    },"""
NOVO[4] = r"""    {
      prompt: 'Escala 1 : 8000. Leve a régua até o começo do segmento, ou toque nela.',
      hints: [
        'Ponha o 0 da régua no começo do segmento.',
        'Cada cm do mapa vale 8000 cm de verdade. E 100 cm = 1 m.',
      ],
      rever:
        'No vídeo: o segundo número da escala diz quanto vale cada centímetro. Cem centímetros fazem um metro.',
      config: {
        mechanic: 'aula_con_escala',
        momento: 1,
        escala: 8000,
        cm: 3,
        cartas: [2, 3, 4],
        lacunas: [5, 5],
        plano: ['Medir no mapa', 'Cada cm vale 8000', 'Passar a metros'],
        tema: TEMA_A,
        previsao: {
          pergunta: 'Na escala 1 : 8000, 3 cm no mapa representam mais ou menos de 100 m?',
          opcoes: ['Mais de 100 m', 'Menos de 100 m'],
        },
        porque: {
          pergunta: 'Por que 24000 cm são 240 m?',
          itens: [
            '1 m tem 100 cm: 24000 ÷ 100 = 240.',
            'Porque 1 m tem 1000 cm.',
            'É só tirar um zero.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_escala',
        medida: SEGMENTO,
        registro: [
          { certo: 24000, outro: 'Olhe o contador: três cm de 8000 cm cada.' },
          {
            certo: 240,
            erros: [
              { valor: 24000, fala: METRO_CM },
              { valor: 2400, fala: METRO_10 },
              { valor: 24, fala: METRO_1000 },
            ],
            outro: 'Cada 100 cm é 1 m. Quantos 100 cabem em 24000?',
          },
        ],
        falas: [
          'Escala 1 : 8000. Leve a régua até o começo do segmento, ou toque nela.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 3 cm. Cada cm do mapa vale 8000 cm de verdade. Toque em cada cm.',
          'Três cm: complete o registro. 3 × 8000 é igual a quanto?',
          'Isso: 24000 cm. Agora passe para metros: 100 cm = 1 m.',
        ],
        explanation: 'Isso! 3 × 8000 cm = 24000 cm, que são 240 m.',
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            'Isso! 3 × 8000 cm = 24000 cm, que são 240 m.',
            '1 m tem 100 cm. São 1000 m que fazem 1 km.',
            'Tirar um zero divide por 10. Para metros, divida por 100.',
          ],
        },
      },
    },"""
NOVO[9] = r"""    {
      prompt:
        'Estrela, círculo, quadrado... Qual fica na posição 52? Primeiro toque no bloco que se repete.',
      hints: ['Pule de bloco em bloco sem passar do 52. Depois veja quantas posições sobram.'],
      rever: 'No vídeo: ache o bloco que se repete, pule de bloco em bloco e veja quanto sobra.',
      config: {
        mechanic: 'aula_con_ciclo',
        momento: 1,
        bloco: ['estrela', 'circulo', 'quadrado'],
        mostra: 9,
        posicao: 52,
        marcado: false,
        lacunas: [1],
        plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'Em blocos de 3 figuras, a posição 52 fica no começo, no meio ou no fim?',
          opcoes: ['Começo', 'Meio', 'Fim'],
        },
        porque: {
          pergunta: 'Por que estrela?',
          itens: [
            'Porque 52 é par.',
            '52 = 17 blocos de 3 + 1; o 1º do bloco é a estrela.',
            'Testei até 9 e a estrela abre a fila.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_ciclo',
        figura: 'estrela',
        registro: [
          {
            certo: 1,
            erros: [{ valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 54.' }],
            outro: 'De 51 até 52 faltam quantas?',
          },
        ],
        realce: [
          { lacuna: 0, valor: 3, marca: 'outro' },
          { lacuna: 0, marca: 'sobra' },
        ],
        porques: [
          { figura: 'circulo', text: 'Sobra 1: é o 1º do bloco.', marca: 'sobra' },
          {
            figura: 'quadrado',
            text: 'O quadrado fecha o bloco, no 51. Sobra 1: é o 1º.',
            marca: 'sobra',
          },
        ],
        explanation: 'Isso! 52 = 17 blocos de 3 + 1. Sobra 1: o 1º do bloco é a estrela.',
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            'Par ou ímpar não decide: o bloco tem 3 símbolos.',
            'Isso! 52 = 17 blocos de 3 + 1. Sobra 1: o 1º do bloco é a estrela.',
            'Olhar o começo não basta. O resto por 3 decide.',
          ],
        },
      },
    },"""
NOVO[12] = r"""    {
      prompt: 'Quantos quadradinhos tem o retângulo todo, de 5 por 9? Complete o registro.',
      hints: ['Conte uma linha: 9. Quantas linhas de 9 há?'],
      rever:
        'No vídeo: a área é a área toda menos o pedaço que saiu. Área e contorno são perguntas diferentes.',
      config: {
        mechanic: 'aula_con_area',
        momento: 1,
        colunas: 9,
        linhas: 5,
        pedaco: { x: 5, y: 0, w: 4, h: 2 },
        contas: ['total', 'sobra'],
        registro: [2, 2],
        contorno: true,
        plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'Tirar o pedaço do canto diminui a área. E o contorno?',
          opcoes: ['Diminui também', 'Pode ficar igual'],
        },
        porque: {
          pergunta: 'Por que a área diminuiu e o contorno não?',
          itens: [
            'Porque área e contorno são a mesma coisa.',
            'Tirar o canto tira quadradinhos, mas a borda só muda de lugar.',
            'Porque 45 − 8 = 37 vale para os dois.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_area',
        lacunas: [
          {
            certo: 45,
            erros: [{ valor: 14, fala: '5 mais 9 não conta os quadradinhos. São 5 linhas de 9.' }],
            outro: 'Conte: são 5 linhas, cada uma com 9 quadradinhos.',
          },
          {
            certo: 37,
            erros: [
              { valor: 45, fala: '45 era antes de tirar.' },
              { valor: 28, fala: '28 é o contorno. A área conta os quadradinhos.' },
            ],
            outro: 'Confira: 45 menos os 8 quadradinhos do pedaço.',
          },
        ],
        proximos: ['Isso, 45! Agora tire o pedaço: arraste para fora ou toque nele.'],
        diminui: 'Tirar diminui. O pedaço saiu do retângulo.',
        explanation: 'Isso! A área toda é 45. Tirando 8, sobram 37 quadradinhos.',
        previsao: 1,
        porque: {
          certo: 1,
          falas: [
            'Área conta quadradinhos; contorno mede a borda.',
            'Isso! A área toda é 45. Tirando 8, sobram 37 quadradinhos.',
            '37 é a área. O contorno continuou 28.',
          ],
        },
      },
    },"""
NOVO[17] = r"""    {
      prompt: 'Comece pelo plano: toque na placa e leia a regra.',
      hints: [
        'Leia a regra: ela fala de todo quadrado.',
        'O cartão é um quadrado. O que a regra diz dele?',
      ],
      rever:
        'No vídeo: uma regra com todo vale para cada um daquele tipo e não diz nada dos outros.',
      config: {
        mechanic: 'aula_con_pistas',
        momento: 1,
        regra: { forma: 'quadrado', pintura: 'liso' },
        cartao: 'quadrado',
        plano: ['Ler a regra', 'Olhar o cartão', 'Concluir'],
        tema: TEMA_E,
        previsao: {
          pergunta: 'A regra diz que todo quadrado é liso. Ela diz algo dos círculos?',
          opcoes: ['Diz', 'Não diz'],
        },
        porque: {
          pergunta: 'Por que ele tem que ser liso?',
          itens: [
            'A regra vale para todo quadrado, e este é quadrado.',
            'A maioria dos cartões é lisa.',
            'Porque eu vi que era liso.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_pistas',
        falas: [
          'Comece pelo plano: toque na placa e leia a regra.',
          'A regra: todo quadrado é liso. Agora toque no cartão.',
          'O cartão é um quadrado. Como ele é por dentro?',
          'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
        ],
        conclusao: {
          certa: 'liso',
          erros: [
            { valor: 'listrado', fala: 'Listrado não pode: a regra vale para todo quadrado.' },
            {
              valor: 'nao',
              fala: 'Dá para saber, sim. A regra garante: todo quadrado é liso.',
            },
          ],
        },
        desenho: {
          certa: 'liso',
          erros: [
            {
              valor: 'listrado',
              fala: 'Listrado não pode: o cartão é quadrado, e todo quadrado é liso.',
            },
          ],
        },
        explanation: 'Isso! A regra vale para todo quadrado: esse cartão é liso.',
        previsao: 1,
        porque: {
          certo: 0,
          falas: [
            'Isso! A regra vale para todo quadrado: esse cartão é liso.',
            'Maioria não garante. A regra sobre todo quadrado garante.',
            'O cartão estava virado: quem garante é a regra.',
          ],
        },
      },
    },"""

for aula in [17, 12, 9, 4, 3, 2, 1]:
    i = L.index(f'  {aula}: [')
    assert L[i + 1] == '    {'
    j = L.index('    },', i)
    L[i + 1:j + 1] = NOVO[aula].split('\n')
t = '\n'.join(L)

def troca(velho, novo):
    global t
    assert t.count(velho) == 1, velho
    t = t.replace(velho, novo)

# Momento 2: as previsões e porquês que citavam o caso do momento 1.
troca("""          pergunta: 'Agora o 3 vira 5. O maior número muda?',
          opcoes: ['Fica maior', 'Fica igual', 'Fica menor'],""",
"""          pergunta: 'Agora o 8 vira 5. O maior número muda?',
          opcoes: ['Fica maior', 'Fica igual', 'Fica menor'],""")
# certo da previsão do m2 da aula 1: 540 < 840 -> Fica menor (2)
i1 = t.index("explanation: '540 é o maior. A maior casa ficou com o maior cartão.',\n        previsao: 0,")
t = t[:i1] + t[i1:].replace("previsao: 0,", "previsao: 2,", 1)
troca("""          pergunta: 'Agora são 24 peças, o dobro. Sobra o dobro de antes?',
          opcoes: ['Sim, o dobro', 'Não'],""",
"""          pergunta: 'De 18 sobraram 6, um terço da barra. Com 24, sobra um terço de novo?',
          opcoes: ['Sim, um terço', 'Não'],""")
troca("""          pergunta: 'Com 400, o dobro de 200, o resultado é o dobro de 180?',""",
"""          pergunta: 'Com 400, a metade de 800, o resultado é a metade de 720?',""")
troca("""          pergunta: 'A escala passou para 1 : 4000. E a distância de verdade?',""",
"""          pergunta: 'A escala passou de 1 : 8000 para 1 : 4000. E a distância de verdade?',""")
troca("""          pergunta: 'Por que a distância dobrou?',
          itens: [
            'Porque o segmento ficou maior no mapa.',
            'Cada cm do mapa passou a valer 4000 cm, o dobro de 2000.',
            'Porque soma: 2000 + 2000.',
          ],""",
"""          pergunta: 'Por que a distância caiu pela metade?',
          itens: [
            'Porque o segmento ficou menor no mapa.',
            'Cada cm do mapa passou a valer 4000 cm, a metade de 8000.',
            'Porque subtrai: 8000 − 4000.',
          ],""")
i4 = t.index("explanation: 'Isso! 3 × 4000 cm = 12000 cm, que são 120 m.',\n        previsao: 0,")
t = t[:i4] + t[i4:].replace("previsao: 0,", "previsao: 2,", 1)
troca("""            'Não se soma: cada cm vale 4000, então multiplica por 3.',""",
"""            'Não se subtrai: cada cm vale 4000, então multiplica por 3.',""")
p.write_text(t, encoding='utf-8', newline='\n')
print('ok')
