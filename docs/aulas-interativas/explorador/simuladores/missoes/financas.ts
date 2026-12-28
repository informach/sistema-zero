/**
 * Educação financeira do Explorador (7 a 8 anos): comparar lojas, juntar toda semana e pagar com
 * notas. As contas são as do 2º e do 3º ano, sempre com moedas e notas à vista.
 */
import type {
  Contas,
  Missao,
  Parada,
  Pergunta,
  Regra,
} from '../../../../aulas-interativas-tecnico/computador/missao'

/* ══ 1. Duas lojas da vila ══ */

type Item = [nome: string, art: string, preco: number]
type Loja = [nome: string, itens: Item[]]
const total = ([, itens]: Loja) => itens.reduce((t, [, , preco]) => t + preco, 0)

const lojas = (m: {
  nome: string
  fala: string
  dica: string
  titulo: string
  lojas: Loja[]
  /** O que o Zappy diz quando a resposta fica embaixo do computador. */
  perguntas: Pergunta[]
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Mercado',
  painel: {
    tipo: 'lojas',
    lojas: m.lojas.map(([nome, itens]) => ({
      nome,
      itens: itens.map(([item, art, preco]) => ({ nome: item, art, preco })),
    })),
  },
  passos: [[m.titulo, 'Mercado', m.fala, m.dica, 'respondeu']],
  faz: [],
  perguntas: m.perguntas,
  fim: m.fim,
})
/** Responder tocando na própria loja. */
const qualLoja = (m: {
  nome: string
  fala: string
  dica: string
  lojas: Loja[]
  certa: number
  enganos: Record<string, string>
  fim: string
}) =>
  lojas({
    ...m,
    titulo: 'Escolher a loja',
    perguntas: [
      {
        texto: 'Qual loja você escolhe?',
        opcoes: m.lojas.map(([nome]) => nome),
        certa: m.certa,
        dica: m.dica,
        enganos: m.enganos,
        dentro: true,
      },
    ],
  })

const ondeGastaMenos = qualLoja({
  nome: 'Onde você gasta menos?',
  fala: 'As duas lojas vendem pão e suco. Em qual você gasta menos?',
  dica: 'Compare o total das duas lojas. Ele fica embaixo.',
  lojas: [
    [
      'Loja amarela',
      [
        ['Pão', 'pao', 3],
        ['Suco', 'suco', 3],
      ],
    ],
    [
      'Loja azul',
      [
        ['Pão', 'pao', 2],
        ['Suco', 'suco', 2],
      ],
    ],
  ],
  certa: 1,
  enganos: { 'Loja amarela': 'Na Loja amarela, você gasta 6 moedas. Compare com a outra.' },
  fim: 'Na Loja azul são 4 moedas, e na amarela são 6. O lanche é igual, e você gasta menos.',
})

const CADERNO_E_LAPIS: Loja[] = [
  [
    'Loja amarela',
    [
      ['Caderno', 'caderno', 8],
      ['Lápis', 'lapis', 2],
    ],
  ],
  [
    'Loja azul',
    [
      ['Caderno', 'caderno', 5],
      ['Lápis', 'lapis', 2],
    ],
  ],
]
const quantoVoceGuarda = lojas({
  nome: 'Quanto você guarda?',
  fala: 'O material é igual nas duas lojas. Quantas moedas você guarda comprando na Loja azul?',
  dica: 'Compare os dois totais. Quanto falta do menor para o maior?',
  titulo: 'Comparar os totais',
  lojas: CADERNO_E_LAPIS,
  perguntas: [
    {
      texto: 'Quantas moedas você guarda?',
      opcoes: ['3', '7', '10'],
      certa: 0,
      dica: 'Conte de 7 até 10. Quantas moedas são?',
      enganos: {
        '7': 'Sete é o que você paga na Loja azul. Quanto é a menos que na amarela?',
        '10': 'Dez é o que você paga na Loja amarela. Compare com a azul.',
      },
      conta: () => total(CADERNO_E_LAPIS[0] as Loja) - total(CADERNO_E_LAPIS[1] as Loja),
    },
  ],
  fim: 'De 7 para 10 são 3 moedas. Elas ficam com você se comprar na Loja azul.',
})

const cabeNoBolso = qualLoja({
  nome: 'Cabe no seu dinheiro?',
  fala: 'Você tem 8 moedas e quer a bola e a pipa. Em qual loja dá para levar as duas?',
  dica: 'Olhe o total de cada loja. Ele passa das suas 8 moedas?',
  lojas: [
    [
      'Loja amarela',
      [
        ['Bola', 'bola', 5],
        ['Pipa', 'pipa', 4],
      ],
    ],
    [
      'Loja azul',
      [
        ['Bola', 'bola', 6],
        ['Pipa', 'pipa', 2],
      ],
    ],
  ],
  certa: 1,
  enganos: { 'Loja amarela': 'Na Loja amarela, as duas custam 9 moedas. Você tem 8.' },
  fim: 'Na Loja azul, a bola e a pipa custam 8 moedas. É tudo o que você tem, e dá certinho.',
})

