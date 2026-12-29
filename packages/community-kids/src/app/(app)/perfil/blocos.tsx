import type { AgeBand } from '@sistemazero/core/age-bands'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { MeusBlocos } from '@/components/kids/espaco/ferramentas'
import { NaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import type { GamificationMeView } from '@/lib/types'
import { checkCreativeToolsAccessReadonly, getStudioUnlocksReadonly } from '@/server/members'
import { blocosDoPerfil } from '@/server/meus-blocos'

/** Começa junto das outras leituras da página. Só o cartão espera pelo Estúdio. */
export function lerBlocosDoPerfil() {
  return Promise.all([
    checkCreativeToolsAccessReadonly().catch(() => null),
    getStudioUnlocksReadonly().catch(() => null),
  ])
}

export async function BlocosDoPerfil({
  faixa,
  gamification,
  leitura,
}: {
  faixa: AgeBand
  gamification: GamificationMeView | null
  leitura: ReturnType<typeof lerBlocosDoPerfil>
}) {
  const [estudio, blocos] = await leitura
  // A indisponibilidade temporária não significa que a criança perdeu os blocos.
  const falha = (
    <NaoAbriu titulo="Os blocos não abriram agora" frase="Seus blocos continuam guardados." />
  )
  if (!estudio || estudio.status >= 500) return falha
  if (estudio.status !== 200 || estudio.body?.access?.['estudio-completo'] !== true) return null
  if (!blocos || blocos.status >= 500) return falha
  if (blocos.status !== 200 || !blocos.body?.blocks?.length) return null
  return (
    <MeusBlocos
      faixa={faixa}
      grupos={blocosDoPerfil(blocos.body.blocks)}
      abreOEstudio={canOpenFreeStudio(true, learnerTools(gamification), blocos)}
    />
  )
}
