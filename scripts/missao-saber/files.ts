import { spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  MISSAO_SABER_NAMESPACE,
  type MissaoSaberSnapshot,
  MissaoSaberSnapshotMetadataSchema,
  missaoSaberSha256,
  parseMissaoSaberSnapshot,
} from '../../packages/core/src/missao-saber/snapshot'
import type { Lesson } from '../../packages/core/src/missao-saber/source/types'

export const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url))
export const snapshotRoot = resolve(repositoryRoot, 'packages/core/src/missao-saber/snapshot')
export const manifestRoot = resolve(
  repositoryRoot,
  'docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo',
)
export const skillLabelsPath = resolve(
  repositoryRoot,
  'packages/core/src/activity-learning/skill-labels.ts',
)

function formatMissaoSaberSource(source: string, path: string): string {
  const result = spawnSync(
    resolve(repositoryRoot, 'node_modules/.bin/biome'),
    [
      'format',
      '--stdin-file-path',
      path,
      // O inventário editorial completo é maior que um manifesto importável de 2 MiB.
      // Formatar este input intencional não muda os limites de importação ou do lint global.
      `--files-max-size=${Math.max(2 * 1024 * 1024, Buffer.byteLength(source, 'utf8') + 1)}`,
    ],
    {
      cwd: repositoryRoot,
      input: source,
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    },
  )
  if (result.status !== 0 || !result.stdout?.trim())
    throw new Error(`Não foi possível formatar ${path}: ${result.stderr}`)
  return result.stdout
}

export function formatMissaoSaberJson(value: unknown, path: string): string {
  return formatMissaoSaberSource(`${JSON.stringify(value, null, 2)}\n`, path)
}

/** Rótulos públicos isolados: nenhuma solução, atividade ou dependência editorial no cliente. */
export async function writeMissaoSaberSkillLabels(snapshot: MissaoSaberSnapshot, check = false) {
  const labels = Object.fromEntries(snapshot.skills.map((skill) => [skill.id, skill.name]))
  const source = [
    '/** Gerado por scripts/missao-saber/generate.ts. Apenas rótulos públicos de habilidades. */',
    `export const MISSAO_SABER_SKILL_NAMESPACE = ${JSON.stringify(MISSAO_SABER_NAMESPACE)}`,
    `export const MISSAO_SABER_SKILL_LABELS: Readonly<Record<string, string>> = ${JSON.stringify(labels, null, 2)}`,
    'export function missaoSaberSkillLabel(skillKey: string): string | null {',
    '  return Object.hasOwn(MISSAO_SABER_SKILL_LABELS, skillKey) ? MISSAO_SABER_SKILL_LABELS[skillKey] ?? null : null',
    '}',
    '',
  ].join('\n')
  const expected = formatMissaoSaberSource(source, skillLabelsPath)
  if (check) {
    if ((await readFile(skillLabelsPath, 'utf8')) !== expected)
      throw new Error('Rótulos públicos de habilidades desatualizados.')
  } else {
    await mkdir(dirname(skillLabelsPath), { recursive: true })
    await writeFile(skillLabelsPath, expected)
  }
}

export async function readMissaoSaberSnapshot(): Promise<MissaoSaberSnapshot> {
  const metadata = MissaoSaberSnapshotMetadataSchema.parse(
    JSON.parse(await readFile(resolve(snapshotRoot, 'index.json'), 'utf8')),
  )
  const lessons: Lesson[] = []
  const recoveryLessons: Lesson[] = []
  const assessmentBanks: Lesson[] = []
  const knownPaths = new Set<string>()
  for (const file of metadata.files) {
    if (knownPaths.has(file.path)) throw new Error(`Parte repetida no snapshot: ${file.path}`)
    knownPaths.add(file.path)
    const text = await readFile(resolve(snapshotRoot, file.path), 'utf8')
    if (missaoSaberSha256(text) !== file.sha256)
      throw new Error(`O snapshot mudou sem nova captura: ${file.path}`)
    const units: Lesson[] = JSON.parse(text)
    if (
      !Array.isArray(units) ||
      units.length !== file.unitCount ||
      units.reduce((total, unit) => total + unit.items.length, 0) !== file.itemCount
    )
      throw new Error(`Contagem divergente no snapshot: ${file.path}`)
    for (const unit of units) {
      if (file.kind === 'assessment') {
        if (unit.kind !== 'assessment-bank')
          throw new Error(`Item de prática em banco reservado: ${unit.id}`)
        assessmentBanks.push(unit)
      } else if (unit.kind === 'mission') lessons.push(unit)
      else if (unit.kind === 'recovery') recoveryLessons.push(unit)
      else throw new Error(`Banco reservado misturado à prática: ${unit.id}`)
    }
  }
  const { files: _, ...fields } = metadata
  return parseMissaoSaberSnapshot({ ...fields, lessons, recoveryLessons, assessmentBanks })
}

/** Só dados autorais; nenhuma sessão, identidade de aluno ou credencial entra na captura. */
export async function writeMissaoSaberSnapshot(snapshot: MissaoSaberSnapshot, check = false) {
  const { lessons, recoveryLessons, assessmentBanks, ...fields } = snapshot
  const shards = snapshot.skills.map((skill) => ({
    path: `teaching/${skill.id}.json`,
    kind: 'teaching' as const,
    units: [...lessons, ...recoveryLessons].filter((unit) => unit.skillId === skill.id),
  }))
  const parts = [
    ...shards,
    { path: 'assessment-banks.json', kind: 'assessment' as const, units: assessmentBanks },
  ]
  const files = []
  for (const part of parts) {
    const path = resolve(snapshotRoot, part.path)
    const text = formatMissaoSaberJson(part.units, path)
    if (check) {
      if ((await readFile(path, 'utf8')) !== text)
        throw new Error(`Snapshot desatualizado: ${part.path}`)
    } else {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, text)
    }
    files.push({
      path: part.path,
      kind: part.kind,
      sha256: missaoSaberSha256(text),
      unitCount: part.units.length,
      itemCount: part.units.reduce((total, unit) => total + unit.items.length, 0),
    })
  }
  const metadata = MissaoSaberSnapshotMetadataSchema.parse({ ...fields, files })
  const path = resolve(snapshotRoot, 'index.json')
  const text = formatMissaoSaberJson(metadata, path)
  if (check) {
    if ((await readFile(path, 'utf8')) !== text)
      throw new Error('Índice de snapshot desatualizado.')
  } else await writeFile(path, text)
  return metadata
}
