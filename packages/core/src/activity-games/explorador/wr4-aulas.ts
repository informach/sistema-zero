import { AULAS_ARQUITETO_BASE } from '../aulas-arquiteto'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { momentoDe, type PassoVis, temaVisionario, visionario } from './wr-comum'

/**
 * Os dois momentos das aulas do Visionário do grupo wr4 (V35–V42), que reaproveitam o brinquedo do
 * Arquiteto: V35←A32 (guardar em caixas), V36←A33 (a unidade importa), V37←A34 (a linha do tempo),
 * V38←A35 (o menor contorno), V39←A36 (o quadro das trocas), V40←A37 (o retângulo dos produtos),
 * V41←A38 (dividir em etapas) e V42←A30 (o quadrado mágico). Arquivo do agente deste grupo: só
 * ele mexe aqui.
 *
 * Os protótipos (`V35-Guardar` … `V42-Magico`, canvas de 18/12/2026) são os do Arquiteto com o
 * mesmo brinquedo, os mesmos números, falas, dicas, "No vídeo:", plano e previsão; mudam só o tema
 * (o do módulo do Visionário) e a revisão do colega, que vira a fronteira (`FRONTEIRA`). Por isso
 * cada momento parte do momento do Arquiteto e passa por `visionario` com a previsão e a fronteira
 * do protótipo, copiadas de `vNN.py` como estão. Todas são aulas de 2 vídeos: o momento 1 é a
 * própria verificação do vídeo 2.
 */

const V35: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: '31 peças em caixas de 5: bastam 6 caixas?',
      ops: ['Bastam', 'Precisa mais'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'O número de caixas é sempre o quociente da divisão mais 1.',
      casos: [
        {
          t: '31 peças, caixa sem limite',
          fala: 'Sem limite não há divisão: uma caixa guarda tudo. Nem testa a afirmação.',
        },
        {
          t: '32 peças, caixas de 5',
          fala: '32 ÷ 5 dá 6 e sobram 2: 6 + 1 = 7 caixas. Este caso só confirma.',
        },
        {
          t: '30 peças, caixas de 5',
          fala: '30 ÷ 5 = 6 e não sobra nada: bastam 6 caixas, não 7. A afirmação cai!',
        },
      ],
      casoCerto: 2,
      perg: 'Para a afirmação valer, o que precisa acontecer?',
      condicoes: [
        {
          t: 'Ter mais de 5 peças.',
          porque: '30 é mais que 5, e 30 peças cabem em 6 caixas, não em 7.',
        },
        { t: 'A divisão deixar sobra: resto maior que 0.', porque: '' },
        {
          t: 'As caixas serem de 5.',
          porque: 'Com caixas de 5, as 30 peças cabem em 6 caixas, não em 7.',
        },
      ],
      certa: 1,
    },
  },
  {
    prever: {
      perg: '47 em caixas de 6: vai sobrar peça depois das caixas cheias?',
      ops: ['Sobra', 'Fica certinho'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Arredondar a divisão para o inteiro mais perto dá as caixas.',
      casos: [
        {
          t: '31 peças, caixas de 5',
          fala: '31 ÷ 5 = 6,2, que arredonda para 6. Mas sobra 1 peça: são 7. A afirmação cai!',
        },
        {
          t: '47 peças, caixas de 6',
          fala: '47 ÷ 6 dá quase 7,8, que arredonda para 8: são 8 mesmo. Só confirma.',
        },
        {
          t: '48 peças, caixas de 6',
          fala: '48 ÷ 6 = 8 exato: não há o que arredondar. Nem testa a afirmação.',
        },
      ],
      casoCerto: 0,
      perg: 'Quando arredondar para o mais perto dá certo?',
      condicoes: [
        {
          t: 'Quando há mais de 30 peças.',
          porque: '31 passa de 30, e 6,2 arredondado dá 6: falta a caixa da sobra.',
        },
        {
          t: 'Quando cada caixa leva um número ímpar.',
          porque: 'Caixas de 5 levam um número ímpar, e 6,2 arredondado deu 6.',
        },
        { t: 'Quando a sobra é 0 ou ao menos meia caixa.', porque: '' },
      ],
      certa: 2,
    },
  },
]

