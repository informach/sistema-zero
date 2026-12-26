// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`). Puro: sem React.
import {
  ACTIVITY_JUSTIFICATION_PART_MAX,
  type ActivityCheckMethod,
  type ActivityErrorKind,
  JUSTIFICATION_PART_LABELS,
} from '@sistemazero/core/activity-interactions'
import {
  ASSESSMENT_PLAN_DEFAULT,
  type ASSESSMENT_PLAN_GOALS,
  CANGURU_SCORING,
  canguruScore,
  OBMEP_ITEM_POINTS,
} from '@sistemazero/core/activity-learning'
import {
  type Correcao,
  EM_BRANCO,
  missaoNoResumo,
  type NotaDoItem,
  type Questao,
  quantasAlternativas,
  type Simulado,
} from './modelo'
import { JOGOS_DO_ARQUITETO, jogoDaAulaDoArquiteto } from './modelo-arquiteto'
import {
  CARTOES_DE_COMPUTACAO,
  ehDeComputacao,
  emLista,
  METODOS_DE_COMPUTACAO,
  valeTreinarEmComputacao,
} from './modelo-computacao'
import { comUnidade } from './modelo-construtor'
import {
  avisoDeEntregaDoInventor,
  duracaoDaProva,
  nn,
  separarSimbolos,
  temaSemItem,
  unidadeDoPasso,
  unidadesDaProva,
} from './modelo-inventor-telas'

/**
 * Os textos e as contas da casca do Arquiteto (canvas do simulado do Arquiteto, 18/12/2026:
 * `gen-arq/sim.py` e `discursiva.py`). Puro, para o player e para os testes.
 */

export type Estrategia = 'order' | 'two_passes'
/** A meta por trecho; `0` = sem meta (só no Realizador, o padrão dele). */
export type Meta = (typeof ASSESSMENT_PLAN_GOALS)[number]
export const METAS: readonly Meta[] = [30, 38, 45]
/** O Canguru (três trechos, 1h40) e a 2ª fase da OBMEP (três trechos, 3h), no Arquiteto e no Visionário. */
export const METAS_DO_CANGURU: readonly Meta[] = [25, 33, 40]
export const METAS_DA_SEGUNDA_FASE: readonly Meta[] = [45, 60, 75]
/** Educação financeira: 100 minutos em quatro trechos dão 25 por trecho. */
export const METAS_DE_FINANCAS: readonly Meta[] = [20, 25, 30]

/** As estratégias da abertura, na ordem do protótipo: o nome e a explicação. */
export function estrategiasDaProva(
  total: number,
): readonly (readonly [Estrategia, string, string])[] {
  return [
    [
      'order',
      'Na ordem, uma de cada vez',
      `Você segue da 1 à ${total} e volta nas puladas no fim.`,
    ],
    [
      'two_passes',
      'Duas voltas: primeiro as que sei',
      'Na primeira volta, pule sem medo. No fim, a segunda volta leva só às puladas e às que ficaram para verificar.',
    ],
  ]
}

/** Os quatro jeitos de conferir, na ordem dos chips "Conferi por". */
export const METODOS_DE_CONFERIR: readonly (readonly [ActivityCheckMethod, string])[] = [
  ['back', 'Fiz a conta de volta'],
  ['estimate', 'Estimei'],
  ['other-way', 'Outro caminho'],
  ['case', 'Testei um caso'],
]
/** Os jeitos de conferir da prova: em Computação, os que servem a uma pergunta sem conta. */
export const metodosDaProva = (simulado: Simulado) =>
  ehDeComputacao(simulado) ? METODOS_DE_COMPUTACAO : METODOS_DE_CONFERIR
export const nomeDoMetodo = (
  metodo: ActivityCheckMethod | null | undefined,
  metodos = METODOS_DE_CONFERIR,
) => metodos.find(([id]) => id === metodo)?.[1] ?? null

/** O que o engano indica, nas palavras da criança. */
export const NOME_DO_ENGANO: Readonly<Record<ActivityErrorKind, string>> = {
  question: 'Respondeu outra pergunta',
  relation: 'Usou uma relação que não vale',
  cases: 'Contou de menos ou de mais',
  test: 'Faltou testar no enunciado',
}
const ORDEM_DOS_ENGANOS: readonly ActivityErrorKind[] = ['question', 'relation', 'cases', 'test']

