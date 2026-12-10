import { listOwnCreationIndex } from './own-creation-index'
import 'server-only'
import { cache } from 'react'
import {
  type HomeCourseRead,
  readHomeCourseCollection,
  readHomeLearningData,
} from '@/lib/home-data-read'
import { getCreativeTools } from './creative-tools'
import { bandTracksReadonly } from './members'
import { shell } from './shell-context'

export const getHomeCourseCollection = cache(() =>
  readHomeCourseCollection(shell.gateway.gatewayFetchReadonly),
)

export const getHomeLearningData = cache((initialCollection: HomeCourseRead) =>
  readHomeLearningData({
    read: shell.gateway.gatewayFetchReadonly,
    initialCollection,
    cloudIndex: listOwnCreationIndex,
    tracks: bandTracksReadonly,
    creative: getCreativeTools,
  }),
)
