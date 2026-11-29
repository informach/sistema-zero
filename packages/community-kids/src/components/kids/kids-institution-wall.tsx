'use client'

import {
  type HubWallInfo,
  type InstitutionKind,
  type MyWallView,
  WALL_EMPTY_MESSAGE,
  WALL_EMPTY_PUBLISH_HINT,
  WALL_NO_GRADE_MESSAGE,
  WALL_PAUSED_MESSAGE,
  wallCareTexts,
  wallGradeLabel,
  wallSubtitle,
} from '@sistemazero/core/institutions'
import { ModerationNotices } from '@sistemazero/member-shell/components/hub/moderation-notices'
import { ArrowRight, Images, PauseCircle, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { KidsChip } from './kids-chip'
import { KidsClosingCard } from './kids-closing-card'
import { KidsPageHeader } from './kids-page-header'
import { KidsMascotAnimated } from './mascot-animated'
import { sameWallFilter, type WallFilter, wallFilterOptions } from './mural-sort'
import { backToSection } from './nav'

/**
 * O mural de uma instituição (Famílias e Escolas, lote 17, tela C4; contrato em
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 8 e 13.1). Só apresentação: a rede
 * e o estado ficam no `KidsSpaceViewClient`, que recebe a {@link InstitutionWallSetup} da página.
 *
 * - O título é o do menu (`wallNavLabel`): "Mural da escola", ou "Mural · <nome>" com dois.
 * - O subtítulo (`wallSubtitle`) diz quem vê, com os anos que têm jogo no canal da criança.
 * - "Publicar um jogo" leva a `/criar` só quando o menu tem o Estúdio e o mural está aberto.
 * - Os filtros são "Todos os jogos", um por ano (escola) e "Os meus"; não há "Mais jogados".
 * - O cartão do fim é "Quem cuida deste mural" (regra adotada 65).
 */
export interface InstitutionWallSetup {
  /** O mural, como `GET /hub/my-walls` o devolveu. */
  wall: MyWallView
  /** O título (o mesmo rótulo do menu). */
  label: string
  /** Para onde "Publicar um jogo" leva (`/criar`), ou `null` sem o Estúdio no menu. */
  publishHref: string | null
}

/** A escola sem o ano da criança no vínculo: o servidor abre sem canal nenhum (regra adotada 60). */
export function institutionWallMissingGrade(
  setup: InstitutionWallSetup,
  info: HubWallInfo | null | undefined,
): boolean {
  const kind = info?.institution?.kind ?? setup.wall.institution?.kind
  const segment = info ? info.segment : setup.wall.segment
  return kind === 'escola' && segment === null
}

/** Pausado: dá para ver e jogar, mas não publicar (nem comentar). */
export function institutionWallPaused(
  setup: InstitutionWallSetup,
  info: HubWallInfo | null | undefined,
): boolean {
  return info?.paused ?? setup.wall.paused
}

/** "Publicar um jogo" aparece: o mural aberto para ela, com ano (escola) e o Estúdio no menu. */
export function institutionWallCanPublish(
  setup: InstitutionWallSetup,
  info: HubWallInfo | null | undefined,
): boolean {
  return (
    setup.publishHref !== null &&
    setup.wall.canPublish &&
    !institutionWallPaused(setup, info) &&
    !institutionWallMissingGrade(setup, info)
  )
}

export function InstitutionWallHeader({
  setup,
  info,
  filter,
  onFilterChange,
}: {
  setup: InstitutionWallSetup
  info: HubWallInfo | null | undefined
  filter: WallFilter
  onFilterChange: (filter: WallFilter) => void
}) {
  const institution = info?.institution ?? setup.wall.institution
  const paused = institutionWallPaused(setup, info)
  const missingGrade = institutionWallMissingGrade(setup, info)
  const grades = institution?.kind === 'escola' ? (info?.grades ?? []) : []
  const subtitle = institution
    ? wallSubtitle({
        institutionKind: institution.kind,
        institutionName: institution.name,
        segment: info ? info.segment : setup.wall.segment,
        grades,
      })
    : null
  const publish = institutionWallCanPublish(setup, info) ? setup.publishHref : null
  return (
    <>
      <KidsPageHeader
        back={backToSection('/murais')}
        eyebrow="Comunidade · mural"
        eyebrowIcon={Images}
        title={setup.label}
        subtitle={subtitle}
        actions={
          publish ? (
            <Link
              href={publish}
              prefetch={false}
              className="sz-btn-gradient h-11 gap-2 px-6 text-base"
            >
              Publicar um jogo
              <ArrowRight className="size-[1.125rem]" aria-hidden />
            </Link>
          ) : undefined
        }
      />
      {paused || missingGrade ? (
        <p
          role="status"
          className="kids-carta mt-6 flex items-center gap-3 px-5 py-4 font-bold text-[0.9375rem]"
        >
          <PauseCircle className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          {missingGrade ? WALL_NO_GRADE_MESSAGE : WALL_PAUSED_MESSAGE}
        </p>
      ) : null}
      {missingGrade ? null : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5">
          <div role="group" aria-label="Filtrar os jogos" className="flex flex-wrap gap-2.5">
            {wallFilterOptions(grades).map((option) => (
              <KidsChip
                key={option.label}
                selected={sameWallFilter(filter, option.filter)}
                onClick={() => onFilterChange(option.filter)}
              >
                {option.label}
              </KidsChip>
            ))}
          </div>
          {/* O retorno da equipe e da instituição sobre o que saiu do ar (lote 7 e 17). */}
          <ModerationNotices />
        </div>
      )}
    </>
  )
}

