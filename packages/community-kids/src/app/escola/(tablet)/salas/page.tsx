import { Recado } from '@sistemazero/member-shell/components/kids'
import { redirect } from 'next/navigation'
import { SchoolClassRoomsView } from '@/components/escola/school-class-rooms-view'
import { readSchoolClassRooms } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/**
 * Multiplayer na escola (23/12/2026): a página "Salas da turma" no tablet, aberta pelo cartão do
 * Início. Só as salas abertas agora na turma do aluno (sem as dele). Com o combinado da turma
 * desligado, a página não existe: volta para o Início.
 */
export default async function SchoolClassRoomsPage() {
  const rooms = await readSchoolClassRooms()
  if (rooms === null)
    return (
      <Recado daPagina="roxo" titulo="As salas da turma não abriram agora" ouvir={null}>
        Tente de novo daqui a pouco.
      </Recado>
    )
  if (!rooms.enabled) redirect('/escola')
  return <SchoolClassRoomsView className={rooms.className} rooms={rooms.rooms} />
}
