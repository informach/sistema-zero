'use client'

import { RoomBuilder as Shared } from '@sistemazero/member-shell/components/cosmetics/room/room-builder'
import { useRouter } from 'next/navigation'
import { useFaixa } from '../moldura/faixa'

/** O quarto na página dele: "Pronto!" volta para o Meu espaço, e a falta de moedas leva às aulas. */
export function RoomBuilder() {
  const router = useRouter()
  return (
    <Shared
      faixa={useFaixa()}
      onSair={() => router.push('/perfil')}
      onAula={() => router.push('/trilhas')}
    />
  )
}
