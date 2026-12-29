import { LearningDocument } from '@/components/familia/learn/learning-document'

export default function LearningLayout({ children }: { children: React.ReactNode }) {
  return <LearningDocument href="/aprender">{children}</LearningDocument>
}
