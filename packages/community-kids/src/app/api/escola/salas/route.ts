import { shell } from '@/server/shell'

// Multiplayer na escola: as salas abertas agora na turma do aluno do crachá.
export const { GET } = shell.routes.schoolMultiplayer.classRooms
// Abrir a sala da turma com o rascunho confirmado do bloco do Estúdio da aula.
export const { POST } = shell.routes.schoolMultiplayer.createRoom