const tresLojas = qualLoja({
  nome: 'Três lojas, uma compra',
  fala: 'Você precisa de pão, leite e queijo. Em qual das três lojas você gasta menos?',
  dica: 'Compare o total das três. Uma coisa barata não deixa a compra toda barata.',
  lojas: [
    [
      'Loja amarela',
      [
        ['Pão', 'pao', 4],
        ['Leite', 'leite', 5],
        ['Queijo', 'queijo', 6],
      ],
    ],
    [
      'Loja azul',
      [
        ['Pão', 'pao', 2],
        ['Leite', 'leite', 6],
        ['Queijo', 'queijo', 8],
      ],
    ],
    [
      'Loja verde',
      [
        ['Pão', 'pao', 5],
        ['Leite', 'leite', 4],
        ['Queijo', 'queijo', 4],
      ],
    ],
  ],
  certa: 2,
  enganos: {
    'Loja amarela': 'A Loja amarela cobra 15 moedas. Alguma cobra menos?',
    'Loja azul': 'A Loja azul tem o pão mais barato, mas a compra toda dá 16.',
  },
  fim: 'A Loja verde tem o pão mais caro e a compra mais barata: 13 moedas. Olhe sempre o total.',
})

const BOLA_E_PIPA: Loja[] = [
  [
    'Loja amarela',
    [
      ['Bola', 'bola', 9],
      ['Pipa', 'pipa', 4],
    ],
  ],
  [
    'Loja azul',
    [
      ['Bola', 'bola', 6],
      ['Pipa', 'pipa', 8],
    ],
  ],
]
const maisBarato = (todas: Loja[], item: number) =>
  Math.min(...todas.map(([, itens]) => itens[item]?.[2] ?? 0))
const cadaUmaNaSua = lojas({
  nome: 'Uma coisa em cada loja',
  fala: 'As lojas ficam lado a lado. Compre cada brinquedo onde ele é mais barato. Quanto você gasta?',
  dica: 'Primeiro a bola: qual loja cobra menos? Depois, a pipa.',
  titulo: 'Achar o menor preço',
  lojas: BOLA_E_PIPA,
  perguntas: [
    {
      texto: 'Quantas moedas você gasta?',
      opcoes: ['10', '13', '14'],
      certa: 0,
      dica: 'Junte o menor preço da bola com o menor preço da pipa.',
      enganos: {
        '13': 'Treze é comprar tudo na Loja amarela. A bola é mais barata na outra.',
        '14': 'Catorze é comprar tudo na Loja azul. A pipa é mais barata na outra.',
      },
      conta: () => maisBarato(BOLA_E_PIPA, 0) + maisBarato(BOLA_E_PIPA, 1),
    },
  ],
  fim: 'Bola por 6 e pipa por 4 dão 10 moedas. Comprar em duas lojas saiu mais barato.',
})

const MATERIAL: Loja[] = [
  [
    'Loja amarela',
    [
      ['Mochila', 'mochila', 12],
      ['Caderno', 'caderno', 5],
    ],
  ],
  [
    'Loja azul',
    [
      ['Mochila', 'mochila', 9],
      ['Caderno', 'caderno', 7],
    ],
  ],
]
const menorTotal = (todas: Loja[]) => Math.min(...todas.map(total))
const quantoFalta = lojas({
  nome: 'Quanto ainda falta?',
  fala: 'Você tem 10 moedas e precisa da mochila e do caderno. Quanto falta na loja mais barata?',
  dica: 'Ache a loja com o menor total. Depois, compare com as suas 10 moedas.',
  titulo: 'Descobrir quanto falta',
  lojas: MATERIAL,
  perguntas: [
    {
      texto: 'Quantas moedas faltam?',
      opcoes: ['6', '7', '16'],
      certa: 0,
      dica: 'O menor total é 16. Quanto falta de 10 até 16?',
      enganos: {
        '7': 'Sete é o que falta na Loja amarela. A outra é mais barata.',
        '16': 'Dezesseis é o preço de tudo. Você já tem 10.',
      },
      conta: () => menorTotal(MATERIAL) - 10,
    },
  ],
  fim: 'Na Loja azul, tudo custa 16. Você tem 10, então faltam 6 moedas.',
})

