import type { BlockCatalogArea } from '../core/behaviorAreas'
import type { ExtensionToolboxCategory } from '../extensions/toolboxTypes'
import { cenaVivaBlocks, cenaVivaToolboxCategory } from '../official-extensions/cena-viva/blocks'
import { CENA_TABLE_DIRECTIONS } from '../official-extensions/cena-viva/catalog'
import { gameTwoDBlocks, gameTwoDToolboxCategory } from '../official-extensions/game-2d/blocks'
import {
  gameKitBlocks,
  gameKitToolboxCategory,
} from '../official-extensions/game-2d-advanced/blocks'
import { gameThreeDBlocks, gameThreeDToolboxCategory } from '../official-extensions/game-3d/blocks'
import {
  gameKit3DBlocks,
  gameKit3DToolboxCategory,
} from '../official-extensions/game-3d-advanced/blocks'
import {
  multiplayerBlocks,
  multiplayerToolboxCategory,
} from '../official-extensions/multiplayer/blocks'
import {
  trainingGameBlocks,
  trainingGameToolboxCategory,
} from '../official-extensions/training-game/blocks'
import { world3DBlocks, world3DToolboxCategory } from '../official-extensions/world-3d/blocks'
import { inferBlockContract, materializeBlockDefinition } from './blockContracts'
import { resolveBlockLevel } from './blockLevels'
import { ADVANCED_BLOCKS } from './blocks/advanced'
import { CANVAS_BLOCKS } from './blocks/canvas'
import { CANVAS3D_BLOCKS } from './blocks/canvas3d'
import { CSS_BLOCKS } from './blocks/css'
import { FRAME_BLOCKS } from './blocks/frames'
import { HTML_BLOCKS } from './blocks/html'
import { SOM_BLOCKS } from './blocks/som'
import { SVG_BLOCKS } from './blocks/svg'
import type { BlockDefinition, BlockPlacement } from './blocks/types'
import { isExtensionSingleAreaFrame } from './extensionAreas'
import { GROUP_DECL_BLOCKS, SPRITE_DECL_BLOCKS } from './fields/declaringBlocks'
import {
  FUNCTION_DECL_BLOCKS,
  G3D_WORLD_DECL_BLOCKS,
  GROUP3D_DECL_BLOCKS,
  OBJECT3D_DECL_BLOCKS,
  VARIABLE_DECL_BLOCKS,
} from './fields/symbolBindingContracts'
import { palettePathOf } from './paletteMap'
import { PROGRAMMING_CATALOG_GROUPS } from './programmingContract'
import { PROJECT_AREA_BY_FRAME } from './projectAreas'

// O subpath público `@sistemazero/studio/server-catalog` também expõe a ordem
// pedagógica necessária aos consumidores server-only, sem importar o editor React.
export { BLOCK_LEVELS, isBlockTypeAllowed } from '../core/levels'

/** Entrada do catálogo de blocos p/ o picker da "lista de blocos" da aula (admin). */
export interface BlockCatalogEntry {
  /** id do bloco — é o que entra na lista `allowBlocks` do bloco Estúdio. */
  type: string
  /** Rótulo legível em PT (derivado do texto do bloco). */
  label: string
  /** Categoria amigável — a que o aluno vê na paleta. */
  category: string
}

/** Forma mínima que o catálogo lê (core = `BlockDefinition`; extensões = arrays próprios). */
interface BlockLike {
  type: string
  message0?: string
  hidden?: boolean
  tooltip?: string
}

