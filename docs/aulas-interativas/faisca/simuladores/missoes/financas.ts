/**
 * Educação financeira da Faísca (5 a 6 anos): escolher o que cabe nas moedas, guardar e descobrir
 * quanto falta. O dinheiro é sempre moeda para contar, sem valor escrito.
 */
import type {
  Missao,
  Parada,
  Pergunta,
} from '../../../../aulas-interativas-tecnico/computador/missao'

/* ══ 1. A lojinha ══ */

type Produto = [nome: string, art: string, preco: number]

/** Olhar as moedas e tocar no produto que responde. */
const lojinha = (m: {
  nome: string
  tem: number
  fala: string
  dica: string
  titulo: string
  produtos: Produto[]
  certo: number
  enganos: Record<string, string>
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Mercado',
  painel: {
    tipo: 'compra',
    tem: m.tem,
    itens: m.produtos.map(([nome, art, preco]) => ({ nome, art, preco })),
  },
  passos: [[m.titulo, 'Mercado', m.fala, m.dica, 'respondeu']],
  faz: [],
  perguntas: [
    {
      texto: m.titulo,
      opcoes: m.produtos.map(([nome]) => nome),
      certa: m.certo,
      dica: m.dica,
      enganos: m.enganos,
      dentro: true,
    },
  ],
  fim: m.fim,
})

const aLojinha = lojinha({
  nome: 'A lojinha',
  tem: 3,
  fala: 'Você tem 3 moedas. O que dá para comprar?',
  dica: 'Conte as moedas de cada coisa. Qual usa 3 ou menos?',
  titulo: 'Achar o que dá para comprar',
  produtos: [
    ['Maçã', 'maca', 2],
    ['Pipa', 'pipa', 5],
    ['Bolo', 'bolo', 4],
  ],
  certo: 0,
  enganos: {
    Pipa: 'A pipa custa 5 moedas. Você tem 3.',
    Bolo: 'O bolo custa 4 moedas. Falta 1 para você.',
  },
  fim: 'A maçã custa 2 moedas, e você tem 3. Dá para comprar e ainda sobra 1!',
})

const oQueCustaMenos = lojinha({
  nome: 'O que custa menos?',
  tem: 6,
  fala: 'Você pode comprar qualquer um. O que custa menos?',
  dica: 'Compare as moedas de cada um. Qual tem menos?',
  titulo: 'Achar o que custa menos',
  produtos: [
    ['Suco', 'suco', 4],
    ['Sorvete', 'sorvete', 6],
    ['Pão', 'pao', 3],
  ],
  certo: 2,
  enganos: {
    Suco: 'O suco custa 4 moedas. Tem um que custa menos.',
    Sorvete: 'O sorvete é o que custa mais. Ele usa todas as moedas.',
  },
  fim: 'O pão custa 3 moedas: é o que custa menos. Sobram 3 para outro dia!',
})

const oPrecoCertinho = lojinha({
  nome: 'Sem sobrar moeda',
  tem: 5,
  fala: 'Você tem 5 moedas. O que usa todas elas, sem sobrar?',
  dica: 'Procure o que custa 5 moedas, nem mais, nem menos.',
  titulo: 'Achar o que custa 5 moedas',
  produtos: [
    ['Bola', 'bola', 4],
    ['Livro', 'livro', 6],
    ['Pipa', 'pipa', 5],
  ],
  certo: 2,
  enganos: {
    Bola: 'A bola custa 4 moedas. Sobra 1 na carteira.',
    Livro: 'O livro custa 6 moedas. Você tem 5.',
  },
  fim: 'A pipa custa 5 moedas, e você tem 5. Não sobra e não falta!',
})

const sobraUma = lojinha({
  nome: 'Compre e guarde 1',
  tem: 6,
  fala: 'Compre alguma coisa e fique com 1 moeda. O que você leva?',
  dica: 'Tire 1 moeda das suas. Quantas você pode gastar?',
  titulo: 'Achar a compra que sobra 1',
  produtos: [
    ['Bolo', 'bolo', 6],
    ['Suco', 'suco', 5],
    ['Banana', 'banana', 3],
  ],
  certo: 1,
  enganos: {
    Bolo: 'O bolo usa as 6 moedas. Não sobra nenhuma.',
    Banana: 'A banana custa 3 moedas. Sobram 3, e o combinado é sobrar 1.',
  },
  fim: 'Você tinha 6 moedas e gastou 5. Sobrou 1 na carteira!',
})

