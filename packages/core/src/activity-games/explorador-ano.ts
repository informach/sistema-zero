import type { FaiscaTrailStop } from './intermediario'
import type { FaiscaPagina } from './paginas'

/**
 * As paradas 19 a 32 das três bibliotecas de Matemática · Explorador: o conteúdo da BNCC do 2º e do
 * 3º ano e das provas que as 18 primeiras não cobriam (direção de 24/12/2026: a olimpíada e a BNCC
 * do ano mandam no conteúdo). Dados PÚBLICOS: títulos, falas e textos para a família, sem rodada nem
 * resposta. Cada assunto é o mesmo nos três níveis; mudam os números, o material e a pergunta.
 */
export type NivelDoAno = 'basico' | 'intermediario' | 'avancado'

type Assunto = Readonly<{
  numero: number
  acampamento: 5 | 6 | 7 | 8
  skill: string
  home: string
  ajudar: readonly [string, string, string]
  observar: readonly [string, string]
}>

export const EXPLORADOR_ANO_ISLANDS = [
  { number: 6, title: 'Contas, grupos e partes' },
  { number: 7, title: 'Sólidos, figuras e horas' },
  { number: 8, title: 'Medidas, chances e pistas' },
] as const

const ASSUNTOS: readonly Assunto[] = [
  {
    numero: 19,
    acampamento: 5,
    skill: 'Centenas e milhar',
    home: 'Cada casa vale dez vezes a casa da direita. Escrevam números de placas e de casas e digam quanto vale cada algarismo.',
    ajudar: [
      'Pergunte: “Quantos cem? Quantos dez? Quantos soltos?”.',
      'Se houver dez iguais numa casa, peça para a criança procurar o botão de trocar.',
      'Para comparar, tapem os números e descubram uma casa por vez, da esquerda para a direita.',
    ],
    observar: [
      'Diz quanto o algarismo vale na casa dele ou só o nome do algarismo?',
      'Compara pela casa que vale mais ou pelo último algarismo?',
    ],
  },
  {
    numero: 20,
    acampamento: 5,
    skill: 'A reta dos números',
    home: 'Na reta, o lugar conta o número. Risquem uma reta no papel, marquem o começo e o fim e adivinhem onde ficam outros números.',
    ajudar: [
      'Peça para a criança dizer entre quais marcas o número mora.',
      'Pergunte: “O salto grande ainda cabe ou já passa?”.',
      'Depois de chegar, contem juntos os saltos em voz alta.',
    ],
    observar: [
      'Usa primeiro o salto grande e depois o pequeno?',
      'Olha de quanto em quanto vão as marcas antes de começar?',
    ],
  },
  {
    numero: 21,
    acampamento: 6,
    skill: 'Somar e tirar com troca',
    home: 'Na conta armada, dez de uma casa viram um da casa ao lado. Façam a conta com notas de 10 e moedas de 1 antes de escrever.',
    ajudar: [
      'Antes da conta, perguntem: “Vai dar mais ou menos quanto?”.',
      'Não diga “vai um”: pergunte “Dez dessas viram o quê?”.',
      'Para conferir a conta de menos, juntem de novo o que ficou com o que saiu.',
    ],
    observar: [
      'Troca dez unidades por uma dezena ou escreve dois algarismos numa casa só?',
      'Quando falta unidade para tirar, abre uma dezena ou inverte os algarismos?',
    ],
  },
  {
    numero: 22,
    acampamento: 6,
    skill: 'Grupos iguais e tabuada',
    home: 'Vezes conta grupos do mesmo tamanho. Procurem fileiras iguais em casa: ovos, azulejos, rodas de carrinhos.',
    ajudar: [
      'Peça para a criança ler o desenho: “tantos grupos de tanto”.',
      'Contem pulando: 5, 10, 15. Um pulo para cada fileira.',
      'Use o que ela já sabe: o dobro de 4 vezes 3 é 8 vezes 3.',
    ],
    observar: [
      'Separa a quantidade de grupos da quantidade em cada grupo?',
      'Conta de um em um ou já conta de grupo em grupo?',
    ],
  },
  {
    numero: 23,
    acampamento: 6,
    skill: 'Dividir, dobro, metade e terça parte',
    home: 'Repartir é dar o mesmo tanto para cada um. Dividam frutas ou lápis e digam o nome da parte: metade, terça parte, quarta parte.',
    ajudar: [
      'Deixe a criança dar um por vez até acabar. Depois compare os montes.',
      'Pergunte: “Quantas partes? Quanto há em cada parte?”. São duas respostas.',
      'Confiram com vezes: 3 partes de 4 voltam a ser 12.',
    ],
    observar: [
      'As partes ficam iguais?',
      'Troca a quantidade de partes pela quantidade dentro de cada parte?',
    ],
  },
  {
    numero: 24,
    acampamento: 6,
    skill: 'Metade, terça, quarta, quinta e décima parte',
    home: 'O nome da parte diz em quantos pedaços iguais o inteiro foi cortado. Dobrem papéis e comparem: quanto mais pedaços, menor cada um.',
    ajudar: [
      'Pergunte: “Os pedaços são iguais? Quantos são?”.',
      'Peça para mostrar uma parte e depois o inteiro com o dedo.',
      'Comparem a mesma folha dobrada em 2 e em 4.',
    ],
    observar: [
      'Acha que a quarta parte é maior que a metade porque 4 é maior que 2?',
      'Numa coleção, reparte antes de contar a parte?',
    ],
  },
  {
    numero: 25,
    acampamento: 7,
    skill: 'Sólidos e planificações',
    home: 'Abram caixas vazias e olhem o papel aberto: é a planificação. Contem as faces e tentem fechar de novo.',
    ajudar: [
      'Procurem na cozinha um cubo, um cilindro, um cone e uma esfera.',
      'Passem o dedo: a face é a parte plana, a aresta é a dobra, o vértice é o canto.',
      'Antes de fechar o papel, pergunte: “Quem vira a tampa?”.',
    ],
    observar: [
      'Reconhece o sólido pelas faces ou só pelo objeto?',
      'Conta também as faces escondidas atrás e embaixo?',
    ],
  },
  {
    numero: 26,
    acampamento: 7,
    skill: 'Figuras planas e congruentes',
    home: 'Olhem os lados e os cantos, não a posição. Recortem figuras, girem e ponham uma sobre a outra: se combinam, são congruentes.',
    ajudar: [
      'Conte os lados com o dedo, marcando onde começou.',
      'Lados paralelos são como trilhos de trem: nunca se encontram.',
      'Gire a figura e pergunte: “Mudou alguma coisa nela?”.',
    ],
    observar: [
      'Muda o nome da figura quando ela está girada?',
      'Confere os lados e os cantos para dizer que duas figuras são iguais?',
    ],
  },
  {
    numero: 27,
    acampamento: 7,
    skill: 'Espelho, dobra e simetria',
    home: 'No espelho, cada ponto fica à mesma distância da linha, do outro lado. Dobrem um papel, recortem e adivinhem antes de abrir.',
    ajudar: [
      'Contem as casas do desenho até a linha e depois da linha para o outro lado.',
      'Dobrem uma folha de verdade e furem com cuidado para comparar.',
      'Pergunte: “O que está mais perto da linha no espelho?”.',
    ],
    observar: [
      'Copia o desenho para o lado em vez de virar?',
      'Lembra que o furo atravessa todas as camadas do papel?',
    ],
  },
  {
    numero: 28,
    acampamento: 7,
    skill: 'Horas, minutos e segundos',
    home: 'O ponteiro pequeno diz a hora e o grande conta os minutos de 5 em 5. Comparem o relógio de ponteiros com o do celular.',
    ajudar: [
      'Comecem pelo ponteiro pequeno: “Já passou de que número?”.',
      'Contem os minutos de 5 em 5, andando com o dedo a partir do 12.',
      'Uma hora tem 60 minutos, e um minuto tem 60 segundos.',
    ],
    observar: [
      'Lê o 5 do ponteiro grande como 5 minutos ou como 25?',
      'Ao passar de 60 minutos, muda a hora?',
    ],
  },
  {
    numero: 29,
    acampamento: 8,
    skill: 'Litro, quilo, metro e as partes deles',
    home: 'Leiam embalagens: 1 litro são 1000 mL, 1 quilo são 1000 g e 1 metro são 100 cm. Escolham a unidade que combina com o que vão medir.',
    ajudar: [
      'Pergunte primeiro: “É para medir tamanho, peso ou quanto cabe?”.',
      'Juntem pedaços até completar a unidade grande.',
      'Comparem com algo conhecido: um passo grande tem perto de 1 metro.',
    ],
    observar: [
      'Escolhe a unidade que combina com o que está medindo?',
      'Põe tudo na mesma unidade antes de comparar?',
    ],
  },
  {
    numero: 30,
    acampamento: 8,
    skill: 'A chance de acontecer',
    home: 'Certo, talvez, impossível: usem essas palavras no dia a dia. Tirem bolinhas de um saco e anotem o que saiu.',
    ajudar: [
      'Peça para a criança dizer tudo o que pode sair antes de escolher.',
      'Pergunte: “Ter mais chance é o mesmo que ter certeza?”.',
      'Mudem uma bola do saco e vejam o que muda na frase.',
    ],
    observar: [
      'Diz “é certo” quando só há mais chance?',
      'Conta as bolas de cada cor ou escolhe a cor preferida?',
    ],
  },
  {
    numero: 31,
    acampamento: 8,
    skill: 'Pesquisa, tabela e gráfico',
    home: 'Façam uma pergunta para a família, anotem as respostas e montem um gráfico. Depois inventem perguntas que o gráfico responde.',
    ajudar: [
      'Marquem cada resposta contada, para não contar de novo.',
      'Pergunte: “A pergunta quer o total, a maior ou a diferença?”.',
      'Leiam o título e o nome das colunas antes dos números.',
    ],
    observar: ['Conta cada resposta uma vez só?', 'Separa “quantos” de “quantos a mais”?'],
  },
  {
    numero: 32,
    acampamento: 8,
    skill: 'Pistas, par e ímpar, verdade e mentira',
    home: 'Comecem pela pista que resolve um lugar sozinha. Brinquem de “quem é quem” com três pessoas e três objetos da casa.',
    ajudar: [
      'Leia uma pista por vez e pergunte: “O que ela já garante?”.',
      'Se travar, peça para a criança supor uma resposta e testar com todas as pistas.',
      'Par é quando todos têm par. Usem tampinhas para conferir.',
    ],
    observar: ['Confere todas as pistas no fim?', 'Diz por que as outras respostas não servem?'],
  },
]

