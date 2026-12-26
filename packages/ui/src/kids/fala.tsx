import { clsx } from 'clsx'
import { Check, Lightbulb, RotateCcw } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Desenho } from './icone'

/** O lugar do Zappy ou de alguém da família, no tamanho da faixa. */
export function Figura({
  vezes,
  zappy = false,
  className,
  children,
}: {
  /** Quantas vezes o tamanho da régua. */
  vezes?: number
  /** É o Zappy: some das janelas do Arquiteto em diante. */
  zappy?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={clsx('kz-figura', className)}
      data-zappy={zappy || undefined}
      style={vezes ? ({ '--kz-vezes': vezes } as CSSProperties) : undefined}
      aria-hidden
    >
      {children}
    </span>
  )
}

const DESENHO_DA_RESPOSTA = { dica: Lightbulb, certa: Check, quase: RotateCcw } as const

/** Uma fala curta do Zappy ou de alguém da família, sempre com o personagem ao lado. */
export function Balao({
  quem,
  ouvir,
  antes,
  resposta,
  emCima = false,
  largo = false,
  className,
  children,
}: {
  /** O personagem. */
  quem: ReactNode
  /** O Ouvir redondo. A faixa decide se ele aparece. */
  ouvir?: ReactNode
  /** A linha pequena em cima da pergunta: a história da rodada ou a parte que já ficou pronta. */
  antes?: ReactNode
  /**
   * Nos jogos e no desafio: entra embaixo da pergunta, que continua à vista. Sem tipo é um aviso
   * ("Guardando a estrela"), sem cor nem desenho.
   */
  resposta?: { tipo?: 'dica' | 'certa' | 'quase'; texto: ReactNode } | null
  /** O personagem em cima da caixa, com o bico para o alto. */
  emCima?: boolean
  largo?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={clsx(
        'kz-balao',
        emCima && 'kz-balao--cima',
        largo && 'kz-balao--largo',
        className,
      )}
    >
      <Figura>{quem}</Figura>
      <div className="kz-balao__caixa" data-resposta={resposta?.tipo}>
        <div className="kz-balao__texto">
          {antes ? <p className="kz-apoio">{antes}</p> : null}
          <p>{children}</p>
          <div role="status">
            {resposta ? (
              <p className="kz-balao__resposta">
                {resposta.tipo ? (
                  <Desenho icone={DESENHO_DA_RESPOSTA[resposta.tipo]} traco={3} />
                ) : null}
                <span>{resposta.texto}</span>
              </p>
            ) : null}
          </div>
        </div>
        {ouvir}
      </div>
    </div>
  )
}