const duasIguais = lojinha({
  nome: 'Uma para cada um',
  tem: 8,
  fala: 'Compre 2 frutas iguais: uma sua e uma do Dedé. Que fruta dá com 8 moedas?',
  dica: 'Conte as moedas da fruta duas vezes.',
  titulo: 'Achar a fruta para dois',
  produtos: [
    ['Uva', 'uva', 5],
    ['Melancia', 'melancia', 6],
    ['Maçã', 'maca', 4],
  ],
  certo: 2,
  enganos: {
    Uva: 'Uma uva custa 5. Duas custam 10, e você tem 8.',
    Melancia: 'Uma melancia custa 6. Duas custam 12, e você tem 8.',
  },
  fim: 'Uma maçã custa 4 moedas. 4 mais 4 dá 8: uma para você e uma para o Dedé!',
})

const oQueNaoDa = lojinha({
  nome: 'O que ainda não dá?',
  tem: 7,
  fala: 'Você tem 7 moedas. O que ainda não dá para comprar?',
  dica: 'Procure o que custa mais do que 7 moedas.',
  titulo: 'Achar o que ainda não dá',
  produtos: [
    ['Caderno', 'caderno', 7],
    ['Bola', 'bola', 6],
    ['Carrinho', 'carrinho', 9],
    ['Lápis', 'lapis', 2],
  ],
  certo: 2,
  enganos: {
    Caderno: 'O caderno custa 7, e você tem 7. Dá certinho!',
    Bola: 'A bola custa 6 moedas. Dá, e ainda sobra 1.',
    Lápis: 'O lápis custa 2 moedas. Dá, e sobra bastante.',
  },
  fim: 'O carrinho custa 9 moedas, e você tem 7. Faltam 2 para ele!',
})

const oSucoEMaisUm = lojinha({
  nome: 'O suco e mais um',
  tem: 9,
  fala: 'Você tem 9 moedas e vai levar um suco de 4. O que mais dá para levar?',
  dica: 'Separe 4 moedas para o suco. Conte as que sobram.',
  titulo: 'Achar o que cabe junto',
  produtos: [
    ['Bolo', 'bolo', 7],
    ['Sanduíche', 'sanduiche', 5],
    ['Queijo', 'queijo', 6],
  ],
  certo: 1,
  enganos: {
    Bolo: 'O suco custa 4 e o bolo 7. Juntos passam das suas 9 moedas.',
    Queijo: 'Quase! O suco custa 4 e o queijo 6. Juntos dão 10.',
  },
  fim: 'O suco usa 4 moedas e sobram 5. O sanduíche custa 5: deu certinho!',
})

const oQueFoiComprado = lojinha({
  nome: 'O que o Dedé comprou?',
  tem: 10,
  fala: 'O Dedé tinha 10 moedas. Ele comprou uma coisa e sobraram 3. O que foi?',
  dica: 'Tape 3 moedas com o dedo. As outras foram gastas.',
  titulo: 'Descobrir a compra do Dedé',
  produtos: [
    ['Lápis', 'lapis', 3],
    ['Livro', 'livro', 7],
    ['Bola', 'bola', 8],
  ],
  certo: 1,
  enganos: {
    Lápis: 'Três é o que sobrou. Quantas moedas ele gastou?',
    Bola: 'A bola custa 8. Das 10 moedas, sobrariam 2.',
  },
  fim: 'De 10 moedas, sobraram 3: ele gastou 7. O Dedé comprou o livro!',
})

