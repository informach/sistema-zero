import { z } from 'zod'

/** Implemented APIs, distinct from per-user permissions and browser requirements. */
export const PYTHON_PROJECT_MISSION_FEATURE = 'project-missions-v1' as const
/** Native v2 structure reports with compiler/AST-owned scoped binding identities. */
export const PYTHON_BINDING_EVIDENCE_FEATURE = 'python-scoped-evidence-v2' as const
/** Native bound-root member paths outside opaque syntax hashes. */
export const PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE = 'python-bound-member-evidence-v1' as const
/** Private compile-only batches; deliberately independent of a project's execution SDK. */
export const PYTHON_SOURCE_ANALYSIS_FEATURE = 'python-source-analysis-batch-v1' as const
/** Ordered native module declarations used to propose public namespace targets. */
export const PYTHON_PUBLIC_NAMESPACE_FEATURE = 'python-public-namespace-v1' as const
/** Read already loaded own-source instances; observation never imports a second copy. */
export const PYTHON_PROJECT_MODULE_PROBES_FEATURE = 'python-project-module-probes-v1' as const
/** SDK sprite handles read from verified own-module storage, never a render verdict. */
export const PYTHON_PROJECT_SPRITE_PROBES_FEATURE = 'python-project-sprite-probes-v1' as const
/** Project sprite observations explicitly carry renderer-applied pose or null. */
export const PYTHON_PROJECT_SPRITE_FRAME_FEATURE = 'python-project-sprite-frame-v1' as const
/** Pygame poses come from SDK display-group draws, never live rect/group inference. */
export const PYTHON_PYGAME_GROUP_DRAW_FEATURE = 'python-pygame-group-draw-evidence-v1' as const
export const PYTHON_PINTA_WORLD_FEATURE = 'pinta-map-world-v1' as const
/** Complete PNG-4 reader, including the earlier map/world formats and scene-3 physics. */
export const PYTHON_PINTA_PHYSICS_FEATURE = 'pinta-scene-physics-v1' as const
/** Complete Pinta worlds supplied with the three 2D extensions. */
export const PYTHON_PINTA_REGIONS_FEATURE = 'pinta-scene-regions-v1' as const
export const PYTHON_PINTA_SCENE_MODULE_PATHS = Object.freeze({
  'python-pygame': 'pinta-scenes/pygame/pinta.py',
  'python-pgzero': 'pinta-scenes/pgzero/pinta.py',
  'python-raylib-2d': 'pinta-scenes/raylib-2d/pinta.py',
} as const)
/** Bound candidate code separately from the project PNG and boot-resource quotas. */
export const PYTHON_PINTA_SCENE_MODULE_MAX_BYTES = 256 * 1024
export const PYTHON_MOLDA_SCENE_FEATURE = 'molda-scene-assets-v1' as const
/**
 * O `cenario.py` com regiões (lote 7b da conclusão do plano do Estúdio, 22/11/2026): a carga por
 * regiões (`atualizar`, `regiao`, `entrou_na_regiao`) e o `carregar(modulo)` dos blocos. Os blocos
 * de cenário do Raylib 3D só aparecem numa versão do runtime que traz isto.
 */
export const PYTHON_MOLDA_REGIONS_FEATURE = 'molda-scene-regions-v1' as const
/**
 * O `cenario.py` com o relevo de mundo grande (plano "Mundos de 2 km", lote 6, 23/11/2026): lê o
 * relevo "campo" do Molda Cenários (alturas e pesos, sem lotes de terreno) e o desenha em pedaços.
 * O Estúdio só pede o campo para um projeto Python numa versão do runtime que traz isto.
 */
export const PYTHON_MOLDA_RELEVO_FEATURE = 'molda-scene-relevo-v1' as const
/** Host-owned background execution never requests focus from its canvas. */
export const PYTHON_BACKGROUND_FOCUS_FEATURE = 'python-background-focus-v1' as const
/** Concrete protected Frame/Worker authoring bridge, currently Turtle only. */
export const PYTHON_MULTIPLAYER_TURTLE_FEATURE = 'python-multiplayer-turtle-v1' as const
/**
 * The same protected Frame/Worker authoring bridge for Pygame Zero: the child's real Actor bound
 * to the confirmed character. A distribution declares it only when it ships that execution.
 */
export const PYTHON_MULTIPLAYER_PGZERO_FEATURE = 'python-multiplayer-pgzero-v1' as const
/**
 * The same protected Frame/Worker authoring bridge for pygame-ce: the child's real Sprite bound to
 * the confirmed character. A distribution declares it only when it ships that execution.
 */
export const PYTHON_MULTIPLAYER_PYGAME_FEATURE = 'python-multiplayer-pygame-v1' as const
/**
 * The same protected Frame/Worker authoring bridge for Raylib 2D: the child's real pyray
 * Vector2/Rectangle bound to the confirmed character. A distribution declares it only when it ships
 * that execution.
 */
export const PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE = 'python-multiplayer-raylib2d-v1' as const
/**
 * The same protected Frame/Worker authoring bridge for Raylib 3D: the child's real pyray Vector3
 * bound to the confirmed character. A distribution declares it only when it ships that execution.
 */
export const PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE = 'python-multiplayer-raylib3d-v1' as const
export const STUDIO_PYTHON_RUNTIME_FEATURES = [
  'turtle-compound-shapes',
  PYTHON_PROJECT_MISSION_FEATURE,
  PYTHON_BINDING_EVIDENCE_FEATURE,
  PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE,
  PYTHON_SOURCE_ANALYSIS_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
  PYTHON_PROJECT_MODULE_PROBES_FEATURE,
  PYTHON_PROJECT_SPRITE_PROBES_FEATURE,
  PYTHON_PROJECT_SPRITE_FRAME_FEATURE,
  PYTHON_PYGAME_GROUP_DRAW_FEATURE,
  PYTHON_PINTA_WORLD_FEATURE,
  PYTHON_PINTA_PHYSICS_FEATURE,
  PYTHON_PINTA_REGIONS_FEATURE,
  PYTHON_MOLDA_SCENE_FEATURE,
  PYTHON_BACKGROUND_FOCUS_FEATURE,
  PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  PYTHON_MOLDA_REGIONS_FEATURE,
  PYTHON_MOLDA_RELEVO_FEATURE,
  PYTHON_MULTIPLAYER_PGZERO_FEATURE,
  PYTHON_MULTIPLAYER_PYGAME_FEATURE,
  PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
  PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE,
] as const
export const StudioPythonRuntimeFeatureSchema = z.enum(STUDIO_PYTHON_RUNTIME_FEATURES)
export type StudioPythonRuntimeFeature = z.infer<typeof StudioPythonRuntimeFeatureSchema>
export const StudioPythonRuntimeFeaturesSchema = z
  .array(StudioPythonRuntimeFeatureSchema)
  .max(STUDIO_PYTHON_RUNTIME_FEATURES.length)
  .refine((features) => new Set(features).size === features.length, 'Há recursos Python repetidos.')

/** Original execution SDK admission, independent of the newer compiler's capabilities. */
export function supportsPythonSpriteDrawEvidence(
  features: readonly string[],
  extensions: readonly { id: string }[],
) {
  return (
    !extensions.some((entry) => entry.id === 'python-pygame') ||
    features.includes(PYTHON_PYGAME_GROUP_DRAW_FEATURE)
  )
}
