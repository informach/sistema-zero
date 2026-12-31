import type { AgeBand } from '@sistemazero/core/age-bands'

/** Published repertoire, independent of project installation and learning evidence. */
export interface StudioEssentialPackage {
  readonly id: string
  readonly band: AgeBand
  readonly version: number
  readonly status: 'published'
  readonly publishedOn: string
  readonly editorialSource: string
  readonly extensionId: 'cena-viva' | 'game-2d' | 'jogo-de-treino'
  readonly blocks: readonly string[]
}

const CENA = [
  'sz_frame_cv_comecar',
  'sz_frame_cv_tocar',
  'sz_cv_andar',
  'sz_cv_pular',
  'sz_cv_voltar',
  'sz_cv_cara',
  'sz_cv_mostrar',
  'sz_cv_tamanho',
  'sz_cv_desenho',
  'sz_cv_virar',
  'sz_cv_luz',
  'sz_cv_som',
  'sz_cv_nota',
  'sz_cv_repetir',
  'sz_cv_esperar',
  'sz_cv_se',
  'sz_cv_iniciar_estrelas',
  'sz_cv_acrescentar_estrelas',
  'sz_cv_retirar_estrelas',
] as const
const GAME = [
  'sz_frame_start',
  'sz_frame_events',
  'sz_frame_loops',
  'sz_val_number',
  'sz_val_text',
  'sz_val_bool',
  'sz_val_color',
  'sz_val_variable',
  'sz_val_compare',
  'sz_val_logic',
  'sz_val_not',
  'sz_math_arithmetic',
  'sz_js_var_create',
  'sz_js_var_assign',
  'sz_js_var_increment',
  'sz_js_if_else',
  'sz_js_repeat',
  'sz_g2d_setup_stage',
  'sz_g2d_create_sprite',
  'sz_g2d_create_image_sprite',
  'sz_g2d_draw_sprite',
  'sz_g2d_set_position',
  'sz_g2d_set_velocity',
  'sz_g2d_apply_velocity',
  'sz_g2d_set_size',
  'sz_g2d_set_image',
  'sz_g2d_on_key',
  'sz_g2d_key_down',
  'sz_g2d_on_sprite_click',
  'sz_g2d_touches',
  'sz_g2d_on_overlap',
  'sz_g2d_update_each_frame',
  'sz_g2d_play_fx',
  'sz_g2d_draw_score',
  'sz_g2d_destroy_sprite',
  'sz_g2d_restart',
] as const
const EXPERIMENT = [
  'sz_g2d_every_seconds',
  'sz_g2d_after_seconds',
  'sz_g2d_set_sprite_data',
  'sz_g2d_sprite_data',
  'sz_g2d_set_scene',
  'sz_g2d_scene_is',
] as const
const FUNCTIONS = [
  'sz_js_function',
  'sz_js_call_function',
  'sz_js_return',
  'sz_val_call_function',
  'sz_val_arg',
] as const
/**
 * O pacote do Realizador, que é também o do adulto do Família (31/12/2026): o começo do Jogo de
 * Treino. Dá para montar, do zero, uma história com escolhas, o caminho do robô e as caixas com uma
 * regra simples. Contas e sorteios, padrões, "e / ou / não", dificuldade, tempo e os sons e recados
 * de acerto e erro ficam para os cursos. As três áreas do jogo não entram na lista: elas aparecem
 * sozinhas quando a paleta oferece um bloco da extensão.
 */
const TRAINING = [
  'sz_jt_scene',
  'sz_jt_host',
  'sz_jt_title',
  'sz_jt_scene_step',
  'sz_jt_choice',
  'sz_jt_grid',
  'sz_jt_robot_start',
  'sz_jt_treasure',
  'sz_jt_wall',
  'sz_jt_robot_commands',
  'sz_jt_to_sort_boxes',
  'sz_jt_box_when',
  'sz_jt_box_rest',
  'sz_jt_item_has',
  'sz_jt_mechanic',
  'sz_jt_rounds',
] as const

/**
 * A publicação de cada faixa. A concessão é congelada por faixa e versão: trocar a lista pede uma
 * versão nova, e quem já tinha a anterior continua com os blocos dela.
 */
const PUBLICATIONS: Readonly<Partial<Record<AgeBand, { version: number; publishedOn: string }>>> = {
  faisca: { version: 2, publishedOn: '2026-12-18' },
  realizador: { version: 2, publishedOn: '2026-12-31' },
}

function published(
  band: AgeBand,
  extensionId: StudioEssentialPackage['extensionId'],
  blocks: readonly string[],
): StudioEssentialPackage {
  return Object.freeze({
    id: `studio-essentials-${band}`,
    band,
    version: PUBLICATIONS[band]?.version ?? 1,
    status: 'published',
    publishedOn: PUBLICATIONS[band]?.publishedOn ?? '2026-12-10',
    editorialSource: 'Guia de perfis e complemento de essenciais do Estúdio, 09/12/2026',
    extensionId,
    blocks: Object.freeze([...new Set(blocks)]),
  })
}

export const STUDIO_ESSENTIAL_PACKAGES: Readonly<Record<AgeBand, StudioEssentialPackage>> =
  Object.freeze({
    // As duas ações já são oferecidas pelo Pensa. Os planos antigos também precisam delas.
    faisca: published('faisca', 'cena-viva', [...CENA, 'sz_cv_ir_ate', 'sz_cv_mudar_cena']),
    explorador: published('explorador', 'cena-viva', [
      ...CENA,
      'sz_frame_cv_encostar',
      'sz_cv_ir_ate',
      'sz_cv_repetir_ate',
      'sz_cv_reiniciar_estrelas',
      'sz_frame_cv_sinal',
      'sz_cv_enviar_sinal',
      'sz_cv_mudar_cena',
    ]),
    construtor: published('construtor', 'game-2d', GAME),
    inventor: published('inventor', 'game-2d', [...GAME, ...EXPERIMENT]),
    arquiteto: published('arquiteto', 'game-2d', [...GAME, ...EXPERIMENT, ...FUNCTIONS]),
    visionario: published('visionario', 'game-2d', [
      ...GAME,
      ...EXPERIMENT,
      ...FUNCTIONS,
      'sz_g2d_create_group',
      'sz_g2d_add_to_group',
      'sz_g2d_draw_group',
    ]),
    realizador: published('realizador', 'jogo-de-treino', TRAINING),
  })

export function studioEssentialPackage(band: AgeBand | null): StudioEssentialPackage | null {
  return band === null ? null : STUDIO_ESSENTIAL_PACKAGES[band]
}
