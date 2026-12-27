import { shell } from '@/server/shell'

// MP-63: como a sala acabou (a equipe, o responsável, a sala parou), só para quem teve lugar nela.
export const { GET } = shell.routes.multiplayer.outcome
