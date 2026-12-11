import { useMemo } from 'react'
import type { Vec3 } from '../../../core/model'
import { evaluateSceneNodeFlags } from '../../../scene/evaluate'
import { scenePieceCoordinates, setScenePieceCoordinates } from '../../../scene/pieceCoordinates'
import type { useSceneWorkshop } from './useSceneWorkshop'

/** As três medidas da casa, na ordem em que a criança lê a mesa: coluna, linha e altura. */
const EIXOS = [
  { nome: 'Coluna', eixo: 0 },
  { nome: 'Linha', eixo: 2 },
  { nome: 'Altura', eixo: 1 },
] as const

/** A casa da mesa onde a peça está: cada unidade da grade é uma casa. */
export function casaDaPeca(position: Vec3): [number, number, number] {
  return [Math.round(position[0]), Math.round(position[2]), Math.round(position[1])]
}

/**
 * "Onde está" do Construtor (proposta visual de 11/12/2026, prancha F3): a posição da peça em casas
 * inteiras da mesa (coluna, linha e altura), com − e + que andam uma casa. O guia: linhas e colunas
 * para dizer onde as coisas estão. As medidas exatas continuam em "Medidas exatas". A posição é a
 * da peça dentro do grupo dela, como nos campos de posição.
 */
export function SceneOndeEsta({ workshop }: { workshop: ReturnType<typeof useSceneWorkshop> }) {
  const { document, primary, run, index } = workshop
  const posicao = useMemo(() => {
    if (!primary) return null
    try {
      return scenePieceCoordinates(document, primary.id).position
    } catch {
      return null
    }
  }, [document, primary])
  if (!primary || !posicao) return null
  const travada = evaluateSceneNodeFlags(index.scene).get(primary.id)?.locked === true
  const casa = casaDaPeca(posicao)
  const andar = (eixo: 0 | 1 | 2, passo: 1 | -1) => {
    const proxima = [...posicao] as Vec3
    proxima[eixo] = Math.round(posicao[eixo]) + passo
    run((source) => setScenePieceCoordinates(source, primary.id, 'position', proxima))
  }
  return (
    <section aria-label="Onde está" className="space-y-2">
      <h3 className="mld-kicker">Onde está</h3>
      <div className="grid grid-cols-3 gap-2">
        {EIXOS.map(({ nome, eixo }, i) => (
          <div
            key={nome}
            className="flex flex-col items-center gap-1 rounded-xl border border-mld-border bg-mld-surface p-2"
          >
            <span className="text-xs font-bold text-mld-muted">{nome}</span>
            <output className="mld-display text-xl tabular-nums" aria-label={`${nome} ${casa[i]}`}>
              {casa[i]}
            </output>
            <div className="flex gap-1">
              <button
                type="button"
                className="mld-chip-btn min-h-11 min-w-11 justify-center"
                aria-label={`${nome} menos um`}
                disabled={travada}
                onClick={() => andar(eixo, -1)}
              >
                −
              </button>
              <button
                type="button"
                className="mld-chip-btn min-h-11 min-w-11 justify-center"
                aria-label={`${nome} mais um`}
                disabled={travada}
                onClick={() => andar(eixo, 1)}
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
