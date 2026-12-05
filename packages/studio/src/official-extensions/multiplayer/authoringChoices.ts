/** Mesmas escolhas pedagógicas nos blocos JavaScript e Python. Não concedem capacidade. */
export const MULTIPLAYER_TRIGGER_OPTIONS = [
  ['alguém pedir', 'input'],
  ['a partida começar', 'started'],
  ['um jogador entrar', 'player-joined'],
  ['um jogador sair', 'player-left'],
  ['a fase começar', 'phase-entered'],
  ['a rodada começar', 'round-started'],
  ['a rodada acabar', 'round-ended'],
  ['cada passo do jogo', 'tick'],
] as const

export const MULTIPLAYER_SCOPE_OPTIONS = [
  ['todos', 'public'],
  ['o dono', 'owner'],
  ['só o servidor', 'server'],
] as const

export const MULTIPLAYER_OWNER_POLICY_OPTIONS = [
  ['começar de novo', 'reset'],
  ['entregar ao novo dono', 'transfer-private'],
] as const
