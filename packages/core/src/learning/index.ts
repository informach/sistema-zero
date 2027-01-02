import { collectedSchema, type Info, readyActivities } from '../course-tools'

/** Shared learning contracts. No framework, persistence or editor dependency. */

export * from './art-slots'
export * from './authoring'
export * from './authoring-manifest-projection'
export * from './cena-viva-result'
export type { ChangedGamePositionRule, CollectionMemoryRule } from './collection-memory'
export * from './conheca'
// O codificador do que o executor viu: o piloto do Estúdio ("Meus testes") o injeta pela fonte.
export { createExecutionObservationCodec } from './execution-observation'
export * from './faisca-game-activity'
export * from './gallery-delivery'
export * from './gallery-studio-source'
export * from './game-causality'
export * from './legacy-layout'
export * from './legacy-studio-solutions'
export * from './lesson-brief'
export * from './lesson-project-examples-gate'
export * from './manifest-quiz'
export * from './molda-block'
export * from './objective-entry-report'
export type { ObjectiveSymbol } from './objective-symbols'
export * from './pensa-block'
export * from './prediction-context'
export * from './project-execution'
export * from './project-structure'
export * from './project-symbol-resolution'
export * from './python-project-checks'
export * from './python-project-execution'
export * from './quiz'
export * from './requirements'
export * from './section-progression'
export * from './section-templates'
export * from './studio-project-example-change'
export * from './studio-project-examples'
export * from './video-watch'

import { CommerceBlockSchema } from '../commerce'
import {
  type CertificateSignatureRole,
  isCertificateSignatureRole,
  signatureCredentialsIssue,
} from '../course/certificate'
import { isSkillList, SKILL_LIST_ISSUE, type SkillId } from '../skills'
import { isStudioAuthoringProject } from '../studio/authoring-project'
import { STUDIO_PROJECT_FORMAT_VERSION } from '../studio/project-format'
import { StudioPythonLearningLevelSchema } from '../studio/python-learning'
import type { PintaArtSlot, StudioArtSlotImport } from './art-slots'
import { type ConhecaBlock, conhecaBlockIssue } from './conheca'
import {
  evaluateFaiscaGameActivity,
  type FaiscaGameActivity,
  type FaiscaGameMomentoResult,
  type FaiscaRodadaEvaluator,
  isFaiscaGameActivity,
  isPublicFaiscaGameActivity,
  type PublicFaiscaGameActivity,
  publicFaiscaGameActivity,
} from './faisca-game-activity'
import { type GalleryDeliveryConfig, isGalleryDeliveryConfig } from './gallery-delivery'
import { lessonBriefIssue } from './lesson-brief'
import { type MoldaLessonBlock, moldaLessonBlockIssue } from './molda-block'
import { type PensaLessonBlock, pensaLessonBlockIssue } from './pensa-block'
import { PintaLessonModelSchema } from './pinta-lesson-model'
import { isLearningPredictionContext, type LearningPredictionContext } from './prediction-context'
import {
  castText,
  evaluateExperimentation,
  isSceneActivity,
  openScene,
  readExperimentSession,
  SCENE_IDS,
  SCENE_QUESTIONS,
  type SceneActivity,
  type SceneId,
  type SceneVozes,
  sceneActivityForReading,
  sceneGoalIds,
  sceneHintsFor,
  sceneStart,
  sceneTargets,
} from './scene'
import { isSectionCompletion, type SectionCompletion } from './section-progression'
import {
  readManifestStudioProjectExamples,
  type StudioProjectExamples,
  studioLessonProjectExamplesIssues,
  studioProjectExampleEnvironmentIssues,
  studioProjectExampleSectionIssues,
} from './studio-project-examples'
export const SECTION_INTENTS = [
  'presentation',
  'exploration',
  'explanation',
  'application',
  'delivery',
  'material',
  'closing',
] as const
export type SectionIntent = (typeof SECTION_INTENTS)[number]
export const SECTION_INTENT_LABELS: Record<SectionIntent, string> = {
  presentation: 'Apresentação',
  exploration: 'Exploração',
  explanation: 'Explicação',
  application: 'Aplicação',
  delivery: 'Entrega e compartilhamento',
  material: 'Material do curso',
  closing: 'Fechamento',
}

export interface LessonSection {
  id: string
  title: string
  objective: string
  intent: SectionIntent
  blockIds: string[]
  workspaceBlockId: string | null
  externalTool: 'estudio' | 'pinta' | null
  /** Authoring-only production requirements. A published lesson cannot contain these. */
  pendingMedia: string[]
  completion?: SectionCompletion
  /**
   * Anotações da professora para esta parte, nas aulas de curso AO VIVO ("mostrar o bloco de
   * colisão, desenhar a seta no sprite"). Só a autoria e a sala da professora leem; a view do
   * aluno NUNCA leva o campo. Até `TEACHER_NOTES_MAX` caracteres.
   */
  teacherNotes?: string
  /**
   * As habilidades que esta parte pratica (Mapa de habilidades, Famílias e Escolas, lote 5; ids de
   * `@sistemazero/core/skills`). Só a autoria e as leituras para os adultos usam; a view do aluno
   * NUNCA leva o campo.
   */
  skills?: SkillId[]
}

export const TEACHER_NOTES_MAX = 4000

/**
 * As anotações são opcionais e cabem em `TEACHER_NOTES_MAX`. Texto em branco é aceito (o editor
 * guarda o campo como a autora deixou); quem lê decide se há o que mostrar.
 */
export function isTeacherNotes(value: unknown): value is string | undefined {
  return value === undefined || (typeof value === 'string' && value.length <= TEACHER_NOTES_MAX)
}

export interface LearningChoice {
  id: string
  label: string
}
export interface LearningCheckpoint {
  prompt: string
  choices: LearningChoice[]
  correctChoiceId: string
  explanation: string
}

/**
 * A PREVISÃO: a pergunta que vem ANTES de a criança mexer.
 *
 * É o padrão mais forte do Brilliant — "o que você acha que vai acontecer?" — e o mais barato
 * de trazer, porque quem responde não é o servidor: é a própria cena, quando ela roda.
 *
 * ⚠️⚠️ NÃO é um `checkpoint` com outro nome, e é por isso que tem tipo próprio. O checkpoint
 * entra no `passed` do bloco: errá-lo reprova a atividade. Uma previsão errada é o CAMINHO do
 * aprendizado ("achei que subiria, e desceu"), e reprovar por ela ensinaria a criança a não
 * arriscar — que é o contrário do que a cena pede. Por isso ela não tem gabarito obrigatório e
 * nunca entra na avaliação; o `correctChoiceId` existe só para o relatório do professor saber
 * quantos previram o quê.
 */
export interface LearningPrediction {
  /** O assunto apresentado antes da pergunta. */
  context: LearningPredictionContext
  prompt: string
  choices: (LearningChoice & {
    /** Para onde olhar quando a criança escolheu esta opção errada. Ver `ScenePrediction`. */
    shows?: string
  })[]
  /**
   * Opcional, e SEM efeito na conclusão. Serve ao acompanhamento e, desde o lote 2 do raio-x
   * (16/09/2026), a RETOMAR o palpite na tela: por isso ele é público (a previsão não vale nota).
   */
  correctChoiceId?: string
  /** A meta cuja queda responde o palpite. Sem ela, o palpite volta quando a cena conclui. */
  revealOn?: string
}
/** Uma experiência autoral em HTML, isolada num iframe. */
export interface PlatformActivity {
  type: 'platform'
  readyId: string
}
export interface HtmlActivity {
  type: 'html'
  html: string
}

