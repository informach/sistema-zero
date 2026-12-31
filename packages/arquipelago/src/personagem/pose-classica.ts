import { useFrame } from '@react-three/fiber'
import type { RefObject } from 'react'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, MathUtils } from 'three'
import { type LugarDeDescanso, useJogo } from '../estado/contexto'
import { lojaDoFarol } from '../estado/farol'
import { CIPO } from '../sistemas/cipo'
import { CORPO } from '../sistemas/corpo'
import { ESCALADA } from '../sistemas/escalada'
import { alturaNaSela, type criarGestoEmAndamento, progressoDoGesto } from '../sistemas/gestos'
import type { EntradaDaLocomocao } from '../sistemas/locomocao'
import {
  avancoNaParede,
  avancoNoEmpurrao,
  type ComoSeEmpurra,
  DESENHO_NA_AGUA,
  desenhoPenduradoNaBorda,
} from '../sistemas/lugares-dos-clipes'
import { mostrarAvatarNoMergulho } from '../sistemas/mergulho'
import type { criarEstadoDoCorpo } from '../sistemas/modos'
import { BORDA } from '../sistemas/modos/borda'
import { inclinacaoNoDesenho } from '../sistemas/modos/equilibrio'
import { MONTARIA } from '../sistemas/montaria'
import { jogoPausado } from '../sistemas/pausa'
import { CORDA_NO_CORPO, INCLINACAO_NO_CIPO } from './bracos'
import { criarPoseDoCorpo, pesoVisual } from './pose-do-corpo'

const DO_CENTRO_AO_PE = CORPO.doCentroAoPe
/** A folga que o controlador do Rapier deixa embaixo da cápsula (`CORPO.folga`). */
const FOLGA_DO_CONTROLADOR = CORPO.folga
/** O quanto o avatar inclina para dentro da curva (radianos por radiano/segundo de giro). */
const INCLINACAO_NA_CURVA = 0.035
const INCLINACAO_MAXIMA = 0.14
/** No planador, o corpo pende um pouco para a frente, pendurado na barra (radianos). */
const INCLINACAO_NO_PLANADOR = 0.25
/** Pendurada na borda, onde a origem do desenho fica (as mãos do clipe caem na quina). */
const NA_BORDA = desenhoPenduradoNaBorda(BORDA)
/** Escalando, quanto o desenho anda para a casca (o corpo fica a raio + folga dela). */
const AVANCO_NA_CASCA = avancoNaParede(CORPO.raio + ESCALADA.folga)
/**
 * Empurrando, quanto o desenho anda (recua): a face encosta na cápsula, a raio + folga do meio; o
 * clipe (de pé ou agachada) e o objeto redondo mudam onde a face fica no desenho.
 */
const avancoNoEmpurraoDe = (objeto: ComoSeEmpurra | null) =>
  avancoNoEmpurrao(CORPO.raio + FOLGA_DO_CONTROLADOR, objeto)

interface PoseClassica {
  visual: RefObject<Group | null>
  pulosAtendidos: RefObject<number>
  usosAtendidos: RefObject<number>
  v: ReturnType<typeof criarEstadoDoCorpo>
  animacao: RefObject<EntradaDaLocomocao>
  gesto: ReturnType<typeof criarGestoEmAndamento>
  empurrado: RefObject<ComoSeEmpurra | null>
}

