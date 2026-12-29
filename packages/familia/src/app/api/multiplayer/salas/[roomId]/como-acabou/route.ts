import { shell } from '@/server/shell'

// MP-63: como a sala acabou (a equipe, o jogo saiu do Mural, a sala parou), só para quem teve lugar.
export const { GET } = shell.routes.multiplayer.outcome
