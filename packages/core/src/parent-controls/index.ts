import { type AgeBand, rankingVisibleByDefault } from '../age-bands'
/**
 * Chaves dos pais por criança (área dos pais, aba Limites da página do filho; tela B12 da proposta
 * Famílias e Escolas). O members guarda; o BFF e as telas leem este contrato.
 *
 * Sem linha guardada vale `DEFAULT_PARENT_CONTROLS`, que reproduz a plataforma de antes das chaves:
 * nada desligado e sem limite de tempo. Ligar de novo é sempre uma escolha válida. A exceção é o
 * "Feita antes" da escola (E6), que nasce desligado: compartilhar é escolha da família.
 */
export interface ParentControls {
  /** Conversa com o Zappy, o Pensa e a descrição do jogo feita por IA. As falas prontas das aulas não dependem desta chave. */
  readonly aiChat: boolean
  /** Mostrar à criança a sequência de dias. */
  readonly streak: boolean
  /** Participar do Clube dos Criadores. */
  readonly clube: boolean
  /**
   * Aparecer no ranking (e na liga). `null` = o padrão pela faixa da IDADE (trilhas por faixa, G1;
   * a idade e não a turma desde 07/12/2026): desligado na Faísca e sem idade conhecida, ligado nas
   * outras. Desligado, o XP continua contando, mas ninguém vê a criança e ela não vê o de ninguém.
   * Leia pela `parentRankingShown`.
   */
  readonly ranking: boolean | null
  /** Minutos por dia; `null` = sem limite. */
  readonly dailyLimitMinutes: number | null
  /** Avisar a criança `PARENT_LIMIT_WARNING_MINUTES` antes de o tempo acabar. */
  readonly limitWarning: boolean
  /**
   * "Feita antes" (Sistema Zero Escola, E6): a escola vê as aulas da Jornada que a criança já fez
   * antes de a professora atribuir. Desligada (o padrão), a escola só vê o que a criança fez depois de
   * receber a atividade. O projeto de casa continua só da família.
   */
  readonly shareJourneyCompletionsWithSchool: boolean
  /** Falar (microfone) nas oficinas ao vivo. Desligada, o microfone fica trancado pelo responsável. */
  readonly liveVoice: boolean
  /** Escrever no chat das oficinas ao vivo. */
  readonly liveChat: boolean
  /**
   * Falas gravadas (trilhas por faixa, U2, para a Cena Viva): a criança grava a própria voz nos
   * projetos. Começa desligada; ligar é escolha da família.
   */
  readonly recordedVoices: boolean
  /**
   * Multiplayer (Etapa 5.2): entrar nas salas de jogo de outras pessoas. Começa desligada; sem ela a
   * criança não ocupa lugar em sala nenhuma. Desligar tira só a criança da partida.
   */
  readonly multiplayerParticipate: boolean
  /**
   * Multiplayer (Etapa 5.2): abrir salas com os jogos que a criança criou. Começa desligada;
   * desligar fecha as salas das criações dela.
   */
  readonly multiplayerHost: boolean
}

export type ParentControlsPatch = Partial<ParentControls>

export const DEFAULT_PARENT_CONTROLS: ParentControls = Object.freeze({
  aiChat: true,
  streak: true,
  clube: true,
  ranking: null,
  dailyLimitMinutes: null,
  limitWarning: true,
  shareJourneyCompletionsWithSchool: false,
  liveVoice: true,
  liveChat: true,
  recordedVoices: false,
  multiplayerParticipate: false,
  multiplayerHost: false,
})

/** Faixa do limite por dia, em minutos (de 15 em 15). */
export const PARENT_DAILY_LIMIT = Object.freeze({ min: 15, max: 720, step: 15 })

/** Quantos minutos antes do fim a criança é avisada. */
export const PARENT_LIMIT_WARNING_MINUTES = 5

/**
 * A tela neutra do Clube quando os pais desligaram a chave `clube` (lote 17, regra adotada 71): o
 * hub devolve o teaser com `lockReason: 'parent'` e a página mostra esta frase, sem compra.
 */
