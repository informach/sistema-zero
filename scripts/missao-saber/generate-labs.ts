import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { ACTIVITY_LAB_SOURCE_COMMIT } from '../../packages/core/src/activity-labs/catalog'
import {
  activityLabManifestSelection,
  createActivityLabManifestFiles,
  createSingleActivityLabManifest,
} from '../../packages/core/src/activity-labs/manifests'
import { ACTIVITY_LAB_SOURCE_CONTEXTS } from '../../packages/core/src/activity-labs/source-contexts'
import { toolFamilySchema } from '../../packages/core/src/activity-labs/types'
import { ACTIVITY_MANIFEST_MAX_BYTES } from '../../packages/core/src/activity-manifests/limits'
import { destinoDaMissaoSaber } from './destinos'
import { formatMissaoSaberJson, repositoryRoot } from './files'

const check = process.argv.includes('--check')
const one = process.argv
  .find((value) => value.startsWith('--activity='))
  ?.slice('--activity='.length)
const root = resolve(
  repositoryRoot,
  'docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/laboratorios',
)
const files = one
  ? (() => {
      const [familyValue, mode, extra] = one.split('.')
      if (!mode || extra) throw new Error('Use --activity=L01.agrupar-e-contar (família e modo).')
      const family = toolFamilySchema.parse(familyValue)
      return [
        {
          path: `atividades/laboratorio.${family.toLowerCase()}.${mode}.json`,
          manifest: createSingleActivityLabManifest(family, mode),
        },
      ]
    })()
  : createActivityLabManifestFiles()
const index = []
for (const file of files) {
  const path = destinoDaMissaoSaber(root, file.path)
  const text = formatMissaoSaberJson(file.manifest, path)
  if (Buffer.byteLength(text, 'utf8') > ACTIVITY_MANIFEST_MAX_BYTES)
    throw new Error(`Arquivo formatado excede 2 MiB: ${file.path}`)
  if (check) {
    if ((await readFile(path, 'utf8')) !== text)
      throw new Error(`Manifesto de laboratório desatualizado: ${file.path}`)
  } else {
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, text)
  }
  const activities = file.manifest.kind === 'library' ? file.manifest.activities : [file.manifest]
  index.push({
    path: file.path,
    bytes: Buffer.byteLength(text, 'utf8'),
    sha256: createHash('sha256').update(text).digest('hex'),
    activityKeys: activities.map((entry) => entry.key),
  })
}
if (!one) {
  const output = {
    schemaVersion: 1,
    source: ACTIVITY_LAB_SOURCE_CONTEXTS.source,
    sourceCommit: ACTIVITY_LAB_SOURCE_COMMIT,
    families: 19,
    modes: 379,
    files: index,
    modesIndex: ACTIVITY_LAB_SOURCE_CONTEXTS.modes.map((mode) => {
      const selection = activityLabManifestSelection(mode)
      return {
        ...mode,
        key: `laboratorio.${mode.family.toLowerCase()}.${mode.mode}`,
        selectedGrade: selection.grade,
        selectedSkill: selection.primarySkill.id,
        suggestedBand: selection.band,
      }
    }),
  }
  const path = resolve(root, 'indice.json')
  const text = formatMissaoSaberJson(output, path)
  if (check) {
    if ((await readFile(path, 'utf8')) !== text)
      throw new Error('Índice de laboratórios desatualizado.')
  } else await writeFile(path, text)
}
console.log(
  `${check ? 'Conferidos' : 'Gerados'} ${files.length} manifestos de laboratórios${one ? ' avulsos' : ', com todos os 379 modos e dois casos em cada atividade'}.`,
)
