import { isPythonProject } from '../../core/editableProject'
import { useProjectStore } from '../../state/projectStore'
import type { ClassicDockTab } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import {
  useStudioMultiplayerChild,
  useStudioMultiplayerLab,
  useStudioMultiplayerSchool,
} from '../../studio/multiplayer-lab'

export type ClassicDockOpenTab = Exclude<ClassicDockTab, 'closed'>

/**
 * As abas da gaveta de baixo do clássico. Vazia, a gaveta não existe (nem a barra, nem a aba
 * "Mensagens" do estreito):
 * - Faísca: nunca existe;
 * - Explorador (24/12/2026): nos blocos, sem as abas técnicas. O Guia pede poucos painéis aos 7 e 8
 *   anos, e "Abrir a gaveta" confundia com as gavetas dos blocos. Fica só a de jogar junto, para
 *   quem a tem. Na Ponte tem tudo: é lá que os Problemas dizem o que não vira bloco.
 */
export function useClassicDockTabs(): ClassicDockOpenTab[] {
  const config = useStudioConfig()
  const python = useProjectStore((s) => Boolean(s.project && isPythonProject(s.project)))
  const blocks = useProjectStore((s) => s.project?.mode === 'blocks')
  // A aba "Quatro jogadores" só existe no laboratório da equipe e com o Multiplayer instalado.
  const lab = useStudioMultiplayerLab()
  // MP-45: a criança que pode abrir salas vê a aba "Jogar junto" (sem o laboratório).
  const child = useStudioMultiplayerChild() && !lab
  const school = useStudioMultiplayerSchool() && child
  const installed = useProjectStore((s) =>
    Boolean(s.project?.installedExtensions?.some((extension) => extension.id === 'multiplayer')),
  )
  if (config.faisca) return []
  // Investigar, Desempenho e Meus testes (proposta aprovada em 20/11/2026), no JavaScript e no
  // Python clássicos.
  const tools: ClassicDockOpenTab[] =
    config.explorador && blocks
      ? []
      : [
          ...(config.console ? (['console'] as const) : []),
          'problems',
          'investigate',
          'performance',
          'tests',
        ]
  // Na escola, o jogo JavaScript sem o Multiplayer também vê a aba: ela oferece pôr o Multiplayer
  // (o Estúdio da aula não tem a loja de extensões).
  if ((lab || child) && (installed || (school && !python))) tools.push('multiplayer')
  return tools
}
