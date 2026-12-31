import type { LibraryLearnerPresentation } from './library'

/**
 * O nome que a criança (ou a família, ou quem ensina) lê em cada biblioteca da casa, no lugar do nome
 * interno ("Matemática · Construtor · Básico"), que só a equipe vê no Admin.
 *
 * Daqui saem os manifestos (`docs/aulas-interativas-tecnico/qa/nomes-das-bibliotecas.ts --gravar`) e o
 * título de dentro dos mapas. Depois de importada, a biblioteca guarda o nome dela no banco: mudar no
 * Admin troca a lista, a trilha e o Família; o título de dentro do mapa muda aqui.
 *
 * Como nomear: diz a verdade sobre o que há dentro, cabe na idade e dá vontade de entrar. Nunca o
 * nível, a faixa ou palavra da equipe ("avaliação reservada").
 */
type Tres = readonly [Nome, Nome, Nome]
type Nome = readonly [title: string, invitation: string]
export const LIBRARY_LEVELS = ['basico', 'intermediario', 'avancado'] as const

const MATEMATICA: Record<string, Tres> = {
  faisca: [
    ['A Ilha dos Bichinhos', 'Passarinhos, sapos e cobrinhas esperam por você. Vamos brincar?'],
    ['A Ilha das Surpresas', 'Tem trem, ônibus e uma borboleta no espelho. O que será que falta?'],
    ['A Ilha dos Mistérios', 'Uma pista sumiu e a régua quebrou. Descubra o que aconteceu!'],
  ],
  explorador: [
    [
      'A Floresta dos Números',
      'Abra a loja de figurinhas, guie o robô e descubra os pesos escondidos.',
    ],
    [
      'O Rio das Trocas',
      'Troque, meça e combine: tem fábrica de centenas, trem no túnel e um cofre de pistas.',
    ],
    ['A Montanha dos Enigmas', 'Junte pistas, invente um colar e ache o caminho até o topo.'],
  ],
  construtor: [
    [
      'Oficina dos Quebra-Cabeças',
      'Um bloco escondido, uma régua sem o zero e a última peça. Qual você encaixa primeiro?',
    ],
    [
      'Fábrica de Estratégias',
      'Abra a máquina de padrões, descubra o segredo da caixa e planeje a última viagem.',
    ],
    [
      'Torre dos Desafios',
      'Senhas sem repetição, caixas em camadas e o segredo do ciclo. Até que andar você sobe?',
    ],
  ],
  inventor: [
    [
      'Arquivo de Enigmas',
      'Pistas, urnas, máquinas e rotas: abra cada caso e descubra a regra por trás.',
    ],
    [
      'Código Quebrado',
      'Senhas, máquinas inversas e exceções. Refaça o caminho e ache o que não encaixa.',
    ],
    [
      'Casos Impossíveis',
      'Dá para garantir? Dá para provar que não dá? Aqui um exemplo só não basta.',
    ],
  ],
  arquiteto: [
    [
      'Atalhos e Armadilhas',
      'Contas que encurtam o caminho e porcentagens que enganam. Aprenda a ver a diferença.',
    ],
    [
      'Por Trás das Fórmulas',
      'Antes de decorar, descubra de onde vem: ciclos, escalas, triângulos e chances.',
    ],
    [
      'Prove se For Capaz',
      'Achar a resposta é só metade. A outra é mostrar por que ela vale sempre.',
    ],
  ],
  visionario: [
    [
      'Padrões Invisíveis',
      'Funções, progressões e chances escondem uma regra. Encontre antes de calcular.',
    ],
    [
      'O Truque por Trás',
      'Contagem, geometria e provas que parecem mágica até você ver como funcionam.',
    ],
    [
      'Sem Saída Óbvia',
      'Problemas que não avisam por onde começar. Escolha a estratégia e defenda a sua.',
    ],
  ],
  realizador: [
    [
      'De Volta aos Números',
      'Troco, desconto, medida e horário: a matemática que você já usa, agora com segurança.',
    ],
    [
      'Pensar Diferente',
      'Tarifas, embalagens, mapas e chances: compare caminhos e escolha com critério.',
    ],
    [
      'Problemas de Respeito',
      'Garantias, funções e provas para quem gosta de um problema que resiste.',
    ],
  ],
}

