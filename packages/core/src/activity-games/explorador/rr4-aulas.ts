import { AULAS_ARQUITETO_BASE } from '../aulas-arquiteto'
import { AULAS_VISIONARIO_BASE } from '../aulas-visionario'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { momentoDe, type PassoRea, realizador, temaRealizador } from './rr-comum'

/**
 * Os dois momentos das aulas do Realizador do grupo rr4 (aulas 53 a 68), que reaproveitam o
 * brinquedo do Visionário ou do Arquiteto: R53←V30, R54←V39, R55←V40, R56←V41, R57←A31, R58←V28,
 * R59←V29, R60←V42, R61←V32, R62←A23, R63←V31, R64←V24, R65←V25, R66←V26, R67←V33 e R68←V34.
 *
 * Os protótipos (`gen-aulas-rea/rNN.py`, canvas de 19/12/2026) são os de base com o mesmo
 * brinquedo, os mesmos números, a mesma 1ª fala, dica, "No vídeo:", plano e festa (conferido
 * linha a linha contra `gen-aulas-vis/vNN.py` e `gen-aulas-arq/aNN.py`); mudam só o tema (o do
 * módulo do Realizador), a previsão em R61 e R62 e o passo final: no lugar da fronteira (ou da
 * revisão, em R57 e R62), a situação nova (`SITUACAO`). Por isso nenhuma aula do grupo leva
 * `muda`: cada momento parte do momento de base e passa por `realizador` com o tema, a previsão
 * (`PREVER`) e a situação do protótipo. A fala da razão certa é a da festa (`explanation`).
 * Todas são aulas de 2 vídeos: o "Faça você" fica depois do vídeo 2 (M1 = o exemplo do vídeo 2,
 * M2 = dados trocados, como na base).
 */

const par = (
  aula: number,
  catalogo: AulasFaiscaDoGrupo,
  aulaBase: number,
  [m1, m2]: readonly [PassoRea, PassoRea],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  realizador(momentoDe(catalogo, aulaBase, 1), temaRealizador(aula), m1),
  realizador(momentoDe(catalogo, aulaBase, 2), temaRealizador(aula), m2),
]

