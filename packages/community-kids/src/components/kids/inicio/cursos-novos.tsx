import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Botao,
  Cartaz,
  desde,
  Foto,
  Grade,
  Progresso,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { BookOpen, Eye } from 'lucide-react'
import Link from 'next/link'
import type { MyCourseView } from '@/lib/types'
import { acaoDoLancamento } from '@/lib/ultimos-lancamentos'
import { Parte } from '../moldura/parte'

const doInicio = (course: MyCourseView) =>
  `/cursos/${encodeURIComponent(course.courseSlug)}?de=inicio`

/** Até o Explorador, um curso novo por vez: três cartões competiriam com o botão de continuar. */
function Novidade({ faixa, course }: { faixa: AgeBand; course: MyCourseView }) {
  const crianca = faixa === 'faisca'
  return (
    <section
      aria-labelledby="inicio-novidade"
      className="kz-novidade-inicio kz-carta flex flex-wrap items-center gap-[calc(var(--fx-vao)*0.7)] p-[calc(var(--fx-vao)*0.5)]"
    >
      <Foto
        src={course.coverImageUrl}
        icone={BookOpen}
        className={crianca ? 'aspect-[15/8] w-32 sm:w-52' : 'aspect-[15/8] w-full sm:w-52'}
      />
      <div className="flex min-w-0 flex-[1_1_9rem] flex-col items-start gap-1.5">
        <Selo tipo="novo">{crianca ? 'Novidade!' : 'Novidade'}</Selo>
        <h2 id="inicio-novidade" className="kz-nome">
          {course.title}
        </h2>
        {!crianca && course.subtitle ? <p className="kz-apoio">{course.subtitle}</p> : null}
      </div>
      <div className="kz-novidade-acoes contents">
        <ZappyOuvirButton
          textos={['Novidade!', course.title, crianca ? '' : (course.subtitle ?? '')]}
          rotulo="Ouvir a novidade"
          compacto
        />
        <Botao
          papel="outro"
          icone={Eye}
          como={Link}
          href={doInicio(course)}
          prefetch={false}
          aria-label={`Ver o curso ${course.title}`}
          className={crianca ? 'max-sm:flex-1' : 'flex-none'}
        >
          {crianca ? 'Ver' : 'Ver o curso'}
        </Botao>
      </div>
    </section>
  )
}

/**
 * Os cursos mais novos da faixa, fora o que já está no destaque. Uma novidade até o Explorador;
 * depois, até três cartões (dois no tablet e no celular). Sem curso, a parte não aparece.
 */
export function CursosNovos({
  faixa,
  courses,
}: {
  faixa: AgeBand
  courses: readonly MyCourseView[]
}) {
  const [primeiro] = courses
  if (!primeiro) return null
  if (!desde(faixa, 'construtor')) return <Novidade faixa={faixa} course={primeiro} />
  return (
    <Parte
      id="inicio-lancamentos"
      titulo="Últimos lançamentos"
      ver={{ href: '/trilhas', nome: 'Ver todos' }}
    >
      <Grade>
        {courses.slice(0, 3).map((course, i) => {
          const { completedLessons: feitas, totalLessons: total } = course.progress
          return (
            <li key={course.courseSlug} className={i > 1 ? 'max-lg:hidden' : undefined}>
              <Cartaz
                foto={<Foto src={course.coverImageUrl} icone={BookOpen} className="aspect-[2/1]" />}
                nome={course.title}
                frase={
                  feitas ? `${feitas} de ${total} aulas` : total === 1 ? '1 aula' : `${total} aulas`
                }
                acao={
                  <Botao
                    papel="outro"
                    cheio
                    como={Link}
                    href={doInicio(course)}
                    prefetch={false}
                    aria-label={`${acaoDoLancamento(course)}: ${course.title}`}
                  >
                    {acaoDoLancamento(course)}
                  </Botao>
                }
              >
                {feitas ? <Progresso feito={feitas} total={total} rotulo="Aulas feitas" /> : null}
              </Cartaz>
            </li>
          )
        })}
      </Grade>
    </Parte>
  )
}
