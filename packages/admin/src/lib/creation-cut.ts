import { STEP_UP_PROOF_REFUSAL_MESSAGES } from './session-step-up'

/**
 * Virada das criações, lote V7b-admin: o que a página "Virada das criações" mostra (sem servidor).
 * Os passos, a ordem, os textos e os rótulos das contagens. O Members confere tudo de novo; aqui só
 * se explica e se monta o pedido.
 */
export const CREATION_CUT_STEPS = [
  'qualify',
  'precopy',
  'freeze',
  'capture',
  'classify',
  'import',
  'seal',
  'activate',
  'deactivate',
  'abort',
  'unfreeze',
] as const
export type CreationCutStep = (typeof CREATION_CUT_STEPS)[number]

export function isCreationCutStep(value: unknown): value is CreationCutStep {
  return typeof value === 'string' && (CREATION_CUT_STEPS as readonly string[]).includes(value)
}

export interface CreationCutStepInfo {
  /** O identificador do cartão (a pré-cópia aparece duas vezes na ordem). */
  card: string
  step: CreationCutStep
  title: string
  what: string
  next: string
  /** Os textos do cartão com a fonte já virada (só a ancoragem roda depois da virada). */
  afterVirada?: { what: string; next: string }
}

/** A ordem da V7b, cartão por cartão. */
export const CREATION_CUT_FLOW: readonly CreationCutStepInfo[] = [
  {
    card: 'qualify',
    step: 'qualify',
    title: 'Ancorar os sujeitos',
    what: 'Liga ao registro novo, pela revisão da Jornada, cada perfil e cada adulto com criações antigas e também quem tem histórico (Jornada, XP, avatar) sem nenhuma criação antiga. Quem não tem os fatos do Auth fica de fora, com o motivo.',
    next: 'Depois, faça a pré-cópia dos arquivos.',
    afterVirada: {
      what: 'A virada já foi feita. Este passo agora liga ao registro novo as crianças e os adultos que têm histórico (Jornada, XP, avatar) e nenhuma criação antiga: sem ele, a gamificação, as missões e o avatar deles não abrem. Quem tem criações antigas fica de fora, com o motivo.',
      next: 'Pronto. Peça para a criança abrir de novo a área dela e conferir o avatar e as missões.',
    },
  },
  {
    card: 'precopy',
    step: 'precopy',
    title: 'Pré-copiar os arquivos',
    what: 'Planeja a cópia dos arquivos das criações para o armazenamento novo, com o antigo ainda funcionando. Nada muda para as famílias.',
    next: 'Rode o trabalhador dos bytes (o cartão abaixo) até todos os arquivos estarem medidos.',
  },
  {
    card: 'freeze',
    step: 'freeze',
    title: 'Pausar a fonte',
    what: 'A partir daqui as criações antigas só são lidas. Quem salvar uma criação guarda o trabalho no aparelho, e ele sobe depois da virada.',
    next: 'Depois, capture o corte.',
  },
  {
    card: 'capture',
    step: 'capture',
    title: 'Capturar o corte',
    what: 'Tira a fotografia de todas as criações antigas no momento da pausa.',
    next: 'Depois, classifique as chaves.',
  },
  {
    card: 'classify',
    step: 'classify',
    title: 'Classificar as chaves',
    what: 'Decide de quem é cada criação, só com os fatos exatos do Auth. O que não dá para decidir fica pendente, com o motivo.',
    next: 'Depois, faça a pré-cópia de novo, para o que mudou desde a primeira.',
  },
  {
    card: 'precopy-delta',
    step: 'precopy',
    title: 'Pré-copiar o que mudou',
    what: 'A mesma pré-cópia, agora só para o que mudou entre a primeira cópia e a pausa.',
    next: 'Rode o trabalhador dos bytes de novo e então importe.',
  },
  {
    card: 'import',
    step: 'import',
    title: 'Importar as criações',
    what: 'Copia cada criação classificada para o registro novo, uma por vez, com os recibos dos arquivos. Pode levar alguns minutos: aplique de novo até terminar.',
    next: 'Depois, sele o manifesto.',
  },
  {
    card: 'seal',
    step: 'seal',
    title: 'Selar o manifesto',
    what: 'Fecha a lista do corte. Quem ficou de fora fica registrado, com o motivo. Leia os motivos antes de aplicar.',
    next: 'Depois, espere a folga da pausa e ative.',
  },
  {
    card: 'activate',
    step: 'activate',
    title: 'Ativar o armazenamento novo',
    what: 'Passa as criações para o armazenamento novo. Só libera 20 minutos depois da pausa (os envios em andamento terminam antes) e sem nenhum bloqueio.',
    next: 'Depois, avise a equipe para recarregar as abas abertas e confira as criações no navegador.',
  },
]

