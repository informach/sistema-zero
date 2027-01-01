'use client'

import {
  ROOM_REACTION_TEXT,
  ROOM_REACTIONS,
  type RoomReaction,
} from '@sistemazero/core/multiplayer/reactions'
import {
  cancelarPedidoDeJogo,
  lerSituacaoDoPedido,
  type SituacaoDoPedido,
  situacaoFinal,
} from '@sistemazero/member-shell/components/multiplayer-pedido'
import {
  ateQuando,
  type Buscar,
  consultarConvite,
  esquecerConvite,
  lerConviteDoEndereco,
  pedirParaEntrar,
  type RecusaDoConvite,
} from '@sistemazero/member-shell/lib/convite-da-sala'
import {
  type FimDaSala,
  MOTIVOS_DA_DENUNCIA,
  SALA_FECHOU,
  useSalaDeJogo,
} from '@sistemazero/member-shell/lib/sala-de-jogo'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { createRoomPlayer, PlayerSeal } from '@sistemazero/studio/multiplayer-room'
import { CircleHelp, DoorOpen, Flag, Gamepad2, Link2, LogOut, Wifi } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { cn } from '@/lib/cn'
import { loginHref } from '@/lib/login-next'

/**
 * MP-45 e MP-46 (28/12/2026): o adulto do Família na sala de jogo de OUTRA pessoa, pelo link do
 * convite. Entra como participante com o primeiro nome público (o serviço de salas guarda só o
 * primeiro nome no pedido), conversa só com reações prontas, sem chat, e ocupa uma das quatro vagas.
 * A lógica é a mesma da sala da criança no Kids (`useSalaDeJogo` e o convite do member-shell); aqui
 * fica a tela com as peças do Família (cartão, botões `sz-btn` e o diálogo da mesa).
 *
 * - `/sala#<código>` (`ConviteDaSalaDoAdulto`): sem login, leva ao login e volta ao convite (o código
 *   fica só nesta aba); perfil dentro da conta, suporte ou conta suspensa: o motivo claro, sem pedir.
 * - `/sala/<id>?g=<geração>` (`SalaDoAdulto`): a sala, com o jogo vindo da sala.
 */

/** Os motivos de cada recusa do convite, na voz do Família. */
export const FRASE_DA_RECUSA_DO_ADULTO: Record<RecusaDoConvite, string> = {
  'convite-invalido':
    'Ele passou do prazo ou foi trocado por um novo. Peça um convite novo para quem chamou você.',
  'sala-cheia': 'Esta sala já tem quatro jogadores. Tente de novo mais tarde.',
  'adulto-de-fora':
    'Esta sala é de crianças de outra família. Só entra o responsável de uma criança que já está nela.',
  'sem-apelido': 'Para entrar, coloque o seu nome em Conta. Na sala, aparece só o primeiro nome.',
  'sem-permissao': 'Você não vai entrar nesta sala agora.',
  outra: 'Você não vai entrar nesta sala agora.',
  'sem-sessao': 'Sua sessão terminou. Entre de novo para pedir para entrar.',
  'sessao-mudou': 'Sua sessão terminou. Entre de novo para pedir para entrar.',
}

/** Por que esta conta não pede (a página decide no servidor, pela sessão). */
export type ImpedimentoDoAdulto = 'sem-sessao' | 'outra-sessao' | 'conta-suspensa' | null

const FRASE_DO_IMPEDIMENTO: Record<Exclude<ImpedimentoDoAdulto, null>, string> = {
  'sem-sessao':
    'Para pedir para entrar, entre com a sua conta do Sistema Zero Família. Depois de entrar, você volta para este convite.',
  'outra-sessao':
    'Este convite é para a sua própria conta adulta. Entre com ela para pedir para entrar.',
  'conta-suspensa':
    'Sua conta está suspensa, então não dá para entrar em salas de jogo agora. Se tiver dúvida, fale com a equipe em Ajuda.',
}

type Fase =
  | { tipo: 'lendo' }
  | { tipo: 'convite'; expiresAt: string }
  | { tipo: 'recusa'; motivo: RecusaDoConvite }
  | { tipo: 'pedindo' }
  | { tipo: 'esperando'; id: string }
  | { tipo: 'nao-deu' }

