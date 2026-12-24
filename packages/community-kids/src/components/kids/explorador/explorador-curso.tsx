import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Award, Check, Coins, Lock, Play, Zap } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'
import type { StudyCourseDetailView } from '@/lib/types'
import { XP_SOURCE_VALUES } from '@/lib/xp-sources'
import { brilho, casas, cenaComposta } from '../faisca/cena-art'
import { FaiscaBotao } from '../faisca/faisca-parts'

type Estado = 'feito' | 'agora' | 'depois' | 'trancada'

/** As aulas do curso na ordem, com o estado de cada uma para a criança. */
export function aulasDoCurso(course: Pick<StudyCourseDetailView, 'modules' | 'continueLessonId'>) {
  const aulas = course.modules.flatMap((module) => module.lessons)
  const agora =
    aulas.find((aula) => aula.id === course.continueLessonId && !aula.completed && !aula.locked) ??
    aulas.find((aula) => !aula.completed && !aula.locked) ??
    null
  return aulas.map((aula) => ({
    id: aula.id,
    titulo: aula.title,
    minutos: aula.estimatedMinutes,
    estado: (aula.completed
      ? 'feito'
      : aula === agora
        ? 'agora'
        : aula.locked
          ? 'trancada'
          : 'depois') as Estado,
  }))
}

/** O que o curso dá: o XP das aulas mais o dos baús, as moedas dos baús e o certificado. */
export function premiosDoCurso(course: Pick<StudyCourseDetailView, 'modules' | 'hasCertificate'>) {
  const aulas = course.modules.reduce((total, module) => total + module.lessons.length, 0)
  const baus = course.modules.flatMap((module) => (module.chest ? [module.chest] : []))
  return {
    xp: aulas * XP_SOURCE_VALUES.aula + baus.reduce((total, chest) => total + chest.xp, 0),
    moedas: baus.reduce((total, chest) => total + chest.coins, 0),
    certificado: course.hasCertificate === true,
  }
}

/** O herói do curso no roxo da faixa Inventor. */
const HEROI_DO_INVENTOR = { '--fx-cor': '#6b3fd1', '--fx-degrau': '#4a2a9c' } as CSSProperties

const SELO: Record<Estado, { texto: string; classe: string }> = {
  feito: { texto: 'Feita', classe: 'bg-[#dcf0e4] text-[#0b7a54]' },
  agora: { texto: 'Agora', classe: 'bg-(--sz-action) text-white' },
  depois: { texto: 'Depois', classe: 'bg-(--sz-surface-2) text-(--sz-ink-muted)' },
  trancada: { texto: 'Depois', classe: 'bg-(--sz-surface-2) text-(--sz-ink-muted)' },
}

/**
 * O Curso do Explorador (proposta visual de 11/12/2026, prancha P4): a capa (ou a cena) ao lado do
 * nome com o Ouvir e o Continuar; as aulas do curso em cartões com o estado (feita, agora, depois);
 * e o quadro do que o curso dá. Fiel aos dados: as partes são as aulas reais do curso, e a aula
 * trancada pela ordem aparece com o cadeado, como na trilha do curso.
 *
 * O Construtor (prancha P4 da proposta dele) usa a mesma tela um passo menor e sem o Ouvir.
 * O Inventor (prancha P4 dele): o herói no roxo da faixa, com o nome em branco, e a aula de agora
 * marcada no roxo.
 */
