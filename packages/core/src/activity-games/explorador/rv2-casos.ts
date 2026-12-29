import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 2 da revisão de 22/12/2026 (aulas 7 a 12). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * A tabela (aula 7) repetia o Construtor 9 (2 × 5 e 4 × 4); o momento 2 da aula 10 era o da aula 6;
 * a área (aula 11) repetia os números do Construtor 8 (5 por 7 e 7 por 6, os mesmos 3 por 2); o
 * momento 2 do ciclo (aula 12) era a posição 30 do Construtor 3. Todos ganham números que nenhuma
 * faixa nem outra aula do Realizador usa, com tudo recalculado pela mecânica (`k1.ts`, `k2.ts`,
 * `y2.ts`). As aulas 8 e 9 já eram mecânicas próprias (`y3.ts`): ficam os brinquedos, e a fala da
 * fila pronta (que listava as medidas em ordem) e a da balança pronta (que dizia os quilos que
 * sobravam) deixam de dizer a lacuna vazia (`semAntecipar`); o momento 2 da balança troca de números,
 * porque o peso de cada caixa era o mesmo número dos quilos junto delas. Na aula 12, o retorno do “3” e os
 * porquês das figuras erradas diziam que o 24 fecha o bloco: agora apontam o que conferir. As dicas
 * e os retornos apontam o que conferir; a festa e as falas da situação (depois do acerto) podem
 * dizer a resposta.
 */

const OUTRO_CAMINHOS = 'Some as duas entradas: a de baixo e a da esquerda.'

// A revisão do Faça você (22/12/2026): o pedido com uma ação por vez, sem os números que a tela já
// mostra (as peças da tabela, os lados do retângulo, a sequência), e retornos sem a conta pronta. Na
// balança (mecânica própria do Realizador), o pedido novo também vai em `config.comeco`.
const BALANCA_2 = 'Agora 2 caixas e 6 kg contra 12 kg. Tire o mesmo dos dois lados.'
/** O topo da barra A (9) fica entre as linhas do 8 e do 10: o retorno não diz onde ele para. */
const ENTRE_LINHAS =
  'O topo da barra A não para numa linha da escala: fica entre duas. Leia o valor de cada uma.'
const DA_MEDIANA = {
  outro: 'Olhe a barra do centro da fila e leia o valor dela na escala.',
} as const

