/**
 * Matemática da Faísca (5 a 6 anos): plantar e contar, comparar dias e juntar escolhas. O pedido é
 * para ouvir, e a resposta é um número ou uma figura para tocar.
 */
import type {
  Missao,
  Parada,
  Pergunta,
  Regra,
} from '../../../../aulas-interativas-tecnico/computador/missao'

/** As casas de `n` a `m`, como o computador guarda as flores: "0,1,2". */
const casas = (...quais: number[]) => [...quais].sort((a, b) => a - b).join(',')
const ate = (n: number, de = 0) => Array.from({ length: n }, (_, i) => de + i)

/* ══ 1. O canteiro ══ */

const plantar = (m: {
  nome: string
  fala: string
  dica: string
  colunas: number
  linhas: number
  /** Os quadrados em que o exemplo planta. */
  flores: number[]
  passo: [titulo: string, dica: string]
  /** O que o Zappy pergunta depois das flores plantadas. */
  contar: string
  confere: Regra[]
  pergunta: Omit<Pergunta, 'texto' | 'dentro'>
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Laboratório',
  painel: { tipo: 'canteiro', modo: 'plantar', colunas: m.colunas, linhas: m.linhas },
  passos: [
    [m.passo[0], 'Laboratório', m.fala, m.passo[1], `plantou=${m.flores.length}`],
    ['Contar as flores', '', m.contar, m.pergunta.dica, 'respondeu'],
  ],
  faz: m.flores.map((i) => `planta ${i}`),
  confere: m.confere,
  perguntas: [{ ...m.pergunta, texto: m.contar, dentro: true }],
  fim: m.fim,
})

const oCanteiro = plantar({
  nome: 'O canteiro',
  fala: 'Plante uma flor em cada quadrado. Quantas flores cabem?',
  dica: 'Toque em um quadrado de cada vez, até não sobrar nenhum vazio.',
  colunas: 3,
  linhas: 2,
  flores: ate(6),
  passo: ['Plantar as flores', 'Procure um quadrado que ainda está vazio e toque nele.'],
  contar: 'Você plantou tudo! Quantas flores cabem?',
  confere: [['plantou', '6', 'Ainda tem quadrado vazio. Ponha uma flor em cada um.']],
  pergunta: {
    opcoes: ['5', '6', '7'],
    certa: 1,
    dica: 'Passe o dedo em cada flor e conte em voz alta.',
    enganos: {
      '5': 'Uma flor ficou sem contar. Comece de novo pela de cima.',
      '7': 'Uma flor foi contada duas vezes. Conte cada flor uma vez só.',
    },
    conta: (x) => (x.painel?.tipo === 'canteiro' ? x.painel.colunas * x.painel.linhas : 0),
  },
  fim: 'São 3 flores em cima e 3 embaixo. O canteiro tem 6 flores!',
})

const osQuadradosVazios = plantar({
  nome: 'Os quadrados vazios',
  fala: 'Plante 5 flores. Quantos quadrados ficam vazios?',
  dica: 'Conte cada flor que você planta. Quando chegar no 5, pare.',
  colunas: 4,
  linhas: 2,
  flores: ate(5),
  passo: ['Plantar 5 flores', 'Conte junto com cada toque: um, dois, três, quatro, cinco.'],
  contar: 'As 5 flores estão plantadas. Quantos quadrados ficaram vazios?',
  confere: [['plantou', '5', 'Conte as flores do canteiro. Precisam ser 5.']],
  pergunta: {
    opcoes: ['2', '3', '5'],
    certa: 1,
    dica: 'Agora conte só os quadrados sem flor.',
    enganos: {
      '2': 'Um quadrado vazio ficou sem contar. Olhe o canteiro inteiro.',
      '5': 'Cinco são as flores. Conte os quadrados que não têm flor.',
    },
    conta: (x) => (x.painel?.tipo === 'canteiro' ? x.painel.colunas * x.painel.linhas - 5 : 0),
  },
  fim: 'O canteiro tem 8 quadrados. Com 5 flores, ficam 3 vazios.',
})

