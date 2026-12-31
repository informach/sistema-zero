import {
  CapsuleCollider,
  type RapierCollider,
  RigidBody,
  useBeforePhysicsStep,
} from '@react-three/rapier'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import { useEstado, useJogo } from '../estado/contexto'
import { GRUPO_DE_NINGUEM } from '../mundo/grupos'
import { maisPerto } from '../mundo/interativos'
import { IrTocando } from '../mundo/ir-tocando'
import {
  alturaDaIlha,
  dentroDaCasa,
  GRAVIDADE,
  INICIO,
  NIVEL_DA_AGUA,
  PASSO_DA_FISICA,
} from '../mundo/medidas'
import { DESCER_DO_BALAO, podeDescerDoBalao } from '../sistemas/balao'
import { comLanterna } from '../sistemas/borroes'
import type { Ponto } from '../sistemas/cipo'
import { CORPO } from '../sistemas/corpo'
import { AVISO_DA_CORRENTEZA, CORRENTEZA } from '../sistemas/correnteza'
import {
  comecarGesto,
  criarGestoEmAndamento,
  type ObjetoDoGesto,
  passoDoGesto,
  selaBaixa,
} from '../sistemas/gestos'
import { comandoCancela, passoDaIda } from '../sistemas/ir-tocando'
import {
  AGUA_RASA_A_PARTIR_DE,
  DURACAO_DO_CLIPE,
  type EntradaDaLocomocao,
} from '../sistemas/locomocao'
import { type ComoSeEmpurra, comoSeEmpurra, jeitoDeEmpurrar } from '../sistemas/lugares-dos-clipes'
import { criarEstadoDoCorpo, type EntradaDoPasso } from '../sistemas/modos'
import { MONTARIA } from '../sistemas/montaria'
import { ritmo } from '../sistemas/necessidades'
import { comPatins } from '../sistemas/patins'
import { jogoPausado } from '../sistemas/pausa'
import { temPlanador } from '../sistemas/planador'
import { falaDaSaida, obraVisivel, saiuDaVisita } from '../sistemas/visitas'
import { AvatarDoJogo } from './avatar-do-jogo'
import { lugarSeguro } from './chegada-na-casa'
import { useIntegracaoCinematica } from './integracao-cinematica'
import { type ApoioDasMaos, apoioDaEscada } from './maos-no-apoio'
import { PlanadorAberto } from './planador-aberto'
import { usePoseClassica } from './pose-classica'

const MEIA_ALTURA = CORPO.meiaAltura
const RAIO = CORPO.raio
const DO_CENTRO_AO_PE = CORPO.doCentroAoPe
/** A folga que o controlador do Rapier deixa embaixo da cápsula (`CORPO.folga`). */
const FOLGA_DO_CONTROLADOR = CORPO.folga
/** A sela do dino é baixa o bastante para o montar e o desmontar da arte? (Não: 0,70 m nativos.) */
const SELA_BAIXA = selaBaixa(MONTARIA.sela)
/** Depois do último contato, os passos de quem empurra seguram isto (s): sem piscar entre passos. */
const SEGURA_O_EMPURRAO = 0.25
/**
 * O personagem: corpo cinemático com o controlador de personagem do Rapier (sobe degrau,
 * escorrega em rampa, para na parede). O que o corpo faz em cada modo (chão e nado, cipó, escalada
 * do tronco, e os que as ilhas trouxerem) mora em `sistemas/modos`; aqui o modo ativo é ligado ao
 * Rapier (os controladores do chão e do cipó) e ao desenho (giro, inclinação, pés, `rastro`).
 */
