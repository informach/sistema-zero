'use client'

import {
  COURSE_HEALTH_PRIVACY_FLOOR,
  type CourseHealthView,
  courseHealthHighlights,
  minuteRangeLabel,
} from '@sistemazero/core/course-health'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { LoadError } from '@/components/admin/empty-state'
import { apiGet } from '@/lib/api'

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: CourseHealthView }

function amount(value: number | null): string {
  return value === null ? '—' : String(value)
}

function share(value: number | null): string {
  return value === null ? 'sem número' : `${Math.round(value * 100)}%`
}

/**
 * Editor do curso › Saúde (proposta de melhoria do admin, Lote 11). Por aula: quem chegou, quem
 * terminou (e quanto isso é de quem começou o curso), as dúvidas com o minuto mais citado e quem
 * baixou o material. No curso: quem voltou depois de 30 dias. Grupos com menos de 10 pessoas
 * não aparecem, e "O que olhar primeiro" usa só os números que aparecem.
 */
export function CourseHealthPanel({ courseId }: { courseId: string }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [tick, setTick] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<CourseHealthView>(`/api/members/course-health/${courseId}`, {
      signal: controller.signal,
    })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [courseId, tick])

  if (load.state === 'loading')
    return (
      <Card className="py-10 text-center text-muted-foreground">
        <Spinner className="mx-auto" />
      </Card>
    )
  if (load.state === 'error')
    return (
      <Card>
        <LoadError what="a saúde do curso" onRetry={() => setTick((v) => v + 1)} />
      </Card>
    )

  const view = load.data
  const highlights = courseHealthHighlights(view)
  return (
    <div className="space-y-6">
      <section aria-labelledby="saude-olhar" className="space-y-2">
        <h2 id="saude-olhar" className="text-sm font-semibold">
          O que olhar primeiro
        </h2>
        {highlights.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nada chama atenção nos números que aparecem.
          </p>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {highlights.map((item) => (
              <li key={`${item.kind}:${item.lessonId ?? 'curso'}`}>
                {item.text}{' '}
                {item.kind === 'duvidas' && item.lessonId ? (
                  <Link
                    href={`/admin/duvidas?aula=${item.lessonId}`}
                    className="text-primary underline"
                  >
                    Ver as dúvidas
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="saude-curso" className="grid gap-3 sm:grid-cols-3">
        <h2 id="saude-curso" className="sr-only">
          O curso
        </h2>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Começaram</p>
          <p className="text-2xl font-semibold">{amount(view.starters)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Terminaram todas as aulas</p>
          <p className="text-2xl font-semibold">{amount(view.finishers)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Voltaram depois de 30 dias</p>
          <p className="text-2xl font-semibold">{share(view.returnRate)}</p>
          <p className="text-xs text-muted-foreground">
            {amount(view.returned)} de {amount(view.eligibleForReturn)} que concluíram a primeira
            aula há 30 dias ou mais
          </p>
        </Card>
      </section>
      <section aria-labelledby="saude-aulas" className="space-y-2">
        <h2 id="saude-aulas" className="text-sm font-semibold">
          Por aula
        </h2>
        {view.lessons.length === 0 ? (
          <p className="text-sm text-muted-foreground">O curso ainda não tem aula publicada.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Aula</TableHead>
                <TableHead>Chegaram</TableHead>
                <TableHead>Terminaram</TableHead>
                <TableHead>Dúvidas (180 dias)</TableHead>
                <TableHead>Baixaram material obrigatório</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {view.lessons.map((lesson) => (
                <TableRow key={lesson.lessonId}>
                  <TableCell>
                    <span className="block">{lesson.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {lesson.moduleTitle}
                    </span>
                  </TableCell>
                  <TableCell>{amount(lesson.reached)}</TableCell>
                  <TableCell>
                    {amount(lesson.completed)}
                    {lesson.completedRate !== null
                      ? ` (${share(lesson.completedRate)} de quem começou)`
                      : ''}
                  </TableCell>
                  <TableCell>
                    {lesson.questions === null ? (
                      '—'
                    ) : lesson.questions === 0 ? (
                      'Nenhuma'
                    ) : (
                      <Link
                        href={`/admin/duvidas?aula=${lesson.lessonId}`}
                        className="text-primary underline"
                      >
                        {lesson.questions}
                        {lesson.busiestMinute
                          ? `, ${lesson.busiestMinute.questions} ${minuteRangeLabel(lesson.busiestMinute.minute)}`
                          : ''}
                      </Link>
                    )}
                  </TableCell>
                  <TableCell>
                    {lesson.hasMaterials ? amount(lesson.downloaded) : 'Sem material obrigatório'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {view.questionsState === 'unavailable' ? (
          <p className="text-sm text-muted-foreground" role="status">
            As dúvidas estão indisponíveis enquanto a fonte de recados aguarda liberação. Os demais
            dados da aula continuam disponíveis.
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Chegar é abrir ou concluir a aula; os números contam cada aluno (uma conta adulta ou uma
          criança). Grupos com menos de {COURSE_HEALTH_PRIVACY_FLOOR} pessoas não aparecem. O traço
          indica contagem protegida, inclusive quando o complemento é pequeno; não indica zero.{' '}
          {view.downloadsSince
            ? `A contagem de quem baixou o material começou em ${new Date(view.downloadsSince).toLocaleDateString('pt-BR')}.`
            : 'O início da coleta de downloads não foi registrado. A contagem considera materiais obrigatórios e os mesmos alunos que concluíram a aula.'}
        </p>
      </section>
    </div>
  )
}
