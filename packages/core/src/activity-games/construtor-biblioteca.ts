import type { FaiscaTrailStop } from './intermediario'
import type { FaiscaPagina } from './paginas'

/**
 * As paradas 26 a 39 das três bibliotecas de Matemática · Construtor (27/12/2026): os assuntos do 4º
 * e do 5º ano e das provas que os 25 primeiros jogos não cobriam. Dados PÚBLICOS: títulos, falas e
 * textos para a família, sem rodada nem resposta. Cada assunto é o mesmo nos três níveis e na aula de
 * mesmo nome do curso; mudam os números, o material e a pergunta. As rodadas ficam em
 * `catalog-construtor-ano*.ts`.
 *
 * Os 25 primeiros jogos rodam no quadro (`public/mat-construtor`); estes são atividades nativas, com
 * os materiais da aula (`explorador/con-ano-schemas.ts`).
 */
export type NivelDoConstrutor = 'basico' | 'intermediario' | 'avancado'

type Assunto = Readonly<{
  numero: number
  lugar: 6 | 7 | 8
  mecanica: FaiscaTrailStop['mechanic']
  skill: string
  home: string
  ajudar: readonly [string, string, string]
  observar: readonly [string, string]
}>

/** O primeiro jogo desta parte: os de antes dele rodam no quadro. */
export const PRIMEIRO_JOGO_DO_ANO_NO_CONSTRUTOR = 26

export const CONSTRUTOR_ANO_ISLANDS = [
  { number: 6, title: 'Contas e partes' },
  { number: 7, title: 'Chance e dinheiro' },
  { number: 8, title: 'Mapas, formas e tempo' },
] as const

