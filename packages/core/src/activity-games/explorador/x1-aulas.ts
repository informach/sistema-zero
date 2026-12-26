import { rodadaDoAno } from './ano-rodadas'
import { type AulasExploradorDoGrupo, DESAFIO } from './aulas-tipos'

/**
 * Os momentos de cada aula do grupo 1 do curso do Explorador (arquivo do agente deste grupo),
 * com as falas, os números e os porquês dos protótipos do canvas de 17/12/2026: `E01-Casas`,
 * `E02-Saltos`, `E03-Vistas` e `E04-Barras`.
 */
export const X1_AULAS: AulasExploradorDoGrupo = {
  // E01 · As casas do número
  1: [
    {
      prompt: 'Que número o material mostra? Leve cada cartão para a sua casa.',
      hints: [
        'Conte as placas: é o algarismo das centenas. Depois as barras e os cubinhos.',
        'Toque num cartão e depois na casa.',
      ],
      rever: 'No vídeo: cada placa vale cem, cada barra vale dez e cada cubinho vale um.',
      config: { mechanic: 'aula_exp_casas', momento: 1, cartas: [2, 5, 3], material: [5, 3, 2] },
      solution: {
        mechanic: 'aula_exp_casas',
        numero: 532,
        explanation: 'Isso! Cinco centenas, três dezenas e duas unidades: 532.',
      },
    },
    {
      prompt: 'Agora sem material. Forme o maior número com estes três cartões.',
      hints: ['A casa das centenas vale mais. Comece por ela.', 'O zero não pode ficar na frente.'],
      rever: 'No vídeo: para fazer o maior número, o cartão maior vai para a casa que vale mais.',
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
      prompt: 'Leve o sapo até o 4º número: toque em +3 a cada pulo.',
      hints: [
        'Toque em +3. O sapo pula três casas de cada vez.',
        'Quantos pulos cabem do 1º ao 4º número? Conte os arcos.',
      ],
      rever: 'No vídeo: entre quatro números cabem três pulos, sempre um a menos.',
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
          { value: 17, text: '17 é um pulo a mais. Conte os arcos do 1º ao 4º número.' },
          { value: 12, text: 'O sapo não pousou no 12. Olhe as casas onde ele pousou.' },
        ],
        proximo: 'O sapo chegou. Em que número ele está?',
        explanation: 'Isso! 5, 8, 11, 14. Três saltos de 3: o quarto termo é 14.',
      },
    },
    {
      prompt: 'Que figuras formam o bloco que se repete? Toque nelas.',
      hints: [
        'Toque nas figuras do começo, até o bloco recomeçar.',
        'Olhe o número em cima de cada figura que fecha um bloco. Que conta eles seguem?',
      ],
      rever:
        'No vídeo: contando de três em três: três, seis, nove, doze. O doze também fecha um bloco.',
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
          {
            figura: 'estrela',
            text: 'A estrela começa cada bloco: 1, 4, 7... O 30 não está nessa conta.',
          },
          {
            figura: 'circulo',
            text: 'O círculo fica no meio do bloco: 2, 5, 8... O 30 não está nessa conta.',
          },
        ],
        proximo: 'Isso, esse é o bloco. Qual figura fica no lugar 30?',
        explanation: 'Quadrado! O 30 fecha um bloco, como o 3, o 6 e o 9.',
      },
    },
  ],
  // E03 · As vistas do bloco
  3: [
    {
      prompt: 'Quantos cubinhos tem uma camada do bloco?',
      hints: [
        'Toque em "de cima": você vê uma camada inteira. Conte os cubinhos.',
        'Depois toque em "de frente": quantas camadas o bloco tem?',
      ],
      rever: 'No vídeo: contando por camadas, nenhum bloquinho escondido fica de fora.',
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
          { value: 10, text: 'Essa é uma camada só. Olhe de frente: quantas camadas há?' },
        ],
        proximo: 'Isso! Uma camada tem 10. E o bloco todo?',
        explanation: 'Isso! Duas camadas de 10: o bloco tem 20 cubinhos.',
      },
    },
    {
      prompt: 'Quantos cubinhos há nas três colunas juntas?',
      hints: [
        'Toque em "de frente" e toque em cada coluna para contar.',
        'Conte cada coluna de baixo para cima. Depois junte as três.',
      ],
      rever: 'No vídeo: cada torre tem a sua: não dá para contar todas como se fossem a mais alta.',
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
          { value: 6, text: '6 é só a coluna mais alta. E as outras?' },
          { value: 18, text: 'Nem todas têm 6. Conte cada coluna.' },
          { value: 3, text: 'De cima você só vê o topo. Olhe de frente.' },
        ],
        explanation: '4 mais 5 mais 6: 15 cubinhos!',
      },
    },
  ],
  // E04 · A barra da história
  4: [
    {
      prompt: 'Toque na barra azul de 5 para encaixar no trilho.',
      hints: [
        'Ponha a barra de 5 no começo. Depois veja quanto falta até o fim.',
        'A barra que completa enche o trilho até o fim, sem passar.',
      ],
      rever: 'No vídeo: repare no pedaço vazio no fim da barra de baixo. É ele que falta.',
      config: { mechanic: 'aula_exp_barras', momento: 1, total: 8, parte: 5, pecas: [2, 3, 4] },
      solution: {
        mechanic: 'aula_exp_barras',
        resposta: 3,
        whys: [
          { value: 4, text: 'Passou do fim do trilho.' },
          { value: 2, text: 'Ficou espaço vazio.' },
        ],
        explanation: 'Isso! 5 mais 3 é igual a 8. O número escondido é 3.',
      },
    },
    {
      prompt: 'Toque no 4 azul para tirar as quatro unidades soltas.',
      hints: [
        'Depois de tirar o 4, olhe o espaço que sobra para as duas peças.',
        'As duas peças iguais enchem o que sobrou, sem passar e sem sobrar.',
      ],
      rever:
        'No vídeo: primeiro eu tiro as três soltas. Dez repartido igual em dois: cinco e cinco.',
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
          { value: 5, text: 'Duas peças de 5 passam do fim do trilho.' },
          { value: 3, text: 'Duas peças de 3 deixam espaço vazio.' },
        ],
        explanation: 'Cada peça vale 4: 4 + 4 + 4 = 12.',
      },
    },
    // Pergunta clássica do Canguru: passar gente numa corrida.
    {
      nome: DESAFIO,
      prompt:
        'A Debinha está em oitavo na corrida. Ela passa três crianças. Use as setas para mostrar onde ela ficou.',
      hints: [
        'Do oitavo para o sétimo, o número diminui. Toque na seta para a esquerda.',
        'Cada risquinho vale um lugar. Volte um lugar para cada criança que a Debinha passou.',
      ],
      rever: 'No vídeo: do seis até o nove: sete, oito, nove.',
      ...rodadaDoAno(
        {
          tipo: 'reta',
          min: 1,
          max: 8,
          marcas: 1,
          inicio: 8,
          alvo: 5,
          saltos: [1],
          mostraAlvo: false,
        },
        'Isso! Do oitavo ao quinto, a Debinha passou três crianças. Na frente dela ficaram quatro.',
        {
          depois: 'A Debinha ficou em 5º lugar. Quantas crianças ainda estão na frente dela?',
          cartas: [
            ['3', 'Três são as que ela passou. Olhe os lugares antes do 5º.'],
            ['4', ''],
            ['5', 'O 5º lugar é o dela. Conte só quem está antes.'],
          ],
        },
      ),
    },
  ],
}
