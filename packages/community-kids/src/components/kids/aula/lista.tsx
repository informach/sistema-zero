'use client'

import { desde, Fechar, Ladrilho, Progresso } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Check, Lock, Play } from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'
import { CourseRatingFlow, type RatingViewer } from '@/components/kids/course-rating-flow'
import { useFaixa } from '@/components/kids/moldura/faixa'
import type { CourseDetailView } from '@/lib/types'

/** O curso inteiro ao lado da aula: a de agora em azul, as feitas com o visto e as que ainda não abrem. */
export function ListaDeAulas({
  curso,
  cursoHref,
  aulaId,
  link,
  quem,
  onFechar,
}: {
  curso: Pick<
    CourseDetailView,
    'title' | 'slug' | 'coverImageUrl' | 'progress' | 'myRating' | 'modules' | 'ratingState'
  >
  cursoHref: string
  aulaId: string
  /** A página do curso, para compartilhar depois de avaliar. */
  link: string | null
  quem: RatingViewer
  onFechar: () => void
}) {
  const faixa = useFaixa()
  const id = useId()
  const jovem = faixa !== null && desde(faixa, 'arquiteto')
  const crianca = faixa !== null && !desde(faixa, 'construtor')
  return (
    <div className="kz-lista-de-aulas">
      <div className="kz-lista-de-aulas__alto">
        <h2 className="kz-secao min-w-0 flex-1">{curso.title}</h2>
        {jovem ? null : (
          <ZappyOuvirButton
            compacto
            rotulo="Ouvir o nome do curso"
            textos={[`${curso.title}.`, `Você já fez ${curso.progress.percent} por cento.`]}
          />
        )}
        <Fechar rotulo="Fechar lista de aulas" onClick={onFechar} />
      </div>
      <div>
        <CourseRatingFlow
          classificationPending={curso.ratingState === 'classification_pending'}
          courseSlug={curso.slug}
          courseTitle={curso.title}
          courseCover={curso.coverImageUrl}
          initialRating={curso.myRating}
          shareUrl={link}
          viewer={quem}
        />
      </div>
      <div className="grid gap-[0.4em]">
        <p className="kz-linha m-0 justify-between">
          <span>Progresso do curso</span>
          <b>{curso.progress.percent}%</b>
        </p>
        <Progresso feito={curso.progress.percent} total={100} rotulo="Progresso do curso" />
      </div>
      <nav aria-label="Lista de aulas do curso">
        {curso.modules.map((modulo, i) => (
          <section key={modulo.id} aria-labelledby={`${id}-${modulo.id}`}>
            <h3 id={`${id}-${modulo.id}`} className="kz-nome">
              Módulo {i + 1} · {modulo.title}
            </h3>
            <ol>
              {modulo.lessons.map((aula) => {
                const agora = aula.id === aulaId
                const situacao = agora
                  ? 'Você está aqui'
                  : aula.completed
                    ? 'Feita'
                    : aula.locked
                      ? 'Abre depois da anterior'
                      : null
                const conteudo = (
                  <>
                    <Ladrilho
                      {...(aula.completed && !agora
                        ? { icone: Check, cor: 'verde' }
                        : aula.locked
                          ? { icone: Lock, cor: 'cinza' }
                          : { icone: Play, cor: 'azul' })}
                    />
                    <span className="min-w-0 flex-1">
                      <b className="kz-nome">{aula.title}</b>
                      {situacao ? <span className="kz-apoio">{situacao}</span> : null}
                    </span>
                  </>
                )
                return (
                  <li key={aula.id}>
                    {aula.locked ? (
                      <div aria-disabled="true">{conteudo}</div>
                    ) : (
                      <Link
                        href={`${cursoHref}/aulas/${encodeURIComponent(aula.id)}`}
                        aria-current={agora ? 'page' : undefined}
                      >
                        {conteudo}
                      </Link>
                    )}
                    {crianca ? (
                      <ZappyOuvirButton
                        compacto
                        rotulo={`Ouvir ${aula.title}`}
                        textos={[`${aula.title}.`, situacao ? `${situacao}.` : '']}
                      />
                    ) : null}
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </nav>
    </div>
  )
}
