/**
 * Os QUADROS do personagem em pixel nas faixas que animam (Explorador em diante; a Faísca não anima,
 * o cenário não tem quadros) e os ESTADOS do Arquiteto (as animações com nome: "parado", "andar",
 * "pular"). Tudo pelas ações do editor de sempre (`animation/frames.ts`): cada toque é um commit,
 * um Desfazer.
 *
 * - "Novo quadro" COPIA o quadro de agora (`duplicateFrame`), até o teto da faixa
 *   (`quadrosMaxDoPixel`: 4 no Explorador, 8 no Construtor, 12 no Inventor e no Arquiteto).
 * - "Papel de seda" (Inventor em diante) é o `onion` da sessão: só de vista.
 * - "Ver mexer" toca os quadros por cima da folha (`PixelTocador`, o relógio da prévia). Com "menos
 *   movimento" (o apoio da plataforma ou o do aparelho) não toca: cada toque mostra o seguinte.
 */
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { type JSX, useEffect, useMemo, useState } from 'react'
import { addAnimation, duplicateFrame, renameAnimation } from '../../../../animation/frames'
import { useAnimationPlayer } from '../../../../animation/player'
import { activeAnimationOf } from '../../../../core/assetEdit'
import { PINTA_LIMITS, type PixelSpriteAsset, resolveAssetPalette } from '../../../../core/project'
import { flattenCelsOrBlank } from '../../../../pixel/layers'
import { useEditor, useEditorStores, useSession } from '../../editorContext'
import { IconeMais, IconePapelDeSeda, IconeQuadros, IconeTocar } from '../icones'
import { PixelImagem } from './PixelImagem'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

