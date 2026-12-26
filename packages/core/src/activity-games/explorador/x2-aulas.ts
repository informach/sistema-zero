import { rodadaDoAno, textos } from './ano-rodadas'
import { type AulasExploradorDoGrupo, DESAFIO } from './aulas-tipos'

/**
 * Os momentos de cada aula do grupo 2 do curso do Explorador (arquivo do agente deste grupo),
 * com as falas, os números e os porquês dos protótipos do canvas de 17/12/2026: `E05-Regua`,
 * `E06-Direita`, `E07-Tabela`, `E08-Grafico` e `E09-Balanca`.
 */
export const X2_AULAS: AulasExploradorDoGrupo = {
  // E05 · A fita na régua (aula 5, “O que uma medida realmente conta”)
  5: [
    {
      prompt: 'Quanto mede a fita? Escolha um cartão.',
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
      prompt: 'Toque em cada metro da fita de cima para trocar por centímetros.',
      hints: [
        'Cada metro vira 100 cm. Toque em todos.',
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
          { value: 31, text: 'Olhe só o pedaço da fita de baixo que passa do 400.' },
        ],
        explanation: 'De 400 até 435: a diferença é 35 cm.',
      },
    },
  ],
  // E06 · A direita de quem anda (aula 6, “Localizar, girar e mudar de perspectiva”)
  6: [
    {
      prompt: 'Leve a Debinha até a estrela pelas setas.',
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
      prompt: 'Para onde fica a direita DELE? Toque na seta.',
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
    // A planta de um ambiente conhecido (EF02MA13), feita na tela.
    {
      prompt: 'Monte a planta de um quarto, do seu jeito. Siga as duas pistas.',
      hints: [
        'Toque numa peça e depois num quadradinho. A parede é a beirada.',
        'Ponha a cama primeiro. A mesa fica no quadradinho à direita dela.',
      ],
      rever: 'No vídeo: a planta mostra a porta, a janela e os móveis.',
      ...rodadaDoAno(
        {
          tipo: 'planta',
          modo: 'montar',
          colunas: 6,
          linhas: 4,
          pecas: [
            { nome: 'porta', desenho: 'porta', na: 'parede' },
            { nome: 'janela', desenho: 'janela', na: 'parede' },
            { nome: 'cama', desenho: 'cama' },
            { nome: 'mesa', desenho: 'mesa', lado: 'direita', de: 2 },
          ],
          pistas: ['A porta e a janela ficam na parede.', 'A mesa fica logo à direita da cama.'],
        },
        'Isso! É a planta do quarto: o desenho de quem olha de cima.',
        {
          depois: 'Uma planta mostra o quarto visto de onde?',
          cartas: [
            ['De frente', 'De frente, a cama esconderia o que está atrás dela.'],
            ['De cima', ''],
            ['De baixo', 'De baixo, só daria para ver o chão.'],
          ],
        },
      ),
    },
  ],
  // E07 · A tabela das combinações (aula 7, “Contar com organização”)
  7: [
    {
      prompt: 'Toque nos símbolos para completar as linhas. Quantos pares você fez?',
      hints: [
        'Toque num símbolo: ele testa cada moldura. Depois troque o símbolo.',
        'Conte os pares de uma linha. As outras linhas têm o mesmo tanto?',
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
          {
            value: 8,
            text: '5 mais 3 conta as peças, não os pares. Conte os pares de cada linha.',
          },
          { value: 18, text: '18 é demais. Conte os pares linha por linha.' },
        ],
        explanation: 'Isso! 5 símbolos, 3 molduras cada: 15 pares.',
      },
    },
    {
      prompt: 'Complete as linhas. Quantos pares você fez sem a casa do cadeado?',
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
    // Pergunta clássica do Canguru: que somas dão certo com o que se tem.
    {
      nome: DESAFIO,
      prompt:
        'Dá para pagar sem troco? Toque no preço e depois no grupo. Use cada nota só uma vez por preço.',
      hints: [
        'Junte as notas duas a duas: 2 e 5, 2 e 10, 5 e 10.',
        'Cada nota só pode ser usada uma vez.',
      ],
      rever: 'No vídeo: dois ou cinco, sozinhos, não chegam a seis. Juntos, já dão sete!',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          notas: [2, 5, 10],
          itens: textos('7 reais', '9 reais', '12 reais', '13 reais', '15 reais'),
          destinos: textos('dá para pagar', 'não dá'),
        },
        'Isso! De duas em duas dão 7, 12 e 15. As três juntas dão 17.',
        {
          certo: [0, 1, 0, 1, 0],
          porItem: [
            'Junte a nota de 2 com a de 5.',
            'Teste as notas de duas em duas. Alguma dupla dá 9?',
            'Junte a nota de 2 com a de 10.',
            'Teste as notas de duas em duas. Alguma dupla dá 13?',
            'Junte a nota de 5 com a de 10.',
          ],
          depois: 'E com as três notas juntas, quanto dá para pagar?',
          cartas: [
            ['15 reais', 'Essas são só as notas de 5 e de 10.'],
            ['17 reais', ''],
            ['20 reais', 'Some de novo: 10 mais 5, mais 2.'],
          ],
        },
      ),
    },
  ],
  // E08 · A tabela e o gráfico (aula 8, “Ler dados antes de calcular”)
  8: [
    {
      prompt: 'Quantas frutas há ao todo? Toque em cada barra para juntar.',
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
          { value: 13, text: '13 é demais. Confira o número de cada barra.' },
        ],
        explanation: 'Isso! 5 mais 3 mais 3: 11 frutas.',
      },
    },
    {
      prompt: 'Chegaram duas bananas. Toque na barra que vai mudar.',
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
        'Toque em uma peça roxa para tirar. Tire amarelas até a balança ficar reta. Quanto vale uma roxa?',
      hints: [
        'Toque em uma amarela de cada vez no prato que desceu.',
        'Conte as pequenas que equilibram o grande.',
      ],
      rever: 'No vídeo: a balança voltou a ficar reta porque eu tirei o mesmo peso dos dois lados.',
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
        'Tire uma amarela de cada lado até só ficarem as caixas nesse prato. Quanto vale cada caixa?',
      hints: [
        'As caixas ficam. Toque em uma peça amarela de cada lado.',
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
    // Contas diferentes com o mesmo resultado (EF03MA11).
    {
      prompt: 'Use + e − para montar três somas diferentes. Todas precisam dar 12.',
      hints: [
        'Comece com 10. Quanto falta para 12?',
        'Tire 1 do primeiro número e ponha 1 no segundo: o total não muda.',
      ],
      rever: 'No vídeo: contas diferentes, o mesmo resultado.',
      ...rodadaDoAno(
        { tipo: 'contas', op: '+', alvo: 12, quantas: 3, max: 12, passo: 1 },
        'Isso! 10 mais 2 é igual a 9 mais 3: os dois lados valem 12.',
        {
          depois: '10 + 2 = 9 + 3. Por que dá para escrever assim?',
          cartas: [
            ['Os dois lados valem 12', ''],
            ['Os números são os mesmos', 'Os números mudaram. O que ficou igual foi o total.'],
            ['Depois do = vem a resposta', 'O sinal de igual diz que os dois lados valem o mesmo.'],
          ],
        },
      ),
    },
  ],
}
