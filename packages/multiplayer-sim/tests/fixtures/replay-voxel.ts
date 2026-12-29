import { load2dFixture } from './replay-2d'
import voxel from './voxel-coop.json'

export { replayVoxelFrame, replayVoxelInputs } from './replay-voxel-frames'
export async function loadVoxelFixture() {
  return { ...(await load2dFixture()), rules: voxel }
}
