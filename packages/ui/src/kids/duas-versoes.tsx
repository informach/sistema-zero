import type { ReactNode } from 'react'
import { Foto } from './foto'

export interface UmaVersao {
  nome: string
  /** Qual das duas ela é: "este, aberto aqui". */
  apoio: string
  foto: ReactNode
  /** O botão dela, quando a criança escolhe com qual fica. */
  acao?: ReactNode
}

/** A mesma criação mudou em duas janelas: as duas versões lado a lado, dentro da `Janela`. */
export function DuasVersoes({ versoes }: { versoes: readonly [UmaVersao, UmaVersao] }) {
  return (
    <div className="kz-duas-versoes">
      {versoes.map(({ nome, apoio, foto, acao }) => (
        <section key={apoio} aria-label={`${nome}, ${apoio}`}>
          <Foto src={null} figura={foto} />
          <h3 className="kz-nome">{nome}</h3>
          <p className="kz-apoio">{apoio}</p>
          {acao}
        </section>
      ))}
    </div>
  )
}