/** Projeto pronto e isolado para a criança brincar antes de editar o próprio jogo. */
export interface ProjectPlayActivity {
  type: 'project-play'
  /** Ausente nos manifestos antigos: concluir por todos os alvos. */
  completion?: 'participation' | 'targets'
  project: unknown
  stage: { width: number; height: number }
  targets: { id: string; label: string; x: number; y: number; width: number; height: number }[]
}

/**
 * Uma experiência pronta, uma interação em HTML personalizada, um projeto para brincar ou o jogo
 * da Faísca (as rodadas do motor das bibliotecas, dentro da aula: `./faisca-game-activity`).
 */
export type LearningActivity =
  | PlatformActivity
  | HtmlActivity
  | SceneActivity
  | ProjectPlayActivity
  | FaiscaGameActivity
export interface InteractiveBlock {
  collects?: Info[]
  kind: 'interactive'
  title: string
  instructions: string
  hints: string[]
  activity: LearningActivity
  required: boolean
  /** A checkpoint is graded on the server, independently of a custom iframe. */
  checkpoint?: LearningCheckpoint
  /** A pergunta de antes. Não é avaliada: ver `LearningPrediction`. */
  prediction?: LearningPrediction
  /**
   * Esta experimentação entra SEM a pergunta do fim.
   *
   * ⚠️⚠️ É a única maneira de uma aula dizer "aqui a criança só mexe". Toda experimentação herda a
   * pergunta do modelo da cena (`SCENE_QUESTIONS[cena].explain`), e escrever a sua no bloco TROCA a
   * pergunta, nunca a tira. Numa aula com quatro cenas seguidas isso dá oito momentos de responder
   * (previsão + pergunta em cada), e a Aula 1 do Corre Dino é a primeira aula da criança: a dona
   * decidiu manter as quatro previsões e deixar a pergunta do fim só em duas cenas.
   *
   * ⚠️ A cena continua CONCLUINDO sozinha: sem pergunta, quem dá a palavra final é a descoberta
   * (`evaluateSceneBlock`), e a seção que tem a cena como critério fecha do mesmo jeito.
   *
   * ⚠️ Só `true`, e só onde ela teria efeito: na EXPERIMENTAÇÃO de cena e sem `checkpoint` escrito
   * no bloco (`isInteractiveBlock` recusa os dois casos). Campo sem efeito é armadilha para quem
   * autora, e "tirar a pergunta" junto de "escrever a minha" seriam duas ordens contrárias.
   */
  semPerguntaFinal?: true
}
/** Authoring, presentation and evidence use the same hints, including curated mission defaults. */
export function learningHints(block: Pick<InteractiveBlock, 'activity' | 'hints'>): string[] {
  // A escada de três degraus do modelo só entra quando o professor não escreveu a dele.
  // ⚠️ E ela passa pelo ELENCO da atividade: as pistas citam o Dino e o cacto pelo nome, e a
  // cena vestida com outro personagem ficaria com a ajuda falando de um terceiro.
  // ⚠️ A atividade sai para uma const: dentro do callback do `map` o TypeScript perde o
  // estreitamento de `block.activity`, e `cast` deixa de existir para ele.
  const atividade = block.activity
  if (atividade.type === 'experimentation' && block.hints.length === 0)
    // ⚠️ Pela `sceneHintsFor` (full review de experiência, A1): com `pilha: 'camadas'` a escada fala do
    // painel Camadas do Pinta, que se lê ao contrário da lista de blocos do Estúdio.
    return sceneHintsFor(atividade).map((h) => castText(h, atividade.cast))
  return block.hints
}
/** Cena, HTML e projeto não carregam gabarito: o que precisa ficar no servidor é o
 *  `correctChoiceId` da pergunta anexa, tratado abaixo. O jogo da Faísca carrega (a solução de
 *  cada rodada) e chega ao navegador sem ela. */
export type PublicLearningActivity =
  | PlatformActivity
  | HtmlActivity
  | SceneActivity
  | ProjectPlayActivity
  | PublicFaiscaGameActivity
/** A previsão que chega ao player sempre tem o contexto que abre a atividade. */
export interface PublicLearningPrediction extends Omit<LearningPrediction, 'context'> {
  context: LearningPredictionContext
}
export interface PublicInteractiveBlock
  extends Omit<InteractiveBlock, 'activity' | 'checkpoint' | 'prediction' | 'semPerguntaFinal'> {
  activity: PublicLearningActivity
  checkpoint?: Omit<LearningCheckpoint, 'correctChoiceId' | 'explanation'>
  /**
   * ⚠️⚠️ A previsão é PÚBLICA inteira, com o `correctChoiceId`, o `revealOn` e os `shows` (lote 2
   * do Raio-X, 16/09/2026). Ela não vale nota, então não é gabarito: é o que o player precisa para
   * RETOMAR o palpite na tela e comparar hipótese e observação sem nota. Podada como o checkpoint,
   * a criança formulava uma hipótese antes de mexer e nunca via o que a cena mostrou.
   * ⚠️ O checkpoint continua podado: aquele entra no `passed`.
   */
  prediction?: PublicLearningPrediction
}
const PUBLIC_ACTIVITY_FIELDS: Record<string, readonly string[]> = {
  // ⚠️ `cast` é PÚBLICO de propósito: é texto que a criança lê, não gabarito. Sem ele na
  // lista, a cena chegaria ao navegador falando de Dino num curso de nave.
  // ⚠️⚠️ `setup` também é PÚBLICO, e por um motivo mais duro que o do elenco: ele é o estado
  // de PARTIDA da cena. Sem ele no navegador, a criança abriria o mundo de fábrica enquanto o
  // servidor avalia o caso do professor — duas cenas diferentes com o mesmo nome.
  // ⚠️ `pilha` é PÚBLICA (full review de experiência, A1): é como a bancada se apresenta. Sem ela no
  // navegador, a Aula 5 do Meu Jeito voltaria a mostrar a lista do Estúdio ao contrário do Pinta.
  experimentation: [
    'type',
    'scene',
    'initialImpulse',
    'instructionAudioUrl',
    // ⚠⚠ PÚBLICO por definição: o dicionário da voz do Zappy é o que o "Ouvir" toca. Fora da
    // lista, o bloco chega ao navegador sem áudio nenhum e a cena volta à voz do sistema, calada
    // quanto ao motivo. Não é gabarito: é o MESMO texto que já está escrito na tela.
    'vozes',
    // O roteiro corrige só a pronúncia, mas é ele que escolhe a chave do MP3. Sem atravessar a
    // projeção pública, o gerador e o player procurariam a fala padrão e ignorariam a correção.
    'zappySpeech',
    'cast',
    // O cenário declarado precisa chegar ao palco da criança.
    'cenario',
    'setup',
    'pilha',
  ],
  platform: ['type', 'readyId'],
  html: ['type', 'html'],
  'project-play': ['type', 'project', 'stage', 'targets', 'completion'],
}
function publicActivity(activity: LearningActivity): PublicLearningActivity {
  // ⚠️⚠️ O jogo da Faísca tem gabarito DENTRO da atividade (a solução de cada rodada): a lista de
  // permitidos dele é aninhada e mora junto do tipo.
  if (activity.type === 'faisca-game') return publicFaiscaGameActivity(activity)
  const permitidos = PUBLIC_ACTIVITY_FIELDS[activity.type]
  if (!permitidos) throw new Error('Tipo de atividade interativa inválido.')
  const cru = activity as unknown as Record<string, unknown>
  const saida: Record<string, unknown> = {}
  for (const campo of permitidos) if (cru[campo] !== undefined) saida[campo] = cru[campo]
  // ⚠️⚠️ A meta que a cena não tem não chega ao navegador (full review final de dados e deploy,
  // MÉDIO-3): um bloco do banco citando um id que não existe sumia da aula e travava a seção
  // obrigatória. Quem autora vê o erro no editor do admin; a criança não perde a aula por isso.
  return sceneActivityForReading(saida) as unknown as PublicLearningActivity
}