const V36: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'A caixa aguenta 6 kg e já tem 5650 g. Ainda cabe mais de 1 kg?',
      ops: ['Mais de 1 kg', 'Menos de 1 kg'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'Para passar de kg para g, basta pôr três zeros no fim.',
      casos: [
        {
          t: '6 kg',
          fala: '6 com três zeros: 6000 g. E 6 kg são 6000 g mesmo. Este caso só confirma.',
        },
        {
          t: '2,5 kg',
          fala: '2,5 com três zeros vira 2,5000, que ainda é 2,5. Mas são 2500 g. A afirmação cai!',
        },
        {
          t: '5650 g',
          fala: '5650 g já está em gramas: não há kg para passar. Nem testa a afirmação.',
        },
      ],
      casoCerto: 1,
      perg: 'Para a afirmação valer, como precisa ser a medida?',
      condicoes: [
        { t: 'Os quilos são um número inteiro.', porque: '' },
        { t: 'O número é menor que 10.', porque: '2,5 é menor que 10, e 2,5000 não são 2500 g.' },
        {
          t: 'A medida é de massa, em kg.',
          porque: '2,5 kg é massa em kg, e pôr três zeros não dá 2500 g.',
        },
      ],
      certa: 0,
    },
  },
  {
    prever: {
      perg: 'Agora aguenta 3 kg e já tem 2475 g. Cabe mais ou menos que antes (350 g)?',
      ops: ['Mais que antes', 'Menos que antes'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Multiplicar por 1000 serve para qualquer troca de unidade.',
      casos: [
        { t: '3 kg em gramas', fala: '3 × 1000 = 3000 g, como na caixa. Este caso só confirma.' },
        {
          t: '2 L em mililitros',
          fala: '2 × 1000 = 2000 mL: 1 L tem 1000 mL. Também só confirma.',
        },
        {
          t: '2 m em centímetros',
          fala: '2 × 1000 = 2000, mas 1 m tem 100 cm: são 200 cm. A afirmação cai!',
        },
      ],
      casoCerto: 2,
      perg: 'Quando multiplicar por 1000 está certo?',
      condicoes: [
        {
          t: 'Quando a medida é um número inteiro.',
          porque: '2 é inteiro, e 2 m são 200 cm, não 2000 cm.',
        },
        { t: 'Quando 1 da unidade grande vale 1000 da pequena.', porque: '' },
        {
          t: 'Quando se passa para uma unidade menor.',
          porque: 'O cm é menor que o m, e a troca é de 100, não de 1000.',
        },
      ],
      certa: 1,
    },
  },
]

const V37: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'O evento passa das 10h por mais ou menos de 1 hora?',
      ops: ['Mais de 1 hora', 'Menos'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Começando às 9h45, passa das 10h por (duração − 15) minutos.',
      casos: [
        {
          t: 'dura 10 min',
          fala: '10 − 15 = −5? Ele acaba às 9h55 e nem chega às 10h. A afirmação cai!',
        },
        { t: 'dura 90 min', fala: '90 − 15 = 75, e acaba às 11h15. Este caso só confirma.' },
        {
          t: 'dura 15 min',
          fala: '15 − 15 = 0: acaba às 10h em ponto, sem passar. Também só confirma.',
        },
      ],
      casoCerto: 0,
      perg: 'Para a conta valer, como precisa ser a duração?',
      condicoes: [
        {
          t: 'Um número redondo de minutos.',
          porque: '10 é redondo, e com 10 min o evento acaba às 9h55.',
        },
        {
          t: 'O evento ser de manhã.',
          porque: '9h45 é de manhã, e com 10 min ele acaba antes das 10h.',
        },
        { t: 'Pelo menos 15 minutos.', porque: '' },
      ],
      certa: 2,
    },
  },
  {
    prever: { perg: 'O filme passa das 15h por mais de 1 hora?', ops: ['Mais', 'Menos'], certo: 0 },
    fronteira: {
      afirmacao: 'Somar minutos a um horário é como somar números comuns.',
      casos: [
        {
          t: '9h10 + 20 min',
          fala: '9h10 + 20 min = 9h30, e 910 + 20 = 930. Este caso só confirma.',
        },
        {
          t: '14h50 + 100 min',
          fala: 'Como número: 1450 + 100 = 1550. Mas 1 h tem 60 min: são 16h30. A afirmação cai!',
        },
        {
          t: '8h00 + 0 min',
          fala: 'Somar 0 min não muda nada: continua 8h00. Nem testa a afirmação.',
        },
      ],
      casoCerto: 1,
      perg: 'Quando somar como números comuns dá certo?',
      condicoes: [
        { t: 'Quando os minutos do horário + os somados não chegam a 60.', porque: '' },
        {
          t: 'Quando o horário é da tarde.',
          porque: '14h50 é da tarde, e 1550 daria 15h50 em vez de 16h30.',
        },
        {
          t: 'Quando se soma um número redondo.',
          porque: '100 é redondo, e somar como número deu 15h50, não 16h30.',
        },
      ],
      certa: 0,
    },
  },
]

