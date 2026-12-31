import {
  ArrowRightFromLine,
  Box,
  Briefcase,
  ClipboardList,
  Expand,
  FormInput,
  KeyRound,
  ListChecks,
  Lock,
  Megaphone,
  MessageSquare,
  Paintbrush,
  Palette,
  PanelLeft,
  Route,
  Settings,
  Shapes,
  Sprout,
  Tag,
  Ticket,
  UserRoundCheck,
} from 'lucide-react'
import { Desenho } from '../../icone'
import type { Icone } from '../../tipos'

/** A mesma linguagem das opções de montagem do laboratório. */
const figuras: Record<string, Icone> = {
  'Testar bolsos transparentes': Briefcase,
  'Aumentar a mala': Expand,
  'Perguntar se gostaram da cor': MessageSquare,
  'Trocar a cor': Palette,
  'Divulgar sem testar': Megaphone,
  'Testar uma divisória': PanelLeft,
  'A caixa pode se mover no trajeto.': Box,
  'Falta escolher uma marca.': Ticket,
  'O nome ainda não foi definido.': Tag,
  'Pintar os degraus': Paintbrush,
  'Testar a rota com rodas': Route,
  'Um acesso não prova que a saída foi encontrada.': ArrowRightFromLine,
  'Uma inscrição não garante presença.': UserRoundCheck,
  'Trocar a pintura': Paintbrush,
  'Testar outro eixo no modelo': Settings,
  'As sementes podem passar por baixo.': Sprout,
  'Testar símbolos em cinza': Shapes,
  'Usar mais cores': Palette,
  'Abrir o formulário não prova conclusão.': FormInput,
  'O código ainda pode chegar só por SMS.': KeyRound,
  'Simular uma nova trava': Lock,
  'Trocar o rótulo': Tag,
  'A lista pode sumir antes da leitura.': ClipboardList,
}
export function FiguraDoTeste({ nome }: { nome: string }) {
  return (
    <span className="kz-ofi-figura" aria-hidden>
      <Desenho icone={figuras[nome] ?? ListChecks} traco={2} />
    </span>
  )
}
