/**
 * Contrato tipado das APIs do Jogo 3D (`window.SZGame3D`) para quem HOSPEDA o jogo: a prévia
 * (pausa, recomeço e descarte do `GAME_3D_LIFECYCLE`) e o Multiplayer (MP-36), que mostra numa
 * camada própria o que o kernel decidiu.
 *
 * O runtime continua sendo um texto concatenado (`runtime.ts`); este arquivo só descreve, em
 * TypeScript, o que ele exporta. `GAME_3D_HOST_API_KEYS` é conferido contra as chaves reais do
 * runtime avaliado (`__tests__/hostApi.test.ts`).
 *
 * Convenções:
 * - unidades: 1 unidade = 1 bloco do motor; y para cima; mão direita;
 * - `setQuaternion` usa `[x, y, z, w]` (w por último); um quaternion já unitário (até 1e-6) entra
 *   como veio e os outros são normalizados; valores não finitos ou quaternion nulo são recusados
 *   (devolve `false` e o objeto não muda); o giro em graus continua em `setRotation`/`getRot`;
 * - `setScaleXYZ` aceita só escala positiva por eixo e conserva as medidas (escala negativa
 *   espelharia o objeto e o sentido dos giros); o clamp didático continua só em `setScale`;
 * - `createCapsule` recebe o raio e a ALTURA TOTAL (as duas pontas incluídas), em pé no eixo y.
 */
import type { Camera, Object3D, Scene } from 'three'
import { MULTIPLAYER_PRESENTATION_MAX_OBJECTS } from '../multiplayer/presentationLimits'

/** Uma cena viva do Jogo 3D (o `world` de `createScene`); os demais campos são do motor. */
export interface Game3dScene {
  readonly scene: Scene
  /** A câmera ativa: o motor troca o objeto quando muda de modo, então é lida na hora. */
  readonly camera: Camera
}

/**
 * Avisos do ciclo de vida, entregues fora das chamadas de quem escuta (fila, sem reentrância):
 * - `scene`: a cena vigente mudou fora de um recomeço (criada, trocada ou descartada);
 * - `restart`: o recomeço terminou; a cena do evento é a nova (ou `null` se a fábrica falhou
 *   antes de criar uma). Uma cena descartada nunca volta a ser a vigente;
 * - `pause`/`resume`: a pausa do anfitrião (teclas soltas, laços, regras e animações parados);
 * - `dispose`: tudo foi descartado (um recomeço que estava na fila não roda mais; a pausa acaba).
 */
export type Game3dLifecycleType = 'scene' | 'restart' | 'pause' | 'resume' | 'dispose'

export interface Game3dLifecycleEvent {
  readonly type: Game3dLifecycleType
  /** A cena vigente no momento do aviso. */
  readonly scene: Game3dScene | null
}

export interface Game3dPrimitiveOptions {
  readonly color?: string
}

/**
 * Objetos de quem hospeda o jogo: fora do teto de 300 objetos do projeto, da mira e do clique da
 * criança, da física local e dos grupos, com teto próprio por cena
 * (`GAME_3D_PRESENTATION_MAX_OBJECTS`, somando as camadas). Até esse mesmo número de camadas
 * podem coexistir, incluindo as vazias que ainda possuem um grupo. Morrem com a cena.
 */
export interface Game3dPresentationLayer {
  /** Um modelo vazio (grupo) para juntar peças com `add`. */
  createModel(): Object3D | null
  createBox(options?: Game3dPrimitiveOptions & { readonly size?: number }): Object3D | null
  createSphere(options?: Game3dPrimitiveOptions & { readonly radius?: number }): Object3D | null
  createCylinder(
    options?: Game3dPrimitiveOptions & { readonly radius?: number; readonly height?: number },
  ): Object3D | null
  createCapsule(
    options?: Game3dPrimitiveOptions & { readonly radius?: number; readonly height?: number },
  ): Object3D | null
  /** Modelo .glb do projeto, pelo nome: cubo de reserva até o arquivo chegar (ou se falhar). */
  createModelFile(name: string, size: number): Object3D | null
  /** Pendura uma peça num modelo, os dois desta camada. */
  add(parent: Object3D, part: Object3D): boolean
  /** Tira o objeto (e as peças nele) e devolve as vagas; descarta só o que era dele. */
  remove(object: Object3D): boolean
  count(): number
  /** Falso depois de `dispose` ou do descarte da cena. */
  alive(): boolean
  readonly budget: number
  dispose(): void
}

