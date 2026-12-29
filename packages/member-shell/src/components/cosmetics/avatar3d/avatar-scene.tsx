'use client'

import { ContactShadows, useProgress } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  PACK_IDLE_POSE,
  PackAvatarRig,
  PackRigBoundary,
} from '@sistemazero/avatar-quarto/avatar/pack-rig'
import type { AvatarSlots } from '@sistemazero/core/avatar'
import { type RefObject, Suspense, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { recoverWebGLContext } from '../../../lib/webgl-recovery'
import { useReducedMotion } from '../room/use-reduced-motion'
import { CameraManager, type CamMode } from './camera-manager'
import { measureCharacter } from './measure'
import { framePhoto, type PhotoFraming } from './photo-framing'

type Slots = AvatarSlots
/** `portrait`: força um retrato de rosto (de frente), independente do enquadramento na tela. */
export type CaptureFn = (opts?: { portrait?: boolean }) => Promise<Blob | null>

/**
 * Estado de "carregando" ESTÁVEL p/ a cabine — espelha o `Experience.jsx` do WawaSensei: só
 * liga 50ms depois (não pisca em load instantâneo) e fica ligado por no MÍNIMO ~800ms (a
 * transformação SEMPRE dá pra ver). Sobre o `useProgress` (que some quando todo GLB carregou).
 * Tunável: subir o mínimo até 2000ms (como o WawaSensei) deixa o giro mais dramático.
 */
function useCabineLoading(): boolean {
  const { active } = useProgress()
  const [loading, setLoading] = useState(false)
  const startedAt = useRef(0)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    if (active) {
      t = setTimeout(() => {
        setLoading(true)
        startedAt.current = performance.now()
      }, 50)
    } else {
      t = setTimeout(
        () => setLoading(false),
        Math.max(0, 800 - (performance.now() - startedAt.current)),
      )
    }
    return () => clearTimeout(t)
  }, [active])
  return loading
}

/**
 * Ponte de CAPTURA: registra no pai (via `onReady`) uma função que tira a "foto" do
 * personagem. `preserveDrawingBuffer:true` + um `gl.render` forçado garantem o frame
 * (sem isso o `toBlob` sai preto). Recorta um quadrado central 512×512 (avatar redondo).
 * Só captura quando `canCapture` (cena pronta e nada carregando) — senão sai preto/meio-troca.
 */