export interface ServerBlockCatalogEntry extends BlockCatalogEntry {
  parameters: {
    name: string
    label: string
    kind: 'fields' | 'inputs'
    numeric: boolean
    /** A free text field, not a dropdown, color, picker or value socket. */
    textual?: boolean
    /** A code binding, as declared by the block's picker; literals/assets are excluded. */
    identifierKind?: 'variable' | 'function'
    options?: [string, string][]
    min?: number
    max?: number
    precision?: number
    checks?: string[] | null
  }[]
  contract: ReturnType<typeof inferBlockContract>
  connections: {
    previous?: string[] | null
    /**
     * O encaixe de baixo. Só os chapéus de extensão o usam na conferência de autoria: os
     * comandos de um "Quando" da Cena Viva encaixam embaixo dele, não dentro.
     */
    next?: string[] | null
    output?: string[] | null
    children: { name: string; kind: 'statement' | 'value'; checks: string[] | null }[]
  }
  /** Subcategoria real; famílias sem segundo nível repetem a categoria. */
  subcategory: string
  /**
   * O caminho que a criança REALMENTE vê na paleta (ex.: `['Programação',
   * '🏷️ Variáveis']`). ⚠️ Não é derivável de `category` + `subcategory`: o
   * `category` é a chave de curadoria do admin (`allowCategories`) e trata
   * Matemática/Valores/Funções/Objetos/Classes/Página como categorias de topo,
   * quando na paleta elas são filhas de "Programação". É este campo que o Zappy
   * cita — mandar a criança para "a categoria Matemática" a faz procurar um item
   * que não existe no topo. Vazio quando o bloco não está em nenhuma paleta.
   */
  palettePath: readonly string[]
  extension: string | null
  level: import('../core/levels').BlockLevel
  tooltip: string
  inputs: string[]
  placement: BlockPlacement | null
  /** Área pedagógica preenchida por contrato, nunca inferida pela IA. */
  area: BlockCatalogArea
}

/**
 * Rótulos AMIGÁVEIS p/ o picker em blocos cujo texto vive nos SOQUETES de valor: sem isto,
 * tirar os `%N` do `message0` deixa só um fragmento ("de", "Alterar para") e os pares
 * valor/comando ainda colidem. Aqui cada um ganha um rótulo claro e DISTINTO (o id do bloco
 * não muda — é só o que o admin LÊ na lista). Cobre os 4 pares achados na auditoria de rótulos.
 */
const LABEL_OVERRIDES: Record<string, string> = {
  // Programação — mensagens compostas em várias linhas ou formadas só por
  // soquetes não produzem um rótulo útil ao remover `%N`.
  sz_js_if_else: 'Condição se, senão se e senão',
  sz_js_try_catch: 'Tentar, tratar erro e finalizar',
  sz_js_object_assign: 'Copiar propriedades entre objetos',
  sz_val_number: 'Número',
  // Jogo de Treino: blocos de valor formados só por campos.
  sz_jt_get: 'Valor sorteado na rodada',
  sz_jt_calc: 'Conta com valores da rodada',
  sz_val_bool: 'Verdadeiro ou falso',
  sz_val_compare: 'Comparar dois valores',
  sz_val_logic: 'Combinar condições',
  sz_math_arithmetic: 'Conta matemática',
  sz_canvas_anim_loop: 'A cada quadro da animação',
  sz_t3d_set_visible: 'Mostrar ou esconder objeto 3D',
  // SVG — o texto visual inclui coordenadas/atributos; o professor precisa ver
  // a intenção pedagógica, não uma lista como “id largura altura viewBox”.
  sz_html_svg: 'Criar uma área de desenho vetorial',
  sz_svg_title: 'Dar um nome acessível ao desenho',
  sz_svg_desc: 'Descrever o desenho para leitores de tela',
  sz_svg_defs: 'Guardar formas para reutilizar',
  sz_svg_symbol: 'Criar uma peça SVG reutilizável',
  sz_svg_group: 'Agrupar formas para transformar juntas',
  sz_svg_use: 'Reutilizar uma forma pelo nome',
  sz_svg_circle: 'Desenhar um círculo',
  sz_svg_ellipse: 'Desenhar uma elipse',
  sz_svg_rect: 'Desenhar um retângulo',
  sz_svg_line: 'Desenhar uma linha',
  sz_svg_polyline: 'Desenhar uma linha com vários pontos',
  sz_svg_polygon: 'Desenhar uma forma com vários pontos',
  sz_svg_path: 'Desenhar um caminho livre',
  sz_svg_text: 'Escrever no desenho',
  // CSS — mensagens visuais perdem os campos no catálogo; o professor precisa
  // enxergar a intenção completa, não fragmentos como apenas “:”.
  sz_css_rule: 'Regra de estilo para uma parte da página',
  sz_css_decl: 'Propriedade e valor de CSS',
  sz_css_var: 'Criar variável de estilo',
  sz_css_media_query: 'Adaptar o estilo ao tamanho da tela',
  sz_css_focus_visible: 'Destacar uma parte ao navegar pelo teclado',
  // Matemática — o `%1` é um dropdown de função; o `message0` é só "%1 de %2".
  sz_math_function: 'Função matemática (arredondar, raiz, absoluto…)',
  sz_math_trig: 'Trigonometria (seno, cosseno, tangente…)',
  // Página e Eventos — "Alterar … para …"; o que muda é o TIPO do valor escrito.
  sz_js_set_property_text: 'Alterar uma propriedade (escrever um texto)',
  sz_js_set_property_calc: 'Alterar uma propriedade (com um cálculo)',
  // Objetos — "de <obj> chamar método <nome>"; forma de valor vs. de comando.
  sz_val_method_on: 'Chamar método de um objeto (valor)',
  sz_js_method_on: 'Chamar método de um objeto (comando)',
  // Classes — "no objeto <nome> chamar método <nome>"; valor vs. comando.
  sz_val_call_method: 'No objeto, chamar um método (valor)',
  sz_js_call_method: 'No objeto, chamar um método (comando)',
  // Objetos — "%1 de %2" (o %1 é dropdown chaves/valores/pares).
  sz_val_object_op: 'Chaves, valores ou pares de um objeto',
  // Objetos — "item %1 de %2" (acesso por chave/índice).
  sz_val_index_get: 'Item de uma lista ou objeto (por índice/chave)',
  // Objetos — "definir item %1 de %2 como %3" (escrita por chave/índice).
  sz_js_index_set: 'Guardar um item numa lista ou objeto (por índice/chave)',
  // Imagem — "imagem %1" (o %1 é o seletor de imagem do projeto).
  sz_val_image: 'Imagem do projeto',
  // Imagem — "quando a imagem %1 carregar, fazer …".
  sz_js_image_onload: 'Quando a imagem terminar de carregar',
}

