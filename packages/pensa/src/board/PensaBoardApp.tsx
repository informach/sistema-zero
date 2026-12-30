import {
  type CreatorPedagogicalPresentation,
  creatorBandVisual,
} from '@sistemazero/core/creator-tools'
import { type PensaBoardDocument, readPensaFaiscaStory } from '@sistemazero/core/pensa'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { Botao, EsperaCurta, Recado, ZappyDaCasa } from '@sistemazero/ui/kids'
import { type AvisoDaGaleria, JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import {
  lazy,
  type Ref,
  Suspense,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { type PensaHostAdapter, PensaStudioOpenError } from '../core/types'
import type { PensaLessonHandle } from '../lesson/types'
import { AvisosDoQuadro } from './AvisosDoQuadro'
import { faiscaCapa } from './faisca/capa'
import { FaiscaBoard } from './faisca/FaiscaBoard'
import { comNomeDaHistoria } from './faisca/historiasProntas'
import { usePensaIdeaMarks } from './faisca/ideaMarks'
import { faiscaPolishOrigin, faiscaSlots, setFaiscaItem, upgradeFaiscaBoard } from './faisca/model'
import { faiscaStarterBoard } from './faiscaStarterBoard'
import { useIdeiasNoEstudio } from './galeria/ideias-no-estudio'
import { QuadroLivre } from './QuadroLivre'
import { QuadroMudou } from './QuadroMudou'
import { useSairDoQuadro } from './sair-do-quadro'
import { usePensaBoard } from './usePensaBoard'

// A aula não tem galeria: ela só baixa fora de lá.
const GaleriaDeIdeias = lazy(async () => ({
  default: (await import('./galeria/galeria-de-ideias')).GaleriaDeIdeias,
}))

export function PensaBoardApp(props: {
  adapter: PensaHostAdapter
  presentation: CreatorPedagogicalPresentation
  aiAllowed: boolean
  lesson?: boolean
  lessonHandle?: Ref<PensaLessonHandle>
  onDirtyChange?(dirty: boolean): void
  initialBoardId?: string | null
  onOpenPlanner?(): void
  onWorkspaceChange?(open: boolean): void
}) {
  return <BoardWorkspace key={props.adapter.viewerId ?? 'session'} {...props} />
}
function BoardWorkspace({
  adapter,
  presentation,
  aiAllowed,
  initialBoardId,
  lesson = false,
  lessonHandle,
  onDirtyChange,
  onOpenPlanner,
  onWorkspaceChange,
}: {
  adapter: PensaHostAdapter
  presentation: CreatorPedagogicalPresentation
  aiAllowed: boolean
  lesson?: boolean
  lessonHandle?: Ref<PensaLessonHandle>
  onDirtyChange?(dirty: boolean): void
  initialBoardId?: string | null
  onOpenPlanner?(): void
  onWorkspaceChange?(open: boolean): void
}) {
  // A capa feita no aparelho (decisão 4, 19/12/2026): só na Faísca, fora da aula.
  const capaDaFaisca = creatorBandVisual(presentation.band) === 'faisca' && !lesson
  const state = usePensaBoard(
    adapter.transport,
    adapter.readOnly === true,
    initialBoardId,
    lesson,
    capaDaFaisca ? faiscaCapa : undefined,
    adapter.mode === 'kids' && !lesson && adapter.boardStorage !== 'temporary',
    adapter.viewerId,
  )
  const { saindo, sair } = useSairDoQuadro(state)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(false)
  /** A ideia que acabou de ser tirada, contada na galeria. */
  const [tirada, setTirada] = useState<AvisoDaGaleria | null>(null)
  const [pintaApplied, setPintaApplied] = useState(false)
  const checkedPintaReturn = useRef<string | null>(null)
  const bandVisual = creatorBandVisual(presentation.band)
  const faixa = presentation.band ?? 'realizador'
  // Até o Explorador a galeria e o quadro dizem quais ideias já viraram jogo.
  const viraramJogo = useIdeiasNoEstudio(
    lesson || (bandVisual !== 'faisca' && bandVisual !== 'explorador')
      ? undefined
      : adapter.ideasInStudio,
    state.items,
  )
  // As marcas das ideias (galeria "Minhas ideias" da Faísca, 19/12/2026): as tiradas somem em
  // toda faixa (por 30 dias; depois o servidor as apaga) e o nome novo do responsável é aplicado.
  // Sem o adaptador, nada muda.
  const ideaMarks = usePensaIdeaMarks(adapter.ideaMarks, !state.loading && !state.error, {
    ideas: () => state.items,
    refresh: state.refresh,
    rename: (id, title) => state.writeById(id, (document) => ({ ...document, title })),
  })
  useEffect(() => {
    if (!editing) return
    const guard = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [editing])
  useImperativeHandle(
    lessonHandle,
    () => ({ flush: () => (editing ? Promise.resolve(null) : state.flush()) }),
    [editing, state.flush],
  )
  useEffect(() => {
    onDirtyChange?.(editing || state.dirty)
  }, [editing, state.dirty, onDirtyChange])
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const workspaceOpen = state.board !== null
  useEffect(() => {
    onWorkspaceChange?.(workspaceOpen)
    return () => onWorkspaceChange?.(false)
  }, [workspaceOpen, onWorkspaceChange])
  const doc = state.board?.document
  const blocked = state.blocked || saindo
  // O quadro da Faísca (15/12/2026): os cinco lugares, inclusive na atividade compatível. O quadro inicial antigo vira
  // os lugares só em memória (grava na primeira mudança); o que não cabe abre no quadro livre.
  // "Mais coisas, para um adulto" abre o quadro livre daquele quadro, até voltar.
  const [freeBoard, setFreeBoard] = useState<string | null>(null)
  const faiscaDoc = useMemo(
    () => (doc && bandVisual === 'faisca' ? upgradeFaiscaBoard(doc) : null),
    [doc, bandVisual],
  )
  const faiscaView = useMemo(() => (faiscaDoc ? faiscaSlots(faiscaDoc) : null), [faiscaDoc])
  const boardId = state.board?.id
  const faiscaOn = faiscaView !== null && freeBoard !== (boardId ?? null)
  const polishOrigin = useMemo(
    () =>
      faiscaDoc && faiscaView && boardId
        ? faiscaPolishOrigin(faiscaDoc, faiscaView, boardId)
        : null,
    [faiscaDoc, faiscaView, boardId],
  )
  useEffect(() => {
    if (
      lesson ||
      adapter.readOnly ||
      blocked ||
      editing ||
      !boardId ||
      !faiscaOn ||
      !faiscaDoc ||
      !faiscaView
    )
      return
    if (checkedPintaReturn.current === boardId) return
    checkedPintaReturn.current = boardId
    const returned = adapter.takePintaSketchReturn?.(boardId)
    if (!returned) return
    if (polishOrigin?.nodeId !== returned.nodeId || polishOrigin.art !== returned.art) {
      setNotice('Quem? mudou enquanto você desenhava. Seu desenho está guardado no Pinta.')
      return
    }
    if (faiscaView.items.quem?.image === returned.image) {
      setNotice('Seu desenho já está em Quem?')
      return
    }
    const { doc: next } = setFaiscaItem(faiscaDoc, faiscaView, 'quem', {
      image: returned.image,
      source: returned.source,
    })
    if (state.change(comNomeDaHistoria(faiscaDoc, next))) setPintaApplied(true)
  }, [
    adapter,
    blocked,
    boardId,
    editing,
    faiscaDoc,
    faiscaOn,
    faiscaView,
    lesson,
    polishOrigin,
    state.change,
  ])
  // "Fazer no Estúdio": grava o quadro ANTES de sair (o Estúdio relê a ideia do servidor) e só
  // leva a história lida do que foi gravado. Quadro com algo nos lugares já foi gravado no
  // formato dos cinco lugares (a conversão em memória grava na primeira mudança).
  async function openInStudio(
    open: PensaHostAdapter['onOpenStudio'],
    boardId: string | undefined,
  ): Promise<void> {
    if (!open || !boardId) throw new Error('Sem quadro')
    const saved = await state.flush().catch((cause: unknown) => {
      throw new PensaStudioOpenError('board-save', { cause })
    })
    const story = saved ? readPensaFaiscaStory(saved) : null
    if (!story) throw new PensaStudioOpenError('board-save')
    await open({ story, boardId })
  }
  const listenBoard =
    !lesson && adapter.renderBoardListen && boardId && !adapter.readOnly
      ? (nodeIds: string[], textos: string[], rotulo: string) =>
          adapter.renderBoardListen?.({
            key: JSON.stringify([boardId, nodeIds, textos]),
            textos,
            rotulo,
            async prepare() {
              const saved = await state.flushBoard()
              if (
                saved?.id !== boardId ||
                nodeIds.some(
                  (id, index) =>
                    saved.document.nodes.find((node) => node.id === id)?.text.trim() !==
                    textos[index]?.trim(),
                )
              )
                return null
              return nodeIds.map((nodeId) => ({
                origin: 'pensa_board' as const,
                boardId,
                revision: saved.revision,
                nodeId,
              }))
            },
          })
      : undefined
  // Com as marcas do host, tirar guarda por 30 dias e volta para a galeria; sem elas, apaga de vez, e
  // por isso pergunta antes.
  const tirar = async () => {
    const { remove, restore } = ideaMarks
    if (!state.board || !remove || !restore) {
      setDeleting(true)
      return
    }
    if (state.dirty || state.busy) {
      setNotice('Espere o quadro ser guardado e toque de novo.')
      return
    }
    const { id, document, revision } = state.board
    // A ideia que ainda não ganhou nada nunca foi à conta.
    if (revision > 0) {
      try {
        await remove(id, document.title)
      } catch {
        if (alive.current) setNotice('Não deu para tirar agora. A ideia continua aqui.')
        return
      }
      if (!alive.current) return
      setTirada({
        texto: `Tirei “${document.title}” daqui.`,
        fala: 'Tirei esta ideia daqui.',
        acao: {
          nome: 'Trazer de volta',
          aoTocar: () =>
            void restore(id)
              .then(() => 'A ideia voltou.')
              .catch(() => 'Não deu para trazer de volta agora. Ela está na caixa “Tirei daqui”.')
              .then((texto) => {
                if (alive.current) setTirada({ texto, fala: texto })
              }),
        },
      })
    }
    state.back()
  }
  const tirarDaqui = lesson
    ? undefined
    : { guarda: ideaMarks.remove !== null, onClick: () => void tirar() }
  const theme = `pensa-planner pensa-theme-${adapter.theme ?? 'light'}`
  // Sem quadro aberto, a galeria comum das quatro ferramentas. A aula só tem o quadro dela.
  if (!doc && !lesson)
    return (
      <div className={theme}>
        <Suspense fallback={null}>
          <GaleriaDeIdeias
            faixa={faixa}
            adapter={adapter}
            quadros={state}
            marcas={ideaMarks}
            viraramJogo={viraramJogo}
            aviso={tirada}
            apoios={<CreatorPresentationControls so="apoios" />}
            aoAbrirPlanos={onOpenPlanner}
          />
        </Suspense>
      </div>
    )
  const recomecar = () => {
    if (lesson && initialBoardId) void state.open(initialBoardId)
  }
  if (!doc)
    return (
      <div className={theme}>
        {state.loading ? (
          <EsperaCurta zappy={<ZappyDaCasa jeito="thinking" />} className="pz-abrindo">
            Abrindo seu quadro
          </EsperaCurta>
        ) : (
          <Recado
            falha
            daPagina
            figura={<ZappyDaCasa jeito="thinking" />}
            titulo="Não foi possível abrir o quadro desta aula."
            acoes={
              <Botao papel="denovo" onClick={recomecar}>
                Tentar de novo
              </Botao>
            }
          >
            O que você já fez continua guardado.
          </Recado>
        )}
      </div>
    )
  const baixar = () => download(doc)
  const avisos = (
    <AvisosDoQuadro
      estado={state}
      soVer={adapter.readOnly === true}
      aula={lesson}
      temporario={adapter.boardStorage === 'temporary'}
      aviso={notice}
      aoBaixar={baixar}
    />
  )
  // Na aula o quadro da Faísca pode começar vazio: a história entra no mesmo quadro.
  const montarUmaHistoria =
    lesson &&
    bandVisual === 'faisca' &&
    !doc.nodes.length &&
    !doc.links.length &&
    !doc.plan &&
    !adapter.readOnly
      ? () => {
          setFreeBoard(null)
          state.change({ ...faiscaStarterBoard(), title: doc.title })
        }
      : undefined
  return (
    <div className={theme} data-reduced-motion={presentation.supports.reducedMotion}>
      {faiscaOn && faiscaDoc && faiscaView ? (
        <FaiscaBoard
          key={boardId}
          estado={state}
          doc={faiscaDoc}
          view={faiscaView}
          avisos={avisos}
          parada={blocked}
          saindo={saindo}
          aula={lesson}
          pintaApplied={pintaApplied}
          aoMudar={(next) => {
            setPintaApplied(false)
            return state.change(comNomeDaHistoria(faiscaDoc, next)) === true
          }}
          aoAndar={(para) => {
            setPintaApplied(false)
            state.travel(para)
          }}
          adapter={adapter}
          listenBoard={listenBoard}
          onDraftChange={setEditing}
          onBack={lesson ? undefined : sair}
          onOpenFree={() => setFreeBoard(boardId ?? null)}
          onDownload={() => download(faiscaDoc)}
          linked={Boolean(boardId && viraramJogo.has(boardId))}
          tirar={tirarDaqui}
          onOpenStudio={
            !lesson && adapter.onOpenStudio
              ? () => openInStudio(adapter.onOpenStudio, boardId)
              : undefined
          }
          onOpenPinta={
            !lesson && adapter.onOpenPintaSketch && boardId && polishOrigin
              ? async () => {
                  const saved = await state.flush()
                  const view = saved && faiscaSlots(saved)
                  const origin = saved && view && faiscaPolishOrigin(saved, view, boardId)
                  if (!origin) throw new Error('O quadro não foi guardado')
                  adapter.onOpenPintaSketch?.(boardId, origin)
                }
              : undefined
          }
        />
      ) : (
        <QuadroLivre
          key={boardId}
          adapter={adapter}
          faixa={faixa}
          apresentacao={presentation}
          estado={state}
          documento={doc}
          aula={lesson}
          comZappy={aiAllowed && !lesson}
          saindo={saindo}
          avisos={avisos}
          aoVoltar={lesson ? undefined : sair}
          aoVoltarAHistoria={faiscaView ? () => setFreeBoard(null) : undefined}
          aoMontarUmaHistoria={montarUmaHistoria}
          aoAbrirPlanos={lesson ? undefined : onOpenPlanner}
          tirar={tirarDaqui}
          aoBaixar={baixar}
          ouvirDoQuadro={listenBoard}
          aoAvisar={setNotice}
          aoEscrever={setEditing}
        />
      )}
      {state.conflict ? (
        <QuadroMudou
          faixa={faixa}
          daqui={doc}
          deLa={state.conflict.document}
          quando={state.conflict.updatedAt}
          guardadoEm={ondeGuarda(lesson, adapter.boardStorage)}
          aoFicar={state.resolveConflict}
          aoGuardarAmbas={
            !lesson &&
            adapter.mode === 'kids' &&
            adapter.boardStorage !== 'temporary' &&
            !adapter.readOnly
              ? state.keepBoth
              : undefined
          }
          aoBaixar={baixar}
        />
      ) : null}
      {deleting ? (
        <JanelaDoZappy
          jeito="sleeping"
          titulo="Apagar este quadro?"
          frase="O quadro e as versões dele serão apagados."
          presa={state.busy}
          onFechar={() => setDeleting(false)}
          acoes={(fechar) => (
            <>
              <Botao
                papel="tirar"
                ocupado={state.busy && 'Apagando…'}
                onClick={() => void state.remove().then(() => setDeleting(false))}
              >
                Apagar quadro
              </Botao>
              <Botao papel="outro" onClick={fechar}>
                Agora não
              </Botao>
            </>
          )}
        />
      ) : null}
    </div>
  )
}

const ondeGuarda = (aula: boolean, onde: PensaHostAdapter['boardStorage']) =>
  onde === 'temporary'
    ? 'Guardado nesta prévia'
    : aula
      ? 'Guardado neste aparelho'
      : 'Guardado na conta'

function download(document: PensaBoardDocument) {
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(document)], { type: 'application/json' }),
    ),
    anchor = window.document.createElement('a')
  anchor.href = url
  anchor.download = 'minhas-ideias.pensa.json'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
