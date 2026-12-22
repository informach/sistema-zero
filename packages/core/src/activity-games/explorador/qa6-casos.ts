import type { CasosDoArquiteto } from './arquiteto-casos'

/**
 * O caso próprio do Arquiteto nas aulas 31 a 38 (revisão de 22/12/2026; ver `arquiteto-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os oito protótipos (`qr3-aulas.ts`) repetiam os números do Construtor (C18 a C25) nos dois
 * momentos. Cada momento ganhou um caso que nenhuma outra faixa usa com a mesma mecânica, com a
 * fala do começo, as dicas, os retornos, a previsão e a revisão do colega recalculados. As dicas e
 * os retornos de resposta errada apontam o que conferir, sem dizer a resposta de uma lacuna ainda
 * vazia; só a festa (`explanation`) e o cartão certo da revisão dizem o resultado.
 */
export const CASOS_QA6: CasosDoArquiteto = {
  // A31 · Lados, cantos e decomposições de polígonos (aula_con_diagonais, base C25).
  // Antes: 9 lados → 7 triângulos, 1260°; momento 2: 7 lados → 900° (os do Construtor 25).
  // Agora: 14 lados com a contagem dos triângulos → 12 triângulos, 2160°; momento 2: 13 lados, só a
  // soma → 1980°. A mecânica ia de 5 a 12 lados, todos em uso (5 a 9 e 12 no Construtor e no
  // Inventor, 10 e 11 na aula 17 do Arquiteto); ela passou a aceitar 13 e 14 (`k5.ts`), que nenhuma
  // outra faixa usa.
  31: [
    {
      prompt:
        'Qual é a soma dos ângulos de um polígono de 14 lados? Do canto amarelo, trace as diagonais.',
      hints: [
        'Do canto amarelo, toque nos cantos que não são vizinhos.',
        'Conte os triângulos antes de multiplicar.',
      ],
      config: {
        lados: 14,
        lacunas: [
          { caixas: 2, max: 2 },
          { caixas: 4, max: 4 },
        ],
      },
      solution: {
        registro: [
          {
            certo: 12,
            erros: [
              { valor: 11, fala: '11 são as diagonais. Conte os triângulos pintados.' },
              {
                valor: 14,
                fala: '14 são os lados. Os dois lados do canto amarelo ficam no mesmo triângulo dos vizinhos.',
              },
            ],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 2160,
            erros: [
              { valor: 2520, fala: '2520 usa os 14 lados. Use os triângulos que você contou.' },
            ],
            outro: 'Confira a conta: cada triângulo vale 180, e 180 = 100 + 80.',
          },
        ],
        explanation: 'Isso! 12 triângulos de 180°: 12 × 180 = 2160°. Com n lados, (n − 2) × 180°.',
      },
      prever: {
        pergunta: 'A soma dos ângulos do polígono de 14 lados passa de 2000°?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      revisar: {
        titulo: 'A solução de um colega para 14 lados',
        linhas: [
          'O polígono tem 14 lados e 14 cantos.',
          'Cada lado forma um triângulo: são 14 triângulos.',
          'Cada triângulo tem 180°: 14 × 180 = 2520.',
          'Resposta: os ângulos somam 2520°.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do polígono.',
          '',
          'Cada triângulo tem 180° mesmo, mas o 14 veio do erro de antes.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 1,
        cartoes: [
          [
            'São 11 triângulos, um para cada diagonal.',
            '11 são as diagonais. Elas cortam o polígono em mais partes: conte.',
          ],
          ['De um canto saem 11 diagonais, que formam 14 − 2 = 12 triângulos.', ''],
          [
            'São 13 triângulos: só o canto amarelo fica de fora.',
            'Os dois lados do canto amarelo ficam nos triângulos dos vizinhos: são dois a menos, não um.',
          ],
        ],
      },
    },
    {
      prompt:
        'Agora um polígono de 13 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos.',
      config: { lados: 13 },
      solution: {
        registro: [
          {
            certo: 1980,
            erros: [
              { valor: 2160, fala: '2160 é para 14 lados. Conte os triângulos pintados.' },
              {
                valor: 2340,
                fala: '13 × 180 conta um triângulo por lado. Conte os triângulos pintados.',
              },
              {
                valor: 1800,
                fala: '1800 são as 10 diagonais × 180. Conte os triângulos pintados.',
              },
            ],
            outro: 'Conte os triângulos pintados. Cada um tem 180°.',
          },
        ],
        explanation: 'Isso! 11 triângulos de 180°: 11 × 180 = 1980°.',
      },
      prever: {
        pergunta: 'De 14 para 13 lados, quanto a soma dos ângulos diminui?',
        opcoes: ['1°', '180°', '360°'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para 13 lados',
        linhas: [
          'Com 14 lados, a soma deu 2160°.',
          'Agora são 13 lados: 1 lado a menos.',
          'Cada lado a menos tira 1°: 2160 − 1 = 2159.',
          'Resposta: os ângulos somam 2159°.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: 12 triângulos de 180° dão 2160°.',
          'Esta está certa: 14 − 13 = 1.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 2,
        cartoes: [
          [
            'Com menos lados a soma não muda: 2160°.',
            'Muda: com 13 lados cabe um triângulo a menos que com 14.',
          ],
          [
            'Cada lado a menos tira 360°: 2160 − 360 = 1800.',
            'Um lado a menos tira um triângulo só, e um triângulo tem 180°.',
          ],
          ['Cada lado a menos tira um triângulo, 180°: 2160 − 180 = 1980.', ''],
        ],
      },
    },
  ],

  // A32 · Escolher e conferir as quatro operações (aula_con_guardar, base C18).
  // Antes: 31 peças em caixas de 5 → sobra 1, 7 caixas; momento 2: 47 em caixas de 6 → 8 caixas.
  // Agora: 45 peças em caixas de 6 → sobra 3, 8 caixas (45 = 6 × 7 + 3); momento 2: 33 peças em
  // caixas de 5 → 7 caixas (33 = 5 × 6 + 3). A revisão do momento 1 é a de quem arredonda 7,5 e
  // acerta por sorte. `semAntecipar`: a fala que pede a sobra não diz 7 × 6 = 42, e a caixa a mais
  // do momento 2 não diz quantas peças sobraram.
  32: [
    {
      prompt: 'Guarde as 45 peças. Cabem 6 em cada caixa. Toque numa caixa para encher.',
      hints: ['Toque numa caixa vazia: ela enche com 6. A sobra também precisa de caixa.'],
      config: { pecas: 45, cabe: 6, caixas: 9, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 0, fala: 'Olhe o montinho: ainda tem peça fora das caixas.' },
              { valor: 42, fala: '42 já estão nas caixas. Quantas ficaram fora?' },
              { valor: 7, fala: '7 são as caixas cheias. Quantas peças ficaram fora?' },
              { valor: 6, fala: '6 cabem numa caixa. Quantas ficaram fora?' },
            ],
            outro: 'Conte as peças que ficaram no montinho.',
          },
          {
            certo: 8,
            erros: [
              { valor: 7, fala: 'As 3 peças que sobraram também precisam de caixa.' },
              { valor: 9, fala: 'A 9ª ficou vazia.' },
              { valor: 45, fala: '45 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas que têm peças.',
          },
        ],
        explanation:
          'Isso! 45 = 6 × 7 + 3: 7 caixas guardam 42, e as 3 que sobram pedem a caixa 8.',
      },
      prever: {
        pergunta: '45 ÷ 6 tem quociente 7. O número de caixas é o quociente?',
        opcoes: ['É o quociente', 'É mais que ele'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 45 peças',
        linhas: [
          'São 45 peças, e cada caixa leva até 6.',
          '45 ÷ 6 = 7,5.',
          '7,5 arredonda para 8, então são 8 caixas.',
          'Resposta: 8 caixas.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          'Esta está certa: 6 × 7,5 = 45.',
          '',
          'A resposta bate, mas veio do critério da linha de antes. Procure qual é.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 2,
        cartoes: [
          [
            'Arredondo para baixo: 7 caixas, porque 7,5 não é inteiro.',
            '7 caixas guardam 42: 3 peças ficariam fora.',
          ],
          [
            'Está certa: 7,5 arredonda para 8.',
            'Deu 8 por sorte. Com 43 peças, 43 ÷ 6 dá 7 e pouco e arredonda para 7, mas 1 peça fica fora.',
          ],
          ['7 caixas guardam 42 e sobram 3; a sobra pede a caixa 8.', ''],
        ],
      },
    },
    {
      prompt: 'Agora são 33 peças e cabem 5 em cada caixa. Guarde todas.',
      config: { pecas: 33, cabe: 5, caixas: 8, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 7,
            erros: [
              { valor: 6, fala: 'Sobraram peças fora. Elas também precisam de caixa.' },
              { valor: 3, fala: '3 são as peças que sobram, não as caixas.' },
              { valor: 8, fala: 'A 8ª ficaria vazia.' },
              { valor: 33, fala: '33 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas cheias. E as peças que sobram?',
          },
        ],
        explanation:
          'Isso! 33 = 5 × 6 + 3: 6 caixas guardam 30, e as 3 que sobram pedem a caixa 7.',
      },
      prever: {
        pergunta: 'Antes de guardar: 33 é múltiplo de 5?',
        opcoes: ['É', 'Não é'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para 33 peças',
        linhas: [
          'São 33 peças, e cada caixa leva até 5.',
          '33 ÷ 5 dá 6 e sobra; fico com o quociente: 6.',
          '6 caixas guardam 6 × 5 = 30.',
          'Resposta: 6 caixas.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          '',
          'A conta está certa, e ela mostra o problema: 30 é menos que 33.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 1,
        cartoes: [
          [
            'Arredondo para cima porque a sobra é grande, 3.',
            'Grande ou pequena não importa: até 1 peça de fora já pede outra caixa.',
          ],
          ['33 = 5 × 6 + 3: as 3 da sobra pedem a 7ª caixa.', ''],
          [
            'Sobram 3 peças: são mais 3 caixas.',
            '3 são as peças que sobram. Numa caixa cabem 5, então basta uma.',
          ],
        ],
      },
    },
  ],

  // A33 · Comprimento, massa e capacidade: a unidade importa (aula_con_unidade, base C22).
  // Antes: 6 kg com 5650 g → 6000, 350; momento 2: 3 kg com 2475 g → 3000, 525.
  // Agora: 7 kg com 6280 g → 7000, 720 (pesos de 100 e 20); momento 2: 5 kg com 4325 g → 5000, 675
  // (pesos de 100 e 25). A revisão do momento 1 confere a conversão pela ordem de grandeza.
  33: [
    {
      prompt:
        'A caixa aguenta 7 kg e já tem 6280 g. Primeiro, tudo em gramas: 7 kg são quantos gramas?',
      config: { kg: 7, ja: 6280, escala: 6000, pesos: [100, 20] },
      solution: {
        registro: [
          {
            certo: 7000,
            erros: [
              { valor: 70, fala: '1 kg são 1000 g. 70 g não chega nem a 1 kg.' },
              { valor: 700, fala: '1 kg são 1000 g. 700 g não chega nem a 1 kg.' },
              { valor: 7, fala: '7 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
            ],
            outro: 'Lembre: 1 kg são 1000 g.',
          },
          {
            certo: 720,
            erros: [
              { valor: 6993, fala: '7 está em quilos e 6280 em gramas.' },
              { valor: 6273, fala: '7 está em quilos e 6280 em gramas.' },
              { valor: 820, fala: 'Confira somando: 6280 + 820 passa de 7000.' },
            ],
            outro: 'Some os pesos que você pôs na caixa.',
          },
        ],
        explanation: 'Isso! 7 kg = 7000 g, e 7000 − 6280 = 720. A caixa ainda recebe 720 g.',
      },
      prever: {
        pergunta: 'A caixa aguenta 7 kg e já tem 6280 g. Ainda cabe mais de meio quilo?',
        opcoes: ['Mais de meio quilo', 'Menos de meio quilo'],
        certo: 0,
      },
      revisar: {
        titulo: 'A solução de um colega para a caixa de 7 kg',
        linhas: [
          'A caixa aguenta 7 kg e já tem 6280 g.',
          'Tudo em quilos: 6280 g são 62,8 kg.',
          '62,8 é mais que 7: já passou do limite.',
          'Resposta: não cabe mais nada.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados da caixa.',
          '',
          '62,8 é mais que 7, sim, mas o 62,8 veio do erro de antes.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 0,
        cartoes: [
          ['Tudo em quilos: 1000 g são 1 kg, então 6280 g são 6,28 kg.', ''],
          [
            'Não precisa converter: 6280 − 7 = 6273.',
            'O 7 está em quilos e o 6280 em gramas: essa conta mistura unidades.',
          ],
          [
            'Tudo em quilos: 6280 g são 628 kg.',
            'Uma caixa com 628 kg? Confira a ordem de grandeza: 6280 g é pouco mais de 6 kg.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora aguenta 5 kg e já tem 4325 g. Quantos gramas ainda cabem?',
      config: { kg: 5, ja: 4325, escala: 4000, pesos: [100, 25] },
      solution: {
        registro: [
          {
            certo: 5000,
            erros: [
              { valor: 50, fala: '1 kg são 1000 g. 50 g não chega nem a 1 kg.' },
              { valor: 500, fala: '1 kg são 1000 g. 500 g não chega nem a 1 kg.' },
              { valor: 5, fala: '5 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
            ],
            outro: 'Lembre: 1 kg são 1000 g.',
          },
          {
            certo: 675,
            erros: [
              { valor: 4995, fala: '5 está em quilos e 4325 em gramas.' },
              { valor: 4320, fala: '5 está em quilos e 4325 em gramas.' },
              { valor: 775, fala: 'Confira somando: 4325 + 775 passa de 5000.' },
            ],
            outro: 'Some os pesos que você pôs na caixa.',
          },
        ],
        explanation: 'Isso! 5 kg são 5000 g, e 4325 + 675 = 5000. Cabem mais 675 g.',
      },
      prever: {
        pergunta: 'Agora aguenta 5 kg e já tem 4325 g. Cabe mais ou menos que antes (720 g)?',
        opcoes: ['Mais que antes', 'Menos que antes'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para a caixa de 5 kg',
        linhas: [
          'A caixa aguenta 5 kg e já tem 4325 g.',
          'Tudo em gramas: 5 kg são 5000 g.',
          'Falta 5000 − 4325 = 675.',
          'Resposta: ainda cabem 675 kg.',
        ],
        errada: 3,
        falasLinhas: [
          'Esta está certa: são os dados da caixa.',
          'Esta está certa: 1 kg são 1000 g.',
          'Esta está certa: 4325 + 675 = 5000.',
          '',
        ],
        pergunta: 'O que está errado na linha 4?',
        certo: 2,
        cartoes: [
          [
            'A conta: deveria ser 5000 + 4325.',
            'Somar passaria do limite. Quanto falta é uma subtração.',
          ],
          [
            'Nada: o número 675 está certo, a unidade tanto faz.',
            'A caixa aguenta só 5 kg. 675 kg seria mais de cem vezes isso.',
          ],
          ['A unidade: a conta foi em gramas, então cabem mais 675 g.', ''],
        ],
      },
    },
  ],

  // A34 · Semanas, meses e intervalos de tempo (aula_con_tempo, base C23).
  // Antes: evento das 9h45, 90 min → 15 e 75; momento 2: filme das 14h50, 100 min → 90.
  // Agora: treino das 13h40, 140 min em pedaços de 20 → 20 até as 14h e 120 depois; momento 2:
  // torneio das 16h35, 125 min em pedaços de 25 → 100 depois das 17h. O plano cita a hora nova.
  34: [
    {
      prompt:
        'O treino começa às 13h40 e dura 140 minutos. Em quantos minutos passa das 14h? Ande até as 14h.',
      hints: ['Ande até a linha das 14h.', 'Quanto andou até ela?'],
      config: {
        inicio: 820,
        passo: 20,
        blocos: 7,
        marco: 840,
        nome: 'treino',
        lacunas: [
          { caixas: 2, max: 2 },
          { caixas: 3, max: 3 },
        ],
        plano: ['Até as 14h', 'O que passa das 14h'],
      },
      solution: {
        registro: [
          {
            certo: 20,
            erros: [
              { valor: 40, fala: '40 é o minuto do começo. Conte de 13h40 até 14h.' },
              { valor: 60, fala: '60 é uma hora inteira. Conte de 13h40 até 14h.' },
            ],
            outro: 'Conte os minutos do pedaço amarelo, até a linha das 14h.',
          },
          {
            certo: 120,
            erros: [
              { valor: 140, fala: '140 é o treino todo.' },
              { valor: 20, fala: '20 é antes das 14h.' },
              {
                valor: 100,
                fala: 'Esse tirou 40, o minuto do relógio. Tire só o pedaço antes das 14h.',
              },
            ],
            outro: 'Conte só os pedaços depois da linha das 14h.',
          },
        ],
        explanation:
          'Isso! 20 minutos até as 14h. Depois das 14h: 140 − 20 = 120 minutos, 2 horas.',
      },
      prever: {
        pergunta: 'O treino passa das 14h por mais, por menos ou por exatamente 2 horas?',
        opcoes: ['Mais de 2 horas', 'Menos de 2 horas', 'Exatamente 2 horas'],
        certo: 2,
      },
      revisar: {
        titulo: 'A solução de um colega para 13h40 e 140 min',
        linhas: [
          'O treino começa às 13h40 e dura 140 minutos.',
          'Até as 14h faltam 40 minutos.',
          'Depois das 14h ficam 140 − 40 = 100 minutos.',
          'Resposta: passa das 14h por 100 minutos.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do treino.',
          '',
          'A conta 140 − 40 está certa, mas o 40 veio do erro de antes.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 1,
        cartoes: [
          [
            'Até as 14h falta 1 hora inteira.',
            'De 13h40 até 14h não chega a 1 hora: o relógio já marca 40.',
          ],
          ['Das 13h40 às 14h são 20 minutos: 60 − 40 = 20.', ''],
          ['Não precisa: 13h40 + 140 = 13h180.', 'Uma hora tem 60 minutos: não existe 13h180.'],
        ],
      },
    },
    {
      prompt: 'O torneio começa às 16h35 e dura 125 minutos. Em quantos minutos passa das 17h?',
      hints: ['Primeiro até as 17h.', 'Depois conte o que passa das 17h.'],
      config: {
        inicio: 995,
        passo: 25,
        blocos: 5,
        marco: 1020,
        nome: 'torneio',
        lacunas: [{ caixas: 3, max: 3 }],
        plano: ['Até as 17h', 'O que passa das 17h'],
      },
      solution: {
        registro: [
          {
            certo: 100,
            erros: [
              { valor: 125, fala: '125 é o torneio todo.' },
              { valor: 25, fala: '25 é antes das 17h.' },
              { valor: 90, fala: 'Conte de novo os pedaços depois da linha das 17h.' },
            ],
            outro: 'Conte só os pedaços depois da linha das 17h.',
          },
        ],
        explanation: 'Isso! 25 minutos até as 17h. Depois: 125 − 25 = 100 minutos, até as 18h40.',
      },
      prever: {
        pergunta: 'O torneio passa das 17h por mais de 1 hora e meia?',
        opcoes: ['Mais', 'Menos'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 16h35 e 125 min',
        linhas: [
          'O torneio começa às 16h35 e dura 125 minutos.',
          'Das 16h35 às 17h são 25 minutos.',
          '125 minutos são 1h25, então acaba às 17h25.',
          'Das 17h às 17h25: passa das 17h por 25 minutos.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são os dados do torneio.',
          'Esta está certa: 60 − 35 = 25.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 0,
        cartoes: [
          ['125 minutos são 2h05: acaba às 18h40.', ''],
          [
            'Está certa: 125 é 1 centena e 25, como 1h25.',
            'No relógio a troca é de 60, não de 100: 1 hora tem 60 minutos.',
          ],
          [
            '125 minutos são 1h65: acaba às 18h.',
            '1h65 não existe: 65 minutos já passam de 1 hora.',
          ],
        ],
      },
    },
  ],

  // A35 · Como saber que não existe uma escolha melhor (aula_con_retangulos, base C24).
  // Antes: 12 quadradinhos (1 × 12 pronto) → 16 e 14; momento 2: 24, lista vazia → 50, 28, 22, 20.
  // Agora: 18 quadradinhos (1 × 18 pronto) → 2 × 9 = 22 e 3 × 6 = 18 (contorno igual à área);
  // momento 2: 21, lista vazia → 1 × 21 = 44 e 3 × 7 = 20 (as linhas 2, 4, 5 e 6 não fecham).
  35: [
    {
      prompt:
        'Com 18 quadradinhos, que retângulos dá para fazer? 1 × 18 já está na lista. Mude as linhas e guarde.',
      config: { quadradinhos: 18, linhasMax: 6, prontos: [[1, 18]] },
      solution: {
        registro: [
          {
            certo: 22,
            erros: [
              {
                valor: 18,
                fala: '18 são os quadradinhos de dentro. Some os 4 lados: 2 + 9 + 2 + 9.',
              },
              { valor: 11, fala: 'Isso é só a metade. Some os 4 lados: 2 + 9 + 2 + 9.' },
            ],
            outro: 'Some os 4 lados: 2 + 9 + 2 + 9.',
          },
          {
            certo: 18,
            erros: [
              { valor: 9, fala: 'Isso é só a metade. Some os 4 lados: 3 + 6 + 3 + 6.' },
              { valor: 6, fala: '6 é só um lado. Some os 4 lados: 3 + 6 + 3 + 6.' },
            ],
            outro: 'Some os 4 lados: 3 + 6 + 3 + 6.',
          },
        ],
        explanation: 'Isso! 3 × 6 tem o menor contorno: 18. Conferimos todas as escolhas.',
      },
      prever: {
        pergunta: 'Quantos retângulos diferentes cabem na lista de 18, contando o 1 × 18?',
        opcoes: ['2', '3', '4'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 18 quadradinhos',
        linhas: [
          '1 × 18 tem contorno 1 + 18 + 1 + 18 = 38.',
          '2 × 9 tem contorno 2 + 9 + 2 + 9 = 22.',
          'Com 4 e 5 linhas não fecha, então acabou a lista.',
          'Resposta: o menor contorno é 22.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: 1 + 18 + 1 + 18 = 38.',
          'Esta está certa: 2 + 9 + 2 + 9 = 22.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 0,
        cartoes: [
          ['Faltou testar 3 linhas: 3 × 6, com contorno 18.', ''],
          ['Faltou o 9 × 2, com contorno 22.', '9 × 2 é o 2 × 9 girado: é o mesmo retângulo.'],
          ['Faltou o 4 × 4, mais parecido com um quadrado.', '4 × 4 usa 16 quadradinhos, não 18.'],
        ],
      },
    },
    {
      prompt:
        'Agora são 21 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo.',
      hints: ['Teste as linhas uma a uma, de 1 até 6.', 'Só guarde os que fecham retângulo.'],
      config: { quadradinhos: 21, linhasMax: 6, prontos: [] },
      solution: {
        registro: [
          {
            certo: 44,
            erros: [
              {
                valor: 21,
                fala: '21 são os quadradinhos de dentro. Some os 4 lados: 1 + 21 + 1 + 21.',
              },
              { valor: 22, fala: 'Isso é só a metade. Some os 4 lados: 1 + 21 + 1 + 21.' },
            ],
            outro: 'Some os 4 lados: 1 + 21 + 1 + 21.',
          },
          {
            certo: 20,
            erros: [
              {
                valor: 21,
                fala: '21 são os quadradinhos de dentro. Some os 4 lados: 3 + 7 + 3 + 7.',
              },
              { valor: 10, fala: 'Isso é só a metade. Some os 4 lados: 3 + 7 + 3 + 7.' },
            ],
            outro: 'Some os 4 lados: 3 + 7 + 3 + 7.',
          },
        ],
        explanation:
          'Isso! Com 21 só há 1 × 21 e 3 × 7: o menor contorno é 20. A lista completa prova.',
      },
      prever: {
        pergunta: 'Com 21 quadradinhos, dá para fazer um retângulo de 2 linhas?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para 21 quadradinhos',
        linhas: [
          '1 × 21 tem contorno 1 + 21 + 1 + 21 = 44.',
          '3 × 7 tem contorno 3 + 7 + 3 + 7 = 20.',
          'Um mais parecido com quadrado: 4 × 5, com contorno 18.',
          'Resposta: o menor contorno é 18.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: 1 + 21 + 1 + 21 = 44.',
          'Esta está certa: 3 + 7 + 3 + 7 = 20.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'Nada: 4 × 5 é o mais parecido com quadrado.',
            'Parecer quadrado só vale com os 21 quadradinhos. 4 × 5 usa 20.',
          ],
          ['4 × 5 usa 20 quadradinhos, não 21: não entra na lista.', ''],
          [
            'Faltou o 7 × 3, que tem contorno menor.',
            '7 × 3 é o 3 × 7 girado: o mesmo retângulo e o mesmo contorno.',
          ],
        ],
      },
    },
  ],

  // A36 · Somar e subtrair entendendo as trocas (aula_con_trocas, base C19).
  // Antes: 4006 − 1756 = 2250; momento 2: 3005 − 1248 = 1757.
  // Agora: 6004 − 2738 = 3266 (a troca desce em cadeia do milhar até as unidades); momento 2:
  // 9001 − 4386 = 4615 (três trocas em cadeia). `semAntecipar`: os retornos de coluna mandam contar
  // as fichas no quadro, sem dizer quantas há.
  36: [
    {
      prompt: 'Calcule 6004 − 2738 no quadro, das unidades para a esquerda. Quando faltar, troque.',
      hints: [
        'Nas unidades, 4 − 8 não dá. Dezenas e centenas estão vazias: a troca começa no milhar.',
      ],
      config: { a: 6004, b: 2738, semAntecipar: true },
      solution: {
        registro: [
          { certo: 6 },
          { certo: 6 },
          { certo: 2 },
          { certo: 3 },
          {
            certo: 6004,
            erros: [{ valor: 528, fala: 'Para conferir, some: 3266 mais 2738.' }],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
        explanation: 'Isso! 6004 − 2738 = 3266, e 3266 + 2738 volta a 6004.',
      },
      prever: {
        pergunta: '6004 − 2738 dá menos de 3000, entre 3000 e 3500 ou mais de 3500?',
        opcoes: ['Menos de 3000', 'Entre 3000 e 3500', 'Mais de 3500'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 6004 − 2738',
        linhas: [
          'Unidades: 4 − 8 não dá, então faço 8 − 4 = 4.',
          'Dezenas: 0 − 3 não dá, então 3 − 0 = 3.',
          'Centenas: 0 − 7 não dá, então 7 − 0 = 7.',
          'Milhares: 6 − 2 = 4. Resposta: 4734.',
        ],
        errada: 0,
        falasLinhas: [
          '',
          'Esta repete o erro de antes. Procure onde ele começou.',
          'Esta também repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 1 certa?',
        certo: 1,
        cartoes: [
          [
            'Unidades: 4 − 8 = 0, porque não tem o bastante.',
            'De 4 não se tiram 8: falta. A troca traz 10 da ordem de cima.',
          ],
          [
            'Falta: o milhar desce em trocas até as unidades, que ficam com 14. Então 14 − 8 = 6.',
            '',
          ],
          [
            'Unidades: troco 1 milhar direto por 10 unidades: 14 − 8 = 6.',
            'A troca é com a ordem vizinha: 1 milhar vira 10 centenas, não 10 unidades.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora 9001 − 4386, sem ajuda por coluna. Troque no quadro e escreva o resultado.',
      hints: ['Nas unidades, 1 − 6 não dá. Dezenas e centenas estão vazias: comece pelo milhar.'],
      config: { a: 9001, b: 4386, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 4615,
            erros: [
              {
                valor: 5385,
                fala: 'Em cada ordem você tirou o menor do maior. Quando falta, troque.',
              },
              { valor: 4625, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              { valor: 4715, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              { valor: 5615, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
            ],
            outro: 'Confira ordem por ordem, das unidades para a esquerda. Quando falta, troque.',
          },
          {
            certo: 9001,
            erros: [{ valor: 229, fala: 'Para conferir, some: 4615 mais 4386.' }],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
        explanation: 'Isso! 9001 − 4386 = 4615, e 4615 + 4386 volta a 9001.',
      },
      prever: {
        pergunta: 'Em 9001 − 4386, quantas trocas o quadro vai precisar?',
        opcoes: ['1', '2', '3'],
        certo: 2,
      },
      revisar: {
        titulo: 'Outra solução, para 9001 − 4386',
        linhas: [
          '1 − 6 falta, e não há centenas nem dezenas.',
          'Troco 1 milhar: 9 centenas, 9 dezenas, 11 unidades.',
          'Tiro: 11 − 6 = 5, 9 − 8 = 1, 9 − 3 = 6, 9 − 4 = 5.',
          'Resposta: 5615.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: 9001 tem 0 centenas e 0 dezenas.',
          'Esta está certa: o milhar desce em trocas até as unidades.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 0,
        cartoes: [
          ['Nos milhares: depois da troca ficaram 8, e 8 − 4 = 4.', ''],
          ['Nas unidades: 11 − 6 dá 4.', '11 − 6 = 5 mesmo. Confira: 5 + 6 = 11.'],
          [
            'Nada: 5615 parece certo, é perto de 5000.',
            'Parecer não confere. Some de volta: 5615 + 4386 = 10001, não 9001.',
          ],
        ],
      },
    },
  ],

  // A37 · Multiplicação pela decomposição dos fatores (aula_con_produtos, base C20).
  // Antes: 26 × 15 = 390; momento 2: 34 × 12 = 408.
  // Agora: 32 × 14 = (30 + 2)(10 + 4) = 300 + 20 + 120 + 8 = 448 (as áreas 300 e 8 prontas);
  // momento 2: 37 × 22 = (30 + 7)(20 + 2) = 600 + 140 + 60 + 14 = 814. `semAntecipar`: o corte
  // errado do momento 1 pergunta quantas dezenas inteiras cabem, sem dizer o corte certo.
  37: [
    {
      prompt: 'O retângulo mede 32 por 14. Corte cada lado em dezenas e unidades.',
      config: {
        largura: 32,
        altura: 14,
        semAntecipar: true,
        cortesLargura: [
          [16, 16],
          [30, 2],
          [31, 1],
        ],
        cortesAltura: [
          [7, 7],
          [13, 1],
          [10, 4],
        ],
      },
      solution: {
        registro: [
          { certo: 300 },
          { certo: 20 },
          { certo: 120 },
          { certo: 8 },
          {
            certo: 448,
            erros: [
              { valor: 308, fala: 'Faltaram dois retângulos.' },
              { valor: 148, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 428, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 328, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 440, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
        explanation: 'Isso! 300 + 20 + 120 + 8 = 448. Então 32 × 14 = (30 + 2)(10 + 4) = 448.',
      },
      prever: {
        pergunta: '32 × 14 passa de 450?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 32 × 14',
        linhas: [
          'Corto 32 em 30 + 2 e 14 em 10 + 4.',
          'Multiplico dezena com dezena e unidade com unidade: 30 × 10 = 300 e 2 × 4 = 8.',
          'Somo as partes: 300 + 8 = 308.',
          'Resposta: 32 × 14 = 308.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são as dezenas e as unidades de cada lado.',
          '',
          'A soma está certa, mas faltam partes desde a linha de antes.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          [
            'Faço 32 + 14 = 46 e ponho um 0: 460.',
            'Somar os lados não dá a área. A área junta as partes do retângulo.',
          ],
          [
            'Faço também 30 × 4, mas o 2 × 10 não precisa.',
            'O corte faz 4 partes. O 2 × 10 também é um pedaço do retângulo.',
          ],
          ['Faço as 4 partes: 30 × 10, 30 × 4, 2 × 10 e 2 × 4.', ''],
        ],
      },
    },
    {
      prompt: 'Agora 37 por 22, sem nenhuma área pronta. Corte os lados.',
      config: {
        largura: 37,
        altura: 22,
        semAntecipar: true,
        cortesLargura: [
          [18, 19],
          [30, 7],
          [27, 10],
        ],
        cortesAltura: [
          [20, 2],
          [11, 11],
          [21, 1],
        ],
      },
      solution: {
        registro: [
          { certo: 600 },
          { certo: 140 },
          { certo: 60 },
          { certo: 14 },
          {
            certo: 814,
            erros: [
              { valor: 614, fala: 'Faltaram dois retângulos: 7 × 20 e 30 × 2.' },
              { valor: 214, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 674, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 754, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 800, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
        explanation: 'Isso! 600 + 140 + 60 + 14 = 814. Então 37 × 22 = 814.',
      },
      prever: {
        pergunta: '37 × 22 passa de 800?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 37 × 22',
        linhas: [
          '37 × 22: o 22 é 2 dezenas e 2 unidades.',
          'Pelas unidades: 37 × 2 = 74.',
          'Pelas dezenas do 22, que valem 2: 37 × 2 = 74.',
          'Resposta: 74 + 74 = 148.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: 22 = 20 + 2.',
          'Esta está certa: 37 × 2 = 74.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 0,
        cartoes: [
          ['As dezenas do 22 valem 20: 37 × 20 = 740. Então 740 + 74 = 814.', ''],
          [
            'As dezenas valem 20, então 37 + 20 = 57.',
            'Vale 20 vezes o 37, não 20 a mais: é uma multiplicação.',
          ],
          [
            'As dezenas do 22 valem 2 × 2 = 4: 37 × 4 = 148.',
            'O 2 da dezena vale 20, não 4. Confira: 37 × 22 é bem mais que 37 × 4.',
          ],
        ],
      },
    },
  ],

  // A38 · Dividir em etapas e interpretar o resto (aula_con_divisao, base C21).
  // Antes: 1125 ÷ 7 = 160, resto 5; momento 2: 950 ÷ 6, resto 2.
  // Agora: 2130 ÷ 7 = 304, resto 2 (a etapa dos grupos de 10 vale zero); momento 2: 862 ÷ 8 =
  // 107, resto 6 (a revisão é a da calculadora: 107,75 não dá resto 75). `semAntecipar`: a fala do
  // registro não diz o que sobrou, e o contador mostra as tiradas de cada tamanho, não o total.
  38: [
    {
      prompt: 'Qual é o resto de 2130 dividido por 7? Tire grupos de 7 do estoque.',
      config: { dividendo: 2130, divisor: 7, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 304,
            erros: [
              {
                valor: 2128,
                fala: '2128 é o que os grupos usaram. Aqui vai quantos grupos.',
              },
              {
                valor: 34,
                fala: 'Os 3 toques de 100 grupos valem 300. Confira as tiradas de cada tamanho.',
              },
              {
                valor: 340,
                fala: '340 grupos de 7 usariam 2380, mais que 2130. Confira as tiradas de cada tamanho.',
              },
              { valor: 7, fala: '7 é o tamanho do grupo. Aqui vai quantos grupos.' },
            ],
            outro: 'Confira: some os grupos de cada etapa.',
          },
          { certo: 2, outro: 'Confira: o resto é o que fica no estoque no fim.' },
        ],
        explanation: 'Isso! 2130 = 7 × 304 + 2. Sobram 2: o resto é 2, menor que 7.',
      },
      prever: {
        pergunta: '2130 ÷ 7: quantos algarismos tem o número de grupos?',
        opcoes: ['2', '3', '4'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 2130 ÷ 7',
        linhas: [
          '300 grupos de 7 usam 2100. Restam 30.',
          'Grupos de 10 não cabem em 30; pulo essa etapa.',
          '4 grupos de 7 usam 28. Restam 2.',
          'Resposta: 2130 = 7 × 34 + 2.',
        ],
        errada: 3,
        falasLinhas: [
          'Esta está certa: 7 × 300 = 2100, e 2130 − 2100 = 30.',
          'Esta está certa: 10 grupos de 7 usam 70, mais que 30.',
          'Esta está certa: 30 − 28 = 2.',
          '',
        ],
        pergunta: 'O que está errado na linha 4?',
        certo: 1,
        cartoes: [
          [
            'Nada: 3 e 4 são os grupos que ele tirou.',
            'O 3 vale 300 grupos. Confira: 7 × 34 = 238, longe de 2130.',
          ],
          ['São 300 + 4 = 304 grupos: 2130 = 7 × 304 + 2.', ''],
          [
            'O resto está errado: deveria ser 30.',
            'Em 30 ainda cabem grupos de 7. O resto tem de ser menor que 7.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora 862 dividido por 8. Tire os grupos e digite só o resto.',
      hints: ['Tire 100 grupos de 8, depois grupos de 10, depois de 1. O que sobra?'],
      config: { dividendo: 862, divisor: 8, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 6,
            erros: [
              { valor: 107, fala: '107 são os grupos. A pergunta é o resto.' },
              {
                valor: 2,
                fala: '2 é o último algarismo de 862, não o que sobra. Tire os grupos.',
              },
              { valor: 75, fala: 'O resto da divisão por 8 tem de ser menor que 8.' },
            ],
            outro: 'Confira: o resto é o que fica no estoque no fim.',
          },
        ],
        explanation: 'Isso! 862 = 8 × 107 + 6. O resto é 6, menor que 8.',
      },
      prever: {
        pergunta: '862 ÷ 8: o resto pode passar de 7?',
        opcoes: ['Pode', 'Não pode'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para 862 ÷ 8',
        linhas: [
          '862 ÷ 8: a pergunta é o resto.',
          'Na calculadora, 862 ÷ 8 = 107,75.',
          'O resto é o que vem depois da vírgula: 75.',
          'Resposta: o resto é 75.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são os dados da divisão.',
          'Esta está certa: 8 × 107,75 = 862.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'Nada: o que vem depois da vírgula é o que sobra.',
            'O resto da divisão por 8 tem de ser menor que 8. 75 não pode ser.',
          ],
          ['0,75 é parte de um grupo: 0,75 × 8 = 6. Então 862 = 8 × 107 + 6.', ''],
          [
            'O resto é o 7 depois da vírgula.',
            'Os algarismos depois da vírgula são pedaços de grupo, não peças que sobram.',
          ],
        ],
      },
    },
  ],
}