/** Answer keys stay on the server, including for custom HTML activities. */
/**
 * O MODELO de palpite oferecido à autoria. O palpite da atividade só existe quando a autora o
 * grava no bloco; a pergunta final ainda pode vir do modelo da cena.
 *
 * O catálogo mantém um bom ponto de partida para a AUTORIA. O admin pode copiar esta previsão ao
 * bloco quando a hipótese for pedagogicamente útil; a projeção pública nunca faz essa escolha pela
 * autora. A pergunta final, ao contrário, continua podendo ser herdada da cena por
 * `blockCheckpoint`.
 *
 * ⚠️ O texto passa pelo ELENCO, como tudo o que a plataforma gera — sem isso uma turma de nave
 * leria a pergunta falando do Dino.
 *
 * ⚠️⚠️ **A busca é opcional (`?.`) de propósito, e o `Record<SceneId, …>` não dispensa isso.**
 * Este modelo de autoria e o resolvedor da pergunta podem rodar sobre conteúdo cru do banco, sem
 * passar pelo guard. Uma linha gravada com um id de cena que não existe mais faria
 * `SCENE_QUESTIONS[a.scene].prediction` LANÇAR, e a exceção derrubaria o GET da aula inteira,
 * não só aquele bloco. Sem modelo, o Admin simplesmente não oferece um palpite inicial.
 */
export function scenePredictionTemplate(
  block: InteractiveBlock,
): PublicLearningPrediction | undefined {
  const a = block.activity
  if (a.type !== 'experimentation') return undefined
  const modelo = SCENE_QUESTIONS[a.scene]?.prediction
  if (!modelo) return undefined
  return {
    context: {
      label: castText(modelo.context.label, a.cast),
      explanation: castText(modelo.context.explanation, a.cast),
    },
    prompt: castText(modelo.prompt, a.cast),
    // ⚠️ O `shows` passa pelo elenco como o rótulo: é a frase que a criança lê logo depois de
    // ver a cena ("Olhe a tela: ela ficou vazia"), e ela cita o personagem.
    choices: modelo.choices.map((c) => ({
      id: c.id,
      label: castText(c.label, a.cast),
      ...(c.shows ? { shows: castText(c.shows, a.cast) } : {}),
    })),
    correctChoiceId: modelo.correctChoiceId,
    ...(modelo.revealOn ? { revealOn: modelo.revealOn } : {}),
  }
}

/** Palpite é opt-in: somente um campo declarado pela autoria chega à criança. */
export function blockPrediction(block: InteractiveBlock): PublicLearningPrediction | undefined {
  return block.prediction
}

/**
 * A pergunta final da experiência dá a palavra final sobre a conclusão do bloco.
 */
export function blockCheckpoint(block: InteractiveBlock): LearningCheckpoint | undefined {
  if (block.checkpoint) return block.checkpoint
  // ⚠️ DEPOIS da pergunta escrita no bloco, de propósito: os dois juntos são recusados na autoria,
  // mas este resolvedor roda sobre o conteúdo CRU do banco, sem passar pelo guard. Se uma linha
  // antiga carregar os dois, quem a criança vê continua sendo a pergunta que alguém escreveu.
  if (block.semPerguntaFinal) return undefined
  const a = block.activity
  if (a.type !== 'experimentation') return undefined
  const modelo = SCENE_QUESTIONS[a.scene]?.explain
  if (!modelo) return undefined
  return {
    prompt: castText(modelo.prompt, a.cast),
    choices: modelo.choices.map((c) => ({ id: c.id, label: castText(c.label, a.cast) })),
    correctChoiceId: modelo.correctChoiceId,
    explanation: castText(modelo.explanation, a.cast),
  }
}

export function publicInteractiveBlock(block: InteractiveBlock): PublicInteractiveBlock {
  // ⚠️ Poda defensiva: a projeção roda sobre o conteúdo CRU do banco, sem passar pelo
  // guard. Uma linha gravada antes desta reescrita pode carregar um gabarito (`solution`) —
  // copiar a atividade inteira mandaria a resposta para o navegador da criança.
  const activity = publicActivity(block.activity)
  const pergunta = blockCheckpoint(block)
  const palpite = blockPrediction(block)
  return {
    kind: 'interactive',
    title: block.title,
    instructions: block.instructions,
    ...(block.collects && collectedSchema.safeParse(block.collects).success
      ? { collects: block.collects }
      : {}),
    hints: block.hints,
    required: block.required,
    activity,
    // ⚠️ Pelos RESOLVEDORES, não pelos campos crus: é aqui que o palpite explicitamente autorado e
    // a pergunta do modelo chegam à criança. A poda do gabarito da PERGUNTA continua a mesma: o
    // `correctChoiceId` e a `explanation` dela não saem daqui em nenhum dos dois caminhos.
    ...(pergunta
      ? {
          checkpoint: {
            prompt: pergunta.prompt,
            choices: pergunta.choices.map((c) => ({ id: c.id, label: c.label })),
          },
        }
      : {}),
    // ⚠️⚠️ A previsão sai INTEIRA (ver `PublicInteractiveBlock.prediction`), mas copiada campo a
    // campo: a projeção roda sobre o conteúdo CRU do banco, e espalhar o objeto levaria junto
    // qualquer chave que uma linha antiga carregasse.
    ...(palpite
      ? {
          prediction: {
            context: {
              label: palpite.context.label,
              explanation: palpite.context.explanation,
            },
            prompt: palpite.prompt,
            choices: palpite.choices.map((c) => ({
              id: c.id,
              label: c.label,
              ...(typeof c.shows === 'string' ? { shows: c.shows } : {}),
            })),
            ...(typeof palpite.correctChoiceId === 'string'
              ? { correctChoiceId: palpite.correctChoiceId }
              : {}),
            ...(typeof palpite.revealOn === 'string' ? { revealOn: palpite.revealOn } : {}),
          },
        }
      : {}),
  }
}
export function isPublicInteractiveBlock(value: unknown): value is PublicInteractiveBlock {
  if (!record(value) || !record(value.activity)) return false
  const a = value.activity
  const checkpoint = value.checkpoint
  if (checkpoint !== undefined && (!record(checkpoint) || !choices(checkpoint.choices)))
    return false
  const prediction = value.prediction
  if (
    prediction !== undefined &&
    (!record(prediction) ||
      !isLearningPredictionContext(prediction.context) ||
      !choices(prediction.choices))
  )
    return false
  return interactiveBlockCheck(
    {
      ...value,
      // ⚠️⚠️ A LEITURA é tolerante com a meta desconhecida (`sceneActivityForReading`). Este guarda roda
      // no NAVEGADOR, contra o catálogo DO NAVEGADOR: com o members à frente numa aba já aberta, uma meta
      // nova derrubaria a atividade inteira. Quem consome lê as metas pelo `sceneTargets`/`sceneSetupGoals`.
      activity: sceneActivityForReading(a),
      // ⚠️⚠️ O `revealOn` é conferido na AUTORIA, nunca aqui (review do lote 2 do Raio-X). Este guarda
      // roda no NAVEGADOR, contra o catálogo DO NAVEGADOR: com o members um deploy à frente (ou numa
      // aba aberta antes do deploy), uma previsão apontando para uma meta nova derrubava a atividade
      // INTEIRA em "precisa de uma configuração válida". Uma meta que o player não conhece só nunca
      // cai, e o palpite volta na conclusão, que é o comportamento sem `revealOn`.
      ...(record(prediction) && typeof prediction.revealOn === 'string'
        ? { prediction: { ...prediction, revealOn: undefined } }
        : {}),
      ...(record(checkpoint) && choices(checkpoint.choices)
        ? {
            checkpoint: {
              ...checkpoint,
              correctChoiceId: checkpoint.choices[0]?.id,
              explanation: 'server',
            },
          }
        : {}),
    },
    true,
  )
}
export type LearningValue = string | number | boolean | null | string[] | Record<string, number>
export type LearningAnswers = Record<string, LearningValue>

