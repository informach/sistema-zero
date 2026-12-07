/**
 * Mensagens ESPECÍFICAS para os 409 do salvar curso (antes: toast genérico com a
 * mensagem crua do upstream). O `hint` diz à UI o que fazer além do toast:
 * `reload` → o curso mudou em outra aba (reabrir o form sobre a versão fresca — NUNCA
 * rebasear as edições em silêncio, isso anularia a concorrência otimista); `slug` → o
 * endereço já é de outro curso.
 *
 * A Jornada do Criador saiu (12/2026): o formulário não escolhe mais posição e tira da
 * Jornada o curso antigo que ainda tinha uma (`legacyJourneyExit`), então os 409 de posição
 * ocupada e de curso de entrada sem Mural não chegam mais dele. Se um servidor antigo
 * mandar, o recado do próprio servidor aparece.
 */
export interface CourseSaveError {
  message: string
  hint?: 'reload' | 'slug'
}

export function courseSaveError(code: string, fallbackMessage: string): CourseSaveError {
  switch (code) {
    case 'CONCURRENCY_CONFLICT':
      return {
        message:
          'Este curso mudou em outra aba ou com outra pessoa. Feche e abra o formulário de novo para editar a versão mais nova.',
        hint: 'reload',
      }
    case 'DUPLICATE_SLUG':
      return { message: 'Outro curso já usa este endereço. Escolha outro.', hint: 'slug' }
    default:
      return { message: fallbackMessage }
  }
}
