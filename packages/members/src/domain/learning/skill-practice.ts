import {
  type ChildSkillsView,
  isSkillList,
  type SkillHighlight,
  type SkillId,
  sortSkillCounts,
} from '@sistemazero/core/skills'
import type { SkillFacts } from '../ports/learning-repository.port'

/**
 * A soma do Mapa de habilidades de uma criança (Famílias e Escolas, lote 6; telas B5 e B6). Conta,
 * para cada habilidade que a aula marca:
 * - cada parte de aula concluída no período;
 * - cada objetivo cumprido pela PRIMEIRA vez no período (verificar de novo um objetivo que já
 *   tinha passado, neste período ou antes, não soma outra vez).
 * Questões de quiz não entram nesta soma (a tela dos pais fala de partes e objetivos; a marcação da
 * questão serve ao relatório da escola). A marcação vem da estrutura publicada de agora.
 *
 * A habilidade da semana é a mais praticada na semana. O fato que a conta é o objetivo dela que
 * pediu mais verificações do projeto até passar; sem objetivo, as partes concluídas.
 */
export function childSkillsView(
  facts: SkillFacts,
  windows: { weekFrom: Date; monthFrom: Date },
): ChildSkillsView {
  const { weekFrom, monthFrom } = windows
  const titles = new Map<string, string>()
  const sectionSkills = new Map<string, SkillId[]>()
  const checks = new Map<string, { skills: SkillId[]; label: string }>()
  for (const lesson of facts.lessons) {
    titles.set(lesson.lessonId, lesson.lessonTitle)
    for (const section of lesson.sections) {
      const at = `${lesson.lessonId}:${section.id}`
      if (isSkillList(section.skills)) sectionSkills.set(at, section.skills)
      const projectChecks =
        (section.completion as { projectChecks?: unknown[] } | undefined)?.projectChecks ?? []
      for (const check of projectChecks) {
        const c = check as { id?: unknown; label?: unknown; skills?: unknown } | null
        if (c && typeof c.id === 'string' && isSkillList(c.skills))
          checks.set(`${at}:${c.id}`, {
            skills: c.skills,
            label: typeof c.label === 'string' ? c.label : '',
          })
      }
    }
  }

  const week: Partial<Record<SkillId, number>> = {}
  const month: Partial<Record<SkillId, number>> = {}
  const add = (into: Partial<Record<SkillId, number>>, skills: SkillId[]) => {
    for (const skill of skills) into[skill] = (into[skill] ?? 0) + 1
  }

  const weekSections = new Map<SkillId, { count: number; at: Date; lessonId: string }>()
  for (const done of facts.completions) {
    const skills = sectionSkills.get(`${done.lessonId}:${done.sectionId}`)
    if (!skills) continue
    if (done.completedAt >= monthFrom) add(month, skills)
    if (done.completedAt < weekFrom) continue
    add(week, skills)
    for (const skill of skills) {
      const seen = weekSections.get(skill)
      weekSections.set(skill, {
        count: (seen?.count ?? 0) + 1,
        at: seen && seen.at > done.completedAt ? seen.at : done.completedAt,
        lessonId: seen && seen.at > done.completedAt ? seen.lessonId : done.lessonId,
      })
    }
  }

  const verifications = [...facts.verifications].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  )
  const before = new Set(
    facts.passedBefore.map((item) => `${item.lessonId}:${item.sectionId}:${item.checkId}`),
  )
  // A primeira vez que cada objetivo passou (o que já tinha passado antes não entra).
  const firstPass = new Map<string, Date>()
  for (const verification of verifications) {
    for (const result of verification.results) {
      if (!result.passed) continue
      const at = `${verification.lessonId}:${verification.sectionId}:${result.checkId}`
      if (!checks.has(at) || before.has(at) || firstPass.has(at)) continue
      firstPass.set(at, verification.createdAt)
    }
  }
  const firstInWeek = new Map<string, Date>()
  for (const [at, passedAt] of firstPass) {
    if (passedAt >= monthFrom) add(month, checks.get(at)!.skills)
    if (passedAt < weekFrom) continue
    add(week, checks.get(at)!.skills)
    firstInWeek.set(at, passedAt)
  }

  const weekCounts = sortSkillCounts(week)
  const top = weekCounts[0]?.skill
  let highlight: SkillHighlight | null = null
  if (top) {
    let best: { label: string; attempts: number; lessonId: string; at: Date } | null = null
    for (const [at, passedAt] of firstInWeek) {
      const check = checks.get(at)!
      if (!check.skills.includes(top) || !check.label) continue
      const [lessonId, sectionId] = at.split(':')
      const attempts = verifications.filter(
        (v) => v.lessonId === lessonId && v.sectionId === sectionId && v.createdAt <= passedAt,
      ).length
      if (!best || attempts > best.attempts || (attempts === best.attempts && passedAt > best.at))
        best = { label: check.label, attempts, lessonId: lessonId!, at: passedAt }
    }
    const sections = weekSections.get(top)
    if (best)
      highlight = {
        skill: top,
        kind: 'objective',
        label: best.label,
        attempts: best.attempts,
        lessonTitle: titles.get(best.lessonId) ?? '',
      }
    else if (sections)
      highlight = {
        skill: top,
        kind: 'sections',
        count: sections.count,
        lessonTitle: titles.get(sections.lessonId) ?? '',
      }
  }
  return { week: weekCounts, month: sortSkillCounts(month), highlight }
}