const cincoEmCima = plantar({
  nome: 'Cinco em cima',
  fala: 'Encha a fileira de cima. Embaixo, plante só 2 flores. Quantas flores são?',
  dica: 'Primeiro encha a fileira de cima. Depois, plante 2 na de baixo.',
  colunas: 5,
  linhas: 2,
  flores: ate(7),
  passo: ['Plantar nas duas fileiras', 'Em cima cabem 5 flores. Embaixo, plante 2.'],
  contar: 'Em cima tem 5 flores. Embaixo tem 2. Quantas flores são?',
  confere: [
    ['plantou', '7', 'Em cima, a fileira fica cheia. Embaixo, ficam só 2 flores.'],
    [
      'flores',
      ate(5, 5).flatMap((a) =>
        ate(5, 5)
          .filter((b) => b > a)
          .map((b) => casas(...ate(5), a, b)),
      ),
      'Falta flor na fileira de cima. Ela fica cheia.',
    ],
  ],
  pergunta: {
    opcoes: ['5', '7', '8'],
    certa: 1,
    dica: 'Comece no 5 e conte as flores de baixo: seis…',
    enganos: {
      '5': 'Cinco são só as flores de cima. Conte as de baixo também.',
      '8': 'Passou um pouquinho. Comece no 5 e conte só as 2 de baixo.',
    },
    conta: () => 5 + 2,
  },
  fim: 'São 5 em cima e mais 2 embaixo: 7 flores. Dá para começar a contar do 5!',
})

const duasFileiras = plantar({
  nome: 'Duas fileiras cheias',
  fala: 'Encha 2 fileiras e deixe 1 sem flor. Quantas flores são?',
  dica: 'Escolha 2 fileiras. Cada uma precisa ficar cheia.',
  colunas: 4,
  linhas: 3,
  flores: ate(8),
  passo: ['Encher 2 fileiras', 'Encha uma fileira inteira. Depois, encha mais uma.'],
  contar: 'Cada fileira tem 4 flores. Quantas flores são nas duas?',
  confere: [
    ['plantou', '8', 'São 2 fileiras cheias, com 4 flores em cada uma.'],
    [
      'flores',
      [casas(...ate(8)), casas(...ate(4), ...ate(4, 8)), casas(...ate(8, 4))],
      'As flores estão espalhadas. Encha só 2 fileiras.',
    ],
  ],
  pergunta: {
    opcoes: ['4', '8', '12'],
    certa: 1,
    dica: 'Conte a primeira fileira. Depois, continue na segunda.',
    enganos: {
      '4': 'Quatro é uma fileira só. Você plantou duas.',
      '12': 'Doze é com as 3 fileiras cheias. Uma ficou sem flor.',
    },
    conta: (x) => (x.painel?.tipo === 'canteiro' ? x.painel.colunas * 2 : 0),
  },
  fim: 'São 4 flores em uma fileira e 4 na outra. 4 mais 4 dá 8!',
})

const osCantos = plantar({
  nome: 'Uma flor em cada canto',
  fala: 'Plante uma flor em cada canto do canteiro. Quantas ainda cabem?',
  dica: 'O canto é a pontinha do canteiro. Procure as quatro pontinhas.',
  colunas: 4,
  linhas: 3,
  flores: [0, 3, 8, 11],
  passo: ['Plantar nos cantos', 'São dois cantos em cima e dois embaixo.'],
  contar: 'Os cantos têm flor. Quantas flores ainda cabem no canteiro?',
  confere: [
    ['flores', casas(0, 3, 8, 11), 'Ponha flor só nos cantos: dois em cima e dois embaixo.'],
  ],
  pergunta: {
    opcoes: ['4', '8', '12'],
    certa: 1,
    dica: 'Conte só os quadrados que ainda estão vazios.',
    enganos: {
      '4': 'Quatro são as flores dos cantos. Conte os quadrados vazios.',
      '12': 'Doze são todos os quadrados. Os cantos já têm flor.',
    },
    conta: (x) => (x.painel?.tipo === 'canteiro' ? x.painel.colunas * x.painel.linhas - 4 : 0),
  },
  fim: 'O canteiro tem 12 quadrados. Tirando os 4 cantos, ainda cabem 8 flores.',
})

const oMeioVazio = plantar({
  nome: 'Flores em volta',
  fala: 'Plante flores em volta do canteiro. Deixe o meio vazio.',
  dica: 'Siga pela beirada, como se fosse dar a volta no canteiro.',
  colunas: 5,
  linhas: 3,
  flores: [0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14],
  passo: ['Plantar em volta', 'Comece em um canto e siga pela beirada até voltar nele.'],
  contar: 'A volta está pronta! Quantos quadrados ficaram vazios no meio?',
  confere: [
    [
      'flores',
      casas(0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14),
      'Toda a beirada tem flor, e o meio fica vazio.',
    ],
  ],
  pergunta: {
    opcoes: ['3', '5', '12'],
    certa: 0,
    dica: 'Olhe a fileira do meio. Conte os quadrados sem flor.',
    enganos: {
      '5': 'Cinco é a fileira inteira. As duas pontas dela já têm flor.',
      '12': 'Doze são as flores da volta. Conte os vazios do meio.',
    },
    conta: (x) => (x.painel?.tipo === 'canteiro' ? x.painel.colunas - 2 : 0),
  },
  fim: 'A fileira do meio tem 5 quadrados. As 2 pontas têm flor, e ficam 3 vazios.',
})

