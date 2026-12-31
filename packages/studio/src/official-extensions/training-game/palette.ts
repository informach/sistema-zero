import type { ExtensionPaletteTree } from '../extensionPalette'
import { TRAINING_METHODS, type TrainingFamily, trainingBlockType } from './catalog'

/**
 * As gavetas do Jogo de Treino, na ordem em que a criança monta o jogo: como ele parece, a regra
 * (o que é certo), as peças que mostram a pergunta, como as rodadas andam, e os dois kits.
 * Cada bloco aparece num lugar só. As áreas do projeto ficam em 🗂️ Áreas do projeto.
 */
const FAMILY_NAMES: Readonly<Record<TrainingFamily, string>> = {
  look: '🎨 Aparência',
  rule: '🧩 Regra',
  pieces: '🔷 Peças',
  rounds: '🏁 Rodadas',
  robot: '🤖 Robô',
  story: '🎭 Situações',
}

const SECTION_NAMES: Readonly<
  Record<TrainingFamily, readonly [string, (method: string) => boolean][]>
> = {
  look: [['Como o jogo parece', () => true]],
  rule: [
    ['Sortear a rodada', (m) => m === 'sortear' || m === 'escolher'],
    ['Pergunta e resposta', (m) => m === 'perguntar' || m === 'certa' || m === 'erradas'],
    ['Padrões e sequências', (m) => ['padrao', 'sequencia', 'ordenarNumeros'].includes(m)],
    [
      'Separar em caixas',
      (m) => ['separar', 'caixa', 'resto', 'itemTem', 'itemNumero'].includes(m),
    ],
    ['Lógica', (m) => m === 'e' || m === 'ou' || m === 'nao'],
    ['Valores da rodada', () => true],
  ],
  pieces: [
    ['Mostrar e esconder', (m) => ['lembrarLista', 'esconderDepois', 'ordemDaLista'].includes(m)],
    ['Procurar na cena', (m) => ['espalhar', 'parecido', 'quantosAchar'].includes(m)],
    ['Tocar na hora certa', (m) => ['valeTocar', 'deixarPassar', 'ritmoDoToque'].includes(m)],
    [
      'Ajustar e tentar de novo',
      (m) => ['alvoDoSalto', 'forcaDoSalto', 'margemDoSalto'].includes(m),
    ],
    [
      'Dois no mesmo aparelho',
      (m) => ['segredoDaDupla', 'opcoesDaDupla', 'passarAparelho'].includes(m),
    ],
    ['Mostrar a pergunta', () => true],
  ],
  rounds: [
    ['Quando acontecer', (m) => m.startsWith('quando')],
    ['Como responder', (m) => m === 'responder' || m === 'tempo'],
    ['Rodadas e ajuda', () => true],
  ],
  robot: [['Robô', () => true]],
  story: [['Situações', () => true]],
}

function familyTree(family: TrainingFamily) {
  const entries = TRAINING_METHODS.filter((entry) => entry.family === family)
  const used = new Set<string>()
  return {
    name: FAMILY_NAMES[family],
    sections: SECTION_NAMES[family].map(([name, fits]) => ({
      name,
      types: entries
        .filter((entry) => !used.has(entry.method) && fits(entry.method))
        .map((entry) => {
          used.add(entry.method)
          return trainingBlockType(entry)
        }),
    })),
  }
}

export const TRAINING_GAME_PALETTE: ExtensionPaletteTree = (
  ['look', 'rule', 'pieces', 'rounds', 'robot', 'story'] as const
).map(familyTree)
