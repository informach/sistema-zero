import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 3 da revisão de 22/12/2026 (aulas 13 a 18). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os protótipos (`rr1-aulas.ts`) repetiam os números do Construtor nas aulas 13, 15 e 18 (momento
 * 2) e o momento 2 da aula 17 era o mesmo da aula 11 (e do Construtor 8). Aqui cada um desses
 * momentos ganha um caso que nenhuma outra faixa nem outra aula do Realizador usa (a config sem o
 * que é só da faixa), com tudo o que depende dos números recalculado pela mecânica (`k1.ts`,
 * `k2.ts`, `k3.ts`): a fala do começo, as dicas, a config, a solução, a previsão e a situação nova.
 * Nos momentos já próprios (as mecânicas `aula_rea_*` das aulas 14 e 16, o contorno da aula 17 e a
 * tabela 3 × 6 da aula 18), só saem as falas que diziam uma resposta ainda vazia e as situações
 * fracas. As dicas e os retornos apontam o que conferir; a festa e as falas da situação nova (que só
 * aparecem depois do acerto) podem dizer a resposta.
 */

const PIOR_CASO = ['Pior caso: 2 em cada', 'Mais uma', 'Contar'] as const
/**
 * A revisão do Faça você (22/12/2026): o pedido com uma ação por vez e sem os números que a tela já
 * mostra; os retornos sem a conta pronta. A 1ª fala das caixas é o próprio pedido.
 */
const CAIXAS_2 = 'Agora 6 caixas e a mesma meta, 3 numa. Monte o pior caso, uma peça por vez.'
const HORA_COMO_CEM = 'Isso conta a hora como 100 minutos. Uma hora tem 60.'
const SUBTRAIR =
  'Isso subtrai os horários como números comuns. Uma hora tem 60 minutos: some os trechos.'
const BASE_CEM =
  'Esse número junta as horas e os minutos como se fossem um número só. Uma hora tem 60 minutos.'

