import type { FaiscaGameConfig } from '../schemas'
import {
  type AulaFaiscaMomento,
  type AulasExploradorDoGrupo,
  CRIE_O_SEU,
  DESAFIO,
} from './aulas-tipos'
import { momentoDeAntes, momentoNovo, TEMA_DO_MODULO } from './construtor-ano-comum'

/**
 * O "Faça você" dos módulos 7 a 9 do curso de matemática do Construtor (as 45 aulas de 27/12/2026):
 * figuras e movimentos; medir e ter certeza; tempo, tabelas e pesquisas.
 */
const [, , , , , , T7, T8, T9] = TEMA_DO_MODULO
const novo7 = momentoNovo(T7)
const antes7 = momentoDeAntes(T7)
const novo8 = momentoNovo(T8)
const antes8 = momentoDeAntes(T8)
const novo9 = momentoNovo(T9)
const antes9 = momentoDeAntes(T9)

/**
 * A aula 39 já conhece a palavra: onde a aula de antes dizia “contorno”, esta diz “perímetro” (na
 * tela, no plano e nos porquês).
 */
const comPerimetro = (m: AulaFaiscaMomento): AulaFaiscaMomento => {
  const lido = JSON.parse(
    JSON.stringify(m).replaceAll('contorno', 'perímetro'),
  ) as AulaFaiscaMomento
  return { ...lido, config: { ...lido.config, medida: 'perímetro' } as FaiscaGameConfig }
}

