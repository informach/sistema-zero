import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos das aulas do Inventor que reaproveitam um brinquedo do Construtor
 * (`aula_con_*`), com o passo do Inventor (previsão e "Por quê?"): I01–I04, I09, I11, I12, I17 e I20.
 * Falas, números, previsões e razões dos protótipos do canvas de 18/12/2026
 * (`gen-aulas-inv/i01.py` … `i20.py`, sobre `gen-aulas-con/cNN.py`). O `prompt` é a primeira fala
 * do Zappy depois da previsão; `hints`, as dicas; `rever`, a frase do vídeo; a `explanation`, a
 * fala da festa, que é também a fala do cartão certo do "Por quê?".
 *
 * Três aulas ligam uma opção nova da mecânica do Construtor (desligada lá): I12 o `contorno` da
 * área, I17 a `respostaPorRazao` das pistas e I20 a medida que `muda` da mediana. I11 usa o
 * pentágono e o hexágono do brinquedo dos polígonos.
 *
 * Caso próprio do Inventor (revisão de 22/12/2026): nas aulas 1, 2, 3, 4, 9, 12 e 17 os dois momentos
 * repetiam o caso do Construtor com os mesmos números. Agora têm números (ou regra) do Inventor. Momento 1: I01 0, 4 e 8 → 840; I02 18 peças → 9, 3 e 6; I03 800, +20% e −25% → 720; I04 3 cm em
 * 1 : 8000 → 240 m; I09 a posição 52 → estrela; I12 8 por 7 menos 3 por 3 → 47; I17 “todo quadrado é
 * liso”. Momento 2: I01 0, 7 e 8 → 870; I02 6 peças → 2; I03 600, +30% e −25% → 585; I04 3 cm em
 * 1 : 1000 → 30 m; I09 a posição 57 → quadrado; I12 10 por 6 menos 4 por 2 → 52; I17 “todo círculo é
 * listrado”. A previsão do momento 2 compara com o caso novo do momento 1. O
 * Arquiteto e o Realizador, que partem destes momentos, continuam com o caso de antes
 * (`antes-do-inventor.ts`).
 */
/** Os temas dos módulos: A (aulas 1–4), C (9–12) e E (17–20). */
const TEMA_A = '#7036a7'
const TEMA_C = '#0b7a54'
const TEMA_E = '#a51957'

const PONTA = 'Essa é uma ponta. A mediana fica no meio.'
const MEDIANA_OUTRO = 'A mediana é uma das medidas: a do meio, com a fila em ordem.'
const METRO_10 = '1 m tem 100 cm, não 10.'
const METRO_1000 = '1 m tem 100 cm, não 1000.'
const METRO_CM = 'Isso está em centímetros. A pergunta pede metros.'
const CASAS = 'Leia na ordem das casas: centena, dezena, unidade.'
const SEGMENTO = {
  certo: 3,
  erros: [
    { valor: 2, fala: 'O segmento passa do 2. Olhe na régua onde ele termina.' },
    { valor: 4, fala: 'O segmento termina antes do 4. Olhe na régua.' },
  ],
}

