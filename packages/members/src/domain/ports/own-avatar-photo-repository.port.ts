import type {
  OwnAvatarPhotoAck,
  OwnAvatarPhotoIntentView,
  OwnAvatarPhotoProof,
  OwnAvatarPhotoRequest,
} from '@sistemazero/core/own-persona-photo'
import type { LearningCreationContext } from '../creations/learning-creation-context'

/** No raw owner/audience/URL setter. Identity and persona origin are qualified inside persistence. */
export interface OwnAvatarPhotoRepository {
  reserve(
    context: LearningCreationContext,
    request: OwnAvatarPhotoRequest,
  ): Promise<OwnAvatarPhotoIntentView>
  inspect(
    context: LearningCreationContext,
    operationId: string,
  ): Promise<OwnAvatarPhotoIntentView | null>
  confirm(context: LearningCreationContext, proof: OwnAvatarPhotoProof): Promise<OwnAvatarPhotoAck>
}
