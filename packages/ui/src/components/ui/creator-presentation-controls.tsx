'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CreatorPresentationSupports } from '@sistemazero/core/creator-tools'
import type { ApoiosDeUso } from '@sistemazero/core/kids-platform'
import { Square, Volume2 } from 'lucide-react'
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { Apoios, falaDosApoios, Interruptor, Lista, Ouvir, usePecasDoKids } from '../../kids'
import { ApoiosMenu } from './apoios-menu'
import {
  type CreatorPresentationController,
  useCreatorPresentation,
  useCreatorPresentationController,
} from './creator-presentation'

/**
 * O host oferece a leitura da orientação editorial, sem acesso a dados do projeto. `cheio` pede o
 * botão com a palavra; sem ele, vem só o desenho.
 */
export type NarracaoDoHost = (help: string | readonly string[], cheio?: boolean) => ReactNode
const Narration = createContext<NarracaoDoHost | null>(null)
export const CreatorNarrationProvider = Narration.Provider

/**
 * O menu "Apoios" dentro das ferramentas (12/12/2026): o mesmo `ApoiosMenu` das páginas, com o
 * desenho da faixa e valendo na hora. Com os apoios do perfil (`controller.apoios`), lê e grava o
 * perfil, e a plataforma e as quatro ferramentas mudam juntas; sem eles (um host que ainda não os
 * dá), grava na preferência da própria ferramenta. Ao lado, o "Ouvir orientação" quando o apoio de
 * ouvir está ligado. Só apoios de acesso: nunca idade, motor, nível ou direito.
 *
 * No Kids (`PecasDoKids`) os dois são as peças do design system, soltas na barra da ferramenta.
 */
export function CreatorPresentationControls({
  lado = 'inicio',
  so,
}: {
  /** Só um dos dois, quando a barra põe cada um no seu lugar. */
  so?: 'apoios' | 'ouvir'
  /**
   * Onde os controles moram no cabeçalho. `inicio` (o de sempre): ao lado do voltar, com o
   * "Apoios" primeiro e a janela abrindo para a direita. `fim` (as galerias da Faísca, 14/12/2026):
   * no canto direito, com o "Ouvir" primeiro e a janela abrindo para a esquerda.
   */
  lado?: 'inicio' | 'fim'
} = {}) {
  const presentation = useCreatorPresentation(),
    controller = useCreatorPresentationController()
  if (!presentation || !controller) return null
  return (
    <Controls
      lado={lado}
      so={so}
      key={controller.scopeKey}
      controller={controller}
      supports={presentation.supports}
      help={presentation.help}
      band={presentation.band}
    />
  )
}

export interface ApoioDaFerramenta {
  id: string
  nome: string
  frase?: string
  ligado: boolean
  trocar: () => void
}

/** O painel "Apoios": o que vale na plataforma inteira e, embaixo, o que é só desta ferramenta. */
export function ApoiosDaFerramenta({ apoios }: { apoios: readonly ApoioDaFerramenta[] }) {
  return (
    <>
      <CreatorPresentationControls so="apoios" />
      <Lista>
        {apoios.map(({ id, nome, frase, ligado, trocar }) => (
          <Interruptor key={id} nome={nome} frase={frase} ligado={ligado} onMudar={trocar} />
        ))}
      </Lista>
    </>
  )
}

