'use client'

import type {
  GuardianStudioGame,
  GuardianStudioGames,
  GuardianStudioRemovedGame,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2, Pencil, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { acaoDoJogo, mudouEm, prazoDoJogoTirado } from '@/lib/criacoes'
import type { Read } from '@/lib/home-data'
import { NaoDeuParaLer, Secao } from './partes'

const NOME_MAX = 60

/**
 * Os jogos do Estúdio na aba Criações (galeria do Estúdio da Faísca, 18/12/2026). Decisões dela: o
 * "Tirar daqui" da criança esconde o jogo, e quem decide pela criança pode trazer de volta por 30
 * dias; o nome novo que o adulto escolhe vale na próxima vez que a criança abrir o Estúdio (o
 * adulto nunca grava nas criações dela). Quem só acompanha vê, sem os botões.
 */
export function JogosDoEstudio({
  profileId,
  nome,
  decide,
  leitura,
}: {
  profileId: string
  nome: string
  decide: boolean
  leitura: Read<GuardianStudioGames>
}) {
  const [jogos, setJogos] = useState(leitura.state === 'ok' ? leitura.value.items : [])
  const [tirados, setTirados] = useState(leitura.state === 'ok' ? leitura.value.removed : [])

  const trouxe = (jogo: GuardianStudioRemovedGame) => {
    setTirados((atual) => atual.filter((item) => item.id !== jogo.id))
    setJogos((atual) => [
      {
        id: jogo.id,
        name: jogo.name,
        updatedAt: jogo.removedAt,
        thumb: jogo.thumb,
        pendingName: null,
      },
      ...atual,
    ])
  }
  const mudou = (id: string, pendingName: string | null) =>
    setJogos((atual) => atual.map((item) => (item.id === id ? { ...item, pendingName } : item)))

  return (
    <>
      <Secao
        id="criacoes-estudio"
        titulo="Jogos do Estúdio"
        apoio={
          decide
            ? `Os jogos que estão na conta de ${nome}. O nome novo que você escolher vale na próxima vez que ${nome} abrir o Estúdio.`
            : `Os jogos que estão na conta de ${nome}.`
        }
      >
        {leitura.state === 'falhou' ? (
          <NaoDeuParaLer>Os jogos continuam guardados na conta.</NaoDeuParaLer>
        ) : jogos.length === 0 ? (
          <p className="text-[0.9rem] text-muted-foreground">
            Ainda não há jogos do Estúdio na conta.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2" aria-label="Jogos do Estúdio">
            {jogos.map((jogo) => (
              <CartaoDoJogo
                key={jogo.id}
                profileId={profileId}
                jogo={jogo}
                decide={decide}
                onMudou={mudou}
              />
            ))}
          </ul>
        )}
      </Secao>
      {leitura.state === 'ok' && tirados.length > 0 ? (
        <Secao
          id="criacoes-estudio-tirados"
          titulo="Jogos tirados"
          apoio={`Quando ${nome} tira um jogo da galeria, ele fica guardado aqui por 30 dias. Depois disso, ele sai de vez.`}
        >
          <ul className="grid gap-3" aria-label="Jogos tirados">
            {tirados.map((jogo) => (
              <JogoTirado
                key={jogo.id}
                profileId={profileId}
                jogo={jogo}
                decide={decide}
                onTrouxe={trouxe}
              />
            ))}
          </ul>
        </Secao>
      ) : null}
    </>
  )
}

function Miniatura({ thumb }: { thumb: string | null }) {
  return thumb ? (
    // A miniatura é um data URL guardado com o jogo (imagem, nunca um endereço de fora).
    <img
      src={thumb}
      alt=""
      className="size-16 shrink-0 rounded-[10px] border border-border bg-white object-contain"
    />
  ) : (
    <span
      aria-hidden
      className="flex size-16 shrink-0 items-center justify-center rounded-[10px] bg-(--parte-suave) text-(--parte)"
    >
      <Gamepad2 className="size-7" />
    </span>
  )
}

function CartaoDoJogo({
  profileId,
  jogo,
  decide,
  onMudou,
}: {
  profileId: string
  jogo: GuardianStudioGame
  decide: boolean
  onMudou: (id: string, pendingName: string | null) => void
}) {
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function enviar(acao: { tipo: 'nome'; nome: string } | { tipo: 'desistir' }) {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    const resultado = await acaoDoJogo(sessionFetch, profileId, jogo.id, acao)
    setOcupado(false)
    if (!resultado.ok) {
      setErro(resultado.frase)
      return
    }
    onMudou(jogo.id, acao.tipo === 'nome' ? acao.nome.trim().replace(/\s+/g, ' ') : null)
    setEditando(false)
  }

  const campo = `jogo-nome-${jogo.id}`
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-[14px] border border-border p-3">
      <div className="flex min-w-0 items-center gap-3">
        <Miniatura thumb={jogo.thumb} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <b className="[overflow-wrap:anywhere]">{jogo.name}</b>
          <span className="text-[0.85rem] text-muted-foreground">{mudouEm(jogo.updatedAt)}</span>
        </div>
      </div>
      {jogo.pendingName ? (
        <p className="sz-tag sz-tag-atencao w-fit max-w-full [overflow-wrap:anywhere]">
          Nome novo esperando: {jogo.pendingName}
        </p>
      ) : null}
      {decide && editando ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void enviar({ tipo: 'nome', nome: texto })
          }}
        >
          <label htmlFor={campo} className="font-bold text-[0.9rem]">
            Nome novo
          </label>
          <input
            id={campo}
            className="min-h-11 rounded-[10px] border border-border bg-white px-3 text-[0.95rem]"
            value={texto}
            maxLength={NOME_MAX}
            onChange={(event) => setTexto(event.target.value)}
            // biome-ignore lint/a11y/noAutofocus: o campo acabou de abrir pelo botão.
            autoFocus
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="sz-btn sz-btn-sm min-h-11 px-4 text-[0.85rem]"
              disabled={ocupado || texto.trim() === ''}
            >
              {ocupado ? 'Guardando…' : 'Guardar o nome'}
            </button>
            <button
              type="button"
              className="sz-btn-outline sz-btn-sm min-h-11 px-4 text-[0.85rem]"
              onClick={() => setEditando(false)}
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : decide ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="sz-btn-outline sz-btn-sm min-h-11 gap-2 px-4 text-[0.85rem]"
            onClick={() => {
              setTexto(jogo.pendingName ?? jogo.name)
              setEditando(true)
            }}
          >
            <Pencil aria-hidden className="size-4" />
            Mudar o nome
          </button>
          {jogo.pendingName ? (
            <button
              type="button"
              className="sz-btn-outline sz-btn-sm min-h-11 px-4 text-[0.85rem]"
              disabled={ocupado}
              onClick={() => void enviar({ tipo: 'desistir' })}
            >
              Manter o nome de agora
            </button>
          ) : null}
        </div>
      ) : null}
      {erro ? (
        <p role="alert" className="font-bold text-(--erro) text-[0.85rem]">
          {erro}
        </p>
      ) : null}
    </li>
  )
}

