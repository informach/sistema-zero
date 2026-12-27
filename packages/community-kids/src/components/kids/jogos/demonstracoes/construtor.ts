import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  aponta,
  type PassoDaDemonstracao,
  type RoteiroDaDemonstracao,
  type RoteirosPorMecanica,
  toca,
} from './tipos'

type Con = FaiscaGameConfigOf<'aula_con_ano'>
type Quadro = Con['quadro']
type QuadroDe<T extends Quadro['tipo']> = Extract<Quadro, { tipo: T }>
type Do = Readonly<{
  /** Outro caso do mesmo quadro, nunca o de uma rodada. */
  quadro: Quadro
  /** A história do exemplo, para o painel ao lado. */
  conta: string
  passos: readonly PassoDaDemonstracao[]
}>

/** Os jogos do conteúdo do 4º e do 5º ano: a mão faz a jogada do quadro, com outro caso. */
function doConstrutor({ quadro, tema }: Con): RoteiroDaDemonstracao {
  const { quadro: outro, conta, passos } = exemploDo(quadro)
  return {
    exemplo: {
      mechanic: 'aula_con_ano',
      quadro: outro,
      painel: { titulo: 'Um exemplo', linhas: [conta, 'No jogo, os números são outros.'] },
      depois: { pergunta: 'E agora?', cartas: ['Jogar', 'Ver de novo'] },
      plano: ['Mexer', 'Responder'],
      tema,
    },
    passos,
  }
}

