'use client'

import { LiveClassroom } from '@sistemazero/member-shell/components/live/live-classroom'
import Link from 'next/link'

/**
 * Oficinas da escola E-9: a sala de quem conduz. A recepção, admitir, começar e encerrar, a fila
 * de mãos e a vez de falar (na sala de aula online, uma pessoa por vez) vêm da sala do Live; o
 * conteúdo da aula fica no material da professora (as Trilhas), não aqui.
 */
export function EscolaLiveRoom({ sessionId }: { sessionId: string }) {
  return (
    <>
      <p className="escola-sm">
        <Link href="/oficinas">Voltar às oficinas</Link>
      </p>
      <LiveClassroom sessionId={sessionId} teacher />
    </>
  )
}
