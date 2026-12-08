/**
 * Captura offline dos módulos autorais puros, com commit fixado. O adaptador de server-only
 * existe apenas neste processo de geração; nenhum serviço ou guarda da aplicação é executado.
 */
import { mock } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as zod from 'zod'
import {
  MISSAO_SABER_SOURCE,
  parseMissaoSaberSnapshot,
} from '../../packages/core/src/missao-saber/snapshot'
import { writeMissaoSaberSnapshot } from './files'

const checkout = process.argv
  .find((value) => value.startsWith('--source='))
  ?.slice('--source='.length)
if (!checkout) throw new Error('Informe --source=/caminho/do/informach-apps no commit fixado.')
const root = resolve(checkout)
const revision = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' })
if (revision.status !== 0 || revision.stdout.trim() !== MISSAO_SABER_SOURCE.commit)
  throw new Error(`A captura exige informach-apps@${MISSAO_SABER_SOURCE.commit}.`)
const changes = spawnSync(
  'git',
  ['-C', root, 'status', '--porcelain', '--', 'apps/missao-saber/src/features/content'],
  { encoding: 'utf8' },
)
if (changes.status !== 0 || changes.stdout.trim())
  throw new Error('A árvore autoral da fonte precisa estar limpa.')
// O marcador Next.js não representa uma guarda de dados: os únicos módulos carregados
// abaixo são os módulos autorais puros da revisão conferida. O adaptador morre com o CLI.
mock.module('server-only', () => ({}))
mock.module('zod', () => zod)
const source = resolve(root, MISSAO_SABER_SOURCE.path)
const load = (path: string) => import(pathToFileURL(resolve(source, path)).href)
const catalog = await load('catalog.ts')
const { homeSupportFor } = await load('apoio-em-casa.ts')
const { deepChallengeFor } = await load('desafios-profundos.ts')
const { catalogReviewAudit, authoringReviewCriteria } = await load('authoring-review.ts')
const { reviewedCatalogDigests } = await load('reviewed-catalog.ts')
const snapshot = parseMissaoSaberSnapshot({
  schemaVersion: 1,
  source: MISSAO_SABER_SOURCE,
  skills: Object.entries(catalog.skillNames).map(([id, name]) => ({
    id,
    name,
    missionIds: catalog.progressionBySkill[id],
    grades: [
      ...new Set<number>(
        catalog.courses
          .filter((course: { skills: string[] }) => course.skills.includes(id))
          .flatMap((course: { grades: number[] }) => course.grades),
      ),
    ].sort((a, b) => a - b),
    trackIds: catalog.courses
      .filter((course: { skills: string[] }) => course.skills.includes(id))
      .map((course: { id: string }) => course.id),
    homeSupport: homeSupportFor(id),
    deepChallenge: deepChallengeFor(id),
  })),
  courses: catalog.courses,
  lessons: catalog.lessons,
  recoveryLessons: catalog.recoveryLessons,
  assessmentBanks: catalog.assessmentBanks,
  sourceReview: {
    criteria: authoringReviewCriteria,
    audit: catalogReviewAudit(catalog.contentUnits),
    itemDigests: reviewedCatalogDigests,
  },
})
const metadata = await writeMissaoSaberSnapshot(snapshot, process.argv.includes('--check'))
console.log(
  `Snapshot ${process.argv.includes('--check') ? 'conferido' : 'capturado'}: ${metadata.files.length} partes; ${metadata.files.reduce((total, file) => total + file.itemCount, 0)} itens autorais.`,
)
