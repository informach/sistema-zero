import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * O "No vídeo:" dos momentos do Inventor antes da revisão dos vídeos em flat 2D (22/12/2026), pela aula do
 * Inventor. Na revisão, o Inventor passou a citar frases dos próprios vídeos (`inventor_video/`, sem a
 * resposta), que o Arquiteto e o Realizador, que partem destes momentos (`qr1-aulas.ts` a `qr3-aulas.ts` e
 * `rr2-aulas.ts`), não dizem: para eles fica o texto de antes, até a revisão dos vídeos de cada faixa.
 */
export const REVER_ANTES_DO_INVENTOR_FLAT2D: Readonly<Record<number, readonly [string, string]>> = {
  1: [
    'No vídeo: a maior ordem recebe 4, depois 3; zero fica na unidade. O maior é 430.',
    'No vídeo: relacione cada algarismo ao valor da casa que ele ocupa.',
  ],
  2: [
    'No vídeo: após usar metade, restam 6. Um terço dessas é 2; sobram 4.',
    'No vídeo: marque qual é o todo antes e depois de cada ação.',
  ],
  3: [
    'No vídeo: 200 vezes 1,2 vezes 0,75 é igual a 180.',
    'No vídeo: em mudanças sucessivas, a segunda taxa usa o novo valor.',
  ],
  4: [
    'No vídeo: 3 vezes 2000 cm é igual a 6000 cm, que é igual a 60 m.',
    'No vídeo: mantenha as grandezas e a unidade identificadas.',
  ],
  5: [
    'No vídeo: 16 = 3 × 5 + 1; 1 é menor que 3.',
    'No vídeo: 3 × 2 + 1 = 7, cujo resto por 5 é 2.',
  ],
  6: [
    'No vídeo: dois ímpares somam um par; somar outro ímpar produz ímpar.',
    'No vídeo: há 25 casas, número ímpar, e cada dominó cobre duas.',
  ],
  7: [
    'No vídeo: MMC(12, 18) = 36. Os sinais voltam a coincidir aos 36 s.',
    'No vídeo: liste os múltiplos de cada um e ache o primeiro comum.',
  ],
  8: [
    'No vídeo: dois números somam 7; a diferença é 3. O maior é 5.',
    'No vídeo: tire a diferença, reparta e devolva o pedaço ao maior.',
  ],
  9: [
    'No vídeo: use o resto da posição na divisão por três. Na posição 23 fica o círculo.',
    'No vídeo: resto zero indica o terceiro símbolo do bloco.',
  ],
  10: [
    'No vídeo: A = (0, 0) e B = (12, 16). 144 + 256 = 400, e 20 × 20 = 400: AB = 20.',
    'No vídeo: com B = (18, 24), a distância deu 30. Os lados cresceram juntos.',
  ],
  11: [
    'No vídeo: de um vértice, dividimos o pentágono em 3 triângulos: 540°.',
    'No vídeo: de um canto, o polígono vira triângulos de 180° cada.',
  ],
  12: [
    'No vídeo: de um retângulo 5 por 7, tira-se um 3 por 2. Área total, menos o pedaço.',
    'No vídeo: área total, menos a área do pedaço que saiu.',
  ],
  13: [
    'No vídeo: a pirâmide tem base 30 e altura 2. V = 30 × 2 ÷ 3 = 20.',
    'No vídeo: o volume da pirâmide é a base vezes a altura, dividido por 3.',
  ],
  14: [
    'No vídeo: 2 símbolos e 5 molduras. Conte todos os pares e tire o proibido.',
    'No vídeo: conte todos os pares e retire só o proibido.',
  ],
  15: [
    'No vídeo: sem quatro, cabem no máximo três por caixa: 6; mais uma garante quatro.',
    'No vídeo: para garantir, pense no pior caso: espalhe o máximo.',
  ],
  16: [
    'No vídeo: 2 A e 5 B, sem reposição. Primeira A: 2/7. Segunda A, após A: 1/6. Multiplique.',
    'No vídeo: depois de cada retirada a urna muda. Não use a urna do começo.',
  ],
  17: [
    'No vídeo: todos os triangulares são listrados. Um cartão é triangular: ele é listrado.',
    'No vídeo: confira cada pista sem trocar possível por necessário.',
  ],
  18: [
    'No vídeo: começa com 5 e cada jogada põe ou tira 2. Todos ficam ímpares; 12 é par.',
    'No vídeo: de (3, 9), a + 1 e b − 1 conservam a soma 12; (5, 8) soma 13.',
  ],
  19: [
    'No vídeo: duas peças e mais 6 dão 16. Retire 6: sobram 10. Divida por duas peças: 5.',
    'No vídeo: estrela mais estrela vale 14, cada estrela 7. Estrela mais lua vale 11: a lua vale 4.',
  ],
  20: [
    'No vídeo: as medidas são 6, 8 e 13. Em ordem, a mediana é a do meio: 8.',
    'No vídeo: a mediana é o valor do meio; a média é a soma repartida.',
  ],
  21: [
    'No vídeo: somando as equações, duas vezes o maior é 12; o maior é 6.',
    'No vídeo: tire a diferença, reparta e devolva o pedaço ao maior.',
  ],
  22: [
    'No vídeo: some e retire a interseção: 13 mais 11 menos 3 é igual a 21.',
    'No vídeo: o desenho precisa distinguir só A, A e B, e só B.',
  ],
  23: [
    'No vídeo: reagrupe pelas ordens e subtraia. Dá 2250; somando 1756, volta a 4006.',
    'No vídeo: 10 unidades formam 1 dezena, 10 dezenas 1 centena e 10 centenas 1 milhar.',
  ],
  24: [
    'No vídeo: 26 vezes 14. Os quatro retângulos têm 200, 80, 60 e 24: somam 364.',
    'No vídeo: divida os dois lados em dezenas e unidades e some as quatro áreas.',
  ],
  25: [
    'No vídeo: 1125 é igual a 7 vezes 160 mais 5.',
    'No vídeo: cem grupos de 7 usam 700 e deixam 534. Depois, grupos menores.',
  ],
  26: [
    'No vídeo: são 7 triângulos de 180°: 1260°.',
    'No vídeo: um polígono de 9 lados vira 7 triângulos de 180°.',
  ],
  27: [
    'No vídeo: a soma de todos é 45; as três linhas têm a mesma soma: 45 ÷ 3 = 15.',
    'No vídeo: some todos os números e reparta pelas 3 linhas.',
  ],
  28: [
    'No vídeo: a máquina dobra e soma 5; saiu 17. Desfaça ao contrário: (17 − 5) ÷ 2 = 6.',
    'No vídeo: desfaça na ordem inversa, do último passo para o primeiro.',
  ],
  29: [
    'No vídeo: 31 peças, caixas de 5. 6 caixas guardam 30, mas sobra uma: é preciso a caixa 7.',
    'No vídeo: 6 caixas guardavam 30 e sobrava uma peça. A sobra também precisou de caixa.',
  ],
  30: [
    'No vídeo: a caixa aguenta 6 kg e já tem 5650 g. O limite é 6000 g: sobram 350 g.',
    'No vídeo: 6 kg viraram 6000 g. Depois, 6000 menos o que já estava na caixa.',
  ],
  31: [
    'No vídeo: começa às 9h45 e dura 90 minutos. Faltam 15 para as dez. 90 menos 15: 75.',
    'No vídeo: faltam 15 minutos para as dez. Depois, 90 menos 15.',
  ],
  32: [
    'No vídeo: com 12 quadradinhos, 1 × 12, 2 × 6 e 3 × 4. Contornos 26, 16 e 14.',
    'No vídeo: liste todos os pares de lados. Como todos foram vistos, 14 é o menor.',
  ],
}

/** O momento do Inventor com o "No vídeo:" de antes da revisão flat 2D. */
export function comReverAntesDoInventor(
  momento: AulaFaiscaMomento,
  aula: number,
  m: 1 | 2,
): AulaFaiscaMomento {
  const rever = REVER_ANTES_DO_INVENTOR_FLAT2D[aula]?.[m - 1]
  if (!rever) throw new Error(`Rever de antes ausente: aula ${aula} do Inventor, momento ${m}.`)
  return { ...momento, rever }
}

/** As aulas do Inventor com o "No vídeo:" de antes da revisão flat 2D (para as faixas que partem delas). */
export function inventorComReverDeAntes(grupo: AulasFaiscaDoGrupo): AulasFaiscaDoGrupo {
  return Object.fromEntries(
    Object.entries(grupo).map(([aula, [m1, m2]]) => [
      aula,
      [
        comReverAntesDoInventor(m1, Number(aula), 1),
        comReverAntesDoInventor(m2, Number(aula), 2),
      ] as const,
    ]),
  )
}