function Controls({
  lado,
  so,
  controller,
  supports,
  help,
  band,
}: {
  lado: 'inicio' | 'fim'
  so?: 'apoios' | 'ouvir'
  controller: CreatorPresentationController
  supports: Required<CreatorPresentationSupports>
  help: string
  band: AgeBand | null
}) {
  const narrate = useContext(Narration)
  const pecasDoKids = usePecasDoKids()
  const [audioAvailable, setAudioAvailable] = useState(false),
    [speaking, setSpeaking] = useState(false),
    [audioError, setAudioError] = useState('')
  const alive = useRef(true),
    utterance = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(() => {
    alive.current = true
    setAudioAvailable('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)
    return () => {
      alive.current = false
      if (utterance.current) window.speechSynthesis?.cancel()
    }
  }, [])
  useEffect(() => {
    if (utterance.current && (!supports.narration || utterance.current.text !== help)) {
      utterance.current = null
      window.speechSynthesis?.cancel()
      setSpeaking(false)
    }
  }, [help, supports.narration])
  const apoios: ApoiosDeUso = controller.apoios ?? {
    largeControls: supports.largeControls,
    reducedMotion: supports.reducedMotion,
    words: supports.words,
    listen: supports.narration,
  }
  async function mudar(patch: Partial<ApoiosDeUso>): Promise<boolean> {
    if (controller.mudarApoios) return controller.mudarApoios(patch)
    const next = { ...apoios, ...patch }
    return controller.save({
      words: next.words,
      largeControls: next.largeControls,
      reducedMotion: next.reducedMotion,
      narration: next.listen,
    })
  }
  function listen() {
    if (!audioAvailable) return
    setAudioError('')
    if (speaking) {
      utterance.current = null
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const voice = new SpeechSynthesisUtterance(help)
    voice.lang = 'pt-BR'
    voice.onend = () => {
      if (utterance.current !== voice) return
      utterance.current = null
      if (alive.current) setSpeaking(false)
    }
    voice.onerror = () => {
      if (utterance.current !== voice) return
      utterance.current = null
      if (alive.current) {
        setSpeaking(false)
        setAudioError(
          'O áudio não abriu neste aparelho. A orientação continua disponível em texto.',
        )
      }
    }
    utterance.current = voice
    setSpeaking(true)
    window.speechSynthesis.speak(voice)
  }
  if (pecasDoKids && band) {
    const cheio = so === 'ouvir'
    return (
      <>
        {so === 'ouvir' ? null : (
          <Apoios
            apoios={apoios}
            faixa={band}
            somenteLeitura={controller.readOnly}
            ouvir={narrate?.(falaDosApoios(band))}
            onMudar={async (mudanca) => {
              if (!(await mudar(mudanca))) throw new Error('A escolha não foi guardada.')
            }}
          />
        )}
        {so === 'apoios' || !supports.narration ? null : narrate ? (
          narrate(help, cheio)
        ) : audioAvailable ? (
          <Ouvir
            estado={speaking ? 'falando' : audioError ? 'indisponivel' : 'parado'}
            rotulo="Ouvir orientação"
            redondo={!cheio}
            onClick={listen}
          />
        ) : null}
      </>
    )
  }
  const apoiosMenu = (
    <ApoiosMenu
      apoios={apoios}
      onMudar={mudar}
      faixa={band}
      variante="ferramenta"
      lado={lado}
      somenteLeitura={controller.readOnly}
      ocupado={!controller.canSave}
      aviso={controller.status === 'loading' ? 'Lendo seus apoios…' : (controller.error ?? null)}
      extra={
        controller.error && controller.status === 'error' ? (
          <button type="button" className="sz-tool-pill" onClick={controller.reload}>
            Tentar de novo
          </button>
        ) : null
      }
    />
  )
  const ouvir =
    supports.narration && narrate ? (
      narrate(help)
    ) : supports.narration && audioAvailable ? (
      <button
        type="button"
        className="sz-tool-btn-menu"
        aria-label={speaking ? 'Parar orientação' : 'Ouvir orientação'}
        onClick={listen}
      >
        {speaking ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
      </button>
    ) : null
  return (
    <div className="sz-tool-supports" data-lado={lado}>
      {lado === 'fim' ? ouvir : apoiosMenu}
      {lado === 'fim' ? apoiosMenu : ouvir}
      {audioError ? (
        <span role="status" className="sz-tool-supports__audio-error">
          {audioError}
        </span>
      ) : null}
    </div>
  )
}
