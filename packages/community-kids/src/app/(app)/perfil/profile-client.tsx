'use client'

import { Dialog } from '@sistemazero/ui/dialog'
import { Pencil, Sparkles, Trophy } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { AvatarWithAura } from '@/components/kids/avatar-with-aura'
import { LevelBadge } from '@/components/kids/level-badge'
import type { ProfileView, StudentLevelView } from '@/lib/types'
import { LearnerProfileForm } from './learner-profile-form'

/** Por que o "Meu perfil" não mostra posição (lote 12), além de "ainda sem XP". */
export type RankingOff = 'not-in-plan' | 'hidden-by-parent' | 'unavailable'

/** Colocação no ranking kids (XP) — `null` = gamificação indisponível (esconde a linha). */
export interface RankingInfo {
  position: number
  totalStudents: number
}

/**
 * Perfil kids (sessão de perfil): 1 card de identidade — avatar CLICÁVEL (abre o
 * guarda-roupa por camadas) + apelido + colocação no ranking — e o botão "Editar perfil"
 * abre o modal com apelido e telefone DO PERFIL. A criança nunca toca na conta do responsável.
 */
export function ProfileClient({
  profile,
  ranking,
  rankingOff = null,
  level,
  levelHint,
  avatarPhotoUrl,
}: {
  profile: Pick<ProfileView, 'id' | 'name' | 'whatsapp'>
  ranking: RankingInfo | null
  /**
   * Por que a posição não vem (lote 12): o ranking geral não faz parte do acesso desta conta, ou
   * os pais desligaram "Deixar <nome> aparecer no ranking". Recado neutro, sem convite a praticar.
   */
  rankingOff?: RankingOff | null
  level: StudentLevelView | null
  /** Frase do próximo marco, JÁ limitada ao catálogo (montada no servidor com
   *  `canonicalJourneyProgress` — a mesma do mapa, para os dois números nunca divergirem). */
  levelHint: string | null
  avatarPhotoUrl: string | null
}) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)

  return (
    <>
      <IdentityCard
        profile={profile}
        ranking={ranking}
        rankingOff={rankingOff}
        level={level}
        levelHint={levelHint}
        avatarPhotoUrl={avatarPhotoUrl}
        onEdit={() => setEditing(true)}
        // Personalizar = abrir o configurador 3D em tela cheia (não há mais modal).
        onCustomize={() => router.push('/meu-avatar')}
      />
      <Dialog open={editing} onClose={() => setEditing(false)} title="Editar perfil">
        <LearnerProfileForm profileId={profile.id} onDone={() => setEditing(false)} />
      </Dialog>
    </>
  )
}

/**
 * O herói azul do Meu perfil (telas-modelo de 11/09/2026, medido a 1440px): o avatar num
 * QUADRADO de cantos redondos (104px) à esquerda, o nome em Baloo com o selo AMARELO do
 * nível real, a frase do próximo marco, a pílula de vidro do ranking e, à direita, os dois
 * botões empilhados (branco para personalizar, vidro para editar). A tinta é o par da
 * marca (`.kids-marca`), que troca de lado no escuro sozinho.
 */
