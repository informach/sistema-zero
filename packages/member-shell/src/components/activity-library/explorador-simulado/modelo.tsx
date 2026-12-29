// `.tsx` por causa do export `./components/*` do pacote (como o `activity-player-api.tsx`).
import {
  ACTIVITY_SUBMISSION_ITEMS_MAX,
  type ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import {
  ACTIVITY_ACTIVE_SECONDS_MAX,
  ACTIVITY_CHECK_METHODS,
  ACTIVITY_INTERACTION_REQUEST_MAX_BYTES,
  ACTIVITY_READ_ALOUD_MAX,
  ACTIVITY_SKIP_REASONS,
  type ActivityAlternatePath,
  type ActivityCheckMethod,
  type ActivityChoiceVisual,
  type ActivityComparison,
  type ActivityErrorKind,
  type ActivityEstimateBand,
  type ActivityInteractionFigure,
  type ActivityInteractionState,
  type ActivityInvestigate,
  type ActivitySkipReason,
  type ActivityVariation,
  type ExamDrawingRef,
  type ExamVoiceRef,
  type JustificationParts,
  justificationPartsAnswer,
} from '@sistemazero/core/activity-interactions'
import { assessmentSections } from '@sistemazero/core/activity-learning'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { type JogoDeComputacao, jogoDaHabilidade } from './treino-computacao'
import { jogoDoTreino } from './treino-matematica'

/**
 * O simulado (Explorador, Construtor, Inventor, Arquiteto, Visionário e Realizador) lido do conteúdo publicado (sem nada da correção): as
 * questões, os trechos e, só com a prova encerrada, a correção de cada questão. Tudo puro, para o
 * player e para os testes.
 */

export const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'] as const
/** A sexta alternativa das provas: entregar sem resposta (a criança "pula" no lugar dela). */
export const EM_BRANCO = 'blank'

export type FiguraDoExplorador = Extract<ActivityInteractionFigure, { kind: 'explorador' }>
/** O desenho de formas simples das questões de Computação. */
export type FiguraDesenhada = Extract<ActivityInteractionFigure, { kind: 'illustration' }>
export type Alternativa = Readonly<{
  id: string
  letra: string
  label: string
  visual?: ActivityChoiceVisual
}>
/**
 * A questão de escolha (as alternativas), de número (o teclado da tela, do Construtor em diante) ou
 * explicada (o item c da 2ª fase do Inventor e do Arquiteto: escrever, desenhar ou falar).
 */
export type TipoDaQuestao = 'escolha' | 'numero' | 'explicacao'
export type LetraDoItem = 'a' | 'b' | 'c'
/**
 * Um item da questão em itens da 2ª fase (Inventor e Arquiteto): três passos seguidos, a e b de número e c
 * explicado, com o mesmo contexto. O enunciado de cada passo é `"<contexto>\n\n<letra>) <pergunta>"`.
 */
export type ItemDaQuestao = Readonly<{
  letra: LetraDoItem
  contexto: string
  pergunta: string
  /** O índice do passo do item a (o começo da questão). */
  primeiro: number
}>
/** O número digitado tem no máximo 4 algarismos (o teclado da tela). */
export const ALGARISMOS_MAXIMOS = 4
export type Questao = Readonly<{
  stepId: string
  /** 1, 2, 3… */
  numero: number
  tipo: TipoDaQuestao
  enunciado: string
  figura: FiguraDoExplorador | FiguraDesenhada | null
  /** As alternativas da questão de escolha (vazio na de número). */
  alternativas: readonly Alternativa[]
  /** A unidade ao lado do visor na questão de número ("cm"); null sem unidade ou na escolha. */
  unidade: string | null
  /** O tema da questão, do critério ("Questão 3: O colar que se repete."). */
  tema: string | null
  /** 0, 1, 2… */
  trecho: number
  /** Só na questão em itens (Inventor e Arquiteto): a letra, o contexto e a pergunta do item. */
  item?: ItemDaQuestao
  /** Só na explicada: o tamanho máximo do texto. */
  limite?: number
  /** Visionário, na de escolha: as três faixas de "Antes da conta: quanto deve dar?". */
  estimativa?: readonly [string, string, string]
  /** Visionário, no item c: os rótulos e os exemplos das três partes (`partPrompts`). */
  partes?: readonly PromptDaParte[]
  /** Realizador, na de escolha e na de número: "Ler em partes" (`config.readingParts`). */
  leitura?: LeituraEmPartes
  /** Computação: as alternativas são frases, em linhas inteiras (e não números em ladrilhos). */
  emFrases?: true
}>
/** "Ler em partes" (Realizador): o que a pessoa já sabe e o que a pergunta pede. */
export type LeituraEmPartes = Readonly<{ sei: readonly string[]; pede: string }>
/** O rótulo e o exemplo de uma parte do item c (Visionário, `config.partPrompts`). */
export type PromptDaParte = Readonly<{ label: string; placeholder: string }>
export type Trecho = Readonly<{ inicio: number; fim: number }>
export type Simulado = Readonly<{
  titulo: string
  minutos: number
  questoes: readonly Questao[]
  trechos: readonly Trecho[]
  /** O simulado final de Computação; sem ela, o de Matemática (ou o de Educação financeira). */
  materia?: 'computacao' | 'educacao-financeira'
}>

/**
 * Os trechos com pausa, na régua única do core (`assessmentSections`, a mesma do relatório e do
 * Admin), em índices do player: três iguais quando divide por 3 (15 → 5, 24 → 8); senão três quase
 * iguais (os primeiros com uma a mais); até 5 questões, um trecho só.
 */
export function trechosDaProva(total: number): readonly Trecho[] {
  return assessmentSections(total).map((section) => ({
    inicio: section.from - 1,
    fim: section.to - 1,
  }))
}

const TEMA = /^Questão\s+\d+\s*:\s*/i
/** O código da BNCC no fim do critério ("Mundo Digital · EF02CO04", "… · EM13CO14") é do adulto. */
const CODIGO_DA_BNCC = /\s*·\s*(?:EF|EM)\d{2}[A-Z]{2}\d{2,3}\s*$/
function temaDo(statement: string | undefined): string | null {
  if (!statement) return null
  const tema = statement
    .replace(TEMA, '')
    .replace(CODIGO_DA_BNCC, '')
    .replace(/\.\s*$/, '')
    .trim()
  return tema || null
}

/**
 * Os anos da BNCC Computação de cada faixa do Ensino Fundamental, no código do critério. O EF15 (do
 * 1º ao 5º ano) e o EF69 (do 6º ao 9º) acompanham, mas sozinhos não dizem a faixa. O EF05CO011 tem
 * três dígitos na fonte.
 */
const ANOS_DA_FAIXA: readonly (readonly [faixa: AgeBand, anos: RegExp, junto: RegExp])[] = [
  ['explorador', /·\s*EF0[23]CO\d{2,3}\s*$/, /·\s*EF15CO\d{2,3}\s*$/],
  ['construtor', /·\s*EF0[45]CO\d{2,3}\s*$/, /·\s*EF15CO\d{2,3}\s*$/],
  ['inventor', /·\s*EF0[67]CO\d{2,3}\s*$/, /·\s*EF69CO\d{2,3}\s*$/],
  ['arquiteto', /·\s*EF0[89]CO\d{2,3}\s*$/, /·\s*EF69CO\d{2,3}\s*$/],
]
const DO_ENSINO_MEDIO = /·\s*EM13CO\d{2}\s*$/

/**
 * A faixa do simulado. Ela só vem no conteúdo da pessoa quando a publicação tem classificação
 * pedagógica; sem ela, na prova de Computação vale a BNCC dos critérios: a prova inteira é dos anos
 * da faixa. O Ensino Médio é do Visionário, a não ser que a prova seja para todos os níveis (a
 * partir do 0): essa é a do Realizador.
 */
export function faixaDoSimulado(content: LearnerActivityContent): AgeBand | null {
  if (content.ageBand) return content.ageBand
  if (content.assessmentSubject !== 'computacao') return null
  const codigos = content.criteria.map(({ statement }) => statement)
  if (!codigos.length) return null
  if (codigos.every((codigo) => DO_ENSINO_MEDIO.test(codigo)))
    return content.levels ? (content.levels.from === 0 ? 'realizador' : 'visionario') : null
  const achada = ANOS_DA_FAIXA.find(
    ([, anos, junto]) =>
      codigos.some((codigo) => anos.test(codigo)) &&
      codigos.every((codigo) => anos.test(codigo) || junto.test(codigo)),
  )
  return achada?.[0] ?? null
}

/** O simulado final de Computação do Explorador (a casca dele, num trecho só). */
export function computacaoDoExplorador(content: LearnerActivityContent): boolean {
  return content.assessmentSubject === 'computacao' && faixaDoSimulado(content) === 'explorador'
}

/** As faixas com a 2ª fase em itens (a questão explicada é o item c). */
const COM_ITENS = new Set(['inventor', 'arquiteto', 'visionario', 'realizador'])
/**
 * As faixas cuja questão de escolha tem sempre a alternativa reservada (`blank`, entregar em
 * branco): cinco alternativas nas provas de Matemática e de Educação financeira, de quatro a cinco
 * na de Computação.
 */
const COM_BRANCO = new Set(['construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'])
/** O título da prova de Educação financeira, o mesmo em todas as faixas. */
export const TITULO_DE_FINANCAS = 'Simulado de educação financeira'
/** As faixas com a casca do simulado de Computação. */
const FAIXAS_DE_COMPUTACAO = new Set(['explorador', ...COM_BRANCO])

/**
 * As questões, quando TODOS os passos são de escolha ou de número (a prova inteira numa atividade
 * só) ou, no Inventor e no Arquiteto, também os itens explicados da 2ª fase (cada um o item c de
 * uma questão em itens). Não confere o modo: quem decide se é o simulado (e se a faixa aceita a
 * questão de número) é o detector do app.
 */
export function lerSimulado(content: LearnerActivityContent): Simulado | null {
  const computacao = content.assessmentSubject === 'computacao'
  const faixa = faixaDoSimulado(content) ?? ''
  // Sem saber a faixa (ou na Faísca), a prova de Computação fica no player geral.
  if (computacao && !FAIXAS_DE_COMPUTACAO.has(faixa)) return null
  if (!content.steps.length) return null
  // As provas antigas de Matemática trazem uma ilustração que só repete o enunciado: ali ela não entra.
  const financeiro =
    !computacao &&
    (content.title === TITULO_DE_FINANCAS ||
      content.pedagogicalClassifications?.some(
        (item) => item.ageBand === faixa && item.topic === 'Educação financeira',
      ))
  const comIlustracao = computacao || financeiro
  // No Explorador, as questões curtas de Computação são uma prova só, sem pausa no meio.
  const trechos =
    computacao && faixa === 'explorador'
      ? [{ inicio: 0, fim: content.steps.length - 1 }]
      : trechosDaProva(content.steps.length)
  const criterios = new Map(content.criteria.map((item) => [item.id, item.statement]))
  const questoes: Questao[] = []
  for (const [index, step] of content.steps.entries()) {
    if (step.workspace.kind !== 'interactive') return null
    const interaction = step.workspace.interaction
    const base = {
      stepId: step.id,
      numero: index + 1,
      enunciado: interaction.prompt,
      figura:
        interaction.figure?.kind === 'explorador' ||
        (comIlustracao && interaction.figure?.kind === 'illustration')
          ? interaction.figure
          : null,
      tema: temaDo(step.criterionIds.map((id) => criterios.get(id)).find(Boolean)),
      trecho: Math.max(
        0,
        trechos.findIndex((t) => index >= t.inicio && index <= t.fim),
      ),
    }
    if (interaction.kind === 'numeric') {
      // O teclado da tela só escreve inteiros.
      const formas = interaction.config.acceptedForms
      if (formas.length !== 1 || formas[0] !== 'integer') return null
      const leitura = interaction.config.readingParts
      questoes.push({
        ...base,
        tipo: 'numero',
        alternativas: [],
        unidade: interaction.config.unit?.symbol ?? null,
        ...(leitura ? { leitura: { sei: [...leitura.know], pede: leitura.asks } } : {}),
      })
      continue
    }
    if (interaction.kind === 'justification') {
      // Só do Inventor em diante há a questão explicada (o item c da 2ª fase ou da questão aberta).
      if (!COM_ITENS.has(faixa)) return null
      const partes = interaction.config.partPrompts
      questoes.push({
        ...base,
        tipo: 'explicacao',
        alternativas: [],
        unidade: null,
        limite: interaction.config.maxLength,
        ...(partes
          ? { partes: partes.map((p) => ({ label: p.label, placeholder: p.placeholder })) }
          : {}),
      })
      continue
    }
    if (interaction.kind !== 'choice') return null
    const alternativas = interaction.config.choices
      .filter((choice) => choice.id !== EM_BRANCO)
      .map((choice, k) => ({
        id: choice.id,
        letra: LETRAS[k] ?? String(k + 1),
        label: choice.label,
        ...(choice.visual ? { visual: choice.visual } : {}),
      }))
    if (alternativas.length < 2) return null
    // A entrega de uma questão pulada usa a alternativa reservada. Outras avaliações
    // continuam no player geral, sem prometer opções que não existem nem enviar um ID inválido.
    if (
      COM_BRANCO.has(faixa) &&
      (alternativas.length > 5 ||
        alternativas.length < (computacao ? 4 : 5) ||
        interaction.config.choices.length !== alternativas.length + 1)
    )
      return null
    const faixas = interaction.config.estimate?.bands
    const leitura = interaction.config.readingParts
    questoes.push({
      ...base,
      tipo: 'escolha',
      alternativas,
      unidade: null,
      ...(computacao ? { emFrases: true as const } : {}),
      ...(faixas ? { estimativa: [faixas[0], faixas[1], faixas[2]] as const } : {}),
      ...(leitura ? { leitura: { sei: [...leitura.know], pede: leitura.asks } } : {}),
    })
  }
  const lidas = COM_ITENS.has(faixa) ? agruparItens(questoes) : questoes
  if (!lidas) return null
  return {
    titulo: content.variantTitle || content.title,
    minutos: content.estimatedMinutes,
    questoes: lidas,
    trechos,
    ...(computacao
      ? { materia: 'computacao' as const }
      : financeiro
        ? { materia: 'educacao-financeira' as const }
        : {}),
  }
}

const ITEM = /^([\s\S]+?)\n\n([abc])\) ([\s\S]+)$/
/**
 * A questão em itens da 2ª fase (Inventor e Arquiteto): cada explicada é o item c de três passos seguidos
 * (a e b de número), com o mesmo contexto. Explicada fora desse molde: a prova não abre.
 */