function menosMovimento(apoio: boolean): boolean {
  if (apoio) return true
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** O personagem de pixel aberto e a animação escolhida, ou `null` (cenário). */
function usePersonagem() {
  const asset = useEditor((state) => state.asset)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  if (asset.kind !== 'pixel-sprite') return null
  const animation = activeAnimationOf(asset, { animationId, frameIndex })
  if (!animation) return null
  const atual = Math.min(Math.max(frameIndex, 0), animation.frames.length - 1)
  return { asset: asset as PixelSpriteAsset, animation, atual }
}

export function PixelQuadros({
  max,
  seda,
  tocando,
  onTocando,
  onFala,
}: {
  /** O teto de quadros da faixa. */
  max: number
  /** Mostra o "Papel de seda" (Inventor em diante; nasce ligado). */
  seda: boolean
  tocando: boolean
  onTocando: (tocando: boolean) => void
  onFala: (texto: string) => void
}): JSX.Element | null {
  const { editor, session } = useEditorStores()
  const onion = useSession((state) => state.onion)
  const apoioMenosMovimento = useCreatorPresentation()?.supports.reducedMotion === true
  const dados = usePersonagem()
  const temQuadros = dados !== null
  // A paleta muda com o desenho, não a cada quadro.
  const desenho = dados?.asset ?? null
  const colors = useMemo(() => (desenho ? resolveAssetPalette(desenho) : []), [desenho])

  // O papel de seda nasce ligado onde a faixa o mostra (o canvas do Inventor abre com ele).
  useEffect(() => {
    if (!temQuadros || !seda) return
    const s = session.getState()
    if (!s.onion) s.toggleOnion()
  }, [temQuadros, seda, session])

  if (!dados) return null
  const { asset, animation, atual } = dados
  const total = animation.frames.length

  function escolherQuadro(index: number): void {
    onTocando(false)
    session.getState().selectFrame(index)
    onFala(P.falaQuadro(index + 1))
  }

  function novoQuadro(): void {
    if (total >= max) {
      onFala(P.falaQuadrosCheios)
      return
    }
    const next = duplicateFrame(asset, animation.id, atual)
    if (next === asset) return
    onTocando(false)
    if (!editor.getState().commit(next)) return
    session.getState().selectFrame(atual + 1)
    onFala(P.falaNovoQuadro)
  }

  function verMexer(): void {
    if (tocando) {
      onTocando(false)
      onFala(P.falaParou)
      return
    }
    if (total < 2) {
      onFala(P.falaUmQuadro)
      return
    }
    if (menosMovimento(apoioMenosMovimento)) {
      const seguinte = (atual + 1) % total
      session.getState().selectFrame(seguinte)
      onFala(P.falaQuadro(seguinte + 1))
      return
    }
    onTocando(true)
    onFala(P.falaMexendo)
  }

  return (
    <section className="pin-faisca-quadros pin-pixel-quadros" aria-label={P.quadros}>
      <span className="pin-faisca-quadros__titulo" aria-hidden="true">
        <IconeQuadros />
        {P.quadros}
      </span>
      {animation.frames.map((frame, index) => (
        <button
          // Os quadros não têm id; a posição é a identidade na faixa.
          // biome-ignore lint/suspicious/noArrayIndexKey: o quadro é a posição dele
          key={index}
          type="button"
          className="pin-faisca-quadro"
          aria-label={P.quadro(index + 1)}
          aria-pressed={index === atual}
          onClick={() => escolherQuadro(index)}
        >
          <PixelImagem
            face={asset.carinha}
            bitmap={flattenCelsOrBlank(frame, asset.layers)}
            colors={colors}
            className="pin-faisca-quadro__svg"
          />
          <span className="pin-faisca-quadro__numero" aria-hidden="true">
            {index + 1}
          </span>
        </button>
      ))}
      {total < max ? (
        <button
          type="button"
          className="pin-faisca-quadro pin-faisca-quadro--novo"
          aria-label={P.novoQuadro}
          onClick={novoQuadro}
        >
          <IconeMais size={24} />
        </button>
      ) : null}
      <span className="pin-pixel-contagem">{P.quadrosDe(total, max)}</span>
      <span className="pin-faisca-espaco" />
      {seda ? (
        <button
          type="button"
          className="pin-faisca-seda"
          aria-pressed={onion}
          onClick={() => session.getState().toggleOnion()}
        >
          <IconePapelDeSeda />
          {P.papelDeSeda}
        </button>
      ) : null}
      <button type="button" className="pin-faisca-mexer" onClick={verMexer}>
        <IconeTocar tocando={tocando} />
        {tocando ? P.parar : P.verMexer}
      </button>
    </section>
  )
}

/** A folha tocando os quadros (por cima do palco, enquanto o "Ver mexer" está ligado). */
export function PixelTocador(): JSX.Element | null {
  const dados = usePersonagem()
  const animation = dados?.animation ?? null
  const desenho = dados?.asset ?? null
  const colors = useMemo(() => (desenho ? resolveAssetPalette(desenho) : []), [desenho])
  const indice = useAnimationPlayer({
    playing: animation !== null,
    fps: animation?.fps ?? 8,
    frameCount: animation?.frames.length ?? 0,
    loop: true,
    easing: animation?.easing,
  })
  if (!dados || !animation) return null
  const frame = animation.frames[indice] ?? animation.frames[0]
  return (
    <div
      className="pin-faisca-tocador pin-pixel-tocador"
      data-pin-tocando=""
      data-quadro={indice + 1}
    >
      <PixelImagem
        face={dados.asset.carinha}
        bitmap={frame ? flattenCelsOrBlank(frame, dados.asset.layers) : null}
        colors={colors}
        rotulo={P.tocandoAria}
        className="pin-pixel-tocador__imagem"
      />
    </div>
  )
}

/**
 * Os ESTADOS do Arquiteto: as animações do personagem com nome ("parado", "andar"). Escolher mostra
 * o estado na folha; o nome se escreve no lugar (grava ao sair do campo, um commit); "Novo estado"
 * cria a animação (`addAnimation`). Os nomes são da criança: nunca vão à voz da plataforma.
 */
export function PixelEstados({ onFala }: { onFala: (texto: string) => void }): JSX.Element | null {
  const { editor, session } = useEditorStores()
  const dados = usePersonagem()
  const [rascunho, setRascunho] = useState<Record<string, string>>({})
  if (!dados) return null
  const { asset, animation } = dados

  function gravarNome(id: string): void {
    const texto = rascunho[id]
    if (texto === undefined) return
    setRascunho(({ [id]: _feito, ...resto }) => resto)
    const atual = editor.getState().asset
    if (atual.kind !== 'pixel-sprite') return
    const next = renameAnimation(atual, id, texto)
    if (next !== atual) editor.getState().commit(next)
  }

  function novoEstado(): void {
    const atual = editor.getState().asset
    if (atual.kind !== 'pixel-sprite') return
    const result = addAnimation(atual)
    if (!result.animationId) {
      onFala(P.falaEstadosCheios)
      return
    }
    if (!editor.getState().commit(result.asset)) return
    session.getState().selectAnimation(result.animationId)
    onFala(P.falaNovoEstado)
  }

  return (
    <section className="pin-pixel-secao" aria-label={P.estados}>
      <p className="pin-faisca-rotulo">{P.estados}</p>
      <ul className="pin-pixel-lista">
        {asset.animations.map((item) => (
          <li
            key={item.id}
            className="pin-pixel-item"
            data-ativa={item.id === animation.id || undefined}
          >
            <button
              type="button"
              className="pin-construtor-mini pin-pixel-escolher"
              aria-pressed={item.id === animation.id}
              aria-label={P.escolherEstado}
              onClick={() => {
                session.getState().selectAnimation(item.id)
                onFala(P.falaEstado)
              }}
            >
              <IconeTocar tocando={false} />
            </button>
            <label className="pin-construtor-campo">
              <span className="sr-only">{P.estadoNome}</span>
              <input
                type="text"
                value={rascunho[item.id] ?? item.name}
                maxLength={PINTA_LIMITS.maxAnimationNameChars}
                onChange={(event) =>
                  setRascunho((atual) => ({ ...atual, [item.id]: event.target.value }))
                }
                onBlur={() => gravarNome(item.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') gravarNome(item.id)
                }}
              />
            </label>
          </li>
        ))}
      </ul>
      <button type="button" className="pin-construtor-mini" onClick={novoEstado}>
        <IconeMais />
        {P.novoEstado}
      </button>
    </section>
  )
}
