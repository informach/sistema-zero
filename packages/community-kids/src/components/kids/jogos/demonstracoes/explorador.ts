import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import { aponta, type RoteiroDaDemonstracao, type RoteirosPorMecanica, toca } from './tipos'

type Ano = FaiscaGameConfigOf<'aula_exp_ano'>

/** Os quadros da BNCC do ano: a jogada é a do quadro, com outro número. */
function doAno(config: Ano): RoteiroDaDemonstracao {
  const quadro = config.quadro
  const com = (outro: Partial<Ano['quadro']>): Ano => {
    const {
      depois: _depois,
      cartas: _cartas,
      card: _card,
      ...resto
    } = config as Ano & Record<string, unknown>
    return { ...resto, quadro: { ...quadro, ...outro } } as Ano
  }
  switch (quadro.tipo) {
    case 'blocos':
      return quadro.conta?.op === '-'
        ? {
            exemplo: com({
              casas: 2,
              inicio: [0, 0, 4, 0],
              alvo: 27,
              conta: { a: 40, b: 13, op: '-' },
            }),
            passos: [toca(/^Abrir 1/, 'Toque aqui: uma barra vira 10 cubinhos.')],
          }
        : quadro.inicio.some((n) => n >= 10)
          ? {
              exemplo: com(
                quadro.conta
                  ? {
                      casas: 2,
                      inicio: [0, 0, 2, 11],
                      alvo: 31,
                      conta: { a: 16, b: 15, op: '+' },
                    }
                  : { casas: 2, inicio: [0, 0, 2, 11], alvo: 31 },
              ),
              passos: [toca(/^Trocar 10 de unidade/, 'Toque aqui: 10 cubinhos viram 1 barra.')],
            }
          : {
              exemplo: com({ alvo: 21, casas: 2, inicio: [0, 0, 0, 0] }),
              passos: [
                toca('Pôr: dezena', 'Toque no mais: entra uma barra de 10.'),
                toca('Pôr: unidade', 'Aqui entra um cubinho.'),
              ],
            }
    case 'reta':
      return {
        exemplo: com({ alvo: quadro.inicio + (quadro.saltos[0] ?? 10) * 2 }),
        passos: [toca(/^Andar \d/, 'Toque aqui. O pino anda!')],
      }
    case 'grupos':
      return {
        exemplo: com({ grupos: 2, cada: 2 }),
        passos: [
          toca('Pôr: grupos', 'Toque no mais: entra uma fileira.'),
          toca('Pôr: em cada grupo', 'Aqui aumenta cada fileira.'),
        ],
      }
    case 'partes':
      return {
        exemplo: com({ total: 6, partes: 3 }),
        passos: [toca('Dar uma para cada parte', 'Toque aqui: vai uma para cada parte.')],
      }
    case 'pintar':
      return {
        exemplo:
          quadro.forma === 'malha'
            ? com({ partes: 6, colunas: 3, alvo: 2 })
            : com({ partes: 6, alvo: 1 }),
        passos: [toca('Parte 1', 'Toque numa parte para pintar.')],
      }
    case 'separar':
      // Um exemplo de outro assunto: assim a mão mostra o lugar CERTO sem dar resposta.
      return {
        exemplo: soQuadro({
          tipo: 'separar',
          itens: [{ figura: 'peixe' }, { figura: 'gato' }],
          destinos: [{ texto: 'nada' }, { texto: 'mia' }],
        }),
        passos: [
          toca('gato', 'Toque no que você quer levar.'),
          toca('Pôr em mia', 'Depois, toque no lugar. O gato mia!'),
        ],
      }
    case 'malha':
      return {
        exemplo: com({ modelo: [0] }),
        passos: [
          toca(
            quadro.eixo === 'h'
              ? `Linha ${quadro.linhas}, coluna 1`
              : `Linha 1, coluna ${quadro.colunas}`,
            'Toque no quadradinho para pintar.',
          ),
        ],
      }
    case 'relogio':
      return {
        exemplo: com({ inicio: 120, alvo: 180 + quadro.passo, mostraAlvo: true }),
        passos: [
          toca('Andar 1 hora', 'Toque aqui: o ponteiro anda uma hora.'),
          toca(/^Andar \d+ min/, 'Aqui, ele anda os minutos.'),
        ],
      }
    case 'medidas': {
      const [maior] = quadro.pecas
      if (!maior) return { exemplo: config, passos: [] }
      return {
        exemplo: com(
          // No dinheiro, uma nota só já dá o exemplo; as rodadas pedem outros valores.
          quadro.desenho === 'dinheiro'
            ? { alvo: maior.valor, rotulo: maior.rotulo }
            : { alvo: maior.valor * 2, rotulo: DOBRO[maior.rotulo] ?? maior.rotulo },
        ),
        passos: [toca(/^Pôr: /, 'Toque no mais para pôr.')],
      }
    }
    case 'saco':
      return {
        exemplo: com({ total: 8, regra: 'mais' }),
        passos: [toca(/^Pôr: bolas/, 'Toque no mais: entra uma bola.')],
      }
    case 'pesquisa':
      return {
        exemplo: com({ respostas: [0, 1, 0] }),
        passos: [toca(/^Pôr na coluna/, 'Conte e toque no mais: a coluna cresce.')],
      }
    case 'tabela':
      return {
        exemplo: soQuadro({
          tipo: 'tabela',
          linhas: [{ figura: 'gato' }, { figura: 'peixe' }],
          colunas: ['1º ano', '2º ano'],
          valores: [
            [2, 5],
            [3, 1],
          ],
        }),
        passos: [
          aponta(/^gato, 2º ano/, 'Siga a linha do gato até a coluna do 2º ano: 5 crianças.'),
        ],
      }
    case 'pares':
      return {
        exemplo: com({ quantos: 5 }),
        passos: [toca('Formar um par', 'Toque aqui: dois ficam juntos.')],
      }
    case 'ordenar':
      return quadro.roleta
        ? {
            // Outra palavra e outra roleta: L é 1, O é 2, S é 3.
            exemplo: soQuadro({
              tipo: 'ordenar',
              itens: [{ texto: 'L' }, { texto: 'O' }, { texto: 'S' }],
              roleta: [3, 2, 1],
            }),
            passos: [
              toca('S', 'O código começa com 3. Na roleta, 3 é o S.'),
              toca('O', 'Depois vem o 2. É a letra O.'),
            ],
          }
        : {
            exemplo: soQuadro({
              tipo: 'ordenar',
              itens: [{ texto: 'Júlio' }, { texto: 'Helena' }],
              pistas: ['Helena chegou antes de Júlio.'],
            }),
            passos: [
              toca('Helena', 'A pista diz quem chegou antes. Toque nela primeiro.'),
              toca('Júlio', 'Depois, toque em quem chegou em seguida.'),
            ],
          }
    default:
      return { exemplo: config, passos: [] }
  }
}

