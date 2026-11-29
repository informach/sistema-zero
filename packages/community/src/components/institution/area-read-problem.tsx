import { AREA_TEXTS } from '@sistemazero/core/institutions'
import { AreaBody, AreaNotice } from './area-ui'
import { RetryButton } from './retry-button'

/** Uma leitura da página que não veio, dentro da moldura: a frase do serviço ou a do app. */
export type AreaProblem = { kind: 'forbidden'; message: string } | { kind: 'unavailable' }

export function AreaReadProblem({ problem }: { problem: AreaProblem }) {
  return (
    <AreaBody>
      <AreaNotice tone="error">
        {problem.kind === 'forbidden' ? problem.message : AREA_TEXTS.readFailed}
      </AreaNotice>
      {problem.kind === 'unavailable' ? (
        <div>
          <RetryButton />
        </div>
      ) : null}
    </AreaBody>
  )
}

/** O problema de uma leitura que não foi `ok` (o "não encontrado" fica com quem chama). */
export function problemOf(read: { kind: string; message?: string }): AreaProblem {
  return read.kind === 'forbidden' && typeof read.message === 'string'
    ? { kind: 'forbidden', message: read.message }
    : { kind: 'unavailable' }
}
