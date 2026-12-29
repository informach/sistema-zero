import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 1 da revisão de 22/12/2026 (aulas 1 a 6). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * As aulas 1 e 2 repetiam o Construtor (0, 3 e 4; 0, 4 e 5; posições 23 e 30): ganham números que
 * nenhuma faixa usa, com tudo recalculado pela mecânica (`k1.ts`). As aulas 3 a 6 já eram mecânicas
 * próprias do Realizador (`y1.ts`, `y2.ts`): ficam os brinquedos, e muda o que entregava a resposta
 * (a opção “9” da previsão da aula 3, a fala da soma na aula 6), o que estava fraco (a razão “as
 * pilhas estão em ordem” da aula 3, quando 5, 7 e 6 não estão) e o caso da aula 6, momento 1, que
 * passa a mostrar por que se multiplica (2 + 3 não dá 2 × 3; com 2 e 2, a soma acertava por acaso).
 * As dicas e os retornos apontam o que conferir; a festa e as falas da situação (depois do acerto)
 * podem dizer a resposta.
 */

const LEIA = 'Leia na ordem das casas: centena, dezena, unidade.'
const ENTRADAS_DA_ESTRELA = 'Some as duas entradas da estrela: a de baixo e a da esquerda.'

// A revisão do Faça você (22/12/2026): o pedido com uma ação por vez, sem os números que a tela já
// mostra (o enunciado embaixo do desenho, as colunas, os fios), e retornos sem a conta pronta. Nas
// mecânicas próprias do Realizador, o pedido novo também vai em `config.comeco` (a fala do começo
// que a mecânica repete).
const VISTAS_2 = 'Agora as colunas cresceram. Quantos cubinhos há ao todo? Descubra pelas vistas.'
const BARRAS_1 = 'Monte o desenho da relação: leve os blocos para baixo do total.'
const BARRAS_2 = 'Agora monte o desenho da nova relação, embaixo do total.'
const FIOS_1 = 'Qual é a diferença entre os fios, em cm? Comece trocando os metros por cm.'
const FIOS_2 = 'Agora outros fios. Qual é a diferença, em cm? Comece pelos metros.'
const SO_UMA_ENTRADA = 'é só uma entrada. Some as duas: a de baixo e a da esquerda.'
const SOME_AS_ENTRADAS = 'Some as duas entradas: a de baixo e a da esquerda.'
/** Sem a conta pronta: o retorno não diz quais números somar. */
const MULTIPLICAR_ENTRADAS =
  'Multiplicar as entradas não conta caminhos: cada caminho chega por uma entrada só. Some.'

