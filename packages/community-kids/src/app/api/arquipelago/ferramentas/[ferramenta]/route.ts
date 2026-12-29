import type { ArquipelagoStudioConfig } from '@sistemazero/member-shell/lib/arquipelago-studio'
import {
  moldaToolAccessFromTools,
  pintaAllowToolsFromTools,
} from '@sistemazero/member-shell/lib/learner-tools'
import { isPrivilegedRole } from '@sistemazero/member-shell/lib/studio-tier'
import { canShowPythonCreationForTools } from '@sistemazero/member-shell/server/studio-unlocks'
import { NextResponse } from 'next/server'
import { getCreativeTools } from '@/server/creative-tools'
import { getStudioUnlocksReadonly } from '@/server/members'
import { getSession } from '@/server/session'
import { studioGate } from '@/server/studio-gate'
import { studioToolsForSession } from '@/server/studio-preview'
import { prepareStudioServices } from '@/server/studio-services'

export async function GET(_request: Request, context: { params: Promise<{ ferramenta: string }> }) {
  const { ferramenta } = await context.params
  const id = ferramenta === 'estudio' ? 'estudio-completo' : ferramenta
  if (!['pinta', 'molda', 'estudio-completo', 'avatar'].includes(id))
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 })
  const session = await getSession()
  if (!session?.activeProfile) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  if (session.act)
    return NextResponse.json(
      { situacao: 'bloqueada' },
      { headers: { 'cache-control': 'no-store' } },
    )
  if (id === 'avatar')
    return NextResponse.json(
      { situacao: 'disponivel', viewerId: session.id },
      { headers: { 'cache-control': 'private, no-store' } },
    )
  const { tools, learner, gamification } = await getCreativeTools()
  const tool = tools.find((item) => item.id === id)
  if (
    !tool ||
    tool.state === 'unavailable' ||
    (id === 'estudio-completo' && tool.studioCurriculum === 'unavailable')
  )
    return NextResponse.json({ situacao: 'indisponivel' }, { status: 503 })
  const disponivel =
    tool.state === 'available' && (id !== 'estudio-completo' || tool.studioCurriculum === 'ready')
  if ((id === 'molda' || id === 'pinta') && disponivel && !learner)
    return NextResponse.json({ situacao: 'indisponivel' }, { status: 503 })
  let studioConfig: ArquipelagoStudioConfig | null = null
  if (id === 'estudio-completo' && disponivel) {
    if (!learner) return NextResponse.json({ situacao: 'indisponivel' }, { status: 503 })
    // A mesma porta do `/estudio`: a prévia da equipe (só staging) muda apenas o Estúdio; os
    // serviços (Zappy, voz) seguem as ferramentas do perfil.
    const studioTools = await studioToolsForSession(learner, session)
    const unlocks = await getStudioUnlocksReadonly().catch(() => null)
    const gate = studioGate(studioTools, unlocks)
    if (gate.kind !== 'open')
      return NextResponse.json({ situacao: 'indisponivel' }, { status: 503 })
    // A chave dos pais e a regra da escola (E6) também valem para o Zappy do Estúdio do jogo.
    const services = await prepareStudioServices()(session, learner, gamification)
    studioConfig = {
      viewerId: session.id,
      tier: gate.tier,
      showExamples: studioTools.catalog === 'all' && isPrivilegedRole(session.role),
      showPythonCreation: canShowPythonCreationForTools(
        studioTools,
        unlocks?.status === 200 && unlocks.body ? unlocks.body.blocks : [],
      ),
      pintaOwned: tools.find((item) => item.id === 'pinta')?.owned === true,
      moldaOwned: tools.find((item) => item.id === 'molda')?.owned === true,
      ...services,
    }
  }
  return NextResponse.json(
    {
      situacao: disponivel ? 'disponivel' : 'bloqueada',
      creatorBand: learner?.band ?? null,
      ...(disponivel ? { viewerId: session.id } : {}),
      ...(disponivel && id !== 'estudio-completo'
        ? {
            studioAvailable: tools.some(
              (item) =>
                item.id === 'estudio-completo' &&
                item.state === 'available' &&
                item.studioCurriculum === 'ready',
            ),
          }
        : {}),
      ...(id === 'molda' && disponivel && learner
        ? { toolAccess: moldaToolAccessFromTools(learner) ?? null }
        : {}),
      // O Pinta essencial da faixa também no Pinta do jogo (a mesma régua da página /pinta).
      ...(id === 'pinta' && disponivel && learner
        ? { pintaAllowTools: pintaAllowToolsFromTools(learner) ?? null }
        : {}),
      ...(studioConfig ? { studioConfig } : {}),
    },
    { headers: { 'cache-control': 'no-store' } },
  )
}
