import { redirect } from 'next/navigation'
import { SchoolClassRoomsView } from '@/components/escola/school-class-rooms-view'
import { readSchoolClassRooms } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

const CARD = 'flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 shadow-sm'

/**
 * Multiplayer na escola (23/12/2026): a página "Salas da turma" no tablet, aberta pelo cartão do
 * Início. Só as salas abertas agora na turma do aluno (sem as dele). Com o combinado da turma
 * desligado, a página não existe: volta para o Início.
 */
export default async function SchoolClassRoomsPage() {
  const rooms = await readSchoolClassRooms()
  if (rooms === null)
    return (
      <section className={CARD}>
        <h1 className="sz-display text-3xl">As salas da turma não abriram agora</h1>
        <p className="text-muted-foreground">Tente de novo daqui a pouco.</p>
      </section>
    )
  if (!rooms.enabled) redirect('/escola')
  return <SchoolClassRoomsView className={rooms.className} rooms={rooms.rooms} />
}
