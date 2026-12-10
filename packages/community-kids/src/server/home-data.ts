import { listOwnCreationIndex } from './own-creation-index'
import 'server-only'
import { cache } from 'react'
import { readHomeLearningData } from '@/lib/home-data-read'
import { getCreativeTools } from './creative-tools'
import { bandTracksReadonly } from './members'
import { shell } from './shell'

export const getHomeLearningData = cache(() =>
  readHomeLearningData({
    read: shell.gateway.gatewayFetchReadonly,
    cloudIndex: listOwnCreationIndex,
    tracks: bandTracksReadonly,
    creative: getCreativeTools,
  }),
)
