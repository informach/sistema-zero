/**
 * O Zappy do editor da Faísca: o balão com a frase do instrumento e o "Ouvir", e o menu "Apoios"
 * da barra (só ele: o "Ouvir" mora no balão).
 *
 * O "Ouvir" é do HOST quando ele dá `renderPlatformListen` (a voz do Zappy no ElevenLabs, como no
 * Pensa); sem ele (playground, aula, adulto) a pílula lê com a voz do aparelho.
 */
import type { ApoiosDeUso } from '@sistemazero/core/kids-platform'
import { ApoiosMenu } from '@sistemazero/ui/apoios-menu'
import {
  useCreatorPresentation,
  useCreatorPresentationController,
} from '@sistemazero/ui/creator-presentation'
import { type JSX, useEffect, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { usePintaApp } from '../../appContext'
import { IconeOuvir } from './icones'

/** A imagem do Zappy servida pelo host (a mesma da abertura da galeria). */
export const FAISCA_ZAPPY_SRC = '/zappy/happy.webp'

/**
 * A pílula "Ouvir" com a voz do aparelho. Some onde o aparelho não fala. `compacto` (o balão do
 * Explorador) é o botão redondo de 46 px só com o ícone, com o nome no `aria-label`.
 */
/**
 * O Ouvir com a voz do APARELHO (nunca a da plataforma). O Inventor usa direto quando a frase traz
 * texto da criança (nome de camada, de parte): esse texto nunca vai para o `renderPlatformListen`.
 */
export function OuvirAparelho({
  texto,
  compacto = false,
}: {
  texto: string
  compacto?: boolean
}): JSX.Element | null {
  const [disponivel, setDisponivel] = useState(false)
  const [falando, setFalando] = useState(false)
  const atual = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(() => {
    setDisponivel('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)
    return () => {
      if (atual.current) window.speechSynthesis?.cancel()
    }
  }, [])
  // A frase mudou (outro instrumento): a leitura antiga para.
  useEffect(() => {
    if (!atual.current || atual.current.text === texto) return
    atual.current = null
    window.speechSynthesis?.cancel()
    setFalando(false)
  }, [texto])
  if (!disponivel) return null
  function ouvir(): void {
    if (falando) {
      atual.current = null
      window.speechSynthesis.cancel()
      setFalando(false)
      return
    }
    const voz = new SpeechSynthesisUtterance(texto)
    voz.lang = 'pt-BR'
    const fim = (): void => {
      if (atual.current !== voz) return
      atual.current = null
      setFalando(false)
    }
    voz.onend = fim
    voz.onerror = fim
    atual.current = voz
    setFalando(true)
    window.speechSynthesis.speak(voz)
  }
  const rotulo = falando ? COPY.faisca.stopListen : COPY.faisca.listen
  if (compacto)
    return (
      <button
        type="button"
        className="pin-faisca-ouvir pin-faisca-ouvir--redondo"
        aria-label={rotulo}
        onClick={ouvir}
      >
        <IconeOuvir />
      </button>
    )
  return (
    <button type="button" className="pin-faisca-ouvir" onClick={ouvir}>
      <IconeOuvir />
      {rotulo}
    </button>
  )
}

/** O "Ouvir" de uma frase: o do host (voz do Zappy) ou o do aparelho. */
export function FaiscaOuvir({
  texto,
  compacto = false,
}: {
  texto: string
  compacto?: boolean
}): JSX.Element | null {
  const { adapter } = usePintaApp()
  if (adapter.renderPlatformListen)
    return <>{adapter.renderPlatformListen({ textos: [texto], rotulo: COPY.faisca.listen })}</>
  return <OuvirAparelho texto={texto} compacto={compacto} />
}

/**
 * O Zappy e o balão com a frase. `compacto` é o do Explorador (canvas do Explorador): o Zappy de
 * 54 px ao lado do balão, com o Ouvir redondo dentro dele.
 */
export function FaiscaZappyFala({
  texto,
  compacto = false,
}: {
  texto: string
  compacto?: boolean
}): JSX.Element {
  const lado = compacto ? 54 : 96
  return (
    <div className={`pin-faisca-zappy${compacto ? ' pin-faisca-zappy--compacto' : ''}`}>
      <img src={FAISCA_ZAPPY_SRC} alt={COPY.faisca.zappy} width={lado} height={lado} />
      <div className="pin-faisca-balao">
        <p aria-live="polite">{texto}</p>
        <FaiscaOuvir texto={texto} compacto={compacto} />
      </div>
    </div>
  )
}

/**
 * Só o menu "Apoios" (o mesmo `ApoiosMenu` das páginas, com a régua de gravar do
 * `CreatorPresentationControls`): na Faísca o "Ouvir" mora no balão do Zappy, não na barra.
 */
export function FaiscaApoios(): JSX.Element | null {
  const presentation = useCreatorPresentation()
  const controller = useCreatorPresentationController()
  if (!presentation || !controller) return null
  const { supports } = presentation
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
      aviso={
        controller.status === 'loading' ? COPY.faisca.apoiosLoading : (controller.error ?? null)
      }
      extra={
        controller.error && controller.status === 'error' ? (
          <button type="button" className="sz-tool-pill" onClick={controller.reload}>
            {COPY.faisca.apoiosRetry}
          </button>
        ) : null
      }
      className="pin-faisca-apoios"
    />
  )
}
