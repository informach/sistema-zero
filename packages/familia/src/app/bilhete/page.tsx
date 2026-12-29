import { saoPauloDayKey } from '@sistemazero/core/time'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { Tag } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PublicTopBar } from '@/components/community/public-top-bar'
import { BilheteFlow } from '@/components/familia/school/bilhete-flow'
import { BilheteCodeKeeper } from '@/components/familia/school/bilhete-keeper'
import { BilheteTopo } from '@/components/familia/school/bilhete-top'
import { loginWithNext } from '@/lib/login-next'
import { profileAgeOn } from '@/lib/profile-age'
import type { TicketProfileOption } from '@/lib/school-ticket'
import { getUserDisplayName } from '@/lib/user-display'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { parentDirectoryGroups } from '../(app)/minha-familia/parent-directory-presentation'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Bilhete da escola', robots: { index: false } }

/**
 * O bilhete da escola (lote F, telas F1 a F3 do canvas). Fora do grupo `(app)` e fora dos prefixos
 * protegidos do proxy: o QR do papel abre `/bilhete#codigo=…` também sem sessão, e o código (depois
 * de `#`) nunca chega ao servidor. Sem sessão, a página pede para entrar (o login volta ao bilhete,
 * `/login?next=%2Fbilhete`) e guarda o código só nesta aba. Só a própria conta do responsável faz o
 * primeiro acesso (suporte, perfil e Kids não). Os filhos que não deu para ler chegam ao fluxo como
 * `null` (tentar de novo), nunca como uma lista vazia.
 */
export default async function BilhetePage() {
  const session = await getSession()
  const parent = session && isOwnAdultAccountSession(session) ? parentSessionOf(session) : null
  if (!session || !parent) {
    return (
      <div className="min-h-dvh bg-background">
        <PublicTopBar href="/" />
        <main className="sz-page flex flex-col gap-6 py-10">
          <div className="sz-card mx-auto flex w-full max-w-xl flex-col gap-5 p-6 md:p-8">
            <span
              aria-hidden="true"
              className="inline-flex size-12 items-center justify-center rounded-2xl bg-(--acao-tint) text-(--acao-texto)"
            >
              <Tag className="size-6" />
            </span>
            <h1 className="sz-h1">Bilhete da escola</h1>
            {session ? (
              <p className="sz-lead">
                O bilhete é usado na conta do responsável no Sistema Zero Família. Entre com a sua
                própria conta para fazer o primeiro acesso.
              </p>
            ) : (
              <>
                <p className="sz-lead">
                  Para usar o bilhete, entre na sua conta do Sistema Zero Família. Depois de entrar,
                  você volta para esta página.
                </p>
                <BilheteCodeKeeper />
              </>
            )}
            <Link
              href={session ? '/' : loginWithNext('/bilhete')}
              className="sz-btn min-h-12 self-start px-6"
            >
              {session ? 'Ir para o Início' : 'Entrar'}
            </Link>
          </div>
        </main>
      </div>
    )
  }
  // A leitura que falha não vira "sem filhos": o fluxo pede para tentar de novo e não oferece o
  // perfil da escola (que somaria um filho a mais).
  const directory = await readParentLearnerDirectory().catch(() => null)
  const today = saoPauloDayKey()
  let profiles: TicketProfileOption[] | null = null
  if (directory?.kind === 'ok') {
    const { legacy, guarded } = parentDirectoryGroups(directory.value)
    profiles = [
      ...legacy.map((profile) => ({
        id: profile.id,
        name: profile.name,
        nickname: profile.publicNickname ?? null,
        age: profileAgeOn(profile.birthDate, today),
        birthDate: profile.birthDate,
      })),
      // O perfil sob guarda entra só com a permissão de organizar as atividades: é a que o Auth
      // confere no resgate (`organize_activities`), e a mesma que a correção da matrícula pede.
      ...guarded
        .filter((profile) => profile.guardian.permissions.includes('organize_activities'))
        .map((profile) => ({
          id: profile.profileId,
          name: profile.label,
          nickname: null,
          age: null,
          birthDate: null,
        })),
    ]
  }
  const name = getUserDisplayName(session.firstName, session.lastName, session.email)
  // Mesa da família, lote 7 (prancha `Bilhete`): a barra marinho (`BilheteTopo`).
  return (
    <div className="min-h-dvh bg-background">
      <meta name="sz-session" content={parent.sessionId} />
      <BilheteTopo name={name} />
      <main className="mx-auto w-full max-w-[70rem] px-4 pt-8 pb-16 sm:px-6 md:pt-11">
        <BilheteFlow parentName={name} profiles={profiles} />
      </main>
    </div>
  )
}
