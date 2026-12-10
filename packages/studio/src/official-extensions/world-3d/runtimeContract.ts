/**
 * Contrato tipado das APIs do Mundo 3D (`window.SZWorld3D`) para quem HOSPEDA o mundo: a prévia
 * (pausa do `WORLD_3D_LIFECYCLE`) e o Multiplayer (MP-38), que mostra numa camada própria o que o
 * kernel decidiu e compila o mapa de colisão do mundo publicado. Implementação: `runtimeHost.ts`.
 * As funções são propriedades NÃO enumeráveis do global, fora da lista de blocos da criança.
 * `WORLD_3D_HOST_API_KEYS` é conferido contra o runtime avaliado (`__tests__/hostApi.test.ts`).
 *
 * Convenções:
 * - unidades: 1 unidade = 1 metro do mundo; y para cima; a origem é o centro do terreno; a frente
 *   do avatar é +z local (a mesma do personagem da criança);
 * - `setPose` usa o quaternion `[x, y, z, w]` (w por último, o formato do kernel); um quaternion
 *   já unitário (até 1e-6) entra como veio; os outros são normalizados; valores não finitos ou
 *   quaternion nulo são recusados (devolve `false` e nada muda);
 * - `setScaleXYZ` aceita só escala positiva e finita por eixo;
 * - `createCapsule` recebe o raio e a ALTURA TOTAL (as duas pontas incluídas), em pé no eixo y,
 *   centrada na origem; o avatar tem a origem nos pés.
 */
import type { Camera, Object3D, Scene, WebGLRenderer } from 'three'
import { MULTIPLAYER_PRESENTATION_MAX_OBJECTS } from '../multiplayer/presentationLimits'

/** A cena vigente: um marcador congelado por mundo carregado. */
export interface World3dScene {
  readonly serial: number
  readonly scene: Scene
  readonly camera: Camera
  /** Só para leitura de quem hospeda (por exemplo `info.memory`, a conta de recursos da GPU). */
  readonly renderer: Pick<WebGLRenderer, 'info'>
}

/**
 * Avisos do ciclo de vida, numa microtarefa e em fila, um por mudança:
 * - `scene`: o mundo ficou pronto (`start`);
 * - `restart`: o reinício leve ("Jogar de novo"): a cena fica, o jogo da criança volta ao começo;
 * - `pause`/`resume`: a pausa de quem hospeda (separada da pausa da criança);
 * - `dispose`: tudo foi descartado; a cena vira `null` e a pausa acaba. Uma nova carga é um
 *   documento novo.
 */
export type World3dLifecycleType = 'scene' | 'restart' | 'pause' | 'resume' | 'dispose'

export interface World3dLifecycleEvent {
  readonly type: World3dLifecycleType
  readonly scene: World3dScene | null
}

export interface World3dPrimitiveOptions {
  readonly color?: string
}

export type World3dHostCameraMode = 'seguir' | 'topo' | 'cinema'

/**
 * Objetos de quem hospeda: fora dos colisores, das moedas, das portas, do minimapa e dos ganchos
 * da criança, com teto próprio de `WORLD_3D_PRESENTATION_MAX_OBJECTS` por cena, somando as
 * camadas. Morrem com a cena.
 */