const V38: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'O retângulo mais comprido, 1\u00a0×\u00a012, tem o menor contorno?',
      ops: ['Tem', 'Não tem'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'Com área 12, nenhum retângulo tem contorno menor que 14.',
      casos: [
        { t: '1 × 12', fala: '1 × 12 tem contorno 26, maior que 14. Este caso só confirma.' },
        { t: '4 × 4', fala: '4 × 4 tem área 16, não 12: nem testa a afirmação.' },
        {
          t: 'Quadrado de lado √12',
          fala: 'Lado √12 ≈ 3,46: área 12 e contorno ≈ 13,86, menor que 14. A afirmação cai!',
        },
      ],
      casoCerto: 2,
      perg: 'Para a afirmação valer, o que precisa estar declarado?',
      condicoes: [
        { t: 'Os lados são números inteiros.', porque: '' },
        {
          t: 'A área é exatamente 12.',
          porque: 'O quadrado de lado √12 tem área exatamente 12 e contorno ≈ 13,86.',
        },
        {
          t: 'O retângulo não pode ser girado.',
          porque: 'Girar não muda o contorno: o quadrado de lado √12 segue com ≈ 13,86.',
        },
      ],
      certa: 0,
    },
  },
  {
    prever: {
      perg: 'Com 24, o menor contorno vai ser o mais parecido com um quadrado?',
      ops: ['Sim', 'Não'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Testar alguns pares de lados basta para achar o menor contorno.',
      casos: [
        {
          t: '1 × 24, 2 × 12 e 3 × 8',
          fala: 'Desses 3, o menor é 22, mas 4 × 6 dá 20 e ficou de fora. A afirmação cai!',
        },
        {
          t: '3 × 8 e 4 × 6',
          fala: 'O 4 × 6 entrou no teste e o menor sai 20. Foi sorte: este caso só confirma.',
        },
        {
          t: '13: só 1 × 13',
          fala: '13 só forma 1 × 13: testar um já é testar todos. Nem testa a afirmação.',
        },
      ],
      casoCerto: 0,
      perg: 'Quando testar alguns pares basta de verdade?',
      condicoes: [
        {
          t: 'Quando são testados pelo menos 3 pares.',
          porque: 'Com 24, testei 3 pares e o menor, 4 × 6, ficou de fora.',
        },
        {
          t: 'Quando o número de quadradinhos é par.',
          porque: '24 é par, e os 3 testes deixaram de fora o 4 × 6, com 20.',
        },
        { t: 'Quando os testados são todos os pares de lados.', porque: '' },
      ],
      certa: 2,
    },
  },
]

