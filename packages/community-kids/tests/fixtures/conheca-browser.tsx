import { AgeBandSchema } from '@sistemazero/core/age-bands'
import { type ConhecaTema, isConhecaTema } from '@sistemazero/core/learning'
import { ConhecaBlockView } from '@sistemazero/member-shell/components/conheca/conheca-block'
import {
  type LearningExecutionAdapter,
  LearningExecutionProvider,
} from '@sistemazero/member-shell/components/learning-execution-context'
import {
  type LessonPlayerContextValue,
  LessonPlayerProvider,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { type PointerEvent, type ReactNode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

/**
 * Prova no navegador do Conheça a aula (11/12/2026): o cartão e a experiência REAIS do member-shell
 * sobre uma aula de mentira que repete os NOMES e as CLASSES dos controles do player (os mesmos
 * que `conheca-alvos.ts` procura). Prova a geometria do destaque, o gesto e os três jeitos; não
 * prova o player inteiro (o e2e do Kids cobre o player).
 */
const params = new URLSearchParams(location.search)
const band = AgeBandSchema.parse(params.get('band') ?? 'faisca')
const temaParam = params.get('tema')
const tema: ConhecaTema = isConhecaTema(temaParam) ? temaParam : 'video'
document.documentElement.dataset.band = band
const salvos: unknown[] = []
Object.assign(window, { __salvos: salvos })

const execution: LearningExecutionAdapter = {
  context: 'recorded',
  viewerId: 'v',
  scopeId: 'aula',
  progress: [],
  saveProgress: async (blockId, input) => {
    salvos.push({ blockId, answers: input.answers })
    return {
      blockId,
      revision: input.revision,
      answers: input.answers,
      hintsUsed: 0,
      positionSeconds: null,
      attemptsCount: 0,
      result: null,
      updatedAt: new Date().toISOString(),
    }
  },
  attempt: async () => {
    throw new Error('sem tentativa na prova')
  },
}
const player = {
  lessonId: 'aula',
  courseSlug: 'curso',
  viewerWatermark: null,
  viewerId: 'v',
  initialPositionSeconds: null,
  creatorBand: band,
} as unknown as LessonPlayerContextValue

function Botao(props: {
  children: ReactNode
  onClick?: () => void
  className?: string
  label?: string
  expanded?: boolean
}) {
  return (
    <button
      type="button"
      className={`rounded-xl border-2 border-border bg-white px-4 py-2 font-bold ${props.className ?? ''}`}
      aria-label={props.label}
      aria-expanded={props.expanded}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  )
}

function Video() {
  const caixa = useRef<HTMLDivElement>(null)
  const [cheia, setCheia] = useState(false)
  return (
    <div ref={caixa} className="group/player relative h-56 rounded-2xl bg-slate-800" data-video="">
      <Botao
        className="absolute right-3 bottom-3"
        label={cheia ? 'Sair da tela cheia' : 'Tela cheia'}
        onClick={async () => {
          if (document.fullscreenElement) await document.exitFullscreen()
          else await caixa.current?.requestFullscreen()
          setCheia(Boolean(document.fullscreenElement))
        }}
      >
        {cheia ? '↙' : '⛶'}
      </Botao>
    </div>
  )
}

function Experiencia() {
  const [aberta, setAberta] = useState(false)
  const [achou, setAchou] = useState(0)
  return (
    <div className="rounded-2xl border-2 border-border p-3">
      <Botao expanded={aberta} onClick={() => setAberta(true)}>
        Ampliar experiência
      </Botao>
      {aberta && (
        <section
          role="dialog"
          aria-modal="true"
          className="sz-scene-workspace sz-scene-workspace--expanded sz-activity-workspace--expanded fixed inset-0 z-80 bg-emerald-100 p-6"
        >
          <Botao expanded onClick={() => setAberta(false)}>
            Voltar à aula
          </Botao>
          <span
            role="meter"
            aria-valuemin={0}
            aria-valuemax={1}
            aria-valuenow={achou}
            aria-label={`${achou} de 1 descobertas`}
          >
            {achou}/1
          </span>
          <button
            type="button"
            data-estrela=""
            className="absolute top-1/2 left-1/2 size-24 rounded-full bg-amber-300"
            onClick={() => setAchou(1)}
          >
            ★
          </button>
        </section>
      )}
    </div>
  )
}

function Jogo() {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="rounded-2xl border-2 border-border p-3">
      <Botao expanded={aberto} onClick={() => setAberto(true)}>
        Ampliar jogo
      </Botao>
      {aberto && (
        <section
          role="dialog"
          aria-modal="true"
          aria-label="Jogo ampliado"
          className="sz-project-play-workspace sz-activity-workspace--expanded fixed inset-0 z-80 bg-indigo-100 p-6"
        >
          <Botao expanded onClick={() => setAberto(false)}>
            Voltar à aula
          </Botao>
          <div className="sz-lesson-video-float fixed top-24 right-6 z-85 rounded-xl bg-slate-800 p-2">
            <button
              type="button"
              className="sz-lesson-video-float-size rounded bg-white px-3 py-2"
              aria-label="Aumentar o vídeo"
            >
              +
            </button>
          </div>
        </section>
      )}
    </div>
  )
}

function Editor() {
  const [grande, setGrande] = useState(false)
  const barra = (
    <button
      type="button"
      className="rounded-xl border-2 border-border bg-white px-4 py-2 font-bold"
      {...(grande ? { 'data-sz-expanded-exit': 'editor' } : {})}
      onClick={() => setGrande((g) => !g)}
    >
      {grande ? 'Reduzir' : 'Expandir'}
    </button>
  )
  return grande ? (
    <div className="fixed inset-0 z-50 bg-white p-6">
      {barra}
      <div data-blocos="" className="mt-6 h-64 rounded-2xl bg-sky-100" />
    </div>
  ) : (
    <div className="rounded-2xl border-2 border-border p-3">{barra}</div>
  )
}

function Divisoria() {
  const [valor, setValor] = useState(50)
  const [arrasto, setArrasto] = useState<number | null>(null)
  return (
    <div
      role="separator"
      aria-label="Mudar o tamanho dos dois lados"
      aria-valuenow={valor}
      tabIndex={0}
      className="w-6 cursor-col-resize self-stretch rounded-full bg-slate-300"
      onPointerDown={(e: PointerEvent) => {
        // Como a biblioteca da divisória: o arrasto segue o ponteiro mesmo fora da faixa.
        e.currentTarget.setPointerCapture(e.pointerId)
        setArrasto(e.clientX)
      }}
      onPointerMove={(e: PointerEvent) => {
        if (arrasto !== null) setValor(Math.round(50 + (e.clientX - arrasto) / 10))
      }}
      onPointerUp={() => setArrasto(null)}
    />
  )
}

function Aula() {
  const [ajuda, setAjuda] = useState(false)
  const lado =
    tema === 'experiencia' ? (
      <Experiencia />
    ) : tema === 'jogo' ? (
      <Jogo />
    ) : tema === 'estudio' ? (
      <Editor />
    ) : (
      <Video />
    )
  return (
    <LessonPlayerProvider value={player}>
      <LearningExecutionProvider value={execution}>
        <main data-ready="" className="flex min-h-screen flex-col bg-slate-50">
          <div className="flex flex-1 gap-2 p-6 pb-32">
            <div className="flex w-1/2 flex-col gap-4">
              <div className="sz-lesson-block" id="lesson-block-conheca">
                <ConhecaBlockView
                  block={{
                    id: 'conheca',
                    kind: 'conheca',
                    sortOrder: 0,
                    blockRevision: 'r1',
                    content: { kind: 'conheca', tema },
                  }}
                  content={{ kind: 'conheca', tema }}
                />
              </div>
              {tema === 'jogo' || tema === 'video' ? null : <Video />}
            </div>
            <Divisoria />
            <div className="sz-lesson-block flex-1">{lado}</div>
          </div>
          <nav className="sz-lesson-nav sz-lesson-nav-immersive fixed inset-x-0 bottom-0 z-30 flex gap-3 bg-white p-4">
            <Botao className="sz-lesson-nav-prev">Anterior</Botao>
            <Botao className="sz-lesson-nav-help" expanded={ajuda} onClick={() => setAjuda(true)}>
              Preciso de ajuda
            </Botao>
            <span className="flex-1" />
            <Botao className="sz-lesson-nav-next">Próxima parte</Botao>
          </nav>
        </main>
      </LearningExecutionProvider>
    </LessonPlayerProvider>
  )
}

const host =
  document.getElementById('root') ?? document.body.appendChild(document.createElement('div'))
createRoot(host).render(
  <PecasDoKids>
    <Aula />
  </PecasDoKids>,
)