/** Voltar atrás: só antes de qualquer escrita nova no armazenamento novo. */
export const CREATION_CUT_ROLLBACK: readonly CreationCutStepInfo[] = [
  {
    card: 'deactivate',
    step: 'deactivate',
    title: 'Desativar',
    what: 'Volta à pausa, do armazenamento novo para o antigo. Só funciona se ninguém gravou nada no armazenamento novo desde a ativação.',
    next: 'Depois, aborte o corte para voltar ao legado.',
  },
  {
    card: 'abort',
    step: 'abort',
    title: 'Abortar o corte',
    what: 'Desiste do corte aberto. As criações antigas seguem iguais.',
    next: 'Depois, volte ao legado.',
  },
  {
    card: 'unfreeze',
    step: 'unfreeze',
    title: 'Voltar ao legado',
    what: 'Tira a pausa e apaga a cópia importada no armazenamento novo. As criações antigas nunca mudam.',
    next: 'A fonte volta ao legado. Para tentar de novo, comece uma rodada nova.',
  },
]

/** Os rótulos das contagens que o Members devolve (o resto aparece com o nome técnico). */
export const CREATION_CUT_SUMMARY_LABELS: Readonly<Record<string, string>> = {
  subjects: 'Sujeitos',
  importable: 'Sujeitos importáveis',
  skipped: 'Pulados, por motivo',
  rows: 'Linhas antigas',
  objects: 'Arquivos',
  planned: 'Planejados',
  alreadyPlanned: 'Já planejados',
  measured: 'Medidos',
  blocked: 'Bloqueados, por motivo',
  frozen: 'Pausada agora',
  replayed: 'Já estava feito',
  openCut: 'Corte aberto',
  openCutRevision: 'Revisão do corte',
  begun: 'Corte começado agora',
  pages: 'Páginas capturadas',
  items: 'Chaves',
  unresolved: 'Chaves pendentes',
  revision: 'Revisão',
  anchored: 'Chaves já ancoradas',
  assigned: 'Chaves decididas agora',
  retained: 'Chaves para revisão, por motivo',
  pending: 'Pendentes, por motivo',
  reconciled: 'Chaves atualizadas no corte',
  renewed: 'Vínculos renovados',
  committed: 'Importadas',
  admittedNow: 'Admitidas agora',
  committedNow: 'Importadas agora',
  ready: 'Prontas para importar',
  failed: 'Falharam, por motivo',
  skippedItems: 'Chaves puladas',
  skippedUnresolved: 'Puladas e pendentes',
  activeUnresolved: 'Pendentes de sujeito ativo',
  reasons: 'Pulados, por motivo',
  sealed: 'Selado agora',
  keys: 'Chaves do corte',
  commits: 'Chaves importadas',
  itemsWithoutCommit: 'Chaves sem importação',
  admissionsWithoutCommit: 'Admissões sem importação',
  objectsUnequal: 'Arquivos diferentes da origem',
  nativeRows: 'Linhas novas no armazenamento novo',
  activeSkippedSubjects: 'Sujeitos pulados com histórico',
  activeSkippedReasons: 'Sujeitos pulados com histórico, por motivo',
  activeSkippedAccepted: 'Pulados aceitos',
  drainPending: 'Esperando a folga da pausa',
  blockers: 'Bloqueios',
  activated: 'Ativado agora',
  nativeIntents: 'Envios novos no armazenamento novo',
  baselineRows: 'Linhas novas na ativação',
  baselineIntents: 'Envios novos na ativação',
  changedSubjects: 'Sujeitos com escrita nova',
  importedRows: 'Linhas importadas',
  importedRowsChanged: 'Linhas importadas que mudaram',
  importedRowsMissing: 'Linhas importadas que sumiram',
  erasedDuringFreeze: 'Apagadas por exclusão durante a pausa',
  zeroNativeWrites: 'Sem escrita nova (1 é sim)',
  deactivated: 'Desativado agora',
  aborted: 'Abortado agora',
  openCuts: 'Cortes abertos',
  abortedCuts: 'Cortes abortados',
  purge: 'Cópia a apagar, por tabela',
  changed: 'Linhas importadas que mudaram, por tabela',
  changedRows: 'Linhas importadas que mudaram',
  unfrozen: 'De volta ao legado agora',
  purged: 'Apagadas, por tabela',
  forced: 'Volta forçada',
  owners: 'Donos, por tipo',
  historyOnly: 'Com histórico e sem âncora, sem criações antigas, por tipo',
  alreadyAnchored: 'Já ancorados, por tipo',
  batches: 'Lotes',
  needsReview: 'Precisam de revisão, por motivo',
  handledBefore: 'Já tratados antes',
  handledNow: 'Tratados agora',
  outcomes: 'Resultado, por estado',
  partial: 'Ainda falta (1 é sim)',
}

