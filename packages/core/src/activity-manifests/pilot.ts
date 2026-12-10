/** Dados editoriais privados: importar somente em autoria, geração de arquivos e testes. */
import {
  createMissaoSaberDraft,
  MISSAO_SABER_PILOT_ACTIVITIES,
} from '../activity-interactions/pilot'
import { MISSAO_SABER_CLASSIFICATION_REVISION } from '../missao-saber/pedagogical-review'
import { exportActivityManifestContent } from './conversion'
import {
  type ActivityManifest,
  type ActivityManifestKeyResolver,
  ActivityManifestSchema,
} from './schemas'

export const MISSAO_SABER_MANIFEST_NAMESPACE = 'informach.missao-saber'
const bands = [
  { key: 'explorador', name: 'Explorador' },
  { key: 'construtor', name: 'Construtor' },
  { key: 'inventor', name: 'Inventor' },
] as const

export type ActivityManifestPilotFile = Readonly<{ path: string; manifest: ActivityManifest }>

/** UUIDs são apenas intermediários de geração. Nenhum deles entra nos arquivos portáteis. */
function pilotContent(templateId: string) {
  let sequence = 0
  const draft = createMissaoSaberDraft(templateId, () => {
    sequence++
    return `00000000-0000-4000-8000-${sequence.toString(16).padStart(12, '0')}`
  })
  const keys = new Map<string, string>()
  for (const [index, objective] of draft.objectives.entries())
    keys.set(
      `objective:${objective.id}`,
      index === 0 ? 'objetivo-principal' : `objetivo-${index + 1}`,
    )
  for (const [index, criterion] of draft.criteria.entries())
    keys.set(
      `criterion:${criterion.id}`,
      index === 0 ? 'resolver-desafio' : `criterio-${index + 1}`,
    )
  for (const variant of draft.variants) {
    keys.set(`variant:${variant.id}`, variant.audience === 'home' ? 'familia' : 'profissional')
    for (const [index, step] of variant.steps.entries())
      keys.set(`step:${variant.id}:${step.id}`, index === 0 ? 'resolver' : `etapa-${index + 1}`)
  }
  const resolveKey: ActivityManifestKeyResolver = (node) => {
    const path =
      node.kind === 'step' ? `step:${node.variantId}:${node.id}` : `${node.kind}:${node.id}`
    const key = keys.get(path)
    if (!key) throw new Error(`Identificação de geração não encontrada: ${path}`)
    return key
  }
  return exportActivityManifestContent(draft, resolveKey)
}

/** Regenerável a partir do mesmo catálogo curado que abastece a autoria do piloto. */
export function createMissaoSaberManifestEntries() {
  return MISSAO_SABER_PILOT_ACTIVITIES.map((activity) => ({
    sourceNamespace: MISSAO_SABER_MANIFEST_NAMESPACE,
    key: activity.id,
    contentVersion: 1 + MISSAO_SABER_CLASSIFICATION_REVISION,
    content: pilotContent(activity.id),
  }))
}

/** Arquivos antigos continuam importáveis como partes das MESMAS bibliotecas do acervo. */
export function createMissaoSaberManifestFiles(): readonly ActivityManifestPilotFile[] {
  const entries = createMissaoSaberManifestEntries()
  const files: ActivityManifestPilotFile[] = bands.map((band) => ({
    path: `bibliotecas/missao-saber-${band.key}.json`,
    manifest: ActivityManifestSchema.parse({
      schemaVersion: 1,
      kind: 'library',
      sourceNamespace: 'informach.missao-saber.acervo',
      key: `missao-saber-acervo-${band.key}`,
      contentVersion: 1 + MISSAO_SABER_CLASSIFICATION_REVISION,
      library: {
        slug: `missao-saber-acervo-${band.key}`,
        title: `Missão Saber · ${band.name}`,
        description: `Missões, retomadas e investigações autorais de Matemática e Pensamento Computacional para a faixa ${band.name}, com orientação para a família e mediação profissional. Faixa, referências curriculares e dificuldade passam pela revisão editorial do Sistema Zero.`,
        curriculumFramework: null,
      },
      activities: entries.filter(
        (entry) =>
          MISSAO_SABER_PILOT_ACTIVITIES.find((activity) => activity.id === entry.key)
            ?.recommendedAgeBand === band.key,
      ),
    }),
  }))
  for (const entry of entries)
    files.push({
      path: `atividades/${entry.key}.json`,
      manifest: ActivityManifestSchema.parse({ schemaVersion: 1, kind: 'activity', ...entry }),
    })
  return files
}
