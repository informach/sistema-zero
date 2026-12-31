import type { Receptores } from '../interface/despacho'
import type { receptorDeEntrada } from '../interface/entrada'
import type { AtividadeAtual } from './estado-do-jogador'

interface Dependencias {
  atividade: AtividadeAtual
  executarEntrada: ReturnType<typeof receptorDeEntrada>
  opts: { reduce: boolean; fast: boolean }
  save: () => boolean
  missionAction: (id: string, v?: string) => void
  renderHUD: () => void
}
export function acaoMissao({
  atividade,
  executarEntrada,
  opts,
  save,
  missionAction,
  renderHUD,
}: Dependencias): Receptores['missao'] {
  return function missao(id, v) {
    if (id === 'jump') executarEntrada({ tipo: 'pular' })
    if (id === 'speed') {
      opts.fast = !opts.fast
      save()
      renderHUD()
    }
    if (atividade.mission) missionAction(id, v)
  }
}