const ASSUNTOS: readonly Assunto[] = [
  {
    numero: 26,
    lugar: 6,
    mecanica: 'aula_con_divisao',
    skill: 'Dividir por número de dois algarismos',
    home: 'Dividir é tirar grupos iguais: primeiro de dez em dez grupos, depois de um em um. Contem quantos pacotes de 12 cabem numa quantidade da casa.',
    ajudar: [
      'Pergunte: “Quanto usam 10 grupos? Ainda cabem outros 10?”.',
      'Peça para a criança conferir com vezes: grupos vezes o tamanho, mais o que sobrou.',
      'Leia a pergunta de novo no fim: ela quer os grupos cheios ou quer guardar tudo?',
    ],
    observar: [
      'Tira primeiro os grupos de dez ou vai de um em um?',
      'Diz o que fazer com a sobra, ou só escreve o resto?',
    ],
  },
  {
    numero: 27,
    lugar: 6,
    mecanica: 'aula_con_ano',
    skill: 'Que conta resolve?',
    home: 'A palavra “mais” nem sempre pede conta de mais. Contem histórias do dia e digam, antes da conta, o que aconteceu: juntou, tirou, formou grupos ou repartiu.',
    ajudar: [
      'Peça para a criança contar a história com as palavras dela.',
      'Pergunte: “Quem tem mais? O número que falta é maior ou menor?”.',
      'Depois da conta, voltem à história e vejam se a resposta faz sentido.',
    ],
    observar: [
      'Escolhe a conta pela história ou pela palavra solta?',
      'Percebe quando a história tem duas contas?',
    ],
  },
  {
    numero: 28,
    lugar: 6,
    mecanica: 'aula_con_ano',
    skill: 'Frações na reta',
    home: 'Uma fração é um número e tem o seu lugar na reta. Risquem uma linha do 0 ao 2, cortem cada inteiro em partes iguais e achem 1/2, 3/4 e 5/4.',
    ajudar: [
      'Pergunte: “Em quantas partes o inteiro foi cortado?”.',
      'Contem os espaços, e não os riscos, a partir do zero.',
      'Quando passar do 1, digam quantos inteiros já foram e o que sobrou.',
    ],
    observar: [
      'Conta os espaços desde o zero ou conta os riscos?',
      'Aceita que 5/4 é mais que um inteiro?',
    ],
  },
  {
    numero: 29,
    lugar: 6,
    mecanica: 'aula_con_ano',
    skill: 'Frações com o mesmo valor',
    home: 'Meia barra e dois quartos da barra são o mesmo tanto. Dobrem duas folhas iguais, uma em 2 e outra em 4, e ponham uma sobre a outra.',
    ajudar: [
      'Pergunte: “Os pedaços já têm o mesmo tamanho?”. Só então comparem.',
      'Quando cortar um pedaço pintado, contem de novo quantos ficaram pintados.',
      'Peça outra fração que ocupe o mesmo lugar.',
    ],
    observar: [
      'Compara só os números de cima, sem olhar o tamanho dos pedaços?',
      'Multiplica em cima e embaixo pelo mesmo número?',
    ],
  },
  {
    numero: 30,
    lugar: 6,
    mecanica: 'aula_con_ano',
    skill: 'Números com vírgula',
    home: 'Depois da vírgula vêm os décimos e os centésimos. Leiam preços e digam: quantos reais inteiros, quantas moedas de 10 e quantas de 1 centavo.',
    ajudar: [
      'Comparem casa por casa: primeiro os inteiros, depois os décimos.',
      'Escrevam 0,8 como 0,80 para comparar com 0,75.',
      'Leia R$ 4,06 e R$ 4,60 em voz alta e pergunte a diferença.',
    ],
    observar: [
      'Acha que 2,35 é maior que 2,6 porque tem mais algarismos?',
      'Põe o zero que guarda a casa em 4,06?',
    ],
  },
  {
    numero: 31,
    lugar: 7,
    mecanica: 'aula_con_ano',
    skill: 'A chance de acontecer',
    home: 'Chance é fração: o que serve entre tudo o que pode sair. Antes de lançar um dado, digam quantas faces servem e quantas existem.',
    ajudar: [
      'Peça a lista de tudo o que pode acontecer antes de contar o que serve.',
      'Pergunte: “Ter mais chance é o mesmo que ter certeza?”.',
      'Joguem de verdade várias vezes e comparem com o que esperavam.',
    ],
    observar: [
      'Conta todos os casos possíveis ou esquece algum?',
      'Diz que é certo quando só é mais provável?',
    ],
  },
  {
    numero: 32,
    lugar: 7,
    mecanica: 'aula_con_ano',
    skill: 'Somar e tirar com vírgula: o troco',
    home: 'Vírgula embaixo de vírgula: reais com reais, centavos com centavos. Na próxima compra, calculem o troco antes de receber.',
    ajudar: [
      'Antes da conta, digam mais ou menos quanto vai dar.',
      'Para o troco, completem do preço até a nota: primeiro os centavos, depois os reais.',
      'Confiram: o preço mais o troco volta ao dinheiro que foi dado.',
    ],
    observar: ['Soma centavos com reais sem perceber?', 'Confere o troco somando de volta?'],
  },
  {
    numero: 33,
    lugar: 7,
    mecanica: 'aula_con_ano',
    skill: 'Multiplicar e dividir com vírgula',
    home: 'Muitas parcelas pequenas podem dar mais que o preço à vista. Olhem um anúncio, juntem as parcelas e comparem com o preço à vista.',
    ajudar: [
      'Multipliquem os reais inteiros primeiro e depois os centavos.',
      'Ao repartir, troquem o real que sobrou por moedas.',
      'Antes de comprar, pergunte: “A gente precisa disso agora?”.',
    ],
    observar: [
      'Compara o total das parcelas ou só o valor de uma?',
      'Transforma o que sobrou em centavos para continuar repartindo?',
    ],
  },
  {
    numero: 34,
    lugar: 7,
    mecanica: 'aula_con_ano',
    skill: 'Dobro, triplo e partes diferentes',
    home: 'Desenhem barras iguais: uma para quem tem menos, duas para o dobro, três para o triplo. O total repartido pelas barras diz quanto vale cada uma.',
    ajudar: [
      'Pergunte: “Quantas barras iguais há ao todo?”.',
      'Dividam o total pelo número de barras, e não pelo número de pessoas.',
      'No fim, somem as partes para ver se volta ao total.',
    ],
    observar: [
      'Reparte pelo número de pessoas ou pelo número de partes?',
      'Confere se uma parte é mesmo o dobro da outra?',
    ],
  },
  {
    numero: 35,
    lugar: 8,
    mecanica: 'aula_con_ano',
    skill: 'A escala do mapa',
    home: 'A escala diz quanto vale 1 centímetro do mapa. Abram um mapa do bairro, meçam um caminho com a régua e calculem o tamanho de verdade.',
    ajudar: [
      'Pergunte: “Cada centímetro vale quanto?”.',
      'Passem para metros no fim: 100 centímetros formam 1 metro.',
      'Vejam se o resultado parece uma distância de verdade.',
    ],
    observar: [
      'Começa a medir pelo zero da régua?',
      'Diz a unidade junto com o número: centímetros ou metros?',
    ],
  },
  {
    numero: 36,
    lugar: 8,
    mecanica: 'aula_con_ano',
    skill: 'Ampliar e reduzir sem deformar',
    home: 'Para a cópia não esticar, a mesma regra vale na largura e na altura. Vejam uma foto no celular: puxem pelo canto e depois só para o lado.',
    ajudar: [
      'Meçam a largura e a altura das duas figuras.',
      'Pergunte: “Você multiplicou os dois lados pelo mesmo número?”.',
      'Mostrem que os cantos continuam iguais.',
    ],
    observar: [
      'Soma o mesmo tanto nos lados em vez de multiplicar?',
      'Muda só a largura e esquece a altura?',
    ],
  },
  {
    numero: 37,
    lugar: 8,
    mecanica: 'aula_con_ano',
    skill: 'Espelhar, deslizar e girar',
    home: 'Espelhar vira o desenho, deslizar só muda o lugar e girar roda. Procurem os três em azulejos, tecidos e logotipos.',
    ajudar: [
      'Contem as casas do desenho até a linha do espelho.',
      'Escolham um quadradinho e sigam só ele.',
      'Pergunte: “Mudou o tamanho? Mudou o lado para onde ela olha?”.',
    ],
    observar: [
      'Copia o desenho em vez de virar?',
      'Percebe que os três movimentos não mudam o tamanho?',
    ],
  },
  {
    numero: 38,
    lugar: 8,
    mecanica: 'aula_con_ano',
    skill: 'Prismas, pirâmides, cilindros e cones',
    home: 'O prisma tem duas bases iguais; a pirâmide tem uma base e uma ponta. Procurem caixas, latas e chapéus de festa e contem as faces.',
    ajudar: [
      'Marquem cada face contada, sem esquecer a de baixo e a de trás.',
      'Desmontem uma caixa e vejam o molde aberto.',
      'Digam o nome pela base: triangular, quadrada, hexagonal.',
    ],
    observar: ['Conta as faces escondidas?', 'Separa face, aresta e vértice?'],
  },
  {
    numero: 39,
    lugar: 8,
    mecanica: 'aula_con_ano',
    skill: 'Temperatura: a mais alta e a mais baixa',
    home: 'A diferença entre a mais alta e a mais baixa diz quanto o dia mudou. Olhem a previsão da semana e descubram o dia que mais muda.',
    ajudar: [
      'Peça para achar a mais alta e a mais baixa antes de fazer a conta.',
      'Usem o termômetro como uma reta em pé: subam ou desçam contando.',
      'Pergunte: “O dia mais quente foi também o que mais mudou?”.',
    ],
    observar: [
      'Confunde a mais alta com a que mais mudou?',
      'Lê de quanto em quanto vão as marcas do gráfico?',
    ],
  },
]

