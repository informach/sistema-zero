import { BookOpen, Play } from 'lucide-react'
import Link from 'next/link'
import { tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import type { MyCourseView } from '@/lib/types'
import { acaoDoLancamento } from '@/lib/ultimos-lancamentos'
import { corDa } from '../faisca/faisca-parts'
import type { ParaFazerLook } from '../para-fazer/para-fazer'

/** As peças de cada família visual: as da faixa (`fx-*`), as do Arquiteto e as de sempre. */
function pecas(look: ParaFazerLook) {
  if (look.kind === 'faixa') {
    const tam = tamanhoFx(look.visual)
    return {
      carta: 'fx-carta',
      botao: `fx-botao${tam ? ` fx-botao--${tam}` : ''} w-full`,
      titulo: cn('sz-display', look.visual === 'faisca' ? 'text-4xl' : 'text-3xl'),
      link: cn('font-black text-(--sz-action)', look.visual === 'faisca' ? 'text-xl' : 'text-lg'),
      nome: 'sz-display text-2xl leading-tight',
    }
  }
  if (look.kind === 'arquiteto')
    return {
      carta: 'aq-carta',
      botao: 'aq-botao w-full justify-center',
      titulo: 'sz-display text-[1.3125rem]',
      link: 'font-black text-(--sz-action)',
      nome: 'font-black text-[1.0625rem] leading-tight',
    }
  return {
    carta: 'kids-carta',
    botao:
      'sz-btn-gradient inline-flex min-h-11 w-full items-center justify-center gap-2 px-5 text-base',
    titulo: 'sz-display text-2xl md:text-3xl',
    link: 'font-black text-primary',
    nome: 'sz-display text-lg md:text-xl',
  }
}

/**
 * "Últimos lançamentos" do Início (14/12/2026): os cursos mais novos da faixa da criança, com a
 * capa, o título, "N de M aulas", a barra e o botão de largura toda. A lista completa fica nas
 * trilhas do Aprender ("Ver todos"). Sem curso, a seção não aparece.
 */
export function UltimosLancamentos({
  courses,
  look,
}: {
  courses: readonly MyCourseView[]
  look: ParaFazerLook
}) {
  if (!courses.length) return null
  const p = pecas(look)
  return (
    <section aria-labelledby="ultimos-lancamentos" className="mt-8 flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-4">
        <h2 id="ultimos-lancamentos" className={p.titulo}>
          Últimos lançamentos
        </h2>
        <Link href="/trilhas" prefetch={false} className={cn('ml-auto', p.link)}>
          Ver todos
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => {
          const { progress } = course
          return (
            <li key={course.courseSlug} className={cn(p.carta, 'flex flex-col overflow-hidden')}>
              <div className="relative aspect-[5/3] w-full overflow-hidden bg-muted">
                {course.coverImageUrl ? (
                  // Capa da autoria (URL externa) → <img> simples, como no cartão de curso.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={course.coverImageUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <BookOpen className="size-10" strokeWidth={1.75} aria-hidden />
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <h3 className={cn('m-0 [overflow-wrap:anywhere]', p.nome)}>{course.title}</h3>
                <div className="mt-auto flex flex-col gap-2">
                  <span className="font-bold text-muted-foreground text-sm">
                    {progress.completedLessons} de {progress.totalLessons} aulas
                  </span>
                  {/* A barra é desenho: o "N de M aulas" logo acima já diz o progresso. */}
                  <div className="sz-progress" aria-hidden="true">
                    <span style={{ width: `${progress.percent}%` }} />
                  </div>
                </div>
                <Link
                  href={`/cursos/${encodeURIComponent(course.courseSlug)}?de=inicio`}
                  prefetch={false}
                  className={cn(p.botao, 'mt-1')}
                  style={look.kind === 'faixa' ? corDa('inicio') : undefined}
                  aria-label={`${acaoDoLancamento(course)}: ${course.title}`}
                >
                  <Play className="size-5" fill="currentColor" aria-hidden />
                  {acaoDoLancamento(course)}
                </Link>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