const oDiaDeChuva = lojinha({
  nome: 'A compra do dia de chuva',
  tem: 6,
  fala: 'Está chovendo, e a Debinha precisa sair. Ela tem 6 moedas. O que ajuda?',
  dica: 'Pense no que protege da chuva. Depois, conte as moedas.',
  titulo: 'Escolher o que ajuda na chuva',
  produtos: [
    ['Capa', 'capa', 8],
    ['Sorvete', 'sorvete', 4],
    ['Guarda-chuva', 'guardachuva', 5],
    ['Pipa', 'pipa', 3],
  ],
  certo: 2,
  enganos: {
    Capa: 'A capa protege, mas custa 8 moedas. A Debinha tem 6.',
    Sorvete: 'O sorvete é gostoso, mas não protege da chuva.',
    Pipa: 'A pipa é para dia de vento. O que protege da chuva?',
  },
  fim: 'O guarda-chuva protege da chuva e custa 5 moedas. Ela escolheu o que precisava!',
})

/* ══ 2. O cofrinho ══ */

/** Tocar nas moedas até o cofrinho ter a quantidade certa. */
const cofrinho = (m: {
  nome: string
  fala: string
  dica: string
  titulo: string
  moedas: number
  guardar: number
  errou: string
  enganos?: Record<string, string>
  pergunta?: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Banco',
  painel: { tipo: 'cofre', moedas: m.moedas },
  passos: [
    [m.titulo, 'Banco', m.fala, m.dica, `guardou=${m.guardar}`],
    ...(m.pergunta
      ? [
          ['Responder', '', m.pergunta.texto, m.pergunta.dica, 'respondeu'] as [
            string,
            '',
            string,
            string,
            string,
          ],
        ]
      : []),
  ],
  faz: Array.from({ length: m.guardar }, (_, i) => `moeda ${i}`),
  confere: [['guardou', String(m.guardar), m.errou, m.enganos]],
  ...(m.pergunta ? { perguntas: [m.pergunta] } : {}),
  fim: m.fim,
})

const quatroMoedas = cofrinho({
  nome: 'O cofrinho',
  fala: 'Guarde 4 moedas no cofrinho. Toque em uma por uma.',
  dica: 'Conte junto com cada toque: um, dois, três, quatro.',
  titulo: 'Guardar 4 moedas',
  moedas: 6,
  guardar: 4,
  errou: 'O cofrinho precisa ter 4 moedas. Se passou, toque no lugar vazio para tirar uma.',
  enganos: { '0': 'O cofrinho está vazio. Toque em uma moeda para guardar.' },
  fim: 'O cofrinho tem 4 moedas! Elas ficam esperando por você.',
})

const asDeFora = cofrinho({
  nome: 'As moedas de fora',
  fala: 'Guarde 5 moedas no cofrinho. Quantas ficam de fora?',
  dica: 'Guarde uma por uma e pare no 5.',
  titulo: 'Guardar 5 moedas',
  moedas: 8,
  guardar: 5,
  errou: 'O cofrinho precisa ter 5 moedas. Se passou, toque no lugar vazio para tirar uma.',
  pergunta: {
    texto: 'O cofrinho tem 5 moedas. Quantas ficaram de fora?',
    opcoes: ['2', '3', '5'],
    certa: 1,
    dica: 'Conte as moedas que você ainda vê fora do cofrinho.',
    enganos: {
      '2': 'Uma moeda ficou sem contar. Olhe todas as que estão de fora.',
      '5': 'Cinco estão guardadas. Conte as que ficaram de fora.',
    },
    conta: (x) => (x.painel?.tipo === 'cofre' ? x.painel.moedas - 5 : 0),
  },
  fim: 'Eram 8 moedas. Você guardou 5 e ficaram 3 para usar!',
})

const oDinheiroDoPao = cofrinho({
  nome: 'As moedas do pão',
  fala: 'Você vai comprar um pão de 2 moedas. Deixe 2 de fora e guarde o resto.',
  dica: 'Escolha as 2 moedas do pão. As outras vão para o cofrinho.',
  titulo: 'Guardar o resto',
  moedas: 7,
  guardar: 5,
  errou: 'Olhe as moedas de fora. Precisam ser 2, para comprar o pão.',
  enganos: {
    '7': 'Você guardou todas! E as 2 moedas do pão?',
    '2': 'Guardar 2 é pouco. As 2 do pão ficam de fora, e o resto você guarda.',
  },
  fim: 'Ficaram 2 moedas para o pão e 5 no cofrinho. Você separou antes de gastar!',
})