/** O pedido aprovado: o código sai da aba e a pessoa vai para a sala. */
function entrar(room: { roomId: string; generation: number }) {
  esquecerConvite()
  window.location.assign(`/sala/${encodeURIComponent(room.roomId)}?g=${room.generation}`)
}

function Moldura({ children }: { children: ReactNode }) {
  return (
    <main className="sz-page flex flex-col gap-6 py-10">
      <div
        className="sz-card mx-auto flex w-full max-w-xl flex-col gap-5 p-6 md:p-8"
        data-convite-adulto=""
      >
        {children}
      </div>
    </main>
  )
}

function Icone({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-12 items-center justify-center rounded-2xl bg-(--acao-tint) text-(--acao-texto)"
    >
      {children}
    </span>
  )
}

export function ConviteDaSalaDoAdulto({
  impedimento,
  buscar = sessionFetch as Buscar,
  intervaloMs = 3000,
}: {
  impedimento: ImpedimentoDoAdulto
  buscar?: Buscar
  intervaloMs?: number
}) {
  const base = '/api/multiplayer'
  const [codigo, setCodigo] = useState<string | null>(null)
  const [fase, setFase] = useState<Fase>({ tipo: 'lendo' })
  const [cancelando, setCancelando] = useState(false)
  const titulo = useRef<HTMLHeadingElement | null>(null)

  useEffect(() => {
    // O código fica guardado nesta aba também sem login: o login volta para cá e ele segue valendo.
    const lido = lerConviteDoEndereco()
    setCodigo(lido)
    if (!lido) {
      setFase({ tipo: 'recusa', motivo: 'convite-invalido' })
      return
    }
    if (impedimento) return
    const consulta = new AbortController()
    void consultarConvite(base, lido, buscar, consulta.signal).then((resposta) => {
      if (consulta.signal.aborted) return
      if (resposta.ok) setFase({ tipo: 'convite', expiresAt: resposta.expiresAt })
      else setFase({ tipo: 'recusa', motivo: resposta.motivo })
    })
    return () => consulta.abort()
  }, [buscar, impedimento])

  // O pedido esperando quem abriu a sala: lido a cada 3 s até a situação final.
  const esperando = fase.tipo === 'esperando' ? fase.id : null
  useEffect(() => {
    if (!esperando) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const volta = async () => {
      const lido = await lerSituacaoDoPedido(esperando, buscar, controller.signal, base)
      if (controller.signal.aborted) return
      if (lido) {
        if (lido.status === 'approved' && lido.room) return entrar(lido.room)
        if (situacaoFinal(lido.status)) {
          if (lido.status !== 'cancelled') setFase({ tipo: 'nao-deu' })
          return
        }
      }
      timer = setTimeout(() => void volta(), intervaloMs)
    }
    void volta()
    return () => {
      controller.abort()
      if (timer) clearTimeout(timer)
    }
  }, [esperando, buscar, intervaloMs])

  // A troca de tela leva o foco ao título novo (quem usa leitor de tela ouve onde está).
  useEffect(() => {
    if (fase.tipo !== 'lendo' && fase.tipo !== 'pedindo') titulo.current?.focus()
  }, [fase.tipo])

  async function pedir() {
    if (!codigo) return
    setFase({ tipo: 'pedindo' })
    const resposta = await pedirParaEntrar(base, codigo, buscar)
    if (!resposta.ok) return setFase({ tipo: 'recusa', motivo: resposta.motivo })
    const { pedido } = resposta
    const status: SituacaoDoPedido = pedido.status
    if (status === 'approved' && pedido.room) return entrar(pedido.room)
    if (status === 'pending' || status === 'guardian_pending')
      return setFase({ tipo: 'esperando', id: pedido.id })
    setFase({ tipo: 'nao-deu' })
  }

  async function cancelar() {
    if (fase.tipo !== 'esperando' || cancelando) return
    setCancelando(true)
    const feito = await cancelarPedidoDeJogo(fase.id, buscar, base)
    setCancelando(false)
    if (feito) window.location.assign('/')
  }

  if (impedimento)
    return (
      <Moldura>
        <Icone>
          <Gamepad2 className="size-6" />
        </Icone>
        <h1 ref={titulo} tabIndex={-1} className="sz-h1 outline-none">
          Você recebeu um convite para jogar
        </h1>
        <p className="sz-lead" data-convite-impedimento={impedimento}>
          {FRASE_DO_IMPEDIMENTO[impedimento]}
        </p>
        <div className="flex flex-wrap gap-3">
          {impedimento === 'conta-suspensa' ? (
            <a href="/ajuda" className="sz-btn min-h-11">
              Ir para a Ajuda
            </a>
          ) : (
            <a href={loginHref('/sala')} className="sz-btn min-h-11">
              Entrar com a minha conta
            </a>
          )}
        </div>
      </Moldura>
    )

  if (fase.tipo === 'recusa' || fase.tipo === 'nao-deu') {
    const invalido = fase.tipo === 'recusa' && fase.motivo === 'convite-invalido'
    const semSessao =
      fase.tipo === 'recusa' && (fase.motivo === 'sem-sessao' || fase.motivo === 'sessao-mudou')
    return (
      <Moldura>
        <Icone>
          <Link2 className="size-6" />
        </Icone>
        <h1 ref={titulo} tabIndex={-1} className="sz-h1 outline-none">
          {invalido ? 'Este convite não vale mais' : 'Desta vez não deu'}
        </h1>
        <p
          className="sz-lead"
          data-convite-recusa={fase.tipo === 'recusa' ? fase.motivo : 'pedido'}
        >
          {fase.tipo === 'nao-deu'
            ? 'Quem abriu a sala não abriu a porta desta vez, ou o pedido passou do prazo.'
            : FRASE_DA_RECUSA_DO_ADULTO[fase.motivo]}
        </p>
        <div className="flex flex-wrap gap-3">
          {semSessao ? (
            <a href={loginHref('/sala')} className="sz-btn min-h-11">
              Entrar com a minha conta
            </a>
          ) : (
            <a href="/" className="sz-btn-quiet min-h-11">
              Voltar para o Início
            </a>
          )}
        </div>
      </Moldura>
    )
  }

  if (fase.tipo === 'esperando')
    return (
      <Moldura>
        <Icone>
          <Gamepad2 className="size-6" />
        </Icone>
        <h1 ref={titulo} tabIndex={-1} className="sz-h1 outline-none">
          Pedido enviado
        </h1>
        <p className="sz-lead" role="status">
          Agora quem abriu a sala precisa abrir a porta. Quando abrir, você entra na sala aqui.
        </p>
        <p className="text-muted-foreground">Na sala, a conversa é só com reações prontas.</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="sz-btn-quiet min-h-11"
            disabled={cancelando}
            aria-busy={cancelando || undefined}
            onClick={() => void cancelar()}
          >
            Cancelar o pedido
          </button>
        </div>
      </Moldura>
    )

  const prazo = fase.tipo === 'convite' ? ateQuando(fase.expiresAt) : null
  return (
    <Moldura>
      <Icone>
        <Gamepad2 className="size-6" />
      </Icone>
      <h1 ref={titulo} tabIndex={-1} className="sz-h1 outline-none">
        Você recebeu um convite para jogar
      </h1>
      <p className="sz-lead">
        Alguém chamou você para uma sala de jogo do Sistema Zero. Cada pessoa joga no próprio
        aparelho, e a conversa é só com reações prontas, sem chat.
      </p>
      <p className="text-muted-foreground">
        Quem joga com você vê só o seu primeiro nome.
        {prazo ? ` O convite vale até ${prazo}.` : ''}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="sz-btn min-h-11"
          disabled={fase.tipo !== 'convite'}
          aria-busy={fase.tipo === 'pedindo' || fase.tipo === 'lendo' || undefined}
          onClick={() => void pedir()}
        >
          Pedir para entrar
        </button>
        <a href="/" className="sz-btn-quiet min-h-11">
          Agora não
        </a>
      </div>
    </Moldura>
  )
}

