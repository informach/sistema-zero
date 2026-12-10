import { redirect } from 'next/navigation'
import { AuthSplitShell } from '@/components/kids/auth-split-shell'
import { KidsScreen } from '@/components/kids/kids-screen'
import { ProfilesUnavailable } from '@/components/kids/profiles-unavailable'
import { StudentEntry } from '@/components/kids/student-entry'
import { SupportProfileSelector } from '@/components/kids/support-profile-selector'
import { actorLabel } from '@/lib/act'
import { familiaHref } from '@/server/familia-url'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'
export default async function ProfilesPage({
  searchParams,
}: {
  searchParams: Promise<{ manage?: string }>
}) {
  // Gerenciar os perfis (inclusive um link de e-mail para `/perfis`) vai para Minha família, no
  // Sistema Zero Família. A grade é só das crianças.
  const family = familiaHref('/minha-familia') ?? '/pais'
  if ((await searchParams).manage === '1') redirect(family)
  const session = await shell.session.getSession()
  if (session?.act) {
    const [profiles, converted] = await Promise.all([
      shell.profiles.listReadonly(),
      // Suporte na área da criança: as crianças da conta no modelo novo, com a autorização da
      // família ligada ou não (o Auth decide; sem a rota, a lista fica vazia).
      shell.gateway.gatewayFetchReadonly<{
        children?: { id: string; name: string; supportAllowed: boolean }[]
      }>('/auth/support/children'),
    ])
    if (profiles.status !== 200) return <ProfilesUnavailable />
    return (
      <KidsScreen innerClassName="max-w-xl">
        <SupportProfileSelector
          profiles={(profiles.body?.profiles ?? []).map(({ id, name }) => ({ id, name }))}
          familyChildren={converted.status === 200 ? (converted.body?.children ?? []) : []}
          actorName={actorLabel(session.act)}
          familyName={session.firstName}
          mode={session.act.mode}
        />
      </KidsScreen>
    )
  }
  const device = await shell.study.recognize()
  // A mesma moldura da entrada pelo login (logo + painel da marca): a grade é o mesmo momento
  // da criança, e aqui ela boiava sem logo, num chão vazio.
  return (
    <AuthSplitShell>
      <StudentEntry profiles={device.body.profiles} unavailable={device.status !== 200} />
    </AuthSplitShell>
  )
}
