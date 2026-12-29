'use client'

import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import { createFaiscaGameState } from '@sistemazero/core/activity-games'
import { reproduzir, simLogica } from '@sistemazero/core/activity-games/simulador'
import { FaiscaGameStage } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-stage'
import { Button } from '@sistemazero/ui/button'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { nomeDaFaixa } from '../../lib/missoes-do-computador'
import { type Conferencia, regrasAgora } from '../../lib/missoes-do-computador/conferir'
import { CARTAO, Regras, TITULO } from './missao-do-computador'

type Jogada = Parameters<typeof simLogica.evaluate>[2]

/** A missão como a criança vê, com as regras ao lado mudando a cada ação. */
export default function TestarMissao({
  conferencia,
  prompt,
  hints,
}: {
  conferencia: Conferencia
  prompt: string
  hints: readonly string[]
}) {
  const { config, solution } = conferencia
  const [state, mudar] = useState(() => createFaiscaGameState(config))
  const [result, dar] = useState<ActivityInteractionView>()
  const [dicas, contar] = useState(0)
  const [vez, reiniciar] = useState(0)
  const recomecar = () => {
    dar(undefined)
    mudar(createFaiscaGameState(config))
  }
  const { steps } = state.play as unknown as Jogada
  const fim = useMemo(() => reproduzir(config, solution.example), [config, solution])
  const regras = useMemo(
    () => regrasAgora(config, solution, reproduzir(config, steps), fim),
    [config, solution, steps, fim],
  )
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section className={`${CARTAO} min-w-0 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={TITULO}>
            Prévia na tela {config.band === 'faisca' ? 'da' : 'do'} {nomeDaFaixa(config.band)}
          </h2>
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              recomecar()
              contar(0)
              reiniciar(vez + 1)
            }}
          >
            <RotateCcw /> Reiniciar prévia
          </Button>
        </div>
        <div className="-mx-4 rounded-2xl bg-(--sz-ground) p-2.5 sm:mx-0 sm:p-4">
          <PecasDoKids>
            <FaiscaGameStage
              key={vez}
              stepId={`previa-${config.id}`}
              diario={`previa-${config.id}`}
              prompt={prompt}
              hints={[...hints]}
              config={config}
              state={state}
              result={result}
              disabled={false}
              readOnly={false}
              canCheck
              delayed={false}
              hintCount={dicas}
              naAula
              onHint={() => contar(dicas + 1)}
              onChange={(novo) => {
                dar(undefined)
                mudar(novo)
              }}
              onDecide={mudar}
              onReset={recomecar}
              onCheck={() => {
                const play = state.play as unknown as Jogada
                const {
                  result: r,
                  feedback,
                  marks,
                } = simLogica.evaluate(config, solution, play, state)
                dar({ result: r, feedback, marks, recordedAt: new Date().toISOString() } as never)
              }}
            />
          </PecasDoKids>
        </div>
      </section>
      <section className={CARTAO}>
        <h2 className={TITULO}>O que já foi feito</h2>
        <p className="mb-2 text-sm text-muted-foreground">Muda enquanto você joga.</p>
        <Regras regras={regras} />
      </section>
    </div>
  )
}
