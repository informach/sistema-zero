"""Uso único (já aplicado em 22/12/2026): troca o momento 2 das aulas 1, 2, 3, 4, 9, 12 e 17 do `nr1-aulas.ts`
pelo caso próprio do Inventor.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/registros/momento2_nr1.py
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[6]
p = RAIZ / 'packages/core/src/activity-games/explorador/nr1-aulas.ts'
L = p.read_text(encoding='utf-8').split('\n')
N = {}
N[1] = r"""    {
      prompt: 'Agora sem registro: forme o maior número com 0, 7 e 8.',
      hints: [
        'Siga o plano: o maior cartão na centena, depois a dezena.',
        'Toque num cartão e depois na casa.',
      ],
      rever: 'No vídeo: a dezena vale mais que a unidade, então o segundo maior vai na dezena.',
      config: {
        mechanic: 'aula_con_casas',
        momento: 2,
        cartas: [7, 0, 8],
        plano: ['Maior na centena', 'Depois a dezena', 'Ler o número'],
        tema: TEMA_A,
        previsao: {
          pergunta: 'Agora o 4 vira 7. O maior número muda?',
          opcoes: ['Fica maior', 'Fica igual', 'Fica menor'],
        },
        porque: {
          pergunta: 'Por que 870, e não 807?',
          itens: [
            'Porque 870 tem mais algarismos.',
            'Porque o zero sempre fica no meio.',
            'Porque a dezena vale mais que a unidade: o 7 rende mais nela.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_casas',
        numero: 870,
        explanation: '870 é o maior. A maior casa ficou com o maior cartão.',
        previsao: 0,
        porque: {
          certo: 2,
          falas: [
            'Os dois têm três algarismos: 8, 7 e 0.',
            'Em 870 o zero ficou na unidade, não no meio.',
            '870 é o maior. A maior casa ficou com o maior cartão.',
          ],
        },
      },
    },"""
N[2] = r"""    {
      prompt: 'Agora são 6 peças. Use a metade, depois um terço do que restou.',
      hints: ['Primeiro a metade. Depois um terço do que restou, não das 6.'],
      rever: 'No vídeo: em cada passo, diga qual é o inteiro.',
      config: {
        mechanic: 'aula_con_fracoes',
        momento: 2,
        pecas: 6,
        tesouras: false,
        lacunas: [2],
        plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
        tema: TEMA_A,
        previsao: {
          pergunta: 'De 18 sobraram 6, um terço da barra. Com 6 peças, sobra um terço de novo?',
          opcoes: ['Sim, um terço', 'Não'],
        },
        porque: {
          pergunta: 'Por que sobram 2?',
          itens: [
            'Metade de 6 é 3; um terço de 3 é 1; 3 − 1 = 2.',
            'Porque 6 ÷ 3 = 2 é o terço que se usa.',
            'Usar metade e depois um terço se anulam.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_fracoes',
        sobram: 2,
        registro: [
          {
            certo: 2,
            erros: [
              { valor: 4, fala: 'O terço é do resto, 3 peças, não das 6.' },
              { valor: 3, fala: 'Essa é a metade. Falta usar um terço do resto.' },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 4, marca: 'resto' },
          { lacuna: 0, valor: 3, marca: 'terco' },
          { lacuna: 0, marca: 'sobra' },
        ],
        explanation: 'Sobram 2! O terço foi do resto, 3 peças, não das 6.',
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            'Sobram 2! O terço foi do resto, 3 peças, não das 6.',
            'O terço usado é do resto, 3 peças: é 1, não 2.',
            'Não se anulam: sobra um terço da barra.',
          ],
        },
      },
    },"""
N[3] = r"""    {
      prompt: 'Agora 600 aumenta 30% e depois perde 25% do novo valor. Use a barra.',
      hints: [
        'Primeiro aumente, depois faça a nova barra e tire um quarto dela.',
        'Os 25% são do novo valor, não de 600.',
      ],
      rever: 'No vídeo: cada passo pega uma porcentagem do que existe naquele momento.',
      config: {
        mechanic: 'aula_con_porcento',
        momento: 2,
        base: 600,
        aumento: 30,
        desconto: 25,
        lacunas: [3],
        plano: ['Aumentar 30%', 'Nova base', 'Tirar 25%'],
        tema: TEMA_A,
        previsao: {
          pergunta: 'Agora 600 aumenta 30% e perde 25%. Volta a 600?',
          opcoes: ['Volta a 600', 'Fica acima', 'Fica abaixo'],
        },
        porque: {
          pergunta: 'Por que 585, e não 630?',
          itens: [
            'Porque 30% − 25% = 5% de aumento.',
            'Os 25% saem de 780, o valor depois do aumento.',
            'Porque 25% de 600 é 150.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_porcento',
        registro: [
          {
            certo: 585,
            erros: [
              { valor: 630, fala: 'Não se subtraem: os 25% são de 780, não de 600.' },
              { valor: 450, fala: 'Os 25% são do novo valor, 780, não de 600.' },
              { valor: 600, fala: 'Aumentar 30% e tirar 25% não se anulam.' },
              { valor: 780, fala: 'Esse é depois do aumento. Falta tirar 25%.' },
            ],
            outro: 'Confira: 30% de 600 a mais, depois tire um quarto do novo valor.',
          },
        ],
        falas: [
          'Agora 600 aumenta 30% e depois perde 25% do novo valor. Use a barra.',
          'Três colunas: 30% a mais. Agora a base mudou: toque em Nova barra.',
          'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
          'Agora digite o resultado: quanto ficou?',
        ],
        explanation: 'Isso! 600 virou 780, e um quarto de 780 é 195: dá 585.',
        previsao: 2,
        porque: {
          certo: 1,
          falas: [
            'Porcentagens de bases diferentes não se subtraem: 25% de 780 é 195.',
            'Isso! 600 virou 780, e um quarto de 780 é 195: dá 585.',
            '25% é do novo valor, 780, não de 600.',
          ],
        },
      },
    },"""
N[4] = r"""    {
      prompt: 'Agora a escala é 1 : 1000. Meça o segmento com a régua.',
      hints: [
        'Meça, conte os cm e passe para metros: 100 cm = 1 m.',
        'Com 1 : 1000, cada cm do mapa vale 1000 cm de verdade.',
      ],
      rever:
        'No vídeo: quando o valor de cada centímetro muda, a distância de verdade muda na mesma proporção.',
      config: {
        mechanic: 'aula_con_escala',
        momento: 2,
        escala: 1000,
        cm: 3,
        cartas: [2, 3, 4],
        lacunas: [4],
        plano: ['Medir no mapa', 'Cada cm vale 1000', 'Passar a metros'],
        tema: TEMA_A,
        previsao: {
          pergunta: 'A escala passou de 1 : 8000 para 1 : 1000. E a distância de verdade?',
          opcoes: ['Fica 8 vezes maior', 'Fica igual', 'Fica 8 vezes menor'],
        },
        porque: {
          pergunta: 'Por que a distância ficou 8 vezes menor?',
          itens: [
            'Porque o segmento ficou menor no mapa.',
            'Cada cm do mapa passou a valer 1000 cm, a oitava parte de 8000.',
            'Porque subtrai: 8000 − 1000.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_escala',
        medida: SEGMENTO,
        registro: [
          {
            certo: 30,
            erros: [
              { valor: 3000, fala: METRO_CM },
              { valor: 300, fala: METRO_10 },
              { valor: 3, fala: METRO_1000 },
            ],
            outro: 'Cada 100 cm é 1 m. Quantos 100 cabem em 3000?',
          },
        ],
        falas: [
          'Agora a escala é 1 : 1000. Meça o segmento com a régua.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 3 cm. Cada cm do mapa vale 1000 cm de verdade. Toque em cada cm.',
          'Agora passe para metros: 100 cm = 1 m. Quantos metros?',
        ],
        explanation: 'Isso! 3 × 1000 cm = 3000 cm, que são 30 m.',
        previsao: 2,
        porque: {
          certo: 1,
          falas: [
            'O segmento continua com 3 cm. Mudou a escala.',
            'Isso! 3 × 1000 cm = 3000 cm, que são 30 m.',
            'Não se subtrai: cada cm vale 1000, então multiplica por 3.',
          ],
        },
      },
    },"""
N[9] = r"""    {
      prompt: 'Agora a posição 57. O bloco já está marcado: pule blocos e escolha o símbolo.',
      hints: ['Pule blocos até o 57. Se não sobrar nada, é o último do bloco.'],
      rever:
        'No vídeo: resto zero quer dizer que o bloco fechou, então a posição cai no último do bloco.',
      config: {
        mechanic: 'aula_con_ciclo',
        momento: 2,
        bloco: ['estrela', 'circulo', 'quadrado'],
        mostra: 9,
        posicao: 57,
        marcado: true,
        plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'Na posição 57, o resto por 3 vai ser zero?',
          opcoes: ['Sim', 'Não'],
        },
        porque: {
          pergunta: 'Por que quadrado?',
          itens: [
            '57 fecha 19 blocos: resto zero é o último do bloco.',
            'Resto zero é o primeiro do bloco.',
            'Porque 57 termina em 7.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_ciclo',
        figura: 'quadrado',
        porques: [
          {
            figura: 'estrela',
            text: 'Sobra zero: a posição 57 fecha o 19º bloco.',
            marca: 'ultimo',
          },
          { figura: 'circulo', text: 'Círculo fica no meio do bloco.', marca: 'meio' },
        ],
        explanation: 'Quadrado! Sobra zero: o 57 fecha o 19º bloco.',
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            'Quadrado! Sobra zero: o 57 fecha o 19º bloco.',
            'Resto zero quer dizer bloco completo: cai no último.',
            'A posição 47 também termina em 7 e cai no círculo.',
          ],
        },
      },
    },"""
N[12] = r"""    {
      prompt: 'Agora 10 por 6, tirando um pedaço de 4 por 2. Tire o pedaço e diga quanto sobra.',
      hints: ['Primeiro a área toda, depois tire o pedaço.'],
      rever:
        'No vídeo: completar o retângulo e tirar o pedaço dá o mesmo que dividir a figura em dois retângulos.',
      config: {
        mechanic: 'aula_con_area',
        momento: 2,
        colunas: 10,
        linhas: 6,
        pedaco: { x: 6, y: 0, w: 4, h: 2 },
        contas: ['sobra'],
        registro: [2],
        contorno: true,
        plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
        tema: TEMA_C,
        previsao: {
          pergunta: '10 por 6 menos 4 por 2: a área fica acima de 50?',
          opcoes: ['Acima', 'Abaixo'],
        },
        porque: {
          pergunta: 'Por que 52?',
          itens: [
            '60 quadradinhos menos os 8 do pedaço.',
            '10 + 6 + 10 + 6 = 32.',
            'Porque 4 × 13 = 52.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_area',
        lacunas: [
          {
            certo: 52,
            erros: [
              { valor: 60, fala: '60 era antes de tirar.' },
              { valor: 32, fala: '32 é o contorno. A área conta os quadradinhos.' },
              { valor: 68, fala: 'Tirar diminui.' },
            ],
            outro: 'Confira: a área toda, 6 linhas de 10, menos o pedaço.',
          },
        ],
        diminui: 'Tirar diminui.',
        explanation: 'Isso! 60 menos 8: sobram 52 quadradinhos.',
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            'Isso! 60 menos 8: sobram 52 quadradinhos.',
            '32 é o contorno. A área conta os quadradinhos.',
            'Conta que bate por acaso não prova. 60 − 8 = 52 explica.',
          ],
        },
      },
    },"""
N[17] = r"""    {
      prompt: 'Um cartão é listrado. Precisa ser círculo? Monte cartões e teste a regra.',
      hints: [
        'Monte cartões listrados de várias formas e veja a tabela.',
        'Procure um cartão listrado que respeite a regra sem ser círculo.',
      ],
      rever: 'No vídeo: para derrubar uma conclusão, basta um contraexemplo.',
      config: {
        mechanic: 'aula_con_pistas',
        momento: 2,
        regra: { forma: 'circulo', pintura: 'listrado' },
        respostaPorRazao: true,
        plano: ['Montar cartões', 'Conferir a regra', 'Por quê?'],
        tema: TEMA_E,
        previsao: {
          pergunta: 'Um cartão listrado precisa ser círculo?',
          opcoes: ['Precisa', 'Não precisa'],
        },
        porque: {
          pergunta: 'Por que não precisa?',
          itens: [
            'A regra diz que todo listrado é círculo.',
            'Fiz três cartões e nenhum quebrou a regra.',
            'Um triângulo listrado respeita a regra e não é círculo.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_pistas',
        falas: ['Um cartão é listrado. Precisa ser círculo? Monte cartões e teste a regra.'],
        dica: 'Teste outras formas listradas.',
        explanation: 'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
        previsao: 1,
        porque: {
          certo: 2,
          falas: [
            'A regra é ao contrário: todo círculo é listrado.',
            'Testes não bastam. Um contraexemplo basta: o triângulo listrado.',
            'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
          ],
        },
      },
    },"""
for aula in sorted(N, reverse=True):
    i = L.index(f'  {aula}: [')
    j = L.index('    },', i)
    assert L[j + 1] == '    {'
    k = L.index('    },', j + 1)
    # o rever do momento 2 é o da fonte dos vídeos (rever_no_core.py): conserva o que está no arquivo
    velho = '\n'.join(L[j + 1:k + 1])
    import re
    rv = re.search(r"\n      rever:(?:\n        )? ?('[^']*'),", velho).group(1)
    novo = re.sub(r"\n      rever:(?:\n        )? ?'[^']*',", f"\n      rever: {rv},", N[aula], count=1)
    L[j + 1:k + 1] = novo.split('\n')
p.write_text('\n'.join(L), encoding='utf-8', newline='\n')
print('ok')