export const CLUBE_OFF_BY_PARENT_MESSAGE = 'O Clube dos Criadores está desligado para você agora.'

const BOOLEAN_KEYS = [
  'aiChat',
  'streak',
  'clube',
  'limitWarning',
  'shareJourneyCompletionsWithSchool',
  'liveVoice',
  'liveChat',
  'recordedVoices',
  'multiplayerParticipate',
  'multiplayerHost',
] as const

export function isParentDailyLimit(value: unknown): value is number | null {
  return (
    value === null ||
    (typeof value === 'number' &&
      Number.isInteger(value) &&
      value >= PARENT_DAILY_LIMIT.min &&
      value <= PARENT_DAILY_LIMIT.max &&
      value % PARENT_DAILY_LIMIT.step === 0)
  )
}

/**
 * Lê um pedido de mudança: só as chaves conhecidas, cada uma com o tipo certo, e pelo menos uma.
 * Qualquer campo a mais ou fora da régua recusa o pedido inteiro (`null`).
 */
export function parseParentControlsPatch(input: unknown): ParentControlsPatch | null {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return null
  const entries = Object.entries(input as Record<string, unknown>)
  if (entries.length === 0) return null
  const patch: { -readonly [K in keyof ParentControls]?: ParentControls[K] } = {}
  for (const [key, value] of entries) {
    if ((BOOLEAN_KEYS as readonly string[]).includes(key)) {
      if (typeof value !== 'boolean') return null
      patch[key as (typeof BOOLEAN_KEYS)[number]] = value
    } else if (key === 'ranking') {
      // `null` devolve a chave ao padrão da faixa.
      if (typeof value !== 'boolean' && value !== null) return null
      patch.ranking = value
    } else if (key === 'dailyLimitMinutes') {
      if (!isParentDailyLimit(value)) return null
      patch.dailyLimitMinutes = value
    } else {
      return null
    }
  }
  return patch
}

export function applyParentControlsPatch(
  current: ParentControls,
  patch: ParentControlsPatch,
): ParentControls {
  return { ...current, ...patch }
}

/**
 * A tela mostra a sequência de dias à criança? Só `streak === false` esconde: members antigo (sem
 * `parentControls`), a equipe e quem não mexeu na chave seguem vendo. Esconder não apaga nada: a
 * contagem continua guardada e volta a aparecer quando os pais ligam de novo.
 */
export function parentShowsStreak(
  body: { readonly parentControls?: { readonly streak?: boolean } } | null | undefined,
): boolean {
  return body?.parentControls?.streak !== false
}

/**
 * O Estúdio mostra o gravador das falas (Cena Viva)? Ao contrário das outras chaves, só
 * `recordedVoices === true` liga: members antigo (sem o campo), a equipe e quem não mexeu na chave
 * ficam sem gravador. Gravar a própria voz é escolha da família.
 */
export function parentAllowsRecordedVoices(
  body: { readonly parentControls?: { readonly recordedVoices?: boolean } } | null | undefined,
): boolean {
  return body?.parentControls?.recordedVoices === true
}

/** Frases da recusa na oficina ao vivo (o servidor confere a chave dos pais). */
export const LIVE_VOICE_OFF_BY_PARENT_MESSAGE =
  'Seus responsáveis desligaram o microfone nas oficinas ao vivo.'
export const LIVE_CHAT_OFF_BY_PARENT_MESSAGE =
  'Seus responsáveis desligaram o chat nas oficinas ao vivo.'

/**
 * A criança aparece no ranking e na liga? A escolha dos pais, ou o padrão quando eles não
 * escolheram (`rankingVisibleByDefault`: desligado na Faísca e sem faixa conhecida). ⚠️ Passe a faixa
 * pela IDADE, nunca a efetiva: a turma decide com quem a criança disputa, não se ela aparece
 * (decisão de 07/12/2026, proteção do menor).
 */
export function parentRankingShown(
  controls: { readonly ranking: boolean | null } | null | undefined,
  ageBand: AgeBand | null,
): boolean {
  return controls?.ranking ?? rankingVisibleByDefault(ageBand)
}
