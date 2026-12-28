'use client'

import {
  ROOM_REACTION_INTERVAL_MS,
  ROOM_REACTION_SHOW_MS,
  type RoomReaction,
} from '@sistemazero/core/multiplayer/reactions'
import {
  createRoomPlayer,
  type RoomPlayer,
  type RoomPlayerState,
  type StudioMultiplayerOnline,
} from '@sistemazero/studio/multiplayer-room'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createMultiplayerOnlineAdapter } from './multiplayer-online'
import type { sessionFetch } from './session-fetch'

/**
 * A sala de quem ENTRA pelo convite (MP-45 e MP-46), sem a tela: a mesma lógica para a criança do
 * Kids (`sala-de-jogo.tsx`), o convidado, o aluno da escola e, desde 28/12/2026, o adulto do Família
 * (a sala de outra pessoa, com o primeiro nome público). Cada app monta a tela com as peças dele.
 * O jogo vem da SALA (o projeto que o servidor conferiu), nunca do projeto de quem entra.
 */
export type LugaresDaSala = readonly {
  slot: number
  label: string | null
  host: boolean
  you: boolean
}[]
export type JanelaDaSala = 'ajuda' | 'sair' | 'denunciar' | 'obrigado' | 'tempo' | null
/**
 * Como a sala acabou para quem estava nela. Na escola, `escola-fechou` e `escola-tirou`: nunca o
 * motivo nem quem fez. `cheia` (MP-57): o pedido foi aprovado, mas os quatro lugares já estavam
 * ocupados quando a pessoa chegou. `retirado` (MP-45, 28/12/2026): o jogo saiu do Mural.
 */
export type FimDaSala =
  | 'fechou'
  | 'fora'
  | 'cheia'
  | 'escola-fechou'
  | 'escola-tirou'
  | 'equipe-fechou'
  | 'responsavel-fechou'
  | 'encerrada'
  | 'parou'
  | 'retirado'
  | null

/**
 * MP-63: o desfecho que o serviço dá (`…/como-acabou`, só para quem teve lugar) vira o fim da tela.
 * O resto (`open`, `other`) fica com o fim que a conexão já deu.
 */
const FIM_DO_DESFECHO: Readonly<Record<string, FimDaSala>> = {
  staff: 'equipe-fechou',
  'your-guardian': 'responsavel-fechou',
  closed: 'encerrada',
  failed: 'parou',
  withdrawn: 'retirado',
}
export const SALA_FECHOU: ReadonlySet<FimDaSala> = new Set<FimDaSala>([
  'fechou',
  'escola-fechou',
  'equipe-fechou',
  'responsavel-fechou',
  'encerrada',
  'retirado',
])

export const MOTIVOS_DA_DENUNCIA = [
  ['unsafe-content', 'Apareceu algo que me deixou desconfortável'],
  ['unexpected-player', 'Tem alguém aqui que eu não conheço'],
  ['other', 'Outra coisa'],
] as const
export type MotivoDaDenuncia = (typeof MOTIVOS_DA_DENUNCIA)[number][0]

/** Quando o tempo do dia avisa (a sala sai só da criança, 2 minutos antes já avisa). */
const AVISO_DO_TEMPO_MS = 2 * 60_000
/** Os lugares são relidos a cada 3 s enquanto a pessoa está na sala. */
const LUGARES_A_CADA_MS = 3_000

const vazio: RoomPlayerState = {
  phase: 'idle',
  preparing: false,
  room: null,
  info: null,
  isHost: false,
  reconnecting: false,
  problem: null,
  invitation: null,
  requests: [],
  participants: [],
}

/** O jogo da sala é lido uma vez por sala: o nome no topo e a tela da partida usam a mesma leitura. */
function comJogoGuardado(online: StudioMultiplayerOnline): StudioMultiplayerOnline {
  const guardado = new Map<string, ReturnType<StudioMultiplayerOnline['artifact']>>()
  return {
    ...online,
    artifact(input) {
      let leitura = guardado.get(input.roomId)
      if (!leitura) {
        leitura = online.artifact(input)
        guardado.set(input.roomId, leitura)
        leitura.catch(() => guardado.delete(input.roomId))
      }
      return leitura
    },
  }
}

/**
 * MP-45 (28/12/2026): o anúncio de quem entrou e de quem saiu, para o leitor de tela. Compara os
 * lugares ocupados de agora com os de antes; nunca anuncia a própria pessoa. O nome é o do lugar
 * (o rótulo que o serviço dá a quem vê), ou "Jogador N".
 */
