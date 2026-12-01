import {
  CATALOGO_DE_OBJETOS,
  type ObjetoDaCasa,
  type Semente,
} from '@sistemazero/arquipelago-contracts'
import {
  applyMoradaPlacement,
  MORADA_CATALOG,
  MORADA_HEIGHT_STEP,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPlacement,
  type MoradaTarget,
  type MoradaTrayTab,
  type MoradaVector,
  moradaFileUrl,
  moradaInstanceWorld,
  moradaRemove,
} from '@sistemazero/avatar-quarto/morada/catalog'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useEstado, useJogo } from '../estado/contexto'
import { casaMoradaStore, PAINEL_DA_MORADA, useCasaMorada } from '../estado/morada'
import { CenaMorada } from '../mundo/morada'
import { climaEfetivo, regarComSede } from '../sistemas/clima'
import { gestoDePlantar, pedirGesto } from '../sistemas/gestos'
import { estagio, falaDeQuandoColhe, geladeiraEm, plantar, regar } from '../sistemas/horta'
import { ITENS, remover } from '../sistemas/itens'
import { PAINEL_DA_FOTO } from '../sistemas/modo-foto'
import {
  isPlantingPiece,
  MORADA_FUNCTION,
  moradaComfort,
  moradaFunction,
  moradaPieceAllowed,
  plantingId,
  snapMorada,
} from '../sistemas/morada'
import { moradaRestModes } from '../sistemas/morada-descanso'
import {
  ABAS_DOS_MOVEIS,
  alturaAjustavel,
  alturaDoCentro,
  apoiarNoEncaixe,
  apoiosDaPeca,
  BANDEJA_POR_VEZ,
  colocarPecaAtual,
  comAltura,
  descerParaOChao,
  entraNosMoveis,
  funcaoDaPeca,
} from '../sistemas/morada-editor'
import { colherNaIlha } from '../sistemas/primeiro-pedido'

/** A casa nativa cobre a cena antiga, com seu próprio avatar e física. Os painéis continuam sendo os do jogo. */
const FERRAMENTAS = [
  ['parede', 'Parede', '🧱'],
  ['porta', 'Porta', '🚪'],
  ['janela', 'Janela', '🪟'],
  ['piso', 'Piso', '🟫'],
  ['cerca', 'Cerca', '🪵'],
  ['caminho', 'Caminho', '🪨'],
  ['objeto', 'Objetos', '📦'],
  ['movel', 'Móveis', '🛋️'],
  ['canteiro', 'Canteiro', '🌱'],
  ['terreno', 'Terreno', '⛰️'],
  ['escada', 'Escada', '🪜'],
  ['apagar', 'Apagar', '🧽'],
  ['olhar', 'Olhar', '✋'],
] as const
function belongsToTool(
  piece: (typeof MORADA_CATALOG.pieces)[string],
  tool: string,
  aba: MoradaTrayTab | '' = '',
) {
  const name = `${piece.id} ${piece.category}`
  switch (tool) {
    case 'parede':
      return /parede|pilar|coluna|viga|telhado/.test(name)
    case 'porta':
      return /porta|portao|arco/.test(name)
    case 'janela':
      return /janela/.test(name)
    case 'piso':
      return /piso|laje|fundacao|chaos/.test(name)
    case 'cerca':
      return /cerca|grade|guarda_corpo|mureta/.test(name)
    case 'caminho':
      return /caminho|calcada|pavimento|piso/.test(name)
    case 'objeto':
      return Object.values(MORADA_FUNCTION).includes(piece.id)
    case 'canteiro':
      return isPlantingPiece(piece)
    case 'terreno':
      return /terreno|lote|pedra|rocha|grama/.test(name)
    case 'escada':
      return /escada|rampa/.test(name)
    case 'apagar':
    case 'olhar':
      return false
    case 'movel':
      return entraNosMoveis(piece, aba)
    default:
      return true
  }
}

/** A peça em andamento: nova (sem `base`) ou movida (com a peça de antes); `drag` = arrastando. */
interface PecaNaMao {
  base: MoradaInstance
  drag: boolean
}
type Colocacao = MoradaPlacement & {
  origin: [number, number, number]
  world: { position: MoradaVector; rotation: number } | null
}

