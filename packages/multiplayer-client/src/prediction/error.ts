import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
/** A host maps this stable code through multiplayerErrorView for its audience. */
export class PredictionError extends Error {
  constructor(readonly code: MultiplayerErrorCode) {
    super(code)
    this.name = 'PredictionError'
  }
}
