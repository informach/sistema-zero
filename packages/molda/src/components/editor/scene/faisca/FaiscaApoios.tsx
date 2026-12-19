/**
 * O "Apoios" da Faísca, num arquivo só dele (19/12/2026): a galeria "Meus modelos" usa sem puxar a
 * barra da oficina. O `FaiscaSceneBar` reexporta.
 */
import type { ApoiosDeUso } from '@sistemazero/core/kids-platform'
import { ApoiosMenu } from '@sistemazero/ui/apoios-menu'
import {
  useCreatorPresentation,
  useCreatorPresentationController,
} from '@sistemazero/ui/creator-presentation'
import type { JSX } from 'react'

/**
 * Só o "Apoios" do `CreatorPresentationControls` (o componente da ui desenha também o "Ouvir
 * orientação", que aqui seria um segundo Ouvir ao lado do Zappy). Mesma regra de gravação dele:
 * com os apoios do perfil, grava no perfil; sem eles, na preferência da ferramenta.
 */
export function FaiscaApoios(): JSX.Element | null {
  const presentation = useCreatorPresentation(),
    controller = useCreatorPresentationController()
  if (!presentation || !controller) return null
  const supports = presentation.supports
  const apoios: ApoiosDeUso = controller.apoios ?? {
    largeControls: supports.largeControls,
    reducedMotion: supports.reducedMotion,
    words: supports.words,
    listen: supports.narration,
  }
  async function mudar(patch: Partial<ApoiosDeUso>): Promise<boolean> {
    if (!controller) return false
    if (controller.mudarApoios) return controller.mudarApoios(patch)
    const next = { ...apoios, ...patch }
    return controller.save({
      words: next.words,
      largeControls: next.largeControls,
      reducedMotion: next.reducedMotion,
      narration: next.listen,
    })
  }
  return (
    <ApoiosMenu
      key={controller.scopeKey}
      apoios={apoios}
      onMudar={mudar}
      faixa={presentation.band}
      variante="ferramenta"
      lado="fim"
      somenteLeitura={controller.readOnly}
      ocupado={!controller.canSave}
      aviso={controller.status === 'loading' ? 'Lendo seus apoios…' : (controller.error ?? null)}
      extra={
        controller.error && controller.status === 'error' ? (
          <button type="button" className="sz-tool-pill" onClick={controller.reload}>
            Tentar novamente
          </button>
        ) : null
      }
      className="mld-fx-apoios"
    />
  )
}
