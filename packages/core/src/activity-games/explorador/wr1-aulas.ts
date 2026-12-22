import { AULAS_ARQUITETO_BASE } from '../aulas-arquiteto'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { momentoDe, type PassoVis, temaVisionario, visionario } from './wr-comum'

/**
 * Os dois momentos das aulas do Visionário do grupo wr1, que reaproveitam o brinquedo do Arquiteto:
 * V01←A01, V02←A02, V03←A03, V04←A12, V05←A06, V06←A10, V07←A13, V11←A19, V12←A04 e V13←A05.
 *
 * Os protótipos (`gen-aulas-vis/vNN.py`, canvas de 18/12/2026) são os do Arquiteto com o mesmo
 * brinquedo, os mesmos números, falas, dicas, "No vídeo:", plano e previsão (conferido linha a
 * linha contra `gen-aulas-arq/aNN.py`); mudam só o tema (o do módulo do Visionário) e o passo
 * final: no lugar da revisão (`REVISAR`), a fronteira (`FRONTEIRA`). Por isso cada momento parte
 * do momento do Arquiteto correspondente e passa por `visionario` com o tema, a previsão e a
 * fronteira do protótipo. A fala da condição certa é a da festa (`explanation`).
 */

const par = (
  aula: number,
  aulaArquiteto: number,
  [m1, m2]: readonly [PassoVis, PassoVis],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  visionario(momentoDe(AULAS_ARQUITETO_BASE, aulaArquiteto, 1), temaVisionario(aula), m1),
  visionario(momentoDe(AULAS_ARQUITETO_BASE, aulaArquiteto, 2), temaVisionario(aula), m2),
]

