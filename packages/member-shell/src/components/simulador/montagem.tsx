import {
  ActivityPiecesConfigSchema,
  createActivityPiecesState,
} from '@sistemazero/core/activity-pieces'
import { useId, useState } from 'react'
import { ActivityPiecesFields } from '../activity-library/pieces/activity-pieces-fields'
import modelo from './montagem.json'

const config = ActivityPiecesConfigSchema.parse(modelo)
export default function Montagem({ disabled }: { disabled: boolean }) {
  const [estado, mudar] = useState(() => createActivityPiecesState(config))
  const id = useId()
  return (
    <>
      <p>
        Monte a caixa com todas as peças. Compare a frente com o topo. Esta exploração é livre e não
        vale nota.
      </p>
      <ActivityPiecesFields
        id={id}
        config={config}
        state={estado}
        onChange={mudar}
        disabled={disabled}
      />
    </>
  )
}
