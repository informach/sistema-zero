'use client'

import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView, LearningAreaView } from '@sistemazero/core/band-authoring'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { Button } from '@sistemazero/ui/button'
import { Select } from '@sistemazero/ui/select'
import { Switch } from '@sistemazero/ui/switch'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CreatorBandMatrix } from '@/components/admin/creator-band-matrix'
import { LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { ToolPolicyHistory } from '@/components/admin/tool-policy-history'
import { apiSend } from '@/lib/api'
import {
  bandName,
  MOLDA_LEVEL_OPTIONS,
  type MoldaLevel,
  moldaLevel,
  PINTA_LEVEL_OPTIONS,
  type PintaLevel,
  pintaLevel,
  sameCapabilities,
  TOOL_SWITCH_ROWS,
  toolPolicyIssues,
  withCapability,
  withMoldaLevel,
  withPintaLevel,
} from '@/lib/band-tracks-admin'
import { canWriteRole } from '@/lib/types'
import { errorMessage, FaixasHeader, Loading, Panel, useRead } from '../faixas-shared'

type Policy = ReadonlyMap<AgeBand, readonly CreatorCapability[]>
type ToolsResponse = {
  bands: { band: string; capabilities: CreatorCapability[]; revision: string | null }[]
}

function policyOf(response: ToolsResponse): Policy {
  return new Map(
    AGE_BANDS.map((band): [AgeBand, readonly CreatorCapability[]] => [
      band,
      response.bands.find((item) => item.band === band)?.capabilities ?? [],
    ]),
  )
}

const capsOf = (policy: Policy, band: AgeBand): readonly CreatorCapability[] =>
  policy.get(band) ?? []
const withBand = (policy: Policy, band: AgeBand, capabilities: readonly CreatorCapability[]) =>
  new Map(policy).set(band, capabilities)

const isPintaLevel = (value: string): value is PintaLevel =>
  PINTA_LEVEL_OPTIONS.some((option) => option.value === value)
const isMoldaLevel = (value: string): value is MoldaLevel =>
  MOLDA_LEVEL_OPTIONS.some((option) => option.value === value)

/**
 * Faixas e trilhas › Recursos das ferramentas (prancha Adm-Recursos): o que cada faixa libera no
 * Estúdio, no Pinta, no Molda, no Pensa, no Zappy, na Ponte e no Pro. A política vale para quem
 * está na faixa; o que uma faixa já liberou nunca é retirado da criança (o Members guarda).
 */
export function RecursosClient({ currentRole }: { currentRole: string }) {
  const canWrite = canWriteRole(currentRole)
  const tools = useRead<ToolsResponse>('/api/members/faixas/ferramentas')
  const catalog = useRead<{ bands: AgeBandSettingsView[]; areas: LearningAreaView[] }>(
    '/api/members/faixas',
  )
  const [saved, setSaved] = useState<Policy | null>(null)
  const [draft, setDraft] = useState<Policy | null>(null)
  const [busy, setBusy] = useState(false)
  const [revisions, setRevisions] = useState<ReadonlyMap<string, string | null>>(new Map())

  useEffect(() => {
    if (tools.load.state !== 'ready') return
    const policy = policyOf(tools.load.data)
    setSaved(policy)
    setDraft(policy)
    setRevisions(new Map(tools.load.data.bands.map((entry) => [entry.band, entry.revision])))
  }, [tools.load])

  // Os nomes editados das faixas; sem eles (a leitura falhou), os nomes padrão.
  const bands = catalog.load.state === 'ready' ? catalog.load.data.bands : null
  const changed =
    saved && draft
      ? AGE_BANDS.filter((band) => !sameCapabilities(capsOf(saved, band), capsOf(draft, band)))
      : []
  const issues = draft
    ? AGE_BANDS.flatMap((band) =>
        toolPolicyIssues(capsOf(draft, band)).map((issue) => `${bandName(bands, band)}: ${issue}`),
      )
    : []

  const update = (band: AgeBand, capabilities: readonly CreatorCapability[]) =>
    setDraft((current) => (current ? withBand(current, band, capabilities) : current))

  const save = async () => {
    if (!draft || !saved || busy) return
    setBusy(true)
    let next: Policy = saved
    try {
      // Uma faixa por vez: a que falhar fica com a mudança na tela e as anteriores ficam gravadas.
      for (const band of changed) {
        const result = await apiSend<{
          band: AgeBand
          capabilities: CreatorCapability[]
          revision: string
        }>(`/api/members/faixas/${band}/ferramentas`, 'PUT', {
          capabilities: capsOf(draft, band),
          expectedRevision: revisions.get(band) ?? null,
        })
        next = withBand(next, band, result.capabilities)
        setSaved(next)
        setRevisions((previous) => new Map(previous).set(band, result.revision))
      }
      setDraft(next)
      toast.success('Recursos das faixas salvos.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const id = (row: string, band: AgeBand) => `recurso-${row}-${band}`

  return (
    <div className="space-y-6">
      <FaixasHeader
        action={
          <Button
            size="lg"
            onClick={save}
            disabled={!canWrite || busy || changed.length === 0 || issues.length > 0}
          >
            Salvar
          </Button>
        }
      />
      {canWrite ? null : <ReadOnlyNotice />}
      {tools.load.state === 'loading' || (tools.load.state === 'ready' && !draft) ? (
        <Loading what="os recursos das faixas" />
      ) : tools.load.state === 'error' || !draft ? (
        <LoadError what="os recursos das faixas" onRetry={tools.reload} />
      ) : (
        <>
          <CreatorBandMatrix policy={draft} />
          <ToolPolicyHistory key={JSON.stringify([...revisions])} />
          <Panel title="O que cada faixa libera" titleId="recursos-titulo">
            {/* Os rótulos sr-only absolutos ficam contidos nesta área rolável. */}
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[860px] text-[15px]">
                <thead>
                  <tr className="border-b border-border text-[13px] font-bold">
                    <th className="px-3 py-2 text-left">Recurso</th>
                    {AGE_BANDS.map((band) => (
                      <th key={band} className="px-2 py-2 text-center">
                        {bandName(bands, band)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {TOOL_SWITCH_ROWS.slice(0, 1).map((row) => (
                    <SwitchRow
                      key={row.capability}
                      row={row}
                      draft={draft}
                      bands={bands}
                      canWrite={canWrite}
                      id={id}
                      onChange={update}
                    />
                  ))}
                  <tr className="border-b border-border">
                    <th scope="row" className="px-3 py-3 text-left font-medium">
                      Pinta
                    </th>
                    {AGE_BANDS.map((band) => (
                      <td key={band} className="px-2 py-3 text-center">
                        <label htmlFor={id('pinta', band)} className="sr-only">
                          Pinta na faixa {bandName(bands, band)}
                        </label>
                        <Select
                          id={id('pinta', band)}
                          value={pintaLevel(capsOf(draft, band))}
                          disabled={!canWrite}
                          onChange={(event) => {
                            const value = event.target.value
                            if (isPintaLevel(value))
                              update(band, withPintaLevel(capsOf(draft, band), value))
                          }}
                        >
                          {PINTA_LEVEL_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </Select>
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-border">
                    <th scope="row" className="px-3 py-3 text-left font-medium">
                      Molda
                    </th>
                    {AGE_BANDS.map((band) => (
                      <td key={band} className="px-2 py-3 text-center">
                        <label htmlFor={id('molda', band)} className="sr-only">
                          Molda na faixa {bandName(bands, band)}
                        </label>
                        <Select
                          id={id('molda', band)}
                          value={moldaLevel(capsOf(draft, band))}
                          disabled={!canWrite}
                          onChange={(event) => {
                            const value = event.target.value
                            if (isMoldaLevel(value))
                              update(band, withMoldaLevel(capsOf(draft, band), value))
                          }}
                        >
                          {MOLDA_LEVEL_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </Select>
                      </td>
                    ))}
                  </tr>
                  {TOOL_SWITCH_ROWS.slice(1).map((row) => (
                    <SwitchRow
                      key={row.capability}
                      row={row}
                      draft={draft}
                      bands={bands}
                      canWrite={canWrite}
                      id={id}
                      onChange={update}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            {issues.length > 0 ? (
              <div role="alert" className="space-y-1 text-sm text-destructive">
                {issues.map((issue) => (
                  <p key={issue}>{issue}</p>
                ))}
              </div>
            ) : changed.length > 0 ? (
              <p className="text-sm text-muted-foreground">
                Mudanças ainda não salvas em{' '}
                {changed.map((band) => bandName(bands, band)).join(', ')}.
              </p>
            ) : null}
          </Panel>
          <div className="grid gap-6 md:grid-cols-3">
            <Panel title="Pinta essencial" titleId="recursos-pinta">
              <p className="text-sm text-muted-foreground">
                Lápis, formas prontas, balde, borracha, mover e aumentar, frente e fundo e desfazer,
                com botões grandes para o toque. O completo soma camadas, pincéis, seleção fina e
                quadros de animação.
              </p>
            </Panel>
            <Panel title="Molda" titleId="recursos-molda">
              <p className="text-sm text-muted-foreground">
                Básico: peças, pintura e movimentos, com câmera preparada. Intermediário: malha,
                camadas e pintura que se mexe. Profissional: ossos, curvas e malha avançada.
              </p>
            </Panel>
            <Panel title="Regras" titleId="recursos-regras">
              <p className="text-sm text-muted-foreground">
                As conquistas são preservadas. O acesso continua respeitando a idade, a faixa da
                turma e as escolhas da família. Dentro de uma aula ou atividade, vale o que o item
                pede. O repertório reúne os essenciais da faixa e os blocos conquistados nos cursos;
                blocos de extensão exigem instalar a extensão no projeto.
              </p>
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}

function SwitchRow({
  row,
  draft,
  bands,
  canWrite,
  id,
  onChange,
}: {
  row: (typeof TOOL_SWITCH_ROWS)[number]
  draft: Policy
  bands: readonly AgeBandSettingsView[] | null
  canWrite: boolean
  id: (row: string, band: AgeBand) => string
  onChange: (band: AgeBand, capabilities: readonly CreatorCapability[]) => void
}) {
  return (
    <tr className="border-b border-border last:border-0">
      <th scope="row" className="px-3 py-3 text-left font-medium">
        {row.label}
      </th>
      {AGE_BANDS.map((band) => (
        <td key={band} className="px-2 py-3 text-center">
          <label htmlFor={id(row.capability, band)} className="sr-only">
            {row.label} na faixa {bandName(bands, band)}
          </label>
          <Switch
            id={id(row.capability, band)}
            checked={capsOf(draft, band).includes(row.capability)}
            disabled={!canWrite}
            onCheckedChange={(on) =>
              onChange(band, withCapability(capsOf(draft, band), row.capability, on))
            }
          />
        </td>
      ))}
    </tr>
  )
}