const aMetade = cofrinho({
  nome: 'Metade guardada',
  fala: 'Guarde a metade das moedas. A metade são duas partes iguais.',
  dica: 'Guarde até ter a mesma quantidade dentro e fora.',
  titulo: 'Guardar a metade',
  moedas: 8,
  guardar: 4,
  errou: 'Compare: dentro e fora do cofrinho precisa ter a mesma quantidade.',
  fim: 'São 4 moedas guardadas e 4 de fora. As duas partes são iguais!',
})

const umaAMais = cofrinho({
  nome: 'Guarde uma a mais',
  fala: 'Você tem 7 moedas. Guarde 1 a mais do que vai gastar.',
  dica: 'Faça pares: uma guardada, uma de fora. A que sobra vai para o cofrinho.',
  titulo: 'Guardar uma a mais',
  moedas: 7,
  guardar: 4,
  errou: 'Compare as duas partes. No cofrinho precisa ter 1 moeda a mais.',
  enganos: { '3': 'Agora tem 1 a mais do lado de fora. Quem precisa ter mais é o cofrinho.' },
  fim: 'São 4 guardadas e 3 para gastar. O cofrinho ficou com 1 a mais!',
})

const oPresente = cofrinho({
  nome: 'O presente da Debinha',
  fala: 'O presente da Debinha custa 7 moedas. Guarde só as moedas dele.',
  dica: 'Conte até 7 enquanto guarda. As outras ficam de fora.',
  titulo: 'Guardar as moedas do presente',
  moedas: 11,
  guardar: 7,
  errou: 'O presente custa 7 moedas. Confira quantas tem no cofrinho.',
  pergunta: {
    texto: 'As moedas do presente estão guardadas. Quantas sobraram para você?',
    opcoes: ['3', '4', '7'],
    certa: 1,
    dica: 'Conte as moedas que ficaram fora do cofrinho.',
    enganos: {
      '3': 'Uma moeda ficou sem contar. Olhe de novo as de fora.',
      '7': 'Sete são do presente. Conte as que ficaram de fora.',
    },
    conta: (x) => (x.painel?.tipo === 'cofre' ? x.painel.moedas - 7 : 0),
  },
  fim: 'De 11 moedas, 7 são do presente e 4 são suas. Tudo separado!',
})

const tresPartes = cofrinho({
  nome: 'Três partes iguais',
  fala: 'Faça três partes iguais: guardar, gastar e dividir com alguém. Só a de guardar vai para o cofrinho.',
  dica: 'Faça três montinhos iguais com as 9 moedas. Só um vai para o cofrinho.',
  titulo: 'Guardar uma parte',
  moedas: 9,
  guardar: 3,
  errou: 'As 9 moedas viram 3 montinhos iguais. Quantas moedas tem em cada um?',
  enganos: { '6': 'Seis são duas partes juntas. Só uma vai para o cofrinho.' },
  fim: 'Três montinhos de 3 moedas: guardar, gastar e dividir. Você pensou em tudo!',
})

const doisDesejos = cofrinho({
  nome: 'O livro e a bola',
  fala: 'O livro custa 5 moedas e a bola custa 4. Guarde as moedas dos dois.',
  dica: 'Guarde primeiro as 5 do livro. Depois, mais 4 da bola.',
  titulo: 'Guardar para os dois',
  moedas: 12,
  guardar: 9,
  errou: 'Junte as moedas do livro com as da bola. São 5 e mais 4.',
  enganos: {
    '5': 'Essas são as do livro. Agora guarde mais 4 para a bola.',
    '4': 'Essas são as da bola. Agora guarde mais 5 para o livro.',
  },
  pergunta: {
    texto: 'O livro e a bola já têm as moedas deles. Quantas sobraram?',
    opcoes: ['3', '4', '9'],
    certa: 0,
    dica: 'Conte as moedas que ficaram fora do cofrinho.',
    enganos: {
      '4': 'Quatro são da bola. Conte as que ficaram de fora.',
      '9': 'Nove estão guardadas. Conte as que ficaram de fora.',
    },
    conta: (x) => (x.painel?.tipo === 'cofre' ? x.painel.moedas - 5 - 4 : 0),
  },
  fim: '5 mais 4 dá 9 moedas guardadas. De 12, ainda sobraram 3!',
})