// Participar é opcional. O resumo só existe depois das quatro decisões e frases.
export function platformCompleted(id: string, answers: LearningAnswers) {
  if (answers.completed !== true) return false
  function valid(key: string, max = 3) {
    const v = answers[key]
    return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < max
  }
  switch (id) {
    case 'o-que-veio-antes':
      return [
        ['tv', 'pai', 'mistura'],
        ['copo', 'motor', 'voz'],
        ['rosto', 'prato', 'campainha'],
      ].every((choices, n) => choices.includes(String(answers['pick' + (n + 1)])))
    case 'quanto-ele-aguenta':
      return (
        [
          ['acolher', 'comprar', 'negar'],
          ['encher', 'distrair', 'aguardar'],
          ['dica', 'decidir', 'assumir'],
        ].every((choices, n) => choices.includes(String(answers['pick' + (n + 3)]))) &&
        ['deu', 'cedo', 'parou', 'passou'].includes(String(answers.day)) &&
        ['pouco', 'cedo', 'parou', 'passou', 'amanha'].includes(String(answers.night)) &&
        (answers.day !== 'deu' ||
          ['carinho', 'vontade', 'descricao'].includes(String(answers.pick1)))
      )
    case 'qual-pedido-cabe':
      return [
        ['ajuda', 'pausa', 'nervoso', 'vez'],
        ['falar', 'geladeira', 'entregar'],
        ['abrir', 'esperar', 'exigir'],
        ['ajuda', 'pausa', 'nervoso', 'vez'],
        ['cartao', 'explicar', 'levantar'],
        ['exigir', 'aceitar', 'terminar'],
        ['canto', 'perguntar', 'puxar'],
        ['ajuda', 'pausa', 'nervoso', 'vez'],
        ['gesto', 'falar', 'aparelho'],
      ].every((choices, n) => choices.includes(String(answers['pick' + (n + 1)])))
    case 'treino-da-hora-dificil':
      return [
        ['aguardar', 'varanda', 'brincar'],
        ['obedecer', 'permitir', 'proteger'],
        ['espaco', 'toque', 'dizer'],
        ['discutir', 'calar', 'pedir'],
        ['presenca', 'bolo', 'perguntar'],
        ['festa', 'agua', 'conversar'],
      ].every((choices, n) => choices.includes(String(answers['pick' + (n + 1)])))
    case 'antes-de-comecar':
      return answers.responded === true
    case 'antes-de-ir':
      return answers.compared === true
    case 'mapa-de-interesses':
      return answers.unknown === true || answers.hasUse === true
    case 'o-que-entrou-em-acao':
      return [0, 1, 2, 3, 4, 5].every((i) => valid('scene' + i, 4))
    case 'o-que-treinar': {
      const s = answers.selection
      return (
        Array.isArray(s) &&
        s.length > 0 &&
        s.length <= 2 &&
        new Set(s).size === s.length &&
        s.every((i) => /^[0-9]$/.test(i))
      )
    }
    case 'assiste-comigo':
    case 'quem-ta-do-outro-lado':
      return [0, 1, 2].every((i) => valid('pick' + i))
    case 'uma-rodada-do-seu-lado':
      return valid('look') && valid('reply') && valid('genre', 6)
    case 'atelie-de-ideias':
      return valid('request') && valid('response') && valid('partner', 4)
    case 'esconderijo-do-filhote': {
      const paths = answers.paths
      return (
        Array.isArray(paths) &&
        paths.length === 2 &&
        new Set(paths).size === 2 &&
        paths.every((x) => /^[0-3]$/.test(x)) &&
        typeof answers.good === 'string' &&
        paths.includes(answers.good) &&
        valid('ending') &&
        valid('other') &&
        answers.fix === 1
      )
    }
    case 'da-pra-concluir-isso':
      return (
        valid('reply') && [0, 1, 2].every((i) => [0, 1, 2].every((j) => answers['q' + i + j] === 0))
      )
    case 'tres-jeitos-de-ajudar':
      break
    default:
      return false
  }
  return ['method', 'phrase'].every((prefix) =>
    [0, 1, 2, 3].every((i) => {
      const value = answers[prefix + i]
      return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 3
    }),
  )
}
/** Contexto de leitura. Não faz parte da resposta da atividade que o recebe. */
export interface FamilyInterestMap {
  topics: number[]
  uses: number
  /** Apenas o caderno privado do adulto recebe estas escolhas, sempre sem texto livre. */
  plan?: LearningAnswers
}
// Edição 7: 84 temas ilustrados, “Outro assunto” (7) e “Ainda vou descobrir” (8).
// Não transportar texto, o rascunho ou outras respostas do bloco para a aula de destino.
export function confirmedFamilyInterests(answers: LearningAnswers): FamilyInterestMap | undefined {
  if (answers.ed !== 7) return
  const data = answers.passo === 2 ? answers : answers.mapa
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.passo !== 2) return
  const uses = data.usos
  if (typeof uses !== 'number' || !Number.isInteger(uses) || uses < 1 || uses > 256) return
  if (data.tema === undefined || (data.terceiro !== undefined && data.segundo === undefined)) return
  const topics: number[] = []
  for (const id of [data.tema, data.segundo, data.terceiro]) {
    if (id === undefined) break
    if (
      typeof id !== 'number' ||
      !Number.isInteger(id) ||
      id < 0 ||
      id >= 86 ||
      topics.includes(id)
    )
      return
    topics.push(id)
  }
  if (topics.includes(8) && topics.length > 1) return
  return { topics, uses }
}

export interface LearningResult {
  participated: boolean
  passed: boolean
  feedback: string
  verifiedBy: 'server' | 'client'
  /** Exploration is evidence of manipulating a model, not a claim of conceptual mastery. */
  evidence?: 'exploration' | 'understanding'
  /** Jogo da Faísca: a conferência do momento pedido (a fala e o que a tela destaca). */
  momento?: FaiscaGameMomentoResult
}
export interface LearningBlockProgress {
  blockId: string
  revision: string
  positionSeconds: number | null
  answers: LearningAnswers
  hintsUsed: number
  attemptsCount: number
  result: LearningResult | null
  updatedAt: string
}
export interface LessonLearningProgress {
  sectionId: string | null
  blocks: LearningBlockProgress[]
}
export interface LearningAttemptView {
  id: string
  blockId: string
  revision: string
  answers: LearningAnswers
  hintsUsed: number
  result: LearningResult
  createdAt: string
}
export interface LessonLearningReport {
  sectionProgress?: import('./section-progression').SectionProgressView
  milestones?: import('./section-progression').SectionProgressRecord[]
  evidence?: LessonEvidence[]
  evidenceNextCursor?: string | null
  lessonTitle: string
  sections: LessonSection[]
  activities: Array<{ id: string; revision: string; content: PublicInteractiveBlock }>
  lessonId: string
  userId: string
  sectionId: string | null
  blocks: LearningBlockProgress[]
  attempts: LearningAttemptView[]
}
export interface LearningTopicSummary {
  lessonId: string
  lessonTitle: string
  topics: string[]
}

export interface LessonEvidence {
  id: string
  kind: 'section_project' | 'platform_action' | 'quiz' | 'studio'
  blockId: string | null
  sectionId: string | null
  revision: string
  createdAt: string
  payload: unknown
}

export interface LessonEvidencePage {
  items: LessonEvidence[]
  nextCursor: string | null
}

