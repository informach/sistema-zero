import { ClubeDesligado, ClubeFechado } from '@/components/kids/convivio/fechado'
import { abrirDoEndereco } from '@/components/kids/convivio/tipos'
import { KidsSpaceViewClient } from '@/components/kids/kids-space-view-client'
import { podeVerFotosDoArquipelago } from '@/components/kids/space-channel'
import { vozDaCrianca } from '@/server/convivio'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** Quem escreve nos canais só da equipe, como no `PRIVILEGED_ROLES` do hub. */
const EQUIPE = new Set(['superadmin', 'admin', 'staff'])
const CLUBE = 'clube-dos-criadores'

/** A família desligou o Clube para esta criança. Sem resposta, segue o Clube: o hub fecha por dentro. */
async function desligadoPelaFamilia(): Promise<boolean> {
  try {
    const { status, body } = await shell.hub.getSpaceReadonly(CLUBE)
    return status === 200 && body?.locked === true && body.lockReason === 'parent'
  } catch {
    return false
  }
}

/**
 * O Clube dos Criadores (servidor `clube-dos-criadores` do hub, no modo conversa). Quem entra é
 * decidido pelo "Quem vê" do servidor no admin: sem acesso, aparece `ClubeFechado`. Com a chave da
 * família desligada, `ClubeDesligado`, sem falar de compra.
 */
export default async function ClubePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [session, { presentationBand }, endereco] = await Promise.all([
    getSession(),
    getKidsPlatformContext(),
    searchParams,
  ])
  if (session?.activeProfile && (await desligadoPelaFamilia())) return <ClubeDesligado />
  return (
    <KidsSpaceViewClient
      slug={CLUBE}
      viewerId={session?.id ?? ''}
      mode="forum"
      podeVerFotos={podeVerFotosDoArquipelago(session)}
      isStaff={Boolean(session && !session.kids && EQUIPE.has(session.role ?? ''))}
      lockedView={<ClubeFechado />}
      parentOffView={<ClubeDesligado />}
      convivio={{
        // Falar em vez de escrever: no Explorador, quando a família deixa.
        voz: presentationBand === 'explorador' && (await vozDaCrianca(session)),
        abrir: abrirDoEndereco(endereco),
      }}
    />
  )
}
