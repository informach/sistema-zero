import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'

/** Fixed capture-port response for compiler/codec unit tests; not a rendered-world proof. */
export function flatWorld3dMap(): World3dCollisionMapExport {
  return {
    version: 1,
    worldSize: 40,
    bounds: { minX: -18.5, maxX: 18.5, minZ: -18.5, maxZ: 18.5 },
    terrain: { rows: 2, columns: 2, heights: [0, 0, 0, 0], sizeX: 40, sizeZ: 40 },
    colliders: [],
    waterLevel: null,
    scene: null,
  }
}
