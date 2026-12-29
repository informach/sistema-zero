/**
 * O "No vídeo:" de cada momento do Faça você do Arquiteto, pela aula: cita frases ditas nos vídeos
 * flat 2D do Arquiteto que vêm antes do jogo (revisão de 22/12/2026), sem a resposta. O texto é o da
 * fonte dos vídeos (`rever` de cada aula em
 * `docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/`), copiado para cá pelo
 * `arquiteto_video/rever_no_core.py`. Aula sem entrada fica com o "No vídeo:" do protótipo.
 */
export const REVER_DO_ARQUITETO: Readonly<Record<number, readonly [string, string]>> = {
  1: [
    'No vídeo: se a é maior que b, pôr a na centena ganha noventa vezes a diferença.',
    'No vídeo: o mesmo algarismo vale cem vezes ele na centena e dez vezes ele na dezena.',
  ],
  2: [
    'No vídeo: depois do primeiro passo, o resto vira o novo inteiro.',
    'No vídeo: a fração que sobra não depende do tamanho do começo.',
  ],
  3: [
    'No vídeo: o q conta os blocos inteiros, e o r diz o lugar dentro do bloco seguinte.',
    'No vídeo: resto zero quer dizer que a posição fecha um bloco.',
  ],
  4: [
    'No vídeo: conte todas as combinações e tire só as proibidas.',
    'No vídeo: o complemento tira só os pares proibidos, cada um uma vez.',
  ],
  5: [
    'No vídeo: Quem garante não conta com a sorte. Monta o pior caso e põe mais um.',
    'No vídeo: Testar muitas vezes mostra o que é comum, não o que é garantido.',
  ],
  6: [
    'No vídeo: O primeiro encontro é o menor múltiplo comum, o MMC.',
    'No vídeo: Na decomposição, cada primo entra com a maior quantidade de vezes que aparece.',
  ],
  7: [
    'No vídeo: O resto precisa ser menor que o divisor.',
    'No vídeo: Só o resto importa. Troque o número pelo resto e faça a conta.',
  ],
  8: [
    'No vídeo: Cada ímpar é pares de bolinhas e uma sozinha. Duas sozinhas formam um par novo.',
    'No vídeo: Dominós sempre cobrem um número par de casas.',
  ],
  9: [
    'No vídeo: Tirando a diferença, sobram duas barras iguais ao menor.',
    'No vídeo: A resposta precisa valer nas duas condições do problema.',
  ],
  10: [
    'No vídeo: some as duas equações, lado com lado.',
    'No vídeo: um par que cumpre uma condição só ainda não é solução.',
  ],
  11: [
    'No vídeo: em cada passo, pergunte: por cento de quê?',
    'No vídeo: as duas mudanças viram um fator só, que vale para qualquer preço do começo.',
  ],
  12: [
    'No vídeo: como cem centímetros fazem um metro, divida por cem.',
    'No vídeo: o atalho só vale se o segmento for o mesmo.',
  ],
  13: ['No vídeo: tire x dos dois lados.', 'No vídeo: a resposta é a entrada, e não a saída.'],
  14: [
    'No vídeo: construa quadrados sobre os lados.',
    'No vídeo: os quadrados ficam quatro vezes maiores, enquanto a reta só dobra.',
  ],
  15: [
    'No vídeo: a área vai vezes k vezes k, porque cresce nas duas direções.',
    'No vídeo: o fator k vezes k vale para qualquer figura semelhante, mesmo sem base nem altura.',
  ],
  16: [
    'No vídeo: a hipotenusa é o lado de frente para o ângulo reto.',
    'No vídeo: para achar um cateto, tire os quadrados, e não os lados.',
  ],
  17: [
    'No vídeo: de um canto só, as diagonais vão para todos os cantos, menos ele mesmo e os dois vizinhos.',
    'No vídeo: um lado a mais é um triângulo a mais.',
  ],
  18: [
    'No vídeo: o prisma é a base repetida em camadas: a área da base vezes a altura.',
    'No vídeo: a pirâmide é sempre a mesma fração da caixa de mesma base e mesma altura.',
  ],
  19: [
    'No vídeo: cada fila de objetos e separadores é uma distribuição, e cada distribuição vira uma fila só.',
    'No vídeo: trocar os dois separadores de lugar dá a mesma fila, então a conta divide por dois.',
  ],
  20: [
    'No vídeo: a chance é casos favoráveis sobre casos possíveis, quando cada peça tem a mesma chance.',
    'No vídeo: depois da primeira retirada, conte de novo a urna que sobrou.',
  ],
  21: [
    'No vídeo: a palavra todo não deixa exceção: quem está no grupo da regra tem o que ela garante.',
    'No vídeo: a regra não vira ao contrário. Um caso que respeita a regra e quebra a volta basta.',
  ],
  22: [
    'No vídeo: pôr ou tirar dois mexe só em pares: a sobra nunca muda.',
    'No vídeo: o que entra em a é o que sai de b, então a soma não muda.',
  ],
  23: [
    'No vídeo: a metade não é o lado. A raiz quadrada é o número não negativo.',
    'No vídeo: perto não basta: lado vezes lado precisa dar a área exata.',
  ],
  24: [
    'No vídeo: tirar o mesmo dos dois lados mantém a balança reta.',
    'No vídeo: comece pela pista que tem um símbolo só. Confira os valores em todas as pistas.',
  ],
  25: [
    'No vídeo: a mediana é o valor do meio, com a lista em ordem.',
    'No vídeo: a mediana só fica parada enquanto o valor que muda continua sendo uma ponta.',
  ],
  26: [
    'No vídeo: depois de repartir, o pedaço volta ao maior.',
    'No vídeo: um par só vale quando confere as duas condições.',
  ],
  27: [
    'No vídeo: quem aceita os dois fica no meio, dentro dos dois aros.',
    'No vídeo: só sensor e só motor já estão sem o meio, então o meio entra somando, uma vez.',
  ],
  28: [
    'No vídeo: tirando uma relação da outra, a parte igual some.',
    'No vídeo: a primeira relação sozinha tem muitos pares; a segunda escolhe um.',
  ],
  29: [
    'No vídeo: desfaça do último passo para o primeiro, com a operação inversa.',
    'No vídeo: a conferência roda na ordem da máquina.',
  ],
  30: [
    'No vídeo: as três juntas usam cada número uma vez. Então a soma de todos se reparte igualmente entre as três.',
    'No vídeo: o atalho do Dedé tem uma condição: todos os números crescem o mesmo tanto.',
  ],
  31: [
    'No vídeo: de um canto, as diagonais cortam o polígono em triângulos que não se sobrepõem.',
    'No vídeo: um lado a mais é um triângulo a mais, e cada triângulo soma cento e oitenta graus.',
  ],
  32: [
    'No vídeo: o quociente conta só as vans cheias. Quando o resto não é zero, quem sobrou também precisa de lugar.',
    'No vídeo: o total é o tamanho da caixinha vezes as caixinhas cheias, mais o resto.',
  ],
  33: [
    'No vídeo: antes de subtrair, as duas medidas precisam estar na mesma unidade.',
    'No vídeo: complete até o limite em saltos redondos e confira somando.',
  ],
  34: [
    'No vídeo: a hora cheia divide o intervalo em dois pedaços, antes dela e depois dela.',
    'No vídeo: conte o pedaço até o marco e tire esse pedaço da duração inteira.',
  ],
  35: [
    'No vídeo: liste os pares de lados em ordem, sem pular nenhuma linha.',
    'No vídeo: teste as linhas uma a uma até elas passarem das colunas.',
  ],
  36: [
    'No vídeo: com zeros no meio, a troca desce em cadeia, uma ordem por vez.',
    'No vídeo: some o resultado com o que foi tirado; tem de voltar ao número de cima.',
  ],
  37: [
    'No vídeo: cada parte de um lado multiplica cada parte do outro lado.',
    'No vídeo: a dezena do segundo fator vale dez vezes o algarismo e multiplica o primeiro fator inteiro.',
  ],
  38: [
    'No vídeo: quando um tamanho de grupo não cabe, a etapa vale zero, e o zero fica no quociente.',
    'No vídeo: o resto é sempre menor que o divisor; se não for, ainda cabe mais um grupo.',
  ],
}
