'use client'

import type { RealizadorTrack } from '@sistemazero/core/activity-learning/realizador-placement'
import { sondagemDoRealizador } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/api-do-realizador'
import { useRouter } from 'next/navigation'
import { useMemo } from 'react'
import { useTelaCheia } from '@/components/kids/faisca/faisca-jogos'
import { DESTINO_SEM_A_PROVA } from '@/components/kids/realizador/provas'
import { SondagemDoRealizadorTela } from '@/components/kids/realizador/sondagem'
import { fichaDaProvaDoRealizador } from '@/lib/simulado-treino'

/** A sondagem em tela cheia: grava pela rota da pessoa e leva à ficha da prova escolhida. */
export function SondagemCliente() {
  useTelaCheia()
  const router = useRouter()
  const sondagem = useMemo(() => sondagemDoRealizador({ base: '/api/bibliotecas' }), [])
  const abrirProva = async (percurso: RealizadorTrack) => {
    const ficha = await fichaDaProvaDoRealizador(percurso).catch(() => null)
    router.push(ficha ?? DESTINO_SEM_A_PROVA)
  }
  return (
    <SondagemDoRealizadorTela
      sondagem={sondagem}
      abrirProva={abrirProva}
      onSair={() => router.back()}
    />
  )
}
