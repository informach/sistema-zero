import {
  type CenaDecisao,
  cenaDecisao,
  type FaiscaGameConfigOf,
} from '@sistemazero/core/activity-games'
import { aponta, type RoteiroDaDemonstracao, type RoteirosPorMecanica, toca } from './tipos'

/** A mesma feirinha da rodada (barracas, lista ou troca-troca), com outras coisas à venda. */
function feirinha(config: FaiscaGameConfigOf<'mercado'>): FaiscaGameConfigOf<'mercado'> {
  if (config.goal === 'sobrar')
    return {
      ...config,
      coins: 4,
      items: [
        { id: 'pipa-sol', product: 'pipa', price: 3, stall: 'sol' },
        { id: 'pipa-lua', product: 'pipa', price: 1, stall: 'lua' },
      ],
      order: ['pipa'],
    }
  return {
    ...config,
    coins: 3,
    items: [
      { id: 'pipa', product: 'pipa', price: config.goal === 'contar' ? 1 : 2 },
      { id: 'bola', product: 'bola', price: 1 },
    ],
    ...(config.order ? { order: ['bola'] } : {}),
    ...(config.pick ? { pick: 1 } : {}),
    ...(config.options ? { options: [1, 2, 3] } : {}),
  }
}

type Plano = FaiscaGameConfigOf<'planejamento'>
type Etapa = Plano['steps'][number]
const opcao = (
  icon: Etapa['scene'][number]['icon'],
  label: string,
  value: number,
  effect = label,
) => ({
  pieces: [{ icon, value }],
  label,
  effect,
  speech: effect,
})

/** As feirinhas em etapas: uma etapa só, com outras coisas à venda. */
function doPlano(config: Plano): RoteiroDaDemonstracao {
  const com = (etapa: Pick<Etapa, 'scene' | 'options'> & { coins?: number }): Plano => ({
    mechanic: 'planejamento',
    steps: [{ mode: config.steps[0]?.mode ?? 'escolha', ask: 'Veja como joga.', ...etapa }],
  })
  switch (config.steps[0]?.mode) {
    case 'cesta':
    case 'plano':
      return {
        exemplo: com({
          scene: [],
          coins: 5,
          options: [opcao('carrinho', 'Carrinho', 3), opcao('pao', 'Pão', 2)],
        }),
        passos: [
          toca(/^Pão/, 'Toque no que você quer. Vai para a cesta!'),
          toca(/^Devolver/, 'Mudou de ideia? Toque nele e ele volta.'),
        ],
      }
    case 'dividir':
      return {
        exemplo: com({ scene: [], coins: 4, options: [opcao('sorvete', 'Sorvete', 3)] }),
        passos: [
          toca('Moeda 1', 'Toque na moeda. Ela vai para o espaço vazio!'),
          toca('Moeda 1', 'Toque em outra: vai mais uma.'),
        ],
      }
    case 'transferir':
      return {
        exemplo: com({
          scene: [{ icon: 'maca' }],
          options: [opcao('cesta', 'Cesta', 0), opcao('bau', 'Caixa', 0)],
        }),
        passos: [
          toca(/^Debinha/, 'Toque no que a Debinha tem.'),
          toca(/Cesta/, 'Depois, toque no lugar. Foi para lá!'),
        ],
      }
    case 'comparar':
      return {
        exemplo: com({
          scene: [{ icon: 'carteira', value: 4 }],
          options: [opcao('bola', 'Bola', 3, 'Sobra 1'), opcao('pipa', 'Pipa', 2, 'Sobram 2')],
        }),
        passos: [
          toca(/Bola/, 'Toque em um e veja o que acontece.'),
          toca(/Pipa/, 'Agora teste o outro. Depois, escolha!'),
        ],
      }
    case 'prever':
      return {
        exemplo: com({
          scene: [{ icon: 'cofrinho', value: 1 }],
          options: [opcao('moeda', 'Uma', 1), opcao('moeda', 'Duas', 2)],
        }),
        passos: [toca(/Uma/, 'Toque no seu palpite. Depois, vamos contar!')],
      }
    default:
      return {
        exemplo: com({
          scene: [{ icon: 'relogio' }],
          options: [opcao('banana', 'Banana', 1), opcao('bolo', 'Bolo', 3)],
        }),
        passos: [toca(/Banana/, 'Toque na figura que você escolheu.')],
      }
  }
}

/**
 * As mesas do nível avançado vêm prontas do servidor (só o jogo e a rodada): a mão faz um gesto só,
 * que não decide a resposta.
 */
