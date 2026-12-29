import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  type RecordActivityInteractionCommand,
  type SubmitActivityInteractionsCommand,
} from '@sistemazero/core/activity-attempts'
import {
  type ActivityInteractionDefinition,
  type ActivityInteractionSupport,
  justificationPartsAnswer,
  mergeActivityInteractionSupport,
} from '@sistemazero/core/activity-interactions'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import {
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import { materializeActivityManifestContent } from '@sistemazero/core/activity-manifests'
import { ActivityRequestError } from '../../src/components/activity-library/activity-player-api'

/**
 * O simulado (do Explorador ao Realizador) em memória, com as regras do Members para a prova (modo avaliação):
 * salvar não tem resultado; entregar fica "pendente" sem retorno; encerrar exige todas
 * entregues e só então devolve o resultado, o porquê e o `assessmentReview`. Serve ao teste de
 * DOM do player e à prévia local do Kids (nada sai da máquina).
 */

const PASTA = resolve(
  import.meta.dir,
  '../../../../docs/aulas-interativas/explorador/matematica-olimpica/simulados/importacao',
)
const PASTA_DO_CONSTRUTOR = resolve(
  import.meta.dir,
  '../../../../docs/aulas-interativas/construtor/matematica-olimpica/simulados/importacao',
)
export const PROVAS_DO_SIMULADO = [
  'mirim-1-fase-1',
  'mirim-1-fase-2',
  'adaptado-canguru-p',
] as const
/** As provas do Construtor, com o prefixo da faixa (`construtor/mirim-2-fase-1`). */
export const PROVAS_DO_CONSTRUTOR = [
  'construtor/mirim-2-fase-1',
  'construtor/mirim-2-fase-2',
  'construtor/canguru-p',
  'construtor/adaptado-canguru-e',
] as const
const PASTA_DO_INVENTOR = resolve(
  import.meta.dir,
  '../../../../docs/aulas-interativas/inventor/matematica-olimpica/simulados/importacao',
)
/** As provas do Inventor, com o prefixo da faixa (`inventor/obmep-1-fase-1`). */
export const PROVAS_DO_INVENTOR = [
  'inventor/obmep-1-fase-1',
  'inventor/obmep-1-fase-2',
  'inventor/canguru-e',
  'inventor/adaptado-canguru-b',
] as const

const PASTA_DO_ARQUITETO = resolve(
  import.meta.dir,
  '../../../../docs/aulas-interativas/arquiteto/matematica-olimpica/simulados/importacao',
)
/** As provas do Arquiteto, com o prefixo da faixa (`arquiteto/obmep-2-fase-1`). */
export const PROVAS_DO_ARQUITETO = [
  'arquiteto/obmep-2-fase-1',
  'arquiteto/obmep-2-fase-2',
  'arquiteto/canguru-b',
  'arquiteto/canguru-c',
] as const

const PASTA_DO_VISIONARIO = resolve(
  import.meta.dir,
  '../../../../docs/aulas-interativas/visionario/matematica-olimpica/simulados/importacao',
)
/** As provas do Visionário, com o prefixo da faixa (`visionario/obmep-3-fase-1`). */
export const PROVAS_DO_VISIONARIO = [
  'visionario/obmep-3-fase-1',
  'visionario/obmep-3-fase-2',
  'visionario/canguru-j',
  'visionario/canguru-s',
] as const

const PASTA_DO_REALIZADOR = resolve(
  import.meta.dir,
  '../../../../docs/aulas-interativas/realizador/matematica-olimpica/simulados/importacao',
)
/** As provas do Realizador, com o prefixo da faixa (`realizador/intermediaria`). */
export const PROVAS_DO_REALIZADOR = [
  'realizador/base',
  'realizador/intermediaria',
  'realizador/aberta',
  'realizador/olimpica-obmep-3-fase-1',
  'realizador/olimpica-obmep-3-fase-2',
  'realizador/olimpica-canguru-s',
] as const

/** O arquivo da versão vigente, como o gerador do Construtor escreve em `composicao.json`. */
function arquivoVigenteDoConstrutor(prova: string): string {
  const composicao = JSON.parse(
    readFileSync(resolve(PASTA_DO_CONSTRUTOR, '../composicao.json'), 'utf8'),
  ) as ReadonlyArray<{ arquivos: readonly string[] }>
  const arquivos = composicao.flatMap((item) => item.arquivos)
  return arquivos.find((arquivo) => arquivo.startsWith(`${prova}.v`)) ?? `${prova}.json`
}

/**
 * O caminho do manifesto vigente da prova, se existir. As do
 * Construtor vêm com o prefixo `construtor/`.
 */
export function manifestoDoSimulado(prova: string): string | null {
  const construtor = (PROVAS_DO_CONSTRUTOR as readonly string[]).includes(prova)
  const inventor = (PROVAS_DO_INVENTOR as readonly string[]).includes(prova)
  const arquiteto = (PROVAS_DO_ARQUITETO as readonly string[]).includes(prova)
  const visionario = (PROVAS_DO_VISIONARIO as readonly string[]).includes(prova)
  if ((PROVAS_DO_REALIZADOR as readonly string[]).includes(prova)) {
    // O gerador do Realizador escreve `importacao/<prova>.json` (já no formato novo).
    const nome = prova.slice('realizador/'.length)
    const caminho = [`${nome}.v2.json`, `${nome}.json`]
      .map((arquivo) => resolve(PASTA_DO_REALIZADOR, arquivo))
      .find((c) => existsSync(c))
    return caminho ?? null
  }
  if (visionario) {
    const caminho = resolve(PASTA_DO_VISIONARIO, `${prova.slice('visionario/'.length)}.v2.json`)
    return existsSync(caminho) ? caminho : null
  }
  if (
    !construtor &&
    !inventor &&
    !arquiteto &&
    !(PROVAS_DO_SIMULADO as readonly string[]).includes(prova)
  )
    return null
  const caminho = construtor
    ? resolve(PASTA_DO_CONSTRUTOR, arquivoVigenteDoConstrutor(prova.slice('construtor/'.length)))
    : inventor
      ? resolve(PASTA_DO_INVENTOR, `${prova.slice('inventor/'.length)}.v2.json`)
      : arquiteto
        ? resolve(PASTA_DO_ARQUITETO, `${prova.slice('arquiteto/'.length)}.v2.json`)
        : resolve(PASTA, `${prova}.v2.json`)
  return existsSync(caminho) ? caminho : null
}

/** A prova publicada, materializada do manifesto como o importador faz. */
export function simuladoPublicado(prova = 'mirim-1-fase-1'): ActivityPublicationContent {
  const caminho = manifestoDoSimulado(prova)
  if (!caminho) throw new Error(`Prova sem manifesto v2: ${prova}`)
  const manifesto = JSON.parse(readFileSync(caminho, 'utf8')) as {
    activities: [{ content: unknown }]
  }
  return ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(manifesto.activities[0].content as never, () =>
      randomUUID(),
    ),
  )
}

