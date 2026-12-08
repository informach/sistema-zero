/**
 * Extensões do Estúdio ainda em construção (decisão de 06/12/2026). Enquanto o id estiver nesta
 * lista, um projeto que a declara não sai das mãos de quem o fez: não é publicado no Mural nem
 * no mural da escola, não é remixado e não vira modelo de aula. A equipe instala a extensão pelo
 * laboratório do editor; o aluno nunca a recebe por um projeto copiado.
 *
 * No lançamento, o id sai da lista e todos os bloqueios caem juntos. A lista acompanha as
 * extensões `catalogVisibility: 'unlisted'` do Estúdio (`unreleased-extensions` tem um teste de
 * paridade no pacote do Estúdio).
 *
 * Função pura, sem dependências: serve ao servidor de cada caminho e ao editor.
 */
export const STUDIO_UNRELEASED_EXTENSION_IDS: readonly string[] = Object.freeze([
  'multiplayer',
  // A Cena Viva saiu da lista no C7b-a (07/12/2026), com a trava das falas gravadas no lugar
  // (`recorded-voice.ts`): o projeto dela vai ao Mural sem a voz da criança.
])

/** A frase da recusa, a mesma em todos os caminhos. */
export const STUDIO_UNRELEASED_EXTENSION_REFUSAL =
  'Este projeto usa uma ferramenta que ainda está em construção e não pode ser publicado nem copiado por enquanto. O projeto foi preservado.'

/**
 * `true` quando o documento declara alguma extensão da lista em `installedExtensions[].id`
 * (projetos JavaScript, Python e Pro). Formato inválido conta como "não usa": a validação do
 * documento continua com o esquema de cada caminho.
 */
export function studioProjectUsesUnreleasedExtension(project: unknown): boolean {
  if (!project || typeof project !== 'object') return false
  const installed = (project as { installedExtensions?: unknown }).installedExtensions
  if (!Array.isArray(installed)) return false
  return installed.some(
    (extension) =>
      !!extension &&
      typeof extension === 'object' &&
      typeof (extension as { id?: unknown }).id === 'string' &&
      STUDIO_UNRELEASED_EXTENSION_IDS.includes((extension as { id: string }).id),
  )
}
