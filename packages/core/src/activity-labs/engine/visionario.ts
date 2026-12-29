// Rubricas e avaliação dos casos próprios da Matemática do Visionário. As regras estão em
// `client/visionario.ts`.
import {
  casoDoVisionario,
  cenaDoVisionario,
  lerComoVisionario,
  linhaDoVisionario,
  resumoDoVisionario,
} from '../client/visionario'
import { advancedSequenceSchema } from './algebra/advanced-sequences'
import {
  choiceAssessment,
  decimal,
  fraction,
  numberAssessment,
  roundedAssessment,
} from './reasoning/common'
import { type ProbabilityState, parseProbability, probabilityModel } from './reasoning/probability'
import type { ToolActivity, ToolAssessment, ToolLaunch, ToolModule } from './types'

const rubricas: Readonly<Record<string, readonly [string[], string[]]>> = {
  justificar: [
    [
      'Você escreveu a divisão com o quociente e o resto?',
      'Você disse por que o resto é só um número?',
      'Você explicou por que trocou x por 2?',
    ],
    [
      'Você escreveu a divisão com o quociente e o resto?',
      'Você mostrou que P(3) é o resto?',
      'Você usou que P(3) é 0?',
    ],
  ],
  'base-e-passo': [
    [
      'Você mostrou que a regra vale para n = 1?',
      'Você supôs a regra só para n, e não para todos?',
      'Você mostrou que somar 2n + 1 leva ao caso seguinte?',
      'Você disse a partir de que n a regra vale?',
    ],
    [
      'Você mostrou que a regra vale para n = 1?',
      'Você supôs a regra só para n, e não para todos?',
      'Você mostrou que somar 2(n + 1) leva ao caso seguinte?',
      'Você disse a partir de que n a regra vale?',
    ],
  ],
  inducao: [
    [
      'Você mostrou que a regra vale para n = 1?',
      'Você somou n + 1 ao que já estava suposto?',
      'Você fez a conta até chegar a (n + 1)(n + 2)/2?',
    ],
    [
      'Você mostrou que a regra vale para n = 1?',
      'Você somou 2ⁿ⁺¹ ao que já estava suposto?',
      'Você disse por que duas vezes 2ⁿ⁺¹ é 2ⁿ⁺²?',
    ],
  ],
  'inducao-quadrados': [
    [
      'Você mostrou que a regra vale para n = 1?',
      'Você supôs a regra só para n?',
      'Você somou (n + 1)² ao que já estava suposto?',
      'Você mostrou como a conta chega à regra de n + 1?',
    ],
    [
      'Você mostrou que a regra vale para n = 1?',
      'Você supôs a regra só para n?',
      'Você somou (n + 1)³ ao que já estava suposto?',
      'Você mostrou como a conta chega à regra de n + 1?',
    ],
  ],
  'inducao-somas-desigualdades': [
    [
      'Você mostrou que a regra vale para n = 1?',
      'Você supôs a regra só para n?',
      'Você achou n³ + 2n dentro da conta do caso seguinte?',
      'Você disse por que a soma dos dois pedaços se divide por 3?',
    ],
    [
      'Você mostrou que a regra vale para n = 1?',
      'Você supôs a regra só para n?',
      'Você disse por que pode multiplicar os dois lados por 2?',
      'Você comparou 2n + 2 com n + 2?',
      'Você chegou à regra de n + 1?',
    ],
  ],
  'argumento-completo': [
    [
      'Você usou uma letra para um inteiro qualquer, e não um número só?',
      'Você falou do caso par e do caso ímpar?',
      'Você disse por que um fator par já basta?',
    ],
    [
      'Você escreveu o ímpar com uma letra, como 2k + 1?',
      'Você abriu o quadrado inteiro?',
      'Você disse por que par mais 1 é ímpar?',
    ],
  ],
  'casos-e-absurdo': [
    [
      'Você começou supondo que a menor fração existe?',
      'Você mostrou outra fração positiva, menor que ela?',
      'Você disse por que isso derruba a suposição?',
    ],
    [
      'Você começou supondo que a soma é uma fração?',
      'Você deixou o √2 sozinho num dos lados?',
      'Você disse por que isso derruba a suposição?',
    ],
  ],
  'escrever-prova': [
    [
      'Você usou uma letra para um inteiro qualquer?',
      'Você falou do caso par e do caso ímpar?',
      'Você disse por que não falta nenhum caso?',
    ],
    [
      'Você separou os dois restos possíveis de n?',
      'Você abriu os dois quadrados?',
      'Você disse por que não falta nenhum caso?',
    ],
  ],
  'revisar-prova': [
    [
      'Você apontou a linha que divide por a − b?',
      'Você disse quanto vale a − b nesta conta?',
      'Você disse por que não dá para dividir por esse número?',
    ],
    [
      'Você apontou a linha que divide por a − b?',
      'Você disse quanto vale a − b nesta conta?',
      'Você disse por que não dá para dividir por esse número?',
    ],
  ],
  'provas-geometricas': [
    [
      'Você traçou a reta paralela ao lado BC?',
      'Você disse por que os ângulos de B e de C aparecem em A?',
      'Você explicou para qualquer triângulo, e não para um só?',
    ],
    [
      'Você ligou C ao centro do círculo?',
      'Você disse por que os lados OA, OB e OC são iguais?',
      'Você somou os ângulos do triângulo grande?',
    ],
  ],
  prova: [
    [
      'Você calculou quanto se anda de A até M?',
      'Você comparou com o caminho de M até B?',
      'Você disse que M está na mesma reta de A e B?',
    ],
    [
      'Você calculou o caminho de M até N?',
      'Você comparou com o caminho de Q até P?',
      'Você disse por que isso faz um paralelogramo?',
    ],
  ],
}
/** A cena da prova com a rubrica, que só existe deste lado. */
export function provaDoVisionario(launch: ToolLaunch) {
  const cena = cenaDoVisionario(launch)
  const rubric = rubricas[launch.mode]?.[launch.variant]
  return cena && rubric && { ...cena, rubric }
}

