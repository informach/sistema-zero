'use client'

import {
  ROOM_REACTION_INTERVAL_MS,
  ROOM_REACTION_SHOW_MS,
  ROOM_REACTION_TEXT,
  ROOM_REACTIONS,
  type RoomReaction,
} from '@sistemazero/core/multiplayer/reactions'
import { cn } from '@sistemazero/member-shell/lib/cn'
import { createMultiplayerOnlineAdapter } from '@sistemazero/member-shell/lib/multiplayer-online'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import {
  createRoomPlayer,
  PlayerSeal,
  type RoomPlayer,
  type RoomPlayerState,
  type StudioMultiplayerOnline,
} from '@sistemazero/studio/multiplayer-room'
import { Botao } from '@sistemazero/ui/kids'
import { CircleHelp, Clock3, DoorOpen, Flag, LogOut, Wifi } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { fraseDaRecusa } from './convite-api'
import { Apoio, Botoes, Frase, JanelaDaSala, TopoSala, Veu } from './sala-pecas'

/**
 * A sala de quem entra (MP-45 e MP-46; pranchas "na sala, esperando começar", "a partida", "a
 * conexão caiu", "o tempo de hoje está acabando", "denunciar", "sair da sala" e "a sala fechou").
 * Tela cheia, como o Estúdio. O jogo vem da SALA (o projeto que o servidor conferiu), nunca do
 * projeto de quem entra. Ajuda, sair, denunciar e as reações ficam fora do jogo.
 */
type Roster = readonly { slot: number; label: string | null; host: boolean; you: boolean }[]
type Janela = 'ajuda' | 'sair' | 'denunciar' | 'obrigado' | 'tempo' | null
/**
 * Como a sala acabou para quem estava nela. Na escola, `escola-fechou` e `escola-tirou` (a escola
 * encerrou a sala ou tirou o aluno, prancha "Aluno: a escola tirou da sala"): nunca o motivo nem quem
 * fez. `cheia` (MP-57): o pedido foi aprovado, mas os quatro lugares já estavam ocupados quando a
 * pessoa chegou (a sala recusa o lugar com `PLAYER_LIMIT`); a frase é a da prancha "Criança: o
 * convite não vale mais" para a sala cheia, nunca "você não está mais nesta sala" a quem nem entrou.
 */
type Fim =
  | 'fechou'
  | 'fora'
  | 'cheia'
  | 'escola-fechou'
  | 'escola-tirou'
  | 'equipe-fechou'
  | 'responsavel-fechou'
  | 'encerrada'
  | 'parou'
  | null

/**
 * MP-63: o desfecho que o serviço dá (`…/como-acabou`, só para quem teve lugar) vira o fim da tela:
 * a equipe encerrou, o responsável da própria criança encerrou, a sala foi encerrada (outro
 * responsável ou a exclusão de uma conta, sem dizer quem) ou a sala parou de funcionar. O resto
 * (`open`, `other`) fica com o fim que a conexão já deu.
 */
const FIM_DO_DESFECHO: Readonly<Record<string, Fim>> = {
  staff: 'equipe-fechou',
  'your-guardian': 'responsavel-fechou',
  closed: 'encerrada',
  failed: 'parou',
}
const FECHOU: ReadonlySet<Fim> = new Set<Fim>([
  'fechou',
  'escola-fechou',
  'equipe-fechou',
  'responsavel-fechou',
  'encerrada',
])

const MOTIVOS = [
  ['unsafe-content', 'Apareceu algo que me deixou desconfortável'],
  ['unexpected-player', 'Tem alguém aqui que eu não conheço'],
  ['other', 'Outra coisa'],
] as const
type Motivo = (typeof MOTIVOS)[number][0]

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

