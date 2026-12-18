import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 2 do curso do Construtor (aulas 6–10; arquivo do agente
 * deste grupo), com as falas, os números e os porquês dos protótipos do canvas de 18/12/2026:
 * `C06-Montar`, `C07-Giros`, `C08-Area`, `C09-Tabela` e `C10-Caminhos` (tema B, verde).
 */
const TEMA = '#0b7a54'
const SOME_ENTRADAS = 'Some as duas entradas: a de baixo e a da esquerda.'

export const K2_AULAS: AulasFaiscaDoGrupo = {
  // C06 · Montar sem perder nada (base E03 + dominós)
  6: [
    {
      prompt: 'Um bloco de 6, por 2, por 2. Quantos cubinhos tem uma camada? Use as vistas.',
      hints: ['Toque em "de cima" para ver uma camada. Depois veja de frente.'],
      rever: 'No vídeo: um bloco de 6, por 2, por 2. São duas camadas com 12 cubos: 24.',
      config: {
        mechanic: 'aula_con_montar',
        momento: 1,
        bloco: [6, 2, 2],
        registro: [2, 2],
        plano: ['Uma camada', 'Quantas camadas', 'O bloco todo'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_montar',
        lacunas: [
          {
            certo: 12,
            erros: [
              { valor: 24, fala: 'Isso é o bloco todo. Uma camada é o que se vê de cima.' },
              { valor: 8, fala: '6 + 2 soma os lados. Conte os quadradinhos de cima.' },
            ],
            outro: 'Veja de cima e conte os quadradinhos.',
          },
          {
            certo: 24,
            erros: [
              { valor: 12, fala: 'Essa é uma camada só. Olhe de frente: são duas.' },
              { valor: 16, fala: 'Você contou só as faces que aparecem. Tem cubinho escondido.' },
              { valor: 20, fala: 'Você contou só as faces que aparecem. Tem cubinho escondido.' },
            ],
            outro: 'Junte as duas camadas de 12.',
          },
        ],
        proximos: ['Isso! Uma camada tem 12. Quantas camadas há? Veja de frente.'],
        explanation: 'Isso! Duas camadas de 12: o bloco tem 24 cubinhos.',
      },
    },
    {
      prompt: 'Cubra o tabuleiro 4 por 6 com dominós. Toque numa casa para pôr uma peça.',
      hints: ['Toque numa casa para pôr um dominó. Use girar para pôr em pé.'],
      rever: 'No vídeo: 4 vezes 6 é igual a 24 quadradinhos; 24 dividido por 2 é igual a 12 peças.',
      config: {
        mechanic: 'aula_con_montar',
        momento: 2,
        tabuleiro: [4, 6],
        registro: [2],
        plano: ['Cobrir sem buraco', 'Contar os dominós'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_montar',
        lacunas: [
          {
            certo: 12,
            erros: [{ valor: 24, fala: '24 são os quadradinhos. Cada dominó cobre 2.' }],
            outro: 'Conte as peças no tabuleiro, uma por uma.',
          },
        ],
        explanation: '12 dominós cobrem os 24 quadradinhos. Girar não muda o tamanho da peça.',
      },
    },
  ],
  // C07 · A roda que gira (nova)
  7: [
    {
      prompt: 'A roda gira um quarto a cada passo. Dê 12 passos com o botão +1 quarto.',
      hints: ['Gire de quarto em quarto. A cada 4 passos, a seta volta para cima.'],
      rever:
        'No vídeo: a cada passo, a roda avança um quarto de volta. Depois de 12 passos, tire as voltas de 4.',
      config: {
        mechanic: 'aula_con_giros',
        momento: 1,
        alvo: 12,
        registro: [2, 2],
        plano: ['Uma volta tem 4', 'Tirar voltas', 'O que sobra'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_giros',
        lacunas: [
          {
            certo: 3,
            erros: [
              { valor: 12, fala: '12 são os passos. Cada 4 passos fazem uma volta.' },
              { valor: 4, fala: '4 são os quartos de uma volta. Conte as voltas.' },
            ],
            outro: 'Conte os grupos de 4 passos: cada grupo é uma volta.',
          },
          {
            certo: 0,
            erros: [
              { valor: 12, fala: 'Cada 4 quartos é uma volta e a roda volta ao início.' },
              { valor: 4, fala: '4 quartos fecham mais uma volta. Sobra algum passo?' },
            ],
            outro: 'Olhe os grupos: depois de 3 voltas, sobra algum passo?',
          },
        ],
        proximos: [
          'Isso, 3 voltas. E quantos quartos sobram depois delas?',
          'Sobram 0 quartos. Para onde a seta aponta?',
        ],
        direcao: 0,
        explanation: 'Isso! 12 passos = 3 voltas + 0 quartos. A seta volta para cima.',
      },
    },
    {
      prompt: 'Agora são 14 passos. Gire a roda. Pode usar +1 volta.',
      hints: ['Tire as voltas de 4. Quantos passos ficam fora delas?'],
      rever: 'No vídeo: quatro quartos de volta completam uma volta.',
      config: {
        mechanic: 'aula_con_giros',
        momento: 2,
        alvo: 14,
        registro: [2],
        plano: ['Uma volta tem 4', 'Tirar voltas', 'O que sobra'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_giros',
        lacunas: [
          {
            certo: 2,
            erros: [
              { valor: 14, fala: 'Cada 4 quartos é uma volta e a roda volta ao início.' },
              { valor: 3, fala: '3 são as voltas inteiras. A pergunta é o que sobra.' },
              { valor: 4, fala: '4 quartos já fecham uma volta. Conte o que sobra.' },
            ],
            outro: 'Tire as voltas de 4. Conte os passos que ficam fora delas.',
          },
        ],
        explanation: 'Isso! 14 passos = 3 voltas + 2 quartos. Sobram 2 quartos.',
      },
    },
  ],
  // C08 · Tirar um pedaço (base E11, momento 2)
  8: [
    {
      prompt: 'Quantos quadradinhos tem o retângulo todo, de 5 por 7? Complete o registro.',
      hints: ['Conte uma linha: 7. Quantas linhas de 7 há?'],
      rever: 'No vídeo: de um retângulo 5 por 7, tira-se um 3 por 2. Área total, menos o pedaço.',
      config: {
        mechanic: 'aula_con_area',
        momento: 1,
        colunas: 7,
        linhas: 5,
        pedaco: { x: 4, y: 0, w: 3, h: 2 },
        contas: ['total', 'sobra'],
        registro: [2, 2],
        plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
        tema: TEMA,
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
            erros: [{ valor: 35, fala: '35 era antes de tirar.' }],
            outro: 'Confira: 35 menos os 6 quadradinhos do pedaço.',
          },
        ],
        proximos: ['Isso, 35! Agora tire o pedaço: arraste para fora ou toque nele.'],
        diminui: 'Tirar diminui. O pedaço saiu do retângulo.',
        explanation: 'Isso! A área toda é 35. Tirando 6, sobram 29 quadradinhos.',
      },
    },
    {
      prompt: 'Agora 7 por 6, tirando um pedaço de 3 por 2. Tire o pedaço e diga quanto sobra.',
      hints: ['Primeiro a área toda, depois tire o pedaço.'],
      rever: 'No vídeo: área total, menos a área do pedaço que saiu.',
      config: {
        mechanic: 'aula_con_area',
        momento: 2,
        colunas: 7,
        linhas: 6,
        pedaco: { x: 4, y: 0, w: 3, h: 2 },
        contas: ['sobra'],
        registro: [2],
        plano: ['Área toda', 'Tirar o pedaço', 'O que sobra'],
        tema: TEMA,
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
      },
    },
  ],
  // C09 · A tabela dos pares (base E07)
  9: [
    {
      prompt: 'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
      hints: ['Toque num símbolo: ele testa cada moldura. Depois troque o símbolo.'],
      rever: 'No vídeo: 2 símbolos e 5 molduras. Conte todos os pares e tire o proibido.',
      config: {
        mechanic: 'aula_con_tabela',
        momento: 1,
        simbolos: ['estrela', 'lua'],
        molduras: ['circulo', 'quadrado', 'triangulo', 'losango', 'hexagono'],
        proibido: [1, 2],
        contas: ['todos', 'podem'],
        registro: [2, 2],
        plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_tabela',
        lacunas: [
          {
            certo: 10,
            erros: [
              {
                valor: 7,
                fala: '2 mais 5 conta as peças, não os pares. Cada linha tem 5 casas.',
              },
              {
                valor: 9,
                fala: '9 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
              },
            ],
            outro: 'Conte as casas: 2 linhas de 5.',
          },
          {
            certo: 9,
            erros: [
              { valor: 10, fala: '10 conta o proibido também. Tire ele.' },
              { valor: 8, fala: 'Só um par é proibido. Tire só ele.' },
            ],
            outro: 'Confira: 10 menos o par proibido.',
          },
        ],
        proximos: ['Isso, 10 pares ao todo. Agora tire o proibido: 10 − 1.'],
        explanation: 'Isso! 10 pares ao todo, menos 1 proibido: 9.',
      },
    },
    {
      prompt: 'Agora 4 símbolos e 4 molduras. Um par é proibido. Faça a tabela.',
      hints: ['Conte a tabela toda e tire só o proibido.'],
      rever: 'No vídeo: conte todos os pares e retire só o proibido.',
      config: {
        mechanic: 'aula_con_tabela',
        momento: 2,
        simbolos: ['estrela', 'lua', 'coracao', 'gota'],
        molduras: ['circulo', 'quadrado', 'triangulo', 'losango'],
        proibido: [2, 1],
        contas: ['podem'],
        registro: [2],
        plano: ['Todos os pares', 'Tirar o proibido', 'Contar'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_tabela',
        lacunas: [
          {
            certo: 15,
            erros: [
              { valor: 16, fala: '16 é a tabela toda. Um par é proibido.' },
              { valor: 8, fala: '4 mais 4 conta as peças, não os pares.' },
            ],
            outro: 'Conte os pares de cada linha e some.',
          },
        ],
        explanation: 'Isso! 16 pares na tabela, menos o proibido: 15.',
      },
    },
  ],
  // C10 · O mapa dos caminhos (base E10 + mapa de somas)
  10: [
    {
      prompt:
        'Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima.',
      hints: ['Some o número de baixo com o da esquerda.'],
      rever:
        'No vídeo: ponha 1 no ponto inicial e, em cada encontro, some as contagens das entradas.',
      config: {
        mechanic: 'aula_con_caminhos',
        momento: 1,
        direita: 3,
        cima: 2,
        caminho: true,
        dados: [
          [1, 1],
          [2, 1],
          [1, 2],
        ],
        toque: [],
        pontos: [
          [3, 1],
          [2, 2],
          [3, 2],
        ],
        registro: [2, 2, 2],
        plano: ['Um caminho', 'Somar as entradas', 'Chegar à estrela'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_caminhos',
        lacunas: [
          { certo: 4, outro: SOME_ENTRADAS },
          { certo: 6, outro: SOME_ENTRADAS },
          { certo: 10, outro: SOME_ENTRADAS },
        ],
        explanation: 'Isso! 10 caminhos chegam à estrela: 3 para a direita e 2 para cima.',
      },
    },
    {
      prompt:
        'Agora 4 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar.',
      hints: ['Some o número de baixo com o da esquerda.'],
      rever: 'No vídeo: em cada encontro, some as contagens das entradas possíveis.',
      config: {
        mechanic: 'aula_con_caminhos',
        momento: 2,
        direita: 4,
        cima: 2,
        dados: [],
        toque: [
          [1, 1],
          [2, 1],
          [3, 1],
          [4, 1],
        ],
        pontos: [
          [1, 2],
          [2, 2],
          [3, 2],
          [4, 2],
        ],
        registro: [2, 2, 2, 2],
        plano: ['Somar as entradas', 'Chegar à estrela'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_caminhos',
        lacunas: [
          { certo: 3, outro: SOME_ENTRADAS },
          { certo: 6, outro: SOME_ENTRADAS },
          { certo: 10, outro: SOME_ENTRADAS },
          {
            certo: 15,
            erros: [{ valor: 6, fala: '6 é só para 2 e 2. Continue somando até a estrela.' }],
            outro: SOME_ENTRADAS,
          },
        ],
        explanation: 'Isso! 15 caminhos chegam à estrela.',
      },
    },
  ],
}