const V39: readonly [PassoVis, PassoVis] = [
  {
    prever: { perg: '4006 − 1756 dá mais ou menos que 2000?', ops: ['Mais', 'Menos'], certo: 0 },
    fronteira: {
      afirmacao: 'Numa subtração, dá para tirar ordem por ordem sem nenhuma troca.',
      casos: [
        {
          t: '5876 − 1234',
          fala: 'Em cada ordem o de cima é maior: 5876 − 1234 = 4642, sem troca. Só confirma.',
        },
        { t: '4006 − 1756', fala: 'Nas dezenas, 0 − 5 não dá: precisa trocar. A afirmação cai!' },
        { t: '4006 + 1756', fala: 'Isso é uma soma, não uma subtração: nem testa a afirmação.' },
      ],
      casoCerto: 1,
      perg: 'Para tirar sem troca, o que precisa valer?',
      condicoes: [
        {
          t: 'O número de cima é maior que o de baixo.',
          porque: '4006 é maior que 1756, e mesmo assim 0 − 5 nas dezenas pede troca.',
        },
        { t: 'Em cada ordem, o algarismo de cima é ≥ o de baixo.', porque: '' },
        {
          t: 'Os dois números têm 4 algarismos.',
          porque: '4006 e 1756 têm 4 algarismos, e mesmo assim falta nas dezenas.',
        },
      ],
      certa: 1,
    },
  },
  {
    prever: { perg: '3005 − 1248 vai precisar de troca?', ops: ['Vai', 'Não vai'], certo: 0 },
    fronteira: {
      afirmacao: 'Quando falta numa ordem, basta uma troca com a ordem vizinha.',
      casos: [
        {
          t: '52 − 18: unidades',
          fala: '2 − 8 falta; troco 1 das 5 dezenas: 12 − 8 = 4. Este caso só confirma.',
        },
        {
          t: '4006 − 1756: unidades',
          fala: '6 − 6 = 0: nas unidades não falta nada. Nem testa a afirmação.',
        },
        {
          t: '3005 − 1248: unidades',
          fala: '5 − 8 falta, e as dezenas têm 0: a troca desce do milhar. A afirmação cai!',
        },
      ],
      casoCerto: 2,
      perg: 'Quando uma troca com a vizinha basta de verdade?',
      condicoes: [
        { t: 'Quando a ordem vizinha não é zero.', porque: '' },
        {
          t: 'Quando o número de cima é o maior.',
          porque: '3005 é o maior, e a vizinha das unidades tem 0: uma troca não basta.',
        },
        {
          t: 'Quando os dois números têm 4 algarismos.',
          porque: '3005 e 1248 têm 4 algarismos, e a troca precisa descer do milhar.',
        },
      ],
      certa: 0,
    },
  },
]

const V40: readonly [PassoVis, PassoVis] = [
  {
    prever: { perg: '26 × 15 passa de 300?', ops: ['Passa', 'Não passa'], certo: 0 },
    fronteira: {
      afirmacao: 'Com os dois lados de 2 algarismos, o corte sempre dá 4 partes.',
      casos: [
        { t: '26 × 15', fala: 'Corte 20 | 6 e 10 | 5: são 4 partes. Este caso só confirma.' },
        {
          t: '26 × 10',
          fala: '10 não tem unidade: o corte dá só 2 partes, 200 e 60. A afirmação cai!',
        },
        { t: '6 × 5', fala: '6 e 5 têm um algarismo só: nem testa a afirmação.' },
      ],
      casoCerto: 1,
      perg: 'Para o corte dar 4 partes, o que precisa valer?',
      condicoes: [
        {
          t: 'O produto passa de 100.',
          porque: '26 × 10 = 260 passa de 100, e o corte dá só 2 partes.',
        },
        { t: 'O primeiro lado é o maior.', porque: '26 é maior que 10, e o corte dá só 2 partes.' },
        { t: 'Nenhum dos dois lados termina em 0.', porque: '' },
      ],
      certa: 2,
    },
  },
  {
    prever: { perg: '34 × 12 passa de 400?', ops: ['Passa', 'Não passa'], certo: 0 },
    fronteira: {
      afirmacao: 'Multiplicar por cada algarismo do 2º fator e somar dá o produto.',
      casos: [
        { t: '34 × 12', fala: '34 × 1 + 34 × 2 = 102, mas 34 × 12 = 408. A afirmação cai!' },
        { t: '34 × 2', fala: '2 tem um só algarismo: 34 × 2 = 68. Este caso só confirma.' },
        { t: '0 × 12', fala: '0 × 1 + 0 × 2 = 0 = 0 × 12. Só confirma, porque tudo vezes 0 dá 0.' },
      ],
      casoCerto: 0,
      perg: 'Quando multiplicar por cada algarismo e somar dá certo?',
      condicoes: [
        { t: 'Quando o 2º fator tem um só algarismo.', porque: '' },
        {
          t: 'Quando o 2º fator é menor que 20.',
          porque: '12 é menor que 20, e 34 × 1 + 34 × 2 dá 102, não 408.',
        },
        {
          t: 'Quando os algarismos do 2º fator são diferentes.',
          porque: '1 e 2 são diferentes, e mesmo assim a soma dá 102, não 408.',
        },
      ],
      certa: 0,
    },
  },
]

