import { useThree } from '@react-three/fiber'
import { ILHAS, type IlhaId } from '@sistemazero/arquipelago-contracts'
import { useMemo, useRef } from 'react'
import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { lojaDaChegada } from '../estado/chegada'
import { PAINEL_DE_CONSTRUIR } from '../estado/construcao'
import { useEstado, useJogo } from '../estado/contexto'
import { lojaDoFarol } from '../estado/farol'
import { ALTO_DO_FAROL, campoDaSala, vistaFinal } from '../mundo/alto-do-farol'
import { type PalcoDaChegada, palcoDaChegada, vistaDaChegada } from '../mundo/chegada-da-ponte'
import { vistaDaLuneta } from '../mundo/luneta-medidas'
import { PAINEL_DAS_ESTRELAS } from '../sistemas/constelacoes'
import { SEGUNDOS_DA_VISTA } from '../sistemas/final-do-farol'
import { CAMERA_DA_GALERIA, cameraDaGaleria, galeriaAberta } from '../sistemas/galeria-do-farol'
import { ilhaDaLuneta, PAINEL_DA_LUNETA } from '../sistemas/luneta'
import { PERFIS_DE_CAMERA, perfilDaVez } from '../sistemas/perfis-de-camera'
import { suavizarAngulo } from '../sistemas/zappy'

