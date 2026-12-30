import type { Faixa } from '../computador/missao'
export type Aula = { titulo: string; parada: string; objetivo: string; dica: string }
type Modulo = [string, Aula, Aula, Aula]
type Curso = { nome: string; bncc: string; modulos: [Modulo, Modulo, Modulo]; revisao: string }
const a = (titulo: string, parada: string, objetivo: string, dica: string): Aula => ({
  titulo,
  parada,
  objetivo,
  dica,
})
export const cursos: Record<Faixa, Curso> = {
  faisca: {
    nome: 'Faísca',
    bncc: 'EF01MA03',
    modulos: [
      [
        'Quem veio à feira?',
        a(
          'O primeiro cliente',
          'A feirinha do Zappy',
          'Reconhecer o pedido.',
          'Ouça o Zappy. Procure a mesma figura na banca.',
        ),
        a(
          'Mais uma igual',
          'Um par de frutas',
          'Separar duas peças iguais.',
          'Toque uma vez. Toque de novo na mesma peça.',
        ),
        a(
          'Uma de cada',
          'Um par diferente',
          'Montar um par diferente.',
          'Olhe os dois desenhos. Qual peça ainda falta?',
        ),
      ],
      [
        'Uma cesta para levar',
        a(
          'Contar até três',
          'Três do mesmo tipo',
          'Contar os itens para três clientes.',
          'Conte os espaços. Cada peça ocupa um lugar.',
        ),
        a(
          'Quem se repete?',
          'Duas e mais uma',
          'Identificar o produto repetido.',
          'Pegue as duas iguais. Agora procure a que sobrou.',
        ),
        a(
          'Muitas cores',
          'As três amigas',
          'Entregar três produtos diferentes.',
          'Veja os três desenhos. Pegue uma de cada.',
        ),
      ],
      [
        'Cuidar do pedido',
        a(
          'Posso trocar?',
          'Trocas na banca',
          'Corrigir uma escolha.',
          'Para trocar, toque na peça certa e depois na errada.',
        ),
        a(
          'Olhe de novo',
          'A cesta surpresa',
          'Comparar a cesta e o pedido.',
          'Aponte um desenho do pedido e ache o par dele na cesta.',
        ),
        a(
          'Hora de entregar',
          'Entrega na feira',
          'Conferir antes da entrega.',
          'Conte as peças e olhe os tipos. Depois, toque em Conferir.',
        ),
      ],
    ],
    revisao: 'Olhe o pedido de cada pessoa. Confira antes de entregar.',
  },
  explorador: {
    nome: 'Explorador',
    bncc: 'EF02MA20',
    modulos: [
      [
        'A banca e as moedas',
        a(
          'Quanto custa?',
          'Minha quitanda',
          'Ler o preço de uma fruta.',
          'Compare as moedas do pedido com o preço de cada fruta.',
        ),
        a(
          'Juntar dois preços',
          'Dois preços',
          'Somar dois valores.',
          'Escolha uma fruta. Quanto ainda falta para chegar ao total?',
        ),
        a(
          'Respeitar preferências',
          'Iguais ou diferentes',
          'Atender ao gosto do cliente.',
          'Leia se a pessoa quer frutas iguais ou de tipos diferentes.',
        ),
      ],
      [
        'O combinado vale',
        a(
          'Três lugares',
          'Uma cesta maior',
          'Somar três preços.',
          'Some duas frutas primeiro. Reserve moedas para a terceira.',
        ),
        a(
          'Uma fruta de fora',
          'Escolhas da família',
          'Respeitar uma restrição.',
          'Veja o que fica de fora antes de começar a somar.',
        ),
        a(
          'O item que não pode faltar',
          'Pedido especial',
          'Incluir o item pedido.',
          'Coloque o item obrigatório e use as moedas restantes.',
        ),
      ],
      [
        'Dinheiro contado',
        a(
          'Até quanto?',
          'Cabe no bolso',
          'Distinguir limite de valor exato.',
          'Quando o pedido diz “até”, pode sobrar dinheiro.',
        ),
        a(
          'Trocar sem perder a conta',
          'Uma troca justa',
          'Rever o total depois da troca.',
          'Tire o preço da fruta que saiu. Some o da que entrou.',
        ),
        a(
          'Conferência da banca',
          'A fila da quitanda',
          'Conferir pedido, quantidade e preço.',
          'Confira os três pontos antes de entregar a cesta.',
        ),
      ],
    ],
    revisao: 'Observe as preferências e confira se o valor é exato ou um limite.',
  },
  construtor: {
    nome: 'Construtor',
    bncc: 'EF04MA25',
    modulos: [
      [
        'Abrir a barraca',
        a(
          'De olho na fila',
          'Barraca de limonada',
          'Estimar quantos copos vender.',
          'Veja quantas pessoas comprariam um copo pelo preço de referência.',
        ),
        a(
          'Quantos preparar?',
          'Jarra na medida',
          'Escolher o tamanho do lote.',
          'Compare o que vai preparar com a fila prevista.',
        ),
        a(
          'Dinheiro que entra',
          'Moedas no balcão',
          'Calcular a receita das vendas.',
          'Multiplique a quantidade vendida pelo preço de cada copo.',
        ),
      ],
      [
        'O que custa produzir?',
        a(
          'Ingredientes',
          'A compra de limões',
          'Calcular o gasto de produção.',
          'Cada copo preparado usa ingredientes, mesmo quando sobra.',
        ),
        a(
          'O preço do limão mudou',
          'Uma nova receita',
          'Rever o preço diante do custo.',
          'Compare o preço cobrado com o gasto para preparar um copo.',
        ),
        a(
          'O que fica na barraca',
          'Caixa do dia',
          'Distinguir lucro e receita.',
          'Tire o gasto com todos os copos do dinheiro recebido.',
        ),
      ],
      [
        'Preço e procura',
        a(
          'Uma promoção',
          'A fila aumentou',
          'Ajustar o preço para atrair clientes.',
          'Um real a menos atrai duas pessoas. Veja se ainda há lucro.',
        ),
        a(
          'Nem falta, nem sobra',
          'Uma tarde movimentada',
          'Ajustar a produção à demanda.',
          'Ao mudar o preço, conte de novo quantos copos a fila pode comprar.',
        ),
        a(
          'Fechar o caixa',
          'Antes de fechar',
          'Equilibrar vendas, lucro e sobras.',
          'Confira a meta de clientes, as sobras e o lucro na mesma rodada.',
        ),
      ],
    ],
    revisao: 'Escolha preço e quantidade em conjunto. Cada lote deve dar lucro sem sobras.',
  },
  inventor: {
    nome: 'Inventor',
    bncc: 'EF06CO05',
    modulos: [
      [
        'Escutar antes de criar',
        a(
          'A mochila ideal',
          'Laboratório de ideias',
          'Separar duas necessidades.',
          'Leia a fala da pessoa. Identifique como ela leva e protege os objetos.',
        ),
        a(
          'Um aviso que funciona',
          'Um recado a tempo',
          'Combinar canal e horário de aviso.',
          'Descubra como a pessoa percebe o sinal e quando precisa dele.',
        ),
        a(
          'Lanche sem surpresas',
          'Cada coisa em seu lugar',
          'Testar uma combinação de recursos.',
          'Decida o que vai dentro da lancheira e como ela deve funcionar por fora.',
        ),
      ],
      [
        'Testar e aprender',
        a(
          'Caminhos acessíveis',
          'Uma escola para todos',
          'Adaptar um mapa ao modo de uso.',
          'Pense em como a pessoa vai ler as orientações e onde usará o mapa.',
        ),
        a(
          'Um canteiro em equipe',
          'Ideias que crescem',
          'Rever uma parte do protótipo.',
          'Confira o resultado. Preserve o que funcionou e mude a outra parte.',
        ),
        a(
          'Como ouvir o público',
          'Mostra interativa',
          'Planejar a coleta de opiniões.',
          'Escolha como apresentar a ideia e como receber a resposta do público.',
        ),
      ],
      [
        'Serviços úteis',
        a(
          'Entrar no torneio',
          'Uma vaga na equipe',
          'Conciliar inscrição e confirmação.',
          'A pessoa consegue usar o canal escolhido para receber o comprovante?',
        ),
        a(
          'Dar nova vida',
          'Clube de trocas',
          'Facilitar a reutilização.',
          'Separe o modo de procurar o objeto da forma de reaproveitá-lo.',
        ),
        a(
          'Bicicletas na escola',
          'Vaga segura',
          'Testar a solução completa.',
          'Confira o que protege a bicicleta e o que ajuda a encontrar uma vaga.',
        ),
      ],
    ],
    revisao: 'Ouça cada pessoa e adapte as duas partes do quiosque ao que ela precisa.',
  },
  arquiteto: {
    nome: 'Arquiteto',
    bncc: 'EF08MA06',
    modulos: [
      [
        'A gráfica recebe um pedido',
        a(
          'O tamanho do lote',
          'Fábrica de cadernos',
          'Ler quantidade e prazo.',
          'Divida o pedido pela produção diária e arredonde os dias para cima.',
        ),
        a(
          'O ritmo da equipe',
          'Equipe da vez',
          'Calcular a capacidade necessária.',
          'Compare a quantidade que a equipe consegue entregar com o pedido.',
        ),
        a(
          'Custo por unidade',
          'Preço do papel',
          'Estimar o custo total do material.',
          'Multiplique o preço de um caderno pelo tamanho da encomenda.',
        ),
      ],
      [
        'Organizar a produção',
        a(
          'Esperar pelo fornecedor',
          'Papel a caminho',
          'Contar o prazo de transporte.',
          'Some o tempo de entrega do material aos dias de trabalho.',
        ),
        a(
          'Diárias de trabalho',
          'A conta da equipe',
          'Calcular o custo da equipe.',
          'Pague por dia inteiro de produção, inclusive quando o último lote é menor.',
        ),
        a(
          'Comparar fornecedores',
          'Acordo local',
          'Comparar custo e prazo.',
          'O papel mais barato pode exigir uma equipe mais rápida. Compare o total.',
        ),
      ],
      [
        'Sustentar a gráfica',
        a(
          'Margem do pedido',
          'Sobra planejada',
          'Calcular o lucro previsto.',
          'Desconte da receita os materiais e todas as diárias.',
        ),
        a(
          'O limite de gasto',
          'Orçamento da gráfica',
          'Determinar o custo máximo.',
          'Subtraia o lucro mínimo da receita para obter o limite de gastos.',
        ),
        a(
          'Aceitar a encomenda',
          'A entrega da semana',
          'Cumprir prazo e margem.',
          'Confira primeiro a data de entrega e depois o lucro restante.',
        ),
      ],
    ],
    revisao: 'Compare os custos de cada combinação viável dentro do prazo da encomenda.',
  },
  visionario: {
    nome: 'Visionário',
    bncc: 'EM13MAT203',
    modulos: [
      [
        'Conhecer o público',
        a(
          'Copos que voltam',
          'Copo Circular',
          'Estimar a adesão ao aluguel.',
          'Consulte a previsão do público a R$ 5 antes de escolher a capacidade.',
        ),
        a(
          'Ler a curva de demanda',
          'O gráfico do evento',
          'Relacionar preço e procura.',
          'Toque em dois preços no gráfico e compare os volumes previstos.',
        ),
        a(
          'O tamanho da operação',
          'Lote sem ociosidade',
          'Evitar copos ociosos.',
          'Cobre-se pelo aluguel, mas a higienização vale para todo o lote.',
        ),
      ],
      [
        'Custos e alcance',
        a(
          'Transporte e lavagem',
          'Custo da operação',
          'Separar custos fixos e variáveis.',
          'Some transporte, higienização e campanha, quando houver.',
        ),
        a(
          'Ponto de equilíbrio',
          'O primeiro lucro',
          'Determinar o volume que paga os custos.',
          'Divida o custo pelo preço. Para ter lucro, a receita precisa superar o custo.',
        ),
        a(
          'Vale divulgar?',
          'Alcance da campanha',
          'Avaliar o retorno da campanha.',
          'Compare o custo de divulgar com o ganho dos aluguéis adicionais.',
        ),
      ],
      [
        'Impacto sustentável',
        a(
          'Mudar o preço',
          'Novos públicos',
          'Atingir mais pessoas sem perder margem.',
          'Compare reduzir o preço com divulgar o serviço para ampliar a procura.',
        ),
        a(
          'O limite de caixa',
          'Escolhas de investimento',
          'Respeitar o capital disponível.',
          'Confira se o gasto cabe no caixa antes de simular o evento.',
        ),
        a(
          'Impacto com lucro',
          'Balanço sustentável',
          'Conciliar reutilização e resultado.',
          'Use os aluguéis como medida de impacto e confira o lucro e as sobras.',
        ),
      ],
    ],
    revisao: 'Alcance a meta de reutilização de cada evento sem exceder o caixa nem gerar sobras.',
  },
  realizador: {
    nome: 'Realizador',
    bncc: 'EM13MAT203',
    modulos: [
      [
        'Ler a proposta',
        a(
          'O que o cliente aceita',
          'Proposta de serviço',
          'Identificar os limites da negociação.',
          'Separe o preço máximo da porcentagem que o cliente aceita adiantar.',
        ),
        a(
          'Quanto cobrar',
          'Preço negociado',
          'Comparar preços e custos.',
          'Some os gastos iniciais aos da entrega antes de propor um valor.',
        ),
        a(
          'Condições de pagamento',
          'Termos do contrato',
          'Calcular o adiantamento.',
          'Multiplique o preço pela fração negociada como entrada.',
        ),
      ],
      [
        'Planejar o caixa',
        a(
          'Antes de começar',
          'Saldo de abertura',
          'Calcular o saldo inicial disponível.',
          'Some a entrada ao caixa e desconte os gastos que vêm antes da entrega.',
        ),
        a(
          'O dinheiro a receber',
          'Parcela final',
          'Distinguir entrada e pagamento final.',
          'O adiantamento já faz parte do preço. Evite somar esse valor duas vezes.',
        ),
        a(
          'Um projeto viável',
          'Risco de caixa',
          'Distinguir liquidez de rentabilidade.',
          'Mesmo uma proposta lucrativa pode deixar o caixa negativo no início.',
        ),
      ],
      [
        'Negociar com margem',
        a(
          'Custo completo',
          'Resultado líquido',
          'Estimar o resultado do serviço.',
          'Subtraia do preço os gastos do início e da entrega.',
        ),
        a(
          'A faixa de negociação',
          'Dentro do orçamento',
          'Estabelecer o preço mínimo viável.',
          'Compare custos mais lucro mínimo com o teto informado pelo cliente.',
        ),
        a(
          'Fechar o contrato',
          'Condições finais',
          'Validar os termos da contratação.',
          'Verifique preço, limite de entrada, caixa inicial e lucro previsto.',
        ),
      ],
    ],
    revisao: 'Reveja cada proposta pelo ponto de vista do cliente e pelo caixa do prestador.',
  },
}
