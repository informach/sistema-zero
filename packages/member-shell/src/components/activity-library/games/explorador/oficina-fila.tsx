'use client'
import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { type Quadro, simularFila } from './oficina-simulador'

export function Fila({
  intervalos,
  explorar,
}: {
  intervalos: NonNullable<Quadro['intervalos']>
  explorar: boolean
}) {
  const inicio = intervalos[0]!.chegadas
  const [primeira, alterar] = useState(inicio)
  const etapas = explorar ? simularFila(primeira) : intervalos
  const pico = Math.max(...etapas.map((e) => e.espera))
  return (
    <section className="of-fila" aria-label="Fluxo de atendimento">
      {explorar && (
        <label>
          Experimente outro horário
          <span>
            {primeira} na primeira meia hora e {8 - primeira} na segunda
          </span>
          <input
            aria-label="Chegadas na primeira meia hora"
            aria-valuetext={primeira + ' na primeira e ' + (8 - primeira) + ' na segunda'}
            type="range"
            min="0"
            max="8"
            step="1"
            value={primeira}
            onChange={(e) => alterar(Number(e.target.value))}
          />
        </label>
      )}
      <div className="of-pares">
        {etapas.map(({ chegadas, anterior, atendidos, espera }, i) => (
          <div key={i === 0 ? 'primeira' : 'segunda'}>
            <b>{i + 1}ª meia hora</b>
            <span>
              {chegadas} chegadas + {anterior} da fila
            </span>
            <div aria-hidden="true" className="of-pessoas">
              {Array.from({ length: chegadas + anterior }, (_, j) => (
                <i
                  key={'lugar' + String(j)}
                  data-espera={j >= atendidos}
                  data-anterior={j < anterior}
                />
              ))}
            </div>
            <strong>{atendidos} atendidos</strong>
            <strong>{espera} em espera</strong>
          </div>
        ))}
      </div>
      {explorar && (
        <>
          <p role="status">
            Maior fila • {pico}. No fim • {etapas[1]!.espera} em espera.{' '}
            {pico === 0
              ? 'As oito pessoas foram atendidas sem fila.'
              : primeira > 4
                ? 'A fila começou no primeiro intervalo.'
                : 'A procura se concentrou no fim.'}
          </p>
          <button type="button" disabled={primeira === inicio} onClick={() => alterar(inicio)}>
            <RotateCcw />
            Voltar ao evento
          </button>
        </>
      )}
    </section>
  )
}
