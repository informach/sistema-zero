import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { Inicio } from '@/components/familia/home/inicio'
import { jogoMaisRecente } from '@/components/familia/home/jogo-publicado'
import { SchoolOnlyHome } from '@/components/familia/school/school-only-home'
import { homeRequest, readHome } from '@/server/home'
import { kidsBaseUrl } from '@/server/kids-url'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * O Início do Família (Mesa da família, lote 2). Tudo é lido no servidor (`readHome`); aqui só a
 * escolha da página: a prévia da equipe, o Início da família que só tem o acesso da escola
 * (prancha InicioEscola) ou o Início (`Inicio`, que escolhe a variação pelas leituras).
 */
export default async function HomePage() {
  const user = await getSession()
  const now = new Date()
  const home = await readHome(() => homeRequest(user), user, now)
  if (home.kind === 'cursos-falharam')
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (home.kind === 'previa') return <CourseCollectionPreview courses={home.courses} skin="adult" />

  // Lote F (F7): a família que só tem o acesso da escola vê o Início da escola.
  if (home.escola) return <SchoolOnlyHome apelido={user?.firstName} items={home.escola} now={now} />

  // O jogo publicado de UMA criança toca no Kids (endereço absoluto, só do servidor).
  const only = home.children.length === 1 ? home.children[0] : null
  const game = only ? jogoMaisRecente(only) : null
  const origin = kidsBaseUrl()?.origin ?? null
  const playUrl =
    game?.playId && origin
      ? new URL(`/jogar/${encodeURIComponent(game.playId)}`, origin).toString()
      : null
  return (
    <Inicio
      viewerId={isOwnAdultAccountSession(user) ? user?.id : undefined}
      home={home}
      now={now}
      apelido={user?.firstName}
      playUrl={playUrl}
    />
  )
}
