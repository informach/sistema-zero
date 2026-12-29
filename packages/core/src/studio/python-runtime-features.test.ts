import { expect, test } from 'bun:test'
import {
  PYTHON_MOLDA_SCENE_FEATURE,
  PYTHON_MULTIPLAYER_PGZERO_FEATURE,
  PYTHON_MULTIPLAYER_PYGAME_FEATURE,
  PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
  PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE,
  PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  PYTHON_PINTA_WORLD_FEATURE,
  PYTHON_PROJECT_MISSION_FEATURE,
  STUDIO_PYTHON_RUNTIME_FEATURES,
  type StudioPythonRuntimeFeature,
  StudioPythonRuntimeFeaturesSchema,
} from './python-runtime-features'

test('cenários por assets têm capacidade explícita; listas de releases anteriores continuam válidas', () => {
  const anteriores: StudioPythonRuntimeFeature[] = [
    'turtle-compound-shapes',
    PYTHON_PROJECT_MISSION_FEATURE,
    PYTHON_PINTA_WORLD_FEATURE,
  ]
  expect(StudioPythonRuntimeFeaturesSchema.parse(anteriores)).toEqual(anteriores)
  expect(
    StudioPythonRuntimeFeaturesSchema.parse([...anteriores, PYTHON_MOLDA_SCENE_FEATURE]),
  ).toEqual([...anteriores, 'molda-scene-assets-v1'])
})

test('capacidades repetidas e nomes desconhecidos são recusados', () => {
  expect(
    StudioPythonRuntimeFeaturesSchema.safeParse([
      PYTHON_MOLDA_SCENE_FEATURE,
      PYTHON_MOLDA_SCENE_FEATURE,
    ]).success,
  ).toBe(false)
  expect(StudioPythonRuntimeFeaturesSchema.safeParse(['molda-scene-assets-v999']).success).toBe(
    false,
  )
})

test('Turtle Multiplayer support is explicit and does not require old releases to advertise it', () => {
  expect(StudioPythonRuntimeFeaturesSchema.parse([])).toEqual([])
  expect(StudioPythonRuntimeFeaturesSchema.parse([PYTHON_MULTIPLAYER_TURTLE_FEATURE])).toEqual([
    'python-multiplayer-turtle-v1',
  ])
  expect(
    StudioPythonRuntimeFeaturesSchema.safeParse(['python-multiplayer-raylib-v1']).success,
  ).toBe(false)
})

test('Pygame Zero Multiplayer support is its own explicit mark, independent of the Turtle one', () => {
  expect(StudioPythonRuntimeFeaturesSchema.parse([PYTHON_MULTIPLAYER_PGZERO_FEATURE])).toEqual([
    'python-multiplayer-pgzero-v1',
  ])
  expect(
    StudioPythonRuntimeFeaturesSchema.parse([
      PYTHON_MULTIPLAYER_TURTLE_FEATURE,
      PYTHON_MULTIPLAYER_PGZERO_FEATURE,
    ]),
  ).toEqual(['python-multiplayer-turtle-v1', 'python-multiplayer-pgzero-v1'])
  expect(
    StudioPythonRuntimeFeaturesSchema.safeParse([
      PYTHON_MULTIPLAYER_PGZERO_FEATURE,
      PYTHON_MULTIPLAYER_PGZERO_FEATURE,
    ]).success,
  ).toBe(false)
})

test('pygame-ce Multiplayer support is its own explicit mark, independent of the other engines', () => {
  expect(StudioPythonRuntimeFeaturesSchema.parse([PYTHON_MULTIPLAYER_PYGAME_FEATURE])).toEqual([
    'python-multiplayer-pygame-v1',
  ])
  expect(
    StudioPythonRuntimeFeaturesSchema.parse([
      PYTHON_MULTIPLAYER_PGZERO_FEATURE,
      PYTHON_MULTIPLAYER_PYGAME_FEATURE,
    ]),
  ).toEqual(['python-multiplayer-pgzero-v1', 'python-multiplayer-pygame-v1'])
})

test('Raylib 2D and Raylib 3D Multiplayer support are two explicit marks, appended last', () => {
  expect(PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE).toBe('python-multiplayer-raylib2d-v1')
  expect(PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE).toBe('python-multiplayer-raylib3d-v1')
  expect(STUDIO_PYTHON_RUNTIME_FEATURES.slice(-3)).toEqual([
    'python-multiplayer-pygame-v1',
    'python-multiplayer-raylib2d-v1',
    'python-multiplayer-raylib3d-v1',
  ])
  expect(
    StudioPythonRuntimeFeaturesSchema.parse([
      PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
      PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE,
    ]),
  ).toEqual(['python-multiplayer-raylib2d-v1', 'python-multiplayer-raylib3d-v1'])
  expect(
    StudioPythonRuntimeFeaturesSchema.safeParse([
      PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
      PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
    ]).success,
  ).toBe(false)
})
