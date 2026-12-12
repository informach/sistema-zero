const learningRoots = [
  '/aprender',
  '/cursos',
  '/oficinas',
  '/criador',
  '/criar',
  '/estudio',
  '/pinta',
  '/molda',
  '/pensa',
  '/progresso',
  '/ranking',
  '/meu-avatar',
  '/quarto',
  '/desafios',
  '/comunidade',
  '/recados',
  '/ajuda',
  '/como-fazer',
  '/arquipelago',
]

const accountRoots = ['/ajuda/entrar', '/aprender/bibliotecas']

/** Shared by document admission and navigation; billing and parental management use D. */
export function isLearningProfilePath(pathname: string) {
  if (accountRoots.some((root) => pathname === root || pathname.startsWith(`${root}/`)))
    return false
  return (
    pathname === '/' ||
    learningRoots.some((root) => pathname === root || pathname.startsWith(`${root}/`))
  )
}
