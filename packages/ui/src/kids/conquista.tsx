import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

/**
 * Uma conquista na `Grade`: o desenho grande, o nome e o que a pessoa fez. A que falta fica
 * tracejada e diz como ganhar.
 */
export function Conquista({
  icone,
  cor,
  nome,
  frase,
  falta = false,
  children,
}: {
  icone: Icone
  cor: CorDeFuncao
  nome: ReactNode
  frase?: ReactNode
  /** Ainda não ganhou. */
  falta?: boolean
  /** Quanto falta, quando dá para contar: o `Progresso`. */
  children?: ReactNode
}) {
  return (
    <li>
      <div className={clsx('kz-conquista', falta ? 'kz-conquista--falta' : 'kz-carta')}>
        <Ladrilho icone={icone} cor={falta ? undefined : cor} />
        <h3 className="kz-nome">{nome}</h3>
        {frase ? (
          <p className="kz-apoio">
            {falta ? <span className="kz-so-leitor">Para ganhar: </span> : null}
            {frase}
          </p>
        ) : null}
        {children}
      </div>
    </li>
  )
}