const V41: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: '1125 ÷ 7: dá mais de 100 grupos?',
      ops: ['Mais de 100', 'Menos de 100'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Num problema de divisão, a resposta é sempre o quociente.',
      casos: [
        {
          t: '1125 ÷ 7: grupos completos',
          fala: 'Cabem 160 grupos completos de 7: a resposta é o quociente. Só confirma.',
        },
        {
          t: '1120 pessoas, vans de 7',
          fala: '1120 = 7 × 160 + 0: 160 vans levam todos. Só confirma: o resto é 0.',
        },
        {
          t: '1125 pessoas, vans de 7',
          fala: '160 vans deixam 5 pessoas de fora: é preciso ter 161. A afirmação cai!',
        },
      ],
      casoCerto: 2,
      perg: 'Quando a resposta é mesmo o quociente?',
      condicoes: [
        {
          t: 'Quando o dividendo passa de 1000.',
          porque: '1125 passa de 1000, e as 5 pessoas de fora pedem a van 161.',
        },
        { t: 'Quando só contam os grupos completos, ou o resto é 0.', porque: '' },
        {
          t: 'Quando o divisor é 7.',
          porque: 'Nas vans o divisor é 7, e mesmo assim é preciso ter 161, não 160.',
        },
      ],
      certa: 1,
    },
  },
  {
    prever: { perg: '950 ÷ 6: o resto pode ser 6?', ops: ['Pode', 'Não pode'], certo: 1 },
    fronteira: {
      afirmacao: 'O resto de uma divisão é o último algarismo do número.',
      casos: [
        {
          t: '950 ÷ 6',
          fala: '950 termina em 0, mas 950 = 6 × 158 + 2: o resto é 2. A afirmação cai!',
        },
        {
          t: '1125 ÷ 7',
          fala: '1125 = 7 × 160 + 5: o resto é 5, o último algarismo. Só confirma.',
        },
        {
          t: '950 ÷ 10',
          fala: '950 = 10 × 95 + 0: o resto é 0, o último algarismo. Também só confirma.',
        },
      ],
      casoCerto: 0,
      perg: 'Quando o resto é mesmo o último algarismo?',
      condicoes: [
        {
          t: 'Quando o divisor é menor que 10.',
          porque: '6 é menor que 10, e 950 ÷ 6 deixa resto 2, não 0.',
        },
        {
          t: 'Quando o número tem 3 algarismos.',
          porque: '950 tem 3 algarismos, e o resto da divisão por 6 é 2, não 0.',
        },
        { t: 'Quando o divisor é 10.', porque: '' },
      ],
      certa: 2,
    },
  },
]