function exemploDo(q: Quadro): Do {
  switch (q.tipo) {
    case 'ligar':
      return daLigacao(q)
    case 'juntar':
      return {
        quadro: { tipo: 'juntar', op: '+', numeros: [18, 25, 12], par: [0, 2] },
        conta: '18 + 25 + 12',
        passos: [
          toca('18', 'Toque em dois números que formam uma conta fácil.'),
          toca('12', '18 e 12 formam 30. O 25 fica para depois.'),
        ],
      }
    case 'posicoes':
      return daReta(q)
    case 'cortar':
      return {
        quadro: {
          tipo: 'cortar',
          barras: [
            { n: 1, d: 3 },
            { n: 1, d: 6 },
          ],
          ate: 3,
        },
        conta: 'Um terço e um sexto da mesma barra.',
        passos: [
          toca(
            'Mais: Cortes da barra 1',
            'Toque no mais: cada parte se divide, e os pedaços ficam iguais aos da outra barra.',
          ),
        ],
      }
    case 'dinheiro':
      return doDinheiro(q)
    case 'fila':
      return {
        quadro: {
          tipo: 'fila',
          sentido: q.sentido,
          itens: [
            { rotulo: '7', valor: 7 },
            { rotulo: '3', valor: 3 },
            { rotulo: '5', valor: 5 },
          ],
        },
        conta: q.sentido === 'crescente' ? 'Do menor para o maior.' : 'Do maior para o menor.',
        passos:
          q.sentido === 'crescente'
            ? [
                toca('3', 'Toque primeiro no menor. Ele entra na fila.'),
                toca('5', 'Depois, no menor dos que ficaram.'),
              ]
            : [
                toca('7', 'Toque primeiro no maior. Ele entra na fila.'),
                toca('5', 'Depois, no maior dos que ficaram.'),
              ],
      }
    case 'casas':
      return q.pede === 'numero'
        ? {
            quadro: { ...q, algarismos: [0, 2, 5], numero: 250 },
            conta: 'Monte o número 2,50.',
            passos: [
              toca('Algarismo 2', 'Toque no algarismo. Ele vai para a casa marcada.'),
              toca('Algarismo 5', 'O próximo vai para a casa do lado.'),
            ],
          }
        : {
            quadro: { ...q, algarismos: [3, 1, 6] },
            conta: `O ${q.pede} número com 3, 1 e 6.`,
            passos: [
              toca(
                q.pede === 'maior' ? 'Algarismo 6' : 'Algarismo 1',
                'Toque no cartão. Ele vai para a casa marcada.',
              ),
            ],
          }
    case 'fichas':
      return {
        quadro: { tipo: 'fichas', maior: 1, menor: -2, a: 260, b: 170 },
        conta: 'R$ 2,60 + R$ 1,70',
        passos: [
          toca(
            /^Trocar dez fichas/,
            'Dez fichas na mesma casa? Toque em Trocar 10: elas viram uma na casa da esquerda.',
          ),
        ],
      }
    case 'vezes':
      return {
        quadro: { tipo: 'vezes', nome: q.nome, valor: 200, vezes: 3 },
        conta: '3 vezes R$ 2,00.',
        passos: [
          toca(/^Juntar mais/, 'Cada toque junta mais um valor.'),
          toca(/^Juntar mais/, 'Olhe como o total cresce.'),
        ],
      }
    case 'proporcao':
      return {
        quadro: {
          tipo: 'proporcao',
          coisa: 'bolos',
          colunas: [1, 2, 3],
          linhas: [{ nome: 'Ovos', valores: [3, 6, 9], passo: 1 }],
        },
        conta: '1 bolo leva 3 ovos.',
        passos: [
          toca('Mais: Ovos para 2 bolos', 'Toque no mais até chegar ao número da coluna.'),
          aponta('Mais: Ovos para 3 bolos', 'Depois, faça o mesmo na outra coluna.'),
        ],
      }
    case 'razao': {
      const total = q.total ? 12 : undefined
      return {
        quadro: {
          tipo: 'razao',
          linhas: [
            { nome: 'Júlio', vezes: 1 },
            { nome: 'Helena', vezes: 3 },
          ],
          parte: 3,
          ...(total ? { total } : {}),
          coisa: 'lápis',
        },
        conta: `Helena tem o triplo de Júlio.${total ? ` Juntos, ${total} lápis.` : ' Ele tem 3 lápis.'}`,
        passos: [
          toca('Mais: barras de Júlio', 'Toque no mais: entra uma barra para Júlio.'),
          toca('Mais: barras de Helena', 'Helena recebe três barras, uma por vez.'),
          ...(total
            ? [aponta('Mais: valor de cada barra', 'Por fim, ajuste quanto vale cada barra.')]
            : []),
        ],
      }
    }
    case 'desenhar':
      return {
        quadro: {
          tipo: 'desenhar',
          colunas: 10,
          linhas: 6,
          pede: 'escala',
          modelo: [
            [1, 1],
            [2, 1],
            [2, 2],
            [1, 2],
          ],
          escala: [2, 1],
          exemplo: [
            [4, 1],
            [6, 1],
            [6, 3],
            [4, 3],
          ],
        },
        conta: 'O quadrado azul, com lados duas vezes maiores.',
        passos: [
          toca('Ponto da coluna 5, linha 2', 'Toque num ponto para começar o desenho.'),
          toca('Ponto da coluna 7, linha 2', 'Toque em outro ponto: aparece um lado.'),
          toca('Ponto da coluna 7, linha 4', 'Siga assim até voltar ao primeiro ponto.'),
        ],
      }
    case 'fotos':
      return {
        quadro: {
          tipo: 'fotos',
          original: [2, 2],
          fotos: [
            [4, 3],
            [4, 4],
            [2, 5],
          ],
        },
        conta: 'A foto tem 2 por 2.',
        passos: [toca(/^Foto 2/, 'Toque na foto que cresceu sem esticar.')],
      }
    case 'solido':
      return {
        quadro: { tipo: 'solido', forma: 'prisma3' },
        conta: 'Um prisma de base triangular.',
        passos: [
          toca('Face sem número', 'Toque numa face. Ela ganha um número.'),
          toca('Girar para a direita', 'Gire para ver as faces que estão atrás.'),
        ],
      }
    case 'moldes':
      return {
        quadro: {
          tipo: 'moldes',
          moldes: [
            [
              [1, 0],
              [0, 1],
              [1, 1],
              [2, 1],
              [3, 1],
              [1, 2],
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
        conta: 'Qual molde fecha o cubo?',
        passos: [
          toca('Molde 1', 'Toque num molde para escolher.'),
          toca('Dobrar o molde', 'Toque em Dobrar e veja se ele fecha.', 2400),
        ],
      }
    case 'grafico':
      return {
        quadro: {
          tipo: 'grafico',
          desenho: q.desenho,
          titulo: 'Livros lidos',
          categorias: ['Dedé', 'Zappy', 'Júlio'],
          series: [{ nome: 'Livros', valores: [2, 4, 3] }],
          passo: 1,
          max: 6,
        },
        conta: 'Copie da tabela para o gráfico.',
        passos: [
          toca('Mais: altura de Dedé', 'Toque no mais: sobe um risco.'),
          toca('Mais: altura de Dedé', 'Pare quando chegar ao número da tabela.'),
        ],
      }
    case 'maquina':
      return {
        quadro: { tipo: 'maquina', passos: [{ op: '+', n: 4 }], saida: 10 },
        conta: 'Um número mais 4 deu 10.',
        passos: [toca('menos 4', 'Para voltar, use a conta que desfaz. Somou 4? Tire 4.')],
      }
    case 'pizzas':
      return {
        quadro: { tipo: 'pizzas', inteiros: 1, pessoas: 2, cortes: [2, 3] },
        conta: '1 pizza para 2 amigos.',
        passos: [
          toca('Cortar cada pizza em 2 fatias', 'Primeiro, escolha em quantas fatias cortar.'),
          toca('Dar uma fatia a cada um', 'Depois, dê uma fatia a cada amigo.'),
        ],
      }
    case 'movimentos':
      return {
        quadro: { tipo: 'movimentos', casos: [0, 2] },
        conta: 'A bandeira azul virou a laranja.',
        passos: [toca('Caso 1: espelhou', 'Compare as duas e toque no que a figura fez.')],
      }
    case 'volta':
      return {
        quadro: {
          ...q,
          figura: [
            [1, 1],
            [4, 1],
            [4, 3],
            [1, 3],
          ],
        },
        conta: 'A volta inteira na figura.',
        passos: [
          toca('Lado 1', 'Toque num lado: a medida dele aparece.'),
          toca('Lado 2', 'Continue até dar a volta toda.'),
        ],
      }
    case 'mapa':
      return {
        quadro: {
          tipo: 'mapa',
          estilo: 'casas',
          modo: 'montar',
          colunas: 5,
          linhas: 4,
          lugares: [
            { nome: 'Casa', desenho: 'casa', onde: [0, 3] },
            { nome: 'Escola', desenho: 'escola', onde: [2, 1] },
          ],
          inicio: { onde: [0, 3], olha: 0 },
          destino: [2, 1],
        },
        conta: 'O robô vai da casa até a escola.',
        passos: [
          toca(/^Ande 2/i, 'Toque numa ordem. Ela entra na lista.'),
          toca(/^Vire à direita/i, 'Para mudar de lado, use as setas.'),
        ],
      }
    case 'inventar':
      return {
        quadro: {
          tipo: 'inventar',
          partes: [
            { opcoes: ['Júlio', 'Helena'] },
            { texto: 'guardou' },
            { numero: { min: 10, max: 40, passo: 10 } },
            { opcoes: ['lápis', 'livros'] },
            { texto: 'em' },
            { numero: { min: 2, max: 5, passo: 1 } },
            { texto: 'potes iguais.' },
          ],
          conta: { op: '÷', a: 0, b: 1 },
        },
        conta: 'Escolha cada pedaço da história.',
        passos: [
          toca('Helena', 'Toque numa palavra. Ela entra na história.'),
          aponta(/^Espaço 2/, 'Depois, escolha o próximo pedaço.'),
        ],
      }
    case 'ano':
      return doAno(q)
    default:
      return { quadro: q, conta: 'Mexa no quadro.', passos: [] }
  }
}

/** Ligar: a história de exemplo é do mesmo assunto do jogo, com outra resposta. */
function daLigacao({ esquerda, direita }: QuadroDe<'ligar'>): Do {
  // A primeira já vem escolhida: a mão pega a segunda, para mostrar que a ordem é da criança.
  const [primeira, segunda, daPrimeira, daSegunda] = parDoAssunto(
    esquerda[0] ?? '',
    direita[0] ?? '',
  )
  return {
    quadro: {
      tipo: 'ligar',
      esquerda: [primeira, segunda],
      direita: [daSegunda, daPrimeira],
      unico: true,
    },
    conta: 'Cada cartão tem a sua resposta.',
    passos: [
      toca(/^História 2/, 'Toque no cartão que você quer responder.'),
      toca(daSegunda, 'Depois, toque na resposta dele.'),
    ],
  }
}
type Par = readonly [primeira: string, segunda: string, daPrimeira: string, daSegunda: string]
function parDoAssunto(historia: string, resposta: string): Par {
  if (/ jeitos?$/.test(resposta)) return ['Soma 12', 'Soma 11', '1 jeito', '2 jeitos']
  if (/^Fica /.test(resposta)) return ['AMA', 'LUA', 'Fica igual', 'Fica diferente']
  if (/°C|graus/.test(historia + resposta))
    return ['De 10 °C para 16 °C', 'De 10 °C para 12 °C', 'Mudou 6 graus', 'Mudou 2 graus']
  if (/faces|Lata/.test(historia)) return ['Bola de futebol', 'Dado de jogar', 'Esfera', 'Cubo']
  if (/^\d+\/\d+/.test(historia)) return ['2/8', '3/9', '1/4', '1/3']
  if (/ 1 : /.test(historia))
    return ['Planta da sala, 1 : 200', 'Mapa do parque, 1 : 1000', '2 metros', '10 metros']
  if (/^R\$/.test(historia))
    return ['R$ 6,00 para 2 amigos', 'R$ 8,00 para 2 amigos', 'R$ 3,00', 'R$ 4,00']
  return [
    'Helena tinha 12 lápis e ganhou 5. Quantos tem agora?',
    '12 lápis em 4 potes iguais. Quantos por pote?',
    '12 + 5',
    '12 ÷ 4',
  ]
}

/** A reta de 0 a 1 mostra uma fração; as outras retas, um número maior que 1. */
function daReta(q: QuadroDe<'posicoes'>): Do {
  const pequena = q.ate <= 1
  const comVirgula = q.linhas.some((l) => l.rotulo.includes(','))
  const n = q.de * 2 + 1
  return {
    quadro: {
      tipo: 'posicoes',
      desenho: q.desenho,
      de: q.de,
      ate: q.ate,
      linhas: [
        pequena
          ? { rotulo: '3/4', n: 3, d: 4, cortes: [2, 4] }
          : { rotulo: comVirgula ? `${q.de},5` : `${n}/2`, n, d: 2, cortes: [2, 3] },
      ],
    },
    conta: `Leve a bandeira até ${pequena ? '3/4' : comVirgula ? `${q.de},5` : `${n}/2`}.`,
    passos: [
      toca(
        pequena ? 'Cortar em 4 partes' : 'Cortar em 2 partes',
        'Escolha em quantas partes iguais cortar cada inteiro.',
      ),
      toca(/^Um risco para a direita/, 'Cada toque na seta leva a bandeira um risco adiante.'),
    ],
  }
}

function doDinheiro({ modo }: QuadroDe<'dinheiro'>): Do {
  if (modo === 'repartir')
    return {
      quadro: { tipo: 'dinheiro', modo, pecas: [200, 100], alvo: 600, pessoas: 2 },
      conta: 'R$ 6,00 para 2 pessoas.',
      passos: [toca(/^Dar R\$ 2,00/, 'Cada toque dá o mesmo valor a cada pessoa.')],
    }
  if (modo === 'troco')
    return {
      quadro: { tipo: 'dinheiro', modo, pecas: [100, 50], alvo: 500, preco: 350 },
      conta: 'Custou R$ 3,50. A nota é de R$ 5,00.',
      passos: [
        toca(/^Pôr R\$ 0,50/, 'Comece no preço e junte até um valor redondo.'),
        toca(/^Pôr R\$ 1,00/, 'Depois, complete até chegar à nota.'),
      ],
    }
  return {
    quadro: { tipo: 'dinheiro', modo, pecas: [200, 50], alvo: 250 },
    conta: 'Monte R$ 2,50.',
    passos: [
      toca(/^Pôr R\$ 2,00/, 'Toque numa moeda ou nota para pôr na mesa.'),
      toca(/^Pôr R\$ 0,50/, 'Junte até chegar ao valor pedido.'),
    ],
  }
}

/** Os quadros do Explorador dentro dos jogos do Construtor. */
function doAno(q: QuadroDe<'ano'>): Do {
  const { quadro } = q
  const com = (outro: Partial<typeof quadro>): Quadro =>
    ({ tipo: 'ano', quadro: { ...quadro, ...outro } }) as Quadro
  switch (quadro.tipo) {
    case 'saco':
      return {
        quadro: com({ cores: ['vermelho', 'azul'], total: 4, regra: 'mais', cor: 0 }),
        conta: '4 bolinhas no saco.',
        passos: [
          toca('Pôr: bolas vermelhas', 'Toque no mais: entra uma bolinha.'),
          toca('Pôr: bolas azuis', 'Escolha quantas de cada cor.'),
        ],
      }
    case 'malha': {
      if (quadro.modo === 'deslizar')
        return {
          quadro: com({ modelo: [0], desloca: [1, 1] }),
          conta: 'A figura anda 1 para a direita e 1 para baixo.',
          passos: [toca('Linha 2, coluna 2', 'Conte as casas e pinte onde a figura vai parar.')],
        }
      const embaixo = quadro.eixo === 'h'
      return {
        quadro: com({ modelo: [0] }),
        conta: 'A linha grossa é o espelho.',
        passos: [
          toca(
            embaixo ? `Linha ${quadro.linhas}, coluna 1` : `Linha 1, coluna ${quadro.colunas}`,
            'Pinte a casa que fica à mesma distância, do outro lado da linha.',
          ),
        ],
      }
    }
    case 'reta':
      return {
        quadro: com({ inicio: 10, alvo: 16, pontos: [{ valor: 10, nome: 'agora' }] }),
        conta: 'Estava 10 °C e chegou a 16 °C.',
        passos: [
          toca('Subir 5', 'Este botão sobe 5 graus de uma vez.'),
          toca('Subir 1', 'Este sobe só 1.'),
        ],
      }
    case 'pintar':
      return {
        quadro: com({ partes: 6, alvo: 1 }),
        conta: 'Uma roleta de 6 partes iguais.',
        passos: [toca('Parte 1', 'Toque numa parte para pintar.')],
      }
    default:
      return { quadro: q, conta: 'Mexa no quadro.', passos: [] }
  }
}

/** As demonstrações dos jogos do Construtor (9 e 10 anos) que não rodam no quadro. */
export const DEMONSTRACOES_DO_CONSTRUTOR: RoteirosPorMecanica = {
  aula_con_ano: doConstrutor,
  aula_con_divisao: ({ porque: _porque, ...config }) => ({
    exemplo: {
      ...config,
      dividendo: 143,
      divisor: 11,
      lacunas: [
        { caixas: 2, max: 3 },
        { caixas: 1, max: 2 },
      ],
      plano: config.plano?.slice(0, 3),
    },
    passos: [
      toca(/^10 grupos de 11/, 'Dez grupos de uma vez: saem 110.'),
      toca(/^1 grupo de 11/, 'Agora, um grupo por vez.'),
    ],
  }),
  aula_con_escala: ({ porque: _porque, ...config }) => ({
    exemplo: { ...config, momento: 1, escala: 2000, cm: 3, cartas: [2, 3, 4], lacunas: [4, 4] },
    passos: [
      toca('Régua em centímetros', 'Toque na régua: ela vai até o caminho.'),
      toca(/^3\b/, 'Leia a medida e toque no número certo.'),
      toca('1 centímetro do mapa', 'Toque em cada centímetro para ver quanto ele vale na rua.'),
    ],
  }),
}