export function CasaMorada() {
  const { loja, plataforma } = useJogo()
  const store = casaMoradaStore(loja, plataforma)
  const state = useCasaMorada(store, (s) => s)
  const [selection, setSelection] = useState<string | null>(null)
  const [pieceId, setPieceId] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [roomId, setRoomId] = useState<string>('')
  const [height, setHeight] = useState(0)
  const [rotation, setRotation] = useState(0)
  const [pendingBehavior, setPendingBehavior] = useState<string | undefined>()
  const [tool, setTool] = useState('movel')
  const [active, setActive] = useState<MoradaInstance | null>(null)
  /** O recado do último lugar que não serviu. */
  const [notice, setNotice] = useState('')
  /** O alvo do ponteiro no cômodo (chão, tampo de um móvel ou parede) e a peça movida. */
  const [target, setTarget] = useState<MoradaTarget | null>(null)
  const [moving, setMoving] = useState<PecaNaMao | null>(null)
  const [trayTab, setTrayTab] = useState<MoradaTrayTab | ''>('')
  const [shown, setShown] = useState(BANDEJA_POR_VEZ)
  const [focus, setFocus] = useState<MoradaVector | null>(null)
  const targetRef = useRef<MoradaTarget | null>(null)
  targetRef.current = target
  const confirmRef = useRef<(at: MoradaTarget | null) => void>(() => {})
  const dropHandRef = useRef<() => boolean>(() => false)
  const visit = useEstado((s) => s.visita)
  const readonly = useEstado((s) => s.acesso.somenteLeitura || s.visita !== null)
  const panel = useEstado((s) => s.painelAberto)
  const projects = useEstado((s) => s.salvamento.projetos)
  // biome-ignore lint/correctness/useExhaustiveDependencies: projetos são o documento externo observado pelo sincronizador.
  useEffect(() => {
    if (state.open && state.house) store.getState().syncFunctions()
  }, [state.open, state.house, projects, store])
  const selected = state.house?.instances.find((i) => i.id === selection)
  const onClose = useCallback(() => {
    setActive(null)
    void store.getState().close()
  }, [store])
  useEffect(() => {
    if (!state.open) return
    if (panel === null) loja.getState().abrirPainel(PAINEL_DA_MORADA)
  }, [state.open, panel, loja])
  useEffect(() => {
    if (!state.open) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (loja.getState().ferramentaAberta) return
      e.preventDefault()
      e.stopImmediatePropagation()
      // Com uma peça na mão, o Esc só larga a peça (ela fica onde estava).
      if (dropHandRef.current()) return
      if (loja.getState().menuAberto) loja.getState().abrirMenu(false)
      else if (loja.getState().painelAberto !== PAINEL_DA_MORADA)
        loja.getState().abrirPainel(PAINEL_DA_MORADA)
      else onClose()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [state.open, loja, onClose])
  const canonicalRoomId = state.house?.roomId
  useEffect(() => {
    if (canonicalRoomId) setRoomId(canonicalRoomId)
  }, [canonicalRoomId])
  // A câmera do editor vai até o cômodo escolhido (a peça escolhida também a leva, em `select`).
  const roomOrigin = state.house?.rooms.find((r) => r.id === roomId)?.origin
  const ox = roomOrigin?.[0],
    oy = roomOrigin?.[1],
    oz = roomOrigin?.[2]
  useEffect(() => {
    if (state.editing && ox !== undefined && oy !== undefined && oz !== undefined)
      setFocus([ox, oy, oz])
  }, [state.editing, ox, oy, oz])
  // A bandeja recomeça das primeiras peças quando a busca muda.
  // biome-ignore lint/correctness/useExhaustiveDependencies: os filtros zeram a página.
  useEffect(() => setShown(BANDEJA_POR_VEZ), [tool, category, query, trayTab])
  const catalog = useMemo(
    () =>
      Object.values(MORADA_CATALOG.pieces).filter(
        (p) => p.kind !== 'pet' && moradaPieceAllowed(p.id, state.owned),
      ),
    [state.owned],
  )
  const categories = useMemo(() => [...new Set(catalog.map((p) => p.category))].sort(), [catalog])
  const results = useMemo(
    () =>
      catalog.filter(
        (p) =>
          belongsToTool(p, tool, trayTab) &&
          (!category || p.category === category) &&
          (!query || p.label.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))),
      ),
    [catalog, category, query, tool, trayTab],
  )
  /**
   * O modo construção compartilhado com o quarto da plataforma (26/11/2026; alvos de 01/12/2026,
   * `moradaPlaceTarget` do core): num cômodo, a peça cai pelas mesmas regras do Meu quarto (janela e
   * porta grudam na parede e abrem o vão, quadro na face de dentro na altura do ponteiro, enfeite em
   * cima de mesa e estante, móvel de chão sempre no chão). No quintal segue a grade de antes.
   */
  const placementOf = (at: MoradaTarget): Colocacao | null => {
    const current = state.house
    const room = current?.rooms.find((r) => r.id === roomId)
    if (!current || !room || !pieceId) return null
    const result = colocarPecaAtual(current, pieceId, at, {
      rotation,
      roomId: room.id,
      ...(moving ? { movingId: moving.base.id } : {}),
    })
    if (!result) return null
    const world = result.instance.parentId
      ? moradaInstanceWorld(applyMoradaPlacement(current, result), result.instance.id)
      : null
    return { ...result, origin: [room.origin[0], room.origin[1], room.origin[2]], world }
  }
  const ghost =
    state.editing && target && pieceId && roomId && tool !== 'apagar' ? placementOf(target) : null
  // Salvar sozinho (26/11/2026): 1 s depois do último gesto; esconder a aba grava na hora.
  const saveRef = useRef(store.getState().save)
  saveRef.current = store.getState().save
  // biome-ignore lint/correctness/useExhaustiveDependencies: a casa recomeça a contagem a cada gesto.
  useEffect(() => {
    if (!state.open || !state.editing || !state.dirty) return
    if (state.status === 'conflict' || state.status === 'saving' || state.status === 'error') return
    const timer = setTimeout(() => void saveRef.current(), 1000)
    return () => clearTimeout(timer)
  }, [state.open, state.editing, state.dirty, state.status, state.house])
  useEffect(() => {
    if (!state.open) return
    const flush = () => {
      if (store.getState().dirty) void saveRef.current()
    }
    const hidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [state.open, store])
  // Ctrl+Z desfaz, Ctrl+Shift+Z (ou Ctrl+Y) refaz.
  useEffect(() => {
    if (!state.open || !state.editing) return
    const key = (e: KeyboardEvent) => {
      const target = e.target
      if (target instanceof HTMLElement && target.matches('input,select,textarea')) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) {
        e.preventDefault()
        if (e.key === 'y' || e.shiftKey) store.getState().redo()
        else store.getState().undo()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [state.open, state.editing, store])
  if (!state.open) return null
  const house = state.house
  function change(next: MoradaHouse) {
    store.getState().edit(next)
  }
  function updateSelected(values: Partial<MoradaInstance>) {
    if (!house || !selected) return
    change({
      ...house,
      instances: house.instances.map((i) => (i.id === selected.id ? { ...i, ...values } : i)),
    })
  }
  function dropHand() {
    setPieceId('')
    setMoving(null)
    setTarget(null)
    setPendingBehavior(undefined)
  }
  function choosePiece(id: string, behavior?: string) {
    dropHand()
    setPieceId(id)
    setPendingBehavior(behavior)
    setSelection(null)
    setNotice('')
  }
  dropHandRef.current = () => {
    if (!pieceId && !moving) return false
    dropHand()
    return true
  }
  /** Põe a peça na mão no alvo (toque, ou o soltar do arraste). */
  function confirm(at: MoradaTarget | null) {
    if (!house || !pieceId || !state.editing) return
    const placement = at ? placementOf(at) : null
    if (!placement?.valid) {
      const reason = placement?.reason ?? 'Aqui não dá.'
      // O arraste que não serve devolve a peça ao lugar dela; o toque mantém a peça na mão.
      if (moving?.drag) {
        setNotice(`${reason} A peça voltou para onde estava.`)
        dropHand()
      } else setNotice(reason)
      return
    }
    const { origin: _o, world: _w, ...result } = placement
    const instance =
      pendingBehavior && !moving
        ? { ...result.instance, behavior: pendingBehavior }
        : result.instance
    const currentInstance = moving
      ? house.instances.find((i) => i.id === moving.base.id)
      : undefined
    const same =
      currentInstance &&
      JSON.stringify(currentInstance) === JSON.stringify(instance) &&
      !result.replace
    if (same || store.getState().edit(applyMoradaPlacement(house, { ...result, instance }))) {
      setNotice('')
      setSelection(instance.id)
      // Parede, janela e piso continuam na mão (como no quarto); o resto e a peça movida soltam.
      if (moving || MORADA_CATALOG.pieces[pieceId]?.kind !== 'construction') {
        setPieceId('')
        setMoving(null)
        setTarget(null)
      }
      setPendingBehavior(undefined)
    } else if (moving?.drag) dropHand()
  }
  confirmRef.current = confirm
  /** Apertar numa peça e arrastar (6 px): ela vai junto até soltar, como no Meu quarto. */
  function grab(instance: MoradaInstance) {
    if (!house || !state.editing || readonly || tool === 'apagar' || moving) return
    const room = house.rooms.find((r) => r.id === (instance.roomId ?? house.roomId))
    if (!room || !instance.roomId) return
    setRoomId(room.id)
    setPieceId(instance.pieceId)
    setRotation(instance.rotation)
    setPendingBehavior(undefined)
    setSelection(instance.id)
    setMoving({ base: instance, drag: true })
    setTarget(null)
    setNotice('')
    const finish = (ok: boolean) => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      if (ok) confirmRef.current(targetRef.current)
      else dropHandRef.current()
    }
    const up = () => finish(true)
    const cancel = () => finish(false)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
  }
  /** Mover pelo botão: a peça vai para a mão e o toque seguinte a põe. */
  function startMoving(instance: MoradaInstance) {
    if (!house) return
    const room = house.rooms.find((r) => r.id === (instance.roomId ?? house.roomId))
    if (!room || !instance.roomId) return
    setRoomId(room.id)
    setPieceId(instance.pieceId)
    setRotation(instance.rotation)
    setPendingBehavior(undefined)
    setMoving({ base: instance, drag: false })
    setNotice('')
  }
  function focusOn(instance: MoradaInstance) {
    if (!house) return
    const room = house.rooms.find((r) => r.id === (instance.roomId ?? house.roomId))
    const world = moradaInstanceWorld(house, instance.id)
    if (room && world && instance.roomId)
      setFocus([
        room.origin[0] + world.position[0],
        room.origin[1] + world.position[1],
        room.origin[2] + world.position[2],
      ])
  }
  /** Apoiar num móvel, tirar do apoio: o resultado do core, ou a frase de por que não. */
  function applyPlacement(result: MoradaPlacement | { valid: false; reason: string }) {
    if (!house) return
    if (!result.valid || !('instance' in result)) {
      setNotice(result.reason ?? 'Aqui não dá.')
      return
    }
    if (store.getState().edit(applyMoradaPlacement(house, result))) setNotice('')
  }
  function place(x: number, z: number) {
    if (!house || !pieceId || !state.editing) return
    const room = house.rooms.find((r) => r.id === roomId)
    if (room) {
      confirm({ kind: 'floor', point: [x - room.origin[0], z - room.origin[2]] })
      return
    }
    const instance: MoradaInstance = {
      id: crypto.randomUUID().replaceAll('-', '').slice(0, 18),
      pieceId,
      position: [snapMorada(x), height, snapMorada(z)],
      rotation,
      ...(pendingBehavior ? { behavior: pendingBehavior } : {}),
    }
    if (store.getState().edit({ ...house, instances: [...house.instances, instance] })) {
      setSelection(instance.id)
      setPieceId('')
      setPendingBehavior(undefined)
    }
  }
  function remove(instance: MoradaInstance) {
    if (!house) return
    // Leva junto o que está apoiado; janela ou porta que sai fecha o vão (regra do core).
    if (store.getState().edit(moradaRemove(house, instance.id))) setSelection(null)
  }
  function select(instance: MoradaInstance) {
    if (panel !== PAINEL_DA_MORADA) return
    if (state.editing) {
      if (tool === 'apagar') {
        remove(instance)
        return
      }
      // Com uma peça na mão num cômodo, tocar num móvel é pôr em cima dele (as placas cuidam).
      if (pieceId && roomId) return
      setSelection(instance.id)
      setPieceId('')
      focusOn(instance)
      return
    }
    setActive(instance)
    const id = moradaFunction(instance)
    if (id && !readonly) loja.getState().abrirPainel(`objeto:${id}`)
  }
  const hidden = panel !== PAINEL_DA_MORADA
  const photographing = panel === PAINEL_DA_FOTO
  return (
    <section
      className="arq-morada"
      aria-label={visit ? `Casa de ${visit.nome}` : 'Sua casa'}
      aria-hidden={hidden && !photographing}
    >
      {!photographing && state.error ? (
        <p role="alert" className="arq-obra arq-obra-recuperacao">
          {state.error}
          <button
            type="button"
            className="arq-botao"
            onClick={() => void store.getState().load()}
            disabled={state.dirty}
          >
            Tentar novamente
          </button>
        </p>
      ) : null}
      {!photographing && state.recovery ? (
        <p className="arq-obra arq-obra-recuperacao">
          Há uma versão deste aparelho para recuperar.
          <button
            type="button"
            className="arq-botao"
            onClick={() => store.getState().recover()}
            disabled={readonly}
          >
            Recuperar
          </button>
        </p>
      ) : null}
      {house ? (
        <div className="arq-morada-layout">
          <div className="arq-morada-scene">
            <CenaMorada
              house={house}
              editing={state.editing}
              onSelect={select}
              onPlace={place}
              ghost={
                ghost
                  ? {
                      instance: ghost.instance,
                      valid: ghost.valid,
                      origin: ghost.origin,
                      world: ghost.world,
                    }
                  : null
              }
              editor={
                state.editing && house.rooms.some((r) => r.id === roomId)
                  ? {
                      room: {
                        id: roomId,
                        origin: house.rooms.find((r) => r.id === roomId)?.origin ?? [0, 0, 0],
                      },
                      ...(pieceId && tool !== 'apagar' ? { placingPieceId: pieceId } : {}),
                      ...(moving ? { placingExclude: moving.base.id } : {}),
                      hovered: target?.kind === 'surface' ? target : null,
                      onTarget: (at) => setTarget(at),
                      ...(moving?.drag ? {} : { onTap: (at: MoradaTarget) => confirm(at) }),
                      ...(readonly || moving ? {} : { onGrab: grab }),
                      selectedId: moving ? moving.base.id : (selection ?? null),
                      focus,
                    }
                  : null
              }
            />
            {!photographing && !state.editing && active && !moradaFunction(active) ? (
              <div className="arq-obra arq-morada-acoes">
                <strong>{MORADA_CATALOG.pieces[active.pieceId]?.label}</strong>
                {MORADA_CATALOG.pieces[active.pieceId] &&
                isPlantingPiece(MORADA_CATALOG.pieces[active.pieceId]!) ? (
                  <PlotAction instance={active} readonly={readonly} />
                ) : (
                  <SeatActions instance={active} readonly={readonly} />
                )}
                <button
                  type="button"
                  className="arq-botao"
                  onClick={() => {
                    setActive(null)
                    loja.setState({ descanso: null })
                  }}
                >
                  Pronto
                </button>
              </div>
            ) : null}
          </div>
          {state.editing ? (
            <section
              className="arq-obra arq-obra-morada"
              aria-label="Ferramentas de construir"
              hidden={hidden}
            >
              <div className="arq-obra-dica-linha">
                <p className="arq-obra-dica" aria-live="polite">
                  {tool === 'apagar'
                    ? 'Toque na peça que quer retirar.'
                    : ghost && !ghost.valid
                      ? ghost.reason
                      : notice || state.refusal
                        ? notice || state.refusal
                        : moving?.drag
                          ? 'Solte onde a peça cabe.'
                          : pieceId
                            ? roomId
                              ? 'Leve a peça até onde ela cabe e toque para colocar. Enfeites vão em cima das mesas e estantes.'
                              : 'Toque no chão para colocar a peça. A grade mede meio metro.'
                            : 'Escolha uma ferramenta e uma peça. Arraste uma peça da casa para mudar de lugar.'}
                </p>
                <small>
                  {state.status === 'saving' ? (
                    'Guardando…'
                  ) : state.status === 'error' && state.dirty ? (
                    <button
                      type="button"
                      className="arq-botao"
                      onClick={() => void store.getState().save()}
                    >
                      Não guardou. Tentar de novo
                    </button>
                  ) : state.dirty ? (
                    'Guardando em instantes'
                  ) : (
                    'Casa guardada'
                  )}
                </small>
              </div>
              <fieldset className="arq-obra-ferramentas">
                <legend className="arq-sr">Ferramentas</legend>
                {FERRAMENTAS.map(([id, nome, emoji]) => (
                  <button
                    type="button"
                    key={id}
                    className="arq-ferramenta"
                    data-ferramenta={id}
                    aria-pressed={tool === id}
                    onClick={() => {
                      setTool(id)
                      dropHand()
                      setCategory('')
                      setTrayTab('')
                      setSelection(null)
                    }}
                  >
                    <span aria-hidden="true">{emoji}</span>
                    <b>{nome}</b>
                  </button>
                ))}
              </fieldset>
              <div className="arq-obra-escolhas">
                <label>
                  Procurar{' '}
                  <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
                </label>
                <label>
                  Categoria{' '}
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">Todas</option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
              <details>
                <summary>Área, cômodos e altura</summary>
                <div className="arq-obra-ajustes">
                  <label>
                    Área
                    <select
                      value={roomId}
                      onChange={(e) => {
                        setRoomId(e.target.value)
                        setHeight(0)
                        if (moving) dropHand()
                        else setTarget(null)
                      }}
                    >
                      <option value="">Quintal</option>
                      {house.rooms.map((room) => (
                        <option key={room.id} value={room.id}>
                          {room.label} · {room.origin[1]} m
                        </option>
                      ))}
                    </select>
                  </label>
                  <RoomEditor house={house} change={change} selectedRoom={roomId} />
                  {roomId ? null : (
                    <label>
                      Altura em metros
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        value={height}
                        onChange={(e) => setHeight(Number(e.target.value))}
                      />
                    </label>
                  )}
                </div>
              </details>
              <details>
                <summary>Projetos conquistados</summary>
                {Object.entries(MORADA_FUNCTION)
                  .filter(
                    ([id]) =>
                      projects[id as ObjetoDaCasa] &&
                      !house.instances.some((i) => i.behavior === `objeto:${id}`),
                  )
                  .map(([id, piece]) => (
                    <button
                      type="button"
                      className="arq-botao"
                      key={id}
                      onClick={() => {
                        choosePiece(piece, `objeto:${id}`)
                      }}
                    >
                      {CATALOGO_DE_OBJETOS[id as ObjetoDaCasa].molde.nome}
                    </button>
                  ))}
              </details>
              {tool === 'movel' ? (
                <fieldset className="arq-obra-abas">
                  <legend className="arq-sr">Tipo de peça</legend>
                  {ABAS_DOS_MOVEIS.map((aba) => (
                    <button
                      type="button"
                      key={aba.id || 'todos'}
                      className="arq-botao leve"
                      aria-pressed={trayTab === aba.id}
                      onClick={() => setTrayTab(aba.id)}
                    >
                      {aba.rotulo}
                    </button>
                  ))}
                </fieldset>
              ) : null}
              <div className="arq-obra-escolhas rolar">
                {results.slice(0, shown).map((piece) => (
                  <button
                    type="button"
                    className="arq-obra-escolha"
                    key={piece.id}
                    aria-pressed={piece.id === pieceId}
                    aria-label={piece.label}
                    title={piece.label}
                    onClick={() => {
                      // A peça de um projeto conquistado já entra com a função (a geladeira).
                      choosePiece(
                        piece.id,
                        tool === 'objeto'
                          ? funcaoDaPeca(piece.id, MORADA_FUNCTION, projects, house)
                          : undefined,
                      )
                    }}
                  >
                    <img src={moradaFileUrl(piece.thumb)} alt="" loading="lazy" />
                    <b>{piece.label}</b>
                  </button>
                ))}
                {results.length > shown ? (
                  <button
                    type="button"
                    className="arq-botao leve"
                    onClick={() => setShown((n) => n + BANDEJA_POR_VEZ)}
                  >
                    Mostrar mais ({results.length - shown})
                  </button>
                ) : null}
              </div>
              <div className="arq-obra-acoes">
                <button
                  type="button"
                  className="arq-botao"
                  onClick={() => {
                    if (moving && selected?.id === moving.base.id)
                      updateSelected({
                        rotation: (selected.rotation + Math.PI / 2) % (Math.PI * 2),
                      })
                    else setRotation((v) => (v + Math.PI / 2) % (Math.PI * 2))
                  }}
                >
                  Girar próxima peça
                </button>
                <button
                  type="button"
                  className="arq-botao"
                  onClick={() => store.getState().undo()}
                  disabled={!state.before.length}
                >
                  Desfazer
                </button>
                <button
                  type="button"
                  className="arq-botao"
                  onClick={() => store.getState().redo()}
                  disabled={!state.after.length}
                >
                  Refazer
                </button>
                <button
                  type="button"
                  className="arq-botao"
                  disabled={!pieceId}
                  onClick={() => {
                    const room = house.rooms.find((r) => r.id === roomId)
                    place(room?.origin[0] ?? 0, room?.origin[2] ?? 0)
                  }}
                >
                  Colocar no centro
                </button>
                <button
                  type="button"
                  className="arq-botao arq-obra-pronto"
                  onClick={async () => {
                    if (await store.getState().save()) store.getState().setEditing(false)
                  }}
                >
                  Pronto
                </button>
              </div>
              <details open={!!selected}>
                <summary>Ajustar uma peça</summary>
                <label>
                  Peças da casa
                  <select
                    value={selection ?? ''}
                    onChange={(e) => {
                      setSelection(e.target.value || null)
                      dropHand()
                      const chosen = house.instances.find((i) => i.id === e.target.value)
                      if (chosen) focusOn(chosen)
                    }}
                  >
                    <option value="">Escolha uma peça</option>
                    {house.instances.map((i) => (
                      <option key={i.id} value={i.id}>
                        {MORADA_CATALOG.pieces[i.pieceId]?.label}
                      </option>
                    ))}
                  </select>
                </label>
                {selected ? (
                  <fieldset>
                    <legend>{MORADA_CATALOG.pieces[selected.pieceId]?.label}</legend>
                    {alturaAjustavel(MORADA_CATALOG.pieces[selected.pieceId]) &&
                    !selected.parentId ? (
                      <div className="arq-morada-altura">
                        <button
                          type="button"
                          className="arq-botao"
                          onClick={() =>
                            change({
                              ...house,
                              instances: house.instances.map((i) =>
                                i.id === selected.id ? comAltura(house, i, MORADA_HEIGHT_STEP) : i,
                              ),
                            })
                          }
                        >
                          ⬆ Mais alto
                        </button>
                        <span aria-live="polite">{alturaDoCentro(selected)}</span>
                        <button
                          type="button"
                          className="arq-botao"
                          onClick={() =>
                            change({
                              ...house,
                              instances: house.instances.map((i) =>
                                i.id === selected.id ? comAltura(house, i, -MORADA_HEIGHT_STEP) : i,
                              ),
                            })
                          }
                        >
                          ⬇ Mais baixo
                        </button>
                      </div>
                    ) : null}
                    {selected.roomId ? (
                      <button
                        type="button"
                        className="arq-botao"
                        onClick={() => startMoving(selected)}
                      >
                        Mover
                      </button>
                    ) : (
                      <div className="arq-morada-position">
                        {([0, 1, 2] as const).map((axis) => (
                          <label key={axis}>
                            {['X', 'Altura', 'Z'][axis]}
                            <input
                              type="number"
                              step={0.5}
                              value={selected.position[axis]}
                              onChange={(e) => {
                                const position: [number, number, number] = [...selected.position]
                                position[axis] = snapMorada(Number(e.target.value))
                                updateSelected({ position })
                              }}
                            />
                          </label>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      className="arq-botao"
                      onClick={() =>
                        updateSelected({
                          rotation: (selected.rotation + Math.PI / 2) % (Math.PI * 2),
                        })
                      }
                    >
                      Girar
                    </button>
                    <button
                      type="button"
                      className="arq-botao"
                      onClick={() => {
                        remove(selected)
                      }}
                    >
                      Retirar
                    </button>
                    <label>
                      Função
                      <select
                        value={selected.behavior ?? ''}
                        onChange={(e) => {
                          const { behavior: _, ...rest } = selected
                          change({
                            ...house,
                            instances: house.instances.map((i) =>
                              i.id === selected.id
                                ? e.target.value
                                  ? { ...rest, behavior: e.target.value }
                                  : rest
                                : i,
                            ),
                          })
                        }}
                      >
                        <option value="">Decoração</option>
                        {Object.entries(MORADA_FUNCTION)
                          .filter(([id]) => projects[id as ObjetoDaCasa])
                          .map(([id]) => (
                            <option key={id} value={`objeto:${id}`}>
                              {CATALOGO_DE_OBJETOS[id as ObjetoDaCasa].molde.nome}
                            </option>
                          ))}
                      </select>
                    </label>
                    <SlotEditor house={house} selected={selected} apply={applyPlacement} />
                    <MaterialEditor instance={selected} update={updateSelected} />
                  </fieldset>
                ) : null}
              </details>
              {roomId ? (
                <details>
                  <summary>Aconchego</summary>
                  <p>
                    {(() => {
                      const c = moradaComfort(house, roomId)
                      return `${c.total} pontos de aconchego · ${c.area} m² · ${c.variety} tipos · ${c.plants} plantas · ${c.lights} luzes`
                    })()}
                  </p>
                </details>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : (
        <p role="status">
          {state.status === 'loading' ? 'Abrindo a casa…' : 'A casa está indisponível.'}
        </p>
      )}
    </section>
  )
}

function RoomEditor({
  house,
  change,
  selectedRoom,
}: {
  house: MoradaHouse
  change(house: MoradaHouse): void
  selectedRoom: string
}) {
  const room = house.rooms.find((r) => r.id === selectedRoom)
  return (
    <details>
      <summary>Cômodos e andares</summary>
      <button
        type="button"
        className="arq-botao"
        onClick={() =>
          change({
            ...house,
            rooms: [
              ...house.rooms,
              {
                id: crypto.randomUUID(),
                label: `Cômodo ${house.rooms.length + 1}`,
                origin: [0, 0, 0],
                size: [4, 4],
              },
            ],
          })
        }
      >
        Novo cômodo
      </button>
      {room ? (
        <>
          {([0, 1, 2] as const).map((axis) => (
            <label key={axis}>
              {['Posição X', 'Andar, altura em metros', 'Posição Z'][axis]}
              <input
                type="number"
                step={axis === 1 ? 3.2 : 0.5}
                value={room.origin[axis]}
                onChange={(e) => {
                  const origin: [number, number, number] = [...room.origin]
                  origin[axis] = Number(e.target.value)
                  change({
                    ...house,
                    rooms: house.rooms.map((r) => (r.id === room.id ? { ...r, origin } : r)),
                  })
                }}
              />
            </label>
          ))}
          {([0, 1] as const).map((axis) => (
            <label key={axis}>
              {['Largura', 'Profundidade'][axis]}
              <input
                type="number"
                min={1}
                step={0.5}
                value={room.size[axis]}
                onChange={(e) => {
                  const size: [number, number] = [...room.size]
                  size[axis] = Number(e.target.value)
                  change({
                    ...house,
                    rooms: house.rooms.map((r) => (r.id === room.id ? { ...r, size } : r)),
                  })
                }}
              />
            </label>
          ))}
        </>
      ) : null}
    </details>
  )
}

/**
 * Apoiar num móvel com o nome dele (01/12/2026; antes "Cama · slot_tampo"): escolher um lugar põe a
 * peça no primeiro espaço livre de cima, e "No chão" procura o chão livre em volta do móvel.
 */
function SlotEditor({
  house,
  selected,
  apply,
}: {
  house: MoradaHouse
  selected: MoradaInstance
  apply(result: MoradaPlacement | { valid: false; reason: string }): void
}) {
  if (!selected.roomId) return null
  const options = apoiosDaPeca(house, selected)
  return (
    <label>
      Apoiar em cima de
      <select
        value={selected.parentId ? `${selected.parentId}|${selected.slotId}` : ''}
        onChange={(e) => {
          if (!e.target.value) {
            if (selected.parentId) apply(descerParaOChao(house, selected))
            return
          }
          const found = options.find((o) => o.value === e.target.value)
          if (found) apply(apoiarNoEncaixe(house, selected, found))
        }}
      >
        <option value="">No chão</option>
        {options.map((o) => (
          <option value={o.value} key={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function MaterialEditor({
  instance,
  update,
}: {
  instance: MoradaInstance
  update(values: Partial<MoradaInstance>): void
}) {
  const piece = MORADA_CATALOG.pieces[instance.pieceId]
  return (
    <details>
      <summary>Cores e texturas</summary>
      {piece?.materials.map((material) => (
        <div key={material.name}>
          <label>
            {material.name}
            <input
              type="color"
              value={instance.materials?.[material.name]?.color ?? '#ffffff'}
              onChange={(e) =>
                update({
                  materials: {
                    ...instance.materials,
                    [material.name]: {
                      ...instance.materials?.[material.name],
                      color: e.target.value,
                    },
                  },
                })
              }
            />
          </label>
          <select
            aria-label={`Textura de ${material.name}`}
            value={instance.materials?.[material.name]?.texture ?? ''}
            onChange={(e) => {
              const prior = instance.materials?.[material.name]
              update({
                materials: {
                  ...instance.materials,
                  [material.name]: {
                    ...(prior?.color ? { color: prior.color } : {}),
                    ...(e.target.value ? { texture: e.target.value } : {}),
                  },
                },
              })
            }}
          >
            <option value="">Textura da peça</option>
            {Object.values(MORADA_CATALOG.textures).map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      ))}
    </details>
  )
}

function SeatActions({ instance, readonly }: { instance: MoradaInstance; readonly: boolean }) {
  const { loja, plataforma } = useJogo()
  const casa = casaMoradaStore(loja, plataforma)
  const resting = useEstado((s) => s.descanso)
  const piece = MORADA_CATALOG.pieces[instance.pieceId]
  const modes = piece ? moradaRestModes(piece) : []
  const seat = modes.includes('sentar')
  const bed = modes.includes('deitar')
  if (readonly) return <p>Aqui você só olha.</p>
  return (
    <>
      {resting ? (
        <>
          <p>
            {resting === 'deitar'
              ? 'Descansando. A energia volta mais depressa.'
              : 'Descansando. A energia volta devagar.'}
          </p>
          <button type="button" className="arq-botao" onClick={() => casa.getState().stopRest()}>
            Levantar
          </button>
        </>
      ) : null}
      {seat ? (
        <button
          type="button"
          className="arq-botao"
          onClick={() => casa.getState().rest(instance.id, 'sentar')}
        >
          Descansar sentado
        </button>
      ) : null}
      {bed ? (
        <button
          type="button"
          className="arq-botao"
          onClick={() => casa.getState().rest(instance.id, 'deitar')}
        >
          Deitar e recuperar energia
        </button>
      ) : null}
    </>
  )
}

function PlotAction({ instance, readonly }: { instance: MoradaInstance; readonly: boolean }) {
  const { loja, movimento } = useJogo()
  const garden = useEstado((s) => s.salvamento.horta)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const index = garden.findIndex((c) => c.id === plantingId(instance.id))
  const plot = garden[index]
  if (!plot) return <p>Guarde a casa para preparar este canteiro.</p>
  const phase = estagio(plot, now, geladeiraEm(loja.getState().salvamento))
  function act() {
    const antes = loja.getState().salvamento.horta[index]
    loja.getState().mudar((save) => {
      const c = save.horta[index]
      if (!c) return save
      const now = new Date()
      const phase = estagio(c, now.getTime(), geladeiraEm(save))
      const horta = [...save.horta]
      if (phase === 'vazio') {
        const seed = (['alface', 'tomate', 'milho'] as Semente[]).find(
          (s) => (save.inventario[`semente-${s}`] ?? 0) > 0,
        )
        const inv = seed && remover(save.inventario, `semente-${seed}`)
        const next = seed && plantar(c, seed, now)
        if (next && inv) {
          horta[index] = next
          return { ...save, horta, inventario: inv }
        }
      }
      if (phase === 'semente') {
        const next = regar(c, now)
        if (next) {
          horta[index] = next
          return { ...save, horta }
        }
      }
      if (phase === 'maduro') {
        const r = colherNaIlha(save, index, now, loja.getState().jornada)
        if (r.ok) return r.salvamento
        loja.getState().dizer('A mochila está cheia. A colheita continua no canteiro.')
      }
      const next = regarComSede(
        c,
        now,
        climaEfetivo(loja.getState(), now.getTime()),
        geladeiraEm(save),
      )
      if (next) {
        horta[index] = next
        return { ...save, horta }
      }
      return save
    })
    // O gesto do que mudou no canteiro: plantou (na terra baixa ou na alta), regou com o regador,
    // ou colheu (pega do chão).
    const depois = loja.getState().salvamento.horta[index]
    if (!antes || !depois || antes === depois) return
    if (!antes.semente && depois.semente) {
      // A altura da terra: o ponto `plantar` da arte (pontos de jogo) ou, sem ele, o topo da peça.
      const peca = MORADA_CATALOG.pieces[instance.pieceId]
      const ponto = Object.entries(peca?.points ?? {}).find(([nome]) => nome.startsWith('plantar'))
      const terra = ponto?.[1].position[1] ?? peca?.max[1] ?? 0
      pedirGesto(movimento, gestoDePlantar(terra))
    } else if (antes.semente && !depois.semente) pedirGesto(movimento, 'PegarDoChao')
    else if (depois.regadoEm !== antes.regadoEm) pedirGesto(movimento, 'Regar', 'mao_regador')
  }
  return (
    <>
      <p>{plot.semente ? ITENS[plot.semente]?.nome : 'Canteiro vazio'}</p>
      <p>{falaDeQuandoColhe(plot, now, geladeiraEm(loja.getState().salvamento))}</p>
      <button type="button" className="arq-botao" disabled={readonly} onClick={act}>
        {phase === 'vazio' ? 'Plantar' : phase === 'maduro' ? 'Colher' : 'Regar'}
      </button>
    </>
  )
}
