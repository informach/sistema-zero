'use client'

import { BotaoDoExplorador } from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import {
  type LearnerCatalogView,
  type LearnerMeeting,
  LiveCatalog,
} from '@sistemazero/member-shell/components/live/live-catalog'
import {
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  DoorOpen,
  House,
  Play,
  RefreshCw,
  X,
} from 'lucide-react'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { cn } from '@/lib/cn'
import { corDa, FaiscaBotao, ZappyFala } from '../../faisca/faisca-parts'
import { ExploradorRecado, ExploradorSecao, Ladrilho, OuvirRedondo } from '../pagina'
import { Pilula } from './pecas'

/** Os que ainda vão acontecer (ou estão acontecendo). */
const ADIANTE = new Set<LearnerMeeting['state']>(['live', 'soon', 'today', 'upcoming'])

/** Oficinas ao vivo do Explorador (pranchas Oficinas e OficinasVazio). */
export function OficinasDoExplorador() {
  return (
    <>
      <AltoDaPagina
        titulo="Oficinas ao vivo"
        fala={['Oficinas ao vivo', 'Crie junto com a turma.']}
        voltar={voltarPara('/')}
      />
      <LiveCatalog renderLearner={(agenda) => <Agenda agenda={agenda} />} />
    </>
  )
}

export function Agenda({ agenda }: { agenda: LearnerCatalogView }) {
  const { meetings } = agenda
  if (!meetings)
    return agenda.error ? (
      <ExploradorRecado
        id="oficinas-falharam"
        pose="thinking"
        titulo="As oficinas não vieram agora."
        texto="Os seus encontros continuam marcados."
      >
        <BotaoDoExplorador cor="amarelo" icone={RefreshCw} onClick={agenda.reload}>
          Tentar de novo
        </BotaoDoExplorador>
      </ExploradorRecado>
    ) : (
      <EsperaDaFaixa ferramenta="oficina" lugar="parte" frase="Buscando as oficinas" />
    )
  if (!meetings.length)
    return (
      <ExploradorRecado
        id="oficinas-vazio"
        icone={
          <img
            src="/ilustra/explorador/helena.webp"
            alt=""
            className="aspect-square w-full max-w-72 justify-self-center rounded-3xl bg-[#f7deea] object-contain object-bottom max-md:max-w-52"
          />
        }
        titulo="Nenhuma oficina por enquanto."
        texto="Quando a professora Helena marcar um encontro para você, ele aparece aqui."
      >
        <FaiscaBotao
          href="/"
          amarelo
          className="fx-botao--ex"
          icone={<House className="size-6" strokeWidth={2.6} aria-hidden />}
        >
          Voltar para o Início
        </FaiscaBotao>
      </ExploradorRecado>
    )
  const proximo = meetings.find((item) => ADIANTE.has(item.state)) ?? null
  return (
    <>
      {proximo ? <Proximo encontro={proximo} /> : null}
      <ExploradorSecao id="oficinas-encontros" titulo="Os encontros">
        <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {meetings.map((item) => (
            <li key={item.id}>
              <Encontro encontro={item} atual={item.id === proximo?.id} />
            </li>
          ))}
        </ol>
        {agenda.error ? (
          <p role="alert" className="m-0 font-extrabold text-lg">
            Não veio tudo agora. Tente de novo.
          </p>
        ) : null}
        {agenda.hasMore ? (
          <div className="flex justify-center">
            <BotaoDoExplorador
              icone={ChevronDown}
              disabled={agenda.loadingMore}
              onClick={agenda.loadMore}
            >
              Ver mais
            </BotaoDoExplorador>
          </div>
        ) : null}
      </ExploradorSecao>
      <ZappyFala texto="Vai entrar com vídeo? Chame um adulto para ajudar!" pose="happy" />
    </>
  )
}

