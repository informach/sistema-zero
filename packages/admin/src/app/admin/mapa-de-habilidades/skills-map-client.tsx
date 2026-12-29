'use client'

import { SKILL_IDS, SKILLS } from '@sistemazero/core/skills'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { usePlatform } from '@/components/admin/platform-provider'
import { CursosTabs } from '@/components/admin/section-tabs'
import { apiGet } from '@/lib/api'
import type { SkillsCoverageCourseView } from '@/lib/types'

/**
 * Mapa de habilidades (Admin › Conteúdo; Famílias e Escolas, lote 6): a lista única das seis
 * habilidades, com as três faces e os códigos da BNCC, e quanto de cada curso já está marcado.
 * A marcação mora no editor de cada aula (na parte, no objetivo e na questão do quiz).
 */
export function SkillsMapClient() {
  const platform = usePlatform()
  return (
    <div className="space-y-8">
      <AdminHeader
        title="Mapa de habilidades"
        description="As seis habilidades que as famílias e as escolas leem, e quanto de cada curso já está marcado."
      />
      <CursosTabs />
      <SkillsList />
      <Coverage key={platform} platform={platform} />
    </div>
  )
}

function SkillsList() {
  return (
    <section aria-labelledby="skills-list" className="space-y-3">
      <h2 id="skills-list" className="font-semibold text-lg">
        As seis habilidades
      </h2>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {SKILL_IDS.map((id) => {
          const skill = SKILLS[id]
          return (
            <li key={id}>
              <Card className="h-full">
                <CardContent className="space-y-2 p-4 text-sm">
                  <h3 className="font-semibold text-base">{skill.title}</h3>
                  <p>
                    <span className="font-medium">No jogo:</span> {skill.inGame}
                  </p>
                  <p>
                    <span className="font-medium">Na vida:</span> {skill.inLife}
                  </p>
                  <p>
                    <span className="font-medium">A plataforma registra:</span> {skill.records}
                  </p>
                  <p className="text-muted-foreground">
                    {skill.bncc.length
                      ? `BNCC Computação: ${skill.bncc.join(', ')}`
                      : 'Competências gerais da BNCC (sem código de Computação)'}
                  </p>
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">Dica para a família:</span>{' '}
                    {skill.support} Aula {skill.parentLesson.number} de{' '}
                    {skill.parentLesson.courseTitle}: {skill.parentLesson.title}.
                  </p>
                </CardContent>
              </Card>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const of = (marked: number, total: number) => (total ? `${marked} de ${total}` : 'nenhum')

function Coverage({ platform }: { platform: 'kids' | 'adult' }) {
  const [courses, setCourses] = useState<SkillsCoverageCourseView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async () => {
    setFailed(false)
    setCourses(null)
    try {
      const body = await apiGet<{ courses: SkillsCoverageCourseView[] }>(
        `/api/members/skills/marcacao?audience=${platform}`,
      )
      setCourses(body.courses)
    } catch {
      setFailed(true)
    }
  }, [platform])
  useEffect(() => {
    void load()
  }, [load])
  return (
    <section aria-labelledby="skills-coverage" className="space-y-3">
      <div className="space-y-1">
        <h2 id="skills-coverage" className="font-semibold text-lg">
          Marcação nos cursos
        </h2>
        <p className="text-muted-foreground text-sm">
          Conta as aulas publicadas. A marcação é feita no editor de cada aula: na parte, em cada
          objetivo e em cada questão do quiz. O Mapa da criança, na área dos pais, conta as partes e
          os objetivos; as questões entram no relatório da escola.
        </p>
      </div>
      {failed ? (
        <LoadError what="a marcação dos cursos" onRetry={() => void load()} />
      ) : courses === null ? (
        <div className="flex justify-center p-6">
          <Spinner />
        </div>
      ) : courses.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nenhum curso nesta comunidade.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th scope="col" className="p-3 font-medium">
                  Curso
                </th>
                <th scope="col" className="p-3 font-medium">
                  Partes marcadas
                </th>
                <th scope="col" className="p-3 font-medium">
                  Objetivos marcados
                </th>
                <th scope="col" className="p-3 font-medium">
                  Questões marcadas
                </th>
                <th scope="col" className="p-3 font-medium">
                  Marcas por habilidade
                </th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.courseId} className="border-t align-top">
                  <th scope="row" className="p-3 text-left font-medium">
                    {course.title}
                    <span className="block font-normal text-muted-foreground text-xs">
                      {course.publishedLessons
                        ? `${course.publishedLessons} ${course.publishedLessons === 1 ? 'aula publicada' : 'aulas publicadas'}`
                        : 'sem aulas publicadas'}
                      {course.status === 'draft' ? ' · rascunho' : ''}
                    </span>
                  </th>
                  <td className="p-3 tabular-nums">{of(course.markedSections, course.sections)}</td>
                  <td className="p-3 tabular-nums">
                    {of(course.markedObjectives, course.objectives)}
                  </td>
                  <td className="p-3 tabular-nums">
                    {of(course.markedQuestions, course.questions)}
                  </td>
                  <td className="p-3 text-muted-foreground">
                    {SKILL_IDS.filter((id) => course.bySkill[id] > 0)
                      .map((id) => `${SKILLS[id].title} ${course.bySkill[id]}`)
                      .join(' · ') || 'nenhuma'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
