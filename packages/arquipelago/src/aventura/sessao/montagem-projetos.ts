import type * as C from '../contratos'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import * as A from '../motor'
import { salas } from '../parque/paineis'
import { pincel2D } from '../recursos/canvas'
import { abrirSegundoMapa } from '../segundoMapa'
import type { AtracoesDaSessao, CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, ComandosDaTela } from './estado-do-jogador'
import { hypot, max, min, PI } from './matematica'

type Projeto = Parameters<typeof abrirSegundoMapa>[0]
interface Ambiente {
  atividade: Pick<AtividadeAtual, 'naTorre'>
  ciclo: Pick<CicloDeQuadros, 'snapshot'>
  comandos: Pick<ComandosDaTela, 'joy' | 'cancelarPonteiro'>
  lugaresDaIlha: Pick<AtracoesDaSessao, 'parque' | 'recantos'>
  visao: Pick<VistaDasIlhas, 'pitch' | 'camDirty' | 'renderer' | 'zoom'>
  entradas: Pick<ReturnType<typeof teclado>, 'limpar'>
  fotos: string[]
  mov: Pick<
    ReturnType<typeof criarMovimento>,
    'goal' | 'salto' | 'tapJump' | 'velocity' | 'onGround'
  >
  user: C.Jogador
  levar: (x: number, z: number) => void
  proximity: (force?: boolean) => void
  remember: () => void
}
export function montarProjetos(
  cena: Pick<
    Projeto,
    'navegante' | 'lumi' | 'scene' | 'land' | 'shape' | 'cube' | 'solid' | 'world'
  >,
  tela: Pick<Projeto, 'b' | 'go' | '$' | 'container' | 'modal' | 'toast'>,
  jornada: Pick<Projeto, 'perfil' | 'g' | 'livro' | 'sinais' | 'save' | 'safeLanding' | 'opts'> & {
    place: (x: number, z: number, rumo?: number) => void
  },
  {
    atividade,
    ciclo,
    comandos,
    lugaresDaIlha,
    visao,
    entradas,
    fotos,
    mov,
    user,
    levar,
    proximity,
    remember,
  }: Ambiente,
) {
  const { place, safeLanding, perfil } = jornada
  const { toast } = tela
  const projetos = abrirSegundoMapa({
    ...cena,
    ...tela,
    ...jornada,
    parque: lugaresDaIlha.parque,
    faixa: perfil.faixa,
    leitura: perfil.somenteLeitura,
    chegarNaSala(qual) {
      if (qual === 'escada' && atividade.naTorre) {
        place(102, -108, PI)
        atividade.naTorre = true
        user.y = lugaresDaIlha.parque.piso + 9.06
        visao.pitch = 0.33
        proximity(true)
        return
      }
      const sala = salas[qual]
      if (!sala) return
      const [, x, z] = sala
      levar(x, z)
    },
    invalidar() {
      visao.camDirty = true
    },
    foto(n) {
      ciclo.snapshot = () => {
        if (!projetos.ocupado) return
        const c = document.createElement('canvas'),
          v = visao.renderer.domElement
        c.width = 440
        c.height = 248
        const w = min(v.width, (v.height * 440) / 248),
          h = (w * 248) / 440
        pincel2D(c).drawImage(
          v,
          (v.width - w) / 2,
          max(0, (v.height - h) / 2 - v.height * 0.14),
          w,
          h,
          0,
          0,
          440,
          248,
        )
        fotos[n] = c.toDataURL('image/jpeg', 0.85)
        toast('Foto no Diário durante esta sessão.')
      }
    },
    parar() {
      entradas.limpar()
      comandos.joy = [0, 0]
      comandos.cancelarPonteiro?.()
      mov.goal = mov.salto = null
      mov.tapJump = false
      mov.velocity = { x: 0, z: 0 }
      visao.camDirty = true
    },
    retomar() {
      safeLanding()
      proximity(true)
      remember()
    },
    atualizarHorta() {
      lugaresDaIlha.recantos.atualizar()
    },
    guiar(p, como, vento = 0) {
      if (como === 'inicio') {
        user.y = p.y + 0.04
        visao.pitch = 0.52
        visao.zoom = 8
        return
      }
      if (como === 'andar') {
        mov.goal = { path: [p], best: Infinity, stall: 0 }
        return
      }
      if (!mov.onGround || mov.salto) return
      const v = A.MUNDO.pulo * (como === 'cipo' ? 1.18 : como === 'impulso' ? 1.06 : 1),
        grav = A.MUNDO.gravidade
      const d = v * v - 2 * grav * (p.y - user.y)
      if (d < 0 || hypot(user.x - p.x, user.z - p.z) > 6) {
        toast('Use Retomar para voltar à última plataforma.')
        return
      }
      const duracao = (v + Math.sqrt(d)) / grav
      const aceleracao = como === 'impulso' ? vento * 6 : 0
      mov.salto = {
        impulso: v,
        aceleracao,
        vx: (p.x - user.x) / duracao - aceleracao * duracao * 0.5,
        vz: (p.z - user.z) / duracao,
        tempo: 0,
      }
      mov.tapJump = true
      mov.goal = null
    },
  })
  return projetos
}
