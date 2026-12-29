import { createHash } from 'node:crypto'
import { canonicalJson } from '../shared/stable-json'

/**
 * Equivalência entre uma cópia antiga (`-adulto`) e o curso canônico da Jornada única.
 *
 * A única prova aceita é o mapa `metadata.contentMirror` que a cópia `copy-adult`
 * (`course-sync.ts`) grava no destino: versão 1, `sourceCourseId` igual ao canônico e mapas
 * origem → destino de módulos, aulas, blocos, seções e anexos. Título, slug, vídeo ou posição
 * iguais NÃO provam equivalência (jornada-compartilhada.md e transicao-comunidade-adulta.md).
 *
 * O mapa só cresce a cada sincronização e pode guardar origens que já não existem, ou duas
 * origens que caíram no mesmo destino. Por isso a prova usa só o que existe hoje nos dois
 * cursos (quando quem chama informa) e deixa de fora, listado, o item ambíguo: o curso não é
 * recusado inteiro por causa de uma seção recriada.
 */
export const EQUIVALENCE_KINDS = [
  'modules',
  'lessons',
  'blocks',
  'sections',
  'attachments',
] as const
export type EquivalenceKind = (typeof EQUIVALENCE_KINDS)[number]

/** Mapas no sentido da conversão: id da cópia antiga → id canônico. */
export type EquivalenceMaps = Record<EquivalenceKind, Record<string, string>>
/** Ids que existem hoje, por tipo. Tipo ausente = não conferido (sections, attachments). */
export type CurrentIds = Partial<Record<EquivalenceKind, readonly string[]>>

export interface CourseEquivalenceProof {
  version: 1
  source: 'content_mirror'
  legacyCourseId: string
  canonicalCourseId: string
  /** sha256 do `contentMirror` lido, para conferir que a prova não mudou depois. */
  mirrorHash: string
  maps: EquivalenceMaps
  /** Ids da cópia com mais de uma origem no mapa: ficam fora, e os fatos neles, pendentes. */
  ambiguousLegacyIds: Record<EquivalenceKind, string[]>
  /** Entradas do mapa descartadas porque a origem ou o destino já não existem. */
  staleEntries: Record<EquivalenceKind, number>
  /** Aulas da cópia sem correspondência no mapa: fatos nelas ficam pendentes. */
  unmappedLegacyLessonIds: string[]
}

export interface EquivalenceCourseInput {
  id: string
  slug: string
  audience: 'kids' | 'adult'
  learner: 'child' | 'parents'
  metadata: Record<string, unknown> | null
}

export type EquivalenceRefusal =
  | 'not_a_copy'
  | 'mirror_missing'
  | 'mirror_version'
  | 'source_mismatch'
  | 'canonical_not_kids'
  | 'legacy_not_adult'
  | 'parents_course'
  | 'map_invalid'

export type EquivalenceResult =
  | { ok: true; proof: CourseEquivalenceProof }
  | { ok: false; reason: EquivalenceRefusal }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const sha256 = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')

const lowerSet = (ids: readonly string[] | undefined) =>
  ids ? new Set(ids.map((id) => id.toLowerCase())) : null

function invert(
  map: unknown,
  canonicalNow: Set<string> | null,
  legacyNow: Set<string> | null,
): { map: Record<string, string>; ambiguous: string[]; stale: number } | 'invalid' {
  if (!map || typeof map !== 'object' || Array.isArray(map)) return 'invalid'
  const sources = new Map<string, Set<string>>()
  let stale = 0
  for (const [canonicalRaw, legacyRaw] of Object.entries(map as Record<string, unknown>)) {
    if (!UUID.test(canonicalRaw) || typeof legacyRaw !== 'string' || !UUID.test(legacyRaw))
      return 'invalid'
    const canonical = canonicalRaw.toLowerCase()
    const legacy = legacyRaw.toLowerCase()
    if ((canonicalNow && !canonicalNow.has(canonical)) || (legacyNow && !legacyNow.has(legacy))) {
      stale++
      continue
    }
    const set = sources.get(legacy) ?? new Set<string>()
    set.add(canonical)
    sources.set(legacy, set)
  }
  const inverted: Record<string, string> = {}
  const ambiguous: string[] = []
  for (const [legacy, set] of sources) {
    // Duas origens vivas no mesmo destino: não há como saber de qual veio o fato.
    if (set.size > 1) ambiguous.push(legacy)
    else inverted[legacy] = [...set][0]!
  }
  return { map: inverted, ambiguous: ambiguous.sort(), stale }
}

