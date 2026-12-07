/**
 * Contrato tipado das APIs do Jogo 3D Avançado (`window.SZGameKit3D`) para quem HOSPEDA o jogo: a
 * prévia (pausa do `GAME_3D_ADVANCED_LIFECYCLE`) e o Multiplayer (MP-37), que mostra numa camada
 * própria o que o kernel decidiu. Implementação: `runtimeHost.ts` (mais o caminho online da física
 * em `runtimePhysics.ts`). As funções são propriedades NÃO enumeráveis do global, fora da lista de
 * blocos da criança. `GAME_3D_ADVANCED_HOST_API_KEYS` é conferido contra o runtime avaliado
 * (`__tests__/hostApi.test.ts`).
 *
 * Convenções:
 * - unidades: 1 unidade = 1 bloco do motor; y para cima; mão direita; a frente do molde é +z;
 * - `setPose` usa o quaternion `[x, y, z, w]` (w por último, o formato do kernel); um quaternion
 *   já unitário (até 1e-6) entra como veio; os outros são normalizados; valores não finitos ou
 *   quaternion nulo são recusados (devolve `false` e nada muda);
 * - `setScaleXYZ` aceita só escala positiva e finita por eixo (escala negativa espelharia o
 *   objeto e o sentido dos giros);
 * - `createCapsule` recebe o raio e a ALTURA TOTAL (as duas pontas incluídas), em pé no eixo y;
 * - `moldBox` é a caixa DECLARADA das peças do molde (origem nos pés), que não muda quando um
 *   modelo .glb chega: é por ela que a instância é encaixada no collider das regras.
 */
import type { Camera, Object3D, Scene, WebGLRenderer } from 'three'
import type { Game3dConfirmedPose } from '../game-3d/runtimeContract'
import { MULTIPLAYER_PRESENTATION_MAX_OBJECTS } from '../multiplayer/presentationLimits'

/** A cena vigente: um marcador congelado por execução do mundo. */
export interface Game3dAdvancedScene {
  readonly serial: number
  readonly scene: Scene
  readonly camera: Camera
  /** Só para leitura de quem hospeda (por exemplo `info.memory`, a conta de recursos da GPU). */
  readonly renderer: Pick<WebGLRenderer, 'info'>
}

/**
 * Avisos do ciclo de vida, numa microtarefa e em fila (nunca dentro de quem chamou nem de quem
 * escuta), um por mudança:
 * - `scene`: o mundo ficou pronto, ou um `runProject` refez a receita com o mundo pronto;
 * - `restart`: uma partida nova começou (a receita rodou de novo e os moldes foram refeitos);
 * - `pause`/`resume`: a pausa de quem hospeda (separada do estado "pausado" da criança);
 * - `dispose`: tudo foi descartado; a cena vira `null` e a pausa acaba.
 * A cena do aviso é a vigente quando ele foi pedido. Trocar a cena fecha as camadas da anterior e
 * solta a câmera de quem hospeda; uma cena antiga nunca volta a ser a vigente.
 */
export type Game3dAdvancedLifecycleType = 'scene' | 'restart' | 'pause' | 'resume' | 'dispose'

export interface Game3dAdvancedLifecycleEvent {
  readonly type: Game3dAdvancedLifecycleType
  readonly scene: Game3dAdvancedScene | null
}

export interface Game3dAdvancedPrimitiveOptions {
  readonly color?: string
}

export interface Game3dAdvancedMoldBox {
  readonly min: readonly [number, number, number]
  readonly max: readonly [number, number, number]
}

/**
 * Objetos de quem hospeda: fora dos moldes vivos da criança (teto de 200, grade, mira, zonas,
 * "Para cada", física local e ganchos de estado), com teto próprio de
 * `GAME_3D_ADVANCED_PRESENTATION_MAX_OBJECTS` por cena, somando as camadas. Morrem com a cena.
 */