function agruparItens(questoes: readonly Questao[]): Questao[] | null {
  const lidas = questoes.map((q) => {
    const achado = ITEM.exec(q.enunciado)
    return achado
      ? {
          contexto: (achado[1] as string).trim(),
          letra: achado[2] as LetraDoItem,
          pergunta: (achado[3] as string).trim(),
        }
      : null
  })
  const saida = [...questoes]
  for (const [i, questao] of questoes.entries()) {
    if (questao.tipo !== 'explicacao') continue
    const itens = [i - 2, i - 1, i] as const
    const ok = itens.every((k, n) => {
      const lida = lidas[k]
      return (
        !!lida &&
        lida.letra === (['a', 'b', 'c'] as const)[n] &&
        lida.contexto === lidas[i]?.contexto &&
        questoes[k]?.tipo === (n < 2 ? 'numero' : 'explicacao')
      )
    })
    if (!ok) return null
    for (const k of itens) {
      const lida = lidas[k]
      if (lida) saida[k] = { ...(questoes[k] as Questao), item: { ...lida, primeiro: i - 2 } }
    }
  }
  return saida
}

/** "quatro" ou "cinco": quantas alternativas tem cada questão (sem a de deixar em branco). */
export function quantasAlternativas(simulado: Simulado): string {
  const maior = Math.max(...simulado.questoes.map((q) => q.alternativas.length))
  return maior === 4 ? 'quatro' : 'cinco'
}