function daDecisao(cena: CenaDecisao): RoteiroDaDemonstracao['passos'] {
  switch (cena.mode) {
    case 'bag':
      return [toca(/fichas$/, 'Toque no que você quer. Vai para a cesta!')]
    case 'split':
      return [
        toca(/^Carteira/, 'Toque na carteira.'),
        toca(/0 de \d/, 'Depois, no lugar. Entra uma ficha!'),
      ]
    case 'pay':
      return [
        toca(/^Débito/, 'Toque no cartão.'),
        toca(/Pagar$/, 'Depois, no que vai pagar. As fichas saem da conta!'),
      ]
    case 'need':
      return [toca(/^Pista 1/, 'Toque para abrir a pista.')]
    case 'deal':
      return [toca(/^A.*incluir$/, 'Toque na barraca e veja o total com a entrega.')]
    case 'pack':
      return [toca(/^A.*incluir$/, 'Toque na barraca: entra um pacote no pedido.')]
    case 'goal':
      return [toca(/^Carteira/, 'Toque na carteira.'), toca(/\d de \d/, 'Depois, no cofrinho.')]
    case 'hold':
      return [toca(/Guardar 2|Avançar o tempo/, 'Toque aqui e veja o que muda.')]
    case 'time':
    case 'loan':
      return [toca(/^A.*(Testar prazo|Ver data)/, 'Toque e veja em que dia volta.')]
    case 'route':
      return [
        toca(/^Debinha/, 'Toque na ficha da Debinha.'),
        aponta(/^Governo/, 'Depois, em quem recebe.'),
      ]
    case 'path':
      return [toca(/Caminho 1|Descobrir/, 'Toque para descobrir o que acontece.')]
    case 'trade':
      return [toca(/Bolsa/, 'Toque na Bolsa e veja a troca.')]
    default:
      return [toca(/./, 'Toque para jogar.')]
  }
}

