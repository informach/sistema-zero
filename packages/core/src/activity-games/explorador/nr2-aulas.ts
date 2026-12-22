import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { K2_AULAS } from './k2-aulas'
import { K3_AULAS } from './k3-aulas'
import { K4_AULAS } from './k4-aulas'
import { K5_AULAS } from './k5-aulas'

/**
 * Os dois momentos das aulas do Inventor que reaproveitam um brinquedo do Construtor
 * (`aula_con_*`), com o passo do Inventor (previsão e "Por quê?"): I14, I15, I19, I22–I26 e I29–I32.
 *
 * Os protótipos destas aulas (`I14-Tabela` … `I32-Retangulos`, canvas de 18/12/2026) são os do
 * Construtor com o mesmo brinquedo, os mesmos números, as mesmas falas, dicas, "No vídeo:" e o
 * mesmo plano; só mudam o tema (o do módulo do Inventor) e o passo do Inventor (`PREVER` e
 * `RAZOES`). Por isso cada momento parte do momento do Construtor correspondente e acrescenta o
 * tema, a previsão e o porquê. A fala do cartão certo é a da festa (`explanation`).
 */

/** O tema de cada módulo de 4 aulas do Inventor. */
const TEMA_D = '#b5470a' // aulas 13–16
const TEMA_E = '#a51957' // aulas 17–20
const TEMA_F = '#0b6e8a' // aulas 21–24
const TEMA_G = '#8a5a00' // aulas 25–28
const TEMA_H = '#3f3fb5' // aulas 29–32

/** Espaço que não quebra a linha (como no protótipo: "1 × 12"). */
const NB = '\u00a0'

/** `PREVER[r]` do protótipo: a pergunta, os botões e qual deles acontece de fato. */
type Prever = Readonly<{ pergunta: string; opcoes: readonly string[]; certo: number }>
/** `RAZOES[r]` do protótipo: a pergunta, o cartão certo e os três cartões (texto e porquê). */
type Razoes = Readonly<{
  pergunta: string
  certo: number
  cartoes: readonly (readonly [texto: string, porque: string])[]
}>

/**
 * O "No vídeo:" destes momentos, pela aula do Construtor de onde vêm. Na revisão de 22/12/2026 o
 * Construtor passou a citar frases dos próprios vídeos (flat 2D, `k2-aulas.ts` a `k5-aulas.ts`), que o
 * Inventor e as faixas que partem destes momentos não dizem: aqui fica o texto de antes, até a
 * revisão dos vídeos de cada faixa.
 */
export const REVER_ANTES_DO_CONSTRUTOR_FLAT2D: Readonly<Record<number, readonly [string, string]>> =
  {
    9: [
      'No vídeo: 2 símbolos e 5 molduras. Conte todos os pares e tire o proibido.',
      'No vídeo: conte todos os pares e retire só o proibido.',
    ],
    15: [
      'No vídeo: sem quatro, cabem no máximo três por caixa: 6; mais uma garante quatro.',
      'No vídeo: para garantir, pense no pior caso: espalhe o máximo.',
    ],
    16: [
      'No vídeo: some e retire a interseção: 13 mais 11 menos 3 é igual a 21.',
      'No vídeo: o desenho precisa distinguir só A, A e B, e só B.',
    ],
    17: [
      'No vídeo: duas peças e mais 6 dão 16. Retire 6: sobram 10. Divida por duas peças: 5.',
      'No vídeo: estrela mais estrela vale 14, cada estrela 7. Estrela mais lua vale 11: a lua vale 4.',
    ],
    18: [
      'No vídeo: 31 peças, caixas de 5. 6 caixas guardam 30, mas sobra uma: é preciso a caixa 7.',
      'No vídeo: 6 caixas guardavam 30 e sobrava uma peça. A sobra também precisou de caixa.',
    ],
    19: [
      'No vídeo: reagrupe pelas ordens e subtraia. Dá 2250; somando 1756, volta a 4006.',
      'No vídeo: 10 unidades formam 1 dezena, 10 dezenas 1 centena e 10 centenas 1 milhar.',
    ],
    20: [
      'No vídeo: 26 vezes 14. Os quatro retângulos têm 200, 80, 60 e 24: somam 364.',
      'No vídeo: divida os dois lados em dezenas e unidades e some as quatro áreas.',
    ],
    21: [
      'No vídeo: 1125 é igual a 7 vezes 160 mais 5.',
      'No vídeo: cem grupos de 7 usam 700 e deixam 534. Depois, grupos menores.',
    ],
    22: [
      'No vídeo: a caixa aguenta 6 kg e já tem 5650 g. O limite é 6000 g: sobram 350 g.',
      'No vídeo: 6 kg viraram 6000 g. Depois, 6000 menos o que já estava na caixa.',
    ],
    23: [
      'No vídeo: começa às 9h45 e dura 90 minutos. Faltam 15 para as dez. 90 menos 15: 75.',
      'No vídeo: faltam 15 minutos para as dez. Depois, 90 menos 15.',
    ],
    24: [
      'No vídeo: com 12 quadradinhos, 1 × 12, 2 × 6 e 3 × 4. Contornos 26, 16 e 14.',
      'No vídeo: liste todos os pares de lados. Como todos foram vistos, 14 é o menor.',
    ],
    25: [
      'No vídeo: são 7 triângulos de 180°: 1260°.',
      'No vídeo: um polígono de 9 lados vira 7 triângulos de 180°.',
    ],
  }

