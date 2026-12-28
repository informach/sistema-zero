import { shell } from '@/server/shell'

// MP-50: o jogo Pro da sala (só quem tem lugar; o BFF compila a projeção das cópias da sala).
export const { POST } = shell.routes.multiplayer.roomProGame
