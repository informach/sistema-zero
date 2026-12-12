import type { StudioObjectiveRequestAuthority } from '../../src/application/studio/python-mission-objective-references'

export function studioObjectiveRequestAuthority(
  signal = new AbortController().signal,
): StudioObjectiveRequestAuthority {
  return {
    signal,
    async assertCurrent(current) {
      current.throwIfAborted()
      signal.throwIfAborted()
    },
  }
}
