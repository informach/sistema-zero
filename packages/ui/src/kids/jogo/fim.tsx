import type { ReactNode } from 'react'
import { Ladrilho } from '../ladrilho'
import type { CorDeFuncao } from '../regua'
import { Estrelas } from '../selo'
import type { Icone } from '../tipos'
import { type CenaDaVitoria, Vitoria } from './vitoria'

/**
 * O fim do jogo, dentro do `Palco lugar="festival"`: a festa, as três estrelas e a frase. Com
 * conteúdo (a pergunta final, o desafio para explicar), a festa divide o palco com a carta dele.
 */
export function FimDoJogo({
  cena,
  titulo = 'Você fez o jogo todo!',
  frase,
  ouvir,
  children,
}: {
  cena: CenaDaVitoria
  titulo?: string
  /** O que foi aprendido, do Construtor em diante. */
  frase?: ReactNode
  ouvir?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="kz-fim" data-com-carta={children ? '' : undefined}>
      <div className="kz-fim__festa">
        <Vitoria cena={cena} />
        <span className="kz-fim__estrelas">
          <Estrelas acesas={3} total={3} />
        </span>
        <span className="kz-linha">
          <h2 tabIndex={-1} className="kz-titulo">
            {titulo}
          </h2>
          {ouvir}
        </span>
        {frase ? <p>{frase}</p> : null}
      </div>
      {children ? <div className="kz-carta kz-fim__carta">{children}</div> : null}
    </div>
  )
}

export type LinhaDoAdulto = {
  /** "O que se aprende", "Como ajudar", "Para perguntar", "Na BNCC". */
  titulo: string
  texto: ReactNode
  icone: Icone
  cor: CorDeFuncao
}

/** O que a gaveta "Para o adulto" conta de um jogo, uma ideia por linha. */
export function LinhasDoAdulto({ itens }: { itens: readonly LinhaDoAdulto[] }) {
  return (
    <ul className="kz-linhas-do-adulto">
      {itens.map(({ titulo, texto, icone, cor }) => (
        <li key={titulo}>
          <Ladrilho icone={icone} cor={cor} />
          <span>
            <b className="kz-nome">{titulo}</b>
            {texto}
          </span>
        </li>
      ))}
    </ul>
  )
}