function IdentityCard({
  profile,
  ranking,
  rankingOff,
  level,
  levelHint,
  avatarPhotoUrl,
  onEdit,
  onCustomize,
}: {
  profile: Pick<ProfileView, 'id' | 'name' | 'whatsapp'>
  ranking: RankingInfo | null
  rankingOff: RankingOff | null
  level: StudentLevelView | null
  levelHint: string | null
  avatarPhotoUrl: string | null
  onEdit: () => void
  onCustomize: () => void
}) {
  const hint = levelHint
  return (
    <section
      aria-label="Meu cartão de criador"
      className="kids-marca rounded-[1.75rem] p-5 shadow-[0_18px_40px_-26px_color-mix(in_oklab,var(--sz-primary)_70%,transparent)] md:px-[1.625rem] md:py-6"
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:gap-[1.625rem]">
        {/* Clicar no avatar abre o configurador 3D (único caminho de personalização). */}
        <button
          type="button"
          aria-label="Personalizar avatar"
          title="Personalizar avatar"
          onClick={onCustomize}
          // O contorno do foco vai por fora da aura (folga + anel + fio = 11,5px), senão some nela.
          className="group relative w-fit shrink-0 cursor-pointer rounded-[1.5rem] focus-visible:outline-2 focus-visible:outline-offset-[14px] focus-visible:outline-(--sz-primary-fg)"
        >
          <AvatarWithAura
            photoUrl={avatarPhotoUrl}
            name={profile.name}
            levelSlug={level?.slug}
            size="xl"
            // O quadrado de vidro das telas-modelo, e não o círculo: sobre o azul do
            // herói, a inicial no círculo azul da marca sumiria.
            className="kids-marca-vidro size-24 rounded-[1.5rem] md:size-[6.5rem]"
            label={`Avatar de ${profile.name}`}
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center rounded-[1.5rem] bg-black/45 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            <Sparkles className="size-6 text-white" />
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <p className="sz-display min-w-0 break-words text-[2rem] md:text-[2.25rem]">
              {profile.name}
            </p>
            {level ? (
              <LevelBadge levelSlug={level.slug} variant="destaque" />
            ) : (
              <span role="status" className="text-sm">
                Não foi possível consultar sua jornada agora.
              </span>
            )}
          </div>
          {profile.whatsapp ? (
            <p className="kids-marca-suave mt-1 truncate font-semibold text-sm">
              {profile.whatsapp}
            </p>
          ) : null}
          {hint ? (
            <p className="kids-marca-suave mt-3 max-w-xl text-[0.9375rem] leading-relaxed">
              {hint}
            </p>
          ) : null}
          <Link
            href="/ranking"
            className="kids-marca-vidro mt-4 inline-flex min-h-9 w-fit items-center gap-2 rounded-full px-3.5 py-1.5 font-bold text-[0.8125rem] transition-colors hover:shadow-[inset_0_0_0_2px_color-mix(in_oklab,var(--sz-primary-fg)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--sz-primary-fg) any-pointer-coarse:min-h-11"
          >
            <Trophy className="size-4 shrink-0" aria-hidden />
            {ranking ? (
              <span>
                <span className="sz-display text-sm">{ranking.position}º lugar</span> no ranking
                {ranking.totalStudents ? ` de ${ranking.totalStudents}` : ''}
              </span>
            ) : rankingOff === 'unavailable' ? (
              <span className="text-muted-foreground text-sm">Posição indisponível agora</span>
            ) : rankingOff === 'not-in-plan' ? (
              // Fora do acesso desta conta (lote 12): o convite a praticar mentiria.
              <span>O ranking geral não faz parte deste espaço</span>
            ) : rankingOff === 'hidden-by-parent' ? (
              // A chave dos pais desligada (lote 12): idem.
              <span>O ranking está desligado para você agora</span>
            ) : (
              // Sem colocação ainda (sem XP / vitrine sem ranking) → convite, não vazio.
              <span>Continue praticando para entrar no ranking!</span>
            )}
          </Link>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row md:w-56 md:flex-col">
          <button
            type="button"
            onClick={onCustomize}
            className="sz-btn-gradient sz-btn-inverso h-12 gap-2 px-5 sm:flex-1 md:w-full md:flex-none"
          >
            <Sparkles className="size-4" aria-hidden />
            Personalizar avatar
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="kids-marca-vidro inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 font-extrabold text-[0.9375rem] transition-colors hover:shadow-[inset_0_0_0_2px_color-mix(in_oklab,var(--sz-primary-fg)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--sz-primary-fg) sm:flex-1 md:w-full md:flex-none"
          >
            <Pencil className="size-4" aria-hidden />
            Editar perfil
          </button>
        </div>
      </div>
    </section>
  )
}
