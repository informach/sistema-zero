'use client'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { PensaReadonlyBoard } from '@/components/editor/pensa-initial-board-editor'

export function PensaSubmissionCard({ project }: { project: unknown }) {
  const result = PensaBoardDocumentSchema.safeParse(project)
  return result.success ? (
    <PensaReadonlyBoard document={result.data} />
  ) : (
    <p role="alert">
      Atualize o painel para abrir esta versão do quadro. A cópia foi mantida e pode ser baixada.
    </p>
  )
}
