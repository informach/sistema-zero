'use client'

import {
  applyMoradaPlacement,
  emptyMoradaHistory,
  isMoradaAdultOnly,
  isMoradaTrophyTier,
  MORADA_CATALOG,
  MORADA_TROPHY_SHELF,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPiece,
  type MoradaTarget,
  moradaFloorSpotNear,
  moradaInstanceCenter,
  moradaInstanceWorld,
  moradaPieceAllowed,
  moradaPlaceTarget,
  moradaRemove,
  moradaRemoveProblem,
  moradaRotateAroundCenter,
  moradaTrayTab,
  moradaUniqueProblem,
  pushMoradaHistory,
  redoMoradaHistory,
  undoMoradaHistory,
} from '@sistemazero/core/morada'
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import { SONS, sonsLigados } from '../../../lib/scene-sons'
import {
  completeMoradaPlacement,
  currentMoradaPlacement,
  hiddenFromKidsShop,
  isSmallMoradaPiece,
  type MoradaPlacementSession,
  type MoradaShopFilter,
  matchesMoradaShopFilter,
  moradaFitsRoom,
  moradaHeightAdjustable,
  moradaSurfaceOptions,
  nextRoomGuideStep,
  nextTrophyPlacement,
  type RoomGuideStep,
  readRoomGuide,
  withMoradaHeight,
  writeRoomGuide,
} from './morada-editor-model'
import type { RoomPhoto, RoomWallsMode } from './morada-room-scene'
import type { RoomBuilderTab } from './room-builder-model'
import { ROOM_FOCUS_ZOOM, type RoomZoomRequest } from './room-zoom'
import { useMoradaEditor } from './use-morada-editor'

/** As abas com os filtros da loja ("Em cima", "Na parede", "Grandes"). */
export const FILTER_TABS: ReadonlySet<RoomBuilderTab> = new Set([
  'moveis',
  'enfeites',
  'plantas',
  'luzes',
] as const)

export type MoradaRoomEditor = ReturnType<typeof useMoradaRoom>

/**
 * O quarto como um recorte da casa Morada: a peça escolhida, a peça na mão, os gestos, o desfazer,
 * a loja e a compra. Só a lógica: quem desenha é a tela do Kids (`quarto-kids`) ou a da comunidade
 * adulta (`room-builder-adult`).
 *
 * No Kids a peça nova vem na mão e pousa onde a pessoa tocar, e o quarto se guarda sozinho; na
 * adulta ela cai no meio do quarto e quem salva é o botão.
 */
