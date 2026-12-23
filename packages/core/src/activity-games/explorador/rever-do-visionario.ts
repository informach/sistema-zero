/**
 * O "No vídeo:" de cada momento do Faça você do Visionário, pela aula: cita frases ditas nos vídeos
 * flat 2D do Visionário que vêm antes do jogo (revisão de 22/12/2026), sem a resposta. O texto é o da
 * fonte dos vídeos (`rever` de cada aula em
 * `docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/`), copiado para cá pelo
 * `visionario_video/rever_no_core.py`. Aula sem entrada fica com o "No vídeo:" do protótipo.
 */
export const REVER_DO_VISIONARIO: Readonly<Record<number, readonly [string, string]>> = {
  1: [
    'No vídeo: a troca só aumenta o número quando o algarismo maior sobe para a casa mais alta.',
    'No vídeo: cada unidade a mais na centena vale cem.',
  ],
  2: [
    'No vídeo: depois de cada passo, o que restou vira o novo inteiro.',
    'No vídeo: se todo passo é uma fração do que restou, o que sobra é proporcional ao total.',
  ],
  3: [
    'No vídeo: blocos inteiros não mudam o símbolo; só o resto decide.',
    'No vídeo: resto zero não é posição zero; é o último símbolo do bloco.',
  ],
  4: [
    'No vídeo: a distância real é o comprimento no mapa vezes o número da escala.',
    'No vídeo: com o mesmo segmento, a distância real acompanha o número da escala.',
  ],
  5: [
    'No vídeo: todo encontro é múltiplo do mínimo múltiplo comum.',
    'No vídeo: o maior período só é o encontro quando é múltiplo do menor.',
  ],
  6: [
    'No vídeo: somar as duas equações cancela o y e deixa duas vezes x.',
    'No vídeo: a resposta das equações ainda precisa voltar ao enunciado.',
  ],
  7: [
    'No vídeo: a distância entre as duas saídas cai um tanto fixo a cada passo.',
    'No vídeo: a tabela só mostra o empate que cai dentro dela.',
  ],
  8: [
    'No vídeo: em x igual a a, a parcela com o quociente vale zero e sobra o resto.',
    'No vídeo: o resto da divisão por x menos a é o valor do polinômio em a.',
  ],
  9: [
    'No vídeo: cada termo novo usa os dois termos logo antes dele.',
    'No vídeo: os dois primeiros termos decidem a sequência inteira.',
  ],
  10: [
    'No vídeo: a camada nova abraça o quadrado com dois braços iguais e um canto.',
    'No vídeo: a base começa a corrente e o passo garante cada elo seguinte.',
  ],
  11: [
    'No vídeo: cada par de ganchos aparece duas vezes na conta com ordem.',
    'No vídeo: cada distribuição vira uma fila de objetos e separadores.',
  ],
  12: [
    'No vídeo: cada cor forma uma linha da tabela, e nenhum par se repete.',
    'No vídeo: o total menos os proibidos vale para qualquer tabela, desde que cada proibido seja um par diferente.',
  ],
  13: [
    'No vídeo: se nenhuma caixa tivesse r, cada uma teria no máximo r menos um.',
    'No vídeo: a lista mostra o que aconteceu; o pior caso mostra o que é garantido.',
  ],
  14: [
    'No vídeo: de um canto saem n menos três diagonais e n menos dois triângulos.',
    'No vídeo: cada lado a mais cola um triângulo, cento e oitenta graus a mais.',
  ],
  15: [
    'No vídeo: se o lado fica k vezes maior, a área fica k vezes k maior, porque a base e a altura crescem juntas.',
    'No vídeo: a razão ao quadrado vale para qualquer figura com a mesma forma, até para uma vela de borda curva.',
  ],
  16: [
    'No vídeo: a hipotenusa fica de frente para o ângulo reto.',
    'No vídeo: mesmo com dois lados quase iguais, o cateto que falta não é a diferença deles.',
  ],
  17: [
    'No vídeo: a distância de A até B é a raiz de delta x ao quadrado mais delta y ao quadrado.',
    'No vídeo: se as duas coordenadas são multiplicadas pela mesma razão, a distância também é.',
  ],
  18: [
    'No vídeo: o volume da pirâmide é a área da base vezes a altura, dividido por três.',
    'No vídeo: com a altura fixa, o volume é proporcional à área da base.',
  ],
  19: [
    'No vídeo: o seno de teta é o cateto oposto dividido pela hipotenusa.',
    'No vídeo: a altura é o lado vezes o seno do ângulo.',
  ],
  20: [
    'No vídeo: os casos com pelo menos um acerto e os casos sem nenhum acerto dividem a tabela inteira.',
    'No vídeo: a tabela de pares só vale quando cada casa tem a mesma chance.',
  ],
  21: [
    'No vídeo: para todo x do grupo, a propriedade vale. Não sobra nenhum de fora.',
    'No vídeo: se p então q não diz se q então p. Um caso com q e sem p derruba a volta.',
  ],
  22: [
    'No vídeo: a jogada mexe só em pares, então o resto da divisão por dois nunca muda.',
    'No vídeo: o que sai de um lado entra no outro, então o total não muda.',
  ],
  23: [
    'No vídeo: escreva o que não muda e prove para uma jogada qualquer, com letras.',
    'No vídeo: tentar e não chegar não prova nada. Quem prova é o que não muda.',
  ],
  24: [
    'No vídeo: Cada passo soma f de um ao valor anterior.',
    'No vídeo: Dobrar é somar um valor conhecido com ele mesmo.',
  ],
  25: [
    'No vídeo: Substituir as coordenadas da reta na equação do plano dá uma equação só em t.',
    'No vídeo: Se o número do plano muda, o t muda na mesma proporção.',
  ],
  26: [
    'No vídeo: Três pirâmides de areia enchem o prisma. A altura é medida em pé, perpendicular à base.',
    'No vídeo: Com a mesma altura, o volume acompanha a área da base.',
  ],
  27: [
    'No vídeo: Tirar o mesmo dos dois lados mantém a balança reta. Dividir só vale por um número que não é zero.',
    'No vídeo: Comece pela pista que tem um símbolo só, e confira os valores em todas as pistas.',
  ],
  28: [
    'No vídeo: A mediana é o valor do meio, com a lista em ordem.',
    'No vídeo: Enquanto a ordem não muda, o meio não muda.',
  ],
  29: [
    'No vídeo: Sem o pedaço da diferença, sobram duas barras iguais.',
    'No vídeo: O maior é a metade da soma mais a metade da diferença.',
  ],
  30: [
    'No vídeo: quem está nos dois grupos aparece no total de A e no total de B, por isso sai uma vez.',
    'No vídeo: a fórmula pede os totais de cada grupo, com o meio dentro.',
  ],
  31: [
    'No vídeo: subtrair uma equação da outra mantém a igualdade e faz sumir o que as duas têm igual.',
    'No vídeo: o par certo precisa valer nas duas equações ao mesmo tempo.',
  ],
  32: [
    'No vídeo: o último passo feito é o primeiro a ser desfeito.',
    'No vídeo: depois de desfazer, rode a máquina para a frente e confira a saída.',
  ],
  33: [
    'No vídeo: cada fila de peças e separadores é uma distribuição, e cada distribuição é uma fila.',
    'No vídeo: escolher os lugares dos dois separadores conta as filas sem listar.',
  ],
  34: [
    'No vídeo: se a ao quadrado cabe em n e a mais um ao quadrado passa, a raiz de n fica entre a e a mais um.',
    'No vídeo: o menor inteiro é o lado do maior quadrado que cabe.',
  ],
  35: [
    'No vídeo: se a divisão deixa resto, a sobra pede uma caixa a mais.',
    'No vídeo: o resto é sempre menor que o divisor; se não fosse, caberia mais um grupo cheio.',
  ],
  36: [
    'No vídeo: a medida é número vezes unidade. Um quilograma é dez elevado a três gramas.',
    'No vídeo: antes de subtrair, as duas medidas vão para a mesma unidade. Somar tem de dar o limite.',
  ],
  37: [
    'No vídeo: a hora cheia divide o intervalo em antes e depois dela. Até a hora cheia falta sessenta menos os minutos do relógio.',
    'No vídeo: conte o pedaço até a hora cheia e tire esse pedaço da duração inteira.',
  ],
  38: [
    'No vídeo: o contorno nunca fica abaixo de quatro vezes a raiz de n, e só chega lá quando a é igual a b.',
    'No vídeo: teste as linhas só até a raiz e guarde cada par uma vez.',
  ],
  39: [
    'No vídeo: a troca desce em cadeia, uma ordem por vez, até as unidades, e o valor nunca muda.',
    'No vídeo: o resultado mais o que foi tirado tem de voltar ao número de cima.',
  ],
  40: [
    'No vídeo: a mais b, vezes c mais d, é igual a a c mais a d mais b c mais b d.',
    'No vídeo: corte cada fator em dezenas e unidades e some as quatro áreas.',
  ],
  41: [
    'No vídeo: a é igual a b vezes q, mais r, com r maior ou igual a zero e menor que b.',
    'No vídeo: tire o que já é múltiplo de sete e olhe só o que sobra.',
  ],
  42: [
    'No vídeo: as três linhas usam cada número uma vez, então cada linha soma um terço.',
    'No vídeo: a soma da linha é três vezes o centro. Comece por uma linha com uma casa só vazia.',
  ],
}
