'use client'

import {
  desde,
  Estrelas,
  Fechar,
  Foto,
  Ladrilho,
  Progresso,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Janela } from '@sistemazero/ui/kids'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Check, Lock, Play } from 'lucide-react'
import { type ComponentProps, useEffect, useId, useState } from 'react'
import { CourseRatingFlow, type RatingViewer } from '@/components/kids/course-rating-flow'
import { capaDoCurso } from '@/components/kids/curso/capa'
import Link from '@/components/kids/learning-link'
import { useFaixa } from '@/components/kids/moldura/faixa'
import { cn } from '@/lib/cn'
import type { CourseDetailView } from '@/lib/types'

/** O curso inteiro ao lado da aula: a de agora em azul, as feitas com o visto e as que ainda não abrem. */
export function ListaDeAulas({
  curso,
  cursoHref,
  aulaId,
  estrelasDaAtual = 0,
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
  estrelasDaAtual?: number
  /** A página do curso, para compartilhar depois de avaliar. */
  link: string | null
  quem: RatingViewer
  onFechar: () => void
}) {
  const faixa = useFaixa()
  const id = useId()
  const jovem = faixa !== null && desde(faixa, 'arquiteto')
  const crianca = faixa !== null && !desde(faixa, 'construtor')
  const avaliacao = (
    <CourseRatingFlow
      classificationPending={curso.ratingState === 'classification_pending'}
      courseSlug={curso.slug}
      courseTitle={curso.title}
      courseCover={curso.coverImageUrl}
      initialRating={curso.myRating}
      shareUrl={link}
      viewer={quem}
    />
  )
  if (faixa === 'faisca') {
    return (
      <Janela
        largura="larga"
        className="kz-minhas-aulas"
        titulo="Minhas aulas"
        onFechar={onFechar}
        ouvir={
          <>
            <ZappyOuvirButton
              compacto
              rotulo="Ouvir o nome do curso"
              textos={[
                'Minhas aulas.',
                curso.title,
                `Você já fez ${curso.progress.percent} por cento.`,
              ]}
            />
            <div className="kz-minhas-aulas__avaliar">{avaliacao}</div>
          </>
        }
      >
        <div className="sr-only">
          <Progresso feito={curso.progress.percent} total={100} rotulo="Progresso do curso" />
        </div>
        <nav aria-label="Lista de aulas do curso">
          <ol>
            {curso.modules.flatMap((modulo) =>
              modulo.lessons.map((aula) => {
                const agora = aula.id === aulaId
                const situacao = aula.locked
                  ? 'Abre depois da anterior'
                  : agora
                    ? 'Você está aqui'
                    : aula.completed
                      ? 'Feita'
                      : ''
                const nome = (
                  <>
                    <Foto src={capaDoCurso(curso.coverImageUrl)} />
                    <span className="kz-minhas-aulas__nome">
                      <b className="kz-nome">{aula.title}</b>
                      <Estrelas acesas={aula.completed ? 3 : agora ? estrelasDaAtual : 0} />
                      {situacao ? <span className="sr-only">{situacao}</span> : null}
                    </span>
                    <Ladrilho
                      {...(aula.locked
                        ? { icone: Lock, cor: 'cinza' }
                        : aula.completed && !agora
                          ? { icone: Check, cor: 'amarelo' }
                          : { icone: Play, cor: 'azul' })}
                    />
                  </>
                )
                return (
                  <li key={aula.id}>
                    {aula.locked ? (
                      <div aria-disabled="true">{nome}</div>
                    ) : (
                      <Link
                        href={`${cursoHref}/aulas/${encodeURIComponent(aula.id)}`}
                        aria-current={agora ? 'page' : undefined}
                        onClick={agora ? onFechar : undefined}
                      >
                        {nome}
                      </Link>
                    )}
                    <ZappyOuvirButton
                      compacto
                      rotulo={`Ouvir ${aula.title}`}
                      textos={[`${aula.title}.`, situacao]}
                    />
                  </li>
                )
              }),
            )}
          </ol>
        </nav>
      </Janela>
    )
  }
  return (
    <div className="kz-lista-de-aulas">
      <div className="kz-linha kz-lista-de-aulas__alto">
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
      <div>{avaliacao}</div>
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

/** No computador, a coluna junto à borda; na tela menor, a gaveta por cima da aula. */
export function AulasAoLado({
  aberta,
  onFechar,
  ...lista
}: { aberta: boolean } & ComponentProps<typeof ListaDeAulas>) {
  const faixa = useFaixa()
  // Abaixo de lg a gaveta cobre a aula. A coluna do computador deixa a aula
  // acessível, e a Janela da Faísca já cuida do foco em todos os tamanhos.
  const [estreita, setEstreita] = useState(false)
  useEffect(() => {
    if (faixa === 'faisca' || !window.matchMedia) return
    const tela = window.matchMedia('(width < 64rem)')
    const atualizar = () => setEstreita(tela.matches)
    atualizar()
    tela.addEventListener('change', atualizar)
    return () => tela.removeEventListener('change', atualizar)
  }, [faixa])
  const gaveta = estreita && aberta && faixa !== 'faisca'
  const painel = useModalA11y<HTMLElement>({
    open: gaveta,
    onClose: () => {
      // A avaliação usa o dialog nativo sobre a gaveta. Só ela recebe o primeiro Esc.
      if (!document.querySelector('dialog:modal')) onFechar()
    },
  })
  if (faixa === 'faisca') {
    // A janela abre sobre a aula sem encolher o palco nem o rodapé.
    return (
      <div
        className="contents kz-lista-em-janela"
        id="kids-lesson-outline"
        aria-hidden={!aberta || undefined}
      >
        {aberta ? <ListaDeAulas {...lista} onFechar={onFechar} /> : null}
      </div>
    )
  }
  return (
    <>
      <button
        type="button"
        onClick={onFechar}
        aria-label="Fechar lista de aulas"
        tabIndex={-1}
        aria-hidden="true"
        inert={!aberta}
        className={cn(
          'fixed inset-0 z-[60] bg-foreground/25 transition-opacity duration-300 motion-reduce:transition-none lg:hidden',
          aberta ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <aside
        ref={painel}
        aria-label="Aulas do curso"
        {...(gaveta ? { role: 'dialog', 'aria-modal': true, tabIndex: -1 } : {})}
        id="kids-lesson-outline"
        aria-hidden={!aberta || undefined}
        inert={!aberta}
        className={cn(
          'fixed inset-y-0 right-0 z-[61] flex w-(--lesson-outline-width) flex-col overflow-hidden bg-card transition-transform duration-300 ease-in-out motion-reduce:transition-none lg:z-40',
          aberta ? 'translate-x-0' : 'pointer-events-none translate-x-full',
        )}
      >
        <ListaDeAulas {...lista} onFechar={onFechar} />
      </aside>
    </>
  )
}