const FINANCAS: Record<string, Tres> = {
  faisca: [
    ['O Mercadinho da Vila', 'Pague com moedinhas, escolha o lanche e encha o cofrinho da bola.'],
    [
      'O Passeio das Moedinhas',
      'As moedinhas vão ao parque! O que comprar e o que deixar para depois?',
    ],
    ['O Cofrinho dos Planos', 'Compare, espere e combine: seu cofrinho tem um plano para cumprir.'],
  ],
  explorador: [
    ['O Dia da Feira', 'A Vila das Moedas abriu a feira. Compre, dê o troco e cuide do caixa.'],
    [
      'As Lojas da Praça',
      'Frete, parcelas e ofertas escondidas: descubra qual loja faz o melhor negócio.',
    ],
    [
      'O Grande Plano da Vila',
      'A meta mudou e o dinheiro já tinha destino. Ajude a vila a decidir.',
    ],
  ],
  construtor: [
    ['A Barraca da Turma', 'Monte o caixa, escolha o pacote e faça o dinheiro chegar até a meta.'],
    [
      'O Caixa do Clube',
      'O frete muda tudo e o desconto nem sempre desfaz o aumento. Confira o caixa!',
    ],
    ['O Grande Projeto', 'Dois planos, dois prazos e muitas pistas. Qual deles fica de pé?'],
  ],
  inventor: [
    [
      'Dinheiro em Jogo',
      'Festival, clube e feira: cada escolha mexe no caixa. O que vale a pena levar?',
    ],
    [
      'Caçadores de Pegadinhas',
      'Assinatura escondida, brinde caro e notícia sobre juros. Ache o detalhe que muda a conta.',
    ],
    ['O Cofre Aberto', 'Veja por dentro o que rende, o que protege e o que só parece lucro.'],
  ],
  arquiteto: [
    [
      'Pra Onde Foi Meu Dinheiro?',
      'Parcelas, oferta relâmpago e taxa escondida. Siga o rastro até o último real.',
    ],
    [
      'A Conta Não Fecha',
      'O extra no caixa, a promessa do anúncio, a etiqueta que mudou. Descubra o erro.',
    ],
    [
      'O Jogo dos Juros',
      'Quem ganha, quem paga e quanto sobra de verdade quando o tempo entra na conta.',
    ],
  ],
  visionario: [
    [
      'Meu Dinheiro, Minhas Regras',
      'Festival, viagem e cineclube: decida com números, e não na pressão.',
    ],
    [
      'Primeiro Salário',
      'Contracheque, estágio, parcela e investimento: o que muda quando o dinheiro é seu.',
    ],
    ['Jogo Longo', 'Começar cedo, esperar ou vender? Teste decisões que só aparecem anos depois.'],
  ],
  realizador: [
    ['Dinheiro em Ordem', 'Do caixa do mês às parcelas: deixe cada conta no lugar.'],
    ['Dinheiro Trabalhando', 'Compare taxas, prazos e regras antes de escolher onde aplicar.'],
    ['Decisões Grandes', 'Crédito, imposto e risco: refaça a conta antes de assinar.'],
  ],
}

