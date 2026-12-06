import type { SourceConfig } from 'railway/iac'

// Forma literal conferida após desligar o toggle nativo de Institutions em staging.
// github() e source sem type injetariam uma branch que já não existe no estado qualificado.
// O serviço de IA (05/12/2026) nasceu sem origem e entra igual: sem branch, sem autodeploy nativo
// (quem publica é o CI, pelo sha validado).
export const STAGING_QUALIFIED_GITHUB_SOURCES = Object.freeze({
  institutions: Object.freeze({ type: 'github', repo: 'informach/sistema-zero' }),
  ai: Object.freeze({ type: 'github', repo: 'informach/sistema-zero' }),
} satisfies Record<'institutions' | 'ai', SourceConfig>)

export function qualifiedStagingSource(name: string): SourceConfig | undefined {
  if (name === 'institutions') return STAGING_QUALIFIED_GITHUB_SOURCES.institutions
  if (name === 'ai') return STAGING_QUALIFIED_GITHUB_SOURCES.ai
  return undefined
}
