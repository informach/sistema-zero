import {
  AREA_PREVIEW_ROWS,
  AREA_TEXTS,
  areaGreeting,
  areaKindNoun,
  areaSinceText,
  attentionText,
  COURTESY_PAYERS_PER_SLOT,
  childRowLabel,
  childSituationText,
  type InstitutionOverviewView,
  type InstitutionProfessionalRowView,
  type InstitutionSpaceSummaryView,
  institutionReceivesPeople,
} from '@sistemazero/core/institutions'
import Link from 'next/link'
import { formatCents } from '@/lib/format'
import { areaHref, viewerFirstName } from '@/lib/institution-area'
import { dayText, professionalCellText } from './area-format'
import { AreaBody, AreaHead, AreaSection, AreaTable, StatTile } from './area-ui'
import { CopyFamilyLink } from './copy-family-link'

/** A linha do profissional na tabela do Início: o convite mostra o e-mail e a situação dele. */
function professionalRow(row: InstitutionProfessionalRowView, now: Date) {
  if (row.status === 'active')
    return {
      name: row.name ?? '',
      detail: null,
      plans: row.plansActive > 0 ? `${row.plansActive} em andamento` : AREA_TEXTS.noPlansActive,
    }
  const expired =
    row.status === 'expired' ||
    (Number.isFinite(Date.parse(row.expiresAt)) && now.getTime() >= Date.parse(row.expiresAt))
  const invited = dayText(row.invitedAt)
  return {
    name: row.email ?? '',
    detail: expired
      ? AREA_TEXTS.inviteExpired
      : invited
        ? `Convite enviado em ${invited}`
        : 'Convite enviado',
    plans: AREA_TEXTS.noPlansActive,
  }
}

/**
 * O Início da coordenação (E2; lote 19, seção 3.4.1): a saudação, os números, os profissionais e
 * as crianças mais recentes, o que precisa de atenção, o código das famílias e o bloco "Vagas". A
 * formação, a página da clínica e o programa próprio são de outros lotes e não aparecem. Na visita
 * da equipe, nenhum botão que escreve.
 */
