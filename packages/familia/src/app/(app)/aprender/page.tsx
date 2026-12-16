import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { LearnCatalog } from '@/components/familia/learn/learn-catalog'
import { readAprender } from '@/server/aprender'

export const dynamic = 'force-dynamic'

/**
 * Aprender › Cursos e trilhas (Mesa da família, lote 4, prancha Aprender). A leitura mora em
 * `server/aprender.ts` (tudo em paralelo, cada parte em melhor esforço) e a tela em `LearnCatalog`;
 * a página só monta. A prévia da equipe mostra a coleção sem ler fato nenhum da pessoa.
 */
export default async function CatalogPage() {
  const read = await readAprender()
  if (read.kind === 'previa') return <CourseCollectionPreview courses={read.courses} skin="adult" />
  return <LearnCatalog data={read.data} />
}