export const CONSTRUTOR_ANO_3: AulasExploradorDoGrupo = {
  // ── Módulo 7 · Figuras e movimentos ──
  31: [
    novo7({
      prompt: 'Ponha o esquadro em cada canto da figura e diga como ele é.',
      hints: [
        'Se os dois lados encostam no esquadro, o canto é reto.',
        'Se um lado fica por dentro, é menor. Se abre para fora, é maior.',
      ],
      rever: 'No vídeo: o esquadro mostra se o canto é reto, menor ou maior que o reto.',
      config: {
        quadro: {
          tipo: 'esquadro',
          colunas: 10,
          linhas: 8,
          figura: [
            [1, 1],
            [5, 1],
            [8, 6],
            [1, 6],
          ],
        },
        painel: { titulo: 'A figura', linhas: ['Cantos retos: []'] },
        lacunas: [{ max: 1 }],
        pede: 'Quantos cantos retos ela tem?',
        depois: {
          pergunta: 'Só dois lados dela são paralelos. Que figura é essa?',
          cartas: ['Losango', 'Trapézio', 'Paralelogramo'],
        },
        plano: ['Medir os cantos', 'Contar os retos', 'Dar o nome'],
      },
      solution: {
        acerto: 'Os quatro cantos estão medidos.',
        registro: [
          {
            certo: 2,
            erros: [{ valor: 4, fala: 'Há um canto menor e um maior. Conte só os retos.' }],
            outro: 'Conte só os cantos em que o esquadro encaixou.',
          },
        ],
        depois: {
          certa: 1,
          porques: [
            'O losango tem os quatro lados iguais.',
            '',
            'O paralelogramo tem dois pares de lados paralelos.',
          ],
        },
        explanation: 'Trapézio! Dois cantos retos, um menor e um maior que o reto.',
      },
    }),
    novo7({
      prompt: 'Desenhe um losango na malha. Ligue os pontos e feche a figura.',
      hints: [
        'Os quatro lados têm o mesmo tamanho.',
        'Escolha um centro e ande igual para os lados.',
      ],
      rever: 'No vídeo: o losango tem os quatro lados iguais, e os cantos não precisam ser retos.',
      config: {
        quadro: {
          tipo: 'desenhar',
          colunas: 11,
          linhas: 8,
          pede: 'forma',
          forma: 'losango',
          exemplo: [
            [5, 1],
            [7, 4],
            [5, 7],
            [3, 4],
          ],
        },
        painel: { titulo: 'O losango', linhas: ['4 lados do mesmo tamanho'] },
        depois: {
          pergunta: 'Um quadrado girado, de pé numa ponta, continua sendo quadrado?',
          cartas: [
            'Não: vira só losango',
            'Sim: os lados e os cantos não mudaram',
            'Não: os cantos deixam de ser retos',
          ],
        },
        plano: ['Desenhar a figura', 'Pensar no nome'],
      },
      solution: {
        acerto: 'É um losango.',
        depois: {
          certa: 1,
          porques: [
            'Girar não muda a figura. Ela continua com quatro cantos retos.',
            '',
            'Girar não abre nem fecha os cantos.',
          ],
        },
        explanation: 'Isso! O nome vem dos lados e dos cantos, e não do jeito que a figura está.',
      },
    }),
    novo7({
      nome: DESAFIO,
      prompt: 'Do canto marcado, trace as linhas que dividem o hexágono em triângulos.',
      hints: ['Para os cantos vizinhos já existe um lado. Ligue aos outros.'],
      rever: 'No vídeo: todas as linhas saem do mesmo canto.',
      config: {
        quadro: { tipo: 'dividir', lados: 6 },
        painel: { titulo: 'O hexágono', linhas: ['Linhas: []', 'Triângulos: []'] },
        lacunas: [{ max: 1 }, { max: 1 }],
        pede: 'Quantas linhas você traçou?',
        plano: ['Traçar as linhas', 'Contar os triângulos'],
      },
      solution: {
        acerto: 'O hexágono está dividido.',
        registro: [
          { certo: 3, outro: 'Conte as linhas que saem do canto marcado.' },
          {
            certo: 4,
            erros: [
              { valor: 6, fala: '6 são os lados. Conte os triângulos de dentro.' },
              { valor: 3, fala: '3 são as linhas. Conte os pedaços entre elas.' },
            ],
            outro: 'Conte os triângulos, um por um.',
          },
        ],
        explanation: 'Isso! 3 linhas do mesmo canto dividem o hexágono em 4 triângulos.',
      },
    }),
  ],
  32: [
    novo7({
      prompt: 'Complete a borboleta do outro lado do espelho, casa por casa.',
      hints: ['Conte quantas casas separam cada quadradinho da linha do espelho.'],
      rever: 'No vídeo: cada casa fica do outro lado com a mesma distância do espelho.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'malha',
            modo: 'espelho',
            colunas: 8,
            linhas: 5,
            eixo: 'v',
            modelo: [0, 1, 8, 9, 10, 11, 18, 19, 25, 26, 27, 33, 34],
          },
        },
        painel: { titulo: 'O espelho', linhas: ['A linha do meio é o espelho.'] },
        depois: {
          pergunta: 'Uma casa encostada no espelho. Onde fica a do outro lado?',
          cartas: ['Encostada no espelho também', 'Na beirada da malha', 'Do mesmo lado'],
        },
        plano: ['Completar o desenho', 'Dizer a regra'],
      },
      solution: {
        acerto: 'A borboleta tem as duas asas.',
        depois: {
          certa: 0,
          porques: [
            '',
            'Isso seria copiar para o lado. No espelho, o desenho vira.',
            'O espelho leva cada casa para o outro lado da linha.',
          ],
        },
        explanation: 'Isso! Perto do espelho de um lado, perto do espelho do outro.',
      },
    }),
    novo7({
      prompt: 'Deslize a figura: 4 casas para a direita e 1 para baixo.',
      hints: ['Escolha um quadradinho e ande com ele. Os outros vão junto.'],
      rever: 'No vídeo: ao deslizar, a figura muda de lugar, sem girar e sem virar.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'malha',
            modo: 'deslizar',
            colunas: 9,
            linhas: 5,
            modelo: [10, 19, 28, 29],
            desloca: [4, 1],
          },
        },
        painel: { titulo: 'O deslize', linhas: ['4 para a direita', '1 para baixo'] },
        depois: {
          pergunta: 'O que mudou na figura?',
          cartas: ['O tamanho dos lados', 'Só o lugar', 'O lado para onde ela olha'],
        },
        plano: ['Deslizar a figura', 'Dizer o que mudou'],
      },
      solution: {
        acerto: 'A figura chegou ao lugar.',
        depois: {
          certa: 1,
          porques: [
            'Conte os quadradinhos: são os mesmos de antes.',
            '',
            'Ela continua virada para o mesmo lado. Compare as duas.',
          ],
        },
        explanation: 'Só o lugar! Os lados e os cantos continuam iguais.',
      },
    }),
    novo7({
      nome: DESAFIO,
      prompt: 'Veja o antes e o depois de cada bandeira. Ela espelhou ou deslizou?',
      hints: ['Siga a ponta da bandeira: ela aponta para o mesmo lado?'],
      rever:
        'No vídeo: quem espelha fica virado, e quem desliza continua olhando para o mesmo lado.',
      config: {
        quadro: { tipo: 'movimentos', casos: [1, 0, 1, 0] },
        painel: { titulo: 'Antes e depois', linhas: ['Olhe para a ponta da bandeira.'] },
        depois: {
          pergunta: 'O que não muda em nenhum dos dois movimentos?',
          cartas: ['O lugar', 'O tamanho da figura', 'O lado da ponta'],
        },
        plano: ['Dizer o movimento', 'Achar o que não muda'],
      },
      solution: {
        acerto: 'Você reconheceu os quatro.',
        depois: {
          certa: 1,
          porques: [
            'Nos dois casos, a figura foi para outro lugar.',
            '',
            'Na que espelhou, a ponta trocou de lado.',
          ],
        },
        explanation: 'Isso! Espelhar e deslizar não mudam o tamanho nem os cantos.',
      },
    }),
  ],
  33: [
    antes7(7, 1, {
      prompt:
        'A seta gira um quarto para a direita a cada passo, como o ponteiro do relógio. Dê 12 passos.',
      rever: 'No vídeo: quatro quartos fazem uma volta e trazem a seta de volta ao começo.',
    }),
    antes7(7, 2, {
      rever: 'No vídeo: tire as voltas inteiras. Só o que sobra muda a direção.',
    }),
    antes7(6, 2, {
      nome: DESAFIO,
      rever: 'No vídeo: deitado ou em pé, o dominó cobre dois quadradinhos.',
    }),
  ],
  34: [
    novo7({
      prompt: 'Gire o sólido e toque em cada face, até nas que ficam atrás.',
      hints: ['Use os botões de girar. Face marcada ganha um número.'],
      rever: 'No vídeo: gire o sólido para contar também as faces de trás.',
      config: {
        quadro: { tipo: 'solido', forma: 'prisma3' },
        painel: {
          titulo: 'O sólido',
          linhas: ['Faces: []', 'Arestas: []', 'Vértices: []'],
        },
        lacunas: [{ max: 2 }, { max: 2 }, { max: 2 }],
        pede: 'Quantas faces você marcou?',
        depois: {
          pergunta: 'Que sólido é esse? Olhe para as duas bases.',
          cartas: ['Pirâmide de base triangular', 'Prisma de base triangular', 'Cubo'],
        },
        plano: ['Marcar as faces', 'Contar o resto', 'Dar o nome'],
      },
      solution: {
        acerto: 'Todas as faces têm número.',
        registro: [
          { certo: 5, outro: 'Veja o maior número que apareceu nas faces.' },
          {
            certo: 9,
            erros: [
              { valor: 6, fala: 'Faltaram as três que ligam as duas bases.' },
              {
                valor: 5,
                fala: 'Essas são as faces. A aresta é a linha onde duas faces se encontram.',
              },
            ],
            outro: 'Conte 3 numa base, 3 na outra e as que ligam as duas.',
          },
          {
            certo: 6,
            erros: [{ valor: 3, fala: 'Esses são os de uma base. A outra também tem.' }],
            outro: 'Vértice é a ponta. Conte as pontas das duas bases.',
          },
        ],
        depois: {
          certa: 1,
          porques: [
            'A pirâmide termina numa ponta só. Este tem duas bases iguais.',
            '',
            'O cubo tem seis faces quadradas.',
          ],
        },
        explanation: 'Isso! Prisma de base triangular: 5 faces, 9 arestas e 6 vértices.',
      },
    }),
    novo7({
      prompt: 'Qual destes moldes fecha um cubo? Escolha um e toque em Dobrar.',
      hints: ['Imagine a fileira dando a volta. Onde ficam as duas tampas?'],
      rever: 'No vídeo: seis quadrados não bastam: ao dobrar, cada face precisa do seu lugar.',
      config: {
        quadro: {
          tipo: 'moldes',
          moldes: [
            [
              [0, 1],
              [1, 1],
              [2, 1],
              [3, 1],
              [1, 0],
              [2, 0],
            ],
            [
              [0, 1],
              [1, 1],
              [2, 1],
              [3, 1],
              [1, 0],
              [2, 2],
            ],
            [
              [0, 0],
              [1, 0],
              [2, 0],
              [0, 1],
              [1, 1],
              [2, 1],
            ],
          ],
        },
        painel: { titulo: 'Os moldes', linhas: ['Todos têm 6 quadrados.', 'Só um fecha.'] },
        depois: {
          pergunta: 'Por que os outros não fecham?',
          cartas: [
            'Têm quadrados de menos',
            'Duas faces caem no mesmo lugar',
            'Os quadrados são grandes demais',
          ],
        },
        plano: ['Dobrar os moldes', 'Dizer por quê'],
      },
      solution: {
        acerto: 'Esse fechou.',
        depois: {
          certa: 1,
          porques: [
            'Conte: todos têm seis quadrados.',
            '',
            'Os quadrados são todos do mesmo tamanho. Dobre outro molde e veja.',
          ],
        },
        explanation: 'Isso! Quando duas faces caem juntas, sobra um buraco do outro lado.',
      },
    }),
  ],
  35: [
    antes7(6, 1, {
      rever: 'No vídeo: conte uma camada e depois quantas camadas iguais há.',
    }),
    novo7({
      prompt: 'Esta pilha tem degraus. Abra camada por camada, de baixo para cima.',
      hints: ['Debaixo de cada cubo de cima há outro cubo.'],
      rever: 'No vídeo: numa pilha com degraus, cada camada tem a sua conta.',
      config: {
        quadro: {
          tipo: 'pilha',
          alturas: [
            [3, 3, 2],
            [2, 2, 1],
            [1, 1, 0],
          ],
        },
        painel: {
          titulo: 'Os cubos',
          linhas: ['1ª camada: []', '2ª camada: []', '3ª camada: []', 'Volume: [] cubos'],
        },
        lacunas: [{ max: 2 }, { max: 2 }, { max: 2 }, { max: 3 }],
        pede: 'Quantos cubos há na camada de baixo?',
        plano: ['Abrir as camadas', 'Somar os cubos'],
      },
      solution: {
        acerto: 'As camadas estão separadas.',
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 9, fala: 'Um dos cantos está vazio. Conte os cubos da camada aberta.' },
            ],
            outro: 'Conte os cubos da camada de baixo.',
          },
          { certo: 5, outro: 'Conte os cubos da camada do meio.' },
          { certo: 2, outro: 'Conte os cubos da camada de cima.' },
          {
            certo: 15,
            erros: [{ valor: 24, fala: '24 seria um bloco cheio. Some as três camadas.' }],
            outro: 'Some as três camadas.',
          },
        ],
        explanation: 'Isso! 8 + 5 + 2 = 15 cubos. Esse é o volume da pilha.',
      },
    }),
  ],
  // ── Módulo 8 · Medir e ter certeza ──
  36: [
    antes8(22, 1, {
      rever: 'No vídeo: antes de comparar, ponha tudo na mesma unidade: um quilo são mil gramas.',
    }),
    novo8({
      prompt: 'Encha a jarra até 2 litros, sem passar.',
      hints: ['1 litro são 1.000 mL.', 'Dois copos de 500 mL fazem 1 litro.'],
      rever: 'No vídeo: um litro são mil mililitros.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'medidas',
            desenho: 'jarra',
            alvo: 2000,
            rotulo: '2 litros',
            pecas: [
              { valor: 500, rotulo: '500 mL' },
              { valor: 250, rotulo: '250 mL' },
            ],
            ate: 6,
          },
        },
        painel: {
          titulo: 'As jarras',
          linhas: ['2 litros = [] mL', 'Outra jarra igual tem', '1.250 mL. Faltam [] mL.'],
        },
        lacunas: [{ max: 5 }, { max: 5 }],
        pede: 'Quantos mililitros são 2 litros?',
        plano: ['Encher a jarra', 'Escrever em mL'],
      },
      solution: {
        acerto: 'A jarra chegou aos 2 litros.',
        registro: [
          {
            certo: 2000,
            erros: [
              { valor: 200, fala: '1 litro são 1.000 mL. 200 mL são só um copo.' },
              { valor: 20, fala: '1 litro são 1.000 mL. 20 mL são duas colheres.' },
            ],
            outro: '1 litro são 1.000 mL. E 2 litros?',
          },
          {
            certo: 750,
            erros: [
              { valor: 850, fala: '1.250 mais 850 passa de 2.000.' },
              { valor: 1750, fala: '1.250 mais 1.750 passa de 2.000.' },
            ],
            outro: 'Complete de 1.250 até 2.000.',
          },
        ],
        explanation: 'Isso! 2 litros são 2.000 mL, e de 1.250 até 2.000 faltam 750.',
      },
    }),
    novo8({
      nome: CRIE_O_SEU,
      prompt: 'Invente um problema de medida. Toque em cada espaço para escolher.',
      hints: ['Passe os quilos para gramas antes de fazer a conta.'],
      rever: 'No vídeo: antes de comparar, ponha tudo na mesma unidade: um quilo são mil gramas.',
      config: {
        quadro: {
          tipo: 'inventar',
          partes: [
            { opcoes: ['A mochila', 'A sacola', 'A caixa'] },
            { texto: 'de' },
            { opcoes: ['Dedé', 'Debinha', 'Júlio'] },
            { texto: 'aguenta' },
            { numero: { min: 2, max: 8, passo: 1 } },
            { texto: 'quilos e já tem' },
            { numero: { min: 500, max: 1900, passo: 100 } },
            { texto: 'gramas dentro.' },
          ],
          conta: { op: '-', a: 0, b: 1, fator: 1000 },
        },
        painel: { titulo: 'Quanto falta', linhas: ['Ainda cabem', '[] gramas'] },
        lacunas: [{ max: 5, daConta: true }],
        pede: 'Quantos gramas ainda cabem?',
        plano: ['Inventar o problema', 'Resolver'],
      },
      solution: {
        acerto: 'O problema está pronto.',
        registro: [
          { outro: 'Cada quilo são 1.000 gramas. Passe para gramas e tire o que já está dentro.' },
        ],
        explanation: 'Certo! Você pôs tudo em gramas antes de fazer a conta.',
      },
    }),
  ],
  37: [
    antes8(8, 1, {
      rever: 'No vídeo: a área é quantos quadradinhos cobrem a figura por dentro.',
    }),
    novo8({
      prompt: 'Esta figura tem metades de quadradinho. Toque em duas metades para juntar.',
      hints: ['Duas metades fazem um quadradinho inteiro.'],
      rever: 'No vídeo: duas metades de quadradinho valem um inteiro.',
      config: {
        quadro: {
          tipo: 'metades',
          colunas: 8,
          linhas: 5,
          cheias: [11, 12, 18, 19, 20, 21, 26, 27, 28, 29],
          metades: [
            [3, 2],
            [4, 3],
            [10, 2],
            [13, 3],
          ],
        },
        painel: {
          titulo: 'A casinha',
          linhas: ['Inteiros: []', 'Das metades: []', 'Área: [] quadradinhos'],
        },
        lacunas: [{ max: 2 }, { max: 2 }, { max: 2 }],
        pede: 'Quantos quadradinhos já eram inteiros?',
        plano: ['Juntar as metades', 'Somar a área'],
      },
      solution: {
        acerto: 'As metades viraram inteiros.',
        registro: [
          { certo: 10, outro: 'Conte só os que não têm corte.' },
          {
            certo: 2,
            erros: [{ valor: 4, fala: '4 são as metades. Duas delas fazem um inteiro.' }],
            outro: 'Cada duas metades fazem um inteiro.',
          },
          {
            certo: 12,
            erros: [{ valor: 14, fala: 'As metades contam juntas: 4 metades são 2 inteiros.' }],
            outro: 'Some os inteiros com os que vieram das metades.',
          },
        ],
        explanation: 'Isso! 10 inteiros e mais 2 das metades: a área é 12.',
      },
    }),
    novo8({
      nome: DESAFIO,
      prompt: 'Desenhe outra figura com a mesma área deste retângulo. Ligue os pontos.',
      hints: ['O retângulo é de 3 por 4. Que outros lados cobrem o mesmo tanto?'],
      rever: 'No vídeo: figuras diferentes podem ter a mesma área.',
      config: {
        quadro: {
          tipo: 'desenhar',
          colunas: 13,
          linhas: 8,
          pede: 'area',
          modelo: [
            [1, 2],
            [4, 2],
            [4, 6],
            [1, 6],
          ],
          exemplo: [
            [6, 2],
            [12, 2],
            [12, 4],
            [6, 4],
          ],
        },
        painel: { titulo: 'As duas figuras', linhas: ['Cada uma cobre', '[] quadradinhos'] },
        lacunas: [{ max: 2 }],
        pede: 'Quantos quadradinhos cada uma cobre?',
        plano: ['Desenhar a figura', 'Dizer a área'],
      },
      solution: {
        acerto: 'Formas diferentes, mesma área.',
        registro: [
          {
            certo: 12,
            erros: [{ valor: 14, fala: '14 é a volta do retângulo. Conte os de dentro.' }],
            outro: 'São 4 linhas de 3 no retângulo.',
          },
        ],
        explanation: 'Isso! As duas cobrem 12 quadradinhos, mesmo com formas diferentes.',
      },
    }),
  ],
  38: [
    novo8({
      prompt: 'Dê a volta na figura: toque em cada lado, um depois do outro.',
      hints: ['Comece num canto e siga a volta até ele de novo.'],
      rever: 'No vídeo: o perímetro é a soma de todos os lados da volta.',
      config: {
        quadro: {
          tipo: 'volta',
          colunas: 10,
          linhas: 8,
          figura: [
            [1, 1],
            [4, 1],
            [4, 3],
            [8, 3],
            [8, 6],
            [1, 6],
          ],
          unidade: 'metros',
        },
        painel: { titulo: 'O jardim em L', linhas: ['Perímetro:', '[] metros'] },
        lacunas: [{ max: 3 }],
        pede: 'Some os seis lados. Qual é o perímetro?',
        plano: ['Dar a volta', 'Somar os lados'],
      },
      solution: {
        acerto: 'A volta está completa.',
        registro: [
          {
            certo: 24,
            erros: [
              { valor: 27, fala: '27 é a área, os quadradinhos de dentro. Some os lados.' },
              { valor: 18, fala: 'Confira se os dois lados do degrau entraram na soma.' },
            ],
            outro: 'Some os seis números da volta, um por um.',
          },
        ],
        explanation: '24 metros! 3 + 2 + 4 + 3 + 7 + 5. Essa é a volta toda.',
      },
    }),
    novo8({
      prompt: 'Faça três canteiros diferentes, cada um com 12 metros de cerca.',
      hints: ['A largura mais a altura dá a metade da volta.'],
      rever: 'No vídeo: dois canteiros podem ter a mesma volta e áreas diferentes.',
      config: {
        quadro: { tipo: 'canteiros', volta: 12, quantos: 3 },
        painel: { titulo: 'A cerca', linhas: ['Todos com 12 metros', 'de volta.'] },
        depois: {
          pergunta: 'Em qual deles cabem mais quadradinhos de terra?',
          cartas: ['No de 1 por 5', 'No de 2 por 4', 'No de 3 por 3', 'Em todos, igual'],
        },
        plano: ['Montar os canteiros', 'Comparar as áreas'],
      },
      solution: {
        acerto: 'Três canteiros com a mesma cerca.',
        depois: {
          certa: 2,
          porques: [
            '1 por 5 cobre 5 quadradinhos. Conte os outros.',
            '2 por 4 cobre 8 quadradinhos. Conte os outros.',
            '',
            'A volta é igual, mas conte os quadradinhos de dentro.',
          ],
        },
        explanation: 'Isso! A volta é a mesma, 12, mas as áreas são 5, 8 e 9.',
      },
    }),
  ],
  39: [
    comPerimetro(
      antes8(24, 1, {
        rever: 'No vídeo: só dá para dizer que é o menor depois de olhar todas as escolhas.',
      }),
    ),
    comPerimetro(
      antes8(24, 2, {
        rever: 'No vídeo: a lista acabou quando os retângulos começam a se repetir virados.',
      }),
    ),
  ],
  40: [
    antes8(12, 1, { rever: 'No vídeo: uma regra com todo vale para cada um daquele tipo.' }),
    antes8(12, 2, {
      rever: 'No vídeo: basta um exemplo que não combina para derrubar a frase.',
    }),
    novo8({
      nome: DESAFIO,
      prompt: '“Todo balão é vermelho.” Mude o menor número de balões para a frase ficar falsa.',
      hints: ['A frase fala de todos. Quantos precisam falhar?'],
      rever: 'No vídeo: para negar todo, basta existir pelo menos um que não é.',
      config: {
        quadro: { tipo: 'contraexemplo', quantos: 6, frase: 'Todo balão é vermelho.' },
        painel: { titulo: 'O contrário', linhas: ['Se a frase é falsa, o que é verdade?'] },
        depois: {
          pergunta: 'Qual frase diz o contrário de “todo balão é vermelho”?',
          cartas: [
            'Nenhum balão é vermelho.',
            'Pelo menos um balão não é vermelho.',
            'Todo balão é azul.',
          ],
        },
        plano: ['Derrubar a frase', 'Dizer o contrário'],
      },
      solution: {
        acerto: 'Um balão só já derrubou a frase.',
        depois: {
          certa: 1,
          porques: [
            'Ainda há balões vermelhos aqui, e a primeira frase já é falsa.',
            '',
            'Você mudou um só, e a primeira frase já ficou falsa.',
          ],
        },
        explanation: 'Isso! O contrário de todo é: pelo menos um não é.',
      },
    }),
  ],
  // ── Módulo 9 · Tempo, tabelas e pesquisas ──
  41: [
    novo9({
      prompt: 'Acerte o relógio em 7 horas e 35 minutos.',
      hints: ['Cada número do relógio vale 5 minutos para o ponteiro grande.'],
      rever: 'No vídeo: o ponteiro pequeno mostra a hora, e o grande, os minutos.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'relogio',
            modo: 'ponteiros',
            inicio: 420,
            alvo: 455,
            passo: 5,
            mostraAlvo: false,
          },
        },
        painel: {
          titulo: 'De 7h35 às 8h',
          linhas: ['Faltam [] minutos', 'para as 8 horas.', '2 minutos = [] segundos'],
        },
        lacunas: [{ max: 3 }, { max: 3 }],
        pede: 'Quantos minutos faltam para as 8 horas?',
        plano: ['Acertar o relógio', 'Contar o tempo'],
      },
      solution: {
        acerto: 'O relógio marca 7h35.',
        registro: [
          {
            certo: 25,
            erros: [
              { valor: 65, fala: 'A hora tem 60 minutos, e não 100.' },
              { valor: 35, fala: '35 são os minutos que já passaram.' },
            ],
            outro: 'Conte de 5 em 5, do 7 até o 12 do relógio.',
          },
          {
            certo: 120,
            erros: [{ valor: 200, fala: 'O minuto tem 60 segundos, e não 100.' }],
            outro: 'Cada minuto tem 60 segundos.',
          },
        ],
        explanation: 'Isso! 35 + 25 = 60 minutos. E 2 minutos são 120 segundos.',
      },
    }),
    antes9(2, 1, { rever: 'No vídeo: ande primeiro até a hora cheia.' }),
    antes9(23, 2, {
      nome: DESAFIO,
      prompt: 'Uma aula começa às 14h50. Quantos minutos dela passam das 15h?',
      rever: 'No vídeo: primeiro ande até o horário marcado, depois conte o que passa dele.',
      config: { nome: 'aula' },
      solution: {
        registro: [
          {
            certo: 90,
            erros: [
              { valor: 100, fala: '100 é a aula toda.' },
              { valor: 10, fala: '10 é antes das 15h.' },
            ],
            outro: 'Conte só os pedaços depois da linha das 15h.',
          },
        ],
      },
    }),
  ],
  42: [
    novo9({
      prompt: 'Hoje é quinta, 4 de maio. Ande 23 dias com poucos saltos.',
      hints: ['O salto de uma semana cai no mesmo dia da semana.'],
      rever: 'No vídeo: a cada sete dias, o dia da semana se repete.',
      config: {
        quadro: {
          tipo: 'calendario',
          comeca: 1,
          meses: [{ nome: 'maio', dias: 31 }],
          dia: 4,
          anda: 23,
          conta: true,
        },
        painel: { titulo: 'Daqui a 23 dias', linhas: ['23 = [] semanas', 'e mais [] dias'] },
        lacunas: [{ max: 2 }, { max: 2 }],
        pede: 'Quantas semanas inteiras cabem em 23 dias?',
        depois: {
          pergunta: 'E que dia da semana vai ser?',
          cartas: ['Sexta', 'Sábado', 'Domingo'],
        },
        plano: ['Andar 23 dias', 'Contar as semanas', 'Dizer o dia'],
      },
      solution: {
        acerto: 'Você andou os 23 dias.',
        registro: [
          {
            certo: 3,
            erros: [{ valor: 2, fala: '2 semanas são 14 dias. Ainda cabe mais uma.' }],
            outro: 'Quantos grupos de 7 cabem em 23?',
          },
          {
            certo: 2,
            erros: [{ valor: 9, fala: 'Em 9 dias ainda cabe uma semana.' }],
            outro: '3 semanas são 21 dias. Quantos faltam para 23?',
          },
        ],
        depois: {
          certa: 1,
          porques: [
            'Hoje é quinta e não conta. O primeiro dia que passa já é sexta.',
            '',
            'Depois de 3 semanas é quinta de novo. Ande só mais 2 dias.',
          ],
        },
        explanation: 'Sábado! 3 semanas voltam para quinta, e mais 2 dias levam ao sábado.',
      },
    }),
    novo9({
      prompt: 'As férias vão de 18 de agosto a 6 de setembro. Ande até o último dia.',
      hints: ['Agosto tem 31 dias. Primeiro chegue ao fim dele.'],
      rever: 'No vídeo: veja quantos dias tem o mês antes de virar a página.',
      config: {
        quadro: {
          tipo: 'calendario',
          comeca: 0,
          meses: [
            { nome: 'agosto', dias: 31 },
            { nome: 'setembro', dias: 30 },
          ],
          dia: 18,
          anda: 19,
          conta: false,
        },
        painel: {
          titulo: 'Virar o mês',
          linhas: ['Até 31 de agosto: []', 'Até 6 de setembro: mais []', 'Passaram [] dias'],
        },
        lacunas: [{ max: 2 }, { max: 2 }, { max: 2 }],
        pede: 'De 18 a 31 de agosto, quantos dias passam?',
        plano: ['Andar até o fim', 'Somar os dias'],
      },
      solution: {
        acerto: 'Você chegou a 6 de setembro.',
        registro: [
          {
            certo: 13,
            erros: [{ valor: 14, fala: 'O dia 18 é o começo: ele ainda não passou.' }],
            outro: 'Tire 18 de 31.',
          },
          { certo: 6, outro: 'Depois do dia 31 vem o dia 1. Conte até o 6.' },
          {
            certo: 19,
            erros: [{ valor: 20, fala: 'O dia 18 é o começo: ele ainda não passou.' }],
            outro: 'Some os dias de agosto com os de setembro.',
          },
        ],
        explanation: 'Isso! 13 dias em agosto e 6 em setembro: passaram 19.',
      },
    }),
  ],
  43: [
    novo9({
      prompt: 'Quantos livros o 4º ano leu em maio? Toque no número certo da tabela.',
      hints: ['Siga a linha do 4º ano até encontrar a coluna de maio.'],
      rever: 'No vídeo: leia o título, ache a linha e desça pela coluna.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'tabela',
            linhas: [{ texto: '3º ano' }, { texto: '4º ano' }, { texto: '5º ano' }],
            colunas: ['março', 'abril', 'maio'],
            valores: [
              [12, 18, 15],
              [20, 14, 26],
              [16, 22, 19],
            ],
          },
        },
        painel: {
          titulo: 'Livros lidos',
          linhas: ['De abril a maio, o 4º ano', 'leu [] livros a mais.'],
        },
        lacunas: [{ max: 3 }],
        pede: 'Compare abril e maio no 4º ano. Quantos livros a mais?',
        plano: ['Achar o número', 'Comparar os meses'],
      },
      solution: {
        certo: [1, 2],
        acerto: 'É aí que a linha encontra a coluna.',
        registro: [
          {
            certo: 12,
            erros: [
              { valor: 40, fala: 'A pergunta é quantos a mais: tire, não some.' },
              { valor: 26, fala: '26 é o que leu em maio. Quanto passou de abril?' },
              { valor: 6, fala: 'Esse é o que mudou desde março. Olhe a coluna de abril.' },
            ],
            outro: 'Tire os livros de abril dos livros de maio, na linha do 4º ano.',
          },
        ],
        explanation: 'Isso! De 14 em abril para 26 em maio: 12 livros a mais.',
      },
    }),
    novo9({
      prompt: 'Monte o gráfico de figuras com os votos da tabela. Cada figura vale 5 votos.',
      hints: ['Conte de 5 em 5 até chegar ao número da tabela.'],
      rever: 'No vídeo: antes de contar as figuras, veja quanto vale cada uma.',
      config: {
        quadro: {
          tipo: 'grafico',
          desenho: 'figuras',
          titulo: 'A fruta preferida',
          categorias: ['maçã', 'banana', 'uva', 'pera'],
          series: [{ nome: 'votos', valores: [20, 40, 15, 25] }],
          passo: 5,
          max: 40,
          unidade: 'votos',
        },
        painel: { titulo: 'Os votos', linhas: ['Votos ao todo: []'] },
        lacunas: [{ max: 3 }],
        pede: 'Quantos votos foram ao todo?',
        plano: ['Montar o gráfico', 'Somar os votos'],
      },
      solution: {
        acerto: 'O gráfico bate com a tabela.',
        registro: [
          {
            certo: 100,
            erros: [{ valor: 20, fala: '20 são as figuras. Cada uma vale 5 votos.' }],
            outro: 'Some os quatro números da tabela.',
          },
        ],
        explanation: '100 votos! São 20 figuras, e cada uma vale 5.',
      },
    }),
    novo9({
      nome: DESAFIO,
      prompt: 'Agora monte em colunas os alunos de cada oficina.',
      hints: ['Cada risco do lado vale 10.'],
      rever: 'No vídeo: só diga o que os números mostram.',
      config: {
        quadro: {
          tipo: 'grafico',
          desenho: 'colunas',
          titulo: 'Oficinas da escola',
          categorias: ['teatro', 'xadrez', 'robótica', 'coral'],
          series: [{ nome: 'alunos', valores: [30, 20, 60, 40] }],
          passo: 10,
          max: 80,
          unidade: 'alunos',
        },
        painel: { titulo: 'As oficinas', linhas: ['Olhe o gráfico pronto', 'antes de responder.'] },
        depois: {
          pergunta: 'Qual frase esses dados garantem?',
          cartas: [
            'Todos gostam mais de robótica',
            'Robótica tem o dobro de alunos de teatro',
            'O xadrez vai acabar no ano que vem',
          ],
        },
        plano: ['Montar o gráfico', 'Escolher a frase'],
      },
      solution: {
        acerto: 'As colunas estão certas.',
        depois: {
          certa: 1,
          porques: [
            'Os outros alunos escolheram outra oficina. Os dados não dizem todos.',
            '',
            'O gráfico mostra este ano. Ele não diz o que vai acontecer.',
          ],
        },
        explanation:
          'Isso! 60 é o dobro de 30. O gráfico mostra, e a frase só conta o que ele mostra.',
      },
    }),
  ],
  44: [
    novo9({
      prompt: 'De manhã fazia 17 °C. À tarde, 31 °C. Leve o termômetro até a tarde.',
      hints: ['Suba de 5 em 5 e depois de 1 em 1.'],
      rever: 'No vídeo: quanto mais alto o vermelho, mais quente está.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'reta',
            min: 0,
            max: 40,
            marcas: 10,
            inicio: 17,
            alvo: 31,
            saltos: [1, 5],
            mostraAlvo: false,
            desenho: 'termometro',
            pontos: [{ valor: 17, nome: 'de manhã' }],
          },
        },
        painel: { titulo: 'O dia', linhas: ['Subiu [] graus.'] },
        lacunas: [{ max: 2 }],
        pede: 'Quantos graus subiu da manhã para a tarde?',
        plano: ['Marcar a tarde', 'Achar a diferença'],
      },
      solution: {
        acerto: 'O termômetro marca 31 °C.',
        registro: [
          {
            certo: 14,
            erros: [
              { valor: 48, fala: 'A pergunta é quanto subiu: tire, não some.' },
              { valor: 31, fala: '31 é a temperatura da tarde. Quanto ela subiu desde a manhã?' },
            ],
            outro: 'Conte de 17 até 31.',
          },
        ],
        explanation: 'Isso! De 17 a 31 graus, subiu 14.',
      },
    }),
    novo9({
      prompt: 'Monte o gráfico da semana: a mais baixa e a mais alta de cada dia.',
      hints: ['Cada risco vale 3 graus.', 'As duas colunas de cada dia ficam lado a lado.'],
      rever: 'No vídeo: o dia que mais mudou é o que tem a maior diferença entre as duas colunas.',
      config: {
        quadro: {
          tipo: 'grafico',
          desenho: 'colunas',
          titulo: 'Temperaturas da semana',
          categorias: ['seg', 'ter', 'qua', 'qui', 'sex'],
          series: [
            { nome: 'mais baixa', valores: [18, 21, 24, 15, 18] },
            { nome: 'mais alta', valores: [27, 30, 33, 30, 24] },
          ],
          passo: 3,
          max: 36,
          unidade: '°C',
        },
        painel: { titulo: 'A semana', linhas: ['Compare as duas colunas', 'de cada dia.'] },
        depois: {
          pergunta: 'Em que dia a temperatura mais mudou?',
          cartas: ['Quarta', 'Quinta', 'Sexta'],
        },
        plano: ['Montar o gráfico', 'Achar o dia'],
      },
      solution: {
        acerto: 'O gráfico da semana está pronto.',
        depois: {
          certa: 1,
          porques: [
            'Quarta foi o dia mais quente, mas mudou só 9 graus. Olhe a diferença.',
            '',
            'Na sexta mudou só 6 graus. Olhe a distância entre as duas colunas.',
          ],
        },
        explanation: 'Quinta! De 15 a 30 graus: mudou 15, a maior diferença da semana.',
      },
    }),
  ],
  45: [
    novo9({
      prompt: 'Conte as respostas da turma. Ponha um bloco na coluna para cada voto.',
      hints: ['Risque cada resposta depois de contar.'],
      rever: 'No vídeo: anote cada resposta uma vez só.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'pesquisa',
            categorias: [
              { texto: 'morango' },
              { texto: 'uva' },
              { texto: 'coco' },
              { texto: 'manga' },
            ],
            respostas: [0, 1, 0, 3, 2, 0, 1, 0, 3, 0, 2, 1, 0, 3, 1, 0],
          },
        },
        painel: {
          titulo: 'O sabor preferido',
          linhas: ['Responderam:', '[] crianças'],
        },
        lacunas: [{ max: 2 }],
        pede: 'Quantas crianças responderam ao todo?',
        plano: ['Contar as respostas', 'Achar o total'],
      },
      solution: {
        acerto: 'Cada resposta foi contada uma vez.',
        registro: [{ certo: 16, outro: 'Some os votos dos quatro sabores.' }],
        explanation: 'Isso! 7 + 4 + 2 + 3 = 16 crianças.',
      },
    }),
    novo9({
      prompt: 'Monte o gráfico com os votos da turma.',
      hints: ['Suba cada coluna até o número da tabela.'],
      rever: 'No vídeo: colunas para comparar, e linha para o que muda com o tempo.',
      config: {
        quadro: {
          tipo: 'grafico',
          desenho: 'colunas',
          titulo: 'O sabor preferido',
          categorias: ['morango', 'uva', 'coco', 'manga'],
          series: [{ nome: 'votos', valores: [7, 4, 2, 3] }],
          passo: 1,
          max: 8,
          unidade: 'votos',
        },
        painel: { titulo: 'O gráfico', linhas: ['Queremos comparar', 'os quatro sabores.'] },
        antes: {
          pergunta: 'Para comparar os sabores, qual gráfico ajuda mais?',
          cartas: ['De linha', 'De colunas'],
        },
        plano: ['Escolher o gráfico', 'Montar as colunas'],
      },
      solution: {
        antes: {
          certa: 1,
          porques: [
            'A linha mostra o que muda com o tempo. Aqui são quatro sabores para comparar.',
            'Isso! Com colunas, a mais alta aparece logo. Agora monte o gráfico.',
          ],
        },
        acerto: 'O gráfico está pronto.',
        explanation: 'Pronto! De longe já dá para ver qual sabor ganhou.',
      },
    }),
    novo9({
      nome: CRIE_O_SEU,
      prompt: 'Monte a frase que conta o que a pesquisa descobriu.',
      hints: ['Olhe o gráfico: que sabor teve mais votos? Quantos?'],
      rever: 'No vídeo: a conclusão diz quem respondeu e o que os números mostram.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'problema',
            partes: [
              { texto: 'Perguntamos o sabor preferido a' },
              { opcoes: ['16 crianças da turma', 'todas as crianças do Brasil'] },
              { texto: 'e o mais votado foi' },
              { opcoes: ['uva', 'morango', 'manga'] },
              { texto: ', com' },
              { opcoes: ['4 votos', '7 votos', '16 votos'] },
            ],
          },
        },
        painel: {
          titulo: 'Os votos',
          linhas: ['morango: 7', 'uva: 4', 'manga: 3', 'coco: 2'],
        },
        depois: {
          pergunta: 'Dá para dizer que morango é o preferido do Brasil inteiro?',
          cartas: [
            'Dá, porque ele ganhou',
            'Não dá: ouvimos só uma turma',
            'Dá, porque o gráfico mostra',
          ],
        },
        plano: ['Montar a conclusão', 'Pensar em quem ouviu'],
      },
      solution: {
        aceita: [[0], [1], [1]],
        porItem: [
          'Quem respondeu foi só a turma. O Brasil tem muito mais crianças.',
          'Olhe a lista: que sabor teve mais votos?',
          'Veja na lista quantos votos o sabor que ganhou recebeu.',
        ],
        acerto: 'A frase diz o que os números mostram.',
        depois: {
          certa: 1,
          porques: [
            'Ele ganhou nesta turma. E as crianças que ninguém ouviu?',
            '',
            'O gráfico mostra 16 crianças. O Brasil tem muito mais.',
          ],
        },
        explanation: 'Isso! Uma boa conclusão diz só o que a pesquisa mostrou.',
      },
    }),
  ],
}
