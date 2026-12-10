import { type KernelInput, MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { PredictionError } from './error'
export const HISTORY_TICKS = Math.floor(
  (limits.predictionHistoryMs * limits.authoritativeHz) / 1000,
)
export interface HistoryFrame {
  tick: number
  input: KernelInput | null
}
/** Two seconds of sampled control ticks. These timestamps are never rewritten for transport. */
export class PredictionHistory {
  #frames: HistoryFrame[] = []
  get size() {
    return this.#frames.length
  }
  expiredAt(confirmedTick: number) {
    return this.#frames[0] !== undefined && confirmedTick - this.#frames[0].tick >= HISTORY_TICKS
  }
  clear() {
    this.#frames = []
  }
  append(frame: HistoryFrame) {
    if (this.#frames.length >= HISTORY_TICKS)
      throw new PredictionError('PREDICTION_RESYNC_REQUIRED')
    this.#frames.push(structuredClone(frame))
  }
  replay(
    confirmedTick: number,
    ack: number | null,
  ): { retained: HistoryFrame[]; frames: HistoryFrame[] } {
    const firstPending = this.#frames.findIndex(
      (f) => f.input && (ack === null || f.input.seq > ack),
    )
    const retained = this.#frames
      .filter((f, index) => (firstPending >= 0 ? index >= firstPending : f.tick > confirmedTick))
      .map((f) => ({
        tick: f.tick,
        input: f.input && (ack === null || f.input.seq > ack) ? f.input : null,
      }))
    const frames = retained.map((frame, index) => {
      const tick = confirmedTick + index + 1
      return { tick, input: frame.input ? { ...frame.input, tick } : null }
    })
    return { retained: structuredClone(retained), frames }
  }
  replace(frames: HistoryFrame[]) {
    if (frames.length > HISTORY_TICKS) throw new PredictionError('PREDICTION_RESYNC_REQUIRED')
    this.#frames = structuredClone(frames)
  }
}