export const CASOS_RV3: CasosDoRealizador = {
  // ── Aula 13 · Garantir exige olhar o pior caso (`aula_con_caixas`)
  // Antes: 2 caixas, meta 4 (3 + 3 = 6; a 7ª garante) e 4 caixas, meta 4 (13): os do Construtor 15
  // (e dos protótipos do Arquiteto e do Visionário). Agora: 3 caixas, meta 3 (2 em cada: 6; a 7ª
  // garante; o desenho de 3 caixas do momento 1 é o que cabe à esquerda do registro) e 6 caixas,
  // meta 3 (2 em cada: 12; a 13ª garante): o dobro de caixas não pede o dobro de peças. As
  // situações saem das meias e das estações: parafusos de 5 tamanhos (2 × 5 + 1 = 11) e
  // aniversários nos 12 meses (2 × 12 + 1 = 25). A razão "na média" de antes era um argumento
  // válido (média acima de 3 garante uma cor com 4) dado como errado: saiu.
  13: [
    {
      prompt: 'Quantas peças garantem 3 numa caixa, com 3 caixas? Monte o pior caso: 2 em cada.',
      hints: [
        'Espalhe: ponha nas caixas por igual, sem deixar 3 numa.',
        'Toque numa caixa para pôr a próxima peça.',
      ],
      config: { caixas: 3, limite: 2, pecas: 9, lacunas: [1, 1], plano: PIOR_CASO },
      solution: {
        espalhar: 'Com 3 numa caixa ficou fácil. Espalhe.',
        registro: [
          {
            certo: 6,
            erros: [
              { valor: 4, fala: 'Faltou uma caixa: conte as peças das 3 caixas.' },
              { valor: 3, fala: 'Esse conta as caixas. Conte as peças dentro delas.' },
            ],
            outro: 'Conte as peças nas 3 caixas.',
          },
          {
            certo: 7,
            erros: [
              { valor: 6, fala: 'Com essas ainda dá para não ter 3. Conte a peça a mais.' },
              { valor: 9, fala: 'Esse é 3 em todas. Basta uma caixa com 3.' },
              { valor: 3, fala: '3 é numa caixa só, se tiver sorte. Garantir é no pior caso.' },
            ],
            outro: 'Some a peça que fez 3 ao pior caso.',
          },
        ],
        falas: [
          'Quantas peças garantem 3 numa caixa, com 3 caixas? Monte o pior caso: 2 em cada.',
          'Todas com 2: é o pior caso. Registre quantas peças há nas caixas.',
          'Ainda nenhuma caixa com 3. Ponha mais uma.',
          'Mais uma fez 3 numa caixa! Registre: quantas peças ao todo?',
        ],
        explanation:
          'Isso! No pior caso, 2 em cada uma das 3 caixas: 6. A peça seguinte garante 3: 7.',
      },
      prever: {
        pergunta: 'Com 3 caixas, bastam 4 peças para garantir 3 numa caixa?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa caixa do estoque há parafusos de 5 tamanhos, misturados. Quantos pegar, sem olhar, para garantir 3 do mesmo tamanho?',
        metodos: [
          {
            t: 'Pegar 3: podem sair do mesmo tamanho',
            fala: 'Podem sair, mas não é garantido: 3 parafusos podem ser de 3 tamanhos diferentes.',
          },
          {
            t: 'Separar todos por tamanho antes',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos pegar sem olhar.',
          },
          {
            t: 'Pior caso: 2 de cada tamanho, e mais 1',
            fala: 'É a mesma matemática da aula: 2 de cada um dos 5 tamanhos são 10, sem 3 iguais. O 11º garante.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'O que garante 3 iguais com 11 parafusos?',
        razoes: [
          {
            t: 'Com 10, ainda pode ser 2 de cada tamanho; o 11º força um tamanho a ter 3.',
            porque: '',
          },
          {
            t: 'Porque 11 é ímpar.',
            porque:
              'Ser ímpar não decide: para garantir 4 iguais, seriam 16 parafusos, um número par.',
          },
          {
            t: 'Porque a caixa tem muito mais que 11 parafusos.',
            porque:
              'O total da caixa não muda a conta: com 20 ou com 200 parafusos, o pior caso é 2 de cada tamanho.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: CAIXAS_2,
      hints: [
        'Encha todas as caixas por igual, uma peça de cada vez.',
        'Com todas no limite, o que faz a próxima peça?',
      ],
      config: { caixas: 6, limite: 2, pecas: 15, lacunas: [2], plano: PIOR_CASO },
      solution: {
        espalhar: 'Com 3 numa caixa ficou fácil. Espalhe.',
        registro: [
          {
            certo: 13,
            erros: [
              {
                valor: 12,
                fala: 'Com essas ainda dá para ter 2 em cada caixa. Conte a peça a mais.',
              },
              { valor: 18, fala: 'Esse é 3 em todas. Basta uma caixa com 3.' },
              { valor: 14, fala: 'Uma peça além do pior caso já basta. Confira as peças postas.' },
              { valor: 7, fala: 'Esse era com 3 caixas. Agora são 6: o pior caso cresceu.' },
              { valor: 3, fala: '3 é numa caixa só, se tiver sorte. Garantir é no pior caso.' },
            ],
            outro: 'Conte as peças postas: o pior caso e mais uma.',
          },
        ],
        falas: [
          CAIXAS_2,
          'Todas com 2: é o pior caso. E a próxima peça?',
          'Com mais uma, uma caixa ficou com 3! Quantas peças garantem 3?',
        ],
        explanation:
          'Isso! Com 12, pode ser 2 em cada uma das 6 caixas. A 13ª força uma caixa a ter 3.',
      },
      prever: {
        pergunta: 'O dobro de caixas e a mesma meta. Precisa do dobro de peças?',
        opcoes: ['Sim, o dobro', 'Não, menos que o dobro'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa turma do cursinho, quantas pessoas garantem 3 que fazem aniversário no mesmo mês?',
        metodos: [
          {
            t: '3 por mês: 3 × 12 = 36',
            fala: '36 garante, mas não é o menor: com 25 já não dá para ter só 2 em cada mês.',
          },
          {
            t: 'Pior caso: 2 por mês, e mais 1',
            fala: 'É a mesma matemática da aula: 2 × 12 = 24 ainda pode ter 2 em cada mês. A 25ª pessoa garante 3.',
          },
          {
            t: 'Perguntar a data de cada pessoa',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas pessoas garantem, em qualquer turma.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que dá para confiar em 25?',
        razoes: [
          {
            t: 'Porque 25 é a metade de 50.',
            porque: 'É conta solta: 25 sai de 12 meses × 2 + 1, não de 50 ÷ 2.',
          },
          { t: 'Com 24 pode haver 2 em cada mês; com 25, algum mês passa de 2.', porque: '' },
          {
            t: 'Porque o ano tem 365 dias.',
            porque: 'Os dias não entram: as caixas desta conta são os 12 meses.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 14 · Tempo, unidades e escalas (`aula_rea_duracao`, já própria do Realizador)
  // O caso continua (8h20 a 10h10 = 110 min; 8h30 a 10h10 = 100 min). Saem os retornos que davam a
  // duração em horas e minutos ("1h50 não são 150 minutos", "1h40 não são 140 minutos"): a hora e
  // os minutos de 1h50 já são a resposta, por outro nome; e a dica do momento 2 ("Uma hora tem 60
  // minutos, não 100") e o retorno do 180 ("conta a hora como 100 minutos"), que diziam o próprio
  // total. Na situação do momento 1, o caminho certo diz "a hora inteira" no lugar do número dela.
  14: [
    {
      solution: {
        registro: [
          {
            certo: 110,
            erros: [
              { valor: 190, fala: HORA_COMO_CEM },
              { valor: 150, fala: BASE_CEM },
              {
                valor: 50,
                fala: 'Faltou um trecho: a linha do tempo tem três. Confira o do meio.',
              },
            ],
            outro: 'Some os três trechos da linha.',
          },
        ],
      },
      situacao: {
        contexto: 'Um ônibus sai às 7h45 e chega às 9h20. Quanto tempo dura a viagem, em minutos?',
        metodos: [
          {
            t: 'Fazer 9,20 − 7,45 = 1,75 hora',
            fala: 'Hora não é base 100: 1 hora tem 60 minutos. 9,20 − 7,45 mistura as unidades.',
          },
          {
            t: 'Ir até as 8h, somar a hora inteira e o resto',
            fala: 'É a mesma matemática da aula: 15 até as 8h, mais a hora inteira até as 9h, mais 20. São 95 minutos.',
          },
          {
            t: 'Olhar o tempo que o aplicativo mostra',
            fala: 'Faz sentido na vida, mas não responde: os horários de saída e chegada já dão a duração.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que parar na hora cheia ajuda?',
        razoes: [
          {
            t: 'Na hora cheia os minutos zeram: dali em diante, cada hora vale 60 minutos.',
            porque: '',
          },
          {
            t: 'Porque o ônibus faz uma parada às 8h.',
            porque: 'A hora cheia é um marco da conta, não da viagem: serve para qualquer horário.',
          },
          {
            t: 'Porque toda viagem dura menos de 2 horas.',
            porque: 'Não há essa regra: de 7h45 até 10h20 são 155 minutos, mais de 2 horas.',
          },
        ],
        certa: 0,
      },
    },
    {
      hints: ['Primeiro chegue à hora cheia. Depois conte cada hora inteira como 60 minutos.'],
      solution: {
        registro: [
          {
            certo: 100,
            erros: [
              { valor: 180, fala: SUBTRAIR },
              { valor: 140, fala: BASE_CEM },
              { valor: 110, fala: '110 era o caso anterior. Agora a sessão começa às 8h30.' },
            ],
            outro: 'Some os três trechos da linha.',
          },
        ],
      },
    },
  ],

  // ── Aula 15 · Frações com um inteiro de referência (`aula_con_fracoes`)
  // Antes: 12 peças com as tesouras (6, 2, sobram 4) e 24 peças só com o "sobram" (8): os do
  // Construtor 4. Agora: 24 peças com as tesouras e o registro inteiro (metade 12, um terço do resto
  // 4, sobram 8) e 30 peças só com o "sobram" (15, 5, sobram 10). A barra aceita só 6 a 36 peças,
  // múltiplos de 6 (as tesouras até 24), e todas já são usadas por alguma faixa: o caso é próprio
  // pela combinação (24 com as tesouras e o registro inteiro; 30 só com o "sobram"), que nenhuma
  // faixa usa. As situações (o salário e o tanque) continuam.
  15: [
    {
      prompt: 'A barra tem 24 peças. Use a metade: corte a barra em 2 partes iguais.',
      hints: [
        'Primeiro corte a barra no meio e use uma metade. Depois o terço é do que ficou.',
        'Toque na tesoura para cortar e na parte que vai usar.',
      ],
      config: { pecas: 24, tesouras: true, lacunas: [2, 1, 2] },
      solution: {
        sobram: 8,
        registro: [
          {
            certo: 12,
            erros: [{ valor: 24, fala: 'Essa é a barra toda. Conte só as peças de uma metade.' }],
            outro: 'Conte as peças de uma metade.',
          },
          {
            certo: 4,
            erros: [
              {
                valor: 8,
                fala: 'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
              },
              {
                valor: 6,
                fala: 'Esse divide o resto em 2. Um terço são 3 partes iguais: conte uma delas.',
              },
            ],
            outro: 'Conte as peças da parte que você usou agora.',
          },
          {
            certo: 8,
            erros: [
              { valor: 4, fala: 'Esse é o terço que você usou. Conte as peças que ficaram.' },
              { valor: 12, fala: 'Falta tirar o terço que você usou.' },
              {
                valor: 20,
                fala: 'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
              },
              {
                valor: 16,
                fala: 'O terço é do que restou da metade, e a metade usada também saiu da barra.',
              },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'usada' },
          { lacuna: 1, valor: 8, marca: 'resto' },
          { lacuna: 1, marca: 'terco' },
          { lacuna: 2, valor: 4, marca: 'terco' },
          { lacuna: 2, valor: 12, marca: 'terco' },
          { lacuna: 2, valor: 20, marca: 'usada' },
          { lacuna: 2, valor: 16, marca: 'resto' },
          { lacuna: 2, marca: 'sobra' },
        ],
        explanation:
          'Isso! Metade de 24 é 12; um terço de 12 é 4; sobram 8. O terço foi do resto, não das 24.',
      },
      prever: {
        pergunta: 'No fim, vai sobrar mais ou menos que um quarto da barra?',
        opcoes: ['Mais que um quarto', 'Menos que um quarto'],
        certo: 0,
      },
    },
    {
      prompt: 'Agora são 30 peças. Use a metade, depois um terço do que restou.',
      hints: ['O terço sai do que restou depois da metade, não das 30 peças.'],
      config: { pecas: 30, tesouras: false, lacunas: [2] },
      solution: {
        sobram: 10,
        registro: [
          {
            certo: 10,
            erros: [
              {
                valor: 5,
                fala: 'Esse é o tamanho do terço que saiu. Conte as peças que ficaram.',
              },
              { valor: 15, fala: 'Essa é a metade. Falta usar um terço do resto.' },
              {
                valor: 20,
                fala: 'Falta tirar a metade usada. Conte só as peças que não estão cinza.',
              },
              {
                valor: 25,
                fala: 'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
              },
              { valor: 8, fala: '8 era com 24 peças. Agora a barra tem 30.' },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 5, marca: 'terco' },
          { lacuna: 0, valor: 15, marca: 'terco' },
          { lacuna: 0, valor: 20, marca: 'usada' },
          { lacuna: 0, valor: 25, marca: 'usada' },
          { lacuna: 0, marca: 'sobra' },
        ],
        explanation:
          'Sobram 10! Metade de 30 é 15, um terço de 15 é 5, e 15 − 5 = 10: de novo um terço da barra.',
      },
      prever: {
        pergunta: 'Agora são 30 peças, 6 a mais. Sobram 6 peças a mais que antes?',
        opcoes: ['Sim, 6 a mais', 'Não, menos que isso'],
        certo: 1,
      },
    },
  ],

  // ── Aula 16 · O que muda e o que se conserva (`aula_rea_giros`, já própria do Realizador)
  // O caso continua (12 passos = 3 voltas + 0; 14 passos: sobram 2 quartos). Sai a previsão do
  // momento 2, que dizia "2 a mais" depois de uma roda que tinha voltado ao início: era a resposta.
  16: [
    null,
    {
      prever: {
        pergunta: 'Agora são 14 passos. A seta para no mesmo lugar que com 12?',
        opcoes: ['No mesmo lugar', 'Em outro lugar'],
        certo: 1,
      },
    },
  ],

  // ── Aula 17 · Área e perímetro são perguntas diferentes (`aula_con_area`)
  // Momento 1 (o contorno, já próprio): a fala fixa depois do contorno ("Isso, 20 cm de contorno")
  // e o retorno "20 − 6" diziam o número que a borda nova ainda ia dar (o mesmo 20), e o retorno
  // "saíram 3 + 2, o recorte criou 3 + 2 novos" contava a resposta; saem. A situação passa da sala
  // retangular (que nem tem canto recortado) para a sala em L: 7 m por 5 m sem um canto de 3 m por
  // 2 m, rodapé de 24 m, o mesmo do retângulo. Momento 2: antes 7 por 6 menos 3 por 2 (36), o do
  // Construtor 8 e da aula 11; agora 7 por 6 menos 4 por 3 (42 − 12 = 30), com o contorno 26 no
  // contador (na revisão do Faça você de 22/12/2026, a malha de 9 por 7 não cabia: a caixa do
  // contorno cobria a fila de baixo; com 5 linhas as casas crescem, e 9 colunas cobriam o registro) e uma situação própria (o piso de uma loja com um balcão fixo, 48 − 6 = 42 m²).
  17: [
    {
      prompt: 'Quanto mede o contorno do retângulo, em cm? Complete o registro.',
      solution: {
        lacunas: [
          {
            certo: 20,
            erros: [
              {
                valor: 24,
                fala: '24 conta os quadradinhos de dentro: é a área. O contorno mede a borda.',
              },
              { valor: 10, fala: 'Isso é só meia volta. A borda tem 4 lados: some todos.' },
            ],
            outro: 'Siga a borda vermelha com o dedo e some os 4 lados, em cm.',
          },
          {
            certo: 20,
            erros: [
              {
                valor: 14,
                fala: 'Esse número tira quadradinhos, que são área. Siga a borda nova, lado a lado.',
              },
              {
                valor: 18,
                fala: '18 é a área que sobra: 24 − 6 quadradinhos. A pergunta é a borda.',
              },
              {
                valor: 15,
                fala: 'Você tirou da borda os lados do canto, mas o recorte criou lados novos. Siga a borda nova.',
              },
              {
                valor: 10,
                fala: 'Você tirou da borda os lados do canto, mas o recorte criou lados novos. Siga a borda nova.',
              },
            ],
            outro: 'Siga a borda nova com o dedo e some cada trecho.',
          },
        ],
        proximos: [
          'Isso, esse é o contorno. Agora tire o canto: arraste o pedaço para fora ou toque nele.',
        ],
      },
      situacao: {
        contexto:
          'Uma sala em L é um retângulo de 7 m por 5 m sem um canto de 3 m por 2 m. Quantos metros de rodapé vão em toda a volta?',
        metodos: [
          {
            t: 'Seguir a borda: o recorte devolve o que tira',
            fala: 'É a mesma matemática da aula: o recorte tira 3 + 2 da borda e cria 3 + 2 novos. São 24 m.',
          },
          {
            t: 'Retângulo menos o canto: 24 − 3 − 2',
            fala: '24 − 5 = 19 esquece os dois lados novos do recorte, que também levam rodapé.',
          },
          {
            t: 'Calcular o piso: 35 − 6 = 29',
            fala: '29 m² é a área do piso. O rodapé corre pela borda, em metros.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que a sala em L leva o mesmo rodapé do retângulo inteiro?',
        razoes: [
          { t: 'Os dois lados do recorte medem o mesmo que os trechos que saíram.', porque: '' },
          {
            t: 'Porque o canto é pequeno.',
            porque: 'O tamanho não decide: com um canto de 4 m por 3 m, o rodapé continua 24 m.',
          },
          {
            t: 'Porque rodapé e piso dão sempre o mesmo número.',
            porque: 'Não dão: aqui são 24 m de rodapé e 29 m² de piso.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora tire o pedaço desta malha. Quantos quadradinhos sobram?',
      hints: [
        'Primeiro a área toda, em linhas de quadradinhos. O pedaço sai inteiro, com as linhas dele.',
      ],
      config: {
        colunas: 7,
        linhas: 6,
        pedaco: { x: 4, y: 0, w: 3, h: 1 },
        contas: ['sobra'],
        registro: [2],
      },
      solution: {
        lacunas: [
          {
            certo: 39,
            erros: [
              { valor: 42, fala: 'Esse era antes de tirar.' },
              { valor: 26, fala: 'Esse é o contorno. A área conta os quadradinhos.' },
              {
                valor: 38,
                fala: '3 + 1 mede os lados do pedaço. O que sai são os quadradinhos dele.',
              },
              { valor: 45, fala: 'Tirar diminui: o pedaço sai, não entra.' },
            ],
            outro: 'Confira: a área toda, 6 linhas de 7, menos o pedaço.',
          },
        ],
        explanation: 'Isso! 42 menos 3: sobram 39 quadradinhos. O contorno continuou 26.',
      },
      prever: {
        pergunta: 'Na malha de 6 por 7, o contorno é 26. A área que sobra também é 26?',
        opcoes: ['É 26', 'É outro número'],
        certo: 1,
      },
      situacao: {
        contexto:
          'O piso de uma loja tem 8 m por 6 m, e um balcão fixo de 3 m por 2 m fica num canto. Quantos m² de piso vinílico cobrem o resto?',
        metodos: [
          {
            t: 'Somar a volta da loja: 8 + 6 + 8 + 6',
            fala: '28 m é o contorno da loja. O piso cobre a superfície: a pergunta é a área.',
          },
          {
            t: 'Área da loja menos a do balcão',
            fala: 'É a mesma matemática da aula: 8 × 6 = 48 m², menos 3 × 2 = 6 m². São 42 m².',
          },
          {
            t: 'Perguntar ao vendedor quantas caixas levar',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos m² o piso cobre.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que tirar a área do balcão, e não o contorno dele?',
        razoes: [
          {
            t: 'O piso cobre superfície: o que fica de fora é a área do balcão.',
            porque: '',
          },
          {
            t: 'Porque o balcão está num canto.',
            porque: 'O lugar não muda a conta: no meio da loja, o balcão também tiraria 6 m².',
          },
          {
            t: 'Porque o contorno do balcão é maior que a área dele.',
            porque:
              'Aqui o contorno é 10 m e a área 6 m², mas isso não decide: o piso pede a área de qualquer jeito.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 18 · Listar, separar e contar pelo complementar (`aula_con_tabela`)
  // Momento 1 (a tabela 3 × 6, já própria): a fala fixa "Isso, 18 pares ao todo. Agora tire o
  // proibido: 18 − 1." e o retorno "17 deixa o proibido de fora" diziam a conta e o número da lacuna
  // que faltava; saem, e entram os retornos de quem tira a linha ou a linha e a coluna do proibido.
  // Momento 2: antes a tabela 4 × 4 (15), a do Construtor 9 e das aulas 7 e 30; agora 5 símbolos e
  // 3 molduras, a gota no losango proibida (15 − 1 = 14): mais linhas, porém mais curtas, dão menos
  // pares que os 17 do momento 1 (linhas vezes colunas, não linhas mais colunas). A tabela de 6
  // molduras só cabe no momento 1 (no 2 o registro fica à direita). A situação sai do restaurante (o mesmo das aulas 7 e 30) para a escala de um condomínio:
  // 3 turnos × 7 portarias, a dos fundos só de manhã (21 − 2 = 19).
  18: [
    {
      solution: {
        lacunas: [
          {
            certo: 18,
            erros: [
              {
                valor: 9,
                fala: 'Somar símbolos e molduras conta as peças, não os pares. Cada linha tem uma casa por moldura.',
              },
              {
                valor: 17,
                fala: 'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
              },
            ],
            outro: 'Conte as casas: uma linha por símbolo, uma casa por moldura.',
          },
          {
            certo: 17,
            erros: [
              { valor: 18, fala: 'Esse número conta o proibido também. Tire só ele.' },
              { valor: 16, fala: 'Só um par é proibido. Tire só ele, não dois.' },
              { valor: 12, fala: 'Só sai a casa do cadeado, não a linha inteira da lua.' },
              { valor: 10, fala: 'Só sai a casa do cadeado, não a linha e a coluna dela.' },
            ],
            outro: 'Confira: a tabela toda menos o par proibido.',
          },
        ],
        proximos: ['Isso, a tabela toda. Agora tire só o par proibido.'],
      },
    },
    {
      prompt: 'Agora 5 símbolos e 3 molduras. Um par é proibido. Faça a tabela.',
      hints: [
        'Cada símbolo vai com cada moldura uma vez. Conte a tabela toda e tire só a casa do cadeado.',
      ],
      config: {
        simbolos: ['estrela', 'lua', 'coracao', 'gota', 'raio'],
        molduras: ['circulo', 'losango', 'hexagono'],
        proibido: [3, 1],
        contas: ['podem'],
        registro: [2],
      },
      solution: {
        lacunas: [
          {
            certo: 14,
            erros: [
              { valor: 15, fala: 'Essa é a tabela toda. Um par é proibido.' },
              { valor: 8, fala: '5 mais 3 conta as peças, não os pares.' },
              { valor: 12, fala: 'Só sai a casa do cadeado, não a linha inteira da gota.' },
              { valor: 10, fala: 'Só sai a casa do cadeado, não a coluna inteira do losango.' },
              { valor: 13, fala: 'Só uma casa tem o cadeado. Tire só ela.' },
              { valor: 17, fala: 'Esse era o da tabela de antes. Conte as casas desta.' },
            ],
            outro: 'Conte os pares de cada linha e some.',
          },
        ],
        explanation:
          'Isso! 5 × 3 = 15 pares, cada um uma vez; tirando o proibido, 14. Mais linhas, porém mais curtas: menos pares que antes.',
      },
      prever: {
        pergunta:
          'Mais símbolos, menos molduras e 1 proibido. Dá mais ou menos que os 17 de antes?',
        opcoes: ['Mais que 17', 'Menos que 17'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um condomínio tem 3 turnos de vigia e 7 portarias, e a dos fundos só abre de manhã. Quantas combinações de turno e portaria valem?',
        metodos: [
          {
            t: 'Tirar a portaria dos fundos: 3 × 6',
            fala: '3 × 6 tira os 3 turnos dos fundos, mas de manhã ela abre: só saem 2 combinações.',
          },
          {
            t: 'Contar todas, 3 × 7, e tirar as 2 que não existem',
            fala: 'É a mesma matemática da aula: 3 × 7 = 21 combinações, menos 2 que não existem. Valem 19.',
          },
          {
            t: 'Montar a escala de cada vigia e ver',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas combinações valem.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que tirar só 2 de 3 × 7?',
        razoes: [
          {
            t: '3 × 7 conta cada turno em cada portaria uma vez; só as 2 fechadas saem.',
            porque: '',
          },
          {
            t: 'Porque a portaria dos fundos tem menos movimento.',
            porque:
              'O movimento não entra na conta: sai cada combinação que não existe, uma por uma.',
          },
          {
            t: 'Porque tirar sempre dá menos que multiplicar.',
            porque:
              'Dá menos, mas não diz quanto: tirar a portaria inteira também dá menos, 18, e está errado.',
          },
        ],
        certa: 0,
      },
    },
  ],
}
