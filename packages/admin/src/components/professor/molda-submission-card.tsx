'use client'

import { Card } from '@sistemazero/ui/card'
import { Box } from 'lucide-react'
import { useMemo } from 'react'
import { readMoldaSubmission } from '@/lib/molda-submission'
import { FaixaWorkPanel } from './faixa-work-panel'

const inteiro = (n: number) => n.toLocaleString('pt-BR')

/**
 * A entrega de um bloco de Molda no viewer da equipe: o resumo do modelo 3D (nome, peças,
 * triângulos e a miniatura que o Molda guardou). Sem a oficina 3D (WebGL e banco por perfil moram no
 * app da criança): o modelo inteiro sai no "Baixar modelo (.json)" do viewer. Embaixo, o trabalho
 * da faixa (Arquiteto e Visionário) que veio no documento, só para ler (`FaixaWorkPanel`).
 */
export function MoldaSubmissionCard({ project }: { project: unknown }) {
  const read = useMemo(() => readMoldaSubmission(project), [project])
  if (read.status === 'invalid')
    return (
      <div className="space-y-4">
        <Card className="p-4 text-sm" role="status">
          {read.message} O arquivo continua disponível em "Baixar modelo (.json)".
        </Card>
        <FaixaWorkPanel document={project} />
      </div>
    )
  const { summary } = read
  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
        {summary.thumb ? (
          // biome-ignore lint/performance/noImgElement: data URL gerada pelo Molda; o next/image não otimiza data:.
          <img
            src={summary.thumb}
            alt={`Miniatura do modelo ${summary.name}`}
            className="size-40 shrink-0 rounded-lg border border-border bg-muted object-contain"
          />
        ) : (
          <div className="flex size-40 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
            <Box className="size-10 text-muted-foreground" aria-hidden="true" />
          </div>
        )}
        <div className="space-y-2">
          <p className="font-semibold">Modelo 3D no Molda: {summary.name}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Peças</dt>
            <dd>{inteiro(summary.pieces)}</dd>
            <dt className="text-muted-foreground">Triângulos</dt>
            <dd>{inteiro(summary.triangles)}</dd>
            {summary.mirrors > 0 ? (
              <>
                <dt className="text-muted-foreground">Espelhos</dt>
                <dd>{inteiro(summary.mirrors)}</dd>
              </>
            ) : null}
          </dl>
          <p className="text-xs text-muted-foreground">
            A oficina 3D abre só no app da criança. O arquivo baixado guarda o modelo inteiro.
          </p>
        </div>
      </Card>
      <FaixaWorkPanel document={project} />
    </div>
  )
}
