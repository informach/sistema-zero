/**
 * O "Pronto!" das telas de faixa e a festa (16/12/2026, a Faísca; desde 17/12/2026 também a aula
 * de toda faixa, `FAIXA_NA_AULA`).
 *
 * - Fora da aula: grava (`flush`) e abre a festa, com "Meus desenhos" (o mesmo caminho do Voltar).
 * - Na aula com o envio do bloco (`useFaixaNaAula().aoTerminar`, o `onFinish` do `<PintaLesson>`):
 *   grava, envia pelo bloco e só com `true` abre a festa, SEM "Meus desenhos" (o bloco mora na
 *   aula). Com `false` não há festa: o bloco já mostrou o porquê.
 * - Na aula sem envio (bloco de experimentar): grava e abre a festa, sem "Meus desenhos".
 */
import { type JSX, type ReactNode, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { Dialog } from '../../ui/Dialog'
import { useToast } from '../../ui/Toast'
import { useEditor, useEditorStores } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { FAISCA_ZAPPY_SRC, FaiscaOuvir } from './FaiscaZappy'
import { useFaixaNaAula } from './faixaNaAula'

/** A festa do "Pronto!": a criação grande, o Zappy com a frase e o Ouvir, Continuar e Meus desenhos. */
export function Festa({
  open,
  onClose,
  onGallery,
  onReturn,
  obra,
  obraClassName,
  fala = COPY.faisca.festaFala,
}: {
  open: boolean
  onClose: () => void
  /** "Meus desenhos". `null` some com o botão (a aula). */
  onGallery: (() => void) | null
  onReturn?: () => void
  /** A criação grande. Sem ela, o quadro de vetor do `VectorEditorScope` (as cascas de vetor). */
  obra?: ReactNode
  /** Classe a mais na moldura da criação (o pixel amplia sem suavizar). */
  obraClassName?: string
  /** A frase do Zappy (fixa da plataforma). */
  fala?: string
}): JSX.Element {
  const name = useEditor((state) => state.asset.name)
  return (
    <Dialog open={open} onClose={onClose} title={COPY.faisca.festaTitulo} wide>
      <div className="pin-faisca-festa">
        <figure
          className={`pin-faisca-festa__obra${obraClassName ? ` ${obraClassName}` : ''}`}
          aria-label={COPY.faisca.drawingAlt(name)}
        >
          {obra ?? <ObraDoVetor />}
        </figure>
        <div className="pin-faisca-zappy pin-faisca-zappy--festa">
          <img src={FAISCA_ZAPPY_SRC} alt={COPY.faisca.zappy} width={96} height={96} />
          <div className="pin-faisca-balao">
            <p>{fala}</p>
            <FaiscaOuvir texto={fala} />
          </div>
        </div>
        <div className="pin-faisca-festa__acoes">
          <button type="button" className="pin-faisca-botao" onClick={onClose}>
            {COPY.faisca.continuar}
          </button>
          {onReturn ? (
            <button
              type="button"
              className="pin-faisca-botao pin-faisca-botao--verde"
              onClick={onReturn}
            >
              Voltar à Cena Viva
            </button>
          ) : null}
          {onGallery ? (
            <button
              type="button"
              className="pin-faisca-botao pin-faisca-botao--verde"
              onClick={onGallery}
            >
              {COPY.faisca.meusDesenhos}
            </button>
          ) : null}
        </div>
      </div>
    </Dialog>
  )
}

/** O quadro de vetor de agora (só dentro do `VectorEditorScope`). */
function ObraDoVetor(): JSX.Element {
  const { doc } = useVectorEditor()
  return (
    <VectorFrameSvg
      width={doc.width}
      height={doc.height}
      shapes={doc.shapes}
      className="block h-auto w-full"
    />
  )
}

export interface ProntoDaFaixa {
  /** O toque no "Pronto!". */
  pronto: () => void
  /** Gravando ou enviando: o botão fica ocupado. */
  finishing: boolean
  festa: boolean
  fecharFesta: () => void
}

/** O caminho do "Pronto!" de toda casca de vetor (ver o topo do arquivo). */
export function useProntoDaFaixa(): ProntoDaFaixa {
  const { editor } = useEditorStores()
  const { showToast } = useToast()
  const { aoTerminar } = useFaixaNaAula()
  const [festa, setFesta] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const ocupado = useRef(false)

  function pronto(): void {
    if (ocupado.current) return
    ocupado.current = true
    setFinishing(true)
    void (async () => {
      try {
        const result = await editor.getState().flush()
        if (!result.ok) {
          showToast(result.error)
          return
        }
        // Na aula, o envio é o do bloco (impressão do conteúdo e "envio em dia" inclusos).
        const enviado = aoTerminar ? await aoTerminar().catch(() => false) : true
        if (enviado) setFesta(true)
      } finally {
        ocupado.current = false
        setFinishing(false)
      }
    })()
  }

  return { pronto, finishing, festa, fecharFesta: () => setFesta(false) }
}
