'use client'

import { creatorStorageNamespace } from '../../lib/creator-storage-namespace'
import { useSelectedLearningProfile } from '../learning-document-provider'

/** Local drafts survive a new login, while distinct owned profiles keep distinct storage. */
export function useCreatorStorageNamespace(viewerId: string | null, audience: 'adult' | 'kids') {
  const profileId = useSelectedLearningProfile(viewerId, audience)
  return creatorStorageNamespace(viewerId, audience, profileId)
}
