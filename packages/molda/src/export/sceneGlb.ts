import { facePatch, faceSize, faceSkin, sheetWidth } from '../model/expressions'
import { sceneFormatVersionWithoutArquiteto } from '../scene/arquitetoFormat'
import type { MoldaSceneDocument } from '../scene/document'
import { buildSceneGeometry } from '../scene/geometry'
import { requireScene } from '../scene/validation'
import { GlbBinary, MAX_SCENE_GLB_BYTES } from './GlbBinary'
import { encodeGlbContainer } from './glbContainer'
import { SceneGlbMaterials } from './SceneGlbMaterials'
import { prepareSceneGlbAnimations } from './sceneGlbAnimations'
import { renameSceneGlbBones } from './sceneGlbBoneNames'
import { prepareSceneGlbGeometry } from './sceneGlbGeometry'
import { MAX_SCENE_GLB_NODES, prepareSceneGlbHierarchy } from './sceneGlbHierarchy'
import { type SceneGlbIssue, SceneGlbLossError } from './sceneGlbReport'
import { prepareSceneGlbSkin } from './sceneGlbSkin'

/**
 * Internal v2 export; never down-convert through the public v1 writer. No source mutation.
 * `animatedPaint` is the Studio-bound encoding: the whole sheet plus the versioned contract.
 * Absent, the portable download keeps the first frame and its explicit loss, byte for byte.
 */