/** O trecho que termina nesta questão (e que tem pausa depois); `null` no meio ou no fim. */
export function trechoQueTerminaEm(simulado: Simulado, index: number): number | null {
  const t = simulado.trechos.findIndex((trecho) => trecho.fim === index)
  return t >= 0 && t < simulado.trechos.length - 1 ? t : null
}

/** Só algarismos, até 4 (o que o teclado da tela escreve). */
export const NUMERO_DO_TECLADO = /^\d{1,4}$/
/** A resposta de uma explicada que tem texto, desenho ou fala (o valor dela em `resp`). */
export const EXPLICADA = 'explicada'

/** As três partes do argumento do item c do Arquiteto (o que vou mostrar, por quê, como conferi). */
export type PartesDoArgumento = JustificationParts
export const PARTES_VAZIAS: PartesDoArgumento = { claim: '', reason: '', check: '' }
/** A nota que a criança se dá no item c do Arquiteto (a régua do adulto: 10, 6, 2 ou 0). */
export type NotaDoItem = 10 | 6 | 2 | 0
export const NOTAS_DO_ITEM: readonly NotaDoItem[] = [10, 6, 2, 0]

/**
 * A resposta explicada (Inventor e Arquiteto): o texto e, se houver, o desenho e a fala já
 * enviados. No Arquiteto, o texto escrito vem em três partes (`partes`; o `texto` é a junção, a
 * `answer` que vai ao servidor) e a criança pode se dar uma nota (`nota`).
 */
