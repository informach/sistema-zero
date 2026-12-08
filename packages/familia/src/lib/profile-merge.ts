import type {
  ProfileMergeChoice,
  ProfileMergeCounts,
  ProfileMergeItem,
  ProfileMergeReason,
  ProfileMergeStep,
  ProfileMergeView,
} from '@sistemazero/core/profile-merge'

/**
 * Lote M do Sistema Zero Escola: as frases e as regras puras da tela da junção do perfil da escola
 * no da família. Só tipos do core (nada de servidor aqui: a tela roda no navegador).
 */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** O que vem do perfil da escola, em frases que a família reconhece (o resto vira "outros registros"). */
const MOVE_LABELS: Record<string, (n: number) => string> = {
  lesson_completions: (n) => plural(n, 'aula concluída', 'aulas concluídas'),
  learning_creations: (n) =>
    plural(
      n,
      'criação (jogo, desenho, cenário ou modelo)',
      'criações (jogos, desenhos, cenários e modelos)',
    ),
  school_wall_posts: (n) => plural(n, 'jogo no mural da escola', 'jogos no mural da escola'),
  activity_attempts: (n) => plural(n, 'atividade da biblioteca', 'atividades da biblioteca'),
  certificates_issued: (n) => plural(n, 'certificado', 'certificados'),
  user_badges: (n) => plural(n, 'insígnia', 'insígnias'),
  xp_events: (n) => `a experiência de ${plural(n, 'conquista', 'conquistas')}`,
  class_enrollments: (n) =>
    n === 1 ? 'a matrícula na turma' : plural(n, 'matrícula', 'matrículas'),
  assignment_messages: (n) =>
    plural(n, 'mensagem para a professora', 'mensagens para a professora'),
}

/** O que fica guardado no perfil da escola, sem escolha. */
const KEPT_LABELS: Record<string, (n: number) => string> = {
  // A paleta de cores do Pinta é uma por perfil: a de casa fica, a da escola fica guardada.
  learning_creations_palette: () => 'a paleta de cores do Pinta da escola (fica a de casa)',
  learning_creations_collision: (n) =>
    plural(
      n,
      'criação com o mesmo nome de arquivo nos dois perfis',
      'criações com o mesmo nome de arquivo nos dois perfis',
    ),
  xp_events: (n) =>
    `${plural(n, 'conquista', 'conquistas')} que o perfil da família já tinha (sem contar duas vezes)`,
  teacher_threads: (n) => plural(n, 'conversa com a equipe', 'conversas com a equipe'),
  zappy_conversations: (n) => plural(n, 'conversa com o Zappy', 'conversas com o Zappy'),
}

/** As frases do que vem (as conhecidas primeiro, o resto somado). */
export function mergeMoveLines(peers: readonly { moves: ProfileMergeCounts }[]): string[] {
  const totals: Record<string, number> = {}
  for (const peer of peers)
    for (const [key, n] of Object.entries(peer.moves)) totals[key] = (totals[key] ?? 0) + n
  const lines: string[] = []
  let others = 0
  for (const [key, n] of Object.entries(totals)) {
    if (!n) continue
    const label = MOVE_LABELS[key]
    if (label) lines.push(label(n))
    else others += n
  }
  if (others)
    lines.push(plural(others, 'outro registro de progresso', 'outros registros de progresso'))
  return lines
}

/** As frases do que fica no perfil da escola. */
export function mergeKeptLines(peers: readonly { kept: ProfileMergeCounts }[]): string[] {
  const totals: Record<string, number> = {}
  for (const peer of peers)
    for (const [key, n] of Object.entries(peer.kept)) totals[key] = (totals[key] ?? 0) + n
  const lines: string[] = []
  let others = 0
  for (const [key, n] of Object.entries(totals)) {
    if (!n) continue
    const label = KEPT_LABELS[key]
    if (label) lines.push(label(n))
    else others += n
  }
  if (others) lines.push(plural(others, 'outro registro', 'outros registros'))
  return lines
}

/** Os itens para escolher, de todos os serviços, em ordem de nome. */
export function mergeItems(view: ProfileMergeView): ProfileMergeItem[] {
  return (view.preview?.peers ?? [])
    .flatMap((peer) => peer.items)
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
}