export function encodeSceneGlb(
  document: MoldaSceneDocument,
  options: { allowLosses?: boolean; animatedPaint?: boolean; standardBones?: boolean } = {},
) {
  const hierarchy = prepareSceneGlbHierarchy(document)
  // Para outros programas: ossos de personagem com os nomes padrão (Mixamo, Unity, Godot).
  if (options.standardBones) renameSceneGlbBones(document, hierarchy)
  const issues: SceneGlbIssue[] = hierarchy.excluded.map((sourceId) => ({
    code: 'hidden-node',
    sourceId,
  }))
  for (const sourceId of hierarchy.retained) issues.push({ code: 'skin-dependency', sourceId })
  for (const node of document.nodes)
    if (node.kind !== 'mesh' && node.bendLimit !== undefined)
      issues.push({ code: 'bend-limit-omitted', sourceId: node.id })
  const binary = new GlbBinary(),
    materials = new SceneGlbMaterials(hierarchy, binary, issues, options.animatedPaint === true)
  // Inspect every use before encoding any material: a later mesh may share its paint.
  // Reuse the derived buffers and preserve the original binary allocation order.
  const prepared = new Map<string, ReturnType<typeof buildSceneGeometry>>()
  if (options.animatedPaint && document.images.some((image) => image.flipbook)) {
    for (const [sourceId] of hierarchy.meshes) {
      const node = hierarchy.index.scene.nodes.get(sourceId)!
      if (node.kind !== 'mesh') continue
      let built = prepared.get(node.geometryId)
      if (!built) {
        built = buildSceneGeometry(hierarchy.index.geometries.get(node.geometryId)!)
        prepared.set(node.geometryId, built)
      }
      for (let triangle = 0; triangle < built.materialIds.length; triangle++) {
        for (let corner = 0; corner < 6; corner++) {
          const uv = built.uvs[triangle * 6 + corner]!
          if (uv < 0 || uv > 1) {
            materials.omitAnimatedPaint(built.materialIds[triangle] ?? node.materialId)
            break
          }
        }
      }
    }
  }
  const geometries = new Map<string, ReturnType<typeof prepareSceneGlbGeometry>>()
  const meshes: Array<{
    name: string
    primitives: Array<{
      attributes: {
        POSITION: number
        NORMAL: number
        TEXCOORD_0: number
        JOINTS_0?: number
        WEIGHTS_0?: number
      }
      indices: number
      material: number
      mode: 4
    }>
  }> = []
  const skins: Array<{
    name: string
    joints: number[]
    skeleton: number
    inverseBindMatrices: number
    extras: { molda: { sourceId: string } }
  }> = []
  const skinVariants = new Map<string, number>()
  const variants = new Map<string, number>()
  let triangles = 0,
    drawCalls = 0,
    renderedParts = 0
  for (const [sourceId, bindings] of hierarchy.meshes) {
    const node = hierarchy.index.scene.nodes.get(sourceId)!
    if (node.kind !== 'mesh') throw new Error('Nó de malha esperado.')
    if (!geometries.has(node.geometryId))
      geometries.set(
        node.geometryId,
        prepareSceneGlbGeometry(
          hierarchy.index.geometries.get(node.geometryId)!,
          binary,
          issues,
          prepared.get(node.geometryId),
        ),
      )
    const geometry = geometries.get(node.geometryId)
    if (!geometry) continue
    const binding = hierarchy.index.skinsByNode.get(sourceId),
      sourceGeometry = hierarchy.index.geometries.get(node.geometryId)!
    let portableSkin: ReturnType<typeof prepareSceneGlbSkin> | null = null
    if (binding) {
      requireScene(sourceGeometry.kind === 'mesh', 'export.skin', 'Malha de esqueleto inválida.')
      portableSkin = prepareSceneGlbSkin(binding, sourceGeometry, geometry.built, binary, issues)
    }
    const key = JSON.stringify([
      node.geometryId,
      geometry.groups.map((group) => group.materialId ?? node.materialId),
      ...(binding ? [binding.id] : []),
    ])
    let mesh = variants.get(key)
    if (mesh === undefined) {
      mesh = meshes.length
      variants.set(key, mesh)
      meshes.push({
        name: node.name,
        primitives: geometry.groups.map((group) => ({
          attributes: portableSkin
            ? { ...group.attributes, ...portableSkin.attributes }
            : group.attributes,
          indices: group.indices,
          material: materials.get(group.materialId ?? node.materialId),
          mode: 4,
        })),
      })
    }
    for (const target of bindings) {
      hierarchy.nodes[target]!.mesh = mesh
      let faceNode: number | undefined
      const parent = hierarchy.nodes[target]!
      if (node.expressionFace && !parent.extras.molda.mirrorId) {
        const patch = facePatch(sourceGeometry, node.expressionFace, geometry.built)
        requireScene(
          !!patch,
          'export.face',
          'Toque na peça e recoloque a carinha antes de exportar.',
        )
        const count = patch.positions.length / 3
        requireScene(
          count <= 65535 && hierarchy.nodes.length < MAX_SCENE_GLB_NODES,
          'export.face',
          'Simplifique a peça com a carinha para exportar.',
        )
        faceNode = hierarchy.nodes.length
        const skin = portableSkin
          ? faceSkin(patch, portableSkin.draw.indices, portableSkin.draw.weights)
          : null
        parent.children ??= []
        parent.children.push(hierarchy.nodes.length)
        hierarchy.nodes.push({
          name: 'molda-carinha',
          translation: [0, 0, 0],
          rotation: [0, 0, 0, 1],
          scale: [1, 1, 1],
          mesh: meshes.length,
          extras: { molda: { sourceId, role: 'node' }, szCarinha: 1, szSemContato: true },
        })
        meshes.push({
          name: 'Carinha',
          primitives: [
            {
              attributes: {
                ...(skin
                  ? {
                      JOINTS_0: binary.joints(skin.indices),
                      WEIGHTS_0: binary.floats(skin.weights, 'VEC4', false, 34962),
                    }
                  : {}),
                POSITION: binary.floats(Float32Array.from(patch.positions), 'VEC3', true, 34962),
                NORMAL: binary.floats(Float32Array.from(patch.normals), 'VEC3', false, 34962),
                TEXCOORD_0: binary.floats(
                  Float32Array.from(patch.uvs, (v, i) => (i % 2 ? v : (v * faceSize) / sheetWidth)),
                  'VEC2',
                  false,
                  34962,
                ),
              },
              indices: binary.indices(Uint16Array.from({ length: count }, (_, i) => i)),
              material: materials.face(sourceId, node.expressionFace),
              mode: 4,
            },
          ],
        })
        triangles += count / 3
        drawCalls++
      }
      const placement = hierarchy.skins.get(target)
      if (placement && portableSkin) {
        const key = JSON.stringify([placement.binding.id, placement.joints])
        let skin = skinVariants.get(key)
        if (skin === undefined) {
          skin = skins.length
          skinVariants.set(key, skin)
          skins.push({
            name: placement.binding.name,
            joints: placement.joints,
            skeleton: placement.skeleton,
            inverseBindMatrices: portableSkin.inverseBindMatrices,
            extras: { molda: { sourceId: placement.binding.id } },
          })
        }
        hierarchy.nodes[target]!.skin = skin
        if (faceNode !== undefined) hierarchy.nodes[faceNode]!.skin = skin
      }
    }
    triangles += geometry.triangles * bindings.length
    drawCalls += geometry.groups.length * bindings.length
    renderedParts += bindings.length
  }
  const animation = prepareSceneGlbAnimations(hierarchy, binary, issues)
  if (issues.length && !options.allowLosses) throw new SceneGlbLossError(issues)
  const json = {
    asset: { version: '2.0', generator: 'Molda' },
    // Declared only when a material carries it: an unused extension would be a false promise.
    ...(materials.textureTransform
      ? {
          extensionsUsed: ['KHR_texture_transform'],
          extensionsRequired: ['KHR_texture_transform'],
        }
      : {}),
    scene: 0,
    scenes: [
      { name: document.name, ...(hierarchy.roots.length ? { nodes: hierarchy.roots } : {}) },
    ],
    ...(hierarchy.nodes.length ? { nodes: hierarchy.nodes } : {}),
    ...(meshes.length ? { meshes } : {}),
    ...(skins.length ? { skins } : {}),
    ...(animation.animations.length ? { animations: animation.animations } : {}),
    ...(materials.materials.length ? { materials: materials.materials } : {}),
    ...(materials.images.length
      ? { images: materials.images, textures: materials.textures, samplers: materials.samplers }
      : {}),
    ...(binary.byteLength
      ? {
          accessors: binary.accessors,
          bufferViews: binary.views,
          buffers: [{ byteLength: binary.byteLength }],
        }
      : {}),
    // O trabalho do Arquiteto (formato 5) não é o modelo: o GLB carimba o formato sem ele, como antes.
    extras: {
      molda: { sourceId: document.id, formatVersion: sceneFormatVersionWithoutArquiteto(document) },
    },
  }
  const bytes = encodeGlbContainer(json, binary.segments, MAX_SCENE_GLB_BYTES)
  // GLTFLoader marks each referenced node once, even when skins/material groups share it.
  const bones = new Set<number>()
  for (const skin of skins) for (const joint of skin.joints) bones.add(joint)
  return {
    bytes,
    issues,
    clips: animation.animations.map(({ name, extras: { molda } }) => ({
      id: molda.sourceId,
      name,
      duration: molda.duration,
      fps: molda.fps,
      loop: molda.loop,
    })),
    stats: {
      nodes: hierarchy.nodes.length,
      bones: bones.size,
      meshes: meshes.length,
      materials: materials.materials.length,
      textures: materials.textures.length,
      pixelBytes: materials.pixelBytes,
      triangles,
      drawCalls,
      renderedParts,
      animatedPaints: materials.animatedPaints,
      clips: animation.animations.length,
      animationKeys: animation.keys,
      animationChannels: animation.channels,
    },
  }
}