export type Explicacao = Readonly<{
  texto: string
  desenho?: ExamDrawingRef
  fala?: ExamVoiceRef
  partes?: PartesDoArgumento
  nota?: NotaDoItem
}>
export const EXPLICACAO_VAZIA: Explicacao = { texto: '' }
/**
 * O texto que vai na `answer`: a junção das partes (Arquiteto e Visionário) ou o texto. Com os
 * rótulos da questão (Visionário, `partPrompts`), a junção usa os rótulos dela: o servidor confere.
 */
export const textoDaExplicacao = (e: Explicacao, rotulos?: readonly PromptDaParte[]) =>
  e.partes ? justificationPartsAnswer(e.partes, rotulos) : e.texto
export const explicacaoFeita = (e: Explicacao | null | undefined) =>
  !!e && (textoDaExplicacao(e).trim() !== '' || !!e.desenho || !!e.fala)

/**
 * A resposta guardada de cada questão: a escolha (id da alternativa) ou o número digitado. O
 * branco conta como sem resposta enquanto a prova está aberta (`comBranco` devolve `EM_BRANCO`).
 */
export function escolhasGuardadas(
  simulado: Simulado,
  view: ActivityPlayerView,
  comBranco = false,
): (string | null)[] {
  return simulado.questoes.map((questao) => {
    const state = view.interactions?.find((item) => item.stepId === questao.stepId)?.state
    if (questao.tipo === 'numero') {
      if (state?.kind !== 'numeric') return null
      if (state.blank) return comBranco ? EM_BRANCO : null
      const numero = state.answer.trim()
      return NUMERO_DO_TECLADO.test(numero) ? numero : null
    }
    if (questao.tipo === 'explicacao') {
      if (state?.kind !== 'justification') return null
      if (state.blank) return comBranco ? EM_BRANCO : null
      return state.answer.trim() || state.drawing || state.voice ? EXPLICADA : null
    }
    if (state?.kind !== 'choice' || !state.choiceId) return null
    if (state.choiceId === EM_BRANCO) return comBranco ? EM_BRANCO : null
    return questao.alternativas.some((a) => a.id === state.choiceId) ? state.choiceId : null
  })
}

/** As marcadas para revisar (a bandeirinha), como o servidor guardou no apoio de cada questão. */
export function marcadasGuardadas(simulado: Simulado, view: ActivityPlayerView): boolean[] {
  return simulado.questoes.map(
    (questao) =>
      view.interactions?.find((item) => item.stepId === questao.stepId)?.support?.flagged === true,
  )
}

/** As conferidas ("conferi", Inventor), como o servidor guardou no apoio de cada questão. */
export function conferidasGuardadas(simulado: Simulado, view: ActivityPlayerView): boolean[] {
  return simulado.questoes.map(
    (questao) =>
      view.interactions?.find((item) => item.stepId === questao.stepId)?.support?.checked === true,
  )
}

/**
 * Como a criança disse que conferiu (Arquiteto), pelo apoio do servidor. O método só vale com o
 * "conferi" ligado: o servidor guarda o método mais novo e não o apaga quando ela tira a marca.
 */