const umPoucoPorDia = cofrinho({
  nome: 'Um pouco por dia',
  fala: 'Todo dia você guarda 2 moedas. Ponha no cofrinho as moedas de 3 dias.',
  dica: 'Conte os dias: duas moedas do primeiro, duas do segundo, duas do terceiro.',
  titulo: 'Guardar por 3 dias',
  moedas: 10,
  guardar: 6,
  errou: 'São 3 dias, com 2 moedas em cada um. Conte de 2 em 2.',
  enganos: {
    '3': 'Três são os dias. Em cada dia entram 2 moedas.',
    '2': 'Essas são as moedas de 1 dia. Ainda faltam 2 dias.',
  },
  pergunta: {
    texto: 'Em 3 dias você juntou 6 moedas. E em 4 dias, quantas seriam?',
    opcoes: ['7', '8', '10'],
    certa: 1,
    dica: 'Mais um dia são mais 2 moedas. Conte a partir do 6.',
    enganos: {
      '7': 'Cada dia traz 2 moedas, e não 1. Conte a partir do 6.',
      '10': 'Dez moedas é em 5 dias. A pergunta é em 4.',
    },
    conta: () => 2 * 4,
  },
  fim: 'Dois, quatro, seis, oito! Com 2 moedas por dia, em 4 dias são 8.',
})

/* ══ 3. Dá para comprar? ══ */

/** Ver as moedas que já tem e os lugares vazios, e dizer o número. */
const faltam = (m: {
  nome: string
  coisa: string
  art: string
  preco: number
  tem: number
  fala: string
  dica: string
  titulo?: string
  opcoes: [string, string, string]
  certa: number
  enganos: Record<string, string>
  conta: (preco: number, tem: number) => number
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Banco',
  painel: { tipo: 'faltam', nome: m.coisa, art: m.art, preco: m.preco, tem: m.tem },
  passos: [[m.titulo ?? 'Contar as que faltam', 'Banco', m.fala, m.dica, 'respondeu']],
  faz: [],
  perguntas: [
    {
      texto: m.titulo ?? 'Contar as que faltam',
      opcoes: m.opcoes,
      certa: m.certa,
      dica: m.dica,
      enganos: m.enganos,
      dentro: true,
      conta: (x) =>
        x.painel?.tipo === 'faltam' ? m.conta(x.painel.preco, x.painel.tem) : Number.NaN,
    },
  ],
  fim: m.fim,
})

const oSorvete = faltam({
  nome: 'Dá para comprar?',
  coisa: 'Sorvete',
  art: 'sorvete',
  preco: 5,
  tem: 3,
  fala: 'O sorvete custa 5 moedas. Você tem 3. Quantas faltam?',
  dica: 'Conte os lugares vazios. Cada um espera uma moeda.',
  opcoes: ['1', '2', '3'],
  certa: 1,
  enganos: {
    '1': 'Tem mais de um lugar vazio. Conte todos.',
    '3': 'Três são as moedas que você já tem. Conte os lugares vazios.',
  },
  conta: (preco, tem) => preco - tem,
  fim: 'Você tem 3 moedas. Com mais 2, chega no 5 e compra o sorvete!',
})

