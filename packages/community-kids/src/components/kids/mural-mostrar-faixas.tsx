'use client'

import {
  COMBINADOS_DO_MURAL,
  type PedidoMural,
  type PedidoMuralEstado,
  RECADO_PADRAO_DA_RECUSA,
} from '@sistemazero/core/mural/pedidos'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Dialog } from '@sistemazero/ui/dialog'
import { ArrowRight, Check, Gamepad2, Plus, UserRound } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { corDa } from '@/components/kids/faisca/faisca-parts'
import { type ApiError, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { CriacaoParaMostrar } from '@/lib/mural-criacoes'
import { useEnvioDireto } from '@/lib/use-envio-direto'

/** Como cada estado do pedido aparece para a criança (a frase, a cor do selo e o que fazer). */
export const ESTADO_DO_PEDIDO: Record<
  PedidoMuralEstado,
  { rotulo: string; fundo: string; tinta: string }
> = {
  pendente: { rotulo: 'Esperando um adulto', fundo: '#fff1c7', tinta: '#5c4100' },
  aprovado: { rotulo: 'Aprovado! Falta colocar no Mural', fundo: '#dff5e8', tinta: '#005639' },
  publicado: {
    rotulo: 'Aprovado pela família e enviado ao Mural',
    fundo: '#dff5e8',
    tinta: '#005639',
  },
  recusado: { rotulo: 'Não foi desta vez', fundo: '#fde7f0', tinta: '#8e1650' },
}

/** O endereço do jogo no Estúdio (o mesmo do Início e do Criar). */
export const estudioDoProjeto = (projetoId: string) =>
  `/estudio?projeto=${encodeURIComponent(projetoId)}`

function Capa({ capa, className }: { capa: string | null; className?: string }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-(--band-ceu)',
        className,
      )}
    >
      {capa ? (
        <img src={capa} alt="" className="size-full object-cover" />
      ) : (
        <Gamepad2 className="size-8 text-(--sz-ink-muted)" aria-hidden />
      )}
    </span>
  )
}

/**
 * "Mostrar uma criação" no Mural do Explorador (proposta visual de 11/12/2026, pranchas P9 e P10): a
 * criança escolhe um jogo do Estúdio, marca os três combinados e pede para um adulto. Nada é
 * publicado aqui: o adulto aprova no Sistema Zero Família e, aprovado, a criança coloca no Mural pelo
 * Estúdio (o Compartilhar de sempre, que confere o pedido). Os pedidos aparecem logo abaixo, com o
 * estado de cada um.
 */
