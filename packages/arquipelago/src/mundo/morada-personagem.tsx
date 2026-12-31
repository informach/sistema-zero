import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import {
  CapsuleCollider,
  type RapierRigidBody,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
} from '@react-three/rapier'
import { avatarDoPack } from '@sistemazero/avatar-quarto/avatar/pack-catalog'
import { PackAvatarRig, PackRigBoundary } from '@sistemazero/avatar-quarto/avatar/pack-rig'
import type { MoradaHouse } from '@sistemazero/avatar-quarto/morada/catalog'
import {
  type ComponentRef,
  type RefObject,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { type AnimationAction, type Group, Vector3 } from 'three'
import { lojaDoConforto } from '../estado/conforto'
import { useEstado, useJogo } from '../estado/contexto'
import { casaMoradaStore, PAINEL_DA_MORADA } from '../estado/morada'
import { nomeNoJogo, useClipesDoJogo } from '../personagem/avatar-do-jogo'
import {
  BracoComObjeto,
  camadasDoBraco,
  DedosNoCabo,
  equipamentoDaMao,
} from '../personagem/objeto-na-mao'
import { MULTIPLICADOR_DA_RAPIDEZ } from '../sistemas/conforto'
import { criarGestoEmAndamento, type ObjetoDoGesto, passoDoGesto } from '../sistemas/gestos'
import {
  CLIPES_DO_JOGO,
  criarLocomocao,
  criarPoseDosClipes,
  type EntradaDaLocomocao,
  passoDaLocomocao,
  poseDosClipes,
} from '../sistemas/locomocao'
import { MORADA_NATIVE } from '../sistemas/morada'
import { moradaRestPose } from '../sistemas/morada-descanso'
import { jogoPausadoNaMorada } from '../sistemas/pausa'
import { maisPerto } from './interativos'
import { CONTROLE_DA_CAMERA as CAMERA } from './medidas'
import { findMoradaSpawn, moradaCapsuleFree, MORADA_BODY as nativeBody } from './morada-chegada'

export function NativeActor({
  house,
  blocked,
  ready,
}: {
  house: MoradaHouse
  blocked: boolean
  ready: boolean
}) {
  const { controle, loja, plataforma, interativos, movimento } = useJogo()
  const casa = casaMoradaStore(loja, plataforma)
  // Os gestos da casa (plantar, regar e colher na horta): o mesmo pedido do mundo, feito aqui.
  const [gesto] = useState(() => criarGestoEmAndamento(movimento.gestos))
  const [objetoDoGesto, setObjetoDoGesto] = useState<ObjetoDoGesto | null>(null)
  const objetoMostrado = useRef<ObjetoDoGesto | null>(null)
  const conforto = lojaDoConforto(loja)
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', 'Área 3D da casa')
    const focus = () => canvas.focus({ preventScroll: true })
    focus()
    canvas.addEventListener('pointerdown', focus)
    return () => canvas.removeEventListener('pointerdown', focus)
  }, [canvas])
  const { world, rapier } = useRapier()
  const body = useRef<RapierRigidBody>(null)
  const visual = useRef<Group>(null)
  const rig = useRef<Group>(null)
  const camera = useRef<ComponentRef<typeof OrbitControls>>(null)
  const spawn = useMemo<[number, number, number]>(() => [0, nativeBody.centerToFoot + 0.06, 0], [])
  const arrival = useRef(0)
  const usages = useRef(controle.usar)
  const recenter = useRef(controle.recentrar)
  const resting = useRef<string | null>(null)
  const velocity = useRef(0)
  const pulos = useRef(controle.pulos)
  const moving = useRef<EntradaDaLocomocao>({
    velocidade: 0,
    noChao: true,
    velY: 0,
    nadando: false,
    especial: null,
  })
  const horizontal = useRef({ x: 0, z: 0 })
  const kcc = useMemo(() => {
    const c = world.createCharacterController(0.02)
    c.enableAutostep(MORADA_NATIVE.step, 0.1, true)
    c.enableSnapToGround(0.25)
    c.setMaxSlopeClimbAngle(Math.PI / 6)
    c.setMinSlopeSlideAngle(Math.PI / 3)
    return c
  }, [world])
  useEffect(() => () => world.removeCharacterController(kcc), [world, kcc])
  useEffect(() => () => loja.getState().definirAlvo(null), [loja])
  useBeforePhysicsStep(() => {
    const b = body.current
    if (!b || blocked || jogoPausadoNaMorada(loja.getState()) || !ready) {
      if (b) b.setNextKinematicTranslation(b.translation())
      usages.current = controle.usar
      pulos.current = controle.pulos
      return
    }
    // Aguarda o primeiro passo atualizar as estruturas de consulta do Rapier.
    if (arrival.current === 0) {
      arrival.current = 1
      return
    }
    if (arrival.current === 1) {
      const point = findMoradaSpawn(house, (p) => moradaCapsuleFree(world, rapier, p, b.handle))
      if (!point) {
        casa.setState({ error: 'Deixe uma chegada livre no lote antes de entrar em Viver.' })
        arrival.current = 3
        return
      }
      b.setTranslation({ x: point[0], y: point[1], z: point[2] }, true)
      b.setNextKinematicTranslation({ x: point[0], y: point[1], z: point[2] })
      arrival.current = 2
      if (visual.current) visual.current.visible = true
    }
    if (arrival.current !== 2) return
    const current = b.translation()
    const target = maisPerto(interativos, current.x, current.z, false, false, current.y)
    loja.getState().definirAlvo(target)
    const used = controle.usar !== usages.current
    usages.current = controle.usar
    if (loja.getState().descanso) {
      const rest = casa.getState().resting
      const instance = house.instances.find((i) => i.id === rest?.instanceId)
      const pose = rest && instance && moradaRestPose(house, instance, rest.mode)
      if (!pose || controle.eixoX || controle.eixoZ || used || controle.pulos !== pulos.current) {
        casa.getState().stopRest()
      } else {
        if (resting.current !== rest.instanceId) {
          const candidates = [...pose.candidates].sort(
            (a, c) =>
              (a[0] - current.x) ** 2 +
              (a[2] - current.z) ** 2 -
              ((c[0] - current.x) ** 2 + (c[2] - current.z) ** 2),
          )
          const point = candidates.find(
            (p) =>
              Math.abs(p[0]) < house.lot.size[0] / 2 - nativeBody.radius &&
              Math.abs(p[2]) < house.lot.size[1] / 2 - nativeBody.radius &&
              moradaCapsuleFree(world, rapier, p, b.handle),
          )
          if (!point) {
            casa.getState().stopRest()
            return
          }
          b.setTranslation({ x: point[0], y: point[1], z: point[2] }, true)
          b.setNextKinematicTranslation({ x: point[0], y: point[1], z: point[2] })
          resting.current = rest.instanceId
        }
        const p = b.translation()
        visual.current?.position.set(
          pose.visual[0] - p.x,
          pose.visual[1] - p.y,
          pose.visual[2] - p.z,
        )
        if (visual.current) visual.current.rotation.y = pose.rotation
        horizontal.current = { x: 0, z: 0 }
        velocity.current = 0
        // Descansando, nenhum gesto (o pedido que chegar agora passa).
        passoDoGesto(gesto, movimento, { dt: 1 / 60, andou: false, livre: false })
        moving.current = {
          ...moving.current,
          velocidade: 0,
          velY: 0,
          especial: rest.mode,
          gesto: null,
        }
        return
      }
    }
    resting.current = null
    if (casa.getState().resting) casa.getState().stopRest()
    visual.current?.position.set(0, -nativeBody.centerToFoot - 0.02, 0)
    if (used && target) {
      interativos.get(target.id)?.agir()
      if (loja.getState().painelAberto !== PAINEL_DA_MORADA) return
    }
    const dt = 1 / 60
    const position = b.translation()
    const x = controle.eixoX
    const z = -controle.eixoZ
    const magnitude = Math.max(1, Math.hypot(x, z))
    const speed = controle.correr ? MORADA_NATIVE.run : MORADA_NATIVE.walk
    const angle = camera.current?.getAzimuthalAngle() ?? 0
    const targetX = ((x * Math.cos(angle) + z * Math.sin(angle)) * speed) / magnitude
    const targetZ = ((-x * Math.sin(angle) + z * Math.cos(angle)) * speed) / magnitude
    const easing = 1 - Math.exp(-(x || z ? 3.5 : 5) * dt)
    horizontal.current.x += (targetX - horizontal.current.x) * easing
    horizontal.current.z += (targetZ - horizontal.current.z) * easing
    const { x: dx, z: dz } = horizontal.current
    if (controle.pulos !== pulos.current && kcc.computedGrounded())
      velocity.current = MORADA_NATIVE.jump
    pulos.current = controle.pulos
    velocity.current -= MORADA_NATIVE.gravity * dt
    const collider = b.collider(0)
    if (!collider) return
    kcc.computeColliderMovement(
      collider,
      { x: dx * dt, y: velocity.current * dt, z: dz * dt },
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      (other) => other.parent()?.handle !== b.handle,
    )
    const movement = kcc.computedMovement()
    if (kcc.computedGrounded() && velocity.current < 0) velocity.current = 0
    const nextPosition = {
      x: Math.max(
        -house.lot.size[0] / 2 + 0.3,
        Math.min(house.lot.size[0] / 2 - 0.3, position.x + movement.x),
      ),
      y: position.y + movement.y,
      z: Math.max(
        -house.lot.size[1] / 2 + 0.3,
        Math.min(house.lot.size[1] / 2 - 0.3, position.z + movement.z),
      ),
    }
    b.setNextKinematicTranslation(nextPosition)
    const actualX = nextPosition.x - position.x
    const actualZ = nextPosition.z - position.z
    const andou = Math.hypot(controle.eixoX, controle.eixoZ) > 0.3 || velocity.current > 0
    passoDoGesto(gesto, movimento, { dt, andou, livre: kcc.computedGrounded() })
    if (gesto.objeto !== objetoMostrado.current) {
      objetoMostrado.current = gesto.objeto
      setObjetoDoGesto(gesto.objeto)
    }
    moving.current = {
      velocidade: Math.hypot(actualX, actualZ) / dt,
      noChao: kcc.computedGrounded(),
      velY: velocity.current,
      nadando: false,
      especial: null,
      gesto: gesto.qual,
      gestoVez: gesto.vez,
    }
    if (visual.current && moving.current.velocidade > 0.05) {
      const target = Math.atan2(actualX, actualZ)
      const turn = Math.atan2(
        Math.sin(target - visual.current.rotation.y),
        Math.cos(target - visual.current.rotation.y),
      )
      visual.current.rotation.y += turn * (1 - Math.exp(-9 * dt))
    }
  })
  useFrame((_, delta) => {
    const p = body.current?.translation()
    const controls = camera.current
    if (!p || !controls) return
    const target = new Vector3(p.x, p.y + 0.3, p.z)
    const offset = target.clone().sub(controls.target)
    controls.object.position.add(offset)
    controls.target.copy(target)
    if (!blocked || loja.getState().painelAberto === 'foto') {
      const prefs = conforto.getState().conforto
      const k = MULTIPLICADOR_DA_RAPIDEZ[prefs.rapidez]
      const dt = Math.min(delta, 0.1)
      const commanded =
        controle.cameraX !== 0 || controle.cameraY !== 0 || recenter.current !== controle.recentrar
      const damping = controls.enableDamping
      // Os setters já aplicam um ângulo absoluto. O amortecimento do arraste
      // reduziria novamente cada passo do analógico e atrasaria o recentralizar.
      if (commanded) controls.enableDamping = false
      if (controle.cameraX)
        controls.setAzimuthalAngle(
          controls.getAzimuthalAngle() - controle.cameraX * CAMERA.giroDoAnalogico * k * dt,
        )
      if (controle.cameraY)
        controls.setPolarAngle(
          Math.max(
            0.1,
            Math.min(
              Math.PI / 2,
              controls.getPolarAngle() +
                controle.cameraY *
                  CAMERA.inclinacaoDoAnalogico *
                  k *
                  (prefs.inverterVertical ? -1 : 1) *
                  dt,
            ),
          ),
        )
      if (recenter.current !== controle.recentrar) {
        recenter.current = controle.recentrar
        controls.setAzimuthalAngle((visual.current?.rotation.y ?? 0) + Math.PI)
      }
      if (commanded) {
        controls.update()
        controls.enableDamping = damping
      }
    }
    controls.update()
  })
  return (
    <>
      <RigidBody
        ref={body}
        type="kinematicPosition"
        colliders={false}
        position={spawn}
        enabledRotations={[false, false, false]}
      >
        <CapsuleCollider args={[nativeBody.halfHeight, nativeBody.radius]} />
        <group ref={visual} visible={false} position={[0, -nativeBody.centerToFoot - 0.02, 0]}>
          <PackRigBoundary>
            <Suspense fallback={null}>
              <NativeRig rig={rig} moving={moving} blocked={blocked} objeto={objetoDoGesto} />
            </Suspense>
          </PackRigBoundary>
        </group>
      </RigidBody>
      <OrbitControls
        ref={camera}
        makeDefault
        minDistance={2}
        maxDistance={12}
        maxPolarAngle={Math.PI / 2}
      />
    </>
  )
}

