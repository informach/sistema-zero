'use client'

import {
  type ActivityAssessmentPlanInput,
  ASSESSMENT_PLAN_DEFAULT,
  type AssessmentShareLevel,
} from '@sistemazero/core/activity-learning'
import { useEffect, useRef, useState } from 'react'
import type { Estrategia, Meta } from './modelo-arquiteto-telas'
import { type EscolhaDaCalculadora, metaNaProva, type metasDaProva } from './modelo-realizador'
import type { TrechosDeHoje } from './modelo-visionario'
import type { PlanoDoSimulado } from './plano-do-simulado'

/** O plano da prova na tela, do Arquiteto em diante (o do servidor é o `plano-do-simulado.tsx`). */
export type PlanoNaTela = Readonly<{
  strategy: Estrategia
  goalMinutes: Meta
  shareProcess: boolean
  /** Visionário: o que o adulto vê (null = ainda não escolheu: "Acertos e tempo"). */
  shareLevel: AssessmentShareLevel | null
  /** Visionário: o plano do dia (null = a prova toda). */
  todaySections: TrechosDeHoje
  /** Realizador, prova olímpica: a calculadora (null = ligada). */
  calculator: EscolhaDaCalculadora | null
}>

const SEM_PLANO = 'Não deu para guardar agora. Tente de novo.'

/** O plano da prova: o do servidor (lido uma vez) e o que a criança escolhe na tela. */
export function usePlanoDaProva(
  api: PlanoDoSimulado | undefined,
  regua: ReturnType<typeof metasDaProva>,
) {
  // Cada prova tem as suas metas: a lida do servidor só vale se estiver entre elas.
  const [plano, setPlano] = useState<PlanoNaTela>({
    strategy: ASSESSMENT_PLAN_DEFAULT.strategy,
    goalMinutes: regua.padrao,
    shareProcess: ASSESSMENT_PLAN_DEFAULT.shareProcess,
    shareLevel: ASSESSMENT_PLAN_DEFAULT.shareLevel,
    todaySections: ASSESSMENT_PLAN_DEFAULT.todaySections,
    calculator: ASSESSMENT_PLAN_DEFAULT.calculator,
  })
  const ref = useRef(plano)
  ref.current = plano
  const mexeu = useRef(new Set<keyof PlanoNaTela>())
  const [aviso, setAviso] = useState<string | null>(null)
  const montado = useRef(true)
  useEffect(
    () => () => {
      montado.current = false
    },
    [],
  )
  useEffect(() => {
    if (!api) return
    let vivo = true
    api
      .ler()
      .then((lido) => {
        if (!vivo) return
        // O que a criança já mudou na tela vale mais que a leitura atrasada.
        const antes = ref.current
        const proximo: PlanoNaTela = {
          strategy: mexeu.current.has('strategy') ? antes.strategy : lido.strategy,
          goalMinutes: mexeu.current.has('goalMinutes')
            ? antes.goalMinutes
            : metaNaProva(regua, lido.goalMinutes),
          shareProcess: mexeu.current.has('shareProcess') ? antes.shareProcess : lido.shareProcess,
          shareLevel: mexeu.current.has('shareLevel')
            ? antes.shareLevel
            : (lido.shareLevel ?? null),
          todaySections: mexeu.current.has('todaySections')
            ? antes.todaySections
            : (lido.todaySections ?? null),
          calculator: mexeu.current.has('calculator')
            ? antes.calculator
            : (lido.calculator ?? null),
        }
        ref.current = proximo
        setPlano(proximo)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [api, regua])
  /**
   * Muda o plano na tela e grava. Falha de rede: a estratégia, a meta e o plano do dia ficam só na
   * tela; o "Mostrar ao adulto" (e, no Visionário, o nível) volta ao que era, com um aviso curto.
   */
  function mudar(input: ActivityAssessmentPlanInput) {
    const antes = ref.current
    const proximo = { ...antes, ...input } as PlanoNaTela
    for (const chave of Object.keys(input) as (keyof PlanoNaTela)[]) mexeu.current.add(chave)
    ref.current = proximo
    setPlano(proximo)
    setAviso(null)
    if (!api) return
    api.gravar(input).catch(() => {
      if (!montado.current) return
      if (input.shareProcess === undefined && input.shareLevel === undefined) return
      ref.current = {
        ...ref.current,
        ...(input.shareProcess !== undefined ? { shareProcess: antes.shareProcess } : {}),
        ...(input.shareLevel !== undefined ? { shareLevel: antes.shareLevel } : {}),
      }
      setPlano(ref.current)
      setAviso(SEM_PLANO)
    })
  }
  return { plano, ref, aviso, mudar }
}
