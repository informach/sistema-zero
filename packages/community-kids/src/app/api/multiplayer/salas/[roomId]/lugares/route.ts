import { shell } from '@/server/shell'

// MP-45: os lugares da sala (número, rótulo, quem abriu e você), só para quem tem lugar nela.
export const { GET } = shell.routes.multiplayer.roster