/**
 * A frase da lista vazia: o mural sem jogo ("Todos os jogos"), nenhum jogo da criança ("Os
 * meus") ou nenhum jogo daquele ano. Só o mural vazio e "Os meus" convidam a publicar.
 */
export function wallEmptyText(filter: WallFilter): { text: string; invitesToPublish: boolean } {
  if (filter.kind === 'mine') return { text: 'Nenhum jogo seu aqui ainda.', invitesToPublish: true }
  if (filter.kind === 'grade') {
    const label = wallGradeLabel(filter.grade)
    const of = filter.grade.startsWith('em') ? 'da' : 'do'
    return { text: `Nenhum jogo ${of} ${label} aqui ainda.`, invitesToPublish: false }
  }
  return { text: WALL_EMPTY_MESSAGE, invitesToPublish: true }
}

/** O mural sem jogo (ou sem jogo no filtro): a frase e, com a publicação aberta, o convite. */
export function InstitutionWallEmpty({
  canPublish,
  filter = { kind: 'all' },
}: {
  canPublish: boolean
  /** O filtro ligado: com "Os meus" ou um ano, a frase fala do filtro, não do mural. */
  filter?: WallFilter
}) {
  const empty = wallEmptyText(filter)
  return (
    <div className="kids-carta flex flex-col items-center gap-2 px-6 py-12 text-center">
      <KidsMascotAnimated expression="happy" className="size-20" stillClassName="kid-float" />
      <p className="sz-display mt-2 text-xl">{empty.text}</p>
      {canPublish && empty.invitesToPublish ? (
        <p className="text-muted-foreground">{WALL_EMPTY_PUBLISH_HINT}</p>
      ) : null}
    </div>
  )
}

/** A criança da escola sem ano: o recado já está no cabeçalho, e o meio fica com o Zappy. */
export function InstitutionWallNoGrade() {
  return (
    <div className="kids-carta flex flex-col items-center gap-2 px-6 py-12 text-center">
      <KidsMascotAnimated expression="thinking" className="size-20" stillClassName="kid-float" />
      <p className="sz-display mt-2 text-xl">{WALL_NO_GRADE_MESSAGE}</p>
    </div>
  )
}

/** "Quem cuida deste mural" (o fim da C4). */
export function InstitutionWallClosing({ kind }: { kind: InstitutionKind }) {
  const care = wallCareTexts(kind)
  return <KidsClosingCard icon={ShieldCheck} title={care.title} description={care.text} />
}
