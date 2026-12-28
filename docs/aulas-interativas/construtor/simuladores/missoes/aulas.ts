/**
 * As missões do computador que entram no Faça você das aulas do Construtor: `disciplina`, aula e
 * momento. Os pedidos repetem o que o roteiro da aula mostra.
 */
import {
  arquivo,
  comPergunta,
  type Missao,
  pasta,
} from '../../../../aulas-interativas-tecnico/computador/missao'
import { aPonte, desenhar, envio, mapaCompartilhado, nota, visitaAReserva } from './computacao'
import { acao, carrinhos, jornal, juros, semanas } from './financas'
import { planilha, votar } from './matematica'

const SETA = '0001000000110000011111111111111101111111001100000001000000000000'

const oSom: Missao = {
  nome: 'O som para a turma',
  fala: 'Em Ajustes, escolha a saída que permite à turma toda ouvir o canto da ave.',
  dica: 'Fones ficam nos ouvidos de uma pessoa só.',
  apps: 'Ajustes, Arquivos',
  arquivos: [arquivo('som', 'canto', 'Canto da ave', '', { art: 'passaro' })],
  passos: [
    [
      'Escolher a saída',
      'Ajustes',
      'Em Ajustes, escolha de onde sai o som. A turma toda precisa ouvir.',
      'São duas saídas. Uma fica nos ouvidos e a outra espalha o som pela sala.',
      'saida',
    ],
    [
      'Tocar o canto',
      'Arquivos',
      'Agora toque Canto da ave em Arquivos para testar.',
      'Em Este PC, toque no arquivo e depois em Abrir.',
      'saida + abriu:canto',
    ],
  ],
  faz: ['saida Caixas', 'abrir canto'],
  confere: [
    [
      'saida',
      'Caixas',
      'Falta escolher a saída do som em Ajustes.',
      { Fones: 'Com os fones, só uma pessoa ouve. Escolha a saída que enche a sala.' },
    ],
    ['abriu:canto', 'sim', 'Falta tocar Canto da ave para testar o som.'],
  ],
  fim: 'As caixas espalham o som pela sala, e a turma inteira ouve o canto.',
}

const oMapaDeHoje: Missao = {
  nome: 'O mapa de hoje',
  fala: 'Copie Mapa de hoje da Nuvem para Este PC. Depois, desligue a internet e abra a cópia.',
  dica: 'O que está em Este PC abre mesmo sem sinal.',
  apps: 'Arquivos, Ajustes, Texto, Lixeira',
  arquivos: [
    arquivo('texto', 'hoje', 'Mapa de hoje', 'Siga a trilha azul. A ponte está fechada.', {
      folder: 'nuvem',
      note: 'mudou hoje',
    }),
    arquivo('link', 'link', 'Link do mapa', 'Endereço do mapa na Nuvem'),
    pasta('fotos', 'Fotos', { note: '1 arquivo' }),
    arquivo('imagem', 'ponte', 'Ponte', '', { folder: 'fotos', art: 'ponte' }),
    arquivo('texto', 'ontem', 'Mapa de ontem', 'Siga a trilha verde.', { note: 'mudou ontem' }),
  ],
  passos: [
    [
      'Copiar da Nuvem',
      'Arquivos',
      'Abra a Nuvem e copie Mapa de hoje.',
      'Toque no mapa e depois em Copiar. O link não serve: ele só guarda o endereço.',
      'pegou:hoje',
    ],
    [
      'Colar em Este PC',
      'Arquivos',
      'A cópia está na sua mão. Cole em Este PC.',
      'Toque em Este PC e depois em Colar aqui.',
      'em:hoje:pc',
    ],
    [
      'Desligar a internet',
      'Ajustes',
      'O mapa já está em Este PC. Agora desligue a internet e veja se ele ainda abre.',
      'Procure Ajustes na barra do computador e toque na chave da internet.',
      'net=off',
    ],
    [
      'Abrir a cópia',
      'Arquivos',
      'Sem internet, abra Mapa de hoje em Este PC.',
      'A da Nuvem fica esperando a internet. Abra a que está em Este PC.',
      'semRede:hoje',
    ],
  ],
  faz: ['copiar hoje', 'colar pc', 'net off', 'abrir novo-1'],
  confere: [
    [
      'em:hoje:pc',
      'sim',
      'Falta uma cópia de Mapa de hoje em Este PC. O link só guarda o endereço.',
    ],
    ['em:hoje:nuvem', 'sim', 'O mapa saiu da Nuvem. Volte uma ação e use Copiar.'],
    ['semRede:hoje', 'sim', 'Desligue a internet e abra a cópia que está em Este PC.'],
  ],
  fim: 'A cópia de Este PC abriu sem sinal, e o arquivo da Nuvem continuou guardado.',
}

