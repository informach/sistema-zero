'use client'

import {
  ROOM_REACTION_TEXT,
  ROOM_REACTIONS,
  type RoomReaction,
} from '@sistemazero/core/multiplayer/reactions'
import { cn } from '@sistemazero/member-shell/lib/cn'
import {
  MOTIVOS_DA_DENUNCIA,
  SALA_FECHOU,
  useSalaDeJogo,
} from '@sistemazero/member-shell/lib/sala-de-jogo'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { createRoomPlayer, PlayerSeal } from '@sistemazero/studio/multiplayer-room'
import { Botao } from '@sistemazero/ui/kids'
import { CircleHelp, Clock3, DoorOpen, Flag, LogOut, Wifi } from 'lucide-react'
import { fraseDaRecusa } from './convite-api'
import { Apoio, Botoes, Frase, JanelaDaSala, TopoSala, Veu } from './sala-pecas'

/**
 * A sala de quem entra (MP-45 e MP-46; pranchas "na sala, esperando começar", "a partida", "a
 * conexão caiu", "o tempo de hoje está acabando", "denunciar", "sair da sala" e "a sala fechou").
 * Tela cheia, como o Estúdio. O jogo vem da SALA (o projeto que o servidor conferiu), nunca do
 * projeto de quem entra. Ajuda, sair, denunciar e as reações ficam fora do jogo. A lógica é a do
 * member-shell (`useSalaDeJogo`, a mesma da sala do adulto no Família); aqui fica a tela do Kids.
 */
const FECHOU = SALA_FECHOU
const MOTIVOS = MOTIVOS_DA_DENUNCIA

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
  } = useSalaDeJogo({
    roomId,
    generation,
    base,
    voltar,
    escola,
    contarTempo: !convidado,
    buscar,
    criarJogador,
  })

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground" data-sala-de-jogo="">
      <TopoSala jogo={jogo} onAjuda={() => setJanela('ajuda')} onSair={() => setJanela('sair')} />
      <p role="status" className="sr-only" data-sala-anuncio="">
        {anuncio}
      </p>
      {/* MP-45: quem entrou e quem saiu, para o leitor de tela (nunca a própria pessoa). */}
      <p role="status" aria-live="polite" className="sr-only" data-sala-chegadas="">
        {fim ? '' : chegadas}
      </p>
      {jogando ? null : (
        <main className="flex flex-col items-center gap-6 px-6 py-10 sm:px-12">
          <div className="flex flex-col gap-1.5 text-center">
            <h1 className="font-black text-[2rem] tracking-tight">Você está na sala</h1>
            <p className="text-[1.13rem] text-muted-foreground">
              Quem abriu a sala começa a partida quando todo mundo estiver pronto.
            </p>
            {credito === undefined ? null : (
              <p className="text-base text-muted-foreground" data-sala-credito="">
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
                  className="min-h-11 rounded-xl border-2 border-border bg-card font-extrabold text-[0.94rem] outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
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
                  'relative h-[26px] w-11 flex-none rounded-full outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring',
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
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl px-1.5 font-extrabold text-[0.94rem] text-(--sz-estado-erro) outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                    'flex min-h-14 cursor-pointer items-center gap-3.5 rounded-2xl border-2 px-4 text-left font-bold text-[1.06rem] has-focus-visible:outline-3 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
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
            {fim === 'retirado' ? (
              <Frase>O jogo saiu do Mural, e a sala fechou para todo mundo.</Frase>
            ) : null}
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