/**
 * Uma prova pequena do Construtor para os testes (enquanto as provas v2 não existem): seis
 * questões em três trechos de duas, quatro de escolha e duas de número (a 2 sem unidade, resposta
 * 55; a 5 em "cm", resposta 12), com figura e as aulas do Construtor. Sai do manifesto de hoje
 * (`importacao/mirim-2-fase-1.json`), só trocando as questões.
 */
export function simuladoDoConstrutorDeTeste(): ActivityPublicationContent {
  const manifesto = JSON.parse(
    readFileSync(resolve(PASTA_DO_CONSTRUTOR, 'mirim-2-fase-1.json'), 'utf8'),
  ) as {
    activities: [
      {
        content: {
          criteria: Record<string, unknown>[]
          objectives: Record<string, unknown>[]
          learning: Record<string, unknown>
          variants: [{ steps: Record<string, unknown>[] } & Record<string, unknown>]
        } & Record<string, unknown>
      },
    ]
  }
  const content = manifesto.activities[0].content
  const variante = content.variants[0]
  const figura = {
    kind: 'explorador',
    title: 'Quadrados, barras e pontos',
    description: 'Cinco quadrados de 100, quatro barras de 10 e dois pontos de 1.',
    desenho: 'centenas',
    valores: { centenas: 5, dezenas: 4, unidades: 2 },
  }
  const questoes = [
    { tema: 'O número escondido', aula: 17 },
    {
      tema: 'Escolher a operação e conferir',
      aula: 18,
      numero: {
        prompt:
          'A Bia tem 3 caixas com 24 figurinhas em cada uma. Ela deu 17 para o irmão. Com quantas ficou?',
        value: 55,
        misreads: [{ value: 89, feedback: 'Somou as 17 em vez de tirar.' }],
        explanation: 'Três caixas de 24 dão 72 figurinhas; tirando 17, ficam 55.',
      },
    },
    { tema: 'Contorno e superfície', aula: 8 },
    { tema: 'Grupos com interseção', aula: 16 },
    {
      tema: 'A unidade de medida importa',
      aula: 22,
      numero: {
        prompt: 'A régua começa no 3 e o lápis vai até o 15. Quantos centímetros tem o lápis?',
        value: 12,
        unit: 'cm',
        misreads: [{ value: 15, feedback: 'Leu o fim da régua sem descontar o começo.' }],
        explanation: 'Do 3 ao 15 são 12 centímetros: conte os espaços, não as marcas.',
      },
    },
    { tema: 'Contar sem repetir', aula: 1 },
  ]
  const chave = (i: number) => `questao-${String(i + 1).padStart(2, '0')}`
  const steps = questoes.map((q, i) => {
    const base = variante.steps[i] as {
      workspace: { interaction: Record<string, unknown> }
      learning: Record<string, unknown>
    } & Record<string, unknown>
    const interaction = q.numero
      ? {
          version: 1,
          prompt: q.numero.prompt,
          hints: [],
          kind: 'numeric',
          config: {
            answerLabel: 'Resposta',
            acceptedForms: ['integer'],
            ...(q.numero.unit ? { unit: { symbol: q.numero.unit } } : {}),
          },
          solution: {
            value: q.numero.value,
            tolerance: 0,
            misreads: q.numero.misreads,
            explanation: q.numero.explanation,
          },
          figure: figura,
        }
      : { ...base.workspace.interaction, hints: [], figure: figura }
    return {
      ...base,
      key: chave(i),
      criterionKeys: [chave(i)],
      workspace: { kind: 'interactive', interaction },
      learning: {
        ...base.learning,
        skillKey: `construtor-aula-${String(q.aula).padStart(2, '0')}`,
      },
    }
  })
  const criterio = content.criteria[0] ?? {}
  const modificado = {
    ...content,
    criteria: questoes.map((q, i) => ({
      ...criterio,
      key: chave(i),
      statement: `Questão ${i + 1}: ${q.tema}.`,
    })),
    objectives: content.objectives.map((o) => ({
      ...o,
      criterionKeys: questoes.map((_, i) => chave(i)),
    })),
    learning: {
      ...content.learning,
      skillKeys: [...new Set(steps.map((s) => s.learning.skillKey as string))].sort(),
    },
    variants: [{ ...variante, estimatedMinutes: 60, steps }],
  }
  return ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(modificado as never, () => randomUUID()),
  )
}

