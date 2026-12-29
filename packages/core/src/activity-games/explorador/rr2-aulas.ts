import { AULAS_ARQUITETO_BASE } from '../aulas-arquiteto'
import { AULAS_INVENTOR_BASE } from '../aulas-inventor'
import { AULAS_VISIONARIO_BASE } from '../aulas-visionario'
import { inventorComoAntes } from './antes-do-inventor'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { type MudaRea, momentoDe, type PassoRea, realizador, temaRealizador } from './rr-comum'

/**
 * Os dois momentos das aulas do Realizador do grupo rr2, que reaproveitam um brinquedo pronto:
 * R11←I12, R17←I12, R20←A11, R22←A07, R23←A08, R25←A09, R27←A14, R28←V14, R29←V18, R31←A20,
 * R32←V22, R33←V06, R34←A11 e R35←V07.
 *
 * Os protótipos (`gen-aulas-rea/rNN.py`, canvas de 19/12/2026) foram conferidos linha a linha
 * contra os da base (`gen-aulas-inv/i12.py`, `gen-aulas-arq/aNN.py`, `gen-aulas-vis/vNN.py`). Em
 * todos, o passo final da base (o "Por quê?", a revisão ou a fronteira) vira a situação nova
 * (`SITUACAO`), e a previsão (`PREVER`) é a do protótipo do Realizador. O resto vem da base, menos
 * o que o protótipo mudou (em `muda`):
 * - R17 M1: o PERÍMETRO do retângulo 6 cm por 4 cm (a Parte 3 do vídeo; a R11 já usa o 5 por 7
 *   menos 3 por 2): malha 6 × 4, o registro do contorno ("6 + 4 + 6 + 4 = ☐☐" → 20, "sem o canto =
 *   ☐☐" → 20) com a opção `mede: 'contorno'` do brinquedo da área, os erros, as falas e o plano.
 * - R27: o M1 é a Parte 5 do vídeo, B = (18, 24) com cada quadrado valendo 6 (900 e AB = 30), com
 *   os erros, as falas e o "No vídeo:"; no M2 (a verificação, B = (24, 32)), a dica, o "No vídeo:"
 *   e a festa.
 * - R34: o M1 é a Parte 5 do vídeo, 300 → 360 → 270 (a R20 usa 200), com as falas e os erros
 *   ajustados a 300 (30, 20, 75 e 285).
 * - R25 M2: a diferença é zero. A revisão pede para conferir as barras iguais.
 * - R11, R20, R22, R23, R28, R29, R31, R32, R33 e R35: brinquedo, números e falas sem mudança.
 *   Na R23 e na R32, como na base, o M1 já é a verificação do Realizador.
 */

/**
 * As aulas do Inventor como o Realizador as conhecia: o "No vídeo:" e o caso do momento 1 de antes
 * (`antes-do-inventor.ts`), a partir da base (sem a revisão do Faça você do Inventor de 22/12/2026).
 */
const INVENTOR = inventorComoAntes(AULAS_INVENTOR_BASE)

const par = (
  aula: number,
  grupo: AulasFaiscaDoGrupo,
  aulaBase: number,
  [m1, m2]: readonly [PassoRea, PassoRea],
  muda: Readonly<{ m1?: MudaRea; m2?: MudaRea }> = {},
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  realizador(momentoDe(grupo, aulaBase, 1), temaRealizador(aula), m1, muda.m1),
  realizador(momentoDe(grupo, aulaBase, 2), temaRealizador(aula), m2, muda.m2),
]

