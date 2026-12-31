import { type RapierCollider, type RapierRigidBody, useRapier } from '@react-three/rapier'
import type { RefObject } from 'react'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, MathUtils } from 'three'
import { useJogo } from '../estado/contexto'
import { CORPO } from '../sistemas/corpo'
import { corpoQueSegura } from '../sistemas/espaco-dos-bichos'
import {
  type AvisoDeModo,
  atenderPedido,
  type criarEstadoDoCorpo,
  type EntradaDoPasso,
  MODOS,
  mudarModo,
} from '../sistemas/modos'
import { passoComColisao } from '../sistemas/modos/colisao'
import { AJUSTE_MAXIMO, type AlturaDoChao } from './pes-no-chao'

type Corpo = ReturnType<typeof criarEstadoDoCorpo>
/** A folga que o controlador do Rapier deixa embaixo da cápsula (`CORPO.folga`). */
const FOLGA_DO_CONTROLADOR = CORPO.folga
/** O peso (kg) com que a criança empurra e pisa o que é dinâmico. */
const MASSA_DA_CRIANCA = 30

// O controlador e as consultas pertencem ao mesmo mundo. Somente o passo fixo escreve o alvo do corpo.
export function useIntegracaoCinematica(
  colisorMontado: RefObject<RapierCollider | null>,
  visual: RefObject<Group | null>,
  v: Corpo,
  modoAntes: RefObject<Corpo['modo']>,
) {
  const corpoDoPersonagem = useRef<RapierRigidBody>(null)
  const { loja, movimento, pedidos, rastro } = useJogo()
  const { world, rapier } = useRapier()
  // Plataformas cinemáticas carregam o corpo; os bichos seguram o corpo dela (espaço dos bichos).
  const aceitaColisorDoMundo = useMemo(
    () => (colisor: RapierCollider) => {
      const corpo = colisor.parent()
      // Os colisores do próprio corpo (o dela e o de montada) nunca seguram ele mesmo.
      if (corpo && corpo.handle === corpoDoPersonagem.current?.handle) return false
      // Montando, o colisor do dino parado (que some no quadro seguinte) não empurra a sela.
      if (v.modo === 'montar' && (corpo?.userData as { montaria?: boolean })?.montaria) return false
      if (v.modo === 'barco' && (corpo?.userData as { barco?: boolean })?.barco) return false
      // No balão, o cesto parado (que segura quem anda em volta) não segura quem entra nele.
      if (v.modo === 'balao' && (corpo?.userData as { balao?: boolean })?.balao) return false
      // Sentado no trenó, o colisor dele (que fica no platô) não segura quem desce.
      if (v.modo === 'escorregar' && (corpo?.userData as { peca?: string })?.peca === 'treno')
        return false
      // Plataformas e pontes cinemáticas carregam; os bichos seguram só no modo chão. ⚠️ Nada de
      // `corpo.isKinematic()` aqui: dentro da consulta ele lança e o Rapier conta como sólido.
      return corpoQueSegura(corpo?.userData, v.modo)
    },
    [v.modo],
  )
  // O chão embaixo de cada pé, para o desenho assentar os pés (`pes-no-chao.ts`): um raio para
  // baixo com o mesmo filtro do controlador (o que segura o corpo é o que o pé pisa).
  const raioDoPe = useMemo(
    () => new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }),
    [rapier],
  )
  const chaoDosPes = useMemo<AlturaDoChao>(
    () => (x, z, deY) => {
      raioDoPe.origin.x = x
      raioDoPe.origin.y = deY
      raioDoPe.origin.z = z
      const hit = world.castRay(
        raioDoPe,
        AJUSTE_MAXIMO * 3,
        true,
        rapier.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        corpoDoPersonagem.current ?? undefined,
        aceitaColisorDoMundo,
      )
      return hit ? deY - hit.timeOfImpact : null
    },
    [world, rapier, raioDoPe, aceitaColisorDoMundo],
  )
  const kcc = useMemo(() => {
    const c = world.createCharacterController(FOLGA_DO_CONTROLADOR)
    c.enableAutostep(CORPO.degrau, 0.25, true)
    c.enableSnapToGround(CORPO.grudaAte)
    c.setMaxSlopeClimbAngle(MathUtils.degToRad(CORPO.sobeAte))
    c.setMinSlopeSlideAngle(MathUtils.degToRad(CORPO.escorregaAcimaDe))
    // Empurra o que é dinâmico (o tronco do lago) com o peso de uma criança: andando contra, ele
    // desliza; em pé numa ponta, ele afunda daquele lado.
    c.setApplyImpulsesToDynamicBodies(true)
    c.setCharacterMass(MASSA_DA_CRIANCA)
    return c
  }, [world])
  useEffect(() => () => world.removeCharacterController(kcc), [world, kcc])
  // No cipó, sem subir degrau nem grudar no chão: o balanço passa a `folgaDosPes` do chão, e o
  // grudar puxaria o corpo para baixo (o jogo acharia que bateu e frearia o balanço).
  const kccNoCipo = useMemo(() => {
    const c = world.createCharacterController(FOLGA_DO_CONTROLADOR)
    c.setApplyImpulsesToDynamicBodies(false)
    return c
  }, [world])
  useEffect(() => () => world.removeCharacterController(kccNoCipo), [world, kccNoCipo])

  // Quando o modo muda: a loja (a dica e os botões).
  const aviso = useMemo<AvisoDeModo>(
    () => (modo) => {
      movimento.modo = modo
      loja.getState().definirModo(modo)
      loja.getState().definirDescanso(modo === 'descanso' ? (v.descanso?.jeito ?? null) : null)
    },
    [movimento, loja, v],
  )

  function tratarChegada(b: RapierRigidBody, agora: number) {
    if (pedidos.teleporte) {
      if (v.modo !== 'chao') mudarModo(v, 'chao', agora, aviso)
      // Levada para outro lugar não é levantar nem descer da sela: nenhum gesto de saída.
      modoAntes.current = v.modo
      b.setNextKinematicTranslation(pedidos.teleporte)
      v.velY = 0
      v.embalo.x = 0
      v.embalo.z = 0
      v.vel.x = 0
      v.vel.z = 0
      if (pedidos.olharPara !== null) {
        v.direcao = pedidos.olharPara
        // A câmera vai para as costas (ela olha para `-(sin g, cos g)`).
        rastro.giro = pedidos.olharPara + Math.PI
        if (visual.current) visual.current.rotation.y = pedidos.olharPara
        pedidos.olharPara = null
      }
      pedidos.teleporte = null
      movimento.ida = null
      return true
    }
    if (pedidos.chaoChegando.size > 0 && v.modo !== 'barco') {
      v.velY = 0
      return true
    }

    return false
  }
  function integrar(
    b: RapierRigidBody,
    col: RapierCollider,
    e: EntradaDoPasso,
    agora: number,
    parado: boolean,
  ) {
    const pedido = movimento.pedido
    movimento.pedido = null
    if (pedido && !parado) atenderPedido(v, pedido, movimento, e.p, agora, aviso)

    // O modo ativo; o cipó e o tronco somem com a ilha, e aí o corpo volta ao chão.
    let modo = MODOS[v.modo]
    if (!modo.valendo(v, movimento)) {
      mudarModo(v, 'chao', agora, aviso)
      modo = MODOS.chao
      // O assento ou a sela sumiram: sem levantar (o desenho ficaria onde o assento estava).
      modoAntes.current = 'chao'
    }
    // Todo percurso consulta o mundo, inclusive escada, borda e escalada. Os guiados
    // usam o controlador sem snap/degrau; sensores e o bicho não bloqueiam o caminho.
    // Montada, quem mede o caminho é o colisor dela com o dino (o dela fica dentro dele).
    const colDoPasso = v.modo === 'montar' && colisorMontado.current ? colisorMontado.current : col
    const gastouUsar = passoComColisao(
      modo,
      v,
      e,
      movimento,
      colDoPasso,
      kcc,
      kccNoCipo,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      aceitaColisorDoMundo,
      aviso,
    )
    b.setNextKinematicTranslation(v.prox)
    // Pegou um cipó ou grudou no tronco neste passo: no ar e na casca ela está sempre "andando".
    // (Montada, a velocidade é a do dino: o desenho dele anda, corre ou para por ela.)
    if (
      v.modo !== 'chao' &&
      v.modo !== 'barco' &&
      v.modo !== 'mergulho' &&
      v.modo !== 'montar' &&
      v.modo !== 'balao'
    )
      v.velPedida = 1
    movimento.noChao = v.modo === 'chao' && v.noChao
    movimento.beira = v.beira

    return e.usou && !gastouUsar
  }
  return { corpo: corpoDoPersonagem, integrar, tratarChegada, kcc, chaoDosPes }
}
