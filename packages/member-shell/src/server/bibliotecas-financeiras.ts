import casos from './casos-financeiros.json'

// Recebe somente cursos com acesso de estudo confirmado pelo Members na página do curso.
export function bibliotecasFinanceiras(
  app: 'familia' | 'escola',
  curso: { slug: string; viewMode: string },
) {
  const destino =
    app === 'familia'
      ? 'educacao-financeira-realizador-responsaveis'
      : 'educacao-financeira-realizador-educadores'
  return curso.viewMode === 'study' && curso.slug === destino ? casos[destino] : null
}
export type BibliotecaFinanceira = (typeof casos)[keyof typeof casos][number]
