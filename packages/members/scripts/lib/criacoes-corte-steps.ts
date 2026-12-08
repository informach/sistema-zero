import type { CreationCutStepFile } from '../../src/application/creations/creation-cut-steps'
import type { CriacoesCorteStep } from './criacoes-corte-cli'

/**
 * Lote V7b-admin: o executor dos passos mora em `src/application/creations/creation-cut-steps.ts`
 * (o CLI e as rotas de administração usam o mesmo). Aqui fica só o resumo da tela do CLI.
 */
export {
  CREATION_CUT_STEP_FILE_VERSION,
  CreationActivationExpectedSchema,
  type CreationCutStepFile,
  CreationCutStepFileSchema,
  CreationCutStepRefusedError,
  parseCreationCutStepPreview,
  runCreationCutStep,
} from '../../src/application/creations/creation-cut-steps'

const STEP_TITLES: Record<CriacoesCorteStep, string> = {
  precopy: 'Pré-cópia dos arquivos (o legado segue vivo)',
  freeze: 'Pausa da fonte (freeze)',
  capture: 'Captura do corte',
  classify: 'Classificação automática (só fatos exatos do Auth)',
  import: 'Importação no escuro (admissão e commit por chave)',
  abort: 'Abort do corte aberto',
  unfreeze: 'Volta ao legado (apaga a cópia importada; o V1 nunca muda)',
  seal: 'Selo do manifesto (os pulados ficam registrados, com o motivo)',
  activate: 'Ativação da fonte canônica (CAS da pausa com o corte selado)',
  deactivate: 'Desativação (de volta à pausa, só sem escrita nativa)',
}

const V7A_STEPS = new Set<CriacoesCorteStep>(['seal', 'activate', 'deactivate'])

/** O resumo da tela: só contagens, nunca ids. */
export function formatCreationCutStepSummary(file: CreationCutStepFile, path: string): string {
  const lines = [
    `${STEP_TITLES[file.command]} · lote ${V7A_STEPS.has(file.command) ? 'V7a' : 'V4'} · ${file.phase === 'preview' ? 'prévia, nada foi gravado' : 'aplicado'}`,
    `Banco: ${file.database} · fonte ${file.sourceMode ?? 'sem controle'} · corte ${file.cutId ? 'aberto' : 'nenhum'}`,
  ]
  for (const [name, value] of Object.entries(file.summary)) {
    if (typeof value === 'number') lines.push(`  ${name}: ${value}`)
    else {
      const entries = Object.entries(value)
      lines.push(
        `  ${name}: ${entries.length ? entries.map(([key, n]) => `${key} ${n}`).join(' · ') : 'nenhum'}`,
      )
    }
  }
  lines.push(`${file.phase === 'preview' ? 'Prévia' : 'Resultado'} em ${path}`)
  return lines.join('\n')
}
