import type { AppDoComputador } from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { ProgramaDoComputador } from '@sistemazero/ui/kids/computador'
import {
  BookOpen,
  Calculator,
  FileText,
  FlaskConical,
  Folder,
  Globe,
  Inbox,
  Landmark,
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
} from 'lucide-react'

export type Programa = ProgramaDoComputador<AppDoComputador>
type Rosto = [nome: string, icone: Programa['icone'], cor: Programa['cor']]

const ROSTOS: Record<AppDoComputador, Rosto> = {
  Arquivos: ['Arquivos', Folder, 'azul'],
  Navegador: ['Navegador', Globe, 'teal'],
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

export function programaDe(faixa: AgeBand, app: AppDoComputador): Programa {
  const [nome, icone, cor] = (faixa === 'faisca' && NA_FAISCA[app]) || ROSTOS[app]
  return { id: app, nome, icone, cor }
}
