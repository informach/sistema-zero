import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { PublicPlayer } from '@/components/kids/public-player'
import { UsageChrome } from '@/components/kids/usage-chrome'
import { childMayOpenPublicationRoom } from '@/server/multiplayer-publication'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Jogar no Sistema Zero',
  description: 'Um projeto criado por uma criança no Sistema Zero. Jogue direto no navegador!',
  // É a ÚNICA rota anonimamente alcançável (link compartilhado). NÃO indexar: o
  // jogo de uma criança não deve aparecer em buscadores (descoberta/privacidade —
  // plataforma infantil). `force-dynamic` garante o header em toda resposta.
  robots: { index: false, follow: false },
}

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

/**
 * Página PÚBLICA (sem login) de jogar um projeto compartilhado do Mural. Fica
 * FORA do grupo `(app)` (sem a sidebar/chrome kids e SEM o gate de sessão) — o
 * link é aberto por família/amigos. Mostra só o jogo + o título; nenhum dado da
 * criança. O id é o UUID público do artefato (`playId`); inválido → 404.
 *
 * Na sessão da criança, o tempo aqui conta no limite dos pais como na área dela (Famílias e
 * Escolas, lote 4): sem isso, a criança fechada por tempo seguiria jogando os jogos do Mural.
 *
 * MP-45: a criança (a autora ou, desde 28/12/2026, quem joga o jogo de outra pessoa do Mural), com
 * a chave "Abrir salas de jogo" ligada (a mesma regra da aba "Jogar junto" do Estúdio), vê "Jogar junto", que leva à sala do jogo publicado
 * (`/jogar/<id>/sala`). Quem decide se a sala abre é o servidor.
 */
export default async function JogarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_RE.test(id)) notFound()
  const session = await getSession().catch(() => null)
  const jogarJunto = (await childMayOpenPublicationRoom(session, id))
    ? `/jogar/${id.toLowerCase()}/sala`
    : null
  return (
    <>
      <PublicPlayer id={id} jogarJunto={jogarJunto} />
      {session ? (
        <Suspense fallback={null}>
          <UsageChrome session={session} />
        </Suspense>
      ) : null}
    </>
  )
}