export const RR4_AULAS: AulasFaiscaDoGrupo = {
  // R53 ← V30 · Os dois aros: 13, 11 e 3 nos dois → 21; 15, 12 e 5 → 22.
  53: par(53, AULAS_VISIONARIO_BASE, 30, [
    {
      prever: {
        perg: 'Quem usa pelo menos um: dá 13 + 11 = 24?',
        ops: ['Dá 24', 'Dá menos'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa equipe, 9 pessoas falam inglês, 7 falam espanhol e 4 falam as duas línguas. Quantas falam pelo menos uma das duas?',
        metodos: [
          {
            t: 'Somar e tirar quem foi contado duas vezes',
            fala: 'É a mesma matemática da aula: 9 + 7 − 4 = 12. Quem fala as duas conta uma vez só.',
          },
          {
            t: 'Somar os dois grupos: 9 + 7 = 16',
            fala: '16 conta duas vezes as 4 pessoas que falam as duas línguas.',
          },
          {
            t: 'Perguntar no grupo do trabalho',
            fala: 'Faz sentido na vida, mas não responde: a pergunta pede a conta com 9, 7 e 4.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante que são 12 pessoas?',
        razoes: [
          {
            t: 'Porque 12 é menor que 16.',
            porque: 'Ser menor não basta: 11 também é, e a conta 9 + 7 − 4 dá 12, não 11.',
          },
          {
            t: 'Porque sempre se tira o menor número dos dados.',
            porque: 'Sai quem está nos dois grupos, não o menor. Com 9, 7 e 0 nos dois, são 16.',
          },
          { t: 'Só inglês 5, as duas 4, só espanhol 3: 5 + 4 + 3 = 12.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'Agora 15, 12 e 5 nos dois. O total passa de 27?',
        ops: ['Passa', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Num mutirão de documentos, 30 pessoas tiraram RG, 18 tiraram CPF e 10 tiraram os dois. Quantas pessoas foram atendidas?',
        metodos: [
          {
            t: 'Contar as senhas distribuídas no dia',
            fala: 'Faz sentido na vida, mas não responde: as senhas não estão nos dados. Os dados são 30, 18 e 10.',
          },
          {
            t: 'Somar e tirar uma vez os 10: 30 + 18 − 10',
            fala: 'É a mesma matemática da aula: 30 + 18 − 10 = 38. Quem tirou os dois conta uma vez.',
          },
          {
            t: 'Tirar os 10 duas vezes: 30 + 18 − 10 − 10',
            fala: 'Dá 28 e apaga quem tirou os dois documentos: essas 10 pessoas também foram atendidas.',
          },
        ],
        metodoCerto: 1,
        perg: 'Por que dá para confiar em 38?',
        razoes: [
          { t: 'Só RG 20, os dois 10, só CPF 8: 20 + 10 + 8 = 38.', porque: '' },
          {
            t: 'Porque o total passa do maior grupo, 30.',
            porque: 'Passar de 30 não basta: 48 também passa, e conta 10 pessoas duas vezes.',
          },
          {
            t: 'Porque 38 é a soma menos alguma coisa.',
            porque: 'Não serve tirar qualquer coisa: só sai quem foi contado duas vezes, os 10.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // R54 ← V39 · O quadro das trocas: 4006 − 1756 = 2250; 3005 − 1248 = 1757.
  54: par(54, AULAS_VISIONARIO_BASE, 39, [
    {
      prever: { perg: '4006 − 1756 dá mais ou menos que 2000?', ops: ['Mais', 'Menos'], certo: 0 },
      situacao: {
        contexto:
          'Você tinha R$ 2.005 na conta e pagou um aluguel de R$ 1.380. Quanto sobrou? Confira antes de anotar.',
        metodos: [
          {
            t: 'Tirar o menor do maior em cada ordem',
            fala: 'Dá 1.385: nas dezenas, 0 − 8 virou 8 − 0. Quando falta, é preciso trocar.',
          },
          {
            t: 'Olhar o saldo no aplicativo do banco',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é fazer e conferir a conta.',
          },
          {
            t: 'Trocar quando falta e conferir somando',
            fala: 'É a mesma matemática da aula: 2.005 − 1.380 = 625, e 625 + 1.380 volta a 2.005.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante que sobraram R$ 625?',
        razoes: [
          {
            t: 'Porque 625 é menor que 1.380.',
            porque: 'Ser menor não prova: 525 também é, e 525 + 1.380 = 1.905, não 2.005.',
          },
          { t: '625 + 1.380 = 2.005: a soma de volta reconstrói o saldo.', porque: '' },
          {
            t: 'Porque as trocas sempre diminuem o resultado.',
            porque: 'A troca não muda o valor: 1 centena vale o mesmo que 10 dezenas.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: { perg: '3005 − 1248 vai precisar de troca?', ops: ['Vai', 'Não vai'], certo: 0 },
      situacao: {
        contexto:
          'Uma obra recebeu 3.000 tijolos e já usou 1.465. Quantos tijolos restam no canteiro?',
        metodos: [
          {
            t: 'Trocar a partir do milhar e conferir somando',
            fala: 'É a mesma matemática da aula: 3.000 − 1.465 = 1.535, e 1.535 + 1.465 = 3.000.',
          },
          {
            t: 'Calcular no olho, pelo tamanho da pilha',
            fala: 'Faz sentido na vida, mas não responde: a pilha dá uma ideia, não o número exato.',
          },
          {
            t: 'Pôr 0 onde não dá para tirar',
            fala: 'Dá 2.000 e esquece as trocas: 0 − 5 não é 0. Troque 1 milhar e desça até as unidades.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que dá para confiar em 1.535?',
        razoes: [
          {
            t: 'Porque 1.535 fica perto da metade de 3.000.',
            porque: 'Perto não prova: 1.500 também fica, e 1.500 + 1.465 = 2.965, não 3.000.',
          },
          {
            t: 'Porque sempre se tira o menor algarismo do maior.',
            porque:
              'Assim 0 − 5 vira 5 − 0 e o resultado erra. Quando falta, troca-se da ordem de cima.',
          },
          { t: '1.535 + 1.465 = 3.000: somar o que saiu reconstrói o total.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // R55 ← V40 · O retângulo dos produtos: 26 × 15 = 390; 34 × 12 = 408.
  55: par(55, AULAS_VISIONARIO_BASE, 40, [
    {
      prever: { perg: '26 × 15 passa de 300?', ops: ['Passa', 'Não passa'], certo: 0 },
      situacao: {
        contexto:
          'Uma laje retangular mede 13 m por 12 m. Quantos metros quadrados de piso é preciso comprar para cobri-la?',
        metodos: [
          {
            t: 'Só dezena com dezena e unidade com unidade',
            fala: '10 × 10 + 3 × 2 = 106 esquece 2 partes: 10 × 2 e 3 × 10. São 4 áreas.',
          },
          {
            t: 'Cortar em 4 partes e somar as áreas',
            fala: 'É a mesma matemática da aula: 100 + 20 + 30 + 6 = 156 m² de piso.',
          },
          {
            t: 'Pedir o que o vendedor sugerir',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é a área, com 13 e 12.',
          },
        ],
        metodoCerto: 1,
        perg: 'O que garante que são 156 m²?',
        razoes: [
          { t: 'Cada parte da laje entra uma vez: 100 + 20 + 30 + 6 cobre tudo.', porque: '' },
          {
            t: 'Porque 156 passa de 13 + 12.',
            porque: 'Passar não prova: 106 também passa de 25, e faltam 2 partes da laje.',
          },
          {
            t: 'Porque basta multiplicar dezena com dezena.',
            porque: '10 × 10 = 100 cobre só um pedaço: a laje 13 × 12 tem mais 3 partes.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: { perg: '34 × 12 passa de 400?', ops: ['Passa', 'Não passa'], certo: 0 },
      situacao: {
        contexto: 'Uma TV vai ser paga em 12 parcelas de R$ 45. Qual é o total pago?',
        metodos: [
          {
            t: 'Arredondar para R$ 50 e ver no que dá',
            fala: 'Faz sentido na vida, mas não responde: 50 × 12 = 600 é estimativa, não o total.',
          },
          {
            t: '45 × 1 + 45 × 2 = 135',
            fala: 'O 1 do 12 vale 10: a linha é 45 × 10 = 450, não 45.',
          },
          {
            t: 'Decompor 12 em 10 + 2: 45 × 10 + 45 × 2',
            fala: 'É a mesma matemática da aula: 450 + 90 = 540. O total é R$ 540.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que dá para confiar em R$ 540?',
        razoes: [
          {
            t: 'Porque 540 termina em 0, como 450.',
            porque: 'Terminar em 0 não prova: 530 também termina, e 530 não é 45 × 12.',
          },
          { t: '12 parcelas são 10 + 2: 450 + 90 conta cada parcela uma vez.', porque: '' },
          {
            t: 'Porque 540 fica perto de 50 × 12 = 600.',
            porque:
              'Perto não basta: 560 também fica. A estimativa só confere a ordem de grandeza.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R56 ← V41 · Dividir em etapas: 1125 ÷ 7 → 160, resto 5; 950 ÷ 6 → resto 2.
  56: par(56, AULAS_VISIONARIO_BASE, 41, [
    {
      prever: {
        perg: '1125 ÷ 7: dá mais de 100 grupos?',
        ops: ['Mais de 100', 'Menos de 100'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um evento tem 230 convidados, e cada mesa tem 8 lugares. Quantas mesas é preciso montar para todos sentarem?',
        metodos: [
          {
            t: 'Só o quociente: 28 mesas',
            fala: '8 × 28 = 224: sobram 6 convidados sem lugar. O resto também precisa de mesa.',
          },
          {
            t: 'Montar mesas até o salão encher',
            fala: 'Faz sentido na festa, mas não responde: a pergunta é quantas mesas os 230 pedem.',
          },
          {
            t: 'Grupos de 8, e decidir o que fazer com o resto',
            fala: 'É a mesma matemática da aula: 230 = 8 × 28 + 6. Os 6 de fora pedem mais uma: 29 mesas.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante que são 29 mesas?',
        razoes: [
          {
            t: 'Sempre se arredonda a divisão para cima.',
            porque:
              'Nem sempre: com R$ 230 e vales de R$ 8, só dá para comprar 28. O contexto decide.',
          },
          {
            t: '230 = 8 × 28 + 6: as 28 mesas lotam, e os 6 que sobram pedem mais uma.',
            porque: '',
          },
          {
            t: 'O resto 6 é maior que a metade de 8.',
            porque: 'Com resto 1, essa pessoa também precisaria de mesa. Não é o tamanho do resto.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: { perg: '950 ÷ 6: o resto pode ser 6?', ops: ['Pode', 'Não pode'], certo: 1 },
      situacao: {
        contexto:
          'Um turno de 500 minutos é dividido em blocos de 45 minutos de trabalho. Quantos minutos sobram depois dos blocos completos?',
        metodos: [
          {
            t: 'Tirar blocos de 45 e ver o que sobra',
            fala: 'É a mesma matemática da aula: 500 = 45 × 11 + 5. Sobram 5 minutos.',
          },
          {
            t: 'Ler o resto na vírgula: 11,1 → 1 minuto',
            fala: '500 ÷ 45 = 11,1…: a parte depois da vírgula não é o resto em minutos.',
          },
          {
            t: 'Deixar um intervalo maior no fim',
            fala: 'Faz sentido na escala, mas não responde: a pergunta é quantos minutos sobram.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que dá para confiar nos 5 minutos?',
        razoes: [
          {
            t: 'O resto é o último algarismo de 500.',
            porque:
              'O último algarismo de 500 é 0, e sobram 5. O resto vem da divisão, não do número.',
          },
          {
            t: 'Num turno longo, o resto pode passar de 45.',
            porque:
              'Se sobrassem 45 ou mais, caberia mais um bloco. O resto é sempre menor que 45.',
          },
          { t: '45 × 11 + 5 = 500 reconstrói o turno, e 5 é menor que 45.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // R57 ← A31 · Triângulos no polígono: 9 lados → 7 triângulos, 1260°; 7 lados → 900°.
  57: par(57, AULAS_ARQUITETO_BASE, 31, [
    {
      prever: {
        perg: 'De um canto do polígono de 9 lados saem quantos triângulos?',
        ops: ['9', '7', '6'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um mestre de obras confere a planta de um quiosque de 8 lados. Quanto devem somar os 8 cantos internos?',
        metodos: [
          {
            t: 'Um triângulo por lado: 8 × 180°',
            fala: '8 × 180 = 1440 conta um triângulo por lado. De um canto, saem 2 triângulos a menos.',
          },
          {
            t: '8 − 2 = 6 triângulos: 6 × 180°',
            fala: 'É a mesma matemática da aula: de um canto saem 6 triângulos. 6 × 180 = 1080°.',
          },
          {
            t: 'Medir cada canto no papel e somar',
            fala: 'Faz sentido na obra, mas a medida no papel tem erro: a conta diz quanto a soma tem que dar.',
          },
        ],
        metodoCerto: 1,
        perg: 'Por que a soma tem que dar 1080°?',
        razoes: [
          {
            t: 'Cada canto de um quiosque mede 135°.',
            porque:
              'Só se os 8 cantos forem iguais. A soma 1080° vale para qualquer quiosque convexo de 8 lados.',
          },
          {
            t: 'Cada lado a mais soma 90° ao polígono.',
            porque: 'Do quadrado (360°) ao pentágono (540°), um lado a mais somou 180°, não 90°.',
          },
          { t: 'De um canto, as diagonais cortam o quiosque em 6 triângulos de 180°.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'Com 7 lados, a soma é menor que 1260?',
        ops: ['Menor', 'Igual', 'Maior'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Num mosaico, os cantos internos de uma peça somam 900°. Quantos lados tem essa peça?',
        metodos: [
          {
            t: '900 ÷ 180 = 5 lados',
            fala: '900 ÷ 180 = 5 conta os triângulos. A peça tem 2 lados a mais que triângulos.',
          },
          {
            t: 'Olhar uma peça parecida e contar',
            fala: 'Faz sentido na oficina, mas não responde: a pergunta é o que a soma 900° garante.',
          },
          {
            t: '900 ÷ 180 = 5 triângulos; lados: 5 + 2',
            fala: 'É a mesma matemática da aula: 5 triângulos saem de um polígono de 7 lados.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante que são 7 lados?',
        razoes: [
          { t: 'Com n lados saem n − 2 triângulos: 7 − 2 = 5, e 5 × 180 = 900.', porque: '' },
          {
            t: 'Cada lado soma 180° ao polígono.',
            porque:
              'Então 7 lados dariam 1260°. São os triângulos que valem 180°, e há 2 a menos que lados.',
          },
          {
            t: 'Peças de mosaico costumam ter 7 lados.',
            porque: 'Muitas têm 4 ou 6 lados: 6 lados somariam 720°. É a soma 900° que garante 7.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // R58 ← V28 · A medida do meio: 13, 6, 8 → mediana 8; o 13 vira 31 → mediana 8, média 15.
  58: par(58, AULAS_VISIONARIO_BASE, 28, [
    {
      prever: {
        perg: 'A mediana vai ser um dos três números?',
        ops: ['Sim, um deles', 'Outro número'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Em 5 dias, você gastou de ônibus R$ 12, R$ 9, R$ 4, R$ 30 e R$ 7. Qual é o gasto mediano por dia?',
        metodos: [
          {
            t: 'O do meio da lista, como veio: R$ 4',
            fala: 'R$ 4 está no meio só na ordem dos dias. Antes, ponha os valores em ordem.',
          },
          {
            t: 'Usar o que costuma gastar por dia',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é a mediana destes 5 dias.',
          },
          {
            t: 'Pôr em ordem e pegar o do meio',
            fala: 'É a mesma matemática da aula: 4, 7, 9, 12, 30. O do meio é R$ 9.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante que a mediana é R$ 9?',
        razoes: [
          { t: 'Em ordem, há 2 valores abaixo de 9 e 2 acima: 9 é o central.', porque: '' },
          {
            t: 'R$ 9 é a média dos 5 dias.',
            porque: 'A média é 62 ÷ 5 = 12,40. A mediana é o valor do meio, em ordem.',
          },
          {
            t: 'O 9 é o valor que mais se repete.',
            porque: 'Nenhum valor se repete aqui; isso seria a moda. A mediana vem da ordem.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'Se o 13 virar 31, o que muda mais?',
        ops: ['A mediana', 'A média'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa loja, os 5 salários são R$ 2000, 2100, 2200, 2300 e 11400 (o do dono). Qual medida mostra melhor o salário típico?',
        metodos: [
          {
            t: 'A mediana: R$ 2200',
            fala: 'É a mesma matemática da aula: em ordem, o do meio é 2200. O salário alto quase não mexe nela.',
          },
          {
            t: 'A média: R$ 4000',
            fala: '20000 ÷ 5 = 4000: o salário do dono puxa a média. Ninguém da equipe ganha isso.',
          },
          {
            t: 'Perguntar a um funcionário quanto ganha',
            fala: 'Faz sentido na vida, mas não responde: um só salário não resume os 5.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que a mediana serve melhor aqui?',
        razoes: [
          {
            t: 'A mediana é sempre maior que a média.',
            porque: 'Aqui é menor: 2200 contra 4000. Sem o salário alto, as duas ficam perto.',
          },
          {
            t: 'A média dá número quebrado.',
            porque: 'A média deu 4000, redondo. O problema é o valor extremo, não a conta.',
          },
          { t: 'Um valor extremo puxa a média, mas o do meio continua no meio: 2200.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // R59 ← V29 · Soma e diferença: soma 11, diferença 1 → 6; soma 14, diferença 4 → 9.
  59: par(59, AULAS_VISIONARIO_BASE, 29, [
    {
      prever: {
        perg: 'Soma 11, diferença 1: os dois números são quase iguais?',
        ops: ['Quase iguais', 'Bem diferentes'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Duas caixas de uma mudança pesam juntas 11 kg, e uma tem 1 kg a mais que a outra. Quanto pesa a mais pesada?',
        metodos: [
          {
            t: 'Dividir 11 por 2: 5,5 kg',
            fala: '5,5 e 5,5 têm diferença 0, não 1. Falta usar a segunda condição.',
          },
          {
            t: 'Levantar as duas e sentir o peso',
            fala: 'Faz sentido na vida, mas não responde: a pergunta pede o peso exato.',
          },
          {
            t: 'Tirar 1, dividir por 2 e devolver o 1',
            fala: 'É a mesma matemática da aula: 11 − 1 = 10, metade 5, mais 1: 6 kg.',
          },
        ],
        metodoCerto: 2,
        perg: 'Como saber que 6 kg está certo?',
        razoes: [
          {
            t: 'Voltando ao enunciado: 6 + 5 = 11 e 6 − 5 = 1. As duas condições batem.',
            porque: '',
          },
          {
            t: 'Porque a mais pesada é sempre a metade mais um pouco.',
            porque: 'Isso não dá o valor: 7 kg também é, e 7 e 4 têm diferença 3, não 1.',
          },
          {
            t: 'Porque 6 é um número inteiro.',
            porque: 'Ser inteiro não prova: 8 e 3 também somam 11, mas a diferença é 5.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'Soma 14, diferença 4. O maior passa de 7?',
        ops: ['Passa', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma corrida de 14 km foi feita em duas etapas, e a primeira teve 4 km a mais que a segunda. Quantos km teve a primeira?',
        metodos: [
          {
            t: 'Tirar 4, dividir por 2 e somar 4',
            fala: 'É a mesma matemática da aula: 14 − 4 = 10, metade 5, mais 4: 9 km.',
          },
          {
            t: 'Dividir 14 por 2: 7 km',
            fala: '7 e 7 têm diferença 0, não 4. Metade da soma só serve sem diferença.',
          },
          {
            t: 'Olhar o relógio de corrida',
            fala: 'Faz sentido na vida, mas não responde: a pergunta pede os km da primeira etapa.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante os 9 km?',
        razoes: [
          {
            t: 'Porque 9 é mais que a metade de 14.',
            porque: '8 também é, e 8 e 6 têm diferença 2, não 4. Só conferir as condições garante.',
          },
          { t: 'Conferindo: 9 + 5 = 14 e 9 − 5 = 4. Soma e diferença batem.', porque: '' },
          {
            t: 'Porque 14 é par, então a conta sempre fecha.',
            porque: 'Ser par não basta: soma 14 e diferença 3 dariam 8,5 e 5,5.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R60 ← V42 · O quadrado mágico: 1 a 9 → cada linha 15; 2 a 10 → 18.
  60: par(60, AULAS_VISIONARIO_BASE, 42, [
    {
      prever: {
        perg: 'De 1 a 9, sem repetir, em três linhas de mesma soma. Cada linha passa de 10?',
        ops: ['Passa', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          '9 volumes de 1 a 9 kg, um de cada peso, vão em 3 viagens com o mesmo peso. Quantos kg leva cada viagem?',
        metodos: [
          {
            t: 'Somar 1 a 9 = 45 e dividir por 3',
            fala: 'É a mesma matemática da aula: 45 ÷ 3 = 15 kg em cada viagem.',
          },
          {
            t: 'Dividir 9 por 3: 3 kg em cada',
            fala: '9 ÷ 3 reparte a quantidade de volumes, não o peso. O peso todo é 1 + 2 + … + 9.',
          },
          {
            t: 'Encher cada viagem até onde couber',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o peso igual de cada viagem.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que 45 ÷ 3 dá o peso certo?',
        razoes: [
          {
            t: 'Porque cada viagem leva 3 volumes de 5 kg.',
            porque: 'Não há volumes de 5 kg repetidos: são 1, 2, …, 9 kg, um de cada.',
          },
          {
            t: 'Porque o volume mais pesado tem 9 kg.',
            porque: 'O 9 não decide: com volumes de 2 a 10 kg, cada viagem leva 18, não 10.',
          },
          { t: 'As 3 viagens levam juntas os 45 kg, em partes iguais: 3 × 15 = 45.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'Com 2 a 10, cada número cresceu 1. A soma de cada linha cresce quanto?',
        ops: ['1', '3', '9'],
        certo: 1,
      },
      situacao: {
        contexto:
          '9 tarefas de 2 a 10 minutos, uma de cada duração, vão ser divididas igualmente entre 3 turnos. Quantos minutos cada turno pega?',
        metodos: [
          {
            t: 'Usar 15, como no caso de 1 a 9',
            fala: '15 vinha do total 45. De 2 a 10 o total muda: some de novo.',
          },
          {
            t: 'Dar as tarefas longas a quem é rápido',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o tempo igual de cada turno.',
          },
          {
            t: 'Somar 2 a 10 = 54 e dividir por 3',
            fala: 'É a mesma matemática da aula: 54 ÷ 3 = 18 minutos por turno.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante os 18 minutos?',
        razoes: [
          { t: 'Os 3 turnos dividem o total, 54 min, em partes iguais: 3 × 18 = 54.', porque: '' },
          {
            t: 'Cada tarefa cresceu 1 minuto, então o turno também.',
            porque: 'Cada turno tem 3 tarefas: cresce 3, de 15 para 18. Crescer 1 daria 16.',
          },
          {
            t: 'Porque 10 + 8 = 18.',
            porque: 'Bate por acaso: o 8 não vem dos dados. Os 18 vêm de 54 ÷ 3.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // R61 ← V32 · A máquina: × 2, + 5, saiu 17 → 6; + 3, × 3, saiu 33 → 8.
  61: par(61, AULAS_VISIONARIO_BASE, 32, [
    {
      prever: {
        perg: 'A máquina dobra e soma 5. Saiu 17. A entrada passa de 10?',
        ops: ['Passa de 10', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma loja somou R$ 10 de frete ao preço e depois deu 20% de desconto no total. Você pagou R$ 80. Qual era o preço?',
        metodos: [
          {
            t: 'Tirar o frete primeiro: 80 − 10 = 70',
            fala: 'Isso desfaz na mesma ordem. O desconto veio por último: desfaça ele primeiro.',
          },
          {
            t: 'Desfazer do último ao primeiro: ÷ 0,8 e − 10',
            fala: 'É a mesma ideia da aula: 80 ÷ 0,8 = 100, depois 100 − 10 = 90. O preço era R$ 90.',
          },
          {
            t: 'Procurar o preço na nota',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é desfazer as contas da loja.',
          },
        ],
        metodoCerto: 1,
        perg: 'Como saber que R$ 90 está certo?',
        razoes: [
          { t: 'Refazendo para a frente: 90 + 10 = 100, e 80% de 100 = 80.', porque: '' },
          {
            t: 'Frete e desconto se cancelam, então tanto faz a ordem.',
            porque: 'Não se cancelam: na outra ordem dá 70 ÷ 0,8 = 87,50, e não 90.',
          },
          {
            t: '90 é um preço comum de loja.',
            porque:
              'Preço comum não confere nada: o que confere é refazer as contas e chegar a 80.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'Agora a soma vem antes: + 3 e depois × 3. Ainda se desfaz do último para o primeiro?',
        ops: ['Sim, do último', 'Não: agora do primeiro'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Você tem 30 m de cabo azul e 18 m de vermelho e quer cortar pedaços iguais, do maior tamanho possível, sem sobra. Qual o tamanho?',
        metodos: [
          {
            t: 'Trocar o par pelo menor e o resto, até dar 0',
            fala: 'É a mesma ideia da aula: 30 e 18 → 18 e 12 → 12 e 6 → 6 e 0. Pedaços de 6 m.',
          },
          {
            t: 'Fazer 30 − 18 = 12 m',
            fala: '12 m não divide os 18 m: sobram 6. Esse é só o 1º passo; falta seguir até a parada.',
          },
          {
            t: 'Cortar de 1 em 1 metro, por garantia',
            fala: 'Faz sentido na vida, mas não responde: a pergunta pede o maior pedaço sem sobra.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que o procedimento para no 6?',
        razoes: [
          {
            t: '6 é o menor número do par.',
            porque: 'Menor não basta: no par 18 e 12, o 12 era o menor e ainda deixava resto.',
          },
          {
            t: '6 é o primeiro número par que aparece.',
            porque: '18 e 12 também são pares. O que para é o resto 0: 12 ÷ 6 sai exato.',
          },
          { t: 'O resto deu 0: 6 divide 12, e cada troca guarda os divisores comuns.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // R62 ← A23 · O lado do quadrado: 144 → lado 12; 196 → 14.
  62: par(62, AULAS_ARQUITETO_BASE, 23, [
    {
      prever: {
        perg: 'Um quadrado com 144 quadradinhos. O lado vai ficar entre 10 e 15?',
        ops: ['Entre 10 e 15', 'Acima de 15'],
        certo: 0,
      },
      situacao: {
        contexto: 'Uma horta quadrada tem 81 m². Quantos metros de cerca vão em cada lado dela?',
        metodos: [
          {
            t: 'Dividir a área por 2: 81 ÷ 2',
            fala: '81 ÷ 2 = 40,5 é a metade, não o lado: 40,5 × 40,5 passa de 1.600.',
          },
          {
            t: 'Achar o número que vezes ele mesmo dá 81',
            fala: 'É a mesma matemática da aula: 9 × 9 = 81. Cada lado tem 9 m.',
          },
          {
            t: 'Medir o terreno com a trena',
            fala: 'Faz sentido na vida, mas não responde: com a área dada, a conta acha o lado.',
          },
        ],
        metodoCerto: 1,
        perg: 'O que garante os 9 m?',
        razoes: [
          { t: '9 × 9 = 81, e um lado não é negativo: a raiz principal é 9.', porque: '' },
          {
            t: '81 termina em 1, e toda raiz assim termina em 9.',
            porque: 'Regra inventada: 121 também termina em 1, e a raiz dele é 11.',
          },
          {
            t: '−9 × −9 também dá 81, então tanto faz.',
            porque: 'Dá 81, mas um lado não mede −9 m: a raiz principal é a não negativa.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'De 144 para 196 quadradinhos. O lado ganha quantas fileiras?',
        ops: ['1', '2', '52'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma tela mede 48 cm por 36 cm. A diagonal é √(48² + 36²) = √3600. Quantos centímetros tem a diagonal?',
        metodos: [
          {
            t: 'Achar o número que vezes ele mesmo dá 3600',
            fala: 'É a mesma matemática da aula: 60 × 60 = 3600. A diagonal tem 60 cm.',
          },
          {
            t: 'Tirar a raiz de cada parte: 48 + 36 = 84',
            fala: 'A raiz não se distribui na soma: 84 × 84 = 7056, e não 3600.',
          },
          {
            t: 'Confiar no tamanho escrito na caixa',
            fala: 'Faz sentido na vida, mas não responde: a conta dá a medida exata.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que dá para confiar nos 60 cm?',
        razoes: [
          {
            t: 'A raiz de uma soma é a soma das raízes.',
            porque: 'Regra inventada: √(9 + 16) = √25 = 5, e não 3 + 4 = 7.',
          },
          {
            t: '3600 fica entre 50 × 50 e 70 × 70, e 60 é o meio.',
            porque: 'Estar no meio não prova: 65 também está entre eles, e 65 × 65 = 4225.',
          },
          { t: '60 × 60 = 3600 exato, e uma medida não é negativa.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // R63 ← V31 · Duas relações em barras: 28 e 17 → 11 e 6; 34 e 21 → 13 e 8.
  63: par(63, AULAS_VISIONARIO_BASE, 31, [
    {
      prever: {
        perg: 'Tirando a 2ª barra da 1ª, o que sobra?',
        ops: ['1 inteiro', '1 reduzido', 'Nada'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma corrida de app cobra uma taxa fixa mais um valor por km. 8 km saíram por R$ 26 e 5 km, por R$ 17. Quanto custa cada km?',
        metodos: [
          {
            t: 'Dividir 26 por 8',
            fala: '26 ÷ 8 = 3,25 põe a taxa dentro do km. Com 17 ÷ 5 daria 3,40: não bate.',
          },
          {
            t: 'Tirar uma corrida da outra',
            fala: 'É a mesma matemática da aula: a taxa some, e 3 km custam 26 − 17 = 9. Cada km, R$ 3.',
          },
          {
            t: 'Ver no app quanto costuma dar',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o preço de 1 km nestas corridas.',
          },
        ],
        metodoCerto: 1,
        perg: 'O que garante que o km custa R$ 3?',
        razoes: [
          {
            t: 'Porque R$ 3 é um preço comum de km.',
            porque: 'Costume não prova: com 8 km a R$ 26 e 5 km a R$ 17, quem decide é a conta.',
          },
          {
            t: 'Porque 26 dividido por 8 dá perto de 3.',
            porque: '26 ÷ 8 = 3,25 e 17 ÷ 5 = 3,40: dividir mistura a taxa. Ficar perto foi acaso.',
          },
          {
            t: 'A taxa igual some na diferença: 3 km = R$ 9. E a taxa dá R$ 2 nas duas.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'Agora 34 e 21. A conta 34 − 21 ainda dá o inteiro?',
        ops: ['Ainda dá', 'Não dá mais'],
        certo: 0,
      },
      situacao: {
        contexto:
          'As contas de luz e de água somam R$ 250, e a de luz é R$ 70 mais cara que a de água. Quanto é a conta de luz?',
        metodos: [
          {
            t: 'Usar o valor do mês passado',
            fala: 'Faz sentido na vida, mas não responde: as contas deste mês têm outros valores.',
          },
          {
            t: 'Dividir 250 por 2: R$ 125 cada',
            fala: '125 e 125 não têm R$ 70 de diferença: a 2ª condição falha.',
          },
          {
            t: 'Juntar as duas condições',
            fala: 'É a mesma matemática da aula: luz + água = 250 e luz − água = 70 dão 2 × luz = 320. Luz: R$ 160.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que dá para confiar na resposta?',
        razoes: [
          {
            t: 'Porque a luz costuma ser a conta mais cara.',
            porque:
              'Ser a mais cara não fixa o valor: 140 e 110 também, e a diferença é 30, não 70.',
          },
          { t: '160 + 90 = 250 e 160 − 90 = 70: o par vale nas duas condições.', porque: '' },
          {
            t: 'Porque 160 é um número redondo.',
            porque: '150 também é redondo e falha: 150 + 100 = 250, mas 150 − 100 = 50, não 70.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R64 ← V24 · Escolhas que revelam a regra: f(1) = 6 → f(5) = 30; f(1) = 7 → f(4) = 28.
  64: par(64, AULAS_VISIONARIO_BASE, 24, [
    {
      prever: {
        perg: 'f(1) = 6. Quanto você acha que vale f(5)?',
        ops: ['6 + 5 = 11', '5 × 6 = 30', 'Não dá para saber'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa gráfica, a tinta de 2 pedidos juntos é a soma da tinta de cada um. 3 caixas de folhetos gastam 12 ml. Quanto gastam 5 caixas?',
        metodos: [
          {
            t: 'Somar 2 ao 12: são 2 caixas a mais',
            fala: '12 + 2 = 14 soma caixas com mililitros. 2 caixas gastam 2 × 4 = 8 ml, não 2.',
          },
          {
            t: 'Achar 1 caixa e juntar 5 vezes',
            fala: 'É a mesma matemática da aula: 3 caixas = 12 ml, então 1 caixa = 4 ml. 5 caixas = 20 ml.',
          },
          {
            t: 'Comprar um cartucho a mais, por garantia',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quanto 5 caixas gastam.',
          },
        ],
        metodoCerto: 1,
        perg: 'O que garante os 20 ml?',
        razoes: [
          {
            t: 'Juntar pedidos soma a tinta: 5 caixas são 1 + 1 + 1 + 1 + 1, de 4 ml cada.',
            porque: '',
          },
          {
            t: 'Porque mais caixas sempre gastam mais tinta.',
            porque: 'Gastar mais não diz quanto: 14 ml também é mais que 12, e está errado.',
          },
          {
            t: 'Porque toda gráfica gasta 4 ml por caixa.',
            porque:
              'Os 4 ml saíram destes dados: 12 ÷ 3. Com outro folheto, o gasto por caixa muda.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'Agora f(1) vira 7 e o alvo é f(4). Como fica f(4)?',
        ops: ['4 × 7 = 28', '7 + 4 = 11', '4 × 6 = 24'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um estacionamento cobra R$ 5 de entrada mais R$ 3 por hora. 2 horas custam R$ 11. Quanto custam 4 horas?',
        metodos: [
          {
            t: 'Dobrar: 2 × R$ 11 = R$ 22',
            fala: 'Dobrar cobra a entrada 2 vezes: 22 = 5 + 5 + 12. A entrada é uma só.',
          },
          {
            t: 'Pagar e ver no comprovante',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quanto vai custar antes de pagar.',
          },
          {
            t: 'Separar a entrada e somar só as horas',
            fala: 'É a mesma matemática da aula: só as horas somam, 4 × 3 = 12. Com a entrada, R$ 17.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que R$ 17, e não R$ 22?',
        razoes: [
          {
            t: 'Porque estacionamento sempre dá desconto.',
            porque: 'Não é desconto: 1 hora custa 5 + 3 = R$ 8, mais que a metade de 11.',
          },
          { t: 'Só a parte por hora soma: 4 h = 2 h + 2 h. A entrada é paga uma vez.', porque: '' },
          {
            t: 'Porque 17 é ímpar, como 11.',
            porque: '3 horas custam 5 + 9 = R$ 14, que é par: ser ímpar ou par não decide.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R65 ← V25 · A reta fura o plano: 6t = 36 → t = 6; plano 24 → t = 4.
  65: par(65, AULAS_VISIONARIO_BASE, 25, [
    {
      prever: {
        perg: 'O t que leva P ao plano x + y + z = 36 é:',
        ops: ['t = 36', 'Menor que 36', 'Maior que 36'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa vaquinha, 3 colegas depositam por semana R$ 10, R$ 20 e R$ 30. Em quantas semanas o total chega a R$ 360?',
        metodos: [
          {
            t: 'Dividir 360 por 30, o maior depósito',
            fala: '360 ÷ 30 = 12 olha um depósito só. Os três entram juntos: R$ 60 por semana.',
          },
          {
            t: 'Esperar e ir olhando o saldo',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas semanas, antes de começar.',
          },
          {
            t: 'Escrever o total da semana t e igualar a 360',
            fala: 'É a mesma matemática da aula: 10t + 20t + 30t = 60t = 360. São 6 semanas.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante as 6 semanas?',
        razoes: [
          { t: 'Em 6 semanas: 60 + 120 + 180 = 360. A conta fecha.', porque: '' },
          {
            t: 'Porque dividir por 60 sempre dá semanas inteiras.',
            porque: 'Nem sempre: com meta de R$ 390, 390 ÷ 60 = 6,5. Aqui deu inteiro.',
          },
          {
            t: 'Porque o maior depósito, R$ 30, manda na conta.',
            porque: 'Só com os R$ 30 seriam 12 semanas. Os três juntos chegam em 6.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'Agora o plano é x + y + z = 24. O t fica:',
        ops: ['Menor que 6', 'Igual a 6', 'Maior que 6'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Dois ônibus saem da mesma rodoviária em sentidos opostos, a 50 km/h e a 70 km/h. Em quantas horas ficam a 480 km um do outro?',
        metodos: [
          {
            t: 'Somar o que os dois andam em t horas',
            fala: 'É a mesma matemática da aula: 50t + 70t = 120t = 480. São 4 horas.',
          },
          {
            t: 'Dividir 480 por 70, o mais rápido',
            fala: '480 ÷ 70 dá quase 7 h: olha um ônibus só. Os dois se afastam juntos.',
          },
          {
            t: 'Ver no aplicativo de mapas',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quando ficam a 480 km um do outro.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que dá para confiar nas 4 horas?',
        razoes: [
          {
            t: 'Porque viagens de ônibus costumam levar 4 horas.',
            porque: 'Costume não prova: a 40 km/h cada um, levariam 6 h. Quem decide é a conta.',
          },
          {
            t: 'Porque 480 é múltiplo de 4.',
            porque: '480 também é múltiplo de 6 e de 8: ser múltiplo não escolhe a hora certa.',
          },
          { t: 'Em 4 h: 200 km + 280 km = 480 km. A conta fecha.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // R66 ← V26 · A pirâmide no prisma: base 90, altura 2 → 60; base 48, altura 2 → 32.
  66: par(66, AULAS_VISIONARIO_BASE, 26, [
    {
      prever: {
        perg: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
        ops: ['2 vezes', '3 vezes', '4 vezes'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Na cozinha, um copo de medida cônico e um cilíndrico têm a mesma boca e a mesma altura. O cilíndrico leva 300 ml. E o cônico?',
        metodos: [
          {
            t: 'Tirar a metade: o cone é mais fino',
            fala: 'Metade daria 150 ml. Com mesma base e altura, 3 cones enchem o cilindro: é um terço.',
          },
          {
            t: 'Dividir o volume do cilindro por 3',
            fala: 'É a mesma matemática da aula: mesma base e mesma altura, um terço. 300 ÷ 3 = 100 ml.',
          },
          {
            t: 'Encher no olho e ver se transborda',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos ml, antes de encher.',
          },
        ],
        metodoCerto: 1,
        perg: 'O que garante os 100 ml?',
        razoes: [
          {
            t: 'Porque todo copo cônico leva 100 ml.',
            porque:
              'Não há esse padrão: junto de um cilindro de 600 ml, o cone igual levaria 200 ml.',
          },
          {
            t: 'Porque o cone tem a mesma boca do cilindro.',
            porque: 'Só a boca não basta: com metade da altura, o cone levaria 50 ml, não 100.',
          },
          { t: 'Mesma base e mesma altura: o cone é um terço do cilindro.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'Base menor (48), mesma altura. O volume passa de 60?',
        ops: ['Passa', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa obra, um monte de areia tem forma de pirâmide, com base quadrada de 3 m por 3 m e 2 m de altura. Quantos m³ de areia há?',
        metodos: [
          {
            t: 'Base vezes altura, dividido por 3',
            fala: 'É a mesma matemática da aula: base 3 × 3 = 9 m², e 9 × 2 ÷ 3 = 6 m³.',
          },
          {
            t: 'Base vezes altura: 9 × 2 = 18 m³',
            fala: '18 m³ é uma caixa com essa base e altura. A pirâmide é um terço dela.',
          },
          {
            t: 'Pedir um caminhão e ver se dá',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos m³ há no monte.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que dividir por 3 serve aqui?',
        razoes: [
          {
            t: 'Porque volume em m³ sempre se divide por 3.',
            porque: 'Não: uma caixa de 3 × 3 × 2 tem 18 m³, sem dividir. O ÷ 3 é da pirâmide.',
          },
          { t: 'A pirâmide é um terço da caixa de mesma base e altura: 18 ÷ 3 = 6.', porque: '' },
          {
            t: 'Porque a altura, 2 m, é menor que 3.',
            porque: 'A altura não decide: com 6 m, ainda seria um terço da caixa, 54 ÷ 3 = 18 m³.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R67 ← V33 · Peças iguais e separadores: 6 peças, 3 caixas → 28; 5 peças → 21.
  67: par(67, AULAS_VISIONARIO_BASE, 33, [
    {
      prever: {
        perg: '6 peças iguais em 3 caixas, vazia vale. Quantas distribuições?',
        ops: ['Menos de 20', 'De 20 a 40', 'Mais de 40'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma equipe de 3 pessoas vai dividir 8 plantões iguais de fim de semana; alguém pode ficar sem nenhum. Quantas divisões há?',
        metodos: [
          {
            t: 'Fazer um rodízio, como sempre',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas divisões existem.',
          },
          {
            t: 'Fazer 10 × 9 = 90',
            fala: '90 conta cada divisão 2 vezes: trocar os 2 separadores dá a mesma fila. Falta ÷ 2.',
          },
          {
            t: 'Pensar em 8 plantões e 2 separadores',
            fala: 'É a mesma matemática da aula: 10 lugares, 2 separadores. 10 × 9 ÷ 2 = 45.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante que são 45?',
        razoes: [
          {
            t: 'Cada divisão vira uma única fila com 2 separadores, e cada fila, uma divisão.',
            porque: '',
          },
          {
            t: 'Porque com 3 pessoas são sempre 45 divisões.',
            porque: 'Depende dos plantões: com 6 plantões e as mesmas 3 pessoas, são 28.',
          },
          {
            t: 'Porque cada pessoa faz no máximo 8 plantões.',
            porque: 'Vale, mas não conta: 9 opções por pessoa dariam 9 × 9 × 9 = 729, sem somar 8.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'De 6 para 5 peças. As distribuições...',
        ops: ['Caem 1', 'Caem 7', 'Não mudam'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma padaria tem 3 tipos de pão de queijo. Você leva 7, podendo repetir o tipo. Quantas escolhas diferentes de quantidades há?',
        metodos: [
          {
            t: 'Pensar em 7 pães e 2 separadores',
            fala: 'É a mesma matemática da aula: 9 lugares, 2 separadores. 9 × 8 ÷ 2 = 36.',
          },
          {
            t: 'Pedir o de sempre',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas escolhas existem.',
          },
          {
            t: 'Contar sem tipo vazio: 6 × 5 ÷ 2 = 15',
            fala: '15 seria levando pelo menos 1 de cada tipo. Aqui um tipo pode ficar de fora.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que dá para confiar no 36?',
        razoes: [
          {
            t: 'Porque 36 é 6 × 6, um quadrado.',
            porque: 'Coincidência: com 6 pães seriam 8 × 7 ÷ 2 = 28, que não é quadrado.',
          },
          {
            t: 'Tipo vazio vale, e cada escolha é uma fila de 7 pães e 2 separadores.',
            porque: '',
          },
          {
            t: 'Porque a ordem de pegar os pães importa.',
            porque:
              'Se a ordem importasse, seriam 3 × 3 × … = 2.187. Aqui só contam as quantidades.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R68 ← V34 · Entre dois quadrados: √37 entre 6 e 7; √90 entre 9 e 10.
  68: par(68, AULAS_VISIONARIO_BASE, 34, [
    {
      prever: {
        perg: '√37 é um número inteiro?',
        ops: ['Sim, é inteiro', 'Não: fica entre dois'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma sala quadrada tem 50 m² de piso, e você quer saber o lado para comprar rodapé. O lado fica entre quais metros inteiros?',
        metodos: [
          {
            t: 'Dividir 50 por 2: o lado tem 25 m',
            fala: '25 × 25 = 625 m², muito mais que 50. A metade não é a raiz.',
          },
          {
            t: 'Achar os quadrados vizinhos de 50',
            fala: 'É a mesma matemática da aula: 49 < 50 < 64, então o lado fica entre 7 e 8 m.',
          },
          {
            t: 'Medir com passos e arredondar',
            fala: 'Faz sentido na vida, mas não responde: passos variam, e a pergunta é entre quais metros.',
          },
        ],
        metodoCerto: 1,
        perg: 'O que garante que fica entre 7 e 8?',
        razoes: [
          {
            t: 'Porque 50 está perto de 49.',
            porque: '"Perto" não decide: 63 fica longe de 49, e o lado ainda fica entre 7 e 8.',
          },
          {
            t: 'Porque 50 termina em 0.',
            porque: '40 também termina em 0, e o lado fica entre 6 e 7: 36 < 40 < 49.',
          },
          { t: '7 × 7 = 49 cabe em 50, e 8 × 8 = 64 já passa.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'De 37 para 90 quadradinhos. A raiz chega a dobrar?',
        ops: ['Chega a dobrar', 'Não chega'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Num evento, 90 cadeiras vão formar um bloco quadrado, com filas e colunas iguais. Qual o maior bloco completo? Quantas filas?',
        metodos: [
          {
            t: 'Ir arrumando e ver onde para',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas filas, antes de arrumar.',
          },
          {
            t: 'Fazer 10 filas de 9, que dá 90',
            fala: '10 filas de 9 é um retângulo, não um quadrado: filas e colunas precisam ser iguais.',
          },
          {
            t: 'Achar os quadrados vizinhos de 90',
            fala: 'É a mesma matemática da aula: 81 < 90 < 100. O bloco tem 9 filas de 9, e sobram 9.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que dá para confiar nas 9 filas?',
        razoes: [
          {
            t: 'Porque 9 é o primeiro algarismo de 90.',
            porque: 'Coincidência: com 50 cadeiras o 1º algarismo é 5, e o bloco tem 7 filas (49).',
          },
          { t: '9 × 9 = 81 cabe em 90, e 10 × 10 = 100 já passa.', porque: '' },
          {
            t: 'Porque um bloco sempre deixa cadeiras sobrando.',
            porque: 'Nem sempre: com 100 cadeiras, o bloco 10 × 10 usa todas.',
          },
        ],
        certa: 1,
      },
    },
  ]),
}