function doConstrutor(grupo: AulasFaiscaDoGrupo, aula: number, m: 1 | 2): AulaFaiscaMomento {
  const momento = grupo[aula]?.[m - 1]
  const rever = REVER_ANTES_DO_CONSTRUTOR_FLAT2D[aula]?.[m - 1]
  if (!momento || !rever)
    throw new Error(`Momento do Construtor ausente: aula ${aula}, momento ${m}.`)
  return { ...momento, rever }
}

/** O momento do Construtor com o tema do Inventor, a previsão e o porquê. */
function inventor(
  base: AulaFaiscaMomento,
  tema: string,
  prever: Prever,
  razoes: Razoes,
): AulaFaiscaMomento {
  const solucao = base.solution as FaiscaGameSolution & Readonly<{ explanation: string }>
  return {
    ...base,
    config: {
      ...base.config,
      tema,
      previsao: { pergunta: prever.pergunta, opcoes: prever.opcoes },
      porque: { pergunta: razoes.pergunta, itens: razoes.cartoes.map(([texto]) => texto) },
    } as FaiscaGameConfig,
    solution: {
      ...solucao,
      previsao: prever.certo,
      porque: {
        certo: razoes.certo,
        falas: razoes.cartoes.map(([, porque], i) =>
          i === razoes.certo ? solucao.explanation : porque,
        ),
      },
    } as FaiscaGameSolution,
  }
}

const par = (
  grupo: AulasFaiscaDoGrupo,
  aula: number,
  tema: string,
  m1: readonly [Prever, Razoes],
  m2: readonly [Prever, Razoes],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  inventor(doConstrutor(grupo, aula, 1), tema, ...m1),
  inventor(doConstrutor(grupo, aula, 2), tema, ...m2),
]