export function useMoradaRoom({ adult = false }: { adult?: boolean } = {}) {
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
  const [wallsMode, setWallsMode] = useState<RoomWallsMode>(adult ? 'cut' : 'up')
  // O Kids abre com o quarto à vista. Ao colocar uma peça, a grade aparece mesmo desligada.
  const [showGrid, setShowGrid] = useState(adult)
  /** As cores copiadas de uma peça, para outra. */
  const [copiedLook, setCopiedLook] = useState<
    (Pick<MoradaInstance, 'colors' | 'materials'> & { from: string }) | null
  >(null)
  const [tab, setTab] = useState<RoomBuilderTab>('moveis')
  const [query, setQuery] = useState('')
  /** Só o Kids (26/11/2026): o pedido dos botões de zoom e o zoom atual. */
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
  const select = (instance: MoradaInstance) => {
    setSelectedId(instance.id)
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
  const copyLook = () => {
    if (!selected) return
    setCopiedLook({
      from: selected.id,
      colors: selected.colors,
      materials: selected.materials,
    })
  }
  const pasteLook = () => {
    if (!copiedLook || !selected) return
    updateSelected({ colors: copiedLook.colors, materials: copiedLook.materials })
  }
  /** Põe a peça escolhida em cima de um móvel, no primeiro lugar livre dele. */
  const stackOn = (parentId: string) => {
    const spot = surfaces.find(({ parent }) => parent.id === parentId)?.placement
    if (!spot || !draft || locked) return
    const next = applyMoradaPlacement(draft, spot)
    commit(() => next)
    landed(spot.instance, next)
  }
  /**
   * A peça de parede anda ao longo da parede dela. O quarto é visto do canto: na parede do fundo a
   * direita da tela é +x; na outra, é -z. No fim de um trecho de parede o passo cresce até ela
   * chegar ao trecho seguinte.
   */
  const slide = (side: 1 | -1) => {
    if (!selected || !draft || locked) return
    const at = targetOf(draft, selected)
    if (at?.kind !== 'wall') return
    const alongX = Math.abs(Math.cos(selected.rotation)) > 0.5
    for (let step = 0.25; step <= 3; step += 0.25) {
      const point: [number, number] = [
        at.point[0] + (alongX ? side * step : 0),
        at.point[1] - (alongX ? 0 : side * step),
      ]
      const result = moradaPlaceTarget(
        draft,
        selected.pieceId,
        { ...at, point },
        { base: selected },
      )
      const [x, , z] = result.instance.position
      if (result.valid && Math.hypot(x - selected.position[0], z - selected.position[2]) > 0.01) {
        commit((house) => applyMoradaPlacement(house, result), `mover:${selected.id}`)
        return
      }
    }
    editor.setMessage('A parede acaba aqui.')
  }
  const keyDown = (event: KeyboardEvent<HTMLElement>, fromPage = false) => {
    const target = event.target as HTMLElement
    if (event.defaultPrevented) return
    if (locked || target.matches('input,select,textarea') || target.isContentEditable) return
    // Numa janela aberta e nos botões em volta do quarto, a tecla é deles.
    if (target.closest('dialog.kz-janela')) return
    if (event.key === 'Enter' && target.closest('.kz-montar__palco button')) return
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
    const onWall = !adult && !selected.parentId && selectedPiece?.mount === 'wall'
    const actions: Record<string, () => void> = {
      ArrowLeft: () => (onWall ? slide(-1) : move(0, -0.5)),
      ArrowRight: () => (onWall ? slide(1) : move(0, 0.5)),
      ArrowUp: () => (onWall ? changeHeight(0.1) : move(2, -0.5)),
      ArrowDown: () => (onWall ? changeHeight(-0.1) : move(2, 0.5)),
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
      // A tela já trata as teclas dela; fora dela (o corpo da página, o menu) também vale.
      if (target?.closest('.kz-montar') || target?.matches?.('input,select,textarea')) return
      keyRef.current(event as unknown as KeyboardEvent<HTMLElement>, true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [adult])
  // Para pôr um troféu, a estante de troféus vem primeiro (destacada); as outras superfícies
  // continuam valendo, como no quarto antigo.
  const surfaces = (draft && selected ? moradaSurfaceOptions(draft, selected) : []).sort(
    (a, b) =>
      Number(b.parent.pieceId === MORADA_TROPHY_SHELF) -
      Number(a.parent.pieceId === MORADA_TROPHY_SHELF),
  )
  const filtered = pieces.filter(
    (p) =>
      moradaTrayTab(p) === tab &&
      // Peça só do adulto (as de cassino) não aparece no Kids, a não ser que já seja dela.
      (adult || !isMoradaAdultOnly(p.id) || ownedFromServer.has(p.id)) &&
      // Kids (01/12/2026): miudezas (< 5 cm) fora, menos as dela; os filtros da loja.
      (adult || !hiddenFromKidsShop(p, draft ?? undefined, ownedFromServer)) &&
      (adult || !FILTER_TABS.has(tab) || matchesMoradaShopFilter(p, shopFilter)) &&
      p.label.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')),
  )
  const placingPiece = placing ? MORADA_CATALOG.pieces[placing.pieceId] : undefined
  // A lista é dos objetos decorados: o chão e as paredes têm lugar próprio.
  const placed =
    draft?.instances.filter(
      (i) => i.roomId === draft.roomId && MORADA_CATALOG.pieces[i.pieceId]?.kind !== 'construction',
    ) ?? []
  return {
    editor,
    draft,
    room,
    locked,
    owned,
    placed,
    // A peça escolhida e os gestos dela.
    selectedId,
    setSelectedId,
    selected,
    selectedPiece,
    select,
    updateSelected,
    move,
    slide,
    changeHeight,
    dragHeight,
    dropToFloor,
    rotate,
    remove,
    duplicate,
    surfaces,
    stackOn,
    copiedLook,
    copyLook,
    pasteLook,
    // A peça na mão.
    placing,
    setPlacing,
    placingPiece,
    placement,
    target,
    setTarget,
    startPlacing,
    confirmPlacement,
    grab,
    bounce,
    dropNotice,
    // A casa.
    commit,
    undo: history.past.length && !locked ? undo : null,
    redo: history.future.length && !locked ? redo : null,
    // A loja.
    tab,
    setTab,
    query,
    setQuery,
    shopFilter,
    setShopFilter,
    filtered,
    place,
    toBuy,
    setToBuy,
    confirmBuy,
    // A vista.
    stageRef,
    photoRef,
    wallsMode,
    setWallsMode,
    showGrid,
    setShowGrid,
    zoomRequest,
    zoomFactor,
    setZoomFactor,
    askZoom,
    /** A próxima dica da primeira vez; `null` quando já viu todas. */
    guideStep: !adult && guideDone ? nextRoomGuideStep(guideDone) : null,
    endGuide: () => markGuide(1, 2, 3),
    keyDown,
  }
}
