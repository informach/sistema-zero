'use client'

import {
  COMBINADOS_DO_MURAL,
  DecisaoPedidoMuralFeitaSchema,
  PEDIDO_MURAL_RECADO_MAX,
  type PedidosMuralDoResponsavel,
  RECADO_PADRAO_DA_RECUSA,
} from '@sistemazero/core/mural/pedidos'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { CircleCheck, Gamepad2 } from 'lucide-react'
import { useId, useState } from 'react'
import { ChildAvatar, useChildTone } from '@/components/familia/child-tone'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { cn } from '@/lib/cn'
import type { CriancaInfo } from '@/lib/crianca-data'
import type { Read } from '@/lib/home-data'
import { naDia } from '@/lib/inicio'
import { NaoDeuParaLer } from './partes'
import { RetirarDoMural } from './retirar-do-mural'

type Pedido = PedidosMuralDoResponsavel['pedidos'][number]

const HORA = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

/** "hoje, 16h20", "ontem, 9h05", "na sexta, 18h00". */
export function quandoPediu(iso: string, now: Date): string {
  const dia = naDia(iso, now) ?? ''
  const hora = HORA.format(new Date(iso)).replace(':', 'h')
  return dia ? `${dia}, ${hora}` : hora
}

/**
 * Os pedidos do Mural na aba Semana (Mural do Explorador, 11/12/2026; Mesa da família, lote 3): a
 * criança pediu para mostrar um jogo do Estúdio no Mural dos Criadores e marcou os três combinados.
 * Cada pedido abre o diálogo da prancha PedidoMural ("Ver o pedido"); o link de "Precisa de você"
 * (`?pedido=`) já o abre. Sem pedido esperando, o cartão não aparece; quem não decide pela criança
 * nem recebe a leitura.
 */
export function PedidosDoMural({
  crianca,
  pedidos: inicial,
  abrir,
  className,
}: {
  crianca: Pick<CriancaInfo, 'id' | 'name' | 'band' | 'photoUrl'>
  pedidos: Read<PedidosMuralDoResponsavel>
  /** O pedido do link (`?pedido=`), aberto na chegada. */
  abrir?: string
  className?: string
}) {
  const [lista, setLista] = useState(inicial.state === 'ok' ? inicial.value.pedidos : [])
  const [aberto, setAberto] = useState<string | null>(() =>
    abrir && lista.some((pedido) => pedido.id === abrir) ? abrir : null,
  )
  const [aviso, setAviso] = useState<string | null>(null)
  if (inicial.state !== 'ok')
    return (
      <section
        aria-labelledby="pedidos-do-mural"
        className={cn('sz-card flex flex-col gap-2.5 p-5', className)}
      >
        <h2 id="pedidos-do-mural" className="sz-h3">
          Pedidos do Mural
        </h2>
        <NaoDeuParaLer>Os pedidos continuam esperando por você.</NaoDeuParaLer>
      </section>
    )
  const publicados = inicial.value.avisos ?? []
  if (!lista.length && !aviso && !publicados.length) return null
  const pedido = lista.find((item) => item.id === aberto) ?? null
  const now = new Date()
  return (
    <section
      aria-labelledby="pedidos-do-mural"
      className={cn('sz-card sz-parte-familia flex flex-col overflow-hidden', className)}
    >
      <div className="flex flex-col gap-0.5 bg-(--parte-suave) px-5 py-4">
        <span className="sz-kicker text-(--parte)">
          {lista.length ? 'Precisa de você' : 'Para acompanhar'}
        </span>
        <h2 id="pedidos-do-mural" className="sz-h3">
          {lista.length ? 'Pedidos do Mural' : 'Novidades no Mural'}
        </h2>
      </div>
      <div className="flex flex-col gap-3 px-5 py-4">
        {publicados.length ? (
          <div className="sz-flat flex flex-col gap-2 rounded-2xl p-4">
            <b>Publicações automáticas de {crianca.name}</b>
            <p className="text-sm">
              Estes jogos passaram pela verificação do Mural. Acompanhe o que ficou público com{' '}
              {crianca.name}. Você pode retirar a autorização em Permissões.
            </p>
            {publicados.map((item) => (
              <div key={item.playId + item.publicadoEm} className="text-sm font-bold">
                {item.titulo} · {quandoPediu(item.publicadoEm, now)}
                <RetirarDoMural perfil={crianca.id} playId={item.playId} titulo={item.titulo} />
              </div>
            ))}
          </div>
        ) : null}
        {aviso ? (
          <p role="status" className="sz-linha-ok px-4 py-3 font-bold text-[0.85rem]">
            {aviso}
          </p>
        ) : null}
        <ul className="m-0 flex list-none flex-col p-0">
          {lista.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-3 border-border border-t py-3 first:border-t-0 first:pt-0"
            >
              <Capa pedido={item} className="h-14 w-20" />
              <div className="flex min-w-0 flex-1 basis-40 flex-col">
                <b className="[overflow-wrap:anywhere]">{item.titulo}</b>
                <span className="text-[0.85rem] text-muted-foreground">
                  {crianca.name} pediu {quandoPediu(item.criadoEm, now)}
                </span>
              </div>
              <button
                type="button"
                className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem]"
                onClick={() => {
                  setAviso(null)
                  setAberto(item.id)
                }}
              >
                Ver o pedido<span className="sr-only"> {item.titulo}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {pedido ? (
        <PedidoMuralDialogo
          crianca={crianca}
          pedido={pedido}
          apelido={inicial.value.apelidoPublico ?? null}
          onClose={() => setAberto(null)}
          onDecidido={(decisao) => {
            setLista((atual) => atual.filter((item) => item.id !== pedido.id))
            setAberto(null)
            setAviso(
              decisao === 'aprovar'
                ? `“${pedido.titulo}” aprovado. ${crianca.name} já pode colocar o jogo no Mural pelo Estúdio.`
                : `“${pedido.titulo}” ficou para outra vez. ${crianca.name} vai ver a sua resposta no Kids.`,
            )
          }}
        />
      ) : null}
    </section>
  )
}

