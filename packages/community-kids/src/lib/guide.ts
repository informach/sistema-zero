/**
 * Tutorial guiado de primeiro acesso — o CÉREBRO puro (testável, sem DOM).
 *
 * A decisão de produto (04/08/2026): o guia SEGUE O ESTADO REAL, não um roteiro
 * fixo. "Conta sem perfil" É o primeiro acesso e retoma do ponto certo se o pai
 * parar no meio. "Pular tutorial" encerra o fluxo inteiro neste navegador; os
 * controles normais da tela continuam disponíveis sem se passarem por tutorial.
 *
 * Reuso planejado: a aula 2 (tour da criança na home) usa os MESMOS helpers de
 * storage com chave por profileId; só o resolver muda.
 */

// ---- O guia da CRIANÇA (home) ----

export type ChildGuideStep =
  /** Nunca montou o avatar → convite ao configurador (o que mais motiva). */
  | 'avatar'
  /** Nunca abriu uma aula e há um alvo de "Começar" → apontar o ContinueHero. */
  | 'start'

export interface ChildGuideInput {
  /** O perfil já tem a foto do avatar 3D; `null` = API indisponível, estado desconhecido. */
  hasAvatar: boolean | null
  /** Algum curso já foi aberto ou teve aula concluída. */
  hasCourseActivity: boolean
  /** Existe um curso liberado para apontar (sem curso, a cobrança é dos pais). */
  startAvailable: boolean
  avatarDismissed: boolean
  startDismissed: boolean
}

export type GuideWelcomeStepId =
  | 'avatar'
  | 'start'
  | 'aulas'
  | 'xp'
  | 'jornada'
  | 'criar'
  | 'mural'
  | 'ajuda'
  | 'voltar'

export interface GuideWelcomeStep {
  id: GuideWelcomeStepId
  emoji: string
  text: string
  /** Um link no fim da frase (o "Como fazer"): destino interno e o texto do link. */
  link?: { href: string; label: string }
}

type ChildWelcomeInput = Pick<ChildGuideInput, 'hasAvatar' | 'hasCourseActivity' | 'startAvailable'>

/**
 * Passos que viram BALÃO na tela depois que a modal fecha. O resto é explicação: fica só
 * dentro da modal e não aponta para lugar nenhum.
 */
const ACTION_STEP_IDS = new Set<GuideWelcomeStepId>(['avatar', 'start'])

/** Há alguma AÇÃO a guiar (≠ só explicação)? Decide o auto-abrir e o texto do botão. */
export function hasActionableWelcomeStep(steps: readonly GuideWelcomeStep[]): boolean {
  return steps.some((step) => ACTION_STEP_IDS.has(step.id))
}

/**
 * O que a criança lê no "Como funciona": as AÇÕES que ainda faltam (avatar, primeira aula)
 * seguidas da explicação FIXA do app.
 *
 * ⚠️ O miolo fixo é o conserto de 14/08. Antes só existiam os passos condicionais, então a
 * criança que já tinha avatar e já tinha estudado abria o "Como funciona", lia uma linha
 * sobre XP, apertava "Vamos lá" e não acontecia nada — o botão prometia uma explicação que
 * o app não tinha. Agora a explicação existe sempre, e os passos condicionais só entram na
 * frente quando fazem sentido.
 *
 * Sem numeração de propósito: com 5 a 7 itens, "1️⃣2️⃣3️⃣" acaba e vira ⭐ no meio da lista.
 */
export function childWelcomeSteps(input: ChildWelcomeInput): readonly GuideWelcomeStep[] {
  const steps: GuideWelcomeStep[] = []
  if (input.hasAvatar === false) {
    steps.push({
      id: 'avatar',
      emoji: '😎',
      text: 'Monte o seu avatar do seu jeito: cabelo, roupa, tudo!',
    })
  }
  if (input.startAvailable && !input.hasCourseActivity) {
    steps.push({
      id: 'start',
      emoji: '▶️',
      text: 'Clique em "Começar" e a sua primeira aula abre na hora.',
    })
  }
  steps.push(
    {
      id: 'aulas',
      emoji: '🧭',
      text: 'Para encontrar os cursos, clique em Cursos. Assista, jogue, crie e conclua cada aula.',
    },
    {
      id: 'xp',
      emoji: '⚡',
      text: 'Cada aula te dá XP e mantém o seu foguinho aceso mais um dia.',
    },
    {
      id: 'criar',
      emoji: '🎮',
      text: 'No Estúdio você monta os seus próprios jogos, do seu jeito.',
    },
    {
      id: 'mural',
      emoji: '🌟',
      text: 'Publique o seu jogo no Mural e a turma inteira pode jogar.',
    },
    {
      id: 'jornada',
      emoji: '🗺️',
      text: 'Terminou um curso e publicou o jogo? O mapa mostra o seu progresso na jornada.',
    },
    // A biblioteca de ajuda (26/09/2026): consulta, não onboarding. O guia só aponta a porta.
    {
      id: 'ajuda',
      emoji: '❓',
      text: 'Ficou com dúvida de como fazer alguma coisa? O passo a passo está no',
      link: { href: '/como-fazer', label: 'Como fazer' },
    },
    {
      id: 'voltar',
      emoji: '👋',
      text: 'Quando voltar, abra a comunidade neste mesmo navegador e escolha seu nome. Se o acesso vencer, peça ao responsável para renovar.',
    },
  )
  return steps
}

