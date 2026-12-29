'use client'

import { ACTIVITY_AREAS } from '@sistemazero/core/activity-library'
import { useState } from 'react'

const labels: Record<string, string> = {
  title: 'Título',
  slug: 'Endereço da biblioteca',
  description: 'Descrição',
  curriculumFramework: 'Currículo de referência',
  learner: 'Nome para a criança',
  invitation: 'Convite',
  objectives: 'Objetivos',
  observableResult: 'O que observar',
  criteria: 'Critérios de conclusão',
  statement: 'Critério',
  criterionKeys: 'Critérios ligados',
  scope: 'O que será observado',
  verification: 'Como conferir',
  requiresAuthorialChange: 'Exige mudança autoral',
  skillsPracticed: 'Habilidades praticadas',
  curricularReferences: 'Referências curriculares',
  framework: 'Currículo',
  code: 'Código da referência',
  label: 'Texto',
  practice: 'Onde é praticado',
  startingInstructions: 'Como começar',
  playtestProcedure: 'Como experimentar',
  homeGuidance: 'Orientações para a família',
  professionalGuidance: 'Orientações para quem conduz a turma',
  variants: 'Versões da atividade',
  modality: 'Modalidade',
  audience: 'Público',
  devices: 'Aparelhos',
  format: 'Proposta',
  authorialContribution: 'O que a criança faz',
  estimatedMinutes: 'Duração sugerida em minutos',
  prerequisites: 'Antes de começar',
  supports: 'Apoios',
  alternatives: 'Outras formas de participar',
  steps: 'Etapas ou cartões',
  workspace: 'Atividade da etapa',
  kind: 'Tipo',
  interaction: 'Desafio',
  prompt: 'Enunciado',
  hints: 'Pistas',
  config: 'Como o desafio aparece',
  solution: 'Resposta de referência',
  mode: 'Regra',
  order: 'Ordem esperada',
  constraints: 'Passos que precisam vir antes de outros',
  explanation: 'Explicação da resposta',
  bounds: 'Tamanho da malha',
  minX: 'Coluna inicial',
  maxX: 'Coluna final',
  minY: 'Linha inicial',
  maxY: 'Linha final',
  x: 'Coluna',
  y: 'Linha',
  start: 'Começo',
  target: 'Destino',
  obstacles: 'Bloqueios',
  allowedCommands: 'Movimentos permitidos',
  maxCommands: 'Limite de movimentos',
  goal: 'Objetivo do percurso',
  representation: 'Como o padrão aparece',
  ruleDescription: 'Descrição da regra',
  terms: 'Exemplos',
  input: 'Entrada ou posição',
  value: 'Valor',
  targetInput: 'Entrada ou posição a resolver',
  answerLabel: 'Pergunta',
  answerKind: 'Forma de responder',
  choices: 'Alternativas',
  symbol: 'Figura',
  symbolIds: 'Figuras do padrão',
  fixedPieces: 'Peças fixas',
  multiplier: 'Multiplicador',
  addition: 'Quanto somar',
  multiplyFirst: 'Multiplicar antes de somar',
  statements: 'Frases para contar como foi',
  record: 'Faixa, idade e áreas',
  levels: 'Níveis',
  suggestedAges: 'Idade sugerida em anos',
  from: 'De',
  to: 'Até',
  primaryArea: 'Área principal',
  secondaryAreas: 'Outras áreas',
  ageBand: 'Faixa',
  learningArea: 'Área da trilha',
  socioSkills: 'Competências socioemocionais',
}
const values: Record<string, string> = {
  home: 'Família',
  professional: 'Escola e oficinas',
  interactive: 'Desafio interativo',
  reflection: 'Contar como foi',
  solve: 'Resolver',
  ordering: 'Organizar os passos',
  grid_path: 'Percurso na malha',
  pattern: 'Descobrir o padrão',
  exact: 'Ordem exata',
  precedence: 'Relações entre passos',
  reach: 'Chegar ao destino',
  shortest: 'Menor caminho',
  cycle: 'Padrão de figuras',
  squares: 'Sequência de quadrados',
  machine: 'Máquina de regras',
  choice: 'Escolher uma alternativa',
  integer: 'Escrever um número inteiro',
  desktop: 'Computador',
  tablet: 'Tablet',
  phone: 'Celular',
  interactive_check: 'Conferência da resposta',
  creator_action: 'Ação da criança',
  playing: 'Ao resolver',
  building: 'Ao construir',
  explorador: 'Explorador',
  construtor: 'Construtor',
  inventor: 'Inventor',
  up: 'Para cima',
  down: 'Para baixo',
  left: 'Para a esquerda',
  right: 'Para a direita',
  ...Object.fromEntries(ACTIVITY_AREAS.map((area) => [area.id, area.label])),
}
const technical = new Set(['key', 'id', 'version', 'ruleRef', 'provenance'])
const enumFields = new Set([
  'audience',
  'modality',
  'format',
  'kind',
  'mode',
  'goal',
  'representation',
  'answerKind',
  'scope',
  'verification',
  'ageBand',
  'practice',
  'devices',
  'allowedCommands',
  'primaryArea',
  'secondaryAreas',
])

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object')
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${key}:${stable(item)}`)
      .join(',')}}`
  return JSON.stringify(value) ?? ''
}