export const CASOS_RV2: CasosDoRealizador = {
  // ── Aula 7 · Contar com organização (`aula_con_tabela`)
  // Antes: 2 símbolos × 5 molduras (10 e 9) e 4 × 4 (15), os do Construtor 9. Agora: 2 símbolos ×
  // 6 molduras com o raio no triângulo proibido (12 ao todo, 11 podem) e 4 símbolos × 2 molduras com
  // o coração no hexágono proibido (8, 7 podem): mais símbolos e menos pares que antes, porque o
  // total é linhas × colunas. As tabelas com 6 molduras só cabem no momento 1 (com até 3 símbolos,
  // registro embaixo); no momento 2 o registro fica à direita, e as tabelas de até 5 colunas já são
  // de outras faixas ou aulas (5 × 4 é a da aula 30; 4 × 6, a da 18). Situação 1: as tintas da loja
  // (4 bases × 9 cores, menos a fosca metálica: 35); a do momento 2 (o técnico, 4 × 4 − 1 = 15) fica.
  7: [
    {
      prompt: 'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
      hints: [
        'Toque num símbolo: ele testa cada moldura. Depois conte a tabela toda e tire só o proibido.',
      ],
      config: {
        simbolos: ['lua', 'raio'],
        molduras: ['circulo', 'quadrado', 'triangulo', 'losango', 'hexagono', 'pentagono'],
        proibido: [1, 2],
        contas: ['todos', 'podem'],
        registro: [2, 2],
      },
      solution: {
        lacunas: [
          {
            certo: 12,
            erros: [
              {
                valor: 8,
                fala: '2 mais 6 conta as peças, não os pares. Cada linha tem uma casa por moldura.',
              },
              {
                valor: 11,
                fala: 'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
              },
            ],
            outro: 'Conte as casas: uma linha por símbolo, uma casa por moldura.',
          },
          {
            certo: 11,
            erros: [
              { valor: 12, fala: 'Esse número conta o proibido também. Tire ele.' },
              { valor: 10, fala: 'Só um par é proibido. Tire só ele.' },
              { valor: 6, fala: 'Só sai a casa do cadeado, não a linha inteira do raio.' },
              { valor: 5, fala: 'Só sai a casa do cadeado, não a linha e a coluna dela.' },
            ],
            outro: 'Confira: a tabela toda menos o par proibido.',
          },
        ],
        proximos: ['Isso, a tabela toda. Agora tire só o par proibido.'],
        explanation: 'Isso! 2 × 6 = 12 pares, cada um uma vez; tirando o proibido, 11.',
      },
      prever: {
        pergunta: '2 símbolos, 6 molduras e 1 par proibido. Passa de 10 pares?',
        opcoes: ['Passa de 10', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma loja tem 4 bases de tinta e 9 cores, mas a base fosca não aceita a cor metálica. Quantas tintas diferentes dá para pedir?',
        metodos: [
          {
            t: 'Multiplicar 4 × 9 e pronto',
            fala: '4 × 9 = 36 conta também a fosca metálica, que a loja não faz. Falta tirar o proibido.',
          },
          {
            t: 'Pedir as cores que mais saem',
            fala: 'Faz sentido para o estoque, mas não responde: a pergunta é quantas tintas existem.',
          },
          {
            t: 'Contar todos os pares e tirar o proibido',
            fala: 'É a mesma matemática da aula: 4 × 9 = 36 pares, menos 1 proibido. São 35 tintas.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'Por que esse caminho serve?',
        razoes: [
          {
            t: 'Porque loja de tinta sempre tem 35 opções.',
            porque: 'Não há essa regra: com 10 cores seriam 4 × 10 − 1 = 39 tintas.',
          },
          { t: 'Cada base vai com cada cor uma vez; só o par proibido sai da conta.', porque: '' },
          {
            t: 'Porque basta somar 4 + 9 e tirar 1.',
            porque:
              '4 + 9 − 1 = 12, mas uma base só já faz 9 tintas: somar conta peças, não pares.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 4 símbolos e 2 molduras. Um par é proibido. Faça a tabela.',
      hints: [
        'Uma linha por símbolo, uma casa por moldura: conte a tabela toda e tire só o par do cadeado.',
      ],
      config: {
        simbolos: ['estrela', 'coracao', 'gota', 'raio'],
        molduras: ['triangulo', 'hexagono'],
        proibido: [1, 1],
        contas: ['podem'],
        registro: [1],
      },
      solution: {
        lacunas: [
          {
            certo: 7,
            erros: [
              { valor: 8, fala: 'Essa é a tabela toda. Um par é proibido.' },
              {
                valor: 6,
                fala: 'Só sai a casa do cadeado: nem a linha inteira do coração, nem 4 mais 2 peças.',
              },
              { valor: 4, fala: 'Só sai a casa do cadeado, não a coluna inteira do hexágono.' },
              { valor: 3, fala: 'Só sai a casa do cadeado, não a linha e a coluna dela.' },
            ],
            outro: 'Conte os pares de cada linha e some.',
          },
        ],
        explanation:
          'Isso! 4 × 2 = 8 pares, menos o proibido: 7. Menos que antes: há mais símbolos, mas só 2 molduras.',
      },
      prever: {
        pergunta: 'Antes eram 2 linhas de 6. Agora são 4 linhas de 2, com 1 proibido. E os pares?',
        opcoes: ['Mais que antes', 'O mesmo tanto', 'Menos que antes'],
        certo: 2,
      },
    },
  ],

  // ── Aula 8 · Ler dados antes de calcular (`aula_rea_mediana`)
  // Fica o caso (9, 2 e 4 com a leitura da A; 6, 11 e 4 sem rótulos). Muda a fala da fila pronta do
  // momento 1, que dizia “Em ordem: 2, 4 e 9” com a mediana por preencher (`semAntecipar`: aponta a
  // barra do centro). As dicas, os retornos, as previsões e as situações (os orçamentos do conserto;
  // o ônibus com o dia do acidente) foram conferidos e ficam.
  8: [
    {
      config: { semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 9,
            erros: [
              { valor: 8, fala: ENTRE_LINHAS },
              { valor: 10, fala: ENTRE_LINHAS },
              {
                valor: 4,
                fala: '4 é contar linhas. Cada linha vale 2: leia os números da escala.',
              },
              {
                valor: 5,
                fala: '5 é contar linhas. Cada linha vale 2: leia os números da escala.',
              },
            ],
            outro: 'Leia na escala, à esquerda: onde fica o topo da barra A?',
          },
          {
            certo: 4,
            erros: [
              { valor: 5, fala: '5 é a média: 15 ÷ 3. A mediana é a medida do centro da fila.' },
              { valor: 15, fala: '15 é a soma das medidas. A mediana é uma delas: a do centro.' },
              { valor: 2, fala: '2 é a menor, a 1ª da fila. A mediana fica no centro.' },
              { valor: 9, fala: '9 é a maior, a última da fila. A mediana fica no centro.' },
            ],
            ...DA_MEDIANA,
          },
        ],
      },
    },
    {
      solution: {
        registro: [
          {
            certo: 6,
            erros: [
              { valor: 7, fala: '7 é a média: 21 ÷ 3. A mediana é a medida do centro da fila.' },
              { valor: 21, fala: '21 é a soma das medidas. A mediana é uma delas: a do centro.' },
              { valor: 4, fala: '4 é a menor, a 1ª da fila. A mediana fica no centro.' },
              { valor: 11, fala: '11 é a maior, a última da fila. A mediana fica no centro.' },
              // Antes: “3 é contar linhas. Cada linha vale 2”, que fazia a conta (3 × 2) da mediana.
              {
                valor: 3,
                fala: 'Esse é o número de linhas, não a medida. Leia o valor da escala no topo da barra.',
              },
            ],
            ...DA_MEDIANA,
          },
        ],
      },
    },
  ],

  // ── Aula 9 · Igualdades que se mantêm (`aula_rea_balanca`)
  // Momento 1 fica (2 caixas e 2 kg contra 12 kg: 10 e 5), mas a fala da balança pronta dizia “Só as
  // caixas contra 10 kg” com o “12 − 2” por preencher (`semAntecipar`: aponta os pesos da direita).
  // Momento 2, antes: 2 caixas e 4 kg contra 12, e cada caixa pesava 4, o mesmo número dos quilos
  // junto às caixas (a dica, a previsão e a fala do começo diziam “4” sem querer). Agora: 2 caixas e
  // 6 kg contra 12 → as caixas pesam 6, cada uma 3 (menos que os 5 de antes: mais peso junto, menos
  // caixa). Situação 2: os sacos de feijão passam a 3 sacos e 2 kg contra 17 kg (5 kg cada), para o
  // resultado não ser o do jogo. A situação 1 (as diárias do estacionamento) foi conferida e fica.
  9: [
    {
      config: { semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 10,
            erros: [{ valor: 14, fala: 'Tiramos 2 kg: o total diminui, não aumenta.' }],
            outro: 'Conte os pesos que ficaram no prato da direita.',
          },
          {
            certo: 5,
            erros: [{ valor: 10, fala: '10 kg é o peso das duas caixas juntas.' }],
            // Antes: “Reparta os 10 kg em 2 montes iguais”, a conta pronta.
            outro: 'Reparta o que ficou à direita entre as 2 caixas, em montes iguais.',
          },
        ],
      },
    },
    {
      prompt: BALANCA_2,
      hints: [
        'Tire do prato da direita tantos pesos quantos estão junto às caixas. Depois reparta o que ficou entre as caixas.',
      ],
      config: { junto: 6, direita: 12, comeco: BALANCA_2 },
      solution: {
        valor: 3,
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 6, fala: '6 kg é o peso das duas caixas juntas. Reparta entre elas.' },
              {
                valor: 5,
                fala: 'Esse era o peso com 2 kg junto às caixas. Agora são 6: tire os 6 dos dois lados.',
              },
              {
                valor: 4,
                fala: 'Faltou tirar peso: saem dos dois lados todos os quilos que estão junto às caixas.',
              },
            ],
            outro: 'Confira: tire o mesmo dos dois lados e reparta.',
          },
        ],
        explanation:
          'Isso! Tirando 6 kg dos dois lados, 2 caixas pesam 6. Cada caixa pesa 3 kg, menos que os 5 de antes.',
      },
      prever: {
        pergunta:
          'Agora são 6 kg junto às caixas, e não 2, contra os mesmos 12 kg. Cada caixa vai pesar…',
        opcoes: ['Mais que 5 kg', 'Menos que 5 kg', 'Os mesmos 5 kg'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Na feira, 3 sacos iguais de feijão e um peso de 2 kg equilibram 17 kg na balança. Quanto pesa cada saco?',
        metodos: [
          {
            t: 'Levantar um saco e estimar',
            fala: 'Faz sentido na feira, mas não responde: estimar na mão não dá o peso exato.',
          },
          {
            t: 'Repartir 17 por 3, sem tirar os 2 kg',
            fala: '17 ÷ 3 nem dá exato: o peso de 2 kg está junto. Tire os 2 kg dos dois lados primeiro.',
          },
          {
            t: 'Tirar 2 kg dos dois pratos e repartir em 3',
            fala: 'É a mesma matemática da aula: 17 − 2 = 15; 15 ÷ 3 = 5 kg cada saco.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'O que garante que cada saco pesa 5 kg?',
        razoes: [
          { t: 'Tirar 2 kg dos dois pratos mantém o equilíbrio: 3 sacos valem 15 kg.', porque: '' },
          {
            t: 'Cada saco pesa o mesmo que o peso de 2 kg.',
            porque: 'Se cada saco tivesse 2 kg, 3 sacos + 2 kg dariam 8 kg, não 17.',
          },
          {
            t: 'Os sacos ocupam mais espaço, então pesam mais.',
            porque:
              'Mais volume não quer dizer mais massa: quem decide é a balança em equilíbrio e a conta.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 10 · Caminhos possíveis, curtos e permitidos (`aula_rea_caminhos`)
  // Momento 1 fica (o caminho e o mapa de 3 → e 2 ↑: 4, 6 e 10); a situação das pizzas troca o
  // caminho certo, “Escolher 2 lugares entre 5”, por “Escolher 2 entre 5, sem ordem” (coberturas não
  // são lugares). Momento 2, antes: 4 → e 2 ↑ (3, 6, 10 e 15), o mesmo da aula 6. Agora: 5 → e 2 ↑,
  // a linha 1 por toque e a linha 2 pelo teclado: 3, 6, 10, 15 e 21 (2 passos para cima entre 7).
  // Dois passos a mais não dão dois caminhos a mais: 21 é mais que o dobro de 10. Situação 2: a
  // dupla do plantão de sábado numa equipe de 7 (21 duplas).
  10: [
    {
      situacao: {
        contexto:
          'Numa pizzaria, você escolhe 2 coberturas diferentes entre 5. Quantas pizzas de 2 coberturas dá para montar?',
        metodos: [
          {
            t: 'Escolher 2 entre 5, sem ordem: C(5,2)',
            fala: 'É a mesma matemática da aula: como os 2 passos para cima entre 5. C(5,2) = 10 pizzas.',
          },
          {
            t: 'Multiplicar 5 × 4',
            fala: '5 × 4 = 20 conta cada pizza duas vezes: tomate com milho é a mesma que milho com tomate.',
          },
          {
            t: 'Pedir a sugestão do garçom',
            fala: 'Faz sentido na pizzaria, mas não responde: a sugestão não diz quantas pizzas existem.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante as 10 pizzas?',
        razoes: [
          {
            t: 'Cada cobertura combina com 4, e 5 × 4 dá o total.',
            porque: '5 × 4 conta cada pizza 2 vezes, uma em cada ordem: 20 ÷ 2 = 10.',
          },
          {
            t: 'A ordem não importa: é escolher 2 entre 5, como os passos para cima.',
            porque: '',
          },
          {
            t: 'São 5 coberturas, então dá 5 pizzas.',
            porque:
              'Isso confunde o tamanho com a contagem: cada pizza usa 2 coberturas, e as duplas são 10.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt:
        'Agora 5 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar.',
      hints: [
        'Cada ponto recebe os caminhos que chegam por baixo e pela esquerda: some as duas entradas.',
      ],
      config: {
        direita: 5,
        cima: 2,
        toque: [
          [1, 1],
          [2, 1],
          [3, 1],
          [4, 1],
          [5, 1],
        ],
        pontos: [
          [1, 2],
          [2, 2],
          [3, 2],
          [4, 2],
          [5, 2],
        ],
        registro: [1, 1, 2, 2, 2],
      },
      solution: {
        lacunas: [
          {
            certo: 3,
            erros: [
              { valor: 2, fala: '2 é só uma entrada. Some as duas: a de baixo e a da esquerda.' },
            ],
            outro: OUTRO_CAMINHOS,
          },
          {
            certo: 6,
            erros: [
              {
                valor: 9,
                fala: 'Multiplicar as entradas não conta caminhos: cada caminho chega por uma delas. Some.',
              },
            ],
            outro: OUTRO_CAMINHOS,
          },
          {
            certo: 10,
            erros: [
              {
                valor: 24,
                fala: 'Multiplicar as entradas não conta caminhos: cada caminho chega por uma delas. Some.',
              },
            ],
            outro: OUTRO_CAMINHOS,
          },
          { certo: 15, outro: OUTRO_CAMINHOS },
          {
            certo: 21,
            erros: [
              {
                valor: 7,
                fala: '7 é o tamanho de um caminho: 5 + 2 passos. Aqui é quantos caminhos.',
              },
              {
                valor: 11,
                fala: 'Um passo a mais não dá só um caminho a mais. Some as duas entradas da estrela.',
              },
            ],
            outro: OUTRO_CAMINHOS,
          },
        ],
        explanation:
          'Isso! 21 caminhos chegam à estrela: escolher os 2 passos para cima entre 7. Mais que o dobro dos 10 de antes.',
      },
      prever: {
        pergunta:
          'A estrela fica agora dois passos mais à direita. Os caminhos de antes passam a ser…',
        opcoes: ['Só dois a mais, um por passo', 'Mais que o dobro'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa equipe de 7 pessoas, 2 vão cobrir o plantão de sábado. Quantas duplas diferentes dá para formar?',
        metodos: [
          {
            t: 'Sortear a dupla no grupo da equipe',
            fala: 'Faz sentido na equipe, mas não responde: a pergunta é quantas duplas existem.',
          },
          {
            t: 'Escolher 2 entre 7, sem ordem',
            fala: 'É a mesma matemática da aula: 2 entre 7, como 2 passos para cima entre 7. São 21 duplas.',
          },
          {
            t: 'Multiplicar 7 × 6',
            fala: '7 × 6 = 42 conta cada dupla duas vezes, uma em cada ordem.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que confiar em 21 duplas?',
        razoes: [
          {
            t: 'Uma pessoa a mais dá uma dupla a mais: de 6 para 7, 15 vira 16.',
            porque: 'A pessoa nova faz dupla com cada uma das 6 de antes: 15 + 6 = 21, não 16.',
          },
          {
            t: 'Cada pessoa faz dupla com 6, e 7 × 6 é o total.',
            porque: '7 × 6 = 42 conta cada dupla 2 vezes, uma em cada ordem: 42 ÷ 2 = 21.',
          },
          {
            t: 'Listando: a 1ª faz dupla com 6, a 2ª com mais 5… 6 + 5 + 4 + 3 + 2 + 1.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
  ],

  // ── Aula 11 · Compor sem perder a geometria (`aula_con_area`)
  // Antes: 5 por 7 sem um 3 por 2 (35 e 29) e 7 por 6 sem um 3 por 2 (36), os números do Construtor
  // 8 (o momento 2 também era o da aula 17). Agora: 6 linhas de 9 sem um pedaço de 2 linhas de 4 no
  // canto de cima (54 e 46) e 5 linhas de 8 sem um pedaço de 3 linhas de 3 no canto de baixo (40,
  // sobram 31; na revisão do Faça você de 22/12/2026, a malha de 7 linhas de 10 não cabia no quadro:
  // a borda cobria a fila de baixo e a caixa “fora” cobria a coluna da direita). Os retornos não dizem mais a conta da sobra (“35 menos os 6 quadradinhos”). As
  // situações (o piso da sala com o armário; as duas lonas do banner) ficam.
  11: [
    {
      prompt: 'Quantos quadradinhos tem o retângulo todo? Complete o registro.',
      hints: ['Conte uma linha inteira. Quantas linhas iguais a ela há?'],
      config: { colunas: 9, linhas: 6, pedaco: { x: 5, y: 0, w: 4, h: 2 } },
      solution: {
        lacunas: [
          {
            certo: 54,
            erros: [
              {
                valor: 15,
                fala: 'Somar os lados não conta os quadradinhos. Conte uma linha e quantas linhas iguais há.',
              },
              { valor: 30, fala: '30 é o contorno. A área conta os quadradinhos de dentro.' },
            ],
            outro: 'Conte os quadradinhos de uma linha e quantas linhas iguais a ela há.',
          },
          {
            certo: 46,
            erros: [
              { valor: 54, fala: '54 era antes de tirar.' },
              { valor: 30, fala: '30 é o contorno. A área conta os quadradinhos.' },
              {
                valor: 48,
                fala: 'Tirar 4 + 2 soma os lados do pedaço. Ele tem 2 linhas de 4 quadradinhos.',
              },
            ],
            outro: 'Confira: a área toda menos os quadradinhos do pedaço.',
          },
        ],
        proximos: ['Isso, a área toda! Agora tire o pedaço: arraste para fora ou toque nele.'],
        diminui: 'Tirar diminui. O pedaço saiu do retângulo.',
        explanation:
          'Isso! A área toda é 6 × 9 = 54. O pedaço tem 2 × 4 = 8: sobram 46 quadradinhos.',
      },
      prever: {
        pergunta: 'O pedaço de 2 linhas de 4 cobre quantos quadradinhos?',
        opcoes: ['6', '8', '12'],
        certo: 1,
      },
    },
    {
      prompt: 'Agora tire o pedaço deste retângulo. Quantos quadradinhos sobram?',
      hints: ['Primeiro a área toda, de cabeça; depois tire o pedaço e a área dele.'],
      config: { colunas: 8, linhas: 5, pedaco: { x: 0, y: 2, w: 3, h: 3 } },
      solution: {
        lacunas: [
          {
            certo: 31,
            erros: [
              { valor: 40, fala: '40 era antes de tirar.' },
              { valor: 26, fala: '26 é o contorno. A área conta os quadradinhos.' },
              {
                valor: 34,
                fala: 'Tirar 3 + 3 soma os lados do pedaço. Ele tem 3 linhas de 3 quadradinhos.',
              },
            ],
            outro: 'Confira: a área toda, 5 linhas de 8, menos o pedaço.',
          },
        ],
        diminui: 'Tirar diminui.',
        explanation: 'Isso! 5 × 8 = 40, menos o pedaço de 3 × 3 = 9: sobram 31 quadradinhos.',
      },
      prever: {
        pergunta: '5 linhas de 8, sem um pedaço de 3 linhas de 3. Sobram mais de 30?',
        opcoes: ['Mais de 30', 'Até 30'],
        certo: 0,
      },
    },
  ],

  // ── Aula 12 · Padrões em números, tabelas e desenhos (`aula_con_ciclo`)
  // Momento 1 fica (a posição 24, que fecha o 8º bloco: sobra 0, o quadrado), mas o retorno do “3” e
  // os porquês da estrela e do círculo diziam que o 24 fecha o bloco (a resposta da figura): agora
  // apontam a sobra do registro. Momento 2, antes: a posição 30, a do Construtor 3 (e das aulas 2 e
  // 26). Agora: a posição 46 = 3 × 15 + 1 → a estrela (sobra 1: o 1º do bloco). Do 24 ao 46 são 22
  // posições, que não é múltiplo de 3: o símbolo muda. Situação 2: a coleta seletiva em rodízio de
  // 3 semanas (semana 50 = 3 × 16 + 2: plástico).
  12: [
    {
      prompt: 'Qual símbolo fica na posição 24? Comece tocando no bloco que se repete.',
      solution: {
        registro: [
          {
            certo: 0,
            erros: [
              {
                valor: 3,
                fala: 'Com mais 3 seria outro bloco, até o 27, depois do 24. Conte só o que fica depois dos blocos inteiros.',
              },
            ],
            outro: 'Compare onde termina o último bloco inteiro com o 24: sobra alguma posição?',
          },
        ],
        porques: [
          {
            figura: 'estrela',
            text: 'A estrela abre o bloco: seria sobra 1. Confira a sobra do registro.',
            marca: 'ultimo',
          },
          {
            figura: 'circulo',
            text: 'O círculo fica no meio do bloco: seria sobra 2. Confira a sobra do registro.',
            marca: 'meio',
          },
        ],
      },
    },
    {
      prompt: 'Agora a posição 46, com o bloco já marcado. Qual símbolo fica nela?',
      hints: [
        'Pule blocos sem passar do 46 e conte quantas posições sobram depois do último bloco inteiro.',
      ],
      config: { posicao: 46 },
      solution: {
        figura: 'estrela',
        porques: [
          {
            figura: 'circulo',
            text: 'O círculo fica no meio do bloco: seria sobra 2. Conte as posições depois do último bloco inteiro.',
            marca: 'sobra',
          },
          {
            figura: 'quadrado',
            text: 'O quadrado fecha o bloco: seria sobra zero. Confira se sobra alguma posição depois dos blocos.',
            marca: 'ultimo',
          },
        ],
        explanation:
          'Estrela! 46 = 3 × 15 + 1: sobra 1 depois do 15º bloco, e o 1º do bloco é a estrela. Do 24 ao 46 são 22 posições, que não é múltiplo de 3.',
      },
      prever: {
        pergunta: 'Do 24 ao 46 são mais 22 posições. O símbolo continua o quadrado?',
        opcoes: ['Continua quadrado', 'Muda'],
        certo: 1,
      },
      situacao: {
        contexto:
          'A coleta seletiva da rua alterna papel, plástico e vidro, um por semana. A semana 1 é de papel. Que coleta cai na semana 50?',
        metodos: [
          {
            t: '50 termina em zero: fecha a volta, vidro',
            fala: 'Terminar em zero não fecha uma volta de 3: o 48 fecha a 16ª volta, e sobram 2 semanas.',
          },
          {
            t: 'Perguntar ao vizinho que separa o lixo',
            fala: 'Faz sentido na rua, mas não responde: a coleta tem regra, e a conta diz qual é.',
          },
          {
            t: 'Ver a sobra de 50 na divisão por 3',
            fala: 'É a mesma matemática da aula: 50 = 3 × 16 + 2. Sobram 2: a 2ª da volta, plástico.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'Por que dá para confiar no plástico?',
        razoes: [
          {
            t: 'Porque 50 é par, e o plástico é a 2ª coleta.',
            porque: 'Ser par não decide: a semana 52 também é par e cai no papel.',
          },
          {
            t: 'Depois de 16 voltas inteiras sobram 2 semanas, e a 2ª da volta é o plástico.',
            porque: '',
          },
          {
            t: 'Porque 50 ÷ 3 dá 16 e pouco, e 16 é par.',
            porque:
              '16 é quantas voltas cabem, não o lugar dentro da volta. Quem decide é a sobra.',
          },
        ],
        certa: 1,
      },
    },
  ],
}