function SnapshotBridge({
  onReady,
  canCapture,
  charRef,
  completeRef,
  photoBackground,
}: {
  onReady: (capture: CaptureFn) => void
  /** O fundo só da foto, quando a tela mostra outro. */
  photoBackground?: string
  canCapture: boolean
  charRef: RefObject<THREE.Group | null>
  /** Todas as peças mostradas estão na cena (o rig atualiza a cada quadro). */
  completeRef: RefObject<boolean>
}) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  // ref com o estado MAIS RECENTE — a captura espera a cena assentar sem travar a UI nem nagar.
  const canCaptureRef = useRef(canCapture)
  canCaptureRef.current = canCapture
  const photoBackgroundRef = useRef(photoBackground)
  photoBackgroundRef.current = photoBackground
  // Câmera de RETRATO (rosto, DE FRENTE) reusada — "Salvar" sai sempre com a cara boa,
  // independente do enquadramento de corpo inteiro / da órbita que estiver na tela.
  // O "perto" da câmera decide a precisão da profundidade: com 0,01 a roupa (1 a 2 mm acima da
  // pele) brigava com o corpo na foto. O retrato fica a uns 0,7 m do rosto.
  const portraitCam = useRef(new THREE.PerspectiveCamera(45, 1, 0.1, 20))
  const tmpBox = useRef(new THREE.Box3())
  useEffect(() => {
    const capture: CaptureFn = async (opts) => {
      // Espera a cena assentar (cabine/enquadramento) até ~2.5s — capturar no meio sai borrado.
      const start = performance.now()
      // Dois quadros antes de conferir: uma peça trocada agora só entra na conta do rig no
      // próximo quadro, e até lá o `completeRef` ainda fala da roupa anterior (no ensaio, a foto
      // tirada junto com a troca saiu sem a cabeça nova, que ainda carregava). Dentro do mesmo
      // limite: com a aba em segundo plano o navegador para os quadros, e a espera não pode
      // ficar pendurada.
      const nextFrame = () =>
        new Promise<boolean>((resolve) => {
          const left = 2500 - (performance.now() - start)
          if (left <= 0) return resolve(false)
          let timer: ReturnType<typeof setTimeout> | undefined
          const id = requestAnimationFrame(() => {
            clearTimeout(timer)
            resolve(true)
          })
          timer = setTimeout(() => {
            cancelAnimationFrame(id)
            resolve(false)
          }, left)
        })
      for (let i = 0; i < 2; i++) if (!(await nextFrame())) return null
      // E com todas as peças na cena: uma peça trocada ainda carregando ficaria fora da medida.
      while (!canCaptureRef.current || !completeRef.current) {
        if (performance.now() - start > 2500) return null
        await new Promise((r) => setTimeout(r, 60))
      }
      let cam: THREE.Camera = camera
      // A imagem do avatar é um QUADRADO central (recorte abaixo). Para garantir que o conteúdo
      // certo caiba nesse quadrado (sem cortar cabeça/pés), a captura usa uma câmera própria:
      //  - "Salvar" (Personalizar) → RETRATO de rosto, de frente (imagem redonda sempre boa);
      //  - "Tirar foto" (Cabine)  → CORPO INTEIRO de FRENTE (a criança gira a tela só pra ADMIRAR
      //    a pose; a foto sai sempre de frente, com cabeça+pés). AMBOS via position.set + lookAt
      //    explícitos — confiável (a tentativa de "respeitar a órbita" via quaternion saía vazia).
      if (charRef.current) {
        // A caixa da pose de AGORA, vértice a vértice (ver `measureCharacter`): a caixa guardada
        // pelo three cobria só as pernas e a foto saía com a cabeça cortada.
        measureCharacter(charRef.current, tmpBox.current)
        if (!tmpBox.current.isEmpty()) {
          // Retrato (cabeça e começo dos ombros) ou corpo inteiro, de frente, cabendo no quadrado
          // central do recorte com folga (ver `framePhoto`).
          framePhoto(portraitCam.current, tmpBox.current, gl.domElement, opts?.portrait === true)
          cam = portraitCam.current
        }
      }
      const naTela = scene.background
      if (photoBackgroundRef.current) scene.background = new THREE.Color(photoBackgroundRef.current)
      gl.render(scene, cam)
      scene.background = naTela
      const src = gl.domElement
      const size = Math.min(src.width, src.height)
      const sx = (src.width - size) / 2
      const sy = (src.height - size) / 2
      const out = document.createElement('canvas')
      out.width = 512
      out.height = 512
      const ctx = out.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(src, sx, sy, size, size, 0, 0, 512, 512)
      return new Promise((resolve) => out.toBlob((b) => resolve(b), 'image/png'))
    }
    onReady(capture)
  }, [gl, scene, camera, onReady, charRef, completeRef])
  return null
}

/**
 * Feixe de "teleporte" (cabine do WawaSensei): cilindro brilhante que SOBE do pódio enquanto
 * `loading` (peça nova carregando) e some quando termina — acompanha o personagem que
 * encolhe/gira no `avatar-rig`. Cosmético; cor da marca. Movimento reduzido → nunca aparece.
 */
function TeleporterBeam({ loading }: { loading: boolean }) {
  const group = useRef<THREE.Group>(null)
  const beam = useRef<THREE.Mesh>(null)
  const ring = useRef<THREE.Mesh>(null)
  const reduced = useReducedMotion()
  const t = useRef(0)
  useFrame((_, dt) => {
    const wantOn = loading && !reduced
    const k = Math.min(1, dt * 4)
    t.current = reduced ? 0 : THREE.MathUtils.lerp(t.current, wantOn ? 1 : 0, k)
    const g = group.current
    if (g) {
      g.scale.y = Math.max(0.0001, t.current)
      if (!reduced) g.rotation.y += dt * (loading ? 2.2 : 0.3)
      g.visible = t.current > 0.01
    }
    const bm = beam.current?.material as THREE.MeshBasicMaterial | undefined
    if (bm) bm.opacity = 0.18 * t.current
    const rm = ring.current?.material as THREE.MeshBasicMaterial | undefined
    if (rm) rm.opacity = 0.65 * t.current
  })
  return (
    <group ref={group} scale={[1, 0.0001, 1]} visible={false}>
      <mesh ref={beam} position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 1.4, 28, 1, true]} />
        <meshBasicMaterial
          color="#7cf3ff"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={ring} position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.03, 28]} />
        <meshBasicMaterial color="#7cf3ff" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

/**
 * Conteúdo da cena (dentro do `<Canvas>` p/ usar `useProgress`/`useThree`). O personagem fica em
 * pé UMA vez (`onStood` → `ready`); a câmera enquadra só em [mode, ready] (não a cada peça/cor —
 * fim do "recarrega a cena"); a cabine gira por `loading` (com duração mínima visível). Captura
 * liberada quando `ready && !loading`.
 */