/**
 * Texto do bloco sem os placeholders `%N` — vira o rótulo do picker. Um bloco feito só de figura
 * (a Cena Viva, para quem ainda não lê) não tem texto: o rótulo é a dica dele.
 */
function labelOf(b: BlockLike): string {
  const override = LABEL_OVERRIDES[b.type]
  if (override) return override
  const raw = b.message0 ?? b.type
  const clean = raw
    .replace(/%\{[^}]*\}/g, '') // referências i18n (raras)
    .replace(/%%/g, '%') // percent literal escapado (Blockly)
    .replace(/%\d+/g, ' ') // placeholders de argumento (%1, %2…)
    .replace(/\s+/g, ' ')
    .trim()
  return clean || (typeof b.tooltip === 'string' && b.tooltip.trim()) || b.type
}

/**
 * As opções de uma lista, como `[rótulo, valor]`. Uma opção com figura (`{ src, alt }`, o menu
 * com imagem do Blockly) usa o texto alternativo como rótulo: é o que o professor e o Zappy leem.
 */
function dropdownOptions(raw: unknown): [string, string][] | undefined {
  if (!Array.isArray(raw)) return undefined
  return raw.flatMap((item): [string, string][] => {
    if (!Array.isArray(item) || item.length !== 2 || typeof item[1] !== 'string') return []
    const [label, value] = item as [unknown, string]
    if (typeof label === 'string') return [[label, value]]
    const alt = (label as { alt?: unknown } | null)?.alt
    return typeof alt === 'string' && alt ? [[alt, value]] : []
  })
}

/** As duas setas que só existem na mesa 3D da Cena Viva. */
const ALTURA = CENA_TABLE_DIRECTIONS.filter(
  ({ value }) => value === 'subir' || value === 'descer',
).map(({ label, value }): [string, string] => [label, value])