/**
 * O próximo passo do guia da criança — mesmo espírito do dos pais: deriva do
 * ESTADO e desaparece sozinho quando a coisa acontece (montou o avatar, abriu
 * a 1ª aula). O avatar vem primeiro (a ordem da descrição da usuária): é o
 * gancho de diversão; a aula vem logo atrás.
 */
export function resolveChildGuideStep(input: ChildGuideInput): ChildGuideStep | null {
  if (input.hasAvatar === false && !input.avatarDismissed) return 'avatar'
  if (input.startAvailable && !input.hasCourseActivity && !input.startDismissed) return 'start'
  return null
}

// ---- Storage (padrão da casa: try/catch fail-soft, chave por viewer) ----
// Flags duráveis vivem no localStorage deste navegador/dispositivo. O adiamento
// "Agora não" do avatar usa sessionStorage, para voltar numa nova sessão sem
// importunar repetidamente durante a sessão atual. Storage indisponível nunca
// quebra a tela — o guia apenas perde a memória correspondente.

/** Versão explícita: mudanças relevantes no roteiro podem reapresentar o guia com segurança. */
export const GUIDE_VERSION = 'v2'
export const PARENT_ACCESS_GUIDE_VERSION = 'v3'
const guideKey = (audience: 'parent' | 'child', viewerId: string, flag: string) =>
  `sz:kids:onboarding:${audience === 'parent' ? PARENT_ACCESS_GUIDE_VERSION : GUIDE_VERSION}:${audience}:${viewerId}:${flag}`

/** O modal de boas-vindas já foi concluído/fechado por esta conta neste navegador. */
export const guideWelcomeSeenKey = (accountId: string) =>
  guideKey('parent', accountId, 'welcome-seen')
/** O pai concluiu ("Entendi" na bolinha) ou pulou o guia. */
export const guideDismissedKey = (accountId: string) =>
  guideKey('parent', accountId, 'tour-complete')
/** O guia "Seu curso está pronto" (quem comprou só um curso para pais) já abriu uma vez. */
export const guideCourseSeenKey = (accountId: string) =>
  guideKey('parent', accountId, 'course-seen')
/** O responsável fechou o guia do curso ou clicou em começar. */
export const guideCourseDoneKey = (accountId: string) =>
  guideKey('parent', accountId, 'course-done')

/** O modal de boas-vindas da CRIANÇA já auto-abriu para este perfil neste navegador. */
export const childGuideWelcomeSeenKey = (profileId: string) =>
  guideKey('child', profileId, 'welcome-seen')
/** A criança adiou o convite ao avatar na sessão atual ("Agora não"). */
export const childGuideAvatarDismissedKey = (profileId: string) =>
  guideKey('child', profileId, 'avatar-deferred')
/** A criança dispensou o aponte do "Começar" ("Entendi"). */
export const childGuideStartDismissedKey = (profileId: string) =>
  guideKey('child', profileId, 'start-complete')

export function readGuideFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

export function writeGuideFlag(key: string): void {
  try {
    localStorage.setItem(key, '1')
  } catch {
    // fail-soft: sem localStorage o guia reaparece na próxima visita — inócuo.
  }
}

export function clearGuideFlag(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // fail-soft.
  }
}

export function readSessionGuideFlag(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

export function writeSessionGuideFlag(key: string): void {
  try {
    sessionStorage.setItem(key, '1')
  } catch {
    // fail-soft: sem sessionStorage o convite pode reaparecer nesta sessão.
  }
}

export function clearSessionGuideFlag(key: string): void {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // fail-soft.
  }
}