export function Personagem({
  partida,
  interior = dentroDaCasa,
}: {
  partida?: Ponto
  interior?: (x: number, z: number) => boolean
} = {}) {
  const { controle, loja, rastro, interativos, pedidos, movimento } = useJogo()
  const calcados = useEstado((s) => comPatins(s.patins, s.salvamento.inventario))
  const lanterna = useEstado((s) => comLanterna(s.lanterna, s.salvamento.inventario))
  const comPlanador = useEstado((s) => temPlanador(s.salvamento))
  const montado = useEstado((s) => s.modo === 'montar')
  const colisor = useRef<RapierCollider>(null)
  /** Montada no dino do Vale, o colisor maior (dela com ele) que o controlador usa no lugar do dela. */
  const colisorMontado = useRef<RapierCollider>(null)
  const planando = useEstado((s) => s.modo === 'planar')
  const visual = useRef<Group>(null)
  const usosAtendidos = useRef(controle.usar)
  const pulosAtendidos = useRef(controle.pulos)
  /** O que as animações leem (velocidade de verdade, chão, subida, nado), escrito a cada quadro. */
  const animacao = useRef<EntradaDaLocomocao>({
    velocidade: 0,
    noChao: true,
    velY: 0,
    nadando: false,
    especial: null,
  })
  /** O corpo como os modos o veem (`sistemas/modos`): um objeto só, mexido a cada passo. */
  const v = useRef(criarEstadoDoCorpo()).current
  /** O Zappy já avisou da correnteza desde que o jogo abriu. */
  const avisouDaCorrenteza = useRef(false)
  /** Os acenos dos moradores já respondidos e o quanto falta do aceno dela (s). */
  /** Para onde a ida manda andar agora (escrito a cada passo, sem criar lixo). */
  const rumoDaIda = useRef({ x: 0, z: 0, correr: false }).current
  const acenosVistos = useRef(movimento.acenos)
  const acenando = useRef(0)
  /** O gesto de acender a lanterna (s que faltam) e se ela estava acesa no passo anterior. */
  const acendendo = useRef(0)
  const lanternaAgora = useRef(lanterna)
  lanternaAgora.current = lanterna
  const lanternaAntes = useRef(lanterna)
  /** Quanto falta (s) dos passos de quem empurra, depois do último contato. */
  const empurrando = useRef(0)
  /** O último objeto empurrado (a altura dele escolhe o clipe; `null`: não disse como é). */
  const empurrado = useRef<ComoSeEmpurra | null>(null)
  /** O gesto em andamento (`sistemas/gestos`) e o modo do passo anterior (levantar, descer da sela). */
  const [gesto] = useState(() => criarGestoEmAndamento(movimento.gestos))
  const modoAntes = useRef(v.modo)
  const jeitoAntes = useRef<'sentar' | 'deitar'>('sentar')
  /** O objeto do gesto na mão (o regador, o balde): muda só quando o gesto começa e acaba. */
  const [objetoDoGesto, setObjetoDoGesto] = useState<ObjetoDoGesto | null>(null)
  const objetoMostrado = useRef<ObjetoDoGesto | null>(null)
  /** O apoio das mãos neste passo (`maos-no-apoio.ts`), lido pelo desenho depois da pose. */
  const apoioDasMaos = useRef<ApoioDasMaos | null>(null)
  const apoioDe = useRef<object | null>(null)
  const apoioFeito = useRef<ApoioDasMaos | null>(null)
  /** Deitada e levantando da cama, sem o chapéu (os clipes da arte tiram o chapéu). */
  const deitada = useEstado((s) => s.descanso === 'deitar')
  const sentada = useEstado((s) => s.descanso === 'sentar')
  const [levantandoDaCama, setLevantandoDaCama] = useState(false)
  /** O que muda as costas do desenho (a mochila e o fardo saem empurrando agachada e nadando). */
  const [empurrandoComo, setEmpurrandoComo] = useState<'baixo' | 'meio' | 'alto' | null>(null)
  const [nadandoAgora, setNadandoAgora] = useState(false)
  const costasMostradas = useRef<{
    empurrando: 'baixo' | 'meio' | 'alto' | null
    nadando: boolean
  }>({
    empurrando: null,
    nadando: false,
  })
  const levantandoMostrado = useRef(false)

  const inicial = useMemo(() => {
    if (partida) return partida
    const estado = loja.getState()
    const { salvamento, quarto } = estado
    const p = salvamento.posicao
    if (p && !interior(p.x, p.z)) return p
    // Dentro de casa (o começo de sempre ou uma posição salva): os móveis podem ter mudado.
    const pedido = p ?? {
      x: INICIO.x,
      y: alturaDaIlha(INICIO.x, INICIO.z) + DO_CENTRO_AO_PE + 0.2,
      z: INICIO.z,
    }
    return lugarSeguro(quarto, pedido, obraVisivel(estado)) ?? pedido
  }, [loja, partida, interior])

  // A criança mudou o quarto com o jogo aberto: se um móvel caiu em cima dela, ela sai para o lado.
  useEffect(
    () =>
      loja.subscribe((s, antes) => {
        if (s.quarto === antes.quarto || !interior(rastro.x, rastro.z)) return
        const seguro = lugarSeguro(s.quarto, rastro, obraVisivel(s))
        if (seguro) pedidos.teleporte = seguro
      }),
    [loja, rastro, pedidos, interior],
  )

  const { corpo, integrar, tratarChegada, kcc, chaoDosPes } = useIntegracaoCinematica(
    colisorMontado,
    visual,
    v,
    modoAntes,
  )
  /** O que chega a cada passo (um objeto só, reescrito: o laço da física não aloca). */
  const entrada = useRef<EntradaDoPasso>({
    dt: PASSO_DA_FISICA,
    agora: 0,
    parado: false,
    p: { x: 0, y: 0, z: 0 },
    ix: 0,
    iz: 0,
    pedidoX: 0,
    pedidoZ: 0,
    ladoX: 1,
    ladoZ: 0,
    pulou: false,
    usou: false,
    correr: false,
    ritmo: 1,
    patins: false,
    planador: false,
    conversa: null,
    gravidade: GRAVIDADE,
    nivelDoMar: NIVEL_DA_AGUA,
  }).current

  // O movimento, a cada passo da física (sempre `PASSO_DA_FISICA`): o modo ativo
  // (`sistemas/modos`) diz o deslocamento e quem leva o corpo; aqui só se liga isso ao Rapier. Num
  // quadro longo o Rapier dá vários passos; num curto, nenhum.
  useBeforePhysicsStep(() => {
    const dt = PASSO_DA_FISICA
    const b = corpo.current
    const col = colisor.current
    if (!b || !col) return
    const estado = loja.getState()
    const agora = performance.now()
    const parado = jogoPausado(estado)

    if (tratarChegada(b, agora)) return
    const p = b.translation()
    // O relógio do modo (encaixes, a descida da entrada no mergulho) para com o jogo pausado.
    if (!parado) v.noModo += dt

    // Direção pedida, relativa ao giro da câmera.
    let ix = parado ? 0 : controle.eixoX
    let iz = parado ? 0 : controle.eixoZ
    const tam = Math.hypot(ix, iz)
    if (tam > 1) {
      ix /= tam
      iz /= tam
    }
    const g = rastro.giro
    // Indo sozinha para onde tocou: o rumo do caminho vira o direcional (no referencial da câmera,
    // como o dela). O direcional, o pulo e o usar devolvem o comando; fora do chão a ida acaba.
    let correndoSozinha = false
    const ida = movimento.ida
    if (ida && !parado) {
      const pegou = comandoCancela(
        ix,
        iz,
        controle.pulos !== pulosAtendidos.current,
        controle.usar !== usosAtendidos.current,
      )
      const situacao = pegou ? 'cancelada' : passoDaIda(ida, p, dt, rumoDaIda)
      // Tocou num objeto e chegou: usa, se ele for o que está ao alcance agora (o E de sempre).
      if (situacao === 'chegou' && ida.usar && v.modo === 'chao' && !v.nadando)
        if (maisPerto(interativos, p.x, p.z)?.id === ida.usar) controle.usar += 1
      if (situacao !== 'andando' || v.modo !== 'chao' || v.nadando) movimento.ida = null
      else {
        ix = rumoDaIda.x * Math.cos(g) - rumoDaIda.z * Math.sin(g)
        iz = -(rumoDaIda.x * Math.sin(g) + rumoDaIda.z * Math.cos(g))
        correndoSozinha = rumoDaIda.correr
      }
    }
    const e = entrada
    e.agora = agora
    e.parado = parado
    e.p.x = p.x
    e.p.y = p.y
    e.p.z = p.z
    e.ix = ix
    e.iz = iz
    e.ladoX = Math.cos(g)
    e.ladoZ = -Math.sin(g)
    e.pedidoX = -Math.sin(g) * iz + e.ladoX * ix
    e.pedidoZ = -Math.cos(g) * iz + e.ladoZ * ix
    e.subir = !parado && controle.pular
    e.descer = !parado && controle.descer
    e.pulou = !parado && controle.pulos !== pulosAtendidos.current
    pulosAtendidos.current = controle.pulos
    e.usou = controle.usar !== usosAtendidos.current
    usosAtendidos.current = controle.usar
    e.correr = controle.correr || correndoSozinha
    e.ritmo = ritmo(estado.salvamento.necessidades)
    e.patins = comPatins(estado.patins, estado.salvamento.inventario)
    e.planador = temPlanador(estado.salvamento)
    e.conversa = pedidos.conversa

    // Pedido de um interativo ("Pegar o cipó", "Escalar o tronco").

    const usou = integrar(b, col, e, agora, parado)
    const prox = v.prox
    const nadando = v.nadando

    // O que as animações leem. Os passos, o balanço do corpo e a inclinação de quem corre vêm das
    // animações (`avatar-do-jogo`).
    const m = animacao.current
    // No chão, a velocidade no chão; no cipó o laço não anda pela distância; nos outros modos, a
    // do corpo (pela casca, pelo tronco caído), que toca os ciclos deles. De patins, a velocidade
    // de verdade: os impulsos do `patinar` andam pela distância deslizada.
    const real =
      v.modo === 'chao'
        ? Math.hypot(prox.x - p.x, prox.z - p.z) / dt
        : v.modo === 'cipo' || v.modo === 'barco' || v.modo === 'balao'
          ? 0
          : Math.hypot(prox.x - p.x, prox.y - p.y, prox.z - p.z) / dt
    m.velocidade += (real - m.velocidade) * Math.min(1, dt * 14)
    m.noChao = v.modo !== 'chao' || v.noChao
    m.velY = v.velY
    m.nadando = nadando
    m.patinando = e.patins && v.modo === 'chao' && !nadando
    m.selaBaixa = SELA_BAIXA
    // Na viagem de barco ela vai sentada no piso dele (embarcando e desembarcando, de pé).
    const viajando =
      v.modo === 'barco' && (v.barco?.fase === 'viagem' || v.barco?.fase === 'espera')
    m.especial = viajando
      ? 'barco'
      : v.modo === 'chao' || v.modo === 'barco' || v.modo === 'balao' || v.modo === 'mergulho'
        ? null
        : v.modo === 'descanso'
          ? (v.descanso?.jeito ?? null)
          : v.modo
    // Um morador acenou: ela acena de volta por um ciclo do clipe.
    if (movimento.acenos !== acenosVistos.current) {
      acenosVistos.current = movimento.acenos
      acenando.current = DURACAO_DO_CLIPE.acenar
    }
    acenando.current = Math.max(0, acenando.current - dt)
    m.acenando = acenando.current > 0
    m.subindo = v.modo === 'borda' ? v.subindoNaBorda : 0
    // Para onde o corpo anda no referencial dele (a frente é para onde o desenho olha): na virada,
    // os passos de lado e de costas; pendurada, andar pela quina.
    const giro = visual.current?.rotation.y ?? v.direcao
    const vx = (prox.x - p.x) / dt
    const vz = (prox.z - p.z) / dt
    const frente = vx * Math.sin(giro) + vz * Math.cos(giro)
    const deLado = -vx * Math.cos(giro) + vz * Math.sin(giro)
    const suave = Math.min(1, dt * 14)
    m.frente = (m.frente ?? frente) + (frente - (m.frente ?? frente)) * suave
    m.deLado = (m.deLado ?? deLado) + (deLado - (m.deLado ?? deLado)) * suave
    // Na água rasa (até onde ela ainda anda), os passos da água.
    m.naAguaRasa = v.modo === 'chao' && !nadando && v.noChao && v.aguaNosPes > AGUA_RASA_A_PARTIR_DE
    // Acendeu a lanterna agora: o gesto de acender, uma vez.
    if (lanternaAgora.current && !lanternaAntes.current)
      acendendo.current = DURACAO_DO_CLIPE.acender
    lanternaAntes.current = lanternaAgora.current
    acendendo.current = Math.max(0, acendendo.current - dt)
    m.acendendo = acendendo.current > 0
    // Andando contra algo que se mexe (o caixote, o tronco do lago): os passos de quem empurra. O
    // contato vem do controlador do chão neste passo; segura um pouco para não piscar.
    let empurrou = false
    if (v.modo === 'chao' && v.noChao && !nadando && real > 0.2) {
      for (let i = 0; i < kcc.numComputedCollisions(); i++) {
        const contato = kcc.computedCollision(i)
        const tocado = contato?.collider?.parent()
        if (tocado?.isDynamic() && Math.abs(contato?.normal1.y ?? 1) < 0.5) {
          empurrou = true
          empurrado.current = comoSeEmpurra(tocado.userData)
          break
        }
      }
    }
    empurrando.current = empurrou ? SEGURA_O_EMPURRAO : Math.max(0, empurrando.current - dt)
    m.empurrando = empurrando.current > 0
    m.empurrandoComo = m.empurrando ? jeitoDeEmpurrar(empurrado.current) : 'alto'
    // Só o que muda vira estado (o desenho troca as peças das costas).
    const jeitoAgora = m.empurrando ? m.empurrandoComo : null
    if (jeitoAgora !== costasMostradas.current.empurrando) {
      costasMostradas.current.empurrando = jeitoAgora
      setEmpurrandoComo(jeitoAgora)
    }
    if (nadando !== costasMostradas.current.nadando) {
      costasMostradas.current.nadando = nadando
      setNadandoAgora(nadando)
    }
    // Os gestos: saindo do banco ou da cama sem andar, ela levanta (o desenho fica no assento até o
    // fim do clipe); descendo da sela, o desmontar; e o que o mundo pedir. Andar corta.
    const andou = Math.hypot(ix, iz) > 0.3 || e.pulou
    if (modoAntes.current === 'descanso' && v.modo === 'chao' && !andou && !nadando)
      comecarGesto(gesto, jeitoAntes.current === 'deitar' ? 'LevantarDaCama' : 'Levantar')
    // Descer da sela com o desmontar só na sela baixa; na alta (o dino), o corte, como subir.
    if (modoAntes.current === 'montar' && v.modo === 'chao' && !nadando && SELA_BAIXA)
      comecarGesto(gesto, 'Desmontar')
    modoAntes.current = v.modo
    if (v.descanso) jeitoAntes.current = v.descanso.jeito
    // Pausado (um painel aberto), o gesto espera: começa ou continua quando o jogo volta. Com a
    // Morada aberta este passo nem roda; o corpo da casa consome o pedido que fizer.
    passoDoGesto(gesto, movimento, {
      dt: parado ? 0 : dt,
      andou,
      livre: v.modo === 'chao' && !nadando,
    })
    m.gesto = gesto.qual
    m.gestoVez = gesto.vez
    // Onde as mãos se seguram (a IK das mãos): a quina da borda pendurada, os montantes da escada.
    // Um apoio por borda ou escada (feito quando ela pega), sem criar lixo a cada passo.
    const borda = v.modo === 'borda' && v.subindoNaBorda === 0 ? v.borda : null
    const escada = v.modo === 'escada' ? v.escada : null
    const fonte = borda ?? escada
    if (fonte !== apoioDe.current) {
      apoioDe.current = fonte
      apoioFeito.current = borda
        ? { segmentos: [{ a: borda.a, b: borda.b }] }
        : escada
          ? apoioDaEscada(escada)
          : null
    }
    apoioDasMaos.current = apoioFeito.current
    if (gesto.objeto !== objetoMostrado.current) {
      objetoMostrado.current = gesto.objeto
      setObjetoDoGesto(gesto.objeto)
    }
    const daCama = gesto.qual === 'LevantarDaCama'
    if (daCama !== levantandoMostrado.current) {
      levantandoMostrado.current = daCama
      setLevantandoDaCama(daCama)
    }

    estado.definirLugar({ dentroDeCasa: interior(prox.x, prox.z), nadando })
    if (v.correnteza >= CORRENTEZA.aviso && !avisouDaCorrenteza.current) {
      avisouDaCorrenteza.current = true
      estado.dizer(AVISO_DA_CORRENTEZA)
    }
    // Na casa de um irmão (fase3-12) só se olha: nada do mundo oferece ação, e sair da ilha
    // central termina a visita (lá fora o jogo é dela e volta a gravar).
    if (estado.visita && !pedidos.teleporte && saiuDaVisita(prox.x, prox.z)) {
      const { nome, origem } = estado.visita
      estado.visitar(null)
      estado.dizer(falaDaSaida(nome, origem))
    }
    estado.definirAlvo(
      v.modo === 'balao'
        ? !parado && v.balao && podeDescerDoBalao(v.balao)
          ? DESCER_DO_BALAO
          : null
        : parado ||
            (v.modo !== 'chao' && v.modo !== 'mergulho' && v.modo !== 'planar') ||
            estado.visita
          ? null
          : maisPerto(interativos, prox.x, prox.z, v.modo === 'mergulho', v.modo === 'planar'),
    )

    if (usou && (v.modo === 'chao' || v.modo === 'mergulho' || v.modo === 'planar') && !parado) {
      const alvo = estado.alvo
      if (alvo) interativos.get(alvo.id)?.agir()
    }
  })

  usePoseClassica({ visual, pulosAtendidos, usosAtendidos, v, animacao, gesto, empurrado })

  return (
    <>
      <IrTocando corpo={corpo} />
      <RigidBody
        ref={corpo}
        type="kinematicPosition"
        colliders={false}
        position={[inicial.x, inicial.y, inicial.z]}
        enabledRotations={[false, false, false]}
      >
        <CapsuleCollider ref={colisor} args={[MEIA_ALTURA, RAIO]} />
        {montado ? (
          <CapsuleCollider
            ref={colisorMontado}
            args={[MONTARIA.meiaAltura, MONTARIA.raio]}
            // O pé no mesmo lugar que o da cápsula dela.
            position={[0, MONTARIA.meiaAltura + MONTARIA.raio - MEIA_ALTURA - RAIO, 0]}
            collisionGroups={GRUPO_DE_NINGUEM}
          />
        ) : null}
        <group
          ref={(g) => {
            visual.current = g
            // O giro primeiro e a inclinação no corpo: nadar e balançar inclinam para a frente dele.
            if (g) g.rotation.order = 'YXZ'
          }}
          position={[0, -DO_CENTRO_AO_PE - FOLGA_DO_CONTROLADOR, 0]}
        >
          <AvatarDoJogo
            movimento={animacao}
            chao={chaoDosPes}
            comPatins={calcados}
            comLanterna={lanterna}
            planando={planando && comPlanador}
            objetoDoGesto={objetoDoGesto}
            semChapeu={deitada || levantandoDaCama}
            apoioDasMaos={apoioDasMaos}
            montada={montado}
            planadorNasCostas={comPlanador && !planando}
            sentada={sentada}
            empurrandoComo={empurrandoComo}
            nadando={nadandoAgora}
          />
          {comPlanador ? (
            <Suspense fallback={null}>
              <PlanadorAberto />
            </Suspense>
          ) : null}
        </group>
      </RigidBody>
    </>
  )
}
