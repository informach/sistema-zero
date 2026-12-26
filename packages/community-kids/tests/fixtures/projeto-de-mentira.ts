import type { PropsDoProjeto } from '@sistemazero/member-shell/components/live/kids/projeto'

const nada = () => {}

const CRIANDO: PropsDoProjeto = {
  preparo: { carregando: false, erro: null, tentar: nada },
  guardado: 'saved',
  ocupado: false,
  mudo: true,
  onSom: nada,
  onGuardar: nada,
  ajuda: null,
  onAjuda: nada,
  soParaVer: false,
  emOutroLugar: false,
  onContinuarAqui: nada,
  erro: null,
  copias: [],
  recuperacao: null,
  onBaixar: nada,
}
const COPIAS = [
  { id: 'nova', savedAt: Date.parse('2026-12-25T14:20:00-03:00') },
  { id: 'velha', savedAt: Date.parse('2026-12-25T14:05:00-03:00') },
]

/** O projeto da criança na oficina, em cada estado que pede alguma coisa dela. */
export const PROJETO = {
  criando: CRIANDO,
  copias: { ...CRIANDO, mudo: false, guardado: 'saving', copias: COPIAS },
  pedido: { ...CRIANDO, ajuda: { nome: 'Helena', pedido: true } },
  ajuda: { ...CRIANDO, onGuardar: null, ajuda: { nome: 'Helena', pedido: false } },
  outro: { ...CRIANDO, onGuardar: null, emOutroLugar: true },
  prazo: { ...CRIANDO, onGuardar: null, soParaVer: true },
  falhou: {
    ...CRIANDO,
    preparo: { carregando: false, erro: 'O Python do jogo não chegou.', tentar: nada },
    erro: 'Não deu para guardar agora.',
  },
  caiu: {
    ...CRIANDO,
    guardado: 'offline',
    copias: COPIAS,
    recuperacao: { escolhida: 'nova', onEscolher: nada, onGuardar: nada, onDaConta: nada },
  },
} satisfies Record<string, PropsDoProjeto>

export type CenaDoProjeto = keyof typeof PROJETO