const oBolo = faltam({
  nome: 'O bolo da festa',
  coisa: 'Bolo',
  art: 'bolo',
  preco: 6,
  tem: 2,
  fala: 'O bolo custa 6 moedas. Você tem 2. Quantas faltam?',
  dica: 'Comece no 2 e continue contando pelos lugares vazios.',
  opcoes: ['2', '4', '6'],
  certa: 1,
  enganos: {
    '2': 'Duas são as moedas que você já tem. Quantos lugares estão vazios?',
    '6': 'Seis é o preço inteiro. Você já tem 2 moedas.',
  },
  conta: (preco, tem) => preco - tem,
  fim: 'Três, quatro, cinco, seis: faltam 4 moedas para o bolo!',
})

const aPipa = faltam({
  nome: 'A pipa colorida',
  coisa: 'Pipa',
  art: 'pipa',
  preco: 8,
  tem: 7,
  fala: 'A pipa custa 8 moedas, e você tem 7. Quantas faltam?',
  dica: 'Olhe o fim da fila de moedas. Quantos lugares estão vazios?',
  opcoes: ['1', '7', '8'],
  certa: 0,
  enganos: {
    '7': 'Sete você já tem. Olhe só o que está vazio.',
    '8': 'Oito é o preço da pipa. Você já tem quase tudo!',
  },
  conta: (preco, tem) => preco - tem,
  fim: 'Falta só 1 moeda. Está quase na hora de soltar pipa!',
})

const maisUmaMoeda = faltam({
  nome: 'Achei uma moeda!',
  coisa: 'Livro',
  art: 'livro',
  preco: 9,
  tem: 5,
  fala: 'O livro custa 9 moedas. Você tem 5 e achou mais 1. Quantas ainda faltam?',
  dica: 'Ponha o dedo no primeiro lugar vazio: ali entra a moeda que você achou.',
  opcoes: ['3', '4', '6'],
  certa: 0,
  enganos: {
    '4': 'Quatro era antes de achar a moeda. Agora tem mais 1.',
    '6': 'Seis são as moedas que você tem agora. Quantas faltam?',
  },
  conta: (preco, tem) => preco - tem - 1,
  fim: '5 mais 1 dá 6. Do 6 até o 9, faltam 3 moedas!',
})

const umaPorDia = faltam({
  nome: 'Uma moeda por dia',
  coisa: 'Carrinho',
  art: 'carrinho',
  preco: 10,
  tem: 6,
  fala: 'Você tem 6 moedas e ganha 1 por dia. Em quantos dias compra o carrinho de 10?',
  dica: 'Cada lugar vazio é um dia de espera.',
  titulo: 'Contar os dias',
  opcoes: ['4', '6', '10'],
  certa: 0,
  enganos: {
    '6': 'Seis moedas você já tem. Conte os lugares vazios.',
    '10': 'Dez dias é se você não tivesse nenhuma moeda.',
  },
  conta: (preco, tem) => preco - tem,
  fim: 'Faltam 4 moedas, e entra 1 por dia. Em 4 dias o carrinho é seu!',
})

const aAjudaDaDebinha = faltam({
  nome: 'A ajuda da Debinha',
  coisa: 'Bola',
  art: 'bola',
  preco: 9,
  tem: 4,
  fala: 'O Dedé tem 4 moedas, e a Debinha dá mais 3. A bola custa 9. Quantas faltam?',
  dica: 'Conte três lugares vazios: são as moedas da Debinha. Quantos sobram?',
  opcoes: ['2', '3', '5'],
  certa: 0,
  enganos: {
    '3': 'Três são as moedas da Debinha. E depois delas, quantas faltam?',
    '5': 'Cinco era antes da ajuda da Debinha.',
  },
  conta: (preco, tem) => preco - tem - 3,
  fim: '4 mais 3 dá 7. Do 7 até o 9 faltam 2 moedas para a bola!',
})

const duasPorDia = faltam({
  nome: 'Duas moedas por dia',
  coisa: 'Camiseta',
  art: 'camiseta',
  preco: 12,
  tem: 4,
  fala: 'Você tem 4 moedas e ganha 2 por dia. Em quantos dias compra a camiseta de 12?',
  dica: 'Junte os lugares vazios de 2 em 2. Cada par é um dia.',
  titulo: 'Contar os dias',
  opcoes: ['4', '6', '8'],
  certa: 0,
  enganos: {
    '6': 'Seis dias é se você não tivesse nenhuma moeda. Você já tem 4.',
    '8': 'Oito são as moedas que faltam. Entram 2 de cada vez.',
  },
  conta: (preco, tem) => (preco - tem) / 2,
  fim: 'Faltam 8 moedas. Com 2 por dia, são 4 dias!',
})

