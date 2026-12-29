'use client'

import { Play } from 'lucide-react'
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
        <Cartao como="section" aria-labelledby="as-partes" className="flex flex-col">
          <h2 id="as-partes" className="kz-secao m-0">
            As partes
          </h2>
          <ol className="m-0 flex list-none flex-col p-0">
            {partes.map(({ id, title, seconds }, indice) => (
              <li key={id}>
                <button
                  type="button"
                  aria-current={id === atual || undefined}
                  onClick={() => onAbrir(seconds)}
                  className="flex min-h-(--fx-toque) w-full items-center justify-between gap-[calc(var(--fx-icone)*.6)] rounded-(--fx-raio) px-[.7em] py-[.4em] text-start font-black hover:bg-(--sz-ground-alt) focus-visible:outline-3 focus-visible:outline-(--sz-action) aria-[current]:bg-(--kz-acao-suave)"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {indice + 1}. {title}
                  </span>
                  <span className="flex-none text-(--sz-ink-muted)">{minutos(seconds)}</span>
                </button>
              </li>
            ))}
          </ol>
        </Cartao>
      ) : null}
    </div>
  )
}

/** A capa segue a aula. Depois do primeiro play, o próprio vídeo oferece
 * velocidade, som e tela cheia. O tempo abaixo preserva a altura da página. */
export function CapaDaGravacao({
  children,
  tempo,
  duracao,
  onPlay,
}: {
  children: ReactNode
  tempo: number
  duracao: number
  onPlay?: () => void
}) {
  return (
    <div>
      <div className="relative">
        {children}
        {onPlay && (
          <button
            type="button"
            className="kz-aula-reproduzir"
            aria-label="Reproduzir gravação"
            onClick={onPlay}
          >
            <Play className="kz-aula-reproduzir__icone" fill="currentColor" aria-hidden />
          </button>
        )}
      </div>
      <div className="kz-gravacao__tempo">
        <span>{minutos(tempo)}</span>
        <progress value={tempo} max={duracao || 1} aria-label="Posição na gravação" />
        <span>{duracao ? minutos(duracao) : '–:––'}</span>
      </div>
    </div>
  )
}
