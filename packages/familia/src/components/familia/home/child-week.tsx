import Link from 'next/link'
import type { ReactNode } from 'react'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { BandLabel, ChildAvatar, ChildTone } from '@/components/familia/child-tone'
import { KidsHandoffButton } from '@/components/familia/parents/kids-handoff-button'
import { practicedThisWeek } from '@/lib/child-week'
import { cn } from '@/lib/cn'
import { conversaDaCrianca } from '@/lib/conversa'
import { bibliotecasDaCriancaHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HomeChild } from '@/lib/home-data'
import { cursoDaCrianca, publicouFrase, tempoDaCrianca } from '@/lib/inicio'
import { CriancasCarrossel, TentarDeNovo } from './inicio-ilhas'

const LINK = 'inline-flex min-h-11 items-center font-bold text-(--link) hover:text-(--link-hover)'

/**
 * "A semana das crianças" no Início (Mesa da família, lote 2; pranchas Inicio, InicioUmaCrianca,
 * InicioSemCurso e InicioIncompleto). Tudo já vem lido do servidor (`HomeChild`): o primeiro
 * quadro sai pronto, sem "Lendo…". Com uma criança, o título é dela e `aside` (o jogo publicado)
 * fica ao lado. No celular, com mais de uma criança, os cartões passam para o lado
 * (`scroll-snap`) com "1 de 2" no título (prancha InicioCelular).
 */
export function ChildWeekSection({
  criancas,
  aside,
  className,
}: {
  criancas: readonly HomeChild[]
  aside?: ReactNode
  className?: string
}) {
  const only = criancas.length === 1 ? criancas[0] : null
  if (!criancas.length) return null
  const titulo = (
    <h2 id="semana-das-criancas" className="sz-h2 [overflow-wrap:anywhere] max-md:text-[1.11rem]">
      {only ? `A semana de ${only.name}` : 'A semana das crianças'}
    </h2>
  )
  const link = (
    <Link
      href={only ? childHref(only.id) : FAMILIA_ROUTES.minhaFamilia}
      prefetch={false}
      className={cn(LINK, !only && 'max-md:hidden')}
    >
      {only ? `Abrir a página de ${only.name}` : 'Abrir Minha família'}
    </Link>
  )
  const cards = criancas.map((child) => <ChildWeekCard key={child.id} child={child} />)
  return (
    <section
      aria-labelledby="semana-das-criancas"
      className={cn('flex flex-col gap-3.5 max-md:gap-2.5', className)}
    >
      {only ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            {titulo}
            {link}
          </div>
          <div
            className={
              aside
                ? 'grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]'
                : 'grid'
            }
          >
            {cards}
            {aside}
          </div>
        </>
      ) : (
        <CriancasCarrossel titulo={titulo} link={link} total={criancas.length}>
          {cards}
        </CriancasCarrossel>
      )}
    </section>
  )
}

/**
 * O cartão de uma criança: o cabeçalho tingido pela faixa, "Para conversar hoje", o que praticou,
 * o curso atual e o tempo de hoje. A leitura da semana que falhou mostra "Não deu para ler agora",
 * nunca zero. No celular o cartão fica compacto: o curso e o tempo numa linha só, e "Abrir o Kids"
 * e "Ver a semana" no pé.
 */
export function ChildWeekCard({ child }: { child: HomeChild }) {
  const titleId = `semana-${child.id}`
  return (
    <ChildTone
      as="article"
      band={child.band}
      aria-labelledby={titleId}
      // `relative`: o texto só para o leitor de tela fica dentro da faixa que rola no celular.
      className="sz-card relative flex flex-col overflow-hidden"
    >
      <div className="flex flex-wrap items-center gap-3.5 bg-(--parte-suave) px-5 py-4 max-md:gap-2.5 max-md:px-3.5 max-md:py-3">
        <div className="flex min-w-0 flex-1 basis-48 items-center gap-3.5 max-md:gap-2.5">
          <ChildAvatar
            name={child.name}
            band={child.band}
            photoUrl={child.photoUrl}
            className="max-md:size-[1.8rem] max-md:text-[0.72rem]"
          />
          <div className="flex min-w-0 flex-col gap-0.5 max-md:gap-0">
            <h3 id={titleId} className="sz-h3 [overflow-wrap:anywhere]">
              {child.name}
            </h3>
            <BandLabel band={child.band} className="font-extrabold text-(--parte) text-[0.85rem]" />
          </div>
        </div>
        <KidsHandoffButton
          profileId={child.id}
          childName={child.name}
          className={cn('sz-btn-outline gap-2', child.stats.state === 'ok' && 'max-md:hidden')}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3.5 p-5 max-md:gap-3 max-md:p-3.5">
        {child.stats.state === 'ok' ? <Semana child={child} /> : <Falha name={child.name} />}
        <hr className="h-px border-0 bg-border max-md:hidden" />
        {child.stats.state === 'ok' ? (
          <Rodape child={child} />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.85rem]">
            <span className="text-muted-foreground">Limites e autorizações continuam valendo.</span>
            <Link href={childHref(child.id, 'limites')} prefetch={false} className={LINK}>
              Ver limites de {child.name}
            </Link>
          </div>
        )}
      </div>
    </ChildTone>
  )
}