const COMPUTACAO: Record<string, Tres> = {
  faisca: [
    ['O Farol do Zappy', 'O farol apagou! Monte os passos e prepare a festa.'],
    ['A Banda do Zappy', 'Repita a batida, acenda as luzes e mande o convite com som.'],
    ['O Jardim Secreto', 'A ponte muda de lugar e o sino avisa. Ache a saída do jardim.'],
  ],
  explorador: [
    [
      'Vila dos Comandos',
      'Leve as cartas do carteiro, desenhe o mapa e descubra o que dá para tocar.',
    ],
    ['Estação dos Comandos', 'Carimbe o trem, ensaie a dança e prepare um convite para todos.'],
    [
      'Parque das Descobertas',
      'Pare no sino, siga o som e conte a história do tucano no show das luzes.',
    ],
  ],
  construtor: [
    [
      'Feira das Invenções',
      'Organize as bancas, conserte a cabine de fotos e monte o manual da feira.',
    ],
    ['Oficina da Feira', 'Programe a esteira, abra as portas e transmita um desenho por sinais.'],
    [
      'A Feira em Cena',
      'O público chegou! Cuide do atendimento, desfaça um boato e apresente o trabalho.',
    ],
  ],
  inventor: [
    [
      'Rali Lunar',
      'Um placar confiável, uma foto em pacotes e uma equipe que precisa se entender.',
    ],
    [
      'Missão Órbita',
      'Ache a falha do jogo, proteja a conta e descubra o que há por dentro da internet.',
    ],
    ['Horta em Rede', 'Programe a chuva, leia o sensor e publique o boletim da horta.'],
  ],
  arquiteto: [
    [
      'Festival em Código',
      'Faça a fila andar, trate um alerta inesperado e decida para que serve cada dado.',
    ],
    [
      'Estúdio em Rede',
      'Do cartaz em viagem à conta tomada: mantenha o estúdio funcionando e seguro.',
    ],
    [
      'Mostra em Movimento',
      'Rotas, bilheterias e gráficos que tentam convencer. Coordene a mostra inteira.',
    ],
  ],
  visionario: [
    [
      'Festival em Dados',
      'Preveja a fila, confira a segunda fonte e desenhe o sistema em uma página.',
    ],
    [
      'Cidade em Movimento',
      'Um serviço de bicicletas, muitos dados e uma sugestão automática. Dá para confiar?',
    ],
    [
      'Mostra Sustentável',
      'Um robô de irrigação, um modelo que precisa parar e uma proposta para defender.',
    ],
  ],
  realizador: [
    [
      'Balcão da Cooperativa',
      'Organize a recepção, confira os dados e proteja quem usa o serviço.',
    ],
    [
      'Central de Serviços',
      'Compare ferramentas, investigue falhas e justifique as suas escolhas.',
    ],
    [
      'Oficina de Automação',
      'Crie regras, teste os limites e decida quando a máquina precisa parar.',
    ],
  ],
}

const FAMILIAS: Tres = [
  [
    'Conversas sobre Dinheiro',
    'Situações de casa para falar de dinheiro sem vergonha nem obrigação.',
  ],
  [
    'Acompanhar sem Decidir',
    'Como ajudar a pensar, dar retorno e deixar a decisão com quem aprende.',
  ],
  [
    'Um Plano para a Família',
    'Rotina possível, expectativas claras e um plano para seguir juntos.',
  ],
]
const EDUCADORES: Tres = [
  [
    'Dinheiro na Sala de Aula',
    'Ensinar contas e economia do concreto à representação, com a turma que você tem.',
  ],
  ['Ler o Erro da Turma', 'Diagnosticar, mediar sem entregar a resposta e corrigir por relações.'],
  ['Do Plano à Prática', 'Problemas por dificuldade, matriz, evidência e um plano de ensino seu.'],
]

/** Os laboratórios da Missão Saber: prever, montar, observar e explicar. */
const LABORATORIOS: Record<string, Nome> = {
  explorador: ['Laboratório das Descobertas', 'Imagine o que vai acontecer, monte e confira.'],
  construtor: ['Laboratório das Montagens', 'Dê um palpite, monte de dois jeitos e compare.'],
  inventor: ['Laboratório das Previsões', 'Preveja, teste em dois casos e descubra o que mudou.'],
  arquiteto: [
    'Laboratório dos Porquês',
    'Preveja o resultado, teste em dois casos e explique o motivo.',
  ],
  visionario: [
    'Laboratório das Grandes Ideias',
    'Uma hipótese, dois casos e a sua explicação para o que se repete.',
  ],
}

