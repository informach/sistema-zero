import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import type { MapaInicial } from '@/components/kids/bibliotecas/documento-inicial'
import { desenhoDoDocumento } from '@/components/kids/bibliotecas/etapa-com-mapa'
import { ArteDoDocumento } from '@/components/kids/bibliotecas/mapas/arte-do-documento'
import { jogoPedido } from '@/components/kids/construtor/matematica/tela'
import { mapaInicial } from '@/server/mapa-inicial'
import { roteiroDoMapa } from '@/server/roteiro-do-mapa'
import { getSession } from '@/server/session'
import { LibraryActivities } from './library-activities'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function BibliotecaPage({
  params,
  searchParams,
}: {
  params: Promise<{ libraryId: string }>
  searchParams?: Promise<{ jogo?: string | string[] }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { libraryId } = await params
  // O "Treinar: jogo NN" do simulado abre o mapa direto no jogo.
  const jogo = jogoPedido((await searchParams)?.jogo)
  if (!UUID.test(libraryId)) notFound()
  const primeiraLeitura = await mapaInicial(session, libraryId, true)
  if (!primeiraLeitura)
    return (
      <LibraryActivities
        key={`${session.id}:${libraryId}`}
        subjectKey={session.id}
        libraryId={libraryId}
        jogo={jogo}
        comAvaliacoes
      />
    )
  // O quadro e a espera saem de imediato. No mesmo stream, antecipar o JS e a
  // arte do nível confirmado, sem esperar o navegador montar e identificar a tela.
  return (
    <Suspense key={`${session.id}:${libraryId}`} fallback={<EsperaDaFaixa ferramenta="mapa" />}>
      <BibliotecaInicial leitura={primeiraLeitura} jogo={jogo} />
    </Suspense>
  )
}

async function BibliotecaInicial({ leitura, jogo }: { leitura: MapaInicial; jogo: number | null }) {
  const resposta = await leitura.dados
  const desenho = desenhoDoDocumento(resposta && 'page' in resposta ? resposta.page : undefined)
  const roteiro = jogo === null ? await roteiroDoMapa(desenho) : undefined
  return (
    <>
      <ArteDoDocumento desenho={desenho} comRoteiro={!!roteiro} />
      <LibraryActivities
        roteiro={roteiro}
        primeiraLeitura={leitura}
        desenho={desenho}
        subjectKey={leitura.subjectKey}
        libraryId={leitura.libraryId}
        jogo={jogo}
        comAvaliacoes
      />
    </>
  )
}
