import type { FinanceEdition } from './screen'

/** Um percurso de "Por objetivo": o desenho, o nome, a frase e os quatro jogos. */
export type Percurso = readonly [
  desenho: string,
  nome: string,
  frase: string,
  jogos: readonly number[],
]

/** Os percursos do Realizador: as janelas dos boards e o convite do mapa leem daqui. */
export const PERCURSOS: Partial<Record<FinanceEdition, readonly Percurso[]>> = {
  realizador: [
    [
      'wallet',
      'Organizar o mês',
      'Separe o que entra, o que sai e o que tem destino certo.',
      [4, 6, 43, 30],
    ],
    [
      'basket',
      'Comparar compras',
      'Confira o custo por unidade, descontos e parcelamentos.',
      [5, 8, 11, 12],
    ],
    [
      'phone',
      'Usar serviços com segurança',
      'Confira um Pix, examine uma oferta e identifique quem responde por ela.',
      [2, 27, 29, 36],
    ],
    [
      'graph',
      'Entender investimentos',
      'Compare prazo, acesso, risco e o que o dinheiro compra.',
      [15, 16, 25, 48],
    ],
  ],
  'realizador-intermediario': [
    [
      'wallet',
      'Planejar com prazos',
      'Confira o saldo de hoje, a meta mensal e a data em que o recurso ficará disponível.',
      [4, 6, 43, 16],
    ],
    [
      'basket',
      'Avaliar uma compra',
      'Inclua frete, mudança de preço e parcelas na decisão.',
      [5, 8, 11, 12],
    ],
    [
      'phone',
      'Conferir uma oferta',
      'Distinga uma cobrança real de uma mensagem e confira a proteção de cada produto.',
      [2, 27, 29, 36],
    ],
    [
      'graph',
      'Comparar rendimentos',
      'Separe juros de aportes e confronte o retorno com as datas e os preços.',
      [10, 15, 18, 25],
    ],
  ],
  'realizador-avancado': [
    [
      'wallet',
      'Garantir dinheiro na data certa',
      'Separe o que já tem destino. Teste uma falta de caixa, ajuste os aportes e confira quando o recurso fica disponível.',
      [4, 11, 43, 15],
    ],
    [
      'basket',
      'Negociar uma compra',
      'Compare o que tem uso, a base do desconto, o valor do dinheiro no tempo e a promoção por quantidade.',
      [3, 8, 26, 5],
    ],
    [
      'bank',
      'Verificar uma oferta financeira',
      'Confira quem define a taxa, a origem da proposta, o que está coberto e as dívidas no seu nome.',
      [2, 27, 22, 48],
    ],
    [
      'graph',
      'Avaliar o retorno real',
      'Separe os juros do dinheiro novo. Meça o efeito dos preços e dos custos.',
      [31, 12, 25, 45],
    ],
  ],
}
