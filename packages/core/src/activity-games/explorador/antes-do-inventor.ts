import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { K2_AULAS } from './k2-aulas'
import { K3_AULAS } from './k3-aulas'
import { K4_AULAS } from './k4-aulas'
import { K5_AULAS } from './k5-aulas'
import { comPassoDoInventor } from './nr2-aulas'
import { REVER_ANTES_DO_INVENTOR_FLAT2D } from './rever-antes-do-inventor'

/**
 * O Inventor como as faixas que partem dele o conheciam: o Arquiteto (`qr1-aulas.ts` a `qr3-aulas.ts`)
 * e o Realizador (`rr2-aulas.ts`) partem dos momentos do Inventor e trocam só o passo da faixa. Duas
 * revisões do Inventor (22/12/2026) não valem para eles até a revisão dos vídeos e dos jogos de cada
 * faixa:
 * - o "No vídeo:" dos vídeos flat 2D do Inventor (`REVER_ANTES_DO_INVENTOR_FLAT2D`);
 * - o caso próprio do Inventor no momento 1 das 19 aulas que repetiam o caso do Construtor com os
 *   mesmos números (`CASO_ANTES_DO_INVENTOR`): aqui fica o momento 1 de antes, inteiro, com os
 *   números, as falas, a previsão e o porquê de antes, na mesma ordem de campos.
 * Os catálogos dessas faixas continuam idênticos (o `inventor_video/catalogos.ts` confere).
 */

/** O "No vídeo:" de antes (o `comoAntesDoInventor` o põe de novo; aqui guarda o lugar do campo). */
function rever(aula: number, m: 1 | 2 = 1): string {
  const texto = REVER_ANTES_DO_INVENTOR_FLAT2D[aula]?.[m - 1]
  if (!texto) throw new Error(`Rever de antes ausente: aula ${aula} do Inventor, momento ${m}.`)
  return texto
}

function doConstrutor(grupo: AulasFaiscaDoGrupo, aula: number, m: 1 | 2 = 1): AulaFaiscaMomento {
  const momento = grupo[aula]?.[m - 1]
  if (!momento) throw new Error(`Momento do Construtor ausente: aula ${aula}, momento ${m}.`)
  return momento
}

/** Espaço que não quebra a linha (como no protótipo: "1 × 12"). */
const NB = '\u00a0'
const CASAS = 'Leia na ordem das casas: centena, dezena, unidade.'
const METRO_10 = '1 m tem 100 cm, não 10.'
const METRO_1000 = '1 m tem 100 cm, não 1000.'
const METRO_CM = 'Isso está em centímetros. A pergunta pede metros.'
const BASE_480 = 'Os 25% são do novo valor, 480, não de 400.'
const SEGMENTO = {
  certo: 3,
  erros: [
    { valor: 2, fala: 'O segmento passa do 2. Olhe na régua onde ele termina.' },
    { valor: 4, fala: 'O segmento termina antes do 4. Olhe na régua.' },
  ],
}