const nativeLocomotion = { escala: 1, andar: MORADA_NATIVE.walk, correr: MORADA_NATIVE.run }

function NativeRig({
  rig,
  moving,
  blocked,
  objeto,
}: {
  rig: RefObject<Group | null>
  moving: RefObject<EntradaDaLocomocao>
  blocked: boolean
  /** O objeto do gesto (o regador ao regar), na mão direita com os dedos fechados. */
  objeto: ObjetoDoGesto | null
}) {
  const { loja } = useJogo()
  const slots = useEstado((s) => s.avatar.slots)
  const avatar = useMemo(() => avatarDoPack(slots), [slots])
  const actions = useRef<Record<string, AnimationAction | null>>({})
  const clips = useClipesDoJogo()
  const locomotion = useRef(criarLocomocao())
  const pose = useRef(criarPoseDosClipes())
  const onAnimations = useCallback((all: Record<string, AnimationAction | null>) => {
    actions.current = all
    for (const [id, action] of Object.entries(all)) {
      if (!action) continue
      action.setEffectiveWeight(id === nomeNoJogo('parado_relaxado') ? 1 : 0)
      action.play()
      action.setEffectiveTimeScale(0)
    }
  }, [])
  useFrame((_, delta) => {
    if (blocked || jogoPausadoNaMorada(loja.getState())) return
    const state = passoDaLocomocao(
      locomotion.current,
      moving.current,
      Math.min(delta, 0.1),
      nativeLocomotion,
    )
    const current = poseDosClipes(state, pose.current)
    for (const id of CLIPES_DO_JOGO) {
      const action = actions.current[nomeNoJogo(id)]
      if (!action) continue
      action.setEffectiveWeight(current[id].peso)
      action.time = Math.min(current[id].tempo, action.getClip().duration)
    }
  })
  const onStood = () => {
    const group = rig.current
    if (!group?.parent) return
    const world = new Vector3(-group.position.x, -group.position.y, -group.position.z)
    group.parent.updateWorldMatrix(true, false)
    const local = group.parent.worldToLocal(world)
    group.position.set(-local.x, -local.y, -local.z)
  }
  const equipamento = equipamentoDaMao(objeto)
  return (
    <>
      <PackAvatarRig
        slots={avatar}
        charRef={rig}
        extraClips={clips}
        onAnimations={onAnimations}
        onStood={onStood}
        equipment={equipamento}
      />
      {objeto && camadasDoBraco(objeto).length > 0 ? (
        <BracoComObjeto key={`braco-${objeto}`} corpo={rig} objeto={objeto} pose={pose} />
      ) : null}
      {objeto && equipamento.length > 0 ? (
        <DedosNoCabo key={objeto} corpo={rig} objeto={objeto} />
      ) : null}
    </>
  )
}
