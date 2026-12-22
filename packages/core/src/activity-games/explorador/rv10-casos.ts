import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 10 da revisão de 22/12/2026 (aulas 55 a 61). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os 14 momentos do protótipo (`rr4-aulas.ts`) repetiam, com os mesmos números, o Construtor (aulas
 * 20, 21 e 25), o Inventor (aulas 20, 21, 27 e 28) e os protótipos do Arquiteto e do Visionário. Aqui
 * cada momento ganha um caso que nenhuma outra faixa nem outra aula do Realizador usa (a config sem o
 * que é só da faixa), com tudo o que depende dos números recalculado pela mecânica (`k3.ts`, `k4.ts`,
 * `k5.ts`, `n1.ts`, `n3.ts`): a fala do começo, as dicas, a config, a solução, a previsão e a
 * situação nova. As situações foram reescritas para casos de adulto que os vídeos não usam
 * (`realizador_video/m10.py`), e a da aula 61, momento 2, que perguntava pelo MDC (outra aula), voltou
 * a desfazer um procedimento. `semAntecipar` ligado nas duas mecânicas que o têm (produtos e divisão).
 * As dicas e os retornos de resposta errada apontam o que conferir, sem dizer a resposta; a festa e as
 * falas da situação (que só aparecem depois do acerto) podem dizer.
 */
