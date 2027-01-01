import type * as T from 'three'
import type { marcadores } from '../apresentacao/marcadores'
import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'

import type {
  AtracoesDaSessao,
  CicloDeQuadros,
  TrilhaDaMissao,
  VistaDasIlhas,
} from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais, RotinaDoJogador } from './estado-do-jogador'
import { clamp, cos, PI, sin } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
  ambiente: T.HemisphereLight
  buildings: Construcao[]
  cam: T.PerspectiveCamera
  editor: ReturnType<typeof criarEditor>
  fundoDaCena: T.Color
  g: ReturnType<typeof restaurarProgresso>
  marcacao: ReturnType<typeof marcadores>
  nevoa: T.FogExp2
  opts: { reduce: boolean; fast: boolean }
}
export function prepararVistaLocal({
  atividade,
  ciclo,
  indicadores,
  lugaresDaIlha,
  rotina,
  trilha,
  visao,
  ambiente,
  buildings,
  cam,
  editor,
  fundoDaCena,
  g,
  marcacao,
  nevoa,
  opts,
}: Dependencias) {
  function ajustarVista(
    visibleCam: T.Camera,
    i: number,
    avatar: NonNullable<VistaDasIlhas['personalizado']>,
  ) {
    if (editor.editing) visibleCam = editor.editView()
    if (rotina.uso) {
      const { x, y, z, a, jeito } = rotina.uso
      if (!rotina.uso.livre) buildings[i]!.upper.visible = false
      visao.shadow.visible = false
      visao.hero.position.set(x, y, z)
      visao.hero.rotation.y = a + (jeito === 'comer' ? PI : 0)
      if (jeito === 'sentar' && !rotina.uso.livre && rotina.uso.id !== 'parasol')
        avatar.sentarNaSuperficie()
      const lado =
        a +
        (jeito === 'deitar'
          ? 0.7
          : jeito === 'comer'
            ? 1.23
            : rotina.uso.id === 'bear'
              ? -0.95
              : 0.24)
      const recuo = innerWidth < 500 ? 3.8 : 2.85
      cam.position.set(x + sin(lado) * recuo, y + 3.55, z + cos(lado) * recuo)
      cam.lookAt(x, y + 0.37, z)
      if (rotina.uso.id === 'pot') {
        visao.hero.visible = false
        buildings[i]!.vasos.animar(ciclo.time, rotina.uso, opts.reduce)
        cam.position.set(x + sin(a) * 2.3, y + 4.2, z + cos(a) * 2.3)
        cam.lookAt(x, y + 0.04, z)
      }
    }
    const vistaProjeto = lugaresDaIlha.projetos.camera(innerWidth, visao.alturaDaCena)
    for (const p of visao.pals) p.o.visible = !vistaProjeto
    for (const [j, t] of trilha.tokens.entries())
      t.o.visible = t.j.visible =
        (!vistaProjeto || lugaresDaIlha.projetos.aerea >= 0) && !g.found.includes(j)
    if (vistaProjeto) {
      visibleCam = vistaProjeto
      nevoa.density = lugaresDaIlha.projetos.aerea >= 0 ? 0.00006 : 0.0022
      visao.sky.visible = false
      visao.hero.visible = visao.shadow.visible = false
      lugaresDaIlha.projetos.passageiro(visao.hero)
      const hora = lugaresDaIlha.projetos.horario
      fundoDaCena.set(
        hora === 2
          ? 0x213458
          : lugaresDaIlha.projetos.entardecer || hora === 1
            ? 0xffab89
            : 0x82d9fe,
      )
      if (hora >= 0) {
        nevoa.color.copy(fundoDaCena)
        visao.sun.intensity = [2.28, 1.72, 0.54][hora]!
        ambiente.intensity = hora === 2 ? 1.02 : 1.54
        visao.stars.visible = hora === 2
      }
    }
    // Em telas baixas, reserve a faixa do mapa e a dos controles do passeio.
    const fixa = atividade.ride?.atracao && opts.reduce
    const escala =
      atividade.ride?.type === 'mirante'
        ? clamp(cam.aspect * 1.38, 1.18, 2.85)
        : fixa
          ? clamp((visao.alturaDaCena - 185) / (visao.alturaDaCena * 0.6), 0.48, 1)
          : 1
    if (cam.zoom !== escala) {
      cam.zoom = escala
      cam.updateProjectionMatrix()
    }
    cam.updateMatrixWorld()
    visao.sky.position.copy(visibleCam.position)

    marcacao.passageiro(!!fixa, visao.hero.position, cam, visao.alturaDaCena)
    marcacao.destino(
      !atividade.mission &&
        !editor.editing &&
        !atividade.ride &&
        !indicadores.hunting &&
        !indicadores.seguindo &&
        !indicadores.quiet &&
        !indicadores.localAtual &&
        g.phase < 2 &&
        indicadores.atSite !== '0:1' &&
        indicadores.nearToken < 0,
      cam,
    )
    return visibleCam
  }

  return { ajustarVista }
}
