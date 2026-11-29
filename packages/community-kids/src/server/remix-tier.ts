import 'server-only'
import {
  isKidsStaffPreview,
  kidsJourneyAccess,
} from '@sistemazero/member-shell/lib/kids-journey-access'
import { pythonRemixCapabilities } from '@sistemazero/member-shell/lib/studio-python-remix'
import type { StudioTier } from '@sistemazero/member-shell/lib/studio-tier'
import { kidsStudioTier } from '@sistemazero/member-shell/server/studio-unlocks'
import type { RemixTier } from '@/components/kids/kids-space-view-client'
import {
  checkStudioAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
  studioFreeOptionsReadonly,
} from './members'

/**
 * A régua do "Fazer a minha versão" (remix) nos cartões de um mural: a posse do Estúdio Completo E
 * a jornada com o Estúdio livre e a paleta do currículo. É a MESMA do Mural dos Criadores e do
 * mural de cada instituição (lote 17, seção 8). Best-effort: um soluço em qualquer leitura só
 * esconde o botão (`null`), porque o produto é vendido à parte.
 */
export async function loadRemixTier(): Promise<RemixTier | null> {
  const [studioRes, gamRes, unlocksRes, python] = await Promise.all([
    checkStudioAccessReadonly().catch(() => null),
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    // Paleta do CURRÍCULO: com ela o remix pergunta "o que você conquistou cobre este
    // jogo?" em vez de "seu nível cobre?" — mais exato agora que a paleta não vem do nível.
    getStudioUnlocksReadonly().catch(() => null),
    studioFreeOptionsReadonly()
      .then((response) => (response.status === 200 ? pythonRemixCapabilities(response.body) : []))
      .catch(() => []),
  ])
  const ownsStudio =
    studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true
  // Remix gated pela JORNADA além da posse: Faísca ainda não tem o Estúdio livre, e quem
  // não conquistou bloco nenhum também não o abre (o botão importaria um projeto que ela
  // nem consegue abrir). Rank ou blocos indisponíveis → sem tier → botão some.
  // A prévia da equipe também exige a política publicada, sem simular posto.
  let tier: StudioTier | null = null
  if (ownsStudio) {
    const journey = kidsJourneyAccess(gamRes?.status === 200 ? gamRes.body : null)
    const unlockedBlocks = unlocksRes?.status === 200 ? (unlocksRes.body?.blocks ?? null) : null
    if (journey && (unlockedBlocks !== null || isKidsStaffPreview(journey)))
      tier = kidsStudioTier(journey, unlockedBlocks ?? [])
  }
  return tier?.freeStudio === true && tier.hasPalette
    ? {
        pro: tier.pro,
        javascript: tier.allowBlocks === undefined || tier.allowBlocks.length > 0,
        allowedExtensions: [...tier.allowedExtensions],
        python,
      }
    : null
}