const umSimUmNao = plantar({
  nome: 'Uma sim, uma não',
  fala: 'Plante no primeiro quadrado e pule um. Plante de novo e siga assim até o fim.',
  dica: 'A ordem é sempre a mesma: flor, vazio, flor, vazio.',
  colunas: 7,
  linhas: 1,
  flores: [0, 2, 4, 6],
  passo: ['Plantar pulando um', 'Depois de cada flor, deixe um quadrado vazio.'],
  contar: 'Flor, vazio, flor, vazio! Quantas flores são?',
  confere: [
    ['flores', casas(0, 2, 4, 6), 'Olhe a ordem: flor, vazio, flor. Ela não muda até o fim.'],
  ],
  pergunta: {
    opcoes: ['3', '4', '7'],
    certa: 1,
    dica: 'Conte só as flores. Pule os quadrados vazios.',
    enganos: {
      '3': 'Três são os vazios. Conte as flores.',
      '7': 'Sete são todos os quadrados. Conte só os que têm flor.',
    },
    conta: () => ate(7).filter((i) => i % 2 === 0).length,
  },
  fim: 'São 4 flores e 3 vazios. A ordem começou com flor e terminou com flor!',
})

const deDoisEmDois = plantar({
  nome: 'De 2 em 2',
  fala: 'Encha o canteiro. Conte as flores de 2 em 2: dois, quatro…',
  dica: 'Cada fileira tem 2 flores. Conte uma fileira de cada vez.',
  colunas: 2,
  linhas: 6,
  flores: ate(12),
  passo: ['Encher o canteiro', 'Plante as 2 flores de uma fileira. Depois, vá para a de baixo.'],
  contar: 'Dois, quatro, seis… Continue! Quantas flores são?',
  confere: [['plantou', '12', 'Ainda tem quadrado vazio. Encha todas as fileiras.']],
  pergunta: {
    opcoes: ['6', '10', '12'],
    certa: 2,
    dica: 'Aponte para cada fileira e some mais 2.',
    enganos: {
      '6': 'Seis são as fileiras. Em cada uma tem 2 flores.',
      '10': 'Faltou uma fileira na conta. Vá até a última.',
    },
    conta: (x) => (x.painel?.tipo === 'canteiro' ? x.painel.colunas * x.painel.linhas : 0),
  },
  fim: 'Dois, quatro, seis, oito, dez, doze! São 6 fileiras de 2: 12 flores.',
})

const asFloresQueSobram = plantar({
  nome: 'As flores que sobram',
  fala: 'A Debinha tem 12 flores. Encha o canteiro com elas. Quantas flores sobram?',
  dica: 'Encha o canteiro e veja quantas couberam. As outras sobram.',
  colunas: 5,
  linhas: 2,
  flores: ate(10),
  passo: ['Encher o canteiro', 'Ponha uma flor em cada quadrado, até encher.'],
  contar: 'O canteiro encheu. A Debinha tinha 12 flores. Quantas sobraram?',
  confere: [['plantou', '10', 'Ainda cabe flor. Encha o canteiro inteiro.']],
  pergunta: {
    opcoes: ['2', '3', '10'],
    certa: 0,
    dica: 'Couberam 10. Continue contando até o 12 e veja quantas são.',
    enganos: {
      '3': 'Depois do 10, conte de novo: onze, doze. Quantas são?',
      '10': 'Dez são as flores plantadas. Quantas ainda estão com a Debinha?',
    },
    conta: (x) => (x.painel?.tipo === 'canteiro' ? 12 - x.painel.colunas * x.painel.linhas : 0),
  },
  fim: 'Couberam 10 flores. Depois do 10 vem 11 e 12: sobraram 2.',
})

/* ══ 2. Quente ou frio? ══ */

type Tempo = 'sol' | 'chuva' | 'nuvem' | 'vento' | 'neve'
type Dia = [nome: string, tempo: Tempo, quente?: number]

