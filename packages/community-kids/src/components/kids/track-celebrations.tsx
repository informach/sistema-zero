'use client'

import {
  type BandCelebrationView,
  compareAgeBands,
  type TrackRewardView,
} from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { badgeInfo } from '@sistemazero/member-shell/lib/badge-info'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { areaColor } from '@/components/kids/band-tracks/track-parts'
import {
  areaName,
  bandColor,
  bandName,
  challengeGroups,
  mainTrack,
  trackInitials,
} from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import type { GamificationMeView } from '@/lib/types'
import { KidsConfetti } from './kids-confetti'

type Badges = GamificationMeView['badges']

/** As medalhas que nasceram junto do prêmio (o mesmo award grava as duas, segundos de distância). */
const SAME_AWARD_MS = 5 * 60_000

function unlockedWith(badges: Badges, slugs: readonly string[], at: string): string | null {
  const when = Date.parse(at)
  return (
    badges.find(
      (badge) =>
        slugs.includes(badge.slug) &&
        badge.unlockedAt !== null &&
        Math.abs(Date.parse(badge.unlockedAt) - when) <= SAME_AWARD_MS,
    )?.slug ?? null
  )
}

function findTrack(view: LearnerTracksView | null, id: string): LearnerTrackView | null {
  if (!view) return null
  return [...view.official, ...view.review, ...view.free].find((track) => track.id === id) ?? null
}

/** O item feito como desafio: nos desafios ou, depois da faixa nova, na trilha oficial. */
function challengeItem(view: LearnerTracksView | null, id: string) {
  if (!view) return null
  const items = [
    ...(view.challenges?.items ?? []),
    ...[...view.official, ...view.review, ...view.free].flatMap((track) => track.items),
  ]
  return items.find((item) => item.id === id) ?? null
}

/** A trilha e o troféu que veio com ela, para a festa de cada faixa. */
export function dadosDaTrilha(
  reward: TrackRewardView,
  view: LearnerTracksView | null,
  badges: Badges,
) {
  return {
    trilha: findTrack(view, reward.id),
    trofeu: unlockedWith(badges, ['track-complete'], reward.at) !== null,
  }
}

/** A faixa de onde o desafio vem (só à frente da faixa de agora) e a conquista que nasceu junto. */
export function dadosDoDesafio(
  reward: TrackRewardView,
  view: LearnerTracksView | null,
  catalog: AgeBandsCatalog | null,
  badges: Badges,
) {
  const faixa = challengeItem(view, reward.id)?.ageBand ?? null
  const atual = view?.band.band ?? null
  return {
    faixaDoDesafio:
      faixa && (atual === null || compareAgeBands(faixa, atual) > 0)
        ? bandName(faixa, catalog)
        : null,
    conquista: unlockedWith(badges, WENT_BEYOND, reward.at),
  }
}

/**
 * A moldura das três festas (pranchas GK-FaixaNova, GK-Trilha e GK-FoiAlem): o cartão no meio da
 * tela com o confete, o selo pequeno em cima, o título, a frase, as pílulas do que entrou e os
 * botões. Sem fechar sozinha: sai pelo botão, Esc ou toque fora (a criança decide quando).
 */
function CelebrationCard({
  label,
  tone = 'branco',
  children,
  onClose,
}: {
  label: string
  tone?: 'branco' | 'ambar'
  children: ReactNode
  onClose: () => void
}) {
  const cardRef = useModalA11y<HTMLDivElement>({ open: true, onClose })
  return (
    <div
      className="kids-sobre-escuro sz-overlay fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:items-center"
      onClick={onClose}
      role="presentation"
    >
      <KidsConfetti />
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
        className={cn(
          'sz-modal kids-carta flex w-full max-w-2xl flex-col items-center gap-5 p-6 text-center outline-none md:p-10',
          tone === 'ambar' && 'border-[#c98c00]! bg-[#fffaf0]!',
        )}
      >
        {children}
      </div>
    </div>
  )
}

const PILULA = 'rounded-full bg-background px-5 py-2.5 font-extrabold text-lg'
const QUADRO = 'w-full rounded-[1.25rem] bg-background px-5 py-4'

function Rewards({ items }: { items: readonly string[] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap justify-center gap-3 p-0">
      {items.map((item) => (
        <li key={item} className={PILULA}>
          {item}
        </li>
      ))}
    </ul>
  )
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-center gap-3">{children}</div>
}

