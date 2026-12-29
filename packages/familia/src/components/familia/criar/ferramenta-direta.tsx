import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerIdentity } from '@sistemazero/member-shell/lib/learner-identity'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { ToolNotice } from '@/components/community/tool-notice'
import { molduraDoEditor } from '@/lib/criar'
import { getSession } from '@/server/session'
import { CabecalhoDaFerramenta } from './cabecalho-da-ferramenta'

/**
 * O Sonora e o Meu Computador: abrem para qualquer conta adulta, sem o cadeado das ferramentas da
 * assinatura. O cabeçalho e o seletor são os das outras quatro.
 */
export async function FerramentaDireta({
  tool,
  render,
}: {
  tool: 'sonora' | 'meu-computador'
  render: (perfil: string, viewerId: string) => ReactNode
}) {
  const session = await getSession()
  if (!session || !learnerIdentity(session, 'adult')) redirect('/login')
  if (isReadonlyImpersonation(session)) return <ToolNotice tool={tool} readOnly />
  return (
    <CabecalhoDaFerramenta frame={molduraDoEditor(tool)}>
      <div data-band="realizador" className="h-full min-h-0 overflow-auto">
        {render(`adult:${session.id}`, session.id)}
      </div>
    </CabecalhoDaFerramenta>
  )
}
