'use client'

import { useEffect } from 'react'
import {
  ehPaginaAntiga,
  PaginaNaoAbriu,
  VersaoNovaDoExplorador,
} from '@/components/kids/explorador/estados'
import { FaiscaNaoAbriu } from '@/components/kids/faisca/faisca-estados'
import {
  useFaixaDasEsperas,
  useFaixaDosEstados,
} from '@/components/kids/faixa/estados-da-faixa-kids'
import { KidsRecado } from '@/components/kids/kids-recado'
import { KidsMascot } from '@/components/kids/mascot'
import { reportClientError } from '@/lib/report-error'

/**
 * Error boundary da área do aluno (grupo `(app)`): um throw em RENDER (RSC ou
 * client) que escaparia para a tela branca crua do Next cai aqui — tom kids
 * (mascote + Baloo + botão "tentar de novo") em vez de uma página assustadora
 * para crianças de 8–13. Renderiza DENTRO do root layout (globals/fontes aplicadas).
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // O `onRequestError` da instrumentation só vê erros de SERVIDOR; um throw em
    // render no CLIENTE escapa da telemetria. O beacon `/api/client-error` espelha
    // este erro p/ o Sentry (com redação de PII). `console.error` segue p/ o devtools.
    console.error(error)
    reportClientError(error)
  }, [error])
  const visual = useFaixaDosEstados()
  const explorador = useFaixaDasEsperas() === 'explorador'

  // Na Faísca, a peça "não abriu" (estados da Faísca, 16/12/2026): a frase curta, o Ouvir,
  // "Tentar de novo" grande e "Chamar um adulto".
  if (visual === 'faisca')
    return (
      <FaiscaNaoAbriu
        titulo="Esta tela não abriu"
        tentarDeNovo={() => reset()}
        className="min-h-[60dvh]"
      />
    )

  // No Explorador (24/12/2026), o nome da parte que não abriu e o caminho para o Início; a página de
  // uma publicação antiga ganha a janela da versão nova.
  if (explorador)
    return (
      <>
        <PaginaNaoAbriu tentarDeNovo={() => reset()} />
        {ehPaginaAntiga(error) && navigator.onLine !== false ? <VersaoNovaDoExplorador /> : null}
      </>
    )

  // No molde das telas de recado, sem a pílula do motivo: foi a gente que tropeçou,
  // como no `KidsAccessUnavailable`.
  return (
    <KidsRecado
      art={<KidsMascot expression="thinking" className="kid-float size-24" />}
      title="Ops! Algo deu errado"
      actions={
        <button type="button" onClick={() => reset()} className="sz-btn-gradient px-6">
          Tentar de novo
        </button>
      }
    >
      <p>A gente tropeçou aqui. Tenta de novo? Costuma funcionar na segunda. 😊</p>
    </KidsRecado>
  )
}
