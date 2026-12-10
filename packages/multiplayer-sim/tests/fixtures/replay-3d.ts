import race from './3d-race.json'
import { load2dFixture } from './replay-2d'

export { replay3dFrame, replay3dInputs } from './replay-3d-frames'
export async function load3dFixture() {
  return { ...(await load2dFixture()), rules: race }
}
