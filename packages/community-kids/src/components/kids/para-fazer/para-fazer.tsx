import type { SchoolLearnerHomeActivityView } from '@sistemazero/core/institutions'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  PARA_FAZER_STATE_LABELS,
  type ParaFazerContinueItem,
  type ParaFazerFamilyItem,
  type ParaFazerHighlight,
  type ParaFazerState,
  type ParaFazerView,
  paraFazerCount,
  paraFazerDue,
  paraFazerHighlights,
  paraFazerUnread,
} from '@sistemazero/member-shell/lib/para-fazer'
import {
  CalendarDays,
  ChevronRight,
  Clock,
  GraduationCap,
  House,
  Info,
  Lock,
  Mail,
  Pause,
  Play,
  Pointer,
  Route,
} from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { type BandVisual, tamanhoFx } from '@/lib/band-visual'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'

/**
 * O jeito da faixa para o "Para fazer" (Marco B, prancha XX-2): a família de carta e botão da
 * faixa (`fx-*` da Faísca ao Inventor, `aq-*` no Arquiteto, as peças do Kids no Visionário e no
 * Realizador). É a mesma régua do `estilosDaFaixa` dos Recados.
 */
export type ParaFazerLook =
  | { readonly kind: 'faixa'; readonly visual: BandVisual }
  | { readonly kind: 'arquiteto' }
  | { readonly kind: 'kids' }

function estilos(look: ParaFazerLook) {
  if (look.kind === 'faixa') {
    const tam = tamanhoFx(look.visual) ? ` fx-botao--${tamanhoFx(look.visual)}` : ''
    return {
      carta: 'fx-carta flex flex-col gap-3 p-5',
      botao: `fx-botao${tam} w-fit min-h-12 px-5 text-lg`,
      botaoCor: (parte: FaiscaParte) => corDa(parte),
      titulo: 'sz-display text-2xl',
    }
  }
  if (look.kind === 'arquiteto')
    return {
      carta: 'aq-carta flex flex-col gap-3 p-5',
      botao: 'aq-botao w-fit',
      botaoCor: (_parte: FaiscaParte): CSSProperties | undefined => undefined,
      titulo: 'sz-display text-[1.3125rem]',
    }
  return {
    carta: 'kids-carta flex flex-col gap-3 rounded-[1.25rem] p-5',
    botao: 'sz-btn-gradient inline-flex h-11 w-fit items-center gap-2 px-5 text-base',
    botaoCor: (_parte: FaiscaParte): CSSProperties | undefined => undefined,
    titulo: 'sz-display text-xl',
  }
}

/** As palavras que mudam no Realizador (18+): "Da turma" e "Fazer em sala". */
function palavras(adulto: boolean) {
  return adulto
    ? { escola: 'Da turma', escolaSelo: 'Da turma', naSala: 'Fazer em sala' }
    : { escola: 'Da escola', escolaSelo: 'Da escola', naSala: 'Fazer na escola' }
}

/** Para onde a atividade da escola abre em casa (só a que a professora deixou continuar). */
export function schoolHomeHref(
  activity: SchoolLearnerHomeActivityView,
  courseSlugs: ReadonlyMap<string, string>,
): string | null {
  if (!activity.mayContinueAtHome) return null
  if (activity.kind === 'biblioteca_atividade') {
    const query = new URLSearchParams({
      revisao: activity.contentRevisionId,
      biblioteca: activity.parentId,
    })
    return `/bibliotecas/atividade/${encodeURIComponent(activity.contentId)}?${query}`
  }
  const slug = courseSlugs.get(activity.parentId)
  return slug
    ? `/cursos/${encodeURIComponent(slug)}/aulas/${encodeURIComponent(activity.contentId)}`
    : null
}

/** Para onde a sugestão da família leva: a tentativa aberta ou a ficha da revisão sugerida. */
export function familyHref(item: ParaFazerFamilyItem): string {
  const { suggestion } = item
  if (suggestion.attempt && item.state !== 'nao-comecou')
    return `/bibliotecas/tentativa/${encodeURIComponent(suggestion.attempt.attemptId)}`
  const query = new URLSearchParams({
    revisao: suggestion.revisionId,
    biblioteca: suggestion.libraryId,
  })
  if (suggestion.variantId) query.set('variante', suggestion.variantId)
  return `/bibliotecas/atividade/${encodeURIComponent(suggestion.activityId)}?${query}`
}