export interface World3dPresentationLayer {
  /** Um grupo vazio para juntar peças com `add` (uma forma de vários colisores). */
  createModel(): Object3D | null
  /** Põe `part` dentro de `parent` (os dois da mesma camada; sem ciclo). */
  add(parent: Object3D, part: Object3D): boolean
  createBox(options?: World3dPrimitiveOptions): Object3D | null
  createSphere(options?: World3dPrimitiveOptions): Object3D | null
  createCylinder(options?: World3dPrimitiveOptions): Object3D | null
  createCapsule(
    options?: World3dPrimitiveOptions & { readonly radius?: number; readonly height?: number },
  ): Object3D | null
  /**
   * Avatar com o visual da pessoa da criança: o modelo do Molda quando ele já chegou, o boneco
   * enquanto não (a troca acontece no quadro seguinte à chegada, na mesma pose). Origem nos pés;
   * `height` (metros) põe o boneco ou o modelo nessa altura (padrão: a altura da criança).
   */
  createAvatar(options?: World3dPrimitiveOptions & { readonly height?: number }): Object3D | null
  /** Tira o objeto (e o que está nele) e devolve as vagas; descarta só o que era dele. */
  remove(object: Object3D): boolean
  setPose(
    object: Object3D,
    x: number,
    y: number,
    z: number,
    qx: number,
    qy: number,
    qz: number,
    qw: number,
  ): boolean
  setScaleXYZ(object: Object3D, x: number, y: number, z: number): boolean
  /** Cor de uma primitiva ou da roupa do boneco (o modelo do Molda fica com as cores dele). */
  setColor(object: Object3D, color: string): boolean
  setVisible(object: Object3D, visible: boolean): boolean
  /** Anel no chão marcando o objeto escolhido por quem olha (estado pessoal, só desta tela). */
  setSelected(object: Object3D, selected: boolean | { readonly color?: string }): boolean
  isSelected(object: Object3D): boolean
  /**
   * Estado do avatar ('parado', 'andando', 'correndo', 'pulando'…): toca a animação que a
   * criança amarrou ao personagem; vazio volta ao automático (pela velocidade da pose).
   */
  setState(object: Object3D, state: string): boolean
  stateOf(object: Object3D): string
  /** Partículas num ponto do mundo (um efeito confirmado). */
  burst(x: number, y: number, z: number): boolean
  count(): number
  /** Falso depois de `dispose` ou do fim da cena. */
  alive(): boolean
  readonly budget: number
  dispose(): void
}

/** O terreno amostrado: `rows` ao longo de z, `columns` ao longo de x, linha por linha. */
export interface World3dTerrainSamples {
  readonly rows: number
  readonly columns: number
  /** Alturas em metros, arredondadas ao centímetro; `heights[row * columns + column]`. */
  readonly heights: readonly number[]
  readonly sizeX: number
  readonly sizeZ: number
}

/** Um colisor do mundo publicado: círculo no chão (o motor não guarda a altura). */
export interface World3dMapCollider {
  readonly x: number
  readonly z: number
  readonly r: number
  /** A altura do chão no centro do colisor. */
  readonly ground: number
}

/**
 * A foto do mundo publicado, tirada uma vez quando tudo carregou (o terreno, os colisores e os
 * limites do jogador). O que nasce ou muda durante o jogo não entra nela.
 */
export interface World3dCollisionMapExport {
  readonly version: 1
  readonly worldSize: number
  /** Onde o jogador da criança pode andar (o motor segura a pessoa dentro destes limites). */
  readonly bounds: {
    readonly minX: number
    readonly maxX: number
    readonly minZ: number
    readonly maxZ: number
  }
  readonly terrain: World3dTerrainSamples
  readonly colliders: readonly World3dMapCollider[]
  readonly waterLevel: number | null
  /** `'molda'` quando o mundo usa um cenário do Molda Cenários. */
  readonly scene: 'molda' | null
}

export type World3dCollisionMapResult =
  | { readonly ok: true; readonly map: World3dCollisionMapExport }
  | { readonly ok: false; readonly code: 'MAP_NOT_READY' | 'MAP_MODELS_PENDING' }