// Cada array de blocos sob o RÓTULO de categoria que o aluno vê (DOM = Página e Eventos;
// JS = Programação; extensões = Jogo 2D/3D). A ordem segue a da paleta.
const GROUPS: readonly (readonly [string, readonly BlockLike[]])[] = [
  // 🗂️ Áreas do projeto abrem a lista: a aula precisa poder escolher QUAIS áreas
  // a criança recebe, e sem elas no catálogo o professor montava uma lista de
  // blocos que não tinham onde ser encaixados.
  ['🗂️ Áreas do projeto', FRAME_BLOCKS],
  ['HTML', HTML_BLOCKS],
  ['SVG', SVG_BLOCKS],
  ['CSS', CSS_BLOCKS],
  ...PROGRAMMING_CATALOG_GROUPS.slice(0, 2).map(
    ({ category, definitions }) => [category, definitions] as const,
  ),
  ['Canvas', CANVAS_BLOCKS],
  ['Som', SOM_BLOCKS],
  ['Canvas 3D', CANVAS3D_BLOCKS],
  ...PROGRAMMING_CATALOG_GROUPS.slice(2).map(
    ({ category, definitions }) => [category, definitions] as const,
  ),
  ['Avançado', ADVANCED_BLOCKS],
  ['Jogo 2D', gameTwoDBlocks],
  ['Jogo 2D Avançado', gameKitBlocks],
  ['Jogo 3D', gameThreeDBlocks],
  ['Jogo 3D Avançado', gameKit3DBlocks],
  ['Mundo 3D', world3DBlocks],
  ['Multiplayer', multiplayerBlocks],
  // As molduras de área do jogo entram sozinhas na paleta quando ela oferece os blocos da
  // extensão (`offeredExtensionAreaFrames`): o picker lista só os blocos.
  ['Jogo de Treino', trainingGameBlocks.filter((b) => !isExtensionSingleAreaFrame(b.type))],
  // Os chapéus "Quando…" são escolhidos como blocos (moram na gaveta Quando).
  ['Cena Viva', cenaVivaBlocks],
]

/**
 * Catálogo dos blocos (id + rótulo + categoria) p/ o admin escolher a "lista de blocos" da
 * aula (`allowBlocks` restritivo). Inclui o CORE, as 🗂️ Áreas do projeto e todas as extensões
 * oficiais (p/ restringir blocos de jogo também). Blocos `hidden` (legados) ficam de fora.
 * ⚠️ Bloco de extensão só APARECE pro aluno se a extensão estiver instalada no projeto
 * inicial — o picker oferece, a instalação habilita.
 *
 * ⚠️ As áreas TAMBÉM entram sozinhas quando a paleta oferece algum bloco que mora nelas
 * (`buildCoreToolbox`), então listá-las é para o professor RESTRINGIR de propósito, não uma
 * obrigação: uma lista que só tem blocos de sprite já recebe ⚙️ Ao iniciar automaticamente.
 */
export const BLOCK_CATALOG: readonly BlockCatalogEntry[] = GROUPS.flatMap(([category, blocks]) =>
  blocks.filter((b) => !b.hidden).map((b) => ({ type: b.type, label: labelOf(b), category })),
)

function extensionFor(type: string): string | null {
  if (type.startsWith('sz_g2d_')) return 'game-2d'
  if (type.startsWith('sz_gk_')) return 'game-2d-advanced'
  if (type.startsWith('sz_g3d_')) return 'game-3d'
  if (type.startsWith('sz_g3k_')) return 'game-3d-advanced'
  if (type.startsWith('sz_w3d_')) return 'world-3d'
  if (type.startsWith('multiplayer_')) return 'multiplayer'
  if (type.startsWith('sz_jt_')) return 'jogo-de-treino'
  if (type.startsWith('sz_cv_') || type.startsWith('sz_frame_cv_')) return 'cena-viva'
  return null
}

function collectToolboxSubcategories(
  category: ExtensionToolboxCategory,
  output: Map<string, string>,
): void {
  for (const item of category.contents) {
    if (item.kind === 'block') output.set(item.type, category.name)
    else collectToolboxSubcategories(item, output)
  }
}

const TOOLBOX_SUBCATEGORY_BY_TYPE = new Map<string, string>()
for (const category of [
  gameTwoDToolboxCategory,
  gameKitToolboxCategory,
  gameThreeDToolboxCategory,
  gameKit3DToolboxCategory,
  world3DToolboxCategory,
  multiplayerToolboxCategory,
  trainingGameToolboxCategory,
  cenaVivaToolboxCategory,
]) {
  collectToolboxSubcategories(category, TOOLBOX_SUBCATEGORY_BY_TYPE)
}