/** As demonstrações da Faísca (5–6 anos): Matemática e Educação financeira. */
export const DEMONSTRACOES_DA_FAISCA: RoteirosPorMecanica = {
  ninhos: (config) =>
    config.theme === 'filhotes'
      ? {
          exemplo: { ...config, birds: 4, nests: 2 },
          passos: [
            toca('Minhoca 1', 'Toque na minhoca.'),
            toca(/^Filhote 1/, 'Toque no filhote. Ele come!'),
          ],
        }
      : config.theme === 'carrinhos'
        ? {
            exemplo: { ...config, birds: 3, nests: 3 },
            passos: [
              toca(/^Criança 1/, 'Toque na criança.'),
              toca(/^Carrinho 1/, 'Toque no carrinho. Ela senta!'),
            ],
          }
        : {
            exemplo: { ...config, birds: 3, nests: 3 },
            passos: [
              toca('Passarinho 1', 'Toque no passarinho.'),
              toca(/^Ninho 1/, 'Toque no ninho. Ele vai para lá!'),
            ],
          },
  barquinho: (config) =>
    config.goal
      ? {
          exemplo: { ...config, start: 1, target: 4 },
          passos: [
            toca('Entra uma pessoa no andar 1', 'Toque no mais. Entra uma pessoa!'),
            aponta('Subir', 'Depois, toque aqui para subir.'),
          ],
        }
      : config.stops
        ? {
            exemplo: { ...config, start: 1, stops: [{ in: 1, out: 0 }], options: [1, 2, 3] },
            passos: [
              toca('2', 'Quantas no fim? Toque numa carta.'),
              toca('Ver a viagem', 'Toque aqui para ver a viagem.', 4200),
            ],
          }
        : {
            exemplo: {
              ...config,
              start: 1,
              moves: [{ dir: 'in', count: 1 }],
              options: [1, 2, 3],
            },
            passos: [toca('2', 'Conte os sapos e toque no número.')],
          },
  balanca: (config) =>
    config.fruits
      ? {
          exemplo: {
            ...config,
            fruits: { ...config.fruits, basket: [0, 0, 8] },
          },
          passos: [toca('Pôr no prato: maçã', 'Toque na maçã. Ela vai para o prato!')],
        }
      : config.melons
        ? {
            exemplo: { ...config, melons: { count: 1, weight: 2 }, basket: 4 },
            passos: [toca('Pôr uma maçã no prato', 'Toque na maçã. Ela vai para o prato!')],
          }
        : {
            exemplo: { ...config, left: 3, right: 1 },
            passos: [
              toca('Passar uma maçã para o prato da direita', 'Toque na maçã. Ela muda de prato!'),
            ],
          },
  colar: (config) =>
    config.train
      ? {
          exemplo: {
            ...config,
            beads: ['rosa', 'azul', 'rosa', 'azul'],
            colors: ['rosa', 'azul'],
            train: { wagons: 5, flag: 5 },
          },
          passos: [toca(/^Figura estrela/, 'Toque na figura que vem agora. Ela vai para o vagão!')],
        }
      : {
          exemplo: {
            ...config,
            colors: ['verde', 'rosa'],
            beads: ['verde', 'rosa', 'verde', 'rosa', 'verde', null, null],
          },
          passos: [toca(/^Pôr conta rosa/, 'Toque na conta que vem agora. Ela vai para o colar!')],
        },
  encaixe: (config) => ({
    exemplo: {
      ...config,
      piece: [
        [0, 0],
        [0, 1],
      ],
      holes: [
        {
          id: 'buraco',
          cells: [
            [1, 2],
            [2, 2],
          ],
        },
      ],
    },
    passos: [
      toca('Girar a peça', 'Toque aqui para girar a peça.'),
      toca('Buraco', 'Agora toque no buraco. Encaixou!'),
    ],
  }),
  caminho: (config) =>
    config.fix
      ? {
          exemplo: {
            ...config,
            home: { x: 2, y: 3 },
            rocks: [],
            given: ['right', 'down'],
            maxCommands: 2,
          },
          passos: [
            toca('Não está', 'Ele chega na casa? Não! Toque aqui.'),
            toca(/^Seta 2/, 'Agora toque na seta. Ela gira!'),
          ],
        }
      : {
          exemplo: {
            ...config,
            start: { x: 0, y: 2 },
            home: { x: 1, y: 2 },
            rocks: [],
            ...(config.waypoints ? { home: { x: 2, y: 2 } } : {}),
            ...(config.waypoints
              ? { waypoints: config.waypoints.map((ponto) => ({ ...ponto, x: 1, y: 2 })) }
              : {}),
          },
          passos: config.waypoints
            ? [
                toca('Para a direita', 'Toque na seta.'),
                toca('Para a direita', 'Toque de novo: mais um passo.'),
                toca('Voar', 'Toque aqui. O Zappy voa!', 2200),
              ]
            : [
                toca('Para a direita', 'Toque na seta.'),
                toca('Voar', 'Toque aqui. O Zappy voa!', 2000),
              ],
        },
  montagem: (config) => ({
    exemplo: {
      ...config,
      target: [
        [1, 1],
        [2, 1],
        [3, 1],
      ],
      pieces: [
        {
          id: 'verde',
          color: 'verde',
          cells: [
            [0, 0],
            [1, 0],
          ],
        },
        { id: 'laranja', color: 'laranja', cells: [[0, 0]] },
        ...(config.spare
          ? [
              {
                id: 'azul',
                color: 'azul' as const,
                cells: [
                  [0, 0],
                  [0, 1],
                  [1, 1],
                ] as [number, number][],
              },
            ]
          : []),
      ],
    },
    passos: [
      toca('Peça verde', 'Toque na peça.'),
      toca('Casa 2, 2, do contorno', 'Toque no lugar dela.'),
    ],
  }),
  medir: (config) =>
    config.fill && config.snakes
      ? {
          exemplo: {
            ...config,
            snakes: [
              { ...config.snakes[0], length: 4 },
              { ...config.snakes[1], length: 4 },
            ],
            options: [1, 2, 3],
          },
          passos: [
            toca('Pôr um bloco pequeno na fita de cima', 'Toque no bloco. Ele vai para a fita!'),
            toca('Pôr um bloco pequeno na fita de cima', 'Toque de novo: mais um bloco.'),
          ],
        }
      : {
          exemplo: {
            ...config,
            snakes: [
              { id: 'laranja', color: 'laranja', length: 4, offset: 1 },
              { id: 'verde', color: 'verde', length: 3, offset: 2 },
            ],
          },
          passos: [
            toca(
              'Levar a cobrinha laranja para a parede',
              'Toque aqui. A cobrinha encosta na parede!',
            ),
          ],
        },
  sequencia: (config) => ({
    exemplo: {
      ...config,
      cards: [
        { id: 'pintinho', picture: 'pintinho' },
        { id: 'ovos', picture: 'ovos' },
        { id: 'gato', picture: 'gato' },
      ],
      slots: 3,
    },
    passos: [
      toca('ovinhos', 'Toque num desenho.'),
      toca(/^Casinha 1/, 'Toque no número. O desenho vai para lá!'),
    ],
  }),
  pistas: (config) =>
    config.choose
      ? {
          exemplo: {
            ...config,
            monsters: [config.monsters[1], config.monsters[0], ...config.monsters.slice(2)].filter(
              (x) => x !== undefined,
            ),
          },
          passos: [toca('Tem boca?', 'Toque numa pergunta e veja a resposta.')],
        }
      : {
          exemplo: {
            ...config,
            monsters: [
              { id: 'a', color: 'rosa', eyes: 2, horns: true },
              { id: 'b', color: 'azul', eyes: 1, horns: false },
              { id: 'c', color: 'rosa', eyes: 1, horns: false },
            ],
            clues: [
              { id: 'rosa', about: 'cor', color: 'rosa', yes: true },
              { id: 'olhos', about: 'olhos', eyes: 2, yes: true },
            ],
          },
          passos: [
            aponta('Ele é rosa.', 'Olhe a pista: ele é rosa.'),
            toca(/^Monstrinho 2/, 'Este não é rosa. Toque nele para riscar.'),
          ],
        },
  sorteio: (config) =>
    config.build
      ? {
          exemplo: { ...config, build: { may: 'coracao', never: 'estrela', max: 4 } },
          passos: [toca('Pôr coração na caixa', 'Toque num desenho. Ele vai para a caixa!')],
        }
      : config.compareWith
        ? {
            exemplo: { ...config, bag: ['lua', 'lua', 'lua'], compareWith: ['estrela', 'estrela'] },
            passos: [toca(/^Saquinho B/, 'Pense e toque no saquinho.')],
          }
        : {
            exemplo: {
              ...config,
              bag: ['lua', 'lua'],
              questions: [{ target: 'lua' }],
              draws: 1,
            },
            passos: [
              toca('Com certeza', 'Só tem lua: vai sair lua com certeza!'),
              toca('Tirar do saquinho', 'Agora tire uma e veja!', 2200),
            ],
          },
  desenho: (config) => ({
    exemplo: {
      ...config,
      items: [
        { id: 'flor-1', picture: 'flor', x: 220, y: 200 },
        { id: 'flor-2', picture: 'flor', x: 340, y: 260 },
        { id: 'flor-3', picture: 'flor', x: 620, y: 200 },
        { id: 'flor-4', picture: 'flor', x: 700, y: 380 },
      ],
    },
    passos: [
      toca('flor', 'Toque numa figura.'),
      { alvo: /^flor/, n: 1, fala: 'Toque na outra.' },
      toca(/^Fazer uma rodinha/, 'Toque aqui: a rodinha aparece! Com o dedo, você também desenha.'),
    ],
  }),
  cubos3d: (config) =>
    config.view
      ? {
          exemplo: {
            ...config,
            cubes: [
              [0, 0, 1],
              [1, 0, 1],
              [1, 0, 0],
            ],
          },
          passos: [
            toca('Ver de cima', 'Toque aqui para olhar de cima.', 1200),
            toca('Casa da fileira 2, coluna 1', 'Toque na casa para pintar.'),
          ],
        }
      : config.target
        ? {
            exemplo: {
              ...config,
              cubes: [
                [0, 0, 0],
                [1, 0, 0],
              ],
              target: [2, 2, 1],
              options: [1, 2, 3],
            },
            passos: [
              toca('Girar para a direita', 'Toque aqui para girar.', 1000),
              toca('Buraco 1', 'Toque no buraco para contar.'),
            ],
          }
        : {
            exemplo: {
              ...config,
              cubes: [
                [0, 0, 0],
                [1, 0, 0],
              ],
              options: [1, 2, 3],
            },
            passos: [
              toca('Girar para a direita', 'Toque aqui para girar a torre.', 1000),
              toca('2', 'Conte e toque no número.'),
            ],
          },
  espelho: (config) => ({
    exemplo: { ...config, cells: [{ x: 1, y: 1, color: config.colors[0] ?? 'rosa' }] },
    passos: [toca('Asa direita, linha 2, coluna 2', 'Toque no quadradinho igual do outro lado.')],
  }),
  roda: (config) => ({
    exemplo: { ...config, start: 4, steps: 1 },
    passos: [toca('Andar um dia', 'Toque aqui. O Zappy anda um dia!')],
  }),
  casas: (config) => ({
    exemplo: {
      ...config,
      clues: [
        { item: 'coelho', rule: 'em', slot: 0 },
        { item: 'gato', rule: 'em', slot: 2 },
      ],
    },
    passos: [toca('Coelho', 'Toque no bicho.'), toca(/^Casa azul/, 'Toque na casa dele.')],
  }),
  combinacoes: (config) =>
    config.theme === 'bandeiras'
      ? {
          exemplo: { ...config, rows: ['verde', 'roxa'], columns: ['verde', 'roxa'] },
          passos: [
            toca('Cor verde', 'Toque numa cor.'),
            toca('Cor roxa', 'Toque em outra.'),
            toca('Guardar bandeira', 'Toque aqui para guardar.'),
          ],
        }
      : {
          exemplo: { ...config, columns: ['amarela', 'roxa'] },
          passos: [
            toca('Cartola', 'Toque num chapéu.'),
            toca('Camiseta amarela', 'Toque numa camiseta.'),
            toca('Tirar foto', 'Toque aqui: tira a foto!'),
          ],
        },
  malha: (config) => ({
    exemplo: {
      ...config,
      shown: [
        [[0, 0]],
        [
          [0, 0],
          [1, 0],
        ],
        [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      ],
      target: [
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
      ],
      rule: 'Cada figura ganha UM do lado.',
    },
    passos: [toca('Casa linha 5 coluna 1', 'Toque na casa para pintar.')],
  }),
  molduras: (config) => ({
    exemplo: {
      ...config,
      columns: 3,
      rows: 1,
      frames: [
        [1, 1],
        [3, 1],
      ],
      noun: 'fileira',
    },
    passos: [
      toca(/^Moldura de 1 por 1/, 'Toque na moldura.'),
      toca('Casa 1', 'Toque na figura. A moldura vai para lá!'),
    ],
  }),
  dominos: (config) => ({
    exemplo: {
      ...config,
      cells: [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
    },
    passos: [
      toca('Casa 1, 1', 'Toque numa casa.'),
      toca('Casa 2, 1', 'Toque na casa do lado. O dominó cobre as duas!'),
    ],
  }),
  regua: (config) => ({
    exemplo: { ...config, start: 2, end: 8, from: 2, to: 4, options: [2, 4] },
    passos: [toca('Pulinho do 2 ao 3', 'Toque nos pulinhos para contar.')],
  }),
  noites: (config) => ({
    exemplo: {
      ...config,
      days: [2, 3, 4, 5, 6, 0, 1],
      ask: 'noites',
      today: 0,
      event: 2,
      options: [1, 2, 3],
    },
    passos: [toca(/^Noite de terça/, 'Toque nas noites para contar.')],
  }),
  mercado: (config) => ({
    exemplo: feirinha(config),
    passos: [
      toca(config.goal === 'sobrar' ? /^pipa/ : /^bola/, 'Toque no que você quer levar.'),
      aponta(/^Pagar/, 'Depois, toque aqui para pagar.'),
    ],
  }),
  mochila: (config) => ({
    exemplo: {
      ...config,
      items: [
        { id: 'sorvete', product: 'sorvete' },
        { id: 'capa', product: 'capa' },
        { id: 'bola', product: 'bola' },
      ],
      slots: 1,
    },
    passos: [toca('capa de chuva', 'Toque na coisa. Ela vai para a mochila!')],
  }),
  cofrinho: (config) => ({
    exemplo: {
      ...config,
      income: [1, 1, 1],
      items: [
        { id: 'carrinho', product: 'carrinho', price: 3 },
        { id: 'sorvete', product: 'sorvete', price: 1 },
      ],
      target: 'carrinho',
    },
    passos: [toca('Guardar tudo hoje', 'Toque aqui. As moedinhas vão para o cofrinho!')],
  }),
  potes: (config) => ({
    exemplo: {
      ...config,
      coins: 3,
      jars: [
        { kind: 'lanche', product: 'maca', need: 1 },
        { kind: 'brincar', product: 'bola', need: 1 },
        { kind: 'guardar' },
      ],
    },
    passos: [
      toca('Pôr uma moedinha no pote do lanche', 'Toque no mais. A moedinha vai para o pote!'),
    ],
  }),
  // A mesma pergunta para todos: a jogada é escutar, olhar as cartas e tocar numa delas.
  pergunta: () => ({
    exemplo: {
      mechanic: 'pergunta',
      cena: { quadros: [{ tipo: 'figuras', itens: [{ figura: 'gato' }] }] },
      cartas: [
        { fala: 'A bola', desenho: { tipo: 'figuras', itens: [{ figura: 'bola' }] } },
        { fala: 'O gato', desenho: { tipo: 'figuras', itens: [{ figura: 'gato' }] } },
        { fala: 'A casa', desenho: { tipo: 'figuras', itens: [{ figura: 'casa' }] } },
      ],
    },
    passos: [toca('O gato', 'Escute, olhe as cartas e toque na sua escolha.')],
  }),
  planejamento: (config) => doPlano(config),
  decisoes: (config) => ({ exemplo: config, passos: daDecisao(cenaDecisao(config)) }),
}
