'use client'

import type {
  GuardianHostedRoom,
  GuardianPlayingRoom,
  GuardianRooms,
} from '@sistemazero/core/multiplayer/guardian-rooms'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { fraseDaRecusa } from '@/lib/multiplayer-responsavel'
import {
  detalheDaSalaAberta,
  detalheDaSalaEmQueJoga,
  fraseDoEncerrar,
  frasesDoDireito,
  type IrmaosPorPerfil,
  irmaosPorPerfil,
  lerNomesDosJogos,
  lerSalasDeJogo,
  nomeDaSala,
  quemAbriu,
  SALAS_DE_JOGO_ROTAS,
  tituloDaSalaEmQueJoga,
  tituloDasAbertas,
} from '@/lib/salas-de-jogo'

type Leitura =
  | { state: 'lendo' }
  | { state: 'ok'; salas: GuardianRooms; nomes: ReadonlyMap<string, string> }
  | { state: 'falhou' }
  | { state: 'fechado' }

type Acao =
  | { kind: 'encerrar'; sala: GuardianHostedRoom; titulo: string }
  | { kind: 'tirar'; sala: GuardianPlayingRoom; titulo: string }

/**
 * "Salas de jogo de <nome>" na aba Limites e aparelhos (MP-47, pranchas Família-Salas e
 * Família-Encerrar): as salas que a criança abriu (até 3) e as salas em que está jogando, com
 * "Encerrar a sala" e "Tirar <nome> da sala", cada um com a janela de confirmação. O serviço de
 * salas confere a guarda a cada pedido. Só monta com o Multiplayer aberto para as famílias.
 */
