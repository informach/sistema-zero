/**
 * Os QUADROS do Pinta do Explorador (17/12/2026, a faixa embaixo da folha no canvas do
 * Explorador). Só aparece quando o desenho tem quadros (o personagem, `vector-sprite`; o cenário
 * não tem).
 *
 * - Até quatro quadros da animação escolhida. "Novo quadro" COPIA o quadro de agora
 *   (`duplicateFrame`, o "copia e ajusta" de animar: "Mude só um pouquinho").
 * - "Papel de seda" é o `onion` da sessão: o quadro anterior a 28% no palco, só de vista (nunca
 *   entra no documento).
 * - "Ver mexer" toca os quadros na folha com o relógio da prévia (`useAnimationPlayer`). Com
 *   "menos movimento" (o apoio da plataforma ou o do aparelho) ele não toca: cada toque mostra o
 *   quadro seguinte.
 */
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { type JSX, useEffect } from 'react'
import { duplicateFrame } from '../../../animation/frames'
import { useAnimationPlayer } from '../../../animation/player'
import { activeAnimationOf } from '../../../core/assetEdit'
import { COPY } from '../../../core/copy'
import type { VectorFrame } from '../../../core/project'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { useEditor, useEditorStores, useSession } from '../editorContext'
import { FilaDeQuadros } from '../FilaDeQuadros'
import { menosMovimento } from '../menosMovimento'

/** O teto do canvas: quatro quadros (o "Novo quadro" some no quarto). */
export const QUADROS_MAX = 4

/** A animação do personagem vetorial aberto, ou `null` (cenário, peças). */
function useAnimacao() {
  const asset = useEditor((state) => state.asset)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  if (asset.kind !== 'vector-sprite') return null
  const animation = activeAnimationOf(asset, { animationId, frameIndex })
  if (!animation) return null
  const atual = Math.min(Math.max(frameIndex, 0), animation.frames.length - 1)
  return { asset, animation, atual }
}

export function ExploradorQuadros({
  poses = false,
  tocando,
  onTocando,
  onFala,
}: {
  poses?: boolean
  tocando: boolean
  onTocando: (tocando: boolean) => void
  onFala: (texto: string) => void
}): JSX.Element | null {
  const { editor, session } = useEditorStores()
  const onion = useSession((state) => state.onion)
  const apoioMenosMovimento = useCreatorPresentation()?.supports.reducedMotion === true
  const dados = useAnimacao()
  const temQuadros = dados !== null

  // O Papel de seda nasce ligado (o canvas abre com ele).
  useEffect(() => {
    if (!temQuadros) return
    const s = session.getState()
    if (s.onion === poses) s.toggleOnion()
  }, [temQuadros, session, poses])

  if (!dados) return null
  const { asset, animation, atual } = dados
  const limite = poses ? 2 : QUADROS_MAX
  const frames = animation.frames.slice(0, limite)
  const total = frames.length
  const nome = (index: number) => (poses ? `Pose ${index + 1}` : COPY.explorador.quadro(index + 1))
  const novo = poses ? 'Fazer outra pose' : COPY.explorador.novoQuadro
  const titulo = poses ? 'Poses' : COPY.explorador.quadros

  function escolherQuadro(index: number): void {
    onTocando(false)
    session.getState().selectFrame(index)
    onFala(poses ? nome(index) : COPY.explorador.falaQuadro(index + 1))
  }

  function novoQuadro(): void {
    if (total >= limite) return
    if (poses && !frames[atual]?.length) {
      onFala('Desenhe o personagem primeiro.')
      return
    }
    const next = duplicateFrame(asset, animation.id, atual)
    if (next === asset) return
    onTocando(false)
    if (!editor.getState().commit(next)) return
    session.getState().selectFrame(atual + 1)
    onFala(poses ? 'Copiei! Agora mude um detalhe na pose 2.' : COPY.explorador.falaNovoQuadro)
  }

  function verMexer(): void {
    if (tocando) {
      onTocando(false)
      onFala(COPY.explorador.falaParou)
      return
    }
    if (total < 2) {
      onFala(COPY.explorador.falaUmQuadro)
      return
    }
    if (menosMovimento(apoioMenosMovimento)) {
      const seguinte = (atual + 1) % total
      session.getState().selectFrame(seguinte)
      onFala(COPY.explorador.falaQuadro(seguinte + 1))
      return
    }
    onTocando(true)
    onFala(COPY.explorador.falaMexendo)
  }

  return (
    <FilaDeQuadros
      nome={titulo}
      emPe={poses}
      quadros={frames.map((frame, index) => ({
        nome: nome(index),
        miniatura: (
          <VectorFrameSvg
            width={asset.frameWidth}
            face={asset.carinha}
            height={asset.frameHeight}
            shapes={frame as VectorFrame}
            className="pin-faisca-quadro__svg"
          />
        ),
      }))}
      atual={atual}
      onQuadro={escolherQuadro}
      novo={total < limite ? { nome: novo, palavra: true, onClick: novoQuadro } : null}
      seda={
        poses
          ? null
          : {
              nome: COPY.explorador.papelDeSeda,
              ligada: onion,
              onClick: () => session.getState().toggleOnion(),
            }
      }
      mexer={
        poses
          ? undefined
          : {
              nome: tocando ? COPY.explorador.parar : COPY.explorador.verMexer,
              tocando,
              onClick: verMexer,
            }
      }
    />
  )
}

/** A folha tocando os quadros (por cima do palco, enquanto o "Ver mexer" está ligado). */
export function ExploradorTocador(): JSX.Element | null {
  const dados = useAnimacao()
  const animation = dados?.animation ?? null
  const indice = useAnimationPlayer({
    playing: animation !== null,
    fps: animation?.fps ?? 8,
    frameCount: animation?.frames.length ?? 0,
    loop: true,
    easing: animation?.easing,
  })
  if (!dados || !animation) return null
  const frame = (animation.frames[indice] ?? []) as VectorFrame
  return (
    <div
      className="pin-faisca-tocador"
      role="img"
      aria-label={COPY.explorador.verMexer}
      data-quadro={indice + 1}
    >
      <VectorFrameSvg
        width={dados.asset.frameWidth}
        face={dados.asset.carinha}
        height={dados.asset.frameHeight}
        shapes={frame}
        className="pin-faisca-tocador__svg"
      />
    </div>
  )
}
