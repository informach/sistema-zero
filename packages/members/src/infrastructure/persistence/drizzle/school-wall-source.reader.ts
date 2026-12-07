import { creationStorageKey } from '@sistemazero/core/creations'
import { canonicalLearnerLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import type { SchoolWallSourceKey } from '@sistemazero/core/institutions'
import { studioProjectUsesUnreleasedExtension } from '@sistemazero/core/studio/unreleased-extensions'
import { sql } from 'drizzle-orm'
import type {
  SchoolWallSourceRead,
  SchoolWallSourceReader,
  SchoolWallSourceRecord,
} from '../../../domain/ports/school-wall-source.port'
import type { Database } from './db'

type Row = {
  ord: number
  showcase: unknown
  initialExtensions: unknown
  lessonTitle: string | null
  revision: number | null
  contentFingerprint: string | null
  formatVersion: number | null
  kind: string | null
  bytes: number | null
  storageRef: string | null
  parts: unknown
  generationCreatedAt: string | null
}

const PART_HASH = /^[a-f0-9]{64}$/

/** As partes numeradas da revisão; a parte selada (só do Estúdio livre) nunca vale aqui. */
function numberedParts(raw: unknown): SchoolWallSourceRecord['parts'] | null {
  if (!Array.isArray(raw)) return null
  const parts: SchoolWallSourceRecord['parts'] = []
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) return null
    const { hash, bytes, rev } = entry as { hash?: unknown; bytes?: unknown; rev?: unknown }
    if (
      typeof hash !== 'string' ||
      !PART_HASH.test(hash) ||
      typeof bytes !== 'number' ||
      !Number.isSafeInteger(bytes) ||
      bytes < 1 ||
      typeof rev !== 'number' ||
      !Number.isSafeInteger(rev) ||
      rev < 1
    )
      return null
    parts.push({ hash, bytes, rev })
  }
  return parts
}

/** O endereço do manifesto que a geração do perfil deriva, ou `null` quando não deriva. */
function expectedKey(key: SchoolWallSourceKey, generation: string, revision: number) {
  try {
    const profileId = key.profileId.toLowerCase()
    return canonicalLearnerLessonCreationObjectKey(
      profileId,
      generation,
      creationStorageKey(profileId, 'lesson-studio', key.blockId.toLowerCase(), revision, 'kids'),
    )
  } catch {
    return null
  }
}

/** O título da vitrine do admin (aparado) ou o da aula; sem a vitrine ligada, nada. */
function showcaseTitle(showcase: unknown, lessonTitle: string | null): string | null {
  if (typeof showcase !== 'object' || showcase === null || lessonTitle === null) return null
  const { enabled, title } = showcase as { enabled?: unknown; title?: unknown }
  if (enabled !== true) return null
  const own = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim() : ''
  const chosen = own || lessonTitle.replace(/\s+/g, ' ').trim()
  return chosen ? [...chosen].slice(0, 120).join('') : null
}

/**
 * C4 (Sistema Zero Escola, S03): a fonte de agora de cada jogo do mural da escola, numa leitura só.
 * O jogo é o objeto canônico confirmado do rascunho da aula (`learning_creations`,
 * `lesson-studio`, a revisão viva com a impressão), do perfil do autor, no bloco do Estúdio ATIVO
 * daquela aula publicada, com a vitrine ligada pelo admin. O endereço guardado precisa ser o que a
 * geração do perfil deriva (o mesmo do C1); qualquer outra forma é `null`.
 *
 * D2: a mesma régua para o Clássico, o Python e o Pro. O bloco cujo projeto inicial usa uma
 * extensão ainda em construção (o Multiplayer escondido) não é fonte: o jogo não vai ao mural, não
 * é aprovado e sai dele. O BFF confere ainda as extensões do próprio jogo, nos bytes. Revisão do
 * D2: esse bloco volta como a recusa com motivo (`{ refused: 'unreleased_extension' }`), não como
 * `null`, para o ambiente dizer a regra em vez de "o jogo mudou".
 */
export class DrizzleSchoolWallSourceReader implements SchoolWallSourceReader {
  constructor(private readonly db: Database) {}

  async read(keys: readonly SchoolWallSourceKey[]): Promise<SchoolWallSourceRead[]> {
    if (!keys.length) return []
    const list = (values: string[]) =>
      sql`array[${sql.join(
        values.map((value) => sql`${value}::uuid`),
        sql`, `,
      )}]::uuid[]`
    const rows = await this.db.execute<Row>(sql`
      select k.ord::int as "ord",
             b.content -> 'showcase' as "showcase",
             b.content -> 'initialProject' -> 'installedExtensions' as "initialExtensions",
             l.title as "lessonTitle",
             c.revision as "revision",
             c.content_fingerprint as "contentFingerprint",
             c.format_version as "formatVersion",
             c.kind as "kind",
             c.bytes as "bytes",
             c.storage_ref as "storageRef",
             c.parts as "parts",
             to_char(g.auth_created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
               as "generationCreatedAt"
      from unnest(
        ${list(keys.map((key) => key.profileId.toLowerCase()))},
        ${list(keys.map((key) => key.lessonId.toLowerCase()))},
        ${list(keys.map((key) => key.blockId.toLowerCase()))}
      ) with ordinality as k(profile_id, lesson_id, block_id, ord)
      left join members.active_lesson_blocks b
        on b.id = k.block_id and b.lesson_id = k.lesson_id and b.kind = 'studio'
      left join members.lessons l
        on l.id = b.lesson_id and l.is_published and l.archived_at is null
      left join members.learning_creations c
        on c.subject_kind = 'learner_profile'
       and c.subject_id = k.profile_id
       and c.tool = 'lesson-studio'
       and c.item_id = k.block_id::text
       and c.deleted_at is null
       and c.revision > 0
       and c.storage_ref is not null
       and c.content_fingerprint is not null
      left join members.creation_subject_generations g
        on g.subject_kind = c.subject_kind
       and g.subject_id = c.subject_id
       and g.storage_origin_key = c.storage_origin_key
      order by k.ord`)
    const byOrder = new Map<number, Row>()
    for (const row of Array.from(rows)) byOrder.set(Number(row.ord), row)
    return keys.map((key, index): SchoolWallSourceRead => {
      const row = byOrder.get(index + 1)
      if (!row) return null
      const title = showcaseTitle(row.showcase, row.lessonTitle)
      // Só o bloco do mural (a vitrine ligada numa aula publicada) tem o motivo; o resto é nada.
      if (!title) return null
      if (studioProjectUsesUnreleasedExtension({ installedExtensions: row.initialExtensions }))
        return { refused: 'unreleased_extension' }
      const parts = numberedParts(row.parts)
      if (
        !parts ||
        row.revision === null ||
        row.contentFingerprint === null ||
        row.formatVersion === null ||
        row.kind === null ||
        row.bytes === null ||
        row.storageRef === null ||
        row.generationCreatedAt === null
      )
        return null
      // O endereço guardado é o derivado da geração do perfil (o mesmo do C1). Outro: nada.
      if (row.storageRef !== expectedKey(key, row.generationCreatedAt, Number(row.revision)))
        return null
      const record: SchoolWallSourceRecord = {
        revision: Number(row.revision),
        contentFingerprint: row.contentFingerprint,
        formatVersion: Number(row.formatVersion),
        kind: row.kind,
        bytes: Number(row.bytes),
        storageRef: row.storageRef,
        parts,
        generationCreatedAt: row.generationCreatedAt,
        title,
      }
      return record
    })
  }
}
