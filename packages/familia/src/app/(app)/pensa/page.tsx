import { PensaClient } from '@sistemazero/member-shell/components/creator/pensa-client'
import { ToolNotice } from '@/components/community/tool-notice'
import { molduraDoEditor } from '@/lib/criar'
import { toolLock } from '@/lib/tool-lock'
import { getCreativeToolsState } from '@/server/creative-tools'
import { getAdultCreatorServices } from '@/server/creator-services'
export const dynamic = 'force-dynamic'
export default async function AdultPensaPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; ajuda?: string; quadro?: string; modo?: string }>
}) {
  const [state, query] = await Promise.all([getCreativeToolsState(), searchParams])
  if (state.kind !== 'ready')
    return (
      <ToolNotice
        tool="pensa"
        unavailable={state.kind === 'unavailable'}
        readOnly={state.kind === 'readonly'}
      />
    )
  if (!state.access.pensa) return <ToolNotice tool="pensa" lock={toolLock('pensa', state)} />
  const services = await getAdultCreatorServices()
  return (
    <PensaClient
      frame={molduraDoEditor('pensa')}
      key={state.session.id}
      audience="adult"
      band={state.tools.band}
      aiAllowed={
        state.tools.capabilities.includes('pensa') && state.tools.capabilities.includes('ai')
      }
      initialBoardId={query.quadro ?? null}
      initialPlanner={query.modo === 'planos'}
      voiceEnabled={services.voiceInputEnabled}
      narrationEnabled={services.narrationEnabled}
      viewerId={state.session.id}
      initialProjectId={query.plano ?? null}
      initialHelpMissionId={query.ajuda ?? null}
    />
  )
}
