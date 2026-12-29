import type { LearnerTrackItemView, LearnerTracksView } from '@sistemazero/core/band-tracks'
import {
  Botao,
  desde,
  Grade,
  Ladrilho,
  Linha,
  Lista,
  Progresso,
  Recolhivel,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import {
  BookOpen,
  Check,
  Circle,
  Compass,
  Lightbulb,
  type LucideIcon,
  Play,
  Puzzle,
  Route,
  Shapes,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { challengeGroups, etapasLine, itemHref, mainTrack, nextItem } from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import { fromTrack } from '@/lib/course-return'
import type { HomeAction } from '@/lib/home-model'
import type { DadosDoInicio } from '@/lib/inicio'
import { Parte } from '../moldura/parte'

const RETOMAR = {
  teste: { icone: Puzzle, cor: 'laranja' },
  duvida: { icone: Lightbulb, cor: 'amarelo' },
} as const

/** O teste que falhou e a dúvida que ficou aberta: reconhecer é mais fácil do que lembrar. */
export function ParaRetomar({ itens }: { itens: DadosDoInicio['paraRetomar'] }) {
  if (!itens.length) return null
  return (
    <Parte id="inicio-para-retomar" titulo="Para retomar">
      <Lista>
        {itens.map((item) => (
          <Linha
            key={`${item.href}|${item.titulo}`}
            como={Link}
            href={item.href}
            prefetch={false}
            {...RETOMAR[item.tipo]}
            nome={item.titulo}
            frase={item.detalhe}
          />
        ))}
      </Lista>
    </Parte>
  )
}

const DO_TRABALHO: Record<
  HomeAction['kind'],
  { icone: LucideIcon; cor: 'azul' | 'roxo' | 'verde' }
> = {
  course: { icone: BookOpen, cor: 'azul' },
  activity: { icone: Shapes, cor: 'azul' },
  creation: { icone: Sparkles, cor: 'roxo' },
  tool: { icone: Sparkles, cor: 'roxo' },
  track: { icone: Route, cor: 'verde' },
}

export function OutrosTrabalhos({ trabalhos }: { trabalhos: readonly HomeAction[] }) {
  if (!trabalhos.length) return null
  return (
    <Parte id="inicio-outros" titulo="Outros trabalhos para retomar">
      <Grade colunas={2} noTablet={2}>
        {trabalhos.slice(0, 4).map((trabalho) => (
          <Linha
            key={trabalho.href}
            como={Link}
            href={trabalho.href}
            prefetch={false}
            {...DO_TRABALHO[trabalho.kind]}
            nome={trabalho.title}
          />
        ))}
      </Grade>
    </Parte>
  )
}

/** Uma das três etapas em volta da de agora. */
function Etapa({
  item,
  agora,
  trilhaId,
}: {
  item: LearnerTrackItemView
  agora: boolean
  trilhaId: string
}) {
  const href = itemHref(item, fromTrack(trilhaId))
  const Icone = item.done ? Check : agora ? Play : Circle
  const classe = cn(
    'kz-linha min-h-11 min-w-0 rounded-(--fx-raio) px-[0.8em] py-[0.6em]',
    item.done
      ? 'bg-(--kz-verde)/16'
      : agora
        ? 'bg-(--sz-card) shadow-[inset_0_0_0_2px_var(--sz-action)]'
        : 'bg-(--sz-ground)',
  )
  const dentro = (
    <>
      <Icone
        aria-hidden
        strokeWidth={3}
        fill={agora ? 'currentColor' : 'none'}
        className={cn(
          'size-5 shrink-0',
          item.done ? 'text-(--kz-verde)' : agora ? 'text-(--sz-action)' : 'text-(--sz-ink-muted)',
        )}
      />
      <b className="min-w-0 [overflow-wrap:anywhere]">{item.title}</b>
      {item.done ? <span className="kz-so-leitor">, feita</span> : null}
    </>
  )
  return (
    <li aria-current={agora ? 'step' : undefined}>
      {href ? (
        <Link href={href} prefetch={false} className={classe}>
          {dentro}
        </Link>
      ) : (
        <span className={classe}>{dentro}</span>
      )}
    </li>
  )
}

/** Quanto falta da trilha principal. O Arquiteto vê as etapas em volta; os outros, a de agora. */
export function TrilhaAgora({ faixa, trilhas }: Pick<DadosDoInicio, 'faixa' | 'trilhas'>) {
  const trilha = trilhas ? mainTrack(trilhas) : null
  if (!trilha) return null
  const proxima = nextItem(trilha)
  const agora = proxima ? trilha.items.indexOf(proxima) : trilha.items.length - 1
  const inicio = Math.max(0, Math.min(agora - 1, trilha.items.length - 3))
  return (
    <Parte
      id="inicio-trilha"
      titulo="Sua trilha agora"
      ver={{ href: `/trilhas/${trilha.id}`, nome: 'Abrir a trilha' }}
    >
      <div className="kz-carta flex flex-col gap-[calc(var(--fx-vao)*0.6)] p-[calc(var(--fx-vao)*0.7)]">
        <div className="kz-linha gap-[calc(var(--fx-vao)*0.6)]">
          <Ladrilho
            icone={Route}
            cor="verde"
            className="[--kz-lado:calc(var(--fx-ladrilho)*1.4)]"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h3 className="kz-nome">{trilha.name}</h3>
            <Progresso
              feito={trilha.done}
              total={trilha.total}
              rotulo="Etapas da trilha"
              conta={etapasLine(trilha.done, trilha.total)}
            />
          </div>
        </div>
        {faixa === 'arquiteto' ? (
          <Grade noTablet={3} className="gap-2.5">
            {trilha.items.slice(inicio, inicio + 3).map((item) => (
              <Etapa key={item.id} item={item} agora={item === proxima} trilhaId={trilha.id} />
            ))}
          </Grade>
        ) : proxima ? (
          <p className="kz-apoio">Agora: {proxima.title}.</p>
        ) : null}
      </div>
    </Parte>
  )
}

const pendentes = (trilhas: LearnerTracksView) =>
  challengeGroups(trilhas)
    .flatMap((grupo) => grupo.items)
    .filter((item) => !item.done)

/** O desafio da faixa seguinte: o Arquiteto vê qual é; o Visionário, quantos esperam. */
export function QuerIrAlem({ faixa, trilhas }: Pick<DadosDoInicio, 'faixa' | 'trilhas'>) {
  const [primeiro, ...outros] = trilhas ? pendentes(trilhas) : []
  if (!primeiro || desde(faixa, 'realizador')) return null
  const quantos = outros.length + 1
  const temas = (primeiro.pedagogicalClassifications ?? [])
    .filter((item) => item.ageBand === 'arquiteto' || item.ageBand === 'visionario')
    .map((item) => item.topic)
    .slice(0, 2)
  const umSo = faixa === 'arquiteto'
  return (
    <Parte id="inicio-alem" titulo="Quer ir além?">
      <div className="kz-carta kz-linha flex-wrap gap-[calc(var(--fx-vao)*0.6)] p-[calc(var(--fx-vao)*0.6)]">
        <Ladrilho icone={Trophy} cor="noite" className="[--kz-lado:calc(var(--fx-ladrilho)*1.4)]" />
        <div className="flex min-w-0 flex-[1_1_13rem] flex-col gap-1.5">
          {umSo ? (
            <>
              <p>
                <b>Desafio: {primeiro.title}.</b> {primeiro.subtitle}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {temas.map((tema) => (
                  <Selo key={tema}>{tema}</Selo>
                ))}
                <Selo tipo="premio" icone={Zap}>
                  XP em dobro
                </Selo>
              </div>
            </>
          ) : (
            <>
              <h3 className="kz-nome">
                {quantos === 1 ? '1 desafio esperando' : `${quantos} desafios esperando`}
              </h3>
              <p className="kz-apoio">
                Feito como desafio, o item vale o XP em dobro e mais moedas.
              </p>
            </>
          )}
        </div>
        <Botao
          papel="outro"
          como={Link}
          href="/trilhas/desafio"
          prefetch={false}
          className="max-sm:w-full"
        >
          {umSo ? 'Ver o desafio' : 'Ver os desafios'}
        </Botao>
      </div>
    </Parte>
  )
}

/** As outras trilhas da faixa, guardadas até a pessoa querer olhar. */
export function OutrosPercursos({ trilhas }: Pick<DadosDoInicio, 'trilhas'>) {
  if (!trilhas?.official.length) return null
  return (
    <Recolhivel titulo="Explorar outros percursos" icone={Compass}>
      <Lista juntas>
        {trilhas.official.map((trilha) => (
          <Linha
            key={trilha.id}
            como={Link}
            href={`/trilhas/${trilha.id}`}
            prefetch={false}
            icone={Route}
            cor="verde"
            nome={trilha.name}
            frase={etapasLine(trilha.done, trilha.total)}
          />
        ))}
      </Lista>
    </Recolhivel>
  )
}
