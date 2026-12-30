import type { Metadata } from 'next'
import { Voce } from '@/components/community/voce'
import { getAvatarReadonly, getTeacherThreadsUnreadReadonly } from '@/server/members'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'

export const metadata: Metadata = { title: 'Você' }
export const dynamic = 'force-dynamic'

export default async function MaisPage() {
  const session = await getSession()
  const ownAccount = session ? isOwnAdultAccountSession(session) : false
  const [avatar, unread, identity] = await Promise.all([
    getAvatarReadonly().catch(() => null),
    getTeacherThreadsUnreadReadonly().catch(() => null),
    ownAccount ? readPublicIdentityReadonly() : null,
  ])
  const avatarUrl = avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null
  const novos = unread?.status === 200 ? (unread.body?.count ?? 0) : 0

  return session ? (
    <Voce
      user={{ ...session, avatarUrl }}
      novos={novos}
      apelido={identity?.nickname}
      propria={ownAccount}
    />
  ) : null
}