/**
 * Uma prova pequena do Inventor para os testes e a prévia (`inventor/exemplo`): nove passos em
 * três trechos de três. Trecho 1: escolha (com "Em símbolos"), número (resposta 68, "reais") e
 * escolha; trecho 2: a questão em itens (a: 10 cadeiras; b: 19 mesas; c explicado, com a
 * resposta-modelo e a rubrica); trecho 3: escolha, número (resposta 12) e escolha. Sai do
 * manifesto v2 da 1ª fase da OBMEP 1 do Inventor, só trocando os passos. Sete questões para a
 * criança (a em itens conta uma).
 */
export function simuladoDoInventorDeTeste(): ActivityPublicationContent {
  const manifesto = JSON.parse(
    readFileSync(resolve(PASTA_DO_INVENTOR, 'obmep-1-fase-1.v2.json'), 'utf8'),
  ) as {
    activities: [
      {
        content: {
          criteria: Record<string, unknown>[]
          objectives: Record<string, unknown>[]
          learning: Record<string, unknown>
          variants: [{ steps: Record<string, unknown>[] } & Record<string, unknown>]
        } & Record<string, unknown>
      },
    ]
  }
  const content = manifesto.activities[0].content
  const variante = content.variants[0]
  type Base = {
    workspace: { interaction: Record<string, unknown> & { figure: unknown } }
    learning: Record<string, unknown>
  } & Record<string, unknown>
  const base = (i: number) => variante.steps[i] as Base
  const figura = base(0).workspace.interaction.figure
  const numero = (prompt: string, value: number, unit: string | null, explanation: string) => ({
    version: 1,
    prompt,
    hints: [],
    kind: 'numeric',
    config: {
      answerLabel: 'Resposta',
      acceptedForms: ['integer'],
      ...(unit ? { unit: { symbol: unit } } : {}),
    },
    solution: {
      value,
      tolerance: 0,
      misreads: [{ value: value + 2, feedback: 'Contou duas a mais.' }],
      explanation,
    },
    figure: figura,
  })
  const contexto =
    'Mesas quadradas são juntadas em fila. Cada mesa tem uma cadeira em cima e uma embaixo, e há uma cadeira em cada ponta da fila.'
  /** `da`: a questão publicada de onde a interação veio, com o "Treinar" que ela mesma escreve. */
  const passos: {
    tema: string
    aula: number
    da?: number
    interaction: Record<string, unknown>
  }[] = [
    {
      tema: 'Comparar frações de um mesmo inteiro',
      aula: 2,
      da: 0,
      interaction: base(0).workspace.interaction,
    },
    {
      tema: 'Desconto em porcentagem',
      aula: 3,
      interaction: numero(
        'Uma camiseta custa 80 reais e tem 15% de desconto. Quanto ela custa na promoção?',
        68,
        'reais',
        '10% de 80 é 8 e 5% é 4: o desconto é 12. Fica 80 − 12 = 68.\n\nEm símbolos: 80 × 0,85 = 68',
      ),
    },
    { tema: 'Porcentagem', aula: 3, da: 1, interaction: base(1).workspace.interaction },
    {
      tema: 'Mesas em fila (item a)',
      aula: 9,
      interaction: numero(
        `${contexto}\n\na) Quantas cadeiras tem uma fila de 4 mesas?`,
        10,
        null,
        'Cada mesa põe 2 cadeiras e as pontas põem mais 2: 8 + 2 = 10.',
      ),
    },
    {
      tema: 'Mesas em fila (item b)',
      aula: 9,
      interaction: numero(
        `${contexto}\n\nb) Quantas mesas tem a fila com 40 cadeiras?`,
        19,
        null,
        'Tirando as 2 das pontas, sobram 38, e 38 ÷ 2 = 19 mesas.\n\nEm símbolos: 2 × 19 + 2 = 40',
      ),
    },
    {
      tema: 'Mesas em fila (item c)',
      aula: 9,
      interaction: {
        version: 1,
        prompt: `${contexto}\n\nc) Alguma fila acomoda exatamente 35 pessoas, sem sobrar cadeira? Explique como você sabe.`,
        hints: [],
        kind: 'justification',
        config: { answerLabel: 'Explique do seu jeito', maxLength: 600 },
        solution: {
          sampleResponse:
            'Não. As cadeiras vêm sempre de 2 em 2, então toda fila tem um número par de cadeiras. 35 é ímpar.',
          rubric: [
            '10 pontos: Responde que não e explica por que o total é sempre par.',
            '6 pontos: Mostra a lista passando de 34 para 36, sem dizer por que nunca dá ímpar.',
            '2 pontos: Responde só "não", sem mostrar como sabe.',
            '0 ponto: Em branco ou "sim".',
          ],
          explanation:
            'Não. As cadeiras vêm sempre de 2 em 2, então toda fila tem um número par de cadeiras. 35 é ímpar.\n\nEm símbolos: n mesas têm 2 × n + 2 cadeiras, um número par.',
        },
        figure: figura,
      },
    },
    { tema: 'Números negativos', aula: 21, da: 2, interaction: base(2).workspace.interaction },
    {
      tema: 'Medir com a régua',
      aula: 30,
      interaction: numero(
        'A régua começa no 3 e o lápis vai até o 15. Quantos centímetros tem o lápis?',
        12,
        'cm',
        'Do 3 ao 15 são 12 centímetros: conte os espaços, não as marcas.',
      ),
    },
    { tema: 'Coordenadas', aula: 10, da: 3, interaction: base(3).workspace.interaction },
  ]
  const chave = (i: number) => `questao-${String(i + 1).padStart(2, '0')}`
  const steps = passos.map((p, i) => ({
    ...base(i % 4),
    key: chave(i),
    title: `Questão ${i + 1}`,
    criterionKeys: [chave(i)],
    workspace: { kind: 'interactive', interaction: { ...p.interaction, hints: [] } },
    learning: {
      ...base(i % 4).learning,
      skillKey: `inventor-aula-${String(p.aula).padStart(2, '0')}`,
      sourceItemId: `exam.mo.teste.v2.${i + 1}`,
      // A questão escrita aqui não tem destino próprio: o "Treinar" dela sai da aula.
      problemFamilyKey:
        p.da === undefined ? 'simulado-inventor:teste' : base(p.da).learning.problemFamilyKey,
    },
  }))
  const criterio = content.criteria[0] ?? {}
  const modificado = {
    ...content,
    criteria: passos.map((p, i) => ({
      ...criterio,
      key: chave(i),
      statement: `Questão ${i + 1}: ${p.tema}.`,
    })),
    objectives: content.objectives.map((o) => ({
      ...o,
      criterionKeys: passos.map((_, i) => chave(i)),
    })),
    learning: {
      ...content.learning,
      skillKeys: [...new Set(steps.map((s) => s.learning.skillKey as string))].sort(),
    },
    variants: [{ ...variante, title: 'OBMEP 1 · teste', estimatedMinutes: 150, steps }],
  }
  return ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(modificado as never, () => randomUUID()),
  )
}