/** Responder tocando no próprio dia. */
const tocarNoDia = (m: {
  nome: string
  fala: string
  dica: string
  titulo: string
  dias: Dia[]
  certo: number
  enganos: Record<string, string>
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Laboratório',
  painel: {
    tipo: 'clima',
    modo: 'figuras',
    dias: m.dias.map(([nome, tempo, max]) => ({ nome, tempo, ...(max ? { max } : {}) })),
  },
  passos: [[m.titulo, 'Laboratório', m.fala, m.dica, 'respondeu']],
  faz: [],
  perguntas: [
    {
      texto: m.titulo,
      opcoes: m.dias.map(([nome]) => nome),
      certa: m.certo,
      dica: m.dica,
      enganos: m.enganos,
      dentro: true,
    },
  ],
  fim: m.fim,
})

/** Marcar dias na semana e responder embaixo. */
const marcarDias = (m: {
  nome: string
  fala: string
  dica: string
  titulo: string
  dias: Tempo[]
  marcar: number[]
  errou: string
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Laboratório',
  painel: {
    tipo: 'clima',
    modo: 'semana',
    dias: m.dias.map((tempo, i) => ({
      nome: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][i] ?? '',
      tempo,
    })),
  },
  passos: [
    [m.titulo, 'Laboratório', m.fala, m.dica, `marcou=${casas(...m.marcar)}`],
    ['Responder', '', m.pergunta.texto, m.pergunta.dica, 'respondeu'],
  ],
  faz: m.marcar.map((i) => `marca ${i}`),
  confere: [['marcou', casas(...m.marcar), m.errou]],
  perguntas: [m.pergunta],
  fim: m.fim,
})

const quenteOuFrio = tocarNoDia({
  nome: 'Quente ou frio?',
  fala: 'Os dois dias são diferentes. Toque no dia mais quente.',
  dica: 'Olhe o vermelho do termômetro. Quanto mais alto, mais quente.',
  titulo: 'Achar o dia mais quente',
  dias: [
    ['Dia de sol', 'sol', 36],
    ['Dia de chuva', 'chuva', 10],
  ],
  certo: 0,
  enganos: { 'Dia de chuva': 'Nesse dia o termômetro está baixinho. Ele mostra frio.' },
  fim: 'O dia de sol é o mais quente. O termômetro dele está bem alto!',
})

const oDiaMaisFrio = tocarNoDia({
  nome: 'O dia mais frio',
  fala: 'Agora são três dias. Toque no dia mais frio.',
  dica: 'Procure o termômetro mais baixinho de todos.',
  titulo: 'Achar o dia mais frio',
  dias: [
    ['Dia de nuvem', 'nuvem', 20],
    ['Dia de sol', 'sol', 34],
    ['Dia de neve', 'neve', 3],
  ],
  certo: 2,
  enganos: {
    'Dia de nuvem': 'Esse está no meio. Tem um dia ainda mais frio.',
    'Dia de sol': 'Esse é o mais quente. Procure o mais frio.',
  },
  fim: 'O dia de neve é o mais frio. O termômetro quase não subiu!',
})

const oGuardaChuva = tocarNoDia({
  nome: 'O dia do guarda-chuva',
  fala: 'A Debinha abriu o guarda-chuva. Toque no dia que ela saiu.',
  dica: 'Para que serve o guarda-chuva? Procure esse dia.',
  titulo: 'Achar o dia do guarda-chuva',
  dias: [
    ['Dia de vento', 'vento'],
    ['Dia de chuva', 'chuva'],
    ['Dia de sol', 'sol'],
  ],
  certo: 1,
  enganos: {
    'Dia de vento': 'O vento pode virar o guarda-chuva! Procure a água caindo.',
    'Dia de sol': 'Nesse dia não caiu água. Procure outro.',
  },
  fim: 'No dia de chuva, o guarda-chuva protege da água. O desenho do tempo ajudou você!',
})

const tresDiasDeSol = tocarNoDia({
  nome: 'Três dias de sol',
  fala: 'Os três dias têm sol. Toque no dia mais quente.',
  dica: 'O sol é igual nos três. Compare os termômetros.',
  titulo: 'Comparar os três dias',
  dias: [
    ['O primeiro dia', 'sol', 24],
    ['O segundo dia', 'sol', 38],
    ['O terceiro dia', 'sol', 31],
  ],
  certo: 1,
  enganos: {
    'O primeiro dia': 'Esse termômetro é o mais baixo dos três.',
    'O terceiro dia': 'Quase! Tem um termômetro ainda mais alto.',
  },
  fim: 'O sol era igual nos três dias. Foi o termômetro que contou qual era o mais quente!',
})