export const CASOS_RV1: CasosDoRealizador = {
  // ── Aula 1 · Contar, comparar e transformar quantidades (`aula_con_casas`)
  // Antes: 0, 3 e 4 (430) e 0, 4 e 5 (540), os do Construtor 1. Agora: 0, 5 e 7 → 750 (registro
  // 7 × 100 + 5 × 10 + 0); momento 2 com 0, 6 e 7 → 760: o cartão que mudou (5 → 6) fica na dezena,
  // e o número sobe só 10 (o Visionário mudou a centena, +100). `semAntecipar` no momento 2: o
  // número com a centena certa não diz o cartão da dezena. Situação 1: o cofre com 6, 0 e 3 (630);
  // situação 2: o boleto de R$ 465 digitado como R$ 475 (10 a mais, pela casa).
  1: [
    {
      prompt: 'Forme o maior número com os três cartões. Comece pela centena.',
      hints: [
        'A centena vale dez vezes a dezena: comece por ela, com o maior cartão.',
        'Toque num cartão e depois na casa.',
      ],
      config: { cartas: [5, 0, 7] },
      solution: {
        numero: 750,
        registro: [
          {
            certo: 750,
            erros: [
              {
                valor: 12,
                fala: 'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
              },
              { valor: 705, fala: LEIA },
              { valor: 570, fala: LEIA },
              { valor: 507, fala: LEIA },
              { valor: 75, fala: LEIA },
              { valor: 57, fala: LEIA },
            ],
            outro: 'Leia o número que você montou, casa por casa, da esquerda para a direita.',
          },
        ],
        explanation:
          'Isso! 7 × 100 + 5 × 10 + 0 = 750, o maior número com 0, 5 e 7: o maior cartão rende mais na casa que vale mais.',
      },
      prever: {
        pergunta: 'Com 0, 5 e 7, o maior número passa de 740?',
        opcoes: ['Passa de 740', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'O cofre da loja pede um código de 3 dígitos com 6, 0 e 3, cada um uma vez, e a regra é usar o maior. Qual é o código?',
        metodos: [
          {
            t: 'Ler os dígitos na ordem em que vieram: 603',
            fala: '603 começa bem, mas o 3 rende mais na dezena que o 0: 630 é maior.',
          },
          {
            t: 'Pôr o maior dígito na casa que vale mais',
            fala: 'É a mesma matemática da aula: 6 na centena, 3 na dezena, 0 na unidade. Dá 630.',
          },
          {
            t: 'Somar os dígitos: 6 + 0 + 3',
            fala: 'Somar dá 9, mas a pergunta é o maior código: cada dígito vale pela casa em que está.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que esse caminho dá o maior código?',
        razoes: [
          {
            t: 'Porque código de cofre sempre começa pelo maior dígito.',
            porque:
              'Não há essa regra: 306 também é um código. 630 é o maior por causa do valor das casas.',
          },
          {
            t: 'Cada casa vale dez vezes a da direita: o maior dígito rende mais à esquerda.',
            porque: '',
          },
          {
            t: 'Porque o zero não vale nada em nenhuma casa.',
            porque: 'O zero vale: em 630 ele segura a unidade e deixa o 3 na dezena.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora sem registro: forme o maior número com os novos cartões.',
      hints: [
        'Mudou um cartão só. Veja em que casa ele fica e quanto essa casa vale.',
        'Toque num cartão e depois na casa.',
      ],
      config: { cartas: [6, 7, 0], semAntecipar: true },
      solution: {
        numero: 760,
        explanation:
          '760 é o maior. O 5 da dezena virou 6, e o número subiu só 10: a dezena vale 10.',
      },
      prever: {
        pergunta: 'Agora o 5 vira 6. Quanto o maior número aumenta?',
        opcoes: ['Aumenta 1', 'Aumenta 10', 'Aumenta 100'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um boleto é de R$ 465, mas a Débora digitou R$ 475 no aplicativo do banco. Quanto ela pagaria a mais?',
        metodos: [
          {
            t: 'Fazer 7 − 6 = 1: um real a mais',
            fala: '7 − 6 compara os algarismos, mas o 7 está na dezena: vale 70, e o 6 valia 60.',
          },
          {
            t: 'Ver em que casa o algarismo mudou',
            fala: 'É a mesma matemática da aula: só a dezena mudou, de 6 para 7. São 10 reais a mais.',
          },
          {
            t: 'Pagar e pedir o estorno depois',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quanto ela pagaria a mais.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que são R$ 10 a mais?',
        razoes: [
          {
            t: 'Porque 7 é maior que 6.',
            porque:
              'Ser maior diz que ela paga a mais, não quanto: é a casa que diz que são 10 reais.',
          },
          {
            t: 'Porque erro de digitação custa sempre 1 real.',
            porque: 'Depende da casa: o mesmo erro na centena custaria 100 reais.',
          },
          { t: 'Na dezena, cada unidade vale 10: um a mais ali são 10 reais.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // ── Aula 2 · Blocos repetidos e sequências que crescem (`aula_con_ciclo`)
  // Antes: posição 23 (círculo) e 30 (quadrado) com estrela, círculo, quadrado: os do Construtor 3.
  // Agora: o bloco quadrado, círculo, estrela e a posição 41 = 3 × 13 + 2 → o círculo (registro:
  // sobra 2); momento 2 com o bloco círculo, quadrado, estrela, marcado, e a posição 54 = 3 × 18 + 0
  // → a estrela, o último do bloco (resto zero não é o primeiro). Nenhuma faixa nem outra aula do
  // Realizador usa 41 ou 54 (o R12 usa 24 e 30; o R26, 25 e 30). Situação 1: o rodízio de funções
  // do André (dia 44 → estoque); situação 2: a faxina em rodízio da Débora (36º sábado → sala).
  2: [
    {
      prompt: 'Qual símbolo fica na posição 41? Comece tocando no bloco que se repete.',
      hints: ['Pule de bloco em bloco sem passar do 41. Depois veja quantas posições sobram.'],
      config: { bloco: ['quadrado', 'circulo', 'estrela'], posicao: 41 },
      solution: {
        figura: 'circulo',
        registro: [
          {
            certo: 2,
            erros: [
              { valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 42, depois do 41.' },
              {
                valor: 1,
                fala: 'Com sobra 1, a posição seria a 40. Confira até onde chegam os blocos.',
              },
            ],
            outro:
              'Os blocos inteiros não passam da posição perguntada. Conte o que fica depois deles.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 3, marca: 'outro' },
          { lacuna: 0, marca: 'sobra' },
        ],
        porques: [
          {
            figura: 'quadrado',
            text: 'O quadrado abre o bloco: seria sobra 1. Confira a sobra do registro.',
            marca: 'sobra',
          },
          {
            figura: 'estrela',
            text: 'A estrela fecha o bloco: seria sobra zero. Confira a sobra do registro.',
            marca: 'sobra',
          },
        ],
        explanation: 'Isso! 41 = 3 × 13 + 2. Sobra 2: o 2º do bloco é o círculo.',
      },
      prever: {
        pergunta: 'A posição 41 cai no começo, no meio ou no fim de um bloco?',
        opcoes: ['Começo', 'Meio', 'Fim'],
        certo: 1,
      },
      situacao: {
        contexto:
          'O André reveza na loja: balcão, estoque, entrega, uma função por dia, com o balcão no 1º dia. E no 44º dia?',
        metodos: [
          {
            t: 'Olhar o último algarismo: 4, como o dia 4',
            fala: 'O algarismo final engana: o dia 4 é balcão, mas o dia 24 também termina em 4 e cai na entrega.',
          },
          {
            t: 'Dividir 44 por 3 e olhar a sobra',
            fala: 'É a mesma matemática da aula: 44 = 14 blocos de 3 + 2. Sobra 2: estoque.',
          },
          {
            t: 'Perguntar ao gerente no dia',
            fala: 'Faz sentido na loja, mas não responde: o rodízio tem regra, e a conta diz a função.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que esse caminho serve?',
        razoes: [
          {
            t: 'Porque 44 é par.',
            porque: 'Ser par não decide: o dia 42 também é par e cai na entrega.',
          },
          {
            t: 'O rodízio recomeça a cada 3 dias: blocos inteiros não mudam a função.',
            porque: '',
          },
          {
            t: 'Porque dividir sempre resolve rodízio.',
            porque:
              'Dividir por 7, os dias da semana, daria outra sobra. Só serve dividir pelo tamanho do bloco: 3.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora a posição 54, com o bloco já marcado. Qual símbolo fica nela?',
      hints: [
        'Pule blocos até o 54 e veja se sobra alguma posição. Em que símbolo termina cada bloco?',
      ],
      config: { bloco: ['circulo', 'quadrado', 'estrela'], posicao: 54 },
      solution: {
        figura: 'estrela',
        porques: [
          {
            figura: 'circulo',
            text: 'O círculo abre o bloco: seria sobra 1. Veja se sobra alguma posição depois dos blocos inteiros.',
            marca: 'ultimo',
          },
          {
            figura: 'quadrado',
            text: 'O quadrado fica no meio do bloco. Veja onde termina o último bloco inteiro.',
            marca: 'meio',
          },
        ],
        explanation:
          'Estrela! 54 = 3 × 18 + 0: o 54 fecha o 18º bloco, e este bloco termina na estrela.',
      },
      prever: {
        pergunta: 'Na posição 54, o resto da divisão por 3 vai ser zero?',
        opcoes: ['Sim', 'Não'],
        certo: 0,
      },
      situacao: {
        contexto:
          'A Débora e a colega revezam a faxina: cozinha, banheiro, sala, uma por sábado, a cozinha no 1º. E no 36º sábado?',
        metodos: [
          {
            t: 'Sobra 0: volta ao começo, a cozinha',
            fala: 'Sobra 0 não é o 1º: o 36º sábado fecha o 12º bloco. A cozinha volta no 37º.',
          },
          {
            t: 'Dividir 36 por 3 e olhar a sobra',
            fala: 'É a mesma matemática da aula: 36 = 12 blocos de 3, sem sobra. Fecha o bloco: a sala.',
          },
          {
            t: 'Combinar na hora com a colega',
            fala: 'Faz sentido em casa, mas não responde: o rodízio tem ordem, e a conta diz o cômodo.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que é a sala?',
        razoes: [
          {
            t: 'Porque 36 é um quadrado perfeito.',
            porque: 'Não decide: 25 também é quadrado perfeito e cai na cozinha.',
          },
          { t: 'Sem sobra, o 36º sábado fecha um bloco: é o último dele, a sala.', porque: '' },
          {
            t: 'Porque o ano tem 52 sábados.',
            porque: 'O tamanho do ano não entra: o rodízio conta de 3 em 3, desde o 1º sábado.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 3 · Reconhecer formas em qualquer posição (`aula_rea_vistas`)
  // Antes: colunas de 2, 3 e 4 (9) e de 4, 5 e 6 (15), com a previsão “3 ou 9”, que trazia a resposta
  // como opção, e a razão “as pilhas estão em ordem de altura” (5, 7 e 6 não estão). Agora: 3, 5 e 2
  // → 10; momento 2 com 4, 6 e 3 → 13: cada coluna ganhou 1, o total sobe 3 (um por coluna). A
  // previsão do momento 1 pergunta o que a vista de cima mostra, sem número. Situação 1: os sacos de
  // argamassa em pilhas de 8, 6 e 9 (23); a do momento 2 (a estante de 48 livros) fica.
  3: [
    {
      config: { alturas: [3, 5, 2] },
      solution: {
        registro: [
          {
            certo: 10,
            erros: [
              {
                valor: 3,
                fala: '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.',
              },
              { valor: 5, fala: '5 é só a coluna mais alta. As outras também têm cubinhos.' },
              {
                valor: 15,
                fala: 'Nem toda coluna tem 5: os tracejados não existem. Conte cada coluna como ela é.',
              },
              {
                valor: 30,
                fala: 'Multiplicar as alturas não conta cubinhos: cada cubinho está numa coluna só.',
              },
            ],
            outro: 'Confira o registro: a soma das três alturas.',
          },
        ],
        realce: [
          { valor: 3, marca: 'cima' },
          { valor: 5, marca: 'alta' },
          { valor: 15, marca: 'cheias' },
        ],
        explanation:
          'Isso! 3 + 5 + 2 = 10 cubinhos: cada coluna conta com a sua altura, e nenhum cubinho entra duas vezes.',
      },
      prever: {
        pergunta: 'Olhando de cima, o que você vai ver?',
        opcoes: ['Um quadrado por coluna', 'Um quadrado por cubinho'],
        certo: 0,
      },
      situacao: {
        contexto:
          'No estoque, os sacos de argamassa estão em 3 pilhas, de 8, 6 e 9 sacos. Do alto da escada, aparecem só 3. Quantos há?',
        metodos: [
          {
            t: 'Contar os sacos que aparecem do alto',
            fala: 'Do alto aparece só o saco de cima de cada pilha: embaixo de cada um há uma pilha inteira.',
          },
          {
            t: 'Somar a altura das 3 pilhas',
            fala: 'É a mesma matemática da aula: 8 + 6 + 9 = 23 sacos, cada pilha com a sua altura.',
          },
          {
            t: 'Ver quanto foi comprado no mês',
            fala: 'Faz sentido na loja, mas não responde: o que foi comprado não é o que está nas pilhas hoje.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que esse caminho conta todos os sacos?',
        razoes: [
          {
            t: 'Porque a pilha mais alta tem 9, e as outras são parecidas.',
            porque: 'Pela mais alta seriam 3 × 9 = 27, 4 a mais: as pilhas não têm a mesma altura.',
          },
          {
            t: 'Porque do alto dá para ver todas as pilhas.',
            porque: 'Ver as pilhas não é ver os sacos: do alto, cada pilha mostra só 1.',
          },
          {
            t: 'Cada saco está em uma pilha só: somar as alturas conta todos, sem repetir.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
    {
      prompt: VISTAS_2,
      config: { alturas: [4, 6, 3], comeco: VISTAS_2 },
      solution: {
        registro: [
          {
            certo: 13,
            erros: [
              {
                valor: 3,
                fala: '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.',
              },
              { valor: 6, fala: '6 é só a coluna mais alta. As outras também têm cubinhos.' },
              {
                valor: 18,
                fala: 'Nem toda coluna tem 6: os tracejados não existem. Conte cada coluna como ela é.',
              },
              {
                valor: 10,
                fala: '10 era o total de antes. Cada coluna ganhou cubinhos: olhe de frente.',
              },
              {
                valor: 72,
                fala: 'Multiplicar as alturas não conta cubinhos: cada cubinho está numa coluna só.',
              },
            ],
            outro: 'Olhe de frente e some a altura de cada coluna.',
          },
        ],
        realce: [
          { valor: 3, marca: 'cima' },
          { valor: 6, marca: 'alta' },
          { valor: 18, marca: 'cheias' },
        ],
        explanation:
          '4 + 6 + 3 = 13 cubinhos, contando os que a vista de cima esconde: 3 a mais que antes, um por coluna.',
      },
      prever: {
        pergunta: 'Cada coluna ganhou 1 cubinho. O total aumenta quanto?',
        opcoes: ['Aumenta 1', 'Aumenta 3', 'Aumenta 6'],
        certo: 1,
      },
    },
  ],

  // ── Aula 4 · Desenhar a relação que importa (`aula_rea_barras`)
  // Momento 1 fica: “2 peças iguais e mais 2 somam 12” (10 e 5), com as marmitas (R$ 20). Momento
  // 2, antes: “mais 4 somam 12”, e cada peça valia 4, o mesmo número das unidades da pergunta (a
  // dica, a previsão e os retornos diziam “4” sem querer). Agora: “mais 4 somam 10” → sobram 6, cada
  // peça vale 3 (menos que os 5 de antes); o banco ainda traz o bloco de 2, o de antes, que a tela
  // recusa. A situação do momento 2 (o colega com R$ 150 a menos) fica.
  4: [
    {
      prompt: BARRAS_1,
      config: { comeco: BARRAS_1 },
      solution: {
        registro: [
          {
            certo: 10,
            erros: [{ valor: 14, fala: 'Tiramos 2: o total diminui, não aumenta.' }],
            outro: 'Conte os quadradinhos do total que ficaram sem risco.',
          },
          {
            certo: 5,
            erros: [{ valor: 8, fala: 'Repartir em 2 não é tirar 2: são 2 partes iguais.' }],
            outro: 'Reparta o que sobrou em 2 partes iguais: uma para cada peça.',
          },
        ],
      },
    },
    {
      prompt: BARRAS_2,
      hints: ['O desenho precisa dos números da pergunta: 2 peças e o bloco das unidades a mais.'],
      config: { total: 10, comeco: BARRAS_2 },
      solution: {
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 6, fala: 'Esse é o valor das 2 peças juntas. Reparta em 2.' },
              {
                valor: 5,
                fala: '10 ÷ 2 reparte as unidades junto. Elas já saíram: reparta só o que sobrou.',
              },
              {
                valor: 14,
                fala: 'De trás para frente, as unidades saem do total: o total diminui, não aumenta.',
              },
              {
                valor: 4,
                fala: 'Essas são as unidades a mais da pergunta, não o valor de uma peça.',
              },
            ],
            outro: 'Tire as unidades do total e reparta o resto em 2.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 6, marca: 'total' },
          { lacuna: 0, valor: 5, marca: 'total' },
          { lacuna: 0, valor: 14, marca: 'total' },
          { lacuna: 0, marca: 'total' },
        ],
        explanation: 'Isso! Tirando 4 do total, sobram 6. Cada peça vale 3: 3 + 3 + 4 = 10.',
      },
      prever: {
        pergunta: 'Agora o total é 10, com 4 unidades a mais. Cada peça vai valer:',
        opcoes: ['Mais que antes', 'Menos que antes', 'O mesmo'],
        certo: 1,
      },
    },
  ],

  // ── Aula 5 · O que uma medida realmente conta (`aula_rea_fios`)
  // Momento 1 fica: 2 m e 235 cm (200 e 35). Muda a fala do caminho certo da situação 1 (o fogão de
  // 76 cm na vaga de 1 m), que trazia “100 − 76”: o resultado do caminho certo conta como resposta
  // do jogo, e o vídeo precisa dizer que um metro tem cem centímetros. Momento 2, antes: 4 m e
  // 435 cm, 35 de novo, e a previsão perguntava se a diferença “muda em relação aos 35 cm” (a opção
  // certa, “fica igual”, entregava o 35). Agora: 4 m e 432 cm → 32: com mais metros, a diferença
  // diminui (o atalho “mais metros, mais diferença” cai). A situação do momento 2 (o piso) fica.
  5: [
    {
      prompt: FIOS_1,
      config: { comeco: FIOS_1 },
      solution: {
        registro: [
          {
            certo: 200,
            erros: [
              { valor: 20, fala: '1 m tem 100 cm, não 10. Some os dois blocos.' },
              { valor: 2, fala: '2 é a medida em metros. Em cm, cada metro vira 100.' },
            ],
            outro: 'Some os blocos: 100 cm cada.',
          },
          {
            certo: 35,
            erros: [
              {
                valor: 233,
                fala: '235 está em cm e 2 em metros: misturou unidades. 2 m = 200 cm.',
              },
              {
                valor: 435,
                fala: 'Isso soma os dois fios. A diferença é só a sobra além do fio A.',
              },
              {
                valor: 235,
                fala: '235 é a medida de um fio. A pergunta é a diferença entre eles.',
              },
              {
                valor: 200,
                fala: '200 é a medida de um fio. A pergunta é a diferença entre eles.',
              },
            ],
            outro: 'Conte a sobra: quanto o fio B passa do fio A.',
          },
        ],
      },
      situacao: {
        contexto:
          'A vaga do fogão na cozinha tem 1 m de largura. O fogão novo mede 76 cm. Quantos centímetros de folga sobram?',
        metodos: [
          {
            t: 'Fazer 76 − 1 = 75',
            fala: '76 está em cm e 1 em metro: misturou unidades. Passe o metro para cm antes da conta.',
          },
          {
            t: 'Passar 1 m para cm e tirar 76',
            fala: 'É a mesma matemática da aula: a vaga, passada para cm, menos os 76 cm do fogão. Sobram 24 cm de folga.',
          },
          {
            t: 'Levar o fogão e testar se entra',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos cm de folga sobram.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que dá para confiar nos 24 cm?',
        razoes: [
          {
            t: 'Porque o número maior é sempre a medida maior.',
            porque: 'Não: 1 m é maior que 76 cm, mesmo com o número 1 menor que 76.',
          },
          {
            t: 'Porque a folga é sempre pequena.',
            porque: 'Folga pode ser grande: numa vaga de 2 m, sobrariam 124 cm.',
          },
          { t: 'As duas medidas estão em cm antes da conta.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: FIOS_2,
      config: { centimetros: 432, comeco: FIOS_2 },
      solution: {
        registro: [
          {
            certo: 32,
            erros: [
              {
                valor: 428,
                fala: '432 está em cm e 4 em metros: misturou unidades. Passe os metros para cm.',
              },
              {
                valor: 832,
                fala: 'Isso soma os dois fios. A diferença é só a sobra além do fio A.',
              },
              {
                valor: 432,
                fala: '432 é a medida de um fio. A pergunta é a diferença entre eles.',
              },
              {
                valor: 400,
                fala: '400 é a medida de um fio. A pergunta é a diferença entre eles.',
              },
            ],
            outro: 'Passe 4 m para cm e veja quanto o fio B passa do fio A.',
          },
        ],
        explanation:
          'Isso! 4 m são 400 cm. De 400 até 432 sobram 32 cm: menos que antes, mesmo com mais metros.',
      },
      prever: {
        pergunta: 'Agora são 4 m e 432 cm. Comparada aos 35 cm de antes, a diferença:',
        opcoes: ['Aumenta', 'Fica igual', 'Diminui'],
        certo: 2,
      },
    },
  ],

  // ── Aula 6 · Localizar, girar e mudar de perspectiva (`aula_rea_caminhos`)
  // Antes, momento 1: de (0,0) a (2,2) pelo (1,1): 2 e 2, passam 4, total 6, evitam 2, e a fala da
  // soma recusada dizia “2 + 2 dá 4 só por acaso… 3 × 2 = 6” (com 2 e 2 a soma acerta e esconde a
  // ideia). Agora: de (0,0) a (3,2) pelo (1,1): 2 até ele, 3 depois, passam 2 × 3 = 6 (a soma daria
  // 5), total 10, evitam 4. A situação vira a entrega de bicicleta do André (3 e 3 quadras, o
  // cruzamento (1,1) fechado: 20 trajetos, 12 passam, 8 evitam). O momento 2 (4 → e 2 ↑, 15) é o
  // mesmo da aula 10 hoje; quem troca a aula 10 é o módulo 2. Aqui só a previsão acompanha os 10
  // caminhos novos do momento 1, sem citar um número que é resposta do momento 2 (o 10 da
  // linha de cima; o protótipo citava o 6, que também é).
  6: [
    {
      prompt: 'Caminhos de (0,0) a (3,2), só → ou ↑. Primeiro, toque no ponto (1,1).',
      hints: [
        'Conte em dois trechos: até (1,1) e de (1,1) até a estrela. Cada trecho de antes segue por cada trecho de depois.',
      ],
      config: {
        direita: 3,
        cima: 2,
        passaPor: [1, 1],
        somar:
          'Somar conta cada trecho sozinho. Mas cada trecho até (1,1) segue por cada trecho depois dele: são combinações.',
        registro: [1, 2, 1, 2, 2],
      },
      solution: {
        lacunas: [
          {
            certo: 2,
            erros: [
              {
                valor: 1,
                fala: '1 é só uma entrada. Ao (1,1) se chega por baixo e pela esquerda: some as duas.',
              },
            ],
            outro: 'Some as duas entradas de (1,1): a de baixo e a da esquerda.',
          },
          {
            certo: 3,
            erros: [
              {
                valor: 1,
                fala: '1 é só uma entrada. Recomece em (1,1) com 1 e some as entradas de cada ponto até a estrela.',
              },
              {
                valor: 2,
                fala: '2 são os caminhos até (1,1). Depois dele, conte de novo, com o (1,1) valendo 1.',
              },
              {
                valor: 10,
                fala: 'Esse número conta desde a partida. Aqui é só de (1,1) até a estrela: o (1,1) vale 1.',
              },
            ],
            outro: 'Recomece em (1,1) com 1 e some as entradas de cada ponto até a estrela.',
          },
          {
            certo: 6,
            erros: [
              {
                valor: 5,
                fala: 'Isso soma os trechos. Cada trecho até (1,1) segue por cada trecho depois: multiplique.',
              },
              {
                valor: 3,
                fala: 'Esse é um trecho só. Cada um dos trechos até (1,1) segue por ele: multiplique os dois.',
              },
            ],
            outro: 'Multiplique os trechos: os de antes vezes os de depois.',
          },
          {
            certo: 10,
            erros: [
              {
                valor: 6,
                fala: 'Essa é só a entrada da esquerda. O total conta também os caminhos que chegam por baixo: some as duas.',
              },
              {
                valor: 4,
                fala: 'Essa é só a entrada de baixo. Some as duas: a de baixo e a da esquerda.',
              },
              {
                valor: 24,
                fala: 'Multiplicar as entradas não conta caminhos: cada caminho chega por uma entrada só. Some.',
              },
            ],
            outro: ENTRADAS_DA_ESTRELA,
          },
          {
            certo: 4,
            erros: [
              {
                valor: 0,
                fala: '0 seria se todos passassem por (1,1). Há caminhos pela borda, como →→→↑↑.',
              },
              {
                valor: 16,
                fala: 'Isso junta o total e os que passam: os que passam já estão dentro do total. Tire.',
              },
              { valor: 10, fala: 'Esse é o total. Tire os que passam por (1,1).' },
              { valor: 6, fala: 'Esses são os que passam. Os que evitam são o resto do total.' },
            ],
            outro: 'Do total, tire os que passam por (1,1).',
          },
        ],
        explanation: 'Isso! 2 × 3 = 6 caminhos passam por (1,1), de 10 ao todo: 4 o evitam.',
      },
      prever: {
        pergunta: 'De (0,0) a (3,2), só → ou ↑: todos os caminhos passam por (1,1)?',
        opcoes: ['Todos passam', 'Nem todos'],
        certo: 1,
      },
      situacao: {
        contexto:
          'O André entrega de bicicleta: 3 quadras a leste e 3 ao norte, sem voltar. O cruzamento (1,1) está fechado. Quantos trajetos o evitam?',
        metodos: [
          {
            t: 'Seguir o desvio que o aplicativo mostrar',
            fala: 'Faz sentido na rua, mas não responde: a pergunta é quantos trajetos evitam o cruzamento.',
          },
          {
            t: 'Total menos os que passam pelo cruzamento',
            fala: 'É a mesma matemática da aula: 20 trajetos, 2 × 6 = 12 passam pelo cruzamento. Evitam 8.',
          },
          {
            t: 'Tirar do total os trechos de antes e de depois',
            fala: 'Somar trechos não conta trajetos: cada trecho até o cruzamento segue por cada um depois, 2 × 6 = 12 passam.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que são 8 trajetos?',
        razoes: [
          {
            t: 'Porque o cruzamento fechado fica perto da saída.',
            porque:
              'A posição sozinha não conta trajetos: em outro cruzamento o número muda, e a conta é a mesma.',
          },
          {
            t: 'Cada trajeto passa ou não pelo cruzamento: total menos os que passam, sem contar duas vezes.',
            porque: '',
          },
          {
            t: 'Porque quase metade dos trajetos desvia.',
            porque: 'Metade seria 10: o que decide é a conta, 20 − 12.',
          },
        ],
        certa: 1,
      },
    },
    {
      solution: {
        lacunas: [
          {
            certo: 3,
            erros: [
              { valor: 2, fala: `2 ${SO_UMA_ENTRADA}` },
              { valor: 1, fala: `1 ${SO_UMA_ENTRADA}` },
            ],
            outro: SOME_AS_ENTRADAS,
          },
          {
            certo: 6,
            erros: [
              { valor: 3, fala: `3 ${SO_UMA_ENTRADA}` },
              { valor: 9, fala: MULTIPLICAR_ENTRADAS },
            ],
            outro: SOME_AS_ENTRADAS,
          },
          {
            certo: 10,
            erros: [
              { valor: 4, fala: `4 ${SO_UMA_ENTRADA}` },
              { valor: 6, fala: `6 ${SO_UMA_ENTRADA}` },
              { valor: 24, fala: MULTIPLICAR_ENTRADAS },
            ],
            outro: SOME_AS_ENTRADAS,
          },
          {
            certo: 15,
            erros: [
              {
                valor: 6,
                fala: '6 é o tamanho de um caminho: 4 + 2 passos. Aqui é quantos caminhos.',
              },
              { valor: 5, fala: `5 ${SO_UMA_ENTRADA}` },
              { valor: 10, fala: `10 ${SO_UMA_ENTRADA}` },
              { valor: 50, fala: MULTIPLICAR_ENTRADAS },
            ],
            outro: SOME_AS_ENTRADAS,
          },
        ],
      },
      prever: {
        pergunta: 'Agora a estrela fica um passo mais à direita: 4 → e 2 ↑. Quantos caminhos são?',
        opcoes: ['Até 12', 'Entre 13 e 20', 'Mais de 20'],
        certo: 1,
      },
    },
  ],
}
