import { Box } from 'lucide-react'
import { MOLDA_START_OPTIONS, MOLDA_TOOL_TIER_OPTIONS } from '@/lib/lesson-block-form'
import type { MoldaBlock } from '@/lib/types'

/**
 * O bloco de Molda na prévia e no ensaio (29/11/2026): um cartão que DESCREVE a atividade, sem
 * abrir a oficina 3D (o WebGL e o banco por perfil moram no app da criança; o admin só usa o leitor
 * puro do Molda, na entrega). O ensaio segue pela "Simular confirmação da ação externa", como o
 * envio do Estúdio.
 */
export function moldaActivityLines(block: MoldaBlock): string[] {
  const templateId = block.start.kind === 'template' ? block.start.templateId : null
  const start =
    templateId === null
      ? 'Vazio (a criança começa do zero)'
      : (MOLDA_START_OPTIONS.find((o) => o.value === templateId)?.label ?? 'Modelo pronto')
  const tools =
    MOLDA_TOOL_TIER_OPTIONS.find((o) => o.value === (block.allowTools ?? ''))?.label ??
    'As que a criança já tem na oficina'
  return [
    `Começa: ${start}`,
    `Ferramentas: ${tools}`,
    block.maxTriangles !== undefined
      ? `Limite: ${block.maxTriangles.toLocaleString('pt-BR')} triângulos`
      : 'Limite: o do próprio Molda',
    block.purpose === 'experiment'
      ? 'Exploração livre, sem envio'
      : 'A criança envia o modelo à equipe para concluir',
    ...(block.artSlot
      ? [`Vaga de arte: ${block.artSlot.name} (entra nos materiais de um jogo do curso)`]
      : []),
  ]
}

export function MoldaActivityCard({ block }: { block: MoldaBlock }) {
  return (
    <section
      aria-label="Atividade no Molda"
      className="space-y-3 rounded-xl border border-border bg-card p-4"
    >
      <div className="flex items-center gap-2">
        <Box className="size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="font-semibold">Modelo 3D no Molda: {block.modelName}</p>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {moldaActivityLines(block).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        A oficina 3D abre só no app da criança. Aqui fica o resumo do que ela vai encontrar.
      </p>
    </section>
  )
}
