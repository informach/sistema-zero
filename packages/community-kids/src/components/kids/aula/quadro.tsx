import { Cartao, Ladrilho, Selo } from '@sistemazero/member-shell/components/kids'
import { Check, Microscope } from 'lucide-react'
import type { ReactNode } from 'react'

/** O plano e a investigação ocupam a coluna de orientação, ao lado da criação. */
export function QuadroDaAula({
  titulo,
  ouvir,
  children,
}: {
  titulo: 'Seu plano' | 'Antes de rodar' | 'Investigação' | 'Lista de conferência'
  ouvir?: ReactNode
  children: ReactNode
}) {
  return (
    <Cartao como="section" solto aria-label={titulo} className="kz-quadro-aula">
      <div className="kz-linha flex-wrap">
        <h2>
          <Selo
            tipo="agora"
            className={titulo === 'Seu plano' ? 'bg-(--kz-laranja)' : undefined}
            icone={titulo === 'Investigação' ? Microscope : undefined}
          >
            {titulo}
          </Selo>
        </h2>
        {ouvir ? <span className="kz-solto">{ouvir}</span> : null}
      </div>
      {children}
    </Cartao>
  )
}

export function PassoDoProjeto({
  numero,
  estado,
  children,
}: {
  numero: number
  estado: 'agora' | 'feito' | 'depois' | undefined
  children: ReactNode
}) {
  return (
    <li className="kz-passo-projeto" aria-current={estado === 'agora' ? 'step' : undefined}>
      {estado === 'feito' ? (
        <Ladrilho cor="verde" icone={Check} />
      ) : (
        <span aria-hidden className="kz-passo-projeto__numero">
          {numero}
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-[.5em]">
        {children}
        {estado === 'feito' ? <span className="sr-only"> (feito)</span> : null}
      </div>
    </li>
  )
}
