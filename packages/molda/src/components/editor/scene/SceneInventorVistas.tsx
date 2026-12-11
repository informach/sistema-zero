import { useMemo, useState } from 'react'
import { sceneBounds } from '../../../scene/bounds'
import { selectSceneSubtrees } from '../../../scene/graph'
import { casas, comparacaoDeTamanho, medidasEmCasas } from '../../../scene/tamanhoComparado'
import type { SceneViewportPort } from '../../../viewport/sceneViewportTypes'
import { Button } from '../../ui/Button'
import type { useSceneWorkshop } from './useSceneWorkshop'

/** As três fotos, de onde se olha: ângulo em volta da peça e altura do olhar. */
const VISTAS = [
  { nome: 'Frente', angulo: 0, altura: 0 },
  { nome: 'Lado', angulo: Math.PI / 2, altura: 0 },
  { nome: 'Cima', angulo: 0, altura: 40 },
] as const

const TAMANHO_DA_FOTO = 160

type Indice = ReturnType<typeof useSceneWorkshop>['index']

/** O contorno da peça com tudo o que está dentro dela, sem os espelhos. */
function boundsDe(index: Indice, id: string) {
  try {
    return sceneBounds(index, {
      nodeIds: selectSceneSubtrees(index.scene, [id]).covered,
      includeMirrors: false,
    })
  } catch {
    return null
  }
}

/**
 * O Inventor no Molda (proposta visual de 11/12/2026, prancha F7): as vistas de frente, de lado e
 * de cima juntas, fotografadas da cena (a vista do palco não muda), e o tamanho da peça escolhida
 * em casas, comparado com outra peça da cena. O guia: comparar proporções e usar referências.
 */
export function SceneInventorVistas({
  workshop,
  viewport,
}: {
  workshop: ReturnType<typeof useSceneWorkshop>
  viewport: SceneViewportPort | null
}) {
  const { primary, index } = workshop
  const [fotos, setFotos] = useState<readonly (string | null)[] | null>(null)
  const [referenciaId, setReferenciaId] = useState('')

  const pecas = useMemo(
    () =>
      [...index.scene.nodes.values()]
        .filter((node) => node.parentId === null && node.id !== primary?.id)
        .map((node) => ({ id: node.id, nome: node.name })),
    [index, primary],
  )
  const medidas = useMemo(() => {
    const bounds = primary ? boundsDe(index, primary.id) : null
    return bounds ? medidasEmCasas(bounds) : null
  }, [index, primary])
  const comparacoes = useMemo(() => {
    if (!primary || !referenciaId) return []
    const a = boundsDe(index, primary.id)
    const b = boundsDe(index, referenciaId)
    const ref = index.scene.nodes.get(referenciaId)
    if (!a || !b || !ref) return []
    return (['largura', 'altura'] as const)
      .map((medida) =>
        comparacaoDeTamanho(
          { nome: primary.name, bounds: a },
          { nome: ref.name, bounds: b },
          medida,
        ),
      )
      .filter((frase): frase is string => frase !== null)
  }, [index, primary, referenciaId])

  const fotografar = () => {
    if (!viewport?.captureImage) return
    setFotos(
      VISTAS.map(
        (vista) => viewport.captureImage?.(TAMANHO_DA_FOTO, vista.angulo, vista.altura) ?? null,
      ),
    )
  }

  return (
    <section aria-label="Vistas e tamanho" className="space-y-3" data-mld-inventor-vistas="">
      <h3 className="mld-kicker">Três vistas</h3>
      <Button
        variant="outline"
        className="text-sm"
        disabled={!viewport?.captureImage}
        onClick={fotografar}
      >
        {fotos ? 'Ver de novo frente, lado e cima' : 'Ver frente, lado e cima'}
      </Button>
      {fotos && (
        <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
          {VISTAS.map((vista, i) => (
            <li key={vista.nome} className="space-y-1 text-center text-xs font-bold">
              {fotos[i] ? (
                <img
                  src={fotos[i] ?? undefined}
                  alt={`A criação vista de ${vista.nome.toLowerCase()}`}
                  className="aspect-square w-full rounded-lg border border-mld-border"
                />
              ) : (
                <span className="block aspect-square w-full rounded-lg border border-mld-border" />
              )}
              {vista.nome}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-mld-muted">
        Mudar a vista não muda a peça. Para conferir o tamanho, compare com outra peça.
      </p>
      {primary && medidas && (
        <div className="space-y-2">
          <h3 className="mld-kicker">Tamanho de {primary.name}</h3>
          <p className="text-sm">
            Largura {casas(medidas.largura)} · altura {casas(medidas.altura)} · fundo{' '}
            {casas(medidas.fundo)}
          </p>
          {pecas.length > 0 && (
            <label className="flex flex-col gap-1 text-sm font-bold">
              Comparar com
              <select
                name="comparar-com"
                className="min-h-11 rounded-lg border border-mld-border bg-mld-surface px-2"
                value={referenciaId}
                onChange={(event) => setReferenciaId(event.target.value)}
              >
                <option value="">Escolha uma peça</option>
                {pecas.map((peca) => (
                  <option key={peca.id} value={peca.id}>
                    {peca.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
          {comparacoes.map((frase) => (
            <p key={frase} className="text-sm">
              {frase}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}