export const WR1_AULAS: AulasFaiscaDoGrupo = {
  // V01 · As casas do número (base A01)
  1: par(1, 1, [
    {
      prever: {
        perg: 'Com 0, 3 e 4, o maior número vai passar de 400?',
        ops: ['Passa de 400', 'Não passa'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Para formar o maior número, o zero sempre vai na unidade.',
        casos: [
          { t: '2, 5 e 8', fala: 'Com 2, 5 e 8 não há zero: 852 nem testa a afirmação.' },
          { t: '0, 3 e 7', fala: '0, 3 e 7 dá 730: o zero na unidade. Este caso só confirma.' },
          { t: '0, 0 e 4', fala: '0, 0 e 4 dá 400: um zero tem de ir na dezena. A afirmação cai!' },
        ],
        casoCerto: 2,
        perg: 'Para a afirmação valer, o que precisa estar nos dados?',
        condicoes: [
          {
            t: 'Os cartões não podem ter o 7.',
            porque: 'O 7 não tem nada com isso: 0, 0 e 4 não tem 7 e a afirmação falha.',
          },
          { t: 'Há um só zero entre os 3 cartões.', porque: '' },
          {
            t: 'Os cartões chegam em ordem.',
            porque: 'A ordem em que chegam não muda a casa onde cada um rende mais.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'Agora o 3 vira 5. O maior número muda?',
        ops: ['Fica maior', 'Fica igual', 'Fica menor'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Trocar dois algarismos de lugar sempre muda o número.',
        casos: [
          {
            t: '550: trocar os dois 5',
            fala: 'Trocar os dois 5 de 550 dá 550 de novo. A afirmação cai!',
          },
          { t: '540: trocar 4 e 0', fala: '540 vira 504: muda. Este caso só confirma.' },
          { t: '540: trocar 5 e 4', fala: '540 vira 450: muda. Este caso também só confirma.' },
        ],
        casoCerto: 0,
        perg: 'Quando trocar dois algarismos muda mesmo o número?',
        condicoes: [
          {
            t: 'Quando o número tem um zero.',
            porque: '550 tem zero e não muda ao trocar os dois 5.',
          },
          {
            t: 'Quando o número passa de 100.',
            porque: '550 passa de 100 e não muda ao trocar os dois 5.',
          },
          { t: 'Quando os dois algarismos trocados são diferentes.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // V02 · A barra que se reparte (base A02)
  2: par(2, 2, [
    {
      prever: {
        perg: 'Vão sobrar mais ou menos que 6 peças?',
        ops: ['Mais que 6', 'Menos que 6'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Usar 1/2 e depois 1/3 do resto sempre deixa peças inteiras.',
        casos: [
          {
            t: '18 peças',
            fala: '18: usa 9, restam 9; usa 3, sobram 6. Tudo inteiro: este caso só confirma.',
          },
          {
            t: '12 peças, usando só 1/4',
            fala: 'Usar só 1/4 não é usar 1/2 e depois 1/3: nem testa a afirmação.',
          },
          {
            t: '10 peças',
            fala: '10: usa 5, restam 5. Um terço de 5 não é inteiro. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        perg: 'Para a afirmação valer, o que precisa ter o total?',
        condicoes: [
          {
            t: 'O total é par.',
            porque: '10 é par: a metade dá 5, mas 5 não se reparte em 3 partes inteiras.',
          },
          { t: 'O total é múltiplo de 6.', porque: '' },
          {
            t: 'O total termina em 0.',
            porque: '10 termina em 0 e mesmo assim restam 5, que não se divide por 3.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'Agora são 24 peças, o dobro. Sobra o dobro de antes?',
        ops: ['Sim, o dobro', 'Não'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Um terço do resto é o mesmo que um terço das peças do começo.',
        casos: [
          {
            t: '24, sem usar nada antes',
            fala: 'Sem nada usado, o resto é o total: 1/3 de 24 = 8 nos dois. Só confirma.',
          },
          {
            t: '24, usada a metade antes',
            fala: 'O resto é 12: 1/3 dá 4. Do começo, 1/3 de 24 dá 8. A afirmação cai!',
          },
          {
            t: 'Metade de 24',
            fala: 'Aqui não há terço nenhum: metade de 24 nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        perg: 'Quando o terço do resto é o terço do começo?',
        condicoes: [
          { t: 'Quando nada foi usado antes do terço.', porque: '' },
          {
            t: 'Quando o total é múltiplo de 3.',
            porque: '24 é múltiplo de 3, mas o resto é 12: o terço dá 4, não 8.',
          },
          {
            t: 'Quando o total é par.',
            porque: '24 é par, e o resto 12 dá 4, não 8. O inteiro mudou.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // V03 · A posição no ciclo (base A03)
  3: par(3, 3, [
    {
      prever: {
        perg: 'A posição 23 cai no começo, no meio ou no fim de um bloco?',
        ops: ['Começo', 'Meio', 'Fim'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Posições que terminam no mesmo algarismo têm o mesmo símbolo.',
        casos: [
          {
            t: '23 e 53',
            fala: '53 = 17 blocos de 3 + 2: círculo, como o 23. Este caso só confirma.',
          },
          {
            t: '23 e 13',
            fala: '13 = 4 blocos de 3 + 1: estrela. O 23 é círculo. A afirmação cai!',
          },
          { t: '23 e 26', fala: '23 e 26 nem terminam no mesmo algarismo: nem testa a afirmação.' },
        ],
        casoCerto: 1,
        perg: 'Quando duas posições têm, de fato, o mesmo símbolo?',
        condicoes: [
          {
            t: 'Quando as duas são ímpares.',
            porque: '23 e 13 são ímpares, e uma dá círculo e a outra, estrela.',
          },
          { t: 'Quando a diferença entre elas é múltiplo de 3.', porque: '' },
          {
            t: 'Quando as duas passam de 10.',
            porque: '23 e 13 passam de 10 e têm símbolos diferentes.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: { perg: 'Na posição 30, o resto por 3 vai ser zero?', ops: ['Sim', 'Não'], certo: 0 },
      fronteira: {
        afirmacao: 'Se começa estrela, círculo, quadrado, a posição 30 é quadrado.',
        casos: [
          {
            t: 'Começa igual e muda',
            fala: 'Estrela, círculo, quadrado e depois só estrelas: o 30 é estrela. A afirmação cai!',
          },
          {
            t: 'Bloco declarado: repete',
            fala: 'Com o bloco que se repete, 30 = 10 blocos: quadrado. Este caso só confirma.',
          },
          {
            t: 'Só até a posição 3',
            fala: 'Até a posição 3 tudo está nos dados: nem chega ao 30, nem testa.',
          },
        ],
        casoCerto: 0,
        perg: 'Para a afirmação valer, o que precisa ser dito?',
        condicoes: [
          {
            t: 'Que os 3 primeiros sejam diferentes.',
            porque: 'No caso que muda, os 3 primeiros são diferentes e o 30 é estrela.',
          },
          {
            t: 'Que a posição seja múltipla de 3.',
            porque: '30 é múltiplo de 3 e, no caso que muda, o 30 é estrela.',
          },
          { t: 'Que o bloco de 3 se repita sempre.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // V04 · A escala do mapa (base A12)
  4: par(4, 12, [
    {
      prever: {
        perg: '3 cm no mapa: na rua dá mais ou menos que 100 m?',
        ops: ['Mais de 100 m', 'Menos de 100 m'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Na escala 1 : 2000, tudo no real é 2000 vezes o do mapa.',
        casos: [
          { t: 'Segmento de 3 cm', fala: '3 cm viram 3 × 2000 = 6000 cm. Este caso só confirma.' },
          {
            t: 'Contorno da praça: 10 cm',
            fala: 'Contorno também é comprimento: 10 cm viram 20000 cm. Só confirma.',
          },
          {
            t: 'Área de 1 cm² no mapa',
            fala: '1 cm² vira 2000 cm × 2000 cm = 4 000 000 cm². A afirmação cai!',
          },
        ],
        casoCerto: 2,
        perg: 'Quando o fator 2000 vale de verdade?',
        condicoes: [
          {
            t: 'Quando a figura é um quadrado.',
            porque: 'No quadrado, o lado vira 2000 vezes, mas a área, 2000 × 2000 vezes.',
          },
          { t: 'Quando se mede um comprimento.', porque: '' },
          {
            t: 'Quando a medida no mapa é pequena.',
            porque: '1 cm² é pequeno e mesmo assim a área cresce 2000 × 2000 vezes.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'A escala passou para 1 : 4000. E a distância de verdade?',
        ops: ['Dobra', 'Fica igual', 'Cai pela metade'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Se uma grandeza dobra, a outra também dobra.',
        casos: [
          {
            t: '1 → 2 torneiras iguais',
            fala: 'Com 2 torneiras iguais, o tanque enche na metade do tempo. A afirmação cai!',
          },
          {
            t: '3 cm → 6 cm no mapa',
            fala: 'Na mesma escala, 6 cm dão o dobro de metros. Este caso só confirma.',
          },
          {
            t: 'Escala 1 : 2000 → 1 : 4000',
            fala: 'Cada cm passa a valer o dobro: 60 m viram 120 m. Também só confirma.',
          },
        ],
        casoCerto: 0,
        perg: 'Quando dobrar uma grandeza dobra a outra?',
        condicoes: [
          {
            t: 'Quando as duas são números inteiros.',
            porque: '1 e 2 torneiras são inteiros, e o tempo cai pela metade.',
          },
          {
            t: 'Quando uma depende da outra.',
            porque: 'O tempo depende das torneiras, mas cai pela metade quando elas dobram.',
          },
          { t: 'Quando a razão entre as duas fica constante.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // V05 · Os sinais que coincidem (base A06)
  5: par(5, 6, [
    {
      prever: {
        perg: 'Os sinais voltam a tocar juntos antes de 1 minuto?',
        ops: ['Antes', 'Depois'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Sinais de a e b segundos se reencontram primeiro em a × b.',
        casos: [
          {
            t: '4 e 9 s',
            fala: '4 e 9: o 1º encontro é aos 36 s, e 36 = 4 × 9. Este caso só confirma.',
          },
          {
            t: 'Um sinal só, de 12 s',
            fala: 'Com um sinal só, não há encontro: nem testa a afirmação.',
          },
          {
            t: '6 e 8 s',
            fala: '6 e 8: tocam juntos aos 24 s, antes de 6 × 8 = 48. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        perg: 'Quando o 1º encontro é mesmo em a × b?',
        condicoes: [
          {
            t: 'Quando a é menor que b.',
            porque: '6 é menor que 8, e o encontro vem aos 24, não aos 48.',
          },
          {
            t: 'Quando a e b são pares.',
            porque: '6 e 8 são pares, e o encontro vem aos 24, antes de 48.',
          },
          { t: 'Quando o único divisor comum de a e b é 1.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: '16 e 24. Vão coincidir antes de 16 × 24 segundos?',
        ops: ['Antes', 'Só em 16 × 24'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'O 1º encontro é sempre no tempo do sinal mais lento.',
        casos: [
          {
            t: '10 e 15 s',
            fala: '10 e 15: A toca aos 10, 20, 30. O encontro é aos 30, não aos 15. A afirmação cai!',
          },
          {
            t: '8 e 24 s',
            fala: '8 e 24: A toca aos 8, 16, 24. Encontram-se aos 24. Só confirma.',
          },
          {
            t: 'Dois sinais de 24 s',
            fala: 'Sinais iguais tocam sempre juntos: aos 24 s. Também só confirma.',
          },
        ],
        casoCerto: 0,
        perg: 'Quando o encontro é no tempo do mais lento?',
        condicoes: [
          { t: 'Quando o tempo maior é múltiplo do menor.', porque: '' },
          {
            t: 'Quando os dois tempos são múltiplos de 5.',
            porque: '10 e 15 são múltiplos de 5, e o encontro é aos 30, não aos 15.',
          },
          {
            t: 'Quando o mais lento passa de 12 s.',
            porque: '15 passa de 12, e o 1º encontro é aos 30, não aos 15.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // V06 · Os candidatos (base A10)
  6: par(6, 10, [
    {
      prever: {
        perg: 'Quantos pares somam 7 e têm diferença 3?',
        ops: ['Nenhum', 'Um só', 'Vários'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Para qualquer soma e diferença, há dois inteiros que as cumprem.',
        casos: [
          {
            t: 'Soma 9, diferença 3',
            fala: 'Maior 6 e menor 3: 6 + 3 = 9 e 6 − 3 = 3. Este caso só confirma.',
          },
          {
            t: 'Soma 7, diferença 2',
            fala: '7 + 2 = 9, e o maior seria 9 ÷ 2 = 4,5: não é inteiro. A afirmação cai!',
          },
          {
            t: 'Soma 8, diferença 0',
            fala: 'Diferença 0: os dois são 4. Inteiros de novo: este caso só confirma.',
          },
        ],
        casoCerto: 1,
        perg: 'Para haver dois inteiros, o que soma e diferença precisam ter?',
        condicoes: [
          { t: 'As duas são pares, ou as duas são ímpares.', porque: '' },
          {
            t: 'A soma é maior que a diferença.',
            porque: '7 é maior que 2, e o maior daria 9 ÷ 2 = 4,5.',
          },
          {
            t: 'A diferença não é zero.',
            porque: 'A diferença 2 não é zero, e o maior daria 4,5.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'Agora a diferença é 0. Os dois números vão ser…',
        ops: ['Iguais', 'Diferentes'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Se x² = 16, então x = 4.',
        casos: [
          { t: 'x = 4', fala: '4² = 16: o 4 resolve. Este caso só confirma.' },
          { t: 'x² = 25', fala: 'x² = 25 é outra equação: nem testa a afirmação.' },
          { t: 'x = −4', fala: '(−4)² = 16 também: o −4 resolve e não é 4. A afirmação cai!' },
        ],
        casoCerto: 2,
        perg: 'Quando x² = 16 dá só x = 4?',
        condicoes: [
          { t: 'Quando x é inteiro.', porque: '−4 é inteiro, e (−4)² = 16 também.' },
          { t: 'Quando x é uma medida: x ≥ 0.', porque: '' },
          {
            t: 'Quando conferimos que 4² = 16.',
            porque: 'Conferir o 4 não exclui o −4: (−4)² = 16 também.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // V07 · Duas regras (base A13)
  7: par(7, 13, [
    {
      prever: {
        perg: 'f começa em 2 e g em 7. A saída de f vai alcançar a de g?',
        ops: ['Vai alcançar', 'Nunca alcança'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Duas regras afins sempre têm a mesma saída em algum x.',
        casos: [
          { t: '2x + 2 e x + 7', fala: 'Em x = 5, as duas dão 12. Este caso só confirma.' },
          {
            t: '2x + 2 e 2x + 7',
            fala: 'A distância fica sempre 5: as saídas nunca se igualam. A afirmação cai!',
          },
          {
            t: '2x + 2 e 2x + 2',
            fala: 'É a mesma regra: empata em todo x. Este caso também só confirma.',
          },
        ],
        casoCerto: 1,
        perg: 'Quando duas regras afins se encontram de verdade?',
        condicoes: [
          { t: 'Quando os números que multiplicam x são diferentes.', porque: '' },
          {
            t: 'Quando os números somados são diferentes.',
            porque: '2 e 7 são diferentes, e 2x + 2 e 2x + 7 nunca se encontram.',
          },
          {
            t: 'Quando uma começa abaixo da outra.',
            porque: '2x + 2 começa abaixo de 2x + 7 e nunca a alcança.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'Agora 2x + 4 e x + 8. O empate vem antes de x = 5?',
        ops: ['Antes', 'Em x = 5', 'Depois'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'g(x) = x + 8 fica acima de f(x) = 2x + 4 para todo x.',
        casos: [
          { t: 'x = 2', fala: 'Em x = 2, f dá 8 e g dá 10: g acima. Este caso só confirma.' },
          { t: 'x = −1', fala: 'Em x = −1, f dá 2 e g dá 7: g acima de novo. Também só confirma.' },
          { t: 'x = 6', fala: 'Em x = 6, f dá 16 e g dá 14: f passou de g. A afirmação cai!' },
        ],
        casoCerto: 2,
        perg: 'Para que valores de x a afirmação vale?',
        condicoes: [
          { t: 'Para x positivo.', porque: '6 é positivo, e f(6) = 16 passa de g(6) = 14.' },
          { t: 'Para x menor que 4.', porque: '' },
          { t: 'Para x inteiro.', porque: '6 é inteiro, e f(6) = 16 passa de g(6) = 14.' },
        ],
        certa: 1,
      },
    },
  ]),
  // V11 · Caixas e separadores (base A19)
  11: par(11, 19, [
    {
      prever: {
        perg: '2 objetos iguais em 3 caixas. Quantas distribuições?',
        ops: ['Menos de 9', '9', 'Mais de 9'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Distribuir n objetos em 3 caixas dá sempre 3ⁿ maneiras.',
        casos: [
          {
            t: '1 objeto, 3 caixas',
            fala: '1 objeto: 3 maneiras, e 3¹ = 3. Igual ou diferente, tanto faz. Só confirma.',
          },
          {
            t: '2 bolas de cores diferentes',
            fala: 'Cada bola escolhe a caixa: 3 × 3 = 9 = 3². Este caso só confirma.',
          },
          {
            t: '2 bolas iguais',
            fala: '2 bolas iguais: são as 6 filas da lista, não 9. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        perg: 'Para a afirmação valer, o que precisa ser verdade?',
        condicoes: [
          {
            t: 'Pode haver caixa vazia.',
            porque: 'Com 2 bolas iguais a caixa vazia vale, e mesmo assim são 6, não 9.',
          },
          { t: 'Os objetos são todos diferentes entre si.', porque: '' },
          {
            t: 'Há menos objetos que caixas.',
            porque: '2 bolas iguais em 3 caixas: menos objetos, e são 6, não 9.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'De 2 para 4 objetos. As distribuições...',
        ops: ['Dobram', 'Mais que dobram', 'Menos que dobram'],
        certo: 1,
      },
      fronteira: {
        afirmacao: '4 objetos iguais em 3 caixas dão sempre 15 distribuições.',
        casos: [
          {
            t: 'Nenhuma caixa vazia',
            fala: 'Com 1 em cada caixa, sobra 1 objeto: só 3 filas, não 15. A afirmação cai!',
          },
          {
            t: 'Caixa vazia vale',
            fala: 'Caixa vazia vale: 6 posições, escolha 2, 15 filas. Este caso só confirma.',
          },
          {
            t: '5 objetos iguais',
            fala: 'Com 5 objetos o problema é outro: nem testa a afirmação sobre 4.',
          },
        ],
        casoCerto: 0,
        perg: 'Quando as 15 distribuições valem de verdade?',
        condicoes: [
          {
            t: 'Quando os objetos são iguais.',
            porque: 'Sem caixa vazia os objetos seguem iguais, e são só 3 filas.',
          },
          {
            t: 'Quando as caixas têm nome.',
            porque: 'Sem caixa vazia as caixas seguem com nome, e são só 3 filas.',
          },
          { t: 'Quando qualquer caixa pode ficar vazia.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // V12 · A tabela dos pares (base A04)
  12: par(12, 4, [
    {
      prever: {
        perg: '2 símbolos e 5 molduras: há mais de 7 pares?',
        ops: ['Mais de 7', 'Até 7'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Os pares possíveis são sempre símbolos × molduras.',
        casos: [
          {
            t: '3 pães e 4 recheios',
            fala: '3 × 4 = 12 lanches, e todos valem. Este caso só confirma.',
          },
          {
            t: '2 × 5 com 1 par proibido',
            fala: 'A tabela tem 10 casas, mas a do cadeado não vale: 9 pares. A afirmação cai!',
          },
          {
            t: '1 símbolo e 5 molduras',
            fala: '1 × 5 = 5: uma linha só, e todas valem. Também só confirma.',
          },
        ],
        casoCerto: 1,
        perg: 'Quando símbolos × molduras conta os pares que valem?',
        condicoes: [
          {
            t: 'Quando há mais molduras que símbolos.',
            porque: '2 símbolos e 5 molduras: há mais molduras, e o cadeado tira 1 par.',
          },
          {
            t: 'Quando o total passa de 9.',
            porque: 'O total 10 passa de 9, mas o par do cadeado não pode ser feito.',
          },
          { t: 'Quando nenhum par é proibido.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: '4 símbolos, 4 molduras, 1 proibido. Passa de 12?',
        ops: ['Passa', 'Não passa'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Para contar "com A ou com B", basta somar os dois grupos.',
        casos: [
          {
            t: 'Com estrela ou com círculo',
            fala: '4 + 4 = 8, mas a estrela no círculo conta 2 vezes: são 7. A afirmação cai!',
          },
          {
            t: 'Com estrela ou com lua',
            fala: 'A linha da estrela e a da lua não se cruzam: 4 + 4 = 8. Só confirma.',
          },
          {
            t: 'Só com gota',
            fala: 'Só um grupo, sem "ou": não há o que somar. Nem testa a afirmação.',
          },
        ],
        casoCerto: 0,
        perg: 'Quando somar os dois grupos dá a conta certa?',
        condicoes: [
          {
            t: 'Quando os dois grupos têm 4 pares.',
            porque: 'Estrela e círculo têm 4 pares cada, e a soma passa: são 7.',
          },
          { t: 'Quando nenhum par está nos dois grupos.', porque: '' },
          {
            t: 'Quando a tabela é quadrada, 4 por 4.',
            porque: 'A tabela 4 por 4 é quadrada, e a estrela no círculo conta 2 vezes.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // V13 · O pior caso (base A05)
  13: par(13, 5, [
    {
      prever: {
        perg: 'Para garantir 4 numa caixa, com 2 caixas, bastam 4 peças?',
        ops: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Com 7 peças em 2 caixas, cada caixa fica com 3 ou mais.',
        casos: [
          { t: '6 peças: 3 e 3', fala: 'São 6 peças, não 7: este caso nem testa a afirmação.' },
          {
            t: '7 peças: 7 e 0',
            fala: 'Tudo numa caixa: 7 e 0. A outra fica vazia. A afirmação cai!',
          },
          { t: '7 peças: 4 e 3', fala: '4 e 3: as duas têm 3 ou mais. Este caso só confirma.' },
        ],
        casoCerto: 1,
        perg: 'Para a afirmação valer, o que precisa ser verdade?',
        condicoes: [
          {
            t: 'Há mais peças que caixas.',
            porque: '7 e 0 tem mais peças que caixas, e uma fica vazia.',
          },
          {
            t: 'A média passa de 3 por caixa.',
            porque: '7 e 0 tem média 3,5 por caixa, e uma fica vazia.',
          },
          { t: 'Nenhuma caixa fica com mais de 4.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'Com 4 caixas, precisa de 14 peças ou mais?',
        ops: ['Menos de 14', '14 ou mais'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Com 3 peças por caixa ou mais, alguma caixa tem 4.',
        casos: [
          {
            t: '2 caixas, 5 peças',
            fala: '5 peças é menos que 3 por caixa: este caso nem testa a afirmação.',
          },
          {
            t: '4 caixas, 13 peças',
            fala: '13 passa de 12: alguma caixa fica com 4. Este caso só confirma.',
          },
          {
            t: '4 caixas, 12 peças',
            fala: '3, 3, 3 e 3 usa as 12 e nenhuma caixa chega a 4. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        perg: 'Para garantir 4 numa caixa, o que precisa valer?',
        condicoes: [
          { t: 'Mais de 3 peças por caixa: 13 ou mais em 4.', porque: '' },
          {
            t: 'As peças caem ao acaso.',
            porque: 'Ao acaso pode sair 3, 3, 3 e 3 com 12: nenhuma caixa tem 4.',
          },
          {
            t: 'A média é de 3 por caixa.',
            porque: '12 em 4 tem média 3, e 3, 3, 3 e 3 não tem caixa com 4.',
          },
        ],
        certa: 0,
      },
    },
  ]),
}
