import {
  applyMoradaPlacement,
  MORADA_CATALOG,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPlacement,
  type MoradaTarget,
  type MoradaTrayTab,
  type MoradaVector,
  moradaInstanceWorld,
  moradaRemove,
} from '@sistemazero/avatar-quarto/morada/catalog'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useEstado, useJogo } from '../estado/contexto'
import { casaMoradaStore, PAINEL_DA_MORADA, useCasaMorada } from '../estado/morada'
import { CenaMorada } from '../mundo/morada'
import { PAINEL_DA_FOTO } from '../sistemas/modo-foto'
import { isPlantingPiece, moradaFunction, snapMorada } from '../sistemas/morada'
import { PlotAction, SeatActions } from './morada-acoes'
import { AjustesMorada } from './morada-ajustes'
import { BandejaMorada, useBandeja } from './morada-bandeja'
import { acompanharArraste, useCicloMorada } from './morada-ciclo'
import { confirmarColocacao, type PecaNaMao, preverColocacao } from './morada-colocacao'
import { RoomEditor } from './morada-edicao'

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

  const { categories, results, shown, setShown } = useBandeja(state, tool, category, query, trayTab)
  const placementOf = (at: MoradaTarget) =>
    preverColocacao(state.house, roomId, pieceId, rotation, moving, at)
  const ghost =
    state.editing && target && pieceId && roomId && tool !== 'apagar' ? placementOf(target) : null

  useCicloMorada(store, state)
  const desligarArraste = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (!state.open || !state.editing || readonly) {
      dropHandRef.current()
      return
    }
    return () => {
      desligarArraste.current?.()
      desligarArraste.current = null
    }
  }, [state.open, state.editing, readonly])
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
    desligarArraste.current?.()
    desligarArraste.current = null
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
    if (!house || !pieceId || !state.editing || readonly) return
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

    const id = confirmarColocacao(house, placement, pendingBehavior, moving, store.getState().edit)
    if (id !== null) {
      setNotice('')
      setSelection(id)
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

    desligarArraste.current?.()
    desligarArraste.current = acompanharArraste(
      () => confirmRef.current(targetRef.current),
      () => dropHandRef.current(),
    )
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

              <BandejaMorada
                {...{
                  projects,
                  house,
                  choosePiece,
                  tool,
                  trayTab,
                  setTrayTab,
                  results,
                  shown,
                  pieceId,
                  setShown,
                }}
              />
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

              <AjustesMorada
                {...{
                  house,
                  roomId,
                  selected,
                  selection,
                  setSelection,
                  dropHand,
                  focusOn,
                  change,
                  startMoving,
                  updateSelected,
                  remove,
                  projects,
                  applyPlacement,
                }}
              />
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