function SceneContents({
  slots,
  pose,
  poseTake,
  mode,
  dark,
  onReady,
  framing,
  background,
  photoBackground,
}: {
  slots: Slots
  pose: string
  poseTake?: number
  mode: CamMode
  dark: boolean
  onReady: (c: CaptureFn) => void
  framing?: PhotoFraming
  background?: string
  photoBackground?: string
}) {
  const charRef = useRef<THREE.Group>(null)
  const completeRef = useRef(false)
  const [ready, setReady] = useState(false)
  const loading = useCabineLoading()
  const canCapture = ready && !loading

  return (
    <>
      <color attach="background" args={[background ?? (dark ? '#0d1117' : '#eaf4f7')]} />
      <ambientLight intensity={0.75} />
      {/* A sombra do boneco no pódio e a de um braço no corpo. A caixa da sombra é do tamanho do
          pódio com o boneco (não os 10 m de fábrica: cada ponto do mapa cobria 1 cm e as peças
          ganhavam riscos), e o `normalBias` afasta a sombra da própria superfície: sem ele a peça
          se sombreava e piscava com o corpo se mexendo (a "acne" de sombra). */}
      <directionalLight
        position={[3, 5, 4]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-camera-left={-1.2}
        shadow-camera-right={1.2}
        shadow-camera-top={1.6}
        shadow-camera-bottom={-1.2}
        shadow-camera-near={1}
        shadow-camera-far={14}
      />
      <directionalLight
        position={[-4, 3, -2]}
        intensity={0.5}
        color={dark ? '#c4f042' : '#7fd4e8'}
      />

      {/* Personagem GLB — Suspense POR peça (no rig); fica em pé UMA vez. */}
      <Suspense fallback={null}>
        <PackRigBoundary>
          <PackAvatarRig
            slots={slots}
            pose={pose}
            poseTake={poseTake}
            loading={loading}
            charRef={charRef}
            completeRef={completeRef}
            onStood={() => setReady(true)}
          />
        </PackRigBoundary>
      </Suspense>

      {/* Pódio logo abaixo dos pés. */}
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.34, 0.4, 0.06, 32]} />
        <meshStandardMaterial color={dark ? '#1b2230' : '#cfe7ee'} roughness={0.9} />
      </mesh>
      <ContactShadows position={[0, 0.005, 0]} opacity={0.45} scale={1.1} blur={2.4} far={1.2} />
      <TeleporterBeam loading={loading} />

      <CameraManager
        mode={mode}
        ready={ready}
        framing={framing}
        charRef={charRef}
        pose={`${pose}:${poseTake ?? 0}`}
      />
      <SnapshotBridge
        onReady={onReady}
        canCapture={canCapture}
        charRef={charRef}
        completeRef={completeRef}
        photoBackground={photoBackground}
      />
    </>
  )
}

/**
 * Cena 3D do configurador (a ÚNICA tela do app que monta WebGL — em todo o resto o
 * `kids-avatar` mostra a FOTO). Câmera `CameraControls`: CORPO INTEIRO em Personalizar, RETRATO
 * na Cabine de fotos. Trocar peça NÃO mexe a câmera (só a cabine gira).
 */
export function AvatarScene({
  slots,
  onReady,
  dark,
  mode = 'customize',
  pose = PACK_IDLE_POSE,
  poseTake,
  framing,
  background,
  photoBackground,
}: {
  slots: Slots
  onReady: (c: CaptureFn) => void
  dark: boolean
  mode?: CamMode
  pose?: string
  /** Muda a cada escolha de pose: a mesma pose escolhida de novo repete o movimento. */
  poseTake?: number
  /** Cabine: o enquadramento escolhido, que a prévia mostra antes da foto. */
  framing?: PhotoFraming
  /** A cor atrás do personagem. */
  background?: string
  /** O fundo da foto, quando não é o que está na tela. */
  photoBackground?: string
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      // Perto e longe na medida da cena (a câmera fica de 0,9 a 5 m do boneco): com o padrão de
      // 0,1 a 1000, numa placa de 16 bits de profundidade a roupa e a pele piscavam uma sobre a outra.
      camera={{ position: [0, 0.7, 4], fov: 45, near: 0.3, far: 30 }}
      onCreated={recoverWebGLContext}
    >
      <SceneContents
        slots={slots}
        pose={pose}
        poseTake={poseTake}
        mode={mode}
        dark={dark}
        onReady={onReady}
        framing={framing}
        background={background}
        photoBackground={photoBackground}
      />
    </Canvas>
  )
}
