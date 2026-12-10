import rules from './3d-hybrid.json'
import { load2dFixture } from './replay-2d'

export { replayHybridFrame, replayHybridInputs } from './replay-hybrid-frames'
export async function loadHybridFixture() {
  return { ...(await load2dFixture()), rules }
}