type Capa = readonly [titulo: string, fala: string, rodadas: readonly [string, string, string]]
const CAPAS: Readonly<Record<NivelDoAno, readonly Capa[]>> = {
  basico: [
    [
      'O depósito de blocos',
      'Aqui, dez peças pequenas viram uma maior. Vamos montar números?',
      ['Monte o 134', 'Do menor para o maior', 'Cartão A–E'],
    ],
    [
      'O pino na reta',
      'Cada número tem o seu lugar na reta. Vamos levar o pino até lá?',
      ['Leve o pino ao 70', 'Três contas que dão 10', 'Cartão A–E'],
    ],
    [
      'A máquina de trocar',
      'Dez unidades viram uma dezena, e o valor não muda. Vamos trocar?',
      ['Troque os 10 reais', 'Junte e troque', 'Cartão A–E'],
    ],
    [
      'A horta em fileiras',
      'Na horta, toda fileira tem o mesmo tanto. Vamos plantar?',
      ['Plante as fileiras', 'Invente o problema', 'Cartão A–E'],
    ],
    [
      'O lanche repartido',
      'Todo mundo ganha o mesmo tanto. Vamos repartir?',
      ['A metade para cada um', 'Reparta em três', 'Cartão A–E'],
    ],
    [
      'Pizza em partes iguais',
      'Metade, terça parte, quarta parte: o nome conta os pedaços. Vamos ver?',
      ['Pinte a metade', 'Pinte a quarta parte', 'Cartão A–E'],
    ],
    [
      'O museu das formas',
      'No museu, cada objeto parece um sólido. Quem rola? Quem não rola?',
      ['Rola ou não rola?', 'Leve ao sólido parecido', 'Cartão A–E'],
    ],
    [
      'O ateliê das figuras',
      'Aqui as figuras aparecem giradas. Você conta os lados?',
      ['Triângulo ou quadrado?', 'Quantos lados?', 'Cartão A–E'],
    ],
    [
      'A sala dos espelhos',
      'O espelho desenha o outro lado. Onde cai cada casa?',
      ['Pinte o outro lado', 'Do outro lado do vidro', 'Cartão A–E'],
    ],
    [
      'A oficina de relógios',
      'O ponteiro grande anda de 5 em 5 minutos. Vamos acertar os relógios?',
      ['Marque 4 e meia', 'Leia os ponteiros', 'Cartão A–E'],
    ],
    [
      'A cozinha das medidas',
      'Litro, quilo, metro: cada coisa tem a sua medida. Vamos cozinhar?',
      ['Encha a jarra', 'Pese 1 quilo', 'Cartão A–E'],
    ],
    [
      'O saco das surpresas',
      'Qual bola vai sair? Dá para pensar antes de tirar.',
      ['A mesma chance', 'Menos chance', 'Cartão A–E'],
    ],
    [
      'O jornal da turma',
      'O jornal quer saber do que a turma gosta. Vamos contar as respostas?',
      ['Os meses dos aniversários', 'A fruta mais votada', 'Cartão A–E'],
    ],
    [
      'O caso das pistas',
      'Uma boa pista abre o caminho. Vamos descobrir quem é quem?',
      ['Forme os pares', 'A planta da sala', 'Cartão A–E'],
    ],
  ],
  intermediario: [
    [
      'O depósito de mil',
      'Dez centenas formam 1 milhar. Vamos montar números bem maiores?',
      ['Monte o 1205', 'Do menor para o maior', 'Cartão A–E'],
    ],
    [
      'A estrada dos números',
      'A estrada vai do 0 ao 1000. Você sabe onde o ônibus para?',
      ['Perto de quanto?', 'Três contas que dão 50', 'Cartão A–E'],
    ],
    [
      'Duas trocas na conta',
      'Agora a máquina pode trocar duas vezes na mesma conta. Vamos?',
      ['Some com duas trocas', 'Abra a centena', 'Cartão A–E'],
    ],
    [
      'A fábrica de fileiras',
      'A fábrica faz fileiras iguais o dia todo. Vamos usar a tabuada?',
      ['Monte 6 vezes 5', 'O dobro da conta', 'Cartão A–E'],
    ],
    [
      'A partilha dos piratas',
      'Os piratas repartem o tesouro sem briga: tudo igual. Você ajuda?',
      ['Reparta em quatro', 'Invente o problema', 'Cartão A–E'],
    ],
    [
      'A barra de chocolate',
      'Quinta parte, décima parte: em quantos pedaços a barra foi cortada?',
      ['Pinte a quinta parte', 'Quinta ou décima?', 'Cartão A–E'],
    ],
    [
      'A fábrica de embalagens',
      'Toda caixa começa como um papel aberto. Que sólido cada um forma?',
      ['Feche as caixas', 'Plano ou redondo?', 'Cartão A–E'],
    ],
    [
      'O quebra-cabeça dos lados',
      'Lados paralelos nunca se encontram. Quem tem um par? Quem tem dois?',
      ['Conte os pares de lados', 'Deslize a figura', 'Cartão A–E'],
    ],
    [
      'O papel dobrado',
      'Um furo no papel dobrado aparece mais de uma vez. Onde?',
      ['O espelho deitado', 'Três furos na dobra', 'Cartão A–E'],
    ],
    [
      'A estação de trem',
      'Na estação, cada minuto conta. Vamos ler os dois relógios?',
      ['Marque 8:35', 'De tarde', 'Cartão A–E'],
    ],
    [
      'O laboratório das medidas',
      'No laboratório, 5 centímetros também são 50 milímetros. Vamos medir?',
      ['Quilos e gramas', 'Centímetros e milímetros', 'Cartão A–E'],
    ],
    [
      'O sorteio da feira',
      'Antes do sorteio, pense: o que pode sair?',
      ['Três cores, a mesma chance', 'Pouca chance', 'Cartão A–E'],
    ],
    [
      'A redação da escola',
      'A notícia de hoje é uma pesquisa. Vamos montar o gráfico?',
      ['Quatro colunas', 'Quem não escolheu?', 'Cartão A–E'],
    ],
    [
      'O clube dos detetives',
      'Detetive bom confere todas as pistas. Vamos resolver?',
      ['Quem chegou primeiro?', 'O caminho na planta', 'Cartão A–E'],
    ],
  ],
  avancado: [
    [
      'O cofre dos milhares',
      'O cofre só abre com todas as trocas feitas. Vamos trocar?',
      ['Troque até não dar mais', 'Do maior para o menor', 'Cartão A–E'],
    ],
    [
      'O salto do sapo gigante',
      'O sapo dá sempre o mesmo salto. Quantos ele precisa?',
      ['Entre 1000 e 2000', 'Conte os saltos', 'Cartão A–E'],
    ],
    [
      'A conta escondida',
      'Às vezes o que falta é o começo da conta. Vamos voltar atrás?',
      ['Tire de 500', 'Três contas que dão 500', 'Cartão A–E'],
    ],
    [
      'As fileiras do desfile',
      'No desfile, uma conta fácil ajuda a fazer a difícil. Quer ver?',
      ['Monte 7 vezes 4', 'Invente um problema de compra', 'Cartão A–E'],
    ],
    [
      'A herança das moedas',
      'E quando sobra? Vamos repartir e olhar o resto.',
      ['Que valores dá para pagar?', 'O que sobra?', 'Cartão A–E'],
    ],
    [
      'O mapa do terreno',
      'Partes de partes: um pedaço também pode ser repartido.',
      ['A décima parte', 'A metade do que sobrou', 'Cartão A–E'],
    ],
    [
      'A torre do arquiteto',
      'Faces, arestas e vértices: o arquiteto conta tudo. E você?',
      ['Quais formam um prisma?', 'Conte os vértices', 'Cartão A–E'],
    ],
    [
      'O detetive dos lados',
      'Há figuras escondidas dentro de outras. Vamos procurar?',
      ['Três, quatro ou mais', 'Deslize na diagonal', 'Cartão A–E'],
    ],
    [
      'A dobra dupla',
      'Dobrar duas vezes dá quatro camadas. O que acontece com o furo?',
      ['O reflexo na água', 'Duas dobras, três furos', 'Cartão A–E'],
    ],
    [
      'A agenda do maquinista',
      'O maquinista pensa no que falta para a hora. Vamos ajudar?',
      ['Falta pouco para meio-dia', 'De noite', 'Cartão A–E'],
    ],
    [
      'A mudança',
      'Na mudança, tudo tem de caber e ser pesado. Vamos trocar as unidades?',
      ['3 quilos e 250 gramas', 'Copos menores', 'Cartão A–E'],
    ],
    [
      'O jogo justo',
      'Um jogo é justo quando a chance é a mesma. Este é?',
      ['A cor mais rara', 'Dez tentativas', 'Cartão A–E'],
    ],
    [
      'A reportagem',
      'Um gráfico responde muitas perguntas. Você sabe qual é a certa?',
      ['A pesquisa dos bichos', 'O tempo em 20 dias', 'Cartão A–E'],
    ],
    [
      'O tribunal das pistas',
      'No tribunal, só vale o que as pistas provam. Vamos julgar?',
      ['Quatro bichos, quatro donos', 'Par com ímpar', 'Cartão A–E'],
    ],
  ],
}

/** As paradas 19 a 32 de um nível, para a trilha pública. */
export const paradasDoAno = (nivel: NivelDoAno): readonly FaiscaTrailStop[] =>
  ASSUNTOS.map((assunto, i) => ({
    number: assunto.numero,
    title: CAPAS[nivel][i]?.[0] ?? '',
    mechanic: 'aula_exp_ano',
    island: assunto.acampamento,
    skill: assunto.skill,
    home: assunto.home,
  }))
/** As páginas de abertura das paradas 19 a 32 de um nível. */
export const paginasDoAno = (nivel: NivelDoAno): Readonly<Record<number, FaiscaPagina>> =>
  Object.fromEntries(
    ASSUNTOS.map((assunto, i) => [
      assunto.numero,
      {
        fala: CAPAS[nivel][i]?.[1] ?? '',
        rodadas: CAPAS[nivel][i]?.[2] ?? ['', '', ''],
        ajudar: assunto.ajudar,
        observar: assunto.observar,
      },
    ]),
  )
