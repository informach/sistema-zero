import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 1 do curso do Explorador (arquivo do agente deste grupo),
 * com as falas, os números e os porquês dos protótipos do canvas de 17/12/2026: `E01-Casas`,
 * `E02-Saltos`, `E03-Vistas` e `E04-Barras`.
 */
export const X1_AULAS: AulasFaiscaDoGrupo = {
  // E01 · As casas do número
  1: [
    {
      prompt: 'Leve cada cartão para a sua casa. Conte as placas, as barras e os cubinhos.',
      hints: [
        'Conte as placas: é o algarismo das centenas. Depois as barras e os cubinhos.',
        'Toque num cartão e depois na casa.',
      ],
      rever:
        'No vídeo: 5 centenas, 3 dezenas e 2 unidades. 5 vezes 100, mais 3 vezes 10, mais 2: 532.',
      config: { mechanic: 'aula_exp_casas', momento: 1, cartas: [2, 5, 3], material: [5, 3, 2] },
      solution: {
        mechanic: 'aula_exp_casas',
        numero: 532,
        explanation: 'Isso! Cinco centenas, três dezenas e duas unidades: 532.',
      },
    },
    {
      prompt: 'Agora sem peças: forme o maior número com 0, 4 e 5.',
      hints: ['A casa das centenas vale mais. Comece por ela.', 'O zero não pode ficar na frente.'],
      rever: 'No vídeo: relacione cada algarismo ao valor da casa que ele ocupa.',
      config: { mechanic: 'aula_exp_casas', momento: 2, cartas: [4, 0, 5] },
      solution: {
        mechanic: 'aula_exp_casas',
        numero: 540,
        explanation: '540 é o maior. A maior casa ficou com o maior cartão.',
      },
    },
  ],
  // E02 · Os saltos da sequência
  2: [
    {
      prompt: 'O sapo está no 5. Toque em +3 ou arraste o sapo para onde ele chega.',
      hints: [
        'Toque em +3. O sapo pula três casas de cada vez.',
        'Do 1º ao 4º termo são 3 saltos: conte os arcos.',
      ],
      rever: 'No vídeo: começa em 5 e aumenta de 3 em 3. Três saltos: 5 mais 3 vezes 3 é 14.',
      config: {
        mechanic: 'aula_exp_saltos',
        momento: 1,
        inicio: 5,
        salto: 3,
        termos: 4,
        ate: 20,
        cartas: [12, 14, 17],
      },
      solution: {
        mechanic: 'aula_exp_saltos',
        termo: 14,
        whys: [
          { value: 17, text: 'Do 1º ao 4º termo são 3 saltos, não 4.' },
          { value: 12, text: 'Conte os saltos no desenho.' },
        ],
        proximo: 'Chegou no 14. Qual é o quarto termo?',
        explanation: 'Isso! 5, 8, 11, 14. Três saltos de 3: o quarto termo é 14.',
      },
    },
    {
      prompt: 'Estrela, círculo, quadrado... Toque no bloco que se repete.',
      hints: [
        'Toque nas três primeiras figuras: estrela, círculo, quadrado.',
        'Olhe onde fica o quadrado: 3, 6, 9. O 30 também é de 3 em 3.',
      ],
      rever: 'No vídeo: olhe a parte que recomeça. Eu marco cada grupo para acompanhar a regra.',
      config: {
        mechanic: 'aula_exp_saltos',
        momento: 2,
        bloco: ['estrela', 'circulo', 'quadrado'],
        mostra: 9,
        posicao: 30,
      },
      solution: {
        mechanic: 'aula_exp_saltos',
        figura: 'quadrado',
        porques: [
          { figura: 'estrela', text: 'Estrela começa o bloco. O 30 fecha o 10º bloco.' },
          { figura: 'circulo', text: 'Círculo fica no meio do bloco.' },
        ],
        proximo: 'Os quadrados estão nas posições 3, 6 e 9: elas fecham cada bloco.',
        explanation: 'Quadrado! O 30 fecha um bloco, como o 3, o 6 e o 9.',
      },
    },
  ],
  // E03 · As vistas do bloco
  3: [
    {
      prompt:
        'O bloco tem duas camadas. Em cada uma há 2 filas de 5 cubinhos. Quantos cubinhos tem uma camada?',
      hints: [
        'Toque em "de cima" para ver uma camada. Depois "de frente".',
        'Uma camada tem 5 por 2. Quantas camadas o bloco tem?',
      ],
      rever:
        'No vídeo: cada camada tem 2 filas de 5 cubinhos. São 10 em cada camada e 20 no bloco todo.',
      config: {
        mechanic: 'aula_exp_vistas',
        momento: 1,
        bloco: [5, 2, 2],
        camada: [7, 10, 12],
        cartas: [10, 14, 20],
      },
      solution: {
        mechanic: 'aula_exp_vistas',
        camada: 10,
        total: 20,
        whys: [
          {
            value: 14,
            text: 'Você contou só as faces que aparecem. Tem cubinho escondido atrás.',
          },
          { value: 10, text: 'Essa é uma camada só. Olhe de frente: são duas camadas.' },
        ],
        proximo: 'Isso! Uma camada tem 10. E o bloco todo?',
        explanation: 'Isso! Duas camadas de 10: o bloco tem 20 cubinhos.',
      },
    },
    {
      prompt: 'Três colunas: 4, 5 e 6 cubinhos de altura. Quantos cubinhos há ao todo?',
      hints: [
        'Toque em "de frente" e toque em cada coluna para contar.',
        'Some as três colunas: 4, 5 e 6.',
      ],
      rever: 'No vídeo: quando olhamos de cima ou do lado, aparecem outras informações.',
      config: {
        mechanic: 'aula_exp_vistas',
        momento: 2,
        colunas: [4, 5, 6],
        cartas: [3, 6, 15, 18],
      },
      solution: {
        mechanic: 'aula_exp_vistas',
        total: 15,
        whys: [
          { value: 6, text: '6 é a coluna mais alta.' },
          { value: 18, text: 'Nem todas têm 6. Some cada coluna.' },
          { value: 3, text: 'De cima você só vê o topo.' },
        ],
        explanation: '4 mais 5 mais 6: 15 cubinhos!',
      },
    },
  ],
  // E04 · A barra da história
  4: [
    {
      prompt: 'A barra de cima tem 8. Leve a barra de 5 para o começo do trilho.',
      hints: [
        'Ponha a barra de 5 no começo. Depois veja quanto falta até o fim.',
        'A barra que completa enche o trilho até o 8, sem passar.',
      ],
      rever: 'No vídeo: 5 mais um número escondido é igual a 8. 8 menos 5 é igual a 3.',
      config: { mechanic: 'aula_exp_barras', momento: 1, total: 8, parte: 5, pecas: [2, 3, 4] },
      solution: {
        mechanic: 'aula_exp_barras',
        resposta: 3,
        whys: [
          { value: 4, text: 'Passou do 8.' },
          { value: 2, text: 'Ficou espaço vazio.' },
        ],
        explanation: 'Isso! 5 mais 3 é igual a 8. O número escondido é 3.',
      },
    },
    {
      prompt: 'Duas peças iguais e mais 4 somam 12. Tire as 4 unidades.',
      hints: [
        'Primeiro tire o 4. Depois procure duas peças iguais que encham o 8.',
        'Duas peças iguais enchem o 8 certinho, sem passar e sem sobrar.',
      ],
      rever:
        'No vídeo: uma barra mostra uma quantidade. As barras alinhadas mostram a parte que sobra.',
      config: {
        mechanic: 'aula_exp_barras',
        momento: 2,
        total: 12,
        iguais: 2,
        extra: 4,
        cartas: [3, 4, 5],
      },
      solution: {
        mechanic: 'aula_exp_barras',
        resposta: 4,
        whys: [
          { value: 5, text: 'Duas de 5 dá 10.' },
          { value: 3, text: 'Duas de 3 dá 6, sobra espaço.' },
        ],
        explanation: 'Cada peça vale 4: 4 + 4 + 4 = 12.',
      },
    },
  ],
}
