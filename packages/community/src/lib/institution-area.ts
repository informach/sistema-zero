import {
  AREA_TEXTS,
  INSTITUTION_KIND_LABELS,
  type InstitutionAreaRole,
  type InstitutionLinkClaim,
  type InstitutionSpaceSummaryView,
  type InstitutionStatus,
  institutionAreaLinks,
} from '@sistemazero/core/institutions'

/**
 * As réguas puras da área das instituições na comunidade adulta (29/11/2026, Famílias e Escolas,
 * lote 19; contrato em `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 3.1 e 3.2).
 * Sem `zod` e sem nada do servidor: o menu (Client Component) também lê daqui.
 */

/** O começo de toda rota da área. */
export const INSTITUTION_AREA_PATH = '/instituicao'

/** O caminho é da área (`/instituicao`, `/instituicao/…`, `/instituicao?…`; nunca `/instituicaoX`)? */
export function isInstitutionAreaPath(path: string | null | undefined): boolean {
  if (!path) return false
  return (
    path === INSTITUTION_AREA_PATH ||
    path.startsWith(`${INSTITUTION_AREA_PATH}/`) ||
    path.startsWith(`${INSTITUTION_AREA_PATH}?`)
  )
}

/** `/instituicao/<id><caminho>` (o caminho é o do `AREA_MENU`, `''` = Início). */
export function areaHref(institutionId: string, path = ''): string {
  return `${INSTITUTION_AREA_PATH}/${encodeURIComponent(institutionId)}${path}`
}

type AreaSession = {
  institutions?: readonly InstitutionLinkClaim[]
  kids?: unknown
  activeProfile?: unknown
} | null

/**
 * ⭐ O aluno adulto sem vínculo de área não vê nada novo (regra adotada 91): sem vínculo de
 * coordenação ou profissional numa clínica ou num projeto (só escola, só aluno, nenhum), o layout
 * NEM consulta o serviço novo e o menu fica igual.
 */
export function shouldReadInstitutionSpaces(session: AreaSession): boolean {
  if (!session || session.kids || session.activeProfile) return false
  return institutionAreaLinks(session.institutions ?? undefined).length > 0
}

/**
 * O que o layout do grupo logado passa ao menu: `undefined` = sem vínculo de área (o menu de
 * hoje, e `listSpaces` nem é chamado); `null` = a leitura falhou; a lista, as áreas.
 */
export async function readInstitutionSpacesForLayout(
  session: AreaSession,
  listSpaces: () => Promise<InstitutionSpaceSummaryView[] | null>,
): Promise<InstitutionSpaceSummaryView[] | null | undefined> {
  if (!shouldReadInstitutionSpaces(session)) return undefined
  return listSpaces().catch(() => null)
}

/**
 * O item do menu do aluno (seção 3.1): com uma área, o nome dela e `/instituicao/<id>`; com mais,
 * ou com a leitura falha, "Área da instituição" e `/instituicao`. Sem vínculo (`undefined`) ou
 * com a lista vazia (o serviço não achou convite aceito), nenhum item.
 */
export function institutionNavTarget(
  spaces: readonly InstitutionSpaceSummaryView[] | null | undefined,
): { label: string; href: string } | null {
  if (spaces === undefined) return null
  if (spaces === null) return { label: AREA_TEXTS.navFallback, href: INSTITUTION_AREA_PATH }
  const [only] = spaces
  if (only === undefined) return null
  if (spaces.length === 1) return { label: only.name, href: areaHref(only.id) }
  return { label: AREA_TEXTS.navFallback, href: INSTITUTION_AREA_PATH }
}

/** "Coordenação", "Profissional" ou, na visita (`null`), "Equipe do Sistema Zero". */
export function areaRoleLabel(role: InstitutionAreaRole | null): string {
  if (role === 'coordenacao') return AREA_TEXTS.roleCoordination
  if (role === 'profissional') return AREA_TEXTS.roleProfessional
  return AREA_TEXTS.roleTeam
}

/** A linha do cartão da escolha: "Clínica · Coordenação". */
export function chooseCardLine(space: Pick<InstitutionSpaceSummaryView, 'kind' | 'role'>): string {
  return `${INSTITUTION_KIND_LABELS[space.kind]} · ${areaRoleLabel(space.role)}`
}

/** A faixa da situação da instituição (12.2); em uso, nenhuma. */
export function areaStatusText(status: InstitutionStatus): string | null {
  if (status === 'preparando') return AREA_TEXTS.statusPreparando
  if (status === 'pausada') return AREA_TEXTS.statusPausada
  if (status === 'encerrada') return AREA_TEXTS.statusEncerrada
  return null
}

/** As iniciais do nome da instituição no alto do menu ("Clínica Girassol" → "CG"). */
export function areaInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words
    .slice(0, 2)
    .map((word) => word.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
    .join('')
  return letters.toLocaleUpperCase('pt-BR') || '·'
}

/**
 * "Copiar o link das famílias" (regra adotada 112): a página pública do código no site,
 * `FUNNEL_URL/codigo/<CÓDIGO>`. Sem a variável ou sem código, `null` (a tela mostra só o código).
 */
export function familyLink(
  funnelUrl: string | null | undefined,
  code: string | null,
): string | null {
  if (!funnelUrl || !code) return null
  return `${funnelUrl.replace(/\/+$/, '')}/codigo/${encodeURIComponent(code)}`
}

/** O primeiro nome de quem vê, para a saudação (`null` sem nome). */
export function viewerFirstName(name: string | null | undefined): string | null {
  const first = name?.trim().split(/\s+/)[0]
  return first ? first : null
}
