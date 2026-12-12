/** Shared declaration and callback bindings for selectors and server analysis. Pure data; no Blockly/DOM. */
import {
  CANVAS3D_FUNCTION_DECLARATION_FIELDS,
  CANVAS3D_OBJECT_BRANCH_BINDERS,
  CANVAS3D_VARIABLE_BRANCH_BINDERS,
  CANVAS3D_VARIABLE_DECLARATION_FIELDS,
} from '../../three/canvas3dContract'
export type NameFieldRegistry = Readonly<Record<string, readonly string[]>>
export type ScopedBinder = readonly string[] | Readonly<Record<string, readonly string[]>>
export type ScopedBinderRegistry = Readonly<Record<string, ScopedBinder>>

export const VARIABLE_DECL_BLOCKS: NameFieldRegistry = {
  // Núcleo: criar/declarar variável. Alterar consome um nome existente.
  sz_js_var_declare: ['NAME'],
  sz_js_var_create: ['NAME'],
  sz_js_const_create: ['NAME'],
  ...CANVAS3D_VARIABLE_DECLARATION_FIELDS,
  // (Laços/tentar introduzem nomes LOCAIS — ver VARIABLE_LOOP_BINDERS abaixo.)
  // Canvas: teclado, imagem e gradiente guardam numa variável.
  sz_canvas_keyboard: ['NAME'],
  sz_js_new_image: ['VAR'],
  sz_canvas_gradient: ['NAME'],
  // DOM: "guardar em <variável>" ao buscar/criar/ler elementos.
  sz_js_get_element_by_id: ['NAME'],
  sz_js_query_selector: ['NAME'],
  sz_js_query_selector_all: ['NAME'],
  sz_js_get_property: ['NAME'],
  sz_js_get_attribute: ['NAME'],
  sz_js_create_element: ['NAME'],
  sz_js_create_element_ns: ['NAME'],
  // Jogo 2D: pontuação e resultado de colisão são variáveis.

  // Kits que guardam um "objeto" nomeado numa variável (o caminho do
  // equilibrista/balão, a cidade dos gorilas) — os consumidores (PATH/CITY)
  // redigitavam o nome.
  sz_g2d_stickpath_create: ['NAME'],
  sz_g2d_balloonpath_create: ['NAME'],
  sz_g2d_create_city: ['NAME'],
  // OOP: `criar pessoa = novo Pessoa` guarda a instância numa variável — os campos
  // OBJ que a referenciam (chamar método, definir/ler propriedade) ganham o seletor.
  sz_js_new_var: ['VARNAME'],
  // O contexto Canvas continua sendo uma variável JavaScript legível em blocos
  // genéricos. Consumidores de desenho usam o registro mais estreito abaixo.
  sz_canvas_setup: ['CTX'],
}

export const FUNCTION_DECL_BLOCKS: NameFieldRegistry = {
  sz_js_function: ['NAME'],
  sz_js_function_async: ['NAME'],
  ...CANVAS3D_FUNCTION_DECLARATION_FIELDS,
}

export const CLASS_DECL_BLOCKS: Record<string, string[]> = { sz_js_class: ['NAME'] }

export const G3D_WORLD_DECL_BLOCKS: Record<string, string[]> = {
  sz_g3d_create_scene: ['NAME'],
  sz_g3d_create_fullscreen_scene: ['NAME'],
  sz_g3d_create_fullscreen_kit: ['NAME'],
  sz_g3d_create_crossing_scene: ['NAME'],
  sz_g3d_create_race_scene: ['NAME'],
  sz_g3d_create_stack_scene: ['NAME'],
  sz_g3d_create_platform_scene: ['VAR'],
}

export const OBJECT3D_DECL_BLOCKS: Record<string, string[]> = {
  sz_g3d_create_box: ['NAME'],
  sz_g3d_create_sphere: ['NAME'],
  sz_g3d_create_block: ['NAME'],
  sz_g3d_create_crosser: ['NAME'],
  sz_g3d_create_race_car: ['NAME'],
  sz_g3d_create_cylinder: ['NAME'],
  sz_g3d_create_cone: ['NAME'],
  sz_g3d_create_plane: ['NAME'],
  sz_g3d_create_torus: ['NAME'],
  sz_g3d_create_model: ['NAME'],
  sz_g3d_create_model_file: ['NAME'],
  sz_g3d_create_hero: ['VAR'],
}

export const GROUP3D_DECL_BLOCKS: Record<string, string[]> = {
  sz_g3d_create_group: ['NAME'],
}

