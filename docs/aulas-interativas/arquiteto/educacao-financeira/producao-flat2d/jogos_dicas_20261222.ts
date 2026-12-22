// Registro da revisão de 22/12/2026 dos textos dos jogos de Educação financeira do Arquiteto (motor
// fin_arquiteto: básico, intermediário e avançado, 48 jogos × 3 rodadas cada). Mesmo critério do Inventor e
// do Construtor: o que aparece antes ou durante a tentativa pode dar a pista, o dado e o caminho, nunca o
// resultado, a combinação aceita, a alternativa certa da justificativa nem a conta pronta. Mecânica, accepted,
// reason, bounds, init, controles, chaves e ordem não mudam. O gabarito privado (explanation, lesson) aparece
// só depois de acertar.
//
// Quando cada texto aparece no Arquiteto (arquiteto.js no básico e arquiteto-intermediario.js no intermediário
// e no avançado, no member-shell; evaluate.ts e arquiteto-retorno.ts no core):
// - h: a 1ª lâmpada da montagem e o retorno de vários erros. A 2ª lâmpada é words[2] no básico (ou words[1],
//   quando words[2] repete o h) e words[1] no intermediário e no avançado.
// - cue (quando existe) ou words[3]: a lâmpada da justificativa e o retorno de uma justificativa errada
//   ("Confira de novo. " + words[3]). words[0..2] são também o caderno (palavra, definição e exemplo).
// - q, goal, ask, evidence, facts, forecast, training.q e speech: na tela ou no Ouvir durante a tentativa.
// - As falas do Ver exemplo (lines) ficam no outro registro, exemplos_20261222.ts, que roda depois deste.
//
// Duas partes:
// 1. CASOS: 44 rodadas do básico repetiam, com os mesmos números, rodadas do avançado do Inventor
//    (inventor-avancado-cenas.json). Quem chega ao Arquiteto pelo Inventor já tinha resolvido esses casos.
//    Cada uma ganhou situação e números próprios, com a mesma mecânica, o mesmo accepted e o mesmo reason
//    (as fichas de conceito dos bilhetes continuam as mesmas). O Ouvir (speech) é refeito do caso novo e a
//    lição do gabarito acompanha a alternativa certa nova.
// 2. TEXTOS: troca exata por posição (nível, jogo, rodada, campo) dos textos que entregavam a resposta.
//    A mesma frase pode se repetir em outras rodadas; só a apontada muda.
// 3. REGRAS: as dicas geradas por modelo dos bilhetes e das fichas em linhas, que diziam a ficha certa.
//
// Idempotente: rodar de novo só confirma ("já aplicado"). Uso, na raiz:
//   bun docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/jogos_dicas_20261222.ts [--dry]
// Depois rode exemplos_20261222.ts, bibliotecas/gerar-jogos.ts e os testes
// packages/core/tests/activity-games-arquiteto.test.ts e activity-games-exemplos-arquiteto.test.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const dry = process.argv.includes('--dry')
type Tier = 'b' | 'i' | 'a'
type Json = Record<string, unknown>
type Round = Json & {
  kind: string
  q: string
  h: string
  speech: string[]
  visual: Json
  facts?: string[]
  rows?: [string, string, string][]
  ids?: number[]
  proof?: string[]
}
type Game = { title: string; words: string[]; rounds: Round[] }
type Answer = Json & { reason: number; lesson: string }
const names: Record<Tier, [string, string]> = {
  b: ['arquiteto-cenas', 'arquiteto-gabarito'],
  i: ['arquiteto-intermediario-cenas', 'arquiteto-intermediario-gabarito'],
  a: ['arquiteto-avancado-cenas', 'arquiteto-avancado-gabarito'],
}
const read = (name: string) => JSON.parse(readFileSync(`${dir + name}.json`, 'utf8'))
const scenes = {} as Record<Tier, Game[]>
const answers = {} as Record<Tier, { rounds: Answer[] }[]>
for (const t of ['b', 'i', 'a'] as Tier[]) {
  scenes[t] = read(names[t][0])
  answers[t] = read(names[t][1])
}
const log: string[] = []
const count: Record<string, number> = {}
const tally = (key: string) => {
  count[key] = (count[key] ?? 0) + 1
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// O Ouvir das rodadas de texto: bilhetes e fichas, as duas fichas e as perguntas, ou as três frases.
function speech(m: Round) {
  if (m.kind === 'link')
    return [
      ...(m.facts ?? []),
      ...(m.ids ?? []).map((k) => `${m.rows?.[k]?.[1]}. ${m.rows?.[k]?.[2]}`),
    ]
  if (m.kind === 'pair')
    return [
      ...(m.visual.cards as string[][]).map((c) => `${c[1]}. ${c[2]}`),
      ...(m.visual.rows as string[]),
    ]
  if (m.kind === 'review') return [...(m.visual.items as string[])]
  return m.speech
}

// ---------- 1. CASOS: rodadas do básico que repetiam o avançado do Inventor
type Caso = {
  game: number
  round: number
  antes: string
  cena: Json
  gab?: Json
}
const casos: Caso[] = [
  {
    game: 13,
    round: 1,
    antes: 'A rádio da escola vai explicar três taxas. Ligue cada manchete ao indicador.',
    cena: {
      q: 'O podcast da turma vai comentar três notícias. Ligue cada uma ao indicador.',
      facts: [
        'A reunião do Copom manteve a meta.',
        'O lanche, o ônibus e a conta de luz ficaram mais caros.',
        'A loja cobrou juros no parcelamento do celular.',
      ],
    },
  },
  {
    game: 13,
    round: 2,
    antes: 'O banco cobra 14% ao ano. A meta Selic no exemplo é 9% ao ano.',
    cena: {
      q: 'A loja financia um notebook a 18% ao ano. No exemplo, a meta Selic está em 10,5% ao ano.',
      visual: {
        cards: [
          ['dial', 'Meta', '10,5% ao ano'],
          ['paper', 'Contrato', '18% ao ano'],
        ],
        rows: [
          'Onde aparece o juro que o cliente vai pagar?',
          'Qual taxa foi decidida pelo Copom?',
        ],
      },
      proof: ['7,5 pontos.', '18 pontos.', '28,5 pontos.'],
      evidence: 'No financiamento, a taxa é 18% ao ano. A meta Selic é 10,5% ao ano.',
      forecast: [
        'A loja cobra 18% ao ano e a meta Selic é 10,5% ao ano. Qual taxa entra no custo do financiamento?',
        'A taxa do contrato',
        'A meta Selic',
      ],
    },
    gab: {
      detail: 'A meta influencia o mercado. A taxa do contrato é a que vale para o financiamento.',
    },
  },
  {
    game: 13,
    round: 3,
    antes: 'A meta Selic vale 10% ao ano no exemplo. Um banco cobra 16% ao ano num empréstimo.',
    cena: {
      q: 'No exemplo, a meta Selic está em 11% ao ano. Um cartão de loja cobra 15% ao ano.',
      visual: {
        img: 'dial',
        items: [
          'As duas taxas precisam ser iguais.',
          'A diferença é de 4 pontos percentuais.',
          'Risco e custos podem influenciar a taxa.',
        ],
      },
      ask: 'A meta caiu meio ponto. O que dá para prever sem ler o contrato?',
      proof: [
        'A loja sempre cobrará a nova meta.',
        'A nova taxa do cartão é incerta.',
        'A loja cobrará 14,5% com certeza.',
      ],
    },
  },
  {
    game: 15,
    round: 3,
    antes: 'Lia precisa de dinheiro amanhã. Tom planeja uma viagem daqui a um ano.',
    cena: {
      q: 'Caio vai pagar o ingresso da festa de formatura na semana que vem. Nina junta dinheiro para um intercâmbio daqui a dois anos.',
      visual: {
        img: 'jar',
        items: [
          'As datas de uso são diferentes.',
          'O prazo de acesso ao dinheiro importa.',
          'A mesma aplicação sempre serve aos dois.',
        ],
      },
      ask: 'O intercâmbio foi antecipado para o mês que vem. O que verificar primeiro?',
    },
  },
  {
    game: 16,
    round: 1,
    antes: 'O clube investiga três problemas. Qual risco apareceu em cada um?',
    cena: {
      q: 'O jornal da escola achou três problemas em aplicações de exemplo. Qual risco apareceu em cada um?',
      facts: [
        'A empresa que emitiu o título atrasou o pagamento.',
        'Para vender antes, só aparece comprador por um preço menor.',
        'O dinheiro só pode sair depois da viagem.',
      ],
    },
  },
  {
    game: 16,
    round: 2,
    antes: 'Há cobertura de crédito nas condições do contrato. Ela resolve as duas perdas?',
    cena: {
      q: 'O título de Lia tem cobertura de crédito nas condições do contrato. Ela protege das duas perdas?',
      visual: {
        cards: [
          ['graph', 'Mercado', 'Preço de venda'],
          ['shield', 'Verificar', 'Consultar cobertura'],
        ],
        rows: [
          'O banco que emitiu o título quebrou antes do vencimento.',
          'Lia vendeu antes do vencimento e recebeu menos do que pagou.',
        ],
      },
      ask: 'O emissor está em dia, mas ninguém quer comprar o título agora. Que risco apareceu?',
      cue: 'Releia o caso: o emissor paga em dia. O problema está em quem deve, no preço ou em conseguir vender agora?',
      forecast: [
        'Se Lia vender antes e receber menos por causa da cotação, que risco se concretizou?',
        'De mercado',
        'De crédito',
      ],
    },
    gab: {
      lesson: 'Risco de liquidez é não conseguir transformar o título em dinheiro a tempo.',
    },
  },
  {
    game: 16,
    round: 3,
    antes:
      'Um título tem cobertura de crédito nas regras do exemplo. A venda antecipada está abaixo da compra.',
    cena: {
      q: 'O título de Rui tem cobertura de crédito nas regras do exemplo. Se vender hoje, ele recebe menos do que pagou.',
      visual: {
        img: 'shield',
        items: [
          'O preço de venda mudou desde a compra.',
          'A cobertura garante o preço de venda.',
          'Uma perda de mercado ainda é possível.',
        ],
      },
      ask: 'E se o emissor deixar de pagar no vencimento, o que conferir?',
    },
  },
  {
    game: 17,
    round: 3,
    antes: 'Um prefixado prevê R$ 120 no vencimento. Hoje a oferta de compra é de R$ 97.',
    cena: {
      q: 'O prefixado de Bia prevê R$ 250 no vencimento. Hoje a melhor oferta de compra é R$ 231.',
      visual: {
        img: 'paper',
        items: [
          'Vender hoje garante R$ 250.',
          'A taxa foi combinada no início.',
          'A oferta de hoje vale R$ 231.',
        ],
      },
      ask: 'Outra oferta sobe para R$ 238. O que mudou?',
    },
  },
  {
    game: 20,
    round: 1,
    antes: 'Para comparar os títulos do Tesouro, junte cada regra à sua referência.',
    cena: {
      q: 'O grupo de estudos montou um mural dos títulos do Tesouro. Junte cada regra à sua referência.',
      facts: [
        'Sobe ou desce junto com a taxa básica.',
        'A taxa fica escrita no dia da compra.',
        'Acompanha a inflação e soma um juro combinado.',
      ],
    },
  },
  {
    game: 20,
    round: 2,
    antes: 'Dois objetivos de renda futura. Compare a finalidade e o período de pagamentos.',
    cena: {
      q: 'A família de Davi pensa em dois títulos. Compare a finalidade e o período de pagamentos.',
      visual: {
        cards: [
          ['book', 'Educa+', '5 anos de renda'],
          ['calendar', 'RendA+', '20 anos de renda'],
        ],
        rows: [
          'Pagar a faculdade de Davi mês a mês.',
          'Ter uma renda extra durante a aposentadoria da avó.',
        ],
      },
      forecast: [
        'Os dois títulos começam a pagar no mesmo mês. Qual termina primeiro?',
        'RendA+',
        'Educa+',
      ],
    },
  },
  {
    game: 20,
    round: 3,
    antes: 'Uma propaganda estende o acesso do Tesouro Reserva a todos os títulos do Tesouro.',
    cena: {
      q: 'Um vídeo diz que todos os títulos do Tesouro liberam o dinheiro na hora, como o Tesouro Reserva.',
      ask: 'Agora o objetivo é ter uma renda mensal durante a faculdade. O que comparar?',
    },
  },
  {
    game: 21,
    round: 1,
    antes: 'Um mural identifica quem recebe o dinheiro emprestado em cada título.',
    cena: {
      q: 'A turma montou um quadro de quem recebe o dinheiro emprestado em cada aplicação.',
      facts: [
        'Quem emitiu foi o banco onde a mãe de Léo tem conta.',
        'Quem emitiu foi a cooperativa de crédito do bairro.',
        'Quem emitiu foi o governo federal.',
      ],
    },
  },
  {
    game: 21,
    round: 2,
    antes: 'Duas aplicações foram exibidas no mesmo aplicativo. Consulte o emissor de cada uma.',
    cena: {
      q: 'O aplicativo de uma corretora mostra duas aplicações. Confira o emissor de cada uma.',
      visual: {
        cards: [
          ['people', 'RDC', 'Cooperativa Vale'],
          ['bank', 'CDB', 'Banco Ponte'],
        ],
        rows: ['Qual é uma dívida do banco?', 'Qual é o depósito na cooperativa?'],
      },
      ask: 'Se a corretora mudar de aplicativo, o que identifica quem deve pagar?',
      evidence: 'O banco emite o CDB. A cooperativa emite o RDC. A corretora só mostra os dois.',
      // A previsão antiga era a própria pergunta da justificativa. Agora ela prevê a montagem.
      forecast: [
        'O mesmo aplicativo mostra um CDB e um RDC. Os dois têm o mesmo emissor?',
        'Sim',
        'Não',
      ],
    },
    gab: {
      prediction: 'Não',
      detail: 'O CDB é dívida do banco e o RDC, da cooperativa. O aplicativo só mostra os dois.',
    },
  },
  {
    game: 21,
    round: 3,
    antes: 'Um banco oferece CDB e uma cooperativa de crédito oferece RDC.',
    cena: {
      q: 'Uma corretora mostra, na mesma tela, um CDB do Banco Ponte e um RDC da Cooperativa Vale.',
      visual: {
        img: 'people',
        items: [
          'O Banco Ponte emite o CDB.',
          'Os dois são ações de uma empresa.',
          'O RDC é da Cooperativa Vale.',
        ],
      },
      ask: 'O anúncio do CDB aparece também numa rede social. Quem deve pagar o título?',
    },
  },
  {
    game: 22,
    round: 3,
    antes:
      'Uma pessoa tem R$ 180 mil e R$ 120 mil elegíveis no mesmo conglomerado. Teto ordinário de R$ 250 mil.',
    cena: {
      q: 'Rita tem R$ 170 mil e R$ 140 mil elegíveis no mesmo conglomerado. Teto ordinário de R$ 250 mil.',
      visual: {
        img: 'shield',
        items: [
          'Cada produto cria um teto separado.',
          'Juntos, somam R$ 310 mil.',
          'R$ 60 mil excedem o teto ordinário.',
        ],
      },
      proof: ['R$ 60 mil.', 'R$ 310 mil.', 'R$ 250 mil.'],
    },
  },
  {
    game: 27,
    round: 1,
    antes: 'Uma mensagem pede um código e promete um prêmio. Identifique o papel de cada trecho.',
    cena: {
      q: 'Uma mensagem no celular de Gabi pede um código e promete um prêmio. Identifique o papel de cada trecho.',
      facts: [
        '“Responda em 30 segundos ou perde!”',
        '“Mande o código que chegou por SMS.”',
        'Gabi abriu o aplicativo oficial que já usa.',
      ],
    },
  },
  {
    game: 27,
    round: 2,
    antes: 'Um perfil com foto familiar envia um link. Monte uma sequência segura.',
    cena: {
      q: 'Um perfil com a foto do primo de Gabi manda um link e pede ajuda urgente. Monte uma sequência segura.',
      visual: {
        cards: [
          ['cross', 'Parar', 'Não usar o link'],
          ['phone', 'Conferir', 'Canal conhecido'],
        ],
        rows: [
          'Gabi já fechou a conversa. Como confirmar se era o primo?',
          'O pedido de código acabou de chegar. Qual é o primeiro passo?',
        ],
      },
      ask: 'Uma amiga de Gabi recebeu a mesma mensagem. Como ajudar?',
      evidence: 'Gabi fechou a conversa e ligou para o primo pelo número que já tinha. Era golpe.',
      forecast: [
        'Uma mensagem com a foto de um parente pede um código. Como confirmar quem enviou?',
        'Responder à mensagem',
        'Usar outro canal conhecido',
      ],
    },
  },
  {
    game: 28,
    round: 1,
    antes: 'Uma turma quer testar se o desconto muda quando o preço muda.',
    cena: {
      q: 'Um grupo quer testar se o desconto em reais muda quando o preço do fone muda.',
      facts: [
        'Se o fone custar mais, o desconto de 20% em reais cresce.',
        'Comparamos fones de R$ 60 e R$ 90, os dois com 20%.',
        'Os descontos foram de R$ 12 e R$ 18.',
      ],
    },
  },
  {
    game: 28,
    round: 2,
    antes: 'Escolha o teste que isola a variável pedida. A partida é R$ 100 com 10% de desconto.',
    cena: {
      q: 'Escolha o teste que muda uma coisa só. A partida é um tênis de R$ 200 com 10% de desconto.',
      visual: {
        cards: [
          ['dial', 'Teste B', 'R$ 200 com 15%'],
          ['tag', 'Teste A', 'R$ 150 com 10%'],
        ],
        rows: ['Qual muda só o preço inicial?', 'Qual muda só o percentual?'],
      },
      ask: 'No teste que mudou só o preço, o que aconteceu com o desconto em reais?',
      proof: ['Caiu R$ 5.', 'Ficou em R$ 20.', 'Subiu R$ 5.'],
      evidence: 'O preço passou de R$ 200 para R$ 150. O desconto continuou em 10%.',
      forecast: [
        'Com o desconto mantido em 10%, se o preço cair de R$ 200 para R$ 150, o desconto em reais…',
        'Fica igual',
        'Diminui',
      ],
    },
    gab: { detail: 'A base menor reduz o desconto de R$ 20 para R$ 15.' },
  },
  {
    game: 30,
    round: 3,
    antes: 'No modelo de um período, o contrato paga 110% de um CDI de 10%.',
    cena: {
      q: 'No modelo de um período, o contrato paga 120% de um CDI de 10%.',
      h: 'Multiplique a referência pelo percentual do contrato. A regra não é uma promessa de ganho sobre o capital.',
      visual: {
        img: 'dial',
        items: ['A taxa bruta é de 12%.', 'O ganho é de R$ 120.', 'R$ 100 viram R$ 112.'],
      },
      proof: ['11,5%.', '120%.', '6%.'],
    },
  },
  {
    game: 32,
    round: 1,
    antes: 'Três títulos do Tesouro têm regras distintas até o vencimento. Relacione as pistas.',
    cena: {
      q: 'O guia da turma sobre o Tesouro tem três regras até o vencimento. Relacione as pistas.',
      facts: [
        'Rende conforme a taxa básica do período.',
        'A taxa por ano já está no recibo da compra.',
        'Junta a inflação do período a um juro fixo.',
      ],
    },
  },
  {
    game: 32,
    round: 2,
    antes:
      'Uma ficha descreve a regra do título IPCA+. A outra mostra o preço de saída antecipada.',
    cena: {
      q: 'Uma ficha mostra a regra do IPCA+ de Davi. A outra, o preço para vender antes do fim.',
      visual: {
        cards: [
          ['calendar', 'Contrato', 'IPCA mais 5% ao ano'],
          ['tag', 'Cotação', 'R$ 188 hoje'],
        ],
        rows: [
          'Que regra vale se eu esperar até o fim?',
          'Quanto entra se eu vender hoje, sem custos?',
        ],
      },
      ask: 'Com a nova cotação de R$ 196, qual seria o prejuízo de vender hoje, sem custos?',
      proof: ['R$ 12.', 'R$ 0.', 'R$ 4.'],
      evidence: 'A venda hoje paga R$ 188. O título foi comprado por R$ 200.',
      forecast: [
        'Um IPCA+ comprado por R$ 200 tem cotação de R$ 188. Uma venda hoje, sem custos, recebe quanto?',
        'R$ 188',
        'R$ 200',
      ],
    },
    gab: { prediction: 'R$ 188' },
  },
  {
    game: 32,
    round: 3,
    antes: 'Um Tesouro IPCA+ comprado por R$ 100 tem oferta de venda de R$ 96 hoje.',
    cena: {
      q: 'Um IPCA+ comprado por R$ 200 tem oferta de venda de R$ 193 hoje.',
      visual: {
        img: 'treasury',
        items: [
          'O preço para vender antes caiu.',
          'O contrato combina inflação e taxa fixa.',
          'O preço sempre sobe com a inflação.',
        ],
      },
      ask: 'A oferta muda para R$ 205. Sem custos, qual o resultado da venda agora?',
      proof: ['Ganho de R$ 5.', 'Ganho garantido de R$ 12.', 'Perda de R$ 7.'],
    },
  },
  {
    game: 34,
    round: 1,
    antes: 'O Tesouro Reserva aparece num anúncio curto. Separe o que foi informado e o que falta.',
    cena: {
      q: 'Um post curto fala do Tesouro Reserva. Separe o que foi dito e o que ainda falta saber.',
      facts: [
        '“Rende 100% da Selic.”',
        '“Veja em quanto tempo o dinheiro cai na conta.”',
        '“Leia os limites e as regras de uso.”',
      ],
    },
  },
  {
    game: 34,
    round: 2,
    antes:
      'Um colega quer usar o dinheiro no sábado. Compare uma promessa genérica e o regulamento.',
    cena: {
      q: 'Theo quer usar o dinheiro na sexta à noite, para a festa. Compare o post e o regulamento.',
      visual: {
        cards: [
          ['book', 'Regulamento', 'Condições detalhadas'],
          ['tag', 'Anúncio', 'Frase de divulgação'],
        ],
        rows: [
          'Onde Theo leu “acesso amplo”?',
          'Onde conferir horário e limites antes de contar com o saldo?',
        ],
      },
      ask: 'O pedido pode ser feito na sexta, mas o crédito só chega na segunda. Serve para a festa?',
      proof: [
        'Não, se o dinheiro precisa estar disponível na sexta.',
        'Sim, basta fazer o pedido.',
        'Sim, porque acompanha a Selic.',
      ],
      forecast: [
        'Para saber se um resgate chega na sexta à noite, qual informação procurar?',
        'Prazo de crédito',
        'Taxa anunciada',
      ],
    },
  },
  {
    game: 34,
    round: 3,
    antes: 'Uma oferta de Tesouro Reserva cita 100% da Selic e acesso amplo.',
    cena: {
      q: 'Um banner do Tesouro Reserva diz “100% da Selic” e “acesso amplo”.',
      ask: 'O dinheiro vai pagar a viagem num domingo. O que verificar?',
    },
  },
  {
    game: 35,
    round: 1,
    antes: 'Complete um guia de leitura de letras de crédito.',
    cena: {
      q: 'Monte um guia rápido de letras de crédito para o mural da turma.',
      facts: [
        'Os créditos por trás vêm de financiamentos de casas.',
        'Os créditos por trás vêm de plantações e criações.',
        'Tempo em que ainda não dá para resgatar.',
      ],
    },
  },
  {
    game: 35,
    round: 2,
    antes: 'O projeto usa o dinheiro no dia 40. Considere somente as datas indicadas.',
    cena: {
      q: 'A formatura usa o dinheiro no dia 50. Considere somente as datas indicadas.',
      visual: {
        cards: [
          ['house', 'LCI', 'Libera no dia 90'],
          ['plant', 'LCA', 'Libera no dia 45'],
        ],
        rows: ['Qual perde o prazo da formatura?', 'Qual chega antes do dia 50?'],
      },
      ask: 'Se a formatura mudar para o dia 100, quais atendem ao novo prazo?',
      evidence: 'Uma LCI libera no dia 90 e uma LCA no dia 45.',
      cue: 'Compare cada data de liberação com o dia 100.',
      // A previsão antiga respondia a pergunta da justificativa. Agora ela prevê a montagem.
      forecast: [
        'A LCI libera no dia 90 e a LCA no dia 45. Quantas chegam antes do dia 50?',
        'Só uma',
        'As duas',
      ],
    },
    gab: {
      lesson: 'Compare cada data de liberação com o dia do uso.',
      prediction: 'Só uma',
      detail: 'Só a LCA libera antes do dia 50. A LCI chega depois.',
    },
  },
  {
    game: 35,
    round: 3,
    antes: 'Uma LCI cita o setor imobiliário. Uma LCA cita o agronegócio.',
    cena: {
      q: 'Uma LCI fala do setor imobiliário. Uma LCA fala do agronegócio. As duas aparecem no aplicativo do banco.',
      ask: 'A data da viagem foi antecipada. Que condição ganha importância?',
    },
  },
  {
    game: 36,
    round: 1,
    antes: 'Uma exposição vai explicar o que cada instituição oferece. Monte as legendas.',
    cena: {
      q: 'A feira de ciências vai explicar o que cada instituição oferece. Monte as legendas.',
      facts: [
        'Recibo de um depósito feito num banco.',
        'Depósito feito numa cooperativa de crédito.',
        'Um pedacinho de uma empresa.',
      ],
    },
  },
  {
    game: 36,
    round: 2,
    antes: 'Considere instituições associadas e depósitos elegíveis. Qual mecanismo consultar?',
    cena: {
      q: 'Os depósitos são elegíveis e as instituições são associadas. Qual mecanismo consultar em cada caso?',
      visual: {
        cards: [
          ['bank', 'FGC', 'Instituição bancária'],
          ['people', 'FGCoop', 'Cooperativa de crédito'],
        ],
        rows: ['RDC da cooperativa da escola de música.', 'RDB do banco do shopping.'],
      },
      forecast: [
        'Qual mecanismo consultar para um RDC elegível da cooperativa da escola de música?',
        'FGC',
        'FGCoop',
      ],
    },
  },
  {
    game: 36,
    round: 3,
    antes:
      'Um banco e uma cooperativa associada apresentam depósitos elegíveis aos seus mecanismos.',
    cena: {
      q: 'O banco do shopping e a cooperativa da escola de música têm depósitos elegíveis nos seus mecanismos.',
      ask: 'A oferta mudou para uma ação de uma empresa. O que fazer?',
    },
  },
  {
    game: 37,
    round: 3,
    antes: 'Duas marcas do mesmo grupo oferecem CDBs elegíveis do mesmo titular.',
    cena: {
      q: 'Dois bancos com nomes diferentes, mas do mesmo grupo, têm CDBs elegíveis de Rita.',
      visual: {
        img: 'shield',
        items: [
          'É preciso identificar o conglomerado.',
          'Os créditos elegíveis do grupo entram juntos na conta.',
          'Cada nome de banco abre outro teto.',
        ],
      },
      ask: 'Uma das aplicações passa para um banco de outro grupo. O que precisa ser refeito?',
    },
  },
  {
    game: 38,
    round: 1,
    antes: 'Uma equipe explica os pagamentos dos fundos. Combine os termos com as pistas.',
    cena: {
      q: 'O canal da turma vai explicar como os fundos pagam. Combine os termos com as pistas.',
      facts: [
        'O fundo é dono de lojas alugadas num shopping.',
        'O fundo empresta para produtores de café.',
        'Uma fração da carteira que é de todos os cotistas.',
      ],
    },
  },
  {
    game: 38,
    round: 2,
    antes: 'Um fundo distribuiu por cota R$ 3 em maio e R$ 1 em junho. O boletim traz duas frases.',
    cena: {
      q: 'Um fundo pagou por cota R$ 5 em março e R$ 2 em abril. O boletim traz duas frases.',
      visual: {
        cards: [
          ['paper', 'Dado', 'Já observado'],
          ['graph', 'Previsão', 'Ainda incerta'],
        ],
        rows: ['“Abril pagou R$ 3 a menos.”', '“Maio deve repetir abril.”'],
      },
      ask: 'Qual é o total já recebido por quem manteve quatro cotas nesses dois meses?',
      proof: ['R$ 20.', 'R$ 8.', 'R$ 28.'],
      evidence: 'A distribuição caiu de R$ 5 em março para R$ 2 em abril.',
      forecast: [
        'A distribuição caiu de R$ 5 em março para R$ 2 em abril. O que sabemos sobre maio?',
        'Será R$ 2',
        'Ainda é incerto',
      ],
    },
  },
  {
    game: 38,
    round: 3,
    antes: 'Um fundo distribuiu R$ 4 por cota em maio. Junho ainda não terminou.',
    cena: {
      q: 'Um fundo pagou R$ 6 por cota em março. Abril ainda não terminou.',
      visual: {
        img: 'house',
        items: [
          'Março é um dado observado.',
          'Abril repetirá março com certeza.',
          'O pagamento de abril é incerto.',
        ],
      },
      ask: 'Em abril chegaram R$ 3. O que isso demonstra?',
      proof: [
        'Os dois meses pagaram valores diferentes.',
        'Maio pagará zero com certeza.',
        'Todo mês haverá uma queda de R$ 3.',
      ],
    },
  },
  {
    game: 39,
    round: 1,
    antes: 'Um certificado, uma carteira e uma medida. Qual é qual?',
    cena: {
      q: 'Um certificado, uma carteira e uma medida apareceram na live de finanças. Qual é qual?',
      facts: [
        'No Brasil, representa ações de uma empresa de fora.',
        'Fundo que junta ações para seguir um índice.',
        'Número que resume como foi uma carteira.',
      ],
    },
  },
  {
    game: 39,
    round: 2,
    antes: 'O BDR do exemplo depende de uma ação em dólar. Isole o efeito de cada mudança.',
    cena: {
      q: 'O BDR do exemplo depende de uma ação cotada em dólar. Separe o efeito de cada mudança.',
      visual: {
        cards: [
          ['share', 'Ativo', 'Preço em dólar'],
          ['globe', 'Câmbio', 'Reais por dólar'],
        ],
        rows: [
          'A ação ficou parada em dólar. O dólar ficou mais caro em reais.',
          'A empresa perdeu valor em dólar. O dólar ficou parado.',
        ],
      },
      proof: ['Continuou em R$ 100.', 'Subiu R$ 20.', 'Subiu R$ 1.'],
      evidence: 'O ativo ficou em 20 dólares. O dólar passou de R$ 5 para R$ 6.',
      cue: 'Converta os 20 dólares em cada data.',
    },
    gab: { lesson: 'Converta o preço em dólar para reais em cada data.' },
  },
  {
    game: 39,
    round: 3,
    antes: 'Um BDR representa um ativo do exterior. A ficha não informa qual ativo.',
    cena: {
      q: 'Um BDR na carteira de um influenciador representa uma empresa de fora. O post não diz qual.',
      visual: {
        img: 'globe',
        items: [
          'Falta identificar a empresa representada.',
          'A sigla revela todos os riscos.',
          'O câmbio pode afetar o resultado em reais.',
        ],
      },
      ask: 'A ação ficou parada em dólar e o dólar caiu em reais. Sem outros efeitos, o que acontece com o valor em reais?',
    },
  },
  {
    game: 43,
    round: 3,
    antes: 'A equipe precisa de R$ 300 em três meses. Pode guardar R$ 80 por mês e parte do zero.',
    cena: {
      q: 'O time precisa de R$ 450 em três meses para o campeonato. Pode guardar R$ 120 por mês e parte do zero.',
      visual: {
        img: 'pig',
        items: ['Em três meses terá R$ 360.', 'R$ 10 extras por mês bastam.', 'Faltam R$ 90.'],
      },
      proof: [
        'Manter tudo igual.',
        'Cortar R$ 30 de gastos extras por mês e guardar a diferença.',
        'Contar os R$ 120 duas vezes.',
      ],
    },
  },
  {
    game: 44,
    round: 3,
    antes: 'R$ 1.000 rendem 1% ao mês por dois meses. Não há aportes nem custos.',
    cena: {
      q: 'R$ 2.000 rendem 1% ao mês por dois meses. Não há aportes nem custos.',
      visual: {
        img: 'graph',
        items: [
          'O segundo ganho é igual nos dois.',
          'Nos simples, o saldo é R$ 2.040.',
          'Nos compostos, o saldo é R$ 2.040,20.',
        ],
      },
      proof: ['Zero. A base inicial é a mesma.', 'R$ 0,20.', 'R$ 20.'],
    },
  },
  {
    game: 45,
    round: 3,
    antes:
      'A cesta tem R$ 80 de comida e R$ 20 de transporte. Só a comida subiu 10%. Quantidades fixas.',
    cena: {
      q: 'A cesta tem R$ 70 de comida e R$ 30 de transporte. Só a comida subiu 10%. Quantidades fixas.',
      visual: {
        img: 'basket',
        items: [
          'A média simples de 5% vale para essa cesta.',
          'A alta em reais foi de R$ 7.',
          'A cesta subiu 7%.',
        ],
      },
      proof: ['7%.', '10%.', '3%.'],
    },
  },
  {
    game: 46,
    round: 3,
    antes:
      'Precisamos de R$ 100 amanhã. A libera R$ 102 hoje. B libera R$ 110 em três dias. Valores líquidos.',
    cena: {
      q: 'A banda precisa de R$ 200 amanhã. A libera R$ 204 hoje. B libera R$ 220 em cinco dias. Valores líquidos.',
      ask: 'A data de uso mudou para daqui a seis dias. Com riscos iguais, qual paga mais a tempo?',
      proof: ['Nenhuma.', 'B, com R$ 220.', 'A, com R$ 204.'],
    },
  },
  {
    game: 47,
    round: 3,
    antes:
      'Precisamos de 8 peças. Cada pacote traz 5, mas uma se perde. Cada pacote custa R$ 12. Frete único de R$ 6.',
    cena: {
      q: 'A turma precisa de 10 camisetas. Cada pacote traz 6, mas uma vem com defeito. Cada pacote custa R$ 40. Frete único de R$ 10.',
      visual: {
        img: 'shop',
        items: [
          'Dois pacotes rendem 10 camisetas boas.',
          'O frete deve entrar duas vezes.',
          'O pedido custa R$ 90.',
        ],
      },
      ask: 'Agora a turma precisa de 11 camisetas boas. Quanto custa o menor pedido possível?',
      proof: ['R$ 130.', 'R$ 120.', 'R$ 90.'],
    },
  },
]

for (const c of casos) {
  const id = `b #${c.game} R${c.round}`
  const m = scenes.b[c.game - 1]?.rounds[c.round - 1]
  const s = answers.b[c.game - 1]?.rounds[c.round - 1]
  if (!m || !s) throw new Error(`${id}: rodada inexistente`)
  if (m.q !== c.antes && m.q !== c.cena.q)
    throw new Error(`${id}: esperava "${c.antes}", achei "${m.q}"`)
  let changed = false
  for (const [k, v] of Object.entries(c.cena)) {
    // As fichas dos bilhetes e o desenho das cartas continuam; o visual novo substitui só o que traz.
    const neu = k === 'visual' ? { ...m.visual, ...(v as Json) } : v
    if (!same(m[k], neu)) {
      m[k] = neu
      changed = true
    }
  }
  const sp = speech(m)
  if (!same(m.speech, sp)) {
    m.speech = sp
    changed = true
  }
  // A lição do relatório repete a alternativa certa e a dica da rodada.
  const lesson =
    m.kind === 'review' && m.proof ? `${m.proof[s.reason]} ${m.h}` : (c.gab?.lesson as string)
  const gab = { ...(c.gab ?? {}), ...(lesson ? { lesson } : {}) }
  for (const [k, v] of Object.entries(gab))
    if (!same(s[k], v)) {
      s[k] = v
      changed = true
    }
  if (
    m.forecast &&
    s.prediction &&
    !(m.forecast as string[]).slice(1).includes(s.prediction as string)
  )
    throw new Error(`${id}: a previsão do gabarito não está nas opções`)
  tally(`b caso`)
  log.push(`${id} | ${changed ? `caso novo: ${m.q}` : 'já aplicado'}`)
}

// ---------- 2. TEXTOS: dicas, metas, pistas e fatos que entregavam a resposta
type Edit = {
  tier: Tier
  path: (string | number)[]
  old: unknown
  neu: unknown
  id: string
  kind: string
}
const edits: Edit[] = []
const kindOf: Record<string, string> = { h: 'dica', cue: 'dica', words: 'dica' }
const round = (tier: Tier, game: number, r: number, field: string, old: unknown, neu: unknown) =>
  edits.push({
    tier,
    path: [game - 1, 'rounds', r - 1, ...field.split('.')],
    old,
    neu,
    id: `${tier} #${game} R${r} ${field}`,
    kind: kindOf[field] ?? 'fato',
  })
const word = (tier: Tier, game: number, index: 1 | 2 | 3, old: string, neu: string) =>
  edits.push({
    tier,
    path: [game - 1, 'words', index],
    old,
    neu,
    id: `${tier} #${game} words[${index}]`,
    kind: 'dica',
  })
const hint = (tier: Tier, game: number, r: number, old: string, neu: string) =>
  round(tier, game, r, 'h', old, neu)
const cue = (tier: Tier, game: number, r: number, old: string, neu: string) =>
  round(tier, game, r, 'cue', old, neu)

// ----- Básico
// #5 R2: a lâmpada da justificativa fazia a comparação que decide a alternativa (três A contra duas B)
cue(
  'b',
  5,
  2,
  'Com 13 canetas, duas caixas A já não bastam. Compare três A com duas B.',
  'Quantas caixas de cada tipo cobrem 13 canetas? Calcule o total de cada pedido.',
)
// #7 R2: a regra "dividir a base por dois dobra a proporção" levava direto a "metade"
cue(
  'b',
  7,
  2,
  'A parte ficou fixa. Dividir a base por dois dobra a proporção.',
  'A parte continua sendo R$ 60. Compare esse valor com a nova verba.',
)
// #9 R2: dava R$ 9 por mês sobre R$ 300, a um passo dos R$ 18 da resposta
cue(
  'b',
  9,
  2,
  'A taxa de 3% rende R$ 9 por mês sobre R$ 300.',
  'Use a taxa mensal que você encontrou, agora sobre R$ 300. Quanto rende um mês? E dois?',
)
// #11 R2: a meta já dizia o acréscimo de R$ 60 que a previsão perguntava
round(
  'b',
  11,
  2,
  'forecast',
  ['Seis prestações de R$ 70 superam o preço de R$ 360 em quanto?', 'R$ 70', 'R$ 60'],
  [
    'Para o total ficar R$ 60 acima dos R$ 360, cada uma das seis prestações passa de R$ 65?',
    'Sim',
    'Não',
  ],
)
// #12 e #25 R2: a lâmpada fazia a conta exata da alternativa certa (dividir 111 por 110)
for (const g of [12, 25])
  cue(
    'b',
    g,
    2,
    'A diferença em reais é R$ 1. Dividir esse real pelo novo preço dá cerca de 0,91%.',
    'A conta exata compara quantas cestas o saldo compra agora. Qual opção faz essa comparação?',
  )
// #14 R1: o enunciado já dava as 10 peças pedidas; R1 e R2: a dica era a divisão pronta
round(
  'b',
  14,
  1,
  'q',
  'No mês passado, o ateliê vendeu 10 peças a R$ 12 cada. Agora cada peça custa R$ 12.',
  'O ateliê recebeu R$ 120 por uma encomenda. Cada peça custa R$ 12.',
)
round(
  'b',
  14,
  1,
  'goal',
  'A receita veio de uma encomenda de R$ 120. Quantas peças o ateliê entregou pelo preço atual?',
  'Quantas peças o ateliê entregou?',
)
for (const r of [1, 2])
  hint(
    'b',
    14,
    r,
    'Divida os R$ 120 pelo preço de cada peça.',
    'Receita é preço vezes quantidade. Teste quantidades até a receita bater com os R$ 120.',
  )
word(
  'b',
  14,
  2,
  'Divida os R$ 120 pelo preço de cada peça.',
  'Exemplo: 6 pulseiras a R$ 5 rendem R$ 30. Se o preço sobe para R$ 6, 5 pulseiras rendem os mesmos R$ 30.',
)
// #17 R2: a lâmpada dava os R$ 2 da resposta
cue(
  'b',
  17,
  2,
  'Um ponto percentual de R$ 200 corresponde a R$ 2.',
  'Quantos pontos percentuais separam A de B? Calcule quanto isso vale sobre R$ 200.',
)
// #19 R3: a dica da montagem e a da justificativa eram a própria alternativa certa (70% da meta)
hint(
  'b',
  19,
  3,
  'Nos depósitos novos, até 8,5% ao ano inclusive, vale 70% da meta anual mensalizada, além da TR.',
  'Confira a data de cada depósito. A regra da poupança mudou para os depósitos mais novos.',
)
word(
  'b',
  19,
  3,
  'Nos depósitos novos, até 8,5% ao ano inclusive, vale 70% da meta anual mensalizada, além da TR.',
  'Compare a meta de 8% com o limite de 8,5% ao ano. Em qual dos dois casos da regra ela cai?',
)
// #30: com o caso novo (120% do CDI), a lâmpada da justificativa segue a dica nova da rodada
word(
  'b',
  30,
  3,
  'Multiplique a referência por 1,10. A regra não é uma promessa de ganho sobre o capital.',
  'O percentual do contrato vale sobre a referência, não sobre o capital. Use a nova referência.',
)
// #40 R2: a lâmpada dizia que o ganho cai para R$ 4, a resposta
cue(
  'b',
  40,
  2,
  'A diferença de R$ 1 se repete cinco vezes. O ganho de R$ 9 cai para R$ 4.',
  'Com R$ 1 a menos por cota, quanto muda o total das cinco cotas? Refaça o ganho líquido.',
)

// ----- Intermediário (lâmpada da justificativa = cue ou words[3])
word(
  'i',
  5,
  3,
  'Somando R$ 13 a R$ 40, A chega a R$ 53.',
  'Para B ficar R$ 1 mais barata, quanto A precisa custar no total? Depois descubra o frete.',
)
word(
  'i',
  6,
  3,
  'O último aporte pode cobrir apenas a distância entre R$ 95 e R$ 110.',
  'Se a última rodada pode ser menor, ela só precisa completar o que falta. Quanto faltava antes dela?',
)
word(
  'i',
  9,
  3,
  'Quando os juros entram na base, o regime passa a ser composto.',
  'R$ 22 seriam 10% de qual saldo? Veja qual opção usa esse saldo como base.',
)
word(
  'i',
  18,
  3,
  'Multiplique a nova referência por 1,10. A regra é simplificada para um período.',
  'O percentual do contrato vale sobre a referência, não sobre o capital. Use a nova referência.',
)
word(
  'i',
  25,
  3,
  'Divida 109 por 106 e retire uma unidade. O resultado é uma fração da cesta.',
  'Com a tarifa menor, qual é o saldo líquido? Compare esse saldo com o preço novo da cesta.',
)
cue(
  'i',
  26,
  2,
  'Para recuar só uma data, divida R$ 242 por 1,10.',
  'Com um mês só, quantas vezes o fator 1,10 entra na conta?',
)
word(
  'i',
  26,
  3,
  'Para voltar um período, divida por 1,10.',
  'Quantos períodos separam o pagamento de hoje? Desfaça um fator para cada período.',
)
word(
  'i',
  27,
  3,
  'Compare o gasto de todo o contrato. Uma cobrança leva A a R$ 54.',
  'Refaça o total de A com uma mensalidade só e compare com o total de B.',
)
word(
  'i',
  29,
  3,
  'A CVM supervisiona o mercado de valores mobiliários. O Banco Central fiscaliza os bancos.',
  'Releia no caderno o campo de cada órgão. Qual deles cuida dos bancos?',
)
word(
  'i',
  33,
  3,
  'A primeira série termina. A segunda completa 60 de 240.',
  'Depois de mais 12 pagamentos, quantos ficam em cada série? Uma delas pode acabar.',
)
// #41 R2: o que aparece depois da montagem já dizia a regra para 8,6% (a pergunta seguinte)
round(
  'i',
  41,
  2,
  'evidence',
  '70% de 8,5% dão 5,95% ao ano. Para depósitos novos, acima de 8,5% vale o adicional de 0,5% ao mês.',
  '70% de 8,5% dão 5,95% ao ano. Para depósitos novos, a regra muda quando a meta passa de 8,5% ao ano.',
)
cue(
  'i',
  43,
  2,
  'Cada R$ 100 a mais no início diminui em R$ 10 o aporte de cada um dos dez meses.',
  'Com R$ 300 guardados, quanto falta para a meta? Divida pelo mesmo prazo.',
)
word(
  'i',
  43,
  3,
  'Seis depósitos de R$ 166,66 deixam quatro centavos faltando. Arredonde para cima.',
  'Divida o que falta por seis. Se a conta não fechar em centavos, confira se os seis depósitos completam a meta.',
)
word(
  'i',
  44,
  3,
  'Se a base ficar fixa, cada um dos seis meses acrescenta R$ 10.',
  'Quanto cada mês teria de render para o total ser R$ 1.060? Que regra faz isso acontecer?',
)
// #45: a dica da montagem era a alternativa certa da justificativa da R2
for (const r of [1, 2])
  hint(
    'i',
    45,
    r,
    'Divida o fator do saldo pelo dos preços. Subtraia 1 e converta para porcentagem.',
    'Ajuste os dois dados do enunciado e observe os fatores acumulados na tela.',
  )
word(
  'i',
  45,
  3,
  'Divida o fator do saldo pelo fator dos preços. Fatores iguais dão razão 1.',
  'Se o saldo e os preços sobem igual, quantas cestas o saldo compra no fim?',
)
cue(
  'i',
  47,
  2,
  'Apenas 10 g além da capacidade de três pacotes exigem mais um pacote.',
  'Três pacotes ainda bastam para 2.260 g? Refaça o total com o frete uma vez.',
)
word(
  'i',
  47,
  3,
  'Cada pacote daria 675 g úteis. Três forneceriam 2.025 g.',
  'Com a perda, quantos gramas úteis cada pacote entrega? Some pacote a pacote até passar de 2.200 g.',
)
word(
  'i',
  48,
  3,
  'O ganho necessário é de R$ 300 sobre R$ 1.200. A base da recuperação é menor.',
  'A recuperação parte de qual preço? Compare os R$ 300 com esse preço.',
)

// ----- Avançado (2ª lâmpada da montagem = words[1])
for (const r of [1, 2])
  hint(
    'a',
    1,
    r,
    'Troque duas notas de R$ 10 por uma de R$ 20 e compare as somas.',
    'Compare uma nota de R$ 20 com duas de R$ 10. O que muda na quantidade e o que fica igual no valor?',
  )
word(
  'a',
  1,
  2,
  'Troque duas notas de R$ 10 por uma de R$ 20 e compare as somas.',
  'Exemplo: uma nota de R$ 10 e duas de R$ 5 têm o mesmo valor, com quantidades diferentes.',
)
cue(
  'a',
  3,
  2,
  'Separados custam R$ 110. Juntos custam R$ 105.',
  'Some quanto custariam os dois itens comprados separados e compare com o conjunto.',
)
word(
  'a',
  4,
  1,
  'Depois do compromisso restam 260. A nova compra supera esse valor em 5.',
  'Dinheiro comprometido já tem destino: ele não pode pagar a compra nova.',
)
word(
  'a',
  5,
  1,
  'O pacote custa 69, que é maior que 35. A necessidade é de apenas uma unidade.',
  'O menor preço por peça nem sempre é o menor gasto: depende de quantas peças você vai usar.',
)
cue(
  'a',
  5,
  2,
  'R$ 79 menos R$ 40 deixam R$ 39 disponíveis.',
  'Compare o que sai do caixa nas duas compras, lembrando que só uma peça tem uso.',
)
cue(
  'a',
  6,
  2,
  'Quatro aportes deixam R$ 120. O quinto leva a R$ 145, com R$ 10 de sobra.',
  'Conte rodada a rodada a partir dos R$ 20 até passar de R$ 135.',
)
cue(
  'a',
  7,
  2,
  'O dobro da base pede metade da taxa para manter a quantidade.',
  'Quanto são 60 peças em cada coleção, em porcentagem do total dela?',
)
// #9 e #10: a dica, o exemplo do caderno e o treino eram a operação da alternativa certa
for (const r of [1, 2]) {
  hint(
    'a',
    9,
    r,
    'Três juros de 10% da mesma base dão fator 1,30.',
    'Nos juros simples, cada mês soma 10% da mesma base. Teste capitais e compare com o saldo.',
  )
  round(
    'a',
    9,
    r,
    'training.q',
    'Exemplo de treino. Três juros de 10% da mesma base dão fator 1,30.',
    'Exemplo de treino. Veja como o saldo muda quando o capital muda.',
  )
  hint(
    'a',
    10,
    r,
    'Divida o saldo por 1,10 para voltar cada mês.',
    'Nos juros compostos, cada mês multiplica o saldo do mês anterior. Teste capitais e compare com o saldo.',
  )
  round(
    'a',
    10,
    r,
    'training.q',
    'Exemplo de treino. Divida o saldo por 1,10 para voltar cada mês.',
    'Exemplo de treino. Veja como o saldo muda quando o capital muda.',
  )
}
word(
  'a',
  9,
  2,
  'Três juros de 10% da mesma base dão fator 1,30.',
  'Exemplo: R$ 50 a 10% ao mês, juros simples, por dois meses, viram R$ 60.',
)
cue(
  'a',
  9,
  2,
  'O ganho é 30% da base inicial. O total é 1,30 vez essa base.',
  'Nos juros simples, a base não muda. Que número junta os três meses de juros numa conta só?',
)
word(
  'a',
  10,
  2,
  'Divida o saldo por 1,10 para voltar cada mês.',
  'Exemplo: R$ 50 a 10% ao mês, juros compostos, por dois meses, viram R$ 60,50.',
)
cue(
  'a',
  10,
  2,
  'Cada passo inverso desfaz um dos três fatores.',
  'Pense em quantos meses de juros entraram no saldo e no que cada mês fez com ele.',
)
cue(
  'a',
  11,
  2,
  'Com R$ 340, a opção à vista preserva a reserva e custa R$ 20 a menos no total.',
  'Refaça o caixa de hoje com R$ 340: reserve a conta de amanhã e teste o pagamento à vista.',
)
cue(
  'a',
  14,
  2,
  'O preço subiu 20% e o volume caiu 10%. O fator combinado é 1,20 × 0,90. A receita cresceu 8%.',
  'Compare quanto o preço subiu com quanto o volume caiu.',
)
hint(
  'a',
  18,
  3,
  '110% de uma taxa equivale a 1,10 vezes essa taxa.',
  'O percentual do contrato vale sobre a referência, não sobre o capital.',
)
word(
  'a',
  18,
  3,
  '110% de uma taxa equivale a 1,10 vezes essa taxa.',
  'O percentual do contrato vale sobre a referência, não sobre o capital. Use a nova referência.',
)
// #25: a dica da montagem era a conta da alternativa certa ((112 ÷ 106 − 1) × 100)
for (const r of [1, 2]) {
  hint(
    'a',
    25,
    r,
    'Divida o saldo final pelo preço da cesta. Subtraia 1 e multiplique por 100.',
    'Reconstrua os dois valores do enunciado e veja quantas cestas o saldo compra.',
  )
  round(
    'a',
    25,
    r,
    'training.q',
    'Exemplo de treino. Divida o saldo final pelo preço da cesta. Subtraia 1 e multiplique por 100.',
    'Exemplo de treino. Veja quantas cestas o saldo compra em cada montagem.',
  )
}
cue(
  'a',
  25,
  2,
  'O saldo compra cerca de 1,0566 cesta. O ganho real é 5,66%.',
  'Quantas cestas novas o saldo compra? Transforme isso em porcentagem de ganho.',
)
cue(
  'a',
  26,
  2,
  'Com 10% ao mês, R$ 100 passam a R$ 110 no primeiro mês e a R$ 121 no segundo.',
  'Leve os R$ 100 de A até a data de B, um mês de cada vez.',
)
// #31: a definição e a lâmpada falavam do ciclo da poupança, outro assunto (o jogo é aporte e rendimento)
word(
  'a',
  31,
  1,
  'Poder retirar não significa receber integralmente um ciclo ainda não encerrado.',
  'Um saldo pode crescer por dinheiro novo ou por rendimento. São coisas diferentes.',
)
cue(
  'a',
  31,
  2,
  'Poder retirar não significa receber integralmente um ciclo ainda não encerrado.',
  'Separe o que entrou de fora do que a aplicação gerou.',
)
// #32 e #38 R2: a lâmpada repetia a definição do caderno, sem relação com a pergunta
cue(
  'a',
  32,
  2,
  'Selic acompanha uma referência de juros. Prefixado tem taxa definida. IPCA+ combina inflação e taxa.',
  'Separe a regra que vale até o vencimento do preço que alguém paga hoje.',
)
cue(
  'a',
  37,
  2,
  'R$ 300 mil menos o limite de R$ 250 mil.',
  'No mesmo grupo, os saldos se somam antes do teto. Compare essa soma com o limite.',
)
cue(
  'a',
  38,
  2,
  'FII se liga a ativos imobiliários. Fiagro, às cadeias do agronegócio.',
  'Um recibo mostra o que já aconteceu. O que ele diz sobre os próximos meses?',
)
// #42: a definição (2ª lâmpada) fazia a conta da R1 e dava as duas frases certas da R3
word(
  'a',
  42,
  1,
  'R$ 1.000.000 − R$ 900.000 = R$ 100.000. No modelo, esse saldo da janela é menor que o teto ordinário. Não transfira o resultado para uma situação real sem conferir todos os requisitos.',
  'O FGC tem dois limites ao mesmo tempo: o teto ordinário por grupo e o teto global da janela de quatro anos. Vale o que estiver mais apertado.',
)
// #43: a dica dava o valor livre já calculado (R$ 400 e R$ 570)
for (const [r, livre] of [
  [1, 400],
  [2, 570],
] as const) {
  hint(
    'a',
    43,
    r,
    `Divida o que falta pelo prazo. A soma de lazer e aporte não pode exceder R$ ${livre}.`,
    'Divida o que falta pelo prazo. Lazer e aporte juntos não podem passar do que sobra depois dos compromissos.',
  )
  round(
    'a',
    43,
    r,
    'training.q',
    `Exemplo de treino. Divida o que falta pelo prazo. A soma de lazer e aporte não pode exceder R$ ${livre}.`,
    'Exemplo de treino. Veja como lazer e aporte dividem o que sobra no mês.',
  )
}
word(
  'a',
  43,
  2,
  'Divida o que falta pelo prazo. A soma de lazer e aporte não pode exceder R$ 400.',
  'Divida o que falta pelo prazo. Lazer e aporte juntos não podem passar do que sobra depois dos compromissos.',
)
cue(
  'a',
  48,
  2,
  'Multiplique 1,15 por 0,90. O resultado é 1,035.',
  'Aplique a queda sobre o valor depois da alta e compare com os R$ 1.500.',
)

const at = (doc: unknown, path: (string | number)[]) =>
  path.reduce<unknown>((v, k) => (v as Record<string | number, unknown>)?.[k], doc)
const seen = new Set<string>()
for (const e of edits) {
  const key = `${e.tier} ${e.path.join('/')}`
  if (seen.has(key)) throw new Error(`${e.id}: posição repetida no registro`)
  seen.add(key)
  const doc = scenes[e.tier]
  const now = at(doc, e.path)
  tally(`${e.tier} ${e.kind}`)
  if (same(now, e.neu)) {
    log.push(`${e.id} | já aplicado`)
    continue
  }
  if (!same(now, e.old))
    throw new Error(`${e.id}: esperava ${JSON.stringify(e.old)}, achei ${JSON.stringify(now)}`)
  const parent = at(doc, e.path.slice(0, -1)) as Record<string | number, unknown>
  parent[e.path.at(-1) as string | number] = e.neu
  log.push(`${e.id} | ${JSON.stringify(e.old)} -> ${JSON.stringify(e.neu)}`)
}
// A previsão nova do #11 tem outras opções: o gabarito acompanha.
{
  const s = answers.b[10]?.rounds[1]
  if (!s) throw new Error('b #11 R2 sem gabarito')
  const novo = {
    prediction: 'Sim',
    detail: 'Seis prestações de R$ 70 somam R$ 420, R$ 60 acima do preço à vista.',
  }
  for (const [k, v] of Object.entries(novo)) s[k] = v
}

// ---------- 3. REGRAS: duas dicas geradas por modelo, iguais em todos os níveis
// Bilhetes: "Bilhete 1 · <descrição>" era a descrição da ficha certa do primeiro bilhete.
// Fichas em linhas: "Compare as duas pistas. X / Y" (básico e intermediário) e "Procure nas fichas estes
// critérios. X e Y" (avançado) listavam as descrições na ordem das linhas, isto é, a resposta, quando as
// fichas já estavam nessa ordem.
const LINK_H =
  'Leia um bilhete de cada vez e pergunte do que ele fala. Depois procure a ficha com essa descrição.'
const PAIR_H = 'Leia a pergunta de cada linha e confira qual ficha responde a ela.'
for (const t of ['b', 'i', 'a'] as Tier[])
  for (const [g, game] of scenes[t].entries())
    for (const [r, m] of game.rounds.entries()) {
      const accepted = (answers[t][g]?.rounds[r]?.accepted as number[][])[0] ?? []
      const id = `${t} #${g + 1} R${r + 1} h`
      if (m.kind === 'link') {
        tally(`${t} regra do bilhete`)
        if (m.h === LINK_H) continue
        const old = `Bilhete 1 · ${m.rows?.[accepted[0] ?? 0]?.[2]}.`
        if (m.h !== old) throw new Error(`${id}: esperava "${old}", achei "${m.h}"`)
        m.h = LINK_H
        log.push(`${id} | ${old} -> ${LINK_H}`)
      }
      if (m.kind === 'pair') {
        tally(`${t} regra das fichas`)
        if (m.h === PAIR_H) continue
        if (!/^(Compare as duas pistas\.|Procure nas fichas estes critérios\.)/.test(m.h))
          throw new Error(`${id}: dica fora do modelo: "${m.h}"`)
        log.push(`${id} | ${m.h} -> ${PAIR_H}`)
        m.h = PAIR_H
      }
    }

// Textos antigos que continuam em outros lugares do mesmo nível (o gabarito só aparece depois de acertar).
const leaves = (v: unknown, path: string[] = [], out: [string, string][] = []) => {
  if (typeof v === 'string') out.push([path.join('/'), v])
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) leaves(x, [...path, k], out)
  return out
}
const kept: string[] = []
for (const e of edits)
  if (typeof e.old === 'string')
    for (const [p, s] of leaves(scenes[e.tier]))
      if (s === e.old) kept.push(`${names[e.tier][0]} ${p} | mantido: ${e.old}`)

// Grava (JSON do jeito do Biome).
const biome = `${root}node_modules/@biomejs/biome/bin/biome`
function save(name: string, doc: unknown) {
  const path = `${dir + name}.json`
  const out = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
    stdin: new TextEncoder().encode(`${JSON.stringify(doc, null, 2)}\n`),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (out.exitCode) throw new Error(out.stderr.toString())
  const text = out.stdout.toString()
  if (text !== readFileSync(path, 'utf8')) {
    if (!dry) writeFileSync(path, text)
    return true
  }
  return false
}
const written: string[] = []
for (const t of ['b', 'i', 'a'] as Tier[]) {
  if (save(names[t][0], scenes[t])) written.push(names[t][0])
  if (save(names[t][1], answers[t])) written.push(names[t][1])
}
console.log(log.join('\n'))
console.log(`\n${kept.length} textos antigos que continuam em outros lugares do mesmo nível:`)
console.log(kept.join('\n'))
console.log('\nPor nível e tipo:', JSON.stringify(count))
console.log(
  `${casos.length} casos e ${edits.length} trocas de texto; ${written.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${written.join(', ')}`,
)
