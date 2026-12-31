/** Casos próprios da Matemática do Inventor (ver `activity-labs/client/inventor.ts` no Core). */
'use client'
import {
  type CasoDoInventor,
  condicaoDaLista,
  paresDaLista,
  parseFila,
  parseLista,
  pistaQueFalta,
} from '@sistemazero/core/activity-labs/client/inventor'
import type { LabToolProps } from '@sistemazero/core/activity-labs/types'
import { BotaoDaBancada } from '../botao-da-bancada'
import { buttonClass, Controls, NumberField, panelClass, Stat } from './controls'

type Props = LabToolProps & { caso: CasoDoInventor }

function FilaDoInventor({ caso, state, onChange, hideResults }: Props) {
  if (caso.kind !== 'order') return null
  const { order } = parseFila(state)
  const troca = (de: number, para: number) => {
    const nova = [...order]
    const [a, b] = [order[de], order[para]]
    if (!a || !b) return
    nova[de] = b
    nova[para] = a
    onChange({ kind: 'order', order: nova })
  }
  const falta = pistaQueFalta(caso, order)
  return (
    <div className="grid gap-4">
      <ul className="list-disc space-y-2 pl-5">
        {caso.pistas.map((pista) => (
          <li key={pista.texto}>{pista.texto}</li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {order.map((pessoa, i) => (
          <div className={panelClass} key={pessoa}>
            <p className="text-center font-bold">
              {i + 1}º {pessoa}
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-1">
              <BotaoDaBancada
                variant="outline"
                className={buttonClass}
                type="button"
                disabled={i === 0}
                aria-label={`Mover ${pessoa} para a esquerda`}
                onClick={() => troca(i, i - 1)}
              >
                ←
              </BotaoDaBancada>
              <BotaoDaBancada
                variant="outline"
                className={buttonClass}
                type="button"
                disabled={i === order.length - 1}
                aria-label={`Mover ${pessoa} para a direita`}
                onClick={() => troca(i, i + 1)}
              >
                →
              </BotaoDaBancada>
            </div>
          </div>
        ))}
      </div>
      {!hideResults && (
        <Stat>{falta ? `Esta pista ainda não vale: “${falta}”` : 'As quatro pistas valem.'}</Stat>
      )}
    </div>
  )
}

function ListaDoInventor({ caso, launch, state: raw, onChange }: Props) {
  if (caso.kind !== 'tree') return null
  const estado = parseLista(launch, raw)
  return (
    <div className="grid gap-4">
      <Controls>
        <NumberField
          label={caso.primeira}
          value={estado.first}
          min={2}
          max={5}
          onChange={(first) => onChange({ ...estado, first, selected: [] })}
        />
        <NumberField
          label={caso.segunda}
          value={estado.second}
          min={2}
          max={5}
          onChange={(second) => onChange({ ...estado, second, selected: [] })}
        />
      </Controls>
      <p className="text-sm">{condicaoDaLista(launch, estado)}</p>
      <fieldset className="grid max-h-80 grid-cols-2 gap-2 overflow-auto p-1 sm:grid-cols-4">
        <legend className="sr-only">Todos os pares</legend>
        {paresDaLista(launch, estado).map((par) => {
          const marcado = estado.selected.includes(par.id)
          return (
            <BotaoDaBancada
              variant="outline"
              type="button"
              key={par.id}
              className={`${buttonClass} ${marcado ? 'bg-muted/40 ring-2 ring-primary' : ''}`}
              aria-pressed={marcado}
              onClick={() =>
                onChange({
                  ...estado,
                  selected: marcado
                    ? estado.selected.filter((id) => id !== par.id)
                    : [...estado.selected, par.id],
                })
              }
            >
              {par.label}
              <span className="block text-xs">{marcado ? 'Marcado' : 'Não marcado'}</span>
            </BotaoDaBancada>
          )
        })}
      </fieldset>
    </div>
  )
}

export function LaboratorioDoInventor(props: Props) {
  return props.caso.kind === 'order' ? (
    <FilaDoInventor {...props} />
  ) : (
    <ListaDoInventor {...props} />
  )
}