export function CoordinationHome({
  space,
  overview,
  monthlyPriceCents,
  familyUrl,
  now,
}: {
  space: InstitutionSpaceSummaryView
  overview: InstitutionOverviewView
  /** A oferta mensal do plano pelo código; sem ela, a frase sai sem o preço. */
  monthlyPriceCents: number | null
  /** `FUNNEL_URL/codigo/<CÓDIGO>`; sem a variável ou sem código, só o código. */
  familyUrl: string | null
  now: Date
}) {
  const { institution, counts } = overview
  const id = institution.id
  const visit = space.role === null
  const kind = institution.kind
  const canInvite = !visit && institutionReceivesPeople(institution.status)
  const childrenLabel = `${counts.children === 1 ? 'criança acompanhada' : 'crianças acompanhadas'} ${areaKindNoun(kind, 'pela')}`
  const professionals = overview.professionals.slice(0, AREA_PREVIEW_ROWS)
  const children = overview.children.slice(0, AREA_PREVIEW_ROWS)
  const paying = overview.payingFamilies

  return (
    <>
      <AreaHead
        title={areaGreeting(viewerFirstName(space.viewerName), now)}
        lead={`${institution.name} · ${areaSinceText(institution.since)}`}
        actions={
          <>
            {canInvite ? (
              <Link
                href={`${areaHref(id, '/profissionais')}#convidar`}
                prefetch={false}
                className="sz-btn"
              >
                {AREA_TEXTS.invite}
              </Link>
            ) : null}
            {familyUrl ? <CopyFamilyLink url={familyUrl} /> : null}
          </>
        }
      />
      <AreaBody>
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 lg:grid-cols-4">
          <li>
            <StatTile value={counts.children} label={childrenLabel} />
          </li>
          <li>
            <StatTile value={counts.plansActive} label={AREA_TEXTS.countPlansActive} />
          </li>
          <li>
            <StatTile value={counts.waitingPlan} label={AREA_TEXTS.countWaitingPlan} />
          </li>
          <li>
            <StatTile
              value={counts.professionals}
              label={
                counts.professionals === 1 ? 'profissional na equipe' : 'profissionais na equipe'
              }
            />
          </li>
        </ul>

        {overview.attention.length > 0 ? (
          <AreaSection title={AREA_TEXTS.attentionTitle} id="precisa">
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {overview.attention.map((item) => {
                const text = attentionText(item, { institutionName: institution.name, kind })
                return (
                  <li
                    key={item.kind}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[0.8rem] bg-(--aviso-tint) px-4 py-3"
                  >
                    <span>{text.text}</span>
                    <Link
                      href={`${areaHref(id)}${text.path}`}
                      prefetch={false}
                      className="sz-btn-outline sz-btn-sm"
                    >
                      {text.action}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </AreaSection>
        ) : null}

        <div className="grid gap-8 lg:grid-cols-2">
          <AreaSection
            title={AREA_TEXTS.professionalsTitle}
            id="profissionais"
            action={
              <Link href={areaHref(id, '/profissionais')} prefetch={false} className="sz-link">
                {AREA_TEXTS.seeAll}
              </Link>
            }
          >
            {professionals.length === 0 ? (
              <p className="m-0 text-muted-foreground">{AREA_TEXTS.professionalsEmpty}</p>
            ) : (
              <AreaTable
                head={[
                  AREA_TEXTS.columnProfessional,
                  AREA_TEXTS.columnChildren,
                  AREA_TEXTS.columnPlans,
                ]}
              >
                {professionals.map((row) => {
                  const shown = professionalRow(row, now)
                  return (
                    <tr key={row.invitationId} className="border-(--border) border-b last:border-0">
                      <td className="px-2 py-3">
                        <span className="block break-all font-bold">{shown.name}</span>
                        {shown.detail ? (
                          <span className="block text-muted-foreground text-[0.9rem]">
                            {shown.detail}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-2 py-3">{row.status === 'active' ? row.children : '·'}</td>
                      <td className="px-2 py-3">{shown.plans}</td>
                    </tr>
                  )
                })}
              </AreaTable>
            )}
          </AreaSection>

          <AreaSection
            title={AREA_TEXTS.childrenTitle}
            id="criancas"
            action={
              counts.children > 0 ? (
                <Link href={areaHref(id, '/criancas')} prefetch={false} className="sz-link">
                  {`Ver as ${counts.children}`}
                </Link>
              ) : undefined
            }
          >
            {children.length === 0 ? (
              <p className="m-0 text-muted-foreground">{AREA_TEXTS.childrenEmpty}</p>
            ) : (
              <AreaTable
                head={[
                  AREA_TEXTS.columnChild,
                  AREA_TEXTS.columnProfessional,
                  AREA_TEXTS.columnSituation,
                ]}
              >
                {children.map((row) => (
                  <tr key={row.enrollmentId} className="border-(--border) border-b last:border-0">
                    <td className="px-2 py-3 font-bold">{childRowLabel(row)}</td>
                    <td className="px-2 py-3">{professionalCellText(row.professional)}</td>
                    <td className="px-2 py-3">{childSituationText(row.confirmedAt, now)}</td>
                  </tr>
                ))}
              </AreaTable>
            )}
          </AreaSection>
        </div>
        <p className="m-0 text-muted-foreground">{AREA_TEXTS.overviewFootnote}</p>

        <div className="grid gap-8 lg:grid-cols-2">
          <AreaSection title={AREA_TEXTS.codeTitle} id="codigo">
            {overview.code ? (
              <>
                <p className="m-0 font-extrabold text-[1.4rem] tracking-wide [font-family:var(--font-pixel)]">
                  {overview.code}
                </p>
                <p className="m-0">
                  {`As famílias usam este código para cadastrar a criança e autorizar o acompanhamento. ${areaKindNoun(kind, 'A')} não recebe valor pelas inscrições.`}
                </p>
                {familyUrl ? <CopyFamilyLink url={familyUrl} variant="solid" /> : null}
              </>
            ) : (
              <p className="m-0">{AREA_TEXTS.noCode}</p>
            )}
          </AreaSection>

          <AreaSection title={AREA_TEXTS.vagasTitle} id="vagas">
            <p className="m-0">
              <strong>Como as famílias entram:</strong>{' '}
              {monthlyPriceCents === null
                ? 'pelo código, com o plano da família, para até 2 filhos.'
                : `pelo código, com o plano da família a ${formatCents(monthlyPriceCents)} por mês, para até 2 filhos.`}
            </p>
            {paying !== null ? (
              <p className="m-0">
                {paying.countedOn === null
                  ? AREA_TEXTS.vagasFirstCount
                  : `A cada ${COURTESY_PAYERS_PER_SLOT} famílias pagantes, ${areaKindNoun(kind, 'a')} recebe 1 plano de cortesia para um bolsista. Hoje são ${paying.count}.`}
              </p>
            ) : null}
            <Link href={areaHref(id, '/vagas')} prefetch={false} className="sz-link self-start">
              {AREA_TEXTS.vagasLink}
            </Link>
          </AreaSection>
        </div>
      </AreaBody>
    </>
  )
}
