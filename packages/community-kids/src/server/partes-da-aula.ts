import { type ParteDaAula, partesDaAula } from '@/components/kids/explorador/explorador-parts'
import { shell } from './shell-context'

/**
 * As partes de uma aula (o Início e o Curso do Explorador mostram em qual a criança está). Lê o
 * detalhe da aula pela mesma rota da aula, que só lê. Falha = sem as bolinhas, nunca sem a página.
 */
export async function lerPartesDaAula(slug: string, lessonId: string): Promise<ParteDaAula[]> {
  const lesson = await shell.gateway
    .gatewayFetchReadonly<{ sectionProgress?: Parameters<typeof partesDaAula>[0] }>(
      `/members/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}`,
      { timeoutMs: 1500, query: { audience: 'kids' } },
    )
    .catch(() => null)
  return lesson?.status === 200 ? partesDaAula(lesson.body?.sectionProgress) : []
}

/** As partes da aula de um endereço `/cursos/<curso>/aulas/<aula>`. */
export async function partesDaRetomada(href: string | undefined): Promise<ParteDaAula[]> {
  const match = href?.match(/^\/cursos\/([^/?#]+)\/aulas\/([^/?#]+)/)
  return match?.[1] && match[2]
    ? lerPartesDaAula(decodeURIComponent(match[1]), decodeURIComponent(match[2]))
    : []
}
