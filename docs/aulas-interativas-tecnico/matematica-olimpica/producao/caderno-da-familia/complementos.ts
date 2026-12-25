/**
 * A solução escrita das rodadas em que a fala do Zappy só comemora ou explica a segunda pergunta.
 * Na tela a criança vê o tabuleiro resolvido; no papel, quem lê precisa da resposta. Cada uma foi
 * tirada da configuração da rodada. `dados.ts` reprova chave de rodada que não existe.
 */
import type { Faixa } from './dados'

export const COMPLEMENTOS: Record<Faixa, Readonly<Record<string, string>>> = {
  faisca: {
    'basico 5.3': 'A laranja.',
    'basico 6.2': 'Por exemplo: três setas para cima e duas para a direita.',
    'basico 6.3': 'Uma seta para cima, quatro para a direita e uma para baixo.',
    'basico 10.3': 'É o rosa, com dois olhos e chifres.',
    'intermediario 6.1':
      'Por exemplo: duas setas para cima, duas para a direita, duas para baixo e duas para a direita.',
    'intermediario 6.2':
      'São dez setas. Por exemplo: duas para a direita, uma para cima, três para baixo, duas para cima e duas para a direita.',
    'avancado 2.1':
      'Por exemplo: entra uma no 1º andar e duas no 2º. Ou entram duas no 1º e uma no 2º.',
    'avancado 4.2': 'Por exemplo: vermelho, azul, azul. E vermelho, azul, vermelho.',
    'avancado 6.1': 'A terceira seta batia na pedra. No lugar dela vai uma seta para a direita.',
    'avancado 10.1': 'É o rosa com chifres. Ajudam as perguntas sobre os chifres e sobre a cor.',
    'avancado 11.1': 'Por exemplo: uma estrela e um coração, sem nenhuma lua.',
    'avancado 12.2':
      'Faltavam cachorro, coelho e gato, nessa ordem, e também coelho, gato e cachorro.',
    'avancado 13.2': 'O primeiro e o terceiro.',
  },
  explorador: {
    'basico 3.1': 'O rosa, o azul e o roxo.',
    'basico 6.1':
      'Por exemplo: três vezes para a frente, vira à direita e mais três para a frente.',
    'basico 6.2': 'Na casa A.',
    'basico 10.1':
      'Por exemplo: três para a direita e duas para cima. Ou duas para cima e três para a direita.',
    'basico 10.2': 'Por exemplo: duas para a direita, três para cima e duas para a direita.',
    'basico 17.1':
      'Anteontem foi segunda, ontem foi terça, hoje é quarta, amanhã é quinta e depois de amanhã é sexta.',
    'basico 20.2': 'Por exemplo: 9 + 1, 8 + 2 e 7 + 3.',
    'basico 21.1': 'Por exemplo: uma nota de 5, duas de 2 e uma moeda de 1.',
    'basico 22.2':
      'Por exemplo: Dedé plantou 5 vasos com 2 flores em cada um. Quantas são ao todo?',
    'basico 25.1': 'A lata e a bola rolam. O dado e a caixa não rolam.',
    'basico 26.2':
      'O triângulo tem 3 lados, o retângulo tem 4, o pentágono tem 5 e o hexágono tem 6.',
    'basico 27.2': 'Dedé vê a flor, o peixe e a lua, nessa ordem.',
    'basico 29.1': 'Uma vez 1 litro e uma vez 500 mililitros.',
    'basico 29.2': 'Por exemplo: dois pesos de 500 gramas.',
    'basico 30.2': 'Por exemplo: 2 azuis, 2 verdes e 1 amarela.',
    'basico 31.1': 'Março tem 4 crianças, abril tem 2 e maio tem 3.',
    'basico 31.2': 'Maçã 3, banana 5 e uva 2.',
    'basico 32.1': 'Quatro pares.',
    'basico 32.2':
      'Por exemplo: a porta na parede, o sofá no meio, a mesa embaixo dele e o armário à esquerda dele.',
    'intermediario 3.1':
      'Por exemplo: uma fileira com torres de 2, 3 e 1. Depois, a mesma com mais um cubo atrás.',
    'intermediario 4.1': 'São 15 na fila. Dedé é o 3º e Debinha é a 12ª.',
    'intermediario 5.1': 'Por exemplo: uma nota de 5, uma de 2 e uma moeda de 50 centavos.',
    'intermediario 6.1': 'O 4º cartão. Ele vira à direita, e não à esquerda.',
    'intermediario 7.1': '14, 17, 41, 47, 71 e 74.',
    'intermediario 14.2': 'Só o triângulo sem listras não pode. Os outros quatro podem.',
    'intermediario 16.1':
      'Por exemplo: dois pesos de 500 gramas. Ou um de 500, dois de 200 e um de 100.',
    'intermediario 20.2': 'Por exemplo: 100 − 50, 90 − 40 e 80 − 30.',
    'intermediario 22.2': '4 vezes 3 são 12.',
    'intermediario 23.2':
      'Por exemplo: o pirata Dedé repartiu 30 moedas igualmente em 5 baús. Quantas há em cada baú?',
    'intermediario 25.1': 'Na ordem da foto: cone, bloco retangular e cubo.',
    'intermediario 25.2':
      'Só faces planas: cubo e pirâmide. Com parte redonda: cone, cilindro e esfera.',
    'intermediario 28.2': 'São 16:50.',
    'intermediario 30.2': 'Por exemplo: 6 azuis e 2 verdes.',
    'intermediario 31.1': '5 crianças escolheram peixe.',
    'intermediario 31.2': 'Maçã 6, banana 3 e uva 5.',
    'intermediario 32.2':
      'Por exemplo: três para baixo e uma para a direita, até o bebedouro. Uma para baixo, três para a direita e três para cima, até a mesa. Duas para a direita e três para baixo, até a saída.',
    'avancado 1.1': '506, 560, 605 e 650.',
    'avancado 2.2': 'Só a 24.',
    'avancado 4.2': 'Por exemplo: há 6 pratos e chegam 2. Ou há 10 pessoas e saem 2.',
    'avancado 5.2': 'Servem as de 20, 30 e 40 centímetros.',
    'avancado 9.1': 'Não vale sempre.',
    'avancado 14.2': 'Não vale sempre. Um dos cartões é um triângulo sem listras.',
    'avancado 21.2': 'Por exemplo: 300 + 200, 250 + 250 e 450 + 50.',
    'avancado 22.2':
      'Por exemplo: Debinha comprou 4 bolas de 6 reais cada uma. Teve um desconto de 5 reais. Quanto pagou?',
    'avancado 23.1': 'Das fichas, dá para pagar 3, 6, 7 e 8 reais. Não dá para 4 nem 9.',
    'avancado 23.2': '9 em cada parte.',
    'avancado 25.2':
      'O cubo e o bloco retangular têm 8 vértices, a pirâmide tem 5 e o cilindro não tem nenhum.',
    'avancado 26.1': 'O triângulo tem 3 lados. O pentágono e o hexágono têm mais de 4.',
    'avancado 28.2': 'São 19:35.',
    'avancado 29.1': 'Por exemplo: seis pesos de 500 gramas e um de 250.',
    'avancado 29.2': 'Cinco potes.',
    'avancado 30.1': 'Por exemplo: 1 vermelha, 4 azuis e 4 amarelas.',
    'avancado 30.2': '5 verdes e 5 roxas.',
    'avancado 31.1': '7 crianças escolheram bola.',
    'avancado 31.2': 'Sol 10, chuva 6 e nublado 4.',
    'avancado 32.2':
      '1ª linha: sol, lua, estrela, bola. 2ª: estrela, bola, sol, lua. 3ª: bola, estrela, lua, sol. 4ª: lua, sol, bola, estrela.',
  },
}