const TIPOS_DE_ENGANO = ['question', 'relation', 'cases', 'test'] as const

/**
 * Uma prova pequena do Arquiteto para os testes e a prévia (`arquiteto/exemplo`), enquanto as
 * provas v2 do Arquiteto não existem: a mesma forma da do Inventor (nove passos em três trechos de
 * três; a questão 4 em itens), na faixa Arquiteto e com o que a correção do Arquiteto traz: o tipo
 * do engano de cada errada (e dos erros típicos do número), o segundo caminho, o "E se…?" e, no
 * item c, as duas respostas para comparar. A questão 3 não tem o segundo caminho (a correção usa o
 * "Em símbolos" da explicação, se houver). `titulo` troca o nome da prova (o Canguru desconta).
 */
export function simuladoDoArquitetoDeTeste(
  opcoes: Readonly<{ titulo?: string }> = {},
): ActivityPublicationContent {
  const base = simuladoDoInventorDeTeste()
  const variante = base.variants[0]
  if (!variante) throw new Error('Prova sem variante.')
  const outro = (n: number) => ({
    label: n === 1 ? 'em símbolos' : 'pelo pior caso',
    text: `O segundo caminho da questão ${n}.`,
  })
  const eSe = (n: number) => ({
    prompt: `E se o número da questão ${n} dobrasse?`,
    answer: `A resposta da questão ${n} também dobra.`,
  })
  const steps = variante.steps.map((step, i) => {
    if (step.workspace.kind !== 'interactive') return step
    const interaction = step.workspace.interaction
    const n = i + 1
    const doArquiteto =
      interaction.kind === 'choice'
        ? {
            ...interaction,
            solution: {
              ...interaction.solution,
              errorKindByChoiceId: Object.fromEntries(
                ['a', 'b', 'c', 'd', 'e']
                  .filter((id) => id !== interaction.solution.answerId)
                  .map((id, k) => [id, TIPOS_DE_ENGANO[k % 4]]),
              ),
              ...(n === 3 ? {} : { alternatePath: outro(n) }),
              variation: eSe(n),
            },
          }
        : interaction.kind === 'numeric'
          ? {
              ...interaction,
              solution: {
                ...interaction.solution,
                misreads: interaction.solution.misreads.map((m) => ({ ...m, kind: 'cases' })),
                ...(step.title === 'Questão 2'
                  ? { alternatePath: outro(n), variation: eSe(n) }
                  : {}),
              },
            }
          : interaction.kind === 'justification'
            ? {
                ...interaction,
                solution: {
                  ...interaction.solution,
                  alternatePath: {
                    label: 'em símbolos',
                    text: 'n mesas têm 2 × n + 2 cadeiras: sempre par.',
                  },
                  variation: {
                    prompt: 'E se cada mesa tivesse 3 cadeiras?',
                    answer: 'Aí 35 pode dar: 3 × 11 + 2 = 35.',
                  },
                  comparison: {
                    answers: [
                      'Não. Fiz a lista: 34, 36, 38. O 35 ficou de fora.',
                      'Não. Cada mesa põe 2 cadeiras e as pontas mais 2: sempre par. Conferi: 4 mesas, 10.',
                    ],
                    better: 1,
                    why: 'A 2 cumpre os três critérios: responde, diz por que vale sempre e confere com um caso.',
                  },
                },
              }
            : interaction
    return {
      ...step,
      workspace: { kind: 'interactive' as const, interaction: doArquiteto },
      learning: step.learning
        ? {
            ...step.learning,
            skillKey: step.learning.skillKey?.replace('inventor-aula-', 'arquiteto-aula-') ?? null,
            problemFamilyKey: 'simulado-arquiteto:teste',
          }
        : step.learning,
    }
  })
  const record = base.record
    ? {
        ...base.record,
        ageBand: 'arquiteto' as const,
        levels: { from: 8, to: 9 },
        suggestedAges: { from: 13, to: 14 },
        pedagogicalClassifications: base.record.pedagogicalClassifications?.map((c) => ({
          ...c,
          ageBand: 'arquiteto' as const,
        })),
      }
    : base.record
  return ActivityPublicationContentSchema.parse({
    ...base,
    record,
    learning: base.learning
      ? {
          ...base.learning,
          skillKeys: base.learning.skillKeys?.map((k) =>
            k.replace('inventor-aula-', 'arquiteto-aula-'),
          ),
        }
      : base.learning,
    variants: [{ ...variante, title: opcoes.titulo ?? 'OBMEP 2 · teste', steps }],
  })
}

