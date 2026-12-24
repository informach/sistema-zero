'use client'
import {
  applyMoradaPlacement,
  emptyMoradaHistory,
  isMoradaAdultOnly,
  isMoradaTrophyTier,
  MORADA_BUILD_TYPES,
  MORADA_CATALOG,
  MORADA_TROPHY_SHELF,
  type MoradaBuildType,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPiece,
  type MoradaRoom,
  type MoradaTarget,
  moradaBuildType,
  moradaFileUrl,
  moradaFloorSpotNear,
  moradaInstanceCenter,
  moradaInstanceWorld,
  moradaPieceAllowed,
  moradaPlaceTarget,
  moradaPrice,
  moradaRemove,
  moradaRemoveProblem,
  moradaRotateAroundCenter,
  moradaSize,
  moradaTrayTab,
  moradaUniqueProblem,
  pushMoradaHistory,
  redoMoradaHistory,
  undoMoradaHistory,
} from '@sistemazero/core/morada'
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  BrickWall,
  Copy,
  Grid3x3,
  Loader2,
  Lock,
  Move,
  Pipette,
  Redo2,
  RefreshCw,
  RotateCw,
  Scan,
  Scissors,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import {
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  LIGHTING_PRESETS,
  ROOM_THEME_INFO,
  ROOM_WALL_PALETTE,
  THEME_PRESETS,
} from '../../../lib/room-catalog'
import { SONS, sonsLigados } from '../../../lib/scene-sons'
import { EsperaDaFaixa } from '../../estados/estados-da-faixa'
import { KidsMascot } from '../presentation'
import { adultPrice, adultUnlock } from '../skin'
import {
  completeMoradaPlacement,
  currentMoradaPlacement,
  hiddenFromKidsShop,
  isSmallMoradaPiece,
  MORADA_SHOP_FILTERS,
  type MoradaPlacementSession,
  type MoradaShopFilter,
  matchesMoradaShopFilter,
  moradaDropHint,
  moradaFitsRoom,
  moradaHeightAdjustable,
  moradaSurfaceOptions,
  moradaTrophyInstance,
  nextRoomGuideStep,
  nextTrophyPlacement,
  ROOM_GUIDE_TEXT,
  type RoomGuideStep,
  readRoomGuide,
  trophyTileState,
  withMoradaHeight,
  writeRoomGuide,
} from './morada-editor-model'
import type { MoradaRoomControls, PecaDaLoja } from './morada-room-controls'
import type { RoomPhoto, RoomWallsMode } from './morada-room-scene'
import type { MoradaRoomViewProps, RoomPanel } from './morada-room-view'
import { moradaTrophyHint } from './morada-trophy-hint'
import { coresQueMudam, nomeDaPeca } from './quarto-explorador-textos'
import type { RoomBuilderTab } from './room-builder-model'
import { RoomBuilderView } from './room-builder-view'
import { RoomShopThumbnail } from './room-shop-thumbnail'
import { ROOM_FOCUS_ZOOM, ROOM_ZOOM_MAX, type RoomZoomRequest } from './room-zoom'
import { useMoradaEditor } from './use-morada-editor'

const Scene = dynamic(
  () => import('./morada-room-scene').then((module) => module.MoradaRoomScene),
  { ssr: false },
)
const PAGE_SIZE = 48
const MATERIAL_LABELS: Record<string, string> = {
  face_a: 'Parede por dentro',
  face_b: 'Parede por fora',
  borda: 'Acabamento',
  piso: 'Piso',
  cor: 'Cor',
  vidro: 'Vidro',
  metal: 'Metal',
  telha: 'Telhado',
}
/** As abas das peças moram no core desde 01/12/2026 (o jogo usa a mesma régua). */
function matchesTab(piece: MoradaPiece, tab: RoomBuilderTab): boolean {
  return moradaTrayTab(piece) === tab
}
/** As abas com os filtros da loja ("Para pôr em cima", "Para a parede", "Grandes"). */
const FILTER_TABS = new Set<RoomBuilderTab>(['moveis', 'enfeites', 'plantas', 'luzes'])
/** O tamanho da miniatura pela classe da peça (a mesma régua para todas: a loja mostra o tamanho). */
const THUMB_BY_SIZE = { P: 'size-8', M: 'size-11', G: 'size-14' } as const