/** Simulados no formato das olimpíadas: quem vai treinar procura pelo nome da prova. */
const PROVAS: Record<string, readonly [title: string, publico: string, questoes: string]> = {
  'mirim-1-fase-1': ['Simulado da OBMEP Mirim 1 · 1ª fase', '2º e 3º anos', '15 questões'],
  'mirim-1-fase-2': ['Simulado da OBMEP Mirim 1 · 2ª fase', '2º e 3º anos', '15 questões'],
  'mirim-2-fase-1': ['Simulado da OBMEP Mirim 2 · 1ª fase', '4º e 5º anos', '15 questões'],
  'mirim-2-fase-2': ['Simulado da OBMEP Mirim 2 · 2ª fase', '4º e 5º anos', '15 questões'],
  'obmep-1-fase-1': ['Simulado da OBMEP nível 1 · 1ª fase', '6º e 7º anos', '20 questões'],
  'obmep-1-fase-2': ['Simulado da OBMEP nível 1 · 2ª fase', '6º e 7º anos', '6 questões'],
  'obmep-2-fase-1': ['Simulado da OBMEP nível 2 · 1ª fase', '8º e 9º anos', '20 questões'],
  'obmep-2-fase-2': ['Simulado da OBMEP nível 2 · 2ª fase', '8º e 9º anos', '6 questões'],
  'obmep-3-fase-1': ['Simulado da OBMEP nível 3 · 1ª fase', 'Ensino Médio', '20 questões'],
  'obmep-3-fase-2': ['Simulado da OBMEP nível 3 · 2ª fase', 'Ensino Médio', '6 questões'],
  'canguru-p': ['Simulado do Canguru P', '3º e 4º anos', '24 questões'],
  'canguru-e': ['Simulado do Canguru E', '5º e 6º anos', '24 questões'],
  'canguru-b': ['Simulado do Canguru B', '7º e 8º anos', '30 questões'],
  'canguru-c': ['Simulado do Canguru C', '9º ano', '30 questões'],
  'canguru-j': ['Simulado do Canguru J', '1º e 2º anos do Ensino Médio', '30 questões'],
  'canguru-s': ['Simulado do Canguru S', '3º ano do Ensino Médio', '30 questões'],
}

const nomes: Record<string, LibraryLearnerPresentation> = {}
const por = (slug: string, [title, invitation]: Nome, label: string) => {
  nomes[slug] = { title, invitation, label }
}
const OFICINA: Record<string, Nome> = {
  faisca: ['A feirinha do Zappy', 'Monte a cesta com as frutas que o Zappy pediu.'],
  explorador: ['Minha quitanda', 'Atenda cada pedido pelo valor combinado.'],
  construtor: ['Barraca de limonada', 'Venda a quantidade pedida sem sobras e com lucro.'],
  inventor: [
    'Laboratório de ideias',
    'Teste um protótipo que resolva as duas necessidades da pessoa.',
  ],
  arquiteto: [
    'Fábrica de cadernos',
    'Escolha material e equipe para entregar no prazo com o lucro pedido.',
  ],
  visionario: [
    'Copo Circular',
    'Planeje aluguéis para atingir a meta de reutilização com lucro e sem sobras.',
  ],
  realizador: [
    'Proposta de serviço',
    'Combine preço e entrada para cobrir os gastos e respeitar o orçamento do cliente.',
  ],
}
for (const [faixa, nome] of Object.entries(OFICINA))
  por(`empreendedorismo-${faixa}-basico`, nome, 'Oficina de Ideias')