/**
 * Prova a equivalência de UMA cópia com o curso de origem. Função pura: quem chama lê os dois
 * cursos e os ids atuais de cada um (módulos, aulas e blocos, inclusive arquivados).
 */
export function proveCourseEquivalence(input: {
  legacy: EquivalenceCourseInput
  canonical: EquivalenceCourseInput
  legacyLessonIds: readonly string[]
  current?: { canonical: CurrentIds; legacy: CurrentIds }
}): EquivalenceResult {
  const { legacy, canonical } = input
  if (legacy.id.toLowerCase() === canonical.id.toLowerCase())
    return { ok: false, reason: 'not_a_copy' }
  if (legacy.audience !== 'adult') return { ok: false, reason: 'legacy_not_adult' }
  if (canonical.audience !== 'kids') return { ok: false, reason: 'canonical_not_kids' }
  // Curso de acompanhamento parental tem regras próprias e fica fora da Jornada.
  if (canonical.learner !== 'child') return { ok: false, reason: 'parents_course' }
  const mirror = legacy.metadata?.contentMirror
  if (mirror === undefined || mirror === null) return { ok: false, reason: 'mirror_missing' }
  if (typeof mirror !== 'object' || Array.isArray(mirror))
    return { ok: false, reason: 'map_invalid' }
  const raw = mirror as Record<string, unknown>
  if (raw.version !== 1) return { ok: false, reason: 'mirror_version' }
  if (
    typeof raw.sourceCourseId !== 'string' ||
    raw.sourceCourseId.toLowerCase() !== canonical.id.toLowerCase()
  )
    return { ok: false, reason: 'source_mismatch' }
  const maps = {} as EquivalenceMaps
  const ambiguousLegacyIds = {} as Record<EquivalenceKind, string[]>
  const staleEntries = {} as Record<EquivalenceKind, number>
  for (const kind of EQUIVALENCE_KINDS) {
    const legacyNow =
      kind === 'lessons'
        ? lowerSet(input.current?.legacy.lessons ?? input.legacyLessonIds)
        : lowerSet(input.current?.legacy[kind])
    const inverted = invert(raw[kind], lowerSet(input.current?.canonical[kind]), legacyNow)
    if (inverted === 'invalid') return { ok: false, reason: 'map_invalid' }
    maps[kind] = inverted.map
    ambiguousLegacyIds[kind] = inverted.ambiguous
    staleEntries[kind] = inverted.stale
  }
  const unmappedLegacyLessonIds = [...new Set(input.legacyLessonIds.map((id) => id.toLowerCase()))]
    .filter((id) => maps.lessons[id] === undefined)
    .sort()
  return {
    ok: true,
    proof: {
      version: 1,
      source: 'content_mirror',
      legacyCourseId: legacy.id.toLowerCase(),
      canonicalCourseId: canonical.id.toLowerCase(),
      mirrorHash: sha256(mirror),
      maps,
      ambiguousLegacyIds,
      staleEntries,
      unmappedLegacyLessonIds,
    },
  }
}

/** Hash estável da prova inteira: a mesma prova gravada de novo não muda nada. */
export const equivalenceProofHash = (proof: CourseEquivalenceProof) => sha256(proof)

/** Sufixo histórico das cópias geradas pelo seed e pela cópia `copy-adult`. */
export const LEGACY_ADULT_SUFFIX = '-adulto'

/** Slug do curso de origem esperado para uma cópia `-adulto` (só para listar; não é prova). */
export function expectedCanonicalSlug(legacySlug: string): string | null {
  return legacySlug.endsWith(LEGACY_ADULT_SUFFIX)
    ? legacySlug.slice(0, -LEGACY_ADULT_SUFFIX.length)
    : null
}
