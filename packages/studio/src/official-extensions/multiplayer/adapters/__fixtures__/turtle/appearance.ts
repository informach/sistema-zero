import type { PythonTurtleAppearance } from '../../pythonTurtleRuntimeBridge'

/** Aparência aprovada de cada definição, na ordem de `rules.entities` (a chave `kind`). */
export const TURTLE_APPEARANCE: readonly PythonTurtleAppearance[] = Object.freeze([
  { role: 'turtle', size: 12, colorField: 'field.cor' },
  {
    role: 'point',
    colorField: 'field.cor',
    lineField: 'field.linha',
    orderField: 'field.ordem',
  },
  {
    role: 'marker',
    shape: 'circle',
    size: 10,
    color: '#fde68a',
    doneField: 'field.visitado',
    doneColor: '#16a34a',
    label: 'Alvo',
  },
  { role: 'marker', shape: 'square', size: 12, color: '#f59e0b', label: 'Chegada' },
])

export const TURTLE_DEFINITIONS = Object.freeze(['tartaruga', 'ponto', 'alvo', 'chegada'])