function Semana({ child }: { child: HomeChild }) {
  if (child.stats.state !== 'ok') return null
  const stats = child.stats.value
  const conversa = conversaDaCrianca(child)
  const practiced = practicedThisWeek(stats)
  const publicou = publicouFrase(child.games?.state === 'ok' ? child.games.value : null)
  const curso = cursoDaCrianca(stats)
  return (
    <>
      {conversa ? (
        <div className="sz-flat flex flex-col gap-1.5 p-4 max-md:gap-1 max-md:p-3">
          <span className="sz-kicker text-(--parte)">Para conversar hoje</span>
          {conversa.citacao ? <p className="text-[1rem]">“{conversa.citacao}”</p> : null}
          <span
            className={
              conversa.citacao
                ? 'text-[0.85rem] text-muted-foreground max-md:hidden'
                : 'text-[1rem] font-bold'
            }
          >
            {conversa.origem}
          </span>
          <p className="text-[0.85rem]">
            <b>Pergunte:</b> {conversa.pergunta}
          </p>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-extrabold text-[0.85rem] text-muted-foreground max-md:hidden">
          Praticou
        </span>
        {practiced.map((item) => (
          <span key={item.skill} className="sz-tag sz-tag-parte">
            {item.title} · {item.times}
          </span>
        ))}
        {publicou ? <span className="sz-tag sz-tag-estrela">{publicou}</span> : null}
        {!practiced.length && !publicou ? (
          <span className="text-[0.85rem] text-muted-foreground">
            Nenhuma habilidade marcada nesta semana.
          </span>
        ) : null}
      </div>
      {curso.atual ? (
        <div className="flex flex-col gap-1.5 max-md:hidden">
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-[0.85rem]">
            <span>
              <b>{curso.atual.title}</b> · Aula {curso.atual.aula} de {curso.atual.total}
            </span>
            <span className="text-muted-foreground">
              {curso.emAndamento === 1
                ? '1 curso em andamento'
                : `${curso.emAndamento} cursos em andamento`}
            </span>
          </div>
          <div
            className="sz-barra"
            role="progressbar"
            aria-label={`Progresso de ${child.name} em ${curso.atual.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={curso.atual.percent}
          >
            <i style={{ width: `${curso.atual.percent}%` }} />
          </div>
        </div>
      ) : curso.emAndamento > 0 ? (
        <p className="text-[0.85rem] text-muted-foreground max-md:hidden">
          {curso.emAndamento === 1
            ? '1 curso em andamento'
            : `${curso.emAndamento} cursos em andamento`}
        </p>
      ) : (
        <div className="sz-convite flex flex-wrap items-center gap-3 px-3.5 py-3">
          <div className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5">
            <b className="text-[0.85rem]">
              {stats.counts.coursesCompleted > 0
                ? 'Ainda não começou outro curso.'
                : 'Ainda não começou um curso.'}
            </b>
            <span className="text-[0.85rem] text-muted-foreground">
              No Kids, a criança escolhe o próximo. Você pode deixar uma sugestão.
            </span>
          </div>
          <Link
            href={bibliotecasDaCriancaHref(child.id)}
            prefetch={false}
            className="sz-btn-outline"
          >
            Sugerir uma atividade
          </Link>
        </div>
      )}
    </>
  )
}

function Rodape({ child }: { child: HomeChild }) {
  const tempo = tempoDaCrianca(child.usage, child.controls)
  const curso = child.stats.state === 'ok' ? cursoDaCrianca(child.stats.value).atual : null
  // A linha do celular: "Cadê Todo Mundo? · Aula 2 de 3 · Hoje 54 min de 1 h 30".
  const curta = [
    curso ? `${curso.title} · Aula ${curso.aula} de ${curso.total}` : null,
    tempo.kind === 'falhou' ? null : tempo.texto.split(' · ')[0],
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      {curta ? (
        <span className="text-[0.85rem] text-muted-foreground md:hidden">{curta}</span>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.85rem] max-md:flex-nowrap max-md:gap-2">
        <span className="text-muted-foreground max-md:hidden">
          {tempo.kind === 'falhou' ? (
            'O tempo de hoje não carregou.'
          ) : tempo.kind === 'sem-limite' ? (
            <>
              {tempo.texto}
              <Link
                href={childHref(child.id, 'limites')}
                prefetch={false}
                className="inline-flex min-h-11 items-center font-bold text-(--link)"
              >
                Definir
              </Link>
            </>
          ) : (
            tempo.texto
          )}
        </span>
        <div className="flex min-w-0 flex-1 md:hidden">
          <KidsHandoffButton
            profileId={child.id}
            childName={child.name}
            shortLabel="Abrir o Kids"
            className="sz-btn-outline w-full gap-2"
          />
        </div>
        <Link
          href={childHref(child.id)}
          prefetch={false}
          className={cn(LINK, 'max-md:shrink-0 max-md:px-2')}
        >
          <span>
            Ver a semana<span className="max-md:sr-only"> de {child.name}</span>
          </span>
        </Link>
      </div>
    </>
  )
}

/** A semana que não carregou (prancha InicioIncompleto): nunca zero, nunca "não estudou". */
function Falha({ name }: { name: string }) {
  return (
    <div className="flex flex-col items-start gap-2.5 rounded-[14px] bg-background p-5">
      <span className="sz-tag sz-tag-erro">Não deu para ler agora</span>
      <p className="text-[1rem]">
        <b>A semana de {name} não carregou.</b>
      </p>
      <p className="text-[0.85rem] text-muted-foreground">
        Isso não quer dizer que {name} não estudou. O que foi feito está guardado. Tente de novo em
        alguns minutos.
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <TentarDeNovo className="sz-btn-outline" />
        <Link href={FAMILIA_ROUTES.ajuda} prefetch={false} className={`${LINK} text-[0.85rem]`}>
          Continua assim? Fale com a equipe
        </Link>
      </div>
    </div>
  )
}