/** "Treinar: jogo 19 · Grupos e duplas" */
export function rotuloDoTreinoDoArquiteto(jogo: number): string {
  const titulo = JOGOS_DO_ARQUITETO[jogo]
  return `Treinar: jogo ${nn(jogo)}${titulo ? ` · ${titulo}` : ''}`
}

/** A prova é do Canguru (a errada desconta)? Pelo título: a família das questões não chega ao player. */
export const ehCanguru = (simulado: Simulado) => /canguru/i.test(simulado.titulo)

/** A prova é toda em itens (a 2ª fase da OBMEP): não tem alternativa para riscar. */
export const ehSegundaFase = (simulado: Simulado) =>
  simulado.questoes.length > 0 && simulado.questoes.every((q) => q.item)

/** As metas por trecho da prova de Matemática (Arquiteto e Visionário), com a do meio já marcada. */
export function metasDoArquiteto(
  simulado: Simulado,
): Readonly<{ metas: readonly Meta[]; padrao: Meta }> {
  if (ehCanguru(simulado)) return { metas: METAS_DO_CANGURU, padrao: 33 }
  if (ehSegundaFase(simulado)) return { metas: METAS_DA_SEGUNDA_FASE, padrao: 60 }
  return { metas: METAS, padrao: ASSESSMENT_PLAN_DEFAULT.goalMinutes }
}

/** "Com 33 minutos por trecho, você termina em 1h39." (e o aviso quando passa do tempo da prova). */
export function fraseDaMeta(simulado: Simulado, meta: Meta): string {
  const total = meta * simulado.trechos.length
  const frase = `Com ${meta} minutos por trecho, você termina em ${duracaoDaProva(total)}.`
  return total > simulado.minutos + 5
    ? `${frase} A prova de verdade dá menos tempo: essa meta é para treinar com calma.`
    : frase
}

// ── Os pontos do Canguru ──────────────────────────────────────────────────────────────────

const PONTOS_DO_CANGURU = [3, 4, 5] as const

/**
 * Canguru: quanto vale cada questão de cada trecho (3, 4 e 5, um terço da prova cada). A família das
 * questões, que guarda os pontos, não chega ao player; o teste confere os dois.
 */
export function pontosPorTrecho(simulado: Simulado): readonly number[] | null {
  const porTrecho = simulado.trechos.map(
    (_, t) => simulado.questoes.filter((q) => q.trecho === t).length,
  )
  return ehCanguru(simulado) &&
    porTrecho.length === PONTOS_DO_CANGURU.length &&
    porTrecho.every((n) => n === porTrecho[0]) &&
    simulado.questoes.every((q) => q.tipo === 'escolha')
    ? PONTOS_DO_CANGURU
    : null
}

/** A regra dos pontos, na abertura do Canguru. */
export function regraDoCanguru(simulado: Simulado): string | null {
  if (!pontosPorTrecho(simulado)) return null
  const n = simulado.questoes.length / PONTOS_DO_CANGURU.length
  return `As ${n} primeiras valem 3 pontos, as ${n} do meio valem 4 e as ${n} últimas valem 5. Errar tira um quarto do valor da questão; deixar em branco não tira nada. Todos começam com ${CANGURU_SCORING.higherBase} pontos.`
}

const decimal = (n: number) =>
  n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }).replace('-', '−')

/** "Pelas regras do Canguru: 113,75 de 120 pontos…" (a mesma conta do relatório, `canguruScore`). */
export function pontosNoCanguru(simulado: Simulado, correcao: readonly Correcao[]): string | null {
  const pontos = pontosPorTrecho(simulado)
  if (!pontos) return null
  const conta = canguruScore(
    simulado.questoes.map((q, i) => ({
      points: pontos[q.trecho] ?? null,
      outcome: correcao[i]?.acertou ? 'correct' : respondida(correcao[i]) ? 'wrong' : 'blank',
    })),
    CANGURU_SCORING.higherBase,
  )
  if (!conta) return null
  return `Pelas regras do Canguru: ${decimal(conta.points - conta.base)} de ${conta.maximum - conta.base} pontos. Com os ${conta.base} que todos ganham no começo, ${decimal(conta.points)} de ${conta.maximum}.`
}