export function continueHref(item: ParaFazerContinueItem): string {
  return `/bibliotecas/tentativa/${encodeURIComponent(item.attempt.attemptId)}`
}

function Selo({ cor, children }: { cor: string; children: ReactNode }) {
  return (
    <span className="font-black text-xs uppercase tracking-[0.08em]" style={{ color: cor }}>
      {children}
    </span>
  )
}

function Icone({ cor, children }: { cor: string; children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="grid size-11 shrink-0 place-items-center rounded-xl text-white"
      style={{ background: cor }}
    >
      {children}
    </span>
  )
}

function Estado({ children }: { children: ReactNode }) {
  return (
    <span className="w-fit rounded-full bg-[#eef3ff] px-3 py-1 font-extrabold text-[#1b3f9e] text-sm">
      {children}
    </span>
  )
}

function CartaoEscola({
  activity,
  href,
  look,
  adulto,
}: {
  activity: SchoolLearnerHomeActivityView
  href: string | null
  look: ParaFazerLook
  adulto: boolean
}) {
  const estilo = estilos(look)
  const p = palavras(adulto)
  const unread = paraFazerUnread(activity.unreadMessages)
  const naSala = !activity.mayContinueAtHome
  const quem = [activity.className, activity.teacherName].filter(Boolean).join(' · ')
  return (
    <li className={`${estilo.carta} ${naSala ? 'opacity-90' : ''}`}>
      <div className="flex items-start gap-3">
        <Icone cor={naSala ? '#7b879e' : '#1b5cf3'}>
          {naSala ? <Lock className="size-6" /> : <GraduationCap className="size-6" />}
        </Icone>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Selo cor={naSala ? '#5f6d89' : '#1b5cf3'}>{p.escolaSelo}</Selo>
          <span className="font-black text-lg leading-tight">{activity.title}</span>
          {quem ? <span className="font-bold text-(--sz-ink-muted) text-sm">{quem}</span> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {activity.dueOn ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff3c4] px-3 py-1 font-extrabold text-[#7a4100] text-sm">
            <Clock className="size-4" aria-hidden />
            {paraFazerDue(activity.dueOn)}
          </span>
        ) : null}
        {unread ? (
          <span className="inline-flex items-center gap-2 font-extrabold text-[#b3261e] text-sm">
            <span aria-hidden className="size-2.5 rounded-full bg-[#d93025]" />
            {unread}
          </span>
        ) : null}
      </div>
      {naSala ? (
        <>
          <span className="inline-flex items-center gap-1.5 font-extrabold text-[#5f6d89] text-sm">
            <Lock className="size-4" aria-hidden />
            {p.naSala}
          </span>
          <p className="m-0 font-bold text-(--sz-ink-muted) text-sm">
            {adulto
              ? 'Esta atividade é feita em sala, com a turma.'
              : 'Esta atividade é feita na sala, com a turma.'}
          </p>
        </>
      ) : href ? (
        <Link
          href={href}
          prefetch={false}
          className={estilo.botao}
          style={estilo.botaoCor('inicio')}
          aria-label={`Começar: ${activity.title}`}
        >
          <Play className="size-4" fill="currentColor" aria-hidden />
          Começar
        </Link>
      ) : (
        <p className="m-0 font-bold text-(--sz-ink-muted) text-sm">
          Abra pelo curso na escola: esta aula ainda não abre aqui.
        </p>
      )}
    </li>
  )
}

function CartaoFamilia({ item, look }: { item: ParaFazerFamilyItem; look: ParaFazerLook }) {
  const estilo = estilos(look)
  const comecou = item.state !== 'nao-comecou'
  return (
    <li className={estilo.carta}>
      <div className="flex items-start gap-3">
        <Icone cor="#c8246f">
          <House className="size-6" />
        </Icone>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Selo cor="#c8246f">Sugestão da família</Selo>
          <span className="font-black text-lg leading-tight">{item.suggestion.activityTitle}</span>
        </div>
      </div>
      <Estado>{PARA_FAZER_STATE_LABELS[item.state]}</Estado>
      <Link
        href={familyHref(item)}
        prefetch={false}
        className={estilo.botao}
        style={estilo.botaoCor('inicio')}
      >
        <Play className="size-4" fill="currentColor" aria-hidden />
        {comecou ? 'Continuar' : 'Começar'}
      </Link>
    </li>
  )
}

