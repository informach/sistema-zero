import { listOwnCreationIndex } from './own-creation-index'
import 'server-only'
import { cache } from 'react'
import type { FerramentaDoCriar } from '@/lib/ferramentas-do-criar'
import {
  type HomeCourseRead,
  readCreationArchive,
  readHomeCourseCollection,
  readHomeLearningData,
} from '@/lib/home-data-read'
import { acervoMarcas } from './acervo-marcas'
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

/** O Meu acervo do Construtor: as criações de todas as ferramentas numa lista só. */
export function getCreationArchive(
  available: readonly FerramentaDoCriar[],
  plannerAvailable: boolean,
) {
  return readCreationArchive({
    read: shell.gateway.gatewayFetchReadonly,
    cloudIndex: listOwnCreationIndex,
    available,
    plannerAvailable,
    marcas: acervoMarcas,
  })
}
