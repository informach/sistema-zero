import { Suspense } from 'react'
import { MissoesClient } from './missoes-client'

export const dynamic = 'force-dynamic'

export default async function MissoesDoComputadorPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>
}) {
  return (
    <Suspense>
      <MissoesClient {...(await params)} />
    </Suspense>
  )
}
