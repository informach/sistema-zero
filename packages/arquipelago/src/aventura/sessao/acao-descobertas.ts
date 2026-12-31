import type { criarEditor } from '../construcao/editor'
import type { Receptores } from '../interface/despacho'
import { continuar } from '../interface/despacho'
import { animais as animal } from '../jornada'
import { pincel2D } from '../recursos/canvas'
import type { PerfilAventura } from '../sessao'
import type { CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais } from './estado-do-jogador'
import { min } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  indicadores: IndicadoresLocais
  visao: VistaDasIlhas
  editor: ReturnType<typeof criarEditor>
  fotos: string[]
  g: ReturnType<typeof restaurarProgresso>
  perfil: PerfilAventura
  save: () => boolean
  toast: (t: string) => void
  chegar: (x: number, z: number, alcance?: number) => { x: number; z: number } | null
  place: (x: number, z: number, view?: number) => void
  proximity: (force?: boolean) => void
  renderHUD: () => void
  syncExtra: () => void
}
export function acaoDescobertas({
  atividade,
  ciclo,
  indicadores,
  visao,
  editor,
  fotos,
  g,
  perfil,
  save,
  toast,
  chegar,
  place,
  proximity,
  renderHUD,
  syncExtra,
}: Dependencias): Receptores['descobertas'] {
  return function descobertas(id, v) {
    if (id === 'collect' && indicadores.nearToken >= 0) {
      g.found.push(indicadores.nearToken)
      toast('Baú encontrado! ' + g.found.length + ' de 20.')
      syncExtra()
      save()
      proximity(true)
      return
    }
    if (id === 'photo' && indicadores.nearPet >= 0 && !ciclo.snapshot) {
      const n = indicadores.nearPet,
        pet = visao.pals[n]!,
        owner = g
      const foto = chegar(pet.x + 0.55, pet.z + 4, 4)
      if (!foto) return
      place(foto.x, foto.z, 0)
      proximity(true)
      visao.pitch = 0.14
      visao.zoom = 5.5
      ciclo.snapshot = () => {
        if (g !== owner || editor.editing || atividade.mission || atividade.ride) return
        const c = document.createElement('canvas')
        c.width = 440
        c.height = 248
        const ctx = pincel2D(c),
          v = visao.renderer.domElement
        const w = min(v.width, (v.height * 440) / 248),
          h = (w * 248) / 440
        ctx.drawImage(v, (v.width - w) / 2, (v.height - h) / 2, w, h, 0, 0, 440, 248)
        if (!g.pets.includes(n)) g.pets.push(n)
        fotos[n] = c.toDataURL('image/jpeg', 0.86)
        if (save()) {
          void perfil.confirmar()
          toast(animal[n] + ' entrou no diário!')
        } else toast('Foto disponível nesta sessão.')
        renderHUD()
      }
      return
    }
    return continuar
  }
}
