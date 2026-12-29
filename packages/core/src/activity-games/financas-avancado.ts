import { PARADAS_FINANCEIRAS } from './financas-intermediario'
import type { FaiscaPagina } from './paginas'
/** Os títulos publicados também identificam a trilha. No mapa usamos o nome curto. */
export const JOGOS_AVANCADOS = [
  { name: 'Mercadinho', scene: 'A cesta do piquenique' },
  { name: 'De volta pra casa', scene: 'A viagem de volta' },
  { name: 'Cartão e saldo', scene: 'O cartão do suco' },
  { name: 'Na mochila', scene: 'O passeio da Debinha' },
  { name: 'Duas barracas', scene: 'O preço da entrega' },
  { name: 'Os pacotes', scene: 'Maçãs para repartir' },
  { name: 'Cofrinho da bola', scene: 'Falta pouco!' },
  { name: 'Guardar para depois', scene: 'Hoje e depois' },
  { name: 'Dois destinos', scene: 'Hoje e amanhã' },
  { name: 'Chega a tempo?', scene: 'A hora da festa' },
  { name: 'As duas caixas', scene: 'Antes de escolher' },
  { name: 'O combinado', scene: 'Quando volta?' },
  { name: 'Para onde vai?', scene: 'Quem vai devolver?' },
  { name: 'Sobe ou desce?', scene: 'Um pedacinho da loja' },
  { name: 'Na bolsa', scene: 'A troca na bolsa' },
  { name: 'Dois combinados', scene: 'Emprestar ou participar?' },
  { name: 'Desafio da Faísca', scene: 'Meu plano para o parque' },
] as const
export const PARADAS_AVANCADAS = PARADAS_FINANCEIRAS.map((stop, i) => ({
  ...stop,
  mechanic: 'decisoes' as const,
  intermediario: stop.number,
  title: `${JOGOS_AVANCADOS[i]?.name} · Moedinhas e planos`,
  home:
    [
      'Mostre com fichas o que faltou ou sobrou.',
      'Peça para mostrar quanto ficou livre para o lanche.',
      'Acompanhem as fichas da conta até a loja.',
      'O que falta na mochila da Debinha?',
      'Juntem a entrega ao preço de cada suco.',
      'Contem os pacotes inteiros e incluam uma entrega.',
      'Montem grupos de duas fichas até a meta.',
      'Peça para mostrar de onde vieram as novas fichas.',
      'Qual parte ainda pode ser usada hoje?',
      'Mostre na linha qual caixa abre a tempo.',
      'Vejam se as fichas estarão disponíveis no dia certo.',
      'Compare a data prometida com o dia da festa.',
      'Quem recebeu as fichas da Debinha?',
      'Usem duas fileiras para mostrar dois resultados possíveis.',
      'Mostre quem ficou com a ação e quem recebeu as fichas.',
      'Compare um valor combinado com dois resultados possíveis.',
      'Separem a volta antes de contar as fichas livres.',
    ][i] ?? stop.home,
}))
export const PAGINAS_AVANCADAS: Readonly<Record<number, FaiscaPagina>> = {
  '1': {
    fala: 'Temos cinco fichas para o lanche.',
    rodadas: [
      'Junte a maçã e o suco. Veja se as fichas dão.',
      'Coloque o pão na cesta.',
      'Monte um lanche com duas coisas e deixe duas fichas.',
    ],
    ajudar: [
      'Junte os preços das etiquetas antes de pagar.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: ['Quanto custou o lanche?', 'Consegue explicar a escolha usando o desenho?'],
  },
  '2': {
    fala: 'A volta para casa custa duas fichas.',
    rodadas: [
      'Separe duas fichas para a viagem.',
      'Separe duas para a volta. Depois, uma para a maçã.',
      'Separe três para a volta e duas para o pão.',
    ],
    ajudar: [
      'Veja o que fica livre depois de separar os grupos.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: ['Quanto sobra para brincar?', 'Consegue explicar a escolha usando o desenho?'],
  },
  '3': {
    fala: 'Debinha tem um cartão de débito. A conta está vazia.',
    rodadas: [
      'Passe o cartão para tentar comprar o suco.',
      'Pague o suco com o cartão.',
      'Pague o suco e tente comprar o bolo.',
    ],
    ajudar: [
      'O dinheiro do cartão de débito vem da conta.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: ['Quanto falta para o bolo?', 'Consegue explicar a escolha usando o desenho?'],
  },
  '4': {
    fala: 'Debinha já tem uma capa. Ela quer uma bola.',
    rodadas: [
      'Descubra se Debinha já guardou o preço da bola.',
      'Abra as pistas do material que Debinha ganhou.',
      'Abra as pistas da saída da escola.',
    ],
    ajudar: [
      'Veja as pistas da Debinha antes de escolher.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'O que levar primeiro para ficar seca?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '5': {
    fala: 'O mesmo suco tem duas etiquetas.',
    rodadas: [
      'Inclua a entrega nas duas barracas.',
      'Veja as duas contas completas.',
      'Compare os totais com a entrega.',
    ],
    ajudar: [
      'Confira o preço do suco e da entrega em cada barraca.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Onde o pedido custa cinco fichas?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '6': {
    fala: 'Hoje só precisamos de uma maçã.',
    rodadas: [
      'Monte um pedido em cada barraca.',
      'Peça três maçãs em cada lugar. Pode sobrar uma.',
      'Compare os dois pedidos para quatro crianças.',
    ],
    ajudar: [
      'Conte os pacotes de cada loja. A entrega entra só uma vez.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Quantas fichas custa o pedido mais barato?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '7': {
    fala: 'Já temos quatro fichas para a bola.',
    rodadas: [
      'Guarde mais duas fichas no cofrinho da bola.',
      'Complete a fileira. Entram duas fichas de cada vez.',
      'Complete o cofrinho. Entram duas fichas de cada vez.',
    ],
    ajudar: [
      'Cada vez entram duas fichas na fileira.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Quantas vezes você guardou duas fichas?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '8': {
    fala: 'Amanhã tem passeio. Vamos guardar um pouco?',
    rodadas: [
      'Guarde duas fichas no cofrinho.',
      'Toque no relógio. Depois, abra a caixa.',
      'Guarde as duas e abra a caixa depois.',
    ],
    ajudar: [
      'Veja o que fica livre depois de separar os grupos.',
      'Veja se alguém colocou ou tirou fichas.',
    ],
    observar: ['Quantas ficaram na caixa?', 'Consegue explicar a escolha usando o desenho?'],
  },
  '9': {
    fala: 'Há sete fichas. A bola custa duas.',
    rodadas: [
      'Use quatro no suco e guarde duas no cofrinho.',
      'Use quatro no suco e guarde duas para depois.',
      'Use três no pão e guarde duas para amanhã.',
    ],
    ajudar: [
      'Veja o que fica livre depois de separar os grupos.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Qual é o maior preço que ainda cabe?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '10': {
    fala: 'A caixa B devolve mais. A festa é daqui a dois dias.',
    rodadas: [
      'Toque nas duas caixas. Veja o dia em que cada uma abre.',
      'Toque nas duas caixas outra vez.',
      'Veja o dia e as fichas de cada caixa.',
    ],
    ajudar: [
      'A bandeira marca a hora em que você precisa das fichas.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Qual caixa dá mais fichas até a festa?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '11': {
    fala: 'Uma caixa abre hoje. A outra abre daqui a três dias.',
    rodadas: [
      'Precisamos das fichas daqui a quatro dias. Toque nas duas caixas.',
      'Toque nas duas caixas. Veja quais abrem até lá.',
      'Precisamos das fichas daqui a dois dias. Toque nas duas caixas.',
    ],
    ajudar: [
      'A bandeira marca a hora em que você precisa das fichas.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Quantas fichas dá para usar daqui a dois dias?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '12': {
    fala: 'Quem empresta fica sem as fichas por um tempo. No dia combinado, elas voltam com mais uma.',
    rodadas: [
      'Toque nos dois combinados e veja o dia de cada um.',
      'Toque nos dois combinados. Veja o dia em que cada um devolve.',
      'Veja quantas fichas voltam e em que dia.',
    ],
    ajudar: [
      'Confira a data que cada um combinou para devolver.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Qual papel promete devolver mais fichas em até quatro dias?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '13': {
    fala: 'O governo cuida da rua, da escola e do hospital. Para fazer uma ponte, ele pede fichas emprestadas.',
    rodadas: [
      'Siga a seta do título e veja quem recebeu.',
      'Leve a ficha a quem pediu desta vez.',
      'Mostre quem recebe no novo combinado.',
    ],
    ajudar: [
      'Siga a seta. Quem recebe o empréstimo precisa devolver.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Quem deve devolver as fichas para Debinha?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '14': {
    fala: 'A padaria foi dividida em pedacinhos iguais. Debinha comprou um. Esse pedacinho se chama ação.',
    rodadas: [
      'Teste dois caminhos para a ação de cinco.',
      'Veja o preço de hoje e teste o que pode vir depois.',
      'Compare as duas chegadas.',
    ],
    ajudar: [
      'Veja quanto valia antes e compare com cada caminho.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Quantas fichas há na fileira menor?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '15': {
    fala: 'Esta bolsa não é de carregar. É o lugar onde as pessoas compram e vendem ações.',
    rodadas: [
      'Faça a troca e veja o novo preço.',
      'Troque a ação e confira a nova etiqueta.',
      'Faça a troca e abra a nova etiqueta.',
    ],
    ajudar: [
      'Veja quem comprou e qual preço apareceu depois.',
      'Convide a criança a prever e conferir com as peças.',
    ],
    observar: [
      'Se vendesse por três, quantas fichas perderia?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '16': {
    fala: 'Quem empresta recebe de volta. Quem compra um pedacinho da padaria vira dono junto.',
    rodadas: [
      'A ação custou cinco. Teste os dois caminhos dela.',
      'Compare o caminho de três e o de sete.',
      'Veja o valor combinado e os dois caminhos da ação.',
    ],
    ajudar: [
      'Veja quanto valia antes e compare com cada caminho.',
      'O empréstimo tem um combinado. A ação pode mudar de preço.',
    ],
    observar: [
      'Quem emprestou espera receber quantas fichas?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
  '17': {
    fala: 'O baú esconde um convite para o parque!',
    rodadas: [
      'Leve duas coisas e deixe uma ficha para a volta.',
      'Separe três para a viagem e três para amanhã.',
      'Teste as caixas. Depois, separe duas para a volta.',
    ],
    ajudar: [
      'Junte os preços das etiquetas antes de pagar.',
      'A bandeira marca a hora em que você precisa das fichas.',
    ],
    observar: [
      'Se guardar duas para a volta, quanto fica para a festa?',
      'Consegue explicar a escolha usando o desenho?',
    ],
  },
}
