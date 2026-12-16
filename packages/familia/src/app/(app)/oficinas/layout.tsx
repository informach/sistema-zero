import { LearningDocument } from '@/components/familia/learn/learning-document'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export default function LearningLayout({ children }: { children: React.ReactNode }) {
  return <LearningDocument href={FAMILIA_ROUTES.oficinas}>{children}</LearningDocument>
}
