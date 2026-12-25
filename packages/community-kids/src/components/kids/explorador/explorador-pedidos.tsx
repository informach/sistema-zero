import type { ActivityAttemptCard } from '@sistemazero/core/activity-attempts'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import {
  type ParaFazerHighlight,
  type ParaFazerState,
  type ParaFazerView,
  paraFazerCount,
  paraFazerDue,
  paraFazerUnread,
} from '@sistemazero/member-shell/lib/para-fazer'
import {
  Check,
  Clock,
  Hourglass,
  Lock,
  type LucideIcon,
  Mail,
  Pause,
  Play,
  Pointer,
  RotateCcw,
  Route,
  School,
  Sparkles,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { corDa, FaiscaBotao, type FaiscaParte, ZappyFala } from '../faisca/faisca-parts'
import { HomeRetry } from '../home/home-retry'
import { KidsMascot } from '../mascot'
import { continueHref, diaDoPrazo, familyHref, schoolHomeHref } from '../para-fazer/enderecos'
import { ExploradorRecado, ExploradorSecao, Ladrilho, LinkComSeta, OuvirRedondo } from './pagina'

/**
 * Os pedidos da escola e da família no jeito do Explorador (proposta de 24/12/2026, pranchas
 * Aprender, ParaFazer e ParaFazerVazio): cada um diz de quem veio, até quando e como está, com as
 * mesmas palavras no Aprender e na página inteira.
 */

type Selo = { texto: string; icone: LucideIcon; classe: string }

const NOVO: Selo = {
  texto: 'Ainda não abriu',
  icone: Clock,
  classe: 'bg-(--sz-ground-alt) text-(--sz-ink)',
}
const COMECOU: Selo = {
  texto: 'Você começou',
  icone: Play,
  classe: 'bg-[#dde7fb] text-[#1343b8]',
}
const ESTADO: Readonly<Record<ParaFazerState, Selo>> = {
  'nao-comecou': NOVO,
  'em-construcao': COMECOU,
  'em-pausa': { ...COMECOU, texto: 'Você parou aqui', icone: Pause },
  aguardando: {
    texto: 'Esperando a resposta',
    icone: Hourglass,
    classe: 'bg-[#fff3c4] text-[#5b3a00]',
  },
}
const NA_ESCOLA: Selo = {
  texto: 'Faça na escola',
  icone: Lock,
  classe: 'bg-(--sz-ground-alt) text-(--sz-ink)',
}
const FEITO: Selo = { texto: 'Feito', icone: Check, classe: 'bg-[#dcf0e4] text-[#005639]' }

export interface Pedido {
  readonly chave: string
  readonly titulo: string
  readonly de: string
  readonly quando: string | null
  readonly parte: FaiscaParte
  readonly icone: LucideIcon
  readonly href: string | null
  readonly selo: Selo
  readonly acao: string
  readonly recados: number
}

/** Um pedido da leitura no que o cartão mostra. */
export function pedidoDe(
  highlight: ParaFazerHighlight,
  courseSlugs: ReadonlyMap<string, string>,
): Pedido {
  if (highlight.kind === 'escola') {
    const { item } = highlight
    const href = schoolHomeHref(item, courseSlugs)
    const dia = item.dueOn ? diaDoPrazo(item.dueOn) : null
    return {
      chave: `escola:${item.activityId}`,
      titulo: item.title,
      de: item.teacherName ? `Da escola · ${item.teacherName}` : 'Da escola',
      quando: dia && item.dueOn ? paraFazerDue(item.dueOn) : null,
      parte: 'inicio',
      icone: School,
      href,
      selo: href ? NOVO : NA_ESCOLA,
      acao: 'Abrir',
      recados: item.unreadMessages,
    }
  }
  if (highlight.kind === 'familia') {
    const { item } = highlight
    return {
      chave: `familia:${item.suggestion.suggestionId}`,
      titulo: activityLearnerTitle(item.suggestion.activityTitle),
      de: 'Da sua família',
      quando: 'quando você quiser',
      parte: 'rosa',
      icone: Users,
      href: familyHref(item),
      selo: ESTADO[item.state],
      acao: item.state === 'nao-comecou' ? 'Abrir' : 'Voltar',
      recados: 0,
    }
  }
  const { item } = highlight
  return {
    chave: `continuar:${item.attempt.attemptId}`,
    titulo: activityLearnerTitle(item.attempt.activityTitle),
    de: 'Você começou',
    quando: null,
    parte: 'aprender',
    icone: Play,
    href: continueHref(item),
    selo: ESTADO[item.state],
    acao: 'Voltar',
    recados: 0,
  }
}

function pedidoFeito(attempt: ActivityAttemptCard): Pedido {
  return {
    chave: `feito:${attempt.attemptId}`,
    titulo: activityLearnerTitle(attempt.activityTitle),
    de: 'Você terminou',
    quando: null,
    parte: 'aprender',
    icone: Check,
    href: `/bibliotecas/tentativa/${encodeURIComponent(attempt.attemptId)}`,
    selo: FEITO,
    acao: 'Rever',
    recados: 0,
  }
}

function SeloDoPedido({ selo }: { selo: Selo }) {
  const Icone = selo.icone
  return (
    <span
      className={cn(
        'inline-flex min-h-10 items-center gap-2 rounded-full px-4 font-black',
        selo.classe,
      )}
    >
      <Icone className="size-5" strokeWidth={2.6} aria-hidden />
      {selo.texto}
    </span>
  )
}

/** Os pedidos no Aprender: até dois lado a lado, com o caminho para todos. */
export function PedidosDoExplorador({
  highlights,
  total,
  courseSlugs,
}: {
  highlights: readonly ParaFazerHighlight[]
  total: number
  courseSlugs: ReadonlyMap<string, string>
}) {
  const pedidos = highlights.slice(0, 2).map((item) => pedidoDe(item, courseSlugs))
  return (
    <ExploradorSecao
      id="aprender-para-fazer"
      titulo="Pedidos para você"
      aoLado={
        <>
          <span className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full bg-[#fff3c4] px-3 font-black text-[#5b3a00] text-lg">
            {total}
            <span className="sr-only">{total === 1 ? ' pedido' : ' pedidos'}</span>
          </span>
          <OuvirRedondo
            rotulo="Ouvir os pedidos"
            textos={[
              'Pedidos para você.',
              ...pedidos.map((pedido) =>
                [`${pedido.de}: ${pedido.titulo}`, pedido.quando].filter(Boolean).join(', '),
              ),
            ]}
          />
        </>
      }
      verMais={{ href: '/atividades', rotulo: 'Ver todos' }}
    >
      <ul className={cn('m-0 grid list-none gap-5 p-0', pedidos.length > 1 && 'lg:grid-cols-2')}>
        {pedidos.map((pedido) => {
          const corpo = (
            <>
              <Ladrilho icone={pedido.icone} cor={pedido.parte} className="size-20 rounded-3xl" />
              <span className="min-w-0 flex-1">
                <span className="block font-black" style={{ color: 'var(--fx-degrau)' }}>
                  {pedido.de}
                </span>
                <span className="sz-display block text-2xl leading-tight [overflow-wrap:anywhere]">
                  {pedido.titulo}
                </span>
                <span className="block font-bold text-(--sz-ink-muted) text-lg first-letter:uppercase">
                  {pedido.href ? (pedido.quando ?? pedido.selo.texto) : pedido.selo.texto}
                </span>
                {pedido.recados ? <RecadoNovo quantos={pedido.recados} /> : null}
              </span>
              <Ladrilho
                icone={pedido.href ? Pointer : Lock}
                cor={pedido.parte}
                className="size-13"
              />
            </>
          )
          const classe = 'fx-carta flex h-full items-center gap-4 p-3.5'
          return (
            <li key={pedido.chave}>
              {pedido.href ? (
                <Link
                  href={pedido.href}
                  prefetch={false}
                  className={classe}
                  style={corDa(pedido.parte)}
                >
                  {corpo}
                </Link>
              ) : (
                <div className={classe} style={corDa(pedido.parte)}>
                  {corpo}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </ExploradorSecao>
  )
}

function RecadoNovo({ quantos }: { quantos: number }) {
  return (
    <span className="mt-1 inline-flex items-center gap-2 font-extrabold text-[#a3281d]">
      <Mail className="size-5" strokeWidth={2.6} aria-hidden />
      {paraFazerUnread(quantos)}
    </span>
  )
}

function Linha({ pedido }: { pedido: Pedido }) {
  return (
    <li className="fx-carta flex flex-wrap items-center gap-x-5 gap-y-3 p-4 md:pr-5">
      <Ladrilho icone={pedido.icone} cor={pedido.parte} className="size-20 rounded-3xl" />
      <div className="min-w-0 flex-[1_1_14rem]">
        <h3 className="sz-display m-0 text-[1.625rem] leading-tight [overflow-wrap:anywhere]">
          {pedido.titulo}
        </h3>
        <p className="m-0 font-bold text-(--sz-ink-muted) text-lg">
          {[pedido.de, pedido.quando].filter(Boolean).join(' · ')}
        </p>
        {pedido.recados ? <RecadoNovo quantos={pedido.recados} /> : null}
      </div>
      <SeloDoPedido selo={pedido.selo} />
      <OuvirRedondo
        rotulo={`Ouvir: ${pedido.titulo}`}
        textos={[pedido.titulo, pedido.quando ?? '', pedido.selo.texto]}
      />
      {pedido.href ? (
        <FaiscaBotao
          href={pedido.href}
          branco
          className="fx-botao--ex text-(--sz-ink)! max-sm:flex-auto"
          icone={
            pedido.acao === 'Rever' ? (
              <RotateCcw className="size-6" strokeWidth={2.4} aria-hidden />
            ) : (
              <Pointer className="size-6" strokeWidth={2.4} aria-hidden />
            )
          }
        >
          {pedido.acao}
          <span className="sr-only">: {pedido.titulo}</span>
        </FaiscaBotao>
      ) : null}
    </li>
  )
}

function Grupo({
  id,
  titulo,
  icone,
  cor,
  children,
}: {
  id: string
  titulo: string
  icone: LucideIcon
  cor: FaiscaParte
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex items-center gap-3.5">
        <Ladrilho icone={icone} cor={cor} />
        <h2 id={id} className="sz-display m-0 text-3xl">
          {titulo}
        </h2>
      </div>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">{children}</ul>
    </section>
  )
}

/** A página "Pedidos para você" (a `/atividades`): da escola, da família, o começado e o feito. */
export function ParaFazerDoExplorador({
  view,
  courseSlugs,
}: {
  view: ParaFazerView
  courseSlugs: ReadonlyMap<string, string>
}) {
  const escola = (view.school ?? []).map((item) => pedidoDe({ kind: 'escola', item }, courseSlugs))
  const familia = (view.family ?? []).map((item) =>
    pedidoDe({ kind: 'familia', item }, courseSlugs),
  )
  const comecou = (view.continuing ?? []).map((item) =>
    pedidoDe({ kind: 'continuar', item }, courseSlugs),
  )
  const feitos = (view.done ?? []).map(pedidoFeito)
  const pendentes = paraFazerCount(view)
  return (
    <div className="flex flex-col gap-8">
      {pendentes > 1 ? (
        <ZappyFala
          texto="Você escolhe por qual começar. Um de cada vez!"
          className="max-w-[50rem]"
        />
      ) : null}
      {view.partial ? (
        <div role="status" className="fx-carta flex flex-wrap items-center gap-5 p-5">
          <KidsMascot expression="thinking" className="size-20 shrink-0" />
          <p className="m-0 min-w-0 flex-[1_1_14rem] font-black text-xl">
            Uma parte dos pedidos não veio agora.
          </p>
          <OuvirRedondo textos={['Uma parte dos pedidos não veio agora.', 'Tente de novo.']} />
          <HomeRetry className="fx-botao fx-botao--ex" />
        </div>
      ) : pendentes === 0 ? (
        <ExploradorRecado
          id="para-fazer-vazio"
          pose="happy"
          titulo="Nada para fazer agora."
          texto="Quando a escola ou a sua família pedir algo, aparece aqui."
        >
          <FaiscaBotao
            href="/trilhas"
            amarelo
            className="fx-botao--ex"
            icone={<Route className="size-6" strokeWidth={2.4} aria-hidden />}
          >
            Ver as trilhas
          </FaiscaBotao>
          <FaiscaBotao
            href="/criar"
            branco
            className="fx-botao--ex text-(--sz-ink)!"
            icone={<Sparkles className="size-6" strokeWidth={2.4} aria-hidden />}
          >
            Criar do meu jeito
          </FaiscaBotao>
        </ExploradorRecado>
      ) : null}
      {escola.length ? (
        <Grupo id="para-fazer-escola" titulo="Da escola" icone={School} cor="inicio">
          {escola.map((pedido) => (
            <Linha key={pedido.chave} pedido={pedido} />
          ))}
        </Grupo>
      ) : null}
      {familia.length ? (
        <Grupo id="para-fazer-familia" titulo="Da sua família" icone={Users} cor="rosa">
          {familia.map((pedido) => (
            <Linha key={pedido.chave} pedido={pedido} />
          ))}
        </Grupo>
      ) : null}
      {comecou.length ? (
        <Grupo id="para-fazer-continuar" titulo="Você começou" icone={Play} cor="criar">
          {comecou.map((pedido) => (
            <Linha key={pedido.chave} pedido={pedido} />
          ))}
        </Grupo>
      ) : null}
      {feitos.length ? (
        <Grupo id="para-fazer-feito" titulo="Você já fez" icone={Check} cor="aprender">
          {feitos.map((pedido) => (
            <Linha key={pedido.chave} pedido={pedido} />
          ))}
        </Grupo>
      ) : null}
      {pendentes === 0 && !view.partial ? null : (
        <LinkComSeta href="/trilhas" rotulo="Ver as trilhas" className="w-fit" />
      )}
    </div>
  )
}
