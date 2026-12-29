/** Exemplos de transferência. Nunca reutilizam o enunciado ou o gabarito do simulado. */
export const estrategias: Record<number, string[]> = {
  1: [
    'Qual é o maior número par de três algarismos diferentes com 1, 2, 6 e 9? Reserve uma unidade par antes de maximizar a centena. Compare as duas unidades possíveis.',
  ],
  3: [
    'Se o primeiro termo é 3 e o próximo é sempre o dobro menos 1, escreva 3, 5, 9, 17 e aplique a regra mais uma vez.',
    'Em um encontro de quatro pessoas, conte cada par só uma vez. Registre 3 + 2 + 1 no rascunho. Como muda com mais uma pessoa?',
  ],
  9: [
    'Para resolver x² − 7x + 12 = 0, procure dois números que somem 7 e multipliquem 12. Teste cada zero nos dois fatores.',
  ],
  12: [
    'Para um trabalho fixo, três equipes em quatro horas consomem doze horas de equipe. Seis equipes iguais precisam de quanto tempo?',
  ],
  14: [
    'Nos pontos (2, 1) e (8, 5), faça a média em cada eixo separadamente. Confira se o resultado está à mesma distância dos extremos.',
  ],
  16: [
    'Em uma caixa de lados 3, 4 e 8, desenhe primeiro a diagonal do fundo. Para andar na superfície, abra duas faces num retângulo. Compare diferentes planificações.',
  ],
  17: [
    'Uma volta mede π vezes o diâmetro. Ao dobrar o raio, compare a nova volta com a original.',
    'Numa coroa circular, calcule a área do disco maior e retire a do menor. Com raios 5 e 3, compare 5² − 3² com (5 − 3)².',
  ],
  18: [
    'Imagine um cubo pintado por fora e dividido em 4 × 4 × 4 cubinhos. Separe cantos, meios de aresta, centros de face e interior antes de contar.',
  ],
  23: [
    'Ao multiplicar 2³ por 2⁴, reúna os fatores iguais. Para dividir, cancele fatores comuns.',
    'Passe 0,00032 para 3,2 × 10⁻⁴. Confira o sentido da vírgula voltando ao número inicial.',
    'Liste as unidades das potências de 3 a partir da primeira. O ciclo 3, 9, 7, 1 volta a começar. Use o resto por 4.',
  ],
  25: [
    'Se duas pessoas esperam 3 minutos e três esperam 8, calcule (2 × 3 + 3 × 8) ÷ 5. Cada pessoa conta uma vez.',
    'Compare colunas de alturas 12 e 13 com eixo a partir de zero e depois de 11. Os dados mudaram?',
  ],
  26: [
    'Para x = 0,272727…, compare 100x e x. Subtraia e veja o que resta de 99x. Simplifique a fração.',
  ],
  31: [
    'Duas paralelas cortadas por uma transversal formam ângulos correspondentes iguais. Prolongue as retas antes de procurar pares suplementares.',
    'Marque um mesmo arco e dois vértices, um no centro e outro no arco oposto. Compare as aberturas, mantendo os extremos.',
  ],
  33: [
    'Um recipiente de 20 × 10 × 5 cm ocupa mil centímetros cúbicos. Use essa referência para converter volumes em litros.',
    'Para 240 g em 80 cm³, calcule a massa por centímetro cúbico. Compare com uma amostra de metade do volume e metade da massa.',
  ],
  34: [
    'Avançar 16 dias equivale a duas semanas e mais dois dias. Use só o resto após as semanas completas.',
  ],
  35: [
    'Reescreva x² − 6x + 13 como (x − 3)² + 4. Qual é o menor valor possível do quadrado? Quando acontece?',
  ],
  36: [
    'Recomponha o valor original somando a diferença à parcela retirada. Se o resultado não voltar ao início, confira as trocas através dos zeros.',
  ],
  37: [
    'Corte um quadrado de lado a + b nas duas direções. Aparecem dois quadrados e dois retângulos de área ab. Junte para obter a² + 2ab + b².',
  ],
  38: [
    'Teste um resto pela igualdade dividendo = divisor × quociente + resto. Depois confira se o resto é menor que o divisor.',
  ],
}
export const sondagens: Record<number, [string, number, string]> = {
  1: [
    'Com 1, 2, 6 e 9, qual é o maior número par de três algarismos sem repetição?',
    962,
    'Escolha 9 na centena. Compare as duas possibilidades de unidade par.',
  ],
  36: [
    'Há 5.002 peças. Saem 1.847 e entram 100. Quantas ficam?',
    3255,
    'Some a entrada primeiro. Depois troque uma unidade de ordem maior quando a coluna não bastar.',
  ],
  37: [
    'Uma placa de 23 por 12 perde um retângulo de 3 por 4. Qual é a área restante?',
    264,
    'Decomponha 23 em 20 e 3. Some os dois produtos por 12 e subtraia a área removida.',
  ],
  38: [
    'De 125 peças, reserve 7 e divida o restante igualmente em 9 caixas. Quantas ficam fora das caixas, além da reserva?',
    1,
    'Retire a reserva e procure o maior múltiplo de 9 que não passe do saldo.',
  ],
}