/** Todas as escolhas feitas? */
export function mergeChoicesComplete(
  items: readonly ProfileMergeItem[],
  choices: Readonly<Record<string, ProfileMergeChoice>>,
): boolean {
  return items.every((item) => choices[item.key] === 'school' || choices[item.key] === 'family')
}

/** O nome de cada tipo de item, para a tela. */
export const MERGE_ITEM_KIND_LABELS: Record<ProfileMergeItem['kind'], string> = {
  lesson: 'Aula',
  creation: 'Rascunho da aula',
  wall_post: 'Jogo no mural da escola',
  activity: 'Atividade da escola',
}

/** Cada passo, dito ao responsável (o andamento). */
export const MERGE_STEP_LABELS: Record<ProfileMergeStep, string> = {
  auth_fence: 'Pausar o perfil da escola',
  members: 'Aulas, criações e conquistas',
  hub: 'Jogos no mural da escola',
  auth_link: 'Ligar a matrícula ao perfil da família',
  institutions: 'Turma e atividades da escola',
}

/** Por que não deu (ou não terminou), dito ao responsável. */
export function mergeReasonText(reason: ProfileMergeReason | null, view: ProfileMergeView): string {
  const target = view.target.name
  switch (reason) {
    case 'creation_source_not_canonical':
      return 'Juntar os perfis ainda não está disponível. Avisamos quando puder.'
    case 'target_not_ready':
      return `O perfil ${target} ainda está sendo preparado. Tente de novo mais tarde.`
    case 'quota_exceeded':
      return `As criações do perfil da escola não cabem no espaço do perfil ${target}. Apague o que não quiser guardar e tente de novo.`
    case 'too_many_items':
      return 'Há coisas demais para escolher numa tela só. Fale com a nossa equipe pela Ajuda.'
    case 'changed':
      return `Algo mudou desde a prévia, por exemplo uma atividade nova de ${target}. Nada mudou nos perfis: veja a prévia de novo.`
    case 'step_failed':
      return 'Não deu para juntar agora, e tudo voltou como estava. Tente de novo mais tarde.'
    case 'reverted_by_staff':
      return 'A nossa equipe desfez a junção. Os dois perfis voltaram como estavam.'
    case 'expired':
      return 'A prévia venceu. Veja de novo para continuar.'
    default:
      return 'Não deu para preparar a prévia agora. Tente de novo daqui a pouco.'
  }
}

/** A junção ainda anda: os passos (aplicar ou desfazer) seguem sozinhos. */
export function mergeIsMoving(view: ProfileMergeView): boolean {
  return view.state === 'consented' || view.state === 'running' || view.state === 'reverting'
}

/**
 * A tela consulta a junção de tempos em tempos: enquanto os passos andam e enquanto a prévia ainda
 * está sendo preparada (`previewing`: o Auth responde antes de os três serviços terminarem).
 */
export function mergeIsPolled(view: ProfileMergeView): boolean {
  return view.state === 'previewing' || mergeIsMoving(view)
}

/**
 * O que a junção pede de quem está na tela: escolher, esperar a prévia, esperar os passos, ver de
 * novo ou nada.
 */
export function mergeNextAction(
  view: ProfileMergeView,
): 'choose' | 'prepare' | 'wait' | 'retry' | 'none' {
  if (view.state === 'preview') return 'choose'
  if (view.state === 'previewing') return 'prepare'
  if (mergeIsMoving(view)) return 'wait'
  if (
    view.state === 'expired' ||
    (view.state === 'reverted' && view.reason === 'changed') ||
    (view.state === 'unavailable' && view.reason === 'peer_unavailable')
  )
    return 'retry'
  return 'none'
}

/** O estado de um passo em texto (nunca só a cor ou o ícone). */
export function mergeStepStateText(
  state: ProfileMergeView['steps'][number]['state'],
  view: ProfileMergeView,
): string {
  switch (state) {
    case 'done':
      return 'feito'
    case 'reverted':
      return 'desfeito'
    case 'failed':
      return 'não deu'
    default:
      return view.state === 'reverting' ? 'não feito' : 'falta'
  }
}

/** A data curta (fuso de São Paulo) de uma versão, ou nada. */
export function mergeDate(iso: string | null): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'America/Sao_Paulo',
  })
}