export function metodosGuardados(
  simulado: Simulado,
  view: ActivityPlayerView,
): (ActivityCheckMethod | null)[] {
  return simulado.questoes.map((questao) => {
    const apoio = view.interactions?.find((item) => item.stepId === questao.stepId)?.support
    const metodo = apoio?.checkMethod
    return apoio?.checked === true && metodo && ACTIVITY_CHECK_METHODS.includes(metodo)
      ? metodo
      : null
  })
}

/** As alternativas riscadas de cada questão de escolha (Arquiteto), pelo apoio do servidor. */
export function riscadasGuardadas(simulado: Simulado, view: ActivityPlayerView): string[][] {
  return simulado.questoes.map((questao) => {
    if (questao.tipo !== 'escolha') return []
    const riscadas = view.interactions?.find((item) => item.stepId === questao.stepId)?.support
      ?.struck
    return (riscadas ?? []).filter((id) => questao.alternativas.some((a) => a.id === id))
  })
}

/** A faixa estimada de cada questão (Visionário), pelo apoio do servidor; vale a mais nova. */
export function estimativasGuardadas(
  simulado: Simulado,
  view: ActivityPlayerView,
): (ActivityEstimateBand | null)[] {
  return simulado.questoes.map((questao) => {
    const faixa = view.interactions?.find((item) => item.stepId === questao.stepId)?.support
      ?.estimate
    return questao.estimativa && (faixa === 0 || faixa === 1 || faixa === 2) ? faixa : null
  })
}

/** As questões com a folha de consulta aberta (Visionário), pelo apoio do servidor. */
export function consultadasGuardadas(simulado: Simulado, view: ActivityPlayerView): boolean[] {
  return simulado.questoes.map(
    (questao) =>
      view.interactions?.find((item) => item.stepId === questao.stepId)?.support?.consulted ===
      true,
  )
}

/** As questões em que usou a calculadora (Realizador), pelo apoio do servidor. */
export function calculadorasGuardadas(simulado: Simulado, view: ActivityPlayerView): boolean[] {
  return simulado.questoes.map(
    (questao) =>
      view.interactions?.find((item) => item.stepId === questao.stepId)?.support?.calculator ===
      true,
  )
}

/** Por que pulou cada questão (Visionário), pelo apoio do servidor; vale o mais novo. */
export function motivosGuardados(
  simulado: Simulado,
  view: ActivityPlayerView,
): (ActivitySkipReason | null)[] {
  return simulado.questoes.map((questao) => {
    const motivo = view.interactions?.find((item) => item.stepId === questao.stepId)?.support
      ?.skipReason
    return motivo && ACTIVITY_SKIP_REASONS.includes(motivo) ? motivo : null
  })
}

/** As questões que já foram vistas com o relógio à vista (Inventor), pelo apoio do servidor. */
export function relogioGuardado(simulado: Simulado, view: ActivityPlayerView): boolean[] {
  return simulado.questoes.map(
    (questao) =>
      view.interactions?.find((item) => item.stepId === questao.stepId)?.support?.clockShown ===
      true,
  )
}

/** O texto, o desenho e a fala de cada explicada, como o servidor guardou (null nas outras). */
export function explicacoesGuardadas(
  simulado: Simulado,
  view: ActivityPlayerView,
): (Explicacao | null)[] {
  return simulado.questoes.map((questao) => {
    if (questao.tipo !== 'explicacao') return null
    const state = view.interactions?.find((item) => item.stepId === questao.stepId)?.state
    if (state?.kind !== 'justification' || state.blank) return EXPLICACAO_VAZIA
    return {
      texto: state.answer,
      ...(state.drawing ? { desenho: state.drawing } : {}),
      ...(state.voice ? { fala: state.voice } : {}),
      ...(state.parts ? { partes: state.parts } : {}),
      ...(state.selfGrade !== undefined ? { nota: state.selfGrade } : {}),
    }
  })
}

type EstadoDaProva = Extract<
  ActivityInteractionState,
  { kind: 'choice' | 'numeric' | 'justification' }
>

/** Uma frase comprida diminui a letra de todas: na mesma questão, as alternativas são iguais. */
export const alternativasCompridas = (questao: Pick<Questao, 'alternativas'>) =>
  questao.alternativas.some((alternativa) => alternativa.label.length > 22)

/** Folga para o apoio (tempo, leituras, riscadas) e para o envelope do pedido. */
const BYTES_DO_LOTE = ACTIVITY_INTERACTION_REQUEST_MAX_BYTES * 0.75
const BYTES_DO_APOIO = 1024
/**
 * As questões que vão juntas na entrega. Uma prova cabe num lote; só respostas explicadas muito
 * compridas passam do limite do pedido, e aí a entrega sai em mais de um.
 */
export function lotesDaEntrega(
  indices: readonly number[],
  resposta: (index: number) => unknown,
): number[][] {
  const lotes: number[][] = []
  let bytes = 0
  for (const index of indices) {
    const tamanho =
      new TextEncoder().encode(JSON.stringify(resposta(index))).byteLength + BYTES_DO_APOIO
    const lote = lotes.at(-1)
    if (lote && bytes + tamanho <= BYTES_DO_LOTE && lote.length < ACTIVITY_SUBMISSION_ITEMS_MAX) {
      lote.push(index)
      bytes += tamanho
    } else {
      lotes.push([index])
      bytes = tamanho
    }
  }
  return lotes
}

