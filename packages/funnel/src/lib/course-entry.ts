const introductions = [
  {
    slug: 'transformando-o-vilao-em-aliado',
    name: 'Helena',
    teacher: 'Helena Oliveira',
    art: '/comercial/40a17f65ba556395.svg',
    photo: '/comercial/e7a9afeab2d4666e.webp',
    lessons: 7,
    parts: 23,
    first: 'O vilão que não dá para tirar',
    question: 'Quando seu filho pede “só mais uma fase”, o que ele ainda está tentando fazer?',
    intro:
      'Na primeira aula, a Helena convida você a olhar para as escolhas que seu filho faz enquanto joga.',
  },
  {
    slug: 'como-ajudar-seu-filho-autista-nas-frustracoes',
    name: 'Vivi',
    teacher: 'a psicóloga Vivianne Lima',
    art: '/comercial/eb50eae10652a681.svg',
    photo: '/comercial/049e5bab2f155126.webp',
    lessons: 5,
    parts: 12,
    first: 'Crise não é desobediência, é comunicação',
    question:
      'Na hora de guardar o carrinho, Dedé chora. Volte um instante. O que aconteceu logo antes?',
    intro:
      'Na primeira aula, a Vivi mostra como um gesto pode ajudar a entender o que ficou difícil, mesmo quando faltam palavras.',
  },
]
export function courseIntroduction(slug?: string) {
  return introductions.find((c) => c.slug === slug)
}
export function courseEntry(slug: string | undefined, title: string, url: string) {
  const intro = courseIntroduction(slug)
  if (!intro) return undefined
  const base = new URL(url).origin
  const course = '/cursos/' + intro.slug
  const start = course + '/comecar'
  return {
    ...intro,
    title,
    login: base + '/login?next=' + encodeURIComponent(course),
    start,
    begin: base + '/login?next=' + encodeURIComponent(start),
    otp: base + '/entrada-curso',
  }
}
export type CourseEntry = NonNullable<ReturnType<typeof courseEntry>>
