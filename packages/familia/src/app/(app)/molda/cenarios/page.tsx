import { CenariosClient } from '@sistemazero/member-shell/components/creator/cenarios-client'
import { cenariosBasicToolAccess } from '@sistemazero/member-shell/lib/cenarios-tool-access'
import { cenariosToolAccessFromTools } from '@sistemazero/member-shell/lib/learner-tools'
import { isPrivilegedRole } from '@sistemazero/member-shell/lib/studio-tier'
import { notFound } from 'next/navigation'
import { getCreativeToolsState } from '@/server/creative-tools'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/**
 * Molda Cenários: a oficina de cenários 3D (mundos, cenários e bibliotecas de modelos).
 *
 * Quem decide se a ferramenta está aberta para esta pessoa é o members (`CENARIOS_MODO`): hoje só
 * a equipe. Para quem ainda não tem, a página não existe (404).
 */
export default async function CenariosPage() {
  const [session, acesso, state] = await Promise.all([
    getSession(),
    shell.members.checkCenariosAccessReadonly().catch(() => null),
    getCreativeToolsState(),
  ])
  if (!session || acesso?.status !== 200 || acesso.body?.aberto !== true) notFound()
  // As faixas de ferramentas seguem as ferramentas da faixa Realizador, como no Molda; a equipe tem
  // todas (numa sessão de suporte o papel é o da pessoa, então valem as ferramentas dela).
  const ferramentas = isPrivilegedRole(session.role)
    ? undefined
    : state.kind === 'ready'
      ? cenariosToolAccessFromTools(state.tools)
      : cenariosBasicToolAccess()
  return (
    <CenariosClient
      key={session.id}
      viewerId={session.id}
      {...(ferramentas ? { ferramentas } : {})}
    />
  )
}