const oDiaDoMeio = tocarNoDia({
  nome: 'Nem frio, nem quente',
  fala: 'Um dia foi frio e outro foi quente. Toque no que ficou no meio.',
  dica: 'Ache o mais alto e o mais baixo. Sobra o do meio.',
  titulo: 'Achar o dia do meio',
  dias: [
    ['O primeiro dia', 'nuvem', 38],
    ['O segundo dia', 'nuvem', 6],
    ['O terceiro dia', 'nuvem', 21],
  ],
  certo: 2,
  enganos: {
    'O primeiro dia': 'Esse é o mais quente. Procure o que fica no meio.',
    'O segundo dia': 'Esse é o mais frio. Procure o que fica no meio.',
  },
  fim: 'O mais frio, o do meio e o mais quente. Você pôs os três dias em ordem!',
})

const osDiasDeSol = marcarDias({
  nome: 'Os dias de sol',
  fala: 'Toque em todos os dias de sol. Quantos são?',
  dica: 'Comece no primeiro dia e olhe um por um até o último.',
  titulo: 'Marcar os dias de sol',
  dias: ['sol', 'chuva', 'sol', 'sol', 'nuvem'],
  marcar: [0, 2, 3],
  errou: 'Confira os dias marcados. Todos têm sol? Ficou algum dia de sol sem marcar?',
  pergunta: {
    texto: 'Você marcou os dias de sol. Quantos são?',
    opcoes: ['2', '3', '5'],
    certa: 1,
    dica: 'Conte só os dias que você marcou.',
    enganos: {
      '2': 'Um dia de sol ficou sem contar. Olhe até o fim da fila.',
      '5': 'Cinco são todos os dias. Conte só os de sol.',
    },
    conta: (x) =>
      x.painel?.tipo === 'clima' ? x.painel.dias.filter((d) => d.tempo === 'sol').length : 0,
  },
  fim: 'Dos 5 dias, 3 tiveram sol. Você separou e depois contou!',
})

const antesDaChuva = tocarNoDia({
  nome: 'Logo antes da chuva',
  fala: 'Os dias estão em ordem. Toque no dia que veio logo antes da chuva.',
  dica: 'Ache a chuva. O dia de antes está ao lado dela, mais perto do começo.',
  titulo: 'Achar o dia de antes',
  dias: [
    ['Dia de sol', 'sol'],
    ['Dia de vento', 'vento'],
    ['Dia de chuva', 'chuva'],
    ['Dia de nuvem', 'nuvem'],
  ],
  certo: 1,
  enganos: {
    'Dia de sol': 'O sol veio antes, mas não foi logo antes. Chegue mais perto da chuva.',
    'Dia de chuva': 'Esse é o dia da chuva. Qual veio antes dele?',
    'Dia de nuvem': 'Esse veio depois da chuva. Olhe para o outro lado.',
  },
  fim: 'Primeiro o sol, depois o vento e aí veio a chuva. O vento chegou logo antes!',
})

const oTempoEmOrdem = marcarDias({
  nome: 'O que vem depois?',
  fala: 'Sol, chuva, sol, chuva… Toque em todos os dias de chuva.',
  dica: 'A chuva aparece um dia sim e outro não.',
  titulo: 'Marcar os dias de chuva',
  dias: ['sol', 'chuva', 'sol', 'chuva', 'sol'],
  marcar: [1, 3],
  errou: 'Confira os dias marcados. Todos têm chuva? Ficou algum sem marcar?',
  pergunta: {
    texto: 'Se a ordem continuar, como vai ser o próximo dia?',
    opcoes: ['Sol', 'Chuva', 'Neve'],
    desenhos: ['sol', 'chuva', 'neve'],
    certa: 1,
    dica: 'Fale a ordem em voz alta: sol, chuva, sol, chuva, sol…',
    enganos: {
      Sol: 'O último dia já foi de sol. O que vem depois do sol?',
      Neve: 'A neve não aparece nessa ordem. Olhe os dias de novo.',
    },
  },
  fim: 'Sol, chuva, sol, chuva, sol… e chuva! Você descobriu a ordem.',
})

