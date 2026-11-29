import type { SourceConfig } from 'railway/iac'

// Forma literal conferida após desligar o toggle nativo de Institutions em staging.
// github() e source sem type injetariam uma branch que já não existe no estado qualificado.
export const STAGING_QUALIFIED_GITHUB_SOURCES = Object.freeze({
  institutions: Object.freeze({ type: 'github', repo: 'informach/sistema-zero' }),
} satisfies Record<'institutions', SourceConfig>)

export function qualifiedStagingSource(name: string): SourceConfig | undefined {
  return name === 'institutions' ? STAGING_QUALIFIED_GITHUB_SOURCES.institutions : undefined
}
