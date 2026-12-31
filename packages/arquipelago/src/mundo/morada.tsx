import { Canvas } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import {
  MORADA_CATALOG,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaTarget,
  type MoradaVector,
} from '@sistemazero/avatar-quarto/morada/catalog'
import { type MoradaClientPoint, MoradaDropTargets } from '@sistemazero/avatar-quarto/morada/editor'
import { MoradaHouseView } from '@sistemazero/avatar-quarto/morada/house'
import type { MoradaPointerInfo } from '@sistemazero/avatar-quarto/morada/piece'
import { MoradaPieceView } from '@sistemazero/avatar-quarto/morada/piece'
import { useReducedMotion } from '@sistemazero/avatar-quarto/use-reduced-motion'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Object3D } from 'three'
import { lojaDoConforto, useConforto } from '../estado/conforto'
import { Contexto, useEstado, useJogo } from '../estado/contexto'
import { estagio, geladeiraEm, progresso } from '../sistemas/horta'
import {
  isPlantingPiece,
  MORADA_NATIVE,
  moradaFunction,
  moradaTransform,
  plantingId,
} from '../sistemas/morada'
import { jogoPausadoNaMorada } from '../sistemas/pausa'
import { Ceu } from './ceu'
import { CameraDaFoto } from './foto'
import { criarRegistro } from './interativos'
import { LONGE_DA_CAMERA } from './medidas'
import { MoradaAppearance } from './morada-aparencia'
import { EditorCamera } from './morada-camera'
import { Collision } from './morada-colisores'
import { MoradaGuests } from './morada-convidados'
import { MoradaFunctionDecor } from './morada-funcoes'
import { MoradaInterativos } from './morada-interativos'
import { NativeActor } from './morada-personagem'
import { PlacementGhost, PlacementPlane, SelectedOutline } from './morada-previa'

const lot: MoradaInstance = {
  id: 'morada-lote',
  pieceId: 'construcao/lote_30x30',
  position: [0, -0.08, 0],
  rotation: 0,
}

/** Física independente: o avatar e as portas têm a mesma medida do Meu Quarto. */
/** A peça em andamento no modo construção (26/11/2026): a caixa verde onde cabe, vermelha onde não. */
export interface FantasmaDaMorada {
  instance: MoradaInstance
  valid: boolean
  /** A origem do cômodo da peça (as posições são do cômodo). */
  origin: readonly [number, number, number]
  /**
   * Onde a peça fica no cômodo, subindo pelos pais (a peça em cima de um móvel tem a posição do
   * encaixe). Sem ele, a posição da própria instância.
   */
  world?: { position: MoradaVector; rotation: number } | null
}

/**
 * O editor com as peças do Meu quarto (01/12/2026, proposta "Montar o quarto"): as placas onde a
 * peça na mão cabe (tampos, faces das paredes e o chão do cômodo), o arrastar e o contorno da
 * escolhida. Tudo no cômodo escolhido; no quintal fica a grade de antes.
 */
export interface EditorDaMorada {
  room: { id: string; origin: MoradaVector }
  /** A peça na mão (nova ou movida): com ela, as placas aparecem. */
  placingPieceId?: string
  /** A peça movida: ela e o que está em cima não servem de apoio. */
  placingExclude?: string
  hovered?: { parentId: string; slotId: string } | null
  onTarget(target: MoradaTarget | null, client: MoradaClientPoint): void
  onTap?(target: MoradaTarget, client: MoradaClientPoint): void
  onGrab?(instance: MoradaInstance, pointer: MoradaPointerInfo): void
  selectedId?: string | null
  /** O ponto do mundo que a câmera do editor olha (o cômodo ou a peça escolhida). */
  focus?: MoradaVector | null
}