const V42: readonly [PassoVis, PassoVis] = [
  {
    prever: {
      perg: 'De 1 a 9, sem repetir, em três linhas de mesma soma. Cada linha passa de 10?',
      ops: ['Passa', 'Não passa'],
      certo: 0,
    },
    fronteira: {
      afirmacao: 'Todo quadrado mágico 3 × 3 tem soma 15 em cada linha.',
      casos: [
        {
          t: '1, 2, 3 / 4, 5, 6 / 7, 8, 9',
          fala: 'As linhas somam 6, 15 e 24: não é mágico. Nem testa a afirmação.',
        },
        {
          t: '9, 2, 7 / 4, 6, 8 / 5, 10, 3',
          fala: 'Cada linha, coluna e diagonal soma 18. Por exemplo, 9 + 2 + 7 = 18. A afirmação cai!',
        },
        {
          t: '8, 1, 6 / 3, 5, 7 / 4, 9, 2',
          fala: 'São os números de 1 a 9, e tudo soma 15. Este caso só confirma.',
        },
      ],
      casoCerto: 1,
      perg: 'Qual condição garante a soma 15 em cada linha?',
      condicoes: [
        {
          t: 'Os números são menores que 11.',
          porque: 'Os números de 2 a 10 são menores que 11 e cada linha soma 18.',
        },
        { t: 'Usa os números de 1 a 9, uma vez cada.', porque: '' },
        {
          t: 'As diagonais também somam igual.',
          porque: 'As diagonais também somam 18. Em uma delas, 9 + 6 + 3 = 18.',
        },
      ],
      certa: 1,
    },
  },
  {
    prever: {
      perg: 'Com 2 a 10, cada número cresceu 1. A soma de cada linha cresce quanto?',
      ops: ['1', '3', '9'],
      certo: 1,
    },
    fronteira: {
      afirmacao: 'A soma de cada linha é sempre a soma de todos ÷ 3.',
      casos: [
        {
          t: '2 a 10, em 3 × 3',
          fala: '2 + 3 + … + 10 = 54, e 54 ÷ 3 = 18: cada linha soma 18. Só confirma.',
        },
        { t: '1 a 9, em 3 × 3', fala: '45 ÷ 3 = 15, e cada linha soma 15. Também só confirma.' },
        {
          t: '1 a 16, em 4 × 4',
          fala: 'Soma 136, e 136 ÷ 3 nem é inteiro: cada uma das 4 linhas soma 34. A afirmação cai!',
        },
      ],
      casoCerto: 2,
      perg: 'Quando a soma da linha é a soma de todos ÷ 3?',
      condicoes: [
        { t: 'Quando o quadrado tem 3 linhas.', porque: '' },
        {
          t: 'Quando os números são todos diferentes.',
          porque: 'De 1 a 16 são todos diferentes, e cada linha soma 34, não 136 ÷ 3.',
        },
        {
          t: 'Quando o quadrado é mágico.',
          porque: 'O 4 × 4 de 1 a 16 é mágico, e cada linha soma 136 ÷ 4 = 34.',
        },
      ],
      certa: 0,
    },
  },
]

/** Os dois momentos da aula `aula` do Visionário a partir da aula `base` do Arquiteto. */
const par = (
  aula: number,
  base: number,
  [p1, p2]: readonly [PassoVis, PassoVis],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  visionario(momentoDe(AULAS_ARQUITETO_BASE, base, 1), temaVisionario(aula), p1),
  visionario(momentoDe(AULAS_ARQUITETO_BASE, base, 2), temaVisionario(aula), p2),
]

export const WR4_AULAS: AulasFaiscaDoGrupo = {
  // V35 · Guardar em caixas (base A32): 31 em caixas de 5 → 7; 47 em caixas de 6 → 8.
  35: par(35, 32, V35),
  // V36 · A unidade importa (base A33): 6 kg, 5650 g → 350 g; 3 kg, 2475 g → 525 g.
  36: par(36, 33, V36),
  // V37 · A linha do tempo (base A34): 9h45 + 90 min → 75 depois das 10h; 14h50 + 100 → 90.
  37: par(37, 34, V37),
  // V38 · O menor contorno (base A35): 12 quadradinhos → 14; 24 → 20.
  38: par(38, 35, V38),
  // V39 · O quadro das trocas (base A36): 4006 − 1756 = 2250; 3005 − 1248 = 1757.
  39: par(39, 36, V39),
  // V40 · O retângulo dos produtos (base A37): 26 × 15 = 390; 34 × 12 = 408.
  40: par(40, 37, V40),
  // V41 · Dividir em etapas (base A38): 1125 ÷ 7 → 160, resto 5; 950 ÷ 6 → resto 2.
  41: par(41, 38, V41),
  // V42 · O quadrado mágico (base A30): 1 a 9 → cada linha 15; 2 a 10 → 18.
  42: par(42, 30, V42),
}