const EMPREENDEDORISMO: Record<string, Tres> = {
  faisca: [
    ['Festa das frutas', 'Conte três frutas e confira o que o cliente pediu.'],
    ['Cestas de presente', 'Descubra qual fruta aparece duas vezes e complete a cesta.'],
    ['A feira do bairro', 'Atenda três clientes e confira cada cesta antes de entregar.'],
  ],
  explorador: [
    ['O preço da cesta', 'Some os preços de três frutas e use o valor combinado.'],
    ['Clientes diferentes', 'Respeite o gosto de cada pessoa e o limite de moedas.'],
    ['A última encomenda', 'Prepare três cestas com pedidos e orçamentos diferentes.'],
  ],
  construtor: [
    ['O custo do suco', 'Ajuste a produção à procura e pague os ingredientes.'],
    ['Limonada sem sobras', 'Mude o preço para alcançar a meta de vendas com lucro.'],
    ['O festival de limonada', 'Planeje três vendas com custos e públicos diferentes.'],
  ],
  inventor: [
    ['Ideias para a escola', 'Crie soluções acessíveis e teste como funcionam.'],
    ['Testes com a comunidade', 'Ouça as pessoas e melhore um serviço de cada vez.'],
    ['Um quiosque para todos', 'Adapte o atendimento e a entrega às necessidades de três pessoas.'],
  ],
  arquiteto: [
    ['Da compra à entrega', 'Combine o prazo do fornecedor com o ritmo da equipe.'],
    ['Produção sob medida', 'Atenda lotes diferentes preservando a margem de cada encomenda.'],
    ['A gráfica do bairro', 'Entregue três lotes no prazo e garanta o lucro de cada contrato.'],
  ],
  visionario: [
    ['O público do evento', 'Compare a demanda a diferentes preços e calcule os custos.'],
    ['Impacto sem desperdício', 'Decida quando a divulgação compensa e evite capacidade ociosa.'],
    [
      'O circuito sustentável',
      'Substitua descartáveis em três eventos e mantenha a operação viável.',
    ],
  ],
  realizador: [
    ['Caixa antes da entrega', 'Negocie um adiantamento que cubra o início do trabalho.'],
    ['Contratos com margem', 'Ajuste preço e entrada aos limites de cada cliente.'],
    ['A carteira de clientes', 'Feche três propostas com lucro sem ficar sem caixa.'],
  ],
}
for (const [faixa, [meio, fim, desafio]] of Object.entries(EMPREENDEDORISMO)) {
  por(`empreendedorismo-${faixa}-intermediario`, meio, 'Oficina de Ideias · 2 de 3')
  por(`empreendedorismo-${faixa}-avancado`, fim, 'Oficina de Ideias · 3 de 3')
  por(`empreendedorismo-${faixa}-desafio-final`, desafio, 'Oficina de Ideias · desafio final')
}