export const VARIABLE_LOOP_BINDERS: ScopedBinderRegistry = {
  sz_js_for_range: { DO: ['VAR'] },
  sz_js_for_of: { DO: ['ITEM'] },
  sz_js_for_each: { DO: ['ITEM', 'INDEX'] },
  sz_js_try_catch: { HANDLER: ['ERR'] },
  sz_js_fetch_json: { BODY: ['OK'], CATCH: ['ERR'] },
  sz_val_array_map: { TRANSFORM: ['ITEM'] },
  sz_val_array_find: { COND: ['ITEM'] },
  sz_val_array_filter: { COND: ['ITEM'] },
  // Callbacks do Canvas 2D: o parâmetro do próximo quadro e os nomes opcionais
  // do laço de animação existem somente dentro de seus respectivos corpos.
  sz_canvas_request_frame_do: { DO: ['PARAM'] },
  sz_canvas_anim_loop: { BODY: ['HANDLE', 'TIME_VAR', 'DELTA_VAR'] },
  ...CANVAS3D_VARIABLE_BRANCH_BINDERS,
  // O evento de ponteiro do Jogo 2D fornece as coordenadas somente ao seu corpo.
  sz_g2d_on_pointer: { BODY: ['PX', 'PY'] },
  // Ganchos do Jogo 2D Avançado: o tempo (dt), o pincel (ctx) e a posição do
  // clique (px/py) são nomes LOCAIS dos corpos dos ganchos.
  sz_gk_on_update: ['DT'],
  sz_gk_on_draw: ['PARAM'],
  sz_gk_on_draw_hud: ['PARAM'],
  sz_gk_on_game_click: ['PX', 'PY'],
  sz_gk_define_look: ['CTX'],
  // Ganchos do Jogo 3D Avançado: o tempo (dt) é nome LOCAL do corpo.
  sz_g3k_on_update: ['DT'],
  sz_g3k_on_entity_state_update: ['DT'],
}

export const FUNCTION_LOCAL_BINDERS: ScopedBinderRegistry = {
  sz_val_new_promise: { DO: ['PARAM'] },
}

export const OBJECT3D_LOOP_BINDERS: ScopedBinderRegistry = {
  sz_g3d_for_each_in_group: ['ITEM'],
  sz_g3d_prune_offscreen: ['ITEM'],
  // O "chamando de ⟨item⟩" do "Quando … encostar em algum do grupo" (regras de jogo 3D).
  sz_g3d_on_touch_group: ['ITEM'],
  ...CANVAS3D_OBJECT_BRANCH_BINDERS,
}

export const CHARACTER_LOOP_BINDERS: Record<string, string[]> = {
  sz_gk_on_track_sprite_encounter: ['PARAM'],
  sz_gk_on_track_mold_encounter: ['PARAM'],
  sz_gk_for_each_track_sprite: ['PARAM'],
  sz_gk_for_each_active: ['ITEM'],
  sz_gk_overlap_groups: ['A_NAME', 'B_NAME'],
}

export const ENTITY3D_LOOP_BINDERS: Record<string, string[]> = {
  sz_g3k_for_each_alive: ['ITEM'],
  sz_g3k_for_each_near: ['ITEM'],
  sz_g3k_on_enter_entity_state: ['ITEM'],
  sz_g3k_on_entity_state_update: ['ITEM'],
  sz_g3k_on_exit_entity_state: ['ITEM'],
  sz_g3k_on_entity_death: ['ITEM'],
  sz_g3k_on_anim_end: ['ITEM'],
  sz_g3k_on_hurt: ['ITEM'],
  // A zona e quem encostou nela são entidades LOCAIS do gancho de sobreposição.
  sz_g3k_on_overlap: ['ZONE', 'WHO'],
}

export const CANVAS_CONTEXT_LOCAL_BINDERS: ScopedBinderRegistry = {
  sz_gk_on_draw: { BODY: ['PARAM'] },
  sz_gk_on_draw_hud: { BODY: ['PARAM'] },
  sz_gk_rpg_create_map: { BODY: ['PARAM'] },
  sz_gk_define_look: { BODY: ['CTX'] },
}

export const CANVAS_CONTEXT_LITERAL_BINDERS: ScopedBinderRegistry = {
  sz_g2d_define_shape: { BODY: ['ctx'] },
}

export const SPRITE_LOOP_BINDERS: Record<string, string[]> = {
  sz_g2d_for_each_in_group: ['ITEM'],
  sz_g2d_on_group_click: ['ITEM'],
  sz_g2d_on_touch_group: ['ITEM'],
  sz_g2d_prune_offscreen: ['ITEM'],
  sz_g2d_on_group_overlap: ['ANAME', 'BNAME'],
  sz_g2d_on_sprite_group_overlap: ['ANAME'],
  sz_g2d_on_enemy_defeated: ['ANAME'],
  sz_g2d_on_enemy_shot_hit: ['ANAME'],
  sz_g2d_on_enemy_hurt: ['ANAME'],
  sz_g2d_on_enemy_beam_hit: ['ANAME'],
}
