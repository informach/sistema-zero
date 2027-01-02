'use client'

import { ProgressBar } from '@sistemazero/member-shell/components/progress-bar'
import { ToolArt } from '@sistemazero/ui/course-tools'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { ArrowRight, Flame, Gift, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { badgeInfo, isStreakBadge } from '../../lib/badge-info'
import { cn } from '../../lib/cn'
import { TROPHY_BADGE_SLUGS } from '../../lib/room-catalog'
import type { CourseProgressView, GamificationDelta } from '../../lib/types'
import { LessonConfetti } from './confetti'
import { ZappyAnimated } from './mascot-animated'
import { ZappyCoin } from './zappy-coin'

interface LessonCelebrationProps {
  gifts?: readonly { title: string; description: string; art: string; slug: string }[]
  /** Snapshot do progresso ANTES do router.refresh() (as props mudam depois). */
  progressBefore: CourseProgressView
  /** Authoritative completion response; do not guess a new completion during retries. */
  progressAfter: CourseProgressView
  publicationPending: boolean
  /** Delta de XP/streak/badges vindo NA resposta do complete; `null` = sem gamificação. */
  gamification: GamificationDelta | null
  /** Os pais desligaram a sequência de dias (Famílias e Escolas, lote 3): o fogo não aparece. */
  streakHidden?: boolean
  nextHref: string | null
  courseHref: string
  onClose: () => void
}

/**
 * Overlay de celebração ao concluir uma aula (estilo Duolingo): mascote
 * comemorando, confete em CSS puro (zero dependência — burst único não
 * justifica lib), a barra animando do progresso ANTES → DEPOIS e o delta
 * REAL de gamificação (+XP, fogo do streak, baú da unidade, badges) vindo
 * do backend na resposta do complete. `xpAwarded: 0` (re-complete) ou
 * `gamification: null` (award falhou, fail-open) → overlay sem a parte.
 * A navegação vira decisão do aluno (próxima aula / trilha / ficar).
 */
export function LessonCelebration({
  gifts = [],
  progressBefore,
  progressAfter,
  publicationPending,
  gamification,
  streakHidden = false,
  nextHref,
  courseHref,
  onClose,
}: LessonCelebrationProps) {
  const backClass =
    'sz-celebration-return inline-flex min-h-11 items-center justify-center px-4 text-muted-foreground text-sm transition-colors hover:text-foreground'
  const percentAfter = progressAfter.percent
  const lastGift = gifts.length > 0 && !nextHref && !publicationPending && percentAfter === 100

  const [percent, setPercent] = useState(progressBefore.percent)
  const cardRef = useModalA11y<HTMLDivElement>({ open: true, onClose })

  // Anima a barra antes→depois após a entrada do modal (transition no CSS).
  useEffect(() => {
    const t = setTimeout(() => setPercent(percentAfter), 350)
    return () => clearTimeout(t)
  }, [percentAfter])

  return (
    <div
      className="sz-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      role="presentation"
    >
      <LessonConfetti />

      <div
        style={
          gifts.length
            ? { maxHeight: 'calc(100dvh - 2rem)', overflowY: 'auto', overscrollBehavior: 'contain' }
            : undefined
        }
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Aula concluída"
        onClick={(e) => e.stopPropagation()}
        className="sz-modal w-full max-w-md rounded-3xl bg-card p-6 text-center shadow-xl outline-none md:p-8"
      >
        <ZappyAnimated
          expression="celebrating"
          className="mx-auto size-24"
          stillClassName="kid-wiggle"
        />
        <h2 className="sz-display mt-3 text-2xl">Aula concluída!</h2>
        <p className="mt-1 text-muted-foreground text-sm">
          {publicationPending
            ? 'As aulas deste curso estão concluídas. Publique o projeto no Mural para a turma jogar.'
            : lastGift
              ? 'Você terminou o curso. Seu progresso está guardado.'
              : 'Seu progresso está guardado. Você pode continuar ou fazer uma pausa.'}
        </p>

        {gamification && gamification.xpAwarded > 0 ? (
          <GamificationDeltaPanel gamification={gamification} streakHidden={streakHidden} />
        ) : null}

        <div className="mt-6 flex items-center gap-3">
          <ProgressBar value={percent} className="flex-1" />
          <span className="sz-display text-sm">{percent}%</span>
        </div>

        {gifts.map((t) => (
          <div key={t.slug} className="mt-4">
            <div
              className="rounded-2xl border p-4 text-left"
              style={{
                background: 'var(--parte-aprender-suave)',
                borderColor: 'var(--border)',
                color: 'var(--foreground)',
              }}
            >
              <div className="flex items-start gap-3">
                <ToolArt art={t.art} />
                <div>
                  <p className="text-sm font-bold" style={{ color: 'var(--link)' }}>
                    Você liberou uma ferramenta
                  </p>
                  <h3 className="text-lg font-extrabold">{t.title}</h3>
                  <p className="text-sm">{t.description}</p>
                </div>
              </div>
              {!lastGift && (
                <Link
                  className="sz-btn sz-btn-outline mt-3 min-h-11 bg-white"
                  aria-label={'Abrir agora · ' + t.title}
                  href={courseHref + '/ferramentas/' + t.slug}
                >
                  Abrir agora <ArrowRight size={17} />
                </Link>
              )}
            </div>
            {lastGift && (
              <Link
                className="sz-btn mt-4 min-h-12 w-full"
                aria-label={t.art === 'plano' ? 'Abrir o meu plano' : 'Abrir agora · ' + t.title}
                href={courseHref + '/ferramentas/' + t.slug}
              >
                {t.art === 'plano' ? 'Abrir o meu plano' : 'Abrir agora'} <ArrowRight size={18} />
              </Link>
            )}
          </div>
        ))}
        <div className="mt-7 flex flex-col items-stretch gap-3">
          <Link
            href={publicationPending ? `${courseHref}#publicar` : (nextHref ?? courseHref)}
            className={lastGift ? backClass : 'sz-btn-gradient min-h-12 text-base'}
          >
            {publicationPending
              ? 'Conferir publicação do projeto'
              : nextHref
                ? 'Próxima aula'
                : 'Voltar ao curso'}
          </Link>
          {nextHref ? (
            <Link
              href={courseHref}
              // min-h-11: alvo de toque de mão pequena (a régua da casa) — era um
              // link de texto puro de ~20px num modal que abre a cada aula concluída.
              className={backClass}
            >
              Voltar ao curso
            </Link>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center px-4 text-muted-foreground text-sm transition-colors hover:text-foreground"
          >
            Ficar nesta aula
          </button>
        </div>
      </div>
    </div>
  )
}

/** Seção de recompensas REAIS do backend: +XP, +moedas, fogo do streak, baú e badges. */
function GamificationDeltaPanel({
  gamification,
  streakHidden,
}: {
  gamification: GamificationDelta
  streakHidden: boolean
}) {
  const { xpAwarded, streak, unitCompleted, badgesUnlocked } = gamification
  const coinsAwarded = gamification.coinsAwarded ?? 0
  const badges = badgesUnlocked
    .filter((b) => !(streakHidden && isStreakBadge(b.slug)))
    .map((b) => ({ slug: b.slug, info: badgeInfo(b.slug) }))
    .filter((b): b is { slug: string; info: NonNullable<ReturnType<typeof badgeInfo>> } =>
      Boolean(b.info),
    )

  return (
    <div className="mt-5 flex flex-col items-center gap-2.5">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="kid-pop inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 [background-image:var(--sz-gradient)] [font-family:var(--font-display)] font-bold text-(--sz-primary-fg) text-base">
          <Sparkles className="size-4" />+{xpAwarded} XP
        </span>
        {coinsAwarded > 0 ? (
          <span className="kid-pop inline-flex items-center gap-1.5 rounded-full bg-(--kids-lime-tint) px-4 py-1.5 [font-family:var(--font-display)] font-bold text-base text-foreground">
            <ZappyCoin className="size-4" />+{coinsAwarded}
          </span>
        ) : null}
        {streakHidden ? null : (
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-1.5 [font-family:var(--font-display)] font-bold text-sm',
              streak.extended
                ? 'kid-pop border-(--sz-hot) text-(--sz-hot)'
                : 'border-border text-muted-foreground',
            )}
          >
            <Flame className={cn('size-4', streak.extended && 'fill-current')} />
            {streak.current} {streak.current === 1 ? 'dia' : 'dias'}
          </span>
        )}
      </div>

      {gamification.coinsCapped ? (
        <p className="text-muted-foreground text-xs">
          Você já pegou o máximo de moedas de hoje. Amanhã tem mais! 😄
        </p>
      ) : null}

      {/* Desde 09/2026 quem abre o baú é a CRIANÇA, na trilha. Aqui não cabe mais
          dizer "você abriu": isto virou convite, não recibo. */}
      {unitCompleted ? (
        <p className="inline-flex items-center gap-1.5 font-semibold text-sm">
          <Gift className="size-4 text-(--kids-ouro-texto)" />
          Você terminou o módulo! Tem um baú te esperando na trilha.
        </p>
      ) : null}

      {badges.map(({ slug, info }) => {
        const Icon = info.icon
        return (
          <p
            key={slug}
            className="inline-flex items-center gap-1.5 rounded-xl bg-(--kids-lime-tint) px-3 py-1.5 font-semibold text-sm"
          >
            <Icon className="size-4" />
            Conquista desbloqueada: {info.title}!
          </p>
        )
      })}

      {/* 🏆 Conquista com troféu mapeado = objeto novo no quarto (07/2026). */}
      {badges.some(({ slug }) => TROPHY_BADGE_SLUGS.has(slug)) ? (
        <Link
          href="/quarto"
          prefetch={false}
          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-(--kids-lime) px-3 py-1.5 font-bold text-sm"
        >
          🏆 Um troféu novo apareceu no seu quarto! Ver
        </Link>
      ) : null}
    </div>
  )
}
