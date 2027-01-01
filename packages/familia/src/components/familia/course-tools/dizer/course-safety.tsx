'use client'
import { useProfiles } from '../profiles'
import { Protecao } from './protecao'
export function CourseSafety({
  slug,
  course,
  preview,
}: {
  slug: string
  course: string
  preview: boolean
}) {
  const { child } = useProfiles(slug, preview)
  return <Protecao slug={slug} course={course} girl={child?.answers.nome?.pronoun === 'ela'} />
}