const SUCOS: Loja[] = [
  [
    'Loja amarela',
    [
      ['Um suco', 'suco', 4],
      ['Outro suco', 'suco', 4],
      ['Mais um suco', 'suco', 4],
    ],
  ],
  ['Loja azul', [['Pacote com 3 sucos', 'suco', 10]]],
]
const oPacoteDeSucos = lojas({
  nome: 'O pacote vale a pena?',
  fala: 'Na Loja amarela, você compra um suco por vez. Na azul, só o pacote com 3. Compare os preços.',
  dica: 'Primeiro, compare 3 sucos separados com o pacote.',
  titulo: 'Comparar o pacote',
  lojas: SUCOS,
  perguntas: [
    {
      id: 'tres',
      texto: 'Você quer 3 sucos. Quanto o pacote custa a menos?',
      opcoes: ['2 moedas', '4 moedas', '10 moedas'],
      certa: 0,
      dica: 'Três sucos separados custam 12. O pacote custa 10.',
      enganos: {
        '4 moedas': 'Quatro é o preço de um suco. Compare 3 separados com o pacote.',
        '10 moedas': 'Dez é o preço do pacote. Quanto é a menos que os 3 separados?',
      },
      conta: () => total(SUCOS[0] as Loja) - total(SUCOS[1] as Loja),
    },
    {
      texto: 'E se você quer só 1 suco?',
      opcoes: ['Compro um separado', 'Levo o pacote'],
      certa: 0,
      dica: 'Quanto você gasta em cada caso? Você precisa dos outros dois?',
      enganos: {
        'Levo o pacote': 'O pacote custa 10, e você só precisa de 1. Quanto custa um separado?',
      },
    },
  ],
  fim: 'Para 3 sucos, o pacote sai 2 moedas mais barato. Para 1 só, ele faz você gastar mais.',
})

const soOCaderno = qualLoja({
  nome: 'O caderno com chaveiro',
  fala: 'Você precisa só do caderno. Na Loja azul, ele só sai junto com o chaveiro. Onde gasta menos?',
  dica: 'Na Loja azul, você paga as duas coisas. Olhe o total.',
  lojas: [
    ['Loja amarela', [['Caderno', 'caderno', 9]]],
    [
      'Loja azul',
      [
        ['Caderno', 'caderno', 7],
        ['Chaveiro', 'chaveiro', 4],
      ],
    ],
  ],
  certa: 0,
  enganos: {
    'Loja azul': 'O caderno parece mais barato, mas você paga o chaveiro junto: 11 moedas.',
  },
  fim: 'Na Loja amarela, você paga 9 e leva só o que precisa. Na azul, pagaria 11.',
})

const LANCHE: Loja[] = [
  [
    'Loja amarela',
    [
      ['Sanduíche', 'sanduiche', 5],
      ['Suco', 'suco', 4],
    ],
  ],
  [
    'Loja azul',
    [
      ['Sanduíche', 'sanduiche', 6],
      ['Suco', 'suco', 2],
    ],
  ],
]
const lancheParaDois = lojas({
  nome: 'Lanche para dois',
  fala: 'Debinha e Dedé querem um sanduíche e um suco cada um. Eles vão à loja mais barata, com 20 moedas.',
  dica: 'Ache o lanche mais barato. Depois, pense em dois lanches iguais.',
  titulo: 'Calcular os dois lanches',
  lojas: LANCHE,
  perguntas: [
    {
      id: 'dois',
      texto: 'Quanto custam os dois lanches?',
      opcoes: ['8', '16', '18'],
      certa: 1,
      dica: 'Um lanche custa 8 na loja mais barata. Quanto dá o dobro?',
      enganos: {
        '8': 'Oito é um lanche só. São dois.',
        '18': 'Dezoito são dois lanches na Loja amarela. A outra é mais barata.',
      },
      conta: () => menorTotal(LANCHE) * 2,
    },
    {
      texto: 'Quantas moedas sobram das 20?',
      opcoes: ['2', '4', '12'],
      certa: 1,
      dica: 'Tire das 20 moedas o preço dos dois lanches.',
      enganos: {
        '12': 'Você tirou um lanche só. São dois.',
        '2': 'Isso é o que sobra na Loja amarela. Na azul, sobra mais.',
      },
      conta: () => 20 - menorTotal(LANCHE) * 2,
    },
  ],
  fim: 'Dois lanches de 8 custam 16. Das 20 moedas, sobram 4.',
})

/* ══ 2. O cofrinho da semana ══ */

const cofrinho = (m: {
  nome: string
  fala: string
  inicio?: number
  porSemana: number
  semanas: number
  /** O que o Zappy pede para fazer no cofrinho. */
  passo: string
  dica: string
  perguntas: Pergunta[]
  fim: string
}): Missao => {
  const juntou = (m.inicio ?? 0) + m.porSemana * m.semanas
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica,
    apps: 'Banco',
    painel: { tipo: 'semanas', inicio: m.inicio ?? 0, porSemana: m.porSemana, max: 8 },
    passos: [
      ['Juntar as moedas', 'Banco', m.passo, m.dica, `juntou=${juntou}`],
      [
        'Responder',
        '',
        'Agora olhe as pilhas e responda embaixo.',
        m.perguntas[0]?.dica ?? m.dica,
        'respondeu',
      ],
    ],
    faz: [`periodos ${m.semanas}`],
    confere: [
      [
        'juntou',
        String(juntou),
        'O cofrinho ainda não está no ponto do pedido. Conte as moedas da última pilha.',
      ],
    ],
    perguntas: m.perguntas,
    fim: m.fim,
  }
}
/** As semanas que faltam para o cofrinho chegar ao preço. */
const semanasAte = (preco: number) => (x: Contas) =>
  x.painel?.tipo === 'semanas'
    ? Math.ceil((preco - x.painel.inicio) / x.painel.porSemana)
    : Number.NaN