/**
 * O estado que vai ao servidor: a escolha, o número ou a explicação. Entregar sem resposta vai em
 * branco (a alternativa `blank`, ou o número e a explicação com `blank: true`); guardar sem
 * resposta vai vazio. No Arquiteto, a explicação leva as partes (com a `answer` juntada) e a nota
 * que a criança se deu; o branco não leva nenhuma das duas.
 */
export function estadoDaResposta(
  questao: Questao,
  valor: string | null,
  entregar: boolean,
  explicacao?: Explicacao | null,
): EstadoDaProva {
  if (questao.tipo === 'explicacao') {
    const doArquiteto = {
      ...(explicacao?.partes ? { parts: explicacao.partes } : {}),
      ...(explicacao?.nota !== undefined ? { selfGrade: explicacao.nota } : {}),
    }
    return explicacaoFeita(explicacao) && explicacao
      ? {
          kind: 'justification',
          answer: textoDaExplicacao(explicacao, questao.partes),
          ...(explicacao.desenho ? { drawing: explicacao.desenho } : {}),
          ...(explicacao.fala ? { voice: explicacao.fala } : {}),
          ...doArquiteto,
        }
      : entregar
        ? { kind: 'justification', answer: '', blank: true }
        : {
            kind: 'justification',
            answer: explicacao ? textoDaExplicacao(explicacao, questao.partes) : '',
            ...doArquiteto,
          }
  }
  if (questao.tipo === 'numero')
    return valor && valor !== EM_BRANCO
      ? { kind: 'numeric', answer: valor }
      : entregar
        ? { kind: 'numeric', answer: '', blank: true }
        : { kind: 'numeric', answer: '' }
  return { kind: 'choice', choiceId: valor ?? (entregar ? EM_BRANCO : null) }
}

/** O servidor já tem este estado (a mesma escolha, ou o mesmo número e o mesmo branco)? */
export function mesmoEstado(
  atual: ActivityInteractionState | undefined,
  desejado: EstadoDaProva,
): boolean {
  if (!atual || atual.kind !== desejado.kind) return false
  if (atual.kind === 'choice' && desejado.kind === 'choice')
    return atual.choiceId === desejado.choiceId
  if (atual.kind === 'numeric' && desejado.kind === 'numeric')
    return atual.answer === desejado.answer && !!atual.blank === !!desejado.blank
  if (atual.kind === 'justification' && desejado.kind === 'justification')
    return (
      atual.answer === desejado.answer &&
      !!atual.blank === !!desejado.blank &&
      atual.drawing?.key === desejado.drawing?.key &&
      atual.drawing?.bytes === desejado.drawing?.bytes &&
      atual.voice?.key === desejado.voice?.key &&
      atual.voice?.bytes === desejado.voice?.bytes &&
      atual.parts?.claim === desejado.parts?.claim &&
      atual.parts?.reason === desejado.parts?.reason &&
      atual.parts?.check === desejado.parts?.check &&
      atual.selfGrade === desejado.selfGrade
    )
  return false
}

export const provaEncerrada = (view: ActivityPlayerView) => view.attempt.state === 'completed'

export type Correcao = Readonly<{
  /** A escolha entregue, ou o número digitado na questão de número (`null` = em branco). */
  escolha: string | null
  /** A alternativa certa (null na questão de número e sem o review). */
  certa: string | null
  /** A resposta certa escrita, na questão de número ("55" ou "55 cm"); null na escolha. */
  certaTexto: string | null
  acertou: boolean
  peso?: number
  /** O porquê da escolha errada, como o servidor devolveu depois de encerrar. */
  porque: string
  comoPensar: string
  /** A aula do curso (o jogo da mesma parada no Básico da faixa). */
  aula: number | null
  /** Educação financeira: a missão do Básico da faixa que treina a questão. */
  missao?: number
  /** O jogo que treina a questão: o da habilidade (Computação) ou o que ela escreve (Matemática). */
  jogo?: JogoDeComputacao
  /** Só na explicada (Inventor e Arquiteto): um jeito de resolver e a rubrica do adulto (10, 6, 2 e 0). */
  respostaModelo?: string
  rubrica?: readonly string[]
  /** Arquiteto: o porquê e o tipo do engano de cada errada ("Por que as outras não"). */
  porqueDe?: Readonly<Record<string, string>>
  tipoDe?: Readonly<Record<string, ActivityErrorKind>>
  /** Arquiteto: o que o engano da resposta entregue indica (escolha ou o erro típico do número). */
  tipoDaSua?: ActivityErrorKind | null
  /** Arquiteto: o segundo caminho, o "E se…?" e, no item c, as duas respostas para comparar. */
  outroCaminho?: ActivityAlternatePath
  eSe?: ActivityVariation
  comparacao?: ActivityComparison
  /** Visionário: a faixa da estimativa em que a certa está (as faixas são da questão). */
  faixaCerta?: ActivityEstimateBand
  /** Visionário: o valor para mexer na correção (a conta é do core, `investigateActivity`). */
  investigue?: ActivityInvestigate
  /** Realizador: "Onde isso aparece" (onde a conta aparece na vida). */
  ondeAparece?: string
}>