// ── A abertura ────────────────────────────────────────────────────────────────────────────

/** "OBMEP, nível 2: antes de começar, o seu plano" (no celular, "Antes de começar: o seu plano"). */
export function tituloDaAberturaDoArquiteto(simulado: Simulado, retrato: boolean): string {
  if (retrato) return 'Antes de começar: o seu plano'
  const obmep = /OBMEP\s*(\d)/i.exec(simulado.titulo)
  if (obmep) return `OBMEP, nível ${obmep[1]}: antes de começar, o seu plano`
  if (ehCanguru(simulado)) return 'Canguru: antes de começar, o seu plano'
  return 'Antes de começar: o seu plano'
}

/** A frase de cima (computador e celular), os quatro cartões e o que o Zappy lê na abertura. */
export function textosDaAberturaDoArquiteto(simulado: Simulado) {
  const unidades = unidadesDaProva(simulado)
  const total = unidades.length
  const trechos = simulado.trechos.length
  const porTrecho = simulado.trechos.map((_, t) => unidades.filter((u) => u.trecho === t).length)
  const iguais = porTrecho.every((n) => n === porTrecho[0])
  const comItens = unidades.some((u) => u.itens)
  const escolhas = simulado.questoes.filter((q) => q.tipo === 'escolha').length
  const formato = comItens
    ? `${total} questões com os itens a, b e c`
    : escolhas === simulado.questoes.length
      ? `${total} questões com ${quantasAlternativas(simulado)} alternativas`
      : `${total} questões`
  const emTrechos =
    trechos > 1 ? `em ${trechos} trechos${iguais ? ` de ${porTrecho[0]}` : ''}` : 'num trecho só'
  const computacao = ehDeComputacao(simulado)
  const duracao = computacao
    ? `Leva uns ${duracaoDaProva(simulado.minutos)}.`
    : `A prova de verdade tem ${duracaoDaProva(simulado.minutos)}.`
  // Em Computação não há meta para mudar na pausa: só o jeito de fazer, escolhido aqui.
  const subtitulo = `${formato}, ${emTrechos}. ${duracao} ${
    computacao ? 'Escolha como vai fazer.' : 'Escolha como vai fazer; dá para mudar nas pausas.'
  }`
  const subtituloCurto = `${total} questões ${emTrechos}. ${duracao}`
  const cartoes: readonly (readonly [string, string])[] = computacao
    ? CARTOES_DE_COMPUTACAO
    : [
        ehSegundaFase(simulado)
          ? [
              'Escrever a explicação',
              'Diga o que vai mostrar, por que e como conferiu. Dá para desenhar também.',
            ]
          : ['Riscar alternativas', 'Risque as que você já descartou.'],
        [
          'Como conferi',
          'Diga como conferiu: conta de volta, estimativa, outro caminho ou um caso.',
        ],
        ['Vou verificar', 'Hipótese guardada no plano, para a segunda volta.'],
        [
          'Correção com dois caminhos',
          'Um pelo caso e outro diferente, e um “E se…?” para testar a ideia.',
        ],
      ]
  const guardado = 'Dá para sair e continuar outro dia.'
  const ouvir = [
    tituloDaAberturaDoArquiteto(simulado, false),
    subtitulo,
    ...cartoes.map(([a, b]) => `${a}. ${b}`),
    guardado,
  ]
  return { subtitulo, subtituloCurto, cartoes, guardado, ouvir }
}

/** A abertura do Arquiteto (ou a `textos` do Visionário): no Canguru, conta também a regra dos pontos. */
export function aberturaDoArquiteto<T extends ReturnType<typeof textosDaAberturaDoArquiteto>>(
  simulado: Simulado,
  textos: T = textosDaAberturaDoArquiteto(simulado) as T,
): T {
  const regra = regraDoCanguru(simulado)
  if (!regra) return textos
  return {
    ...textos,
    subtitulo: `${textos.subtitulo} ${regra}`,
    subtituloCurto: `${textos.subtituloCurto} ${regra}`,
    ouvir: textos.ouvir.flatMap((linha) => (linha === textos.subtitulo ? [linha, regra] : [linha])),
  }
}

