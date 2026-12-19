import type { AgeBand } from '@sistemazero/core/age-bands'

/** Published repertoire, independent of project installation and learning evidence. */
export interface StudioEssentialPackage {
  readonly id: string
  readonly band: AgeBand
  readonly version: number
  readonly status: 'published'
  readonly publishedOn: string
  readonly editorialSource: string
  readonly extensionId: 'cena-viva' | 'game-2d'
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

function published(
  band: AgeBand,
  extensionId: StudioEssentialPackage['extensionId'],
  blocks: readonly string[],
): StudioEssentialPackage {
  return Object.freeze({
    id: `studio-essentials-${band}`,
    band,
    version: band === 'faisca' ? 2 : 1,
    status: 'published',
    publishedOn: band === 'faisca' ? '2026-12-18' : '2026-12-10',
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
    realizador: published('realizador', 'game-2d', [...GAME, ...EXPERIMENT, ...FUNCTIONS]),
  })

export function studioEssentialPackage(band: AgeBand | null): StudioEssentialPackage | null {
  return band === null ? null : STUDIO_ESSENTIAL_PACKAGES[band]
}