/** Os dados do vídeo da 2ª fase de teste (dias 0 a 16): seguem o modelo e depois desaceleram. */
const DADOS_DO_VIDEO = [
  100, 200, 400, 800, 1600, 3200, 6400, 12_800, 25_000, 48_000, 90_000, 150_000, 230_000, 310_000,
  380_000, 430_000, 460_000,
]

/**
 * Uma prova pequena do Visionário para os testes e a prévia (`visionario/exemplo`), enquanto as
 * provas v2 do Visionário não existem: a do Arquiteto (nove passos em três trechos de três; a
 * questão 4 em itens) na faixa Visionário, com o que a casca do Visionário pede: as faixas da
 * estimativa em todas as de escolha (a certa na faixa do meio), o Investigue na 1 (planos A e B) e
 * no item c (`model-vs-data`), e o item c com os rótulos das partes (`partPrompts`). `objetiva`
 * troca a questão em itens por três de escolha (o plano do dia só vale nas objetivas);
 * `titulo` troca o nome da prova.
 */
export function simuladoDoVisionarioDeTeste(
  opcoes: Readonly<{ titulo?: string; objetiva?: boolean }> = {},
): ActivityPublicationContent {
  const base = simuladoDoArquitetoDeTeste()
  const variante = base.variants[0]
  if (!variante) throw new Error('Prova sem variante.')
  const interacao = (i: number) => {
    const step = variante.steps[i]
    return step?.workspace.kind === 'interactive' ? step.workspace.interaction : null
  }
  // As questões de escolha que tomam o lugar da questão em itens (na prova objetiva).
  const trocas: Record<number, number> = { 3: 0, 4: 2, 5: 6 }
  const steps = variante.steps.map((step, i) => {
    if (step.workspace.kind !== 'interactive') return step
    const original =
      opcoes.objetiva && trocas[i] !== undefined
        ? (() => {
            const outra = interacao(trocas[i] as number)
            return outra ? { ...outra, prompt: `${outra.prompt} (questão ${i + 1})` } : null
          })()
        : step.workspace.interaction
    if (!original) return step
    const n = i + 1
    const doVisionario =
      original.kind === 'choice'
        ? {
            ...original,
            config: {
              ...original.config,
              estimate: { bands: ['bem pouco', 'perto do meio', 'muito'] as const },
            },
            solution: {
              ...original.solution,
              estimateBand: 1 as const,
              ...(n === 1
                ? {
                    investigate: {
                      kind: 'linear-vs-factor' as const,
                      label: 'meses',
                      min: 0,
                      max: 12,
                      value: 5,
                      params: {
                        start: 1000,
                        add: 300,
                        ratePercent: 20,
                        names: ['plano A', 'plano B'] as const,
                      },
                    },
                  }
                : {}),
            },
          }
        : original.kind === 'justification'
          ? {
              ...original,
              config: {
                ...original.config,
                partPrompts: [
                  {
                    label: 'O que o modelo prevê',
                    placeholder: 'Ex.: pelo modelo, passa de 200 milhões no dia …',
                  },
                  {
                    label: 'Por que deixa de valer',
                    placeholder: 'O que o modelo esquece sobre a situação real.',
                  },
                  {
                    label: 'O que eu mudaria',
                    placeholder: 'Um teto, um crescimento que desacelera, um dado a conferir…',
                  },
                ] as const,
              },
              solution: {
                ...original.solution,
                investigate: {
                  kind: 'model-vs-data' as const,
                  label: 'dia',
                  min: 0,
                  max: 24,
                  value: 12,
                  params: { start: 100, factor: 2, cap: 500_000, data: DADOS_DO_VIDEO },
                },
              },
            }
          : original
    return {
      ...step,
      workspace: { kind: 'interactive' as const, interaction: doVisionario },
      learning: step.learning
        ? {
            ...step.learning,
            skillKey:
              step.learning.skillKey?.replace('arquiteto-aula-', 'visionario-aula-') ?? null,
            problemFamilyKey: 'simulado-visionario:teste',
          }
        : step.learning,
    }
  })
  const record = base.record
    ? {
        ...base.record,
        ageBand: 'visionario' as const,
        levels: { from: 9, to: 9 },
        suggestedAges: { from: 15, to: 17 },
        pedagogicalClassifications: base.record.pedagogicalClassifications?.map((c) => ({
          ...c,
          ageBand: 'visionario' as const,
        })),
      }
    : base.record
  return ActivityPublicationContentSchema.parse({
    ...base,
    record,
    learning: base.learning
      ? {
          ...base.learning,
          skillKeys: base.learning.skillKeys?.map((k) =>
            k.replace('arquiteto-aula-', 'visionario-aula-'),
          ),
        }
      : base.learning,
    variants: [{ ...variante, title: opcoes.titulo ?? 'OBMEP 3 · teste', steps }],
  })
}