// ── O que o Zappy lê na correção ──────────────────────────────────────────────────────────

/** Os dois caminhos da correção: "Um caminho: pelo caso" e o outro (o da prova ou "em símbolos"). */
export function caminhosDaCorrecao(corr: Correcao): {
  um: string
  outro: Readonly<{ label: string; text: string }> | null
} {
  const { comoPensar, simbolos } = separarSimbolos(corr.comoPensar)
  return {
    um: comoPensar,
    outro: corr.outroCaminho ?? (simbolos ? { label: 'em símbolos', text: simbolos } : null),
  }
}

/**
 * O que o Zappy lê na correção: o enunciado, a certa, o porquê da sua e os dois caminhos. Nada do
 * que a criança escreveu.
 */
export function leituraDaCorrecaoDoArquiteto(questao: Questao, corr: Correcao): string[] {
  const enunciado = questao.item
    ? [`Item ${questao.item.letra}. ${questao.item.pergunta}`]
    : [questao.enunciado]
  const { um, outro } = caminhosDaCorrecao(corr)
  const caminhos = [
    ...(um ? [`${questao.emFrases ? 'Como pensar' : 'Um caminho'}: ${um}`] : []),
    ...(outro ? [`Outro caminho, ${outro.label}: ${outro.text}`] : []),
  ]
  if (questao.tipo === 'explicacao')
    return [
      ...enunciado,
      ...(corr.respostaModelo ? [`Um jeito de resolver: ${corr.respostaModelo}`] : []),
      ...(outro ? [`Outro caminho, ${outro.label}: ${outro.text}`] : []),
    ]
  const branco = !corr.escolha || corr.escolha === EM_BRANCO
  const certa =
    questao.tipo === 'numero'
      ? corr.certaTexto
        ? [`A resposta: ${corr.certaTexto}.`]
        : []
      : (() => {
          const a = questao.alternativas.find((x) => x.id === corr.certa)
          return a ? [`A certa é a ${a.letra}: ${a.label}.`] : []
        })()
  const sua = branco
    ? []
    : corr.acertou
      ? ['Você acertou.']
      : [
          questao.tipo === 'numero'
            ? `Você escreveu ${corr.escolha}. ${corr.porque}`.trim()
            : `Você marcou ${questao.alternativas.find((a) => a.id === corr.escolha)?.letra ?? ''}. ${corr.porque}`.trim(),
        ]
  return [...enunciado, ...certa, ...sua, ...caminhos]
}

/** "B. Somou os dois. (respondeu outra pergunta.)" / "C, a certa!" / "ficou em branco. Tudo bem." */
export function suaRespostaNoArquiteto(questao: Questao, corr: Correcao): string {
  if (!corr.escolha || corr.escolha === EM_BRANCO) return 'ficou em branco. Tudo bem.'
  const dita =
    questao.tipo === 'numero'
      ? comUnidade(corr.escolha, questao.unidade)
      : (questao.alternativas.find((a) => a.id === corr.escolha)?.letra ?? corr.escolha)
  if (corr.acertou) return `${dita}, a certa!`
  const tipo = corr.tipoDaSua ? ` (${NOME_DO_ENGANO[corr.tipoDaSua].toLowerCase()}.)` : ''
  return `${dita}. ${corr.porque || 'Essa não é a certa.'}${tipo}`
}

/** "Por que as outras não": as erradas que não são a sua, com o porquê e o tipo do engano. */
export function porQueAsOutras(questao: Questao, corr: Correcao) {
  const errou = !!corr.escolha && corr.escolha !== EM_BRANCO && !corr.acertou
  const outras = questao.alternativas.flatMap((a) =>
    a.id === corr.certa || a.id === corr.escolha || !corr.porqueDe?.[a.id]
      ? []
      : [
          {
            letra: a.letra,
            label: a.label,
            porque: corr.porqueDe[a.id] as string,
            tipo: corr.tipoDe?.[a.id]
              ? NOME_DO_ENGANO[corr.tipoDe[a.id] as ActivityErrorKind]
              : null,
          },
        ],
  )
  return {
    titulo: errou ? 'Por que as outras também não' : 'Por que as outras não',
    outras,
  }
}

