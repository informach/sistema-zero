import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaBoardNode } from '@sistemazero/core/pensa'
import { type CorDeFuncao, desde, type Icone } from '@sistemazero/ui/kids'
import {
  ArrowLeftRight,
  Check,
  CircleHelp,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Pencil,
} from 'lucide-react'

type Tipo = PensaBoardNode['role']
interface Aparencia {
  nome: string
  icone: Icone
  cor: CorDeFuncao
}

/** O tipo de cada registro: a mesma palavra, o mesmo desenho e a mesma cor no quadro inteiro. */
export const TIPOS: Record<Tipo, Aparencia> = {
  idea: { nome: 'Ideia', icone: Lightbulb, cor: 'amarelo' },
  question: { nome: 'Dúvida', icone: CircleHelp, cor: 'azul' },
  alternative: { nome: 'Possibilidade', icone: ArrowLeftRight, cor: 'roxo' },
  decision: { nome: 'Decisão', icone: Check, cor: 'verde' },
}
export const TIPOS_NA_ORDEM = ['idea', 'question', 'alternative', 'decision'] as const

const SEM_TEXTO: Record<PensaBoardNode['kind'], Aparencia> = {
  text: { nome: 'Ideia sem texto', icone: Lightbulb, cor: 'amarelo' },
  drawing: { nome: 'Desenho', icone: Pencil, cor: 'laranja' },
  image: { nome: 'Imagem', icone: ImageIcon, cor: 'roxo' },
  group: { nome: 'Grupo', icone: Layers, cor: 'teal' },
}

/** O nome de um registro onde ele aparece sozinho. `figura` é o desenho pronto que ele guarda. */
export const nomeDoRegistro = (node: PensaBoardNode, figura?: string) =>
  node.text.trim() || figura || SEM_TEXTO[node.kind].nome

/** O desenho e a cor de um registro: pelo tipo, quando é texto; pelo que ele é, nos outros. */
export const aparenciaDoRegistro = (node: PensaBoardNode): Aparencia =>
  node.kind === 'text' ? TIPOS[node.role] : SEM_TEXTO[node.kind]

/**
 * Do Construtor em diante a dúvida, a possibilidade e a decisão têm cor e etiqueta no quadro. A
 * ideia só ganha a etiqueta no Arquiteto, onde há uma legenda com os quatro tipos.
 */
export function tipoNoQuadro(faixa: AgeBand, node: PensaBoardNode): Tipo | null {
  if (node.kind === 'group' || node.kind === 'drawing' || !desde(faixa, 'construtor')) return null
  return node.role !== 'idea' || faixa === 'arquiteto' ? node.role : null
}

/** Só no Arquiteto uma dúvida pode ser marcada como resolvida. */
export const estaResolvida = (faixa: AgeBand, node: PensaBoardNode) =>
  faixa === 'arquiteto' && node.role === 'question' && node.resolved === true

/** Com mais de uma linha, a primeira é o título do cartão. */
export function tituloECorpo(texto: string): { titulo: string; corpo: string } {
  const [primeira = '', ...resto] = texto.trim().split('\n')
  const corpo = resto.join('\n').trim()
  return corpo ? { titulo: primeira.trim(), corpo } : { titulo: '', corpo: primeira.trim() }
}

/** "9 ideias e 1 ligação". */
export const contagem = (ideias: number, ligacoes: number) =>
  `${ideias} ${ideias === 1 ? 'ideia' : 'ideias'} e ${ligacoes} ${ligacoes === 1 ? 'ligação' : 'ligações'}`
