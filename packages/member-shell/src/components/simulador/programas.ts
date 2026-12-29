import type { AppDoComputador, SimConfig } from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { ProgramaDoComputador } from '@sistemazero/ui/kids/computador'
import {
  BookOpen,
  Calculator,
  DraftingCompass,
  FileText,
  FlaskConical,
  Folder,
  Globe,
  Inbox,
  Keyboard,
  Landmark,
  Lightbulb,
  Mail,
  Newspaper,
  PenLine,
  PiggyBank,
  Presentation,
  Search,
  Settings,
  ShoppingCart,
  Store,
  Table2,
  Trash2,
  TrendingUp,
  Volume2,
  Workflow,
} from 'lucide-react'

export const OFICINA = 'Oficina de Ideias'
export type Programa = ProgramaDoComputador<AppDoComputador>
type Rosto = [nome: string, icone: Programa['icone'], cor: Programa['cor']]

const ROSTOS: Record<AppDoComputador, Rosto> = {
  [OFICINA]: [OFICINA, Lightbulb, 'laranja'],
  Arquivos: ['Arquivos', Folder, 'azul'],
  Navegador: ['Navegador', Globe, 'teal'],
  Geometria: ['Geometria', DraftingCompass, 'azul'],
  Fluxograma: ['Fluxograma', Workflow, 'roxo'],
  Digitação: ['Digitação', Keyboard, 'azul'],
  Texto: ['Texto', FileText, 'roxo'],
  Desenho: ['Desenho', PenLine, 'rosa'],
  Slides: ['Slides', Presentation, 'laranja'],
  Planilha: ['Planilha', Table2, 'verde'],
  Calculadora: ['Calculadora', Calculator, 'noite'],
  Mensagens: ['Mensagens', Mail, 'azul'],
  Ajustes: ['Ajustes', Settings, 'cinza'],
  Lixeira: ['Lixeira', Trash2, 'cinza'],
  Laboratório: ['Laboratório', FlaskConical, 'azul'],
  Mercado: ['Mercado', ShoppingCart, 'verde'],
  Banco: ['Banco', Landmark, 'verde'],
  Jornal: ['Jornal', Newspaper, 'laranja'],
  Investimentos: ['Investimentos', TrendingUp, 'teal'],
}
/** Na Faísca o programa tem o nome do que se faz com ele. */
const NA_FAISCA: Partial<Record<AppDoComputador, Rosto>> = {
  Arquivos: ['Caixa', Inbox, 'azul'],
  Navegador: ['Procurar', Search, 'teal'],
  Desenho: ['Pintar', PenLine, 'rosa'],
  Slides: ['História', BookOpen, 'laranja'],
  Ajustes: ['Som', Volume2, 'roxo'],
  Laboratório: ['Descobrir', FlaskConical, 'verde'],
  Mercado: ['Lojinha', Store, 'verde'],
  Banco: ['Cofrinho', PiggyBank, 'verde'],
}

/** Como o Zappy chama a criança para o programa, da mesa ou de outro programa. */
const ONDE: Record<AppDoComputador, string> = {
  [OFICINA]: 'Abra a Oficina de Ideias.',
  Arquivos: 'Abra Arquivos.',
  Navegador: 'Abra o Navegador.',
  Geometria: 'Abra Geometria.',
  Fluxograma: 'Abra o Fluxograma.',
  Digitação: 'Abra a Digitação.',
  Texto: 'Abra o Texto.',
  Desenho: 'Abra o Desenho.',
  Slides: 'Abra os Slides.',
  Planilha: 'Abra a Planilha.',
  Calculadora: 'Abra a Calculadora.',
  Mensagens: 'Abra as Mensagens.',
  Ajustes: 'Abra os Ajustes.',
  Lixeira: 'Abra a Lixeira.',
  Laboratório: 'Abra o Laboratório.',
  Mercado: 'Abra o Mercado.',
  Banco: 'Abra o Banco.',
  Jornal: 'Abra o Jornal.',
  Investimentos: 'Abra os Investimentos.',
}
const ONDE_NA_FAISCA: Partial<Record<AppDoComputador, string>> = {
  [OFICINA]: 'Toque na Oficina de Ideias.',
  Digitação: 'Toque na Digitação.',
  Arquivos: 'Toque na Caixa.',
  Lixeira: 'Toque na Lixeira.',
  Navegador: 'Toque em Procurar.',
  Desenho: 'Toque em Pintar.',
  Slides: 'Toque na História.',
  Ajustes: 'Toque no Som.',
  Laboratório: 'Toque em Descobrir.',
  Mercado: 'Toque na Lojinha.',
  Banco: 'Toque no Cofrinho.',
}

/** "Abra os Ajustes." ou, na Faísca, "Toque no Som." */
export const ondeAbrir = (faixa: AgeBand, app: AppDoComputador): string =>
  (faixa === 'faisca' && ONDE_NA_FAISCA[app]) || ONDE[app]

/** "Guardar o passarinho" na Caixa vira "Vamos guardar o passarinho. Toque na Caixa." */
export function convitePara(faixa: AgeBand, app: AppDoComputador, passo: string): string {
  return `Vamos ${passo.charAt(0).toLowerCase()}${passo.slice(1)}. ${ondeAbrir(faixa, app)}`
}

export function programaDe(faixa: AgeBand, app: AppDoComputador): Programa {
  const [nome, icone, cor] = (faixa === 'faisca' && NA_FAISCA[app]) || ROSTOS[app]
  return { id: app, nome, icone, cor }
}

export function programasDoMenu(faixa: AgeBand, programas: readonly Programa[]) {
  const menu = [...programas]
  for (const app of ['Digitação', OFICINA] as const) {
    if (!menu.some((p) => p.id === app)) menu.push(programaDe(faixa, app))
  }
  return menu
}

/** Uma missão mista precisa da mesa, mesmo que tenha uma etapa de digitação. */
export function praticaDireta(c: SimConfig) {
  if (c.apps.length !== 1) return null
  if (c.typing && c.apps[0] === 'Digitação') return 'Digitação'
  if (typeof c.workshop === 'object' && c.apps[0] === OFICINA) return OFICINA
  return null
}

export function pratica(app: AppDoComputador | null) {
  return app === 'Digitação' || app === OFICINA
}