/** "Você disse que conferiu assim: estimei." / "Você deixou esta para verificar." */
export function comoConferiuNaCorrecao(
  metodo: ActivityCheckMethod | null,
  verificar: boolean,
  metodos = METODOS_DE_CONFERIR,
): string {
  const nome = nomeDoMetodo(metodo, metodos)
  if (nome) return `Você disse que conferiu assim: ${nome.toLowerCase()}.`
  return verificar ? 'Você deixou esta para verificar.' : 'Você não marcou como conferiu.'
}

// ── Pausa e entrega ───────────────────────────────────────────────────────────────────────

const minutos = (ms: number) => Math.floor(ms / 60_000)

/** O quadro "O seu plano" da pausa: a meta, o tempo do trecho, as que ficaram e a dica. */
export function textosDaPausaDoArquiteto(input: {
  meta: Meta
  estrategia: Estrategia
  /** O tempo do trecho que acabou, em ms (null sem medida). */
  tempoDoTrecho: number | null
  semResposta: number
  verificar: number
  /** A prova de Computação não oferece meta de tempo: a pausa não fala dela. */
  comMeta?: boolean
}) {
  const levou = input.tempoDoTrecho === null ? null : minutos(input.tempoDoTrecho)
  const duas = input.estrategia === 'two_passes'
  const plano = [
    input.meta
      ? `Meta deste trecho: ${input.meta} min.`
      : input.comMeta === false
        ? ''
        : 'Sem meta de tempo.',
    levou === null ? '' : `Você levou ${levou} min.`,
    duas ? 'Estratégia: duas voltas.' : 'Estratégia: na ordem.',
  ]
    .filter(Boolean)
    .join(' ')
  const partes = [
    input.semResposta ? `${input.semResposta} sem resposta` : '',
    input.verificar ? `${input.verificar} para verificar` : '',
  ].filter(Boolean)
  const ficaram = partes.length
    ? `${partes.join(' e ')}: ${duas ? 'entram na segunda volta.' : 'volte nelas no fim.'}`
    : 'Nenhuma sem resposta, nenhuma para verificar.'
  const dica =
    input.meta && levou !== null && levou > input.meta
      ? `Passou da meta. No próximo trecho, vale pular mais cedo e deixar a questão para ${
          duas ? 'a segunda volta.' : 'o fim.'
        }`
      : `${input.meta ? 'Dentro da meta. ' : ''}Se sobrar tempo no fim, ele vai para as que ficaram.`
  return { plano, ficaram, dica }
}

/** A prova segue a OBMEP (pelo título)? Nas outras, "aqui, errar não desconta". */
export const naOBMEP = (simulado: Simulado) => /obmep|ol[ií]mpica/i.test(simulado.titulo)

/** Errar desconta? A regra da prova para as questões que faltam. */
export const regraDasQueFaltam = (simulado: Simulado) =>
  ehCanguru(simulado)
    ? 'No Canguru, a errada tira um quarto dos pontos da questão: só arrisque se tiver descartado alternativas.'
    : `${naOBMEP(simulado) ? 'Na OBMEP' : 'Aqui'}, errar não desconta: nas que faltam, risque o que não faz sentido e escolha entre as que sobram.`
export const faltaEscolha = (simulado: Simulado, resp: readonly (string | null)[]) =>
  simulado.questoes.some((q, i) => q.tipo === 'escolha' && !resp[i])

/**
 * O aviso de entrega: o que falta e o que ficou para verificar, e o lembrete da regra da prova
 * quando falta questão de escolha (na OBMEP e nas provas da plataforma, errar não desconta; no
 * Canguru, a errada desconta).
 */
export function avisoDeEntregaDoArquiteto(
  simulado: Simulado,
  resp: readonly (string | null)[],
  verificar: number,
): string {
  const base = avisoDeEntregaDoInventor(simulado, resp, verificar)
  return faltaEscolha(simulado, resp) ? `${base} ${regraDasQueFaltam(simulado)}` : base
}

