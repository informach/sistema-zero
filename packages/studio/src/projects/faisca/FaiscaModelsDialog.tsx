import { isStudioCreationRefusal } from '@sistemazero/core/studio/creation-refusal'
import type { CSSProperties, JSX } from 'react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { speak } from '../../core/deviceSpeech'
import { cenaReadyArtById, svgDataUrl } from '../../official-extensions/cena-viva/art'
import { FaiscaListen } from './FaiscaListen'
import {
  FAISCA_MODELS_SPEECH,
  FAISCA_MODELS_TITLE,
  type FaiscaModel,
  type FaiscaModelArt,
  faiscaModelsAvailable,
} from './faiscaModels'

/** Os recados da janela (frases fixas: vão à voz do Zappy). */
export const FAISCA_MODELS_TEXT = {
  comecar: 'Começar',
  escolha: 'Escolha um jogo',
  abrindo: 'Abrindo…',
  voltar: 'Voltar para Meus jogos',
  recusado: 'Este jogo ainda não está liberado para você. Chame um adulto para ajudar.',
  falhou: 'Não deu para abrir o jogo agora. Tente de novo.',
  nenhum: 'Os modelos chegam quando você ganhar novos blocos nos cursos.',
} as const

/** Uma figura pronta da Cena Viva na cena do cartão (a arte de verdade dos jogos). */
interface Figura {
  id: string
  /** O desenho 2 (a lâmpada acesa, o gato de olhos fechados). */
  dois?: boolean
  style: CSSProperties
}

const CENA_DO_MODELO: Readonly<Record<FaiscaModelArt, { cenario: string; figuras: Figura[] }>> = {
  pula: {
    cenario: 'noite',
    figuras: [
      { id: 'lampada', style: { right: '16%', top: '6%', width: '22%' } },
      { id: 'gato', style: { left: '18%', bottom: '22%', width: '28%' } },
    ],
  },
  sinos: {
    cenario: 'praia',
    figuras: [
      { id: 'peixe', style: { left: '14%', bottom: '14%', width: '30%' } },
      { id: 'estrela', style: { right: '16%', top: '8%', width: '24%' } },
    ],
  },
  luz: {
    cenario: 'noite',
    figuras: [
      { id: 'lampada', dois: true, style: { right: '18%', top: '4%', width: '28%' } },
      { id: 'gato', style: { left: '16%', bottom: '10%', width: '28%' } },
    ],
  },
  ceu: {
    cenario: 'noite',
    figuras: [
      { id: 'estrela', style: { left: '36%', top: '6%', width: '15%' } },
      { id: 'estrela', style: { left: '54%', top: '2%', width: '15%' } },
      { id: 'gato', style: { left: '10%', bottom: '8%', width: '24%' } },
      { id: 'peixe', style: { right: '10%', bottom: '10%', width: '24%' } },
    ],
  },
}

function CenaDoModelo({ arte }: { arte: FaiscaModelArt }): JSX.Element {
  const { cenario, figuras } = CENA_DO_MODELO[arte]
  const fundo = cenaReadyArtById(cenario)
  return (
    <span className="sz-fx-modelo__cena" aria-hidden="true">
      {fundo ? (
        <img
          src={svgDataUrl(fundo.svg)}
          alt=""
          style={{ inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : null}
      {figuras.map((figura, index) => {
        const art = cenaReadyArtById(figura.id)
        const svg = figura.dois ? (art?.svg2 ?? art?.svg) : art?.svg
        return svg ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa da figura na cena
          <img key={index} src={svgDataUrl(svg)} alt="" style={figura.style} />
        ) : null
      })}
    </span>
  )
}

export function FaiscaModelsDialog({
  grantedBlockIds,
  onClose,
  onPick,
}: {
  grantedBlockIds: readonly string[] | undefined
  onClose: () => void
  onPick: (model: FaiscaModel) => Promise<void>
}): JSX.Element {
  const titleId = useId()
  const models = useMemo(() => faiscaModelsAvailable(grantedBlockIds), [grantedBlockIds])
  const [chosen, setChosen] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const boxRef = useRef<HTMLDivElement | null>(null)
  const busyRef = useRef(false)

  useEffect(() => {
    boxRef.current?.querySelector<HTMLButtonElement>('.sz-fx-modelo__escolher')?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || busyRef.current) return
      event.preventDefault()
      onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const start = async () => {
    const model = models.find((candidate) => candidate.name === chosen)
    if (!model || busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setFailure(null)
    try {
      await onPick(model)
    } catch (error) {
      const text = isStudioCreationRefusal(error)
        ? FAISCA_MODELS_TEXT.recusado
        : FAISCA_MODELS_TEXT.falhou
      setFailure(text)
      speak(text, { fixa: true })
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <div className="sz-fx-janela" data-sz-faisca-models="">
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="sz-fx-janela__caixa"
      >
        <header className="sz-fx-cabecalho">
          <h2 id={titleId} className="sz-fx-janela__titulo sz-fx-display">
            {FAISCA_MODELS_TITLE}
          </h2>
          <FaiscaListen
            textos={[
              FAISCA_MODELS_TITLE,
              FAISCA_MODELS_SPEECH,
              ...models.map((model) => model.name),
            ]}
          />
          <div className="sz-fx-cabecalho__fim">
            <button
              type="button"
              className="sz-fx-voltar"
              aria-label={FAISCA_MODELS_TEXT.voltar}
              disabled={busy}
              onClick={onClose}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        </header>
        <div className="sz-fx-zappy">
          <img src="/zappy/happy.webp" alt="" width={84} height={84} className="!size-20" />
          <div className="fx-balao">
            <p>{models.length > 0 ? FAISCA_MODELS_SPEECH : FAISCA_MODELS_TEXT.nenhum}</p>
          </div>
        </div>
        {failure ? (
          <p className="sz-fx-recado" role="alert">
            {failure}
          </p>
        ) : null}
        {models.length > 0 ? (
          <ul className="sz-fx-modelos">
            {models.map((model) => (
              <li key={model.name} className="sz-fx-modelo" data-escolhido={chosen === model.name}>
                <button
                  type="button"
                  className="sz-fx-modelo__escolher"
                  aria-pressed={chosen === model.name}
                  disabled={busy}
                  onClick={() => setChosen(model.name)}
                >
                  <CenaDoModelo arte={model.arte} />
                  <span className="sz-fx-modelo__linha">
                    <span className="min-w-0 flex-1">
                      <span className="sz-fx-modelo__nome sz-fx-display">{model.name}</span>
                      <span className="sz-fx-modelo__frase">{model.frase}</span>
                    </span>
                  </span>
                </button>
                <div className="flex justify-end px-[1.125rem] pb-[1.125rem]">
                  <FaiscaListen textos={[model.fala]} rotulo={`Ouvir ${model.name}`} compacto />
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex justify-end">
          <button
            type="button"
            className="fx-botao fx-botao--g"
            disabled={!chosen || busy}
            style={
              chosen
                ? undefined
                : ({ '--fx-cor': '#5b6785', '--fx-degrau': '#434d66' } as CSSProperties)
            }
            onClick={() => void start()}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
            </svg>
            {busy
              ? FAISCA_MODELS_TEXT.abrindo
              : chosen
                ? FAISCA_MODELS_TEXT.comecar
                : FAISCA_MODELS_TEXT.escolha}
          </button>
        </div>
      </div>
    </div>
  )
}