function CartaoContinuar({ item, look }: { item: ParaFazerContinueItem; look: ParaFazerLook }) {
  const estilo = estilos(look)
  return (
    <li className={estilo.carta}>
      <div className="flex items-start gap-3">
        <Icone cor="#0b7a54">
          <Play className="size-6" fill="currentColor" />
        </Icone>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Selo cor="#0b7a54">Continuar</Selo>
          <span className="font-black text-lg leading-tight">{item.attempt.activityTitle}</span>
        </div>
      </div>
      <Estado>{PARA_FAZER_STATE_LABELS[item.state]}</Estado>
      <Link
        href={continueHref(item)}
        prefetch={false}
        className={estilo.botao}
        style={estilo.botaoCor('aprender')}
      >
        <Play className="size-4" fill="currentColor" aria-hidden />
        Continuar
      </Link>
    </li>
  )
}

function Secao({
  id,
  titulo,
  cor,
  icone,
  look,
  children,
}: {
  id: string
  titulo: string
  cor: string
  icone: ReactNode
  look: ParaFazerLook
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className={`flex items-center gap-3 ${estilos(look).titulo}`}>
        <Icone cor={cor}>{icone}</Icone>
        {titulo}
      </h2>
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">{children}</ul>
    </section>
  )
}

/**
 * A página "Para fazer" (Marco B, a `/atividades` de casa, prancha XX-2): Da escola (no Realizador,
 * "Da turma"), Da família (nunca no Realizador) e Continuar, só com o que está pendente. Sem nada,
 * o estado vazio leva às trilhas. A parte que não carregou diz isso, nunca vira lista vazia.
 */
export function ParaFazerPagina({
  view,
  look,
  adulto,
  courseSlugs,
}: {
  view: ParaFazerView
  look: ParaFazerLook
  /** O Realizador (18+): "Da turma", sem "Da família". */
  adulto: boolean
  courseSlugs: ReadonlyMap<string, string>
}) {
  const p = palavras(adulto)
  const estilo = estilos(look)
  const vazio = paraFazerCount(view) === 0 && !view.partial
  return (
    <div className="flex flex-col gap-8">
      {view.school?.length ? (
        <Secao
          id="para-fazer-escola"
          titulo={p.escola}
          cor="#1b5cf3"
          icone={<GraduationCap className="size-6" />}
          look={look}
        >
          {view.school.map((activity) => (
            <CartaoEscola
              key={activity.activityId}
              activity={activity}
              href={schoolHomeHref(activity, courseSlugs)}
              look={look}
              adulto={adulto}
            />
          ))}
        </Secao>
      ) : null}
      {!adulto && view.family?.length ? (
        <Secao
          id="para-fazer-familia"
          titulo="Da família"
          cor="#c8246f"
          icone={<House className="size-6" />}
          look={look}
        >
          {view.family.map((item) => (
            <CartaoFamilia key={item.suggestion.suggestionId} item={item} look={look} />
          ))}
        </Secao>
      ) : null}
      {view.continuing?.length ? (
        <Secao
          id="para-fazer-continuar"
          titulo="Continuar"
          cor="#0b7a54"
          icone={<Play className="size-6" fill="currentColor" />}
          look={look}
        >
          {view.continuing.map((item) => (
            <CartaoContinuar key={item.attempt.attemptId} item={item} look={look} />
          ))}
        </Secao>
      ) : null}
      {vazio ? (
        <section className={`${estilo.carta} items-start`} aria-labelledby="para-fazer-vazio">
          <h2 id="para-fazer-vazio" className={estilo.titulo}>
            Nada para fazer agora
          </h2>
          <p className="m-0 font-bold text-(--sz-ink-muted)">
            {adulto
              ? 'Quando a turma tiver uma atividade, ela aparece aqui. Enquanto isso, siga uma trilha.'
              : 'Quando a escola ou a família pedirem uma atividade, ela aparece aqui. Enquanto isso, escolha uma trilha.'}
          </p>
          <Link
            href="/trilhas"
            prefetch={false}
            className={estilo.botao}
            style={estilo.botaoCor('aprender')}
          >
            <Route className="size-4" aria-hidden />
            Ver as trilhas
          </Link>
        </section>
      ) : null}
      {view.partial ? (
        <p role="status" className="rounded-2xl bg-(--band-creme) px-4 py-3 font-bold">
          Uma parte do Para fazer não carregou agora. Tente abrir de novo daqui a pouco.
        </p>
      ) : null}
      {view.school?.length ? (
        <aside className="flex items-start gap-3 rounded-2xl bg-white/70 p-4 shadow-[0_0_0_1px_var(--sz-line)]">
          <Info className="mt-0.5 size-5 shrink-0 text-(--sz-action)" aria-hidden />
          <p className="m-0 text-sm">
            <b className="block">Cada coisa no seu lugar</b>
            {adulto
              ? 'O que é da turma volta para a turma. O que você cria por conta própria é só seu.'
              : 'O que é da escola volta para a escola. O que você cria por conta própria em casa é só seu e da sua família.'}
          </p>
        </aside>
      ) : null}
    </div>
  )
}