type Capa = readonly [titulo: string, fala: string, rodadas: readonly [string, string, string]]
const CAPAS: Readonly<Record<NivelDoConstrutor, readonly Capa[]>> = {
  basico: [
    [
      'Pacotes de doze',
      'Na fábrica, tudo sai em pacotes de doze. Quantos pacotes dá para encher?',
      ['Ovos em caixas', 'Figurinhas em pacotes', 'Guarde todos os balões'],
    ],
    [
      'O detetive das contas',
      'Cada história esconde uma conta. O detetive lê até o fim antes de calcular. Vamos?',
      ['Qual conta resolve?', 'O caminho mais curto', 'Uma história, duas contas'],
    ],
    [
      'O sapo entre o zero e o um',
      'O sapo pula entre o 0 e o 1, e cada parada é uma fração. Onde ele está?',
      ['Pulos de um terço', 'Pulos de um quinto', 'Quem está mais perto do 1?'],
    ],
    [
      'Chocolates do mesmo tamanho',
      'As barras são iguais, mas cada um cortou de um jeito. Quem comeu mais?',
      ['Um meio e dois quartos', 'Dois terços e três sextos', 'Ligue as iguais'],
    ],
    [
      'O cofrinho de centavos',
      'O cofrinho está cheio de moedas, e a vírgula separa os reais dos centavos. Vamos contar?',
      ['Monte R$ 3,70', 'Do menor para o maior', 'Quatro reais e seis centavos'],
    ],
    [
      'O saco das surpresas',
      'O que pode sair do saco? Você escolhe as bolinhas e pensa na chance.',
      ['A mesma chance', 'Azul impossível', 'Pouca chance'],
    ],
    [
      'O caixa da cantina',
      'Hoje o caixa é você. Some a conta e devolva o troco certinho.',
      ['Some os preços', 'Dê o troco', 'O pastel e o suco'],
    ],
    [
      'Suco para todo mundo',
      'A turma quer suco. Quanto custa, e quanto cada um paga?',
      ['Quatro sucos', 'Repartir a conta', 'Encher os copos'],
    ],
    [
      'O dobro do tesouro',
      'Um pirata tem o dobro do outro. Com barras iguais, dá para descobrir quanto cada um tem.',
      ['O dobro de 8', 'Reparta 45 moedas', 'Três piratas'],
    ],
    [
      'A formiga no mapa',
      'A formiga anda no mapa, e cada centímetro dela é muito chão de verdade. Quanto?',
      ['Dois centímetros', 'Quatro centímetros', 'O caminho comprido'],
    ],
    [
      'A casinha que cresceu',
      'A casinha vai ficar maior sem entortar. Qual é a regra?',
      ['A janela em dobro', 'A foto certa', 'O telhado três vezes maior'],
    ],
    [
      'A borboleta pela metade',
      'Só metade do desenho está pronta. O espelho mostra o resto.',
      ['Complete a borboleta', 'O barco no lago', 'Deslize a peça'],
    ],
    [
      'Abra a caixa',
      'Toda caixa tem faces, dobras e cantos. Vamos contar todos, até os escondidos?',
      ['Conte a caixa', 'Conte a pirâmide', 'Que sólido parece?'],
    ],
    [
      'O termômetro da cidade',
      'O termômetro da praça sobe e desce o dia todo. Quanto mudou?',
      ['De manhã até a tarde', 'A noite chegou', 'O gráfico do dia'],
    ],
  ],
  intermediario: [
    [
      'A carga do caminhão',
      'O caminhão leva sempre o mesmo tanto por viagem. Quantas viagens ele faz?',
      ['Viagens cheias', 'Sobraram caixas', 'Levar a carga toda'],
    ],
    [
      'A palavra que engana',
      'Uma palavra da história quer enganar você. Leia até o fim e descubra a conta certa.',
      ['Mais ou menos?', 'Invente para 72 ÷ 8', 'As mesmas caixas, três contas'],
    ],
    [
      'Três pizzas, quatro amigos',
      'Há menos pizzas do que amigos, e todos querem a mesma quantidade. Como cortar?',
      ['Pizzas em oito fatias', 'Duas pizzas, cinco amigos', 'Cinco pizzas, três amigos'],
    ],
    [
      'Cortes que combinam',
      'Para comparar as barras, os pedaços precisam ter o mesmo tamanho. Ache o corte!',
      ['Três quartos ou cinco sextos?', 'Três barras', 'Tudo em décimos'],
    ],
    [
      'O segredo da vírgula',
      'A vírgula muda o valor de cada algarismo. Você descobre o segredo?',
      ['Bandeiras com vírgula', 'O maior com três cartões', 'Uma fila difícil'],
    ],
    [
      'A roleta de oito partes',
      'A roleta tem oito partes iguais. Quantas você pinta para mudar a chance?',
      ['Duas em oito', 'Metade da roleta', 'Três em cada quatro'],
    ],
    [
      'Quanto volta?',
      'A nota é maior que o preço. Quanto volta para o seu bolso?',
      ['Uma nota de 20', 'Duas compras', 'Dez centavos a mais'],
    ],
    [
      'À vista ou em parcelas?',
      'A parcela parece pequena. E quando você junta todas?',
      ['Seis parcelas', 'Dez parcelas', 'Três lojas'],
    ],
    [
      'Duas partes, um segredo',
      'O total está à vista, mas quanto é de cada um? As barras contam o segredo.',
      ['Duas para cada três', 'Três para cada quatro', 'Quatro vezes mais'],
    ],
    [
      'Do mapa para a rua',
      'No mapa cabe na mão. Na rua, dá uma boa caminhada. Vamos passar de um para o outro?',
      ['Do mapa para a rua', 'Da rua para o mapa', 'Siga o caminho'],
    ],
    [
      'O robô que encolheu',
      'O robô precisa passar por uma porta pequena, sem amassar. Como diminuir?',
      ['A cabeça pela metade', 'O braço pela metade', 'O robô na foto'],
    ],
    [
      'O azulejo misterioso',
      'Os azulejos espelham, deslizam e giram. Que movimento cada um fez?',
      ['Descubra o movimento', 'O azulejo inteiro', 'Dois deslizes'],
    ],
    [
      'O molde impossível',
      'Alguns moldes nunca viram uma caixa. Descubra qual fecha!',
      ['Cruz ou fila?', 'A escadinha', 'A face da frente'],
    ],
    [
      'Sol de dia, frio à noite',
      'De dia faz calor, e à noite esfria. Em que lugar muda mais?',
      ['Três lugares', 'A noite chegou', 'O campeão da mudança'],
    ],
  ],
  avancado: [
    [
      'O trem de 24 lugares',
      'Cada vagão leva 24 pessoas, e ninguém pode ficar na estação. Quantos vagões?',
      ['Vagões cheios', 'Lugares vazios', 'Um trem gigante'],
    ],
    [
      'A conta escondida',
      'Você conhece o fim da história. O começo está escondido. Vamos voltar atrás?',
      ['O número pensado', 'O número que sobra', 'As moedas de Zappy'],
    ],
    [
      'Passou do inteiro',
      'Estas frações são maiores que 1. Até onde elas vão?',
      ['Quantos inteiros cabem?', 'Perto do 2', 'Uma fila acima do 1'],
    ],
    [
      'O duelo das barras',
      'Duas barras entram, uma vence. Corte do jeito certo e descubra qual.',
      ['Oitavos contra doze avos', 'Quem fica no meio?', 'Do maior para o menor'],
    ],
    [
      'Pertinho do quatro',
      'Todos estes números moram perto do 4. Qual chega mais perto?',
      ['Antes e depois do 4', 'A que distância?', 'Estime primeiro'],
    ],
    [
      'Dois dados na mesa',
      'Somando dois dados, alguns resultados saem mais que outros. Por quê?',
      ['De quantos jeitos?', 'O gráfico das somas', 'Fácil ou impossível?'],
    ],
    [
      'A compra de última hora',
      'A loja vai fechar! Some, pague e confira o troco sem errar.',
      ['Some tudo', 'O troco de 100', 'Três compras'],
    ],
    [
      'O real que sobrou',
      'Na hora de repartir, sobrou um real. E agora?',
      ['Reparta o real', 'Cinco amigos', 'Dá certinho?'],
    ],
    [
      'Três baús diferentes',
      'Três baús, três quantidades e um total só. Quanto há em cada um?',
      ['O dobro do dobro', 'Dois, três e cinco', 'Deixe os três iguais'],
    ],
    [
      'A cidade na palma da mão',
      'Uma cidade inteira cabe no papel. Leia a escala e volte ao tamanho de verdade.',
      ['Centímetros e quilômetros', 'Três mapas', 'A volta na quadra'],
    ],
    [
      'A cópia perfeita',
      'Uma cópia perfeita muda de tamanho e não muda de forma. Você acha a regra?',
      ['Uma vez e meia', 'Desenhe a cópia', 'O cartaz gigante'],
    ],
    [
      'A dança das figuras',
      'As figuras dançam: viram, andam e rodam. Você acompanha todos os passos?',
      ['Os passos da dança', 'O papel dobrado duas vezes', 'A palavra no espelho'],
    ],
    [
      'Quem é o sólido?',
      'As pistas falam de faces, bases e pontas. Quem é o sólido?',
      ['Leia as pistas', 'O prisma de seis lados', 'O segredo dos sólidos'],
    ],
    [
      'O dia que mais mudou',
      'O dia mais quente nem sempre é o que mais muda. Investigue!',
      ['Cinco dias', 'Sobe e desce', 'As três pistas'],
    ],
  ],
}

