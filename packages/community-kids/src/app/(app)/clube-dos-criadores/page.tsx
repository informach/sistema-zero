import { ClubeDesligado, ClubeFechado } from '@/components/kids/explorador/convivio-fechado'
import { abrirDoEndereco } from '@/components/kids/explorador/convivio-tipos'
import { KidsClubeOffByParent } from '@/components/kids/kids-clube-off'
import { KidsLockedClube } from '@/components/kids/kids-locked-clube'
import { KidsSpaceViewClient } from '@/components/kids/kids-space-view-client'
import { bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { vozDaCrianca } from '@/server/convivio'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/**
 * Clube dos Criadores — fórum kids (servidor `clube-dos-criadores`). O ACESSO é decidido
 * por UM portão só: o **"Quem vê"** do servidor no hub (admin). Se a criança não tem
 * acesso, o hub devolve o servidor BLOQUEADO (teaser) e mostramos `KidsLockedClube`
 * ("ainda não liberado"); com acesso, entra no fórum. Para vender como produto, o admin
 * põe "Quem vê = Por comunidade" com a chave do produto Clube (ver hub/CLAUDE.md).
 *
 * Lote 17 (regra adotada 71): com a chave "Deixar <nome> participar do Clube dos Criadores"
 * desligada pelos pais, o hub devolve o servidor fechado com `lockReason: 'parent'` e a página
 * mostra a tela neutra (`KidsClubeOffByParent`), sem compra. A leitura é do servidor, de melhor
 * esforço: falhou, segue o fórum de sempre (o hub continua fechando o Clube por dentro).
 */
// Papel da EQUIPE (espelha o `PRIVILEGED_ROLES` do hub) — só quem está aqui pode
// escrever nos canais `staff_only` (ex.: "Recados da equipe"); o resto só lê e reage.
const STAFF_ROLES = new Set(['superadmin', 'admin', 'staff'])

const CLUBE_SLUG = 'clube-dos-criadores'

/** Os pais desligaram o Clube para esta criança (só a sessão de perfil Kids recebe o motivo). */
async function clubeOffByParent(): Promise<boolean> {
  try {
    const res = await shell.hub.getSpaceReadonly(CLUBE_SLUG)
    return res.status === 200 && res.body?.locked === true && res.body.lockReason === 'parent'
  } catch {
    return false
  }
}

export default async function ClubePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  const faixa = bandVisual(platform.presentationBand)
  const explorador = faixa === 'explorador'
  const desligado = explorador ? <ClubeDesligado /> : <KidsClubeOffByParent />
  if (session?.activeProfile && (await clubeOffByParent())) return desligado
  // O Clube próprio do Explorador (24/12/2026): a fala segue a escolha da família.
  const convivio = explorador
    ? { voz: await vozDaCrianca(session), abrir: abrirDoEndereco(await searchParams) }
    : null
  return (
    <KidsSpaceViewClient
      slug={CLUBE_SLUG}
      viewerId={session?.id ?? ''}
      mode="forum"
      isStaff={Boolean(session && !session.kids && STAFF_ROLES.has(session.role ?? ''))}
      lockedView={explorador ? <ClubeFechado /> : <KidsLockedClube />}
      parentOffView={desligado}
      unavailableTitle="Clube dos Criadores"
      construtor={jeitoDeProjeto(faixa)}
      faixa={faixa}
      convivio={convivio}
    />
  )
}