const AULA = /^(?:explorador|construtor|inventor|arquiteto|visionario|realizador)-aula-(\d{1,2})$/
export function aulaDaHabilidade(skillKey: string | null | undefined): number | null {
  const match = skillKey ? AULA.exec(skillKey) : null
  const aula = match ? Number(match[1]) : Number.NaN
  return Number.isInteger(aula) && aula > 0 ? aula : null
}

/**
 * A correção de cada questão, só com a prova encerrada: a certa e o caminho vêm do
 * `assessmentReview`; o porquê da escolhida, do retorno de cada resposta. Sem o review (servidor
 * anterior), o acerto sai do resultado da resposta e a certa fica desconhecida.
 */
export function corrigir(simulado: Simulado, view: ActivityPlayerView): Correcao[] | null {
  if (!provaEncerrada(view)) return null
  const escolhas = escolhasGuardadas(simulado, view, true)
  const faixa = faixaDoSimulado(view.content)
  const daComputacao = simulado.materia === 'computacao'
  return simulado.questoes.map((questao, index) => {
    const review = view.assessmentReview?.find((item) => item.stepId === questao.stepId)
    const jogo = daComputacao
      ? jogoDaHabilidade(faixa, review?.skillKey)
      : jogoDoTreino(faixa, review?.trainingGame)
    const resposta = view.interactions?.find((item) => item.stepId === questao.stepId)
    const escolhida = escolhas[index] ?? null
    const escolha = escolhida === EM_BRANCO ? null : escolhida
    const certa = review?.answerId ?? null
    // A de número não tem alternativa: o acerto é o resultado que o servidor deu à resposta. A
    // explicada não tem acerto: o adulto confere pela rubrica.
    const acertou =
      questao.tipo === 'explicacao'
        ? false
        : certa
          ? escolha === certa
          : resposta?.result === 'passed'
    // Quando o porquê da errada é o próprio "como pensar", ele aparece uma vez só na tela.
    const retorno = resposta?.feedback ?? ''
    const porque = retorno.trim() === (review?.explanation ?? '').trim() ? '' : retorno
    // O tipo do engano: o da alternativa escolhida; no número, o do erro típico que ela escreveu
    // (pelo valor ou pelo porquê que o avaliador devolveu).
    const tipoDaSua =
      acertou || !escolha
        ? null
        : questao.tipo === 'escolha'
          ? (review?.errorKindByChoiceId?.[escolha] ?? null)
          : questao.tipo === 'numero'
            ? (review?.misreads?.find(
                (m) => m.value === Number(escolha) || m.feedback.trim() === porque.trim(),
              )?.kind ?? null)
            : null
    return {
      escolha,
      certa,
      certaTexto: questao.tipo === 'numero' ? (review?.answerText ?? null) : null,
      acertou,
      ...(review?.assessmentWeight !== undefined ? { peso: review.assessmentWeight } : {}),
      porque,
      comoPensar: review?.explanation ?? '',
      aula: aulaDaHabilidade(review?.skillKey),
      ...(review?.trainingMission ? { missao: review.trainingMission } : {}),
      ...(jogo ? { jogo } : {}),
      ...(review?.sampleResponse ? { respostaModelo: review.sampleResponse } : {}),
      ...(review?.rubric ? { rubrica: review.rubric } : {}),
      ...(review?.feedbackByChoiceId ? { porqueDe: review.feedbackByChoiceId } : {}),
      ...(review?.errorKindByChoiceId ? { tipoDe: review.errorKindByChoiceId } : {}),
      ...(review?.errorKindByChoiceId || review?.misreads ? { tipoDaSua } : {}),
      ...(review?.alternatePath ? { outroCaminho: review.alternatePath } : {}),
      ...(review?.variation ? { eSe: review.variation } : {}),
      ...(review?.comparison ? { comparacao: review.comparison } : {}),
      ...(review?.estimateBand !== undefined ? { faixaCerta: review.estimateBand } : {}),
      ...(review?.investigate ? { investigue: review.investigate } : {}),
      ...(review?.whereItAppears ? { ondeAparece: review.whereItAppears } : {}),
    }
  })
}

/** "Treinar: missão 07" (Educação financeira, em todas as faixas). */
export const rotuloDaMissao = (missao: number) =>
  `Treinar: missão ${String(missao).padStart(2, '0')}`

/** O final da linha do "Vale treinar" na prova de Educação financeira (" · missão 07"). */
export const missaoNoResumo = (c: Correcao | undefined) =>
  c?.missao ? ` · missão ${String(c.missao).padStart(2, '0')}` : ''

/** A pontuação aparece quando todo o gabarito da tentativa informa os pesos. */
export function textoDosPontos(correcao: readonly Correcao[] | null): string | null {
  if (!correcao?.length) return null
  let total = 0
  let pontos = 0
  for (const item of correcao) {
    if (item.peso === undefined) return null
    total += item.peso
    if (item.acertou) pontos += item.peso
  }
  return `${pontos} de ${total} pontos`
}