export const MAX_LEARNING_STATE_BYTES = 32_000
export const LEARNING_PROTOCOL = 'sz-learning-v1'
export interface LearningFrameMessage {
  protocol: typeof LEARNING_PROTOCOL
  instance: string
  event: 'ready' | 'state' | 'participated' | 'resize'
  state?: LearningAnswers
  height?: number
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function text(value: unknown, max = 10_000): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}
function strings(value: unknown, max = 100): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= max &&
    value.every((v) => typeof v === 'string' && v.length <= 10_000)
  )
}
function choices(value: unknown): value is LearningChoice[] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.length <= 20 &&
    value.every((v) => record(v) && text(v.id, 80) && text(v.label, 2000)) &&
    new Set(value.map((v: LearningChoice) => v.id)).size === value.length
  )
}
export function isLearningAnswers(value: unknown): value is LearningAnswers {
  if (!record(value) || Object.keys(value).length > 40) return false
  return (
    Object.entries(value).every(([key, v]) => {
      if (!/^[a-zA-Z][\w-]{0,79}$/.test(key)) return false
      if (v === null || typeof v === 'boolean') return true
      if (typeof v === 'string') return v.length <= 8000
      if (typeof v === 'number') return Number.isFinite(v)
      if (Array.isArray(v)) return strings(v, 100)
      return (
        record(v) &&
        Object.keys(v).length <= 20 &&
        Object.entries(v).every(
          ([k, n]) =>
            /^[a-zA-Z][\w-]{0,79}$/.test(k) && typeof n === 'number' && Number.isFinite(n),
        )
      )
    }) && new TextEncoder().encode(JSON.stringify(value)).byteLength <= MAX_LEARNING_STATE_BYTES
  )
}
export function isInteractiveBlock(value: unknown): value is InteractiveBlock {
  return interactiveBlockCheck(value, false)
}
/**
 * `publico`: o bloco como chega ao navegador (`isPublicInteractiveBlock`). Só muda o jogo da
 * Faísca, que chega sem a solução das rodadas; nos outros tipos a projeção não tira nada que o
 * guard confira.
 */
function interactiveBlockCheck(value: unknown, publico: boolean): boolean {
  if (
    !record(value) ||
    value.kind !== 'interactive' ||
    (value.collects !== undefined && !collectedSchema.safeParse(value.collects).success) ||
    !text(value.title, 200) ||
    !text(value.instructions) ||
    !strings(value.hints, 10) ||
    new Set(value.hints).size !== value.hints.length ||
    typeof value.required !== 'boolean' ||
    !record(value.activity)
  )
    return false
  if (value.checkpoint !== undefined) {
    const c = value.checkpoint
    if (
      !record(c) ||
      !text(c.prompt, 5000) ||
      !choices(c.choices) ||
      !text(c.explanation, 5000) ||
      !c.choices.some((choice) => choice.id === c.correctChoiceId)
    )
      return false
  }
  if (value.prediction !== undefined) {
    const p = value.prediction
    // ⚠️ O gabarito é OPCIONAL aqui, ao contrário do checkpoint: previsão sem resposta certa é
    // legítima ("o que você acha que vai acontecer?" numa cena de exploração livre). Quando
    // existe, ele precisa apontar para uma das alternativas — um id solto seria um relatório
    // dizendo que ninguém previu certo.
    if (
      !record(p) ||
      !isLearningPredictionContext(p.context) ||
      !text(p.prompt, 5000) ||
      !choices(p.choices)
    )
      return false
    if (
      p.correctChoiceId !== undefined &&
      !p.choices.some((choice) => choice.id === p.correctChoiceId)
    )
      return false
    // O "para onde olhar" de cada opção: texto curto, ou nada.
    if (
      !p.choices.every((choice) => {
        const shows = (choice as { shows?: unknown }).shows
        return shows === undefined || text(shows, 2000)
      })
    )
      return false
    // ⚠️ `revealOn` precisa ser uma meta DESTA cena: um id solto é um palpite que só volta na
    // conclusão, sem aviso nenhum a quem escreveu. Fora de cena ele não tem efeito, e campo sem
    // efeito é armadilha para quem autora.
    if (p.revealOn !== undefined) {
      const a = value.activity
      const cena =
        a.type === 'experimentation' && SCENE_IDS.some((s) => s === a.scene)
          ? (a.scene as SceneId)
          : null
      if (typeof p.revealOn !== 'string' || !cena || !sceneGoalIds(cena).includes(p.revealOn))
        return false
    }
  }
  const a = value.activity
  // "Esta cena entra sem a pergunta do fim" só vale onde ela teria efeito; um bloco que escreveu
  // a própria pergunta não pode dar duas ordens contrárias.
  if (value.semPerguntaFinal !== undefined) {
    if (value.semPerguntaFinal !== true || value.checkpoint !== undefined) return false
    if (!record(a) || a.type !== 'experimentation' || !SCENE_IDS.some((s) => s === a.scene))
      return false
  }
  switch (a.type) {
    case 'experimentation':
      // ⚠️⚠️ A cena ACEITA pergunta anexa desde 15/09/2026, e isso já foi proibido: quando a
      // sessão da cena morava em `answers.checkpoint`, a mesma chave guardaria a alternativa
      // escolhida E os pedaços da sessão. Hoje a sessão mora em `answers.sceneCheckpoint` e a
      // colisão não existe mais — o que a proibição custava era o TERCEIRO tempo do ciclo:
      // mexer, prever, e então enunciar a regra com as próprias palavras. Sem ela, a regra só
      // cabia numa seção separada, com outra atividade.
      return isSceneActivity(a)
    case 'platform': {
      const definition = readyActivities.find((r) => r.id === a.readyId)
      return (
        !!definition &&
        Array.isArray(value.collects) &&
        value.collects.length === definition.collects.length &&
        value.collects.every((k) => definition.collects.includes(k))
      )
    }
    case 'html':
      // O HTML de coleta registra participação, inclusive quando a resposta é “ainda não sei”.
      // Nos demais casos essenciais o servidor continua exigindo uma pergunta corrigível.
      return (
        text(a.html, 500_000) &&
        (!value.required ||
          value.checkpoint !== undefined ||
          (Array.isArray(value.collects) && value.collects.length > 0))
      )
    case 'project-play': {
      if (value.checkpoint !== undefined || value.prediction !== undefined) return false
      if (
        a.completion !== undefined &&
        a.completion !== 'participation' &&
        a.completion !== 'targets'
      )
        return false
      const participation = a.completion === 'participation'
      const project = a.project
      const stage = a.stage
      const targets = a.targets
      return (
        record(project) &&
        project.formatVersion === STUDIO_PROJECT_FORMAT_VERSION &&
        text(project.id, 200) &&
        text(project.name, 200) &&
        (project.kind === undefined || project.kind === 'classic') &&
        (project.mode === 'blocks' || project.mode === 'bridge' || project.mode === 'code') &&
        record(project.files) &&
        typeof project.files['index.html'] === 'string' &&
        typeof project.files['style.css'] === 'string' &&
        typeof project.files['script.js'] === 'string' &&
        project.files['script.js'].length <= 500_000 &&
        (participation ||
          (Array.isArray(project.installedExtensions) &&
            project.installedExtensions.some(
              (entry: unknown) => record(entry) && entry.id === 'game-2d',
            ))) &&
        JSON.stringify(project).length <= 1_500_000 &&
        record(stage) &&
        typeof stage.width === 'number' &&
        typeof stage.height === 'number' &&
        Number.isInteger(stage.width) &&
        Number.isInteger(stage.height) &&
        stage.width > 0 &&
        stage.width <= 8192 &&
        stage.height > 0 &&
        stage.height <= 8192 &&
        Array.isArray(targets) &&
        targets.length >= (participation ? 0 : 1) &&
        targets.length <= 12 &&
        targets.every(
          (target: unknown) =>
            record(target) &&
            text(target.id, 80) &&
            text(target.label, 100) &&
            typeof target.x === 'number' &&
            Number.isFinite(target.x) &&
            target.x >= 0 &&
            typeof stage.width === 'number' &&
            target.x <= stage.width &&
            typeof target.y === 'number' &&
            Number.isFinite(target.y) &&
            target.y >= 0 &&
            typeof stage.height === 'number' &&
            target.y <= stage.height &&
            typeof target.width === 'number' &&
            Number.isFinite(target.width) &&
            target.width > 0 &&
            target.x + target.width <= stage.width &&
            typeof target.height === 'number' &&
            Number.isFinite(target.height) &&
            target.height > 0 &&
            target.y + target.height <= stage.height,
        ) &&
        new Set(targets.map((target: { id: string }) => target.id)).size === targets.length
      )
    }
    case 'faisca-game':
      // A conferência é das rodadas, no servidor: pergunta anexa e palpite não cabem aqui.
      if (value.checkpoint !== undefined || value.prediction !== undefined) return false
      return publico ? isPublicFaiscaGameActivity(a) : isFaiscaGameActivity(a)
    default:
      return false
  }
}

