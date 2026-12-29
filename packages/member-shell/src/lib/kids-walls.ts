import {
  CREATORS_WALL_SLUG,
  defaultWallSlug,
  isInstitutionKind,
  isKidsWallSlug,
  isWallKind,
  isWallSegment,
  type MyWallsView,
  type MyWallView,
  parseInstitutionWallSlug,
  wallNavLabel,
  wallShareAudience,
} from '@sistemazero/core/institutions'
import type { StudioShareWalls } from '@sistemazero/studio'

/**
 * Os murais da criança (Famílias e Escolas, lote 17; contrato em
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 3.4, 4.5 e 8). Puro e sem `zod`: o
 * BFF, o layout do Kids e o Compartilhar do Estúdio leem daqui.
 *
 * - `readWallFromForm`: o campo `wall` do formulário de publicar (ausente = o mural de sempre);
 * - `wallUrl`: o endereço do mural de verdade (`/mural-dos-criadores` ou `/murais/<instituição>`);
 * - `readMyWallsView`: a resposta de `GET /hub/my-walls`, conferida campo a campo;
 * - `shareWallsOf`: a lista que o diálogo de Compartilhar recebe (só onde a criança publica).
 */

/** O endereço da página do mural de uma instituição no Kids. */
export function institutionWallPath(institutionId: string): string {
  return `/murais/${encodeURIComponent(institutionId.toLowerCase())}`
}

/**
 * O mural escolhido no formulário de publicar. Ausente (ou vazio) = `fallback`, o mural de sempre;
 * presente e fora de `isKidsWallSlug` = `null` (o BFF responde 400 `INVALID_INPUT`). O slug só
 * escolhe: quem confere se a criança publica ali é o hub.
 */
export function readWallFromForm(form: FormData, fallback: string): string | null {
  const raw = form.get('wall')
  if (raw === null || raw === '') return fallback
  if (typeof raw !== 'string' || raw.length > 80 || !isKidsWallSlug(raw)) return null
  return raw
}

/**
 * O endereço do mural pelo slug (com o post aberto, se houver): o Mural dos Criadores Kids, o
 * mural de uma instituição (`/murais/<id>`) ou, fora deles (o Mural adulto), `/<slug>`.
 */
export function wallUrl(slug: string, threadId?: string | null): string {
  const institutionId = parseInstitutionWallSlug(slug)
  const path =
    institutionId !== null
      ? institutionWallPath(institutionId)
      : slug === CREATORS_WALL_SLUG
        ? `/${CREATORS_WALL_SLUG}`
        : `/${slug}`
  return threadId ? `${path}?thread=${encodeURIComponent(threadId)}` : path
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/** Um mural da lista; fora do formato = `null` (sai da lista, o resto continua valendo). */
function readMyWall(value: unknown): MyWallView | null {
  const v = record(value)
  if (!v || typeof v.slug !== 'string' || !isWallKind(v.kind)) return null
  if (typeof v.canPublish !== 'boolean' || typeof v.paused !== 'boolean') return null
  const segment = v.segment === null || v.segment === undefined ? null : v.segment
  if (segment !== null && !isWallSegment(segment)) return null
  if (v.kind === 'criadores') {
    if (v.slug !== CREATORS_WALL_SLUG) return null
    return {
      slug: v.slug,
      kind: 'criadores',
      institution: null,
      segment: null,
      canPublish: v.canPublish,
      paused: v.paused,
    }
  }
  const institution = record(v.institution)
  const institutionId = parseInstitutionWallSlug(v.slug)
  if (
    !institution ||
    institutionId === null ||
    typeof institution.id !== 'string' ||
    institution.id.toLowerCase() !== institutionId ||
    !isInstitutionKind(institution.kind) ||
    typeof institution.name !== 'string' ||
    institution.name.trim() === ''
  )
    return null
  return {
    slug: v.slug,
    kind: 'instituicao',
    institution: { id: institutionId, kind: institution.kind, name: institution.name },
    segment,
    canPublish: v.canPublish,
    paused: v.paused,
  }
}

/**
 * A resposta de `GET /hub/my-walls`. `creators` fora do vocabulário ou `walls` que não é lista =
 * `null` (quem chama trata como leitura falha: o menu e as telas de hoje). Mural fora do formato
 * sai da lista; repetido também. O `defaultWall` só vale se for um mural da lista.
 */
export function readMyWallsView(value: unknown): MyWallsView | null {
  const v = record(value)
  if (!v) return null
  if (v.creators !== 'open' && v.creators !== 'locked' && v.creators !== 'not-in-plan') return null
  if (!Array.isArray(v.walls)) return null
  const walls: MyWallView[] = []
  for (const entry of v.walls) {
    const wall = readMyWall(entry)
    if (wall && !walls.some((other) => other.slug === wall.slug)) walls.push(wall)
  }
  const defaultWall =
    typeof v.defaultWall === 'string' && walls.some((wall) => wall.slug === v.defaultWall)
      ? v.defaultWall
      : null
  return { creators: v.creators, walls, defaultWall }
}

/** Os murais de instituição da lista, na ordem do hub (o menu, a Comunidade, o curso). */
export function institutionWallsOf(view: MyWallsView | null): MyWallView[] {
  return view ? view.walls.filter((wall) => wall.kind === 'instituicao') : []
}

/**
 * O que o diálogo de Compartilhar recebe (`StudioShareAdapter.walls`): só os murais em que a
 * criança publica agora (`canPublish`; o pausado e o dos Criadores só de visita ficam de fora),
 * com o nome do menu (dois do mesmo tipo levam o nome da instituição) e a frase de quem vê. O
 * padrão é o do hub quando ele está na lista; senão a régua do core (`defaultWallSlug`).
 */
export function shareWallsOf(view: MyWallsView): StudioShareWalls {
  const publishable = view.walls.filter((wall) => wall.canPublish)
  const walls = publishable.map((wall) => ({
    id: wall.slug,
    name: wallNavLabel(wall, publishable),
    audience: wallShareAudience(wall),
  }))
  const defaultWall =
    view.defaultWall && publishable.some((wall) => wall.slug === view.defaultWall)
      ? view.defaultWall
      : defaultWallSlug(publishable)
  return { walls, defaultWall }
}
