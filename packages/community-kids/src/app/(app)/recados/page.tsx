import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { Recados } from '@/components/kids/recados/recados'
import { listTeacherThreadsReadonly } from '@/server/members'
import { messageVoiceFor } from '@/server/message-voice'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** Os recados da equipe, nas sete faixas. A leitura é readonly: não grava cookie. */
export default async function RecadosPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const [voz, lista] = await Promise.all([
    messageVoiceFor(session),
    listTeacherThreadsReadonly().catch(() => null),
  ])
  const pagina = lista?.status === 200 ? lista.body : null
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Recados
        recados={pagina?.threads ?? null}
        proxima={pagina?.nextCursor ?? null}
        viewerId={session.id}
        voz={voz}
        numeros={<NumerosDaPagina />}
      />
    </KidsBand>
  )
}
