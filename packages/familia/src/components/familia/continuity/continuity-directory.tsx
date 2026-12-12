'use client'

import type { FamilyContinuityDirectoryPage } from '@sistemazero/core/family-continuity'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { SECONDARY_ACTION } from '@/app/(app)/minha-familia/_components/parent-actions'
import { AuthAlert } from '@/components/community/auth/auth-fields'
import { ContinuityInvitation } from './continuity-invitation'
import { useContinuityDirectory } from './use-continuity-directory'

/** A continuidade nominal usa uma lista própria, sem reabrir a gestão infantil. */
export function ContinuityDirectory({
  initial,
}: {
  initial: FamilyContinuityDirectoryPage | null
}) {
  const { items, loaded, busy, error, cursor, load, changed } = useContinuityDirectory(initial)
  return (
    <section className="space-y-6" aria-labelledby="continuity-heading" aria-busy={busy}>
      <div className="space-y-3">
        <h2 id="continuity-heading" className="font-bold text-2xl">
          Perfis para confirmar a continuidade
        </h2>
        <p>
          A partir dos 18 anos, o titular confirma seu próprio contato e assume o acesso ao mesmo
          perfil. Histórico, projetos e autoria ficam preservados.
        </p>
        <p>
          Você confirma o vínculo familiar. Depois, o titular escolhe se deseja acompanhamento e
          quais permissões quer conceder. Ele pode retirá-las a qualquer momento.
        </p>
        <p className="text-muted-foreground text-sm">
          O benefício familiar pode continuar até os 24 anos completos. Aos 25, o histórico segue na
          área Família, sem criar outra conta ou contratar um plano automaticamente.
        </p>
      </div>
      <button
        type="button"
        className={SECONDARY_ACTION}
        disabled={busy}
        onClick={() => void load()}
      >
        {busy ? 'Atualizando…' : 'Atualizar perfis'}
      </button>
      {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
      {loaded && items.length === 0 ? (
        <p>Não há perfis aguardando confirmação do vínculo nesta conta.</p>
      ) : null}
      {items.map((item) => (
        <ContinuityInvitation key={item.profileId} item={item} onChanged={changed} />
      ))}
      {cursor ? (
        <button
          type="button"
          className={SECONDARY_ACTION}
          disabled={busy}
          onClick={() => void load(true)}
        >
          Ver mais perfis
        </button>
      ) : null}
      <p className="text-muted-foreground text-sm">
        O vínculo está diferente ou o titular precisa recuperar o acesso?{' '}
        <Link className="underline underline-offset-4" href="/ajuda">
          Peça ajuda para conferir o caso.
        </Link>
      </p>
    </section>
  )
}
