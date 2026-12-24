'use client'

import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { ModerationNotices } from '@sistemazero/member-shell/components/hub/moderation-notices'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  ArrowRight,
  Bot,
  Handshake,
  Hash,
  Images,
  Lock,
  Megaphone,
  MessagesSquare,
  Rocket,
  ShieldCheck,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { type BandVisual, jeitoDeProjeto, tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import type { HubChannelView, HubSpaceView } from '@/lib/types'
import { useEnvioDireto } from '@/lib/use-envio-direto'
import { KidsBackButton } from './back-button'
import { ClubeActivityBell } from './clube-activity-bell'
import { ClubeCombinados, COMBINADOS } from './clube-combinados'
import { ConstrutorTopo } from './explorador/explorador-parts'
import { corDa, FaiscaCabecalho } from './faisca/faisca-parts'
import { KidsChip } from './kids-chip'
import { KidsClosingCard } from './kids-closing-card'
import { KidsEyebrow } from './kids-eyebrow'
import { KidsHero } from './kids-hero'
import { KidsPageHeader } from './kids-page-header'
import { MURAL_SORTS, type MuralSort, muralSortsFor } from './mural-sort'
import { backToSection } from './nav'

/**
 * As peças de MOLDURA do Mural e do Clube no desenho das telas-modelo (11/09/2026):
 * cabeçalhos, painel de canais e os cartões de fechamento. O estado e a rede ficam no
 * orquestrador (`kids-space-view-client`); aqui é só apresentação.
 */

/**
 * A frase de reserva quando o espaço não tem descrição no hub. É a MESMA dos dois espaços, e
 * é a que existia antes do redesenho: a frase do Mural tinha virado copy nova, e texto é
 * conteúdo (full review de 11/09/2026). Quem escreve a descrição de verdade é o admin.
 */

/** Cabeçalho do Mural: seta para a Comunidade, título do espaço e os filtros. */
export function MuralHeader({
  space,
  sort,
  onSortChange,
  turma = false,
}: {
  space: HubSpaceView
  sort: MuralSort
  onSortChange: (sort: MuralSort) => void
  /** O Arquiteto com turma da oficina: "Minha turma / Toda a faixa". */
  turma?: boolean
}) {
  return (
    <>
      <KidsPageHeader
        back={backToSection('/mural-dos-criadores')}
        eyebrow="Comunidade · vitrine da turma"
        eyebrowIcon={Images}
        title={
          space.audienceBand
            ? `${space.name} · ${AGE_BAND_DEFINITIONS[space.audienceBand].defaultName}`
            : space.name
        }
        subtitle={space.description || kidsPageCopy(space.audienceBand ?? null).community}
      />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5">
        {space.audienceBand !== 'faisca' ? (
          <div role="group" aria-label="Ordem dos jogos" className="flex flex-wrap gap-2.5">
            {muralSortsFor(turma).map((option) => (
              <KidsChip
                className="max-sm:px-3"
                key={option.value}
                selected={sort === option.value}
                onClick={() => onSortChange(option.value)}
              >
                {option.label}
              </KidsChip>
            ))}
          </div>
        ) : null}
        <ZappyOuvirButton
          textos={[space.name, kidsPageCopy(space.audienceBand ?? null).community]}
        />
        {/* O retorno da equipe sobre avisos e publicações (Famílias e Escolas, lote 7). */}
        <ModerationNotices />
      </div>
    </>
  )
}

/**
 * Cabeçalho do Clube: a pílula de contexto e o HERÓI azul com o nome do espaço (na
 * tela-modelo o título mora dentro do azul, por isso o herói leva o `h1`), o sino das
 * respostas e os Combinados em pílula branca.
 */
export function ClubeHeader({
  space,
  viewerId,
  channelIds,
  onOpenThreadById,
}: {
  space: HubSpaceView
  viewerId: string
  channelIds: string[]
  onOpenThreadById: (id: string) => void
}) {
  const back = backToSection('/clube-dos-criadores')
  return (
    <>
      <div className="flex flex-col items-start">
        {back ? (
          <KidsBackButton href={back.href} label={back.label} showLabel className="mb-5" />
        ) : null}
        <KidsEyebrow icon={MessagesSquare}>Comunidade · conversa</KidsEyebrow>
      </div>
      <KidsHero
        className="mt-6"
        icon={Bot}
        titleAs="h1"
        title={
          space.audienceBand
            ? `${space.name} · ${AGE_BAND_DEFINITIONS[space.audienceBand].defaultName}`
            : space.name
        }
        description={space.description || kidsPageCopy(space.audienceBand ?? null).community}
        actions={
          <>
            <ZappyOuvirButton
              textos={[space.name, kidsPageCopy(space.audienceBand ?? null).community]}
            />
            <ClubeActivityBell
              viewerId={viewerId}
              channelIds={channelIds}
              onOpenThread={onOpenThreadById}
            />
            <ClubeCombinados viewerId={viewerId} variant="heroi" />
            <ModerationNotices buttonClassName="sz-btn-gradient sz-btn-inverso relative h-[2.875rem] gap-2 px-6" />
          </>
        }
      />
    </>
  )
}

/** Quem pode escrever no canal, na palavra da criança. */
function channelAudience(channel: HubChannelView, isStaff: boolean): string {
  if (channel.postingPolicy !== 'staff_only') return 'Toda a turma'
  return isStaff ? 'Só a equipe escreve' : 'Só leitura'
}

/**
 * O painel "CANAIS": o canal escolhido é a pílula azul cheia, os outros ficam no cinza
 * claro, e o de recados da equipe leva o megafone e o cadeado. Embaixo, o aviso de que
 * o professor acompanha as conversas (a pré-moderação do Clube kids é real).
 */
export function ChannelsPanel({
  channels,
  channel,
  isStaff,
  onSelect,
}: {
  channels: HubChannelView[]
  channel: HubChannelView | null
  isStaff: boolean
  onSelect: (channel: HubChannelView) => void
}) {
  return (
    <nav aria-label="Canais do clube" className="kids-carta self-start p-5 md:p-6 lg:self-stretch">
      <p className="font-extrabold text-muted-foreground text-xs uppercase tracking-[0.12em]">
        Canais
      </p>
      {/* `relative`: o "com novidades" só para leitor de tela é `sr-only` (absoluto), e sem
          um ancestral posicionado DENTRO da fileira que rola ele escapava do recorte e fazia a
          página inteira rolar de lado no celular (full review de 11/09/2026). */}
      <ul className="relative mt-3 flex gap-2 overflow-x-auto lg:flex-col">
        {channels.map((item) => {
          const active = channel?.id === item.id
          const Icon = item.postingPolicy === 'staff_only' ? Megaphone : Hash
          return (
            <li key={item.id} className="shrink-0 lg:shrink">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(item)}
                className={cn(
                  'flex min-h-14 w-full items-center gap-3 rounded-[0.75rem] px-4 py-2 text-left transition-colors',
                  active ? 'kids-marca' : 'bg-background hover:bg-muted',
                )}
              >
                <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold text-[0.9375rem]">
                    {item.name}
                  </span>
                  <span
                    className={cn(
                      'block truncate text-xs',
                      active ? 'kids-marca-suave' : 'text-muted-foreground',
                    )}
                  >
                    {channelAudience(item, isStaff)}
                  </span>
                </span>
                {item.postingPolicy === 'staff_only' ? (
                  <Lock className="size-4 shrink-0 opacity-70" aria-hidden />
                ) : null}
                {item.hasUnread ? (
                  <span className="size-2.5 shrink-0 rounded-full bg-(--sz-hot)">
                    <span className="sr-only">, com novidades</span>
                  </span>
                ) : null}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 flex items-center gap-2.5 rounded-[0.75rem] bg-(--band-menta) px-4 py-3 font-bold text-[0.8125rem]">
        <ShieldCheck className="size-5 shrink-0" aria-hidden />A equipe acompanha todas as
        conversas.
      </p>
    </nav>
  )
}

/**
 * Fechamento do Mural. O botão "Publicar um jogo" só aparece para quem pode abrir o
 * Estúdio livre (a mesma régua do remix: posse do produto e o nível da jornada), para
 * nunca levar a criança a uma tela trancada. Sem ele, a frase explica de onde vêm os
 * jogos sem prometer nada.
 */
export function MuralClosing({
  canPublish,
  canInteract = true,
}: {
  canPublish: boolean
  canInteract?: boolean
}) {
  return (
    <KidsClosingCard
      icon={Rocket}
      title={canInteract ? 'Seu jogo também merece o mural' : 'Inspire-se com os jogos da turma'}
      description={
        !canInteract
          ? 'Explore e jogue as criações da turma. Para publicar, comentar e fazer sua versão, conheça a Comunidade dos Criadores.'
          : canPublish
            ? 'Publique uma criação do Estúdio e a turma inteira vai poder jogar e comentar.'
            : 'Os jogos da turma chegam aqui pelo Estúdio. Jogue, comente e ajude quem criou.'
      }
      action={
        canInteract && canPublish ? (
          <Link
            href="/estudio"
            prefetch={false}
            className="sz-btn-gradient h-[3.125rem] gap-2 px-6 text-base"
          >
            Publicar um jogo
            <ArrowRight className="size-[1.125rem]" aria-hidden />
          </Link>
        ) : undefined
      }
    />
  )
}

/** As cores das pílulas dos combinados, na ordem das faixas. */
const FUNDOS = [
  'bg-(--band-menta)',
  'bg-(--band-ceu)',
  'bg-(--band-lilas)',
  'bg-(--band-amarelo)',
] as const

/** Fechamento do Clube: os combinados de sempre, agora à vista em pílulas. */
export function ClubeClosing() {
  return (
    <KidsClosingCard
      icon={Handshake}
      title="Combinados do clube"
      description="Quatro combinados para o clube ser um lugar bom para todo mundo."
      chips={
        <ul className="grid w-full gap-4 md:grid-cols-2">
          {COMBINADOS.map(({ text, icon: Icon }, i) => (
            <li
              key={text}
              className={cn(
                'flex min-h-[4.5rem] items-center gap-3 rounded-[1.125rem] px-[1.125rem] py-3 font-bold text-[0.9375rem]',
                FUNDOS[i % FUNDOS.length],
              )}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-[0.625rem] bg-card">
                <Icon className="size-5" aria-hidden />
              </span>
              {text}
            </li>
          ))}
        </ul>
      }
    />
  )
}

/**
 * O topo do Mural e do Clube na faixa da proposta visual (redesenho por faixa, 11/12/2026): o
 * título da faixa (com o Ouvir na Faísca e no Explorador), a frase do espaço e, no Mural, os
 * filtros em botões grandes; o sino, os combinados e os avisos da equipe continuam.
 */
export function EspacoTopoDaFaixa({
  faixa,
  space,
  wall,
  sort,
  onSortChange,
  viewerId,
  channelIds,
  onOpenThreadById,
  acao = null,
}: {
  faixa: BandVisual
  space: HubSpaceView
  wall: boolean
  sort: MuralSort
  onSortChange: (sort: MuralSort) => void
  viewerId: string
  channelIds: string[]
  onOpenThreadById: (id: string) => void
  /** O "Mostrar uma criação" (pedido ao adulto) e os pedidos da criança, logo abaixo dos filtros. */
  acao?: ReactNode
}) {
  const frase = space.description || kidsPageCopy(space.audienceBand ?? null).community
  const tam = tamanhoFx(faixa ?? null) ? `fx-botao--${tamanhoFx(faixa ?? null)}` : ''
  return (
    <div className="flex flex-col gap-5">
      {jeitoDeProjeto(faixa ?? null) ? (
        <ConstrutorTopo titulo={space.name} frase={frase} />
      ) : (
        <FaiscaCabecalho titulo={space.name} fala={[space.name, frase]} />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {wall ? (
          space.audienceBand !== 'faisca' ? (
            <div role="group" aria-label="Ordem dos jogos" className="flex flex-wrap gap-2.5">
              {MURAL_SORTS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={sort === option.value}
                  onClick={() => onSortChange(option.value)}
                  className={cn(
                    'fx-botao min-h-12 px-5 text-lg',
                    tam,
                    sort !== option.value && 'fx-botao--branco',
                  )}
                  style={sort === option.value ? corDa('rosa') : undefined}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : null
        ) : (
          <>
            <ClubeActivityBell
              viewerId={viewerId}
              channelIds={channelIds}
              onOpenThread={onOpenThreadById}
            />
            <ClubeCombinados viewerId={viewerId} variant="heroi" />
          </>
        )}
        <ModerationNotices />
      </div>
      {acao}
    </div>
  )
}

/** O fechamento do Mural e do Clube na faixa: um cartão com a frase e, no Mural, o publicar. */
export function EspacoFechamentoDaFaixa({
  faixa,
  wall,
  canPublish,
  canInteract,
  pedidoAoAdulto = false,
}: {
  faixa: BandVisual
  wall: boolean
  canPublish: boolean
  canInteract: boolean
  /** Mostrar passa pelo pedido ao adulto (o botão fica no topo, não aqui). */
  pedidoAoAdulto?: boolean
}) {
  const direto = useEnvioDireto()
  const tam = tamanhoFx(faixa ?? null) ? `fx-botao--${tamanhoFx(faixa ?? null)}` : ''
  if (!wall)
    return (
      <section
        aria-labelledby="clube-combinados-faixa"
        className="fx-carta-plana flex flex-col gap-4 p-5 md:p-6"
      >
        <h2 id="clube-combinados-faixa" className="sz-display text-2xl">
          Combinados do clube
        </h2>
        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
          {COMBINADOS.map(({ text, icon: Icon }) => (
            <li key={text} className="flex items-center gap-3 font-bold text-lg">
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-(--sz-ground-alt)"
              >
                <Icon className="size-5" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </section>
    )
  return (
    <section className="fx-carta-plana flex flex-wrap items-center gap-5 p-5 md:p-6">
      <span
        aria-hidden
        className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#fde7f0] text-[#c8246f]"
      >
        <Rocket className="size-7" />
      </span>
      <div className="min-w-0 flex-[1_1_16rem]">
        <p className="font-black text-xl">
          {canInteract ? 'Seu jogo também merece o mural' : 'Inspire-se com os jogos da turma'}
        </p>
        <p className="font-bold text-(--sz-ink-muted)">
          {canInteract && canPublish && pedidoAoAdulto
            ? direto
              ? 'Toque em Mostrar uma criação, lá em cima, para escolher um jogo e conferir os combinados.'
              : 'Toque em Mostrar uma criação, lá em cima, e peça para um adulto da sua família.'
            : canInteract && canPublish
              ? 'Publique uma criação do Estúdio e a turma vai poder jogar e comentar.'
              : 'Os jogos da turma chegam aqui pelo Estúdio. Jogue e comente.'}
        </p>
      </div>
      {canInteract && canPublish && !pedidoAoAdulto ? (
        <Link
          href="/estudio"
          prefetch={false}
          className={cn('fx-botao', tam)}
          style={corDa('rosa')}
        >
          Publicar um jogo
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      ) : null}
    </section>
  )
}