/**
 * O destaque "Para fazer" do topo do Aprender (Marco B; posto no Aprender no Marco C, C1): até 3
 * cartões, os mesmos da página (Da escola, Sugestão da família, Continuar, prancha XX-1), e "Ver
 * tudo". Só aparece quando há alguma coisa (sem nada, `null`).
 */
export function ParaFazerDestaque({
  view,
  look,
  adulto,
  courseSlugs,
}: {
  view: ParaFazerView
  look: ParaFazerLook
  adulto: boolean
  courseSlugs: ReadonlyMap<string, string>
}) {
  const highlights = paraFazerHighlights(adulto ? { ...view, family: null } : view, 3)
  if (highlights.length === 0) return null
  if (look.kind === 'faixa' && look.visual === 'faisca')
    return (
      <PedidosFaisca
        highlights={highlights}
        total={paraFazerCount(view)}
        courseSlugs={courseSlugs}
      />
    )
  const estilo = estilos(look)
  return (
    <section aria-labelledby="aprender-para-fazer" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="aprender-para-fazer" className={estilo.titulo}>
          Para fazer
        </h2>
        <Link
          href="/atividades"
          prefetch={false}
          className="inline-flex min-h-11 items-center font-black text-(--sz-action) text-sm uppercase tracking-[0.06em]"
        >
          Ver tudo
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
        {highlights.map((highlight) =>
          highlight.kind === 'escola' ? (
            <CartaoEscola
              key={`escola:${highlight.item.activityId}`}
              activity={highlight.item}
              href={schoolHomeHref(highlight.item, courseSlugs)}
              look={look}
              adulto={adulto}
            />
          ) : highlight.kind === 'familia' ? (
            <CartaoFamilia
              key={`familia:${highlight.item.suggestion.suggestionId}`}
              item={highlight.item}
              look={look}
            />
          ) : (
            <CartaoContinuar
              key={`continuar:${highlight.item.attempt.attemptId}`}
              item={highlight.item}
              look={look}
            />
          ),
        )}
      </ul>
    </section>
  )
}

const DIA_DA_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' })