/** O momento 1 de antes do caso próprio do Inventor, pela aula do Inventor. */
export const CASO_ANTES_DO_INVENTOR: Readonly<Record<number, AulaFaiscaMomento>> = {
  1: {
    prompt: 'Forme o maior número com 0, 3 e 4. Siga o plano: comece pela centena.',
    hints: [
      'A casa das centenas vale mais: comece por ela, com o maior cartão.',
      'Toque num cartão e depois na casa.',
    ],
    rever: rever(1),
    config: {
      mechanic: 'aula_con_casas',
      momento: 1,
      cartas: [3, 0, 4],
      lacunas: [3],
      plano: ['Maior na centena', 'Depois a dezena', 'Ler o número'],
      tema: '#7036a7',
      previsao: {
        pergunta: 'Com 0, 3 e 4, o maior número vai passar de 400?',
        opcoes: ['Passa de 400', 'Não passa'],
      },
      porque: {
        pergunta: 'Por que 430 é o maior?',
        itens: [
          'Porque 4 + 3 + 0 dá o maior total.',
          'Porque a centena vale mais: o maior cartão vai nela.',
          'Porque o zero na frente deixa o número maior.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_casas',
      numero: 430,
      registro: [
        {
          certo: 430,
          erros: [
            {
              valor: 7,
              fala: '4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.',
            },
            { valor: 403, fala: CASAS },
            { valor: 340, fala: CASAS },
            { valor: 304, fala: CASAS },
            { valor: 34, fala: CASAS },
            { valor: 43, fala: CASAS },
          ],
          outro: 'Confira: 400 mais 30 mais 0.',
        },
      ],
      explanation: 'Isso! 400 + 30 + 0 = 430, o maior número com 0, 3 e 4.',
      previsao: 0,
      porque: {
        certo: 1,
        falas: [
          'Somar dá 7 em qualquer ordem. O que muda é a casa de cada cartão.',
          'Isso! 400 + 30 + 0 = 430, o maior número com 0, 3 e 4.',
          'Zero na frente nem é centena: 034 é só 34.',
        ],
      },
    },
  },
  2: {
    prompt: 'A barra tem 12 peças. Use a metade: corte a barra em 2 partes iguais.',
    hints: ['Corte a barra no meio e use uma metade. Depois o resto vira o novo inteiro.'],
    rever: rever(2),
    config: {
      mechanic: 'aula_con_fracoes',
      momento: 1,
      pecas: 12,
      tesouras: true,
      lacunas: [1, 1, 1],
      plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
      tema: '#7036a7',
      previsao: {
        pergunta: 'Vão sobrar mais ou menos que 6 peças?',
        opcoes: ['Mais que 6', 'Menos que 6'],
      },
      porque: {
        pergunta: 'Por que o terço é de 6, e não de 12?',
        itens: [
          'Porque um terço é sempre 2.',
          'Porque 1/2 + 1/3 = 2/5.',
          'Depois de usar a metade, o inteiro passa a ser o que restou.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_fracoes',
      sobram: 4,
      registro: [
        { certo: 6, outro: 'Conte as peças de uma metade.' },
        {
          certo: 2,
          erros: [{ valor: 4, fala: '4 é o terço de 12. O inteiro agora é o resto: 6.' }],
          outro: 'Conte as peças da parte que você usou agora.',
        },
        {
          certo: 4,
          erros: [
            { valor: 2, fala: 'Esse é o terço que você usou. Conte as que ficaram.' },
            { valor: 6, fala: 'Falta tirar o terço que você usou.' },
          ],
          outro: 'Conte as peças que não estão cinza.',
        },
      ],
      realce: [
        { lacuna: 0, marca: 'usada' },
        { lacuna: 1, valor: 4, marca: 'resto' },
        { lacuna: 1, marca: 'terco' },
        { lacuna: 2, valor: 2, marca: 'terco' },
        { lacuna: 2, valor: 6, marca: 'terco' },
        { lacuna: 2, marca: 'sobra' },
      ],
      explanation: 'Isso! Metade de 12 é 6. Um terço de 6 é 2. Sobram 4.',
      previsao: 1,
      porque: {
        certo: 2,
        falas: [
          'Um terço de 12 seria 4. Aqui o terço é do resto.',
          'Não se somam denominadores. Cada fração tem o seu inteiro.',
          'Isso! Metade de 12 é 6. Um terço de 6 é 2. Sobram 4.',
        ],
      },
    },
  },
  3: {
    prompt: 'A barra toda é 100% = 200. Aumente 20%: toque nas colunas novas.',
    hints: [
      'Cada coluna da barra é 10% de 200.',
      'Depois do aumento, a nova barra é o novo valor: tire um quarto dela.',
    ],
    rever: rever(3),
    config: {
      mechanic: 'aula_con_porcento',
      momento: 1,
      base: 200,
      aumento: 20,
      desconto: 25,
      lacunas: [2, 3, 2, 3],
      plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
      tema: '#7036a7',
      previsao: {
        pergunta: 'Aumenta 20% e depois diminui 25%. Volta a 200?',
        opcoes: ['Volta a 200', 'Fica acima', 'Fica abaixo'],
      },
      porque: {
        pergunta: 'Por que não voltou a 200?',
        itens: [
          'Aumentar e diminuir sempre se anulam.',
          'Os 25% são do novo valor, 240, que é maior que 200.',
          'Porque 20% de 200 é 20.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_porcento',
      registro: [
        {
          certo: 40,
          erros: [{ valor: 20, fala: '20 é 10%, uma coluna só. 20% são duas colunas.' }],
          outro: 'Cada coluna é 10% de 200. Quanto valem duas?',
        },
        { certo: 240, outro: 'Confira: 200 mais os 40 do aumento.' },
        {
          certo: 60,
          erros: [{ valor: 50, fala: 'Os 25% são do novo valor, 240.' }],
          outro: '25% é um quarto: reparta 240 em 4 partes iguais.',
        },
        { certo: 180, outro: 'Confira: 240 menos os 60 que saíram.' },
      ],
      falas: [
        'A barra toda é 100% = 200. Aumente 20%: toque nas colunas novas.',
        'Duas colunas novas: 20%. Quanto é 20% de 200? Use o teclado.',
        'Isso: 20% de 200 é 40. Agora 200 + 40.',
        '200 aumentou para 240. A base mudou: toque em Nova barra.',
        'Agora 100% são 240. Tire 25%, um quarto: toque num quarto da barra.',
        'Você tirou um quarto. Quanto é 25% de 240?',
        'Isso: um quarto de 240 é 60. Agora 240 − 60.',
      ],
      explanation: 'Isso! 200 virou 240, e 25% de 240 é 60: sobram 180.',
      previsao: 2,
      porque: {
        certo: 1,
        falas: [
          'Se anulassem, voltaria a 200. Deu 180.',
          'Isso! 200 virou 240, e 25% de 240 é 60: sobram 180.',
          '20% de 200 são 40: duas colunas de 20.',
        ],
      },
    },
  },
  4: {
    prompt: 'Escala 1 : 2000. Leve a régua até o começo do segmento, ou toque nela.',
    hints: [
      'Ponha o 0 da régua no começo do segmento.',
      'Cada cm do mapa vale 2000 cm de verdade. E 100 cm = 1 m.',
    ],
    rever: rever(4),
    config: {
      mechanic: 'aula_con_escala',
      momento: 1,
      escala: 2000,
      cm: 3,
      cartas: [2, 3, 4],
      lacunas: [4, 4],
      plano: ['Medir no mapa', 'Cada cm vale 2000', 'Passar a metros'],
      tema: '#7036a7',
      previsao: {
        pergunta: '3 cm no mapa: na rua dá mais ou menos que 100 m?',
        opcoes: ['Mais de 100 m', 'Menos de 100 m'],
      },
      porque: {
        pergunta: 'Por que 6000 cm são 60 m?',
        itens: [
          '1 m tem 100 cm: 6000 ÷ 100 = 60.',
          'Porque 1 m tem 1000 cm.',
          'É só tirar um zero.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_escala',
      medida: SEGMENTO,
      registro: [
        { certo: 6000, outro: 'Olhe o contador: três cm de 2000 cm cada.' },
        {
          certo: 60,
          erros: [
            { valor: 6000, fala: METRO_CM },
            { valor: 600, fala: METRO_10 },
            { valor: 6, fala: METRO_1000 },
          ],
          outro: 'Cada 100 cm é 1 m. Quantos 100 cabem em 6000?',
        },
      ],
      falas: [
        'Escala 1 : 2000. Leve a régua até o começo do segmento, ou toque nela.',
        'O 0 está no começo. Quanto mede o segmento no mapa?',
        'Isso: 3 cm. Cada cm do mapa vale 2000 cm de verdade. Toque em cada cm.',
        'Três cm: complete o registro. 3 × 2000 é igual a quanto?',
        'Isso: 6000 cm. Agora passe para metros: 100 cm = 1 m.',
      ],
      explanation: 'Isso! 3 × 2000 cm = 6000 cm, que são 60 m.',
      previsao: 1,
      porque: {
        certo: 0,
        falas: [
          'Isso! 3 × 2000 cm = 6000 cm, que são 60 m.',
          '1 m tem 100 cm. São 1000 m que fazem 1 km.',
          'Tirar um zero divide por 10. Para metros, divida por 100.',
        ],
      },
    },
  },
  9: {
    prompt:
      'Estrela, círculo, quadrado... Qual fica na posição 23? Primeiro toque no bloco que se repete.',
    hints: ['Pule de bloco em bloco sem passar do 23. Depois veja quantas posições sobram.'],
    rever: rever(9),
    config: {
      mechanic: 'aula_con_ciclo',
      momento: 1,
      bloco: ['estrela', 'circulo', 'quadrado'],
      mostra: 9,
      posicao: 23,
      marcado: false,
      lacunas: [1],
      plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
      tema: '#0b7a54',
      previsao: {
        pergunta: 'A posição 23 cai no começo, no meio ou no fim de um bloco?',
        opcoes: ['Começo', 'Meio', 'Fim'],
      },
      porque: {
        pergunta: 'Por que círculo?',
        itens: [
          'Porque 23 é ímpar.',
          '23 = 7 blocos de 3 + 2; o 2º do bloco é o círculo.',
          'Testei até 9 e o círculo aparece bastante.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_ciclo',
      figura: 'circulo',
      registro: [
        {
          certo: 2,
          erros: [{ valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 24.' }],
          outro: 'De 21 até 23 faltam quantas?',
        },
      ],
      realce: [
        { lacuna: 0, valor: 3, marca: 'outro' },
        { lacuna: 0, marca: 'sobra' },
      ],
      porques: [
        { figura: 'estrela', text: 'Sobra 2: é o 2º do bloco.', marca: 'sobra' },
        {
          figura: 'quadrado',
          text: 'O quadrado fecha o bloco. Sobra 2: é o 2º.',
          marca: 'sobra',
        },
      ],
      explanation: 'Isso! 23 = 7 blocos de 3 + 2. Sobra 2: o 2º do bloco é o círculo.',
      previsao: 1,
      porque: {
        certo: 1,
        falas: [
          'Par ou ímpar não decide: o bloco tem 3 símbolos.',
          'Isso! 23 = 7 blocos de 3 + 2. Sobra 2: o 2º do bloco é o círculo.',
          'Olhar o começo não basta. O resto por 3 decide.',
        ],
      },
    },
  },
  12: {
    prompt: 'Quantos quadradinhos tem o retângulo todo, de 5 por 7? Complete o registro.',
    hints: ['Conte uma linha: 7. Quantas linhas de 7 há?'],
    rever: rever(12),
    config: {
      mechanic: 'aula_con_area',
      momento: 1,
      colunas: 7,
      linhas: 5,
      pedaco: { x: 4, y: 0, w: 3, h: 2 },
      contas: ['total', 'sobra'],
      registro: [2, 2],
      contorno: true,
      plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
      tema: '#0b7a54',
      previsao: {
        pergunta: 'Tirar o pedaço do canto diminui a área. E o contorno?',
        opcoes: ['Diminui também', 'Pode ficar igual'],
      },
      porque: {
        pergunta: 'Por que a área diminuiu e o contorno não?',
        itens: [
          'Porque área e contorno são a mesma coisa.',
          'Tirar o canto tira quadradinhos, mas a borda só muda de lugar.',
          'Porque 35 − 6 = 29 vale para os dois.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_area',
      lacunas: [
        {
          certo: 35,
          erros: [{ valor: 12, fala: '5 mais 7 não conta os quadradinhos. São 5 linhas de 7.' }],
          outro: 'Conte: são 5 linhas, cada uma com 7 quadradinhos.',
        },
        {
          certo: 29,
          erros: [
            { valor: 35, fala: '35 era antes de tirar.' },
            { valor: 24, fala: '24 é o contorno. A área conta os quadradinhos.' },
          ],
          outro: 'Confira: 35 menos os 6 quadradinhos do pedaço.',
        },
      ],
      proximos: ['Isso, 35! Agora tire o pedaço: arraste para fora ou toque nele.'],
      diminui: 'Tirar diminui. O pedaço saiu do retângulo.',
      explanation: 'Isso! A área toda é 35. Tirando 6, sobram 29 quadradinhos.',
      previsao: 1,
      porque: {
        certo: 1,
        falas: [
          'Área conta quadradinhos; contorno mede a borda.',
          'Isso! A área toda é 35. Tirando 6, sobram 29 quadradinhos.',
          '29 é a área. O contorno continuou 24.',
        ],
      },
    },
  },
  17: {
    prompt: 'Comece pelo plano: toque na placa e leia a regra.',
    hints: [
      'Leia a regra: ela fala de todo triângulo.',
      'O cartão é um triângulo. O que a regra diz dele?',
    ],
    rever: rever(17),
    config: {
      mechanic: 'aula_con_pistas',
      momento: 1,
      regra: { forma: 'triangulo', pintura: 'listrado' },
      cartao: 'triangulo',
      plano: ['Ler a regra', 'Olhar o cartão', 'Concluir'],
      tema: '#a51957',
      previsao: {
        pergunta: 'A regra fala de todo triângulo. Ela diz algo dos quadrados?',
        opcoes: ['Diz', 'Não diz'],
      },
      porque: {
        pergunta: 'Por que ele tem que ser listrado?',
        itens: [
          'A regra vale para todo triângulo, e este é triângulo.',
          'A maioria dos cartões é listrada.',
          'Porque eu vi as listras.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_pistas',
      falas: [
        'Comece pelo plano: toque na placa e leia a regra.',
        'A regra: todo triângulo é listrado. Agora toque no cartão.',
        'O cartão é um triângulo. Como ele é por dentro?',
        'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
      ],
      conclusao: {
        certa: 'listrado',
        erros: [
          { valor: 'liso', fala: 'Liso não pode: a regra vale para todo triângulo.' },
          {
            valor: 'nao',
            fala: 'Dá para saber, sim. A regra garante: todo triângulo é listrado.',
          },
        ],
      },
      desenho: {
        certa: 'listrado',
        erros: [
          {
            valor: 'liso',
            fala: 'Liso não pode: o cartão é triângulo, e todo triângulo é listrado.',
          },
        ],
      },
      explanation: 'Isso! A regra vale para todo triângulo: esse cartão é listrado.',
      previsao: 1,
      porque: {
        certo: 0,
        falas: [
          'Isso! A regra vale para todo triângulo: esse cartão é listrado.',
          'Maioria não garante. A regra sobre todo triângulo garante.',
          'O cartão estava virado: quem garante é a regra.',
        ],
      },
    },
  },
  14: comPassoDoInventor(doConstrutor(K2_AULAS, 9), '#b5470a', [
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
  ]),
  15: comPassoDoInventor(doConstrutor(K3_AULAS, 15), '#b5470a', [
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
  ]),
  19: comPassoDoInventor(doConstrutor(K4_AULAS, 17), '#a51957', [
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
  ]),
  22: comPassoDoInventor(doConstrutor(K4_AULAS, 16), '#0b6e8a', [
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
  ]),
  23: comPassoDoInventor(doConstrutor(K4_AULAS, 19), '#0b6e8a', [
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
  ]),
  24: comPassoDoInventor(doConstrutor(K4_AULAS, 20), '#0b6e8a', [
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
  ]),
  25: comPassoDoInventor(doConstrutor(K5_AULAS, 21), '#8a5a00', [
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
  ]),
  26: comPassoDoInventor(doConstrutor(K5_AULAS, 25), '#8a5a00', [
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
        ['Cada lado faz um triângulo.', 'Os dois lados do canto ficam no mesmo triângulo: são 7.'],
        [
          'Porque 1260 ÷ 180 = 7.',
          'Isso usa a resposta para achar a resposta. Conte as diagonais.',
        ],
      ],
    },
  ]),
  29: comPassoDoInventor(doConstrutor(K4_AULAS, 18), '#3f3fb5', [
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
  ]),
  30: comPassoDoInventor(doConstrutor(K5_AULAS, 22), '#3f3fb5', [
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
  ]),
  31: comPassoDoInventor(doConstrutor(K5_AULAS, 23), '#3f3fb5', [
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
  ]),
  32: comPassoDoInventor(doConstrutor(K5_AULAS, 24), '#3f3fb5', [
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
  ]),
}

/**
 * O momento 2 de antes, pela aula do Inventor: o das 19 aulas que repetiam o caso do Construtor e
 * ganharam caso próprio também no momento 2 (revisão de 22/12/2026). O passo da faixa de chegada copia
 * ou herda a previsão do Inventor (o Arquiteto A01, A02, A11, A12 e A31), então o momento inteiro fica.
 */
export const MOMENTO2_ANTES_DO_INVENTOR: Readonly<Record<number, AulaFaiscaMomento>> = {
  9: {
    prompt: 'Agora a posição 30. O bloco já está marcado: pule blocos e escolha o símbolo.',
    hints: ['Pule blocos até o 30. Se não sobrar nada, é o último do bloco.'],
    rever: rever(9, 2),
    config: {
      mechanic: 'aula_con_ciclo',
      momento: 2,
      bloco: ['estrela', 'circulo', 'quadrado'],
      mostra: 9,
      posicao: 30,
      marcado: true,
      plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
      tema: '#0b7a54',
      previsao: {
        pergunta: 'Na posição 30, o resto por 3 vai ser zero?',
        opcoes: ['Sim', 'Não'],
      },
      porque: {
        pergunta: 'Por que quadrado?',
        itens: [
          '30 fecha 10 blocos: resto zero é o último do bloco.',
          'Resto zero é o primeiro do bloco.',
          'Porque 30 termina em zero.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_ciclo',
      figura: 'quadrado',
      porques: [
        {
          figura: 'estrela',
          text: 'Sobra zero: a posição 30 fecha o 10º bloco.',
          marca: 'ultimo',
        },
        { figura: 'circulo', text: 'Círculo fica no meio do bloco.', marca: 'meio' },
      ],
      explanation: 'Quadrado! Sobra zero: o 30 fecha o 10º bloco.',
      previsao: 0,
      porque: {
        certo: 0,
        falas: [
          'Quadrado! Sobra zero: o 30 fecha o 10º bloco.',
          'Resto zero quer dizer bloco completo: cai no último.',
          'A posição 20 também termina em zero e cai no círculo.',
        ],
      },
    },
  },
  12: {
    prompt: 'Agora 7 por 6, tirando um pedaço de 3 por 2. Tire o pedaço e diga quanto sobra.',
    hints: ['Primeiro a área toda, depois tire o pedaço.'],
    rever: rever(12, 2),
    config: {
      mechanic: 'aula_con_area',
      momento: 2,
      colunas: 7,
      linhas: 6,
      pedaco: { x: 4, y: 0, w: 3, h: 2 },
      contas: ['sobra'],
      registro: [2],
      contorno: true,
      plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
      tema: '#0b7a54',
      previsao: {
        pergunta: '7 por 6 menos 3 por 2: a área fica acima de 30?',
        opcoes: ['Acima', 'Abaixo'],
      },
      porque: {
        pergunta: 'Por que 36?',
        itens: [
          '42 quadradinhos menos os 6 do pedaço.',
          '7 + 6 + 7 + 6 = 26.',
          'Porque 6 × 6 = 36.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_area',
      lacunas: [
        {
          certo: 36,
          erros: [
            { valor: 42, fala: '42 era antes de tirar.' },
            { valor: 26, fala: '26 é o contorno. A área conta os quadradinhos.' },
            { valor: 48, fala: 'Tirar diminui.' },
          ],
          outro: 'Confira: a área toda, 6 linhas de 7, menos o pedaço.',
        },
      ],
      diminui: 'Tirar diminui.',
      explanation: 'Isso! 42 menos 6: sobram 36 quadradinhos.',
      previsao: 0,
      porque: {
        certo: 0,
        falas: [
          'Isso! 42 menos 6: sobram 36 quadradinhos.',
          '26 é o contorno. A área conta os quadradinhos.',
          'Conta que bate por acaso não prova. 42 − 6 = 36 explica.',
        ],
      },
    },
  },
  17: {
    prompt: 'Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.',
    hints: [
      'Monte cartões listrados de várias formas e veja a tabela.',
      'Procure um cartão listrado que respeite a regra sem ser triângulo.',
    ],
    rever: rever(17, 2),
    config: {
      mechanic: 'aula_con_pistas',
      momento: 2,
      regra: { forma: 'triangulo', pintura: 'listrado' },
      respostaPorRazao: true,
      plano: ['Montar cartões', 'Conferir a regra', 'Por quê?'],
      tema: '#a51957',
      previsao: {
        pergunta: 'Um cartão listrado precisa ser triângulo?',
        opcoes: ['Precisa', 'Não precisa'],
      },
      porque: {
        pergunta: 'Por que não precisa?',
        itens: [
          'A regra diz que todo listrado é triângulo.',
          'Fiz três cartões e nenhum quebrou a regra.',
          'Um quadrado listrado respeita a regra e não é triângulo.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_pistas',
      falas: ['Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.'],
      dica: 'Teste outras formas listradas.',
      explanation: 'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
      previsao: 1,
      porque: {
        certo: 2,
        falas: [
          'A regra é ao contrário: todo triângulo é listrado.',
          'Testes não bastam. Um contraexemplo basta: o quadrado listrado.',
          'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
        ],
      },
    },
  },
  14: comPassoDoInventor(doConstrutor(K2_AULAS, 9, 2), '#b5470a', [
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
  ]),
  15: comPassoDoInventor(doConstrutor(K3_AULAS, 15, 2), '#b5470a', [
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
  ]),
  19: comPassoDoInventor(doConstrutor(K4_AULAS, 17, 2), '#a51957', [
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
  ]),
  22: comPassoDoInventor(doConstrutor(K4_AULAS, 16, 2), '#0b6e8a', [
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
  ]),
  23: comPassoDoInventor(doConstrutor(K4_AULAS, 19, 2), '#0b6e8a', [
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
  ]),
  24: comPassoDoInventor(doConstrutor(K4_AULAS, 20, 2), '#0b6e8a', [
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
  ]),
  25: comPassoDoInventor(doConstrutor(K5_AULAS, 21, 2), '#8a5a00', [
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
  ]),
  29: comPassoDoInventor(doConstrutor(K4_AULAS, 18, 2), '#3f3fb5', [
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
  ]),
  30: comPassoDoInventor(doConstrutor(K5_AULAS, 22, 2), '#3f3fb5', [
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
  ]),
  31: comPassoDoInventor(doConstrutor(K5_AULAS, 23, 2), '#3f3fb5', [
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
  ]),
  32: comPassoDoInventor(doConstrutor(K5_AULAS, 24, 2), '#3f3fb5', [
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
  ]),
  1: {
    prompt: 'Agora sem registro: forme o maior número com 0, 4 e 5.',
    hints: [
      'Siga o plano: o maior cartão na centena, depois a dezena.',
      'Toque num cartão e depois na casa.',
    ],
    rever: rever(1, 2),
    config: {
      mechanic: 'aula_con_casas',
      momento: 2,
      cartas: [4, 0, 5],
      plano: ['Maior na centena', 'Depois a dezena', 'Ler o número'],
      tema: '#7036a7',
      previsao: {
        pergunta: 'Agora o 3 vira 5. O maior número muda?',
        opcoes: ['Fica maior', 'Fica igual', 'Fica menor'],
      },
      porque: {
        pergunta: 'Por que 540, e não 504?',
        itens: [
          'Porque 540 tem mais algarismos.',
          'Porque o zero sempre fica no meio.',
          'Porque a dezena vale mais que a unidade: o 4 rende mais nela.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_casas',
      numero: 540,
      explanation: '540 é o maior. A maior casa ficou com o maior cartão.',
      previsao: 0,
      porque: {
        certo: 2,
        falas: [
          'Os dois têm três algarismos: 5, 4 e 0.',
          'Em 540 o zero ficou na unidade, não no meio.',
          '540 é o maior. A maior casa ficou com o maior cartão.',
        ],
      },
    },
  },
  2: {
    prompt: 'Agora são 24 peças. Use a metade, depois um terço do que restou.',
    hints: ['Primeiro a metade. Depois um terço do que restou, não das 24.'],
    rever: rever(2, 2),
    config: {
      mechanic: 'aula_con_fracoes',
      momento: 2,
      pecas: 24,
      tesouras: false,
      lacunas: [2],
      plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
      tema: '#7036a7',
      previsao: {
        pergunta: 'Agora são 24 peças, o dobro. Sobra o dobro de antes?',
        opcoes: ['Sim, o dobro', 'Não'],
      },
      porque: {
        pergunta: 'Por que sobram 8?',
        itens: [
          'Metade de 24 é 12; um terço de 12 é 4; 12 − 4 = 8.',
          'Um terço de 24 é 8.',
          'Usar metade e depois um terço se anulam.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_fracoes',
      sobram: 8,
      registro: [
        {
          certo: 8,
          erros: [
            { valor: 4, fala: 'O terço é do resto, 12 peças, não das 24.' },
            { valor: 12, fala: 'Essa é a metade. Falta usar um terço do resto.' },
          ],
          outro: 'Conte as peças que não estão cinza.',
        },
      ],
      realce: [
        { lacuna: 0, valor: 4, marca: 'resto' },
        { lacuna: 0, valor: 12, marca: 'terco' },
        { lacuna: 0, marca: 'sobra' },
      ],
      explanation: 'Sobram 8! O terço foi do resto, 12 peças, não das 24.',
      previsao: 0,
      porque: {
        certo: 0,
        falas: [
          'Sobram 8! O terço foi do resto, 12 peças, não das 24.',
          'O terço é do resto, 12, e não das 24.',
          'Não se anulam: sobra um terço das 24.',
        ],
      },
    },
  },
  3: {
    prompt: 'Agora 400 aumenta 20% e depois perde 25% do novo valor. Use a barra.',
    hints: [
      'Primeiro aumente, depois faça a nova barra e tire um quarto dela.',
      'Os 25% são do novo valor, não de 400.',
    ],
    rever: rever(3, 2),
    config: {
      mechanic: 'aula_con_porcento',
      momento: 2,
      base: 400,
      aumento: 20,
      desconto: 25,
      lacunas: [3],
      plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
      tema: '#7036a7',
      previsao: {
        pergunta: 'Com 400, o dobro de 200, o resultado é o dobro de 180?',
        opcoes: ['Sim', 'Não'],
      },
      porque: {
        pergunta: 'Por que 360, e não 380?',
        itens: [
          'Porque 25% de 400 é 100.',
          'Porque 400 − 20 = 380.',
          'Os 25% saem de 480, o valor depois do aumento.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_porcento',
      registro: [
        {
          certo: 360,
          erros: [
            { valor: 380, fala: BASE_480 },
            { valor: 300, fala: BASE_480 },
            { valor: 400, fala: 'Aumentar 20% e tirar 25% não se anulam.' },
            { valor: 480, fala: 'Esse é depois do aumento. Falta tirar 25%.' },
          ],
          outro: 'Confira: 20% de 400 a mais, depois tire um quarto do novo valor.',
        },
      ],
      falas: [
        'Agora 400 aumenta 20% e depois perde 25% do novo valor. Use a barra.',
        'Duas colunas: 20% a mais. Agora a base mudou: toque em Nova barra.',
        'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
        'Agora digite o resultado: quanto ficou?',
      ],
      explanation: 'Isso! 400 virou 480, e um quarto de 480 é 120: dá 360.',
      previsao: 0,
      porque: {
        certo: 2,
        falas: [
          'Depois do aumento a base é 480, não 400.',
          '20% de 400 são 80, não 20.',
          'Isso! 400 virou 480, e um quarto de 480 é 120: dá 360.',
        ],
      },
    },
  },
  4: {
    prompt: 'Agora a escala é 1 : 4000. Meça o segmento com a régua.',
    hints: [
      'Meça, conte os cm e passe para metros: 100 cm = 1 m.',
      'Com 1 : 4000, cada cm do mapa vale 4000 cm de verdade.',
    ],
    rever: rever(4, 2),
    config: {
      mechanic: 'aula_con_escala',
      momento: 2,
      escala: 4000,
      cm: 3,
      cartas: [2, 3, 4],
      lacunas: [5],
      plano: ['Medir no mapa', 'Cada cm vale 4000', 'Passar a metros'],
      tema: '#7036a7',
      previsao: {
        pergunta: 'A escala passou para 1 : 4000. E a distância de verdade?',
        opcoes: ['Dobra', 'Fica igual', 'Cai pela metade'],
      },
      porque: {
        pergunta: 'Por que a distância dobrou?',
        itens: [
          'Porque o segmento ficou maior no mapa.',
          'Cada cm do mapa passou a valer 4000 cm, o dobro de 2000.',
          'Porque soma: 2000 + 2000.',
        ],
      },
    },
    solution: {
      mechanic: 'aula_con_escala',
      medida: SEGMENTO,
      registro: [
        {
          certo: 120,
          erros: [
            { valor: 12000, fala: METRO_CM },
            { valor: 1200, fala: METRO_10 },
            { valor: 12, fala: METRO_1000 },
          ],
          outro: 'Cada 100 cm é 1 m. Quantos 100 cabem em 12000?',
        },
      ],
      falas: [
        'Agora a escala é 1 : 4000. Meça o segmento com a régua.',
        'O 0 está no começo. Quanto mede o segmento no mapa?',
        'Isso: 3 cm. Cada cm do mapa vale 4000 cm de verdade. Toque em cada cm.',
        'Agora passe para metros: 100 cm = 1 m. Quantos metros?',
      ],
      explanation: 'Isso! 3 × 4000 cm = 12000 cm, que são 120 m.',
      previsao: 0,
      porque: {
        certo: 1,
        falas: [
          'O segmento continua com 3 cm. Mudou a escala.',
          'Isso! 3 × 4000 cm = 12000 cm, que são 120 m.',
          'Não se soma: cada cm vale 4000, então multiplica por 3.',
        ],
      },
    },
  },
  26: comPassoDoInventor(doConstrutor(K5_AULAS, 25, 2), '#8a5a00', [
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
  ]),
}

/**
 * O momento do Inventor como as faixas que partem dele o conheciam: o "No vídeo:" de antes da revisão
 * flat 2D e, no momento 1 das aulas com caso próprio, o caso de antes (com os números do Construtor).
 */
export function comoAntesDoInventor(
  momento: AulaFaiscaMomento,
  aula: number,
  m: 1 | 2,
): AulaFaiscaMomento {
  const texto = REVER_ANTES_DO_INVENTOR_FLAT2D[aula]?.[m - 1]
  if (!texto) throw new Error(`Rever de antes ausente: aula ${aula} do Inventor, momento ${m}.`)
  const base =
    (m === 1 ? CASO_ANTES_DO_INVENTOR[aula] : MOMENTO2_ANTES_DO_INVENTOR[aula]) ?? momento
  return { ...base, rever: texto }
}

/** As aulas do Inventor como as faixas que partem delas as conheciam (`comoAntesDoInventor`). */
export function inventorComoAntes(grupo: AulasFaiscaDoGrupo): AulasFaiscaDoGrupo {
  return Object.fromEntries(
    Object.entries(grupo).map(([aula, [m1, m2]]) => [
      aula,
      [comoAntesDoInventor(m1, Number(aula), 1), comoAntesDoInventor(m2, Number(aula), 2)] as const,
    ]),
  )
}