function areaFor(definition: BlockDefinition): ServerBlockCatalogEntry['area'] {
  const contract = inferBlockContract(definition)
  // ⚠️ Um frame NÃO é "structure": ele É uma área, e dizer que ⚙️ Ao iniciar
  // pertence à estrutura faz o Zappy ensinar o lugar errado. O registro central
  // é a fonte; frame desconhecido cai no genérico em vez de mentir.
  if (contract.domain === 'frame') return PROJECT_AREA_BY_FRAME.get(definition.type) ?? 'start'
  if (contract.domain === 'html') return 'structure'
  if (contract.domain === 'css') return 'appearance'
  if (contract.domain === 'value') return 'value'
  // ⚠️ `root[0]` é a área CANÔNICA e pode ser 'molds' — o cast que existia aqui
  // prometia só start/events/loops e escondia isso do compilador.
  const canonical = contract.placement?.root[0]
  if (canonical) return canonical
  if (contract.placement?.role === 'event') return 'events'
  if (contract.placement?.role === 'loop') return 'loops'
  return 'start'
}

/** Os nomes que o professor e o Zappy leem para os campos dos blocos da Cena Viva. */
const CENA_FIELD_LABELS: Readonly<Record<string, string>> = {
  QUEM: 'Quem faz',
  EM: 'Com quem encosta',
  ATE: 'Até quem',
  N: 'Estrelas',
  SETA: 'Direção',
  CASAS: 'Casas',
  CARA: 'Cara',
  MODO: 'Aparecer ou sumir',
  TAM: 'Crescer ou diminuir',
  QUADRO: 'Desenho',
  LUZ: 'Luz',
  GRAV: 'Gravação',
  SOM: 'Som',
  NOTA: 'Nota',
  VEZES: 'Vezes',
  T: 'Espera',
  CENA: 'Cena',
  COND: 'Condição visual',
  SINAL: 'Sinal',
}

/**
 * Catálogo server-safe usado pelo Zappy. Este módulo importa somente definições
 * JSON/puras; não importa `blockly/core`, DOM, React, Monaco ou extensões em runtime.
 */
