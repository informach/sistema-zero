import { MoldaClient } from '@sistemazero/member-shell/components/creator/molda-client'
import { moldaToolAccessFromTools } from '@sistemazero/member-shell/lib/learner-tools'
import { ToolNotice } from '@/components/community/tool-notice'
import { CabecalhoDaFerramenta } from '@/components/familia/criar/cabecalho-da-ferramenta'
import { molduraDoEditor } from '@/lib/criar'
import { toolLock } from '@/lib/tool-lock'
import { getCreativeToolsState } from '@/server/creative-tools'
import { shell } from '@/server/shell-context'
export const dynamic = 'force-dynamic'
export default async function MoldaPage() {
  const [state, cenarios] = await Promise.all([
    getCreativeToolsState(),
    // O atalho da oficina de cenários: só para quem o members abre (hoje, a equipe).
    shell.members.checkCenariosAccessReadonly().catch(() => null),
  ])
  if (state.kind !== 'ready')
    return (
      <ToolNotice
        tool="molda"
        unavailable={state.kind === 'unavailable'}
        readOnly={state.kind === 'readonly'}
      />
    )
  if (state.access.molda !== true || !state.tools.capabilities.includes('molda'))
    return <ToolNotice tool="molda" lock={toolLock('molda', state)} />
  return (
    <CabecalhoDaFerramenta frame={molduraDoEditor('molda')}>
      <MoldaClient
        hostBack={false}
        band={state.tools.band}
        key={state.session.id}
        audience="adult"
        viewerId={state.session.id}
        studioAvailable={state.studioAvailable}
        cenariosAvailable={cenarios?.status === 200 && cenarios.body?.aberto === true}
        toolAccess={moldaToolAccessFromTools(state.tools)}
        creationSource={state.creationSource}
      />
    </CabecalhoDaFerramenta>
  )
}