function JogoTirado({
  profileId,
  jogo,
  decide,
  onTrouxe,
}: {
  profileId: string
  jogo: GuardianStudioRemovedGame
  decide: boolean
  onTrouxe: (jogo: GuardianStudioRemovedGame) => void
}) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function trazer() {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    const resultado = await acaoDoJogo(sessionFetch, profileId, jogo.id, { tipo: 'trazer' })
    setOcupado(false)
    if (resultado.ok) onTrouxe(jogo)
    else setErro(resultado.frase)
  }

  return (
    <li className="flex min-w-0 flex-wrap items-center gap-3 rounded-[14px] border border-border p-3">
      <Miniatura thumb={jogo.thumb} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="[overflow-wrap:anywhere]">{jogo.name}</b>
        <span className="text-[0.85rem] text-muted-foreground">
          {prazoDoJogoTirado(jogo.removedAt, jogo.expiresAt)}
        </span>
      </div>
      {decide ? (
        <button
          type="button"
          className="sz-btn sz-btn-sm min-h-11 gap-2 px-4 text-[0.85rem]"
          disabled={ocupado}
          aria-busy={ocupado || undefined}
          onClick={() => void trazer()}
        >
          <RotateCcw aria-hidden className="size-4" />
          {ocupado ? 'Trazendo…' : 'Trazer de volta'}
        </button>
      ) : null}
      {erro ? (
        <p role="alert" className="basis-full font-bold text-(--erro) text-[0.85rem]">
          {erro}
        </p>
      ) : null}
    </li>
  )
}
