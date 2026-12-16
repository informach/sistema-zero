import { LearningDocument } from '@/components/familia/learn/learning-document'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/** As oficinas ao vivo em Aprender (lote 4): o mesmo dono documental da sala de cada encontro. */
export default function WorkshopsLayout({ children }: { children: React.ReactNode }) {
  return <LearningDocument href={FAMILIA_ROUTES.oficinas}>{children}</LearningDocument>
}