const oitoMoedas = cofrinho({
  nome: 'Juntar 8 moedas',
  fala: 'Guarde 2 moedas por semana. Em quantas semanas você junta 8?',
  porSemana: 2,
  semanas: 4,
  passo: 'Guarde 2 moedas por semana. Toque em Mais uma semana até juntar 8.',
  dica: 'Conte as moedas da última pilha. Já são 8?',
  perguntas: [
    {
      texto: 'Quantas semanas?',
      opcoes: ['3', '4', '8'],
      certa: 1,
      dica: 'Conte as pilhas. Cada uma é uma semana.',
      enganos: {
        '3': 'Em três semanas você tem 6 moedas. Ainda faltam 2.',
        '8': 'Oito são as moedas. Cada semana traz 2.',
      },
      conta: semanasAte(8),
    },
  ],
  fim: '2, 4, 6, 8: em 4 semanas, você juntou as 8 moedas.',
})

const aPipaDeQuinze = cofrinho({
  nome: 'A pipa de 15 moedas',
  fala: 'A pipa custa 15 moedas. Você guarda 5 por semana. Em quantas semanas dá para comprar?',
  porSemana: 5,
  semanas: 3,
  passo: 'Você guarda 5 moedas por semana. Toque em Mais uma semana até chegar a 15.',
  dica: 'Conte de 5 em 5.',
  perguntas: [
    {
      texto: 'Quantas semanas?',
      opcoes: ['3', '5', '10'],
      certa: 0,
      dica: 'Conte as pilhas. Cada uma é uma semana.',
      enganos: {
        '5': 'Cinco são as moedas de cada semana. Conte as pilhas.',
        '10': 'Dez é 15 menos 5. Conte quantas semanas o cofrinho levou.',
      },
      conta: semanasAte(15),
    },
  ],
  fim: '5, 10, 15: três semanas guardando, e a pipa é sua.',
})

const jaTinhaMoedas = cofrinho({
  nome: 'O cofrinho já tinha moedas',
  fala: 'O cofrinho já tem 4 moedas. Você guarda 3 por semana. Em quantas semanas chega a 10?',
  inicio: 4,
  porSemana: 3,
  semanas: 2,
  passo: 'O cofrinho já tem 4 moedas. Toque em Mais uma semana até chegar a 10.',
  dica: 'Comece no 4 e conte mais 3 a cada semana.',
  perguntas: [
    {
      texto: 'Quantas semanas guardando?',
      opcoes: ['2', '3', '6'],
      certa: 0,
      dica: 'A pilha Já tinha não é uma semana. Conte as outras.',
      enganos: {
        '3': 'A primeira pilha já estava lá. Conte só as semanas em que você guardou.',
        '6': 'Seis são as moedas que faltavam. Cada semana traz 3.',
      },
      conta: semanasAte(10),
    },
  ],
  fim: 'Você saiu do 4: 7 na primeira semana e 10 na segunda. Quem já tem um pouco chega antes.',
})

const quandoJaDa = cofrinho({
  nome: 'Quando já dá para comprar?',
  fala: 'O livro custa 20 moedas. Você guarda 6 por semana. Descubra quando já dá para comprar.',
  porSemana: 6,
  semanas: 4,
  passo: 'O livro custa 20. Toque em Mais uma semana até o cofrinho ter 20 ou mais.',
  dica: 'O cofrinho não precisa parar em 20 certinho. Ele pode passar.',
  perguntas: [
    {
      id: 'semanas',
      texto: 'Em quantas semanas já dá para comprar?',
      opcoes: ['3', '4', '6'],
      certa: 1,
      dica: 'Qual é a primeira pilha com 20 moedas ou mais?',
      enganos: {
        '3': 'Em três semanas você tem 18. Ainda faltam 2 moedas.',
        '6': 'Seis são as moedas de cada semana. Conte as pilhas.',
      },
      conta: semanasAte(20),
    },
    {
      texto: 'Quantas moedas sobram depois da compra?',
      opcoes: ['2', '4', '20'],
      certa: 1,
      dica: 'Você juntou 24 e vai gastar 20.',
      enganos: {
        '2': 'Dois faltavam na semana 3. Na semana 4, você passou de 20. Quanto passou?',
        '20': 'Vinte é o preço do livro. Quanto fica no cofrinho?',
      },
      conta: () => 4 * 6 - 20,
    },
  ],
  fim: 'Com 18 ainda não dava. Com 24, você compra o livro e fica com 4 moedas.',
})