/**
 * Uma prova pequena do Realizador para os testes e a prévia (`realizador/exemplo`), enquanto as
 * provas v2 do Realizador não existem: as questões 1, 17 e 19 da prova intermediária do canvas
 * (`gen-real/questoes.py`), no formato do gerador (`tests/fixtures/realizador-intermediaria-exemplo.v2.json`,
 * família `simulado-realizador:intermediaria`, faixa `realizador`), com "Ler em partes"
 * (`config.readingParts`), "Onde isso aparece" (`solution.whereItAppears`), a estimativa e o
 * Investigue (a 17 com a regra dos 72, a 19 com os dois planos). `titulo` troca o nome da prova
 * (com "OBMEP" no título, ela vira a olímpica: a calculadora é uma escolha).
 */
export function simuladoDoRealizadorDeTeste(
  opcoes: Readonly<{ titulo?: string }> = {},
): ActivityPublicationContent {
  const manifesto = JSON.parse(
    readFileSync(
      resolve(import.meta.dir, '../fixtures/realizador-intermediaria-exemplo.v2.json'),
      'utf8',
    ),
  ) as { activities: [{ content: unknown }] }
  const publicacao = ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(manifesto.activities[0].content as never, () =>
      randomUUID(),
    ),
  )
  if (!opcoes.titulo) return publicacao
  const variante = publicacao.variants[0]
  if (!variante) throw new Error('Prova sem variante.')
  return ActivityPublicationContentSchema.parse({
    ...publicacao,
    variants: [{ ...variante, title: opcoes.titulo }],
  })
}

type Resposta = {
  state: Extract<
    RecordActivityInteractionCommand['state'],
    { kind: 'choice' | 'numeric' | 'justification' }
  >
  submitted: boolean
  recordedAt: string
  withSupport: boolean
  support?: ActivityInteractionSupport
}
export type Chamada = Readonly<{
  /** `submitAll`: a entrega. Uma linha por questão, todas com o mesmo `operationId`. */
  metodo: 'get' | 'interact' | 'submitAll' | 'complete' | 'pause' | 'resume'
  action?: 'save' | 'submit'
  stepId?: string
  choiceId?: string | null
  /** O número digitado (questão de número) ou o texto da explicada, e o branco delas. */
  answer?: string
  blank?: boolean
  /** A explicada: as chaves do desenho e da fala. */
  drawing?: string
  voice?: string
  /** A explicada do Arquiteto: as três partes e a nota que a criança se deu. */
  parts?: Readonly<{ claim: string; reason: string; check: string }>
  selfGrade?: number
  operationId?: string
  support?: ActivityInteractionSupport
}>

const IDS = {
  profile: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c02',
  activity: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c03',
  library: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c04',
  revision: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c05',
  family: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0b',
  license: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0c',
} as const

/**
 * Uma tentativa da prova. `respostas` (opcional) já entrega e encerra com essas respostas (a
 * escolha, ou o número na questão de número; `null` = em branco), para a prévia do resultado.
 * `falhar` derruba a próxima chamada desse método uma vez (rede caída).
 */
