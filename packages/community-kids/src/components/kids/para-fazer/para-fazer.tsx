import type { SchoolLearnerHomeActivityView } from '@sistemazero/core/institutions'
import {
  PARA_FAZER_STATE_LABELS,
  type ParaFazerContinueItem,
  type ParaFazerFamilyItem,
  type ParaFazerHighlight,
  type ParaFazerView,
  paraFazerCount,
  paraFazerDue,
  paraFazerHighlights,
  paraFazerUnread,
} from '@sistemazero/member-shell/lib/para-fazer'
import { Clock, GraduationCap, House, Info, Lock, Play, Route } from 'lucide-react'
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

function linhaDoDestaque(highlight: ParaFazerHighlight): { selo: string; titulo: string } {
  if (highlight.kind === 'escola')
    return {
      selo: highlight.item.dueOn ? paraFazerDue(highlight.item.dueOn) : 'Da escola',
      titulo: highlight.item.title,
    }
  if (highlight.kind === 'familia')
    return { selo: 'Sugestão da família', titulo: highlight.item.suggestion.activityTitle }
  return {
    selo: PARA_FAZER_STATE_LABELS[highlight.item.state],
    titulo: highlight.item.attempt.activityTitle,
  }
}

/**
 * O destaque "Para fazer" do topo do Aprender (Marco B): até 3 cartões e "Ver tudo". Só aparece
 * quando há alguma coisa (sem nada, `null`). Pronto para o lote do layout do Aprender usar.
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
  const estilo = estilos(look)
  return (
    <section aria-labelledby="aprender-para-fazer" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="aprender-para-fazer" className={estilo.titulo}>
          Para fazer
        </h2>
        <Link href="/atividades" prefetch={false} className="font-extrabold text-(--sz-action)">
          Ver tudo
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
        {highlights.map((highlight) => {
          const { selo, titulo } = linhaDoDestaque(highlight)
          const href =
            highlight.kind === 'escola'
              ? schoolHomeHref(highlight.item, courseSlugs)
              : highlight.kind === 'familia'
                ? familyHref(highlight.item)
                : continueHref(highlight.item)
          const conteudo = (
            <>
              <span className="font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.06em]">
                {selo}
              </span>
              <span className="font-black leading-tight">{titulo}</span>
            </>
          )
          const key =
            highlight.kind === 'escola'
              ? highlight.item.activityId
              : highlight.kind === 'familia'
                ? highlight.item.suggestion.suggestionId
                : highlight.item.attempt.attemptId
          return (
            <li key={`${highlight.kind}:${key}`}>
              {href ? (
                <Link href={href} prefetch={false} className={`${estilo.carta} h-full`}>
                  {conteudo}
                </Link>
              ) : (
                <div className={`${estilo.carta} h-full`}>{conteudo}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
