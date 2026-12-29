'use client'

import { Botao } from '@sistemazero/member-shell/components/kids'
import { House } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'
import { PortaDoKids, RecadoDaPorta } from '@/components/kids/entrada/porta'
import { reportClientError } from '@/lib/report-error'

/**
 * Error boundary da página PÚBLICA `/jogar/[id]` (sem login, aberta por família e amigos). O
 * `<Player>` renderiza FORA do try/catch da carga: um throw no render (canvas perdido, versão antiga
 * mal formada) cairia na tela branca crua do Next.
 */
export default function JogarError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Rota anônima: o beacon `/api/client-error` é same-origin e sem gate de sessão.
    console.error(error)
    reportClientError(error)
  }, [error])

  return (
    <PortaDoKids inicio="/">
      <RecadoDaPorta
        titulo="O jogo não abriu"
        ouvir={['O jogo não abriu.', 'Aperte Tentar de novo.']}
        acoes={
          <>
            <Botao papel="denovo" grande onClick={reset}>
              Tentar de novo
            </Botao>
            <Botao como={Link} papel="outro" icone={House} grande href="/">
              Ir para o Início
            </Botao>
          </>
        }
      />
    </PortaDoKids>
  )
}
