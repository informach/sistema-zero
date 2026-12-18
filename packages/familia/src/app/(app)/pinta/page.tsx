import { PintaClient } from '@sistemazero/member-shell/components/creator/pinta-client'
import { pintaAllowToolsFromTools } from '@sistemazero/member-shell/lib/learner-tools'
import { ToolNotice } from '@/components/community/tool-notice'
import { CabecalhoDaFerramenta } from '@/components/familia/criar/cabecalho-da-ferramenta'
import { molduraDoEditor } from '@/lib/criar'
import { toolLock } from '@/lib/tool-lock'
import { getCreativeToolsState } from '@/server/creative-tools'
export const dynamic = 'force-dynamic'
export default async function PintaPage() {
  const state = await getCreativeToolsState()
  if (state.kind !== 'ready')
    return (
      <ToolNotice
        tool="pinta"
        unavailable={state.kind === 'unavailable'}
        readOnly={state.kind === 'readonly'}
      />
    )
  if (state.access.pinta !== true || !state.tools.capabilities.includes('pinta'))
    return <ToolNotice tool="pinta" lock={toolLock('pinta', state)} />
  return (
    <CabecalhoDaFerramenta frame={molduraDoEditor('pinta')}>
      <PintaClient
        hostBack={false}
        band={state.tools.band}
        key={state.session.id}
        audience="adult"
        viewerId={state.session.id}
        studioAvailable={state.studioAvailable}
        // O Realizador tem o Pinta completo; só uma política editada sem ele daria o essencial.
        allowTools={pintaAllowToolsFromTools(state.tools)}
        creationSource={state.creationSource}
      />
    </CabecalhoDaFerramenta>
  )
}