export function tentativaDoSimulado(
  publicacao: ActivityPublicationContent,
  opcoes: Readonly<{
    attemptId?: string
    respostas?: readonly (string | null)[]
    /** A forma da prova (padrão: a primeira). */
    variante?: number
  }> = {},
) {
  const variant = publicacao.variants[opcoes.variante ?? 0]
  if (!variant) throw new Error('Prova sem variante.')
  const content = toLearnerActivityContent(publicacao, variant.id)
  if (!content) throw new Error('Prova sem conteúdo da criança.')
  const definicoes = new Map<string, ActivityInteractionDefinition>(
    variant.steps.flatMap((step) =>
      step.workspace.kind === 'interactive' ? [[step.id, step.workspace.interaction] as const] : [],
    ),
  )
  const attemptId = opcoes.attemptId ?? randomUUID()
  const respostas = new Map<string, Resposta>()
  let version = 1
  let state: 'created' | 'in_progress' | 'paused' | 'completed' = 'created'
  const chamadas: Chamada[] = []
  const falhas = new Set<Chamada['metodo']>()
  /** Rede que cai DEPOIS de o servidor gravar: a resposta se perde, a gravação fica. */
  const falhasDepois = new Set<Chamada['metodo']>()
  /** O livro das operações: o mesmo id com outro conteúdo é recusado; igual, repete o recibo. */
  const operacoes = new Map<string, string>()
  const relogio = () => new Date(Date.UTC(2027, 1, 1, 13, 0, chamadas.length)).toISOString()

  function montar(): ActivityPlayerView {
    const encerrada = state === 'completed'
    const steps = content!.steps.map((step) => {
      const r = respostas.get(step.id)
      return {
        stepId: step.id,
        stage: 'explore' as const,
        latestRevision: 0,
        done: !!r?.submitted,
      }
    })
    const interactions = content!.steps.flatMap((step) => {
      const r = respostas.get(step.id)
      if (!r) return []
      const definicao = definicoes.get(step.id)
      const avaliada =
        encerrada && r.submitted && definicao
          ? evaluateActivityInteraction(definicao, r.state)
          : null
      return [
        {
          stepId: step.id,
          state: r.state,
          result: avaliada
            ? avaliada.result
            : r.submitted
              ? ('pending' as const)
              : ('saved' as const),
          submitted: r.submitted,
          feedback: avaliada?.feedback ?? '',
          summary: avaliada?.summary ?? '',
          withSupport: r.withSupport,
          ...(r.support ? { support: r.support } : {}),
          recordedAt: r.recordedAt,
        },
      ]
    })
    const origin = {
      kind: 'family_library' as const,
      familyId: IDS.family,
      libraryLicenseId: IDS.license,
    }
    return ActivityPlayerViewSchema.parse({
      attempt: {
        id: attemptId,
        profileId: IDS.profile,
        activityId: IDS.activity,
        libraryId: IDS.library,
        revisionId: IDS.revision,
        variantId: variant!.id,
        origin,
        state,
        version,
        startedAt: '2027-02-01T13:00:00.000Z',
        completedAt: encerrada ? '2027-02-01T13:45:00.000Z' : null,
        completionMode: encerrada ? 'independent' : null,
        predecessorAttemptId: null,
        sharedSessionId: null,
        continuationEndsAt: null,
        exportEndsAt: null,
      },
      activityTitle: publicacao.title,
      revisionNumber: 1,
      revisionWithdrawn: false,
      content,
      steps,
      checks: [],
      ...(interactions.length ? { interactions } : {}),
      ...(encerrada
        ? { assessmentReview: toActivityAssessmentReview(publicacao, variant!.id) }
        : {}),
      missing: steps
        .filter((step) => !step.done)
        .map((step) => ({ kind: 'interactive_response', stepId: step.stepId, criterionId: null })),
      context: {
        kind: 'activity',
        activityId: IDS.activity,
        revisionId: IDS.revision,
        variantId: variant!.id,
        attemptId,
        origin,
      },
    })
  }

  function conferir(metodo: Chamada['metodo'], expectedVersion?: number) {
    if (falhas.delete(metodo))
      throw new ActivityRequestError(
        0,
        'NETWORK',
        'Sem conexão. Seu trabalho continua aqui; tente de novo.',
      )
    if (expectedVersion !== undefined && expectedVersion !== version)
      throw new ActivityRequestError(409, 'VERSION_CONFLICT', 'A tentativa mudou em outra tela.')
  }

  if (opcoes.respostas) {
    for (const [i, step] of content.steps.entries())
      respostas.set(step.id, {
        state:
          definicoes.get(step.id)?.kind === 'justification'
            ? opcoes.respostas[i]
              ? { kind: 'justification', answer: opcoes.respostas[i] as string }
              : { kind: 'justification', answer: '', blank: true }
            : definicoes.get(step.id)?.kind === 'numeric'
              ? opcoes.respostas[i]
                ? { kind: 'numeric', answer: opcoes.respostas[i] as string }
                : { kind: 'numeric', answer: '', blank: true }
              : { kind: 'choice', choiceId: opcoes.respostas[i] ?? 'blank' },
        submitted: true,
        recordedAt: relogio(),
        withSupport: false,
      })
    state = 'completed'
    version = 40
  }

  /** Grava uma resposta ou a entrega inteira, como o Members: confere todas e só então grava. */
  function gravar(
    metodo: 'interact' | 'submitAll',
    command: RecordActivityInteractionCommand | SubmitActivityInteractionsCommand,
    itens: readonly SubmitActivityInteractionsCommand['items'][number][],
  ) {
    for (const item of itens)
      chamadas.push({
        metodo,
        action: command.action,
        stepId: item.stepId,
        choiceId: item.state.kind === 'choice' ? item.state.choiceId : undefined,
        ...(item.state.kind === 'numeric' || item.state.kind === 'justification'
          ? { answer: item.state.answer, ...(item.state.blank ? { blank: true } : {}) }
          : {}),
        ...(item.state.kind === 'justification' && item.state.drawing
          ? { drawing: item.state.drawing.key }
          : {}),
        ...(item.state.kind === 'justification' && item.state.voice
          ? { voice: item.state.voice.key }
          : {}),
        ...(item.state.kind === 'justification' && item.state.parts
          ? { parts: item.state.parts }
          : {}),
        ...(item.state.kind === 'justification' && item.state.selfGrade !== undefined
          ? { selfGrade: item.state.selfGrade }
          : {}),
        operationId: command.operationId,
        ...(item.support ? { support: item.support } : {}),
      })
    conferir(metodo)
    const pedido = JSON.stringify({ ...command, operationId: undefined })
    const recibo = operacoes.get(command.operationId)
    if (recibo !== undefined) {
      if (recibo !== pedido)
        throw new ActivityRequestError(409, 'OPERATION_REUSED', 'A operação já tem outro pedido.')
      return montar()
    }
    conferir(metodo, command.expectedVersion)
    if (state === 'completed' || state === 'paused')
      throw new ActivityRequestError(409, 'ATTEMPT_NOT_OPEN', 'A tentativa não está aberta.')
    const novas = itens.map((item) => {
      const definicao = definicoes.get(item.stepId)
      const estado = item.state
      if (
        !definicao ||
        (estado.kind !== 'choice' &&
          estado.kind !== 'numeric' &&
          estado.kind !== 'justification') ||
        estado.kind !== definicao.kind
      )
        throw new ActivityRequestError(400, 'INVALID', 'Resposta inválida.')
      // As partes do item c: a resposta é a junção com os rótulos da questão (como o servidor).
      if (
        estado.kind === 'justification' &&
        definicao.kind === 'justification' &&
        estado.parts &&
        estado.answer !== justificationPartsAnswer(estado.parts, definicao.config.partPrompts)
      )
        throw new ActivityRequestError(
          400,
          'INVALID',
          'A resposta precisa juntar as três partes do argumento.',
        )
      // O apoio junta com o anterior como o Members faz (o aparelho manda o acumulado: fica o maior).
      const apoio = mergeActivityInteractionSupport(item, respostas.get(item.stepId))
      return {
        stepId: item.stepId,
        resposta: {
          state: estado,
          submitted: command.action === 'submit',
          recordedAt: relogio(),
          withSupport: apoio.withSupport,
          ...(apoio.support ? { support: apoio.support } : {}),
        },
      }
    })
    for (const { stepId, resposta } of novas) respostas.set(stepId, resposta)
    operacoes.set(command.operationId, pedido)
    state = 'in_progress'
    version++
    if (falhasDepois.delete(metodo))
      throw new ActivityRequestError(
        0,
        'NETWORK',
        'Sem conexão. Seu trabalho continua aqui; tente de novo.',
      )
    return montar()
  }

  const api = {
    get: async (_id: string) => {
      chamadas.push({ metodo: 'get' })
      conferir('get')
      return montar()
    },
    interact: async (_id: string, command: RecordActivityInteractionCommand) =>
      gravar('interact', command, [command]),
    submitAll: async (_id: string, command: SubmitActivityInteractionsCommand) =>
      gravar('submitAll', command, command.items),
    complete: async (_id: string, expectedVersion: number) => {
      chamadas.push({ metodo: 'complete' })
      conferir('complete', expectedVersion)
      if (montar().missing.length)
        throw new ActivityRequestError(409, 'MISSING', 'Ainda falta entregar alguma questão.')
      state = 'completed'
      version++
      return montar()
    },
    pause: async (_id: string, expectedVersion: number) => {
      chamadas.push({ metodo: 'pause' })
      conferir('pause', expectedVersion)
      state = 'paused'
      version++
      return montar()
    },
    resume: async (_id: string, expectedVersion: number) => {
      chamadas.push({ metodo: 'resume' })
      conferir('resume', expectedVersion)
      state = 'in_progress'
      version++
      return montar()
    },
  }
  return {
    api,
    /** O corpo de `/interactions` como a rota o recebe: uma resposta ou a entrega (`items`). */
    interactions: (id: string, body: unknown) =>
      body && typeof body === 'object' && 'items' in body
        ? api.submitAll(id, body as SubmitActivityInteractionsCommand)
        : api.interact(id, body as RecordActivityInteractionCommand),
    view: montar,
    chamadas,
    /** A próxima chamada deste método cai (sem conexão), uma vez. */
    falhar: (metodo: Chamada['metodo']) => falhas.add(metodo),
    /** A próxima resposta deste método se perde depois de gravada (só `interact`), uma vez. */
    falharDepois: (metodo: 'interact' | 'submitAll') => falhasDepois.add(metodo),
    /** O apoio que o "servidor" guardou em cada questão (na ordem das questões). */
    apoios: () => content.steps.map((step) => respostas.get(step.id)?.support),
    attemptId,
    publicacao,
  }
}
export type TentativaDoSimulado = ReturnType<typeof tentativaDoSimulado>
