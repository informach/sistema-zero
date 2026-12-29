import type {
  StudioArtifactContext,
  StudioArtifactDecision,
} from '@sistemazero/core/studio/artifact-authorization'

/** O host que autoriza a revisão pedida (MP-27): a decisão vale só para ela, por 30 s. */
export const allowArtifact = async (
  context: StudioArtifactContext,
): Promise<StudioArtifactDecision> => ({
  allowed: true,
  revision: context.revision,
  expiresAt: Date.now() + 30_000,
})
export const denyArtifact = async (
  context: StudioArtifactContext,
): Promise<StudioArtifactDecision> => ({
  allowed: false,
  revision: context.revision,
  expiresAt: null,
})
/** O contexto do player público para uma revisão (a ativa nos testes antigos). */
export const publicPlay = (playId: string, revision = 'a'.repeat(64)): StudioArtifactContext => ({
  capability: 'public-play',
  playId,
  revision,
  roomId: null,
  generation: null,
  rightsEpoch: null,
})