function Capa({ pedido, className }: { pedido: Pedido; className?: string }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-xl bg-(--parte-suave) text-(--parte)',
        className,
      )}
    >
      {pedido.capa ? (
        <img src={pedido.capa} alt="" className="size-full object-cover" />
      ) : (
        <Gamepad2 className="size-6" aria-hidden />
      )}
    </span>
  )
}

/**
 * O diálogo do pedido (prancha PedidoMural): a capa e o nome do jogo, o que fica público (o
 * apelido, quando o Members o manda), os três combinados que a criança marcou, o recado opcional
 * (no aprovar e no recusar) e o que a criança vê se a resposta for "Agora não". Não há "Jogar
 * antes de decidir": o projeto ainda não publicado fica no espaço da criança, que o adulto não abre.
 */
export function PedidoMuralDialogo({
  crianca,
  pedido,
  apelido,
  onClose,
  onDecidido,
}: {
  crianca: Pick<CriancaInfo, 'id' | 'name' | 'band' | 'photoUrl'>
  pedido: Pedido
  apelido: string | null
  onClose: () => void
  onDecidido: (decisao: 'aprovar' | 'recusar') => void
}) {
  const tone = useChildTone(crianca.band)
  const recadoId = useId()
  const [recado, setRecado] = useState('')
  const [enviando, setEnviando] = useState<'aprovar' | 'recusar' | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const texto = recado.trim()
  async function decidir(decisao: 'aprovar' | 'recusar') {
    if (enviando) return
    setEnviando(decisao)
    setErro(null)
    try {
      const response = await fetch(
        `/api/familia/children/${encodeURIComponent(crianca.id)}/mural-pedidos/${encodeURIComponent(pedido.id)}/decisao`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          // Aprovar sem recado vai sem o campo, como antes do recado no aprovar.
          body: JSON.stringify(
            decisao === 'aprovar'
              ? texto
                ? { decisao, recado: texto }
                : { decisao }
              : { decisao, recado: texto || null },
          ),
        },
      )
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string }
      } | null
      const feita = DecisaoPedidoMuralFeitaSchema.safeParse(response.ok ? body : null)
      if (!feita.success || feita.data.id !== pedido.id) {
        setErro(body?.error?.message ?? 'Não foi possível registrar a decisão. Tente de novo.')
        return
      }
      onDecidido(decisao)
    } catch {
      setErro('Não foi possível registrar a decisão. Tente de novo.')
    } finally {
      setEnviando(null)
    }
  }
  return (
    <MesaDialogo
      open
      wide
      tinted
      style={tone}
      onClose={() => {
        if (!enviando) onClose()
      }}
      className="sm:max-w-[48.9rem]"
      icon={<ChildAvatar name={crianca.name} band={crianca.band} photoUrl={crianca.photoUrl} />}
      title={`${crianca.name} quer mostrar um jogo no Mural dos Criadores`}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-2">
            <span className="font-extrabold text-[0.85rem] text-muted-foreground">
              Se você disser “Agora não”, {crianca.name} vê:
            </span>
            <span className="rounded-[10px] border border-border bg-card px-2.5 py-1 font-bold text-[0.85rem] [overflow-wrap:anywhere]">
              {texto || RECADO_PADRAO_DA_RECUSA}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              className="sz-btn-outline"
              disabled={enviando !== null}
              onClick={() => void decidir('recusar')}
            >
              {enviando === 'recusar' ? 'Enviando…' : 'Agora não'}
            </button>
            <button
              type="button"
              className="sz-btn"
              disabled={enviando !== null}
              onClick={() => void decidir('aprovar')}
            >
              {enviando === 'aprovar' ? 'Enviando…' : 'Aprovar'}
            </button>
          </div>
        </div>
      }
    >
      <div className="grid gap-6 md:grid-cols-[17.8rem_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="sz-kicker text-(--parte)">
            Pedido de {crianca.name} · {quandoPediu(pedido.criadoEm, new Date())}
          </span>
          <Capa pedido={pedido} className="aspect-[4/3] w-full rounded-2xl" />
          <b className="[overflow-wrap:anywhere]">{pedido.titulo}</b>
          {pedido.revisao ? (
            <div className="flex flex-col gap-2 text-sm [overflow-wrap:anywhere]">
              <p>“{pedido.revisao.texto}”</p>
              <p>{pedido.revisao.detalhes}</p>
            </div>
          ) : pedido.descricao ? (
            <p className="text-[0.85rem] [overflow-wrap:anywhere]">“{pedido.descricao}”</p>
          ) : null}
          <span className="text-[0.85rem] text-muted-foreground">Feito no Estúdio</span>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="sz-kicker">O que fica público</span>
            <p>
              {apelido ? (
                <>
                  O apelido <b>“{apelido}”</b> e o jogo.
                </>
              ) : (
                // Sem o apelido que o Mural mostraria, a linha dele some (nada de inventar).
                'O jogo vai para o Mural.'
              )}{' '}
              Outras crianças podem jogar e reagir.
            </p>
            <p className="text-[0.85rem] text-muted-foreground">
              Confiram juntos se o jogo e a capa mostram apenas o que vocês querem compartilhar.
            </p>
          </div>
          <div className="sz-flat flex flex-col gap-2.5 p-4">
            <span className="sz-kicker">Os três combinados que {crianca.name} marcou</span>
            {COMBINADOS_DO_MURAL.map((item) => (
              <p key={item.titulo} className="flex items-start gap-2.5">
                <CircleCheck className="mt-0.5 size-5 shrink-0 text-(--ok)" aria-hidden />
                <span>
                  <b>{item.titulo}.</b> {item.texto}
                </span>
              </p>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={recadoId} className="font-extrabold text-[0.85rem]">
              Recado para {crianca.name} (opcional)
            </label>
            <textarea
              id={recadoId}
              value={recado}
              maxLength={PEDIDO_MURAL_RECADO_MAX}
              rows={2}
              disabled={enviando !== null}
              onChange={(event) => setRecado(event.target.value)}
              placeholder="Ex.: adorei o jogo! Vamos olhar o texto do começo?"
              aria-describedby={`${recadoId}-ajuda`}
              className="min-h-16 w-full rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3.5 py-2.5"
            />
            <span id={`${recadoId}-ajuda`} className="text-[0.85rem] text-muted-foreground">
              Curto. {crianca.name} lê no Kids, junto com a sua resposta.
            </span>
          </div>
          {erro ? (
            <p role="alert" className="font-bold text-destructive">
              {erro}
            </p>
          ) : null}
        </div>
      </div>
    </MesaDialogo>
  )
}
