import {
  Botao,
  corDoExplorador,
  Ouvir,
  Recado,
} from '@sistemazero/ui/creator-gallery-band-explorador'
import {
  ArrowRight,
  Blocks,
  Maximize,
  Pencil,
  Play,
  Pointer,
  RotateCcw,
  Square,
  X,
} from '@sistemazero/ui/creator-gallery-band-icones'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { type JSX, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { EditableStudioProject } from '../../core/editableProject'
import { buildProjectFromIR } from '../projectFromIR'
import type { ExploradorModel } from './exploradorModels'

const LazyPlayer = lazy(async () => {
  const module = await import('../../components/preview/StudioProjectPlayer')
  return { default: module.StudioProjectPlayer }
})
const LazyPad = lazy(async () => {
  const module = await import('./ExploradorPad')
  return { default: module.ExploradorPad }
})

/** "Ver um pronto": o modelo rodando de verdade, com Rodar e Parar, antes de escolher. */
export function VerPronto({
  model,
  onUse,
  onNext,
  onClose,
}: {
  model: ExploradorModel
  onUse: () => void
  onNext: (() => void) | null
  onClose: () => void
}): JSX.Element | null {
  const box = useModalA11y<HTMLDivElement>({ open: true, onClose })
  const [running, setRunning] = useState(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: outro modelo recomeça rodando.
  useEffect(() => setRunning(true), [model.name])
  const project = useMemo(() => buildProjectFromIR(model.name, model.ir), [model])
  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="xg-janela">
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="xg-ver-pronto"
        tabIndex={-1}
        className="xg-janela__caixa"
        data-largura="g"
      >
        <header className="xg-janela__topo">
          <div className="xg-janela__titulo">
            <h2 id="xg-ver-pronto" className="sz-display">
              {model.name}
            </h2>
          </div>
          <Ouvir textos={[model.name, model.frase, model.mudanca]} rotulo="Ouvir o jogo" redondo />
          <button type="button" className="xg-fechar" aria-label="Fechar" onClick={onClose}>
            <X className="size-7" strokeWidth={3} aria-hidden />
          </button>
        </header>
        <div className="xg-palco">
          {running ? (
            <Suspense fallback={<img src={model.figura} alt="" />}>
              <LazyPlayer project={project} title={model.name} className="xg-palco__jogo" />
            </Suspense>
          ) : (
            <img src={model.figura} alt="" />
          )}
        </div>
        <div className="xg-linha">
          <Botao cor="verde" icone={Play} disabled={running} onClick={() => setRunning(true)}>
            Rodar
          </Botao>
          <Botao cor="branco" icone={Square} disabled={!running} onClick={() => setRunning(false)}>
            Parar
          </Botao>
          <p className="xg-dica xg-dica--larga">
            <Pencil className="size-6" strokeWidth={2.8} aria-hidden />
            <span>
              {model.frase} {model.mudanca}
            </span>
          </p>
        </div>
        <div className="xg-linha xg-janela__acoes">
          <Botao cor="azul" icone={Pointer} onClick={onUse}>
            Usar este
          </Botao>
          {onNext ? (
            <Botao cor="branco" icone={ArrowRight} onClick={onNext}>
              Ver outro
            </Botao>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** "Só jogar": o jogo da criança na tela inteira, sem os blocos. */
export function SoJogar({
  id,
  name,
  onEdit,
  onClose,
}: {
  id: string
  name: string
  onEdit: () => void
  onClose: () => void
}): JSX.Element | null {
  const box = useModalA11y<HTMLDivElement>({ open: true, onClose })
  const frame = useRef<HTMLIFrameElement>(null)
  const [project, setProject] = useState<EditableStudioProject | null>(null)
  const [failed, setFailed] = useState(false)
  const [round, setRound] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `round` tenta de novo a leitura.
  useEffect(() => {
    let alive = true
    setFailed(false)
    void (async () => {
      const { loadSanitizedProjectById } = await import('../../state/projectStore')
      return loadSanitizedProjectById(id)
    })()
      .then((found) => {
        if (!alive) return
        if (found) setProject(found)
        else setFailed(true)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [id, round])
  if (typeof document === 'undefined') return null
  return createPortal(
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label={`Jogar ${name}`}
      tabIndex={-1}
      className="xg-jogar"
      style={corDoExplorador('azul')}
    >
      <header className="xg-jogar__topo">
        <button
          type="button"
          className="xg-fechar"
          aria-label="Voltar para Meus jogos"
          onClick={onClose}
        >
          <X className="size-7" strokeWidth={3} aria-hidden />
        </button>
        <h2 className="sz-display">{name}</h2>
        <Botao
          cor="amarelo"
          icone={RotateCcw}
          disabled={!project || failed}
          onClick={() => setRound((value) => value + 1)}
        >
          Jogar de novo
        </Botao>
        <Botao
          cor="branco"
          icone={Maximize}
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen?.()
            else void box.current?.requestFullscreen?.().catch(() => {})
          }}
        >
          Tela cheia
        </Botao>
        <Botao cor="azul" icone={Blocks} onClick={onEdit}>
          Mudar os blocos
        </Botao>
      </header>
      <div className="xg-jogar__palco">
        {failed ? (
          <Recado
            titulo="O jogo não abriu agora."
            frase="Ele continua guardado. Tente de novo."
            pose="thinking"
            alerta
          >
            <Botao cor="azul" icone={RotateCcw} onClick={() => setRound((value) => value + 1)}>
              Tentar de novo
            </Botao>
          </Recado>
        ) : project ? (
          <Suspense fallback={null}>
            <LazyPlayer
              key={round}
              ref={frame}
              project={project}
              title={name}
              className="xg-palco__jogo"
              onError={() => setFailed(true)}
              onReady={() => frame.current?.focus()}
            />
            <LazyPad project={project} frame={frame} />
          </Suspense>
        ) : (
          <p role="status" className="sr-only">
            Abrindo o jogo
          </p>
        )}
      </div>
    </div>,
    document.body,
  )
}