const DIGITACAO: Record<string, Tres> = {
  faisca: [
    ['O som das vogais', 'Ache a tecla igual e ouça o Zappy.'],
    ['Os passos do tambor', 'Toque nos números no ritmo que quiser.'],
    ['O jogo dos ecos', 'Veja o que se repete e toque na ordem.'],
  ],
  explorador: [
    ['Palavras no parque', 'Encontre no teclado as letras das coisas do parque.'],
    ['Uma pausa no passeio', 'Use o espaço para separar as palavras.'],
    ['A praça dos balões', 'Complete os nomes com acentos, til e cedilha.'],
  ],
  construtor: [
    ['Sementes e teclas', 'Escreva os nomes das plantas e os lugares da horta.'],
    ['Recados do jardim', 'Use maiúsculas e sinais para perguntar e avisar.'],
    ['A lista da colheita', 'Confira acentos e quantidades nas etiquetas da feira.'],
  ],
  inventor: [
    ['Bancada de testes', 'Alterne as mãos para registrar o material do laboratório.'],
    ['O diário dos sensores', 'Registre horários, unidades e leituras dos aparelhos.'],
    ['Comandos da estufa', 'Digite as condições que controlam a rega e a luz.'],
  ],
  arquiteto: [
    ['A planta do pátio', 'Registre espaços da escola e suas medidas.'],
    ['Uma reforma no papel', 'Digite as expressões que ajudam a dimensionar o projeto.'],
    ['O painel do projeto', 'Passe os dados da planta para pequenas linhas de código.'],
  ],
  visionario: [
    ['A equipe do festival', 'Prepare os registros da equipe e a agenda do evento.'],
    ['As contas do festival', 'Registre valores, descontos e metas sem trocar os sinais.'],
    ['O boletim do festival', 'Digite indicadores e avisos para o público.'],
  ],
  realizador: [
    ['A mesa de atendimento', 'Pratique a digitação de nomes de setores, arquivos e pedidos.'],
    ['Compromissos em dia', 'Registre datas, horários e valores de serviços.'],
    ['Respostas ao cliente', 'Digite mensagens profissionais curtas e confira cada detalhe.'],
  ],
}
const FINAIS_DIGITACAO: Record<string, Nome> = {
  faisca: ['A senha do Zappy', 'Repita as três sequências para completar a senha.'],
  explorador: ['Um convite no parque', 'Escreva o convite para a turma brincar.'],
  construtor: [
    'O anúncio da feira',
    'Convide a turma e informe a hora e a quantidade da colheita.',
  ],
  inventor: ['Alerta na estufa', 'Registre a leitura, a condição de alerta e o comando de rega.'],
  arquiteto: ['A entrega do pátio', 'Confira a medida, o cálculo e o código do painel.'],
  visionario: ['O balanço do festival', 'Divulgue o público, a receita e a meta alcançada.'],
  realizador: ['Pedido confirmado', 'Confirme o serviço, o horário e o valor em uma mensagem.'],
}
for (const [faixa, nome] of Object.entries(FINAIS_DIGITACAO))
  por(`digitacao-${faixa}-desafio-final`, nome, 'Digitação · desafio final')
for (const [materia, nome, faixas] of [
  ['matematica', 'Matemática', MATEMATICA],
  ['educacao-financeira', 'Educação financeira', FINANCAS],
  ['computacao', 'Computação', COMPUTACAO],
  ['digitacao', 'Digitação', DIGITACAO],
] as const)
  for (const [faixa, tres] of Object.entries(faixas))
    tres.forEach((each, i) => {
      por(`${materia}-${faixa}-${LIBRARY_LEVELS[i]}`, each, `${nome} · ${i + 1} de 3`)
    })
FAMILIAS.forEach((each, i) => {
  por(
    `educacao-financeira-realizador-responsaveis-${LIBRARY_LEVELS[i]}`,
    each,
    `Para a família · ${i + 1} de 3`,
  )
})
EDUCADORES.forEach((each, i) => {
  por(
    `educacao-financeira-realizador-educadores-${LIBRARY_LEVELS[i]}`,
    each,
    `Para quem ensina · ${i + 1} de 3`,
  )
})
for (const [faixa, each] of Object.entries(LABORATORIOS))
  por(`missao-saber-laboratorios-${faixa}`, each, 'Matemática · laboratório')
