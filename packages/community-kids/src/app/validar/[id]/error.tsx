'use client'

import { Botao } from '@sistemazero/member-shell/components/kids'
import { useEffect } from 'react'
import { PortaDoKids, RecadoDaPorta } from '@/components/kids/entrada/porta'
import { reportClientError } from '@/lib/report-error'

/**
 * Error boundary da página PÚBLICA `/validar/[id]` (sem login, aberta pelo QR; quem confere costuma
 * ser um adulto). A busca não lança; um throw no render cairia no `global-error` da raiz.
 */
export default function ValidarError({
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
        titulo="Não foi possível validar agora"
        ouvir={null}
        acoes={
          <Botao papel="denovo" onClick={reset}>
            Tentar de novo
          </Botao>
        }
      >
        <p className="kz-texto">Algo falhou ao conferir este certificado. Tente de novo.</p>
      </RecadoDaPorta>
    </PortaDoKids>
  )
}