export function MuralMostrarFaixas({
  viewerId,
  fonte,
  criacoes,
  pedidosIniciais,
}: {
  viewerId?: string
  fonte?: import('@sistemazero/member-shell/lib/canonical-creations-cloud').CreationSource

  /** Os jogos do Estúdio guardados na conta (nome e miniatura). */
  criacoes: readonly CriacaoParaMostrar[]
  /** Os pedidos recentes; `null` = não deu para ler agora. */
  pedidosIniciais: readonly PedidoMural[] | null
}) {
  const [pedidos, setPedidos] = useState<readonly PedidoMural[] | null>(pedidosIniciais)
  const [aberto, setAberto] = useState(false)
  const direto = useEnvioDireto()
  const [escolhida, setEscolhida] = useState<CriacaoParaMostrar | null>(null)
  const [marcados, setMarcados] = useState<readonly boolean[]>(COMBINADOS_DO_MURAL.map(() => false))
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [publicando, setPublicando] = useState<string | null>(null)
  const [erroPublicar, setErroPublicar] = useState<string | null>(null)
  async function publicar(pedido: PedidoMural) {
    if (!viewerId || !fonte || publicando) return
    setPublicando(pedido.id)
    setErroPublicar(null)
    try {
      const jogo = await (await import('@/lib/publicar-pedido')).publicarPedido({
        pedido,
        viewerId,
        fonte,
        chave: pedido.id,
      })
      setPedidos(
        (atual) =>
          atual?.map((item) =>
            item.id === pedido.id ? { ...item, estado: 'publicado', playId: jogo.playId } : item,
          ) ?? null,
      )
    } catch (error) {
      setErroPublicar(error instanceof Error ? error.message : 'Tente novamente.')
    } finally {
      setPublicando(null)
    }
  }
  const todos = marcados.every(Boolean)

  function abrir() {
    setEscolhida(null)
    setMarcados(COMBINADOS_DO_MURAL.map(() => false))
    setErro(null)
    setAberto(true)
  }
  function fechar() {
    if (!enviando) setAberto(false)
  }
  async function pedir() {
    if (!escolhida || !todos || enviando) return
    setEnviando(true)
    setErro(null)
    try {
      if (direto) {
        if (!viewerId || !fonte)
          throw new Error('Não deu para abrir seus jogos agora. Tente de novo.')
        const { publicarPedido } = await import('@/lib/publicar-pedido')
        const jogo = await publicarPedido({
          pedido: escolhida,
          viewerId,
          fonte,
          chave: crypto.randomUUID(),
        })
        if (!jogo.playUrl)
          throw new Error('Seu jogo continua na sua conta. Confira o Mural em instantes.')
        setAviso('Seu jogo está no Mural!')
        setAberto(false)
        return
      }
      const { pedido } = await apiSend<{ pedido: PedidoMural }>('/api/mural/pedidos', 'POST', {
        projetoId: escolhida.projetoId,
        combinados: true,
      })
      setPedidos((atual) => [pedido, ...(atual ?? []).filter((item) => item.id !== pedido.id)])
      setAviso(
        pedido.estado === 'pendente'
          ? `Pedido enviado! Agora um adulto da sua família vai olhar "${pedido.titulo}".`
          : `"${pedido.titulo}" já tem um pedido.`,
      )
      setAberto(false)
    } catch (cause) {
      setErro((cause as ApiError).message ?? 'Não deu para pedir agora. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section aria-label="Mostrar uma criação" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={abrir}
          className="fx-botao fx-botao--ex"
          style={corDa('rosa')}
          aria-haspopup="dialog"
        >
          <Plus className="size-6" aria-hidden />
          Mostrar uma criação
        </button>
        <p className="font-bold text-(--sz-ink-muted) text-lg">
          {direto
            ? 'Com o Mural liberado pela família, seu jogo aparece depois da checagem.'
            : 'Um adulto da sua família libera antes de aparecer no Mural.'}
        </p>
      </div>
      {aviso ? (
        <p role="status" className="fx-carta-plana p-4 font-extrabold text-lg">
          {aviso}
        </p>
      ) : null}
      {erroPublicar ? <p role="alert">{erroPublicar}</p> : null}
      {!direto ? (
        <SeusPedidos
          pedidos={pedidos}
          publicar={viewerId && fonte ? publicar : undefined}
          publicando={publicando}
        />
      ) : null}

      <Dialog
        open={aberto}
        onClose={fechar}
        title={escolhida ? 'Mostrar no Mural' : 'Qual criação você quer mostrar?'}
        onBack={escolhida && !enviando ? () => setEscolhida(null) : undefined}
        className="max-w-2xl rounded-[2rem]"
        footer={
          escolhida ? (
            <>
              <button
                type="button"
                className="fx-botao fx-botao--ex fx-botao--branco"
                onClick={fechar}
                disabled={enviando}
              >
                Agora não
              </button>
              <button
                type="button"
                className="fx-botao fx-botao--ex disabled:opacity-60"
                style={corDa('rosa')}
                onClick={pedir}
                disabled={!todos || enviando}
              >
                <UserRound className="size-6" aria-hidden />
                {direto
                  ? enviando
                    ? 'Conferindo…'
                    : 'Mostrar no Mural'
                  : enviando
                    ? 'Pedindo…'
                    : 'Pedir para um adulto'}
              </button>
            </>
          ) : undefined
        }
      >
        {escolhida ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-4">
              <Capa capa={escolhida.capa} className="h-24 w-40" />
              <p className="sz-display min-w-0 flex-1 text-3xl">{escolhida.titulo}</p>
              <ZappyOuvirButton
                textos={[
                  escolhida.titulo,
                  direto
                    ? 'Antes de mostrar, confira os combinados.'
                    : 'Antes de mostrar, confira com um adulto:',
                  ...COMBINADOS_DO_MURAL.map((item) => `${item.titulo}. ${item.texto}`),
                ]}
                className="fx-ouvir px-5"
              />
            </div>
            <p className="font-extrabold text-xl">
              {direto
                ? 'Antes de mostrar, confira os combinados.'
                : 'Antes de mostrar, confira com um adulto:'}
            </p>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {COMBINADOS_DO_MURAL.map((item, i) => (
                <li key={item.titulo}>
                  <label
                    className={cn(
                      'flex cursor-pointer items-center gap-4 rounded-[1.125rem] px-4 py-3.5',
                      marcados[i] ? 'bg-(--band-menta)' : 'bg-(--sz-ground-alt)',
                    )}
                  >
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={marcados[i] ?? false}
                      onChange={(event) =>
                        setMarcados((atual) =>
                          atual.map((valor, j) => (j === i ? event.target.checked : valor)),
                        )
                      }
                    />
                    <span
                      aria-hidden
                      className={cn(
                        'grid size-10 shrink-0 place-items-center rounded-xl peer-focus-visible:outline-2 peer-focus-visible:outline-ring',
                        marcados[i]
                          ? 'bg-[#0b7a54] text-white'
                          : 'bg-white shadow-[inset_0_0_0_3px_#cfd6e4]',
                      )}
                    >
                      {marcados[i] ? <Check className="size-6" strokeWidth={3} /> : null}
                    </span>
                    <span>
                      <b className="block text-lg">{item.titulo}</b>
                      <span className="font-bold text-(--sz-ink-muted)">{item.texto}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="flex items-center gap-3 rounded-[1.125rem] bg-[#fff1c7] px-4 py-3.5 font-extrabold text-[#5c4100]">
              <UserRound className="size-8 shrink-0" aria-hidden />
              {direto
                ? 'Vamos conferir o jogo. Sua família recebe um aviso quando ele aparecer.'
                : 'Um adulto da sua família libera. Depois você pode colocar o jogo no Mural.'}
            </p>
            {erro ? (
              <p role="alert" className="font-bold text-[#8e1650]">
                {erro}
              </p>
            ) : null}
          </div>
        ) : criacoes.length > 0 ? (
          <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
            {criacoes.map((criacao) => (
              <li key={criacao.projetoId}>
                <button
                  type="button"
                  onClick={() => setEscolhida(criacao)}
                  className="flex w-full items-center gap-3 rounded-[1.125rem] bg-(--sz-ground-alt) p-3 text-left transition-colors hover:bg-(--band-menta)"
                >
                  <Capa capa={criacao.capa} className="h-16 w-24" />
                  <span className="min-w-0 flex-1 truncate font-extrabold text-lg">
                    {criacao.titulo}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p className="font-bold text-lg">
              Você ainda não tem um jogo guardado no Estúdio para mostrar.
            </p>
            <Link
              href="/estudio"
              prefetch={false}
              className="fx-botao fx-botao--ex"
              style={corDa('estudio')}
            >
              Abrir o Estúdio
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
        )}
      </Dialog>
    </section>
  )
}

/**
 * Os pedidos da criança, com o estado de cada um (no máximo os seis mais recentes). O recado do
 * adulto aparece na recusa e, desde 16/12/2026, também no aprovado e no publicado.
 */
export function SeusPedidos({
  pedidos,
  publicar,
  publicando,
}: {
  pedidos: readonly PedidoMural[] | null
  publicar?: (item: PedidoMural) => void
  publicando?: string | null
}) {
  if (pedidos === null)
    return (
      <p role="status" className="font-bold text-(--sz-ink-muted)">
        Não deu para ver os seus pedidos agora. Abra esta página de novo para tentar.
      </p>
    )
  if (pedidos.length === 0) return null
  return (
    <section aria-labelledby="seus-pedidos-mural" className="flex flex-col gap-3">
      <h2 id="seus-pedidos-mural" className="sz-display text-2xl">
        Seus pedidos
      </h2>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2 xl:grid-cols-3">
        {pedidos.slice(0, 6).map((pedido) => {
          const estado = ESTADO_DO_PEDIDO[pedido.estado]
          return (
            <li key={pedido.id} className="fx-carta-plana flex items-start gap-3 p-3">
              <Capa capa={pedido.capa} className="h-16 w-24" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="truncate font-extrabold text-lg">{pedido.titulo}</p>
                <span
                  className="self-start rounded-full px-3 py-1 font-extrabold text-sm"
                  style={{ background: estado.fundo, color: estado.tinta }}
                >
                  {estado.rotulo}
                </span>
                {pedido.estado === 'recusado' ? (
                  <p className="font-bold text-(--sz-ink-muted)">
                    {pedido.recado ?? RECADO_PADRAO_DA_RECUSA}
                  </p>
                ) : null}
                {(pedido.estado === 'aprovado' || pedido.estado === 'publicado') &&
                pedido.recado ? (
                  <p className="font-bold text-(--sz-ink-muted)">
                    Recado de um adulto da sua família: “{pedido.recado}”
                  </p>
                ) : null}
                {pedido.estado === 'aprovado' ? (
                  pedido.galeria && publicar ? (
                    <button
                      type="button"
                      className="fx-botao self-start"
                      disabled={!!publicando}
                      onClick={() => publicar(pedido)}
                    >
                      {publicando === pedido.id ? 'Publicando…' : 'Colocar no Mural'}
                    </button>
                  ) : /^sz_(aula|oficina)_/.test(pedido.projetoId) ? (
                    <p>
                      Volte à {pedido.projetoId.startsWith('sz_aula_') ? 'aula' : 'oficina'} e toque
                      em Compartilhar.
                    </p>
                  ) : (
                    <Link
                      href={estudioDoProjeto(pedido.projetoId)}
                      prefetch={false}
                      className="inline-flex items-center gap-1.5 self-start font-extrabold text-[#c8246f] underline underline-offset-4"
                    >
                      Colocar no Mural: abra e toque em Compartilhar
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  )
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