export function projectPlayComplete(
  activity: ProjectPlayActivity,
  answers: LearningAnswers,
): boolean {
  if (activity.completion === 'participation') return answers.participated === true
  const found = answers.foundTargets
  return (
    activity.targets.length > 0 &&
    Array.isArray(found) &&
    found.length === activity.targets.length &&
    new Set(found).size === activity.targets.length &&
    activity.targets.every((target) => found.includes(target.id))
  )
}

/**
 * O resultado de uma atividade.
 *
 * A cena guarda a própria sessão e é avaliada pelo motor. No HTML, a pergunta anexa, quando
 * existe, dá a palavra final.
 */
export function evaluateLearning(
  block: InteractiveBlock,
  answers: LearningAnswers,
  /** Só o servidor passa: confere as rodadas do jogo da Faísca (`./faisca-game-server`). */
  conferirRodada?: FaiscaRodadaEvaluator,
): LearningResult {
  const a = block.activity
  if (a.type === 'experimentation')
    return withAttachedQuestion(evaluateSceneBlock(a, answers), block, answers)
  if (a.type === 'project-play') {
    const found = answers.foundTargets
    const passed = projectPlayComplete(a, answers)
    const participation = a.completion === 'participation'
    return {
      participated: participation
        ? answers.participated === true
        : Array.isArray(found) && found.length > 0,
      passed,
      feedback: participation
        ? passed
          ? 'Você experimentou o jogo!'
          : 'Experimente jogar para continuar.'
        : a.completion === 'targets'
          ? passed
            ? 'Você completou os alvos do jogo!'
            : 'Continue procurando os alvos no jogo.'
          : passed
            ? 'Você encontrou todo mundo!'
            : 'Continue procurando os personagens escondidos.',
      verifiedBy: 'client',
    }
  }
  if (a.type === 'faisca-game') {
    if (!conferirRodada)
      return {
        participated: false,
        passed: false,
        feedback: 'O jogo da Faísca é conferido no servidor, na aula de verdade.',
        verifiedBy: 'server',
      }
    const conferido = evaluateFaiscaGameActivity(a, answers, conferirRodada)
    return {
      participated: conferido.participated,
      passed: conferido.passed,
      feedback: conferido.feedback,
      verifiedBy: 'server',
      momento: conferido.momento,
    }
  }
  if (a.type === 'platform') {
    const completed = platformCompleted(a.readyId, answers)
    return { passed: completed, participated: completed, feedback: '', verifiedBy: 'server' }
  }
  if (a.type !== 'html')
    return {
      passed: false,
      participated: false,
      feedback: 'Não foi possível conferir esta resposta.',
      verifiedBy: 'server',
    }

  const participated = answers.participated === true
  let feedback = participated
    ? 'Exploração registrada.'
    : 'Conclua a exploração para registrar sua participação.'
  let verifiedBy: LearningResult['verifiedBy'] = 'client'
  let passed = participated
  if (passed && block.checkpoint) {
    passed = answers.checkpoint === block.checkpoint.correctChoiceId
    verifiedBy = 'server'
    feedback = passed
      ? block.checkpoint.explanation
      : 'Vamos pensar mais um pouco. Consulte a explicação ou uma pista e tente novamente.'
  }
  return { participated, passed, feedback, verifiedBy }
}

/**
 * O recado de uma resposta vinda de uma pergunta que não existe mais. Exportado porque o player
 * reconhece ESTA frase para oferecer "Abrir de novo" no lugar do "tente outra".
 */
export const PERGUNTA_MUDOU = 'Esta pergunta mudou. Abra a aula de novo.'

/**
 * O TERCEIRO tempo do ciclo: mexer, prever, e enunciar a regra.
 *
 * A cena traz a própria evidência e é ela que diz se a criança participou; a pergunta anexa,
 * quando existe, é quem dá a palavra final sobre o `passed` — a mesma regra do HTML e da
 * pergunta solta, e corrigida no servidor do mesmo jeito.
 *
 * ⚠️ Enquanto a cena não foi concluída, a pergunta NÃO reprova: o feedback continua sendo o da
 * cena ("falta ver o que acontece com o y"), que é o que diz à criança o que fazer agora.
 */
function withAttachedQuestion(
  resultado: LearningResult,
  block: InteractiveBlock,
  answers: LearningAnswers,
): LearningResult {
  // ⚠️ O mesmo resolvedor da projeção pública: se a criança VÊ a pergunta do modelo, é essa
  // que o servidor cobra. Lendo o campo cru aqui, a cena passaria sem a pergunta que a tela
  // mostrou — e a tela e o veredito contariam histórias diferentes.
  const pergunta = blockCheckpoint(block)
  if (!pergunta || !resultado.passed) return resultado
  // ⚠️ Uma resposta que não é NENHUMA opção da pergunta de agora vem de uma tela velha: o texto da
  // pergunta mudou (ids novos) enquanto a aba estava aberta. "Ainda não é essa" ali mentiria, e
  // toda opção daquela tela responderia a mesma coisa até um F5 (review do lote 2 do Raio-X).
  if (
    typeof answers.checkpoint === 'string' &&
    !pergunta.choices.some((c) => c.id === answers.checkpoint)
  )
    return { ...resultado, passed: false, verifiedBy: 'server', feedback: PERGUNTA_MUDOU }
  const acertou = answers.checkpoint === pergunta.correctChoiceId
  return {
    ...resultado,
    passed: acertou,
    verifiedBy: 'server',
    // ⚠️ Errar e não ter respondido são coisas diferentes, e davam o MESMO recado: quem tinha
    // escolhido a frase errada lia "agora escolha a frase", que descreve um estado em que ela
    // não está — e sem nenhum sinal de que errou, o caminho natural é reler e reescolher a
    // mesma opção. ⚠️ O gabarito continua sem sair do servidor: o recado diz que não é essa,
    // nunca qual é.
    // ⚠️ Frases de criança (lote 2 do Raio-X): curtas, e sem apontar para um "logo acima" que a
    // tela pode não ter. O player põe o ícone e a cor em volta; aqui fica só a palavra.
    feedback: acertou
      ? pergunta.explanation
      : answers.checkpoint === undefined
        ? 'Última parte: escolha a frase que explica o que aconteceu.'
        : 'Ainda não é essa. Olhe a cena de novo e tente outra.',
  }
}

