import { clsx } from 'clsx'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

/**
 * O que ajuda sem precisar ficar à vista: abre e fecha no lugar. Com `icone`, é uma linha da
 * página ("Explorar outros percursos"); sem ele, um link dentro de um cartão ("Relembrar por onde
 * continuar"). Com `conta`, é uma linha de uma lista que mora num cartão, com quanto há dentro.
 */
export function Recolhivel({
  titulo,
  icone,
  cor = 'verde',
  conta,
  acao,
  emLinha = false,
  aberto = false,
  className,
  children,
}: {
  titulo: ReactNode
  icone?: Icone
  cor?: CorDeFuncao
  /** "3 gavetas, 17 blocos". */
  conta?: ReactNode
  /** Nome da ação na linha fechada. O próprio summary continua sendo o único controle. */
  acao?: string
  /** Uma linha da página mesmo sem desenho: as perguntas de uma ajuda. */
  emLinha?: boolean
  aberto?: boolean
  className?: string
  children: ReactNode
}) {
  const linha = emLinha || Boolean(icone || conta || acao)
  return (
    <details
      open={aberto}
      className={clsx(
        'kz-recolhivel',
        linha && 'kz-recolhivel--linha',
        (icone || (emLinha && !conta)) && 'kz-carta',
        conta && 'kz-recolhivel--conta',
        className,
      )}
    >
      <summary>
        {icone ? <Ladrilho icone={icone} cor={cor} /> : null}
        {linha ? null : <Desenho icone={ChevronDown} traco={3} />}
        <b className={icone ? 'kz-nome' : undefined}>{titulo}</b>
        {conta ? <span className="kz-apoio">{conta}</span> : null}
        {acao ? (
          <span className="kz-botao kz-botao--branco kz-recolhivel__acao">
            <span>{acao}</span>
            <Desenho icone={ChevronDown} traco={3} />
          </span>
        ) : linha ? (
          <Desenho icone={ChevronDown} traco={3} />
        ) : null}
      </summary>
      <div className="kz-recolhivel__dentro">{children}</div>
    </details>
  )
}
