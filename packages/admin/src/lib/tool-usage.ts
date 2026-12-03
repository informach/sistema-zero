/**
 * Uso por FERRAMENTA na ficha do aluno (espelha o `tool-usage` do members) —
 * regras PURAS de qual cartão cada matrícula vira e os shapes da resposta.
 */
export interface PensaUsage {
  projects: number
  projectsCompleted: number
  lastActivityAt: string | null
}
export interface CreationToolUsage {
  /** Criações vivas na nuvem (desenhos no Pinta; jogos no Estúdio). */
  created: number
  /** Entregas de aula (blocos pinta/studio). */
  deliveries: number
  lastActivityAt: string | null
}
export interface MoldaUsage {
  /** Criações vivas na nuvem (modelos, texturas e céus). */
  creations: number
  /**
   * Entregas de bloco `molda` (o bloco de aula de 29/11/2026), como as do Pinta. OPCIONAL: um
   * members anterior ao campo não o manda, e o cartão mostra só as criações.
   */
  deliveries?: number
  lastActivityAt: string | null
}
export interface ClubeUsage {
  posts: number
  comments: number
  lastActivityAt: string | null
}
export interface MuralUsage {
  published: number
  plays: number
  lastPublishedAt: string | null
}

export interface LearnerToolUsageView {
  userId: string
  pensa: PensaUsage
  pinta: { drawings: number; deliveries: number; lastActivityAt: string | null }
  estudio: { creations: number; deliveries: number; lastActivityAt: string | null }
  /**
   * OPCIONAL: um members mais velho que o painel não manda o campo, e a ficha não pode
   * cair por isso (o cartão mostra "Indisponível agora").
   */
  molda?: MoldaUsage
  /** `null` = hub indisponível AGORA (≠ de zero participação). */
  clube: ClubeUsage | null
  mural: MuralUsage | null
}

export interface MemberToolUsageView {
  learners: LearnerToolUsageView[]
}

/** Qual cartão de uso uma matrícula de produto vira (por SKU do snapshot). */
export type ToolCardKind = 'pensa' | 'pinta' | 'molda' | 'estudio' | 'clube' | 'mural'

const SKU_TO_CARD: Record<string, ToolCardKind> = {
  pensa: 'pensa',
  pinta: 'pinta',
  molda: 'molda',
  'estudio-completo': 'estudio',
  'clube-dos-criadores': 'clube',
  'mural-dos-criadores': 'mural',
}

/**
 * Cartão da matrícula de FERRAMENTA/COMUNIDADE (`productKind` tool/community).
 * A identidade é o `sku` do snapshot (matrícula antiga sem sku cai no
 * `courseRef`, que nesses produtos é o próprio sku). Produto desconhecido →
 * `null` (sem cartão; aparece só na tabela de matrículas).
 */
export function toolCardKindFor(entitlement: {
  productKind: string
  sku?: string | null
  courseRef: string | null
}): ToolCardKind | null {
  if (entitlement.productKind !== 'tool' && entitlement.productKind !== 'community') return null
  const ref = entitlement.sku ?? entitlement.courseRef
  return ref ? (SKU_TO_CARD[ref] ?? null) : null
}

/** Ordem estável dos cartões na ficha (percurso: planejar → desenhar → modelar → construir → comunidade). */
export const TOOL_CARD_ORDER: ToolCardKind[] = [
  'pensa',
  'pinta',
  'molda',
  'estudio',
  'clube',
  'mural',
]
const OFFICIAL_TOOL_NAMES: Record<ToolCardKind, string> = {
  pensa: 'Pensa',
  pinta: 'Pinta',
  molda: 'Molda',
  estudio: 'Estúdio',
  clube: 'Clube dos Criadores',
  mural: 'Mural dos Criadores',
}
/** Historical counts are about the selected person. A missing purchase is not missing history. */
export function subjectToolUsageCards(entitlements: Parameters<typeof ownedToolCards>[0]) {
  const snapshots = new Map(ownedToolCards(entitlements).map((card) => [card.kind, card.name]))
  return TOOL_CARD_ORDER.map((kind) => ({
    kind,
    name: snapshots.get(kind) ?? OFFICIAL_TOOL_NAMES[kind],
  }))
}

/**
 * Cartões a mostrar na ficha = as matrículas de ferramenta/comunidade da FAMÍLIA
 * (qualquer status — o histórico de uso interessa mesmo com a matrícula vencida),
 * dedupadas por cartão e na ordem do percurso. O nome vem do snapshot da matrícula.
 */
export function ownedToolCards(
  entitlements: {
    productKind: string
    sku?: string | null
    courseRef: string | null
    name: string
  }[],
): { kind: ToolCardKind; name: string }[] {
  const byKind = new Map<ToolCardKind, string>()
  for (const e of entitlements) {
    const kind = toolCardKindFor(e)
    if (kind && !byKind.has(kind)) byKind.set(kind, e.name)
  }
  return TOOL_CARD_ORDER.flatMap((kind) => {
    const name = byKind.get(kind)
    return name ? [{ kind, name }] : []
  })
}