/** O fim da sala do adulto: a frase de cada desfecho (nunca quem tirou nem por quê). */
function fraseDoFim(fim: Exclude<FimDaSala, null>, sessaoCaiu: boolean): string {
  if (sessaoCaiu) return 'Sua sessão terminou. Entre de novo e abra o convite para voltar.'
  switch (fim) {
    case 'cheia':
      return 'Esta sala já tem quatro jogadores. Tente de novo mais tarde.'
    case 'fechou':
      return 'Quem abriu a sala encerrou a partida. Foi divertido jogar junto!'
    case 'equipe-fechou':
      return 'A equipe do Sistema Zero encerrou esta sala.'
    case 'responsavel-fechou':
    case 'encerrada':
      return 'Esta sala foi encerrada.'
    case 'retirado':
      return 'O jogo saiu do Mural, e a sala fechou para todo mundo.'
    case 'parou':
      return 'A sala parou de funcionar. Não foi nada que você fez.'
    default:
      return 'Você não está mais nesta sala.'
  }
}

export function SalaDoAdulto({
  roomId,
  generation,
  buscar = sessionFetch,
  criarJogador = createRoomPlayer,
}: {
  roomId: string
  generation: number
  /** Só provas: a rede (a página usa o `sessionFetch`, com a prova da sessão). */
  buscar?: typeof sessionFetch
  /** Só provas: o jogador da sala (a página usa o do Estúdio). */
  criarJogador?: typeof createRoomPlayer
}) {
  const sala = useSalaDeJogo({
    roomId,
    generation,
    base: '/api/multiplayer/salas',
    voltar: '/',
    contarTempo: false,
    buscar,
    criarJogador,
  })
  const {
    estado,
    player,
    tela,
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
  } = sala
  const sessaoCaiu =
    fim === 'fora' &&
    (estado.problem?.code === 'UNAUTHORIZED' || estado.problem?.code === 'HTTP_401')
  const fechar = () => setJanela(null)

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground" data-sala-do-adulto="">
      <header className="sz-palco">
        <div className="sz-page flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="font-bold text-lg">{jogo ?? 'Sala de jogo'}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="sz-btn-white min-h-11 gap-2"
              onClick={() => setJanela('ajuda')}
            >
              <CircleHelp className="size-5" aria-hidden />
              Ajuda
            </button>
            <button
              type="button"
              className="sz-btn-white min-h-11 gap-2"
              onClick={() => setJanela('sair')}
            >
              <LogOut className="size-5" aria-hidden />
              Sair da sala
            </button>
          </div>
        </div>
      </header>
      <p role="status" className="sr-only" data-sala-anuncio="">
        {anuncio}
      </p>
      <p role="status" aria-live="polite" className="sr-only" data-sala-chegadas="">
        {fim ? '' : chegadas}
      </p>
      {jogando ? null : (
        <main className="sz-page flex flex-col items-center gap-6 py-10">
          <div className="flex flex-col gap-1.5 text-center">
            <h1 className="sz-h1">Você está na sala</h1>
            <p className="sz-lead">
              Quem abriu a sala começa a partida quando todo mundo estiver pronto.
            </p>
            {credito === undefined ? null : (
              <p className="text-muted-foreground" data-sala-credito="">
                {credito ? `Jogo criado por ${credito}.` : 'Jogo criado por outra pessoa do Mural.'}
              </p>
            )}
          </div>
          <ul
            className="grid w-full max-w-5xl grid-cols-2 gap-4 md:grid-cols-4"
            aria-label="Lugares"
          >
            {[1, 2, 3, 4].map((slot) =>
              ocupados.includes(slot as never) ? (
                <li
                  key={slot}
                  className="sz-card flex flex-col items-center gap-2.5 p-4 text-center"
                >
                  <PlayerSeal slot={slot} size={64} />
                  <strong className="text-lg">{nomeDe(slot)}</strong>
                  <span className="min-h-5 text-muted-foreground text-sm">
                    {slot === quemAbriu ? 'abriu a sala' : ''}
                  </span>
                  <span
                    className={cn(
                      'font-bold text-sm',
                      prontos.includes(slot as never) ? 'text-success' : 'text-muted-foreground',
                    )}
                  >
                    {prontos.includes(slot as never) ? 'Pronto' : 'Ainda não está pronto'}
                  </span>
                </li>
              ) : (
                <li
                  key={slot}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-border border-dashed p-4 text-center text-muted-foreground"
                >
                  <span className="grid size-16 place-items-center rounded-xl border-2 border-border border-dashed font-bold text-2xl">
                    {slot}
                  </span>
                  <strong>Lugar livre</strong>
                </li>
              ),
            )}
          </ul>
          <p role="status" className="font-bold">
            {estado.phase === 'lobby'
              ? `Na sala: ${ocupados.length} de 4. Prontos: ${prontos.length}.`
              : 'Entrando na sala…'}
          </p>
          <button
            type="button"
            className="sz-btn min-h-11 min-w-64"
            disabled={estado.phase !== 'lobby' || (meuLugar !== null && prontos.includes(meuLugar))}
            onClick={() => player.ready()}
          >
            Estou pronto
          </button>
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
          className="min-h-96 min-w-0 flex-1 overflow-hidden rounded-2xl border-2 border-foreground bg-black"
        />
        <aside className="flex w-full flex-none flex-col gap-3.5 lg:w-72" aria-label="Partida">
          <section className="sz-card flex flex-col gap-2.5 p-4">
            <h2 className="sz-kicker">Você</h2>
            <div className="flex items-center gap-3">
              {meuLugar ? <PlayerSeal slot={meuLugar} size={44} /> : null}
              <strong>{meuLugar ? `Jogador ${meuLugar}` : ''}</strong>
            </div>
          </section>
          <section className="sz-card flex flex-col gap-2.5 p-4">
            <h2 className="sz-kicker">Na partida</h2>
            <ul className="flex flex-col gap-2.5">
              {ocupados.map((slot) => (
                <li key={slot} className="flex items-center gap-2.5">
                  <PlayerSeal slot={slot} size={28} />
                  <span className="flex-1">{nomeDe(slot)}</span>
                  {reacoes.get(slot) ? (
                    <span className="sz-tag">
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
          <section className="sz-card flex flex-col gap-2.5 p-4">
            <h2 className="sz-kicker">Reações</h2>
            <div className="grid grid-cols-2 gap-2">
              {ROOM_REACTIONS.map((reacao) => (
                <button
                  key={reacao}
                  type="button"
                  disabled={esperaReacao}
                  onClick={() => reagir(reacao)}
                  className="sz-btn-outline min-h-11"
                >
                  {ROOM_REACTION_TEXT[reacao]}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 pt-1">
              <span id="mostrar-reacoes-adulto" className="flex-1 font-semibold text-sm">
                Mostrar as reações dos outros
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={mostrarOutros}
                aria-labelledby="mostrar-reacoes-adulto"
                onClick={() => setMostrarOutros((valor) => !valor)}
                className="sz-switch min-h-11"
              />
            </div>
          </section>
          <button
            type="button"
            onClick={() => setJanela('denunciar')}
            className="sz-btn-danger min-h-11 gap-2 self-start"
          >
            <Flag className="size-5" aria-hidden />
            Denunciar
          </button>
        </aside>
      </main>

      {estado.reconnecting && !fim ? (
        // A volta é sozinha: um aviso por cima da partida, sem botão de fechar.
        <div
          role="alert"
          className="sz-card fixed inset-x-4 top-24 z-40 mx-auto flex max-w-md items-start gap-3 p-5"
          data-sala-voltando=""
        >
          <Wifi className="size-6 shrink-0" aria-hidden />
          <div className="flex flex-col gap-1">
            <strong>Voltando para a partida…</strong>
            <p>A conexão caiu. Estamos tentando de novo sozinhos.</p>
            <p className="text-muted-foreground">
              Seu lugar fica guardado por 1 minuto. Não feche esta página.
            </p>
          </div>
        </div>
      ) : null}

      <MesaDialogo
        open={janela === 'ajuda' && !fim}
        onClose={fechar}
        title="Ajuda"
        icon={<CircleHelp className="size-6" aria-hidden />}
        footer={
          <button type="button" className="sz-btn min-h-11" onClick={fechar}>
            Voltar ao jogo
          </button>
        }
      >
        <p>
          Na sala, cada pessoa joga no próprio aparelho. Para conversar, use as reações prontas.
        </p>
        <p className="text-muted-foreground">
          Se algo deixar você desconfortável, use Denunciar. Para parar de jogar, use Sair da sala.
        </p>
      </MesaDialogo>

      <MesaDialogo
        open={janela === 'denunciar' && !fim}
        onClose={fechar}
        title="Contar o que aconteceu"
        icon={<Flag className="size-6" aria-hidden />}
        footer={
          <>
            <button
              type="button"
              className="sz-btn min-h-11"
              disabled={!motivo || enviando}
              aria-busy={enviando || undefined}
              onClick={() => void denunciar()}
            >
              Enviar
            </button>
            <button type="button" className="sz-btn-quiet min-h-11" onClick={fechar}>
              Voltar ao jogo
            </button>
          </>
        }
      >
        <p className="text-muted-foreground">
          A equipe do Sistema Zero vai olhar. Ninguém da sala fica sabendo que foi você.
        </p>
        <fieldset className="flex w-full flex-col gap-2.5">
          <legend className="sr-only">O que aconteceu</legend>
          {MOTIVOS_DA_DENUNCIA.map(([valor, texto]) => (
            <label
              key={valor}
              className={cn(
                'sz-flat flex min-h-14 cursor-pointer items-center gap-3.5 px-4 has-focus-visible:outline-3 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                motivo === valor ? 'border-primary' : '',
              )}
            >
              <input
                type="radio"
                name="motivo-da-denuncia-adulto"
                value={valor}
                checked={motivo === valor}
                onChange={() => setMotivo(valor)}
                className="size-5"
              />
              {texto}
            </label>
          ))}
        </fieldset>
      </MesaDialogo>

      <MesaDialogo
        open={janela === 'obrigado' && !fim}
        onClose={fechar}
        title="Contar o que aconteceu"
        icon={<Flag className="size-6" aria-hidden />}
        footer={
          <>
            <button type="button" className="sz-btn-danger min-h-11" onClick={() => void sair()}>
              Sair da sala
            </button>
            <button type="button" className="sz-btn-quiet min-h-11" onClick={fechar}>
              Voltar ao jogo
            </button>
          </>
        }
      >
        <p>Obrigado por contar. Se quiser, saia da sala.</p>
      </MesaDialogo>

      <MesaDialogo
        open={janela === 'sair' && !fim}
        onClose={fechar}
        title="Sair da sala?"
        icon={<LogOut className="size-6" aria-hidden />}
        footer={
          <>
            <button type="button" className="sz-btn-danger min-h-11" onClick={() => void sair()}>
              {estado.isHost ? 'Encerrar e sair' : 'Sair da sala'}
            </button>
            <button type="button" className="sz-btn-quiet min-h-11" onClick={fechar}>
              Continuar jogando
            </button>
          </>
        }
      >
        <p>
          {estado.isHost
            ? 'Se você sair, a sala fecha para todo mundo.'
            : 'Você para de jogar agora. Para voltar, abra o convite de novo e peça para entrar.'}
        </p>
      </MesaDialogo>

      <MesaDialogo
        open={fim !== null && !conferindo}
        onClose={() => window.location.assign('/')}
        title={
          fim && SALA_FECHOU.has(fim)
            ? 'A sala fechou'
            : fim === 'parou'
              ? 'A sala parou'
              : fim === 'cheia'
                ? 'Desta vez não deu'
                : 'Você não está mais nesta sala.'
        }
        icon={<DoorOpen className="size-6" aria-hidden />}
        footer={
          sessaoCaiu ? (
            <a href={loginHref('/sala')} className="sz-btn min-h-11">
              Entrar com a minha conta
            </a>
          ) : (
            <a href="/" className="sz-btn min-h-11">
              Voltar para o Início
            </a>
          )
        }
      >
        <p data-sala-fim={fim ?? ''}>{fim ? fraseDoFim(fim, sessaoCaiu) : ''}</p>
      </MesaDialogo>
    </div>
  )
}
