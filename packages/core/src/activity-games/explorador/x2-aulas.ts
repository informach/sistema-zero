import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 2 do curso do Explorador (arquivo do agente deste grupo),
 * com as falas, os números e os porquês dos protótipos do canvas de 17/12/2026: `E05-Regua`,
 * `E06-Direita`, `E07-Tabela`, `E08-Grafico` e `E09-Balanca`.
 */
export const X2_AULAS: AulasFaiscaDoGrupo = {
  // E05 · A fita na régua (aula 5, “O que uma medida realmente conta”)
  5: [
    {
      prompt: 'A fita está em cima da régua. Quanto mede a fita?',
      hints: [
        'Conte os espaços de 1 cm entre o começo e o fim da fita.',
        'Olhe onde a fita começa. Ela não começa no zero.',
      ],
      rever: 'No vídeo: vamos contar os espaços entre o começo e o fim.',
      config: {
        mechanic: 'aula_exp_regua',
        momento: 1,
        regua: 10,
        inicio: 5,
        fim: 8,
        cartas: [3, 5, 8],
      },
      solution: {
        mechanic: 'aula_exp_regua',
        resposta: 3,
        whys: [
          { value: 8, text: '8 é onde ela termina. Ela começou no 5.' },
          { value: 5, text: '5 é onde ela começa.' },
        ],
        explanation: 'Do zero, a ponta chega no 3. A fita mede 3 cm.',
      },
    },
    {
      prompt: 'A fita de cima tem 4 m. Toque em cada metro para trocar por 100 centímetros.',
      hints: [
        'Toque em cada metro para trocar por 100 cm.',
        'Depois olhe o pedaço que sobra na fita de baixo.',
      ],
      rever:
        'No vídeo: para comparar medidas, deixe as duas na mesma unidade. Um metro tem cem centímetros.',
      config: {
        mechanic: 'aula_exp_regua',
        momento: 2,
        metros: 4,
        centimetros: 435,
        cartas: [31, 35, 431],
      },
      solution: {
        mechanic: 'aula_exp_regua',
        resposta: 35,
        whys: [
          {
            value: 431,
            text: 'Não dá para tirar 4 de 435: o 4 é metro, o 435 é centímetro.',
          },
          { value: 31, text: 'Olhe o pedaço que sobra: de 400 até 435.' },
        ],
        explanation: 'De 400 até 435: a diferença é 35 cm.',
      },
    },
  ],
  // E06 · A direita de quem anda (aula 6, “Localizar, girar e mudar de perspectiva”)
  6: [
    {
      prompt: 'Leve a Debinha até a estrela. Um passo de cada vez.',
      hints: [
        'Ande para a direita até ficar embaixo da estrela. Depois suba.',
        'Conte os números do caminho.',
      ],
      rever: 'No vídeo: um passo é ir de um quadradinho para o vizinho.',
      config: {
        mechanic: 'aula_exp_direita',
        momento: 1,
        colunas: 6,
        linhas: 4,
        direita: 4,
        cima: 2,
        cartas: [4, 6, 8],
      },
      solution: {
        mechanic: 'aula_exp_direita',
        resposta: 6,
        whys: [
          { value: 4, text: '4 é só para a direita. Conte os para cima também.' },
          { value: 8, text: '8 é demais. Conte os números do caminho.' },
        ],
        explanation: 'Isso! 4 para a direita e 2 para cima: 6 passos.',
      },
    },
    {
      prompt:
        'O Dedé está de frente para nós. Ele vai virar para a direita DELE. Para onde ele vai?',
      hints: [
        'Imagine que você é o Dedé. Olhe para onde ele olha.',
        'Ele vira para um lado: não segue reto.',
      ],
      rever:
        'No vídeo: para achar a direita de alguém, imagine você no lugar dele, olhando para onde ele olha.',
      config: { mechanic: 'aula_exp_direita', momento: 2, pedidos: ['frente', 'costas'] },
      solution: {
        mechanic: 'aula_exp_direita',
        explanation: 'Isso! A direita dele depende de para onde ele olha.',
      },
    },
  ],
  // E07 · A tabela das combinações (aula 7, “Contar com organização”)
  7: [
    {
      prompt: 'Toque numa casa para fazer o par. Ou toque no símbolo para testar cada moldura.',
      hints: [
        'Toque num símbolo: ele testa cada moldura. Depois troque o símbolo.',
        'Cada linha tem 3 pares. Conte linha por linha.',
      ],
      rever: 'No vídeo: eu escolho um sabor e testo cada cobertura. Só depois troco o sabor.',
      config: {
        mechanic: 'aula_exp_tabela',
        momento: 1,
        simbolos: ['estrela', 'lua', 'coracao', 'gota', 'raio'],
        molduras: ['circulo', 'quadrado', 'triangulo'],
        cartas: [8, 15, 18],
      },
      solution: {
        mechanic: 'aula_exp_tabela',
        resposta: 15,
        whys: [
          { value: 8, text: '5 mais 3 conta as peças, não os pares. Cada linha tem 3 pares.' },
          { value: 18, text: '18 é demais. Cada linha tem 3 pares. Conte linha por linha.' },
        ],
        explanation: 'Isso! 5 símbolos, 3 molduras cada: 15 pares.',
      },
    },
    {
      prompt: 'Agora 4 símbolos e 4 molduras. O par do cadeado é proibido.',
      hints: ['Faça linha por linha. Pule só a casa do cadeado.', 'Conte os pares de cada linha.'],
      rever: 'No vídeo: monte a tabela toda e tire só a combinação que não pode.',
      config: {
        mechanic: 'aula_exp_tabela',
        momento: 2,
        simbolos: ['estrela', 'lua', 'coracao', 'gota'],
        molduras: ['circulo', 'quadrado', 'triangulo', 'losango'],
        proibido: [2, 1],
        cartas: [8, 15, 16],
      },
      solution: {
        mechanic: 'aula_exp_tabela',
        resposta: 15,
        whys: [
          { value: 16, text: '16 é a tabela toda. Um par é proibido.' },
          {
            value: 8,
            text: '4 mais 4 conta as peças, não os pares. Conte os pares de cada linha.',
          },
        ],
        explanation: 'Isso! 16 pares na tabela, menos o proibido: 15.',
      },
    },
  ],
  // E08 · A tabela e o gráfico (aula 8, “Ler dados antes de calcular”)
  8: [
    {
      prompt: 'Toque em cada barra para juntar no total.',
      hints: [
        'Toque numa barra de cada vez. Cada barra conta uma fruta diferente.',
        'Some as três barras.',
      ],
      rever: 'No vídeo: primeiro eu leio o nome de cada barra, para saber o que ela conta.',
      config: {
        mechanic: 'aula_exp_grafico',
        momento: 1,
        linhas: [
          { fruta: 'maca', quantas: 5 },
          { fruta: 'banana', quantas: 3 },
          { fruta: 'uva', quantas: 3 },
        ],
        cartas: [8, 11, 13],
      },
      solution: {
        mechanic: 'aula_exp_grafico',
        resposta: 11,
        whys: [
          { value: 8, text: 'Faltou uma barra. Some as três.' },
          { value: 13, text: '13 é demais. Some 5, 3 e 3.' },
        ],
        explanation: 'Isso! 5 mais 3 mais 3: 11 frutas.',
      },
    },
    {
      prompt: 'Chegaram 2 bananas. Qual barra vai mudar? Toque nela.',
      hints: [
        'Leia o nome da fruta que chegou. Só a barra dela muda.',
        'Toque +1 uma vez para cada banana que chegou.',
      ],
      rever: 'No vídeo: quando chega um dado novo, leia o nome e mude só a barra dele.',
      config: {
        mechanic: 'aula_exp_grafico',
        momento: 2,
        linhas: [
          { fruta: 'maca', quantas: 5 },
          { fruta: 'banana', quantas: 3 },
          { fruta: 'uva', quantas: 3 },
        ],
        chegam: { linha: 1, quantas: 2 },
        cartas: [11, 13, 15],
      },
      solution: {
        mechanic: 'aula_exp_grafico',
        resposta: 13,
        whys: [
          { value: 15, text: 'Chegaram 2, não 4.' },
          { value: 11, text: '11 era antes. Chegaram mais 2 bananas.' },
        ],
        explanation: 'Isso! Só a barra da banana mudou. 11 mais 2: 13.',
      },
    },
  ],
  // E09 · A balança (aula 9, “Igualdades que se mantêm”)
  9: [
    {
      prompt:
        'A balança está igual. Descubra quanto vale um grande. Tire peças sem deixar a balança torta.',
      hints: [
        'Tire um grande. Depois tire pequenas do outro lado até a balança ficar reta.',
        'Conte as pequenas que equilibram o grande.',
      ],
      rever:
        'No vídeo: se eu tiro um melão de um lado, preciso tirar a parte dele do outro lado, para a balança continuar reta.',
      config: {
        mechanic: 'aula_exp_balanca',
        momento: 1,
        incognita: 'grande',
        quantas: 2,
        soltas: 0,
        direita: 6,
        cartas: [2, 3, 6],
      },
      solution: {
        mechanic: 'aula_exp_balanca',
        resposta: 3,
        whys: [
          { value: 6, text: '6 era para os dois grandes. Agora só tem um.' },
          { value: 2, text: 'Conte as pequenas que equilibram o grande.' },
        ],
        explanation: 'Isso! Um grande equilibra três pequenas: vale 3.',
      },
    },
    {
      prompt:
        'Duas caixas iguais e 4 pequenas pesam o mesmo que 12 pequenas. Tire o mesmo dos dois lados.',
      hints: [
        'Tire uma pequena de um lado e uma do outro, até sobrar só as caixas.',
        'Reparta as pequenas que sobraram entre as duas caixas.',
      ],
      rever: 'No vídeo: se eu tiro uma peça igual de cada lado, a balança continua reta.',
      config: {
        mechanic: 'aula_exp_balanca',
        momento: 2,
        incognita: 'caixa',
        quantas: 2,
        soltas: 4,
        direita: 12,
        cartas: [4, 6, 8],
      },
      solution: {
        mechanic: 'aula_exp_balanca',
        resposta: 4,
        whys: [
          { value: 8, text: '8 é para as duas caixas juntas.' },
          { value: 6, text: 'Duas caixas de 6 dariam 12, não 8.' },
        ],
        explanation: 'Isso! 2 caixas valem 8: cada caixa vale 4.',
      },
    },
  ],
}
