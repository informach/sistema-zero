import { shell } from '@/server/shell'

// Multiplayer na escola: o ambiente Python do jogo da sala da turma (só quem tem lugar, na geração
// que a página conhece; o Members autoriza só rodar e pausar).
export const { POST } = shell.routes.schoolMultiplayer.roomPython