/** A casa e a persistência são novas; as duas superfícies visuais continuam as aprovadas. */
export function MoradaRoomBuilder({
  header,
  adult = false,
  view: View = RoomBuilderView,
  avatarPhotoUrl,
  trophyHints,
  gridOnlyWhenPlacing = false,
}: {
  header?: ReactNode
  adult?: boolean
  view?: ComponentType<MoradaRoomViewProps>
  avatarPhotoUrl?: string | null
  trophyHints?: Readonly<Record<string, string>>
  gridOnlyWhenPlacing?: boolean
}) {
  const editor = useMoradaEditor(adult ? 'adult' : 'kids', { autosave: !adult })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  /**
   * O modo construção (26/11/2026): a peça em andamento (nova, movida ou duplicada) segue o
   * ponteiro como fantasma e só entra na casa com o clique num lugar que serve; o desfazer guarda
   * a casa antes de cada gesto.
   */
  const [placing, setPlacing] = useState<MoradaPlacementSession | null>(null)
  const sessions = useRef(0)
  /** Onde o ponteiro está: o chão, a superfície de um móvel ou a face de uma parede. */
  const [target, setTarget] = useState<MoradaTarget | null>(null)
  /** O pulinho da peça que acabou de pousar. */
  const [bounce, setBounce] = useState<{ id: string; n: number } | null>(null)
  /** O motivo de um arraste que não deu, perto do ponteiro. */
  const [dropNotice, setDropNotice] = useState<{ text: string; x: number; y: number } | null>(null)
  const [shopFilter, setShopFilter] = useState<MoradaShopFilter>('todos')
  /** O guia da primeira vez (Kids): os cartões já feitos, lembrados no aparelho. */
  const [guideDone, setGuideDone] = useState<RoomGuideStep[] | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const photoRef = useRef<RoomPhoto | null>(null)
  const [history, setHistory] = useState(emptyMoradaHistory)
  const [wallsMode, setWallsMode] = useState<RoomWallsMode>('cut')
  const [showGrid, setShowGrid] = useState(true)
  const [buildType, setBuildType] = useState<MoradaBuildType>('paredes')
  const [buildQuery, setBuildQuery] = useState('')
  const [copiedLook, setCopiedLook] = useState<Pick<MoradaInstance, 'colors' | 'materials'> | null>(
    null,
  )
  const [tab, setTab] = useState<RoomBuilderTab>('moveis')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [stackPicker, setStackPicker] = useState(false)
  const [cutaway, setCutaway] = useState(true)
  /** Só o Kids (26/11/2026): a aba do painel, o pedido dos botões de zoom e o zoom atual. */
  const [panel, setPanel] = useState<RoomPanel>('decorar')
  const [zoomRequest, setZoomRequest] = useState<RoomZoomRequest | null>(null)
  const [zoomFactor, setZoomFactor] = useState(1)
  const askZoom = (
    kind: RoomZoomRequest['kind'],
    extra: Pick<RoomZoomRequest, 'target' | 'factor'> = {},
  ) => setZoomRequest((last) => ({ id: (last?.id ?? 0) + 1, kind, ...extra }))
  const pieces = useMemo(() => Object.values(MORADA_CATALOG.pieces), [])
  // A posse do servidor (troféus, estante, compradas e o que já está na casa); as grátis entram
  // pela régua do core (`moradaPieceAllowed`).
  const ownedFromServer = useMemo(() => new Set(editor.saved?.owned ?? []), [editor.saved])
  const owned = useMemo(
    () => ({ has: (id: string) => moradaPieceAllowed(id, ownedFromServer) }),
    [ownedFromServer],
  )
  /** A peça paga que a criança tocou e ainda não confirmou comprar. */
  const [toBuy, setToBuy] = useState<MoradaPiece | null>(null)
  /** `comprada`: acabou de comprar (o `owned` ainda não renderizou de novo). */
  const place = (piece: MoradaPiece, comprada = false) =>
    piece.kind === 'pet'
      ? commit((h) => ({ ...h, pet: piece.id }))
      : !adult && piece.tags.includes('trophy') && piece.mount !== 'wall'
        ? placeTrophy(piece)
        : add(piece.id, comprada)
  const confirmBuy = async () => {
    const piece = toBuy
    if (!piece) return
    const ok = await editor.buy(piece.id)
    setToBuy(null)
    if (ok) place(piece, true)
  }
  const draft = editor.draft
  // A casa foi trocada (abrir de novo, conflito resolvido): o desfazer recomeça. Voltar para uma
  // casa de antes da troca gravaria por cima da versão mais nova.
  // biome-ignore lint/correctness/useExhaustiveDependencies: recomeça a cada troca da casa.
  useEffect(() => {
    setHistory(emptyMoradaHistory())
    setPlacing(null)
  }, [editor.generation])
  const room = draft?.rooms.find((r) => r.id === draft.roomId)
  const selected = draft?.instances.find((i) => i.id === selectedId)
  const selectedPiece = selected ? MORADA_CATALOG.pieces[selected.pieceId] : undefined
  const locked = (adult && editor.status === 'saving') || Boolean(editor.conflict)
  /** Toda mudança da casa passa por aqui: guarda o passo do desfazer e salva sozinho depois. */
  const commit = (change: (house: MoradaHouse) => MoradaHouse, key: string | null = null) => {
    if (!draft || locked) return
    const before = draft
    setHistory((h) => pushMoradaHistory(h, before, key))
    editor.update(change)
  }
  const undo = () => {
    if (!draft || locked) return
    const step = undoMoradaHistory(history, draft)
    if (!step) return
    setHistory(step.history)
    setPlacing(null)
    editor.update(() => step.house)
  }
  const redo = () => {
    if (!draft || locked) return
    const step = redoMoradaHistory(history, draft)
    if (!step) return
    setHistory(step.history)
    setPlacing(null)
    editor.update(() => step.house)
  }
  /** O alvo de onde a peça já está (o fantasma começa no lugar dela ao mover). */
  const targetOf = (house: MoradaHouse, instance: MoradaInstance): MoradaTarget | null => {
    const piece = MORADA_CATALOG.pieces[instance.pieceId]
    if (!piece || !house.instances.some((i) => i.id === instance.id)) return null
    const world = moradaInstanceWorld(house, instance.id)
    if (!world) return null
    const [x, z] = moradaInstanceCenter({ ...instance, ...world, parentId: undefined }, piece)
    if (instance.parentId && instance.slotId)
      return {
        kind: 'surface',
        parentId: instance.parentId,
        slotId: instance.slotId,
        point: [x, z],
      }
    if (piece.mount === 'wall')
      return {
        kind: 'wall',
        point: [x, z],
        height: world.position[1] + (piece.min[1] + piece.max[1]) / 2,
      }
    return { kind: 'floor', point: [x, z] }
  }
  const startPlacing = (
    pieceId: string,
    base?: MoradaInstance,
    moving = false,
    drag = false,
    trophyAfterShelf?: string,
  ) => {
    if (!draft || locked) return
    const instance: MoradaInstance = base ?? {
      id: crypto.randomUUID(),
      pieceId,
      roomId: draft.roomId,
      position: [0, 0, 0],
      rotation: 0,
    }
    sessions.current += 1
    setPlacing({
      pieceId,
      rotation: instance.rotation,
      base: instance,
      moving,
      session: sessions.current,
      drag,
      trophyAfterShelf,
    })
    setTarget(base ? targetOf(draft, base) : null)
    setStackPicker(false)
    setDropNotice(null)
    if (!adult) markGuide(1)
  }
  const placement = useMemo(
    () => (placing && draft && target ? currentMoradaPlacement(draft, placing, target) : null),
    [placing, draft, target],
  )
  /**
   * Cada peça em andamento entra na casa UMA vez: a SESSÃO dela é gasta no primeiro clique que
   * serve. Dois `pointerup` do mesmo clique (ou um Enter junto) chegam com o mesmo `placing` ainda
   * na mão, antes de a tela renderizar de novo; sem esta marca a segunda janela entrava por cima.
   * A marca é da sessão, não do id da peça: mover a MESMA peça de novo abre outra sessão (com o id
   * gasto para sempre, o segundo Mover não fazia nada; revisão de 26/11/2026).
   */
  const usedSession = useRef(0)
  /** O pouso (01/12/2026): som curto, pulinho, a lupa na peça pequena e o guia da primeira vez. */
  const landed = (instance: MoradaInstance, house: MoradaHouse, dragged = false) => {
    if (adult) return
    if (sonsLigados()) SONS.encaixe()
    setBounce((last) => ({ id: instance.id, n: (last?.n ?? 0) + 1 }))
    focusOn(instance.id, house)
    markGuide(2)
    if (dragged) markGuide(3)
  }
  /** A lupa: a câmera vai até a peça pequena (só aproxima, nunca afasta). */
  const focusOn = (id: string, house: MoradaHouse | null | undefined = draft) => {
    const instance = house?.instances.find((i) => i.id === id)
    const piece = instance ? MORADA_CATALOG.pieces[instance.pieceId] : undefined
    if (adult || !house || !instance || !isSmallMoradaPiece(piece)) return
    const world = moradaInstanceWorld(house, id)
    if (world) askZoom('focus', { target: world.position, factor: ROOM_FOCUS_ZOOM })
  }
  const confirmPlacement = (at?: MoradaTarget) => {
    if (!placing || !draft || usedSession.current === placing.session) return
    const result = at ? currentMoradaPlacement(draft, placing, at) : placement
    if (!result) return
    if (!result.valid) {
      editor.setMessage(result.reason ?? 'Aqui não dá.')
      return
    }
    usedSession.current = placing.session
    const completed = completeMoradaPlacement(draft, result, placing.trophyAfterShelf)
    const next = completed.house
    commit(() => next)
    setSelectedId(completed.selected.id)
    const piece = MORADA_CATALOG.pieces[placing.pieceId]
    landed(completed.selected, next, placing.drag)
    // Parede, janela e piso continuam na mão (como no The Sims); móvel e peça movida soltam.
    if (piece?.kind === 'construction' && !placing.moving) {
      sessions.current += 1
      setPlacing({
        ...placing,
        base: { ...placing.base, id: crypto.randomUUID() },
        session: sessions.current,
      })
    } else setPlacing(null)
  }
  /**
   * O arraste (01/12/2026): apertar numa peça e passar de 6 px abre a mesma sessão do "Mover";
   * soltar põe no último lugar que serve ou desiste (a peça fica onde estava) com o motivo perto
   * do ponteiro. As funções da janela leem as refs: o arraste dura vários renders.
   */
  const placementRef = useRef(placement)
  placementRef.current = placement
  const confirmRef = useRef(confirmPlacement)
  confirmRef.current = confirmPlacement
  const grab = (instance: MoradaInstance, pointer: { pointerId: number }) => {
    if (adult || locked || placing) return
    startPlacing(instance.pieceId, instance, true, true)
    const end = (event: PointerEvent) => {
      if (event.pointerId !== pointer.pointerId) return
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      const result = placementRef.current
      if (event.type === 'pointerup' && result?.valid) {
        confirmRef.current()
        return
      }
      setPlacing(null)
      setTarget(null)
      if (event.type === 'pointerup' && result && !result.valid) {
        const rect = stageRef.current?.getBoundingClientRect()
        setDropNotice({
          text: result.reason ?? 'Aqui não dá.',
          x: event.clientX - (rect?.left ?? 0),
          y: event.clientY - (rect?.top ?? 0),
        })
      }
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }
  useEffect(() => {
    if (!dropNotice) return
    const timer = setTimeout(() => setDropNotice(null), 2500)
    return () => clearTimeout(timer)
  }, [dropNotice])
  // O guia da primeira vez: lido no aparelho depois de montar (nada no servidor).
  useEffect(() => {
    if (adult) return
    setGuideDone(readRoomGuide(typeof localStorage === 'undefined' ? undefined : localStorage))
  }, [adult])
  const markGuide = (...steps: RoomGuideStep[]) => {
    setGuideDone((done) => {
      if (!done || steps.every((step) => done.includes(step))) return done
      const next = [...new Set([...done, ...steps])]
      writeRoomGuide(typeof localStorage === 'undefined' ? undefined : localStorage, next)
      return next
    })
  }
  const chip = adult
    ? 'sz-cos-chip'
    : 'inline-flex min-h-11 items-center justify-center gap-1 rounded-full border-2 border-border bg-card px-3 py-1.5 font-semibold text-xs hover:border-primary disabled:opacity-50'
  const input = adult
    ? 'sz-cos-chip w-full'
    : 'min-h-11 w-full rounded-full border-2 border-border bg-background px-4 text-sm'
  const select = (instance: MoradaInstance) => {
    setSelectedId(instance.id)
    setStackPicker(false)
    // Tocar numa peça do quarto (ou na lista dela) abre o ajuste dela no painel. Pôr uma peça
    // nova pela loja NÃO passa por aqui: a criança continua na loja.
    setPanel('quarto')
    focusOn(instance.id)
  }
  /**
   * O troféu tocado na loja (Kids, 01/12/2026) vai direto para a próxima vaga livre da vitrine do
   * quarto; sem vitrine, ela vem primeiro; vitrine cheia (ou troféu que não cabe nela), na mão.
   */
  const placeTrophy = (piece: MoradaPiece) => {
    if (!draft || locked) return
    const unique = moradaUniqueProblem(draft, piece.id)
    if (unique) {
      editor.setMessage(unique)
      return
    }
    const spot = nextTrophyPlacement(draft, piece.id)
    if (spot.kind === 'shelf') {
      const next = applyMoradaPlacement(draft, spot.placement)
      commit(() => next)
      setSelectedId(spot.placement.instance.id)
      landed(spot.placement.instance, next)
      markGuide(1)
      return
    }
    if (
      spot.kind === 'no-shelf' &&
      owned.has(MORADA_TROPHY_SHELF) &&
      !draft.instances.some((i) => i.pieceId === MORADA_TROPHY_SHELF)
    ) {
      startPlacing(MORADA_TROPHY_SHELF, undefined, false, false, piece.id)
      editor.setMessage('Primeiro, a vitrine. Depois o troféu vai direto para ela.')
      return
    }
    editor.setMessage(
      spot.kind === 'full'
        ? 'Este troféu não cabe na vitrine agora. Escolha outro lugar.'
        : 'Escolha onde pôr o troféu.',
    )
    startPlacing(piece.id)
  }
  const updateSelected = (change: Partial<MoradaInstance>) => {
    if (!selected || !draft || locked) return
    const next = { ...selected, ...change }
    if (!moradaFitsRoom(draft, next)) {
      editor.setMessage('A peça precisa caber dentro do quarto.')
      return
    }
    commit(
      (house) => ({
        ...house,
        instances: house.instances.map((i) => (i.id === selected.id ? next : i)),
      }),
      `ajuste:${selected.id}:${Object.keys(change).join(',')}`,
    )
  }
  const add = (pieceId: string, comprada = false) => {
    const piece = MORADA_CATALOG.pieces[pieceId]
    if (!draft || !piece || locked || !(comprada || owned.has(pieceId))) return
    const unique = moradaUniqueProblem(draft, pieceId)
    if (unique) {
      editor.setMessage(unique)
      return
    }
    if (adult) {
      const instance: MoradaInstance = {
        id: crypto.randomUUID(),
        pieceId,
        position: [0, piece.mount === 'wall' ? 1 : piece.mount === 'ceiling' ? 3 : 0, 0],
        rotation: 0,
        roomId: draft.roomId,
      }
      if (!moradaFitsRoom(draft, instance)) {
        editor.setMessage(
          'Esta peça é maior que o quarto. Ela pode ser usada numa área maior da casa.',
        )
        return
      }
      commit((h) => ({ ...h, instances: [...h.instances, instance] }))
      setSelectedId(instance.id)
      return
    }
    // Kids: a peça vem no ponteiro e cai onde a criança clicar.
    startPlacing(pieceId)
  }
  const move = (axis: number, delta: number) => {
    if (!selected || !draft) return
    if (selected.parentId) {
      // Em cima de um móvel (Kids): anda 5 cm no cômodo e continua no móvel.
      if (adult) return
      const at = targetOf(draft, selected)
      if (at?.kind !== 'surface') return
      const step = Math.sign(delta) * 0.05
      const point: [number, number] = [
        at.point[0] + (axis === 0 ? step : 0),
        at.point[1] + (axis === 2 ? step : 0),
      ]
      const result = moradaPlaceTarget(
        draft,
        selected.pieceId,
        { ...at, point },
        { base: selected },
      )
      if (!result.valid) {
        editor.setMessage(result.reason ?? 'Aqui não dá.')
        return
      }
      commit((house) => applyMoradaPlacement(house, result), `mover:${selected.id}`)
      return
    }
    const position: [number, number, number] = [...selected.position]
    position[axis] = Math.round(((position[axis] ?? 0) + delta) * 2) / 2
    updateSelected({ position })
  }
  /** A altura da peça de parede ou de teto, em passos de 10 cm (01/12/2026). */
  const changeHeight = (delta: number) => {
    if (!selected || !draft || locked) return
    if (!moradaHeightAdjustable(MORADA_CATALOG.pieces[selected.pieceId], selected)) return
    const next = withMoradaHeight(draft, selected, selected.position[1] + delta)
    if (next.position[1] === selected.position[1]) return
    commit(
      (house) => ({
        ...house,
        instances: house.instances.map((i) => (i.id === selected.id ? next : i)),
      }),
      `altura:${selected.id}`,
    )
  }
  /** A alça de altura arrastada na cena: metros desde o apertar, a partir da altura de então. */
  const heightStart = useRef<number | null>(null)
  const dragHeight = (delta: number, done: boolean) => {
    if (!selected) return
    if (heightStart.current === null) heightStart.current = selected.position[1]
    changeHeight(heightStart.current + delta - selected.position[1])
    if (done) heightStart.current = null
  }
  /** "Descer" (Kids): a peça sai de cima do móvel e cai no chão ao lado dele, não no meio. */
  const dropToFloor = () => {
    if (!selected?.parentId || !draft) return
    const parent = moradaInstanceWorld(draft, selected.parentId)
    const result = parent
      ? moradaFloorSpotNear(draft, selected.pieceId, [parent.position[0], parent.position[2]], {
          base: selected,
        })
      : null
    if (!result) {
      editor.setMessage('Não achei lugar no chão perto. Use Mover.')
      return
    }
    commit((house) => applyMoradaPlacement(house, result))
    landed(result.instance, applyMoradaPlacement(draft, result))
  }
  const rotate = () => {
    if (placing) {
      setPlacing({ ...placing, rotation: (placing.rotation + Math.PI / 2) % (Math.PI * 2) })
      return
    }
    if (!selected || !selectedPiece) return
    // Gira em volta do centro da peça (a parede girava pela ponta e saía do lugar).
    const next = moradaRotateAroundCenter(selected, selectedPiece)
    updateSelected({ rotation: next.rotation, position: next.position })
  }
  const remove = () => {
    if (!selected || !draft) return
    // A última parede com passagem não sai: o quarto ficaria sem saída.
    const problem = moradaRemoveProblem(draft, selected.id)
    if (problem) {
      editor.setMessage(problem)
      return
    }
    // Tirar janela fecha o vão (o trecho volta a parede lisa, com as cores); porta deixa a passagem.
    commit((h) => moradaRemove(h, selected.id))
    setSelectedId(null)
  }
  const duplicate = () => {
    // Troféu vale uma vez na casa (01/12/2026); em cima de um móvel, a cópia vem na mão também.
    if (!selected || !selectedPiece || isMoradaTrophyTier(selected.pieceId)) return
    if (selected.parentId && adult) return
    // A cópia é só a peça: a função do jogo (`behavior`, a geladeira que o jogo deu) não se copia.
    // Copiada, ela virava peça paga de graça e travava a edição da casa no Arquipélago.
    const { behavior: _function, ...look } = selected
    startPlacing(selected.pieceId, { ...look, id: crypto.randomUUID() })
  }
  const pasteLook = () => {
    if (!copiedLook || !selected) return
    updateSelected({ colors: copiedLook.colors, materials: copiedLook.materials })
  }
  const keyDown = (event: KeyboardEvent<HTMLElement>, fromPage = false) => {
    const target = event.target as HTMLElement
    if (locked || target.matches('input,select,textarea') || target.isContentEditable) return
    const mod = event.ctrlKey || event.metaKey
    if (mod && (event.key === 'z' || event.key === 'Z' || event.key === 'y')) {
      event.preventDefault()
      if (event.key === 'y' || event.shiftKey) redo()
      else undo()
      return
    }
    if (placing) {
      const placingActions: Record<string, () => void> = {
        r: rotate,
        R: rotate,
        Escape: () => {
          setPlacing(null)
        },
        Enter: () => confirmPlacement(),
      }
      const action = placingActions[event.key]
      if (action) {
        event.preventDefault()
        action()
      }
      return
    }
    if (!selected) return
    const actions: Record<string, () => void> = {
      ArrowLeft: () => move(0, -0.5),
      ArrowRight: () => move(0, 0.5),
      ArrowUp: () => move(2, -0.5),
      ArrowDown: () => move(2, 0.5),
      r: rotate,
      R: rotate,
      PageUp: () => changeHeight(0.1),
      PageDown: () => changeHeight(-0.1),
      // Apagar só com o foco no construtor: com o foco solto na página, um Backspace perdido
      // tirava a peça escolhida (e o salvar sozinho gravava em 1 s).
      ...(fromPage ? {} : { Delete: remove, Backspace: remove }),
      Escape: () => setSelectedId(null),
    }
    const action = actions[event.key]
    if (action) {
      event.preventDefault()
      action()
    }
  }
  // O foco costuma ficar na página (o clique no quarto 3D não foca nada): as teclas do modo
  // construção também valem com o foco no corpo da página.
  const keyRef = useRef(keyDown)
  keyRef.current = keyDown
  useEffect(() => {
    if (adult) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      // A seção já trata as teclas dela; fora dela (o corpo da página, um botão da barra) também vale.
      if (target?.closest('section[aria-label]') || target?.matches?.('input,select,textarea'))
        return
      keyRef.current(event as unknown as KeyboardEvent<HTMLElement>, true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [adult])
  const applyLighting = (lighting: NonNullable<MoradaRoom['lighting']>) =>
    commit((house) => ({
      ...house,
      rooms: house.rooms.map((r) => (r.id === house.roomId ? { ...r, lighting } : r)),
    }))
  const applySurface = (kind: 'piso' | 'parede', value: { texture?: string; color?: string }) =>
    commit((house) => ({
      ...house,
      instances: house.instances.map((instance) => {
        if (instance.roomId !== house.roomId || instance.parentId) return instance
        const model = MORADA_CATALOG.pieces[instance.pieceId]
        if (!model) return instance
        const names =
          kind === 'piso'
            ? model.materials.filter((m) => m.name === 'piso').map((m) => m.name)
            : model.materials
                .filter((m) => m.name === 'face_a' || m.name === 'face_b')
                .map((m) => m.name)
        if (!names.length) return instance
        return {
          ...instance,
          materials: {
            ...instance.materials,
            ...Object.fromEntries(names.map((name) => [name, value])),
          },
        }
      }),
    }))
  const applyTheme = (id: string) => {
    const theme = THEME_PRESETS[id]
    if (!theme) return
    commit((house) => ({
      ...house,
      rooms: house.rooms.map((r) =>
        r.id === house.roomId ? { ...r, lighting: theme.lighting as MoradaRoom['lighting'] } : r,
      ),
      instances: house.instances.map((instance) => {
        if (instance.roomId !== house.roomId) return instance
        const model = MORADA_CATALOG.pieces[instance.pieceId]
        if (!model) return instance
        const materials = { ...instance.materials }
        for (const m of model.materials) {
          if (m.name === 'face_a') materials[m.name] = { color: theme.wallColors.left }
          if (m.name === 'face_b') materials[m.name] = { color: theme.wallColors.right }
          if (m.name === 'piso')
            materials[m.name] = {
              texture:
                theme.floor === 'piso-madeira-escura'
                  ? 'madeira_nogueira'
                  : theme.floor === 'piso-ladrilho'
                    ? 'mosaico_cinza'
                    : 'madeira_clara',
            }
        }
        return { ...instance, materials }
      }),
    }))
  }
  // Para pôr um troféu, a estante de troféus vem primeiro (destacada); as outras superfícies
  // continuam valendo, como no quarto antigo.
  const surfaces = (draft && selected ? moradaSurfaceOptions(draft, selected) : []).sort(
    (a, b) =>
      Number(b.parent.pieceId === MORADA_TROPHY_SHELF) -
      Number(a.parent.pieceId === MORADA_TROPHY_SHELF),
  )
  const trophyOnShelf = Boolean(selected && isMoradaTrophyTier(selected.pieceId))
  const filtered = pieces.filter(
    (p) =>
      matchesTab(p, tab) &&
      // Peça só do adulto (as de cassino) não aparece no Kids, a não ser que já seja dela.
      (adult || !isMoradaAdultOnly(p.id) || ownedFromServer.has(p.id)) &&
      // Kids (01/12/2026): miudezas (< 5 cm) fora, menos as dela; os filtros da loja.
      (adult || !hiddenFromKidsShop(p, draft ?? undefined, ownedFromServer)) &&
      (adult || !FILTER_TABS.has(tab) || matchesMoradaShopFilter(p, shopFilter)) &&
      p.label.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')),
  )
  /** O ladrilho Kids (01/12/2026): o tamanho da peça e, no troféu, se já está no quarto. */
  const kidsTile = (piece: MoradaPiece) => {
    const price = moradaPrice(piece.id)
    const mine = owned.has(piece.id)
    const forSale = !mine && price.tier === 'coins'
    const size = moradaSize(piece)
    const trophy = draft ? trophyTileState(draft, piece.id, mine) : null
    const inRoom = trophy === 'inRoom'
    const elsewhere = trophy === 'otherRoom'
    return (
      <button
        key={piece.id}
        type="button"
        disabled={locked || elsewhere || (!mine && !forSale) || Boolean(editor.buying)}
        aria-pressed={piece.kind === 'pet' ? draft?.pet === piece.id : undefined}
        className="flex min-w-0 flex-col items-center gap-1 rounded-2xl border-2 border-border p-2 text-xs transition-colors hover:border-primary disabled:opacity-60"
        onClick={() => {
          if (inRoom) {
            const placed = draft ? moradaTrophyInstance(draft, piece.id) : undefined
            if (placed) select(placed)
            return
          }
          if (forSale) setToBuy(piece)
          else place(piece)
        }}
      >
        <span className="relative grid size-14 place-items-end justify-items-center">
          <RoomShopThumbnail
            src={moradaFileUrl(piece.thumb)}
            className={`${THUMB_BY_SIZE[size.classe]} object-contain`}
          />
          <span aria-hidden="true" className="h-0.5 w-12 rounded-full bg-border" />
        </span>
        <span className="max-w-full truncate font-semibold" title={piece.label}>
          {piece.label}
        </span>
        {inRoom ? (
          <span className="rounded-full bg-(--kids-lime-tint) px-2 font-bold">No quarto ✓</span>
        ) : elsewhere ? (
          <span className="text-muted-foreground">Está em outro cômodo</span>
        ) : forSale ? (
          <span className="font-bold text-(--sz-hot)">
            <Lock className="inline size-3" aria-hidden="true" /> 🪙 {price.price}
            <span className="sr-only"> moedas</span>
          </span>
        ) : !mine ? (
          <span className="text-muted-foreground">
            <Lock className="inline size-3" /> {moradaTrophyHint(piece.id, adult, trophyHints)}
          </span>
        ) : piece.kind !== 'pet' ? (
          <span className="rounded-full bg-primary/10 px-2 font-bold text-primary">
            {size.classe} · {size.cm} cm
          </span>
        ) : null}
      </button>
    )
  }
  const tile = (piece: MoradaPiece) => {
    if (!adult) return kidsTile(piece)
    const price = moradaPrice(piece.id)
    const mine = owned.has(piece.id)
    const forSale = !mine && price.tier === 'coins'
    return (
      <button
        key={piece.id}
        type="button"
        // Troféu não conquistado fica travado; peça paga abre a compra.
        disabled={locked || (!mine && !forSale) || Boolean(editor.buying)}
        aria-pressed={piece.kind === 'pet' ? draft?.pet === piece.id : undefined}
        className={
          adult
            ? 'sz-cos-tile'
            : 'flex min-w-0 flex-col items-center gap-1 rounded-2xl border-2 border-border p-2 text-xs transition-colors hover:border-primary disabled:opacity-60'
        }
        onClick={() => (forSale ? setToBuy(piece) : place(piece))}
      >
        <RoomShopThumbnail
          src={moradaFileUrl(piece.thumb)}
          className={adult ? 'sz-cos-tile-thumb' : 'size-14 object-contain'}
        />
        <span
          className={adult ? 'sz-cos-tile-name' : 'max-w-full truncate font-semibold'}
          title={piece.label}
        >
          {piece.label}
        </span>
        {forSale ? (
          <span className={adult ? 'sz-cos-tile-name' : 'font-bold text-(--sz-hot)'}>
            <Lock className="inline size-3" aria-hidden="true" />{' '}
            {adult ? adultPrice(price.price) : `🪙 ${price.price}`}
            {adult ? null : <span className="sr-only"> moedas</span>}
          </span>
        ) : !mine ? (
          <span className="text-muted-foreground">
            <Lock className="inline size-3" /> {moradaTrophyHint(piece.id, adult, trophyHints)}
          </span>
        ) : null}
      </button>
    )
  }
  const notice = (
    <>
      {toBuy && adult ? (
        <div role="status" className="sz-cos-buybar">
          <p>
            <strong>{toBuy.label}</strong>
          </p>
          <div className="sz-cos-buybar-actions">
            <button
              type="button"
              className="sz-cos-buybar-quiet"
              disabled={Boolean(editor.buying)}
              onClick={() => setToBuy(null)}
            >
              Agora não
            </button>
            <button
              type="button"
              className="sz-cos-buybar-main"
              disabled={Boolean(editor.buying)}
              onClick={() => void confirmBuy()}
            >
              {adultUnlock(moradaPrice(toBuy.id).price)}
            </button>
          </div>
        </div>
      ) : toBuy ? (
        <div role="status" className="space-y-2 rounded-2xl bg-(--kids-lime-tint) px-4 py-3">
          <p className="font-semibold text-sm">
            Comprar {toBuy.label} por 🪙 {moradaPrice(toBuy.id).price} moedas?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={chip}
              disabled={Boolean(editor.buying)}
              onClick={() => void confirmBuy()}
            >
              {editor.buying ? <Loader2 className="size-4 animate-spin" /> : null} Comprar
            </button>
            <button
              type="button"
              className={chip}
              disabled={Boolean(editor.buying)}
              onClick={() => setToBuy(null)}
            >
              Agora não
            </button>
          </div>
        </div>
      ) : null}
      {editor.message ? (
        <p
          role="status"
          className={
            adult
              ? 'sz-cos-hint'
              : 'rounded-2xl bg-(--kids-lime-tint) px-4 py-2 font-semibold text-sm'
          }
        >
          {editor.message}
        </p>
      ) : null}
      {editor.conflict ? (
        <div
          role="alert"
          className={
            adult ? 'sz-cos-buybar' : 'space-y-2 rounded-2xl bg-(--kids-lime-tint) px-4 py-3'
          }
        >
          <p>Sua casa mudou em outro lugar. Seu arranjo continua guardado aqui.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip} onClick={() => editor.resolveConflict(false)}>
              Abrir versão mais recente
            </button>
            <button type="button" className={chip} onClick={() => editor.resolveConflict(true)}>
              Manter meu arranjo do quarto
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
  const stage =
    draft && room ? (
      <div
        className={
          adult
            ? 'relative aspect-[3/2] w-full overflow-hidden rounded-2xl border-2 border-border bg-muted sz-cos-room-canvas'
            : 'relative aspect-[3/2] w-full overflow-hidden rounded-2xl border-2 border-border bg-muted @min-[45rem]/quarto:aspect-auto @min-[45rem]/quarto:h-full'
        }
        ref={stageRef}
      >
        <Scene
          house={draft}
          selectedId={placing ? null : selectedId}
          onSelect={placing ? undefined : select}
          onMove={
            placing || !adult
              ? undefined
              : (instance, position) => {
                  if (!draft || locked) return
                  const next = { ...instance, position }
                  if (moradaFitsRoom(draft, next))
                    commit(
                      (house) => ({
                        ...house,
                        instances: house.instances.map((i) => (i.id === instance.id ? next : i)),
                      }),
                      `mover:${instance.id}`,
                    )
                }
          }
          onGrab={adult || placing ? undefined : grab}
          placement={placement}
          placingPieceId={placing?.pieceId}
          placingExclude={placing?.moving ? placing.base.id : undefined}
          target={target}
          onTarget={placing ? setTarget : undefined}
          // O toque de pôr; no arraste quem põe é o soltar (a janela escuta).
          onTap={placing && !placing.drag ? (at) => confirmPlacement(at) : undefined}
          hint={
            adult || !placing
              ? null
              : moradaDropHint(placement, target, Boolean(placing.drag), MORADA_CATALOG, draft)
          }
          bounce={bounce}
          onHeightDrag={adult ? undefined : dragHeight}
          wallsMode={adult ? undefined : wallsMode}
          showGrid={adult ? true : gridOnlyWhenPlacing ? Boolean(placing) : showGrid}
          cutaway={cutaway}
          zoomable={!adult}
          zoom={zoomRequest}
          onZoomChange={setZoomFactor}
          photo={adult ? undefined : photoRef}
          className="absolute inset-0 size-full"
        />
        {adult && avatarPhotoUrl ? (
          <img
            src={avatarPhotoUrl}
            alt="Meu avatar"
            className="pointer-events-none absolute bottom-2 left-2 w-[16%] max-w-36"
          />
        ) : null}
      </div>
    ) : (
      <div
        className={
          adult
            ? 'sz-cos-room-placeholder'
            : 'grid aspect-[3/2] h-full place-items-center rounded-2xl border-2 border-border bg-muted'
        }
      >
        {editor.status === 'error' ? (
          <div className="flex flex-col items-center gap-3">
            <p>Não consegui carregar seu quarto.</p>
            <button type="button" onClick={() => void editor.load()} className={chip}>
              <RefreshCw className="size-4" /> Tentar de novo
            </button>
          </div>
        ) : adult ? (
          <>
            <Loader2 aria-hidden="true" className="sz-cos-spin" />
            <span>Carregando espaço…</span>
          </>
        ) : (
          <EsperaDaFaixa ferramenta="quarto" lugar="parte" />
        )}
      </div>
    )
  const actions = selected ? (
    <div className={adult ? 'sz-cos-room-tools' : 'absolute top-2 right-2 flex gap-2'}>
      <button
        type="button"
        disabled={locked}
        className={
          adult
            ? 'sz-cos-tool'
            : 'inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-3 py-2.5 font-bold text-primary-foreground text-xs shadow'
        }
        onClick={() =>
          selected.parentId
            ? adult
              ? updateSelected({ parentId: undefined, slotId: undefined, position: [0, 0, 0] })
              : dropToFloor()
            : setStackPicker(!stackPicker)
        }
      >
        {selected.parentId ? (
          <>
            <ArrowDownToLine className="size-3.5" /> Descer
          </>
        ) : (
          <>
            <ArrowUpToLine className="size-3.5" /> Em cima…
          </>
        )}
      </button>
      <button
        type="button"
        disabled={locked}
        className={
          adult
            ? 'sz-cos-tool'
            : 'inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-3 py-2.5 font-bold text-primary-foreground text-xs shadow'
        }
        onClick={rotate}
      >
        <RotateCw className="size-3.5" /> Girar
      </button>
      {adult ? null : (
        <>
          {moradaHeightAdjustable(selectedPiece, selected) ? (
            <>
              <button
                type="button"
                disabled={locked}
                aria-label="Mais alto"
                title="Mais alto (PageUp)"
                className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-3 py-2.5 font-bold text-primary-foreground text-xs shadow"
                onClick={() => changeHeight(0.1)}
              >
                <ArrowUp className="size-3.5" /> Mais alto
              </button>
              <button
                type="button"
                disabled={locked}
                aria-label="Mais baixo"
                title="Mais baixo (PageDown)"
                className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-3 py-2.5 font-bold text-primary-foreground text-xs shadow"
                onClick={() => changeHeight(-0.1)}
              >
                <ArrowDown className="size-3.5" /> Mais baixo
              </button>
            </>
          ) : null}
          <button
            type="button"
            disabled={locked}
            className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-3 py-2.5 font-bold text-primary-foreground text-xs shadow"
            onClick={() => startPlacing(selected.pieceId, selected, true)}
          >
            <Move className="size-3.5" /> Mover
          </button>
          {isMoradaTrophyTier(selected.pieceId) ? null : (
            <button
              type="button"
              disabled={locked}
              className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-3 py-2.5 font-bold text-primary-foreground text-xs shadow"
              onClick={duplicate}
            >
              <Copy className="size-3.5" /> Duplicar
            </button>
          )}
          <button
            type="button"
            disabled={locked}
            aria-pressed={Boolean(copiedLook)}
            className="inline-flex min-h-11 items-center gap-1 rounded-full bg-card px-3 py-2.5 font-bold text-foreground text-xs shadow"
            onClick={() =>
              copiedLook
                ? pasteLook()
                : setCopiedLook({ colors: selected.colors, materials: selected.materials })
            }
          >
            <Pipette className="size-3.5" /> {copiedLook ? 'Colar cores' : 'Copiar cores'}
          </button>
        </>
      )}
      <button
        type="button"
        disabled={locked}
        className={
          adult
            ? 'sz-cos-tool'
            : 'inline-flex min-h-11 items-center gap-1 rounded-full bg-(--sz-hot) px-3 py-2.5 font-bold text-(--sz-hot-fg) text-xs shadow'
        }
        onClick={remove}
      >
        <Trash2 className="size-3.5" /> Tirar
      </button>
    </div>
  ) : null
  /** "Colocar em cima de:", aberto pelo botão "Em cima…" da peça escolhida. */
  const stackPanel =
    stackPicker && selected ? (
      <div
        className={
          adult
            ? 'sz-cos-room-stack'
            : 'flex flex-wrap gap-2 rounded-2xl bg-(--kids-lime-tint) px-4 py-2.5'
        }
      >
        <span className="text-sm">Colocar em cima de:</span>
        {surfaces.map(({ parent, slot, placement: spot }) => (
          <button
            type="button"
            key={`${parent.id}:${slot.id}`}
            className={
              trophyOnShelf && parent.pieceId === MORADA_TROPHY_SHELF
                ? `${chip} border-primary bg-primary/10`
                : chip
            }
            onClick={() => {
              // O primeiro lugar livre (vários por encaixe desde 01/12/2026), não o centro.
              const next = draft ? applyMoradaPlacement(draft, spot) : null
              if (next) {
                commit(() => next)
                landed(spot.instance, next)
              }
              setStackPicker(false)
            }}
          >
            {adult ? null : (
              <img
                src={moradaFileUrl(MORADA_CATALOG.pieces[parent.pieceId]?.thumb ?? '')}
                alt=""
                className="size-6 object-contain"
              />
            )}
            {parent.pieceId === MORADA_TROPHY_SHELF ? '🏆 ' : ''}
            {MORADA_CATALOG.pieces[parent.pieceId]?.label}
          </button>
        ))}
        {!surfaces.length ? (
          <p className="text-sm">Não há um espaço livre que caiba esta peça.</p>
        ) : null}
      </div>
    ) : null
  /** O ajuste fino da peça escolhida: andar meio passo, cores e texturas. */
  const adjustFields =
    selected && selectedPiece ? (
      <fieldset disabled={locked} className={adult ? 'mt-3 space-y-3' : 'space-y-3'}>
        <div className="flex flex-wrap gap-2">
          {/* Kids (01/12/2026): a altura saiu daqui (móvel de chão fica no chão; parede e teto
              têm "Mais alto" e "Mais baixo" junto da peça), e a peça em cima de um móvel anda
              5 cm nele. */}
          {[
            ['Esquerda', 0, -0.5],
            ['Direita', 0, 0.5],
            ['Fundo', 2, -0.5],
            ['Frente', 2, 0.5],
            ...(adult
              ? [
                  ['Subir', 1, 0.5],
                  ['Descer', 1, -0.5],
                ]
              : []),
          ].map(([label, axis, delta]) => (
            <button
              type="button"
              key={label}
              className={chip}
              disabled={adult && Boolean(selected.parentId)}
              onClick={() => move(Number(axis), Number(delta))}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          {selectedPiece.colors.map((name) => (
            <label key={name} className="flex min-h-11 items-center gap-2 text-sm">
              {name.replaceAll('_', ' ')}
              <input
                type="color"
                aria-label={`Cor ${name}`}
                value={selected.colors?.[name] ?? MORADA_CATALOG.palette[name]?.hex ?? '#ffffff'}
                onChange={(event) =>
                  updateSelected({ colors: { ...selected.colors, [name]: event.target.value } })
                }
              />
            </label>
          ))}
        </div>
        {selectedPiece.materials
          .filter((m) => m.name !== 'atlas')
          .map((m) => (
            <div key={m.name} className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm">
                {MATERIAL_LABELS[m.name] ?? m.name.replaceAll('_', ' ')}
                <input
                  type="color"
                  value={selected.materials?.[m.name]?.color ?? '#ffffff'}
                  onChange={(e) =>
                    updateSelected({
                      materials: { ...selected.materials, [m.name]: { color: e.target.value } },
                    })
                  }
                />
              </label>
              <select
                aria-label={`Textura ${MATERIAL_LABELS[m.name] ?? m.name}`}
                className={input}
                value={selected.materials?.[m.name]?.texture ?? ''}
                onChange={(e) =>
                  updateSelected({
                    materials: {
                      ...selected.materials,
                      [m.name]: e.target.value ? { texture: e.target.value } : {},
                    },
                  })
                }
              >
                <option value="">Textura original</option>
                {Object.values(MORADA_CATALOG.textures).map((texture) => (
                  <option key={texture.id} value={texture.id}>
                    {texture.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        <button
          type="button"
          className={chip}
          onClick={() => updateSelected({ colors: undefined, materials: undefined })}
        >
          Restaurar cores e texturas
        </button>
      </fieldset>
    ) : null
  const extras = (
    <div className="space-y-2">
      {stackPanel}
      {adjustFields && selectedPiece ? (
        <details
          className={adult ? 'sz-cos-room-stack' : 'rounded-2xl border-2 border-border bg-card p-3'}
        >
          <summary className="cursor-pointer font-semibold text-sm">
            Ajustar {selectedPiece.label}
          </summary>
          {adjustFields}
        </details>
      ) : null}
      <label className="flex min-h-11 items-center gap-2 text-muted-foreground text-xs">
        <input type="checkbox" checked={!cutaway} onChange={(e) => setCutaway(!e.target.checked)} />
        Mostrar todas as paredes
      </label>
    </div>
  )
  // Kids (26/11/2026): o zoom e as paredes moram POR CIMA do quarto, no canto de baixo. Os botões
  // não roubam o foco (as setas continuam movendo a peça escolhida).
  const keepFocus = (event: { preventDefault(): void }) => event.preventDefault()
  const toolButton =
    'inline-flex size-11 items-center justify-center rounded-full border-2 border-border bg-card text-foreground shadow-md transition-colors hover:border-primary disabled:opacity-50'
  const WALLS: { id: RoomWallsMode; label: string; icon: typeof BrickWall }[] = [
    { id: 'up', label: 'Paredes de pé', icon: BrickWall },
    { id: 'cut', label: 'Paredes da frente cortadas', icon: Scissors },
    { id: 'down', label: 'Paredes baixas', icon: ArrowDownToLine },
  ]
  const placingPiece = placing ? MORADA_CATALOG.pieces[placing.pieceId] : undefined
  /** O zoom dos botões mira a peça escolhida (01/12/2026). */
  const selectedWorld =
    !adult && selected && draft ? moradaInstanceWorld(draft, selected.id)?.position : undefined
  const guideStep = !adult && guideDone ? nextRoomGuideStep(guideDone) : null
  const stageTools = adult ? null : (
    <>
      {guideStep ? (
        <div
          role="status"
          className="absolute bottom-16 left-1/2 flex w-[min(24rem,calc(100%-1rem))] -translate-x-1/2 items-center gap-3 rounded-2xl border-2 border-border bg-card px-3 py-2 shadow-lg"
        >
          <KidsMascot className="size-12 shrink-0" />
          <p className="min-w-0 flex-1 font-semibold text-sm">
            {ROOM_GUIDE_TEXT[guideStep].text}
            <span className="block font-normal text-muted-foreground text-xs">
              {ROOM_GUIDE_TEXT[guideStep].detail}
            </span>
          </p>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => markGuide(1, 2, 3)}
            className="min-h-11 shrink-0 rounded-full px-3 font-bold text-muted-foreground text-xs hover:text-foreground"
          >
            Pular
          </button>
        </div>
      ) : null}
      {dropNotice ? (
        <div
          role="status"
          className="pointer-events-none absolute z-10 max-w-60 -translate-x-1/2 -translate-y-full rounded-full bg-(--sz-hot) px-3 py-1.5 text-center font-bold text-(--sz-hot-fg) text-xs shadow-md"
          style={{ left: dropNotice.x, top: dropNotice.y - 12 }}
        >
          {dropNotice.text}
        </div>
      ) : null}
      <div
        role="group"
        aria-label="Desfazer e refazer"
        className="absolute top-2 left-2 flex gap-2"
      >
        <button
          type="button"
          aria-label="Desfazer"
          title="Desfazer (Ctrl+Z)"
          disabled={!history.past.length || locked}
          onMouseDown={keepFocus}
          onClick={undo}
          className={toolButton}
        >
          <Undo2 className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Refazer"
          title="Refazer (Ctrl+Shift+Z)"
          disabled={!history.future.length || locked}
          onMouseDown={keepFocus}
          onClick={redo}
          className={toolButton}
        >
          <Redo2 className="size-5" aria-hidden="true" />
        </button>
      </div>
      {placing && placingPiece ? (
        <div
          role="status"
          className={`absolute top-2 left-1/2 max-w-[calc(100%-14rem)] -translate-x-1/2 rounded-full px-4 py-2 text-center font-bold text-sm shadow-md ${placement && !placement.valid ? 'bg-(--sz-hot) text-(--sz-hot-fg)' : 'bg-card text-foreground'}`}
        >
          {placement && !placement.valid
            ? placement.reason
            : placement?.replace
              ? `Clique para pôr ${placingPiece.label.toLocaleLowerCase('pt-BR')}: a parede ganha o vão`
              : `Clique para pôr · R gira · Esc cancela`}
        </div>
      ) : null}
      <div className="absolute bottom-2 left-2 flex gap-2">
        <div
          role="group"
          aria-label="Paredes"
          className="flex gap-1 rounded-full border-2 border-border bg-card p-1 shadow-md"
        >
          {WALLS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={wallsMode === id}
              aria-label={label}
              title={label}
              onMouseDown={keepFocus}
              onClick={() => {
                setWallsMode(id)
                setCutaway(id !== 'up')
              }}
              className={`inline-flex size-9 items-center justify-center rounded-full ${wallsMode === id ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`}
            >
              <Icon className="size-4" aria-hidden="true" />
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={showGrid}
          aria-label="Mostrar a grade"
          title="Mostrar a grade"
          onMouseDown={keepFocus}
          onClick={() => setShowGrid((value) => !value)}
          className={`${toolButton} ${showGrid ? 'border-primary bg-primary/10' : ''}`}
        >
          <Grid3x3 className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div
        role="group"
        aria-label="Zoom do quarto"
        className="absolute right-2 bottom-2 flex gap-2 @min-[45rem]/quarto:flex-col"
      >
        <button
          type="button"
          aria-label="Aproximar"
          title="Aproximar"
          disabled={zoomFactor >= ROOM_ZOOM_MAX - 0.01}
          onMouseDown={keepFocus}
          onClick={() => askZoom('in', { target: selectedWorld })}
          className={toolButton}
        >
          <ZoomIn className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Afastar"
          title="Afastar"
          disabled={zoomFactor <= 1.01}
          onMouseDown={keepFocus}
          onClick={() => askZoom('out', { target: selectedWorld })}
          className={toolButton}
        >
          <ZoomOut className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Ver o quarto todo"
          title="Ver o quarto todo"
          onMouseDown={keepFocus}
          onClick={() => askZoom('reset')}
          className={toolButton}
        >
          <Scan className="size-5" aria-hidden="true" />
        </button>
      </div>
    </>
  )
  const avatar =
    !adult && avatarPhotoUrl ? (
      <img
        src={avatarPhotoUrl}
        alt="Meu avatar"
        className="size-11 shrink-0 rounded-full border-2 border-border bg-card object-cover object-top shadow-md"
      />
    ) : null
  // A tira original lista os objetos decorados. Pisos e paredes têm suas próprias
  // abas e não devem ocupar a tira nem empurrar a bandeja para baixo no celular.
  const placed =
    draft?.instances.filter(
      (i) => i.roomId === draft.roomId && MORADA_CATALOG.pieces[i.pieceId]?.kind !== 'construction',
    ) ?? []
  const chips = placed.map((instance) => (
    <button
      type="button"
      key={instance.id}
      aria-pressed={instance.id === selectedId}
      className={
        adult
          ? 'sz-cos-chip'
          : `inline-flex min-h-11 items-center gap-1 rounded-full border-2 px-3 py-1.5 font-semibold text-xs ${instance.id === selectedId ? 'border-primary bg-primary/10' : 'border-border'}`
      }
      onClick={() => select(instance)}
    >
      {adult ? null : (
        <img
          src={moradaFileUrl(MORADA_CATALOG.pieces[instance.pieceId]?.thumb ?? '')}
          alt=""
          loading="lazy"
          className="size-6 object-contain"
        />
      )}
      {MORADA_CATALOG.pieces[instance.pieceId]?.label ?? 'Peça'}
    </button>
  ))
  const buildPieces = pieces.filter(
    (p) =>
      moradaBuildType(p) === buildType &&
      p.label.toLocaleLowerCase('pt-BR').includes(buildQuery.toLocaleLowerCase('pt-BR')),
  )
  const build = adult ? null : (
    <fieldset disabled={locked} className="space-y-3">
      <legend className="sr-only">Construir</legend>
      <div role="group" aria-label="Tipos de construção" className="grid grid-cols-3 gap-1.5">
        {MORADA_BUILD_TYPES.map((type) => (
          <button
            key={type.id}
            type="button"
            aria-pressed={buildType === type.id}
            onClick={() => {
              setBuildType(type.id)
              setBuildQuery('')
            }}
            className={`min-h-11 rounded-2xl border-2 px-2 font-semibold text-xs ${buildType === type.id ? 'border-primary bg-primary/10' : 'border-border'}`}
          >
            {type.label}
          </button>
        ))}
      </div>
      {buildType === 'paredes' ? (
        <div className="flex flex-wrap gap-2">
          {ROOM_WALL_PALETTE.map((color) => (
            <button
              key={color.hex}
              type="button"
              className="min-h-11 min-w-11 rounded-full border-2 border-border"
              aria-label={`Pintar parede de ${color.labelPt}`}
              style={{ background: color.hex }}
              onClick={() => applySurface('parede', { color: color.hex })}
            />
          ))}
        </div>
      ) : null}
      <input
        type="search"
        aria-label="Buscar na construção"
        placeholder="Buscar"
        className={input}
        value={buildQuery}
        onChange={(e) => setBuildQuery(e.target.value)}
      />
      <div className="grid grid-cols-3 gap-2 @min-[20rem]/bandeja:grid-cols-4">
        {buildPieces.slice(0, 60).map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={placing?.pieceId === p.id && !placing.moving}
            onClick={() => startPlacing(p.id)}
            className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl border-2 p-2 text-xs transition-colors hover:border-primary ${placing?.pieceId === p.id && !placing.moving ? 'border-primary bg-primary/10' : 'border-border'}`}
          >
            <img
              src={moradaFileUrl(p.thumb)}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-14 object-contain"
            />
            <span className="max-w-full truncate font-semibold" title={p.label}>
              {p.label}
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  )
  const textures = Object.values(MORADA_CATALOG.textures).filter(
    (texture) => texture.kind === (tab === 'piso' ? 'piso' : 'parede'),
  )
  const tray = (
    <fieldset disabled={locked} className="space-y-3">
      <legend className="sr-only">Itens do quarto</legend>
      {tab === 'clima' ? (
        <div className={adult ? 'sz-cos-tiles' : 'grid grid-cols-2 gap-2'}>
          {Object.entries(LIGHTING_PRESETS).map(([id, preset]) => (
            <button
              key={id}
              type="button"
              className={chip}
              aria-pressed={(room?.lighting ?? 'dia') === id}
              onClick={() => applyLighting(id as NonNullable<MoradaRoom['lighting']>)}
            >
              <span
                className="mr-2 size-5 rounded-full"
                style={{ background: preset.background }}
              />
              {preset.labelPt}
            </button>
          ))}
        </div>
      ) : tab === 'tema' ? (
        <div className={adult ? 'sz-cos-tiles' : 'grid grid-cols-2 gap-2'}>
          {Object.entries(ROOM_THEME_INFO).map(([id, info]) => (
            <button key={id} type="button" className={chip} onClick={() => applyTheme(id)}>
              {info.labelPt}
            </button>
          ))}
        </div>
      ) : (
        <>
          {tab === 'parede' ? (
            <div className="flex flex-wrap gap-2">
              {ROOM_WALL_PALETTE.map((color) => (
                <button
                  key={color.hex}
                  type="button"
                  className="min-h-11 min-w-11 rounded-full border-2 border-border"
                  aria-label={`Pintar parede de ${color.labelPt}`}
                  style={{ background: color.hex }}
                  onClick={() => applySurface('parede', { color: color.hex })}
                />
              ))}
            </div>
          ) : null}
          {tab === 'piso' || tab === 'parede' ? (
            <details>
              <summary className="cursor-pointer font-semibold text-sm">Texturas</summary>
              <div className={adult ? 'sz-cos-tiles' : 'mt-2 grid grid-cols-4 gap-2'}>
                {textures.map((texture) => (
                  <button
                    type="button"
                    className={
                      adult
                        ? 'sz-cos-tile'
                        : 'flex flex-col items-center gap-1 rounded-2xl border-2 border-border p-2 text-xs hover:border-primary'
                    }
                    key={texture.id}
                    onClick={() =>
                      applySurface(tab === 'piso' ? 'piso' : 'parede', { texture: texture.id })
                    }
                  >
                    <img
                      src={moradaFileUrl(texture.file)}
                      alt=""
                      loading="lazy"
                      className="size-14 rounded-lg object-cover"
                    />
                    <span>{texture.label}</span>
                  </button>
                ))}
              </div>
            </details>
          ) : null}
          <input
            type="search"
            aria-label="Buscar peça"
            placeholder="Buscar peça"
            className={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(0)
            }}
          />
          {!adult && FILTER_TABS.has(tab) ? (
            <div role="group" aria-label="Filtros da loja" className="flex flex-wrap gap-1.5">
              {MORADA_SHOP_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={shopFilter === f.id}
                  className={`min-h-9 rounded-full border-2 px-3 font-semibold text-xs ${shopFilter === f.id ? 'border-primary bg-primary/10' : 'border-border'}`}
                  onClick={() => {
                    setShopFilter(f.id)
                    setPage(0)
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          ) : null}
          {tab === 'bichinho' ? (
            <button
              type="button"
              className={chip}
              aria-pressed={!draft?.pet}
              onClick={() => commit((h) => ({ ...h, pet: null }))}
            >
              Sem bichinho
            </button>
          ) : null}
          <div
            className={
              adult ? 'sz-cos-tiles' : 'grid grid-cols-4 gap-2 @min-[36rem]/bandeja:grid-cols-6'
            }
          >
            {filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(tile)}
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              className={chip}
              disabled={!page}
              onClick={() => setPage((p) => p - 1)}
            >
              Anterior
            </button>
            <span className="text-muted-foreground text-xs">
              {filtered.length ? page + 1 : 0} / {Math.ceil(filtered.length / PAGE_SIZE)}
            </span>
            <button
              type="button"
              className={chip}
              disabled={(page + 1) * PAGE_SIZE >= filtered.length}
              onClick={() => setPage((p) => p + 1)}
            >
              Próxima
            </button>
          </div>
        </>
      )}
    </fieldset>
  )
  /** A tela que desenha tudo (o Explorador): os mesmos dados e gestos das peças acima. */
  const controls: MoradaRoomControls | undefined = adult ? undefined : makeControls()
  function makeControls(): MoradaRoomControls {
    const nomesDaCor = selectedPiece ? coresQueMudam(selectedPiece.colors) : []
    const corAgora = nomesDaCor[0]
    const aqui = new Set(placed.map((i) => i.pieceId))
    const naLoja = (piece: MoradaPiece): PecaDaLoja => {
      const price = moradaPrice(piece.id)
      const mine = owned.has(piece.id)
      const trophy = draft ? trophyTileState(draft, piece.id, mine) : null
      return {
        id: piece.id,
        nome: nomeDaPeca(piece.label),
        figura: moradaFileUrl(piece.thumb),
        situacao:
          trophy === 'otherRoom'
            ? 'outro'
            : mine
              ? 'minha'
              : price.tier === 'coins'
                ? 'preco'
                : 'presa',
        preco: price.tier === 'coins' ? price.price : 0,
        dica: mine ? '' : moradaTrophyHint(piece.id, false, trophyHints),
        usando: piece.kind === 'pet' ? draft?.pet === piece.id : aqui.has(piece.id),
      }
    }
    const revestimento = (names: string[]) => {
      for (const i of draft?.instances ?? []) {
        if (i.roomId !== draft?.roomId) continue
        for (const name of names) if (i.materials?.[name]) return i.materials[name] ?? null
      }
      return null
    }
    const figuraDaCasa = (house: MoradaHouse) => (
      <Scene house={house} staticView showGrid={false} className="absolute inset-0 size-full" />
    )
    return {
      carga: draft ? 'ready' : editor.status === 'error' ? 'error' : 'loading',
      abrirDeNovo: () => void editor.load(),
      porGravar: editor.dirty,
      recado: editor.message,
      limparRecado: () => editor.setMessage(''),
      naoCoube: dropNotice?.text ?? null,
      versoes:
        editor.conflict && draft
          ? {
              nova: figuraDaCasa(editor.conflict.house),
              daqui: figuraDaCasa(draft),
              escolher: (manterDaqui) => {
                editor.resolveConflict(manterDaqui)
                // A frase do editor manda "salvar novamente"; aqui o quarto se guarda sozinho.
                editor.setMessage('')
              },
            }
          : null,
      naMao:
        placing && placingPiece
          ? {
              nome: nomeDaPeca(placingPiece.label),
              onde: placingPiece.mount,
              problema: placement && !placement.valid ? (placement.reason ?? 'Aqui não dá.') : null,
            }
          : null,
      largar: () => {
        setPlacing(null)
        setTarget(null)
        setSelectedId(null)
      },
      desfazer: history.past.length && !locked ? undo : null,
      peca:
        selected && selectedPiece && !placing
          ? {
              id: selected.id,
              nome: nomeDaPeca(selectedPiece.label),
              figura: moradaFileUrl(selectedPiece.thumb),
              cor: corAgora
                ? (selected.colors?.[corAgora] ?? MORADA_CATALOG.palette[corAgora]?.hex ?? null)
                : null,
              trocaCor: nomesDaCor.length > 0,
              copia: !isMoradaTrophyTier(selected.pieceId),
              altura: moradaHeightAdjustable(selectedPiece, selected),
              emCima: Boolean(selected.parentId),
            }
          : null,
      escolher: (id) => {
        const instance = draft?.instances.find((i) => i.id === id)
        if (instance) select(instance)
      },
      soltar: () => {
        setSelectedId(null)
        // A lupa da peça pequena volta para o quarto inteiro.
        if (zoomFactor > 1.01) askZoom('reset')
      },
      mover: (direcao) => {
        if (direcao === 'esquerda') move(0, -0.5)
        else if (direcao === 'direita') move(0, 0.5)
        else if (direcao === 'tras') move(2, -0.5)
        else move(2, 0.5)
      },
      virar: rotate,
      maisUma: duplicate,
      guardar: remove,
      subir: () => changeHeight(0.1),
      descer: () => changeHeight(-0.1),
      paraOChao: dropToFloor,
      pintar: (cor) => {
        if (!selected || !nomesDaCor.length) return
        const colors = { ...selected.colors }
        for (const nome of nomesDaCor) {
          if (cor) colors[nome] = cor
          else delete colors[nome]
        }
        updateSelected({ colors: Object.keys(colors).length ? colors : undefined })
      },
      loja: {
        pecas: filtered.map(naLoja),
        temFiltro: FILTER_TABS.has(tab),
        filtro: shopFilter,
        filtrar: setShopFilter,
        busca: query,
        buscar: setQuery,
        pegar: (id) => {
          const piece = MORADA_CATALOG.pieces[id]
          if (!piece || locked || editor.buying) return
          const loja = naLoja(piece)
          if (loja.situacao === 'preco') return setToBuy(piece)
          if (loja.situacao !== 'minha') return
          if (loja.usando && isMoradaTrophyTier(id)) {
            const jaPosto = draft ? moradaTrophyInstance(draft, id) : undefined
            if (jaPosto) select(jaPosto)
            return
          }
          place(piece)
        },
        semBichinho: draft?.pet ? () => commit((h) => ({ ...h, pet: null })) : null,
      },
      clima: room?.lighting ?? 'dia',
      mudarClima: applyLighting,
      mudarTema: applyTheme,
      revestir: applySurface,
      revestido: { piso: revestimento(['piso']), parede: revestimento(['face_a', 'face_b']) },
      pegarConstrucao: (id) => startPlacing(id),
      noQuarto: placed.map((i) => ({
        id: i.id,
        nome: nomeDaPeca(MORADA_CATALOG.pieces[i.pieceId]?.label ?? 'Peça'),
        figura: moradaFileUrl(MORADA_CATALOG.pieces[i.pieceId]?.thumb ?? ''),
      })),
      guardarTudo: () => {
        // As paredes, o chão, as portas e as janelas ficam: são o próprio quarto.
        commit((h) =>
          placed.reduce(
            (casa, i) =>
              casa.instances.some((x) => x.id === i.id) ? moradaRemove(casa, i.id) : casa,
            h,
          ),
        )
        setSelectedId(null)
      },
      compra: toBuy
        ? {
            nome: nomeDaPeca(toBuy.label),
            figura: moradaFileUrl(toBuy.thumb),
            preco: moradaPrice(toBuy.id).price,
            ocupado: Boolean(editor.buying),
          }
        : null,
      desistir: () => setToBuy(null),
      comprar: () => void confirmBuy(),
      guia: guideStep === 1,
      fecharGuia: () => markGuide(1, 2, 3),
      girarVista: () => askZoom('turn'),
      tirarFoto: async () => photoRef.current?.() ?? null,
    }
  }
  return (
    <section onKeyDown={keyDown} aria-label={adult ? 'Meu espaço 3D' : 'Meu quarto'}>
      <View
        header={header}
        wallet={editor.wallet}
        saving={editor.status === 'saving'}
        ready={Boolean(draft) && !locked}
        onSave={() => void editor.save()}
        saveState={adult ? undefined : editor.saveState}
        build={build}
        tab={tab}
        onTab={(next) => {
          setTab(next)
          setQuery('')
          setPage(0)
        }}
        stage={stage}
        actions={actions}
        pieces={chips}
        extras={extras}
        tray={tray}
        notice={editor.message || editor.conflict || toBuy ? notice : null}
        avatar={avatar}
        stageTools={stageTools}
        stack={stackPanel}
        adjust={adjustFields}
        placedCount={placed.length}
        selectedLabel={selected ? (selectedPiece?.label ?? 'Peça') : null}
        panel={panel}
        onPanel={setPanel}
        controls={controls}
      />
    </section>
  )
}
