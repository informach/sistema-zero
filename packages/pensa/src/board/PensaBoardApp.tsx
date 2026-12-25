import {
  type CreatorPedagogicalPresentation,
  creatorBandVisual,
} from '@sistemazero/core/creator-tools'
import {
  type PensaBoardDocument,
  PensaBoardHelpSchema,
  type PensaBoardHistory,
  type PensaBoardNode,
  type PensaBoardView,
  pensaBoardNode,
  readPensaFaiscaStory,
} from '@sistemazero/core/pensa'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import type { AvisoDaGaleria } from '@sistemazero/ui/kids/galeria'
import { Archive } from 'lucide-react'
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
import { ConfirmDialog } from '../components/ConfirmDialog'
import {
  CardIcon,
  HistoryIcon,
  ListIcon,
  PencilIcon,
  PlusIcon,
  SparkleIcon,
  TrashIcon,
} from '../components/icons'
import { ScreenHeader } from '../components/screens/ScreenHeader'
import { type PensaHostAdapter, PensaStudioOpenError } from '../core/types'
import type { PensaLessonHandle } from '../lesson/types'
import { BoardCanvas } from './BoardCanvas'
import { faiscaCapa } from './faisca/capa'
import { FaiscaBoard } from './faisca/FaiscaBoard'
import { comNomeDaHistoria } from './faisca/historiasProntas'
import { usePensaIdeaMarks } from './faisca/ideaMarks'
import { faiscaPolishOrigin, faiscaSlots, setFaiscaItem, upgradeFaiscaBoard } from './faisca/model'
import { faiscaStarterBoard } from './faiscaStarterBoard'
import { useIdeiasNoEstudio } from './galeria/ideias-no-estudio'
import { NodeEditor } from './NodeEditor'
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
  )
  const [focusNewId, setFocusNewId] = useState<string | null>(null)
  const [selection, setSelection] = useState<string | null>(null),
    [drawing, setDrawing] = useState(false),
    [more, setMore] = useState(false),
    [list, setList] = useState(false),
    [filter, setFilter] = useState('')
  const [history, setHistory] = useState<PensaBoardHistory | null>(null),
    [preview, setPreview] = useState<PensaBoardView | null>(null),
    [deleting, setDeleting] = useState(false),
    [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(false)
  /** A ideia que acabou de ser tirada, contada na galeria. */
  const [tirada, setTirada] = useState<AvisoDaGaleria | null>(null)
  const [pintaApplied, setPintaApplied] = useState(false)
  const checkedPintaReturn = useRef<string | null>(null)
  const bandVisual = creatorBandVisual(presentation.band)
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
    rename: (id, title) => state.writeById(id, (document) => ({ ...document, title })),
  })
  useEffect(() => {
    if (editing) setDrawing(false)
  }, [editing])
  useEffect(() => {
    if (!editing) return
    const guard = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [editing])
  const [question, setQuestion] = useState(''),
    [suggestion, setSuggestion] = useState<{
      text: string
      nodeId: string
      revision: number
    } | null>(null),
    [asking, setAsking] = useState(false)
  useImperativeHandle(
    lessonHandle,
    () => ({ flush: () => (editing ? Promise.resolve(null) : state.flush()) }),
    [editing, state.flush],
  )
  useEffect(() => {
    onDirtyChange?.(editing || state.dirty)
  }, [editing, state.dirty, onDirtyChange])
  const file = useRef<HTMLInputElement>(null),
    alive = useRef(true)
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
  const doc = state.board?.document,
    selected = doc?.nodes.find((node) => node.id === selection) ?? null
  const blocked = state.blocked || asking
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
  const early =
    presentation.band === null ||
    presentation.band === 'faisca' ||
    presentation.band === 'explorador'
  function select(id: string) {
    setFocusNewId(null)
    if (editing && id !== selection) {
      setNotice('Aplique o texto em edição antes de escolher outra ideia.')
      return
    }
    setSelection(id)
  }
  function updateNode(id: string, patch: Partial<PensaBoardNode>) {
    if (doc)
      state.change({
        ...doc,
        nodes: doc.nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)),
      })
  }
  function add(kind: PensaBoardNode['kind'], image: string | null = null) {
    if (!doc || editing) return
    const index = doc.nodes.length,
      node = {
        ...pensaBoardNode(kind, 60 + (index % 5) * 260, 60 + Math.floor(index / 5) * 180),
        image,
        text: kind === 'group' ? 'Meu grupo' : '',
      }
    state.change({ ...doc, nodes: [...doc.nodes, node] })
    setSelection(node.id)
    setFocusNewId(node.id)
    setDrawing(false)
  }
  function remove() {
    if (!doc || !selected) return
    state.change({
      ...doc,
      nodes: doc.nodes
        .filter((node) => node.id !== selected.id)
        .map((node) => (node.groupId === selected.id ? { ...node, groupId: null } : node)),
      links: doc.links.filter((link) => link.from !== selected.id && link.to !== selected.id),
    })
    setSelection(null)
  }
  function move(id: string, x: number, y: number) {
    if (!doc) return
    const target = doc.nodes.find((node) => node.id === id)
    if (!target) return
    const dx = x - target.x,
      dy = y - target.y
    state.change({
      ...doc,
      nodes: doc.nodes.map((node) =>
        node.id === id || node.groupId === id
          ? {
              ...node,
              x: Math.max(0, Math.min(3760, node.x + dx)),
              y: Math.max(0, Math.min(3820, node.y + dy)),
            }
          : node,
      ),
    })
  }
  async function importImage(input: File) {
    const boardId = state.board?.id
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(input.type) || input.size > 8_000_000) {
      setNotice('Escolha uma imagem PNG, JPEG ou WebP de até 8 MB.')
      return
    }
    try {
      const bitmap = await createImageBitmap(input),
        canvas = document.createElement('canvas'),
        scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        bitmap.close()
        throw Error()
      }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      bitmap.close()
      const url = canvas.toDataURL('image/webp', 0.72)
      if (url.length > 350_000) throw Error()
      if (alive.current && state.board?.id === boardId) add('image', url)
    } catch {
      if (alive.current) setNotice('A imagem não abriu ou ficou grande. Tente uma imagem menor.')
    }
  }
  async function help() {
    if (!state.board || !selected || state.dirty || blocked) return
    const id = selected.id,
      revision = state.board.revision
    setAsking(true)
    setNotice('')
    setSuggestion(null)
    try {
      const answer = PensaBoardHelpSchema.parse(
        await adapter.transport.request(`/boards/${state.board.id}/help`, {
          method: 'POST',
          body: { requestId: crypto.randomUUID(), nodeId: id, revision, question },
        }),
      )
      if (alive.current) setSuggestion({ text: answer.suggestion, nodeId: id, revision })
    } catch (error) {
      if (alive.current)
        setNotice(error instanceof Error ? error.message : 'A ajuda não respondeu agora.')
    } finally {
      if (alive.current) setAsking(false)
    }
  }
  async function versions() {
    setNotice('')
    try {
      setHistory(await state.history())
      setPreview(null)
    } catch {
      setNotice('As versões não abriram agora.')
    }
  }
  const tools = (
    <>
      <button
        type="button"
        className="pz-btn pz-btn--action"
        disabled={blocked || editing}
        aria-label="Ideia"
        onClick={() => {
          if (!editing) add('text')
        }}
      >
        <PlusIcon />
        <span hidden={!presentation.supports.words}>Ideia</span>
      </button>
      <button
        type="button"
        className="pz-btn pz-btn--card"
        disabled={blocked || editing}
        aria-label="Desenhar"
        aria-pressed={drawing}
        onClick={() => {
          setDrawing(!drawing)
          setSelection(null)
        }}
      >
        <PencilIcon />
        <span hidden={!presentation.supports.words}>Desenhar</span>
      </button>
      <button
        type="button"
        className="pz-btn pz-btn--card"
        disabled={blocked || editing}
        aria-label="Imagem"
        onClick={() => file.current?.click()}
      >
        <CardIcon />
        <span hidden={!presentation.supports.words}>Imagem</span>
      </button>
      <button
        type="button"
        className="pz-btn pz-btn--card"
        disabled={blocked || editing || !state.canUndo}
        onClick={() => state.travel('undo')}
      >
        Desfazer
      </button>
      <button
        type="button"
        className="pz-btn pz-btn--card"
        disabled={blocked || editing || !state.canRedo}
        onClick={() => state.travel('redo')}
      >
        Refazer
      </button>
      <button
        type="button"
        className="pz-btn pz-btn--card"
        aria-expanded={more}
        onClick={() => setMore(!more)}
      >
        {more ? 'Menos opções' : 'Mais opções'}
      </button>
    </>
  )
  // Os avisos da tela (suporte, erro, recado e conflito): nas telas da Faísca, logo abaixo do
  // cabeçalho próprio delas.
  // "Versões guardadas" do quadro da Faísca (o mesmo histórico do quadro livre).
  const faiscaVersions = {
    list: () => state.history(),
    read: async (revision: number) => (await state.version(revision)).document,
  }
  const listenPlatform = (textos: string[], rotulo: string, textoLivre = false) =>
    adapter.renderPlatformListen?.({ textos, rotulo, textoLivre }) ?? null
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
  const alerts = (
    <>
      {adapter.readOnly ? (
        <p role="status" className="pz-note">
          {lesson
            ? 'Este quadro está em modo de visualização.'
            : 'A sessão de suporte permite somente consultar.'}
        </p>
      ) : null}
      {state.error ? (
        <div role="alert" className="pz-note">
          <span>{state.error}</span>
          <button
            type="button"
            className="pz-btn pz-btn--card"
            disabled={state.busy}
            onClick={() =>
              void (state.board
                ? state.save()
                : lesson && initialBoardId
                  ? state.open(initialBoardId)
                  : state.refresh().catch(() => setNotice('Não foi possível atualizar a lista.')))
            }
          >
            Tentar novamente
          </button>
          {state.board ? (
            <button
              type="button"
              className="pz-btn pz-btn--card"
              onClick={() => download(state.board!.document)}
            >
              Baixar minha edição
            </button>
          ) : null}
        </div>
      ) : null}
      {notice ? (
        <p role="status" className="pz-note">
          {notice}
        </p>
      ) : null}
      {state.conflict && doc ? (
        <section role="alert" className="pz-card pz-board__compare">
          <h2 className="pz-title">Este quadro mudou em outra janela</h2>
          <p>
            Sua edição tem {doc.nodes.length} registros. A versão guardada tem{' '}
            {state.conflict.document.nodes.length}. Compare antes de continuar.
          </p>
          <div className="pz-board__comparison">
            <div>
              <h3>Sua edição</h3>
              <pre>{doc.nodes.map((node) => node.text || node.kind).join('\n')}</pre>
            </div>
            <div>
              <h3>
                {adapter.boardStorage === 'temporary'
                  ? 'Guardado nesta prévia'
                  : 'Guardado na conta'}
              </h3>
              <pre>
                {state.conflict.document.nodes.map((node) => node.text || node.kind).join('\n')}
              </pre>
            </div>
          </div>
          <div className="pz-row">
            <button type="button" className="pz-btn pz-btn--card" onClick={() => download(doc)}>
              Baixar minha edição
            </button>
            <button
              type="button"
              className="pz-btn pz-btn--card"
              onClick={() => state.resolveConflict(false)}
            >
              Usar a versão guardada
            </button>
            <button
              type="button"
              className="pz-btn pz-btn--action"
              onClick={() => state.resolveConflict(true)}
            >
              Guardar minha edição por cima
            </button>
          </div>
        </section>
      ) : null}
    </>
  )
  const theme = `pensa-planner pensa-theme-${adapter.theme ?? 'light'} pz-board`
  // Sem quadro aberto, a galeria comum das quatro ferramentas. A aula só tem o quadro dela.
  if (!doc && !lesson)
    return (
      <div className={theme}>
        <Suspense fallback={null}>
          <GaleriaDeIdeias
            faixa={presentation.band ?? 'realizador'}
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
  return (
    <div
      className={theme}
      data-large-controls={presentation.supports.largeControls}
      data-reduced-motion={presentation.supports.reducedMotion}
    >
      <div className="pz-screen">
        {faiscaOn ? null : (
          <>
            <ScreenHeader
              title={lesson ? 'Quadro da aula' : 'Minhas ideias'}
              back={
                !lesson
                  ? {
                      label: 'Voltar aos quadros',
                      onClick: state.back,
                      disabled: state.dirty || state.busy || editing,
                    }
                  : undefined
              }
              actions={
                <>
                  <span role="status" className="pz-muted">
                    {editing
                      ? 'Texto por aplicar'
                      : state.busy
                        ? 'Guardando…'
                        : state.dirty
                          ? 'Edição nesta janela'
                          : lesson && adapter.readOnly
                            ? 'Visualização do quadro'
                            : adapter.boardStorage === 'temporary'
                              ? 'Guardado nesta prévia'
                              : lesson
                                ? 'Guardado neste aparelho'
                                : 'Guardado na conta'}
                  </span>
                  {onOpenPlanner && !lesson ? (
                    <button
                      type="button"
                      className="pz-btn pz-btn--card"
                      disabled={state.dirty || state.busy || editing}
                      onClick={onOpenPlanner}
                    >
                      Meus planos de jogos
                    </button>
                  ) : null}
                </>
              }
            />
            <p className="pz-muted">{presentation.help}</p>
          </>
        )}
        {faiscaOn ? null : alerts}
        {state.loading ? (
          <p role="status">Abrindo seus quadros…</p>
        ) : !doc ? (
          <p role="status">Não foi possível abrir o quadro desta aula.</p>
        ) : faiscaOn && faiscaDoc && faiscaView ? (
          <FaiscaBoard
            key={state.board?.id}
            doc={faiscaDoc}
            view={faiscaView}
            notices={alerts}
            onChange={(next) => {
              setPintaApplied(false)
              state.change(comNomeDaHistoria(faiscaDoc, next))
            }}
            blocked={blocked}
            readOnly={adapter.readOnly === true}
            saving={state.busy || state.dirty}
            canUndo={state.canUndo}
            canRedo={state.canRedo}
            pintaApplied={pintaApplied}
            onUndo={() => {
              setPintaApplied(false)
              state.travel('undo')
            }}
            onRedo={() => {
              setPintaApplied(false)
              state.travel('redo')
            }}
            adapter={adapter}
            listenBoard={listenBoard}
            onDraftChange={setEditing}
            {...(lesson
              ? {}
              : {
                  onBack: () => {
                    setPintaApplied(false)
                    state.back()
                  },
                })}
            backDisabled={state.busy || state.dirty || editing}
            onOpenFree={() => setFreeBoard(state.board?.id ?? null)}
            onDownload={() => download(faiscaDoc)}
            versions={faiscaVersions}
            linked={Boolean(state.board && viraramJogo.has(state.board.id))}
            {...(lesson
              ? {}
              : { onDelete: () => void tirar(), deleteKeeps: ideaMarks.remove !== null })}
            {...(!lesson && adapter.onOpenStudio && state.board
              ? { onOpenStudio: () => openInStudio(adapter.onOpenStudio, state.board?.id) }
              : {})}
            {...(!lesson && adapter.onOpenPintaSketch && boardId && polishOrigin
              ? {
                  onOpenPinta: async () => {
                    const saved = await state.flush()
                    const view = saved && faiscaSlots(saved)
                    const origin = saved && view && faiscaPolishOrigin(saved, view, boardId)
                    if (!origin) throw new Error('O quadro não foi guardado')
                    adapter.onOpenPintaSketch?.(boardId, origin)
                  },
                }
              : {})}
          />
        ) : (
          <>
            {faiscaView ? (
              <button
                type="button"
                className="pz-btn pz-btn--card pz-board__back-faisca"
                disabled={editing}
                onClick={() => setFreeBoard(null)}
              >
                Voltar ao quadro da história
              </button>
            ) : null}
            {lesson &&
            bandVisual === 'faisca' &&
            !doc.nodes.length &&
            !doc.links.length &&
            !doc.plan &&
            !adapter.readOnly ? (
              <button
                type="button"
                className="pz-btn pz-btn--card"
                disabled={blocked || editing}
                onClick={() => {
                  setFreeBoard(null)
                  state.change({ ...faiscaStarterBoard(), title: doc.title })
                }}
              >
                Montar uma história
              </button>
            ) : null}
            <label className="pz-board__title">
              Nome do quadro
              <input
                className="pz-input"
                value={doc.title}
                maxLength={120}
                disabled={blocked}
                onChange={(e) => state.change({ ...doc, title: e.target.value || 'Minha ideia' })}
              />
            </label>
            <section className="pz-row pz-board__toolbar" aria-label="Ferramentas do quadro">
              {tools}
            </section>
            <input
              ref={file}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(event) => {
                const picked = event.target.files?.[0]
                if (picked) void importImage(picked)
                event.target.value = ''
              }}
            />
            {more ? (
              <div className="pz-row pz-board__toolbar">
                <button
                  type="button"
                  className="pz-btn pz-btn--card"
                  disabled={blocked || editing}
                  onClick={() => add('group')}
                >
                  Novo grupo
                </button>
                <button
                  type="button"
                  className="pz-btn pz-btn--card"
                  aria-pressed={list}
                  onClick={() => setList(!list)}
                >
                  <ListIcon />
                  {list ? 'Ver quadro' : 'Ver lista'}
                </button>
                <label>
                  Encontrar
                  <input
                    className="pz-input"
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    placeholder="Ideia ou etiqueta"
                  />
                </label>
                <button
                  type="button"
                  className="pz-btn pz-btn--card"
                  disabled={state.busy || state.board?.revision === 0}
                  onClick={() => void versions()}
                >
                  <HistoryIcon />
                  Versões
                </button>
                <button type="button" className="pz-btn pz-btn--card" onClick={() => download(doc)}>
                  Baixar quadro
                </button>
                {!lesson ? (
                  <button
                    type="button"
                    className="pz-btn pz-btn--card"
                    disabled={blocked || editing || state.dirty}
                    onClick={() => void tirar()}
                  >
                    {ideaMarks.remove ? <Archive aria-hidden /> : <TrashIcon />}
                    {ideaMarks.remove ? 'Tirar daqui' : 'Apagar quadro'}
                  </button>
                ) : null}
              </div>
            ) : null}
            <div className="pz-board__workspace">
              <div className="pz-board__main">
                {drawing ? (
                  <p role="status" className="pz-note">
                    Desenhe no espaço livre. Cada traço pode ser desfeito.
                  </p>
                ) : null}
                <BoardCanvas
                  document={doc}
                  selection={selection}
                  drawing={drawing}
                  blocked={blocked}
                  list={list}
                  filter={filter}
                  onSelect={select}
                  onMove={move}
                  onStroke={(points) => {
                    if (editing) return
                    const node = { ...pensaBoardNode('drawing', 0, 0), strokes: [points] }
                    state.change({ ...doc, nodes: [...doc.nodes, node] })
                    setSelection(node.id)
                  }}
                />
                {doc.nodes.length === 0 ? (
                  <p className="pz-muted">
                    {early
                      ? 'Sua ideia pode começar com um desenho.'
                      : 'Adicione uma ideia, desenhe ou escolha uma imagem.'}
                  </p>
                ) : null}
              </div>
              {selected ? (
                <aside className="pz-card pz-board__inspector" aria-label="Ideia selecionada">
                  <NodeEditor
                    key={`${state.board?.id}:${selected.id}`}
                    onDraftChange={setEditing}
                    node={selected}
                    listen={
                      selected.text.trim() && listenBoard
                        ? listenBoard([selected.id], [selected.text], 'Ouvir a ideia')
                        : null
                    }
                    readOnly={adapter.readOnly}
                    focusOnMount={selected.id === focusNewId}
                    document={doc}
                    expanded={more || !early}
                    faisca={presentation.band === 'faisca' && !more}
                    blocked={blocked}
                    onApply={(patch) => updateNode(selected.id, patch)}
                    onMove={(x, y) => move(selected.id, x, y)}
                    onRemove={remove}
                    onDuplicate={() => {
                      const clone = {
                        ...structuredClone(selected),
                        id: crypto.randomUUID(),
                        x: Math.min(3760, selected.x + 40),
                        y: Math.min(3820, selected.y + 40),
                        groupId: null,
                      }
                      state.change({ ...doc, nodes: [...doc.nodes, clone] })
                      setSelection(clone.id)
                    }}
                    onConnect={(target, label) =>
                      state.change({
                        ...doc,
                        links: [
                          ...doc.links,
                          { id: crypto.randomUUID(), from: selected.id, to: target, label },
                        ],
                      })
                    }
                    onDisconnect={(id) =>
                      state.change({ ...doc, links: doc.links.filter((link) => link.id !== id) })
                    }
                  />
                  {aiAllowed && !lesson ? (
                    <details className="pz-board__help">
                      <summary>
                        <SparkleIcon />
                        Pedir uma ideia ao Zappy
                      </summary>
                      <p>
                        Somente o texto desta ideia e sua pergunta serão enviados. A sugestão fica
                        separada até você escolher guardá-la.
                      </p>
                      <label>
                        Sua pergunta
                        <textarea
                          className="pz-input pz-textarea"
                          value={question}
                          maxLength={1000}
                          disabled={blocked}
                          onChange={(e) => setQuestion(e.target.value)}
                        />
                      </label>
                      <button
                        type="button"
                        className="pz-btn pz-btn--card"
                        disabled={blocked || editing || state.dirty || !question.trim()}
                        onClick={() => void help()}
                      >
                        {asking ? 'Pensando…' : 'Pedir ajuda'}
                      </button>
                      {state.dirty ? <p>Guarde a edição antes de pedir ajuda.</p> : null}
                      {suggestion && suggestion.nodeId === selected.id ? (
                        <div role="status">
                          <p>{suggestion.text}</p>
                          <button
                            type="button"
                            className="pz-btn pz-btn--action"
                            disabled={blocked || suggestion.revision !== state.board?.revision}
                            onClick={() => {
                              const node = {
                                ...pensaBoardNode(
                                  'text',
                                  Math.min(3760, selected.x + 260),
                                  selected.y,
                                ),
                                text: suggestion.text,
                                role: 'alternative' as const,
                              }
                              state.change({ ...doc, nodes: [...doc.nodes, node] })
                              setSuggestion(null)
                            }}
                          >
                            Guardar como outra possibilidade
                          </button>
                          <button
                            type="button"
                            className="pz-btn pz-btn--card"
                            onClick={() => setSuggestion(null)}
                          >
                            Deixar de lado
                          </button>
                        </div>
                      ) : null}
                    </details>
                  ) : null}
                </aside>
              ) : null}
            </div>
            {history ? (
              <section className="pz-card pz-board__compare" aria-label="Versões do quadro">
                <h2 className="pz-title">Versões guardadas</h2>
                <p>As últimas 20 gravações ficam aqui. Voltar cria uma nova versão.</p>
                <div className="pz-row">
                  {history.map((version) => (
                    <button
                      type="button"
                      className="pz-btn pz-btn--card"
                      key={version.revision}
                      aria-pressed={preview?.revision === version.revision}
                      onClick={() =>
                        void state
                          .version(version.revision)
                          .then((value) => {
                            if (alive.current) setPreview(value)
                          })
                          .catch(() => setNotice('Esta versão não abriu agora.'))
                      }
                    >
                      Versão {version.revision}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="pz-btn pz-btn--card"
                    onClick={() => {
                      setHistory(null)
                      setPreview(null)
                    }}
                  >
                    Fechar versões
                  </button>
                </div>
                {preview ? (
                  <>
                    <h3>{preview.document.title}</h3>
                    <p>
                      {preview.document.nodes.length} registros e {preview.document.links.length}{' '}
                      ligações. Agora: {doc.nodes.length} registros e {doc.links.length} ligações.
                    </p>
                    <pre>
                      {preview.document.nodes.map((node) => node.text || node.kind).join('\n')}
                    </pre>
                    <button
                      type="button"
                      className="pz-btn pz-btn--action"
                      disabled={blocked || editing || state.dirty}
                      onClick={() => {
                        state.change(preview.document)
                        setHistory(null)
                        setPreview(null)
                        setSelection(null)
                      }}
                    >
                      Voltar a esta versão
                    </button>
                  </>
                ) : null}
              </section>
            ) : null}
          </>
        )}
      </div>
      <ConfirmDialog
        open={deleting}
        title="Apagar este quadro?"
        confirmLabel="Apagar quadro"
        busy={state.busy}
        error={state.error}
        onClose={() => setDeleting(false)}
        onConfirm={() => {
          void state.remove().then(() => setDeleting(false))
        }}
        body="O quadro e suas versões serão apagados."
      />
    </div>
  )
}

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