/**
 * O que o Zappy lê numa questão: o enunciado e as alternativas ("A, 542. B, 524."); na de número,
 * o enunciado e o convite ao teclado.
 */
export function leituraDaQuestao(questao: Questao): string[] {
  if (questao.tipo === 'numero')
    return [questao.enunciado, 'Escreva o número com o teclado da tela.']
  return [
    questao.enunciado,
    `${questao.alternativas.map((a) => `${a.letra}, ${a.label}`).join('. ')}.`,
  ]
}

/** A posição do endereço no `treinos`: o jogo de Computação, a missão ou o jogo da aula. */
export const chaveDoTreino = (c: Correcao) => c.jogo?.chave ?? c.missao ?? c.aula ?? 0

/** "Falta 1 questão." / "Faltam 3 questões." */
export function faltamTexto(faltam: number) {
  return faltam === 1 ? 'Falta 1 questão.' : `Faltam ${faltam} questões.`
}

/** Os temas que valem treinar, um por linha, até `limite`, e "e mais N". */
export function valeTreinar(
  simulado: Simulado,
  correcao: readonly Correcao[],
  limite: number,
): string {
  const erradas = simulado.questoes.flatMap((questao, i) => {
    const c = correcao[i]
    if (c?.acertou) return []
    // Em Matemática o jogo já tem o nome curto ("jogo 19 do Intermediário").
    const jogo = c?.jogo && (c.jogo.curto ?? `jogo ${c.jogo.titulo}`)
    const tema = questao.tema ?? `Questão ${questao.numero}`
    return [`${questao.numero}. ${tema}${jogo ? ` · ${jogo}` : missaoNoResumo(c)}`]
  })
  if (!erradas.length) return 'Nada! Você acertou todas.'
  const mais = erradas.length - limite
  return [
    ...erradas.slice(0, limite),
    ...(mais > 0 ? [`e mais ${mais}: veja na correção`] : []),
  ].join('\n')
}

// ── O tempo e as leituras de cada questão (medidos no aparelho) ─────────────────────────────

/** Cada trecho contínuo com a questão na tela vale no máximo 10 minutos (página esquecida). */
export const TEMPO_MAXIMO_SEGUIDO_MS = 10 * 60_000

/** O acumulado de cada questão: milissegundos na tela e quantas vezes pediu a leitura. */
export type MedidasDoSimulado = Readonly<{ ms: readonly number[]; leituras: readonly number[] }>

/** O apoio que vai em cada `save`/`submit`: a leitura é apoio de acesso, não pista. */
export type ApoioDaQuestao = Readonly<{
  access: boolean
  solutionHint: false
  openedHints: 0
  readAloud: number
  activeSeconds: number
}>

const inteiro = (valor: unknown) =>
  typeof valor === 'number' && Number.isFinite(valor) && valor > 0 ? Math.round(valor) : 0

/**
 * O relógio das questões. Só conta entre `abrir(q)` e `fechar()` (quem chama abre com a tela da
 * questão aberta e a página visível); cada trecho contínuo para em `TEMPO_MAXIMO_SEGUIDO_MS`.
 * `relogio` em milissegundos (`performance.now` no aparelho, falso nos testes).
 */
export function medidorDoSimulado(
  total: number,
  relogio: () => number,
  inicial?: Partial<MedidasDoSimulado>,
) {
  const ms = Array.from({ length: total }, (_, i) => inteiro(inicial?.ms?.[i]))
  const leituras = Array.from({ length: total }, (_, i) =>
    Math.min(ACTIVITY_READ_ALOUD_MAX, inteiro(inicial?.leituras?.[i])),
  )
  let aberto: { q: number; desde: number; contado: number } | null = null
  /** Passa para a questão o que correu do trecho aberto até agora (sem fechar). */
  const contar = () => {
    if (!aberto) return
    const corrido = Math.min(TEMPO_MAXIMO_SEGUIDO_MS, Math.max(0, relogio() - aberto.desde))
    ms[aberto.q] = (ms[aberto.q] ?? 0) + Math.max(0, corrido - aberto.contado)
    aberto.contado = Math.max(aberto.contado, corrido)
  }
  return {
    abrir(q: number) {
      if (q < 0 || q >= total || aberto?.q === q) return
      contar()
      aberto = { q, desde: relogio(), contado: 0 }
    },
    fechar() {
      contar()
      aberto = null
    },
    ouviu(q: number) {
      if (q < 0 || q >= total) return
      leituras[q] = Math.min(ACTIVITY_READ_ALOUD_MAX, (leituras[q] ?? 0) + 1)
    },
    apoio(q: number): ApoioDaQuestao {
      contar()
      const readAloud = leituras[q] ?? 0
      return {
        access: readAloud > 0,
        solutionHint: false,
        openedHints: 0,
        readAloud,
        activeSeconds: Math.min(ACTIVITY_ACTIVE_SECONDS_MAX, Math.round((ms[q] ?? 0) / 1000)),
      }
    },
    medidas(): MedidasDoSimulado {
      contar()
      return { ms: ms.map((valor) => Math.round(valor)), leituras: [...leituras] }
    },
  }
}
export type MedidorDoSimulado = ReturnType<typeof medidorDoSimulado>