export function creationCutSummaryLabel(key: string) {
  return CREATION_CUT_SUMMARY_LABELS[key] ?? key
}

/** O estado da fonte, sempre em texto. */
export function creationCutSourceText(mode: string | null) {
  if (mode === 'legacy') return 'Legado: as criações estão no armazenamento antigo.'
  if (mode === 'frozen') return 'Pausada para a virada: as criações antigas só são lidas.'
  if (mode === 'canonical') return 'Virada: as criações estão no armazenamento novo.'
  return 'Sem a linha de controle da fonte.'
}

/** O estado do corte, sempre em texto. */
export function creationCutStateText(state: string | null) {
  const texts: Record<string, string> = {
    capturing: 'Capturando',
    captured: 'Capturado, esperando a classificação e a importação',
    manifest_sealed: 'Selado, pronto para ativar',
    activated: 'Ativado',
    aborted: 'Abortado',
  }
  return state ? (texts[state] ?? state) : 'Nenhum corte aberto'
}

/** "X de Y medidos", com o que falta em texto. */
export function creationCutProgressText(counts: { planned: number; measured: number }) {
  const total = counts.planned + counts.measured
  if (total === 0) return 'Nenhum arquivo planejado ainda.'
  if (counts.planned === 0) return `Todos os ${total} arquivos estão medidos.`
  return `${counts.measured} de ${total} arquivos medidos. Faltam ${counts.planned}.`
}

/** A folga da drenagem: quando a ativação libera, em texto. */
export function creationCutDrainText(drainReadyAt: string | null, now: number) {
  if (!drainReadyAt) return null
  const ready = Date.parse(drainReadyAt)
  if (!Number.isFinite(ready)) return null
  if (ready <= now) return 'A folga da pausa já passou: a ativação pode ser aplicada.'
  const minutes = Math.ceil((ready - now) / 60_000)
  const time = new Date(ready).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `A ativação só libera às ${time} (faltam ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}). A pausa espera 20 minutos para os envios em andamento terminarem.`
}

const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  CREATION_CUT_RECENT_LOGIN_REQUIRED:
    'Este passo pede que você confirme a sua identidade (o login tem mais de 15 minutos).',
  CREATION_CUT_ADMIN_ENVIRONMENT:
    'A virada pela administração só existe na staging. Neste ambiente, nada foi feito.',
  CREATION_HISTORY_UNAVAILABLE:
    'Não foi possível conferir a sua sessão ou o banco agora. Tente de novo em instantes.',
  FORBIDDEN: 'Só a administração, na própria conta, conduz a virada.',
  UNAUTHORIZED: 'Entre de novo com a sua conta da administração.',
  // A senha ou o código errado em "Confirme a sua identidade" (o painel mostra; a sessão segue).
  ...STEP_UP_PROOF_REFUSAL_MESSAGES,
}

export function creationCutErrorMessage(error: { code?: string; message?: string } | null) {
  if (error?.code && ERROR_MESSAGES[error.code]) return ERROR_MESSAGES[error.code] as string
  return error?.message || 'Algo deu errado. Nada foi feito. Tente de novo.'
}

/** Um id de rodada novo (a operação do CLI). */
export function newCreationCutOperation() {
  return crypto.randomUUID()
}

export type CreationCutSummary = Record<string, number | Record<string, number>>
export interface CreationCutPreview {
  step: CreationCutStep
  operation: string
  token: string
  expiresAt: string
  takenAt: string
  sourceMode: string | null
  summary: CreationCutSummary
  drainReadyAt: string | null
  requires: {
    confirmation: string
    acceptSkips: string | null
    force: string | null
    recentLogin: boolean
  }
}
export interface CreationCutApplyResult {
  step: CreationCutStep
  operation: string
  sourceMode: string | null
  summary: CreationCutSummary
  partial: boolean
  token: string | null
}
export interface CreationCutStatus {
  environment: string
  database: string
  takenAt: string
  sourceMode: string | null
  subjects: { total: number; importable: number; skipped: Record<string, number> }
  precopies: { planned: number; measured: number }
  cut: null | {
    state: string
    revision: number
    items: number
    unresolved: number
    anchored: number
    needsResolution: Record<string, number>
    admissions: number
    commits: number
    objects: { planned: number; measured: number }
    importedRows: Record<string, number>
    adoptedRows: number
  }
}
export interface CreationCutInventorySummary {
  takenAt: string
  blocked: boolean
  blockers: { code: string; label: string; count: number }[]
  notices: { code: string; label: string; count: number }[]
}