export function anuncioDeChegadas(
  antes: readonly number[],
  agora: readonly number[],
  meuLugar: number | null,
  nomeDe: (slot: number) => string,
): string {
  const chegaram = agora.filter((slot) => slot !== meuLugar && !antes.includes(slot))
  const sairam = antes.filter((slot) => slot !== meuLugar && !agora.includes(slot))
  return [
    ...chegaram.map((slot) => `${nomeDe(slot)} entrou na sala.`),
    ...sairam.map((slot) => `${nomeDe(slot)} saiu da sala.`),
  ].join(' ')
}

export interface OpcoesDaSala {
  roomId: string
  generation: number
  /** As rotas da sala deste app (`/api/multiplayer/salas`, `/api/convidado/salas`…). */
  base: string
  /** Para onde a pessoa volta ao sair. */
  voltar: string
  /** Multiplayer na escola: o fim diz quando a escola encerrou a sala ou tirou o aluno. */
  escola?: boolean
  /** O tempo do dia (Kids) ou do tablet (escola) tira só esta pessoa da sala. */
  contarTempo?: boolean
  buscar: typeof sessionFetch
  criarJogador?: typeof createRoomPlayer
}

export function useSalaDeJogo({
  roomId,
  generation,
  base,
  voltar,
  escola = false,
  contarTempo = true,
  buscar,
  criarJogador = createRoomPlayer,
}: OpcoesDaSala) {
  const [estado, setEstado] = useState<RoomPlayerState>(vazio)
  const [lugares, setLugares] = useState<LugaresDaSala>([])
  /** MP-45: o crédito do jogo de outro autor (o apelido público dele; `null` sem apelido). */
  const [credito, setCredito] = useState<string | null | undefined>(undefined)
  const [jogo, setJogo] = useState<string | null>(null)
  const [janela, setJanela] = useState<JanelaDaSala>(null)
  const [fim, setFim] = useState<FimDaSala>(null)
  /**
   * MP-63: a sala fechou e o serviço ainda não disse quem encerrou. A frase espera a resposta (ou a
   * falha dela), para a pessoa não ler "Quem abriu a sala encerrou" quando foi a equipe.
   */
  const [conferindo, setConferindo] = useState(false)
  const [mostrarOutros, setMostrarOutros] = useState(true)
  const [reacoes, setReacoes] = useState<ReadonlyMap<number, RoomReaction>>(new Map())
  const [esperaReacao, setEsperaReacao] = useState(false)
  const [motivo, setMotivo] = useState<MotivoDaDenuncia | null>(null)
  const [enviando, setEnviando] = useState(false)
  const tela = useRef<HTMLDivElement | null>(null)
  const avisouTempo = useRef(false)
  /** A conexão caiu e voltou: o leitor de tela ouve a volta, como ouviu o aviso da queda. */
  const [voltou, setVoltou] = useState(false)
  const caiu = useRef(false)
  /** MP-45: o último anúncio de quem entrou ou saiu. */
  const [chegadas, setChegadas] = useState('')

  const online = useMemo(
    () => comJogoGuardado(createMultiplayerOnlineAdapter(buscar, { base })),
    [base, buscar],
  )
  const player = useMemo<RoomPlayer>(
    () =>
      criarJogador({
        online,
        screen: () => tela.current,
        onChange: setEstado,
        // MP-45: o jogo Python da sala pede o ambiente pela rota da sala (só quem tem lugar).
        async pythonRuntime(room, signal) {
          const resposta = await buscar(
            `${base}/${encodeURIComponent(room.roomId)}/ambiente-python`,
            {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ generation: room.generation }),
              cache: 'no-store',
              signal,
            },
          )
          const corpo: unknown = await resposta.json().catch(() => null)
          // O ambiente lê o `status` da recusa (401, 403, 404 e 409 cortam o acesso na hora).
          if (!resposta.ok)
            throw Object.assign(new Error('O ambiente do jogo da sala não abriu.'), {
              status: resposta.status,
            })
          return corpo
        },
        // MP-50: o jogo Pro da sala, compilado pelo BFF a partir do jogo da sala (só quem tem lugar).
        async proGame(room, signal) {
          const resposta = await buscar(`${base}/${encodeURIComponent(room.roomId)}/jogo-pro`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ generation: room.generation }),
            cache: 'no-store',
            signal,
          })
          const corpo: unknown = await resposta.json().catch(() => null)
          if (!resposta.ok)
            throw Object.assign(new Error('O jogo da sala não compilou.'), {
              status: resposta.status,
            })
          return corpo
        },
      }),
    [online, criarJogador, base, buscar],
  )

  // Entrar ao abrir a página; sair ao fechar.
  useEffect(() => {
    void player.enter({ roomId, generation })
    return () => void player.leave()
  }, [player, roomId, generation])

  // O nome do jogo no topo (a mesma leitura que a partida usa). Só depois de ter o lugar: enquanto a
  // entrada está a caminho, o serviço ainda não entrega o jogo a esta pessoa, e a leitura recusada
  // não voltaria a ser feita.
  const comLugar = estado.room !== null && (estado.phase === 'lobby' || estado.phase === 'playing')
  useEffect(() => {
    if (!comLugar) return
    const controller = new AbortController()
    online
      .artifact({ roomId, signal: controller.signal })
      .then((artifact) => {
        const nome = (artifact.project as { name?: unknown } | null)?.name
        if (typeof nome === 'string' && nome.trim()) setJogo(nome.trim().slice(0, 60))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [online, roomId, comLugar])

  // Os lugares (nomes para a família da sala, apelidos para quem é de fora), a cada 3 s.
  const naSala = estado.room !== null
  useEffect(() => {
    if (!naSala) return
    let vivo = true
    const ler = async () => {
      try {
        const resposta = await buscar(`${base}/${encodeURIComponent(roomId)}/lugares`, {
          cache: 'no-store',
        })
        if (!resposta.ok) return
        const corpo = (await resposta.json()) as { players?: LugaresDaSala; credit?: unknown }
        if (!vivo) return
        if (Array.isArray(corpo.players)) setLugares(corpo.players)
        if (corpo.credit === null || typeof corpo.credit === 'string')
          setCredito(typeof corpo.credit === 'string' ? corpo.credit.slice(0, 60) : null)
      } catch {}
    }
    void ler()
    const timer = setInterval(() => void ler(), LUGARES_A_CADA_MS)
    return () => {
      vivo = false
      clearInterval(timer)
    }
  }, [naSala, base, roomId, buscar])

  // As reações: aparecem por 3 s ao lado de quem reagiu; as dos outros só se a pessoa quiser.
  const mostrarRef = useRef(mostrarOutros)
  mostrarRef.current = mostrarOutros
  const meuLugar = estado.info?.you.slot ?? null
  const meuLugarRef = useRef(meuLugar)
  meuLugarRef.current = meuLugar
  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const parar = player.subscribeReactions((evento) => {
      if (evento.slot !== meuLugarRef.current && !mostrarRef.current) return
      setReacoes((atual) => new Map(atual).set(evento.slot, evento.reaction))
      const timer = setTimeout(() => {
        timers.delete(timer)
        setReacoes((atual) => {
          if (atual.get(evento.slot) !== evento.reaction) return atual
          const proximo = new Map(atual)
          proximo.delete(evento.slot)
          return proximo
        })
      }, ROOM_REACTION_SHOW_MS)
      timers.add(timer)
    })
    return () => {
      parar()
      for (const timer of timers) clearTimeout(timer)
    }
  }, [player])

  // O fim: a sala fechou (quem abriu encerrou, a equipe, o responsável, o jogo saiu do Mural),
  // parou de funcionar, ou a pessoa não está mais nela (tirada, a volta passou de 1 minuto, perdeu o
  // direito). Nunca diz quem tirou nem por quê, nem quem é a outra família.
  useEffect(() => {
    if (estado.phase !== 'failed' && estado.phase !== 'closed') return
    if (estado.phase === 'closed' && !estado.problem) return
    setJanela(null)
    const comum: FimDaSala =
      estado.problem?.code === 'ended'
        ? 'fechou'
        : estado.problem?.code === 'PLAYER_LIMIT'
          ? 'cheia'
          : estado.problem?.code === 'failed'
            ? 'parou'
            : 'fora'
    setFim(comum)
    if (comum === 'cheia') return
    setConferindo(true)
    let vivo = true
    void buscar(`${base}/${encodeURIComponent(roomId)}/como-acabou`, { cache: 'no-store' })
      .then(async (resposta) => {
        if (!resposta.ok) return
        const corpo = (await resposta.json()) as {
          closedBySchool?: boolean
          removedBySchool?: boolean
          outcome?: unknown
        }
        if (!vivo) return
        if (escola) {
          // Na escola: foi a escola que encerrou a sala ou tirou o aluno? (só isso; nunca o motivo)
          if (corpo.removedBySchool) setFim('escola-tirou')
          else if (corpo.closedBySchool) setFim('escola-fechou')
          return
        }
        const desfecho = typeof corpo.outcome === 'string' ? FIM_DO_DESFECHO[corpo.outcome] : null
        if (desfecho) setFim(desfecho)
      })
      .catch(() => {})
      .finally(() => {
        if (vivo) setConferindo(false)
      })
    return () => {
      vivo = false
    }
  }, [estado.phase, estado.problem, escola, base, roomId, buscar])

  // A volta depois da queda (o aviso "Voltando para a partida…" é anunciado pelo leitor de tela).
  useEffect(() => {
    if (estado.reconnecting) {
      caiu.current = true
      setVoltou(false)
      return
    }
    if (caiu.current) {
      caiu.current = false
      setVoltou(true)
    }
  }, [estado.reconnecting])

  // O tempo do dia (a guarda do uso do Kids) ou, na escola, o tempo do tablet: avisa 2 minutos
  // antes e tira só a criança da sala.
  useEffect(() => {
    if (!contarTempo) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const avisar = () => {
      if (avisouTempo.current) return
      avisouTempo.current = true
      setJanela((atual) => atual ?? 'tempo')
    }
    const ouvir = (evento: Event) => {
      const detalhe = (evento as CustomEvent<{ deadline: number | null; blocked: boolean }>).detail
      if (!detalhe) return
      if (detalhe.blocked) {
        void player.leave()
        return
      }
      if (detalhe.deadline === null) return
      const falta = detalhe.deadline - Date.now() - AVISO_DO_TEMPO_MS
      if (falta <= 0) return avisar()
      // O aviso chega na hora certa mesmo sem outro sinal até lá.
      if (timer) clearTimeout(timer)
      timer = setTimeout(avisar, falta)
    }
    window.addEventListener('sz:usage-tempo', ouvir)
    return () => {
      window.removeEventListener('sz:usage-tempo', ouvir)
      if (timer) clearTimeout(timer)
    }
  }, [contarTempo, player])

  function reagir(reacao: RoomReaction) {
    if (esperaReacao) return
    if (!player.react(reacao)) return
    setEsperaReacao(true)
    setTimeout(() => setEsperaReacao(false), ROOM_REACTION_INTERVAL_MS)
  }

  async function denunciar() {
    if (!motivo) return
    setEnviando(true)
    try {
      await buscar(`${base}/${encodeURIComponent(roomId)}/denuncia`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reason: motivo }),
      })
    } catch {}
    setEnviando(false)
    setMotivo(null)
    setJanela('obrigado')
  }

  async function sair() {
    setJanela(null)
    if (estado.isHost) await player.end()
    else await player.leave()
    window.location.assign(voltar)
  }

  const info = estado.info
  const jogando =
    estado.phase === 'playing' || info?.status === 'running' || info?.status === 'paused'
  const ocupados = info?.players ?? []
  const prontos = info?.ready ?? []
  const lugarDe = (slot: number) => lugares.find((lugar) => lugar.slot === slot)
  const nomeDe = (slot: number) =>
    slot === meuLugar ? 'Você' : (lugarDe(slot)?.label ?? `Jogador ${slot}`)
  const quemAbriu = info?.hostSlot ?? null

  // MP-45: quem entrou e quem saiu, para o leitor de tela. O nome de quem sai é o último que a
  // lista dos lugares deu para aquele lugar (a lista pode ser relida antes de o lugar esvaziar).
  const ocupadosAntes = useRef<readonly number[] | null>(null)
  const conhecidos = useRef(new Map<number, string>())
  for (const lugar of lugares)
    if (lugar.label && !lugar.you) conhecidos.current.set(lugar.slot, lugar.label)
  const nomes = useRef(nomeDe)
  nomes.current = nomeDe
  const chaveOcupados = ocupados.join(',')
  useEffect(() => {
    if (estado.phase !== 'lobby' && estado.phase !== 'playing') return
    const agora = chaveOcupados ? chaveOcupados.split(',').map(Number) : []
    const antes = ocupadosAntes.current
    ocupadosAntes.current = agora
    // A primeira leitura é a sala como a pessoa a encontrou: nada a anunciar.
    if (antes === null) return
    const texto = anuncioDeChegadas(antes, agora, meuLugar, (slot) =>
      agora.includes(slot)
        ? nomes.current(slot)
        : (conhecidos.current.get(slot) ?? nomes.current(slot)),
    )
    // O lugar que esvaziou esquece o nome: quem chegar nele depois é outra pessoa.
    for (const slot of antes) if (!agora.includes(slot)) conhecidos.current.delete(slot)
    if (texto) setChegadas(texto)
  }, [chaveOcupados, estado.phase, meuLugar])

  /**
   * MP-57: o que o leitor de tela anuncia sem a pessoa pedir. Na espera, o "Na sala: …" da própria
   * tela; na partida, que ela começou e, depois de uma queda, que a pessoa voltou para ela.
   */
  const anuncio =
    jogando && !fim ? (voltou ? 'Você voltou para a partida.' : 'A partida começou.') : ''

  return {
    estado,
    player,
    tela,
    lugares,
    credito,
    jogo,
    janela,
    setJanela,
    fim,
    conferindo,
    mostrarOutros,
    setMostrarOutros,
    reacoes,
    esperaReacao,
    motivo,
    setMotivo,
    enviando,
    reagir,
    denunciar,
    sair,
    jogando,
    ocupados,
    prontos,
    meuLugar,
    nomeDe,
    quemAbriu,
    anuncio,
    chegadas,
  }
}
