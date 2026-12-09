import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { ActivityManifestSchema } from '../../packages/core/src/activity-manifests/schemas'
import { formatMissaoSaberJson, repositoryRoot } from './files'

/** Inventário de revisão; não aplica dificuldade por idade, ano, tipo ou ordem na trilha. */
export async function createPedagogicalReviewQueue() {
  const root = resolve(
    repositoryRoot,
    'docs/aulas-interativas/manifestos-bibliotecas/expansao-missao-saber',
  )
  const rows = []
  const seen = new Set<string>()
  for (const folder of [
    'acervo/bibliotecas',
    'acervo/avaliacoes-reservadas',
    'laboratorios/bibliotecas',
    'pecas/bibliotecas',
  ]) {
    for (const name of (await readdir(resolve(root, folder)))
      .filter((name) => name.endsWith('.json'))
      .sort()) {
      const file = `${folder}/${name}`
      const manifest = ActivityManifestSchema.parse(
        JSON.parse(await readFile(resolve(root, file), 'utf8')),
      )
      if (manifest.kind !== 'library') throw new Error(`Esperada parte de biblioteca: ${file}`)
      for (const activity of manifest.activities) {
        const identity = `${activity.sourceNamespace}:${activity.key}`
        if (seen.has(identity))
          throw new Error(`Identidade duplicada no acervo canônico: ${identity}`)
        seen.add(identity)
        const record = activity.content.record
        const classifications = record?.pedagogicalClassifications ?? []
        rows.push({
          sourceNamespace: activity.sourceNamespace,
          key: activity.key,
          contentVersion: activity.contentVersion,
          title: activity.content.title,
          libraryNamespace: manifest.sourceNamespace,
          libraryKey: manifest.key,
          file,
          referenceBand: record?.ageBand ?? null,
          primaryArea: record?.primaryArea ?? null,
          secondaryAreas: record?.secondaryAreas ?? [],
          curricularReference: record?.levels ?? null,
          reserved: folder === 'acervo/avaliacoes-reservadas',
          reviewState: classifications.length
            ? classifications.every((value) => value.status === 'reviewed')
              ? 'reviewed'
              : 'proposed'
            : 'pending',
          classifications,
        })
      }
    }
  }
  rows.sort((a, b) =>
    `${a.sourceNamespace}:${a.key}`.localeCompare(`${b.sourceNamespace}:${b.key}`, 'en'),
  )
  return {
    schemaVersion: 1,
    rubricVersion: 1,
    scope: 'atividade-faixa-tema',
    validation: 'O primeiro lote é proposta editorial; validação com aprendizes não realizada.',
    counts: {
      activities: rows.length,
      libraries: new Set(rows.map((row) => `${row.libraryNamespace}:${row.libraryKey}`)).size,
      proposed: rows.filter((row) => row.reviewState === 'proposed').length,
      reviewed: rows.filter((row) => row.reviewState === 'reviewed').length,
      pending: rows.filter((row) => row.reviewState === 'pending').length,
      reserved: rows.filter((row) => row.reserved).length,
    },
    activities: rows,
  }
}

if (import.meta.main) {
  const path = resolve(
    repositoryRoot,
    'docs/aulas-interativas/manifestos-bibliotecas/expansao-missao-saber/revisao-pedagogica.json',
  )
  const queue = await createPedagogicalReviewQueue()
  const expected = formatMissaoSaberJson(queue, path)
  if (process.argv.includes('--check')) {
    if ((await readFile(path, 'utf8')) !== expected)
      throw new Error('Fila de revisão pedagógica desatualizada.')
  } else await writeFile(path, expected)
  console.log(JSON.stringify(queue.counts))
}