// R11 · Compor sem perder a geometria: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r11.py).
const R11_M1: PassoRea = {
  prever: {
    perg: 'O pedaço de 3 por 2 cobre quantos quadradinhos?',
    ops: ['5', '6', '9'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma sala de 5 m por 7 m vai receber piso, menos um canto de 3 m por 2 m onde fica um armário fixo. Quantos m² de piso?',
    metodos: [
      {
        t: 'Área toda menos a área do canto',
        fala: 'É a mesma matemática da aula: 5 × 7 = 35 m², menos 3 × 2 = 6 m². São 29 m² de piso.',
      },
      {
        t: 'Tirar 3 + 2 = 5 da área toda',
        fala: '3 + 2 = 5 soma lados, não superfície: o canto cobre 3 × 2 = 6 quadrados de 1 m².',
      },
      {
        t: 'Comprar umas caixas a mais e ver no que dá',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos m² o piso precisa cobrir.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que esse caminho serve?',
    razoes: [
      {
        t: 'Porque piso sempre se compra com 10% de sobra.',
        porque: 'A sobra é decisão de compra, depois da conta: a área a cobrir continua 29 m².',
      },
      {
        t: 'Porque o armário fica num canto.',
        porque: 'O lugar não muda a conta: no meio da sala, o armário tiraria os mesmos 6 m².',
      },
      { t: 'Recortar uma parte não muda a área dela: o todo é a soma das partes.', porque: '' },
    ],
    certa: 2,
  },
}

const R11_M2: PassoRea = {
  prever: {
    perg: 'Com uma linha de 7 a mais, o que sobra aumenta quanto?',
    ops: ['7', '6', '1'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um banner junta 2 lonas lado a lado, sem sobrepor: uma de 4 m por 3 m e outra de 2 m por 3 m. Quantos m² de lona há?',
    metodos: [
      {
        t: 'Pedir à gráfica que meça',
        fala: 'Faz sentido na vida, mas não responde: a área sai das medidas que você já tem.',
      },
      {
        t: 'Somar as áreas das duas lonas',
        fala: 'É a mesma matemática da aula: 4 × 3 = 12 e 2 × 3 = 6. Juntas, 18 m².',
      },
      {
        t: 'Somar os lados: 4 + 3 + 2 + 3',
        fala: '4 + 3 + 2 + 3 = 12 soma medidas de lado. Só a lona grande já cobre 12 m².',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que são 18 m²?',
    razoes: [
      { t: 'As lonas não se sobrepõem: a área do todo é a soma das áreas das partes.', porque: '' },
      {
        t: 'Porque juntar duas peças sempre dobra a área.',
        porque: 'Não dobra: as lonas têm 12 e 6 m². O total é 12 + 6 = 18, não 24.',
      },
      {
        t: 'Porque o contorno do banner também dá 18.',
        porque:
          'É coincidência: 6 + 3 + 6 + 3 = 18 mede a borda. Com lonas de 4 por 4 e 2 por 4, não bate.',
      },
    ],
    certa: 0,
  },
}

// R17 · Área e perímetro são perguntas diferentes: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r17.py).
const R17_M1: PassoRea = {
  prever: {
    perg: 'Tirar um canto de 3 por 2 diminui a área. E o contorno?',
    ops: ['Diminui também', 'Pode ficar igual'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma sala retangular de 5 m por 3 m vai ganhar rodapé em toda a volta. Quantos metros de rodapé são precisos?',
    metodos: [
      {
        t: 'Multiplicar 5 × 3 = 15',
        fala: '5 × 3 = 15 é a área do piso, em m². O rodapé corre pela borda, em metros.',
      },
      {
        t: 'Somar os 4 lados: 5 + 3 + 5 + 3',
        fala: 'É a mesma matemática da aula: o rodapé segue o contorno. 5 + 3 + 5 + 3 = 16 m.',
      },
      {
        t: 'Levar o rodapé e cortar na hora',
        fala: 'Faz sentido na vida, mas não responde: antes de comprar, é preciso saber quantos metros.',
      },
    ],
    metodoCerto: 1,
    perg: 'Por que esse caminho serve?',
    razoes: [
      { t: 'O rodapé cobre só a borda: é um comprimento, não a superfície do piso.', porque: '' },
      {
        t: 'Porque a sala é pequena.',
        porque:
          'O tamanho não muda a pergunta: numa sala de 10 m por 6 m, o rodapé também soma os lados.',
      },
      {
        t: 'Porque somar e multiplicar dão quase o mesmo.',
        porque:
          'Aqui deu 16 e 15 por acaso. Numa sala de 10 m por 6 m: 32 m de rodapé e 60 m² de piso.',
      },
    ],
    certa: 0,
  },
}

const R17_M2: PassoRea = {
  prever: {
    perg: 'Na malha de 7 por 6, o contorno é 26. A área que sobra é 26?',
    ops: ['É 26', 'É outro número'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma parede de 4 m por 3 m tem uma janela de 2 m por 1 m. Uma lata de tinta cobre 10 m². Quantos m² serão pintados?',
    metodos: [
      {
        t: 'Comprar a lata maior para garantir',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos m² serão pintados.',
      },
      {
        t: 'Somar o contorno: 4 + 3 + 4 + 3',
        fala: '14 m é o contorno da parede. A tinta cobre a superfície: a pergunta é a área.',
      },
      {
        t: 'Área da parede menos a da janela',
        fala: 'É a mesma matemática da aula: 4 × 3 = 12 m², menos 2 × 1 = 2 m². São 10 m².',
      },
    ],
    metodoCerto: 2,
    perg: 'O que garante os 10 m²?',
    razoes: [
      {
        t: 'Porque uma lata cobre 10 m².',
        porque:
          'É coincidência: com uma janela de 2 m por 2 m, seriam 8 m², e a lata seria a mesma.',
      },
      { t: 'A tinta cobre a superfície: área da parede menos a área da janela.', porque: '' },
      {
        t: 'Porque o contorno da janela é 6 m.',
        porque:
          'O contorno mede a borda da janela. O que sai da pintura é a área dela: 2 × 1 = 2 m².',
      },
    ],
    certa: 1,
  },
}

// R20 · A porcentagem precisa de uma base: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r20.py).
const R20_M1: PassoRea = {
  prever: {
    perg: 'Aumenta 20% e depois diminui 25%. Volta a 200?',
    ops: ['Volta a 200', 'Fica acima', 'Fica abaixo'],
    certo: 2,
  },
  situacao: {
    contexto:
      'A passagem de ônibus subiu de R$ 5,00 para R$ 6,00. De quantos por cento foi o aumento?',
    metodos: [
      {
        t: 'Dividir R$ 1 pelo preço novo, R$ 6',
        fala: '1 ÷ 6 dá uns 17%, mas o aumento se mede sobre o preço de antes, a base.',
      },
      {
        t: 'Comparar R$ 1 com o preço antigo, R$ 5',
        fala: 'É a mesma matemática da aula: R$ 1 de R$ 5 é um quinto, 20%. A base é o valor de antes.',
      },
      {
        t: 'Ver quanto pesa no fim do mês',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é a porcentagem do aumento.',
      },
    ],
    metodoCerto: 1,
    perg: 'Por que a base é R$ 5?',
    razoes: [
      { t: 'O aumento é comparado ao preço de antes: ele é o 100% da conta.', porque: '' },
      {
        t: 'Porque 5 é o número menor.',
        porque: 'Não é pelo tamanho: numa queda de R$ 6 para R$ 5, a base seria R$ 6, o maior.',
      },
      {
        t: 'Porque porcentagem é sempre sobre R$ 100.',
        porque: 'Por cento é a cada 100 partes da base: aqui os 100% são os R$ 5 de antes.',
      },
    ],
    certa: 0,
  },
}

const R20_M2: PassoRea = {
  prever: {
    perg: 'Com 400, o dobro de 200, o resultado é o dobro de 180?',
    ops: ['Sim', 'Não'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um aluguel de R$ 1.000 sobe 10% num ano e mais 10% no ano seguinte, sobre o valor novo. Quanto fica o aluguel?',
    metodos: [
      {
        t: '10% de 1.000, depois 10% de 1.100',
        fala: 'É a mesma matemática da aula: 1.000 vira 1.100, e 10% de 1.100 é 110. Fica R$ 1.210.',
      },
      {
        t: 'Somar as taxas: 1.000 + 20%',
        fala: 'Dá 1.200, mas o 2º aumento é sobre 1.100, não sobre 1.000. Faltam R$ 10.',
      },
      {
        t: 'Pagar o que o dono do imóvel pedir',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quanto o aluguel deve ficar.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que garante os R$ 1.210?',
    razoes: [
      {
        t: 'Dois aumentos de 10% são sempre um de 20%.',
        porque: '1.000 com 20% dá 1.200; com 10% e 10% dá 1.210: o 2º aumento usa a base nova.',
      },
      {
        t: 'Aluguel sempre sobe mais que o combinado.',
        porque: 'Isso é opinião sobre aluguel: a conta depende só das taxas e de qual é a base.',
      },
      { t: 'O 2º aumento usa o valor novo como 100%: 1.000 × 1,1 × 1,1 = 1.210.', porque: '' },
    ],
    certa: 2,
  },
}

// R22 · Divisibilidade e o que sobra: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r22.py).
const R22_M1: PassoRea = {
  prever: {
    perg: '16 em grupos de 3: vai sobrar alguma peça?',
    ops: ['Sobra', 'Não sobra'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Uma van leva 8 passageiros. 30 pessoas vão a um evento. Enchendo o máximo de vans, quantas pessoas sobram para a última?',
    metodos: [
      {
        t: 'Escrever 30 = 8 × 2 + 14: sobram 14',
        fala: '14 é maior que 8: ainda cabe uma van cheia. O resto precisa ser menor que 8.',
      },
      {
        t: 'Escrever 30 = 8 × 3 + 6',
        fala: 'É a mesma matemática da aula: 3 vans cheias e sobram 6. O resto, 6, é menor que 8.',
      },
      {
        t: 'Chamar mais uma van e pronto',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas pessoas sobram.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que sobram 6?',
    razoes: [
      { t: '8 × 3 + 6 = 30, e 6 é menor que 8: não cabe outra van cheia.', porque: '' },
      {
        t: 'Porque o resto é sempre perto da metade do divisor.',
        porque: 'Não há essa regra: com 33 pessoas, 33 = 8 × 4 + 1, sobra só 1.',
      },
      {
        t: 'Porque 30 é par.',
        porque: 'Ser par não decide: 32 também é par, e 32 = 8 × 4 não deixa ninguém de fora.',
      },
    ],
    certa: 0,
  },
}

const R22_M2: PassoRea = {
  prever: {
    perg: 'Um número deixa resto 2 por 5. O triplo mais 1 deixa que resto?',
    ops: ['Sempre o mesmo', 'Depende do número'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Uma caixa tem 22 latas. Com 3 caixas e mais 1 lata, você monta fardos de 5 latas. Quantas latas ficam fora dos fardos?',
    metodos: [
      {
        t: 'Deixar as soltas para o próximo pedido',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas latas ficam fora.',
      },
      {
        t: 'Usar o resto 2 e dizer que sobram 7',
        fala: '3 × 2 + 1 = 7, mas 7 ainda forma 1 fardo de 5. O resto por 5 é 2.',
      },
      {
        t: 'Trocar 22 pelo resto 2: 3 × 2 + 1, e reduzir',
        fala: 'É a mesma matemática da aula: 3 × 2 + 1 = 7, e 7 deixa 2 por 5. Sobram 2 latas.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que dá para usar só o resto?',
    razoes: [
      {
        t: 'Porque 22 e 2 terminam no mesmo algarismo.',
        porque:
          'Terminar igual não basta: por 3, 22 deixa 1 e 2 deixa 2. Vale porque 20 é múltiplo de 5.',
      },
      {
        t: 'Os 20 de cada caixa formam fardos inteiros; só os restos decidem a sobra.',
        porque: '',
      },
      {
        t: 'Porque o resto nunca muda numa conta.',
        porque: 'Muda, sim: o resto 2 virou 7 na conta e só voltou a 2 ao reduzir por 5.',
      },
    ],
    certa: 1,
  },
}

// R23 · Pares, ímpares e impossibilidades: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r23.py).
const R23_M1: PassoRea = {
  prever: { perg: 'Três ímpares podem somar um número par?', ops: ['Pode', 'Não pode'], certo: 1 },
  situacao: {
    contexto:
      'Três entregas custaram R$ 13, R$ 17 e R$ 21. Dá para dividir o total entre 2 pessoas, em partes iguais e sem centavos?',
    metodos: [
      {
        t: 'Dois ímpares dão par, então o total é par',
        fala: 'Dois ímpares dão par, mas o terceiro ímpar deixa 1 sem par: 13 + 17 + 21 = 51, ímpar.',
      },
      {
        t: 'Ver a paridade: somar três valores ímpares',
        fala: 'É a mesma matemática da aula: ímpar + ímpar + ímpar dá ímpar. 51 não divide em 2 iguais.',
      },
      {
        t: 'Um paga R$ 1 a mais e pronto',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é se dá para dividir igual.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que não dá para dividir igual?',
    razoes: [
      { t: 'Ímpar + ímpar é par; par + ímpar é ímpar. O total, 51, é ímpar.', porque: '' },
      {
        t: 'Tentei dividir de dois jeitos e não deu.',
        porque: 'Tentativas que falham não provam. Quem decide é a paridade do total: 51 é ímpar.',
      },
      {
        t: 'Porque o maior valor, 21, é ímpar.',
        porque: 'O maior não decide sozinho: 13 + 18 + 21 = 52, que divide em 26 e 26.',
      },
    ],
    certa: 0,
  },
}

const R23_M2: PassoRea = {
  prever: { perg: 'Dá para cobrir o tabuleiro 5×5 com dominós?', ops: ['Dá', 'Não dá'], certo: 1 },
  situacao: {
    contexto:
      'Uma escala de plantão pede duplas fixas. A equipe tem 15 pessoas e ninguém pode ficar sem dupla. Dá para montar?',
    metodos: [
      {
        t: 'Deixar quem sobrar de folga',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é se todos ficam em duplas.',
      },
      {
        t: 'Montar duplas até não conseguir mais',
        fala: 'Tentar ajuda a ver, mas uma tentativa não prova que nenhum arranjo dá.',
      },
      {
        t: 'Ver se 15 se divide em grupos de 2 sem sobra',
        fala: 'É a mesma matemática da aula: 15 = 7 duplas e 1 pessoa. Ímpar: sempre sobra uma.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que dá para confiar na resposta?',
    razoes: [
      {
        t: 'Porque 15 é um número grande.',
        porque: 'O tamanho não decide: com 16 pessoas saem 8 duplas, sem sobra.',
      },
      {
        t: 'Cada dupla usa 2 pessoas: duplas somam sempre um número par, e 15 é ímpar.',
        porque: '',
      },
      {
        t: 'Porque toda equipe tem alguém sobrando.',
        porque: 'Não é regra: com 14 pessoas saem 7 duplas e ninguém sobra.',
      },
    ],
    certa: 1,
  },
}

// R25 · Transformar relações em equações: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r25.py).
const R25_M1: PassoRea = {
  prever: {
    perg: 'Soma 7, diferença 3. O maior passa da metade de 7?',
    ops: ['Passa', 'Não passa'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Num turno de 10 horas, você ficou 2 horas a mais no caixa do que no estoque. Quantas horas ficou no caixa?',
    metodos: [
      {
        t: 'Dividir o turno ao meio: 10 ÷ 2 = 5',
        fala: '5 e 5 dá diferença 0, não 2. O caixa tem as 2 horas a mais.',
      },
      {
        t: 'Tirar as 2 h a mais e repartir o resto',
        fala: 'É a mesma matemática da aula: 10 − 2 = 8; 8 ÷ 2 = 4 no estoque; 4 + 2 = 6 h no caixa.',
      },
      {
        t: 'Estimar pelo cansaço do dia',
        fala: 'Faz sentido na vida, mas não responde: cansaço não mede horas. A conta usa 10 e 2.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que são 6 horas no caixa?',
    razoes: [
      {
        t: '6 é mais que a metade de 10.',
        porque: '7 também passa da metade, mas 7 e 3 têm diferença 4, não 2.',
      },
      {
        t: 'Porque o caixa sempre toma mais tempo.',
        porque: 'Isso não vem dos dados. Quem decide são as condições: soma 10 e diferença 2.',
      },
      { t: '6 + 4 = 10 e 6 − 4 = 2: as duas condições batem.', porque: '' },
    ],
    certa: 2,
  },
}

const R25_M2: PassoRea = {
  prever: {
    perg: 'Diferença 0: os dois números são iguais?',
    ops: ['Iguais', 'Diferentes'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Duas pessoas dividem um aluguel de R$ 1.600 e vão pagar valores com diferença 0. Quanto paga cada uma?',
    metodos: [
      {
        t: 'Diferença 0: partes iguais, 1.600 ÷ 2',
        fala: 'É a mesma matemática da aula: sem diferença, as partes são iguais. R$ 800 cada.',
      },
      {
        t: 'Uma paga R$ 1.600 e a outra R$ 0',
        fala: '1.600 + 0 dá a soma, mas a diferença seria 1.600, não 0.',
      },
      {
        t: 'Quem ganha mais paga mais',
        fala: 'Faz sentido na vida, mas não responde: o combinado aqui é diferença 0.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dá para confiar em R$ 800?',
    razoes: [
      {
        t: 'Porque a metade é sempre a resposta.',
        porque: 'Só quando a diferença é 0. Com soma 10 e diferença 2, as partes são 6 e 4.',
      },
      { t: '800 + 800 = 1.600 e 800 − 800 = 0: as duas condições valem.', porque: '' },
      {
        t: 'Porque 800 é um número redondo.',
        porque: 'Ser redondo não prova: 1.000 e 600 também somam 1.600, mas diferem 400.',
      },
    ],
    certa: 1,
  },
}

// R27 · Pontos e movimentos no plano: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r27.py).
const R27_M1: PassoRea = {
  prever: { perg: 'A reta AB é menor que 18 + 24?', ops: ['Menor', 'Igual', 'Maior'], certo: 0 },
  situacao: {
    contexto:
      'Na obra, uma escada vai do chão, a 1,8 m do muro, até o alto do muro, a 2,4 m. Qual é o comprimento da escada?',
    metodos: [
      {
        t: 'Somar: 1,8 + 2,4 = 4,2 m',
        fala: '4,2 m é o caminho pelo chão e pelo muro. A escada vai em linha reta: é mais curta.',
      },
      {
        t: 'Triângulo retângulo: somar os quadrados',
        fala: 'É a mesma matemática da aula: 1,8 × 1,8 + 2,4 × 2,4 = 9 = 3 × 3. Escada de 3 m.',
      },
      {
        t: 'Pegar a escada que já está na obra',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o comprimento que alcança o alto.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que 3 m alcançam o alto do muro?',
    razoes: [
      { t: 'Chão e muro fazem ângulo reto: 3,24 + 5,76 = 9 = 3 × 3.', porque: '' },
      {
        t: 'Porque 3 m fica entre 1,8 e 4,2.',
        porque: 'Ficar entre não basta: 3,5 m também fica, e 3,5 × 3,5 = 12,25, não 9.',
      },
      {
        t: 'Medi o desenho da planta com a régua.',
        porque: 'A planta pode ter escalas diferentes nos eixos. A conta dos quadrados garante.',
      },
    ],
    certa: 0,
  },
}

const R27_M2: PassoRea = {
  prever: {
    perg: 'Agora B = (24, 32). A distância AB vai ser…',
    ops: ['Maior que 30', 'Igual a 30', 'Menor que 30'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um drone de entregas sai do depósito e voa em linha reta até um ponto 600 m a leste e 800 m ao norte. Quantos metros voa?',
    metodos: [
      {
        t: 'Ver no aplicativo de mapa do celular',
        fala: 'Faz sentido na vida, mas não responde: o mapa mede ruas, e a pergunta é a linha reta.',
      },
      {
        t: 'Somar: 600 + 800 = 1.400 m',
        fala: '1.400 m é o caminho em L, pelas ruas. Em linha reta o drone voa menos.',
      },
      {
        t: 'Somar os quadrados e achar a raiz',
        fala: 'É a mesma matemática da aula: 600 × 600 + 800 × 800 = 1.000 × 1.000. Voa 1.000 m.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que dá para confiar em 1.000 m?',
    razoes: [
      {
        t: 'Porque 1.000 é um número redondo.',
        porque: 'Redondo não prova: 1.200 também é, e 1.200 × 1.200 = 1.440.000, não 1.000.000.',
      },
      { t: 'Leste e norte fazem ângulo reto: 360.000 + 640.000 = 1.000 × 1.000.', porque: '' },
      {
        t: 'Porque a reta é sempre a metade do caminho.',
        porque: 'A metade de 1.400 é 700, e 700 × 700 = 490.000, não 1.000.000.',
      },
    ],
    certa: 1,
  },
}

// R28 · Relações geométricas que explicam a figura: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r28.py).
const R28_M1: PassoRea = {
  prever: {
    perg: 'Quantos triângulos saem de um canto do pentágono?',
    ops: ['5, um por lado', 'Menos de 5'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Na planta, um terreno de 4 lados tem cantos de 90°, 90° e 110°. Quanto deve medir o quarto canto?',
    metodos: [
      {
        t: 'Contar um triângulo por lado: 4 × 180°',
        fala: '4 × 180 = 720 conta um triângulo por lado. De um canto, o terreno vira só 2 triângulos.',
      },
      {
        t: 'Supor que o canto é reto, como os outros',
        fala: 'Faz sentido na vida, mas não responde: 90 + 90 + 110 + 90 = 380, passa de 360°.',
      },
      {
        t: 'Uma diagonal: 2 triângulos, 360° − 290°',
        fala: 'É a mesma matemática da aula: 2 triângulos dão 360°, e 360 − 290 = 70°.',
      },
    ],
    metodoCerto: 2,
    perg: 'O que garante que os 4 cantos somam 360°?',
    razoes: [
      { t: 'Uma diagonal corta o terreno em 2 triângulos, e cada um soma 180°.', porque: '' },
      {
        t: 'Todo canto de terreno mede 90°.',
        porque: 'O canto de 110° já mostra que não: só no retângulo os 4 cantos são retos.',
      },
      {
        t: 'O tamanho do terreno decide a soma dos cantos.',
        porque: 'Ampliar a planta não muda os ângulos: a soma depende só do número de lados.',
      },
    ],
    certa: 0,
  },
}

const R28_M2: PassoRea = {
  prever: {
    perg: 'Um lado a mais (6 lados). A soma cresce quanto?',
    ops: ['Mais 180°', 'Mais 360°', 'Não muda'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Uma calçada usa piso de 6 lados com todos os cantos iguais. Quanto mede cada canto, para ajustar o corte?',
    metodos: [
      {
        t: '4 triângulos: 720°, dividido pelos 6 cantos',
        fala: 'É a mesma matemática da aula: 4 × 180 = 720, e 720 ÷ 6 = 120° em cada canto.',
      },
      {
        t: 'Copiar o ângulo de um piso já assentado',
        fala: 'Faz sentido na obra, mas não responde: para cortar o primeiro piso, é preciso saber a medida.',
      },
      {
        t: 'Um triângulo por lado: 6 × 180 ÷ 6',
        fala: '6 × 180 ÷ 6 = 180° seria uma linha reta. De um canto saem 4 triângulos, não 6.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dá para confiar nos 120°?',
    razoes: [
      {
        t: 'Todo hexágono tem cantos de 120°.',
        porque:
          'Um hexágono em L soma 720° e tem cantos de 90° e de 270°. Só com cantos iguais dá 120°.',
      },
      { t: 'A soma é 4 × 180 = 720°, e os 6 cantos iguais repartem: 120° cada.', porque: '' },
      {
        t: 'Porque 6 × 20 = 120.',
        porque: 'Bate por acaso: com 8 lados, 8 × 20 = 160, mas cada canto mede 1080 ÷ 8 = 135°.',
      },
    ],
    certa: 1,
  },
}

// R29 · Construções, vistas, planificações e volume: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r29.py).
const R29_M1: PassoRea = {
  prever: {
    perg: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    ops: ['2 vezes', '3 vezes', '4 vezes'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Na obra, um monte de areia tem forma de pirâmide, com base de 9 m² e altura 2 m. Quantos m³ de areia há no monte?',
    metodos: [
      {
        t: 'Base vezes altura: 9 × 2',
        fala: '9 × 2 = 18 m³ seria uma caixa de mesma base e altura. O monte, em pirâmide, ocupa menos.',
      },
      {
        t: 'Base × altura ÷ 3: 9 × 2 ÷ 3',
        fala: 'É a mesma matemática da aula: a pirâmide é um terço da caixa. 9 × 2 ÷ 3 = 6 m³.',
      },
      {
        t: 'Pedir um caminhão cheio, por garantia',
        fala: 'Faz sentido na obra, mas não responde: a pergunta é quanto de areia há no monte.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante a divisão por 3?',
    razoes: [
      {
        t: 'O monte tem 3 dimensões.',
        porque: 'Uma caixa também tem 3 dimensões, e o volume dela é 9 × 2, sem dividir por 3.',
      },
      {
        t: 'A altura de 2 m é pequena.',
        porque:
          'A altura não decide: com 6 m, a pirâmide ainda é um terço da caixa, 9 × 6 ÷ 3 = 18.',
      },
      {
        t: 'Três pirâmides de mesma base e altura enchem a caixa: cada uma é um terço.',
        porque: '',
      },
    ],
    certa: 2,
  },
}

const R29_M2: PassoRea = {
  prever: {
    perg: 'Base maior (48), mesma altura. O volume passa de 20?',
    ops: ['Passa', 'Não passa'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Uma vela artesanal tem forma de pirâmide, com base de 36 cm² e altura 10 cm. Quantos cm³ de parafina gasta cada vela?',
    metodos: [
      {
        t: 'Base × altura ÷ 3: 36 × 10 ÷ 3',
        fala: 'É a mesma matemática da aula: um terço da caixa de mesma base e altura. 120 cm³ por vela.',
      },
      {
        t: 'Base ÷ 3, sem a altura: 36 ÷ 3',
        fala: '36 ÷ 3 = 12 esquece a altura: o volume pede base vezes altura, e só então ÷ 3.',
      },
      {
        t: 'Comprar pelo que costuma sobrar',
        fala: 'Faz sentido na vida, mas não responde: a sobra muda; a conta diz quanto cada vela gasta.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dá para confiar nos 120 cm³?',
    razoes: [
      { t: 'A caixa de mesma base e altura tem 360 cm³; a pirâmide é um terço: 120.', porque: '' },
      {
        t: 'Toda pirâmide de base 36 tem 120 cm³.',
        porque: 'Depende da altura: base 36 e altura 5 dá 36 × 5 ÷ 3 = 60 cm³.',
      },
      {
        t: 'A base da vela é quadrada.',
        porque:
          'O formato da base não muda a regra: base retangular de 36 cm², mesma altura, também dá 120.',
      },
    ],
    certa: 0,
  },
}

// R31 · Contar chances sem supor igualdade indevida: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r31.py).
const R31_M1: PassoRea = {
  prever: {
    perg: 'Tirar duas A seguidas é mais ou menos provável que tirar uma A?',
    ops: ['Mais', 'Menos'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Num lote de 10 peças, 3 têm defeito. O inspetor testa 2, uma depois da outra, sem devolver. Qual a chance de as 2 terem defeito?',
    metodos: [
      {
        t: 'Atualizar o lote: 3/10 × 2/9',
        fala: 'É a mesma matemática da aula: a 1ª saiu e não volta. 3/10 × 2/9 = 6/90 = 1/15.',
      },
      {
        t: 'Usar 3/10 nas duas: 3/10 × 3/10',
        fala: '3/10 × 3/10 = 9/100 devolve a peça ao lote. A testada não volta: a 2ª é outra conta.',
      },
      {
        t: 'Confiar no fornecedor de sempre',
        fala: 'Faz sentido no trabalho, mas não responde: a pergunta é a chance com estes números.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que garante a conta 3/10 × 2/9?',
    razoes: [
      {
        t: 'Duas peças, dois casos: com ou sem defeito, metade de chance cada.',
        porque: 'Os casos não têm a mesma chance: só 3 das 10 peças têm defeito.',
      },
      {
        t: 'A 1ª peça com defeito saiu e não volta: na 2ª, sobram 2 com defeito em 9.',
        porque: '',
      },
      {
        t: 'Testei 2 lotes e deu certo assim.',
        porque:
          'Poucos testes variam. A conta vem do lote: depois da 1ª, sobram 2 com defeito em 9.',
      },
    ],
    certa: 1,
  },
}

const R31_M2: PassoRea = {
  prever: {
    perg: '4 A e 4 B, metade de cada. A chance de duas A é 1/4?',
    ops: ['É 1/4', 'Menos que 1/4'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma empresa sorteia 2 folgas extras entre 6 pessoas da manhã e 6 da noite. Qual a chance de as 2 folgas ficarem com a manhã?',
    metodos: [
      {
        t: 'Metade de cada: 1/2 × 1/2',
        fala: '1/2 × 1/2 = 1/4 supõe que o 2º sorteio ainda é metade. Quem saiu não volta.',
      },
      {
        t: 'Ver quem ganhou no ano passado',
        fala: 'Faz sentido como lembrança, mas não responde: cada sorteio é novo, e a chance sai da conta.',
      },
      {
        t: 'Sem reposição: 6/12 × 5/11',
        fala: 'É a mesma matemática da aula: quem foi sorteado sai. 6/12 × 5/11 = 30/132 = 5/22.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que confiar em 5/22, e não em 1/4?',
    razoes: [
      { t: 'Depois do 1º sorteado, o grupo muda: 5 da manhã em 11, não metade.', porque: '' },
      {
        t: 'Com metade de cada, tanto faz a ordem do sorteio.',
        porque: 'Só o 1º sorteio é metade: depois dele, ficam 5 da manhã e 6 da noite.',
      },
      {
        t: 'A chance de duas coisas é a soma das duas chances.',
        porque: '6/12 + 5/11 passa de 1, e nenhuma chance passa de 1. As duas juntas pedem ×.',
      },
    ],
    certa: 0,
  },
}

// R32 · O que uma transformação não consegue mudar: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r32.py).
const R32_M1: PassoRea = {
  prever: {
    perg: 'Começando em 5, com +2 e −2, dá para chegar a 12?',
    ops: ['Dá', 'Não dá'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Sem troco no caixa, você só tem notas de R$ 2. A conta deu R$ 15. Dá para pagar o valor exato?',
    metodos: [
      {
        t: 'Testar 3 quantias e seguir o padrão',
        fala: 'Testar 2, 4 e 6 sugere, mas não prova: é preciso ver que toda nota mantém o total par.',
      },
      {
        t: 'Ver a paridade: notas de 2 só somam par',
        fala: 'É a mesma matemática da aula: cada nota de 2 mantém o total par. 15 é ímpar: não dá.',
      },
      {
        t: 'Pagar R$ 16 e deixar o troco',
        fala: 'Faz sentido no caixa, mas não responde: a pergunta é se dá para pagar o valor exato.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que não dá?',
    razoes: [
      {
        t: 'Testei até R$ 10 e nunca deu ímpar.',
        porque: 'Testar até 10 não cobre 12, 14, 16… A prova é: cada nota soma 2, e par + 2 é par.',
      },
      {
        t: 'R$ 15 é um valor grande demais.',
        porque: 'Não é o tamanho: R$ 16, maior que 15, sai com 8 notas. O que conta é ser par.',
      },
      { t: 'Cada nota de R$ 2 soma um par: o total começa em 0 e fica sempre par.', porque: '' },
    ],
    certa: 2,
  },
}

const R32_M2: PassoRea = {
  prever: {
    perg: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
    ops: ['Dá', 'Não dá'],
    certo: 1,
  },
  situacao: {
    contexto:
      'No app do banco, a poupança tem R$ 300 e a corrente R$ 900. Você só transfere entre as duas. Dá para ficar com R$ 500 e R$ 800?',
    metodos: [
      {
        t: 'Comparar os totais: 300 + 900 e 500 + 800',
        fala: 'É a mesma matemática da aula: transferir não muda o total, 1200. O alvo soma 1300: não dá.',
      },
      {
        t: 'Perguntar ao gerente do banco',
        fala: 'Faz sentido na vida, mas não responde: a conta mostra se o alvo é possível.',
      },
      {
        t: 'Olhar só a poupança: 300 vira 500',
        fala: '300 vira 500 com 200 da corrente, mas ela cai para 700, não 800. Olhe as duas juntas.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dá para ter certeza de que não dá?',
    razoes: [
      {
        t: 'A corrente nunca pode diminuir.',
        porque:
          'Pode: cada transferência para a poupança tira da corrente. O que não muda é o total.',
      },
      {
        t: 'Transferir tira de uma e põe na outra: o total fica 1200; o alvo soma 1300.',
        porque: '',
      },
      {
        t: 'Tentei 3 transferências e não deu.',
        porque:
          '3 tentativas não cobrem todas. A prova é o total: 1200 depois de qualquer transferência.',
      },
    ],
    certa: 1,
  },
}

// R33 · Equações, restrições e soluções que precisam voltar ao início: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r33.py).
const R33_M1: PassoRea = {
  prever: {
    perg: 'Quantos pares somam 7 e têm diferença 3?',
    ops: ['Nenhum', 'Um só', 'Vários'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Duas parcelas de um empréstimo somam R$ 900, e a primeira é R$ 300 maior que a segunda. Qual é o valor da primeira?',
    metodos: [
      {
        t: 'Dividir 900 por 2: R$ 450',
        fala: '450 e 450 têm diferença 0, não 300. Falta usar a segunda condição.',
      },
      {
        t: 'Somar 900 + 300 e dividir por 2',
        fala: 'É a mesma matemática da aula: 900 + 300 = 1.200, e 1.200 ÷ 2 = 600. A primeira é R$ 600.',
      },
      {
        t: 'Pagar o que der em cada mês',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o valor da primeira parcela.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que R$ 600 está certo?',
    razoes: [
      {
        t: 'Voltando ao início: 600 + 300 = 900 e 600 − 300 = 300. As duas condições batem.',
        porque: '',
      },
      {
        t: 'Porque 600 é mais que a metade de 900.',
        porque: 'R$ 500 também passa da metade, mas 500 e 400 têm diferença 100, não 300.',
      },
      {
        t: 'Porque a primeira parcela é sempre a maior.',
        porque:
          'Isso não dá o valor: 700 também seria a maior, e 700 + 200 = 900 tem diferença 500.',
      },
    ],
    certa: 0,
  },
}

const R33_M2: PassoRea = {
  prever: {
    perg: 'Somam 8 e a diferença é 0. O maior vai ser a metade de 8?',
    ops: ['Vai ser', 'Não vai ser'],
    certo: 0,
  },
  situacao: {
    contexto:
      'O piso de uma cozinha quadrada tem 36 m² de área. Pela conta x² = 36, quanto mede o lado da cozinha?',
    metodos: [
      {
        t: 'Dividir 36 por 2: o lado mede 18 m',
        fala: '18 × 18 = 324, não 36. Lado ao quadrado é lado vezes lado, não lado vezes 2.',
      },
      {
        t: 'Pedir a medida a quem instalou o piso',
        fala: 'Faz sentido na vida, mas não responde: a conta x² = 36 já dá o lado.',
      },
      {
        t: 'Achar x = 6 ou x = −6 e ficar só com o 6',
        fala: 'É a mesma matemática da aula: as duas resolvem x² = 36, mas um lado é positivo: 6 m.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que o −6 fica de fora?',
    razoes: [
      {
        t: 'Porque números negativos não resolvem equações.',
        porque: '(−6) × (−6) = 36: o −6 resolve x² = 36. Quem o tira é a condição do problema.',
      },
      {
        t: 'Porque o 6 apareceu primeiro na conta.',
        porque: 'A ordem não decide: as duas raízes valem na equação. Decide a condição de medida.',
      },
      { t: 'Lado é medida, x > 0: só o 6 volta ao início e cumpre a condição.', porque: '' },
    ],
    certa: 2,
  },
}

// R34 · Bases diferentes e porcentagens de trás para frente: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r34.py).
const R34_M1: PassoRea = {
  prever: {
    perg: '300 sobe 20% e depois desce 25%. O final é quanto do início?',
    ops: ['90%', '95%', '100%'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Depois de um desconto de 25%, um tênis sai por R$ 180. Qual era o preço antes do desconto?',
    metodos: [
      {
        t: 'Somar 25% de 180: 180 + 45 = R$ 225',
        fala: 'Os 25% eram do preço antigo, não de 180. 225 com 25% de desconto dá 168,75.',
      },
      {
        t: 'Dividir 180 por 0,75',
        fala: 'É a mesma matemática da aula: sobraram 75% do preço. 180 ÷ 0,75 = R$ 240.',
      },
      {
        t: 'Perguntar o preço antigo na loja',
        fala: 'Faz sentido na vida, mas não responde: o desconto e o preço pago já dão o preço antigo.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que eram R$ 240?',
    razoes: [
      {
        t: 'Tirar 25% e pôr 25% de volta se anulam.',
        porque: 'Não se anulam: 180 + 25% dá 225, e 225 − 25% dá 168,75, não 180.',
      },
      {
        t: 'Porque 240 é um número redondo.',
        porque: 'Ser redondo não prova: 200 também é, e 200 com 25% de desconto dá 150.',
      },
      { t: 'Conferindo: 25% de 240 é 60, e 240 − 60 = 180, o preço pago.', porque: '' },
    ],
    certa: 2,
  },
}

const R34_M2: PassoRea = {
  prever: {
    perg: 'Com 400 no lugar de 300, o final ainda é 90% do início?',
    ops: ['Ainda é', 'Não é mais'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um salário teve aumento de 10% e passou a ser R$ 2.200. Qual era o salário antes do aumento?',
    metodos: [
      {
        t: 'Dividir 2.200 por 1,1',
        fala: 'É a mesma matemática da aula: o novo é 110% do antigo. 2.200 ÷ 1,1 = R$ 2.000.',
      },
      {
        t: 'Tirar 10% de 2.200: 2.200 − 220',
        fala: 'Os 10% eram do salário antigo. 1.980 com 10% de aumento dá 2.178, não 2.200.',
      },
      {
        t: 'Lembrar o valor do contracheque antigo',
        fala: 'Faz sentido na vida, mas não responde: o aumento e o salário novo já dão o antigo.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dividir por 1,1 funciona?',
    razoes: [
      {
        t: 'Porque dividir sempre desfaz uma porcentagem.',
        porque: 'Só com o fator certo: 2.200 ÷ 0,9 dá 2.444, e isso não volta a 2.200.',
      },
      {
        t: 'O aumento multiplicou por 1,1; dividir por 1,1 volta: 2.000 × 1,1 = 2.200.',
        porque: '',
      },
      {
        t: 'Porque 10% de 2.200 é 220.',
        porque: '220 é 10% do salário novo. O aumento foi 10% do antigo: 200.',
      },
    ],
    certa: 1,
  },
}

// R35 · Ligar tabelas, expressões e gráficos: a previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` de r35.py).
const R35_M1: PassoRea = {
  prever: {
    perg: 'f começa em 2 e g em 7. A saída de f vai alcançar a de g?',
    ops: ['Vai alcançar', 'Nunca alcança'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um plano de celular cobra R$ 30 mais R$ 5 por GB; outro, R$ 50 mais R$ 3 por GB. Com quantos GB os dois custam igual?',
    metodos: [
      {
        t: 'Igualar 30 + 5x = 50 + 3x',
        fala: 'É a mesma matemática da aula: 2x = 20, então x = 10 GB. Os dois custam R$ 80.',
      },
      {
        t: 'Responder o preço do empate',
        fala: 'O preço é a saída. A pergunta pede a entrada: quantos GB.',
      },
      {
        t: 'Ficar com o plano que um amigo usa',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é em que consumo os preços empatam.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que garante que 10 GB é o empate?',
    razoes: [
      {
        t: 'Porque 50 − 30 = 20 já é a resposta.',
        porque: '20 é a diferença dos fixos, em reais. Cada GB encurta essa distância em 2.',
      },
      { t: 'Com x = 10: 30 + 50 = 80 e 50 + 30 = 80. As duas saídas batem.', porque: '' },
      {
        t: 'Porque o primeiro plano cobra mais por GB.',
        porque: 'Isso diz quem sobe mais rápido, não onde empatam: em 5 GB, um dá 55 e o outro 65.',
      },
    ],
    certa: 1,
  },
}

const R35_M2: PassoRea = {
  prever: {
    perg: 'Agora 2x + 4 e x + 8. O empate vem antes de x = 5?',
    ops: ['Antes', 'Em x = 5', 'Depois'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um eletricista cobra R$ 60 pela visita mais R$ 25 por hora; outro, R$ 100 mais R$ 15 por hora. Com quantas horas o preço é igual?',
    metodos: [
      {
        t: 'Escolher a visita mais barata',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é com quantas horas os preços empatam.',
      },
      {
        t: 'Dividir a diferença das visitas por 15',
        fala: 'Cada hora aproxima os preços pela diferença 25 − 15, não por 15.',
      },
      {
        t: 'Igualar 60 + 25h = 100 + 15h',
        fala: 'É a mesma matemática da aula: 10h = 40, então h = 4. Em 4 horas, os dois cobram R$ 160.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que dá para confiar nas 4 horas?',
    razoes: [
      { t: 'Com h = 4: 60 + 100 = 160 e 100 + 60 = 160. Os preços batem.', porque: '' },
      {
        t: 'Porque 4 horas é um serviço comum.',
        porque: 'Ser comum não prova: em 3 horas, um cobra 135 e o outro 145.',
      },
      {
        t: 'Porque depois de 4 horas os preços seguem iguais.',
        porque: 'Não seguem: em 5 horas, um cobra 185 e o outro 175. Empatam só em 4.',
      },
    ],
    certa: 0,
  },
}

/** R17 M1: o contorno do retângulo 6 cm por 4 cm, antes e depois de tirar o canto 3 por 2. */
const R17_MUDA_M1: MudaRea = {
  prompt: 'Um retângulo de 6 cm por 4 cm. Quanto mede o contorno? Complete o registro.',
  hints: ['Siga a borda com o dedo e some cada lado, em cm.'],
  rever: 'No vídeo: 6 mais 4 mais 6 mais 4 é igual a 20 cm. Acompanhe só o contorno externo.',
  explanation: 'Isso! Sem o canto, o contorno continua 20 cm: a borda só dobrou para dentro.',
  config: {
    colunas: 6,
    linhas: 4,
    pedaco: { x: 3, y: 0, w: 3, h: 2 },
    mede: 'contorno',
    plano: ['Medir a borda', 'Tirar o canto', 'Medir de novo'],
  },
  solution: {
    lacunas: [
      {
        certo: 20,
        erros: [
          {
            valor: 24,
            fala: '24 conta os quadradinhos de dentro: é a área. O contorno mede a borda.',
          },
          { valor: 10, fala: '6 + 4 é só meia volta. A borda tem 4 lados: some os 4.' },
        ],
        outro: 'Siga a borda vermelha: um lado de 6, um de 4, outro de 6 e outro de 4.',
      },
      {
        certo: 20,
        erros: [
          {
            valor: 14,
            fala: '20 − 6 tira quadradinhos, que são área. Siga a borda nova, lado a lado.',
          },
          { valor: 18, fala: '18 é a área que sobra: 24 − 6 quadradinhos. A pergunta é a borda.' },
          {
            valor: 15,
            fala: 'Saíram 3 + 2 de borda, mas o recorte criou 3 + 2 novos. Siga a borda nova.',
          },
          {
            valor: 10,
            fala: 'Saíram 3 + 2 de borda, mas o recorte criou 3 + 2 novos. Siga a borda nova.',
          },
        ],
        outro: 'Siga a borda nova com o dedo e some cada trecho.',
      },
    ],
    proximos: [
      'Isso, 20 cm de contorno. Agora tire o canto: arraste o pedaço para fora ou toque nele.',
    ],
    // Medindo o contorno, tirar o canto não diminui: a fala da área sai.
    diminui: undefined,
  },
}

/** R27 M1: B = (18, 24), cada quadrado vale 6 (a Parte 5 do vídeo). */
const R27_MUDA_M1: MudaRea = {
  prompt: 'A está em (0, 0). Leve o ponto até B = (18, 24). Cada quadrado vale 6.',
  hints: ['Primeiro x: para a direita até 18. Depois y: para cima até 24.'],
  rever: 'No vídeo: A = (0, 0) e B = (18, 24). 324 + 576 = 900, e 30 × 30 = 900: AB = 30.',
  explanation: 'Isso! AB = 30. A reta é mais curta que os 42 pela malha.',
  config: { unidade: 6 },
  solution: {
    registro: [
      {
        certo: 900,
        erros: [
          { valor: 42, fala: '18 + 24 soma os lados. Aqui some os quadrados: 324 + 576.' },
          { valor: 324, fala: 'Esse é um quadrado só. Some os dois.' },
          { valor: 576, fala: 'Esse é um quadrado só. Some os dois.' },
        ],
        outro: 'Some os números dos dois quadrados: 324 e 576.',
      },
      {
        certo: 30,
        erros: [
          { valor: 42, fala: 'Pela malha são 42. AB é a reta, mais curta.' },
          { valor: 900, fala: '900 é AB vezes AB.' },
        ],
      },
    ],
    realce: [
      { lacuna: 0, valor: 42, marca: 'malha' },
      { lacuna: 0, marca: 'quad' },
      { lacuna: 1, valor: 42, marca: 'malha' },
      { lacuna: 1, marca: 'quad' },
    ],
  },
}
/** R27 M2: a verificação, B = (24, 32); mudam a dica, o "No vídeo:" e a festa. */
const R27_MUDA_M2: MudaRea = {
  hints: ['Cada quadrado vale 8. Chegue a B; depois, que número vezes ele mesmo dá 1600?'],
  rever:
    'No vídeo: Pitágoras. Some os quadrados dos lados e ache o número que, vezes ele mesmo, dá a soma.',
  explanation: 'AB = 40: 24 × 24 + 32 × 32 = 1600 = 40 × 40.',
}

/** R34 M1: 300 → +20% = 360 → −25% do novo valor = 270 (a Parte 5 do vídeo). */
const R34_MUDA_M1: MudaRea = {
  prompt: 'A barra toda é 100% = 300. Aumente 20%: toque nas colunas novas.',
  hints: [
    'Cada coluna da barra é 10% de 300.',
    'Depois do aumento, a nova barra é o novo valor: tire um quarto dela.',
  ],
  rever: 'No vídeo: 300 vezes 1,2 vezes 0,75 é igual a 270.',
  explanation: 'Isso! 300 virou 360, e 25% de 360 é 90: sobram 270.',
  config: { base: 300 },
  solution: {
    registro: [
      {
        certo: 60,
        erros: [
          { valor: 30, fala: '30 é 10%, uma coluna só. 20% são duas colunas.' },
          { valor: 20, fala: '20 é a taxa, não o valor. Cada coluna vale 10% de 300.' },
        ],
        outro: 'Cada coluna é 10% de 300. Quanto valem duas?',
      },
      { certo: 360, outro: 'Confira: 300 mais os 60 do aumento.' },
      {
        certo: 90,
        erros: [{ valor: 75, fala: '75 é 25% de 300. Os 25% são do novo valor, 360.' }],
        outro: '25% é um quarto: reparta 360 em 4 partes iguais.',
      },
      {
        certo: 270,
        erros: [{ valor: 285, fala: '285 tira 25% de 300. A base agora é 360: tire os 90.' }],
        outro: 'Confira: 360 menos os 90 que saíram.',
      },
    ],
    falas: [
      'A barra toda é 100% = 300. Aumente 20%: toque nas colunas novas.',
      'Duas colunas novas: 20%. Quanto é 20% de 300? Use o teclado.',
      'Isso: 20% de 300 é 60. Agora 300 + 60.',
      '300 aumentou para 360. A base mudou: toque em Nova barra.',
      'Agora 100% são 360. Tire 25%, um quarto: toque num quarto da barra.',
      'Você tirou um quarto. Quanto é 25% de 360?',
      'Isso: um quarto de 360 é 90. Agora 360 − 90.',
    ],
  },
}

export const RR2_AULAS: AulasFaiscaDoGrupo = {
  // R11 · Compor sem perder a geometria (base I12)
  11: par(11, INVENTOR, 12, [R11_M1, R11_M2]),
  // R17 · Área e perímetro são perguntas diferentes (base I12; o M1 mede o contorno)
  17: par(17, INVENTOR, 12, [R17_M1, R17_M2], { m1: R17_MUDA_M1 }),
  // R20 · A porcentagem precisa de uma base (base A11)
  20: par(20, AULAS_ARQUITETO_BASE, 11, [R20_M1, R20_M2]),
  // R22 · Divisibilidade e o que sobra (base A07)
  22: par(22, AULAS_ARQUITETO_BASE, 7, [R22_M1, R22_M2]),
  // R23 · Pares, ímpares e impossibilidades (base A08; o M1 já é a verificação)
  23: par(23, AULAS_ARQUITETO_BASE, 8, [R23_M1, R23_M2]),
  // R25 · Transformar relações em equações (base A09)
  25: par(25, AULAS_ARQUITETO_BASE, 9, [R25_M1, R25_M2], {
    m2: { rever: 'No vídeo: confira as duas condições, a soma e a diferença.' },
  }),
  // R27 · Pontos e movimentos no plano (base A14; o M1 é B = (18, 24))
  27: par(27, AULAS_ARQUITETO_BASE, 14, [R27_M1, R27_M2], { m1: R27_MUDA_M1, m2: R27_MUDA_M2 }),
  // R28 · Relações geométricas que explicam a figura (base V14)
  28: par(28, AULAS_VISIONARIO_BASE, 14, [R28_M1, R28_M2]),
  // R29 · Construções, vistas, planificações e volume (base V18)
  29: par(29, AULAS_VISIONARIO_BASE, 18, [R29_M1, R29_M2]),
  // R31 · Contar chances sem supor igualdade indevida (base A20)
  31: par(31, AULAS_ARQUITETO_BASE, 20, [R31_M1, R31_M2]),
  // R32 · O que uma transformação não consegue mudar (base V22; o M1 já é a verificação)
  32: par(32, AULAS_VISIONARIO_BASE, 22, [R32_M1, R32_M2]),
  // R33 · Equações, restrições e soluções que precisam voltar ao início (base V06)
  33: par(33, AULAS_VISIONARIO_BASE, 6, [R33_M1, R33_M2]),
  // R34 · Bases diferentes e porcentagens de trás para frente (base A11; o M1 é 300 → 270)
  34: par(34, AULAS_ARQUITETO_BASE, 11, [R34_M1, R34_M2], { m1: R34_MUDA_M1 }),
  // R35 · Ligar tabelas, expressões e gráficos (base V07)
  35: par(35, AULAS_VISIONARIO_BASE, 7, [R35_M1, R35_M2]),
}