export function CenaMorada({
  house,
  editing,
  onSelect,
  onPlace,
  onHover,
  ghost,
  editor,
}: {
  house: MoradaHouse
  editing: boolean
  onSelect(instance: MoradaInstance): void
  onPlace(x: number, z: number): void
  /** O ponteiro sobre o lote, no modo construção (o fantasma segue). */
  onHover?(x: number, z: number): void
  ghost?: FantasmaDaMorada | null
  editor?: EditorDaMorada | null
}) {
  const jogo = useJogo()
  const { loja } = jogo
  const nativeContext = useMemo(() => ({ ...jogo, interativos: criarRegistro() }), [jogo])
  const deviceReducedMotion = useReducedMotion()
  const reducedMotion = useConforto(lojaDoConforto(loja), (state) => state.conforto.menosMovimento)
  const blocked = useEstado(jogoPausadoNaMorada)
  const [loaded, setLoaded] = useState<Map<string, Object3D>>(new Map())
  const actions = useRef(new Map<string, () => void>())
  const onLoad = useCallback((instance: MoradaInstance, root: Object3D, activate: () => void) => {
    root.userData.moradaPieceId = instance.pieceId
    actions.current.set(instance.id, activate)
    setLoaded((before) => {
      if (before.get(instance.id) === root) return before
      return new Map(before).set(instance.id, root)
    })
  }, [])
  return (
    <Contexto.Provider value={nativeContext}>
      <Canvas
        shadows
        camera={{ position: [12, 15, 18], near: 0.1, far: LONGE_DA_CAMERA, fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true }}
      >
        <Ceu shadowArea={18} />
        <CameraDaFoto />
        <Suspense fallback={null}>
          <Physics paused={blocked} gravity={[0, -MORADA_NATIVE.gravity, 0]} timeStep={1 / 60}>
            <MoradaPieceView instance={lot} />
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider
                args={[house.lot.size[0] / 2, 0.2, house.lot.size[1] / 2]}
                position={[0, -0.245, 0]}
              />
            </RigidBody>
            <MoradaHouseView
              house={house}
              paused={blocked}
              petReducedMotion={deviceReducedMotion || reducedMotion}
              interactive={!editing}
              onSelect={onSelect}
              onPieceLoad={onLoad}
              {...(editing && editor?.onGrab ? { onGrab: editor.onGrab } : {})}
            />
            <FunctionalAppearances house={house} roots={loaded} />
            <GardenVisuals house={house} />
            <MoradaGuests house={house} editing={editing} paused={blocked} />
            <Collision house={house} loaded={loaded} />
            {!editing && !blocked ? (
              <MoradaInterativos
                house={house}
                roots={loaded}
                actions={actions.current}
                onSelect={onSelect}
              />
            ) : null}
            {editing ? (
              <EditorCamera focus={editor?.focus ?? null} reducedMotion={reducedMotion} />
            ) : (
              <NativeActor
                house={house}
                blocked={blocked}
                ready={house.instances.every(
                  (i) => loaded.get(i.id)?.userData.moradaPieceId === i.pieceId,
                )}
              />
            )}
            {editing && editor?.placingPieceId ? (
              <group position={editor.room.origin}>
                <MoradaDropTargets
                  house={house}
                  roomId={editor.room.id}
                  origin={editor.room.origin}
                  pieceId={editor.placingPieceId}
                  {...(editor.placingExclude ? { excludeId: editor.placingExclude } : {})}
                  hovered={editor.hovered ?? null}
                  onTarget={editor.onTarget}
                  {...(editor.onTap ? { onTap: editor.onTap } : {})}
                />
              </group>
            ) : editing ? (
              <PlacementPlane
                size={house.lot.size}
                y={editor?.room.origin[1] ?? 0}
                onPlace={onPlace}
                onHover={onHover}
              />
            ) : null}
            {editing && editor?.selectedId ? (
              <SelectedOutline house={house} id={editor.selectedId} />
            ) : null}
            {editing && ghost ? <PlacementGhost ghost={ghost} /> : null}
          </Physics>
        </Suspense>
      </Canvas>
    </Contexto.Provider>
  )
}

function GardenVisuals({ house }: { house: MoradaHouse }) {
  const save = useEstado((s) => s.salvamento)
  const visit = useEstado((s) => s.visita)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 2000)
    return () => clearInterval(timer)
  }, [])
  const plots = visit?.horta ?? save.horta
  return (
    <>
      {house.instances
        .filter(
          (i) =>
            MORADA_CATALOG.pieces[i.pieceId] && isPlantingPiece(MORADA_CATALOG.pieces[i.pieceId]!),
        )
        .map((instance) => {
          const plot = plots.find((p) => p.id === plantingId(instance.id))
          if (!plot?.semente) return null
          const phase = estagio(plot, now, geladeiraEm(save))
          if (phase === 'vazio' || phase === 'semente') return null
          const t = moradaTransform(house, instance)
          const growth = Math.max(0.25, Math.min(1, progresso(plot, now, geladeiraEm(save))))
          const pieceId =
            plot.semente === 'milho'
              ? 'cidade/fazenda/milho_pe_solto'
              : plot.semente === 'tomate'
                ? 'cidade/fazenda/canteiro_tomate_estaqueado'
                : 'cidade/fazenda/repolho_solto'
          return (
            <group key={instance.id} position={t.position} rotation-y={t.rotation}>
              <group
                scale={[
                  plot.semente === 'tomate' ? 0.85 : 1,
                  growth,
                  plot.semente === 'tomate' ? 0.85 : 1,
                ]}
              >
                <MoradaPieceView
                  instance={{
                    id: `crop-${instance.id}`,
                    pieceId,
                    position: [0, plot.semente === 'tomate' ? 0.08 : 0.25, 0],
                    rotation: 0,
                  }}
                />
              </group>
            </group>
          )
        })}
    </>
  )
}

function FunctionalAppearances({
  house,
  roots,
}: {
  house: MoradaHouse
  roots: ReadonlyMap<string, Object3D>
}) {
  const projects = useEstado((s) => s.salvamento.projetos)
  const visiting = useEstado((s) => s.visita !== null)
  if (visiting) return null
  return (
    <>
      {house.instances.map((instance) => {
        const object = moradaFunction(instance)
        const root = roots.get(instance.id)
        return object && root ? (
          <group key={instance.id}>
            <MoradaAppearance
              object={object}
              appearance={projects[object]?.aparencia ?? null}
              model={root}
            />
            <MoradaFunctionDecor object={object} model={root} />
          </group>
        ) : null
      })}
    </>
  )
}