/** O selo, a medalha ou o troféu que entrou junto: o círculo colorido, o nome e a frase. */
function Gain({
  mark,
  color,
  title,
  line,
}: {
  mark: string
  color: string
  title: string
  line: string
}) {
  return (
    <div className={cn(QUADRO, 'flex flex-col items-center gap-2')}>
      <span
        aria-hidden="true"
        className="grid size-12 place-items-center rounded-full font-extrabold text-white"
        style={{ backgroundColor: color }}
      >
        {mark}
      </span>
      <p className="font-extrabold">{title}</p>
      <p className="text-muted-foreground text-sm">{line}</p>
    </div>
  )
}

/** Faixa nova (prancha GK-FaixaNova): o aniversário com o presente, ou a turma nova (sem presente). */
export function BandNewCelebration({
  band,
  name,
  view,
  catalog,
  rankingShown,
  onClose,
}: {
  band: BandCelebrationView
  name: string | null
  view: LearnerTracksView | null
  catalog: AgeBandsCatalog | null
  rankingShown: boolean
  onClose: () => void
}) {
  const label = bandName(band.band, catalog)
  const birthday = band.source === 'age'
  const track = view && view.band.band === band.band ? mainTrack(view) : null
  const ready = track ? track.done : 0
  const title = birthday
    ? `Feliz aniversário${name ? `, ${name}` : ''}!`
    : `Faixa nova${name ? `, ${name}` : ''}!`
  return (
    <CelebrationCard label={`Sua faixa nova: ${label}`} onClose={onClose}>
      <div
        className="rounded-[1.25rem] px-10 py-4 text-white"
        style={{ backgroundColor: bandColor(band.band, catalog) }}
      >
        <p className="sz-display text-[2.25rem] leading-tight">{label}</p>
        <p className="font-bold text-sm">sua faixa nova</p>
      </div>
      <h2 className="sz-display text-[2rem] leading-tight md:text-[2.5rem]">{title}</h2>
      <p className="max-w-xl text-lg text-muted-foreground">
        {birthday
          ? `Você chegou na faixa ${label}.`
          : `Você chegou na faixa ${label} com a sua turma.`}
        {band.coins > 0 ? ' Tem trilha nova e um presente.' : ' Tem trilha nova para você.'}
      </p>
      {band.coins > 0 ? <Rewards items={[`Presente: +${band.coins} moedas`]} /> : null}
      {rankingShown ? (
        <div className={cn(QUADRO, 'text-left')}>
          <p className="font-extrabold">No placar</p>
          <p className="mt-1 text-sm">
            Agora você disputa no ranking da faixa {label}. Seu XP do mês vai junto, e na segunda
            você entra na liga da sua faixa nova.
          </p>
        </div>
      ) : null}
      <div className={cn(QUADRO, 'text-left')}>
        <p className="font-extrabold">Nas suas trilhas</p>
        <p className="mt-1 text-sm">
          {track && ready > 0
            ? `${track.name} já começa com ${ready === 1 ? '1 aventura feita' : `${ready} aventuras feitas`}.`
            : 'As trilhas da sua faixa nova já estão esperando por você.'}
        </p>
      </div>
      <Actions>
        <Link href="/trilhas" onClick={onClose} className="sz-btn-gradient h-12 px-6">
          Ver minhas trilhas novas
        </Link>
        {band.coins > 0 ? (
          <Link
            href="/quarto"
            onClick={onClose}
            className="sz-btn-gradient sz-btn-contorno h-12 px-6"
          >
            Gastar no quarto
          </Link>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="sz-btn-gradient sz-btn-contorno h-12 px-6"
          >
            Continuar
          </button>
        )}
      </Actions>
    </CelebrationCard>
  )
}

