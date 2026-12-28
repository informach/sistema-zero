'use client'

import type { ReactNode } from 'react'
import { Cartao } from '../../kids'
import type { ParteDaGravacao } from '../live-stage'

const minutos = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

/** O vídeo num cartão e, ao lado quando couber, as partes da aula: tocar numa leva ao trecho dela. */
export function GravacaoComPartes({
  partes,
  atual,
  onAbrir,
  children,
}: {
  partes: readonly ParteDaGravacao[]
  atual: string | null
  onAbrir(seconds: number): void
  /** O vídeo. */
  children: ReactNode
}) {
  return (
    <div className="kz-gravacao flex flex-col gap-(--fx-vao)">
      <Cartao className="p-[calc(var(--fx-vao)*.5)]">{children}</Cartao>
      {partes.length ? (
        <Cartao
          como="section"
          aria-labelledby="as-partes"
          className="flex flex-col gap-[calc(var(--fx-vao)*.35)]"
        >
          <h2 id="as-partes" className="kz-nome m-0">
            As partes
          </h2>
          <ol className="m-0 flex list-none flex-col p-0">
            {partes.map(({ id, title, seconds }, indice) => (
              <li key={id}>
                <button
                  type="button"
                  aria-current={id === atual || undefined}
                  onClick={() => onAbrir(seconds)}
                  className="flex min-h-(--fx-toque) w-full items-center justify-between gap-3 rounded-(--fx-raio) px-3 text-start font-extrabold hover:bg-(--sz-ground-alt) focus-visible:outline-3 focus-visible:outline-(--sz-action) aria-[current]:bg-(--kz-acao-suave)"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {indice + 1}. {title}
                  </span>
                  <span className="kz-apoio flex-none">{minutos(seconds)}</span>
                </button>
              </li>
            ))}
          </ol>
        </Cartao>
      ) : null}
    </div>
  )
}