export function SalasDeJogo({
  profileId,
  name,
  irmaos: lista,
}: {
  profileId: string
  name: string
  /** Os irmãos com o perfil: a sala de alguém da família diz o nome (MP-47). */
  irmaos?: readonly { id: string; name: string }[]
}) {
  const irmaos = useMemo(() => irmaosPorPerfil(lista), [lista])
  const [leitura, setLeitura] = useState<Leitura>({ state: 'lendo' })
  const [relendo, setRelendo] = useState(false)
  const [acao, setAcao] = useState<Acao | null>(null)
  const [aviso, setAviso] = useState('')

  async function ler(signal?: AbortSignal): Promise<Leitura> {
    try {
      const [salas, jogos] = await Promise.all([
        sessionFetch(SALAS_DE_JOGO_ROTAS.salas(profileId), { cache: 'no-store', signal }),
        // O nome de cada jogo vem dos jogos do Estúdio da criança; sem eles, um rótulo neutro.
        sessionFetch(SALAS_DE_JOGO_ROTAS.jogos(profileId), { cache: 'no-store', signal }).catch(
          () => null,
        ),
      ])
      if (salas.status === 404) return { state: 'fechado' }
      if (!salas.ok) return { state: 'falhou' }
      const lidas = lerSalasDeJogo(profileId, await salas.json())
      if (!lidas) return { state: 'falhou' }
      const nomes = jogos?.ok
        ? lerNomesDosJogos(profileId, await jogos.json().catch(() => null))
        : new Map<string, string>()
      return { state: 'ok', salas: lidas, nomes }
    } catch {
      return { state: 'falhou' }
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: lê uma vez por criança.
  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal).then((lida) => {
      if (!controller.signal.aborted) setLeitura(lida)
    })
    return () => controller.abort()
  }, [profileId])

  async function lerDeNovo() {
    setRelendo(true)
    setLeitura(await ler())
    setRelendo(false)
  }

  if (leitura.state === 'lendo' || leitura.state === 'fechado') return null
  return (
    <section
      aria-labelledby="limites-salas-de-jogo"
      className="sz-card sz-parte-criar flex min-w-0 flex-col gap-3 p-5 max-md:p-4"
    >
      <div className="flex items-center gap-2.5">
        <span className="sz-ico">
          <Gamepad2 aria-hidden />
        </span>
        <h2 id="limites-salas-de-jogo" className="sz-h2 [overflow-wrap:anywhere]">
          Salas de jogo de {name}
        </h2>
      </div>
      {leitura.state === 'falhou' ? (
        <NaoDeuParaLer
          parte="as salas de jogo"
          onRetry={() => void lerDeNovo()}
          retrying={relendo}
        />
      ) : (
        <>
          <PrazoDasSalas frases={frasesDoDireito(leitura.salas.rights, name)} />
          <span className="sz-kicker">{tituloDasAbertas(leitura.salas, name)}</span>
          {leitura.salas.hosting.rooms.length ? (
            <ul className="flex list-none flex-col gap-2 p-0">
              {leitura.salas.hosting.rooms.map((sala) => {
                const titulo = nomeDaSala(sala, leitura.nomes, name)
                return (
                  <LinhaDaSala
                    key={sala.roomId}
                    titulo={titulo}
                    detalhe={detalheDaSalaAberta(sala)}
                    botao="Encerrar a sala"
                    rotulo={`Encerrar a sala "${titulo}"`}
                    onClick={() => {
                      setAviso('')
                      setAcao({ kind: 'encerrar', sala, titulo })
                    }}
                  />
                )
              })}
            </ul>
          ) : (
            <p className="sz-flat text-[0.9rem]">{name} não tem nenhuma sala aberta agora.</p>
          )}
          <span className="sz-kicker mt-1.5">{name} está jogando</span>
          {leitura.salas.playing.length ? (
            <ul className="flex list-none flex-col gap-2 p-0">
              {leitura.salas.playing.map((sala) => {
                const titulo = tituloDaSalaEmQueJoga(sala, irmaos)
                return (
                  <LinhaDaSala
                    key={sala.roomId}
                    titulo={titulo}
                    detalhe={detalheDaSalaEmQueJoga(sala)}
                    botao={`Tirar ${name} da sala`}
                    rotulo={`Tirar ${name} da sala de ${quemAbriu(sala, irmaos)}`}
                    onClick={() => {
                      setAviso('')
                      setAcao({ kind: 'tirar', sala, titulo })
                    }}
                  />
                )
              })}
            </ul>
          ) : (
            <p className="sz-flat text-[0.9rem]">
              {name} não está jogando na sala de outra pessoa agora.
            </p>
          )}
        </>
      )}
      {aviso ? (
        <p role="status" className="sz-linha-ok px-4 py-3 font-bold text-[0.9rem]">
          {aviso}
        </p>
      ) : null}
      <p className="text-[0.85rem] text-muted-foreground">
        {name} abre até 3 salas ao mesmo tempo. A sala fecha sozinha 2 minutos depois que todo mundo
        sai.
      </p>
      <ConfirmarAcao
        acao={acao}
        profileId={profileId}
        name={name}
        irmaos={irmaos}
        onClose={() => setAcao(null)}
        onFeito={(feita) => {
          setAcao(null)
          setLeitura((atual) =>
            atual.state === 'ok'
              ? {
                  ...atual,
                  salas: {
                    ...atual.salas,
                    hosting: {
                      ...atual.salas.hosting,
                      rooms: atual.salas.hosting.rooms.filter(
                        (sala) => sala.roomId !== feita.sala.roomId,
                      ),
                    },
                    playing: atual.salas.playing.filter(
                      (sala) => sala.roomId !== feita.sala.roomId,
                    ),
                  },
                }
              : atual,
          )
          setAviso(
            feita.kind === 'encerrar'
              ? `Pronto: a sala "${feita.titulo}" foi encerrada.`
              : `Pronto: ${name} saiu da sala de ${quemAbriu(feita.sala, irmaos)}.`,
          )
        }}
      />
    </section>
  )
}