// Cada cena devolve a câmera restaurada antes de o seguimento normal voltar a escrever nela.
export function useCameraEspecial(dentro: boolean, menosMovimento: boolean) {
  const { loja, rastro, movimento, pedidos } = useJogo()
  const farol = lojaDoFarol(loja)
  const antesDoFarol = useRef({
    ativa: false,
    posicao: new Vector3(),
    giro: new Quaternion(),
    campo: 55,
    giroDoCorpo: 0,
    /** O giro suavizado da câmera da galeria (`null` até a primeira vista da sala). */
    galeria: { angulo: null as number | null },
  })
  const antesDaChegada = useRef({
    ativa: false,
    ilha: null as IlhaId | null,
    palco: null as PalcoDaChegada | null,
    posicao: new Vector3(),
    giro: new Quaternion(),
  })
  const jornada = useEstado((s) => s.jornada)
  const tamanho = useThree((s) => s.size)
  const panoramaDoFinal = useMemo(
    () => vistaFinal(tamanho.width / tamanho.height),
    [tamanho.width, tamanho.height],
  )
  const vista = useMemo(
    () => vistaDaLuneta(ilhaDaLuneta(jornada), tamanho.width / tamanho.height),
    [jornada, tamanho.width, tamanho.height],
  )
  const antesDaLuneta = useRef({
    ativa: false,
    posicao: new Vector3(),
    giro: new Quaternion(),
    campo: 55,
  })
  const camera = useThree((s) => s.camera)

  return (dt: number) => {
    // Uma única dona da câmera por quadro. O Construir cuida do alvo, controles e suavização.
    if (loja.getState().painelAberto === PAINEL_DE_CONSTRUIR) return null
    // A cena da subida de posto (N02): a câmera mostra a ilha, a ponte e a travessia.
    const cena = lojaDaChegada(loja).getState()
    const antesC = antesDaChegada.current
    if (cena.ilha !== null && camera instanceof PerspectiveCamera) {
      if (!antesC.ativa || antesC.ilha !== cena.ilha) {
        if (!antesC.ativa) {
          antesC.posicao.copy(camera.position)
          antesC.giro.copy(camera.quaternion)
        }
        antesC.ativa = true
        antesC.ilha = cena.ilha
        const ilha = ILHAS.find((i) => i.id === cena.ilha)
        antesC.palco = ilha ? palcoDaChegada(ilha) : null
      }
      if (antesC.palco) {
        const v = vistaDaChegada(antesC.palco, cena.tempo, cena.menosMovimento)
        camera.position.set(v.posicao.x, v.posicao.y, v.posicao.z)
        camera.lookAt(v.alvo.x, v.alvo.y, v.alvo.z)
        return null
      }
    }
    if (antesC.ativa && cena.ilha === null && camera instanceof PerspectiveCamera) {
      antesC.ativa = false
      antesC.ilha = null
      camera.position.copy(antesC.posicao)
      camera.quaternion.copy(antesC.giro)
      return null
    }
    const final = farol.getState()
    const antesF = antesDoFarol.current
    if (final.etapa !== 'fora' && !antesF.ativa && camera instanceof PerspectiveCamera) {
      antesF.ativa = true
      antesF.posicao.copy(camera.position)
      antesF.giro.copy(camera.quaternion)
      antesF.campo = camera.fov
      antesF.giroDoCorpo = rastro.giro
    }
    if (
      final.etapa !== 'fora' &&
      final.etapa !== 'carregando' &&
      camera instanceof PerspectiveCamera
    ) {
      if ((final.etapa === 'fachos' || final.etapa === 'fim') && final.varanda) {
        const vista = panoramaDoFinal
        const p = final.menosMovimento ? 1 : Math.min(1, final.tempo / SEGUNDOS_DA_VISTA)
        const k = p * p * (3 - 2 * p)
        camera.position.set(
          final.varanda.x + (vista.x - final.varanda.x) * k,
          final.varanda.y + 1.8 + (vista.y - final.varanda.y - 1.8) * k,
          final.varanda.z + (vista.z - final.varanda.z) * k,
        )
        // Mira abaixo do anel para deixar as seis ilhas acima do painel de fala.
        camera.lookAt(0, -55 * k, 0)
      } else if (galeriaAberta(loja.getState().salvamento) && !loja.getState().visita) {
        // O modo livre (fase4-12): a câmera da galeria acompanha o lado da sala onde ela está.
        const lado = Math.atan2(rastro.z - ALTO_DO_FAROL.z, rastro.x - ALTO_DO_FAROL.x)
        const g = antesF.galeria
        g.angulo =
          g.angulo === null || menosMovimento
            ? lado
            : suavizarAngulo(g.angulo, lado, CAMERA_DA_GALERIA.rapidez, Math.min(dt, 0.1))
        const vista = cameraDaGaleria(g.angulo)
        camera.position.set(
          ALTO_DO_FAROL.x + vista.posicao.x,
          ALTO_DO_FAROL.y + vista.posicao.y,
          ALTO_DO_FAROL.z + vista.posicao.z,
        )
        camera.lookAt(
          ALTO_DO_FAROL.x + vista.alvo.x,
          ALTO_DO_FAROL.y + vista.alvo.y,
          ALTO_DO_FAROL.z + vista.alvo.z,
        )
        rastro.giro = vista.giro
      } else {
        camera.position.set(ALTO_DO_FAROL.x + 2, ALTO_DO_FAROL.y + 2.8, ALTO_DO_FAROL.z + 2.7)
        camera.lookAt(ALTO_DO_FAROL.x - 0.7, ALTO_DO_FAROL.y + 1.3, ALTO_DO_FAROL.z - 1.2)
        rastro.giro = Math.atan2(2.7, 3.9)
      }
      camera.fov =
        final.etapa === 'sala' || final.etapa === 'pagina'
          ? campoDaSala(tamanho.width / tamanho.height)
          : (PERFIS_DE_CAMERA.farol.campoDeVisao ?? 65)
      camera.updateProjectionMatrix()
      return null
    }
    if (antesF.ativa && final.etapa === 'fora' && camera instanceof PerspectiveCamera) {
      antesF.ativa = false
      antesF.galeria.angulo = null
      camera.position.copy(antesF.posicao)
      camera.quaternion.copy(antesF.giro)
      camera.fov = antesF.campo
      rastro.giro = antesF.giroDoCorpo
      camera.updateProjectionMatrix()
      return null
    }
    // A luneta do mirante das Nuvens (fase4-07) escreve a vista dela enquanto está aberta.
    const mira = loja.getState().painelAberto === PAINEL_DAS_ESTRELAS ? movimento.mira : null
    const perfilAtual = perfilDaVez({
      barco: movimento.modo === 'barco',
      balao: movimento.modo === 'balao',
      mergulho: movimento.modo === 'mergulho',
      luneta: loja.getState().painelAberto === PAINEL_DA_LUNETA || mira !== null,
      conversa: loja.getState().painelAberto !== null && pedidos.conversa !== null,
      dentroDeCasa: dentro,
      correndoPercurso: movimento.corrida !== null,
      escorregando: movimento.modo === 'escorregar',
    })
    const antesL = antesDaLuneta.current
    if (perfilAtual === 'luneta' && camera instanceof PerspectiveCamera) {
      if (!antesL.ativa) {
        antesL.ativa = true
        antesL.posicao.copy(camera.position)
        antesL.giro.copy(camera.quaternion)
        antesL.campo = camera.fov
      }
      // Corte para a vista óptica, sem viajar através do mundo ou mexer no rastro do corpo.
      const v = mira ?? vista
      camera.position.set(v.posicao.x, v.posicao.y, v.posicao.z)
      camera.lookAt(v.alvo.x, v.alvo.y, v.alvo.z)
      camera.fov += (v.campo - camera.fov) * (menosMovimento ? 1 : 1 - Math.exp(-dt * 10))
      camera.updateProjectionMatrix()
      return null
    }
    if (antesL.ativa && camera instanceof PerspectiveCamera) {
      antesL.ativa = false
      camera.position.copy(antesL.posicao)
      camera.quaternion.copy(antesL.giro)
      camera.fov = antesL.campo
      camera.updateProjectionMatrix()
      return null
    }

    return perfilAtual
  }
}
