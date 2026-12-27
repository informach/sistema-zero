import { rodadaDoAno, textos } from './ano-rodadas'
import { type AulasExploradorDoGrupo, DESAFIO, OUTRO_DESAFIO } from './aulas-tipos'

/**
 * Os momentos de cada aula do grupo 4 do curso do Explorador (arquivo do agente deste grupo),
 * com as falas, os números e os porquês dos protótipos do canvas de 17/12/2026: `E14-Codigo`,
 * `E15-Guardar`, `E16-Unidade`, `E17-Tempo` e `E18-Retangulos`. Nas aulas 14–18 a seção vem depois
 * do vídeo 2; o momento 1 é o exemplo do vídeo e o momento 2, o mesmo problema com um dado trocado.
 */
export const X4_AULAS: AulasExploradorDoGrupo = {
  // E14 · O código dos símbolos
  14: [
    {
      prompt: 'Tire um cubinho de cada lado, até as peças ficarem sozinhas.',
      hints: [
        'Toque num cubinho de um lado e depois num do outro. A balança fica reta.',
        'Depois reparta o que sobrou nas duas peças.',
      ],
      rever: 'No vídeo: primeiro eu tiro o dois dos dois lados.',
      config: { mechanic: 'aula_exp_codigo', momento: 1, soltas: 6, total: 16, cartas: [4, 5, 10] },
      solution: {
        mechanic: 'aula_exp_codigo',
        cada: 5,
        whys: [
          { value: 10, text: '10 é das duas peças juntas. Quanto vale uma só?' },
          { value: 4, text: 'Duas peças de 4 dão 8, não 10.' },
        ],
        explanation: 'Isso! Cada peça vale 5: 5 mais 5 dá 10, e mais 6 dá 16.',
      },
    },
    {
      prompt: 'Toque no valor de uma estrela. Depois, descubra o valor da lua.',
      hints: [
        'Comece pela pista 1: nela só há estrelas.',
        'Um símbolo vale o mesmo nas duas pistas. Depois, a lua.',
      ],
      rever: 'No vídeo: comece pela pista mais simples e leve o que descobriu para as outras.',
      config: { mechanic: 'aula_exp_codigo', momento: 2, pistas: [12, 10], fichas: [4, 5, 6, 7] },
      solution: {
        mechanic: 'aula_exp_codigo',
        estrela: 6,
        lua: 4,
        explanation: 'A estrela vale 6 e a lua vale 4. O mesmo valor nas duas pistas.',
      },
    },
    // Pergunta clássica da OBMEP: duas compras parecidas.
    {
      nome: DESAFIO,
      prompt: 'Compare as compras. Toque em cada objeto e depois no preço dele.',
      hints: [
        'Compare as compras: o que a segunda tem a mais?',
        'São 2 lápis a mais e 6 reais a mais. Quanto custa um lápis?',
      ],
      rever: 'No vídeo: comece pela pista mais simples e leve o que descobriu para as outras.',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          itens: textos('caderno', 'lápis'),
          destinos: textos('3 reais', '6 reais', '9 reais'),
          pistas: ['1 caderno e 1 lápis: 9 reais.', '1 caderno e 3 lápis: 15 reais.'],
          unico: true,
        },
        'Isso! O lápis custa 3 e o caderno, 6. E 6 mais 6 mais 3 são 15.',
        {
          certo: [1, 0],
          porItem: [
            'Nove reais pagam o caderno e o lápis juntos. Tire o preço do lápis.',
            'Dois lápis a mais custam 6 reais a mais. Reparta o 6 em dois.',
          ],
          depois: 'E 2 cadernos e 1 lápis, quanto custam?',
          cartas: [
            ['12 reais', 'Esses são só os cadernos. Falta o lápis.'],
            ['15 reais', ''],
            ['18 reais', 'Você juntou os dois preços e dobrou. É um lápis só.'],
          ],
        },
      ),
    },
  ],
  // E15 · Guardar em caixas
  15: [
    {
      prompt: 'Toque em uma caixa de cada vez. Quantas caixas você usou para guardar as 31 peças?',
      hints: ['Toque em uma caixa vazia. Entram até 5 peças.', 'A sobra também precisa de caixa.'],
      rever: 'No vídeo: sobraram dois carrinhos. Eles também precisam ficar guardados.',
      config: {
        mechanic: 'aula_exp_guardar',
        momento: 1,
        pecas: 31,
        cabe: 5,
        caixas: 8,
        cartas: [6, 7, 8],
      },
      solution: {
        mechanic: 'aula_exp_guardar',
        caixas: 7,
        whys: [
          { value: 6, text: 'A peça que sobrou também precisa de caixa.' },
          { value: 8, text: 'Uma caixa vazia não conta. Procure a que tem só uma peça.' },
        ],
        explanation: 'Isso! 6 caixas guardam 30. A peça que sobrou precisa da caixa 7.',
      },
    },
    {
      prompt: 'Guarde as 17 peças. Cabem 3 em cada caixa. Quantas caixas ficaram cheias?',
      hints: [
        'Toque em uma caixa de cada vez até guardar tudo.',
        'Conte só as caixas com 3 peças.',
      ],
      rever:
        'No vídeo: com os adesivos, a sobra não forma outro envelope. Quem decide é a pergunta.',
      config: {
        mechanic: 'aula_exp_guardar',
        momento: 2,
        pecas: 17,
        cabe: 3,
        caixas: 7,
        pergunta: 'cheias',
        cartas: [2, 5, 6],
      },
      solution: {
        mechanic: 'aula_exp_guardar',
        caixas: 5,
        whys: [
          { value: 6, text: 'A caixa com 2 peças ainda tem um lugar vazio. Conte só as cheias.' },
          { value: 2, text: '2 são as peças que sobram.' },
        ],
        explanation: 'Isso! 5 caixas de 3 são 15. As 2 que sobram não enchem outra.',
      },
    },
  ],
  // E16 · A unidade importa
  16: [
    {
      prompt: 'Quanto ainda cabe na caixa? Comece trocando os quilos por gramas.',
      hints: [
        'Um quilo são mil gramas.',
        'Ponha pesos até o ponteiro chegar na linha vermelha.',
        'Some só os pesos que você pôs.',
      ],
      rever: 'No vídeo: um quilo são mil gramas.',
      config: {
        mechanic: 'aula_exp_unidade',
        momento: 1,
        kg: 6,
        ja: 5650,
        escala: 5000,
        cartasKg: [60, 600, 6000],
        pesos: [100, 50],
        cartas: [350, 450, 650],
      },
      solution: {
        mechanic: 'aula_exp_unidade',
        gramas: 6000,
        falta: 350,
        whys: [
          {
            value: 650,
            text: '650 vem do saco que já estava lá. Some só os pesos que você pôs.',
          },
          { value: 450, text: 'Some de novo os pesos que você pôs.' },
        ],
        explanation: 'Isso! 6000 menos 5650: a caixa ainda recebe 350 g.',
      },
    },
    {
      prompt: 'Quanto ainda cabe nesta caixa? Troque os quilos por gramas primeiro.',
      hints: [
        'Um quilo são mil gramas.',
        'Depois ponha pesos até a linha.',
        'Some só os pesos que você pôs.',
      ],
      rever: 'No vídeo: troque tudo para gramas e complete o que falta até o limite.',
      config: {
        mechanic: 'aula_exp_unidade',
        momento: 2,
        kg: 2,
        ja: 1700,
        escala: 1000,
        cartasKg: [20, 200, 2000],
        pesos: [100, 50],
        cartas: [300, 700, 1700],
      },
      solution: {
        mechanic: 'aula_exp_unidade',
        gramas: 2000,
        falta: 300,
        whys: [
          { value: 1700, text: '1700 já estava na caixa. Some só os pesos que você pôs.' },
          {
            value: 700,
            text: '700 vem do saco que já estava lá. Some só os pesos que você pôs.',
          },
        ],
        explanation: 'Isso! 2000 menos 1700: cabem mais 300 g.',
      },
    },
  ],
  // E17 · A linha do tempo
  17: [
    {
      prompt: 'A sessão começa às 9h45 e dura 90 minutos. Toque em +15 min até o fim.',
      hints: ['Ande de 15 em 15 minutos.', 'Olhe a linha das 10h: conte só o que vem depois.'],
      rever: 'No vídeo: primeiro eu ando até a hora cheia.',
      config: {
        mechanic: 'aula_exp_tempo',
        momento: 1,
        inicio: 585,
        passo: 15,
        blocos: 6,
        marco: 600,
        cartas: [15, 75, 90],
      },
      solution: {
        mechanic: 'aula_exp_tempo',
        resposta: 75,
        whys: [
          {
            value: 90,
            text: '90 minutos é a sessão toda. Conte apenas os trechos cor-de-rosa, depois das 10h.',
          },
          { value: 15, text: '15 é antes das 10h.' },
        ],
        explanation: 'Isso! 15 minutos até as 10h. Depois das 10h, 90 menos 15: 75 minutos.',
      },
    },
    {
      prompt: 'Toque em +1 dia até a festa. Depois escolha quantos dias você avançou.',
      hints: [
        'Comece no dia 3. O primeiro toque leva você ao dia 4.',
        'Conte só os movimentos: a casa de partida não conta.',
      ],
      rever: 'No vídeo: a casa de hoje não conta, porque a Debinha já está nela.',
      config: {
        mechanic: 'aula_exp_tempo',
        momento: 2,
        dias: 31,
        primeiro: 6,
        hoje: 3,
        festa: 12,
        cartas: [9, 10],
      },
      solution: {
        mechanic: 'aula_exp_tempo',
        resposta: 9,
        whys: [{ value: 10, text: 'Comece no dia 3 sem contar. Conte um quando chegar ao dia 4.' }],
        explanation: 'Isso! Do dia 3 ao dia 12 são 9 movimentos.',
      },
    },
    // Os dias da semana (EF02MA18) e a pergunta de ontem e anteontem do Canguru.
    {
      nome: DESAFIO,
      prompt:
        'O Dedé começa na sexta. Toque em um cartão e depois no dia da semana em que ele chega.',
      hints: [
        'A semana tem 7 dias: daqui a 7 dias é sexta de novo.',
        'Oito é 7 mais 1: um dia depois da sexta.',
      ],
      rever: 'No vídeo: daqui a sete dias, cai no mesmo dia da semana.',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          itens: textos('daqui a 8 dias', 'daqui a 7 dias', 'daqui a 9 dias'),
          destinos: textos('sexta', 'sábado', 'domingo'),
          unico: true,
        },
        'Isso! Domingo, segunda, terça: hoje é terça. Amanhã é quarta, e depois, quinta.',
        {
          certo: [1, 0, 2],
          porItem: [
            'Sete dias voltam para a sexta. Falta mais 1.',
            'A semana tem 7 dias. Em 7 dias ela dá a volta toda.',
            'Sete dias voltam para a sexta. Faltam mais 2.',
          ],
          depois:
            'Agora é a vez da Debinha. Ela diz que anteontem foi domingo. Que dia será depois de amanhã?',
          cartas: [
            ['terça', 'Terça é hoje. Ande mais dois dias.'],
            ['quarta', 'Quarta é amanhã. Ande mais um dia.'],
            ['quinta', ''],
          ],
        },
      ),
    },
    // Os meses e as datas (EF02MA18).
    {
      nome: OUTRO_DESAFIO,
      prompt: 'Toque no mês e depois no grupo com o número de dias dele.',
      hints: [
        'Só quatro meses têm 30 dias: abril, junho, setembro e novembro.',
        'Fevereiro é o mês mais curto.',
      ],
      rever: 'No vídeo: fevereiro tem vinte e oito, e às vezes vinte e nove.',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          itens: textos('abril', 'janeiro', 'fevereiro', 'junho', 'dezembro'),
          destinos: textos('30 dias', '31 dias', '28 ou 29 dias'),
        },
        'Isso! 29, 30 e 31 de março. O quarto dia já é 1º de abril.',
        {
          certo: [0, 1, 2, 0, 1],
          porItem: [
            'Abril é um dos quatro meses de 30 dias.',
            'Janeiro não está entre os quatro meses de 30 dias.',
            'Fevereiro é o mês mais curto do ano.',
            'Junho é um dos quatro meses de 30 dias.',
            'Dezembro não está entre os quatro meses de 30 dias.',
          ],
          depois:
            'Hoje é 28 de março. A festa é daqui a 4 dias. Março tem 31 dias. Quando é a festa?',
          cartas: [
            ['31 de março', 'De 28 até 31 são só 3 dias. Falta um.'],
            ['32 de março', 'Março tem 31 dias. Depois dele vem abril.'],
            ['1º de abril', ''],
          ],
        },
      ),
    },
  ],
  // E18 · O menor contorno
  18: [
    {
      prompt:
        'Toque em Guardar. Use o + para mudar as linhas. Guarde 3 retângulos diferentes e toque no de menor contorno.',
      hints: [
        'Mude as linhas uma de cada vez.',
        'Guarde cada retângulo novo.',
        'Compare os números do contorno.',
      ],
      rever: 'No vídeo: eu testo todas as formas de juntar as seis placas num retângulo.',
      config: { mechanic: 'aula_exp_retangulos', momento: 1, quadradinhos: 12, linhasMax: 6 },
      solution: {
        mechanic: 'aula_exp_retangulos',
        contorno: 14,
        explanation: 'Isso! 3 linhas de 4 têm o menor contorno: 14. Conferimos todas as escolhas.',
      },
    },
    {
      prompt:
        'Agora são 16 quadradinhos. Guarde 3 retângulos diferentes e toque no de menor contorno.',
      hints: [
        'Se ficar um quadradinho de fora, mude as linhas.',
        'Um quadrado também é um retângulo.',
        'Compare os números do contorno.',
      ],
      rever: 'No vídeo: eu guardo cada escolha numa lista.',
      config: { mechanic: 'aula_exp_retangulos', momento: 2, quadradinhos: 16, linhasMax: 8 },
      solution: {
        mechanic: 'aula_exp_retangulos',
        contorno: 16,
        explanation: 'Isso! 4 linhas de 4 têm o menor contorno: 16.',
      },
    },
  ],
}