export const NR2_AULAS: AulasFaiscaDoGrupo = {
  // I14 · A tabela dos pares (base C09): 2 × 5 − 1 = 9; verificação 4 × 4 − 1 = 15.
  14: par(
    K2_AULAS,
    9,
    TEMA_D,
    [
      {
        pergunta: '2 símbolos e 5 molduras: há mais de 7 pares?',
        opcoes: ['Mais de 7', 'Até 7'],
        certo: 0,
      },
      {
        pergunta: 'Por que 2 × 5 − 1?',
        certo: 0,
        cartoes: [
          ['Cada símbolo vai com 5 molduras; depois sai o par proibido.', ''],
          ['Porque 2 + 5 = 7 pares.', 'Somar conta as peças, não os pares.'],
          ['Tira 1 de cada símbolo.', 'Só um par é proibido, não um por símbolo.'],
        ],
      },
    ],
    [
      {
        pergunta: '4 símbolos, 4 molduras, 1 proibido. Passa de 12?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      {
        pergunta: 'Por que 15?',
        certo: 2,
        cartoes: [
          ['Porque 4 × 4 − 4.', 'Só um par é proibido: tira 1.'],
          [
            'Porque 8 peças dão 15 pares.',
            '8 é o total de peças. Pares são símbolo com moldura: 4 × 4.',
          ],
          ['4 × 4 = 16 pares, e só um é proibido.', ''],
        ],
      },
    ],
  ),
  // I15 · O pior caso (base C15): 2 caixas → 7; verificação 4 caixas → 13.
  15: par(
    K3_AULAS,
    15,
    TEMA_D,
    [
      {
        pergunta: 'Para garantir 4 numa caixa, com 2 caixas, bastam 4 peças?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      {
        pergunta: 'Por que 7?',
        certo: 1,
        cartoes: [
          ['Com sorte, 4 peças bastam.', 'Garantir é no pior caso, não com sorte.'],
          ['No pior caso ficam 3 e 3; a 7ª peça faz 4.', ''],
          ['Porque 2 × 4 − 1.', 'Conta que bate por acaso. O pior caso é 3 + 3, mais 1.'],
        ],
      },
    ],
    [
      {
        pergunta: 'Com 4 caixas, precisa de 14 peças ou mais?',
        opcoes: ['Menos de 14', '14 ou mais'],
        certo: 0,
      },
      {
        pergunta: 'Por que 13, e não 12?',
        certo: 0,
        cartoes: [
          ['Com 12 dá para ter 3 em cada caixa; a 13ª força uma caixa com 4.', ''],
          ['Porque 12 é par.', 'Par não importa. Importa o pior caso: 3 em cada uma.'],
          ['Porque 4 × 4 = 16, menos 3.', '16 é 4 em todas. Basta uma caixa com 4.'],
        ],
      },
    ],
  ),
  // I19 · O código dos símbolos (base C17): duas peças + 6 = 16 → 5; estrela 8, lua 5, pista 3 → 18.
  19: par(
    K4_AULAS,
    17,
    TEMA_E,
    [
      {
        pergunta: 'Duas peças e mais 6 somam 16. Cada peça vale mais que 6?',
        opcoes: ['Mais que 6', 'Menos que 6'],
        certo: 1,
      },
      {
        pergunta: 'Por que tirar o 6 primeiro?',
        certo: 1,
        cartoes: [
          ['Porque 16 ÷ 2 = 8 é cada peça.', '16 ÷ 2 reparte também o 6. Tire o 6: 10 ÷ 2.'],
          ['Sem as unidades soltas, sobram só as duas peças iguais para repartir.', ''],
          ['Porque 6 é o valor da peça.', '6 são as unidades soltas, não a peça.'],
        ],
      },
    ],
    [
      {
        pergunta: 'Estrela + estrela = 16 e estrela + lua = 13. A lua vale menos que a estrela?',
        opcoes: ['Menos', 'Mais'],
        certo: 0,
      },
      {
        pergunta: 'Como saber que estrela 8 e lua 5 estão certos?',
        certo: 0,
        cartoes: [
          ['Os valores conferem em todas as pistas, até na terceira.', ''],
          ['8 + 5 = 13 numa pista basta.', 'Uma pista só não basta: confira todas.'],
          ['A estrela é maior no desenho.', 'Tamanho do desenho não é valor.'],
        ],
      },
    ],
  ),
  // I22 · Os dois aros (base C16): 13, 11, 3 → 21; 15, 12, 5 → 22.
  22: par(
    K4_AULAS,
    16,
    TEMA_F,
    [
      {
        pergunta: 'Quem usa pelo menos um: dá 13 + 11 = 24?',
        opcoes: ['Dá 24', 'Dá menos'],
        certo: 1,
      },
      {
        pergunta: 'Por que tirar 3?',
        certo: 1,
        cartoes: [
          ['Porque 3 não usam nenhum.', 'Os 3 usam os dois: estão no meio dos aros.'],
          ['Os 3 que usam os dois foram contados em A e em B.', ''],
          ['Porque sempre se tira 3.', 'Tira-se o meio, que muda de caso para caso.'],
        ],
      },
    ],
    [
      {
        pergunta: 'Agora 15, 12 e 5 nos dois. O total passa de 27?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      {
        pergunta: 'Por que 22?',
        certo: 0,
        cartoes: [
          ['15 + 12 conta os 5 do meio duas vezes: 27 − 5 = 22.', ''],
          ['15 + 12 − 5 − 5.', 'Tirou o meio duas vezes: ele conta uma vez.'],
          ['12 + 5 + 5.', 'Faltou quem usa só A: 15 − 5 = 10.'],
        ],
      },
    ],
  ),
  // I23 · O quadro das trocas (base C19): 4006 − 1756 = 2250; 3005 − 1248 = 1757.
  23: par(
    K4_AULAS,
    19,
    TEMA_F,
    [
      {
        pergunta: '4006 − 1756 dá mais ou menos que 2000?',
        opcoes: ['Mais', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que trocar um milhar?',
        certo: 0,
        cartoes: [
          ['Nas centenas e dezenas havia 0: sem trocar, não dá para tirar.', ''],
          ['Porque 0 − 5 = 5.', 'De 0 não se tiram 5. A troca traz 10 da ordem de cima.'],
          [
            'Em cada ordem, tira o menor do maior.',
            'Isso daria 3750. Tira-se o de baixo do de cima, trocando quando falta.',
          ],
        ],
      },
    ],
    [
      {
        pergunta: '3005 − 1248 vai precisar de troca?',
        opcoes: ['Vai', 'Não vai'],
        certo: 0,
      },
      {
        pergunta: 'Como saber que 1757 está certo?',
        certo: 1,
        cartoes: [
          ['Parece perto de 1700.', 'Parecer não confere. A soma inversa confere.'],
          ['1757 + 1248 reconstrói 3005.', ''],
          ['Nos milhares, 3 − 1 = 2.', 'Depois da troca, nos milhares ficou 2 − 1 = 1.'],
        ],
      },
    ],
  ),
  // I24 · O retângulo dos produtos (base C20): 26 × 15 = 390; 34 × 12 = 408.
  24: par(
    K4_AULAS,
    20,
    TEMA_F,
    [
      { pergunta: '26 × 15 passa de 300?', opcoes: ['Passa', 'Não passa'], certo: 0 },
      {
        pergunta: 'Por que somar 4 áreas?',
        certo: 2,
        cartoes: [
          ['20 × 10 + 6 × 5 basta.', 'Faltam dois retângulos: 6 × 10 e 20 × 5.'],
          ['26 + 15 = 41, vezes 10.', 'Somar os lados não dá a área.'],
          ['Cortar os lados divide o retângulo em 4 partes que formam o todo.', ''],
        ],
      },
    ],
    [
      { pergunta: '34 × 12 passa de 400?', opcoes: ['Passa', 'Não passa'], certo: 0 },
      {
        pergunta: 'Por que 408?',
        certo: 0,
        cartoes: [
          ['300 + 40 + 60 + 8: as 4 partes do retângulo.', ''],
          ['30 × 10 + 4 × 2 = 308.', 'Faltaram 30 × 2 e 4 × 10.'],
          ['34 × 10 + 2.', 'O 2 multiplica o 34 todo: 34 × 2 = 68.'],
        ],
      },
    ],
  ),
  // I25 · Dividir em etapas (base C21): 1125 ÷ 7, resto 5; 950 ÷ 6, resto 2.
  25: par(
    K5_AULAS,
    21,
    TEMA_G,
    [
      {
        pergunta: '1125 ÷ 7: dá mais de 100 grupos?',
        opcoes: ['Mais de 100', 'Menos de 100'],
        certo: 0,
      },
      {
        pergunta: 'Por que o resto é 5?',
        certo: 0,
        cartoes: [
          ['Depois de 160 grupos sobram 5, e 5 é menos que 7.', ''],
          ['Porque 1125 termina em 5.', '1135 também termina em 5 e sobra 1.'],
          ['Porque são 160 grupos.', '160 são os grupos. O resto é o que não forma grupo.'],
        ],
      },
    ],
    [
      { pergunta: '950 ÷ 6: o resto pode ser 6?', opcoes: ['Pode', 'Não pode'], certo: 1 },
      {
        pergunta: 'Por que o resto é 2?',
        certo: 1,
        cartoes: [
          ['O resto é o último algarismo.', 'O último é 0, e o resto é 2.'],
          ['950 = 6 × 158 + 2, e 2 é menor que 6.', ''],
          [
            'Porque 9 + 5 + 0 = 14, e sobra 2.',
            'Somar os algarismos não dá o resto por 6. Os grupos dão.',
          ],
        ],
      },
    ],
  ),
  // I26 · Triângulos no polígono (base C25): 9 lados → 1260; 7 lados → 900.
  26: par(
    K5_AULAS,
    25,
    TEMA_G,
    [
      {
        pergunta: 'De um canto do polígono de 9 lados saem quantos triângulos?',
        opcoes: ['9', '7', '6'],
        certo: 1,
      },
      {
        pergunta: 'Por que 7 triângulos?',
        certo: 0,
        cartoes: [
          ['As diagonais de um canto pulam os 2 vizinhos: 9 − 2 = 7.', ''],
          [
            'Cada lado faz um triângulo.',
            'Os dois lados do canto ficam no mesmo triângulo: são 7.',
          ],
          [
            'Porque 1260 ÷ 180 = 7.',
            'Isso usa a resposta para achar a resposta. Conte as diagonais.',
          ],
        ],
      },
    ],
    [
      {
        pergunta: 'Com 7 lados, a soma é menor que 1260?',
        opcoes: ['Menor', 'Igual', 'Maior'],
        certo: 0,
      },
      {
        pergunta: 'Por que 900?',
        certo: 2,
        cartoes: [
          ['Cada ângulo vale 180°.', '180° é a soma de um triângulo, não um ângulo do polígono.'],
          ['2 lados a menos: 1260 − 2.', 'Cada lado a menos tira um triângulo: 180°, não 1.'],
          ['7 lados dão 5 triângulos: 5 × 180 = 900.', ''],
        ],
      },
    ],
  ),
  // I29 · Guardar em caixas (base C18): 31 em caixas de 5 → 7; 47 em caixas de 6 → 8.
  29: par(
    K4_AULAS,
    18,
    TEMA_H,
    [
      {
        pergunta: '31 peças em caixas de 5: bastam 6 caixas?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      {
        pergunta: 'Por que 7 caixas?',
        certo: 1,
        cartoes: [
          ['31 ÷ 5 dá 6, então 6 caixas.', '6 caixas deixam 1 peça fora.'],
          ['6 caixas guardam 30; a peça que sobra também precisa de caixa.', ''],
          ['Porque 5 + 2 = 7.', 'Esse 2 não vem do problema.'],
        ],
      },
    ],
    [
      {
        pergunta: '47 em caixas de 6: vai sobrar peça depois das caixas cheias?',
        opcoes: ['Sobra', 'Fica certinho'],
        certo: 0,
      },
      {
        pergunta: 'Por que 8, e não 7?',
        certo: 0,
        cartoes: [
          ['7 caixas guardam 42; as 5 peças que sobram pedem a 8ª.', ''],
          ['Porque sobram 5 caixas.', '5 são as peças que sobram, não as caixas.'],
          ['Porque 6 + 2 = 8.', 'Esse 2 não vem do problema: veja as peças fora.'],
        ],
      },
    ],
  ),
  // I30 · A unidade importa (base C22): 6 kg, 5650 g → 350 g; 3 kg, 2475 g → 525 g.
  30: par(
    K5_AULAS,
    22,
    TEMA_H,
    [
      {
        pergunta: 'A caixa aguenta 6 kg e já tem 5650 g. Ainda cabe mais de 1 kg?',
        opcoes: ['Mais de 1 kg', 'Menos de 1 kg'],
        certo: 1,
      },
      {
        pergunta: 'Por que passar 6 kg para gramas?',
        certo: 0,
        cartoes: [
          ['Só dá para subtrair na mesma unidade: 6 kg = 6000 g.', ''],
          ['Porque 5650 − 6 = 5644.', 'O 6 está em quilos: essa conta mistura unidades.'],
          ['Porque 1 kg = 100 g.', '1 kg são 1000 g.'],
        ],
      },
    ],
    [
      {
        pergunta: 'Agora aguenta 3 kg e já tem 2475 g. Cabe mais de 500 g?',
        opcoes: ['Mais', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que 525?',
        certo: 1,
        cartoes: [
          ['Porque 2475 − 3 = 2472.', 'Unidades diferentes: passe 3 kg para gramas.'],
          ['3 kg = 3000 g; 3000 − 2475 = 525.', ''],
          ['Porque 3000 − 2475 = 625.', 'Confira: 2475 + 625 passa de 3000.'],
        ],
      },
    ],
  ),
  // I31 · A linha do tempo (base C23): 9h45 + 90 min → 75 depois das 10h; 14h50 + 100 → 90.
  31: par(
    K5_AULAS,
    23,
    TEMA_H,
    [
      {
        pergunta: 'O evento passa das 10h por mais ou menos de 1 hora?',
        opcoes: ['Mais de 1 hora', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que 75?',
        certo: 0,
        cartoes: [
          ['Dos 90 minutos, 15 ficam antes das 10h: 90 − 15.', ''],
          ['Porque 9h45 + 90 = 10h75.', 'Uma hora tem 60 minutos: não existe 10h75.'],
          ['Porque 90 − 45 = 45.', '45 são os minutos depois das 9h. Antes das 10h faltam 15.'],
        ],
      },
    ],
    [
      {
        pergunta: 'O filme passa das 15h por mais de 1 hora?',
        opcoes: ['Mais', 'Menos'],
        certo: 0,
      },
      {
        pergunta: 'Por que 90?',
        certo: 1,
        cartoes: [
          [
            'Porque 100 − 50 = 50.',
            '50 são os minutos do relógio às 14h50. Antes das 15h faltam 10.',
          ],
          ['10 minutos ficam antes das 15h: 100 − 10.', ''],
          ['Porque o filme dura 100.', '100 é o filme todo; a pergunta é o que passa das 15h.'],
        ],
      },
    ],
  ),
  // I32 · O menor contorno (base C24): 12 quadradinhos → 14; 24 → 20.
  32: par(
    K5_AULAS,
    24,
    TEMA_H,
    [
      {
        pergunta: `O retângulo mais comprido, 1${NB}×${NB}12, tem o menor contorno?`,
        opcoes: ['Tem', 'Não tem'],
        certo: 1,
      },
      {
        pergunta: 'Como saber que 14 é o menor?',
        certo: 1,
        cartoes: [
          [
            `Porque 3${NB}×${NB}4 parece um quadrado.`,
            'Parecer ajuda a prever, mas a lista completa prova.',
          ],
          ['A lista tem todos os retângulos de 12, e 14 é o menor contorno dela.', ''],
          ['Testei dois e o 14 ganhou.', 'Dois testes não bastam: confira todos os retângulos.'],
        ],
      },
    ],
    [
      {
        pergunta: 'Com 24, o menor contorno vai ser o mais parecido com um quadrado?',
        opcoes: ['Sim', 'Não'],
        certo: 0,
      },
      {
        pergunta: `Por que 4${NB}×${NB}6?`,
        certo: 0,
        cartoes: [
          [
            `Na lista completa (1${NB}×${NB}24, 2${NB}×${NB}12, 3${NB}×${NB}8, 4${NB}×${NB}6), 20 é o menor.`,
            '',
          ],
          ['O mais comprido sempre ganha.', 'O mais comprido tem o maior contorno: 50.'],
          ['Porque 4 + 6 = 10.', 'O contorno soma os 4 lados: 4 + 6 + 4 + 6 = 20.'],
        ],
      },
    ],
  ),
}