/** O próximo encontro, na cor da oficina. "Entrar na sala" só quando a sala abre. */
function Proximo({ encontro }: { encontro: LearnerMeeting }) {
  const aberta = encontro.state === 'live' || encontro.state === 'soon'
  const Icone = aberta ? DoorOpen : CalendarDays
  const quando = encontro.state === 'live' ? 'Ao vivo agora' : encontro.when
  return (
    <section
      aria-labelledby="proxima-oficina"
      className="fx-hero flex flex-col-reverse overflow-hidden md:grid md:grid-cols-[1.1fr_1fr] md:items-stretch"
      style={corDa('rosa')}
    >
      <div className="flex min-w-0 flex-col items-start justify-center gap-4 p-5 md:gap-4.5 md:p-8.5">
        <Pilula icone={Clock} className="text-[#8f1a50]">
          {quando}
        </Pilula>
        <h2
          id="proxima-oficina"
          className="sz-display m-0 text-3xl leading-tight [overflow-wrap:anywhere] md:text-[2.75rem]"
        >
          {encontro.title}
        </h2>
        <p className="m-0 font-extrabold text-xl">
          {encontro.teacher ? `Com ${encontro.teacher} e a turma.` : 'Com a equipe e a turma.'}
        </p>
        <div className="flex flex-wrap items-center gap-3.5">
          {/* Navegação completa: a sala libera a câmera pelos cabeçalhos dela. */}
          <a href={encontro.href} className="fx-botao fx-botao--ex fx-botao--g fx-botao--amarelo">
            <Icone className="size-7" strokeWidth={2.6} aria-hidden />
            {aberta ? 'Entrar na sala' : 'Ver o encontro'}
          </a>
          <OuvirRedondo
            textos={[
              aberta
                ? 'A sala está abrindo. Chame um adulto e toque em Entrar na sala.'
                : 'Este é o seu próximo encontro.',
            ]}
          />
        </div>
      </div>
      <img
        src="/ilustra/explorador/helena.webp"
        alt=""
        className="h-52 w-full bg-[#f7deea] object-contain object-bottom md:h-full md:max-h-[22.5rem]"
      />
    </section>
  )
}

const SITUACAO: Record<LearnerMeeting['state'], string> = {
  live: 'Ao vivo agora',
  soon: 'A sala está abrindo',
  today: 'É hoje',
  upcoming: 'Marcado',
  ended: 'Já foi',
  cancelled: 'Cancelado',
  expired: 'Já fechou',
}

function Encontro({ encontro, atual }: { encontro: LearnerMeeting; atual: boolean }) {
  const { state } = encontro
  const foi = state === 'ended' || state === 'expired'
  const abre = state !== 'cancelled' && state !== 'expired'
  const corpo = (
    <>
      <Ladrilho
        icone={state === 'cancelled' ? X : foi ? Check : CalendarDays}
        cor={foi ? 'aprender' : atual ? 'ajuda' : '#6b7890'}
        className="size-13"
      />
      <span className="font-black text-(--sz-ink-muted) text-[1.0625rem]">
        {encontro.day} · {SITUACAO[state]}
      </span>
      <span className="sz-display text-[1.4375rem] leading-tight [overflow-wrap:anywhere]">
        {encontro.title}
      </span>
      {state === 'ended' && encontro.recordingPublished ? (
        <span className="mt-auto inline-flex items-center gap-2 font-black text-(--sz-action-step) text-lg">
          <Play className="size-5" strokeWidth={3} aria-hidden />
          Ver de novo
        </span>
      ) : null}
    </>
  )
  const classe = cn(
    'fx-carta flex h-full min-w-0 flex-col gap-3 p-5',
    atual && 'shadow-[0_0_0_4px_var(--sz-yellow),0_6px_0_4px_#b98100]',
  )
  return abre ? (
    <a href={encontro.href} className={classe}>
      {corpo}
    </a>
  ) : (
    <span className={classe}>{corpo}</span>
  )
}