export interface Game3dAdvancedPresentationLayer {
  /** Um modelo vazio (grupo) para juntar peças com `add`. */
  createModel(): Object3D | null
  createBox(options?: Game3dAdvancedPrimitiveOptions): Object3D | null
  createSphere(options?: Game3dAdvancedPrimitiveOptions): Object3D | null
  createCylinder(options?: Game3dAdvancedPrimitiveOptions): Object3D | null
  createCapsule(
    options?: Game3dAdvancedPrimitiveOptions & {
      readonly radius?: number
      readonly height?: number
    },
  ): Object3D | null
  /**
   * Uma instância de um molde do projeto: divide geometria, material e textura com o molde;
   * mostra o cubo de reserva até o .glb chegar e troca pelo modelo no quadro seguinte à chegada.
   * `null` se o molde não existe ou o orçamento de modelos acabou.
   */
  createMold(name: string): Object3D | null
  moldBox(name: string): Game3dAdvancedMoldBox | null
  add(parent: Object3D, part: Object3D): boolean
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
  /** Cor de uma primitiva da camada (instâncias de molde ficam com as cores da criança). */
  setColor(object: Object3D, color: string): boolean
  setVisible(object: Object3D, visible: boolean): boolean
  /**
   * Estado de apresentação de uma instância de molde: toca a animação amarrada ao estado
   * ("No molde, no estado, tocar"), sem rodar os ganchos de estado da criança.
   */
  setState(object: Object3D, state: string): boolean
  stateOf(object: Object3D): string
  /** Pisca o objeto por alguns segundos (um acerto confirmado). */
  flash(object: Object3D, seconds: number): boolean
  count(): number
  /** Falso depois de `dispose` ou da troca de cena. */
  alive(): boolean
  readonly budget: number
  dispose(): void
}

/** O que quem hospeda o jogo usa do `window.SZGameKit3D`. */
export interface Game3dAdvancedHostApi {
  currentScene(): Game3dAdvancedScene | null
  onLifecycle(listener: (event: Game3dAdvancedLifecycleEvent) => void): () => void
  pause(): boolean
  resume(): boolean
  isPaused(): boolean
  /** Partida nova (a receita roda de novo), mesmo no meio de uma. */
  restart(): boolean
  disposeAll(): void
  createPresentationLayer(
    scene: Game3dAdvancedScene,
    options?: { readonly budget?: number },
  ): Game3dAdvancedPresentationLayer | null
  /**
   * Câmera de quem hospeda: acompanha `object` (da camada) POR CIMA do modo de câmera da criança,
   * sem mudar o modo; o tremor continua valendo.
   */
  hostFollowCamera(
    scene: Game3dAdvancedScene,
    object: Object3D,
    options?: { readonly distance?: number; readonly height?: number },
  ): boolean
  /** Solta a câmera: a pose de antes volta e o modo da criança segue valendo. */
  releaseHostCamera(scene: Game3dAdvancedScene): boolean
  cameraShake(strength: number, seconds: number): void
}

/** As chaves de quem hospeda, não enumeráveis no global (`cameraShake` é bloco da criança). */
export const GAME_3D_ADVANCED_HOST_API_KEYS = [
  'currentScene',
  'onLifecycle',
  'pause',
  'resume',
  'isPaused',
  'restart',
  'createPresentationLayer',
  'hostFollowCamera',
  'releaseHostCamera',
] as const satisfies readonly (keyof Game3dAdvancedHostApi)[]

/** Teto de objetos de apresentação por cena, somando as camadas (o mesmo do runtime). */
export const GAME_3D_ADVANCED_PRESENTATION_MAX_OBJECTS = MULTIPLAYER_PRESENTATION_MAX_OBJECTS

/**
 * Capacidade privada do executor Multiplayer (Etapa 3.3): não faz parte de `SZGameKit3D` nem dos
 * blocos. A pose confirmada é a mesma do Jogo 3D: o CENTRO (o centro da caixa declarada do molde
 * vai ao centro da forma das regras) e o quaternion `[x, y, z, w]`, em blocos, y para cima. O
 * tamanho continua o do molde.
 */
export type Game3dAdvancedConfirmedPose = Game3dConfirmedPose
/** Um personagem que o motor fez nascer (`spawn`); só a porta prova a identidade. */
export type Game3dAdvancedEntity = object
export interface Game3dAdvancedNativeEntityBinding {
  apply(pose: Game3dAdvancedConfirmedPose): void
  /** Solta o personagem: ele volta a ser local, como era. */
  release(): void
  /** Solta e esconde o personagem da partida (a entidade saiu ou mudou de dono). */
  retire(): void
}
export interface Game3dAdvancedNativePresentation {
  /** Uma fase privada por quadro, antes dos sistemas e dos blocos "a cada quadro" da criança. */
  present(prepare: () => void, onError: (error: unknown) => void): () => void
  /** Liga um personagem nascido por "Nascer" nesta execução. */
  bind(entity: Game3dAdvancedEntity, onClosed?: () => void): Game3dAdvancedNativeEntityBinding
  /** A câmera de quem hospeda acompanha o personagem vinculado; a função devolvida solta. */
  follow(binding: Game3dAdvancedNativeEntityBinding): () => void
  /** Partida nova: encerra os vínculos desta execução. */
  reset(): void
  dispose(): void
}

/** Instalado pelo bootstrap oficial antes do motor; o motor entrega a porta no fim do módulo. */
export interface Game3dAdvancedNativeHostBootstrap {
  registerGameKit3D(presentation: Game3dAdvancedNativePresentation): void
}