const metadeDeCadaUm = faltam({
  nome: 'Metade de cada um',
  coisa: 'Bolo grande',
  art: 'bolo',
  preco: 10,
  tem: 3,
  fala: 'O bolo custa 10, e o Dedé paga só a metade. Ele tem 3 moedas. Quantas faltam para ele?',
  dica: 'Primeiro, descubra a metade de 10. É essa a parte do Dedé.',
  titulo: 'Achar a parte do Dedé',
  opcoes: ['2', '5', '7'],
  certa: 0,
  enganos: {
    '5': 'Cinco é a metade. O Dedé já tem 3 dessas moedas.',
    '7': 'Sete é o que falta para o bolo inteiro. A Debinha paga a outra metade.',
  },
  conta: (preco, tem) => preco / 2 - tem,
  fim: 'A metade de 10 é 5. O Dedé tem 3, então faltam 2 para a parte dele!',
})

const oPrecoSubiu = faltam({
  nome: 'O preço mudou',
  coisa: 'Fone',
  art: 'fone',
  preco: 11,
  tem: 6,
  fala: 'O fone custava 9 moedas. Agora custa 11, e você tem 6. Quantas faltam agora?',
  dica: 'O preço que vale é o de agora. Conte os lugares vazios.',
  opcoes: ['2', '3', '5'],
  certa: 2,
  enganos: {
    '2': 'Duas é o quanto o preço subiu. Quantas faltam para as 11?',
    '3': 'Três faltavam no preço antigo. O preço mudou para 11.',
  },
  conta: (preco, tem) => preco - tem,
  fim: 'Do 6 até o 11 faltam 5 moedas. O preço subiu, e a conta mudou junto!',
})

export const FINANCAS: [Parada, Parada, Parada] = [
  {
    nome: 'A lojinha',
    sobre: 'Contar as próprias moedas, comparar os preços e escolher o que cabe.',
    aprende: 'Dizer o que dá para comprar, o que sobra e o que é preciso naquele dia.',
    casa: 'Brinquem de lojinha com tampinhas no lugar das moedas. O que dá para levar com 5?',
    bncc: ['EF01MA19', 'EF01MA08', 'EF01MA08'],
    niveis: [
      [aLojinha, oQueCustaMenos, oPrecoCertinho],
      [sobraUma, duasIguais, oQueNaoDa],
      [oSucoEMaisUm, oQueFoiComprado, oDiaDeChuva],
    ],
  },
  {
    nome: 'O cofrinho',
    sobre: 'Separar as moedas entre guardar, gastar e dividir com alguém.',
    aprende: 'Separar uma quantia antes de gastar e dizer quanto ficou de cada lado.',
    casa: 'Façam dois potes: um de guardar e um de gastar. Quantas moedas vão em cada um?',
    bncc: ['EF01MA02', 'EF01MA07', 'EF01MA07'],
    niveis: [
      [quatroMoedas, asDeFora, oDinheiroDoPao],
      [aMetade, umaAMais, oPresente],
      [tresPartes, doisDesejos, umPoucoPorDia],
    ],
  },
  {
    nome: 'Dá para comprar?',
    sobre: 'Ver as moedas que já tem e os lugares vazios, e descobrir quanto falta para a compra.',
    aprende: 'Achar quanto falta e quantos dias de espera são.',
    casa: 'Escolham algo que custa 10 tampinhas. Juntem um pouco por dia e contem quantas faltam.',
    bncc: ['EF01MA08', 'EF01MA08', 'EF01MA08'],
    niveis: [
      [oSorvete, oBolo, aPipa],
      [maisUmaMoeda, umaPorDia, aAjudaDaDebinha],
      [duasPorDia, metadeDeCadaUm, oPrecoSubiu],
    ],
  },
]
