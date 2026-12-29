import { shell } from '@/server/shell'

// MP-45: o ambiente Python do jogo da sala (só quem tem lugar; o Members autoriza rodar e pausar).
export const { POST } = shell.routes.multiplayer.roomPython
