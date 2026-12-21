import type { PensaFaiscaStory } from '@sistemazero/core/pensa/faisca'
import { sanitizeProjectAssets } from '../core/projectAssets'
import {
  cenaVivaIRFromPensaStory,
  pensaStoryAssets,
} from '../official-extensions/cena-viva/pensaStory'
import type { CenaStageKind } from '../official-extensions/cena-viva/stage'
import { persistProject } from '../state/persistence'
import type { ProjectStorageScope } from '../state/projectStorageRuntime'
import { sanitizeProjectName } from '../state/projectValidation'
import type { StudioPintaImportedAsset } from '../studio/pinta-library'
import { buildProjectFromIR } from './projectFromIR'

/** Carrega a montagem de blocos e os geradores só quando a ideia ainda não tem um projeto. */
export async function createPensaCenaProject(
  id: string,
  story: PensaFaiscaStory,
  palco: CenaStageKind,
  scope: ProjectStorageScope,
  actor: StudioPintaImportedAsset | null,
): Promise<void> {
  const name = sanitizeProjectName(story.titulo.trim() || 'Minha ideia')
  const assets = pensaStoryAssets(story)
  const who = assets.findIndex((asset) => !asset.background)
  if (who >= 0 && actor && actor.id === story.personagemPintaId && actor.sprite) {
    const [linked] = sanitizeProjectAssets([
      {
        ...assets[who],
        source: 'library',
        libId: `personal:${actor.id}`,
        libOrigin: 'pinta',
        libRevision: actor.libRevision,
        dataUrl: actor.dataUrl,
        width: actor.width,
        height: actor.height,
        sprite: actor.sprite,
      },
    ])
    if (linked?.sprite) assets[who] = linked
  }
  const project = {
    ...buildProjectFromIR(name, cenaVivaIRFromPensaStory(story, palco), {
      assets,
    }),
    id,
  }
  await persistProject(project, {}, scope)
}