const aSeta: Missao = {
  ...desenhar({
    nome: 'A seta da trilha',
    oque: 'uma seta para a placa da trilha',
    arquivo: 'Seta',
    arte: SETA,
    cores: ['verde', 'laranja', 'escuro'],
  }),
  fala: 'Desenhe uma seta para a placa da trilha. Depois, salve o projeto e exporte a imagem.',
  perguntas: [
    {
      texto: 'Para mudar a cor da seta no Desenho, qual arquivo você abre?',
      opcoes: ['Imagem exportada', 'Projeto editável'],
      certa: 1,
      dica: 'Qual dos dois guarda os quadradinhos para você pintar de novo?',
      enganos: {
        'Imagem exportada': 'A imagem é a figura pronta. Para mudar uma parte, volte ao projeto.',
      },
    },
  ],
}

const oRelatorio: Missao = {
  nome: 'Um relatório seguro',
  fala: 'Anexe Total de aves e mande um recado de treino à equipe. A lista com os nomes das pessoas fica guardada.',
  dica: 'Olhe o nome do arquivo antes de anexar.',
  ...envio({ publico: 'Total de aves', corpo: 'Hoje: 12 garças e 5 tucanos.' }),
  passos: [
    [
      'Escolher o anexo',
      'Mensagens',
      'Em Mensagens, escolha Total de aves como anexo.',
      'Os arquivos para anexar aparecem ao lado do recado.',
      'anexoDe=publico',
    ],
    [
      'Escrever e enviar',
      'Mensagens',
      'Escreva um recado curto que diga o que vai no anexo. Depois, envie.',
      'Uma frase basta. Exemplo: “Segue o total de aves de hoje.”',
      'enviadoDe=publico',
    ],
    [
      'Responder',
      '',
      'O total já foi. Falta decidir onde fica a lista com os nomes. Responda embaixo.',
      'Pense em quem precisa ver os nomes das pessoas.',
      'respondeu',
    ],
  ],
  faz: ['anexo publico', 'enviar Segue o total de aves de hoje.'],
  confere: [
    [
      'enviadoDe',
      'publico',
      'Falta enviar o recado com Total de aves no anexo.',
      { privado: 'Essa lista tem dados das famílias. Troque o anexo e envie de novo.' },
    ],
  ],
  perguntas: [
    {
      texto: 'Onde guardar os dados da equipe?',
      opcoes: ['Pasta pública', 'Pasta restrita'],
      certa: 1,
      dica: 'Quem realmente precisa ver as fichas?',
      enganos: {
        'Pasta pública': 'Numa pasta pública, qualquer pessoa abre os nomes e endereços.',
      },
    },
  ],
  fim: 'O total fala das aves. Os nomes das pessoas ficam numa pasta que só a equipe abre.',
}

const aCamera: Missao = {
  nome: 'A câmera da trilha',
  fala: 'Escreva uma vantagem e um cuidado de usar a câmera na trilha.',
  dica: 'Vantagem é o que ajuda. Cuidado é o que pede atenção.',
  apps: 'Texto, Arquivos',
  escrever: {
    title: 'Câmera da trilha',
    lines: ['Vantagem: ', 'Cuidado: '],
    name: 'Câmera da trilha',
  },
  passos: [
    [
      'Escrever a vantagem',
      'Texto',
      'Na primeira linha, escreva em que a câmera ajuda a equipe.',
      'Pense na mata à noite, quando ninguém da equipe está lá.',
      'escreveu:0',
    ],
    [
      'Escrever o cuidado',
      'Texto',
      'Na segunda linha, escreva um cuidado com as imagens.',
      'Uma pessoa pode ter aparecido sem querer. O que fazer antes de mostrar?',
      'escreveu:0 + escreveu:1',
    ],
    [
      'Salvar',
      'Texto',
      'Agora salve a nota com um nome.',
      'O nome e o botão Salvar ficam no pé da janela.',
      'escreveu:0 + escreveu:1 + escreveu',
    ],
  ],
  faz: [
    'rascunho:Texto Vantagem: vê os bichos à noite.\nCuidado: revisar as imagens antes de mostrar.',
    'salvar:pc texto|Câmera da trilha|Vantagem: vê os bichos à noite.\nCuidado: revisar as imagens antes de mostrar.',
  ],
  confere: [
    ['escreveu:0', 'sim', 'Falta escrever a vantagem, com duas palavras ou mais.'],
    ['escreveu:1', 'sim', 'Falta escrever o cuidado, com duas palavras ou mais.'],
    ['escreveu', 'sim', 'Falta salvar a nota com um nome.'],
  ],
  fim: 'A câmera vê a mata à noite. As imagens ainda precisam que uma pessoa revise e proteja.',
}

