import type { PythonPygameAppearance } from '../../pythonPygameRuntimeBridge'

/**
 * Aparência aprovada de cada definição no pygame-ce, na ordem de `rules.entities` (a chave `kind`).
 * O pygame-ce manda a tela em pixels e a camada nunca recebe as imagens do jogo: a nave é o
 * formato do collider, com a cor, o padrão e o nome da vaga.
 */
export const PYGAME_APPEARANCE: readonly PythonPygameAppearance[] = Object.freeze([
  { role: 'player' },
  { role: 'item', color: '#facc15', pattern: 'dots', label: 'Estrela' },
  { role: 'item', color: '#f97316', pattern: 'checks', label: 'Perigo' },
])