function ContentValue({ value, field }: { value: unknown; field?: string }) {
  if (value === null || value === undefined || value === '')
    return <span className="text-muted-foreground">Não informado</span>
  if (typeof value === 'boolean') return <span>{value ? 'Sim' : 'Não'}</span>
  if (typeof value === 'string')
    return (
      <span className="whitespace-pre-wrap break-words">
        {field && enumFields.has(field) ? (values[value] ?? value) : value}
      </span>
    )
  if (typeof value === 'number') return <span>{value}</span>
  if (Array.isArray(value))
    return value.length === 0 ? (
      <span className="text-muted-foreground">Nenhum</span>
    ) : (
      <ol className="list-decimal space-y-3 pl-5">
        {value.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: immutable server preview, kept in authored order.
          <li key={index}>
            <ContentValue value={item} field={field} />
          </li>
        ))}
      </ol>
    )
  if (typeof value !== 'object') return null
  const fields = Object.entries(value).filter(([key]) => !technical.has(key))
  return (
    <dl className="space-y-2">
      {fields.map(([key, item]) => (
        <div key={key} className="min-w-0">
          <dt className="text-xs font-semibold text-muted-foreground">{labels[key] ?? key}</dt>
          <dd className="mt-0.5">
            <ContentValue value={item} field={key} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Change({
  label,
  current,
  incoming,
}: {
  label: string
  current: unknown
  incoming: unknown
}) {
  const [open, setOpen] = useState(false)
  return (
    <details
      className="rounded-xl border border-border bg-background"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-medium">{label}</summary>
      {open ? (
        <div className="grid gap-4 border-t border-border p-4 text-sm md:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <h5 className="font-semibold">No Admin agora</h5>
            <ContentValue value={current} />
          </div>
          <div className="min-w-0 space-y-2">
            <h5 className="font-semibold">No arquivo</h5>
            <ContentValue value={incoming} />
          </div>
        </div>
      ) : null}
    </details>
  )
}

/** Render only the sections that differ; detailed content is mounted on demand. */
export function ActivityManifestComparison({
  current,
  incoming,
}: {
  current: object | null
  incoming: object | null
}) {
  if (!incoming) return null
  const before = (current ?? {}) as Record<string, unknown>
  const after = incoming as Record<string, unknown>
  const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) => !technical.has(key) && stable(before[key]) !== stable(after[key]),
  )
  if (fields.length === 0)
    return <p className="text-sm text-muted-foreground">O conteúdo é o mesmo.</p>
  return (
    <div className="space-y-2">
      {fields.map((key) => (
        <Change key={key} label={labels[key] ?? key} current={before[key]} incoming={after[key]} />
      ))}
    </div>
  )
}
