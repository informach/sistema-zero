import type { AdultPublicIdentityView } from '@sistemazero/core/family-membership'
import { FAMILY_WELCOME_AUDIENCE_LABELS } from '@sistemazero/core/family-membership/nickname'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { UserRound } from 'lucide-react'

/**
 * "Você no Sistema Zero" (proposta Família, 1.8): o apelido público e a resposta das boas-vindas,
 * com o caminho para mudar. A resposta só organiza o Início; mudar aqui não dá nem tira acesso.
 */
export function PublicIdentityCard({ identity }: { identity: AdultPublicIdentityView }) {
  return (
    <section
      aria-labelledby="public-identity-title"
      className="sz-card flex flex-col gap-3 p-5 sm:p-6"
    >
      <h2 id="public-identity-title" className="flex items-center gap-2 font-extrabold">
        <UserRound className="size-5 text-primary" aria-hidden="true" />
        Você no Sistema Zero
      </h2>
      <dl className="flex flex-col gap-2 text-sm">
        <div>
          <dt className="text-muted-foreground">Apelido público</dt>
          <dd className="font-bold">{identity.nickname ?? 'Ainda sem apelido'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Para quem é</dt>
          <dd className="font-bold">
            {identity.welcomeAudience
              ? FAMILY_WELCOME_AUDIENCE_LABELS[identity.welcomeAudience]
              : 'Sem resposta'}
          </dd>
        </div>
      </dl>
      <Link href="/boas-vindas" className="sz-link inline-flex min-h-11 items-center self-start">
        Mudar apelido ou resposta
      </Link>
    </section>
  )
}