function atividade(launch: ToolLaunch, daFonte: ToolActivity): ToolActivity {
  const prova = provaDoVisionario(launch)
  if (prova)
    return {
      ...daFonte,
      prompt: `${prova.claim} ${prova.givenSteps ? 'Qual é a primeira linha errada? Marque e explique.' : 'Ponha as ideias em ordem e explique.'}`,
    }
  const caso = casoDoVisionario(launch)
  if (!caso) return daFonte
  return {
    ...daFonte,
    prompt: caso.pergunta,
    answerLabel: caso.resposta,
    choices: caso.choices && [...caso.choices],
    ...(launch.family === 'L09' ? { initialState: { kind: 'hanoi', disks: 2, moves: [] } } : {}),
  }
}

const LINHAS = [
  { p: true, q: true, quem: 'Ninguém' },
  { p: true, q: false, quem: 'Só Júlio' },
  { p: false, q: true, quem: 'Só Helena' },
  { p: false, q: false, quem: 'Os dois' },
] as const

/** O prêmio que zera o ganho médio. Sem chance de ganhar, nenhum prêmio serve. */
function premioJusto(launch: ToolLaunch, estado: ProbabilityState) {
  const { probability } = probabilityModel(launch, estado)
  return probability > 0 ? estado.ticketCents / probability / 100 : null
}

function avaliacao(
  launch: ToolLaunch,
  estado: Record<string, unknown>,
  resposta: string,
  summary: string,
): ToolAssessment {
  if (launch.family === 'L09') {
    const torre = advancedSequenceSchema.parse(estado)
    if (torre.kind !== 'hanoi') throw new Error('Esta montagem pertence a outro tipo de sequência.')
    const total = 3 ** torre.disks - 1
    const menores = 3 ** (torre.disks - 1) - 1
    return numberAssessment(
      resposta,
      total,
      summary,
      `${
        menores
          ? `Os menores atravessam a torre três vezes, com ${menores} movimentos em cada uma, e o maior anda duas vezes: 3 × ${menores} + 2 = ${total}.`
          : 'O disco passa pela haste do meio: são 2 movimentos.'
      } Com n discos, são 3ⁿ − 1.`,
    )
  }
  if (launch.family === 'L13') {
    const urna = parseProbability(launch, estado)
    const { favorable, total, probability } = probabilityModel(launch, urna)
    if (launch.mode === 'uniao-complemento-independencia')
      return numberAssessment(
        resposta,
        probability,
        summary,
        `Some as chances de duas vermelhas e de duas azuis: ${favorable} casos em ${total}, ou ${fraction(favorable, total)}.`,
        0.000001,
        'ratio',
      )
    const premio = premioJusto(launch, urna)
    if (premio === null)
      return {
        correct: false,
        message: 'Nesta urna nunca saem duas vermelhas. Ponha mais uma ficha vermelha.',
        summary,
      }
    return roundedAssessment(
      resposta,
      premio,
      summary,
      `A chance de ganhar é ${fraction(favorable, total)}. O prêmio vezes essa chance precisa dar ${decimal(urna.ticketCents / 100)}: divida e chegue a ${decimal(premio)} reais.`,
      2,
      'money',
    )
  }
  if (launch.mode === 'auto-referencia')
    return numberAssessment(
      resposta,
      LINHAS.filter(({ p, q }) => linhaDoVisionario(launch, p, q)).length,
      summary,
      'Quem fala a verdade e quem mente dizem a mesma frase, “eu sempre falo a verdade”. Só a fala de Júlio decide: um dos dois mente, e pode ser qualquer um.',
    )
  const { p, q } = estado
  const vale = linhaDoVisionario(launch, p === true, q === true)
  if (launch.mode === 'validade-falacias')
    return vale
      ? {
          correct: false,
          message: 'Nesta linha a frase dá verdadeiro. Procure uma linha em que ela dá falso.',
          summary,
        }
      : choiceAssessment(
          resposta,
          'Falso',
          summary,
          'Com P e Q verdadeiros, o começo vale e “não Q” é falso. O “ou” não impede que as duas valham.',
        )
  if (!vale)
    return {
      correct: false,
      message: 'Nesta linha uma das falas não combina com quem falou. Procure outra linha.',
      summary,
    }
  return choiceAssessment(
    resposta,
    LINHAS.find((linha) => linha.p === p && linha.q === q)?.quem ?? '',
    summary,
    'Se Helena falasse a verdade, Júlio também falaria, e “só um mente” seria falso. Então os dois mentem.',
  )
}

/** Acrescenta os casos próprios à ferramenta da fonte, sem mudar os outros anos. */
export function comCasosDoVisionario(ferramenta: ToolModule): ToolModule {
  const parse: ToolModule['parse'] = (launch, raw) => lerComoVisionario(ferramenta, launch, raw)
  const summarize: ToolModule['summarize'] = (launch, raw) =>
    resumoDoVisionario(launch, ferramenta.summarize(launch, parse(launch, raw)))
  return {
    ...ferramenta,
    activity: (launch) => atividade(launch, ferramenta.activity(launch)),
    parse,
    summarize,
    assess: (launch, raw, resposta) =>
      casoDoVisionario(launch)
        ? avaliacao(launch, parse(launch, raw), resposta, summarize(launch, raw))
        : ferramenta.assess(launch, raw, resposta),
  }
}
