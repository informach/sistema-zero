/**
 * As CAMADAS do pixel nas faixas que as usam (Construtor em diante). Lista de cima para baixo (a de
 * cima é a da frente), cada uma com o nome escrito no lugar, o olho e o "desenhar nesta camada".
 * O teto é o do formato (`PINTA_LIMITS.maxPixelLayers`, `PIXEL_CAMADAS_MAX`): a tela não sobe.
 *
 * Tudo pelas funções do editor de sempre (`pixel/layers.ts`), um commit por ação (um Desfazer).
 * Escolher a camada é sessão (`selectLayer`), não entra no desfazer. Os nomes são da criança: nunca
 * vão à voz da plataforma.
 */
import { type JSX, useState } from 'react'
import { isPixelLayeredKind, PINTA_LIMITS, type PixelLayeredAsset } from '../../../../core/project'
import {
  addPixelLayer,
  layerIndexOf,
  renamePixelLayer,
  togglePixelLayerVisible,
} from '../../../../pixel/layers'
import { useEditor, useEditorStores, useSession } from '../../editorContext'
import { IconeMais, IconeOlho } from '../icones'
import { PIXEL_CAMADAS_MAX } from './pixelFaixa'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

export function PixelCamadas({ onFala }: { onFala: (texto: string) => void }): JSX.Element | null {
  const { editor, session } = useEditorStores()
  const asset = useEditor((state) => state.asset)
  const layerId = useSession((state) => state.layerId)
  const [rascunho, setRascunho] = useState<Record<string, string>>({})
  if (!isPixelLayeredKind(asset)) return null
  const ativa = asset.layers[layerIndexOf(asset, layerId)]?.id ?? null
  // A de cima primeiro (é a da frente).
  const lista = [...asset.layers].reverse()

  function commit(mudar: (atual: PixelLayeredAsset) => PixelLayeredAsset): boolean {
    const atual = editor.getState().asset
    if (!isPixelLayeredKind(atual)) return false
    const next = mudar(atual)
    return next !== atual && editor.getState().commit(next)
  }

  function gravarNome(id: string): void {
    const texto = rascunho[id]
    if (texto === undefined) return
    setRascunho(({ [id]: _feito, ...resto }) => resto)
    commit((atual) => renamePixelLayer(atual, id, texto))
  }

  function novaCamada(): void {
    const atual = editor.getState().asset
    if (!isPixelLayeredKind(atual)) return
    if (atual.layers.length >= PIXEL_CAMADAS_MAX) {
      onFala(P.falaCamadasCheias)
      return
    }
    const next = addPixelLayer(atual)
    if (next === atual || !editor.getState().commit(next)) return
    const nova = next.layers.at(-1)
    if (nova) session.getState().selectLayer(nova.id)
    onFala(P.falaNovaCamada)
  }

  return (
    <section className="pin-pixel-secao" aria-label={P.camadas}>
      <p className="pin-faisca-rotulo">
        {P.camadas}{' '}
        <span className="pin-pixel-contagem">
          {P.camadasDe(asset.layers.length, PIXEL_CAMADAS_MAX)}
        </span>
      </p>
      <ul className="pin-pixel-lista">
        {lista.map((layer) => (
          <li
            key={layer.id}
            className="pin-pixel-item"
            data-ativa={layer.id === ativa || undefined}
          >
            <button
              type="button"
              className="pin-construtor-mini pin-pixel-escolher"
              aria-pressed={layer.id === ativa}
              aria-label={P.escolherCamada}
              onClick={() => {
                session.getState().selectLayer(layer.id)
                onFala(P.falaCamada)
              }}
            >
              <span className="pin-pixel-bolinha" aria-hidden="true" />
            </button>
            <label className="pin-construtor-campo">
              <span className="sr-only">{P.camadaNome}</span>
              <input
                type="text"
                value={rascunho[layer.id] ?? layer.name}
                maxLength={PINTA_LIMITS.maxAnimationNameChars}
                onChange={(event) =>
                  setRascunho((atual) => ({ ...atual, [layer.id]: event.target.value }))
                }
                onBlur={() => gravarNome(layer.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') gravarNome(layer.id)
                }}
              />
            </label>
            <button
              type="button"
              className="pin-construtor-mini pin-pixel-olho"
              aria-label={layer.visible ? P.esconderCamada : P.mostrarCamada}
              aria-pressed={!layer.visible}
              onClick={() => commit((atual) => togglePixelLayerVisible(atual, layer.id))}
            >
              <IconeOlho aberto={layer.visible} />
            </button>
          </li>
        ))}
      </ul>
      {asset.layers.length < PIXEL_CAMADAS_MAX ? (
        <button type="button" className="pin-construtor-mini" onClick={novaCamada}>
          <IconeMais />
          {P.novaCamada}
        </button>
      ) : null}
    </section>
  )
}