const depoisDoLanche = cofrinho({
  nome: 'O cofrinho depois do lanche',
  fala: 'Você guardou 4 moedas por semana, durante 5 semanas. Depois, gastou 7 no lanche.',
  porSemana: 4,
  semanas: 5,
  passo: 'Guarde 4 moedas por semana, durante 5 semanas.',
  dica: 'Pare quando aparecer a Semana 5.',
  perguntas: [
    {
      texto: 'Quantas moedas sobraram depois do lanche de 7?',
      opcoes: ['13', '20', '27'],
      certa: 0,
      dica: 'Você juntou 20. Tire as 7 do lanche.',
      enganos: {
        '20': 'Vinte é antes do lanche. Você gastou 7.',
        '27': 'Você somou o lanche. Quem gasta fica com menos.',
      },
      conta: () => 5 * 4 - 7,
    },
  ],
  fim: 'Cinco semanas de 4 dão 20 moedas. Com o lanche de 7, sobraram 13.',
})

const oDobroPorSemana = cofrinho({
  nome: 'E se você guardar o dobro?',
  fala: 'Você quer juntar 18 moedas, com 3 por semana. Veja quanto tempo leva. Depois, pense no dobro.',
  porSemana: 3,
  semanas: 6,
  passo: 'Guarde 3 moedas por semana até juntar 18.',
  dica: 'Conte de 3 em 3 até o 18.',
  perguntas: [
    {
      texto: 'Se você guardar o dobro, 6 por semana, em quantas semanas junta 18?',
      opcoes: ['3', '6', '12'],
      certa: 0,
      dica: 'Conte de 6 em 6 até o 18.',
      enganos: {
        '6': 'Seis semanas é guardando 3. Com o dobro, você chega antes.',
        '12': 'Doze é mais tempo. Quem guarda o dobro chega antes.',
      },
      conta: (x) => (x.painel?.tipo === 'semanas' ? 18 / (x.painel.porSemana * 2) : 0),
    },
  ],
  fim: 'Com 3 por semana, foram 6 semanas. Com o dobro, são 3: a metade do tempo.',
})

const umaSemanaSemGuardar = cofrinho({
  nome: 'Uma semana sem guardar',
  fala: 'O cofrinho tem 8 moedas, e você guarda 4 por semana. A bola custa 24.',
  inicio: 8,
  porSemana: 4,
  semanas: 4,
  passo: 'O cofrinho já tem 8. Toque em Mais uma semana até chegar a 24.',
  dica: 'Comece no 8 e conte mais 4 a cada semana.',
  perguntas: [
    {
      id: 'guardando',
      texto: 'Quantas semanas você precisa guardar?',
      opcoes: ['4', '5', '6'],
      certa: 0,
      dica: 'A pilha Já tinha não conta como semana.',
      enganos: {
        '5': 'A primeira pilha já estava lá. Conte só as semanas em que você guardou.',
        '6': 'Seis semanas seria começando do zero. Você já tinha 8.',
      },
      conta: semanasAte(24),
    },
    {
      texto: 'Numa das semanas, você não guardou nada. Em que semana compra a bola?',
      opcoes: ['Na semana 4', 'Na semana 5', 'Na semana 8'],
      certa: 1,
      dica: 'Você ainda precisa guardar 4 vezes. E uma semana passou em branco.',
      enganos: {
        'Na semana 4': 'Uma semana passou sem moedas. Ainda falta guardar uma vez.',
        'Na semana 8': 'Só uma semana passou em branco. Ponha uma a mais.',
      },
      conta: (x) => `Na semana ${semanasAte(24)(x) + 1}`,
    },
  ],
  fim: 'São 4 semanas guardando e 1 em branco: a bola chega na semana 5. O plano só atrasou um pouco.',
})

const quantoPorSemana = cofrinho({
  nome: 'Quanto guardar por semana?',
  fala: 'O jogo custa 30 moedas, e você quer comprar em 5 semanas. Teste com 5 moedas por semana.',
  porSemana: 5,
  semanas: 5,
  passo: 'Teste primeiro com 5 moedas por semana. Pare na Semana 5.',
  dica: 'Toque em Mais uma semana cinco vezes.',
  perguntas: [
    {
      id: 'faltou',
      texto: 'Quantas moedas faltaram para as 30?',
      opcoes: ['5', '10', '25'],
      certa: 0,
      dica: 'A última pilha tem 25. Quanto falta até 30?',
      enganos: {
        '25': 'Vinte e cinco é o que você juntou. Quanto falta?',
        '10': 'Conte de 25 até 30.',
      },
      conta: () => 30 - 5 * 5,
    },
    {
      texto: 'Quanto guardar por semana para ter as 30?',
      opcoes: ['5 moedas', '6 moedas', '10 moedas'],
      certa: 1,
      dica: 'Reparta as moedas que faltaram: uma a mais em cada semana.',
      enganos: {
        '5 moedas': 'Com 5 por semana, você chegou a 25. Precisa de um pouco mais.',
        '10 moedas': 'Com 10 por semana, você teria 50. Dá para guardar menos.',
      },
      conta: () => 30 / 5,
    },
  ],
  fim: 'Uma moeda a mais por semana resolveu: 5 semanas de 6 dão 30.',
})