/** O que quem hospeda o jogo usa do `window.SZGame3D`. */
export interface Game3dHostApi {
  currentScene(): Game3dScene | null
  onLifecycle(listener: (event: Game3dLifecycleEvent) => void): () => void
  pause(): void
  resume(): void
  isPaused(): boolean
  restart(): void
  disposeAll(): void
  createPresentationLayer(
    scene: Game3dScene,
    options?: { readonly budget?: number },
  ): Game3dPresentationLayer | null
  createCapsule(
    scene: Game3dScene,
    options?: Game3dPrimitiveOptions & { readonly radius?: number; readonly height?: number },
  ): Object3D | null
  setPosition(object: Object3D, x: number, y: number, z: number): void
  setQuaternion(object: Object3D, x: number, y: number, z: number, w: number): boolean
  getQuaternion(object: Object3D): [number, number, number, number] | null
  setScaleXYZ(object: Object3D, x: number, y: number, z: number): boolean
  setColor(object: Object3D, color: string): void
  setVisible(object: Object3D, mode: 'show' | 'hide'): void
  setTexture(object: Object3D, name: string, repeat?: number): void
  cameraMode(scene: Game3dScene, mode: string, object?: Object3D): void
  cameraDistance(scene: Game3dScene, distance: number, height: number): void
  setCameraPosition(scene: Game3dScene, x: number, y: number, z: number): void
  cameraShake(strength: number, seconds: number): void
  /**
   * Câmera de quem hospeda: acompanha `object` (distância atrás em z e altura) POR CIMA do modo de
   * câmera do projeto, sem mudar o modo, o alvo, a distância nem a câmera da criança.
   */
  hostFollowCamera(
    scene: Game3dScene,
    object: Object3D,
    options?: { readonly distance?: number; readonly height?: number },
  ): boolean
  /** Solta a câmera de quem hospeda: a pose de antes volta e o modo do projeto segue valendo. */
  releaseHostCamera(scene: Game3dScene): boolean
}

export const GAME_3D_HOST_API_KEYS = [
  'currentScene',
  'onLifecycle',
  'pause',
  'resume',
  'isPaused',
  'restart',
  'disposeAll',
  'createPresentationLayer',
  'createCapsule',
  'setPosition',
  'setQuaternion',
  'getQuaternion',
  'setScaleXYZ',
  'setColor',
  'setVisible',
  'setTexture',
  'cameraMode',
  'cameraDistance',
  'setCameraPosition',
  'cameraShake',
  'hostFollowCamera',
  'releaseHostCamera',
] as const satisfies readonly (keyof Game3dHostApi)[]

/** Teto de objetos de apresentação por cena, somando todas as camadas (o mesmo do runtime). */
export const GAME_3D_PRESENTATION_MAX_OBJECTS = MULTIPLAYER_PRESENTATION_MAX_OBJECTS

/**
 * Capacidade privada do executor Multiplayer (Etapa 3): não faz parte de `SZGame3D` nem dos
 * blocos. A pose confirmada que a partida aplica ao objeto vinculado, nas unidades do motor
 * (1 unidade = 1 bloco, y para cima): o centro do objeto e o quaternion `[x, y, z, w]`. O tamanho
 * continua o do objeto que a criança criou.
 */
export interface Game3dConfirmedPose {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly qx: number
  readonly qy: number
  readonly qz: number
  readonly qw: number
}
export interface Game3dNativeEntityBinding {
  apply(pose: Game3dConfirmedPose): void
  /** Solta o objeto: ele volta a ser local, como era. */
  release(): void
  /** Solta e esconde o objeto da partida (a entidade saiu ou mudou de dono). */
  retire(): void
}
export interface Game3dNativePresentation {
  /** Uma fase privada por quadro da cena vigente, antes dos blocos "a cada quadro" da criança. */
  present(prepare: () => void, onError: (error: unknown) => void): () => void
  /** Liga um objeto nascido por `createBox`/`createSphere`/`createModelFile`… nesta execução. */
  bind(object: Object3D, onClosed?: () => void): Game3dNativeEntityBinding
  /** A câmera de quem hospeda acompanha o objeto vinculado; a função devolvida solta. */
  follow(binding: Game3dNativeEntityBinding): () => void
  /** Recomeço: encerra os vínculos desta execução. */
  reset(): void
  dispose(): void
}

/** Instalado pelo bootstrap oficial antes do motor; o motor entrega a porta no fim do módulo. */
export interface Game3dNativeHostBootstrap {
  registerGame3d(presentation: Game3dNativePresentation): void
}