const oTempoQueMaisApareceu = marcarDias({
  nome: 'Uma semana inteira',
  fala: 'Esta é uma semana inteira. Toque em todos os dias de nuvem.',
  dica: 'A semana tem 7 dias. Olhe um por um, do primeiro ao último.',
  titulo: 'Marcar os dias de nuvem',
  dias: ['nuvem', 'sol', 'nuvem', 'chuva', 'sol', 'nuvem', 'sol'],
  marcar: [0, 2, 5],
  errou: 'Confira os dias marcados. Todos têm só nuvem? Ficou algum sem marcar?',
  pergunta: {
    texto: 'O sol e a nuvem empataram! Em quantos dias cada um apareceu?',
    opcoes: ['3', '6', '7'],
    certa: 0,
    dica: 'Conte os dias de nuvem que você marcou. O sol tem a mesma quantidade.',
    enganos: {
      '6': 'Seis é o sol e a nuvem juntos. A pergunta é sobre cada um.',
      '7': 'Sete é a semana inteira. Conte só os dias de nuvem.',
    },
    conta: (x) =>
      x.painel?.tipo === 'clima' ? x.painel.dias.filter((d) => d.tempo === 'nuvem').length : 0,
  },
  fim: 'Foram 3 dias de nuvem, 3 de sol e 1 de chuva. Juntos, são os 7 dias da semana!',
})

/* ══ 3. A fruta preferida ══ */

type Escolha = [nome: string, art: string, quantas: number]

/** Olhar os grupos e tocar na resposta. */
const tocarNoGrupo = (m: {
  nome: string
  fala: string
  dica: string
  titulo: string
  grupos: Escolha[]
  certo: number
  enganos: Record<string, string>
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Laboratório',
  painel: {
    tipo: 'votos',
    modo: 'figuras',
    opcoes: m.grupos.map(([nome, art]) => ({ nome, art })),
    ja: m.grupos.map(([, , n]) => n),
    fila: [],
  },
  passos: [[m.titulo, 'Laboratório', m.fala, m.dica, 'respondeu']],
  faz: [],
  perguntas: [
    {
      texto: m.titulo,
      opcoes: m.grupos.map(([nome]) => nome),
      certa: m.certo,
      dica: m.dica,
      enganos: m.enganos,
      dentro: true,
    },
  ],
  fim: m.fim,
})

/** Pôr a escolha de cada amigo na fila certa e, depois, contar. */
const juntarEscolhas = (m: {
  nome: string
  fala: string
  grupos: Escolha[]
  fila: [quem: string, opcao: number][]
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Olhe a figura que o amigo quer. Depois, toque na fila igual.',
  apps: 'Laboratório',
  painel: {
    tipo: 'votos',
    modo: 'figuras',
    opcoes: m.grupos.map(([nome, art]) => ({ nome, art })),
    ja: m.grupos.map(([, , n]) => n),
    fila: m.fila.map(([quem, opcao]) => ({ quem, opcao })),
  },
  passos: [
    [
      'Juntar as escolhas',
      'Laboratório',
      m.fala,
      'Olhe a figura que o amigo quer. Depois, toque na fila igual.',
      'contou',
    ],
    ['Responder', '', m.pergunta.texto, m.pergunta.dica, 'respondeu'],
  ],
  faz: m.fila.map(([, opcao]) => `voto ${opcao}`),
  confere: [['contou', 'sim', 'Ainda tem amigo esperando. Ponha a escolha dele na fila certa.']],
  perguntas: [m.pergunta],
  fim: m.fim,
})

const aFrutaPreferida = tocarNoGrupo({
  nome: 'A fruta preferida',
  fala: 'Cada amigo escolheu uma fruta. Que fruta tem mais?',
  dica: 'Olhe as duas filas. Qual é a mais comprida?',
  titulo: 'Achar a fruta que tem mais',
  grupos: [
    ['Maçã', 'maca', 4],
    ['Banana', 'banana', 2],
  ],
  certo: 0,
  enganos: { Banana: 'A fila da banana é mais curta. Ela tem menos.' },
  fim: 'São 4 maçãs e 2 bananas. A maçã tem mais!',
})

const oBrinquedoComMenos = tocarNoGrupo({
  nome: 'Quem tem menos?',
  fala: 'Os amigos escolheram um brinquedo. Que brinquedo tem menos?',
  dica: 'Procure a fila mais curtinha das três.',
  titulo: 'Achar o brinquedo que tem menos',
  grupos: [
    ['Bola', 'bola', 5],
    ['Pipa', 'pipa', 3],
    ['Carrinho', 'carrinho', 2],
  ],
  certo: 2,
  enganos: {
    Bola: 'A fila da bola é a mais comprida. Procure a mais curta.',
    Pipa: 'Quase! Tem uma fila ainda mais curta.',
  },
  fim: 'São 5 bolas, 3 pipas e 2 carrinhos. O carrinho tem menos!',
})

