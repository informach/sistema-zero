import { OwnCreationLibrary } from '@sistemazero/member-shell/components/creator/own-creation-library'
import { PensaBoardLibrary } from '@sistemazero/member-shell/components/creator/pensa-board-library'
import { LearningLink } from '@sistemazero/member-shell/components/learning-link'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { notFound } from 'next/navigation'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export default async function OwnCreationLibraryPage({
  params,
}: {
  params: Promise<{ tool: string }>
}) {
  const { tool } = await params
  if (tool !== 'pinta' && tool !== 'molda' && tool !== 'studio' && tool !== 'pensa') notFound()
  const parent = parentSessionOf(await getSession())
  if (!parent) return <p>Entre com a sua conta para consultar suas criações.</p>
  return (
    <div className="sz-page space-y-6 py-8">
      <div className="space-y-3">
        <h1 className="sz-h1">
          Seu acervo do{' '}
          {tool === 'pinta'
            ? 'Pinta'
            : tool === 'molda'
              ? 'Molda'
              : tool === 'pensa'
                ? 'Pensa'
                : 'Estúdio'}
        </h1>
        <LearningLink className="sz-link" href="/criar" prefetch={false}>
          Voltar para Criar
        </LearningLink>
      </div>
      {tool === 'pensa' ? (
        <PensaBoardLibrary accountId={parent.userId} sessionId={parent.sessionId} />
      ) : (
        <OwnCreationLibrary tool={tool} accountId={parent.userId} sessionId={parent.sessionId} />
      )}
    </div>
  )
}
