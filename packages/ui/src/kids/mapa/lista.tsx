import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from '../icone'
import { Ladrilho } from '../ladrilho'
import { Progresso } from '../progresso'
import { Estrelas } from '../selo'
import { etiqueta } from '../tipos'
import type { Ligacao } from './mapa'
import { desenhoDoLugar } from './montar'
import { terraDoLugar } from './terra'
import type { LugarDoMapa, ParadaDoMapa } from './tipos'

/** O desenho de um lugar sozinho, fora do mar. */
function FiguraDoLugar({ lugar }: { lugar: Omit<LugarDoMapa, 'paradas'> }) {
  return (
    <svg
      aria-hidden
      viewBox="-86 -128 172 140"
      className="kz-lista-do-lugar__figura"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: desenho da casa, sem texto de fora
      dangerouslySetInnerHTML={{ __html: desenhoDoLugar(lugar, 0, 0, 1) }}
    />
  )
}

/** "Todas as paradas": um lugar do mapa em lista, com o que já ficou pronto nele. */
export function ListaDoLugar<P extends ParadaDoMapa>({
  lugar,
  indice,
  feitas,
  total,
  agora = null,
  abrir,
  frase,
}: {
  lugar: Omit<LugarDoMapa, 'paradas'> & { paradas: readonly P[] }
  /** A posição do lugar no mapa: dá a cor da ilha. */
  indice: number
  feitas: number
  /** Quantas paradas o lugar tem, mesmo quando a busca mostra menos. */
  total: number
  /** O número da parada de agora. */
  agora?: number | null
  abrir: (parada: P) => Ligacao
  /** Embaixo do nome: para que serve e "Em andamento, rodada 2 de 3". */
  frase?: (parada: P) => ReactNode
}) {
  const cor = terraDoLugar(indice)[2]
  return (
    <section className="kz-carta kz-lista-do-lugar">
      <div className="kz-lista-do-lugar__alto">
        <FiguraDoLugar lugar={lugar} />
        <span>
          <h2 className="kz-nome">{lugar.nome ?? 'Outras paradas'}</h2>
          <span className="kz-apoio">
            {feitas} de {total}
          </span>
        </span>
        <Progresso feito={feitas} total={total} rotulo={lugar.nome ?? 'Outras paradas'} />
      </div>
      <ul>
        {lugar.paradas.map((parada) => {
          const { como, ...ligacao } = abrir(parada)
          const Etiqueta = etiqueta(como, 'button')
          const embaixo = frase?.(parada)
          return (
            <li key={parada.numero}>
              <Etiqueta
                {...(como ? {} : { type: 'button' })}
                {...ligacao}
                aria-current={parada.numero === agora ? 'step' : undefined}
                className="kz-lista-do-lugar__parada"
              >
                <span className="kz-apoio kz-lista-do-lugar__numero">{parada.numero}</span>
                <Ladrilho icone={parada.icone} cor={cor} />
                <span className="kz-lista-do-lugar__texto">
                  <b>{parada.nome}</b>
                  {embaixo}
                </span>
                {parada.estrelas === null ? null : <Estrelas acesas={parada.estrelas} />}
                <Desenho icone={ChevronRight} traco={3} />
              </Etiqueta>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
