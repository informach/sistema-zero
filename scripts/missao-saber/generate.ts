import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import {
  createMissaoSaberConversionBundle,
  missaoSaberConversionIndex,
  missaoSaberIndividualManifest,
  missaoSaberTrackIndex,
} from '../../packages/core/src/missao-saber/converter'
import {
  formatMissaoSaberJson,
  manifestRoot,
  readMissaoSaberSnapshot,
  writeMissaoSaberSkillLabels,
} from './files'

const check = process.argv.includes('--check')
const activityId = process.argv
  .find((value) => value.startsWith('--activity='))
  ?.slice('--activity='.length)
const snapshot = await readMissaoSaberSnapshot()
const bundle = createMissaoSaberConversionBundle(snapshot)
const outputs = activityId
  ? (() => {
      const activity = bundle.activities.find(
        (entry) => entry.sourceId === activityId || entry.entry.key === activityId,
      )
      if (!activity) throw new Error(`Atividade não encontrada: ${activityId}`)
      return [
        {
          path: `atividades/${activity.entry.key}.json`,
          value: missaoSaberIndividualManifest(activity),
        },
      ]
    })()
  : [
      ...bundle.files.map((file) => ({ path: file.path, value: file.manifest })),
      { path: 'indice.json', value: missaoSaberConversionIndex(bundle) },
      { path: 'trilhas.json', value: missaoSaberTrackIndex(snapshot) },
    ]
for (const output of outputs) {
  const path = resolve(manifestRoot, output.path)
  const expected = formatMissaoSaberJson(output.value, path)
  if (check) {
    if ((await readFile(path, 'utf8')) !== expected)
      throw new Error(`Arquivo desatualizado: ${output.path}`)
  } else {
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, expected)
  }
}
if (!activityId) {
  const expected = new Set(outputs.map((output) => output.path))
  for (const folder of ['bibliotecas', 'avaliacoes-reservadas']) {
    const existing = await readdir(resolve(manifestRoot, folder))
    const extras = existing.filter(
      (file) => file.endsWith('.json') && !expected.has(`${folder}/${file}`),
    )
    if (extras.length)
      throw new Error(
        `Há partes antigas em ${folder}; confira antes de removê-las: ${extras.join(', ')}`,
      )
  }
  await writeMissaoSaberSkillLabels(snapshot, check)
}
console.log(
  `${check ? 'Conferidos' : 'Gerados'} ${outputs.length} arquivos; ${bundle.activities.length} atividades; ${bundle.audit.counts.items} itens originais e ${snapshot.skills.length} investigações abertas.`,
)
