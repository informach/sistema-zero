import {
  type CreatorPedagogicalPresentation,
  creatorBandVisual,
} from '@sistemazero/core/creator-tools'
import { creatorGalleryLook } from '@sistemazero/core/creator-tools/band-visual'
import {
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  PensaBoardHelpSchema,
  type PensaBoardHistory,
  type PensaBoardNode,
  type PensaBoardView,
  pensaBoardNode,
  readPensaFaiscaStory,
} from '@sistemazero/core/pensa'
import {
  CREATOR_GALLERY_HEADER_START,
  CreatorGalleryBandIntro,
  CreatorGalleryEmpty,
  CreatorGalleryMeta,
  type CreatorGalleryOrder,
  CreatorGalleryRow,
  CreatorGalleryTable,
  sortCreatorGallery,
} from '@sistemazero/ui/creator-gallery-band'
import { CreatorGalleryOrderChoice } from '@sistemazero/ui/creator-gallery-order'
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
import { construtorStarterBoard } from './construtorStarterBoard'
import { exploradorStarterBoard } from './exploradorStarterBoard'
import { faiscaCapa } from './faisca/capa'
import { FaiscaBoard } from './faisca/FaiscaBoard'
import { FaiscaGallery } from './faisca/FaiscaGallery'
import {
  comNomeDaHistoria,
  FAISCA_HISTORIAS_PRONTAS,
  quadroDaHistoria,
} from './faisca/historiasProntas'
import { usePensaIdeaMarks } from './faisca/ideaMarks'
import { faiscaPolishOrigin, faiscaSlots, setFaiscaItem, upgradeFaiscaBoard } from './faisca/model'
import { faiscaStarterBoard } from './faiscaStarterBoard'
import { DuvidasAbertas } from './galeria/duvidas-abertas'
import { inventorStarterBoard } from './inventorStarterBoard'
import { NodeEditor } from './NodeEditor'
import { usePensaBoard } from './usePensaBoard'