/** "3 questões ficaram para a segunda volta: 2, 5, 9." (a questão em itens com a letra: "4c"). */
export function textoDaPrimeiraVolta(simulado: Simulado, pendentes: readonly number[]): string {
  const rotulos = rotulosDosPassos(simulado)
  const nomes = pendentes.map((i) => rotulos[i] ?? String(i + 1))
  const n = nomes.length
  return `${n} ${n === 1 ? 'questão ficou' : 'questões ficaram'} para a segunda volta: ${nomes.join(', ')}.`
}

/** O número de cada passo como a criança conta ("4", ou "4a" na questão em itens). */
export function rotulosDosPassos(simulado: Simulado): string[] {
  const unidades = unidadesDaProva(simulado)
  const daUnidade = unidadeDoPasso(unidades)
  return simulado.questoes.map((q, i) => {
    const n = unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
    return q.item ? `${n}${q.item.letra}` : `${n}`
  })
}

// ── O resultado ───────────────────────────────────────────────────────────────────────────

const corrigiveis = (simulado: Simulado) =>
  simulado.questoes.flatMap((q, i) => (q.tipo === 'explicacao' ? [] : [i]))
const respondida = (corr: Correcao | undefined) => !!corr?.escolha && corr.escolha !== EM_BRANCO

/** "Como você conferiu": os acertos por método, o "Vou verificar" e se riscou a certa. */
export function comoConferiuNoResultado(
  simulado: Simulado,
  correcao: readonly Correcao[],
  metodos: readonly (ActivityCheckMethod | null)[],
  marcadas: readonly boolean[],
  riscadas: readonly (readonly string[])[],
): { linhas: string[]; riscou: string } {
  const lista = corrigiveis(simulado).filter((i) => respondida(correcao[i]))
  const acertos = (is: number[]) => is.filter((i) => correcao[i]?.acertou).length
  const linhas = metodosDaProva(simulado).flatMap(([id, nome]) => {
    const daqui = lista.filter((i) => metodos[i] === id)
    return daqui.length ? [`${nome}: acertou ${acertos(daqui)} de ${daqui.length}`] : []
  })
  const supostas = lista.filter((i) => marcadas[i] && !metodos[i])
  if (supostas.length)
    linhas.push(`Vou verificar: acertou ${acertos(supostas)} de ${supostas.length}`)
  if (!linhas.length) linhas.push('Você não marcou como conferiu.')
  const riscouCerta = simulado.questoes.filter(
    (q, i) =>
      q.tipo === 'escolha' &&
      !!correcao[i]?.certa &&
      riscadas[i]?.includes(correcao[i]?.certa as string),
  ).length
  const riscou = riscouCerta
    ? `Você riscou a certa em ${riscouCerta} ${riscouCerta === 1 ? 'questão' : 'questões'}. Vale rever o critério que usou para descartar.`
    : 'Você não riscou a certa em nenhuma questão.'
  return { linhas, riscou }
}

/**
 * "O plano e o que aconteceu": a estratégia e a meta, a meta × o tempo de cada trecho (o do fim da
 * primeira volta, se o aparelho guardou; senão a soma do tempo em cada questão do trecho) e o
 * tempo da segunda volta e da revisão.
 */
export function planoEOQueAconteceu(input: {
  estrategia: Estrategia
  meta: Meta
  /** O tempo de cada trecho, em ms (null = não terminou). */
  trechos: readonly (number | null)[]
  /** O tempo depois da primeira volta (segunda volta e revisão), em ms; null sem a medida. */
  depois: number | null
  /** A prova de Computação não oferece meta de tempo: o resultado não fala dela. */
  comMeta?: boolean
}): string[] {
  const duas = input.estrategia === 'two_passes'
  const linhas = [
    `${duas ? 'Duas voltas' : 'Na ordem'}${
      input.meta
        ? `, meta de ${input.meta} min por trecho.`
        : input.comMeta === false
          ? '.'
          : ', sem meta de tempo.'
    }`,
  ]
  input.trechos.forEach((ms, t) => {
    linhas.push(
      `Trecho ${t + 1}${input.meta ? `: meta ${input.meta} min · ` : ': '}${ms === null ? 'ainda não terminou' : `levou ${minutos(ms)} min`}`,
    )
  })
  if (input.depois !== null)
    linhas.push(
      `${duas ? 'Segunda volta e revisão' : 'Revisão'}: ${minutos(Math.max(0, input.depois))} min`,
    )
  return linhas
}