/** Trilha completa (prancha GK-Trilha): o XP e as moedas, o selo novo e, na primeira, o troféu. */
export function TrackCompleteCelebration({
  reward,
  view,
  catalog,
  badges,
  onClose,
}: {
  reward: TrackRewardView
  view: LearnerTracksView | null
  catalog: AgeBandsCatalog | null
  badges: Badges
  onClose: () => void
}) {
  const track = findTrack(view, reward.id)
  const trophy = unlockedWith(badges, ['track-complete'], reward.at) !== null
  const area = track ? areaName(track.areaSlug, catalog) : null
  const waiting =
    view && track
      ? challengeGroups(view)
          .filter((group) => group.areaSlug === track.areaSlug)
          .flatMap((group) => group.items)
          .filter((item) => !item.done).length
      : 0
  return (
    <CelebrationCard label="Você completou a trilha!" onClose={onClose}>
      <span className="rounded-full bg-[#dff3e7] px-3 py-1 font-extrabold text-[#0b7a3e] text-sm">
        Trilha completa
      </span>
      <h2 className="sz-display text-[2rem] leading-tight md:text-[2.5rem]">
        Você completou a trilha!
      </h2>
      {track ? (
        <p className="max-w-xl text-lg text-muted-foreground">
          {track.name}.{track.objective ? ` ${track.objective}` : ''}
        </p>
      ) : null}
      <Rewards
        items={[`+${reward.xp} XP`, ...(reward.coins > 0 ? [`+${reward.coins} moedas`] : [])]}
      />
      {track ? (
        <Gain
          mark={trackInitials(track.name)}
          color={areaColor(track.areaSlug)}
          title="Selo novo"
          line={track.name}
        />
      ) : null}
      {trophy ? (
        <Gain
          mark="T"
          color="var(--sz-kids-amarelo)"
          title="Troféu da trilha"
          line="Já está na estante do seu quarto"
        />
      ) : null}
      {waiting > 0 && area ? (
        <p className="text-muted-foreground text-sm">
          Ainda tem {waiting === 1 ? '1 desafio' : `${waiting} desafios`} de {area} esperando, para
          quando você quiser ir além.
        </p>
      ) : null}
      <Actions>
        <Link href="/trilhas" onClick={onClose} className="sz-btn-gradient h-12 px-6">
          Ver minhas trilhas
        </Link>
        {trophy ? (
          <Link
            href="/quarto"
            onClick={onClose}
            className="sz-btn-gradient sz-btn-contorno h-12 px-6"
          >
            Ver no quarto
          </Link>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="sz-btn-gradient sz-btn-contorno h-12 px-6"
          >
            Continuar
          </button>
        )}
      </Actions>
    </CelebrationCard>
  )
}

const WENT_BEYOND = ['went-beyond', 'went-beyond-3', 'went-beyond-10'] as const

/** Foi além (prancha GK-FoiAlem): o item feito como desafio rende em dobro. */
export function WentBeyondCelebration({
  reward,
  view,
  catalog,
  badges,
  onClose,
}: {
  reward: TrackRewardView
  view: LearnerTracksView | null
  catalog: AgeBandsCatalog | null
  badges: Badges
  onClose: () => void
}) {
  const item = challengeItem(view, reward.id)
  const title = item?.title ?? null
  const medal = unlockedWith(badges, WENT_BEYOND, reward.at)
  const info = medal ? badgeInfo(medal) : null
  // A faixa do próprio item (o desafio feito antes de um aniversário já é da faixa de agora).
  const current = view?.band.band ?? null
  const itemBand = item?.ageBand ?? null
  const next =
    itemBand && (current === null || compareAgeBands(itemBand, current) > 0) ? itemBand : null
  return (
    <CelebrationCard label="Você foi além!" tone="ambar" onClose={onClose}>
      <span className="rounded-full bg-(--sz-kids-amarelo) px-3 py-1 font-extrabold text-[#0f1a33] text-sm">
        Desafio
      </span>
      <h2 className="sz-display text-[2rem] leading-tight md:text-[2.5rem]">Você foi além!</h2>
      <p className="max-w-xl text-lg text-muted-foreground">
        {title
          ? `Terminou ${title}, um desafio que vem da próxima faixa.`
          : 'Você terminou um desafio que vem da próxima faixa.'}
      </p>
      <Rewards
        items={[
          `+${reward.xp} XP · em dobro`,
          // As moedas passam pelo teto diário: vale o número que entrou, sem prometer o dobro.
          ...(reward.coins > 0 ? [`+${reward.coins} moedas`] : []),
        ]}
      />
      {info ? (
        <div className="flex flex-col items-center gap-2 rounded-[1.25rem] bg-card px-8 py-4">
          <span
            aria-hidden="true"
            className="grid size-12 place-items-center rounded-full bg-[#c98c00] text-white"
          >
            <info.icon className="size-6" />
          </span>
          <p className="font-extrabold">Conquista desbloqueada: {info.title}</p>
          <p className="text-muted-foreground text-sm">{info.description}</p>
        </div>
      ) : null}
      {next ? (
        <p className="text-muted-foreground text-sm">
          Quando você chegar na faixa {bandName(next, catalog)}, esta aventura já vai aparecer
          pronta na sua trilha.
        </p>
      ) : null}
      <Actions>
        <Link
          href="/trilhas/desafio"
          onClick={onClose}
          className="kids-3d kids-3d--sol inline-flex h-12 items-center rounded-full bg-(--sz-kids-amarelo) px-6 font-extrabold text-[#0f1a33]"
        >
          Ver outros desafios
        </Link>
        <Link
          href="/trilhas"
          onClick={onClose}
          className="sz-btn-gradient sz-btn-contorno h-12 px-6"
        >
          Voltar para a trilha
        </Link>
      </Actions>
    </CelebrationCard>
  )
}