/** O que quem hospeda o mundo usa do `window.SZWorld3D`. */
export interface World3dHostApi {
  currentScene(): World3dScene | null
  onLifecycle(listener: (event: World3dLifecycleEvent) => void): () => void
  pause(): boolean
  resume(): boolean
  isPaused(): boolean
  /**
   * Partida compartilhada: a pessoa, o carro e o barco da criança param e somem, e o que eles
   * disparam no mundo (moedas, portas, corrida) espera. Volta com `restoreLocalPlayer` ou no fim
   * da cena.
   */
  suspendLocalPlayer(scene: World3dScene): boolean
  restoreLocalPlayer(scene: World3dScene): boolean
  isLocalPlayerSuspended(): boolean
  createPresentationLayer(
    scene: World3dScene,
    options?: { readonly budget?: number },
  ): World3dPresentationLayer | null
  /**
   * Câmera de quem hospeda: acompanha `object` (da camada) POR CIMA do modo de câmera da criança,
   * sem mudar o modo dela; o tremor continua valendo.
   */
  hostFollowCamera(
    scene: World3dScene,
    object: Object3D,
    options?: { readonly mode?: World3dHostCameraMode },
  ): boolean
  /** Solta a câmera: a pose de antes volta e o modo da criança segue valendo. */
  releaseHostCamera(scene: World3dScene): boolean
  exportCollisionMap(): World3dCollisionMapResult
  disposeAll(): void
  cameraShake(strength: number, seconds: number): void
}

/** As chaves de quem hospeda, não enumeráveis no global (`cameraShake` é bloco da criança). */
export const WORLD_3D_HOST_API_KEYS = [
  'currentScene',
  'onLifecycle',
  'pause',
  'resume',
  'isPaused',
  'suspendLocalPlayer',
  'restoreLocalPlayer',
  'isLocalPlayerSuspended',
  'createPresentationLayer',
  'hostFollowCamera',
  'releaseHostCamera',
  'exportCollisionMap',
] as const satisfies readonly (keyof World3dHostApi)[]

/**
 * Teto de objetos de apresentação por cena, somando as camadas (o mesmo do runtime): o orçamento
 * comum dos motores 3D, derivado dos limites da simulação (`presentationLimits.ts`).
 */
export const WORLD_3D_PRESENTATION_MAX_OBJECTS = MULTIPLAYER_PRESENTATION_MAX_OBJECTS

/** Amostras por lado do terreno exportado (o teto do heightfield do kernel). */
export const WORLD_3D_MAP_SAMPLES = 65

/**
 * Vínculo nativo do Multiplayer (Etapa 3.4, decisão de 06/12/2026: o personagem que a criança cria
 * vira o jogador). Só a variante Multiplayer do runtime (`multiplayerRuntime.ts`) tem a porta.
 *
 * A pose confirmada é a dos PÉS do personagem (a origem dele): x, y e z em metros e o quaternion
 * `[x, y, z, w]` do kernel. O personagem fica em pé: do giro só vale a volta em torno de y.
 */
export interface World3dConfirmedPose {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly qx: number
  readonly qy: number
  readonly qz: number
  readonly qw: number
}

/**
 * O personagem a pé desta execução: o valor que "Criar o personagem a pé" (`person`) devolve na
 * variante Multiplayer. Opaco; só a porta prova a identidade.
 */
export type World3dPersonToken = object

export interface World3dNativeEntityBinding {
  apply(pose: World3dConfirmedPose): void
  /** Solta o personagem: ele volta a ficar com a partida compartilhada (suspenso, sem aparecer). */
  release(): void
  /** O mesmo que soltar: a entidade saiu ou mudou de dono. */
  retire(): void
}

export interface World3dNativePresentation {
  /** Uma fase privada por quadro, no começo dele, antes dos passos e do "A cada quadro". */
  present(prepare: () => void, onError: (error: unknown) => void): () => void
  /** Liga o personagem a pé criado nesta execução. */
  bind(person: World3dPersonToken, onClosed?: () => void): World3dNativeEntityBinding
  /** A câmera do mundo acompanha o personagem vinculado; a função devolvida solta. */
  follow(binding: World3dNativeEntityBinding): () => void
  /** Encerra os vínculos desta execução (o personagem de antes não liga mais). */
  reset(): void
  dispose(): void
}

/** Instalado pelo bootstrap oficial antes do motor; o motor entrega a porta no fim do módulo. */
export interface World3dNativeHostBootstrap {
  registerWorld3D(presentation: World3dNativePresentation): void
}