const aFilaDiferente = tocarNoGrupo({
  nome: 'A fila diferente',
  fala: 'Duas filas têm a mesma quantidade. Toque na fila que é diferente.',
  dica: 'Conte cada fila. Duas dão o mesmo número.',
  titulo: 'Achar a fila diferente',
  grupos: [
    ['Gato', 'gato', 4],
    ['Peixe', 'peixe', 5],
    ['Sapo', 'sapo', 4],
  ],
  certo: 1,
  enganos: {
    Gato: 'O gato tem 4, e outra fila também tem 4. Procure a que não é igual.',
    Sapo: 'O sapo tem 4, e outra fila também tem 4. Procure a que não é igual.',
  },
  fim: 'O gato e o sapo têm 4 cada um. O peixe tem 5: é a fila diferente!',
})

const aVezDosAmigos = juntarEscolhas({
  nome: 'A vez dos amigos',
  fala: 'Falta juntar a escolha de 3 amigos. Ponha cada uma na fila certa.',
  grupos: [
    ['Maçã', 'maca', 2],
    ['Banana', 'banana', 1],
  ],
  fila: [
    ['Dedé', 0],
    ['Debinha', 1],
    ['Helena', 0],
  ],
  pergunta: {
    texto: 'Todos escolheram! Quantos amigos querem maçã?',
    opcoes: ['2', '4', '6'],
    certa: 1,
    dica: 'Conte só as maçãs, uma por uma.',
    enganos: {
      '2': 'Dois é quantas bananas tem. Conte as maçãs.',
      '6': 'Seis são todas as frutas. Conte só as maçãs.',
    },
    conta: (x) => x.votos(0),
  },
  fim: 'Eram 2 maçãs. Chegaram mais 2, e agora são 4!',
})

const todosOsAmigos = juntarEscolhas({
  nome: 'Todos os amigos',
  fala: 'Ponha a escolha de cada amigo na fila certa.',
  grupos: [
    ['Sorvete', 'sorvete', 2],
    ['Bolo', 'bolo', 3],
  ],
  fila: [
    ['Debinha', 0],
    ['Júlio', 1],
    ['Dedé', 0],
  ],
  pergunta: {
    texto: 'Cada amigo escolheu um doce. Quantos amigos são ao todo?',
    opcoes: ['4', '8', '9'],
    certa: 1,
    dica: 'Conte as duas filas juntas, sem parar no fim da primeira.',
    enganos: {
      '4': 'Quatro é uma fila só. Junte a outra fila.',
      '9': 'Um foi contado duas vezes. Conte de novo, bem devagar.',
    },
    conta: (x) => x.todos,
  },
  fim: 'São 4 sorvetes e 4 bolos. 4 mais 4 dá 8 amigos!',
})

const quantosAMais = juntarEscolhas({
  nome: 'Quantos a mais?',
  fala: 'Ponha a escolha de cada amigo na fila certa.',
  grupos: [
    ['Cachorro', 'cachorro', 5],
    ['Tartaruga', 'tartaruga', 2],
  ],
  fila: [
    ['Dedé', 0],
    ['Debinha', 1],
  ],
  pergunta: {
    texto: 'O cachorro ganhou. Quantos ele tem a mais que a tartaruga?',
    opcoes: ['3', '6', '9'],
    certa: 0,
    dica: 'Faça pares: um cachorro com uma tartaruga. Quantos cachorros ficam sem par?',
    enganos: {
      '6': 'Seis são todos os cachorros. Conte só os que ficam sem par.',
      '9': 'Nove são todos os bichos juntos. Compare as duas filas.',
    },
    conta: (x) => x.votos(0) - x.votos(1),
  },
  fim: 'São 6 cachorros e 3 tartarugas. Fazendo pares, 3 cachorros ficam sem par!',
})

const oSegundoLugar = tocarNoGrupo({
  nome: 'O segundo lugar',
  fala: 'A turma escolheu uma fruta. Que fruta ficou em segundo lugar?',
  dica: 'Ache a fila com mais frutas. O segundo lugar vem logo depois dela.',
  titulo: 'Achar o segundo lugar',
  grupos: [
    ['Uva', 'uva', 3],
    ['Maçã', 'maca', 6],
    ['Melancia', 'melancia', 2],
    ['Banana', 'banana', 5],
  ],
  certo: 3,
  enganos: {
    Uva: 'A uva ficou em terceiro lugar. Tem uma fila entre ela e a primeira.',
    Maçã: 'A maçã ficou em primeiro lugar. Quem vem depois dela?',
    Melancia: 'A melancia ficou em último lugar. Procure uma fila maior.',
  },
  fim: 'Primeiro a maçã, com 6. Depois a banana, com 5. A banana é o segundo lugar!',
})

