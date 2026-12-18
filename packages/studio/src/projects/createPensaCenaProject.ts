import type { PensaFaiscaStory } from '@sistemazero/core/pensa/faisca'
import {
  cenaVivaIRFromPensaStory,
  pensaStoryAssets,
} from '../official-extensions/cena-viva/pensaStory'
import type { CenaStageKind } from '../official-extensions/cena-viva/stage'
import { persistProject } from '../state/persistence'
import type { ProjectStorageScope } from '../state/projectStorageRuntime'
import { sanitizeProjectName } from '../state/projectValidation'
import { buildProjectFromIR } from './projectFromIR'

/** Carrega a montagem de blocos e os geradores só quando a ideia ainda não tem um projeto. */
export async function createPensaCenaProject(
  id: string,
  story: PensaFaiscaStory,
  palco: CenaStageKind,
  scope: ProjectStorageScope,
): Promise<void> {
  const name = sanitizeProjectName(story.titulo.trim() || 'Minha ideia')
  const project = {
    ...buildProjectFromIR(name, cenaVivaIRFromPensaStory(story, palco), {
      assets: pensaStoryAssets(story),
    }),
    id,
  }
  await persistProject(project, {}, scope)
}
