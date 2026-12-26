import { standaloneFamilyCourse } from '@sistemazero/core/course/family-standalone-courses'
import type { Metadata } from 'next'
import { safeLoginNext } from './login-next'

/** Só artes de divulgação. Não consulta a conta, a matrícula nem o conteúdo das aulas. */
export function publicCourseCover(slug: string): string | null {
  return standaloneFamilyCourse(slug) ? `/previas/cursos/${slug}.jpg` : null
}

type FamilyCourseCard = { title: string; coverImageUrl: string | null } & (
  | { courseSlug: string }
  | { slug: string }
)

/** Dados de apresentação apenas. Mantém a capa cadastrada e todos os direitos lidos do Members. */
export function presentFamilyCourse<T extends FamilyCourseCard>(
  course: T,
): Omit<T, 'title' | 'coverImageUrl'> & Pick<FamilyCourseCard, 'title' | 'coverImageUrl'> {
  const slug = 'courseSlug' in course ? course.courseSlug : course.slug
  const offer = standaloneFamilyCourse(slug)
  if (!offer) return course
  return {
    ...course,
    title: offer.title,
    coverImageUrl: course.coverImageUrl ?? publicCourseCover(slug),
  }
}

export function loginMetadata(next: unknown, publicUrl: string | undefined): Metadata {
  const login = { title: 'Entrar' }
  if (!publicUrl || !URL.canParse(publicUrl)) return login
  const base = new URL(publicUrl)
  if (!['https:', 'http:'].includes(base.protocol)) return login
  const path = safeLoginNext(next)
  const course = path?.startsWith('/cursos/')
    ? standaloneFamilyCourse(path.slice('/cursos/'.length))
    : null
  const title = course?.title ?? 'Sistema Zero Família'
  const description = course?.intro ?? 'Entre para acessar seus cursos e continuar de onde parou.'
  const cover = course && publicCourseCover(course.slug)
  const image = new URL(cover ?? '/android-chrome-512x512.png', base.origin).href
  return {
    ...login,
    openGraph: {
      type: 'website',
      siteName: 'Sistema Zero Família',
      locale: 'pt_BR',
      title,
      description,
      images: [{ url: image, alt: title, width: cover ? 1200 : 512, height: cover ? 630 : 512 }],
    },
    twitter: {
      card: cover ? 'summary_large_image' : 'summary',
      title,
      description,
      images: [image],
    },
  }
}