export function ExploradorCurso({
  course,
  ordem,
  faixa = 'explorador',
  antesDeComecar = [],
}: {
  course: StudyCourseDetailView
  /** A posição do curso na trilha ("Curso 2 de 6"), quando se sabe. */
  ordem?: string | null
  faixa?: 'explorador' | 'construtor' | 'inventor'
  /**
   * "Antes de começar" do Inventor (prancha P4): as trilhas das faixas anteriores que o Members já
   * oferece para relembrar, abertas para rever antes do curso.
   */
  antesDeComecar?: readonly { id: string; title: string }[]
}) {
  const construtor = faixa === 'construtor' || faixa === 'inventor'
  const inventor = faixa === 'inventor'
  const aulas = aulasDoCurso(course)
  const agora = aulas.find((aula) => aula.estado === 'agora') ?? null
  const premios = premiosDoCurso(course)
  const root = `/cursos/${encodeURIComponent(course.slug)}`
  const arte =
    course.coverImageUrl ??
    cenaComposta({
      fundo: 'praia',
      extras: casas(640, 980, 470) + brilho(1000, 400),
      pecas: [
        { id: 'estrela', x: 1000, y: 400, escala: 1.3 },
        { id: 'gato', x: 520, y: 440, escala: 1.9 },
      ],
    })
  const continuar = agora ? `${root}/aulas/${encodeURIComponent(agora.id)}` : null
  return (
    <div className="flex flex-col gap-8">
      <section
        aria-labelledby="explorador-curso"
        className={cn(
          'flex flex-col overflow-hidden lg:flex-row',
          inventor ? 'fx-hero lg:flex-row-reverse' : 'fx-carta',
        )}
        style={inventor ? HEROI_DO_INVENTOR : undefined}
      >
        <div
          className={cn('h-56 shrink-0 lg:h-auto', construtor ? 'lg:w-[28rem]' : 'lg:w-[32rem]')}
        >
          <img src={arte} alt="" className="size-full object-cover" width={1180} height={600} />
        </div>
        <div className="flex flex-1 flex-col gap-4 p-6 md:p-8">
          <span
            className={cn(
              'font-black text-sm uppercase tracking-[0.08em]',
              inventor ? 'text-[#e2d6ff]' : 'text-[#0b7a54]',
            )}
          >
            {ordem ?? 'Curso'} · {course.progress.completedLessons} de{' '}
            {course.progress.totalLessons} aulas feitas
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <h1
              id="explorador-curso"
              className={cn('sz-display', construtor ? 'text-4xl' : 'text-4xl md:text-5xl')}
            >
              {course.title}
            </h1>
            {construtor ? null : (
              <ZappyOuvirButton
                textos={[course.title, course.subtitle ?? '']}
                className="fx-ouvir shrink-0"
              />
            )}
          </div>
          {course.subtitle ? (
            <p className={cn('font-bold text-lg', inventor && 'text-[#f1ecff]')}>
              {course.subtitle}
            </p>
          ) : null}
          <div className="mt-auto flex flex-wrap gap-3 pt-2">
            {continuar ? (
              <FaiscaBotao
                href={continuar}
                grande
                className={inventor ? 'fx-botao--in' : construtor ? 'fx-botao--co' : 'fx-botao--ex'}
                icone={<Play className="size-6" fill="currentColor" aria-hidden />}
              >
                {course.progress.completedLessons > 0 ? 'Continuar' : 'Começar'}
              </FaiscaBotao>
            ) : null}
          </div>
        </div>
      </section>

      {inventor && antesDeComecar.length ? (
        <section
          aria-labelledby="inventor-antes"
          className="fx-carta-plana flex flex-col gap-3 p-5 md:px-7"
        >
          <h2 id="inventor-antes" className="sz-display text-xl">
            Antes de começar
          </h2>
          <p className="font-bold text-(--sz-ink-muted) text-[0.9375rem]">
            Este curso usa o que você já viu. Se quiser relembrar, estas trilhas continuam abertas:
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {antesDeComecar.slice(0, 3).map((trilha) => (
              <li key={trilha.id}>
                <Link
                  prefetch={false}
                  href={`/trilhas/${trilha.id}`}
                  className="fx-botao fx-botao--in fx-botao--branco min-h-11 px-4 text-base"
                >
                  {trilha.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="explorador-aulas" className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <h2 id="explorador-aulas" className="sz-display text-3xl">
            {construtor ? 'As aulas do curso' : 'As partes do curso'}
          </h2>
          {construtor ? null : (
            <ZappyOuvirButton
              textos={aulas.map((aula, index) => `${index + 1}. ${aula.titulo}`)}
              className="fx-ouvir shrink-0"
            />
          )}
        </div>
        <ol className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {aulas.map((aula, index) => {
            const conteudo = (
              <>
                <span className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-14 place-items-center rounded-[1.1rem] text-white',
                      aula.estado === 'feito' && 'bg-[#2fbf71]',
                      aula.estado === 'agora' && 'bg-(--sz-action)',
                      (aula.estado === 'depois' || aula.estado === 'trancada') && 'bg-[#c9d3e3]',
                    )}
                  >
                    {aula.estado === 'feito' ? (
                      <Check className="size-7" strokeWidth={3} />
                    ) : aula.estado === 'trancada' ? (
                      <Lock className="size-6" />
                    ) : (
                      <span className="font-black text-2xl">{index + 1}</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      'ml-auto rounded-full px-3 py-1 font-black text-xs uppercase tracking-[0.06em]',
                      SELO[aula.estado].classe,
                    )}
                  >
                    {SELO[aula.estado].texto}
                  </span>
                </span>
                <span className="sz-display text-2xl leading-tight">{aula.titulo}</span>
                {aula.minutos ? (
                  <span className="font-bold text-(--sz-ink-muted)">{aula.minutos} minutos</span>
                ) : null}
              </>
            )
            const classe = cn(
              'fx-carta flex h-full flex-col gap-3 p-5',
              aula.estado === 'agora' &&
                'shadow-[0_0_0_3px_var(--sz-action),0_5px_0_3px_var(--sz-action-step)]',
            )
            return (
              <li key={aula.id} aria-current={aula.estado === 'agora' ? 'step' : undefined}>
                {aula.estado === 'trancada' ? (
                  <div className={cn(classe, 'opacity-80')}>
                    {conteudo}
                    <span className="sr-only">Abre depois da aula anterior.</span>
                  </div>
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
      </section>

      <section
        aria-label="Neste curso você ganha"
        className="fx-carta-plana flex flex-wrap items-center gap-4 p-5 md:px-7"
      >
        <span className="font-black text-xl">Neste curso você ganha</span>
        <span className="inline-flex items-center gap-2 rounded-2xl bg-(--sz-over-action) px-4 py-2 font-black text-(--sz-action) text-lg">
          <Zap className="size-6" fill="currentColor" strokeWidth={1.5} aria-hidden />
          {premios.xp} XP
        </span>
        {premios.moedas > 0 ? (
          <span className="inline-flex items-center gap-2 rounded-2xl bg-(--sz-yellow-surface) px-4 py-2 font-black text-[#8a6100] text-lg">
            <Coins className="size-6" aria-hidden />
            {premios.moedas} moedas
          </span>
        ) : null}
        {premios.certificado ? (
          <span className="inline-flex items-center gap-2 rounded-2xl bg-[#dcf0e4] px-4 py-2 font-black text-[#0b7a54] text-lg">
            <Award className="size-6" aria-hidden />
            Certificado
          </span>
        ) : null}
      </section>
    </div>
  )
}
