'use client'

import { Botao } from '@sistemazero/member-shell/components/kids'
import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { Eye } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useState } from 'react'

const LessonGameDialog = dynamic(
  () =>
    import('@sistemazero/member-shell/components/lesson-game-dialog').then(
      (module) => module.LessonGameDialog,
    ),
  { ssr: false },
)

/** O convite do Zappy no fim da aula. Convite só: a criança segue sem mostrar a ninguém. */
export const FALA_VER_MEU_JOGO = 'Olha o que você fez! Quer mostrar para alguém?'

/** Abre em tela cheia o jogo feito na aula, pronto para jogar e para mostrar a quem quiser. */
export function VerMeuJogo({ jogo }: { jogo: LessonGame }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <Botao papel="outro" icone={Eye} onClick={() => setAberto(true)}>
        Ver meu jogo
      </Botao>
      {aberto ? <LessonGameDialog game={jogo} onClose={() => setAberto(false)} /> : null}
    </>
  )
}
