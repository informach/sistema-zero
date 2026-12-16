import type { PublicOwnCertificateList } from '@sistemazero/member-shell/lib/certificate-state'
import { dataCompleta, dataCurta } from './aprender-datas'
import type { CursoEmAndamento } from './aprender-percurso'
import type { Read } from './home-data'

/**
 * Meus certificados em Aprender (Mesa da família, lote 4, prancha Certificados): os tipos lidos no
 * servidor (`server/percurso.ts`) e as frases da lista e da prévia. Puro: a tela e a prova importam
 * daqui.
 */

export type CertificadoDaLista = PublicOwnCertificateList['certificates'][number]

export interface CertificadosDados {
  /** A primeira página dos certificados (a tela lê as seguintes). */
  lista: Read<PublicOwnCertificateList>
  /** Os cursos em andamento, que ainda vão gerar certificado; `null` na prévia da equipe. */
  emAndamento: Read<readonly CursoEmAndamento[]> | null
}

/** O endereço público para conferir o certificado (`/validar/<id>`). */
export const validarHref = (id: string) => `/validar/${encodeURIComponent(id)}`

/** "5 aulas" / "1 aula"; `null` sem o número. */
export function aulasDoCurso(count: number | null | undefined): string | null {
  if (typeof count !== 'number' || count <= 0) return null
  return count === 1 ? '1 aula' : `${count} aulas`
}

/**
 * A linha de baixo do certificado na lista: "com Vivianne Lima · 5 aulas · concluído em 28/11/2026".
 * O que não veio (quem apresenta, o número de aulas) some da frase.
 */
export function linhaDoCertificado(certificado: CertificadoDaLista): string {
  return [
    certificado.presenterName ? `com ${certificado.presenterName}` : null,
    aulasDoCurso(certificado.lessonCount),
    `concluído em ${dataCurta(certificado.completedAt)}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** A linha da prévia: "5 aulas, com Vivianne Lima · 28 de novembro de 2026". */
export function linhaDaPrevia(certificado: CertificadoDaLista): string {
  const quem = [
    aulasDoCurso(certificado.lessonCount),
    certificado.presenterName ? `com ${certificado.presenterName}` : null,
  ]
    .filter(Boolean)
    .join(', ')
  return [quem || null, dataCompleta(certificado.completedAt)].filter(Boolean).join(' · ')
}

/** O certificado que a prévia mostra: o escolhido, ou o primeiro que vale (não revogado). */
export function certificadoDaPrevia(
  certificados: readonly CertificadoDaLista[],
  escolhido: string | null,
): CertificadoDaLista | null {
  return (
    certificados.find((item) => item.id === escolhido && !item.revokedAt) ??
    certificados.find((item) => !item.revokedAt) ??
    null
  )
}