export const SERVER_BLOCK_CATALOG: readonly ServerBlockCatalogEntry[] = GROUPS.flatMap(
  ([category, blocks]) =>
    blocks
      .filter((block) => !block.hidden)
      .map((raw) => {
        const block = materializeBlockDefinition(raw as BlockDefinition)
        const contract = inferBlockContract(block)
        const args = [
          ...(block.args0 ?? []),
          ...(block.args1 ?? []),
          ...(block.args2 ?? []),
          ...(block.args3 ?? []),
          ...(block.args4 ?? []),
          ...(block.args5 ?? []),
        ]
        return {
          contract,
          connections: {
            previous:
              block.previousStatement === undefined
                ? undefined
                : connectionChecks(block.previousStatement),
            next:
              block.nextStatement === undefined ? undefined : connectionChecks(block.nextStatement),
            output: block.output === undefined ? undefined : connectionChecks(block.output),
            children: args.flatMap((arg) => {
              if (
                !arg ||
                typeof arg !== 'object' ||
                !('type' in arg) ||
                (arg.type !== 'input_statement' && arg.type !== 'input_value')
              )
                return []
              return [
                {
                  name: 'name' in arg ? String(arg.name) : '',
                  kind:
                    arg.type === 'input_statement' ? ('statement' as const) : ('value' as const),
                  checks: connectionChecks('check' in arg ? arg.check : null),
                },
              ]
            }),
          },
          type: block.type,
          label: labelOf(block),
          category,
          subcategory: TOOLBOX_SUBCATEGORY_BY_TYPE.get(block.type) ?? category,
          palettePath: palettePathOf(block.type),
          extension: extensionFor(block.type),
          level: resolveBlockLevel(block.type),
          tooltip: typeof block.tooltip === 'string' ? block.tooltip : '',
          inputs: args.flatMap((arg) => {
            if (!arg || typeof arg !== 'object' || !('name' in arg)) return []
            return typeof arg.name === 'string' ? [arg.name] : []
          }),
          parameters: args.flatMap((arg, index) => {
            if (!arg || typeof arg !== 'object' || !('name' in arg) || typeof arg.name !== 'string')
              return []
            const data = arg as Record<string, unknown>
            const input = data.type === 'input_value'
            if (
              !input &&
              ![
                'field_input',
                'field_number',
                'field_dropdown',
                'field_colour',
                'field_colour_sz',
                'field_name_picker',
                'field_sprite_picker',
                'field_asset_picker',
                'field_model_clip_picker',
                'field_scene_region_picker',
                'field_actor_picker',
              ].includes(String(data.type))
            )
              return []
            const labels: Record<string, string> = {
              ID: 'Nome',
              NAME: 'Nome',
              W: 'Largura',
              H: 'Altura',
              X: 'Posição horizontal',
              Y: 'Posição vertical',
              SIZE: 'Tamanho',
              COLOR: 'Cor',
              COLOUR: 'Cor',
              TEXT: 'Texto',
              SPEED: 'Velocidade',
              NUM: 'Número',
              VALUE: 'Valor',
              INITIAL: 'Valor inicial',
              AMOUNT: 'Quantidade',
              VX: 'Velocidade horizontal',
              VY: 'Velocidade vertical',
              // Os campos dos blocos com figura da Cena Viva (só neles: os nomes são curtos).
              ...(extensionFor(block.type) === 'cena-viva' ? CENA_FIELD_LABELS : {}),
            }
            const drawn = dropdownOptions(data.options)
            // Na mesa 3D, a seta do Andar também sobe e desce (o menu do palco 2D não mostra).
            const options =
              block.type === 'sz_cv_andar' && arg.name === 'SETA'
                ? [...(drawn ?? []), ...ALTURA]
                : drawn
            return [
              {
                name: arg.name,
                label: labels[arg.name] ?? `Valor ${index + 1}`,
                kind: input ? ('inputs' as const) : ('fields' as const),
                numeric: data.type === 'field_number' || data.check === 'Number',
                identifierKind: identifierKindOf(block.type, arg.name, data),
                textual:
                  data.type === 'field_input' ||
                  data.type === 'field_model_clip_picker' ||
                  data.type === 'field_scene_region_picker',
                min: typeof data.min === 'number' ? data.min : undefined,
                max: typeof data.max === 'number' ? data.max : undefined,
                precision: typeof data.precision === 'number' ? data.precision : undefined,
                checks: input ? connectionChecks(data.check) : undefined,
                options,
              },
            ]
          }),
          placement: contract.placement ?? null,
          area: areaFor(block),
        }
      }),
)

function identifierKindOf(
  blockType: string,
  name: string,
  data: Record<string, unknown>,
): 'variable' | 'function' | undefined {
  if (data.identifierKind === 'variable' || data.identifierKind === 'function')
    return data.identifierKind
  if (data.type === 'field_sprite_picker') return 'variable'
  if (data.type === 'field_name_picker') {
    if (data.kind === 'function' || data.kind === 'optional-function') return 'function'
    if (
      data.kind === undefined ||
      [
        'variable',
        'mutable-variable',
        'group',
        'g3d-object',
        'g3d-world',
        'object3d',
        'scene3d',
        'group3d',
      ].includes(String(data.kind))
    )
      return 'variable'
  }
  if (
    SPRITE_DECL_BLOCKS[blockType] &&
    name === (SPRITE_DECL_BLOCKS[blockType]?.nameField ?? 'NAME')
  )
    return 'variable'
  if (GROUP_DECL_BLOCKS[blockType]?.includes(name)) return 'variable'
  if (FUNCTION_DECL_BLOCKS[blockType]?.includes(name)) return 'function'
  if (
    [VARIABLE_DECL_BLOCKS, G3D_WORLD_DECL_BLOCKS, OBJECT3D_DECL_BLOCKS, GROUP3D_DECL_BLOCKS].some(
      (registry) => registry[blockType]?.includes(name),
    )
  )
    return 'variable'
  return undefined
}

function connectionChecks(value: unknown): string[] | null {
  return typeof value === 'string'
    ? [value]
    : Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : null
}