export const CASOS_RV10: CasosDoRealizador = {
  // 55 · Multiplicação pela decomposição (`aula_con_produtos`). Antes: 26 × 15 = 390 e 34 × 12 = 408
  // (Construtor 20 e os protótipos do Arquiteto e do Visionário). Agora: 46 × 18 = (40 + 6)(10 + 8)
  // = 400 + 60 + 320 + 48 = 828, com 400 e 48 prontas; 57 × 16 = 500 + 70 + 300 + 42 = 912. A
  // previsão confere a estimativa (passa de 800; não passa de 1000). Situações: o piso de um galpão,
  // 23 × 14 = 322 m², e 18 parcelas de R$ 35 = R$ 630.
  55: [
    {
      prompt: 'O retângulo mede 46 por 18. Corte cada lado em dezenas e unidades.',
      config: {
        largura: 46,
        altura: 18,
        semAntecipar: true,
        cortesLargura: [
          [23, 23],
          [40, 6],
          [36, 10],
        ],
        cortesAltura: [
          [9, 9],
          [17, 1],
          [10, 8],
        ],
      },
      solution: {
        registro: [
          { certo: 400 },
          { certo: 60 },
          { certo: 320 },
          { certo: 48 },
          {
            certo: 828,
            erros: [
              { valor: 448, fala: 'Faltaram dois retângulos.' },
              { valor: 428, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 768, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 508, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 780, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
        explanation: 'Isso! 400 + 60 + 320 + 48 = 828. Então 46 × 18 = (40 + 6)(10 + 8) = 828.',
      },
      prever: { pergunta: '46 × 18 passa de 800?', opcoes: ['Passa', 'Não passa'], certo: 0 },
      situacao: {
        contexto:
          'Um galpão mede 23 m por 14 m. Quantos metros quadrados de piso é preciso comprar para cobrir o chão?',
        metodos: [
          {
            t: 'Só dezena com dezena e unidade com unidade',
            fala: '20 × 10 + 3 × 4 = 212 esquece 2 partes: 3 × 10 e 20 × 4. São 4 áreas.',
          },
          {
            t: 'Cortar em 4 partes e somar as áreas',
            fala: 'É a mesma matemática da aula: as 4 partes do galpão somam 322 m².',
          },
          {
            t: 'Comprar pela metragem do galpão vizinho',
            fala: 'Faz sentido na obra, mas não responde: a pergunta é a área deste galpão, 23 por 14.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que são 322 m²?',
        razoes: [
          { t: 'Cada parte do chão entra uma vez: 200 + 30 + 80 + 12 cobre tudo.', porque: '' },
          {
            t: 'Porque 322 fica perto de 20 × 15 = 300.',
            porque:
              'Perto não prova: 312 também fica. A estimativa só confere a ordem de grandeza.',
          },
          {
            t: 'Porque 20 × 10 já é quase tudo.',
            porque: '20 × 10 = 200 deixa de fora 122 m²: as outras 3 partes também são chão.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora 57 por 16, sem nenhuma área pronta. Corte os lados.',
      config: {
        largura: 57,
        altura: 16,
        semAntecipar: true,
        cortesLargura: [
          [28, 29],
          [47, 10],
          [50, 7],
        ],
        cortesAltura: [
          [10, 6],
          [12, 4],
          [8, 8],
        ],
      },
      solution: {
        registro: [
          { certo: 500 },
          { certo: 70 },
          { certo: 300 },
          { certo: 42 },
          {
            certo: 912,
            erros: [
              { valor: 542, fala: 'Faltaram dois retângulos: 7 × 10 e 50 × 6.' },
              { valor: 412, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 842, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 612, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 870, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
        explanation: 'Isso! 500 + 70 + 300 + 42 = 912. Então 57 × 16 = 912.',
      },
      prever: { pergunta: '57 × 16 passa de 1000?', opcoes: ['Passa', 'Não passa'], certo: 1 },
      situacao: {
        contexto: 'Um curso é pago em 18 parcelas de R$ 35. Qual é o total pago?',
        metodos: [
          {
            t: 'Arredondar para R$ 40 e ver no que dá',
            fala: 'Faz sentido para estimar, mas não responde: 40 × 18 = 720 passa do total.',
          },
          {
            t: '35 × 1 + 35 × 8 = 315',
            fala: 'O 1 do 18 vale 10: a linha é 35 × 10 = 350, não 35.',
          },
          {
            t: 'Decompor 18 em 10 + 8: 35 × 10 + 35 × 8',
            fala: 'É a mesma matemática da aula: 10 parcelas mais 8 parcelas dão R$ 630.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'Por que dá para confiar em R$ 630?',
        razoes: [
          {
            t: 'Porque 630 termina em 0, como 350.',
            porque: 'Terminar em 0 não prova: 620 também termina, e 620 não é 35 × 18.',
          },
          { t: '18 parcelas são 10 + 8: 350 + 280 conta cada parcela uma vez.', porque: '' },
          {
            t: 'Porque 630 fica perto de 35 × 20 = 700.',
            porque:
              'Perto não basta: 650 também fica. A estimativa só confere a ordem de grandeza.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 56 · Dividir em etapas e interpretar o resto (`aula_con_divisao`). Antes: 1125 ÷ 7 = 160, resto 5;
  // 950 ÷ 6, resto 2 (Construtor 21). Agora: 1390 ÷ 8 = 173, resto 6 (1 + 7 + 3 tiradas: 800, 560 e
  // 24); 2475 ÷ 6, resto 3 (6 × 412 = 2472; o último algarismo, 5, não é o resto). `semAntecipar`.
  // Situações: 75 sacos de cimento em viagens de 9 (9 viagens, o resto pede mais uma) e 250 m de fio
  // em instalações de 14 m (sobram 12 m, menos que 14).
  56: [
    {
      prompt: 'Qual é o resto de 1390 dividido por 8? Tire grupos de 8 do estoque.',
      config: { dividendo: 1390, divisor: 8, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 173,
            erros: [
              { valor: 1384, fala: '1384 é o que os grupos usaram. Aqui vai quantos grupos.' },
              {
                valor: 11,
                fala: 'Cada toque vale 100, 10 ou 1 grupo, pelo tamanho. Confira as tiradas de cada tamanho.',
              },
              { valor: 8, fala: '8 é o tamanho do grupo. Aqui vai quantos grupos.' },
            ],
            outro: 'Confira: some os grupos de cada etapa.',
          },
          {
            certo: 6,
            erros: [
              {
                valor: 0,
                fala: '0 é o último algarismo de 1390, não o que sobra. Olhe o estoque no fim.',
              },
            ],
            outro: 'Confira: o resto é o que fica no estoque no fim.',
          },
        ],
        explanation: 'Isso! 1390 = 8 × 173 + 6. Sobram 6: o resto é 6, menor que 8.',
      },
      prever: {
        pergunta: '1390 ÷ 8: o número de grupos passa de 200?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma obra precisa de 75 sacos de cimento, e a caminhonete leva 9 por viagem. Quantas viagens são necessárias?',
        metodos: [
          {
            t: 'Só o quociente: 8 viagens',
            fala: '9 × 8 = 72: sobram 3 sacos na loja. O resto também precisa de viagem.',
          },
          {
            t: 'Perguntar quanto custa cada viagem',
            fala: 'Faz sentido na obra, mas não responde: a pergunta é quantas viagens os 75 sacos pedem.',
          },
          {
            t: 'Grupos de 9, e decidir o que fazer com o resto',
            fala: 'É a mesma matemática da aula: 75 = 9 × 8 + 3. Os 3 sacos de fora pedem mais uma: 9 viagens.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'O que garante que são 9 viagens?',
        razoes: [
          {
            t: 'Sempre se arredonda a divisão para cima.',
            porque:
              'Nem sempre: com R$ 75 e fretes de R$ 9, só dá para pagar 8. O contexto decide.',
          },
          {
            t: '75 = 9 × 8 + 3: as 8 viagens vão cheias, e os 3 que sobram pedem mais uma.',
            porque: '',
          },
          {
            t: 'O resto 3 é menor que a metade de 9.',
            porque:
              'Com resto 8, também seria mais uma viagem. Não é o tamanho do resto: é sobrar algum.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 2475 dividido por 6. Tire os grupos e digite só o resto.',
      hints: ['Tire 100 grupos de 6, depois grupos de 10, depois de 1. O que sobra no estoque?'],
      config: { dividendo: 2475, divisor: 6, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 412, fala: '412 são os grupos. A pergunta é o resto.' },
              {
                valor: 5,
                fala: '5 é o último algarismo de 2475, não o que sobra. Tire os grupos.',
              },
              { valor: 2472, fala: '2472 é o que os grupos usaram. A pergunta é o que sobra.' },
            ],
            outro: 'Confira: o resto é o que fica no estoque no fim.',
          },
        ],
        explanation: 'Isso! 2475 = 6 × 412 + 3. O resto é 3, menor que 6.',
      },
      prever: {
        pergunta: '2475 ÷ 6: o resto vai ser o último algarismo, o 5?',
        opcoes: ['Vai ser 5', 'Não vai'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um rolo tem 250 m de fio, e cada instalação usa 14 m. Quantos metros sobram depois das instalações completas?',
        metodos: [
          {
            t: 'Tirar instalações de 14 m e ver o que sobra',
            fala: 'É a mesma matemática da aula: tirando as instalações completas, sobram 12 m de fio.',
          },
          {
            t: 'Ler o resto na vírgula: 17,8 → 8 m',
            fala: '250 ÷ 14 = 17,8…: o 8 depois da vírgula é pedaço de instalação, não metros.',
          },
          {
            t: 'Comprar outro rolo por garantia',
            fala: 'Faz sentido na obra, mas não responde: a pergunta é quantos metros sobram.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para confiar nos 12 m?',
        razoes: [
          {
            t: 'O resto é o último algarismo de 250.',
            porque:
              'O último algarismo de 250 é 0, e sobram 12. O resto vem da divisão, não do número.',
          },
          {
            t: 'Num rolo grande, o resto pode passar de 14.',
            porque:
              'Se sobrassem 14 ou mais, caberia mais uma instalação. O resto é sempre menor que 14.',
          },
          { t: '14 × 17 + 12 = 250 reconstrói o rolo, e 12 é menor que 14.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // 57 · Polígonos e os triângulos de um vértice (`aula_con_diagonais`). Antes: 9 lados (7 triângulos,
  // 1260°) e 7 lados (900°), o Construtor 25 e o protótipo do Arquiteto 31. Agora: 11 lados com o
  // registro inteiro (8 diagonais, 9 triângulos, 1620°); 14 lados só com a soma (12 triângulos,
  // 2160°: três lados a mais, 540° a mais). Os lados 5 a 16 já aparecem em alguma faixa: o caso é
  // próprio pela combinação de lados e lacunas, que nenhuma faixa usa. Situações: o tampo de 6 lados
  // (720°) e a planta de um terreno cujos cantos somam 1440° (10 lados).
  57: [
    {
      prompt:
        'Qual é a soma dos ângulos de um polígono de 11 lados? Do canto amarelo, trace as diagonais.',
      solution: {
        registro: [
          {
            certo: 9,
            erros: [
              { valor: 8, fala: '8 são as diagonais. Conte os triângulos pintados.' },
              { valor: 11, fala: '11 são os lados. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 1620,
            erros: [
              {
                valor: 1980,
                fala: '1980 usa os 11 lados. São os triângulos que valem 180°: 9 × 180.',
              },
              { valor: 1440, fala: '1440 usa as 8 diagonais. São os triângulos que valem 180°.' },
            ],
            outro: 'Confira a conta: 9 × 100 + 9 × 80.',
          },
        ],
        explanation: 'Isso! 9 triângulos de 180°: 9 × 180 = 1620°.',
      },
      config: { lados: 11 },
      prever: {
        pergunta: 'De um canto do polígono de 11 lados saem quantos triângulos?',
        opcoes: ['11', '10', '9'],
        certo: 2,
      },
      situacao: {
        contexto:
          'Um marceneiro confere o molde de um tampo de mesa de 6 lados. Quanto devem somar os 6 cantos internos?',
        metodos: [
          {
            t: 'Um triângulo por lado: 6 × 180°',
            fala: '6 × 180 = 1080 conta um triângulo por lado. De um canto, saem 2 triângulos a menos.',
          },
          {
            t: '6 − 2 = 4 triângulos, 180° cada',
            fala: 'É a mesma matemática da aula: 6 lados dão 4 triângulos, e a soma tem que dar 720°.',
          },
          {
            t: 'Medir cada canto com o transferidor e somar',
            fala: 'Faz sentido na oficina, mas não responde: o transferidor tem erro, e a conta diz quanto a soma tem que dar.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que a soma tem que dar 720°?',
        razoes: [
          {
            t: 'Cada canto de um tampo de 6 lados mede 120°.',
            porque:
              'Só se os 6 cantos forem iguais. A soma 720° vale para qualquer tampo convexo de 6 lados.',
          },
          { t: 'De um canto, as diagonais cortam o tampo em 4 triângulos de 180°.', porque: '' },
          {
            t: 'Cada lado a mais soma 90° ao polígono.',
            porque: 'Do quadrado (360°) ao pentágono (540°), um lado a mais somou 180°, não 90°.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt:
        'Agora um polígono de 14 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos.',
      config: { lados: 14 },
      solution: {
        registro: [
          {
            certo: 2160,
            erros: [
              { valor: 2520, fala: '2520 usa os 14 lados. São os triângulos que valem 180° cada.' },
              { valor: 1980, fala: '1980 usa as 11 diagonais. Conte os triângulos pintados.' },
              { valor: 1620, fala: '1620 era para 11 lados. Conte os triângulos deste.' },
            ],
            outro: 'Conte os triângulos pintados. Cada um tem 180°.',
          },
        ],
        explanation: 'Isso! 12 triângulos de 180°: 2160°, que são 1620° + 3 × 180°.',
      },
      prever: {
        pergunta: 'De 11 para 14 lados, a soma dos ângulos cresce quanto?',
        opcoes: ['540°', '270°', 'Não dá para saber'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Na planta de um terreno, os cantos internos do contorno somam 1440°. Quantos lados tem esse contorno?',
        metodos: [
          {
            t: '1440 ÷ 180 = 8 lados',
            fala: '1440 ÷ 180 = 8 conta os triângulos. O contorno tem 2 lados a mais que triângulos.',
          },
          {
            t: 'Contar os lados na foto do satélite',
            fala: 'Faz sentido na prefeitura, mas não responde: a pergunta é o que a soma 1440° garante.',
          },
          {
            t: '1440 ÷ 180 = 8 triângulos; lados: 8 + 2',
            fala: 'É a mesma matemática da aula: 8 triângulos saem de um polígono de 10 lados.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'O que garante que são 10 lados?',
        razoes: [
          { t: 'Com n lados saem n − 2 triângulos: 10 − 2 = 8, e 8 × 180 = 1440.', porque: '' },
          {
            t: 'Cada lado soma 180° ao polígono.',
            porque:
              'Então 10 lados dariam 1800°. São os triângulos que valem 180°, e há 2 a menos que lados.',
          },
          {
            t: 'Terrenos costumam ter 10 lados.',
            porque: 'A maioria tem 4 lados, que somam 360°. É a soma 1440° que garante 10.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 58 · Média e mediana (`aula_con_mediana`). Antes: 13, 6 e 8 (mediana 8) e a fila 6, 8, 13 com o
  // 13 virando 31 (Inventor 20). Agora: 12, 3 e 7 (em ordem 3, 7, 12; mediana 7, e não o 3 do meio
  // da lista como veio); a fila 5, 9, 13 (média e mediana 9) com o 13 virando 40: a mediana fica 9, a
  // média dobra, 18. Situações: 5 contas de água (mediana R$ 61) e 5 aluguéis com uma casa grande
  // (mediana R$ 1050, média R$ 1750).
  58: [
    {
      prompt: 'As medidas são 12, 3 e 7. Ponha as barras em ordem: a menor à esquerda.',
      config: { medidas: [12, 3, 7] },
      solution: {
        registro: [
          { certo: 7, outro: 'Olhe as barras em ordem: qual fica entre o 3 e o 12?' },
          {
            certo: 7,
            erros: [
              { valor: 3, fala: 'Essa é uma ponta. A mediana fica no meio, com a fila em ordem.' },
              { valor: 12, fala: 'Essa é uma ponta. A mediana fica no meio.' },
              {
                valor: 22,
                fala: '22 é a soma das três. A mediana não é conta: é a do meio, em ordem.',
              },
            ],
            outro: 'A mediana é uma das medidas: a do meio, com a fila em ordem.',
          },
        ],
        falas: [
          'As medidas são 12, 3 e 7. Ponha as barras em ordem: a menor à esquerda.',
          'Em ordem! Complete o registro: 3, quanto, 12?',
          'A fila em ordem está completa. E qual é a mediana?',
        ],
        explanation:
          'Isso! Em ordem, 3, 7, 12. A mediana é 7, a do meio, e não o 3 da lista como veio.',
      },
      prever: {
        pergunta: 'A mediana de 12, 3 e 7 é o 3, o do meio da lista como está?',
        opcoes: ['É o 3', 'Não é'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Os 5 últimos boletos de água da casa: R$ 64, R$ 52, R$ 118, R$ 57 e R$ 61. Qual é o valor mediano?',
        metodos: [
          {
            t: 'O do meio da lista, como veio: R$ 118',
            fala: 'R$ 118 está no meio só na ordem em que as contas chegaram. Antes, ponha em ordem.',
          },
          {
            t: 'Usar o valor da conta deste mês',
            fala: 'Faz sentido na planilha, mas não responde: a pergunta é a mediana destas 5 contas.',
          },
          {
            t: 'Pôr em ordem e pegar o do meio',
            fala: 'É a mesma matemática da aula: em ordem, o do meio é R$ 61.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'O que garante que a mediana é R$ 61?',
        razoes: [
          { t: 'Em ordem, há 2 contas abaixo de 61 e 2 acima: 61 é a central.', porque: '' },
          {
            t: 'R$ 61 é a média das 5 contas.',
            porque: 'A média é 352 ÷ 5 = 70,40: a conta de 118 puxa a média para cima.',
          },
          {
            t: '61 é o valor que mais se repete.',
            porque: 'Nenhum valor se repete aqui; isso seria a moda. A mediana vem da ordem.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'A fila 5, 9, 13 já está em ordem. Toque em “O 13 virou 40” e veja a barra mudar.',
      config: { medidas: [5, 9, 13], muda: { barra: 2, para: 40 } },
      solution: {
        registro: [
          {
            certo: 9,
            erros: [
              { valor: 40, fala: '40 é a ponta. A mediana fica no meio.' },
              {
                valor: 18,
                fala: 'A mediana não é uma conta: é a barra do meio, com a fila em ordem.',
              },
              { valor: 13, fala: 'O 13 virou 40. Olhe a barra do meio.' },
            ],
            outro: 'A mediana é uma das medidas: a do meio, com a fila em ordem.',
          },
          {
            certo: 18,
            erros: [
              { valor: 54, fala: '54 é a soma. Reparta em 3.' },
              { valor: 9, fala: 'Essa era a média de antes. Agora a ponta é 40, não 13.' },
            ],
            outro: 'Confira: 5 + 9 + 40, e depois divida por 3.',
          },
        ],
        falas: [
          'A fila 5, 9, 13 já está em ordem. Toque em “O 13 virou 40” e veja a barra mudar.',
          'O 13 virou 40! A fila continua em ordem. Qual é a mediana agora?',
          'A mediana ficou 9. E a média? Some 5 + 9 + 40 e reparta em 3.',
        ],
        explanation:
          'A mediana ficou 9. A média foi de 9 para 18: dobrou por causa de um valor só.',
      },
      prever: {
        pergunta: 'Se o 13 virar 40, o que muda mais: a mediana ou a média?',
        opcoes: ['A mediana', 'A média'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa rua, 5 aluguéis custam R$ 900, 980, 1050, 1120 e 4700 (uma casa grande). Que medida mostra o aluguel típico?',
        metodos: [
          {
            t: 'A mediana: R$ 1050',
            fala: 'É a mesma matemática da aula: em ordem, o do meio é R$ 1050. O aluguel alto quase não mexe nela.',
          },
          {
            t: 'A média: R$ 1750',
            fala: '8750 ÷ 5 = 1750: a casa grande puxa a média. Nenhum dos outros 4 aluguéis chega a isso.',
          },
          {
            t: 'Perguntar o aluguel a um vizinho',
            fala: 'Faz sentido na vida, mas não responde: um só aluguel não resume os 5.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que a mediana serve melhor aqui?',
        razoes: [
          {
            t: 'A mediana é sempre maior que a média.',
            porque: 'Aqui é menor: 1050 contra 1750. Sem a casa grande, as duas ficam perto.',
          },
          {
            t: 'A média dá número quebrado.',
            porque: 'A média deu 1750, redondo. O problema é o valor extremo, não a conta.',
          },
          { t: 'Um valor extremo puxa a média, mas o do meio continua no meio: 1050.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // 59 · Soma e diferença (`aula_inv_barras`). Antes: soma 11 e diferença 1 (10, 5 e 6) e soma 14 e
  // diferença 4 (9), os do Inventor 21. Agora: soma 31 e diferença 17 (14, 7 e o maior 24: o menor
  // fica abaixo de 10, longe da metade da soma); soma 38 e diferença 14 (o maior 26 = 19 + 7, e não
  // 19 + 14 = 33). Situações: R$ 1900 de aluguel com R$ 300 a mais no quarto maior (R$ 1100) e 96
  // sacos vendidos em dois turnos, 18 a mais de manhã (57).
  59: [
    {
      prompt:
        'Juntos são 35; o maior tem o pedaço 19 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
      hints: ['Sem o pedaço da diferença, as duas barras ficam iguais. Comece por aí.'],
      config: { soma: 35, diferenca: 19 },
      solution: {
        maior: 27,
        registro: [
          {
            certo: 16,
            erros: [{ valor: 54, fala: 'Tire o pedaço: 35 menos 19, não mais.' }],
            outro: 'Tire a diferença da soma: 35 menos o pedaço.',
          },
          { certo: 8, outro: 'Reparta em 2 barras iguais.' },
          {
            certo: 27,
            erros: [
              { valor: 8, fala: '8 é o menor. O maior tem o pedaço 19 a mais.' },
              { valor: 11, fala: 'O pedaço volta para o maior: some, não tire.' },
              { valor: 19, fala: '19 é só o pedaço. Some o menor e o pedaço.' },
              { valor: 35, fala: '35 é a soma dos dois.' },
            ],
            outro: 'Some o menor e o pedaço.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 54, marca: 'pedaco' },
          { lacuna: 0, marca: 'chave' },
          { lacuna: 1, marca: 'iguais' },
          { lacuna: 2, valor: 8, marca: 'pedaco' },
          { lacuna: 2, valor: 11, marca: 'pedaco' },
          { lacuna: 2, valor: 19, marca: 'iguais' },
        ],
        explanation: 'Isso! O maior é 27: 27 + 8 = 35 e 27 − 8 = 19.',
      },
      prever: {
        pergunta: 'Soma 35 e diferença 19. O menor passa de 10?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Duas colegas dividem R$ 1900 de aluguel; o quarto maior paga R$ 300 a mais. Quanto paga quem fica no quarto maior?',
        metodos: [
          {
            t: 'Dividir R$ 1900 por 2: R$ 950 cada',
            fala: '950 e 950 têm diferença 0, não 300. Falta usar a segunda condição.',
          },
          {
            t: 'Tirar 300, dividir por 2 e devolver os 300',
            fala: 'É a mesma matemática da aula: tira a diferença, reparte e devolve: R$ 1100 no quarto maior.',
          },
          {
            t: 'Pagar pelo tamanho do quarto em m²',
            fala: 'Faz sentido numa conversa, mas não responde: o combinado já diz R$ 300 a mais.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Como saber que R$ 1100 está certo?',
        razoes: [
          {
            t: 'Porque o quarto maior paga sempre a metade mais um pouco.',
            porque:
              'Isso não dá o valor: R$ 1000 também é, e 1000 e 900 têm diferença 100, não 300.',
          },
          {
            t: 'Porque 1100 é um número redondo.',
            porque: 'Ser redondo não prova: 1200 e 700 também somam 1900, mas a diferença é 500.',
          },
          { t: 'Voltando ao combinado: 1100 + 800 = 1900 e 1100 − 800 = 300.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora somam 38 e a diferença é 14. Tire o pedaço e descubra o maior.',
      hints: ['Sem o pedaço, reparta o que sobra; depois o pedaço volta ao maior.'],
      config: { soma: 38, diferenca: 14 },
      solution: {
        maior: 26,
        registro: [
          {
            certo: 26,
            erros: [
              {
                valor: 19,
                fala: 'Metade da soma não confere a diferença: o maior tem 14 a mais que o menor.',
              },
              { valor: 24, fala: '24 são as duas barras iguais juntas.' },
              { valor: 12, fala: '12 é o menor.' },
              { valor: 14, fala: '14 é a diferença, o pedaço.' },
              {
                valor: 33,
                fala: 'Metade da soma mais o pedaço inteiro passa da conta: o pedaço também foi repartido.',
              },
              { valor: 52, fala: 'Somou o pedaço à soma. Tire o pedaço antes de repartir.' },
            ],
            outro: 'Reparta as barras iguais e junte o pedaço ao maior.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 19, marca: 'pedaco' },
          { lacuna: 0, valor: 24, marca: 'iguais' },
          { lacuna: 0, valor: 12, marca: 'pedaco' },
          { lacuna: 0, valor: 14, marca: 'pedaco' },
          { lacuna: 0, valor: 33, marca: 'pedaco' },
          { lacuna: 0, valor: 52, marca: 'pedaco' },
          { lacuna: 0, marca: 'iguais' },
        ],
        explanation: 'O maior é 26: 26 + 12 = 38 e 26 − 12 = 14.',
      },
      prever: {
        pergunta: 'Soma 38 e diferença 14. O maior é 19 + 14 = 33?',
        opcoes: ['É 33', 'Não é'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Em dois turnos, uma loja vendeu 96 sacos de cimento; de manhã vendeu 18 a mais que à tarde. Quantos de manhã?',
        metodos: [
          {
            t: 'Tirar 18, dividir por 2 e somar 18',
            fala: 'É a mesma matemática da aula: sem os 18 a mais, os dois turnos ficam iguais. De manhã, 57 sacos.',
          },
          {
            t: 'Dividir 96 por 2: 48 sacos',
            fala: '48 e 48 têm diferença 0, não 18. Metade da soma só serve sem diferença.',
          },
          {
            t: 'Olhar o relatório do caixa',
            fala: 'Faz sentido na loja, mas não responde: a pergunta pede quantos sacos saíram de manhã.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante os 57 sacos?',
        razoes: [
          {
            t: 'Porque 57 é mais que a metade de 96.',
            porque: 'Mais que a metade não basta: 55 também é, e 55 e 41 têm diferença 14, não 18.',
          },
          { t: 'Conferindo: 57 + 39 = 96 e 57 − 39 = 18. Soma e diferença batem.', porque: '' },
          {
            t: 'Porque 96 é par, então a conta sempre fecha.',
            porque: 'Ser par não basta: soma 96 e diferença 17 dariam 56,5 e 39,5.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 60 · O quadrado mágico (`aula_inv_magico`). Antes: de 1 a 9 → 45 e 15; de 2 a 10 → 18 (Inventor
  // 27). Agora: de 21 a 29 (2 7 6 / 9 5 1 / 4 3 8 com 20 a mais; dados 27, 29, o centro 25 e 28, 5
  // peças) → 225 e 75; de 34 a 42 (4 9 2 / 3 5 7 / 8 1 6 com 33 a mais; dados 37, o centro 38, 34 e
  // 39) → 114: cada número cresceu 13, e a linha, 3 × 13 = 39. Situações: 9 pacotes de 5 a 13 kg entre
  // 3 entregadores (27 kg) e 9 plantões de 4 a 12 h entre 3 enfermeiras (24 h; 21 h na semana anterior).
  60: [
    {
      prompt: 'Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 21 a 29.',
      config: {
        primeiro: 21,
        grade: [null, 27, null, 29, 25, null, null, null, 28],
        pecas: [21, 22, 23, 24, 26],
        lacunas: [3, 2],
      },
      solution: {
        grade: [22, 27, 26, 29, 25, 21, 24, 23, 28],
        registro: [
          {
            certo: 225,
            erros: [
              { valor: 196, fala: 'Faltou o 29.' },
              { valor: 29, fala: '29 é o último número. Some todos, de 21 a 29.' },
            ],
            outro: 'Some de novo: 21 + 29, 22 + 28… dá para juntar de 50 em 50.',
          },
          {
            certo: 75,
            erros: [
              { valor: 29, fala: '29 é o maior número, não a soma da linha.' },
              { valor: 225, fala: '225 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 25, fala: '25 é o número do centro. A linha soma três números.' },
              { valor: 72, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
              { valor: 78, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
            ],
            outro: 'Reparta 225 em 3 partes iguais.',
          },
        ],
        explanation:
          'Isso! De 21 a 29 a soma é 225, e cada linha, coluna e diagonal soma 225 ÷ 3 = 75.',
      },
      prever: {
        pergunta: 'Os números vão de 21 a 29. A soma de cada linha passa de 70?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          '3 entregadores dividem 9 pacotes de 5 a 13 kg, um de cada peso, e cada um leva o mesmo peso. Quantos kg cada um?',
        metodos: [
          {
            t: 'Somar de 5 a 13 e dividir por 3',
            fala: 'É a mesma matemática da aula: os 9 pacotes somam 81 kg, e 81 ÷ 3 = 27 kg.',
          },
          {
            t: 'Dividir 9 por 3: 3 pacotes para cada',
            fala: '9 ÷ 3 reparte a quantidade de pacotes, não o peso. O peso todo é 5 + 6 + … + 13.',
          },
          {
            t: 'Dar os mais pesados a quem tem carro',
            fala: 'Faz sentido na rua, mas não responde: a pergunta é o peso igual de cada um.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que somar tudo e dividir por 3 dá o peso certo?',
        razoes: [
          {
            t: 'Porque cada um leva 3 pacotes de 9 kg.',
            porque: 'Não há 3 pacotes de 9 kg: são 5, 6, …, 13 kg, um de cada.',
          },
          { t: 'Os 3 levam juntos os 81 kg, em partes iguais: 3 × 27 = 81.', porque: '' },
          {
            t: 'Porque o pacote mais pesado tem 13 kg.',
            porque: 'O 13 não decide: com pacotes de 6 a 14 kg, cada um levaria 30, não 13.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora os números vão de 34 a 42. Quanto soma cada linha? Use o teclado.',
      hints: [
        'Some de 34 até 42 e reparta em 3. Depois comece por uma linha com uma casa só vazia.',
      ],
      config: {
        primeiro: 34,
        grade: [37, null, null, null, 38, null, null, 34, 39],
        pecas: [35, 36, 40, 41, 42],
        lacunas: [3],
      },
      solution: {
        grade: [37, 42, 35, 36, 38, 40, 41, 34, 39],
        registro: [
          {
            certo: 114,
            erros: [
              {
                valor: 75,
                fala: '75 era a soma com 21 a 29. Agora os números vão de 34 a 42: some todos de novo.',
              },
              { valor: 88, fala: 'Cada linha tem 3 números, e cada um deles cresceu 13.' },
              { valor: 342, fala: '342 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 42, fala: '42 é o maior número, não a soma da linha.' },
              { valor: 38, fala: '38 é o número do centro. A linha soma três números.' },
            ],
            outro: 'Some de 34 até 42 e reparta em 3 partes iguais.',
          },
        ],
        explanation:
          'Isso! Com 34 a 42, cada linha, coluna e diagonal soma 114: 75 + 3 × 13, três vezes o centro.',
      },
      prever: {
        pergunta:
          'De 21 a 29 para 34 a 42, cada número cresceu 13. A soma de cada linha cresce quanto?',
        opcoes: ['13', '39', '117'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Na semana passada, 9 plantões de 3 a 11 h deram 21 h a cada uma de 3 enfermeiras. Agora são de 4 a 12 h. Quantas horas cada?',
        metodos: [
          {
            t: 'Somar 1 h: 22 h, porque cada plantão cresceu 1',
            fala: 'Cada uma faz 3 plantões, e cada um cresceu 1 h: são 3 h a mais, não 1.',
          },
          {
            t: 'Somar de 4 a 12 e dividir por 3',
            fala: 'É a mesma matemática da aula: 72 ÷ 3 = 24 h para cada uma.',
          },
          {
            t: 'Perguntar quem quer fazer hora extra',
            fala: 'Faz sentido no hospital, mas não responde: a pergunta é o tempo igual de cada uma.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante as 24 h?',
        razoes: [
          { t: 'As 3 dividem o total, 72 h, em partes iguais: 3 × 24 = 72.', porque: '' },
          {
            t: 'Cada plantão cresceu 1 h, então cada enfermeira também.',
            porque: 'Cada uma tem 3 plantões: cresce 3, de 21 para 24. Crescer 1 daria 22.',
          },
          {
            t: 'Porque 12 + 12 = 24.',
            porque: 'Bate por acaso: não há dois plantões de 12 h. As 24 h vêm de 72 ÷ 3.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 61 · Desfazer um procedimento (`aula_inv_maquina`). Antes: × 2 e + 5, saiu 17 (entrada 6); + 3 e
  // × 3, saiu 33 (8), os do Inventor 28. Agora: × 4 e + 13, saiu 81 (81 − 13 = 68, 68 ÷ 4 = 17,
  // conferido 17 × 4 + 13 = 81); − 9 e × 5, saiu 95 (95 ÷ 5 = 19, 19 + 9 = 28). Situações: o preço
  // com frete de R$ 15 e 25% de desconto (pagou R$ 90, preço R$ 105) e a conta do eletricista com
  // visita de R$ 30 e o dobro no domingo (R$ 380, horas R$ 160). A situação do momento 2 de antes
  // perguntava pelo MDC (o algoritmo de Euclides), que não é a ideia do brinquedo.
  61: [
    {
      prompt:
        'A máquina multiplica por 4 e depois soma 13. Saiu 81. Qual era a entrada? Desfaça um passo.',
      config: {
        passos: [
          { op: 'vezes', n: 4 },
          { op: 'mais', n: 13 },
        ],
        saida: 81,
        lacunas: [2, 2, 2],
      },
      solution: {
        registro: [
          {
            certo: 68,
            erros: [{ valor: 94, fala: 'Desfazer o + 13 é tirar 13, não somar.' }],
            outro: 'Confira: 81 menos 13.',
          },
          {
            certo: 17,
            erros: [
              { valor: 64, fala: 'Desfazer o × 4 é dividir por 4, não tirar 4.' },
              { valor: 72, fala: 'Desfazer o × 4 é dividir por 4, não somar 4.' },
            ],
            outro: 'Reparta 68 em 4 partes iguais.',
          },
          {
            certo: 81,
            erros: [{ valor: 68, fala: 'Falta o + 13: 17 × 4 dá 68, e depois soma 13.' }],
            outro: 'Rode na ordem da máquina: primeiro × 4, depois + 13.',
          },
        ],
        explanation: 'Isso! (81 − 13) ÷ 4 = 17, e 17 × 4 + 13 = 81. A entrada era 17.',
      },
      prever: {
        pergunta: 'A máquina multiplica por 4 e soma 13. Saiu 81. A entrada passa de 20?',
        opcoes: ['Passa de 20', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma loja somou R$ 15 de frete ao preço e depois deu 25% de desconto no total. Você pagou R$ 90. Qual era o preço?',
        metodos: [
          {
            t: 'Tirar o frete primeiro: 90 − 15 = 75',
            fala: 'Isso desfaz na mesma ordem. O desconto veio por último: desfaça ele primeiro.',
          },
          {
            t: 'Desfazer do último ao primeiro: ÷ 0,75 e − 15',
            fala: 'É a mesma ideia da aula: desfaz o desconto, R$ 120, e depois o frete: o preço era R$ 105.',
          },
          {
            t: 'Procurar o preço no site da loja',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é desfazer as contas da loja.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Como saber que R$ 105 está certo?',
        razoes: [
          { t: 'Refazendo para a frente: 105 + 15 = 120, e 75% de 120 = 90.', porque: '' },
          {
            t: 'Frete e desconto se cancelam, então tanto faz a ordem.',
            porque: 'Não se cancelam: na outra ordem, 75 ÷ 0,75 = 100, e não 105.',
          },
          {
            t: '105 é um preço comum de loja.',
            porque:
              'Preço comum não confere nada: o que confere é refazer as contas e chegar a 90.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Nova máquina: − 9 e depois × 5. Saiu 95. Desfaça os passos e ache a entrada.',
      hints: ['A máquina terminou com × 5. Desfaça esse primeiro.'],
      config: {
        passos: [
          { op: 'menos', n: 9 },
          { op: 'vezes', n: 5 },
        ],
        saida: 95,
      },
      solution: {
        registro: [
          {
            certo: 28,
            erros: [
              { valor: 19, fala: '19 é o meio do caminho: falta desfazer o − 9.' },
              { valor: 10, fala: 'Desfazer o − 9 é somar 9, não tirar.' },
              { valor: 86, fala: '95 − 9 desfaz o − 9 primeiro. O último passo foi × 5.' },
              { valor: 20, fala: 'Confira: (20 − 9) × 5 = 55. O último passo foi × 5.' },
            ],
            outro: 'Desfaça os dois passos: primeiro o × 5, depois o − 9.',
          },
        ],
        explanation: 'Isso! 95 ÷ 5 = 19 e 19 + 9 = 28. A entrada era 28.',
      },
      prever: {
        pergunta: 'Agora a máquina tira 9 e depois multiplica por 5. A volta começa pelo × 5?',
        opcoes: ['Pelo × 5', 'Pelo − 9'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um eletricista cobra R$ 30 de visita mais as horas, e no domingo o total dobra. Uma conta de domingo deu R$ 380. Quanto foi das horas?',
        metodos: [
          {
            t: 'Desfazer do último: ÷ 2 e depois − 30',
            fala: 'É a mesma ideia da aula: desfaz o dobro e depois a visita. As horas deram R$ 160.',
          },
          {
            t: 'Tirar a visita primeiro: (380 − 30) ÷ 2',
            fala: 'Isso tira a visita antes de desfazer o dobro: dá 175, e (175 + 30) × 2 = 410, não 380.',
          },
          {
            t: 'Pedir a nota detalhada ao eletricista',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é desfazer as contas da cobrança.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que desfazer o dobro primeiro?',
        razoes: [
          {
            t: 'Porque dividir é sempre o primeiro passo.',
            porque:
              'Não é sempre: se a visita entrasse depois do dobro, o primeiro a desfazer seria a visita.',
          },
          {
            t: 'O dobro foi o último passo da cobrança, então é o primeiro a ser desfeito.',
            porque: '',
          },
          {
            t: 'Porque 380 é par.',
            porque:
              'Ser par só garante que a metade é inteira. Quem decide a ordem é a ordem da cobrança.',
          },
        ],
        certa: 1,
      },
    },
  ],
}
