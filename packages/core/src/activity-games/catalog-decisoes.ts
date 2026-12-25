import { libraryLearnerName } from '../activity-library/learner-names'
import { ActivityManifestSchema } from '../activity-manifests/schemas'
import type { FaiscaFinCatalogActivity } from './catalog-financas'
import { cenaDecisao } from './cenas-decisoes'
import { PARADAS_AVANCADAS } from './financas-avancado'
import { FAISCA_FINANCAS_NAMESPACE, financasActivityEntry } from './manifests-financas'

/** Somente gerador, editor e testes. Não exportar para o player. */
const games = [
  {
    key: 'olitef-faisca-avancado-autoral-dinheiro',
    objective:
      'Reconhecer uma troca e indicar que os recursos disponíveis mudam quando são usados.',
    lesson: 'olitef-faisca-fundamentos-a01-p01',
    slug: 'autoral-dinheiro',
    answers: [
      {
        accepted: [1],
        hint: 'Compare o preço dos dois com as cinco fichas da carteira.',
        explanation: 'Os dois custam sete. Faltam duas fichas!',
      },
      {
        accepted: [1],
        hint: 'Conte só as fichas que ficaram na carteira.',
        explanation: 'Você usou duas das seis. Sobraram quatro.',
      },
      {
        accepted: [3],
        hint: 'Troque o bolo por algo mais barato. Confira a sobra.',
        explanation: 'A maçã e o suco custam cinco. Duas ficam para a volta.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-orcamento',
    objective: 'Indicar o que saiu e o que ficou numa pequena coleção.',
    lesson: 'olitef-faisca-fundamentos-a02-p02',
    slug: 'autoral-orcamento',
    answers: [
      {
        accepted: [1],
        hint: 'Conte só as fichas que ficaram fora da viagem.',
        explanation: 'Duas para a volta e três livres!',
      },
      {
        accepted: [2],
        hint: 'Olhe a carteira depois de separar os dois grupos.',
        explanation: 'Duas mais uma saíram da carteira. Ficaram três.',
      },
      {
        accepted: [1],
        hint: 'Confira o preço da volta antes de comprar o pão.',
        explanation: 'Você planejou a volta e o pão. Ainda tem duas!',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-pagamentos',
    objective: 'Acompanhar, numa imagem, que o pagamento movimenta um saldo e não cria dinheiro.',
    lesson: 'olitef-faisca-fundamentos-a01-p02',
    slug: 'autoral-pagamentos',
    answers: [
      {
        accepted: [1],
        hint: 'Procure alguma ficha que tenha entrado na conta.',
        explanation: 'A conta está vazia. O cartão sozinho não paga o suco.',
      },
      {
        accepted: [1],
        hint: 'Duas fichas vão para a loja. Conte as que ficam.',
        explanation: 'O cartão usou duas da conta. Agora há três.',
      },
      {
        accepted: [1],
        hint: 'Compare as fichas que ficaram na conta com o preço do bolo.',
        explanation: 'Restaram quatro. Falta uma para o bolo e a conta continua com quatro.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-necessidades',
    objective: 'Escolher entre duas opções por uma necessidade visível na história.',
    lesson: 'olitef-faisca-fundamentos-a02-p01',
    slug: 'autoral-necessidades',
    answers: [
      {
        accepted: [0],
        hint: 'Veja se Debinha está protegida e se guardou o suficiente.',
        explanation: 'Com a capa e as fichas guardadas, a bola já é uma opção.',
      },
      {
        accepted: [0, 1],
        hint: 'Ela já tem caderno e lápis. Qual brincadeira pode ficar para depois?',
        explanation: 'A pipa e a bola podem esperar. As duas escolhas valem.',
      },
      {
        accepted: [2],
        hint: 'O caderno já está na mochila. O que cobre a cabeça?',
        explanation: 'O guarda-chuva protege da chuva. O brinquedo pode esperar.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-precos',
    objective: 'Comparar dois preços representados por fichas para a mesma quantidade.',
    lesson: 'olitef-faisca-fundamentos-a03-p01',
    slug: 'autoral-precos',
    answers: [
      {
        accepted: [1],
        hint: 'Some a entrega ao preço em cada barraca.',
        explanation: 'Com a entrega, são cinco em A e quatro em B.',
      },
      {
        accepted: [1],
        hint: 'Em A, junte duas ao preço. Em B, a entrega já está incluída.',
        explanation: 'A cobra seis no total. B cobra cinco.',
      },
      {
        accepted: [3],
        hint: 'Olhe se alguma conta passa de cinco.',
        explanation: 'As duas custam cinco. Você pode escolher qualquer uma.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-experiencia-ofertas',
    objective: 'Preço de etiqueta, preço unitário e gasto para a necessidade podem divergir.',
    lesson: 'olitef-faisca-fundamentos-a03-p01',
    slug: 'experiencia-ofertas',
    answers: [
      {
        accepted: [1],
        hint: 'Em A, o pacote vem com duas. Em B, dá para levar uma.',
        explanation: 'Uma maçã em B custa quatro. O pacote de A com entrega custa oito.',
      },
      {
        accepted: [1],
        hint: 'Compare as fileiras de fichas. A entrega entra uma vez só.',
        explanation: 'Três em B custam doze. Quatro em A custam catorze, e sobra uma.',
      },
      {
        accepted: [3],
        hint: 'Em A, dois pacotes já dão quatro maçãs. Junte a entrega uma vez.',
        explanation: 'Desta vez A ganha. Catorze fichas em vez de dezesseis.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-metas',
    objective: 'Relacionar o que já foi guardado ao que falta numa meta visual.',
    lesson: 'olitef-faisca-fundamentos-a03-p02',
    slug: 'autoral-metas',
    answers: [
      {
        accepted: [0],
        hint: 'Procure algum espaço vazio na fileira da bola.',
        explanation: 'Quatro mais duas! A bola já cabe no plano.',
      },
      {
        accepted: [1],
        hint: 'Cada vez entram duas fichas. Conte os pares de fichas novas.',
        explanation: 'Duas vezes duas são quatro fichas novas. Agora há oito.',
      },
      {
        accepted: [2],
        hint: 'As duas primeiras já estavam no cofrinho. Conte só os pares que chegaram.',
        explanation: 'Três vezes duas são seis. Com as duas do cofrinho, deu oito.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-poupar',
    objective: 'Reconhecer que uma nova ficha pode vir de um novo aporte, e não da caixa.',
    lesson: 'olitef-faisca-fundamentos-a04-p01',
    slug: 'autoral-poupar',
    answers: [
      {
        accepted: [0],
        hint: 'Confira as fichas que estão fora do cofrinho.',
        explanation: 'Você guardou duas para depois e deixou duas para hoje.',
      },
      {
        accepted: [1],
        hint: 'O tempo passou. Alguma ficha entrou ou saiu?',
        explanation: 'As quatro continuam lá. Esta caixa só guarda. Ela não dá ficha a mais.',
      },
      {
        accepted: [4],
        hint: 'Conte as quatro de antes e as duas que Debinha colocou.',
        explanation: 'Agora são seis. A diferença veio das duas que Debinha guardou.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-experiencia-orcamento',
    objective: 'Uma peça usada sai do disponível; a mesma peça não pode financiar dois destinos.',
    lesson: 'olitef-faisca-fundamentos-a02-p02',
    slug: 'experiencia-orcamento',
    answers: [
      {
        accepted: [1],
        hint: 'Conte as livres sem mexer no que foi guardado.',
        explanation: 'Só ficou uma livre. Falta uma para a bola.',
      },
      {
        accepted: [0],
        hint: 'Veja o que mudou na carteira com uma ficha a mais.',
        explanation: 'Agora sobraram duas livres. Dá para pagar a bola!',
      },
      {
        accepted: [2],
        hint: 'As duas do cofrinho são para depois. Olhe só as livres.',
        explanation: 'Você pode gastar até três sem abrir o cofrinho.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-experiencia-liquidez',
    objective: 'Uma taxa maior não resolve uma data de acesso incompatível.',
    lesson: 'olitef-faisca-fundamentos-a04-p02',
    slug: 'experiencia-liquidez',
    answers: [
      {
        accepted: [0],
        hint: 'Compare o dia da festa com o dia em que a caixa B abre.',
        explanation: 'B dá mais fichas, mas só abre depois da festa.',
      },
      {
        accepted: [2],
        hint: 'A festa mudou. Veja se a caixa B ainda está fechada na festa.',
        explanation: 'A festa é daqui a cinco dias. Até lá, as duas já abriram.',
      },
      {
        accepted: [1],
        hint: 'Pode abrir no dia da festa. Compare as duas quantidades.',
        explanation: 'B abre no dia da festa e libera sete. A libera cinco.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-risco',
    objective: 'Relacionar o momento da necessidade à possibilidade de acesso.',
    lesson: 'olitef-faisca-fundamentos-a04-p02',
    slug: 'autoral-risco',
    answers: [
      {
        accepted: [1],
        hint: 'Procure quantas fichas cada caixa devolve. A tela mostra esse número?',
        explanation: 'As duas abrem a tempo. Falta saber quanto cada uma devolve.',
      },
      {
        accepted: [0],
        hint: 'A caixa de hoje já está aberta. Quando a outra abre?',
        explanation: 'A já está aberta. B só abre daqui a três dias.',
      },
      {
        accepted: [2],
        hint: 'As fichas da caixa fechada ainda não podem sair.',
        explanation: 'Só as quatro de A estão livres. As seis de B precisam esperar.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-renda-fixa',
    objective: 'Reconhecer que um empréstimo tem um combinado a conhecer.',
    lesson: 'olitef-faisca-fundamentos-a05-p01',
    slug: 'autoral-renda-fixa',
    answers: [
      {
        accepted: [0],
        hint: 'Os dois começam com quatro. Compare os calendários.',
        explanation: 'As datas de devolução são diferentes. É preciso conferir o prazo.',
      },
      {
        accepted: [0],
        hint: 'Ache a bandeira. Qual papel devolve antes dela?',
        explanation: 'A devolve daqui a dois dias. B só devolve daqui a quatro.',
      },
      {
        accepted: [1],
        hint: 'O dia da bandeira também vale. Compare as fichas dos dois papéis.',
        explanation: 'Os dois prazos servem. B combina devolver seis em vez de cinco.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-titulos-publicos',
    objective: 'Identificar quem recebeu um empréstimo no desenho de um título público.',
    lesson: 'olitef-faisca-fundamentos-a05-p02',
    slug: 'autoral-titulos-publicos',
    answers: [
      {
        accepted: [1],
        hint: 'Veja onde a ficha foi parar. Quem combinou devolver?',
        explanation: 'O governo recebeu o empréstimo e combinou devolver.',
      },
      {
        accepted: [1],
        hint: 'Siga o novo pedido. Quem ficou com a ficha da Debinha?',
        explanation: 'O banco recebeu. Mudou quem precisa devolver.',
      },
      {
        accepted: [3],
        hint: 'No título público, siga a seta até o prédio do governo.',
        explanation: 'No título público, quem pede emprestado é o governo. É ele quem devolve.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-acoes',
    objective: 'Perceber que o valor de uma participação pode aumentar ou diminuir.',
    lesson: 'olitef-faisca-fundamentos-a06-p01',
    slug: 'autoral-acoes',
    answers: [
      {
        accepted: [1],
        hint: 'Olhe o caminho que termina abaixo de cinco.',
        explanation: 'Ela pode valer quatro ou seis. Subir não é certeza.',
      },
      {
        accepted: [0],
        hint: 'Olhe o caminho do que pode vir depois. Quantas fichas ele mostra?',
        explanation: 'Hoje ela subiu para seis. Amanhã pode cair para quatro.',
      },
      {
        accepted: [0],
        hint: 'Procure a fileira que ficou mais curta.',
        explanation: 'De seis para três, perdeu três de valor. Sete era outra possibilidade.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-autoral-bolsa',
    objective: 'Distinguir o que é negociado do ambiente organizado de negociação.',
    lesson: 'olitef-faisca-fundamentos-a06-p02',
    slug: 'autoral-bolsa',
    answers: [
      {
        accepted: [0],
        hint: 'Olhe a etiqueta nova. Ela continua em cinco?',
        explanation: 'O preço pode mudar, sim. Ele foi de cinco para quatro.',
      },
      {
        accepted: [1],
        hint: 'A bolsa é o lugar da troca. Veja quem ganhou a nova etiqueta.',
        explanation: 'A ação passou de seis para quatro. A bolsa continua sendo o lugar da troca.',
      },
      {
        accepted: [2],
        hint: 'Compare o que Debinha pagou com o que receberia agora.',
        explanation: 'Pagou cinco. Receberia três. A diferença é de duas fichas.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-experiencia-contratos',
    objective: 'Uma dívida e uma participação criam relações diferentes; resultado não é promessa.',
    lesson: 'olitef-faisca-fundamentos-a06-p01',
    slug: 'experiencia-contratos',
    answers: [
      {
        accepted: [1],
        hint: 'Veja se o outro caminho de cinco também subiu.',
        explanation: 'Ela só subiu naquele caminho. No outro, caiu para quatro.',
      },
      {
        accepted: [1],
        hint: 'O caminho que cai mostra que o valor pode mudar.',
        explanation: 'Sete foi um resultado possível. Não é uma promessa de devolução.',
      },
      {
        accepted: [3],
        hint: 'Procure o papel do empréstimo. A ação tem dois caminhos.',
        explanation: 'O empréstimo prevê cinco. Na ação, dois e seis são possibilidades.',
      },
    ],
  },
  {
    key: 'olitef-faisca-avancado-desafio-parque',
    objective: 'Planejar uma compra, reservar a volta e verificar o prazo de acesso às fichas.',
    slug: 'desafio-parque',
    answers: [
      {
        accepted: [1],
        hint: 'Experimente tirar o suco e levar o pão.',
        explanation: 'Maçã e pão custam cinco. Uma ficha garante a volta!',
      },
      {
        accepted: [0],
        hint: 'Deixe os dois grupos protegidos e olhe a carteira.',
        explanation: 'Duas livres para o lanche. O passeio e a reserva estão garantidos!',
      },
      {
        accepted: [2],
        hint: 'Só a caixa que abre a tempo pode pagar a volta. Separe duas.',
        explanation: 'Você contou o prazo e guardou a volta. Quatro para a festa!',
      },
    ],
  },
]
export const DECISOES_FINANCEIRAS = games.map(
  (
    { answers, ...meta },
    i,
  ): FaiscaFinCatalogActivity & { key: string; objective: string; lesson?: string } => {
    const stop = PARADAS_AVANCADAS[i]
    if (!stop) throw new Error('Falta uma parada.')
    function make(round: number) {
      const config = { mechanic: 'decisoes' as const, game: i + 1, round }
      const scene = cenaDecisao(config)
      const answer = answers[round - 1]
      if (!answer) throw new Error('Falta uma solução.')
      return {
        prompt: scene.ask,
        hints: [answer.hint],
        config,
        solution: { mechanic: config.mechanic, ...answer },
      }
    }
    return { ...stop, ...meta, desafio: stop.island === 5, rounds: [make(1), make(2), make(3)] }
  },
)
export function createFaiscaFinancasAvancadoManifest() {
  const key = 'educacao-financeira-faisca-avancado'
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_FINANCAS_NAMESPACE,
    key,
    contentVersion: 3,
    library: {
      slug: key,
      title: 'Educação financeira • Faísca • Avançado',
      description:
        'Moedinhas e planos. Compare compras, prazos e combinados em oito paradas e um baú, com três rodadas por jogo.',
      curriculumFramework: null,
      learner: libraryLearnerName(key),
    },
    activities: DECISOES_FINANCEIRAS.map(financasActivityEntry),
  })
}
