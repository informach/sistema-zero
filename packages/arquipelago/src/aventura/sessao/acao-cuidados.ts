import type { Construcao } from '../construcao/casa'
import type * as C from '../contratos'
import { lanche } from '../cuidados'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { Receptores } from '../interface/despacho'
import { continuar } from '../interface/despacho'
import { focoCuidado } from '../interface/medidores'
import type { CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, ComandosDaTela, RotinaDoJogador } from './estado-do-jogador'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  comandos: ComandosDaTela
  rotina: RotinaDoJogador
  visao: VistaDasIlhas
  buildings: Construcao[]
  entradas: ReturnType<typeof teclado>
  island: (z?: number) => 0 | 1
  livre: () => boolean
  lotX: number
  lotZ: (i: number) => number
  mov: ReturnType<typeof criarMovimento>
  save: () => boolean
  toast: (t: string) => void
  user: C.Jogador
  cultivarEmCasa: (id: string, v?: string) => void
  levar: (x: number, z: number) => void
  modal: (id: string, foco?: string | null, indice?: number) => void
  proximity: (force?: boolean) => void
  renderHUD: () => void
  safeLanding: () => void
  usarMovel: (indice: number) => void
}
export function acaoCuidados({
  atividade,
  ciclo,
  comandos,
  rotina,
  visao,
  buildings,
  entradas,
  island,
  livre,
  lotX,
  lotZ,
  mov,
  save,
  toast,
  user,
  cultivarEmCasa,
  levar,
  modal,
  proximity,
  renderHUD,
  safeLanding,
  usarMovel,
}: Dependencias): Receptores['cuidados'] {
  return function cuidados(id, v) {
    if (rotina.uso) {
      if (rotina.uso.id === 'pot' && id.startsWith('vaso-')) return cultivarEmCasa(id, v)
      if (['levantar', 'pause', 'help'].includes(id)) {
        if (rotina.uso.id === 'pot') buildings[island()]!.vasos.animar(ciclo.time, null, true)
        const casa = rotina.uso.id != null
        rotina.uso = null
        if (casa && !atividade.naTorre && !mov.molhado) safeLanding()
        if (visao.frutaNaMesa) visao.frutaNaMesa.visible = false
        save()
        proximity(true)
        if (id !== 'levantar') modal(id)
      }
      return
    }
    if (livre()) {
      if (id === 'cuidados' || (id === 'speed' && rotina.cuidados.fome <= 20))
        return modal('cuidados', focoCuidado(id === 'speed' ? 'fome' : v))
      if (id === 'irCasa') {
        levar(lotX + 2.5, lotZ(island()) + 3)
        return modal('cuidados')
      }
      if (id === 'descansoLivre' || id === 'dancaLivre') {
        if (!mov.onGround) return toast('Espere chegar ao chão.')
        mov.goal = null
        entradas.limpar()
        comandos.joy = [0, 0]
        mov.tapJump = false
        mov.velocity = { x: 0, z: 0 }
        rotina.uso = {
          jeito: id === 'dancaLivre' ? 'brincar' : 'sentar',
          x: user.x,
          y: user.y,
          z: user.z,
          a: mov.yaw,
          livre: true,
        }
        renderHUD()
        return
      }
      if (id === 'usarMovel') return usarMovel(Number(v))
      if (id === 'lanche') {
        rotina.cuidados = lanche(rotina.cuidados)
        save()
        renderHUD()
        return toast('Fruta da mochila · alimentação ' + Math.round(rotina.cuidados.fome) + '%')
      }
      if (id === 'speed' && rotina.ritmo.pausa)
        return toast('Respire um pouco. A corrida já vai voltar.')
    }
    return continuar
  }
}
