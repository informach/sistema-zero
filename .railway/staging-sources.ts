import type { SourceConfig } from 'railway/iac'

// Forma literal conferida após desligar o toggle nativo de Institutions em staging.
// github() e source sem type injetariam uma branch que já não existe no estado qualificado.
// App Escola (A1 do Sistema Zero Escola, 05/12/2026): nasce na mesma ordem do Institutions
// (serviço criado no painel a partir da branch staging, sem diretório raiz, e o toggle nativo
// desligado), então a forma esperada depois do desligamento é a mesma. Só vale com o serviço na
// IaC (`staging-gates.mjs`). Conferir com `ESCOLA_SERVICE_ID=<id> railway config plan` antes de
// criar a variável de repositório: o plano não pode mudar a origem.
export const STAGING_QUALIFIED_GITHUB_SOURCES = Object.freeze({
  institutions: Object.freeze({ type: 'github', repo: 'informach/sistema-zero' }),
  escola: Object.freeze({ type: 'github', repo: 'informach/sistema-zero' }),
} satisfies Record<'institutions' | 'escola', SourceConfig>)

export function qualifiedStagingSource(name: string): SourceConfig | undefined {
  if (name === 'institutions') return STAGING_QUALIFIED_GITHUB_SOURCES.institutions
  if (name === 'escola') return STAGING_QUALIFIED_GITHUB_SOURCES.escola
  return undefined
}