const aEdicaoDeHoje: Missao = {
  nome: 'A edição de hoje',
  fala: 'Monte o boletim: anexe a imagem que a turma autorizou, mande o recado e escolha a manchete e o crédito.',
  dica: 'Só vai ao boletim o que tem autorização. Repetição e ensaio não contam.',
  apps: 'Arquivos, Texto, Mensagens',
  recado: { to: 'Equipe do boletim' },
  arquivos: [
    arquivo('imagem', 'arte', 'Desenho da turma', '', { art: 'passaro', note: 'pode usar' }),
    arquivo('imagem', 'foto', 'Foto da família', '', { art: 'casa', note: 'sem autorização' }),
    arquivo(
      'texto',
      'registros',
      'Registros',
      '1. Garça no lago.\n2. Garça no lago (repetida).\n3. Ensaio com o boneco.\n4. Quati na trilha.',
    ),
  ],
  passos: [
    [
      'Ler os registros',
      'Arquivos',
      'Abra Registros e descubra quais observações valem.',
      'Procure a que está repetida e a que foi só um ensaio.',
      'abriu:registros',
    ],
    [
      'Enviar a imagem',
      'Mensagens',
      'Em Mensagens, anexe a imagem autorizada e mande um recado à equipe.',
      'Em Arquivos, embaixo do nome, está escrito se pode usar.',
      'enviadoDe',
    ],
    [
      'Responder',
      '',
      'Falta fechar o boletim: escolha a manchete e o crédito, um de cada vez.',
      'A manchete leva o número de observações que valem.',
      'respondeu',
    ],
  ],
  faz: ['abrir registros', 'anexo arte', 'enviar Segue o desenho da turma.'],
  confere: [
    ['abriu:registros', 'sim', 'Falta abrir Registros para contar as observações.'],
    [
      'enviadoDe',
      'arte',
      'Falta enviar a imagem que a turma autorizou.',
      {
        foto: 'A foto da família não tem autorização. Troque o anexo e envie de novo.',
        registros: 'Os registros são da equipe. O boletim precisa de uma imagem.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'Que manchete vai no boletim?',
      opcoes: ['4 observações na reserva', '3 observações na reserva', '2 observações na reserva'],
      certa: 2,
      dica: 'Tire o ensaio e a repetição.',
      enganos: {
        '4 observações na reserva':
          'Um registro é repetido e outro foi um ensaio. Eles não contam.',
        '3 observações na reserva': 'Ainda ficou um que não vale. Abra Registros e confira.',
      },
    },
    {
      texto: 'Que crédito vai embaixo da imagem?',
      opcoes: ['Arte da turma', 'Sem crédito', 'Arte do Zappy'],
      certa: 0,
      dica: 'Crédito é o nome de quem fez.',
    },
  ],
  fim: 'O boletim saiu com duas observações verdadeiras, uma imagem autorizada e o nome de quem fez.',
}

const tresAves = nota({
  nome: 'Três aves',
  texto: 'Três aves',
  fala: 'Em Ajustes, desligue a internet. Em Texto, escreva “Três aves” e salve em Este PC com o nome Notas.',
  porque: [
    {
      texto: 'Por que funcionou sem internet?',
      opcoes: ['Enviei para a Nuvem', 'Gravei no aparelho'],
      certa: 1,
      dica: 'A Nuvem precisa de conexão. Ela estava ligada?',
      enganos: { 'Enviei para a Nuvem': 'Com a internet desligada, a Nuvem não recebe nada.' },
    },
  ],
  fim: 'A nota ficou gravada no aparelho. Para chegar à Nuvem, ela vai precisar de internet.',
})

const aPlanilhaDosClubes = planilha({
  nome: 'Os clubes da escola',
  fala: 'Passe os números das fichas para a tabela. Depois, faça o gráfico e responda.',
  titulo: 'Quem escolheu cada clube',
  colunas: ['Clube', 'Crianças'],
  linhas: [
    ['Teatro', 30],
    ['Xadrez', 20],
    ['Robótica', 60],
    ['Coral', 40],
  ],
  pergunta: {
    texto: 'Qual clube tem mais crianças?',
    opcoes: ['Teatro', 'Xadrez', 'Robótica', 'Coral'],
    certa: 2,
    dica: 'Procure a barra mais alta.',
    conta: (x) =>
      ['Teatro', 'Xadrez', 'Robótica', 'Coral'][x.coluna().indexOf(Math.max(...x.coluna()))] ?? '',
  },
  fim: 'A Robótica tem 60 crianças, a barra mais alta. O gráfico mostra o maior sem ler todos os números.',
})
const aPesquisaDaFruta = votar({
  nome: 'O sabor preferido da turma',
  fala: 'Leia o sabor no alto e toque no mesmo nome para registrar o voto. No fim, conte quantas crianças responderam.',
  opcoes: ['Morango', 'Uva', 'Coco', 'Manga'],
  votos: [0, 1, 0, 3, 2, 0, 1, 0, 3, 0, 2, 1, 0, 3, 1, 0],
  pergunta: {
    texto: 'Quantas crianças responderam?',
    opcoes: ['4', '14', '16'],
    certa: 2,
    dica: 'Some os números das quatro barras.',
    enganos: {
      '4': 'Quatro é a quantidade de sabores. Some as crianças de todas as barras.',
      '14': 'Conte de novo: 7, 4, 2 e 3.',
    },
    conta: (x) => x.todos,
  },
  fim: 'Foram 7, 4, 2 e 3: 16 crianças. Cada resposta entrou uma vez só.',
})

const aEntregaCusta = comPergunta(
  carrinhos({
    nome: 'A entrega também custa',
    fala: 'Compare o mesmo jogo de montar nos dois carrinhos. Inclua o frete antes de decidir.',
    lojas: [
      [
        ['Jogo de montar', 40],
        ['Frete', 6],
      ],
      [
        ['Jogo de montar', 44],
        ['Frete', 0],
      ],
    ],
    pergunta: {
      texto: 'Onde sai mais barato?',
      opcoes: ['Carrinho A', 'Carrinho B', 'Os dois custam igual'],
      certa: 1,
      dica: 'Some o frete ao preço em cada carrinho.',
      enganos: { 'Carrinho A': 'O preço de A é menor, mas tem frete. Compare os totais.' },
      conta: (x) => (x.carrinho(0) < x.carrinho(1) ? 'Carrinho A' : 'Carrinho B'),
    },
    fim: 'Com o frete, A custa R$ 46 e B custa R$ 44. Quando o frete muda, a melhor compra pode mudar.',
  }),
  {
    texto: 'O frete de A caiu para R$ 3. O que mudou?',
    opcoes: ['B ainda custa menos', 'As lojas empataram', 'A ficou R$ 1 mais barata'],
    certa: 2,
    dica: 'Use o novo frete no lugar dos seis anteriores.',
    conta: (x) => (x.carrinho(1) - (x.carrinho(0) - 6 + 3) === 1 ? 'A ficou R$ 1 mais barata' : ''),
  },
)
const aMeta = comPergunta(
  semanas({
    nome: 'A meta da equipe',
    fala: 'A equipe já tem R$ 20 e guarda R$ 15 por semana. Avance 5 semanas e veja o saldo.',
    inicio: 20,
    valor: 15,
    ate: 5,
    passo: [
      'Avançar as semanas',
      'Em Banco, avance uma semana de cada vez até a semana 5.',
      'A cada semana entram mais 15 reais.',
    ],
    falta: 'Avance até a semana 5 e leia o saldo.',
    pergunta: {
      texto: 'Quanto a equipe tem na semana 5?',
      opcoes: ['R$ 35', 'R$ 75', 'R$ 95'],
      certa: 2,
      dica: 'Junte o que a equipe já tinha com as cinco semanas.',
      enganos: {
        'R$ 35': 'Trinta e cinco é o saldo da semana 1. Avance até a 5.',
        'R$ 75': 'Setenta e cinco é o que entrou. A equipe já tinha 20.',
      },
      conta: (x) => x.periodo(5),
    },
    fim: 'Vinte que já tinha mais 5 vezes 15 dá R$ 95. Quando um depósito é menor, a meta fica mais longe.',
  }),
  {
    texto: 'A meta é R$ 95. Um depósito foi de R$ 10, e não de R$ 15. Quanto falta para a meta?',
    opcoes: ['R$ 5', 'R$ 10', 'R$ 15'],
    certa: 0,
    dica: 'Os outros depósitos não mudaram. Veja quanto esse ficou abaixo do previsto.',
    conta: (x) => 95 - (x.periodo(5) - 5),
  },
)
const osJuros = comPergunta(
  juros({
    nome: 'Juros sobre juros',
    fala: 'R$ 100 rendem 10% por período. Avance 2 períodos e compare os juros simples com os compostos.',
    inicio: 100,
    porcento: 10,
    ate: 2,
    comparar: true,
    pergunta: {
      texto: 'Quanto há no composto depois de 2 períodos?',
      opcoes: ['R$ 110', 'R$ 120', 'R$ 121'],
      certa: 2,
      dica: 'Leia o valor do composto no período 2.',
      enganos: {
        'R$ 110': 'Cento e dez é o valor do período 1. Avance mais um.',
        'R$ 120': 'Cento e vinte é o simples. O composto conta os juros sobre 110.',
      },
      conta: (x) => x.periodo(2, true),
    },
    fim: 'No composto, os 10% do segundo período contam sobre R$ 110. Por isso ele rende R$ 1 a mais.',
  }),
  {
    texto: 'De onde veio o real de diferença?',
    opcoes: ['De um depósito', 'De uma taxa maior', 'De juros sobre os primeiros juros'],
    certa: 2,
    dica: 'Olhe o que a conta sobre 110 tem a mais que a conta sobre 100.',
  },
)
const aMochila = comPergunta(
  planilha({
    nome: 'A mochila',
    fala: 'A mochila custa R$ 80 à vista ou 4 parcelas de R$ 25. Passe as parcelas para a tabela, some e compare.',
    titulo: 'Parcelas da mochila',
    colunas: ['Parcela', 'Reais'],
    linhas: [
      ['1ª parcela', 25],
      ['2ª parcela', 25],
      ['3ª parcela', 25],
      ['4ª parcela', 25],
    ],
    comandos: ['soma', 'grafico'],
    passos: [
      [
        'Somar as parcelas',
        'Planilha',
        'Agora toque em Somar para ver o total das quatro.',
        'O preço à vista não entra na soma. Ele é outro jeito de pagar.',
        'tabela + soma:usou',
      ],
    ],
    faz: ['soma sim'],
    confere: [['soma:usou', 'sim', 'Falta tocar em Somar para ver o total das parcelas.']],
    pergunta: {
      texto: 'Quanto custa a mais ao parcelar?',
      opcoes: ['R$ 20', 'R$ 80', 'R$ 100'],
      certa: 0,
      dica: 'Compare o total das quatro parcelas com R$ 80.',
      enganos: {
        'R$ 80': 'Oitenta é o preço à vista. Quanto o total das parcelas passa dele?',
        'R$ 100': 'Cem é o total das parcelas. A pergunta quer o que é a mais.',
      },
      conta: (x) => x.soma() - 80,
    },
    fim: 'Quatro vezes R$ 25 dá R$ 100. São R$ 20 a mais do que à vista.',
  }),
  {
    texto: 'Com esses dois preços, o que dá para afirmar?',
    opcoes: ['Os juros são 5% ao mês', 'O total parcelado custa R$ 20 a mais'],
    certa: 1,
    dica: 'A diferença em reais não informa sozinha a taxa mensal.',
    conta: (x) => (x.soma() - 80 === 20 ? 'O total parcelado custa R$ 20 a mais' : ''),
  },
)
const aSelic = comPergunta(
  jornal({
    nome: 'O jornal da reserva',
    fala: 'Compare as duas edições e deixe aberta a mais recente. Quanto subiu a taxa?',
    edicoes: [
      ['Ontem', 'Meta anual de 10%', 'O pão custa R$ 2 na padaria da vila.'],
      ['Hoje', 'Meta anual de 12%', 'O pão continua a R$ 2 na padaria da vila.'],
    ],
    perguntas: [
      {
        texto: 'Quanto subiu a taxa?',
        opcoes: ['2 pontos percentuais', '10 pontos percentuais', '12 pontos percentuais'],
        certa: 0,
        dica: 'Vá de 10% até 12%.',
        enganos: {
          '10 pontos percentuais': 'Dez por cento é a taxa de ontem. Quanto ela subiu?',
          '12 pontos percentuais': 'Doze por cento é a taxa de hoje. Quanto ela subiu?',
        },
        conta: (x) => (x.taxa(1) - x.taxa(0) === 2 ? '2 pontos percentuais' : ''),
      },
    ],
    fim: 'A taxa subiu 2 pontos percentuais, e o pão continuou a R$ 2. Um não muda o outro no mesmo dia.',
  }),
  {
    texto: 'A Selic mudou. A padaria é obrigada a aumentar o pão no mesmo dia?',
    opcoes: ['Sim, na mesma proporção', 'Não há esse reajuste automático'],
    certa: 1,
    dica: 'Confira o preço do pão na notícia depois da decisão.',
  },
)
const oCaixaDoDede = comPergunta(
  acao({
    nome: 'No caixa do Dedé',
    fala: 'Acompanhe a compra, o dividendo e a venda de uma ação. Termine na venda.',
    itens: [
      ['Compra', -50],
      ['Dividendo', 4],
      ['Venda', 48],
    ],
    pergunta: {
      texto: 'O que aconteceu com o caixa do Dedé?',
      opcoes: ['Perdeu R$ 2', 'Ganhou R$ 2', 'Ganhou R$ 52'],
      certa: 1,
      dica: 'Junte o dividendo e a venda. Depois, compare com a compra.',
      enganos: {
        'Perdeu R$ 2': 'Isso é só a venda menos a compra. O dividendo também entrou.',
        'Ganhou R$ 52': 'Cinquenta e dois é tudo o que entrou. Falta tirar a compra.',
      },
      conta: (x) => (x.caixa === 2 ? 'Ganhou R$ 2' : ''),
    },
    fim: 'Entraram 4 e 48, que são R$ 52. A compra custou R$ 50. O caixa ganhou R$ 2.',
  }),
  {
    texto: 'E se a venda fosse por R$ 46, com o mesmo dividendo?',
    opcoes: ['Ganho de R$ 4', 'Perda de R$ 4', 'Empate'],
    certa: 2,
    dica: 'O dividendo ainda conta. Não compare só os preços.',
    conta: ({ momentos: [compra = 0, dividendo = 0] }) =>
      compra + dividendo + 46 === 0 ? 'Empate' : '',
  },
)
const oCupomDaLoja = comPergunta(
  carrinhos({
    nome: 'Frete e cupom',
    fala: 'Compare o mesmo par de tênis nos dois carrinhos. No A, conte o frete e o desconto do cupom.',
    lojas: [
      [
        ['Tênis', 40],
        ['Frete', 15],
        ['Cupom', -5],
      ],
      [
        ['Tênis', 50],
        ['Frete', 0],
      ],
    ],
    pergunta: {
      texto: 'Qual carrinho custa menos ou os dois custam igual?',
      opcoes: ['Carrinho A', 'Carrinho B', 'Os dois custam igual'],
      certa: 2,
      dica: 'Em A, some o frete e tire o cupom uma vez.',
      enganos: {
        'Carrinho A': 'O preço de A é menor, mas o frete é alto. Leia o total.',
        'Carrinho B': 'O cupom tira 5 do total de A. Compare de novo.',
      },
      conta: (x) => (x.carrinho(0) === x.carrinho(1) ? 'Os dois custam igual' : ''),
    },
    fim: 'Quarenta mais 15 menos 5 dá R$ 50, igual ao carrinho B. E senha nunca se troca por desconto.',
  }),
  {
    texto: 'Chega uma mensagem: mande a senha e ganhe mais desconto. O que fazer?',
    opcoes: ['Informar só parte da senha', 'Fechar a mensagem e pedir ajuda'],
    certa: 1,
    dica: 'Senha é só sua. Pense em quem pode ajudar.',
  },
)

/** disciplina → "aula-momento" → missão. */
export const AULAS: Record<
  'computacao' | 'educacao-financeira' | 'matematica-olimpica',
  Record<string, Missao>
> = {
  computacao: {
    '7-2': oSom,
    '8-1': oMapaDeHoje,
    '8-2': aSeta,
    '9-2': visitaAReserva,
    '10-1': aPonte,
    '11-1': oRelatorio,
    '12-2': aCamera,
    '13-1': tresAves,
    '13-2': mapaCompartilhado,
    '14-2': aEdicaoDeHoje,
  },
  'educacao-financeira': {
    '3-1': aEntregaCusta,
    '3-2': aMeta,
    '5-2': osJuros,
    '6-1': aMochila,
    '7-1': aSelic,
    '12-1': oCaixaDoDede,
    '13-1': oCupomDaLoja,
  },
  'matematica-olimpica': {
    '43-3': aPlanilhaDosClubes,
    '45-1': aPesquisaDaFruta,
  },
}