/** A cena reconstrói a sessão do checkpoint guardado e pergunta ao módulo dela. */
function evaluateSceneBlock(a: SceneActivity, answers: LearningAnswers): LearningResult {
  const parts = answers.sceneCheckpoint
  const session = readExperimentSession(a.scene, parts, a.setup)
  // ⚠️ O ELENCO entra aqui também (achado do full review de 14/09/2026): esta é a avaliação do
  // SERVIDOR, e o `feedback` que ela devolve é gravado na tentativa e lido de volta pelo cartão
  // "Descoberta registrada" e pelo relatório do professor. Sem o elenco, uma turma de nave
  // recebia a frase de sucesso falando de Dino e de cacto.
  const alvo = sceneTargets(a)
  if (!session)
    return evaluateExperimentation(
      a.scene,
      openScene(sceneStart(a)),
      parts === undefined,
      a.cast,
      alvo,
      a.pilha,
    )
  return evaluateExperimentation(
    a.scene,
    session.state,
    true,
    a.cast,
    alvo,
    a.pilha,
    a.setup?.goalCopy,
  )
}

export function isLearningFrameMessage(
  value: unknown,
  instance: string,
): value is LearningFrameMessage {
  if (!record(value) || value.protocol !== LEARNING_PROTOCOL || value.instance !== instance)
    return false
  if (value.event === 'ready') return true
  if (value.event === 'participated')
    return value.state === undefined || isLearningAnswers(value.state)
  if (value.event === 'state') return isLearningAnswers(value.state)
  return (
    value.event === 'resize' &&
    typeof value.height === 'number' &&
    Number.isFinite(value.height) &&
    value.height >= 180 &&
    value.height <= 1600
  )
}

export function defaultLessonSection(
  lessonId: string,
  title: string,
  blockIds: string[],
): LessonSection {
  return {
    id: lessonId,
    title,
    objective: '',
    intent: 'application',
    blockIds,
    workspaceBlockId: null,
    externalTool: null,
    pendingMedia: [],
  }
}

/** Checks referential integrity independently from database ids or UI. */
export function validateLessonSections(
  sections: LessonSection[],
  blocks: { id: string; kind: string }[],
): string | null {
  if (sections.length < 1 || sections.length > 60) return 'A aula precisa ter entre 1 e 60 seções.'
  if (new Set(sections.map((s) => s.id)).size !== sections.length)
    return 'As seções precisam ter identificadores diferentes.'
  const assigned = sections.flatMap((s) => s.blockIds)
  if (
    assigned.length !== blocks.length ||
    new Set(assigned).size !== blocks.length ||
    blocks.some((b) => !assigned.includes(b.id))
  )
    return 'Cada bloco deve pertencer a uma seção, sem duplicação.'
  for (const section of sections) {
    if (Object.hasOwn(section, 'projectExamples') || Object.hasOwn(section, 'solutionProject'))
      return 'Guarde exemplos somente no registro privado do Estúdio.'
    if (
      section.completion?.projectChecks?.some(
        (check) => record(check) && check.skills !== undefined && !isSkillList(check.skills),
      )
    )
      return SKILL_LIST_ISSUE
    if (section.completion !== undefined && !isSectionCompletion(section.completion))
      return 'Critérios de conclusão inválidos.'
    if (!text(section.title, 200) || section.objective.length > 2000)
      return 'Informe um título e um objetivo válido para cada seção.'
    if (!isTeacherNotes(section.teacherNotes))
      return `As anotações de cada parte podem ter até ${TEACHER_NOTES_MAX} caracteres.`
    if (section.skills !== undefined && !isSkillList(section.skills)) return SKILL_LIST_ISSUE
    if (
      section.workspaceBlockId &&
      !blocks.some(
        (b) =>
          b.id === section.workspaceBlockId &&
          (b.kind === 'studio' || b.kind === 'pinta' || b.kind === 'molda' || b.kind === 'pensa'),
      )
    )
      return 'O espaço de trabalho deve ser um Estúdio, Pinta, Molda ou Pensa desta aula.'
    if (section.workspaceBlockId && section.externalTool)
      return 'Escolha um espaço de trabalho incorporado ou uma ferramenta externa.'
  }
  return null
}

/** Portable authoring format. Every non-video block contains its own content. */
export interface LearningManifest {
  version: 5
  /** Explicit retirement of earlier imported instructional blocks, reviewed in the import preview. */
  retireBlockKeys?: string[]
  courseSlug: string
  lessonSlug: string
  title: string
  blocks: Array<
    | {
        key: string
        content:
          | InteractiveBlock
          | ManifestQuiz
          | { kind: 'rich_text'; markdown: string }
          | { kind: 'dialogue'; pose?: string; text: string; vozes?: SceneVozes }
          | {
              kind: 'studio'
              initialProject: unknown
              projectExamples?: StudioProjectExamples
              gallery?: GalleryDeliveryConfig
              purpose?: 'experiment' | 'submission'
              level?: string
              allowBlocks?: string[]
              allowCategories?: string[]
              allowedModes?: Array<'blocks' | 'bridge' | 'code'>
              allowLevelReveal?: boolean
              pythonLevel?: 1 | 2 | 3
              chain?: string
              /** Vagas de arte que o jogo importa (desenhos da criança nos blocos de Pinta). */
              artSlots?: StudioArtSlotImport[]
              showcase?: {
                enabled: boolean
                title?: string
                summary?: string
                defaultCoverUrl?: string
              }
            }
          | {
              kind: 'pinta'
              initialAsset: unknown
              gallery?: GalleryDeliveryConfig
              purpose?: 'experiment' | 'submission'
              allowTools?: string[]
              chain?: string
              /** A vaga de arte que este desenho preenche. */
              artSlot?: PintaArtSlot
              /** A Proposta da parte (Visionário, 18/12/2026). Ver `lesson-brief.ts`. */
              brief?: import('./lesson-brief').LessonBrief
            }
          /** Modelagem 3D (29/11/2026): sem documento, só como começa. Ver `molda-block.ts`. */
          | MoldaLessonBlock
          | PensaLessonBlock
          /** A experiência guiada do ambiente da aula (11/12/2026). Ver `conheca.ts`. */
          | ConhecaBlock
          | import('../commerce').CommerceBlock
          | { kind: 'materials'; title?: string; items: unknown[]; bookPreview?: boolean }
          | {
              kind: 'certificate'
              baseImageUrl?: string
              /** Título do PDF sem imagem base (no Kids, "Certificado de Criador"). */
              title?: string
              introLine?: string
              coursePhrase?: string
              bodyText?: string
              signatures?: Array<{
                imageUrl?: string
                name?: string
                /** Assina como: pela empresa ou como ministrante (30/11/2026). */
                role?: CertificateSignatureRole
                /** Formação e registro do ministrante (até 2 linhas). */
                credentials?: string
              }>
              accentColor?: string
            }
      }
    | { key: string; plannedVideo: string }
  >
  sections: Array<
    Omit<LessonSection, 'id' | 'blockIds' | 'workspaceBlockId'> & {
      key: string
      blockKeys: string[]
      workspaceKey: string | null
    }
  >
}

/**
 * O teto do texto de um item de materiais: o Passo a passo do projeto vai inteiro num item de
 * texto com a prévia em livro. O DTO de publicação do members usa a MESMA constante (com números
 * diferentes, a importação aceitava e a publicação recusava; 29/10/2026).
 */
export const MATERIALS_TEXT_MAX_CHARS = 50_000

