'use client'

import { useEffect } from 'react'
import {
  ehPaginaAntiga,
  PaginaNaoAbriu,
  VersaoNova,
} from '@/components/kids/moldura/estados-do-app'
import { recuperarMapa } from '@/lib/recuperar-mapa'
import { reportClientError } from '@/lib/report-error'

// A proteção da sessão já aparece no HTML do Kids. Entregar as duas barreiras
// juntas evita uma ida extra à rede para hidratar até as páginas sem erro.
export { SessionBoundary } from '@/components/kids/session-boundary'

/**
 * Error boundary da área do aluno (grupo `(app)`): um throw em RENDER (RSC ou client) que escaparia
 * para a tela branca crua do Next cai aqui, com o menu ao lado. A página de uma publicação antiga
 * ganha a janela da versão nova: ali, tentar de novo não resolve.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // O `onRequestError` da instrumentation só vê erros de SERVIDOR; um throw em render no CLIENTE
    // escapa da telemetria. O beacon `/api/client-error` espelha este erro p/ o Sentry (com redação
    // de PII). `console.error` segue p/ o devtools.
    console.error(error)
    reportClientError(error)
    recuperarMapa(window)
  }, [error])
  return (
    <>
      <PaginaNaoAbriu tentarDeNovo={() => reset()} />
      {ehPaginaAntiga(error) && navigator.onLine !== false ? <VersaoNova /> : null}
    </>
  )
}
