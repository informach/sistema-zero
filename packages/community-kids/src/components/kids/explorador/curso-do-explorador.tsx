import {
  Award,
  BookOpen,
  Check,
  Clock,
  Coins,
  Lock,
  type LucideIcon,
  MessageSquare,
  Play,
  RotateCcw,
  Route,
  Send,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import type { StudyCourseDetailView } from '@/lib/types'
import { cenaComposta } from '../faisca/cena-art'
import { FaiscaApoios } from '../faisca/faisca-apoios'
import { FaiscaBotao } from '../faisca/faisca-parts'
import { aulasDoCurso, type EstadoDaAula, premiosDoCurso } from './explorador-curso'
import { PartesNumeradas } from './explorador-inicio'
import type { ParteDaAula } from './explorador-parts'
import { ExploradorHeroi, ExploradorSecao, Ladrilho, OuvirRedondo, VoltarPara } from './pagina'

const SELO: Readonly<
  Record<EstadoDaAula, { texto: string; icone: LucideIcon; classe: string; dica: string }>
> = {
  feito: {
    texto: 'Feita',
    icone: Check,
    classe: 'bg-[#dcf0e4] text-[#005639]',
    dica: 'Abra para rever',
  },
  agora: { texto: 'Agora', icone: Play, classe: 'bg-[#fff3c4] text-[#5b3a00]', dica: '' },
  depois: {
    texto: 'Depois',
    icone: Clock,
    classe: 'bg-(--sz-ground-alt) text-(--sz-ink-muted)',
    dica: '',
  },
  trancada: {
    texto: 'Depois',
    icone: Lock,
    classe: 'bg-(--sz-ground-alt) text-(--sz-ink-muted)',
    dica: '',
  },
}

/**
 * O Curso do Explorador (proposta de 24/12/2026, prancha Curso): onde ele fica na trilha, o herói
 * com as partes da aula de agora e UM botão amarelo, as aulas em cartões e o que se ganha no fim.
 * "Partes" é palavra de dentro da aula; o curso tem "aulas". A aula que ainda não abriu mostra o
 * cadeado e diz qual terminar primeiro.
 */
export function CursoDoExplorador({
  course,
  voltar,
  posicao,
  partes,
}: {
  course: StudyCourseDetailView
  voltar: { href: string; label: string }
  /** "Criação de Jogos · curso 4 de 8", quando a criança veio de uma trilha. */
  posicao?: string | null
  /** As partes da aula de agora (vazias quando a leitura falhou ou o curso terminou). */
  partes: readonly ParteDaAula[]
}) {
  const aulas = aulasDoCurso(course)
  const indice = aulas.findIndex((aula) => aula.estado === 'agora')
  const agora = aulas[indice] ?? null
  const premios = premiosDoCurso(course)
  const root = `/cursos/${encodeURIComponent(course.slug)}`
  const capa =
    course.coverImageUrl ??
    cenaComposta({
      fundo: 'noite',
      pecas: [
        { id: 'estrela', x: 860, y: 260, escala: 1.6 },
        { id: 'gato', x: 480, y: 440, escala: 2 },
      ],
    })
  const comecou = course.progress.completedLessons > 0 || partes.some((p) => p.estado === 'feito')
  const fala = agora
    ? comecou
      ? 'Você parou bem aqui!'
      : 'Vamos começar?'
    : 'Você terminou este curso!'
  const partesFeitas = partes.filter((parte) => parte.estado === 'feito').length
  const ganha: { texto: string; icone: LucideIcon; classe: string }[] = [
    { texto: `${premios.xp} XP`, icone: Zap, classe: 'bg-[#dde7fb] text-[#1343b8]' },
    ...(premios.moedas > 0
      ? [{ texto: `${premios.moedas} moedas`, icone: Coins, classe: 'bg-[#fff3c4] text-[#5b3a00]' }]
      : []),
    ...(premios.certificado
      ? [{ texto: 'Certificado', icone: Award, classe: 'bg-[#dcf0e4] text-[#005639]' }]
      : []),
  ]
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <VoltarPara href={voltar.href} rotulo={voltar.label} />
        {posicao ? <p className="m-0 font-black text-lg">{posicao}</p> : null}
        <span className="ml-auto">
          <FaiscaApoios compactoNoCelular />
        </span>
      </div>
      <ExploradorHeroi
        id="explorador-curso"
        nivel={1}
        parte="inicio"
        selo={{
          icone: BookOpen,
          texto: agora ? `Aula ${indice + 1} de ${aulas.length}` : `${aulas.length} aulas feitas`,
        }}
        titulo={course.title}
        sub={course.subtitle}
        arte={capa}
        fala={fala}
        pose={agora ? 'happy' : 'celebrating'}
        ouvir={[course.title, course.subtitle ?? '', fala]}
        acoes={
          agora ? (
            <FaiscaBotao
              href={`${root}/aulas/${encodeURIComponent(agora.id)}`}
              amarelo
              grande
              className="fx-botao--ex max-sm:w-full"
              icone={<Play className="size-7" fill="currentColor" aria-hidden />}
            >
              {comecou ? 'Continuar' : 'Começar'}
            </FaiscaBotao>
          ) : (
            <FaiscaBotao
              href={voltar.href}
              amarelo
              grande
              className="fx-botao--ex max-sm:w-full"
              icone={<Route className="size-7" strokeWidth={2.4} aria-hidden />}
            >
              {voltar.label}
            </FaiscaBotao>
          )
        }
      >
        <PartesNumeradas partes={partes} />
      </ExploradorHeroi>

      <ExploradorSecao
        id="explorador-aulas"
        titulo="As aulas"
        aoLado={
          <OuvirRedondo
            rotulo="Ouvir as aulas"
            textos={aulas.map((aula, index) => `Aula ${index + 1}: ${aula.titulo}.`)}
          />
        }
      >
        <ol className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2">
          {aulas.map((aula, index) => {
            const selo = SELO[aula.estado]
            const Icone = selo.icone
            const dica =
              aula.estado === 'trancada'
                ? `Termine a aula ${index} primeiro.`
                : aula.estado === 'agora' && partes.length
                  ? `Parte ${Math.min(partesFeitas + 1, partes.length)} de ${partes.length}`
                  : selo.dica || (aula.minutos ? `${aula.minutos} minutos` : '')
            const conteudo = (
              <>
                <span className="relative block aspect-video overflow-hidden rounded-[1.25rem] bg-(--sz-ground-alt)">
                  <img
                    src={capa}
                    alt=""
                    className={cn(
                      'size-full object-cover',
                      aula.estado === 'trancada' && 'opacity-45 grayscale',
                    )}
                  />
                  <span
                    aria-hidden
                    className={cn(
                      'sz-display absolute top-3 left-3 grid size-13 place-items-center rounded-2xl text-3xl text-(--sz-ink) shadow-[0_3px_0_rgb(0_0_0/0.18)]',
                      aula.estado === 'agora' ? 'bg-(--sz-yellow)' : 'bg-white',
                    )}
                  >
                    {index + 1}
                  </span>
                </span>
                <span className="flex flex-1 items-center gap-3 px-2 pt-4 pb-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="sz-display block text-[1.625rem] leading-tight [overflow-wrap:anywhere]">
                      {aula.titulo}
                    </span>
                    {dica ? (
                      <span className="block font-bold text-(--sz-ink-muted) text-lg">{dica}</span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 font-black',
                      selo.classe,
                    )}
                  >
                    <Icone className="size-5" strokeWidth={2.6} aria-hidden />
                    {selo.texto}
                  </span>
                </span>
              </>
            )
            const classe = cn(
              'fx-carta flex h-full flex-col p-2.5',
              aula.estado === 'agora' && 'shadow-[0_0_0_4px_var(--sz-yellow),0_7px_0_4px_#b98100]!',
            )
            return (
              <li key={aula.id} aria-current={aula.estado === 'agora' ? 'step' : undefined}>
                {aula.estado === 'trancada' ? (
                  <div className={classe}>{conteudo}</div>
                ) : (
                  <Link
                    href={`${root}/aulas/${encodeURIComponent(aula.id)}`}
                    prefetch={false}
                    className={classe}
                  >
                    {conteudo}
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
      </ExploradorSecao>

      <section
        aria-labelledby="explorador-ganha"
        className="fx-carta flex flex-wrap items-center gap-x-6 gap-y-4 px-6 py-5"
      >
        <h2 id="explorador-ganha" className="sz-display m-0 text-[1.6875rem]">
          {agora ? 'No fim você ganha' : 'O que você ganhou'}
        </h2>
        <ul className="m-0 flex list-none flex-wrap gap-3 p-0 md:ml-auto">
          {ganha.map(({ texto, icone: Icone, classe }) => (
            <li
              key={texto}
              className={cn(
                'inline-flex min-h-14 items-center gap-2.5 rounded-full px-5 font-black text-xl',
                classe,
              )}
            >
              <Icone className="size-6" strokeWidth={2.4} aria-hidden />
              {texto}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

const NO_MURAL = ['Seu jogo pode ir para o Mural.', 'Abra o jogo e toque em Compartilhar.']

/** O convite do Mural, quando o curso pede um jogo publicado e as aulas já terminaram. */
export function JogoNoMural({ href, conferindo }: { href: string; conferindo: boolean }) {
  return (
    <section
      id="publicar"
      aria-labelledby="explorador-no-mural"
      className="fx-carta flex scroll-mt-20 flex-wrap items-center gap-5 px-6 py-5"
    >
      <Ladrilho icone={MessageSquare} cor="rosa" className="size-14" />
      <div className="min-w-0 flex-[1_1_16rem]">
        <h2 id="explorador-no-mural" className="sz-display m-0 text-2xl">
          {NO_MURAL[0]}
        </h2>
        <p className="m-0 font-bold text-(--sz-ink-muted) text-lg">
          {conferindo
            ? 'Se você acabou de compartilhar, espere um pouco: a confirmação já chega.'
            : NO_MURAL[1]}
        </p>
      </div>
      <OuvirRedondo textos={NO_MURAL} />
      <FaiscaBotao
        href={href}
        branco
        className="fx-botao--ex text-(--sz-ink)! max-sm:w-full"
        icone={
          conferindo ? (
            <RotateCcw className="size-6" strokeWidth={2.4} aria-hidden />
          ) : (
            <Send className="size-6" strokeWidth={2.4} aria-hidden />
          )
        }
      >
        {conferindo ? 'Abrir meu jogo' : 'Mostrar meu jogo'}
      </FaiscaBotao>
    </section>
  )
}