/** As paradas 26 a 39 de um nível, com o jogo da mesma aula nos níveis de baixo. */
export function paradasDoConstrutor(nivel: NivelDoConstrutor): readonly FaiscaTrailStop[] {
  return ASSUNTOS.map(({ numero, lugar, mecanica, skill, home }, i): FaiscaTrailStop => {
    const [title] = CAPAS[nivel][i] ?? ['']
    return {
      number: numero,
      title,
      // A escala do Básico se mede com a régua; nos outros níveis ela é uma tabela.
      mechanic: numero === 35 && nivel === 'basico' ? 'aula_con_escala' : mecanica,
      island: lugar,
      skill,
      home,
      ...(nivel === 'basico' ? {} : { basico: numero }),
      ...(nivel === 'avancado' ? { intermediario: numero } : {}),
    }
  })
}

/** A abertura das paradas 26 a 39 de um nível. */
export function paginasDoConstrutor(
  nivel: NivelDoConstrutor,
): Readonly<Record<number, FaiscaPagina>> {
  return Object.fromEntries(
    ASSUNTOS.map(({ numero, ajudar, observar }, i) => {
      const [, fala = '', rodadas] = CAPAS[nivel][i] ?? []
      return [numero, { fala, rodadas: rodadas ?? ['', '', ''], ajudar, observar }]
    }),
  )
}