const quemNaoQuisPipoca = juntarEscolhas({
  nome: 'Quem não quis pipoca?',
  fala: 'É hora do lanche! Ponha a escolha de cada amigo na fila certa.',
  grupos: [
    ['Pipoca', 'pipoca', 5],
    ['Sanduíche', 'sanduiche', 2],
    ['Queijo', 'queijo', 1],
  ],
  fila: [
    ['Debinha', 1],
    ['Dedé', 2],
  ],
  pergunta: {
    texto: 'Quantos amigos não escolheram pipoca?',
    opcoes: ['3', '5', '10'],
    certa: 1,
    dica: 'Esconda a fila da pipoca com a mão. Conte o que ficou.',
    enganos: {
      '3': 'Três são só os sanduíches. Conte também os queijos.',
      '10': 'Dez são todos os amigos. Tire os que escolheram pipoca.',
    },
    conta: (x) => x.votos(1) + x.votos(2),
  },
  fim: 'São 3 sanduíches e 2 queijos. Juntos, 5 amigos não quiseram pipoca!',
})

const quemAindaFalta = juntarEscolhas({
  nome: 'Quem ainda falta?',
  fala: 'A turma tem 10 amigos. Ponha a escolha de quem já chegou.',
  grupos: [
    ['Barco', 'barco', 3],
    ['Foguete', 'foguete', 2],
  ],
  fila: [
    ['Dedé', 1],
    ['Debinha', 0],
  ],
  pergunta: {
    texto: 'A turma tem 10 amigos. Quantos ainda não escolheram?',
    opcoes: ['3', '4', '7'],
    certa: 0,
    dica: 'Conte quem já escolheu. Depois, continue contando até o 10.',
    enganos: {
      '4': 'Quatro são os barcos. Conte quem ainda não escolheu nada.',
      '7': 'Sete já escolheram. Quantos faltam para chegar no 10?',
    },
    conta: (x) => 10 - x.todos,
  },
  fim: 'São 7 escolhas. Oito, nove, dez: faltam 3 amigos!',
})

export const MATEMATICA: [Parada, Parada, Parada] = [
  {
    nome: 'O canteiro',
    sobre: 'Plantar flores em um canteiro de quadrados e contar o que foi plantado ou ficou vazio.',
    aprende: 'Contar sem pular nem repetir, juntar duas partes e achar quantas faltam.',
    casa: 'Ponham botões ou tampinhas em fileiras iguais e contem juntos. Quantos cabem em cada uma?',
    bncc: ['EF01MA02', 'EF01MA08', 'EF01MA10'],
    niveis: [
      [oCanteiro, osQuadradosVazios, cincoEmCima],
      [duasFileiras, osCantos, oMeioVazio],
      [umSimUmNao, deDoisEmDois, asFloresQueSobram],
    ],
  },
  {
    nome: 'Quente ou frio?',
    sobre: 'Ler o tempo pelo desenho e pelo termômetro, e olhar os dias em ordem.',
    aprende: 'Comparar pela altura do termômetro, pôr em ordem e dizer o que veio antes e depois.',
    casa: 'Olhem o céu pela janela três dias seguidos. Qual foi o mais quente? E o mais frio?',
    bncc: ['EI03ET01', 'EF01MA09', 'EF01MA17'],
    niveis: [
      [quenteOuFrio, oDiaMaisFrio, oGuardaChuva],
      [tresDiasDeSol, oDiaDoMeio, osDiasDeSol],
      [antesDaChuva, oTempoEmOrdem, oTempoQueMaisApareceu],
    ],
  },
  {
    nome: 'A fruta preferida',
    sobre: 'Ver o que cada amigo escolheu, juntar as escolhas em filas e comparar as quantidades.',
    aprende: 'Dizer onde tem mais, menos ou igual, e contar quantos são ao todo e quantos faltam.',
    casa: 'Perguntem a fruta preferida de cada um da casa e façam uma fila com objetos. Qual venceu?',
    bncc: ['EF01MA03', 'EF01MA22', 'EF01MA21'],
    niveis: [
      [aFrutaPreferida, oBrinquedoComMenos, aFilaDiferente],
      [aVezDosAmigos, todosOsAmigos, quantosAMais],
      [oSegundoLugar, quemNaoQuisPipoca, quemAindaFalta],
    ],
  },
]
