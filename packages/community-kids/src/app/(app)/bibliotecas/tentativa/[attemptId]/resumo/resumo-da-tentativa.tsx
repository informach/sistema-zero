'use client'

import type { RealizadorOwnSummary } from '@sistemazero/core/activity-learning'
import { resumoDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/api-do-realizador'
import { ResumoDoRealizador } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/resumo-do-realizador'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { KidsBand } from '@/components/kids/kids-band'
import { NaoAbriu } from '@/components/kids/moldura/nao-abriu'

/**
 * O resumo da tentativa encerrada (a pessoa vê tudo; "Ver como" mostra o que o link leva), com
 * "Quem vê o seu resumo" para gerar e desfazer o link. Sem o resumo (não é dela, não acabou ou a
 * rede caiu): um recado e o caminho de volta.
 */
export function ResumoDaTentativa({ attemptId }: { attemptId: string }) {
  const router = useRouter()
  const api = useMemo(() => resumoDoSimulado({ base: '/api/bibliotecas', attemptId }), [attemptId])
  const [resumo, setResumo] = useState<RealizadorOwnSummary | null>(null)
  const [falhou, setFalhou] = useState(false)
  const ler = useCallback(() => {
    let vivo = true
    setFalhou(false)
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
  useEffect(ler, [ler])
  const simulado = `/bibliotecas/tentativa/${attemptId}`
  return (
    <KidsBand tone="creme">
      {falhou ? (
        <div data-resumo-indisponivel="">
          <NaoAbriu
            daPagina
            nivel="h1"
            titulo="O resumo não abriu agora"
            frase="Ele aparece depois de entregar o simulado. Se você já entregou, tente de novo em instantes."
            saida={{ nome: 'Voltar ao simulado', href: simulado, icone: ArrowLeft }}
            tentarDeNovo={ler}
          />
        </div>
      ) : resumo ? (
        <ResumoDoRealizador
          titulo={resumo.title}
          completedAt={resumo.completedAt}
          report={resumo.report}
          api={api}
          onSair={() => router.push(simulado)}
        />
      ) : (
        <EsperaDaFaixa ferramenta="atividade" frase="Abrindo o seu resumo" />
      )}
    </KidsBand>
  )
}
