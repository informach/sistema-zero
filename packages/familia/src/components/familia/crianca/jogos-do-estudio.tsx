'use client'

import {
  type GuardianStudioGame,
  type GuardianStudioGames,
  type GuardianStudioRemovedGame,
  MOLDA_MODEL_NAME_MAX,
  moldaModelName,
  PENSA_IDEA_NAME_MAX,
  PINTA_DRAWING_NAME_MAX,
  pensaIdeaName,
  pintaDrawingName,
  sonoraSongName,
  studioGameName,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import {
  Archive,
  Box,
  Download,
  Gamepad2,
  Lightbulb,
  Music,
  Palette,
  Pencil,
  RotateCcw,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  acaoDoJogo,
  baixarIdeia,
  mudouEm,
  prazoDoJogoTirado,
  relerGaleria,
  salvarNoAparelho,
} from '@/lib/criacoes'
import type { Read } from '@/lib/home-data'
import { ListaCriacoes } from './lista-criacoes'
import { NaoDeuParaLer, Secao } from './partes'

const NOME_MAX = 60

/**
 * As palavras de cada ferramenta (19/12/2026): os desenhos do Pinta, os modelos do Molda e as
 * ideias do Pensa seguem as mesmas regras dos jogos (tirados por 30 dias, nome novo que espera a
 * criança abrir a ferramenta). `regua` é como a ferramenta guarda o nome; com `previa`, o adulto vê
 * antes como vai ficar (o Pinta e o Molda tiram acento e põem hífen).
 */
const TEXTOS = {
  studio: {
    secao: 'criacoes-estudio',
    titulo: 'Jogos do Estúdio',
    coisas: 'Os jogos',
    guardados: 'Os jogos continuam guardados na conta.',
    vazio: 'Ainda não há jogos do Estúdio na conta.',
    ferramenta: 'o Estúdio',
    tiradosTitulo: 'Jogos tirados',
    max: NOME_MAX,
    regua: studioGameName,
    previa: null,
  },
  pinta: {
    secao: 'criacoes-pinta-galeria',
    titulo: 'Desenhos do Pinta',
    coisas: 'Os desenhos',
    guardados: 'Os desenhos continuam guardados na conta.',
    vazio: 'Ainda não há desenhos do Pinta na conta.',
    ferramenta: 'o Pinta',
    tiradosTitulo: 'Desenhos tirados',
    max: PINTA_DRAWING_NAME_MAX,
    regua: pintaDrawingName,
    previa: 'Fica assim no Pinta:',
  },
  molda: {
    secao: 'criacoes-molda-galeria',
    titulo: 'Criações do Molda',
    coisas: 'Os modelos',
    guardados: 'Os modelos continuam guardados na conta.',
    vazio: 'Ainda não há modelos do Molda na conta.',
    ferramenta: 'o Molda',
    tiradosTitulo: 'Modelos tirados',
    max: MOLDA_MODEL_NAME_MAX,
    regua: moldaModelName,
    previa: 'Fica assim no Molda:',
  },
  sonora: {
    secao: 'criacoes-sonora',
    titulo: 'Músicas do Sonora',
    coisas: 'As músicas',
    guardados: 'As músicas continuam guardadas na conta.',
    vazio: 'Ainda não há músicas do Sonora na conta.',
    ferramenta: 'o Sonora',
    tiradosTitulo: 'Músicas tiradas',
    max: 120,
    regua: sonoraSongName,
    previa: null,
  },
  pensa: {
    secao: 'criacoes-pensa',
    titulo: 'Ideias do Pensa',
    coisas: 'As ideias',
    guardados: 'As ideias continuam guardadas na conta.',
    vazio: 'Ainda não há ideias do Pensa na conta.',
    ferramenta: 'o Pensa',
    tiradosTitulo: 'Ideias tiradas',
    max: PENSA_IDEA_NAME_MAX,
    regua: pensaIdeaName,
    previa: null,
  },
} as const
type Ferramenta = keyof typeof TEXTOS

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
  ferramenta = 'studio',
  aviso,
  botoesDeArquivo,
  extras = [],
}: {
  profileId: string
  nome: string
  decide: boolean
  leitura: Read<GuardianStudioGames>
  /** Os desenhos do Pinta (19/12/2026): a mesma peça, com as palavras e o endereço dele. */
  aviso?: string
  botoesDeArquivo?: (id: string) => ReactNode
  extras?: ReactNode[]
  ferramenta?: Ferramenta
}) {
  const t = TEXTOS[ferramenta]
  const [jogos, setJogos] = useState(leitura.state === 'ok' ? leitura.value.items : [])
  const [tirados, setTirados] = useState(leitura.state === 'ok' ? leitura.value.removed : [])

  const consulta = useRef<AbortController | null>(null)
  const [recado, setRecado] = useState('')
  useEffect(() => {
    if (leitura.state !== 'ok') return
    // Foco, visibilidade e reconexão podem chegar juntos nas cinco galerias.
    // Um único sinal cancela tanto o agendamento quanto a leitura após uma ação.
    function atualizar() {
      consulta.current?.abort()
      if (document.visibilityState === 'hidden') return
      const controller = new AbortController()
      consulta.current = controller
      const timer = window.setTimeout(() => consultar(controller.signal), 80)
      controller.signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true })
    }
    function consultar(signal: AbortSignal) {
      void relerGaleria(sessionFetch, profileId, ferramenta, signal)
        .then((dados) => {
          if (!dados || signal.aborted) return
          setJogos(dados.items)
          setTirados(dados.removed)
          setRecado('')
        })
        .catch(() => {
          /* A lista atual continua disponível até a próxima leitura. */
        })
    }
    window.addEventListener('focus', atualizar)
    window.addEventListener('online', atualizar)
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      consulta.current?.abort()
      window.removeEventListener('focus', atualizar)
      window.removeEventListener('online', atualizar)
      document.removeEventListener('visibilitychange', atualizar)
    }
  }, [profileId, ferramenta, leitura.state])

  const tirou = (jogo: GuardianStudioRemovedGame) => {
    consulta.current?.abort()
    setJogos((atual) => atual.filter((item) => item.id !== jogo.id))
    setTirados((atual) => [jogo, ...atual.filter((item) => item.id !== jogo.id)])
    setRecado(`“${jogo.name}” saiu da galeria. Você pode trazer a criação de volta abaixo.`)
  }

  const trouxe = (jogo: GuardianStudioRemovedGame) => {
    consulta.current?.abort()
    setRecado(`“${jogo.name}” voltou à galeria.`)
    setTirados((atual) => atual.filter((item) => item.id !== jogo.id))
    setJogos((atual) => [
      {
        id: jogo.id,
        name: jogo.name,
        updatedAt: jogo.removedAt,
        thumb: jogo.thumb,
        pendingName: null,
      },
      ...atual.filter((item) => item.id !== jogo.id),
    ])
  }
  const mudou = (id: string, pendingName: string | null) => {
    consulta.current?.abort()
    setJogos((atual) => atual.map((item) => (item.id === id ? { ...item, pendingName } : item)))
  }

  return (
    <>
      <Secao
        id={t.secao}
        titulo={t.titulo}
        apoio={
          decide
            ? `${t.coisas} que estão na conta de ${nome}. O nome novo que você escolher vale na próxima vez que ${nome} abrir ${t.ferramenta}.`
            : `${t.coisas} que estão na conta de ${nome}.`
        }
      >
        {recado ? (
          <p role="status" className="text-sm font-bold [overflow-wrap:anywhere]">
            {recado}
          </p>
        ) : null}
        {aviso ? <NaoDeuParaLer>{aviso}</NaoDeuParaLer> : null}
        {leitura.state === 'falhou' ? (
          <NaoDeuParaLer>{t.guardados}</NaoDeuParaLer>
        ) : jogos.length === 0 && extras.length === 0 ? (
          <p className="text-[0.9rem] text-muted-foreground">{t.vazio}</p>
        ) : (
          <ListaCriacoes key={profileId} className="grid gap-3 sm:grid-cols-2" titulo={t.titulo}>
            {jogos.map((jogo) => (
              <CartaoDoJogo
                key={jogo.id}
                profileId={profileId}
                jogo={jogo}
                decide={decide}
                botoesDeArquivo={botoesDeArquivo?.(jogo.id)}
                onMudou={mudou}
                onTirou={tirou}
                ferramenta={ferramenta}
              />
            ))}
            {extras}
          </ListaCriacoes>
        )}
      </Secao>
      {leitura.state === 'ok' && tirados.length > 0 ? (
        <Secao
          id={`${t.secao}-tirados`}
          titulo={t.tiradosTitulo}
          apoio={
            decide
              ? 'Você pode recuperar a criação aqui por 30 dias. A partir dos 7 anos, a criança também pode usar a caixa “Tirei daqui” no Kids.'
              : 'As criações retiradas da galeria ficam aqui por 30 dias.'
          }
        >
          <ListaCriacoes key={profileId} className="grid gap-3" titulo={t.tiradosTitulo}>
            {tirados.map((jogo) => (
              <JogoTirado
                key={jogo.id}
                profileId={profileId}
                jogo={jogo}
                decide={decide}
                onTrouxe={trouxe}
                ferramenta={ferramenta}
              />
            ))}
          </ListaCriacoes>
        </Secao>
      ) : null}
    </>
  )
}