// Só baixa quando a faixa é a do Explorador.
const LazyExploradorIdeasGallery = lazy(async () => {
  const module = await import('./explorador/ExploradorIdeasGallery')
  return { default: module.ExploradorIdeasGallery }
})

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
  const [pintaApplied, setPintaApplied] = useState(false)
  const checkedPintaReturn = useRef<string | null>(null)
  // A tela inicial por faixa (11/12/2026): Faísca em blocos grandes com o "Nova ideia"
  // enorme, Explorador com a frase e o "Nova ideia", Construtor na tabela de projetos. `null` (sem
  // faixa, Inventor em diante) = a galeria de sempre. O botão grande é o MESMO "Nova ideia".
  const bandVisual = creatorBandVisual(presentation.band)
  // As 7 faixas (C3, 12/12/2026): do Arquiteto em diante o cartão "Nova ideia" vira o ÚNICO botão
  // de começar ("+ Nova ideia"), o Visionário vê o portfólio e o Realizador a tabela. A versão
  // que aparece é a revisão guardada do quadro (dado real da lista), nunca um número de exemplo.
  const look = creatorGalleryLook(presentation.band)
  const lookTardio = look === 'arquiteto' || look === 'visionario' || look === 'realizador'
  const [order, setOrder] = useState<CreatorGalleryOrder>('recentes')
  // O selo "No Estúdio" (15/12/2026): o host diz quais ideias já têm projeto neste aparelho. Uma
  // consulta por lista nova, sem travar a galeria; falhou, nenhum selo.
  const [inStudio, setInStudio] = useState<ReadonlySet<string>>(() => new Set())
  const ideasInStudio = adapter.ideasInStudio
  const faiscaGallery = bandVisual === 'faisca' && !lesson
  const exploradorGallery = bandVisual === 'explorador' && !lesson
  const boardIdsKey =
    faiscaGallery || exploradorGallery ? state.items.map((item) => item.id).join(',') : ''
  useEffect(() => {
    if (!ideasInStudio || !boardIdsKey) {
      setInStudio(new Set())
      return
    }
    const controller = new AbortController()
    ideasInStudio(boardIdsKey.split(','), controller.signal)
      .then((ids) => {
        if (!controller.signal.aborted) setInStudio(new Set(ids))
      })
      .catch(() => {
        if (!controller.signal.aborted) setInStudio(new Set())
      })
    return () => controller.abort()
  }, [ideasInStudio, boardIdsKey])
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
  const boardFile = useRef<HTMLInputElement>(null)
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
  // As telas da Faísca (galeria e quadro) têm o cabeçalho e o apoio delas (canvas "Pensa Faísca").
  const faiscaScreen = (faiscaGallery && !doc) || faiscaOn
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
  /** "Nova ideia": o quadro de partida da faixa (o mesmo no cartão e no botão grande). */
  const createBoard = () =>
    presentation.band === 'faisca'
      ? // Na Faísca a ideia só vai à conta quando ganha a primeira parte (19/12/2026).
        state.create(faiscaStarterBoard(), { rascunho: true })
      : state.create(
          presentation.band === 'explorador'
            ? exploradorStarterBoard()
            : presentation.band === 'construtor'
              ? construtorStarterBoard()
              : presentation.band === 'inventor'
                ? inventorStarterBoard()
                : undefined,
        )
  // Nas faixas, as últimas ideias primeiro; nas tabelas (Construtor, Inventor e Realizador), a
  // ordem que a criança escolher.
  const tabela = bandVisual === 'construtor' || look === 'realizador'
  const shownItems =
    ideaMarks.hidden.size > 0
      ? state.items.filter((item) => !ideaMarks.hidden.has(item.id))
      : state.items
  const galleryItems = look
    ? sortCreatorGallery(shownItems, tabela ? order : 'recentes', (item) => ({
        name: item.title,
        updatedAt: Date.parse(item.updatedAt),
      }))
    : shownItems
  const galeriaVazia = !state.loading && shownItems.length === 0
  const faiscaItems = galleryItems.map((item) => ({ ...item, inStudio: inStudio.has(item.id) }))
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
  // Com as marcas do host, "Tirar daqui" guarda por 30 dias; sem elas, apaga.
  const tirarIdeia = async (id: string): Promise<boolean> => {
    if (!ideaMarks.remove) return state.removeById(id)
    const title = state.items.find((item) => item.id === id)?.title ?? id
    try {
      await ideaMarks.remove(id, title)
      return true
    } catch {
      return false
    }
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
  // "Minhas ideias" do Explorador (24/12/2026): a galeria comum das quatro ferramentas. Com um
  // quadro aberto, a tela de sempre.
  if (exploradorGallery && !doc)
    return (
      <div className={`pensa-planner pensa-theme-${adapter.theme ?? 'light'} pz-board`}>
        {adapter.readOnly ? alerts : null}
        <Suspense fallback={null}>
          <LazyExploradorIdeasGallery
            items={shownItems}
            allItems={state.items}
            loading={!state.listed && state.loading}
            failed={Boolean(state.error) && !state.listed && !state.loading}
            onRetry={state.back}
            openError={Boolean(state.error) && state.listed && !state.missing}
            onDismissError={state.clearError}
            missing={state.missing}
            onForgetMissing={state.forgetMissing}
            onRead={state.read}
            onOpen={state.open}
            onCreate={state.createSaved}
            onRename={(id, title) => state.writeById(id, (document) => ({ ...document, title }))}
            onCopy={async (id, title) => {
              const copia = crypto.randomUUID()
              const deu = await state.writeById(id, (document) => ({ ...document, title }), copia)
              return deu ? copia : null
            }}
            onRemove={tirarIdeia}
            removed={ideaMarks.tirados}
            onRestore={ideaMarks.remove ? ideaMarks.restore : null}
            inStudio={inStudio}
            onOpenStudio={adapter.onOpenStudio}
            onOpenPlanner={onOpenPlanner}
          />
        </Suspense>
      </div>
    )
  return (
    <div
      className={`pensa-planner pensa-theme-${adapter.theme ?? 'light'} pz-board`}
      data-large-controls={presentation.supports.largeControls}
      data-reduced-motion={presentation.supports.reducedMotion}
    >
      {/* A galeria na casca comum das outras três ferramentas (`sz-tool-bands`, C3): os botões e
          os cartões no relevo da faixa. Com o quadro aberto e na aula, a tela de sempre. */}
      <div className={!doc && !lesson ? 'pz-screen sz-tool-bands' : 'pz-screen'}>
        <input
          ref={boardFile}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            const picked = event.target.files?.[0]
            event.target.value = ''
            if (!picked) return
            if (picked.size > 2_100_000) {
              setNotice('Este arquivo ficou grande. Escolha um quadro de até 2 MB.')
              return
            }
            void picked
              .text()
              .then((text) => {
                const parsed = PensaBoardDocumentSchema.safeParse(JSON.parse(text))
                if (!parsed.success) throw Error()
                if (alive.current) state.create(parsed.data)
              })
              .catch(() => {
                if (alive.current) setNotice('Este arquivo não é um quadro do Pensa compatível.')
              })
          }}
        />
        {faiscaScreen ? null : (
          <>
            <ScreenHeader
              title={lesson ? 'Quadro da aula' : state.board ? 'Minhas ideias' : 'Pensa'}
              hostBack={!lesson && !state.board}
              back={
                state.board && !lesson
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
                    {state.board
                      ? editing
                        ? 'Texto por aplicar'
                        : state.busy
                          ? 'Guardando…'
                          : state.dirty
                            ? 'Edição nesta janela'
                            : lesson
                              ? adapter.readOnly
                                ? 'Visualização do quadro'
                                : adapter.boardStorage === 'temporary'
                                  ? 'Guardado nesta prévia'
                                  : 'Guardado neste aparelho'
                              : adapter.boardStorage === 'temporary'
                                ? 'Guardado nesta prévia'
                                : 'Guardado na conta'
                      : 'Um lugar para suas ideias'}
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
        {faiscaScreen ? null : alerts}
        {!doc && faiscaGallery ? (
          <FaiscaGallery
            items={faiscaItems}
            loading={state.loading}
            failed={Boolean(state.error) && faiscaItems.length === 0 && !state.loading}
            onRetry={state.back}
            readOnly={Boolean(adapter.readOnly)}
            {...(adapter.mascotImages?.happy ? { zappy: adapter.mascotImages.happy } : {})}
            notices={alerts}
            saved={
              adapter.boardStorage === 'temporary'
                ? 'Guardado nesta prévia'
                : 'Guardado na sua conta'
            }
            listen={listenPlatform}
            onNew={createBoard}
            onStory={(historiaId) => {
              const historia = FAISCA_HISTORIAS_PRONTAS.find((item) => item.id === historiaId)
              if (historia) state.create(quadroDaHistoria(historia))
            }}
            onOpen={(id) => void state.open(id)}
            onDelete={tirarIdeia}
            onDuplicate={(id) =>
              state.writeById(
                id,
                (document) => ({
                  ...document,
                  title: `Cópia de ${document.title}`.slice(0, 120),
                }),
                true,
              )
            }
          />
        ) : state.loading ? (
          <p role="status">Abrindo seus quadros…</p>
        ) : !doc && lesson ? (
          <p role="status">Não foi possível abrir o quadro desta aula.</p>
        ) : !doc && bandVisual ? (
          <>
            <CreatorGalleryBandIntro
              tool="pensa"
              visual={bandVisual}
              disabled={adapter.readOnly}
              onStart={createBoard}
              zappy={!galeriaVazia}
              {...(adapter.mascotImages?.happy ? { zappySrc: adapter.mascotImages.happy } : {})}
            />
            <div className="pz-row pz-board__band-tools">
              <button
                type="button"
                className="pz-btn pz-btn--card"
                disabled={adapter.readOnly}
                onClick={() => boardFile.current?.click()}
              >
                Abrir cópia de um quadro
              </button>
              {bandVisual === 'construtor' && state.items.length > 0 ? (
                <CreatorGalleryOrderChoice value={order} onChange={setOrder} />
              ) : null}
            </div>
            {galeriaVazia ? (
              <CreatorGalleryEmpty
                tool="pensa"
                look={bandVisual}
                {...(adapter.mascotImages?.speaking
                  ? { zappySrc: adapter.mascotImages.speaking }
                  : adapter.mascotImages?.happy
                    ? { zappySrc: adapter.mascotImages.happy }
                    : {})}
              />
            ) : null}
            {bandVisual === 'construtor' ? (
              galleryItems.length > 0 ? (
                <CreatorGalleryTable label="Meus quadros">
                  {galleryItems.map((item) => (
                    <CreatorGalleryRow
                      key={item.id}
                      name={item.title}
                      updatedAt={Date.parse(item.updatedAt)}
                      openLabel={`Abrir quadro ${item.title}`}
                      onOpen={() => void state.open(item.id)}
                      thumb={<MiniaturaDoQuadro thumb={item.thumb} linha size={32} />}
                      actions={
                        <button
                          type="button"
                          className="pz-btn pz-btn--card"
                          onClick={() => void state.open(item.id)}
                        >
                          Abrir quadro
                        </button>
                      }
                    />
                  ))}
                </CreatorGalleryTable>
              ) : null
            ) : (
              <div className="pz-board__gallery">
                {galleryItems.map((item) => (
                  <article key={item.id} className="pz-card pz-board__cover">
                    {item.thumb ? (
                      <span className="sz-tool-cover pz-board__thumb">
                        <MiniaturaDoQuadro thumb={item.thumb} size={32} />
                      </span>
                    ) : (
                      <CardIcon size={32} />
                    )}
                    <h2 className="pz-title">{item.title}</h2>
                    <p className="pz-muted">
                      {new Date(item.updatedAt).toLocaleDateString('pt-BR')}
                    </p>
                    <button
                      type="button"
                      className="pz-btn pz-btn--card"
                      onClick={() => void state.open(item.id)}
                    >
                      Abrir quadro
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : !doc && lookTardio ? (
          <>
            {/* Do Arquiteto em diante: um só começo ("+ Nova ideia", a ação principal) e o
                "Abrir cópia de um quadro" ao lado, no secundário. */}
            <div className="pz-row pz-board__band-tools">
              <button
                type="button"
                className="sz-tool-pill sz-tool-pill--primary pz-board__start"
                disabled={adapter.readOnly}
                onClick={createBoard}
              >
                <PlusIcon size={20} />
                {CREATOR_GALLERY_HEADER_START.pensa}
              </button>
              <button
                type="button"
                className="pz-btn pz-btn--card"
                disabled={adapter.readOnly}
                onClick={() => boardFile.current?.click()}
              >
                Abrir cópia de um quadro
              </button>
              {look === 'realizador' && state.items.length > 0 ? (
                <CreatorGalleryOrderChoice value={order} onChange={setOrder} />
              ) : null}
            </div>
            {galeriaVazia ? <CreatorGalleryEmpty tool="pensa" look={look} /> : null}
            {look === 'realizador' ? (
              galleryItems.length > 0 ? (
                <CreatorGalleryTable label="Meus quadros">
                  {galleryItems.map((item) => (
                    <CreatorGalleryRow
                      key={item.id}
                      name={item.title}
                      detail={<CreatorGalleryMeta versions={item.revision} />}
                      updatedAt={Date.parse(item.updatedAt)}
                      openLabel={`Abrir quadro ${item.title}`}
                      onOpen={() => void state.open(item.id)}
                      thumb={<MiniaturaDoQuadro thumb={item.thumb} linha size={24} />}
                      actions={
                        <button
                          type="button"
                          className="pz-btn pz-btn--card"
                          onClick={() => void state.open(item.id)}
                        >
                          Abrir quadro
                        </button>
                      }
                    />
                  ))}
                </CreatorGalleryTable>
              ) : null
            ) : (
              <div
                className={`pz-board__gallery${look === 'visionario' ? ' sz-tool-grid--portfolio' : ''}`}
              >
                {galleryItems.map((item) => (
                  <article key={item.id} className="pz-card pz-board__cover">
                    {look === 'visionario' || item.thumb ? (
                      <span className="sz-tool-cover pz-board__thumb">
                        <MiniaturaDoQuadro thumb={item.thumb} size={56} />
                      </span>
                    ) : (
                      <CardIcon size={32} />
                    )}
                    <h2 className="pz-title">{item.title}</h2>
                    <p className="pz-muted">
                      {new Date(item.updatedAt).toLocaleDateString('pt-BR')}
                    </p>
                    {look === 'visionario' ? <CreatorGalleryMeta versions={item.revision} /> : null}
                    <button
                      type="button"
                      className="pz-btn pz-btn--card"
                      onClick={() => void state.open(item.id)}
                    >
                      Abrir quadro
                    </button>
                  </article>
                ))}
                {presentation.band === 'arquiteto' ? (
                  <DuvidasAbertas
                    transport={adapter.transport}
                    onOpen={(id) => void state.open(id)}
                  />
                ) : null}
              </div>
            )}
          </>
        ) : !doc ? (
          <div className="pz-board__gallery">
            <button
              type="button"
              className="pz-card pz-board__new"
              disabled={adapter.readOnly}
              onClick={createBoard}
            >
              <PlusIcon size={32} />
              <span className="pz-title">Nova ideia</span>
              <span>Desenhe, escreva ou junte imagens.</span>
            </button>
            <button
              type="button"
              className="pz-btn pz-btn--card"
              disabled={adapter.readOnly}
              onClick={() => boardFile.current?.click()}
            >
              Abrir cópia de um quadro
            </button>
            {state.items.map((item) => (
              <article key={item.id} className="pz-card pz-board__cover">
                <CardIcon size={32} />
                <h2 className="pz-title">{item.title}</h2>
                <p className="pz-muted">{new Date(item.updatedAt).toLocaleDateString('pt-BR')}</p>
                <button
                  type="button"
                  className="pz-btn pz-btn--card"
                  onClick={() => void state.open(item.id)}
                >
                  Abrir quadro
                </button>
              </article>
            ))}
            {presentation.band === 'arquiteto' ? (
              <DuvidasAbertas transport={adapter.transport} onOpen={(id) => void state.open(id)} />
            ) : null}
          </div>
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
            linked={Boolean(state.board && inStudio.has(state.board.id))}
            {...(lesson ? {} : { onDelete: () => setDeleting(true) })}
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
                    onClick={() => setDeleting(true)}
                  >
                    <TrashIcon />
                    Apagar quadro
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

/**
 * Marco C (C3b): a miniatura desenhada do quadro (os blocos nas posições das ideias e as ligações,
 * gerada pelo Members ao salvar). O quadro salvo antes dela mostra o ícone, como antes.
 */
function MiniaturaDoQuadro({
  thumb,
  size,
  linha = false,
}: {
  thumb: string | null | undefined
  size: number
  /** A miniatura pequena das linhas da tabela. */
  linha?: boolean
}) {
  return thumb?.startsWith('data:image/') ? (
    <img
      src={thumb}
      alt=""
      className={linha ? 'pz-board__thumb-linha' : 'pz-board__thumb-img'}
      data-miniatura-do-quadro
    />
  ) : (
    <CardIcon size={size} />
  )
}
