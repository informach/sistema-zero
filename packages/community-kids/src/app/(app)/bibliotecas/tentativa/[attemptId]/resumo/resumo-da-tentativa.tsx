'use client'

import type { RealizadorOwnSummary } from '@sistemazero/core/activity-learning'
import { resumoDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/api-do-realizador'
import { ResumoDoRealizador } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/resumo-do-realizador'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { useTelaCheia } from '@/components/kids/faisca/faisca-jogos'

/**
 * O resumo da tentativa encerrada (a pessoa vê tudo; "Ver como" mostra o que o link leva), com
 * "Quem vê o seu resumo" para gerar e desfazer o link. Sem o resumo (não é dela, não acabou ou a
 * rede caiu): um recado e o caminho de volta.
 */
export function ResumoDaTentativa({ attemptId }: { attemptId: string }) {
  useTelaCheia()
  const router = useRouter()
  const api = useMemo(() => resumoDoSimulado({ base: '/api/bibliotecas', attemptId }), [attemptId])
  const [resumo, setResumo] = useState<RealizadorOwnSummary | null>(null)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    let vivo = true
    api
      .ler()
      .then((lido) => {
        if (vivo) setResumo(lido)
      })
      .catch(() => {
        if (vivo) setFalhou(true)
      })
    return () => {
      vivo = false
    }
  }, [api])
  const voltar = () => router.push(`/bibliotecas/tentativa/${attemptId}`)
  if (falhou)
    return (
      <main
        className="grid min-h-dvh place-items-center p-6 text-center"
        data-resumo-indisponivel=""
      >
        <div className="flex max-w-md flex-col gap-3">
          <h1 className="m-0 font-bold text-2xl">O resumo não abriu agora</h1>
          <p className="m-0">
            Ele aparece depois de entregar o simulado. Se você já entregou, tente de novo em
            instantes.
          </p>
          <button type="button" className="underline" onClick={voltar}>
            Voltar ao simulado
          </button>
        </div>
      </main>
    )
  if (!resumo)
    return (
      <main className="grid min-h-dvh place-items-center" aria-busy="true">
        <EsperaDaFaixa ferramenta="atividade" frase="Abrindo o seu resumo" />
      </main>
    )
  return (
    <ResumoDoRealizador
      titulo={resumo.title}
      completedAt={resumo.completedAt}
      report={resumo.report}
      api={api}
      onSair={voltar}
    />
  )
}