/** "O que os enganos indicam": as erradas pelo tipo do engano, e as em branco. */
export function enganosDoResultado(simulado: Simulado, correcao: readonly Correcao[]): string[] {
  const rotulos = rotulosDosPassos(simulado)
  const lista = corrigiveis(simulado)
  const erradas = lista.filter((i) => respondida(correcao[i]) && !correcao[i]?.acertou)
  const nomes = (is: number[]) =>
    `${is.length === 1 ? 'questão' : 'questões'} ${is.map((i) => rotulos[i]).join(', ')}`
  const linhas = ORDEM_DOS_ENGANOS.flatMap((tipo) => {
    const daqui = erradas.filter((i) => correcao[i]?.tipoDaSua === tipo)
    return daqui.length ? [`${NOME_DO_ENGANO[tipo]}: ${nomes(daqui)}`] : []
  })
  const semTipo = erradas.filter((i) => !correcao[i]?.tipoDaSua)
  // Em Computação o engano não tem tipo: a linha só diz o que rever.
  if (semTipo.length)
    linhas.push(
      ehDeComputacao(simulado)
        ? `Para rever: ${semTipo.length === 1 ? 'questão' : 'questões'} ${emLista(semTipo.map((i) => i + 1))}`
        : `Outro engano: ${nomes(semTipo)}`,
    )
  if (!erradas.length) linhas.push('Nenhum engano nas que você respondeu.')
  const brancos = lista.filter((i) => !respondida(correcao[i])).length
  if (brancos) linhas.push(`Em branco: ${brancos}. Na correção, cada uma tem o seu caminho.`)
  return linhas
}

/** A nota de cada passo na revisão da pessoa: só o item c tem; null = falta dar a nota. */
export type NotasDaRevisao = readonly (NotaDoItem | null)[]