function Miniatura({ thumb, ferramenta }: { thumb: string | null; ferramenta: Ferramenta }) {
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
      {ferramenta === 'pinta' ? (
        <Palette className="size-7" />
      ) : ferramenta === 'molda' ? (
        <Box className="size-7" />
      ) : ferramenta === 'sonora' ? (
        <Music className="size-7" />
      ) : ferramenta === 'pensa' ? (
        <Lightbulb className="size-7" />
      ) : (
        <Gamepad2 className="size-7" />
      )}
    </span>
  )
}

function CartaoDoJogo({
  botoesDeArquivo,
  profileId,
  jogo,
  decide,
  onMudou,
  onTirou,
  ferramenta,
}: {
  profileId: string
  jogo: GuardianStudioGame
  decide: boolean
  botoesDeArquivo?: ReactNode
  onTirou: (jogo: GuardianStudioRemovedGame) => void
  onMudou: (id: string, pendingName: string | null) => void
  ferramenta: Ferramenta
}) {
  const [confirmando, setConfirmando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function retirar() {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    const resultado = await acaoDoJogo(
      sessionFetch,
      profileId,
      jogo.id,
      { tipo: 'tirar' },
      ferramenta,
    )
    setOcupado(false)
    if (resultado.ok && resultado.removed) onTirou(resultado.removed)
    else setErro(resultado.ok ? 'Atualize a página para conferir a retirada.' : resultado.frase)
  }

  async function baixar() {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    const resultado = await baixarIdeia(sessionFetch, profileId, jogo.id)
    setOcupado(false)
    if (resultado.ok)
      salvarNoAparelho(new Blob([resultado.texto], { type: 'application/json' }), resultado.nome)
    else setErro(resultado.frase)
  }

  async function enviar(acao: { tipo: 'nome'; nome: string } | { tipo: 'desistir' }) {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    const resultado = await acaoDoJogo(sessionFetch, profileId, jogo.id, acao, ferramenta)
    setOcupado(false)
    if (!resultado.ok) {
      setErro(resultado.frase)
      return
    }
    onMudou(
      jogo.id,
      acao.tipo === 'nome' ? (TEXTOS[ferramenta].regua(acao.nome) ?? acao.nome) : null,
    )
    setEditando(false)
  }

  const campo = `jogo-nome-${jogo.id}`
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-[14px] border border-border p-3">
      <div className="flex min-w-0 items-center gap-3">
        <Miniatura thumb={jogo.thumb} ferramenta={ferramenta} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <b className="[overflow-wrap:anywhere]">{jogo.name}</b>
          <span className="text-[0.85rem] text-muted-foreground">{mudouEm(jogo.updatedAt)}</span>
        </div>
      </div>
      {botoesDeArquivo}
      {jogo.pendingName ? (
        <p className="sz-tag sz-tag-atencao w-fit max-w-full [overflow-wrap:anywhere]">
          Nome novo esperando: {jogo.pendingName}
        </p>
      ) : null}
      {decide && confirmando ? (
        <div
          className="flex flex-col gap-3 rounded-xl bg-muted p-3"
          role="group"
          aria-label="Confirmar retirada"
        >
          <p className="font-bold [overflow-wrap:anywhere]">Tirar “{jogo.name}” da galeria?</p>
          <p className="text-sm">
            A criação sai da galeria em todos os aparelhos. Você tem 30 dias para trazê-la de volta
            pelo Família. Depois disso, ela será apagada.
          </p>
          {jogo.pendingName ? (
            <p className="text-sm">O pedido de mudança de nome também será cancelado.</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="sz-btn-outline sz-btn-sm min-h-11 px-4"
              disabled={ocupado}
              onClick={() => {
                setConfirmando(false)
                setErro('')
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="sz-btn sz-btn-sm min-h-11 px-4"
              disabled={ocupado}
              onClick={() => void retirar()}
            >
              {ocupado ? 'Retirando…' : 'Sim, tirar da galeria'}
            </button>
          </div>
        </div>
      ) : decide && editando ? (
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
            maxLength={TEXTOS[ferramenta].max}
            aria-describedby={TEXTOS[ferramenta].previa ? `${campo}-previa` : undefined}
            onChange={(event) => setTexto(event.target.value)}
            // biome-ignore lint/a11y/noAutofocus: o campo acabou de abrir pelo botão.
            autoFocus
          />
          {TEXTOS[ferramenta].previa ? (
            // O Pinta e o Molda guardam o nome sem acento e com hífen: o adulto vê antes.
            <p id={`${campo}-previa`} className="text-[0.85rem] text-muted-foreground">
              {TEXTOS[ferramenta].regua(texto)
                ? `${TEXTOS[ferramenta].previa} ${TEXTOS[ferramenta].regua(texto)}`
                : 'Use letras ou números.'}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="sz-btn sz-btn-sm min-h-11 px-4 text-[0.85rem]"
              disabled={ocupado || texto.trim() === '' || TEXTOS[ferramenta].regua(texto) === null}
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
      ) : decide || ferramenta === 'pensa' ? (
        <div className="flex flex-wrap gap-2">
          {ferramenta === 'pensa' ? (
            // A ideia do Pensa mora na conta: o adulto baixa o quadro como `.pensa.json`.
            <button
              type="button"
              className="sz-btn-outline sz-btn-sm min-h-11 gap-2 px-4 text-[0.85rem]"
              disabled={ocupado}
              onClick={() => void baixar()}
            >
              <Download aria-hidden className="size-4" />
              Baixar a ideia
            </button>
          ) : null}
          {decide ? (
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
          ) : null}
          {decide ? (
            <button
              type="button"
              className="sz-btn-outline sz-btn-sm min-h-11 gap-2 px-4 text-[0.85rem]"
              disabled={ocupado}
              onClick={() => {
                setErro('')
                setConfirmando(true)
              }}
            >
              <Archive aria-hidden className="size-4" /> Tirar da galeria
            </button>
          ) : null}
          {decide && jogo.pendingName ? (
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
  ferramenta,
}: {
  profileId: string
  jogo: GuardianStudioRemovedGame
  decide: boolean
  onTrouxe: (jogo: GuardianStudioRemovedGame) => void
  ferramenta: Ferramenta
}) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function trazer() {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    const resultado = await acaoDoJogo(
      sessionFetch,
      profileId,
      jogo.id,
      { tipo: 'trazer' },
      ferramenta,
    )
    setOcupado(false)
    if (resultado.ok) onTrouxe(jogo)
    else setErro(resultado.frase)
  }

  return (
    <li className="flex min-w-0 flex-wrap items-center gap-3 rounded-[14px] border border-border p-3">
      <Miniatura thumb={jogo.thumb} ferramenta={ferramenta} />
      <div className="flex min-w-0 flex-1 basis-32 flex-col gap-0.5">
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