export function usePoseClassica({
  visual,
  pulosAtendidos,
  usosAtendidos,
  v,
  animacao,
  gesto,
  empurrado,
}: PoseClassica) {
  const { loja, controle, pedidos, movimento, rastro } = useJogo()
  useEffect(
    () => () => {
      rastro.posePronta = false
    },
    [rastro],
  )
  const { noCorpo, centroDesenhado, corpoDesenhado, noMundo } = useMemo(criarPoseDoCorpo, [])
  /** Quanto o desenho está acima do chão por causa da sela (m), para subir e descer suave. */
  const naSela = useRef(0)
  /** De 0 (no chão) a 1 (agarrada na casca), para o desenho chegar à casca suave. */
  const naCasca = useRef(0)
  /** De 0 a 1, empurrando: o desenho recua para a face do objeto (`avancoNoEmpurraoDe`). */
  const naEmpurrao = useRef(0)
  /** De 0 (de pé) a 1 (no assento ou no colchão), e o último lugar, para o desenho voltar suave. */
  const emDescanso = useRef(0)
  /** O quanto o desenho está na água (0 a 1) e pendurado na borda, para a origem dele mudar suave. */
  const naAgua = useRef(0)
  const naBorda = useRef(0)
  const ultimoDescanso = useRef<LugarDeDescanso | null>(null)
  // O desenho, a cada quadro: para onde o avatar olha (vira suave), a inclinação na curva, no cipó
  // e no nado, onde os pés encostam, o corpo que as cordas enxergam e o `rastro` (a câmera e o
  // Zappy seguem a posição suavizada, sem tremer entre passos).
  useFrame(({ camera }, dtBruto) => {
    const dt = Math.min(dtBruto, 0.1)
    const suave = pesoVisual(8 / 60, dt),
      rapido = pesoVisual(12 / 60, dt)
    const vis = visual.current
    const corpoDoRapier = vis?.parent
    if (!vis || !corpoDoRapier) return
    corpoDoRapier.getWorldPosition(centroDesenhado)
    const centro = centroDesenhado
    if (jogoPausado(loja.getState())) {
      // A física fica suspensa; gestos feitos dentro dos painéis não viram pulo/uso na retomada.
      pulosAtendidos.current = controle.pulos
      usosAtendidos.current = controle.usar
      if (pedidos.conversa) {
        v.direcao = Math.atan2(pedidos.conversa.x - centro.x, pedidos.conversa.z - centro.z)
      }
    }
    const nadando = v.nadando
    const m = animacao.current
    let delta = v.direcao - vis.rotation.y
    delta = Math.atan2(Math.sin(delta), Math.cos(delta))
    const giro = delta * rapido
    vis.rotation.y += giro
    // No cipó o corpo pende junto com a corda (as mãos para o pivô); no planador, para a frente.
    // Nadando e boiando o clipe da arte já vem deitado: o desenho não inclina.
    const inclinar =
      v.modo === 'cipo' && v.cipo
        ? -v.cipo.balanco.angulo - INCLINACAO_NO_CIPO
        : v.modo === 'planar'
          ? INCLINACAO_NO_PLANADOR
          : 0
    vis.rotation.x = MathUtils.lerp(
      vis.rotation.x,
      inclinar,
      pesoVisual(v.modo === 'cipo' ? 0.35 : 0.15, dt),
    )
    const curva =
      v.modo === 'chao' && !nadando
        ? MathUtils.clamp(
            (-giro / Math.max(dt, 1e-3)) * INCLINACAO_NA_CURVA * Math.min(1, m.velocidade / 3),
            -INCLINACAO_MAXIMA,
            INCLINACAO_MAXIMA,
          )
        : 0
    // No tronco caído, o corpo pende para o lado pedido (e volta sozinho, `sistemas/modos`).
    const deLado = v.modo === 'equilibrio' ? inclinacaoNoDesenho(v) : curva
    vis.rotation.z = MathUtils.lerp(vis.rotation.z, deLado, suave)
    // No chão, os pés no fim da cápsula. No cipó, o corpo pende das mãos: o ponto do clipe em que
    // as mãos seguram a corda fica em cima das mãos do jogo, com o giro e a inclinação do balanço.
    v.noCipo += ((v.modo === 'cipo' ? 1 : 0) - v.noCipo) * pesoVisual(10 / 60, dt)
    noCorpo.copy(CORDA_NO_CORPO).applyEuler(vis.rotation)
    const k = v.noCipo
    vis.position.set(
      -noCorpo.x * k,
      (-DO_CENTRO_AO_PE - FOLGA_DO_CONTROLADOR) * (1 - k) +
        (CIPO.maosAcimaDoCentro - noCorpo.y) * k,
      -noCorpo.z * k,
    )
    // Na água, a origem do desenho é a superfície (é onde ela está nos clipes de nadar e boiar): sobe
    // dos pés até a cintura, que é o que o corpo do jogo põe na linha d'água.
    naAgua.current += ((nadando ? 1 : 0) - naAgua.current) * suave
    vis.position.y += DESENHO_NA_AGUA.sobe * naAgua.current * (1 - k)
    // Pendurada na borda, a origem do desenho vai para onde as mãos do clipe caem na quina; subindo,
    // volta aos pés no mesmo passo em que o corpo sobe (o clipe de subir vem sem a subida).
    const penduradaAlvo = v.modo === 'borda' ? 1 - v.subindoNaBorda : 0
    if (v.modo === 'borda' && v.subindoNaBorda > 0) naBorda.current = penduradaAlvo
    else naBorda.current += (penduradaAlvo - naBorda.current) * rapido
    if (naBorda.current > 0.001) {
      const b = naBorda.current
      vis.position.x -= Math.sin(vis.rotation.y) * NA_BORDA.recua * b
      vis.position.y += NA_BORDA.sobe * b
      vis.position.z -= Math.cos(vis.rotation.y) * NA_BORDA.recua * b
    }
    // Descansando, o desenho vai para o assento ou o colchão (o corpo do Rapier fica de pé ao
    // lado, fora do móvel): a origem do desenho (os pés no clipe) no lugar do descanso.
    // Levantando, o desenho fica no assento ou no colchão até o fim do clipe (o `levantar` da arte
    // começa sentado e termina de pé um pouco à frente); depois volta ao corpo.
    const lugar = v.descanso
    const levantando = gesto.qual === 'Levantar' || gesto.qual === 'LevantarDaCama'
    if (lugar) {
      ultimoDescanso.current = lugar
      emDescanso.current += (1 - emDescanso.current) * pesoVisual(6 / 60, dt)
    } else if (levantando) emDescanso.current = 1
    else emDescanso.current += (0 - emDescanso.current) * suave
    const d = emDescanso.current
    const ultimo = ultimoDescanso.current
    if (ultimo && d > 0.001) {
      vis.position.x += (ultimo.desenho.x - centro.x - vis.position.x) * d
      vis.position.y += (ultimo.desenho.y - centro.y - vis.position.y) * d
      vis.position.z += (ultimo.desenho.z - centro.z - vis.position.z) * d
    }
    // Montada, o desenho sobe até a sela (a origem do clipe `montado` é a sela, com a bacia logo
    // acima): o corpo do Rapier continua no chão, dentro do colisor de montada. Subindo e descendo,
    // acompanha o `montar` e o `desmontar` (`alturaNaSela`).
    const sela = alturaNaSela(MONTARIA.subidaDoDesenho, {
      montada: v.modo === 'montar',
      noModo: v.noModo,
      desmontando: gesto.qual === 'Desmontar' ? progressoDoGesto(gesto) : null,
    })
    naSela.current += (sela - naSela.current) * suave
    if (naSela.current > 0.001) vis.position.y += naSela.current
    // Escalando, o desenho vai para a casca a distância que o clipe `escalar` tem da parede.
    naCasca.current += ((v.modo === 'escalada' ? 1 : 0) - naCasca.current) * suave
    if (naCasca.current > 0.001) {
      const c = naCasca.current * AVANCO_NA_CASCA
      vis.position.x += Math.sin(vis.rotation.y) * c
      vis.position.z += Math.cos(vis.rotation.y) * c
    }
    // Empurrando, o desenho recua até a face do objeto cair onde o clipe `empurrar` a espera.
    naEmpurrao.current += ((m.empurrando ? 1 : 0) - naEmpurrao.current) * suave
    if (naEmpurrao.current > 0.001) {
      const c = naEmpurrao.current * avancoNoEmpurraoDe(empurrado.current)
      vis.position.x += Math.sin(vis.rotation.y) * c
      vis.position.z += Math.cos(vis.rotation.y) * c
    }
    // No balão, o desenho vai no cesto como ele está desenhado (com o clipe `flutuar`).
    const voo = v.balao
    if (v.modo === 'balao' && voo?.fase === 'voo') {
      vis.position.set(voo.visual.x - centro.x, voo.visual.y - centro.y, voo.visual.z - centro.z)
    }
    const viagem = v.barco
    if (viagem && (viagem.fase === 'viagem' || viagem.fase === 'espera')) {
      vis.position.set(
        viagem.visual.x - centro.x,
        viagem.visual.y - centro.y,
        viagem.visual.z - centro.z,
      )
    }
    // O corpo desenhado, no mundo, para as cordas encostarem nele (o desenho é filho do corpo
    // do Rapier, que está em `centro`).
    vis.updateMatrix()
    noMundo(corpoDesenhado.de, CORPO.desenho.de, vis.matrix, centro)
    noMundo(corpoDesenhado.ate, CORPO.desenho.ate, vis.matrix, centro)
    noMundo(corpoDesenhado.cabeca, CORPO.desenho.cabeca, vis.matrix, centro)
    movimento.corpoDesenhado = corpoDesenhado

    // Em túneis a sonda pode aproximar a câmera até o corpo. Só o desenho some;
    // a cápsula, as animações e os comandos continuam iguais.
    const final = lojaDoFarol(loja).getState().etapa
    vis.visible =
      final !== 'fachos' &&
      final !== 'fim' &&
      (v.modo !== 'mergulho' ||
        mostrarAvatarNoMergulho(
          Math.hypot(
            camera.position.x - centro.x,
            camera.position.y - centro.y,
            camera.position.z - centro.z,
          ),
          vis.visible,
        ))
    rastro.x = centro.x
    rastro.y = centro.y
    rastro.z = centro.z
    rastro.posePronta = true
    rastro.direcao = v.direcao
    // O Zappy olha para onde ela vai: no cipó e no tronco ela está sempre "andando".
    rastro.velocidade = v.velPedida
  })
}
