'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import { Dialog } from '@sistemazero/ui/dialog'
import { Pencil, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { AvatarWithAura } from '@/components/kids/avatar-with-aura'
import { BandChip } from '@/components/kids/band-tracks/track-parts'
import type { BandVisual } from '@/lib/band-visual'
import { knownTier, tierInfo } from '@/lib/league-info'
import type { ProfileView } from '@/lib/types'
import { LearnerProfileForm } from './learner-profile-form'

/** Por que o "Meu perfil" não mostra posição (lote 12), além de "ainda sem XP". */
export type RankingOff =
  | 'not-in-plan'
  | 'hidden-by-parent'
  | 'classification-required'
  | 'unavailable'

/** A colocação no ranking do mês da faixa; `null` = sem posição (a linha diz por quê). */
export interface RankingInfo {
  position: number
}

/**
 * Perfil kids (sessão de perfil), prancha GK-Perfil da proposta de gamificação de 06/12/2026: o
 * cartão com o avatar (CLICÁVEL, abre o guarda-roupa 3D) na cor da divisão da liga, o apelido, as
 * pílulas da faixa, da liga e da posição no ranking do mês, e o "Editar perfil", que abre o modal
 * com apelido e telefone DO PERFIL. A criança nunca toca na conta do responsável.
 */
export function ProfileClient({
  profile,
  ranking,
  rankingOff = null,
  avatarPhotoUrl,
  division = null,
  band = null,
  catalog = null,
  visual = null,
}: {
  profile: Pick<ProfileView, 'id' | 'name' | 'whatsapp'>
  ranking: RankingInfo | null
  /**
   * Por que a posição não vem (lote 12): o ranking não faz parte do acesso desta conta, ou está
   * desligado (a escolha dos pais ou o padrão da faixa). Recado neutro, sem convite a praticar.
   */
  rankingOff?: RankingOff | null
  avatarPhotoUrl: string | null
  /** A divisão da liga da semana (a cor em volta do avatar e a pílula "Liga X"). */
  division?: string | null
  band?: AgeBand | null
  catalog?: AgeBandsCatalog | null
  /** A faixa da proposta visual: o cartão no desenho `fx-carta` (redesenho por faixa). */
  visual?: BandVisual | null
}) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const league = knownTier(division) ? tierInfo(division) : null

  return (
    <>
      <section
        aria-label="Meu cartão de criador"
        className={`${visual ? 'fx-carta' : 'kids-carta'} flex flex-col gap-5 p-5 md:flex-row md:items-center md:gap-6 md:px-6`}
      >
        {/* Clicar no avatar abre o configurador 3D (único caminho de personalização). */}
        <button
          type="button"
          aria-label="Personalizar avatar"
          title="Personalizar avatar"
          onClick={() => router.push('/meu-avatar')}
          // O contorno do foco vai por fora da aura (folga + anel + fio), senão some nela.
          className="group relative w-fit shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-[14px] focus-visible:outline-primary"
        >
          <AvatarWithAura
            photoUrl={avatarPhotoUrl}
            name={profile.name}
            division={division}
            size="xl"
            className="size-20 md:size-[5.5rem]"
            label={`Avatar de ${profile.name}`}
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            <Sparkles className="size-6 text-white" />
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="sz-display min-w-0 break-words text-[1.75rem] md:text-[2rem]">
            {profile.name}
          </p>
          {profile.whatsapp ? (
            <p className="mt-0.5 truncate font-semibold text-muted-foreground text-sm">
              {profile.whatsapp}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {band ? <BandChip band={band} catalog={catalog} /> : null}
            {league ? (
              <span
                className="inline-flex items-center rounded-full px-3 py-1 font-extrabold text-sm"
                style={{
                  backgroundColor: `color-mix(in oklab, ${league.color} 30%, var(--card))`,
                }}
              >
                Liga {league.labelPt}
              </span>
            ) : null}
            <RankingPill ranking={ranking} rankingOff={rankingOff} />
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="sz-btn-gradient sz-btn-contorno h-12 w-fit shrink-0 px-5"
        >
          Editar perfil
        </button>
      </section>
      <Dialog open={editing} onClose={() => setEditing(false)} title="Editar perfil">
        <LearnerProfileForm profileId={profile.id} onDone={() => setEditing(false)} />
      </Dialog>
    </>
  )
}

/**
 * Marco C (C6): o "Editar perfil" sozinho, para o cabeçalho do Meu espaço da Faísca (junto do "Meu
 * personagem" e do "Meu quarto", no mesmo desenho de botão). Abre o mesmo modal do cartão.
 */
export function EditarPerfilBotao({
  profileId,
  className,
}: {
  profileId: string
  className?: string
}) {
  const [editing, setEditing] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setEditing(true)} className={className}>
        <Pencil className="size-7" aria-hidden />
        <span className="min-w-0 break-words">Editar perfil</span>
      </button>
      <Dialog open={editing} onClose={() => setEditing(false)} title="Editar perfil">
        <LearnerProfileForm profileId={profileId} onDone={() => setEditing(false)} />
      </Dialog>
    </>
  )
}

const PILULA =
  'inline-flex min-h-8 items-center rounded-full bg-background px-3 py-1 font-extrabold text-sm'
/** A cor do texto da pílula: escura sobre o fundo claro (também no topo colorido da Faísca). */
const TINTA = 'text-(--sz-ink)'

/** A pílula da posição no ranking do mês, ou o porquê de não haver posição. */
export function RankingPill({
  ranking,
  rankingOff,
}: {
  ranking: RankingInfo | null
  rankingOff: RankingOff | null
}) {
  if (ranking)
    return (
      <Link href="/ranking" className={`${PILULA} ${TINTA} hover:underline`}>
        {ranking.position}º no ranking do mês
      </Link>
    )
  if (rankingOff === 'classification-required')
    return (
      <Link href="/ranking" className={`${PILULA} ${TINTA} hover:underline`}>
        Posição pendente de conferência
      </Link>
    )
  if (rankingOff === 'unavailable')
    return <span className={`${PILULA} text-muted-foreground`}>Posição indisponível agora</span>
  // Fora do acesso desta conta (lote 12): o convite a praticar mentiria.
  if (rankingOff === 'not-in-plan')
    return <span className={`${PILULA} ${TINTA}`}>O ranking geral não faz parte deste espaço</span>
  // Desligado (a escolha dos pais ou o padrão da faixa): idem.
  if (rankingOff === 'hidden-by-parent')
    return <span className={`${PILULA} ${TINTA}`}>O ranking está desligado para você agora</span>
  // Sem colocação ainda (sem XP no mês) → convite, não vazio.
  return (
    <Link href="/ranking" className={`${PILULA} ${TINTA} hover:underline`}>
      Continue praticando para entrar no ranking!
    </Link>
  )
}