export function SalaDeJogo({
  roomId,
  generation,
  convidado = false,
  escola = false,
  buscar = sessionFetch,
  criarJogador = createRoomPlayer,
}: {
  roomId: string
  generation: number
  /** O convidado usa as rotas e a sessão próprias dele (MP-46). */
  convidado?: boolean
  /**
   * Multiplayer na escola: o aluno do crachá no tablet (as rotas `/api/escola/salas`, a volta para
   * "Salas da turma" e o aviso de quando a escola encerrou a sala ou tirou o aluno).
   */
  escola?: boolean
  /** Só provas: a rede (a página usa o `sessionFetch`, com a prova da sessão). */
  buscar?: typeof sessionFetch
  /** Só provas: o jogador da sala (a página usa o do Estúdio). */
  criarJogador?: typeof createRoomPlayer
}) {
  const base = escola
    ? '/api/escola/salas'
    : convidado
      ? '/api/convidado/salas'
      : '/api/multiplayer/salas'
  const voltar = escola ? '/escola/salas' : convidado ? '/convidado' : '/estudio'
  const [estado, setEstado] = useState<RoomPlayerState>(vazio)
  const [lugares, setLugares] = useState<Roster>([])
  const [jogo, setJogo] = useState<string | null>(null)
  const [janela, setJanela] = useState<Janela>(null)
  const [fim, setFim] = useState<Fim>(null)
  /**
   * MP-63: a sala fechou e o serviço ainda não disse quem encerrou. A frase espera a resposta (ou a
   * falha dela), para a criança não ler "Quem abriu a sala encerrou" quando foi a equipe.
   */
  const [conferindo, setConferindo] = useState(false)
  const [mostrarOutros, setMostrarOutros] = useState(true)
  const [reacoes, setReacoes] = useState<ReadonlyMap<number, RoomReaction>>(new Map())
  const [esperaReacao, setEsperaReacao] = useState(false)
  const [motivo, setMotivo] = useState<Motivo | null>(null)
  const [enviando, setEnviando] = useState(false)
  const tela = useRef<HTMLDivElement | null>(null)
  const avisouTempo = useRef(false)
  /** A conexão caiu e voltou: o leitor de tela ouve a volta, como ouviu o aviso da queda. */
  const [voltou, setVoltou] = useState(false)
  const caiu = useRef(false)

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
        const corpo = (await resposta.json()) as { players?: Roster }
        if (vivo && Array.isArray(corpo.players)) setLugares(corpo.players)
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

  // O fim: a sala fechou (quem abriu encerrou, a equipe, o responsável), parou de funcionar, ou a
  // pessoa não está mais nela (tirada, a volta passou de 1 minuto, perdeu o direito). Nunca diz
  // quem tirou nem por quê, nem quem é a outra família.
  useEffect(() => {
    if (estado.phase !== 'failed' && estado.phase !== 'closed') return
    if (estado.phase === 'closed' && !estado.problem) return
    setJanela(null)
    const comum: Fim =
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

  // O tempo do dia (a guarda do uso do Kids) ou, na escola, o tempo do tablet (o relógio do tablet
  // manda o fim da sessão do crachá): avisa 2 minutos antes e tira só a criança da sala.
  useEffect(() => {
    if (convidado) return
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
  }, [convidado, player])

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
  /**
   * MP-57: o que o leitor de tela anuncia sem a pessoa pedir. Na espera, o "Na sala: …" da própria
   * tela; na partida, que ela começou e, depois de uma queda, que a pessoa voltou para ela.
   */
  const anuncio =
    jogando && !fim ? (voltou ? 'Você voltou para a partida.' : 'A partida começou.') : ''

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground" data-sala-de-jogo="">
      <TopoSala jogo={jogo} onAjuda={() => setJanela('ajuda')} onSair={() => setJanela('sair')} />
      <p role="status" className="sr-only" data-sala-anuncio="">
        {anuncio}
      </p>
      {jogando ? null : (
        <main className="flex flex-col items-center gap-6 px-6 py-10 sm:px-12">
          <div className="flex flex-col gap-1.5 text-center">
            <h1 className="font-black text-[2rem] tracking-tight">Você está na sala</h1>
            <p className="text-[1.13rem] text-muted-foreground">
              Quem abriu a sala começa a partida quando todo mundo estiver pronto.
            </p>
          </div>
          <ul
            className="grid w-full max-w-5xl grid-cols-2 gap-4 md:grid-cols-4"
            aria-label="Lugares"
          >
            {[1, 2, 3, 4].map((slot) =>
              ocupados.includes(slot as never) ? (
                <li
                  key={slot}
                  className="flex flex-col items-center gap-2.5 rounded-[20px] border-2 border-border bg-card p-[18px] text-center"
                >
                  <PlayerSeal slot={slot} size={64} />
                  <strong className="text-[1.13rem]">{nomeDe(slot)}</strong>
                  <span className="min-h-5 text-[0.88rem] text-muted-foreground">
                    {slot === quemAbriu ? 'abriu a sala' : ''}
                  </span>
                  <span
                    className={cn(
                      'font-black text-[0.94rem]',
                      prontos.includes(slot as never) ? 'text-success' : 'text-muted-foreground',
                    )}
                  >
                    {prontos.includes(slot as never) ? 'Pronto' : 'Ainda não está pronto'}
                  </span>
                </li>
              ) : (
                <li
                  key={slot}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-[20px] border-2 border-dashed border-border p-[18px] text-center text-muted-foreground"
                >
                  <span className="grid size-16 place-items-center rounded-xl border-2 border-dashed border-border font-black text-[1.38rem]">
                    {slot}
                  </span>
                  <strong className="text-base">Lugar livre</strong>
                </li>
              ),
            )}
          </ul>
          <p role="status" className="font-extrabold text-[1.06rem]">
            {estado.phase === 'lobby'
              ? `Na sala: ${ocupados.length} de 4. Prontos: ${prontos.length}.`
              : 'Entrando na sala…'}
          </p>
          <Botao
            className="min-w-[16.25rem] max-w-full"
            type="button"
            papel="projeto"
            disabled={estado.phase !== 'lobby' || (meuLugar !== null && prontos.includes(meuLugar))}
            onClick={() => player.ready()}
          >
            Estou pronto
          </Botao>
        </main>
      )}
      <main
        className={cn('relative flex flex-1 gap-5 p-5 max-lg:flex-col', jogando ? '' : 'hidden')}
        aria-hidden={!jogando || undefined}
      >
        <div
          ref={tela}
          role="region"
          aria-label="Jogo"
          className="min-h-[24rem] min-w-0 flex-1 overflow-hidden rounded-[20px] border-2 border-foreground bg-black"
        />
        <aside
          className="flex w-full flex-none flex-col gap-3.5 lg:w-[17.5rem]"
          aria-label="Partida"
        >
          <section className="flex flex-col gap-2.5 rounded-[20px] border border-border bg-card p-4">
            <h2 className="sz-kicker">Você</h2>
            <div className="flex items-center gap-3">
              {meuLugar ? <PlayerSeal slot={meuLugar} size={44} /> : null}
              <strong className="text-[1.06rem]">{meuLugar ? `Jogador ${meuLugar}` : ''}</strong>
            </div>
          </section>
          <section className="flex flex-col gap-2.5 rounded-[20px] border border-border bg-card p-4">
            <h2 className="sz-kicker">Na partida</h2>
            <ul className="flex flex-col gap-2.5">
              {ocupados.map((slot) => (
                <li key={slot} className="flex items-center gap-2.5 text-[0.94rem]">
                  <PlayerSeal slot={slot} size={28} />
                  <span className="flex-1">{nomeDe(slot)}</span>
                  {reacoes.get(slot) ? (
                    <span className="rounded-xl border-2 border-foreground bg-card px-2.5 py-0.5 font-black">
                      {ROOM_REACTION_TEXT[reacoes.get(slot) as RoomReaction]}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
            <p className="sr-only" aria-live="polite">
              {[...reacoes.entries()]
                .map(([slot, reacao]) => `${nomeDe(slot)}: ${ROOM_REACTION_TEXT[reacao]}`)
                .join('. ')}
            </p>
          </section>
          <section className="flex flex-col gap-2.5 rounded-[20px] border border-border bg-card p-4">
            <h2 className="sz-kicker">Reações</h2>
            <div className="grid grid-cols-2 gap-2">
              {ROOM_REACTIONS.map((reacao) => (
                <button
                  key={reacao}
                  type="button"
                  disabled={esperaReacao}
                  onClick={() => reagir(reacao)}
                  className="min-h-11 rounded-xl border-2 border-border bg-card font-extrabold text-[0.94rem] outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                >
                  {ROOM_REACTION_TEXT[reacao]}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 pt-1">
              <span id="mostrar-reacoes" className="flex-1 font-bold text-[0.88rem]">
                Mostrar as reações dos outros
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={mostrarOutros}
                aria-labelledby="mostrar-reacoes"
                onClick={() => setMostrarOutros((valor) => !valor)}
                className={cn(
                  'relative h-[26px] w-11 flex-none rounded-full outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  mostrarOutros ? 'bg-success' : 'bg-border',
                )}
              >
                <span
                  className={cn(
                    'absolute top-[3px] size-5 rounded-full bg-white motion-safe:transition-[left]',
                    mostrarOutros ? 'left-[21px]' : 'left-[3px]',
                  )}
                />
              </button>
            </div>
          </section>
          <button
            type="button"
            onClick={() => setJanela('denunciar')}
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl px-1.5 font-extrabold text-[0.94rem] text-(--sz-estado-erro) outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Flag className="size-5" aria-hidden />
            Denunciar
          </button>
        </aside>
      </main>

      {estado.reconnecting && !fim ? (
        <Veu>
          <JanelaDaSala
            alerta
            icone={<Wifi className="size-9" aria-hidden />}
            cor="bg-[var(--sz-parte-familia,var(--kz-laranja))] text-white"
            titulo="Voltando para a partida…"
          >
            <Frase>A conexão caiu. Estamos tentando de novo sozinhos.</Frase>
            <Apoio>Seu lugar fica guardado por 1 minuto. Não feche esta página.</Apoio>
          </JanelaDaSala>
        </Veu>
      ) : null}

      {janela === 'tempo' && !fim ? (
        <Veu>
          <JanelaDaSala
            alerta
            icone={<Clock3 className="size-9" aria-hidden />}
            titulo={escola ? 'O tempo do tablet está acabando' : 'Seu tempo de hoje está acabando'}
            onEsc={() => setJanela(null)}
          >
            <Frase>Em 2 minutos você sai da sala. Os outros continuam jogando.</Frase>
            <Apoio>
              {escola
                ? 'O tempo do tablet é combinado com a escola.'
                : 'O tempo de cada dia é combinado com quem cuida de você.'}
            </Apoio>
            <Botoes>
              <Botao type="button" papel="projeto" onClick={() => setJanela(null)}>
                Entendi
              </Botao>
            </Botoes>
          </JanelaDaSala>
        </Veu>
      ) : null}

      {janela === 'ajuda' && !fim ? (
        <Veu>
          <JanelaDaSala
            icone={<CircleHelp className="size-9" aria-hidden />}
            titulo="Ajuda"
            onEsc={() => setJanela(null)}
          >
            <Frase>
              Na sala, cada pessoa joga no próprio aparelho. Para conversar, use as reações prontas.
            </Frase>
            <Apoio>
              Se algo deixar você desconfortável, use Denunciar. Para parar de jogar, use Sair da
              sala.
            </Apoio>
            <Botoes>
              <Botao type="button" papel="outro" onClick={() => setJanela(null)}>
                Voltar ao jogo
              </Botao>
            </Botoes>
          </JanelaDaSala>
        </Veu>
      ) : null}

      {janela === 'denunciar' && !fim ? (
        <Veu>
          <JanelaDaSala
            icone={<Flag className="size-9" aria-hidden />}
            cor="bg-destructive text-white"
            titulo="Contar o que aconteceu"
            onEsc={() => setJanela(null)}
          >
            <Apoio>
              A equipe do Sistema Zero vai olhar. Ninguém da sala fica sabendo que foi você.
            </Apoio>
            <fieldset className="flex w-full flex-col gap-2.5">
              <legend className="sr-only">O que aconteceu</legend>
              {MOTIVOS.map(([valor, texto]) => (
                <label
                  key={valor}
                  className={cn(
                    'flex min-h-14 cursor-pointer items-center gap-3.5 rounded-2xl border-2 px-4 text-left font-bold text-[1.06rem] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                    motivo === valor ? 'border-primary bg-primary/10' : 'border-border bg-card',
                  )}
                >
                  <input
                    type="radio"
                    name="motivo-da-denuncia"
                    value={valor}
                    checked={motivo === valor}
                    onChange={() => setMotivo(valor)}
                    className="size-5 accent-[var(--primary)]"
                  />
                  {texto}
                </label>
              ))}
            </fieldset>
            <Botoes>
              <Botao
                type="button"
                papel="projeto"
                disabled={!motivo || enviando}
                aria-busy={enviando || undefined}
                onClick={() => void denunciar()}
              >
                Enviar
              </Botao>
              <Botao type="button" papel="outro" onClick={() => setJanela(null)}>
                Voltar ao jogo
              </Botao>
            </Botoes>
          </JanelaDaSala>
        </Veu>
      ) : null}

      {janela === 'obrigado' && !fim ? (
        <Veu>
          <JanelaDaSala
            icone={<Flag className="size-9" aria-hidden />}
            cor="bg-destructive text-white"
            titulo="Contar o que aconteceu"
            onEsc={() => setJanela(null)}
          >
            <Frase>Obrigado por contar. Se quiser, saia da sala.</Frase>
            <Botoes>
              <Botao type="button" papel="tirar" onClick={() => void sair()}>
                Sair da sala
              </Botao>
              <Botao type="button" papel="outro" onClick={() => setJanela(null)}>
                Voltar ao jogo
              </Botao>
            </Botoes>
          </JanelaDaSala>
        </Veu>
      ) : null}

      {janela === 'sair' && !fim ? (
        <Veu>
          <JanelaDaSala
            icone={<LogOut className="size-9" aria-hidden />}
            cor="bg-muted-foreground text-white"
            titulo="Sair da sala?"
            onEsc={() => setJanela(null)}
          >
            <Frase>
              {estado.isHost
                ? 'Se você sair, a sala fecha para todo mundo.'
                : escola
                  ? 'Você para de jogar agora. Para voltar, peça para entrar de novo em Salas da turma.'
                  : 'Você para de jogar agora. Para voltar, abra o convite de novo e peça para entrar.'}
            </Frase>
            <Botoes>
              <Botao type="button" papel="tirar" onClick={() => void sair()}>
                {estado.isHost ? 'Encerrar e sair' : 'Sair da sala'}
              </Botao>
              <Botao type="button" papel="outro" onClick={() => setJanela(null)}>
                Continuar jogando
              </Botao>
            </Botoes>
          </JanelaDaSala>
        </Veu>
      ) : null}

      {fim ? (
        <Veu>
          <JanelaDaSala
            icone={<DoorOpen className="size-9" aria-hidden />}
            cor="bg-[var(--sz-parte-comunidade,var(--kz-teal))] text-white"
            titulo={
              FECHOU.has(fim)
                ? 'A sala fechou'
                : fim === 'parou'
                  ? 'A sala parou'
                  : fim === 'cheia'
                    ? 'Desta vez não deu'
                    : fim === 'escola-tirou'
                      ? 'Você não está mais nesta sala'
                      : 'Você não está mais nesta sala.'
            }
          >
            {fim === 'cheia' ? <Frase>{fraseDaRecusa('sala-cheia')}</Frase> : null}
            {fim === 'fechou' && !conferindo ? (
              <>
                <Frase>Quem abriu a sala encerrou a partida. Foi divertido jogar junto!</Frase>
                <Apoio>Que tal criar o seu próximo jogo e chamar a turma?</Apoio>
              </>
            ) : null}
            {fim === 'equipe-fechou' ? (
              <Frase>A equipe do Sistema Zero encerrou esta sala.</Frase>
            ) : null}
            {fim === 'responsavel-fechou' ? (
              <Frase>Seu responsável encerrou esta sala.</Frase>
            ) : null}
            {fim === 'encerrada' ? <Frase>Esta sala foi encerrada.</Frase> : null}
            {fim === 'parou' ? (
              <>
                <Frase>A sala parou de funcionar. Não foi nada que você fez.</Frase>
                <Apoio>
                  {convidado
                    ? 'Você pode entrar em outra sala com um convite novo.'
                    : 'Você pode abrir ou entrar em outra sala.'}
                </Apoio>
              </>
            ) : null}
            {fim === 'escola-fechou' ? <Frase>A escola encerrou esta sala.</Frase> : null}
            {fim === 'escola-tirou' ? (
              <>
                <Frase>A escola tirou você desta sala.</Frase>
                <Apoio>Se tiver dúvida, fale com quem cuida da sua turma.</Apoio>
              </>
            ) : null}
            <Botoes>
              <Botao como="a" href={voltar} papel="projeto">
                {escola
                  ? 'Voltar para as salas da turma'
                  : convidado
                    ? 'Voltar'
                    : 'Voltar para o Estúdio'}
              </Botao>
            </Botoes>
          </JanelaDaSala>
        </Veu>
      ) : null}
    </div>
  )
}
