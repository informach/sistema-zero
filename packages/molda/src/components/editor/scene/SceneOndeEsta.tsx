import { useMemo } from 'react'
import type { Vec3 } from '../../../core/model'
import { sceneBounds } from '../../../scene/bounds'
import { colunaDaMesa, linhaDaMesa, ondeEstaNaMesa } from '../../../scene/casasDaMesa'
import { evaluateSceneNodeFlags } from '../../../scene/evaluate'
import { selectSceneSubtrees } from '../../../scene/graph'
import { scenePieceCoordinates, setScenePieceCoordinates } from '../../../scene/pieceCoordinates'
import type { useSceneWorkshop } from './useSceneWorkshop'

/** As três medidas da casa, na ordem em que a criança lê a mesa: coluna, linha e altura. */
const EIXOS = [
  { nome: 'Coluna', eixo: 0 },
  { nome: 'Linha', eixo: 2 },
  { nome: 'Altura', eixo: 1 },
] as const

/**
 * A casa da mesa onde a peça está, como as bordas do chão a escrevem (`casasDaMesa`): a coluna em
 * número, a linha em letra e a altura em blocos inteiros.
 */
export function casaDaPeca(position: Vec3): [number, string, number] {
  return [colunaDaMesa(position[0]), linhaDaMesa(position[2]), Math.round(position[1])]
}

/**
 * "Onde está" da peça nas casas da mesa (propostas visuais de 11/12/2026), com as mesmas letras e
 * números das bordas do chão (`SceneGroundLabels`).
 *
 * - Construtor (prancha F3): coluna, linha e altura, com − e + que andam uma casa. O guia: linhas
 *   e colunas para dizer onde as coisas estão. As medidas exatas continuam em "Medidas exatas". A
 *   posição é a da peça dentro do grupo dela, como nos campos de posição (solta na mesa, é a casa
 *   do chão).
 * - Explorador (prancha F4): só a frase, "Na casa B2" ou "Da casa B2 à D4", pelo contorno da peça
 *   visto de cima. O guia do Explorador pede sem coordenadas formais nem números de eixo: nada de
 *   coluna, linha, altura nem botões; a peça anda pelos passos de Mover.
 */
export function SceneOndeEsta({
  workshop,
  variante = 'construtor',
}: {
  workshop: ReturnType<typeof useSceneWorkshop>
  variante?: 'construtor' | 'explorador'
}) {
  const { document, primary, run, index } = workshop
  const posicao = useMemo(() => {
    if (!primary) return null
    try {
      return scenePieceCoordinates(document, primary.id).position
    } catch {
      return null
    }
  }, [document, primary])
  const frase = useMemo(() => {
    if (variante !== 'explorador' || !primary) return null
    try {
      const pecas = selectSceneSubtrees(index.scene, [primary.id]).covered
      return ondeEstaNaMesa(
        sceneBounds(index, { nodeIds: pecas, includeMirrors: false }),
        posicao ?? undefined,
      )
    } catch {
      return null
    }
  }, [variante, index, primary, posicao])
  if (variante === 'explorador') {
    if (!frase) return null
    return (
      <section aria-label="Onde está" className="space-y-1">
        <h3 className="mld-kicker">Onde está</h3>
        <p className="mld-display text-xl text-mld-text">{frase}</p>
      </section>
    )
  }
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