const DOBRO: Readonly<Record<string, string>> = { '1 L': '2 L', '1 kg': '2 kg' }

const soQuadro = (quadro: unknown) =>
  ({ mechanic: 'aula_exp_ano', quadro }) as FaiscaGameConfigOf<'aula_exp_ano'>

/** Nestes jogos o brinquedo só abre depois do palpite: a mão começa pela placa. */
const PLACA_DE_EXEMPLO = { quem: 'debinha', sim: 'Vale sempre', nao: 'Não vale' } as const
const PALPITE = toca(/^Não (vale|está)/, 'Primeiro, dê o seu palpite. Errar aqui não tem problema!')

/** As demonstrações do Explorador (7–8 anos). */
export const DEMONSTRACOES_DO_EXPLORADOR: RoteirosPorMecanica = {
  aula_exp_ano: doAno,
  // ── Básico ───────────────────────────────────────────────────────────────────────────────
  figurinhas: (config) => ({
    exemplo: { ...config, loose: 12, envelopes: 2, options: [12, 21, 3, 10] },
    passos: [toca('Figurinha solta 1', 'Toque nas figurinhas para guardar no envelope.')],
  }),
  trem: (config) => ({
    exemplo: {
      ...config,
      cars: 6,
      given: ['bola', 'estrela', 'bola', 'estrela'],
      tray: ['estrela', 'bola'],
    },
    passos: [toca(/^bola: toque/, 'Toque na figura que vem agora. Ela vai para o vagão!')],
  }),
  formas: (config) => ({
    exemplo: {
      ...config,
      shapes: config.shapes?.slice(1, 4) ?? [],
    },
    passos: [
      toca(/^forma verde/, 'Toque numa forma e veja os lados.'),
      aponta(/^Caixa dos quadrados/, 'Se for quadrado, toque na caixa.'),
    ],
  }),
  historia: (config) => ({
    exemplo: { ...config, first: 4, more: 2 },
    passos: [toca(/^Pote de balas/, 'Toque no pote: Dedé ganha uma bala.')],
  }),
  fitas: (config) => ({
    exemplo: {
      ...config,
      ribbons: [
        { color: 'rosa', length: 5, start: 3 },
        { color: 'azul', length: 3, start: 1 },
      ],
    },
    passos: [toca('Encostar na parede', 'Toque aqui: as fitas encostam na parede.')],
  }),
  robo: (config) => ({
    exemplo: { ...config, robot: { facing: 'cima', at: [0, 3] }, goal: [0, 2] },
    passos: [
      toca('Frente', 'Toque num cartão. Ele entra no programa.'),
      toca('Andar', 'Toque em Andar. O robô vai!', 1600),
    ],
  }),
  album: (config) => ({
    exemplo: { ...config, animals: ['gato', 'coelho'], hats: ['azul', 'amarelo'] },
    passos: [
      toca('gato', 'Toque num bicho.'),
      toca('Chapéu azul', 'Toque num chapéu.'),
      toca('Tirar foto', 'Toque aqui: tira a foto!'),
    ],
  }),
  grafico: (config) => ({
    exemplo: { ...config, votes: [3, 1, 3, 0] },
    passos: [
      toca('Voto: laranja', 'Toque num cartão.'),
      toca('Coluna da laranja', 'Toque na coluna da mesma fruta.'),
    ],
  }),
  pesos: (config) => ({
    exemplo: { ...config, leftCubes: 2, rightCubes: 6 },
    passos: [
      toca('Cubo da esquerda', 'Toque num cubo de um lado para tirar.'),
      toca('Cubo da direita', 'Tire um do outro lado também.'),
    ],
  }),
  ruas: (config) => ({
    exemplo: { ...config, goal: [2, 2] },
    passos: [
      toca('Cruzamento 2, 1', 'Toque no cruzamento do lado. O Zappy anda!'),
      toca('Cruzamento 3, 1', 'E no seguinte.'),
    ],
  }),
  cobrir: (config) => ({
    exemplo: {
      ...config,
      target: [
        [1, 1],
        [2, 1],
        [1, 2],
      ],
      pieces: [
        {
          id: 'd',
          name: 'amarela de dois',
          color: 'amarelo',
          cells: [
            [0, 0],
            [1, 0],
          ],
        },
        { id: 'u', name: 'azul de um', color: 'azul', cells: [[0, 0]] },
      ],
    },
    passos: [
      toca(/amarela de dois/, 'Toque na peça.'),
      toca('Casa do retângulo', 'Depois, toque no lugar dela.'),
    ],
  }),
  torres: (config) => ({
    exemplo: { ...config, start: 1, step: 1 },
    passos: [toca(/^Cubo da cesta/, 'Toque num cubo. Ele vai para a torre!')],
  }),
  semolhar: (config) => ({
    exemplo: {
      ...config,
      items: [
        { color: 'vermelha', count: 2 },
        { color: 'azul', count: 2 },
      ],
      max: 4,
    },
    passos: [
      toca('Tirar uma a mais', 'Escolha quantas tirar.'),
      toca('Tirar com azar', 'Toque aqui e veja o que sai.', 2200),
    ],
  }),
  codigo: (config) => ({
    exemplo: {
      ...config,
      clues: [
        { terms: [0, 0], total: 6 },
        { terms: [0, 1], total: 5 },
      ],
      cubes: [6, 5],
    },
    passos: [toca('Cubo da mesa', 'Toque num cubo.'), toca(/^Saquinho 1/, 'Toque no saquinho.')],
  }),
  bandejas: (config) => ({
    exemplo: { ...config, total: 6, size: 3, start: 2, max: 2, options: [6, 3, 5] },
    passos: [toca('Biscoito da mesa', 'Toque num biscoito. Ele vai para a bandeja!')],
  }),
  jarras: (config) => ({
    exemplo: {
      ...config,
      jars: [
        { shape: 'alta', cups: 3 },
        { shape: 'baixa', cups: 4 },
      ],
    },
    passos: [toca('Mais um copo na jarra alta', 'Toque aqui: a jarra ganha um copo.')],
  }),
  calendario: (config) => ({
    exemplo: { ...config, calendar: { days: 30, firstWeekday: 0, today: 5, party: 9 } },
    passos: [toca('Pular um dia', 'Toque aqui: o sapo pula um dia.')],
  }),
  algarismos: (config) => ({
    exemplo: { ...config, cards: [2, 6, 4] },
    passos: [toca('Carta 4', 'Toque na carta. Ela vai para a casa!')],
  }),
  // ── Intermediário ────────────────────────────────────────────────────────────────────────
  centenas: (config) => ({
    exemplo: { ...config, boxes: 1, envelopes: 11, loose: 13, options: [223, 123, 213, 25] },
    passos: [toca(/^Monte de figurinhas soltas/, 'Toque nas soltas: uma vai para o envelope.')],
  }),
  tunel: (config) => ({
    exemplo: { ...config, pattern: ['bola', 'estrela'] },
    passos: [toca('Engatar um vagão', 'Toque aqui: entra mais um vagão.')],
  }),
  vistas: (config) => ({
    exemplo: { ...config, target: [1, 0, 2] },
    passos: [toca(/^Casa da frente da esquerda/, 'Toque na casa: entra um cubo.')],
  }),
  doispassos: (config) => ({
    exemplo: { ...config, line: 9, dede: 2, debinha: 2, options: [4, 5, 6, 7] },
    passos: [
      toca(/^Etiqueta do Dedé/, 'Toque na etiqueta.'),
      toca('Criança 2 a partir da esquerda', 'Toque no lugar dela na fila.'),
    ],
  }),
  metro: (config) => ({
    exemplo: {
      ...config,
      fitas: [
        { cor: 'azul', cm: 30 },
        { cor: 'rosa', cm: 50 },
      ],
      options: [20, 80, 30, 10],
    },
    passos: [toca(/^Fita rosa/, 'Toque na fita. Ela vai para o metro!')],
  }),
  voltas: (config) => ({
    exemplo: {
      ...config,
      robot: { at: [0, 4], facing: 'cima' },
      goal: [2, 2],
      program: ['frente', 'frente', 'esquerda', 'frente', 'frente'],
    },
    passos: [
      toca(/^Cartão 2/, 'Toque num cartão: ele troca.'),
      toca('Andar', 'Toque em Andar e veja aonde o robô vai.', 2600),
    ],
  }),
  combinar: (config) => ({
    exemplo: { ...config, digits: [2, 5, 8] },
    passos: [toca('Carta 5', 'Toque numa carta.'), toca('Casa das dezenas', 'Toque na casa dela.')],
  }),
  pesquisa: (config) => ({
    exemplo: { ...config, fichas: [[1, 1], ...(config.fichas?.slice(1) ?? [])] },
    passos: [toca(/^Turma B, banana/, 'Camiseta amarela e banana. Toque nesta casa!')],
  }),
  trocas: (config) => ({
    exemplo: { ...config, esquerda: ['maca'] },
    passos: [toca(/^Trocar maçã/, 'Toque na fruta: ela vira o que a dica mostra.')],
  }),
  esquinas: (config) => ({
    exemplo: { ...config, cols: 3, rows: 1 },
    passos: [{ alvo: 'Esquina', n: 3, fala: 'Toque na esquina do lado para andar.' }],
  }),
  dobrar: (config) => ({
    exemplo: { ...config, modelo: [[0, 0]] },
    passos: [
      toca(/no canto das dobras/, 'Toque onde quer furar.'),
      toca('Abrir', 'Toque aqui: o papel abre!', 1500),
    ],
  }),
  lanafrente: (config) => ({
    exemplo: { ...config, target: 5, options: [16, 19, 13, 20] },
    passos: [toca('Mais uma casinha', 'Toque aqui: entra mais uma casinha.')],
  }),
  certeza: (config) => ({
    exemplo: {
      ...config,
      saco: [
        { cor: 'vermelha', n: 2 },
        { cor: 'azul', n: 2 },
      ],
      quer: { cor: 'azul', n: 1 },
    },
    passos: [
      toca('Tirar uma a mais', 'Escolha quantas tirar.'),
      toca('Tirar com azar', 'Toque aqui e veja o que sai.', 2200),
    ],
  }),
  cofre: (config) => ({
    exemplo: {
      ...config,
      pistas: [
        { tipo: 'soma', termos: [1, 1], total: 6 },
        { tipo: 'diferenca', termos: [1, 1], total: 2 },
      ],
      cubos: 6,
    },
    passos: [toca(/^Monte com/, 'Toque no monte: um cubo vai para o saquinho.')],
  }),
  agrupar: (config) => ({
    exemplo: {
      ...config,
      caixas: 1,
      porCaixa: 10,
      soltos: 0,
      prato: 4,
      pratos: 3,
      options: [2, 3, 9, 5],
    },
    passos: [
      toca(/^Caixa com/, 'Toque na caixa: os biscoitos saem.'),
      toca(/^Prato 1/, 'Toque num prato: ele fica cheio.'),
    ],
  }),
  quilo: (config) => ({
    exemplo: { ...config, alvo: 700, pesos: [500, 200, 200, 200, 100, 100], jeitos: 2 },
    passos: [toca(/^200 gramas na mesa/, 'Toque num peso. Ele vai para o prato!')],
  }),
  virada: (config) => ({
    exemplo: {
      ...config,
      calendar: { month: 4, firstWeekday: 3, event: 'A viagem', today: 27, jumps: 5 },
    },
    passos: [toca('Pular um dia', 'Toque aqui: o sapo pula um dia.')],
  }),
  melhor: (config) => ({
    exemplo: { ...config, cards: [2, 7, 4] },
    passos: [toca('Carta 4', 'Toque na carta.'), toca(/^Casa das dezenas/, 'Toque na casa.')],
  }),
  // ── Avançado ─────────────────────────────────────────────────────────────────────────────
  naofalta: (config) => ({
    exemplo: { ...config, digits: [0, 1, 2] },
    passos: [
      toca('Carta 2', 'Toque numa carta.'),
      toca('Casa das centenas', 'Toque na casa dela.'),
    ],
  }),
  meucolar: (config) => ({
    exemplo: { ...config, alvo: 12 },
    passos: [toca(/^Conta verde/, 'Toque numa conta. Ela vai para o seu bloco!')],
  }),
  menoscubos: (config) => ({
    exemplo: {
      ...config,
      frente: [1, 1],
      lado: [1, 1],
      placa: {
        ...(config.placa ?? PLACA_DE_EXEMPLO),
        texto: 'com essas vistas, precisa de 4 cubos.',
      },
    },
    passos: [
      PALPITE,
      toca(/^Casa de trás da esquerda/, 'Agora teste: toque na casa e entra um cubo.'),
    ],
  }),
  duasvezes: (config) => ({
    exemplo: {
      ...config,
      fila: 6,
      lugar: 3,
      direita: 5,
      placa: { ...(config.placa ?? PLACA_DE_EXEMPLO), texto: 'é só somar. A fila tem 8.' },
    },
    passos: [aponta(/^(Vale sempre|Está certo)/, 'Pense e olhe a fila.'), PALPITE],
  }),
  medidas: (config) => ({
    exemplo: { ...config, mesa: 60, pecas: [10, 20] },
    passos: [aponta(/^(Vale sempre|Está certo)/, 'Pense: isso está certo?'), PALPITE],
  }),
  giros: (config) => ({
    exemplo: { ...config, bota: 'esquerda' },
    passos: [PALPITE, toca(/^Caminho A, 1/, 'Agora teste: toque nos cartões e a bota se mexe.')],
  }),
  codigos: (config) => ({
    exemplo: { ...config, letras: 3 },
    passos: [
      toca('Ficha C', 'Toque numa letra.'),
      toca('Ficha A', 'Toque em outra.'),
      toca('Guardar', 'Toque aqui para guardar o código.'),
    ],
  }),
  nivelar: (config) => ({
    exemplo: { ...config, torres: [4, 9, 2] },
    passos: [
      toca(/^Torre com 9/, 'Toque numa torre alta.'),
      toca(/^Torre com 2/, 'Toque numa baixa: um cubo muda de lugar.'),
    ],
  }),
  triplo: (config) => ({
    exemplo: {
      ...config,
      passa: 2,
      inicio: 3,
      placa: {
        ...(config.placa ?? PLACA_DE_EXEMPLO),
        texto: 'se um pote tem o triplo do outro, passar 2 sempre deixa iguais.',
      },
    },
    passos: [PALPITE, toca(/^Pôr uma figurinha/, 'Agora teste: no mais, os potes mudam.')],
  }),
  praca: (config) => ({
    exemplo: { ...config, cols: 3, rows: 2 },
    passos: [toca(/^Rua para a direita/, 'Toque nas ruas para fazer o caminho.')],
  }),
  metade: (config) => ({
    exemplo: { ...config, base: 5, altura: 2, cartas: [5, 10, 7, 3] },
    passos: [toca(/^Retângulo/, 'Toque no retângulo para contar.')],
  }),
  toques: (config) => ({
    exemplo: {
      ...config,
      toques: 3,
      segundos: 2,
      placa: {
        ...(config.placa ?? PLACA_DE_EXEMPLO),
        texto: 'é só fazer 3 vezes 2. Passam 6 segundos.',
      },
      cartas: [4, 6, 8, 5],
    },
    passos: [PALPITE, toca(/^Sino/, 'Agora teste: toque no sino.', 1600)],
  }),
  piorcaso: (config) => ({
    exemplo: {
      ...config,
      caixas: 3,
      placa: {
        ...(config.placa ?? PLACA_DE_EXEMPLO),
        texto: 'com 6 bolinhas, sempre fica uma caixa com 3.',
      },
    },
    passos: [PALPITE, toca(/^Caixa 1/, 'Agora teste: toque numa caixa e entra uma bolinha.')],
  }),
  provar: (config) => ({
    exemplo: { ...config, animais: 3, patas: 8 },
    passos: [toca(/^Lugar 1/, 'Toque num bicho para trocar.')],
  }),
  resto: (config) => ({
    exemplo: {
      ...config,
      grupo: 4,
      total: 12,
      placa: {
        ...(config.placa ?? PLACA_DE_EXEMPLO),
        texto: '2 pratos de 4 e sobram 4. Pronto, terminei.',
      },
      opcoes: [
        { pratos: 3, sobram: 0 },
        { pratos: 2, sobram: 4 },
        { pratos: 3, sobram: 4 },
        { pratos: 1, sobram: 8 },
      ],
    },
    passos: [PALPITE, aponta(/balas soltas/, 'Agora olhe as balas que sobraram.')],
  }),
  unidade: (config) => ({
    exemplo: { ...config, pequenos: 6 },
    passos: [toca('Medir com pequenos', 'Toque aqui: os pequenos medem a fita.')],
  }),
  diasdatas: (config) => ({
    exemplo: {
      ...config,
      partida: { month: 4, day: 29 },
      chegada: { month: 5, day: 2 },
      placa: {
        ...(config.placa ?? PLACA_DE_EXEMPLO),
        texto: 'de 29 de abril a 2 de maio são 4 dias, porque são 4 datas.',
      },
      options: [3, 4, 5, 2],
    },
    passos: [PALPITE, toca(/^30 de abril/, 'Agora teste: toque nos dias para o sapo pular.')],
  }),
  perimetro: (config) => ({
    exemplo: { ...config, area: 12 },
    passos: [
      toca('Largura mais um', 'Toque no mais: o retângulo muda.'),
      aponta('Guardar no álbum', 'Depois, toque aqui para guardar.'),
    ],
  }),
}
