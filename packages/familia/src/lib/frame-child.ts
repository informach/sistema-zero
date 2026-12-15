import type { AgeBand } from '@sistemazero/core/age-bands'

/** Uma criança na moldura do Família: o nome e a faixa, que dá a cor da bolinha. */
export type FrameChild = { id: string; name: string; band: AgeBand | null }
