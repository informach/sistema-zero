'use client'

import type { SchoolImportBatchView } from '@sistemazero/core/institutions'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'
import { needsAttention, rowOutcome } from '@/lib/school-import-view'
import { Chip } from '../escola-ui'

/** O teto do arquivo no navegador (o BFF e a borda aceitam até 512 KB no corpo). */
const MAX_FILE_BYTES = 450 * 1024

/** G8: escolher o arquivo e mandar a prévia. A prévia abre no endereço (`?planilha=`). */
export function ImportUpload() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function send(file: File) {
    setError(null)
    if (file.size > MAX_FILE_BYTES)
      return setError('O arquivo é grande demais. Divida a planilha em partes de até 500 alunos.')
    if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv')
      return setError('Mande a planilha em CSV. No Excel, use "Salvar como" e escolha "CSV UTF-8".')
    setLoading(true)
    const csv = await file.text()
    const result = await escolaFetch<{ batch?: { id: string }; ignoredColumns?: string[] }>(
      '/api/escola/planilhas',
      { body: { fileName: file.name.slice(0, 200), csv } },
    )
    setLoading(false)
    if (!result.ok || !result.body?.batch?.id)
      return setError(
        resultMessage(result, 'Não foi possível ler a planilha. Confira e mande de novo.'),
      )
    const params = new URLSearchParams({ planilha: result.body.batch.id })
    const ignored = (result.body.ignoredColumns ?? []).slice(0, 10).join('|')
    if (ignored) params.set('ignoradas', ignored)
    router.push(`/alunos/importar?${params.toString()}`)
  }

  return (
    <section className="escola-card" aria-labelledby="importar-enviar">
      <h2 id="importar-enviar">Mandar a planilha</h2>
      <div className="escola-field">
        <label htmlFor="importar-arquivo">Arquivo CSV da secretaria</label>
        <input
          id="importar-arquivo"
          className="escola-input"
          style={{ paddingTop: 12 }}
          type="file"
          accept=".csv,text/csv"
          disabled={loading}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void send(file)
          }}
        />
      </div>
      {loading ? (
        <p className="escola-sm" role="status">
          Lendo a planilha...
        </p>
      ) : null}
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="escola-sm escola-sub">
        Nada entra na escola agora: primeiro você confere cada linha.
      </p>
    </section>
  )
}

/** G8: a tabela da prévia, com "Pedem atenção" e "Todas". */
export function ImportPreviewTable({ batch }: { batch: SchoolImportBatchView }) {
  const attention = batch.rows.filter(needsAttention)
  const [all, setAll] = useState(attention.length === 0)
  const rows = all ? batch.rows : attention
  return (
    <section className="escola-card" aria-labelledby="importar-linhas">
      <div className="escola-spread">
        <h2 id="importar-linhas">
          {batch.fileName} · {batch.rowCount === 1 ? '1 linha' : `${batch.rowCount} linhas`}
        </h2>
        <fieldset
          className="escola-pills"
          aria-label="Quais linhas"
          style={{ border: 0, margin: 0, padding: 0 }}
        >
          <button
            type="button"
            className="escola-pill"
            aria-current={!all}
            onClick={() => setAll(false)}
          >
            Pedem atenção · {attention.length}
          </button>
          <button
            type="button"
            className="escola-pill"
            aria-current={all}
            onClick={() => setAll(true)}
          >
            Todas · {batch.rows.length}
          </button>
        </fieldset>
      </div>
      {rows.length === 0 ? (
        <p className="escola-sub">Nenhuma linha pede atenção. Confira em Todas e salve.</p>
      ) : (
        <div className="escola-scroll">
          <table className="escola-table">
            <thead>
              <tr>
                <th scope="col">Linha</th>
                <th scope="col">Aluno</th>
                <th scope="col">Turma</th>
                <th scope="col">Nascimento</th>
                <th scope="col">E-mail do responsável</th>
                <th scope="col">O que vai acontecer</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const outcome = rowOutcome(row)
                return (
                  <tr key={row.line}>
                    <td>{row.line}</td>
                    <td className="escola-b">{row.fullName ?? ''}</td>
                    <td>{row.className ?? ''}</td>
                    <td
                      className={row.outcome === 'erro' && !row.birthDate ? 'escola-b' : undefined}
                    >
                      {row.birthDateText ?? ''}
                    </td>
                    <td className={row.guardianEmail ? undefined : 'escola-sub'}>
                      {row.guardianEmail ?? 'sem e-mail'}
                    </td>
                    <td>
                      <Chip tone={outcome.tone}>{outcome.label}</Chip>
                      {outcome.note ? <p className="escola-xs escola-sub">{outcome.note}</p> : null}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

/** G8: salvar a prévia (as linhas prontas) ou voltar descartando. */
export function ImportSaveActions({
  batchId,
  ready,
  fix,
}: {
  batchId: string
  ready: number
  fix: number
}) {
  const router = useRouter()
  const [loading, setLoading] = useState<'salvar' | 'descartar' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(action: 'salvar' | 'descartar') {
    setLoading(action)
    setError(null)
    const result = await escolaFetch(`/api/escola/planilhas/${batchId}/${action}`)
    setLoading(null)
    if (!result.ok)
      return setError(resultMessage(result, 'Não deu certo agora. Tente de novo em instantes.'))
    router.refresh()
  }

  return (
    <div className="escola-form" style={{ gap: 10 }}>
      <div className="escola-wrap">
        <button
          type="button"
          className="escola-btn2"
          disabled={loading !== null}
          onClick={() => run('descartar')}
        >
          {loading === 'descartar' ? 'Descartando...' : 'Descartar e voltar'}
        </button>
        <button
          type="button"
          className="escola-btn"
          data-tone="brand"
          disabled={loading !== null || ready === 0}
          onClick={() => run('salvar')}
        >
          {loading === 'salvar'
            ? 'Salvando...'
            : ready === 1
              ? 'Salvar 1 aluno'
              : `Salvar ${ready} alunos`}
        </button>
      </div>
      {fix > 0 ? (
        <p className="escola-xs escola-sub">
          {fix === 1
            ? 'A linha para corrigir fica de fora. Corrija na planilha e mande de novo: ninguém duplica.'
            : `As ${fix} linhas para corrigir ficam de fora. Corrija na planilha e mande de novo: ninguém duplica.`}
        </p>
      ) : null}
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