/** O dia do prazo, curto, para o selo da Faísca ("sexta"). */
export function diaDoPrazo(dueOn: string): string | null {
  const date = new Date(`${dueOn}T12:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return null
  return DIA_DA_SEMANA.format(date).replace('-feira', '')
}

/** O andamento em uma palavra, para quem tem 5 anos. */
export const ESTADO_CURTO: Readonly<Record<ParaFazerState, string>> = {
  'nao-comecou': 'Novo',
  'em-construcao': 'Parou aqui',
  'em-pausa': 'Parou aqui',
  aguardando: 'Esperando',
}

interface PedidoFaisca {
  readonly chave: string
  readonly href: string | null
  readonly rotulo: string
  readonly titulo: string
  readonly cor: string
  readonly degrau: string
  readonly tinta: string
  readonly icone: ReactNode
  readonly prazo: string | null
  readonly recados: number
  readonly estado: { readonly texto: string; readonly fundo: string; readonly cor: string } | null
}

function pedidoFaisca(
  highlight: ParaFazerHighlight,
  courseSlugs: ReadonlyMap<string, string>,
): PedidoFaisca {
  if (highlight.kind === 'escola') {
    const activity = highlight.item
    const href = schoolHomeHref(activity, courseSlugs)
    return {
      chave: `escola:${activity.activityId}`,
      href,
      rotulo: 'Escola',
      titulo: activity.title,
      cor: href ? '#1b5cf3' : '#7b879e',
      degrau: href ? '#1343b8' : '#5f6d89',
      tinta: href ? '#1343b8' : '#4f5b73',
      icone: href ? (
        <GraduationCap className="size-7 lg:size-8" strokeWidth={2.2} />
      ) : (
        <Lock className="size-7 lg:size-8" strokeWidth={2.2} />
      ),
      prazo: activity.dueOn ? diaDoPrazo(activity.dueOn) : null,
      recados: activity.unreadMessages,
      estado: href ? null : { texto: 'Na escola', fundo: '#eef1f6', cor: '#4f5b73' },
    }
  }
  if (highlight.kind === 'familia') {
    const item = highlight.item
    return {
      chave: `familia:${item.suggestion.suggestionId}`,
      href: familyHref(item),
      rotulo: 'Família',
      titulo: item.suggestion.activityTitle,
      cor: '#c8246f',
      degrau: '#8e1650',
      tinta: '#a01a58',
      icone: <House className="size-7 lg:size-8" strokeWidth={2.2} />,
      prazo: null,
      recados: 0,
      estado: { texto: ESTADO_CURTO[item.state], fundo: '#fde4ef', cor: '#8e1650' },
    }
  }
  const item = highlight.item
  return {
    chave: `continuar:${item.attempt.attemptId}`,
    href: continueHref(item),
    rotulo: 'Você começou',
    titulo: item.attempt.activityTitle,
    cor: '#0b7a54',
    degrau: '#005639',
    tinta: '#0b6a49',
    icone: <Pause className="size-7 lg:size-[1.875rem]" fill="currentColor" strokeWidth={0} />,
    prazo: null,
    recados: 0,
    estado: { texto: ESTADO_CURTO[item.state], fundo: '#dff3ea', cor: '#005639' },
  }
}

/** O que o Ouvir da seção diz de cada pedido. */
function falaDoPedido(pedido: PedidoFaisca): string {
  const prazo = pedido.prazo ? `, até ${pedido.prazo}` : ''
  return `${pedido.rotulo}: ${pedido.titulo}${prazo}.`
}

function SeloRecados({ quantos }: { quantos: number }) {
  return (
    <span
      role="img"
      aria-label={paraFazerUnread(quantos) ?? ''}
      className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[#eef3ff] text-[#1343b8]"
    >
      <Mail className="size-5" strokeWidth={2.4} aria-hidden />
      <span
        aria-hidden
        className="absolute -top-1.5 -right-1.5 grid size-[1.375rem] place-items-center rounded-full bg-[#d93025] font-black text-[0.8125rem] text-white"
      >
        {quantos > 9 ? '9+' : quantos}
      </span>
    </span>
  )
}

/** Um pedido: linha no celular, cartão no computador. O cartão inteiro é o link. */
function PedidoFaiscaCartao({ pedido }: { pedido: PedidoFaisca }) {
  const tile = (
    <span
      aria-hidden
      className="grid size-[3.25rem] shrink-0 place-items-center rounded-2xl text-white lg:size-[3.75rem] lg:rounded-[1.125rem]"
      style={{ background: pedido.cor, boxShadow: `0 4px 0 ${pedido.degrau}` }}
    >
      {pedido.icone}
    </span>
  )
  const corpo = (
    <>
      {/* Celular: a linha com o rótulo, o nome e a seta. */}
      <span className="flex min-h-[3.75rem] items-center gap-3.5 lg:hidden">
        {tile}
        <span className="min-w-0 flex-1">
          <span className="block font-black text-[0.9375rem]" style={{ color: pedido.tinta }}>
            {pedido.rotulo}
            {pedido.prazo ? ` · até ${pedido.prazo}` : ''}
            {pedido.estado && pedido.rotulo === 'Escola' ? ` · ${pedido.estado.texto}` : ''}
          </span>
          <span className="sz-display block text-[1.375rem] leading-[1.15] break-words hyphens-auto">
            {pedido.titulo}
          </span>
        </span>
        {pedido.recados > 0 ? <SeloRecados quantos={pedido.recados} /> : null}
        {pedido.href ? (
          <ChevronRight
            className="size-[1.625rem] shrink-0"
            style={{ color: pedido.cor }}
            strokeWidth={3}
            aria-hidden
          />
        ) : null}
      </span>
      {/* Computador: o cartão com o ladrilho, o nome grande, os selos e a mãozinha. */}
      <span className="hidden h-full flex-col gap-3.5 lg:flex">
        <span className="flex items-center gap-3">
          {tile}
          <span className="font-black text-xl" style={{ color: pedido.tinta }}>
            {pedido.rotulo}
          </span>
        </span>
        <span className="sz-display text-[1.75rem] leading-[1.15] break-words hyphens-auto">
          {pedido.titulo}
        </span>
        <span className="mt-auto flex flex-wrap items-center gap-2.5">
          {pedido.prazo ? (
            <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#fff3c4] px-3.5 font-black text-[#6b3a00] text-lg">
              <CalendarDays className="size-5" strokeWidth={2.4} aria-hidden />
              {pedido.prazo}
            </span>
          ) : null}
          {pedido.recados > 0 ? <SeloRecados quantos={pedido.recados} /> : null}
          {pedido.estado ? (
            <span
              className="inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 font-black text-lg"
              style={{ background: pedido.estado.fundo, color: pedido.estado.cor }}
            >
              {pedido.href ? null : <Lock className="size-5" strokeWidth={2.4} aria-hidden />}
              {pedido.estado.texto}
            </span>
          ) : null}
          {pedido.href ? (
            <span
              aria-hidden
              className="ml-auto grid size-14 shrink-0 place-items-center rounded-[1.125rem] bg-white shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]"
              style={{ color: pedido.cor }}
            >
              <Pointer className="size-7" strokeWidth={2.3} />
            </span>
          ) : null}
        </span>
      </span>
    </>
  )
  const classe =
    'flex h-full flex-col rounded-[1.375rem] bg-white px-3.5 py-3 shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)] lg:rounded-[1.75rem] lg:p-[1.375rem]'
  return (
    <li className="flex">
      {pedido.href ? (
        <Link href={pedido.href} prefetch={false} className={`${classe} w-full`}>
          {corpo}
        </Link>
      ) : (
        <div className={`${classe} w-full opacity-90`}>{corpo}</div>
      )}
    </li>
  )
}

/**
 * "Pedidos para você" no Aprender da Faísca (canvas de 15/12/2026): até 3, a escola com prazo
 * primeiro. O cartão inteiro é o link; o prazo e o recado viram selos com ícone; um Ouvir só para
 * a seção. No celular são linhas e o "Ver todos" vai para baixo.
 */
function PedidosFaisca({
  highlights,
  total,
  courseSlugs,
}: {
  highlights: readonly ParaFazerHighlight[]
  total: number
  courseSlugs: ReadonlyMap<string, string>
}) {
  const pedidos = highlights.map((highlight) => pedidoFaisca(highlight, courseSlugs))
  return (
    <section
      aria-labelledby="aprender-para-fazer"
      className="flex flex-col gap-3 lg:gap-[1.125rem]"
    >
      <div className="flex items-center gap-2.5 lg:gap-3.5">
        <h2
          id="aprender-para-fazer"
          className="sz-display m-0 text-[1.75rem] leading-[1.1] lg:text-[2.375rem]"
        >
          Pedidos para você
        </h2>
        <ZappyOuvirButton
          textos={['Pedidos para você.', ...pedidos.map(falaDoPedido)]}
          rotulo="Ouvir os pedidos"
          compacto
          className="fx-ouvir"
        />
        <Link
          href="/atividades"
          prefetch={false}
          className="ml-auto hidden min-h-14 items-center rounded-[1.125rem] bg-white px-[1.375rem] font-black text-(--sz-action) text-[1.1875rem] shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)] lg:inline-flex"
        >
          Ver todos
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2 lg:grid-cols-3 lg:gap-[1.375rem]">
        {pedidos.map((pedido) => (
          <PedidoFaiscaCartao key={pedido.chave} pedido={pedido} />
        ))}
      </ul>
      <Link
        href="/atividades"
        prefetch={false}
        className="inline-flex min-h-12 items-center self-center px-[1.125rem] font-black text-(--sz-action) text-[1.0625rem] lg:hidden"
      >
        Ver todos os pedidos ({total})
      </Link>
    </section>
  )
}
