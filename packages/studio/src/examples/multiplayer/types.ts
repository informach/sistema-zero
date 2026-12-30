import type { EngineId, MultiplayerMode } from '@sistemazero/core/multiplayer'
import type { ProjectAsset } from '../../core/projectAssets'
import type {
  ActionTheme,
  CooperativeTheme,
  DrawingTheme,
  ExampleSpace,
  HybridTheme,
  TurnTheme,
} from './rules'

/** Como as regras do exemplo são montadas (o arquétipo e os números do tema). */
export type ExampleBlueprint =
  | { readonly kind: 'cooperative'; readonly theme: CooperativeTheme }
  | { readonly kind: 'drawing'; readonly theme: DrawingTheme }
  | { readonly kind: 'turns'; readonly theme: TurnTheme }
  | { readonly kind: 'action'; readonly theme: ActionTheme }
  | { readonly kind: 'hybrid'; readonly theme: HybridTheme }

/**
 * O que o executor de referência confere numa partida de verdade (kernel qualificado, sala local
 * do Estúdio). O `id` é estável; a descrição é para o adulto que revisa o exemplo.
 */
export interface ExpectedCheck {
  readonly id:
    | 'mesma-visao'
    | 'objetivo-completo'
    | 'conta-uma-vez'
    | 'teto-de-pontos'
    | 'vez-recusada'
    | 'vez-roda'
    | 'jogada-invalida-recusada'
    | 'vencedor-unico'
    | 'longe-recusado'
    | 'depois-do-fim-recusado'
    | 'chegada-primeiro'
    | 'pontos-de-cada-um'
    | 'bau-por-referencia'
    | 'equipe-escolhida'
    | 'transicoes-confirmadas'
    | 'equipe-vence'
  readonly description: string
}

/** O arquivo que o exemplo abre: os arquivos do projeto e o que ele instala. */
export interface MultiplayerExampleProject {
  readonly name: string
  readonly programmingLanguage: 'javascript' | 'python'
  readonly kind: 'classic'
  readonly mode: 'bridge'
  readonly entrypoint: 'script.js' | 'main.py'
  readonly files: Readonly<Record<string, string>>
  /** O motor (na versão do catálogo) e o Multiplayer (na versão de autoria). */
  readonly installedExtensions: readonly { readonly id: string; readonly version: string }[]
  /**
   * As imagens que o programa usa (só o Pygame Zero: o `Actor` do personagem precisa de um
   * desenho do projeto). A seção da equipe acrescenta as que o projeto aberto ainda não tem.
   */
  readonly assets: readonly ProjectAsset[]
}

export interface MultiplayerExample {
  /** Único no catálogo (`multiplayer:<motor>:<modo>`); nenhum outro exemplo usa o mesmo. */
  readonly id: string
  readonly engineId: EngineId
  /** O modo dominante das regras (nos híbridos, o mais competitivo das fases). */
  readonly mode: MultiplayerMode
  readonly enabledModes: readonly MultiplayerMode[]
  readonly hybrid: boolean
  /** Ordem no percurso do motor: 1 cooperação, 2 turnos, 3 ação, 4 híbrido. */
  readonly order: 1 | 2 | 3 | 4
  readonly name: string
  readonly summary: string
  /** Instrução passo a passo, em frases curtas. */
  readonly steps: readonly string[]
  readonly learningGoals: readonly string[]
  /** O que a sala guarda para todos (o servidor decide). */
  readonly sharedState: readonly string[]
  /** O que fica só na tela de cada um. */
  readonly localState: readonly string[]
  readonly players: { readonly min: 2; readonly max: 4 }
  /** Os blocos Multiplayer que o projeto usa (conferidos na projeção real do editor). */
  readonly requiredBlocks: readonly string[]
  readonly expectedChecks: readonly ExpectedCheck[]
  readonly space: ExampleSpace
  readonly blueprint: ExampleBlueprint
  readonly project: MultiplayerExampleProject
}