export const NR1_AULAS: AulasFaiscaDoGrupo = {
  // I01 · As casas do número (base C01)
  1: [
    {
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
    },
    {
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
          pergunta: 'Com 0, 7 e 8 no lugar de 0, 4 e 8, o maior número muda?',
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
    },
  ],
  // I02 · A barra que se reparte (base C04)
  2: [
    {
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
    },
    {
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
    },
  ],
  // I03 · Por cento de quê? (base C13)
  3: [
    {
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
    },
    {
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
    },
  ],
  // I04 · A escala do mapa (base C14)
  4: [
    {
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
    },
    {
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
    },
  ],
  // I09 · A posição no ciclo (base C03)
  9: [
    {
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
    },
    {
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
    },
  ],
  // I11 · Os ângulos do polígono (base C25, com o pentágono e o hexágono)
  11: [
    {
      prompt: 'Quanto somam os ângulos do pentágono? Do canto amarelo, trace as diagonais.',
      hints: ['Do canto amarelo, toque nos cantos que não são vizinhos.'],
      rever:
        'No vídeo: a soma dos três ângulos de um triângulo é sempre cento e oitenta graus, meia volta. Medir parece, mas não prova.',
      config: {
        mechanic: 'aula_con_diagonais',
        momento: 1,
        lados: 5,
        lacunas: [
          { caixas: 1, max: 2 },
          { caixas: 3, max: 4 },
        ],
        plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'Quantos triângulos saem de um canto do pentágono?',
          opcoes: ['5, um por lado', 'Menos de 5'],
        },
        porque: {
          pergunta: 'Por que 540°?',
          itens: [
            'Porque são 5 lados: 5 × 180.',
            'Porque medi os ângulos no desenho.',
            'De um canto saem 3 triângulos, e cada um soma 180°.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_diagonais',
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 2, fala: '2 são as diagonais. Conte os triângulos pintados.' },
              { valor: 5, fala: '5 são os lados. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 540,
            erros: [
              { valor: 900, fala: '5 × 180 conta um triângulo por lado; de um canto saem 3.' },
            ],
            outro: 'Confira a conta: 3 × 100 + 3 × 80.',
          },
        ],
        explanation: 'Isso! 3 triângulos de 180°: 3 × 180 = 540°.',
        previsao: 1,
        porque: {
          certo: 2,
          falas: [
            '5 × 180 = 900. De um canto só saem 3 triângulos.',
            'Medir parece, mas não prova. Os triângulos provam.',
            'Isso! 3 triângulos de 180°: 3 × 180 = 540°.',
          ],
        },
      },
    },
    {
      prompt: 'Agora o hexágono, 6 lados. Trace as diagonais do canto amarelo e ache a soma.',
      hints: ['Trace todas as diagonais do canto amarelo. Cada triângulo tem 180°.'],
      rever: 'No vídeo: conte os triângulos e multiplique por cento e oitenta.',
      config: {
        mechanic: 'aula_con_diagonais',
        momento: 2,
        lados: 6,
        lacunas: [{ caixas: 3, max: 4 }],
        plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
        tema: TEMA_C,
        previsao: {
          pergunta: 'Um lado a mais (6 lados). A soma cresce quanto?',
          opcoes: ['Mais 180°', 'Mais 360°', 'Não muda'],
        },
        porque: {
          pergunta: 'Por que 720°?',
          itens: [
            'Porque cada lado vale 120°.',
            '6 lados dão 4 triângulos de um canto: 4 × 180 = 720.',
            'Porque é o dobro do triângulo: 2 × 360.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_diagonais',
        registro: [
          {
            certo: 720,
            erros: [
              { valor: 1080, fala: '6 × 180 conta um por lado. De um canto saem 4 triângulos.' },
              { valor: 540, fala: '540 é do pentágono.' },
              { valor: 360, fala: '3 são as diagonais. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados. Cada um tem 180°.',
          },
        ],
        explanation: 'Isso! 4 triângulos de 180°: 720°.',
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            'Lado não tem ângulo. Os ângulos estão nos cantos.',
            'Isso! 4 triângulos de 180°: 720°.',
            'Não é dobrar. Conte os triângulos: são 4.',
          ],
        },
      },
    },
  ],
  // I12 · Área e contorno (base C08, com o contorno)
  12: [
    {
      prompt: 'Quantos quadradinhos tem o retângulo todo, de 7 por 8? Complete o registro.',
      hints: ['Conte uma linha: 8. Quantas linhas de 8 há?'],
      rever:
        'No vídeo: a área é a área toda menos o pedaço que saiu. Área e contorno são perguntas diferentes.',
      config: {
        mechanic: 'aula_con_area',
        momento: 1,
        colunas: 8,
        linhas: 7,
        pedaco: { x: 5, y: 0, w: 3, h: 3 },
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
            'Porque 56 − 9 = 47 vale para os dois.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_area',
        lacunas: [
          {
            certo: 56,
            erros: [{ valor: 15, fala: '7 mais 8 não conta os quadradinhos. São 7 linhas de 8.' }],
            outro: 'Conte: são 7 linhas, cada uma com 8 quadradinhos.',
          },
          {
            certo: 47,
            erros: [
              { valor: 56, fala: '56 era antes de tirar.' },
              { valor: 30, fala: '30 é o contorno. A área conta os quadradinhos.' },
            ],
            outro: 'Confira: 56 menos os 9 quadradinhos do pedaço.',
          },
        ],
        proximos: ['Isso, 56! Agora tire o pedaço: arraste para fora ou toque nele.'],
        diminui: 'Tirar diminui. O pedaço saiu do retângulo.',
        explanation: 'Isso! A área toda é 56. Tirando 9, sobram 47 quadradinhos.',
        previsao: 1,
        porque: {
          certo: 1,
          falas: [
            'Área conta quadradinhos; contorno mede a borda.',
            'Isso! A área toda é 56. Tirando 9, sobram 47 quadradinhos.',
            '47 é a área. O contorno continuou 30.',
          ],
        },
      },
    },
    {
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
    },
  ],
  // I17 · Pistas e contraexemplo (base C12; no momento 2, a resposta pelos cartões de razão)
  17: [
    {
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
    },
    {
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
          pergunta: 'Todo círculo é listrado. Isso obriga todo cartão listrado a ser círculo?',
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
        explanation: 'Não precisa! Um triângulo listrado respeita a regra e não é círculo.',
        previsao: 1,
        porque: {
          certo: 2,
          falas: [
            'A regra é ao contrário: todo círculo é listrado.',
            'Testes não bastam. Um contraexemplo basta: o triângulo listrado.',
            'Não precisa! Um triângulo listrado respeita a regra e não é círculo.',
          ],
        },
      },
    },
  ],
  // I20 · A medida do meio (base C11, com uma medida que muda)
  20: [
    {
      prompt: 'As medidas são 13, 6 e 8. Ponha as barras em ordem: a menor à esquerda.',
      hints: [
        'A menor vai à esquerda e a maior à direita.',
        'Toque numa barra e depois no lugar dela.',
      ],
      rever: 'No vídeo: primeiro ponha tudo em ordem; a mediana é o valor do meio.',
      config: {
        mechanic: 'aula_con_mediana',
        momento: 1,
        medidas: [13, 6, 8],
        lacunas: ['ordem', 'mediana'],
        plano: ['Pôr em ordem', 'Achar a do meio'],
        tema: TEMA_E,
        previsao: {
          pergunta: 'Os valores são 13, 6 e 8. A mediana vai ser um desses números?',
          opcoes: ['Sim, um deles', 'Outro número'],
        },
        porque: {
          pergunta: 'Por que 8?',
          itens: [
            'Em ordem, 6, 8, 13: o 8 fica no meio.',
            'Porque (6 + 8 + 13) ÷ 3 = 9, quase 8.',
            'Porque 8 está no meio da lista escrita.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_mediana',
        registro: [
          { certo: 8, outro: 'Olhe as barras em ordem: qual fica entre o 6 e o 13?' },
          {
            certo: 8,
            erros: [
              { valor: 9, fala: '9 é a média, a conta dividida. A mediana é a do meio, em ordem.' },
              { valor: 6, fala: PONTA },
              { valor: 13, fala: PONTA },
            ],
            outro: MEDIANA_OUTRO,
          },
        ],
        falas: [
          'As medidas são 13, 6 e 8. Ponha as barras em ordem: a menor à esquerda.',
          'Em ordem! Complete o registro: 6, quanto, 13?',
          'Isso: 6, 8, 13. E qual é a mediana?',
        ],
        maior: 'Essa é maior que a do lado. Ela vai mais para a direita.',
        menor: 'Essa é menor que a do lado. Ela vai mais para a esquerda.',
        explanation: 'Isso! Em ordem, 6, 8, 13. A mediana é 8, a do meio.',
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            'Isso! Em ordem, 6, 8, 13. A mediana é 8, a do meio.',
            '9 é a média. A mediana é o valor do meio.',
            'Na lista 13, 6, 8, o do meio era o 6. Primeiro ponha em ordem.',
          ],
        },
      },
    },
    {
      prompt: 'A fila 6, 8, 13 já está em ordem. Toque em “O 13 virou 31” e veja a barra mudar.',
      hints: ['Olhe a barra do meio. Para a média, some as três e reparta em 3.'],
      rever:
        'No vídeo: a média é a soma repartida igualmente. Aumentar uma ponta mexe na média, mas não muda quem está no meio.',
      config: {
        mechanic: 'aula_con_mediana',
        momento: 2,
        medidas: [6, 8, 13],
        muda: { barra: 2, para: 31 },
        lacunas: ['mediana', 'media'],
        plano: ['Mudar uma medida', 'A mediana', 'A média'],
        tema: TEMA_E,
        previsao: {
          pergunta: 'Nos valores 6, 8 e 13, se o 13 virar 31, o que muda mais?',
          opcoes: ['A mediana', 'A média'],
        },
        porque: {
          pergunta: 'Por que a mediana não mudou?',
          itens: [
            'Porque 31 parece 13.',
            'Mediana e média são iguais.',
            'Ela é o valor do meio: aumentar a ponta não muda quem está no meio.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_con_mediana',
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 31, fala: '31 é a ponta. A mediana fica no meio.' },
              { valor: 15, fala: '15 é a média, a conta dividida. A mediana é a barra do meio.' },
              { valor: 13, fala: 'O 13 virou 31. Olhe a barra do meio.' },
            ],
            outro: MEDIANA_OUTRO,
          },
          {
            certo: 15,
            erros: [
              { valor: 45, fala: '45 é a soma. Reparta em 3.' },
              { valor: 9, fala: '9 era a média de antes. Agora é 31, não 13.' },
              { valor: 8, fala: '8 é a mediana. A média é a soma repartida em 3.' },
            ],
            outro: 'Confira: 6 + 8 + 31, e depois divida por 3.',
          },
        ],
        falas: [
          'A fila 6, 8, 13 já está em ordem. Toque em “O 13 virou 31” e veja a barra mudar.',
          'O 13 virou 31! A fila continua em ordem. Qual é a mediana agora?',
          'A mediana ficou 8. E a média? Some 6 + 8 + 31 e reparta em 3.',
        ],
        explanation: 'A mediana ficou 8. A média foi de 9 para 15.',
        previsao: 1,
        porque: {
          certo: 2,
          falas: [
            '31 é muito maior: a média foi de 9 para 15.',
            'Antes eram 8 e 9; agora 8 e 15.',
            'A mediana ficou 8. A média foi de 9 para 15.',
          ],
        },
      },
    },
  ],
}