function isManifestContent(content: unknown): boolean {
  if (!record(content)) return false
  if (content.kind === 'gift' || content.kind === 'purchase')
    return CommerceBlockSchema.safeParse(content).success
  if (Object.hasOwn(content, 'solutionProject')) return false
  if (Object.hasOwn(content, 'projectExamples') && content.kind !== 'studio') return false
  if (isInteractiveBlock(content) || isManifestQuiz(content)) return true
  if (content.kind === 'rich_text') return text(content.markdown, 50000)
  if (content.kind === 'dialogue')
    return (
      text(content.text, 400) &&
      (content.pose === undefined ||
        (typeof content.pose === 'string' &&
          ['speaking', 'happy', 'thinking', 'celebrating'].includes(content.pose)))
    )
  if (content.kind === 'studio') {
    if (
      content.pythonLevel !== undefined &&
      !StudioPythonLearningLevelSchema.safeParse(content.pythonLevel).success
    )
      return false
    // The full registry is validated once, together with its portable section references below.
    return (
      isStudioAuthoringProject(content.initialProject) &&
      (content.projectExamples === undefined ||
        (record(content.projectExamples) && content.projectExamples.version === 1)) &&
      (content.gallery === undefined || isGalleryDeliveryConfig(content.gallery, 'studio'))
    )
  }
  if (content.kind === 'pinta')
    return (
      lessonBriefIssue(content.brief) === null &&
      ((PintaLessonModelSchema.safeParse(content.initialAsset).success &&
        content.gallery === undefined) ||
        (content.initialAsset === null && isGalleryDeliveryConfig(content.gallery, 'pinta')) ||
        (record(content.initialAsset) &&
          text(content.initialAsset.id, 100) &&
          text(content.initialAsset.name, 100) &&
          typeof content.initialAsset.kind === 'string' &&
          [
            'pixel-sprite',
            'pixel-background',
            'tileset',
            'tilemap',
            'vector-sprite',
            'vector-background',
            'vector-tileset',
          ].includes(content.initialAsset.kind) &&
          (content.gallery === undefined || isGalleryDeliveryConfig(content.gallery, 'pinta'))))
    )
  if (content.kind === 'pensa') return pensaLessonBlockIssue(content) === null
  if (content.kind === 'molda') return moldaLessonBlockIssue(content) === null
  if (content.kind === 'conheca') return conhecaBlockIssue(content) === null
  if (content.kind === 'materials')
    return (
      (content.title === undefined || text(content.title, 120)) &&
      (content.bookPreview === undefined || typeof content.bookPreview === 'boolean') &&
      Array.isArray(content.items) &&
      content.items.length <= 20 &&
      content.items.every(
        (item: unknown) =>
          record(item) &&
          text(item.id, 64) &&
          (item.kind === 'file'
            ? text(item.attachmentId, 64)
            : item.kind === 'text'
              ? text(item.markdown, MATERIALS_TEXT_MAX_CHARS)
              : item.kind === 'link'
                ? text(item.url, 2000) && text(item.label, 200)
                : item.kind === 'image'
                  ? text(item.url, 2000)
                  : item.kind === 'video' && text(item.url, 2000)),
      )
    )
  if (content.kind === 'certificate')
    return (
      (content.title === undefined || text(content.title, 200)) &&
      (content.introLine === undefined || text(content.introLine, 200)) &&
      (content.coursePhrase === undefined || text(content.coursePhrase, 300)) &&
      (content.bodyText === undefined || text(content.bodyText, 2000)) &&
      (content.signatures === undefined || isManifestCertificateSignatures(content.signatures))
    )
  return false
}

/** Até 2 assinaturas: imagem e nome em texto, papel conhecido e formação de até 2 linhas. */
function isManifestCertificateSignatures(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length <= 2 &&
    value.every(
      (signature) =>
        record(signature) &&
        (signature.imageUrl === undefined || text(signature.imageUrl, 2000)) &&
        (signature.name === undefined || text(signature.name, 120)) &&
        (signature.role === undefined || isCertificateSignatureRole(signature.role)) &&
        (signature.credentials === undefined ||
          (typeof signature.credentials === 'string' &&
            signatureCredentialsIssue(signature.credentials) === null)),
    )
  )
}

export function isLearningManifest(value: unknown): value is LearningManifest {
  if (
    !record(value) ||
    value.version !== 5 ||
    !text(value.courseSlug, 200) ||
    !text(value.lessonSlug, 200) ||
    !text(value.title, 200) ||
    !Array.isArray(value.blocks) ||
    value.blocks.length > 200 ||
    !Array.isArray(value.sections) ||
    value.sections.length === 0 ||
    value.sections.length > 59
  )
    return false
  const key = (v: unknown) => typeof v === 'string' && /^[a-z][a-z0-9-]{0,79}$/.test(v)
  if (
    value.retireBlockKeys !== undefined &&
    (!Array.isArray(value.retireBlockKeys) ||
      value.retireBlockKeys.length > 200 ||
      !value.retireBlockKeys.every(key) ||
      new Set(value.retireBlockKeys).size !== value.retireBlockKeys.length)
  )
    return false
  if (
    !value.blocks.every(
      (b) =>
        record(b) &&
        key(b.key) &&
        'plannedVideo' in b !== 'content' in b &&
        !('existing' in b) &&
        ('plannedVideo' in b ? text(b.plannedVideo, 5000) : isManifestContent(b.content)),
    )
  )
    return false
  if (
    !value.sections.every(
      (s) =>
        record(s) &&
        !Object.hasOwn(s, 'projectExamples') &&
        !Object.hasOwn(s, 'solutionProject') &&
        key(s.key) &&
        text(s.title, 200) &&
        typeof s.objective === 'string' &&
        s.objective.length <= 2000 &&
        SECTION_INTENTS.some((intent) => intent === s.intent) &&
        strings(s.blockKeys, 200) &&
        (s.workspaceKey === null || key(s.workspaceKey)) &&
        (s.externalTool === null || s.externalTool === 'estudio' || s.externalTool === 'pinta') &&
        strings(s.pendingMedia, 20) &&
        isTeacherNotes(s.teacherNotes) &&
        (s.skills === undefined || isSkillList(s.skills)) &&
        !(s.workspaceKey && s.externalTool) &&
        s.completion !== undefined &&
        isSectionCompletion(s.completion),
    )
  )
    return false
  const blockKeys = value.blocks.map((b) => b.key)
  const sectionKeys = value.sections.map((s) => s.key)
  const placed = value.sections.flatMap((s) => s.blockKeys)
  const structureValid =
    new Set(blockKeys).size === blockKeys.length &&
    new Set(sectionKeys).size === sectionKeys.length &&
    new Set(placed).size === placed.length &&
    placed.length === blockKeys.length &&
    placed.every((k) => blockKeys.includes(k)) &&
    (!Array.isArray(value.retireBlockKeys) ||
      value.retireBlockKeys.every((k) => !blockKeys.includes(k))) &&
    value.sections.every((s) => s.workspaceKey === null || blockKeys.includes(s.workspaceKey))
  if (!structureValid) return false
  const registries: { blockId: string; bytes: number; registry: StudioProjectExamples }[] = []
  for (const block of value.blocks) {
    if (!record(block.content) || block.content.kind !== 'studio') continue
    const read = readManifestStudioProjectExamples(block.content.projectExamples)
    if (read.kind === 'invalid') return false
    if (read.kind === 'absent') continue
    if (
      block.content.gallery !== undefined ||
      studioProjectExampleSectionIssues(
        read.value,
        block.key,
        value.sections.map((section) => ({
          id: section.key,
          workspaceBlockId: section.workspaceKey,
        })),
      ).length ||
      studioProjectExampleEnvironmentIssues(read.value, block.content.initialProject).length
    )
      return false
    registries.push({ blockId: block.key, bytes: read.bytes, registry: read.value })
    if (studioLessonProjectExamplesIssues(registries).length) return false
  }
  return true
}
export * from './manifest-destination'
export * from './platform-action'

import { isManifestQuiz, type ManifestQuiz } from './manifest-quiz'

export * from './pinta-lesson-delivery'
