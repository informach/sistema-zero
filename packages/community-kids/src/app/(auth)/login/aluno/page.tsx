import { type ConsultaDeEntrada, EntradaDoCriador } from '../entrada-do-criador'

export const dynamic = 'force-dynamic'

/** Também permite trocar de perfil quando já há um aluno com sessão neste aparelho. */
export default async function StudentLoginPage({
  searchParams,
}: {
  searchParams: Promise<ConsultaDeEntrada>
}) {
  return <EntradaDoCriador query={await searchParams} />
}