for (const faixa of ['explorador', 'construtor', 'inventor', 'arquiteto', 'visionario']) {
  por(
    `computacao-${faixa}-simulado-final`,
    ['Simulado de Computação', 'Mostre o que você já sabe e veja o que vale treinar de novo.'],
    'Computação · simulado',
  )
  por(
    `educacao-financeira-${faixa}-avaliacao`,
    [
      'Simulado de Educação Financeira',
      'Mostre o que você já sabe e veja o que vale treinar de novo.',
    ],
    'Educação financeira · simulado',
  )
}
por(
  'computacao-realizador-simulado-final',
  ['Simulado de Computação', 'Veja o que já está firme e o que vale praticar de novo.'],
  'Computação · simulado',
)
por(
  'educacao-financeira-realizador-avaliacao',
  ['Simulado de Educação Financeira', 'Veja o que já está firme e o que vale praticar de novo.'],
  'Educação financeira · simulado',
)
por(
  'computacao-faisca-desafio-final',
  ['O Grande Dia do Farol', 'Passos, aparelhos e cuidado: use tudo o que você descobriu.'],
  'Computação · desafio final',
)
por(
  'educacao-financeira-faisca-desafio',
  ['As Pequenas Escolhas', 'Suas moedinhas, suas escolhas. Vamos ver como você se sai?'],
  'Educação financeira · desafio final',
)
por(
  'matematica-faisca-desafio-final',
  ['A Feira das Brincadeiras', 'Seis brincadeiras na feira para usar tudo o que você descobriu.'],
  'Matemática · desafio final',
)
for (const [prova, [title, publico, questoes]] of Object.entries(PROVAS)) {
  const nome: Nome = [title, `${questoes}, com pausa quando você quiser e a correção no final.`]
  // A mesma prova tem uma biblioteca por faixa que a faz: o nome é o da prova em todas.
  for (const fim of ['', '-explorador', '-construtor', '-inventor', '-realizador'])
    por(`avaliacao-${prova}${fim}`, nome, `Simulado · ${publico}`)
}
por(
  'avaliacao-realizador-base',
  ['Prova de base: contas do dia a dia', 'Troco, porcentagem, medidas, horários e tabelas.'],
  'Matemática · simulado',
)
por(
  'avaliacao-realizador-intermediaria',
  [
    'Prova intermediária: comparar e decidir',
    'Custos, escalas, gráficos, chances e crescimento. Escolha e justifique.',
  ],
  'Matemática · simulado',
)
por(
  'avaliacao-realizador-aberta',
  ['Questão aberta: uma decisão com números', 'Uma situação só, para calcular e explicar.'],
  'Matemática · simulado',
)

/** O nome para quem aprende, pelo endereço fixo da biblioteca. Biblioteca de fora da casa: nada. */
export const libraryLearnerName = (slug: string): LibraryLearnerPresentation | null =>
  nomes[slug] ?? null
/** Todos os endereços com nome (o conferidor dos manifestos usa). */
export const LIBRARY_LEARNER_SLUGS: readonly string[] = Object.keys(nomes)

/** Quem é irmã de quem está escrito no endereço fixo: `matematica-construtor-basico`. */
export function relatedLibraryScope(slug: string) {
  const [, familia, materia, faixa] =
    /^(([a-z-]+)-([a-z]+))-(?:basico|intermediario|avancado)$/.exec(slug) ?? []
  if (!familia || !faixa) return null
  const revisao = materia === 'educacao-financeira'
  const prova =
    materia === 'digitacao' || materia === 'empreendedorismo'
      ? { slug: `${familia}-desafio-final` }
      : materia === 'computacao'
        ? { slug: `${familia}-simulado-final` }
        : revisao
          ? { slug: `${familia}-avaliacao` }
          : { prefix: 'avaliacao-', suffix: `-${faixa}` }
  return {
    niveis: LIBRARY_LEVELS.map((id) => ({ id, slug: `${familia}-${id}` })),
    prova,
    revisao,
  }
}

export function relatedLearnerLibraries(
  bibliotecas: readonly { libraryId: string; slug?: string }[],
  libraryId: string,
) {
  const atual = bibliotecas.find((b) => b.libraryId === libraryId)
  const scope = relatedLibraryScope(atual?.slug ?? '')
  if (!scope) return { niveis: [], final: null }
  const niveis = scope.niveis.flatMap(({ id, slug }) => {
    const irma = bibliotecas.find((b) => b.slug === slug)
    return irma ? [{ id, libraryId: irma.libraryId }] : []
  })
  const { prova } = scope
  const final = bibliotecas.find((b) =>
    prova.slug !== undefined
      ? b.slug === prova.slug
      : b.slug?.startsWith(prova.prefix) && b.slug.endsWith(prova.suffix),
  )
  return {
    niveis: niveis.length > 1 ? niveis : [],
    final: final ? { revisao: scope.revisao, libraryId: final.libraryId } : null,
  }
}