const tresPartes = cofrinho({
  nome: 'Gastar, guardar e dar',
  fala: 'Junte 3 moedas por semana, durante 7 semanas. Depois, reparta tudo em três partes iguais.',
  porSemana: 3,
  semanas: 7,
  passo: 'Junte 3 moedas por semana, durante 7 semanas.',
  dica: 'Pare quando aparecer a Semana 7.',
  perguntas: [
    {
      texto: 'Uma parte é para gastar, uma para guardar e uma para um presente. Quanto em cada?',
      opcoes: ['3 moedas', '7 moedas', '18 moedas'],
      certa: 1,
      dica: 'São 21 moedas em três partes iguais.',
      enganos: {
        '3 moedas': 'Com 3 em cada parte, você usa só 9 moedas. São 21.',
        '18 moedas': 'Dezoito é 21 menos 3. É preciso repartir em três partes.',
      },
      conta: () => (7 * 3) / 3,
    },
  ],
  fim: '21 moedas em três partes dão 7 em cada. Você gasta, guarda e ainda dá um presente.',
})

/* ══ 3. O caixa da vila ══ */

const caixa = (m: {
  nome: string
  fala: string
  dica: string
  notas: number[]
  item: [nome: string, art: string, preco: number]
  /** Quanto separar, quando não é o preço. */
  separar?: number
  /** As notas do exemplo, pela posição. */
  usar: number[]
  /** Só vale com estas notas. */
  exatas?: string
  enganos?: Record<string, string>
  perguntas?: Pergunta[]
  fim: string
}): Missao => {
  const [nome, art, preco] = m.item
  const separar = m.separar ?? preco
  const regras: Regra[] = [
    [
      'separou',
      String(separar),
      `Você ainda não separou ${separar} reais. Junte as notas de novo.`,
      m.enganos,
    ],
  ]
  if (m.exatas) regras.push(['notas', m.usar.join(','), m.exatas])
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica,
    apps: 'Banco',
    painel: { tipo: 'notas', notas: m.notas, nome, art, preco },
    passos: [
      [
        'Separar o dinheiro',
        'Banco',
        m.fala,
        m.dica,
        `separou=${separar}${m.exatas ? ` + notas=${m.usar.join(',')}` : ''}`,
      ],
      ...(m.perguntas
        ? ([
            [
              'Responder',
              '',
              'O dinheiro está separado! Responda embaixo.',
              m.perguntas[0]?.dica ?? m.dica,
              'respondeu',
            ],
          ] as NonNullable<Missao['passos']>)
        : []),
    ],
    faz: m.usar.map((i) => `nota ${i}`),
    confere: regras,
    ...(m.perguntas ? { perguntas: m.perguntas } : {}),
    fim: m.fim,
  }
}
const precoDe = (x: Contas) => (x.painel?.tipo === 'notas' ? x.painel.preco : 0)

const oSucoDeSete = caixa({
  nome: 'O suco de 7 reais',
  fala: 'O suco custa 7 reais. Separe o dinheiro certo.',
  dica: 'Comece pela nota maior que ainda cabe em 7. Depois, complete.',
  notas: [2, 5, 2, 10],
  item: ['Suco', 'suco', 7],
  usar: [0, 1],
  enganos: {
    '10': 'Dez é mais que 7. Dá para pagar com as notas menores.',
    '4': 'Quatro reais ainda não pagam o suco. Que nota completa 7?',
    '9': 'Nove passou 2 reais. Tire uma nota.',
  },
  fim: '5 mais 2 dá 7. Você pagou o suco certinho, sem troco.',
})

const oLivroDeDoze = caixa({
  nome: 'O livro de 12 reais',
  fala: 'O livro custa 12 reais. Separe o dinheiro certo.',
  dica: 'Chegue a 10 primeiro. Quanto falta para 12?',
  notas: [5, 10, 2, 5],
  item: ['Livro', 'livro', 12],
  usar: [1, 2],
  enganos: {
    '10': 'Você já tem 10. Quanto falta para 12?',
    '15': 'Quinze passou de 12. Troque uma nota de 5.',
    '20': 'Vinte passou de 12. Tire as notas que sobram.',
  },
  fim: '10 mais 2 dá 12. Com duas notas de 5 e uma de 2, também dá.',
})

const soComNotasDeDois = caixa({
  nome: 'Só com notas de 2',
  fala: 'O ingresso custa 10 reais. Pague só com notas de 2.',
  dica: 'Conte de 2 em 2 até o 10.',
  notas: [10, 2, 2, 2, 2, 2],
  item: ['Ingresso', 'ingresso', 10],
  usar: [1, 2, 3, 4, 5],
  exatas: 'O valor está certo, mas o pedido é usar só notas de 2.',
  perguntas: [
    {
      texto: 'Quantas notas de 2 valem uma de 10?',
      opcoes: ['2', '5', '10'],
      certa: 1,
      dica: 'Conte as notas que você separou.',
      enganos: {
        '2': 'Duas notas de 2 valem 4 reais. Conte até chegar a 10.',
        '10': 'Dez notas de 2 valem 20 reais. É muito.',
      },
      conta: (x) => precoDe(x) / 2,
    },
  ],
  fim: '2, 4, 6, 8, 10: cinco notas de 2 valem o mesmo que uma de 10.',
})

