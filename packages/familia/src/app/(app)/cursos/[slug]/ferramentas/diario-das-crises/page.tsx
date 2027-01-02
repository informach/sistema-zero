import { CrisisPage } from '@/components/familia/course-tools/crises/page'
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <CrisisPage slug={(await params).slug} tool="diario" />
}
