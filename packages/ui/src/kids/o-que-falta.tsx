import { clsx } from 'clsx'
import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

export interface PassoQueFalta {
  id: string
  /** O mesmo desenho e a mesma cor do bloco que pede o passo: o vídeo, a atividade, o envio. */
  icone: Icone
  cor: CorDeFuncao
  /** A palavra do bloco: "Assista". */
  nome: string
  estado: 'feito' | 'agora' | 'depois'
  /** De 0 a 1, no passo que se cumpre aos poucos. O vídeo enche enquanto a criança assiste. */
  quanto?: number
}

const LIDO = { feito: 'feito', agora: 'é a vez deste', depois: 'depois' } as const

/**
 * O que falta para seguir, no pé da aula: um desenho por passo, ligados por um trilho que enche. A
 * Faísca e o Explorador veem os desenhos com a palavra embaixo; do Construtor em diante o caminho
 * encolhe e a frase aparece ao lado. Sem passos, sobra a frase, com o desenho dela.
 */
export function OQueFalta({
  passos = [],
  figura,
  frase,
  conta,
  pronta = false,
  ouvir,
  className,
}: {
  passos?: readonly PassoQueFalta[]
  /** O desenho da frase, quando não há passos. */
  figura?: { icone: Icone; cor?: CorDeFuncao }
  /** "Veja o vídeo até o fim." */
  frase: ReactNode
  /** "40%", do Inventor em diante. */
  conta?: ReactNode
  /** A parte terminou: pode seguir. */
  pronta?: boolean
  ouvir?: ReactNode
  className?: string
}) {
  return (
    <div
      className={clsx('kz-falta', className)}
      data-pronta={pronta || undefined}
      data-caminho={passos.length > 0 || undefined}
    >
      {passos.length > 0 ? (
        <ol className="kz-falta__passos" aria-label="O que falta para seguir">
          {passos.map(({ id, icone, cor, nome, estado, quanto }, i) => {
            const cheio = estado === 'feito' ? 1 : (quanto ?? 0)
            const enche = quanto !== undefined
            return (
              <li key={id} data-estado={estado} data-enche={enche || undefined}>
                <span className="kz-falta__figura">
                  <Ladrilho icone={icone} cor={estado === 'feito' ? 'verde' : cor} />
                  {estado === 'feito' ? (
                    <span className="kz-falta__certo" aria-hidden>
                      <Desenho icone={Check} traco={4} />
                    </span>
                  ) : null}
                </span>
                <span className="kz-falta__nome">
                  {nome}
                  <span className="kz-so-leitor">: {LIDO[estado]}</span>
                </span>
                {enche && estado !== 'feito' ? (
                  <span
                    role="progressbar"
                    aria-label={`Quanto já foi: ${nome}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(cheio * 100)}
                    className="kz-falta__trilho"
                  >
                    <i style={{ width: `${cheio * 100}%` }} />
                  </span>
                ) : i < passos.length - 1 || enche ? (
                  <span className="kz-falta__trilho" aria-hidden>
                    <i style={{ width: `${cheio * 100}%` }} />
                  </span>
                ) : null}
              </li>
            )
          })}
        </ol>
      ) : figura ? (
        <Ladrilho
          icone={figura.icone}
          cor={figura.cor}
          className={figura.cor ? undefined : 'kz-falta__espera'}
        />
      ) : null}
      {/* A conta muda o tempo todo: fica fora da região viva, para o leitor não repetir a frase. */}
      <div className="kz-falta__texto">
        <p role="status">{frase}</p>
        {conta ? <b>{conta}</b> : null}
      </div>
      {ouvir}
    </div>
  )
}