const aNotaQueSobra = caixa({
  nome: 'A nota que não ajuda',
  fala: 'A camiseta custa 18 reais. Uma das notas não vai servir. Separe o dinheiro certo.',
  dica: 'Tente de um jeito. Se passar ou faltar, troque uma nota.',
  notas: [5, 10, 2, 2, 2, 2],
  item: ['Camiseta', 'camiseta', 18],
  usar: [1, 2, 3, 4, 5],
  enganos: {
    '17': 'Falta 1 real, e não há nota de 1. Troque alguma nota.',
    '19': 'Passou 1 real. Troque alguma nota.',
    '15': 'Faltam 3 reais, e não há nota de 3. Tente sem uma das notas.',
  },
  perguntas: [
    {
      texto: 'Que nota ficou de fora?',
      opcoes: ['2 reais', '5 reais', '10 reais'],
      certa: 1,
      dica: 'Olhe a nota que você não marcou.',
      enganos: {
        '2 reais': 'As quatro notas de 2 entraram na conta. Qual ficou sem marca?',
        '10 reais': 'Sem a de 10, as outras não chegam a 18. Qual ficou sem marca?',
      },
      conta: (x) =>
        x.painel?.tipo === 'notas' ? x.painel.notas.reduce((t, n) => t + n, 0) - precoDe(x) : 0,
    },
  ],
  fim: '10 mais quatro notas de 2 dá 18. Com a de 5, a conta sempre passava ou faltava.',
})

const oTrocoDosVinte = caixa({
  nome: 'O troco de 20',
  fala: 'O caderno custa 14 reais. Separe o valor certo.',
  dica: 'Chegue a 10 e complete com as notas pequenas.',
  notas: [5, 10, 2, 20, 2],
  item: ['Caderno', 'caderno', 14],
  usar: [1, 2, 4],
  enganos: {
    '20': 'Vinte passa de 14. Dá para juntar o valor certo com as outras.',
    '12': 'Doze ainda não paga. Faltam 2 reais.',
    '15': 'Quinze passou 1 real. Troque a nota de 5.',
  },
  perguntas: [
    {
      texto: 'Se você pagar com a nota de 20, quanto recebe de troco?',
      opcoes: ['4 reais', '6 reais', '14 reais'],
      certa: 1,
      dica: 'Comece no 14 e conte até 20.',
      enganos: {
        '4 reais': 'De 14 para 18 são 4. Continue contando até 20.',
        '14 reais': 'Catorze é o preço. O troco é o que volta para você.',
      },
      conta: (x) => 20 - precoDe(x),
    },
  ],
  fim: 'De 14 até 20 são 6 reais. O troco é o que falta do preço até a nota.',
})

const comPoucasNotas = caixa({
  nome: 'Com poucas notas',
  fala: 'A mochila custa 25 reais. Pague com o menor número de notas.',
  dica: 'Comece pela nota de maior valor que cabe em 25.',
  notas: [5, 10, 2, 20, 2, 10],
  item: ['Mochila', 'mochila', 25],
  usar: [0, 3],
  exatas: 'O valor está certo, mas dá para pagar com menos notas. Que nota vale duas de 10?',
  enganos: {
    '20': 'Vinte ainda não paga. Faltam 5 reais.',
    '30': 'Trinta passou de 25. Troque uma nota.',
  },
  perguntas: [
    {
      texto: 'Quantas notas você usou?',
      opcoes: ['2', '3', '5'],
      certa: 0,
      dica: 'Conte as notas marcadas.',
      enganos: {
        '3': 'Com três notas também paga. Mas dá para usar uma a menos.',
        '5': 'Cinco é o valor de uma nota. Conte quantas você marcou.',
      },
      conta: (x) => Math.floor(precoDe(x) / 20) + (precoDe(x) % 20) / 5,
    },
  ],
  fim: '20 mais 5 dá 25, com só 2 notas. Uma nota de 20 vale o mesmo que duas de 10.',
})

const aContaDividida = caixa({
  nome: 'A conta dividida',
  fala: 'O bolo custa 24 reais. Você e Dedé vão pagar partes iguais. Separe só a sua parte.',
  dica: 'A sua parte é a metade. Reparta 20 e depois reparta 4.',
  notas: [20, 5, 2, 5, 10, 2],
  item: ['Bolo inteiro', 'bolo', 24],
  separar: 12,
  usar: [4, 2],
  enganos: {
    '24': 'Vinte e quatro é o bolo inteiro. Dedé paga a outra metade.',
    '22': 'Você tirou 2 reais. É preciso repartir em duas partes iguais.',
    '10': 'Dez é a metade de 20. Falta a metade dos outros 4.',
  },
  perguntas: [
    {
      texto: 'E se fossem 3 amigos, em partes iguais?',
      opcoes: ['6 reais', '8 reais', '21 reais'],
      certa: 1,
      dica: 'Reparta 24 em três partes. Conte de 8 em 8 para conferir.',
      enganos: {
        '6 reais': 'Com 6 cada um, os três pagam 18. O bolo custa 24.',
        '21 reais': 'Vinte e um é 24 menos 3. É preciso repartir em três partes.',
      },
      conta: (x) => precoDe(x) / 3,
    },
  ],
  fim: 'Para dois, 12 cada um. Para três, 8 cada um. Mais gente, parte menor.',
})

