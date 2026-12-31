import { StudioFullClient } from '@sistemazero/member-shell/components/creator/studio-full-client'
import { studioExampleFilesBase } from '@sistemazero/member-shell/server/studio-example-files'
import { ToolNotice } from '@/components/community/tool-notice'
import { CabecalhoDaFerramenta } from '@/components/familia/criar/cabecalho-da-ferramenta'
import { molduraDoEditor } from '@/lib/criar'
import { toolLock } from '@/lib/tool-lock'
import { getCreativeToolsState } from '@/server/creative-tools'
import { getAdultCreatorServices } from '@/server/creator-services'
import { shell } from '@/server/shell-context'
export const dynamic = 'force-dynamic'

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ projeto?: string; missao?: string }>
}) {
  const [state, query, challenge, access] = await Promise.all([
    getCreativeToolsState(),
    searchParams,
    shell.members.getChallengeReadonly().catch(() => null),
    shell.members.checkChallengeAccessReadonly().catch(() => null),
  ])
  if (state.kind !== 'ready')
    return (
      <ToolNotice
        tool="estudio"
        unavailable={state.kind === 'unavailable'}
        readOnly={state.kind === 'readonly'}
      />
    )
  if (!state.studioAvailable) return <ToolNotice tool="estudio" lock={toolLock('estudio', state)} />
  const services = await getAdultCreatorServices()
  return (
    <CabecalhoDaFerramenta frame={molduraDoEditor('estudio')}>
      <StudioFullClient
        hostBack={false}
        key={state.session.id}
        audience="adult"
        creationSource={state.creationSource}
        {...services}
        viewerId={state.session.id}
        tier={state.tier}
        challenge={
          challenge?.status === 200 &&
          challenge.body?.audience === 'adult' &&
          access?.status === 200 &&
          access.body?.access?.['adult-clube-dos-criadores'] === true
            ? { key: challenge.body.challenge.key, title: challenge.body.challenge.title }
            : null
        }
        initialProjectId={query.projeto ?? null}
        taskId={query.missao && /^[0-9a-f-]{36}$/i.test(query.missao) ? query.missao : null}
        pintaOwned={state.access.pinta === true && state.tools.capabilities.includes('pinta')}
        moldaOwned={state.access.molda === true && state.tools.capabilities.includes('molda')}
        showExamples={state.studioAdmin || state.tools.catalog === 'all'}
        multiplayerLab={false}
        exampleFilesBaseUrl={studioExampleFilesBase()}
        showPythonCreation={state.showPythonCreation}
      />
    </CabecalhoDaFerramenta>
  )
}
