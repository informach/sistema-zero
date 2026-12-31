import 'server-only'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { pythonRemixCapabilities } from '@sistemazero/member-shell/lib/studio-python-remix'
import type { StudioTier } from '@sistemazero/member-shell/lib/studio-tier'
import { studioTierFromTools } from '@sistemazero/member-shell/server/studio-unlocks'
import { bandName } from '@/lib/band-tracks'
import type { RemixTier } from '@/lib/remix-lock'
import {
  ageBandsReadonly,
  checkStudioAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
  studioFreeOptionsReadonly,
} from './members'

/**
 * A régua do "Fazer a minha versão" (remix) nos cartões do Mural dos Criadores: a posse do Estúdio
 * Completo E as ferramentas da faixa com o Estúdio livre e a paleta do currículo. Best-effort: um soluço em
 * qualquer leitura só esconde o botão (`null`), porque o produto é vendido à parte.
 */
export async function loadRemixTier(): Promise<RemixTier | null> {
  const [studioRes, gamRes, unlocksRes, python, catalog] = await Promise.all([
    checkStudioAccessReadonly().catch(() => null),
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    // Paleta do CURRÍCULO: com ela o remix pergunta "o que você conquistou cobre este
    // jogo?" em vez de "seu nível cobre?" — mais exato agora que a paleta não vem do nível.
    getStudioUnlocksReadonly().catch(() => null),
    studioFreeOptionsReadonly()
      .then((response) => (response.status === 200 ? pythonRemixCapabilities(response.body) : []))
      .catch(() => []),
    // Os nomes das faixas (o "na faixa Arquiteto" do cadeado).
    ageBandsReadonly().catch(() => null),
  ])
  const ownsStudio =
    studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true
  // Remix pelas FERRAMENTAS DA FAIXA além da posse: sem o Estúdio livre na faixa, ou sem bloco
  // conquistado, o botão importaria um projeto que ela nem consegue abrir. Ferramentas ou blocos
  // indisponíveis → sem tier → botão some. A equipe (`catalog: 'all'`) não precisa dos blocos.
  let tier: StudioTier | null = null
  const tools = learnerTools(gamRes?.status === 200 ? gamRes.body : null)
  // A faixa em que o código (o Estúdio Pro) chega, para o cadeado do jogo feito com código.
  const codeBand = tools?.upcoming.find((step) => step.adds.includes('pro'))?.band ?? null
  if (ownsStudio) {
    const unlockedBlocks = unlocksRes?.status === 200 ? (unlocksRes.body?.blocks ?? null) : null
    if (tools && (unlockedBlocks !== null || tools.catalog === 'all'))
      tier = studioTierFromTools(tools, unlockedBlocks ?? [])
  }
  return tier?.freeStudio === true && tier.hasPalette
    ? {
        pro: tier.pro,
        javascript: tier.allowBlocks === undefined || tier.allowBlocks.length > 0,
        allowedExtensions: [...tier.allowedExtensions],
        python,
        codeBandName: codeBand ? bandName(codeBand, catalog) : null,
      }
    : null
}