/**
 * MP-47 (28/12/2026): o prazo de abrir salas e de onde vem o direito, com as datas que o Members
 * decidiu. Sem direito resolvido (sem fonte, ou o Members fora do ar), não aparece.
 */
function PrazoDasSalas({ frases }: { frases: readonly string[] }) {
  if (!frases.length) return null
  return (
    <div data-prazo-das-salas className="sz-soft flex flex-col gap-0.5 px-4 py-3 text-[0.9rem]">
      {frases.map((frase) => (
        <p key={frase}>{frase}</p>
      ))}
    </div>
  )
}

function LinhaDaSala({
  titulo,
  detalhe,
  botao,
  rotulo,
  onClick,
}: {
  titulo: string
  detalhe: string
  botao: string
  rotulo: string
  onClick: () => void
}) {
  return (
    <li className="sz-flat flex items-center gap-3.5 px-3.5 py-3 max-sm:flex-wrap">
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-(--parte-suave) text-(--parte)"
      >
        <Gamepad2 className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="text-[0.95rem] [overflow-wrap:anywhere]">{titulo}</strong>
        <span className="text-[0.85rem] text-muted-foreground">{detalhe}</span>
      </div>
      <button
        type="button"
        className="sz-btn-danger min-h-10"
        aria-label={rotulo}
        onClick={onClick}
      >
        {botao}
      </button>
    </li>
  )
}

/** A janela "Encerrar a sala" e a mesma janela para "Tirar <nome> da sala" (Família-Encerrar). */
function ConfirmarAcao({
  acao,
  profileId,
  name,
  irmaos,
  onClose,
  onFeito,
}: {
  acao: Acao | null
  profileId: string
  name: string
  irmaos: IrmaosPorPerfil
  onClose: () => void
  onFeito: (acao: Acao) => void
}) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function confirmar() {
    if (!acao || enviando) return
    setEnviando(true)
    setErro('')
    const rota =
      acao.kind === 'encerrar'
        ? SALAS_DE_JOGO_ROTAS.encerrar(profileId, acao.sala.roomId)
        : SALAS_DE_JOGO_ROTAS.tirar(profileId, acao.sala.roomId)
    const padrao =
      acao.kind === 'encerrar'
        ? 'Não deu para encerrar a sala agora. Tente de novo.'
        : `Não deu para tirar ${name} da sala agora. Tente de novo.`
    try {
      const response = await sessionFetch(rota, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
      if (!response.ok) {
        setErro(await fraseDaRecusa(response, padrao))
        return
      }
      onFeito(acao)
    } catch {
      setErro(padrao)
    } finally {
      setEnviando(false)
    }
  }

  const fechar = () => {
    setErro('')
    onClose()
  }
  const encerrar = acao?.kind === 'encerrar'
  return (
    <MesaDialogo
      open={acao !== null}
      onClose={fechar}
      title={
        !acao
          ? ''
          : acao.kind === 'encerrar'
            ? `Encerrar a sala "${acao.titulo}"?`
            : `Tirar ${name} da sala de ${quemAbriu(acao.sala, irmaos)}?`
      }
      footer={
        <>
          <button type="button" className="sz-btn-outline min-h-11" onClick={fechar}>
            Voltar
          </button>
          <button
            type="button"
            className="sz-btn-danger min-h-11"
            disabled={enviando}
            onClick={() => void confirmar()}
          >
            {encerrar
              ? enviando
                ? 'Encerrando…'
                : 'Encerrar a sala'
              : enviando
                ? 'Tirando…'
                : `Tirar ${name} da sala`}
          </button>
        </>
      }
    >
      <p>
        {!acao
          ? null
          : acao.kind === 'encerrar'
            ? fraseDoEncerrar(acao.sala, name)
            : `${name} sai da partida agora. Os outros continuam jogando.`}
      </p>
      {erro ? (
        <p role="alert" className="mt-3 font-bold text-(--erro) text-[0.9rem]">
          {erro}
        </p>
      ) : null}
    </MesaDialogo>
  )
}
