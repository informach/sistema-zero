import type { ScholarshipAwardAdminView } from '@sistemazero/core/scholarships'

/** A indicação é a fonte destes termos, mesmo se o programa tiver mudado depois. */
export function AwardTerms({ award }: { award: ScholarshipAwardAdminView }) {
  const { scope, renewal } = award
  const benefits = scope.benefits
  const included = [
    benefits.journey ? 'Todos os cursos da Jornada do Criador' : null,
    benefits.globalCommunity ? 'Clube e Mural, conforme os vínculos do perfil' : null,
    benefits.freeTools ? 'Ferramentas de criação livre' : null,
    benefits.game ? 'Arquipélago Vagalume' : null,
    benefits.library === 'school' ? 'Biblioteca escolar completa' : null,
    benefits.library === 'autonomy_coexistence'
      ? 'Biblioteca de autonomia e convivência completa'
      : null,
  ].filter((item) => item !== null)
  const capacity = Math.max(benefits.familyProfileCapacity, benefits.libraryProfileCapacity, 1)
  return (
    <section
      className="space-y-3 rounded-lg border border-border bg-muted/40 p-3"
      aria-label="Termos da indicação"
    >
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Termos desta bolsa</h3>
        <p className="text-xs text-muted-foreground">
          Registrados na indicação e mantidos se o programa mudar.
        </p>
      </div>
      <dl className="space-y-3 text-sm">
        <div className="space-y-1">
          <dt className="font-medium">Benefícios incluídos</dt>
          <dd>
            <ul className="list-disc space-y-1 pl-4">
              {included.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </dd>
        </div>
        {scope.libraryId ? (
          <div className="space-y-1">
            <dt className="font-medium">Biblioteca</dt>
            <dd className="space-y-1">
              <p className="break-all font-mono text-xs text-muted-foreground">{scope.libraryId}</p>
              <p>
                {benefits.includesNewLibraryPublications
                  ? 'Inclui as atividades publicadas durante a vigência.'
                  : 'Não inclui novas publicações durante a vigência.'}
              </p>
            </dd>
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="font-medium">Perfis contemplados</dt>
            <dd>
              {award.profileIds.length} {award.profileIds.length === 1 ? 'perfil' : 'perfis'} ·
              limite de {capacity}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="font-medium">Duração por período</dt>
            <dd>
              {scope.periodMonths} {scope.periodMonths === 1 ? 'mês' : 'meses'}
            </dd>
          </div>
        </div>
        <div className="space-y-1">
          <dt className="font-medium">Renovação</dt>
          <dd>
            {renewal.kind === 'none' ? (
              'Sem renovação.'
            ) : (
              <>
                Até {renewal.maxRenewals} {renewal.maxRenewals === 1 ? 'renovação' : 'renovações'},
                mediante nova análise e orçamento disponível. Não é automática.
                {award.renewalsUsed > 0 ? (
                  <span className="mt-1 block text-muted-foreground">
                    Já realizadas: {award.renewalsUsed}.
                  </span>
                ) : null}
              </>
            )}
          </dd>
        </div>
      </dl>
    </section>
  )
}