/** "3c", "3c e 5c", "1c, 3c e 5c". */
const emSerie = (nomes: readonly string[]) =>
  nomes.length < 2
    ? nomes.join('')
    : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`

const itensC = (simulado: Simulado) =>
  simulado.questoes.flatMap((q, i) => (q.tipo === 'explicacao' ? [i] : []))

/** Os itens c somados pela nota que a pessoa se deu (10, 6, 2 ou 0). */
export function resumoDosItensC(simulado: Simulado, notas: NotasDaRevisao): string | null {
  const lista = itensC(simulado)
  if (!lista.length) return null
  const rotulos = rotulosDosPassos(simulado)
  const faltam = lista.filter((i) => (notas[i] ?? null) === null)
  const onde = 'na correção, compare com “Um jeito de resolver”.'
  if (faltam.length === lista.length)
    return `${lista.length === 1 ? 'Falta a sua nota no item c' : `Falta a sua nota nos ${lista.length} itens c`}: ${onde}`
  const soma = lista.reduce((s, i) => s + (notas[i] ?? 0), 0)
  const conta = `${lista.length === 1 ? 'Item c' : 'Itens c'}: ${soma} de ${lista.length * OBMEP_ITEM_POINTS.c} pontos, pela sua revisão.`
  return faltam.length
    ? `${conta} Falta a sua nota em ${emSerie(faltam.map((i) => rotulos[i] ?? ''))}: ${onde}`
    : conta
}

/**
 * "Vale treinar": "3. Porcentagem · jogo 07", até `limite`, e "e mais N: veja na correção";
 * acertou todas: "Nada. Você acertou todas!". O item c só entra com as `notas` da revisão
 * (Arquiteto): 0 ou 2 vale treinar, e com nota faltando a tela não diz que acertou todas.
 */
export function valeTreinarNoArquiteto(
  simulado: Simulado,
  correcao: readonly Correcao[],
  limite: number,
  /** O jogo do Básico da faixa para a aula (Visionário: `jogoDaAulaDoVisionario`). */
  jogoDaAula: (aula: number | null) => number | null = jogoDaAulaDoArquiteto,
  notas?: NotasDaRevisao,
): string[] {
  if (ehDeComputacao(simulado)) return valeTreinarEmComputacao(simulado, correcao, limite)
  const rotulos = rotulosDosPassos(simulado)
  const daRevisao = notas ? itensC(simulado) : []
  const fracos = daRevisao.filter((i) => (notas?.[i] ?? 10) <= 2)
  const lista = [...corrigiveis(simulado), ...fracos].sort((a, b) => a - b)
  const erradas = lista.flatMap((i) => {
    const c = correcao[i]
    if (c?.acertou) return []
    const questao = simulado.questoes[i] as Questao
    const tema = temaSemItem(questao.tema) ?? `Questão ${rotulos[i]}`
    const jogo = jogoDaAula(c?.aula ?? null)
    const treino = c?.jogo?.curto ?? (jogo ? `jogo ${nn(jogo)}` : null)
    return [`${rotulos[i]}. ${tema}${treino ? ` · ${treino}` : missaoNoResumo(c)}`]
  })
  if (!erradas.length) {
    const nomes = (is: number[]) => emSerie(is.map((i) => rotulos[i] ?? ''))
    const semNota = daRevisao.filter((i) => (notas?.[i] ?? null) === null)
    if (semNota.length) return [`Por enquanto, nada. Falta a sua nota em ${nomes(semNota)}.`]
    const quase = daRevisao.filter((i) => (notas?.[i] ?? 10) < 10)
    if (quase.length)
      return [`Nada para refazer. Dá para melhorar a explicação em ${nomes(quase)}.`]
    return ['Nada. Você acertou todas!']
  }
  const mais = erradas.length - limite
  return [...erradas.slice(0, limite), ...(mais > 0 ? [`e mais ${mais}: veja na correção`] : [])]
}

/** O texto da privacidade do resultado. */
export const PRIVACIDADE_DO_PROCESSO =
  'Este resumo é seu. O adulto vê os acertos, o tempo e os enganos; como você conferiu e o que riscou só se você mostrar.'
/** A mesma, na 2ª fase: não há alternativa para riscar. */
export const PRIVACIDADE_SEM_RISCO =
  'Este resumo é seu. O adulto vê os acertos, o tempo e os enganos; como você conferiu só se você mostrar.'

// ── O item c em partes ────────────────────────────────────────────────────────────────────

/** As três partes, com o rótulo e o exemplo do campo. */
export const PARTES_DO_ARGUMENTO = [
  ['claim', 'O que vou mostrar', 'Ex.: nenhuma festa tem exatamente 50 apertos.'],
  ['reason', 'Por quê', 'O argumento: pode usar a tabela, a regra ou letras.'],
  ['check', 'Como conferi', 'Um caso, uma conta de volta, outro caminho…'],
] as const

/**
 * O tamanho de cada parte, para a junção (com os rótulos e as quebras de linha) caber no limite da
 * resposta do passo e no teto de cada parte do core. `rotulos`: os da questão (Visionário,
 * `partPrompts`); sem eles, os do Arquiteto.
 */
export function limiteDaParte(
  limite: number,
  rotulos: readonly string[] = Object.values(JUSTIFICATION_PART_LABELS),
): number {
  const comRotulos = rotulos.reduce((s, r) => s + r.length + 2, 0)
  const juntas = Math.floor((limite - comRotulos - 2) / 3)
  return Math.max(1, Math.min(ACTIVITY_JUSTIFICATION_PART_MAX, juntas))
}

/** Os três critérios da revisão do item c. */
export const CRITERIOS_DO_ITEM_C = [
  'Respondi a pergunta (sim ou não)?',
  'Mostrei por que vale para qualquer caso?',
  'Conferi com um caso ou outro caminho?',
] as const

/** A nota sugerida pelos critérios marcados: 0 → 0, 1 → 2, 2 → 6, 3 → 10. */
export function notaSugerida(criterios: number): 0 | 2 | 6 | 10 {
  return ([0, 2, 6, 10] as const)[Math.max(0, Math.min(3, criterios))] as 0 | 2 | 6 | 10
}
export function textoDaNotaSugerida(criterios: number): string {
  const k = Math.max(0, Math.min(3, criterios))
  const nome = ['nenhum critério', 'um critério', 'dois critérios', 'os três critérios'][k]
  return `Pelos critérios marcados: ${notaSugerida(k)} pontos (${nome}). Você decide.`
}