const tresIngressos = caixa({
  nome: 'Três ingressos do teatro',
  fala: 'Cada ingresso custa 9 reais. Separe o dinheiro de 3 ingressos.',
  dica: 'Faça 9 mais 9 mais 9. Depois, junte as notas.',
  notas: [20, 5, 2, 10, 5, 2],
  item: ['Cada ingresso', 'ingresso', 9],
  separar: 27,
  usar: [0, 1, 2],
  enganos: {
    '9': 'Nove paga um ingresso só. São três.',
    '12': 'Doze é 9 mais 3. São três ingressos de 9.',
    '25': 'Vinte e cinco está perto. Faltam 2 reais.',
  },
  perguntas: [
    {
      texto: 'Quanto custam 4 ingressos?',
      opcoes: ['31 reais', '36 reais', '40 reais'],
      certa: 1,
      dica: 'Você já sabe o preço de 3. Ponha mais um ingresso.',
      enganos: {
        '31 reais': 'Você pôs 4 reais. O ingresso a mais custa 9.',
        '40 reais': 'Quarenta seria com ingresso de 10. Cada um custa 9.',
      },
      conta: (x) => precoDe(x) * 4,
    },
  ],
  fim: 'Três ingressos são 27 reais. Com mais um, 27 mais 9 dá 36.',
})

const oTrocoCerto = caixa({
  nome: 'Você cuida do caixa',
  fala: 'Debinha comprou uma cesta de 33 reais e pagou com uma nota de 50. Separe o troco dela.',
  dica: 'Comece no 33 e conte até 40. Depois, vá até 50.',
  notas: [5, 20, 2, 10, 2, 5],
  item: ['Cesta de frutas', 'cesta', 33],
  separar: 17,
  usar: [0, 2, 3],
  enganos: {
    '27': 'Com 27, Debinha recebe demais. Confira de 33 até 50.',
    '20': 'Vinte é um pouco demais. De 33 até 50 falta menos.',
    '7': 'Sete leva o 33 até 40. Falta chegar a 50.',
  },
  perguntas: [
    {
      texto: 'Para conferir, junte o preço e o troco. Quanto tem que dar?',
      opcoes: ['17 reais', '33 reais', '50 reais'],
      certa: 2,
      dica: 'Debinha entregou uma nota. O preço e o troco, juntos, valem essa nota.',
      enganos: {
        '17 reais': 'Dezessete é só o troco. Junte com o preço.',
        '33 reais': 'Trinta e três é só o preço. Junte com o troco.',
      },
      conta: (x) => precoDe(x) + 17,
    },
  ],
  fim: '33 mais 17 dá 50. Quando o preço e o troco juntos dão a nota, a conta está certa.',
})

export const FINANCAS: [Parada, Parada, Parada] = [
  {
    nome: 'Duas lojas da vila',
    sobre: 'Comparar o total de duas ou três lojas e escolher onde comprar.',
    aprende: 'Olhar o preço da compra inteira e pensar no que precisa de verdade.',
    casa: 'No mercado, escolham um produto e comparem o preço de duas marcas.',
    bncc: ['EF02MA06', 'EF03MA24', 'EF03MA24'],
    niveis: [
      [ondeGastaMenos, quantoVoceGuarda, cabeNoBolso],
      [tresLojas, cadaUmaNaSua, quantoFalta],
      [oPacoteDeSucos, soOCaderno, lancheParaDois],
    ],
  },
  {
    nome: 'O cofrinho da semana',
    sobre: 'Guardar um pouco por semana e descobrir quando o dinheiro chega ao preço.',
    aprende: 'Planejar uma compra contando as semanas e mudar o plano quando algo muda.',
    casa: 'Escolham algo para comprar juntos: quanto guardar por semana?',
    bncc: ['EF02MA07', 'EF02MA08', 'EF03MA08'],
    niveis: [
      [oitoMoedas, aPipaDeQuinze, jaTinhaMoedas],
      [quandoJaDa, depoisDoLanche, oDobroPorSemana],
      [umaSemanaSemGuardar, quantoPorSemana, tresPartes],
    ],
  },
  {
    nome: 'O caixa da vila',
    sobre: 'Juntar notas para pagar, trocar notas de valor igual e calcular o troco.',
    aprende: 'Pagar o valor certo de mais de um jeito e conferir o troco.',
    casa: 'Na próxima compra em dinheiro, deixe a criança contar as notas e o troco.',
    bncc: ['EF02MA20', 'EF02MA20', 'EF03MA24'],
    niveis: [
      [oSucoDeSete, oLivroDeDoze, soComNotasDeDois],
      [aNotaQueSobra, oTrocoDosVinte, comPoucasNotas],
      [aContaDividida, tresIngressos, oTrocoCerto],
    ],
  },
]
