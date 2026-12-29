'use client'

import {
  AdminEngineIdSchema,
  type AdminReport,
  type AdminReportsPage,
  type AdminRoom,
  type AdminRoomRights,
  type AdminRoomsPage,
  type AdminShowcasePlay,
  type AdminUsage,
} from '@sistemazero/core/multiplayer/admin-rooms'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Textarea } from '@sistemazero/ui/textarea'
import { Search } from 'lucide-react'
import Link from 'next/link'
import { Fragment, type ReactNode, useCallback, useEffect, useId, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { refreshMultiplayerReports } from '@/components/admin/multiplayer-reports-store'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { TableSkeletonRows } from '@/components/admin/table-skeleton'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  causaDoFim,
  direitoAgora,
  direitoGravado,
  ENGINE_LABELS,
  estadoDaSala,
  haQuanto,
  horaCurta,
  horas,
  jogoDaSala,
  type MultiplayerPeople,
  pessoaNaSala,
  postDaPublicacao,
  quandoFoiDenunciada,
  quemAbriu,
  quemDenunciou,
  REPORT_REASON_LABELS,
  SHOWCASE_STATUS_LABELS,
  STATE_LABELS,
} from '@/lib/multiplayer-admin'
import { BOTH_COMMUNITIES_LABEL } from '@/lib/platform'
import { canWriteRole } from '@/lib/types'
import { Capacidade } from './capacidade'

export type MultiplayerTab = 'salas' | 'encerradas' | 'publicacoes' | 'denuncias' | 'uso'

const BASE = '/admin/conteudo/multiplayer'
const API = '/api/admin/multiplayer'
const ESTADOS = ['all', 'waiting', 'playing', 'recovering'] as const
const MOTORES = ['all', ...AdminEngineIdSchema.options] as const
const SITUACOES = ['open', 'closed', 'all'] as const
const MOTIVOS = ['all', 'unsafe-content', 'unexpected-player', 'other'] as const
/** O valor do `<select>` só vale se for um dos conhecidos. */
const umDe = <T extends string>(lista: readonly T[], valor: string): valor is T =>
  (lista as readonly string[]).includes(valor)
/** A lista de salas se atualiza sozinha (prancha Admin-Salas). */
const REFRESH_MS = 30_000

type Leitura<T> =
  | { state: 'lendo' }
  | { state: 'ok'; value: T }
  | { state: 'desligado' }
  | { state: 'falhou' }

type RoomsView = AdminRoomsPage & { people: MultiplayerPeople; searchTruncated?: boolean }
/** A fila das publicações: as salas e o estado dos posts no Mural (`null`: o Hub não respondeu). */
type PublicationsView = RoomsView & { plays: AdminShowcasePlay[] | null }
type RightsView = AdminRoomRights & { people: MultiplayerPeople }
type ReportsView = AdminReportsPage & { people: MultiplayerPeople; searchTruncated?: boolean }

/** A busca vai ao servidor só quando a pessoa para de digitar. */
function useAdiado(valor: string, ms = 400): string {
  const [adiado, setAdiado] = useState(valor)
  useEffect(() => {
    const timer = setTimeout(() => setAdiado(valor.trim()), ms)
    return () => clearTimeout(timer)
  }, [valor, ms])
  return adiado
}

/** Com mais de 100 pessoas com o nome buscado, a tela pede para escrever mais. */
function BuscaAmpla({ show }: { show: boolean | undefined }) {
  return show ? (
    <p className="text-[13px] text-muted-foreground">
      Muita gente com esse nome. Escreva mais do nome para achar o que procura.
    </p>
  ) : null
}

/** A borda sem o Multiplayer neste ambiente responde 404 às listas. */
function falhaDe(error: unknown): Leitura<never> {
  return (error as ApiError | null)?.status === 404 ? { state: 'desligado' } : { state: 'falhou' }
}

/**
 * Conteúdo › Multiplayer (MP-48; pranchas Admin-Salas, Admin-Denuncias e Admin-Uso): as salas de
 * jogo abertas, as denúncias das crianças com a decisão e o motivo, e o uso das salas. A equipe
 * lê; encerrar e decidir pedem a moderação (o botão fica apagado, com a faixa de só leitura).
 */
export function MultiplayerClient({
  tab,
  currentRole,
}: {
  tab: MultiplayerTab
  currentRole: string
}) {
  const canModerate = canWriteRole(currentRole)
  const [openCount, setOpenCount] = useState<number | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    apiGet<AdminReportsPage>(`${API}/reports?status=open&limit=1`, { signal: controller.signal })
      .then((page) => setOpenCount(page.openCount))
      .catch(() => undefined)
    return () => controller.abort()
  }, [])
  return (
    <div className="flex flex-col gap-5">
      <AdminHeader
        title="Multiplayer"
        description="Salas de jogo abertas e encerradas, publicações, denúncias das crianças e uso das salas."
        community={BOTH_COMMUNITIES_LABEL}
      />
      <nav
        aria-label="Partes do Multiplayer"
        className="flex flex-wrap items-center gap-1 border-b border-border"
      >
        {(
          [
            ['salas', 'Salas', BASE],
            ['encerradas', 'Encerradas', `${BASE}/encerradas`],
            ['publicacoes', 'Publicações', `${BASE}/publicacoes`],
            ['denuncias', `Denúncias${openCount ? ` (${openCount})` : ''}`, `${BASE}/denuncias`],
            ['uso', 'Uso', `${BASE}/uso`],
          ] as const
        ).map(([id, label, href]) => (
          <Link
            key={id}
            href={href}
            aria-current={tab === id ? 'page' : undefined}
            className={cn(
              '-mb-px border-b-[3px] px-3.5 py-2.5 text-[15px] font-bold transition-colors',
              tab === id
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {canModerate ? null : (
        <ReadOnlyNotice>
          Encerrar uma sala, decidir uma denúncia, aprovar e retirar uma publicação pedem a
          moderação.
        </ReadOnlyNotice>
      )}
      {tab === 'salas' ? <Salas canModerate={canModerate} /> : null}
      {tab === 'encerradas' ? <Encerradas /> : null}
      {tab === 'publicacoes' ? <Publicacoes canModerate={canModerate} /> : null}
      {tab === 'denuncias' ? (
        <Denuncias canModerate={canModerate} onOpenCount={setOpenCount} />
      ) : null}
      {tab === 'uso' ? <Uso /> : null}
    </div>
  )
}

function Desligado() {
  return (
    <EmptyState
      zappy="thinking"
      title="O Multiplayer não está ligado neste ambiente."
      description="As salas de jogo aparecem aqui quando o serviço de salas estiver no ar."
    />
  )
}

/** A caixa de motivo (a mesma para encerrar pela aba Salas e para decidir uma denúncia). */
function MotivoDialog({
  open,
  title,
  description,
  confirmText,
  confirmVariant = 'destructive',
  onClose,
  onConfirm,
}: {
  open: boolean
  title: string
  description: string
  confirmText: string
  /** Aprovar uma publicação não é destrutivo. */
  confirmVariant?: 'destructive' | 'default'
  onClose: () => void
  onConfirm: (reason: string) => Promise<boolean>
}) {
  const id = useId()
  const [reason, setReason] = useState('')
  const [sending, setSending] = useState(false)
  const valid = reason.trim().length >= 3
  useEffect(() => {
    if (open) setReason('')
  }, [open])
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Voltar
          </Button>
          <Button
            variant={confirmVariant}
            disabled={!valid || sending}
            onClick={async () => {
              setSending(true)
              const done = await onConfirm(reason.trim())
              setSending(false)
              if (done) onClose()
            }}
          >
            {sending ? 'Enviando…' : confirmText}
          </Button>
        </>
      }
    >
      <label htmlFor={id} className="flex flex-col gap-1.5 text-sm font-semibold">
        Motivo (vai para a Auditoria)
        <Textarea
          id={id}
          value={reason}
          maxLength={500}
          rows={3}
          className="font-normal"
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
    </Dialog>
  )
}

function Salas({ canModerate }: { canModerate: boolean }) {
  const [leitura, setLeitura] = useState<Leitura<RoomsView>>({ state: 'lendo' })
  const [busca, setBusca] = useState('')
  const [estado, setEstado] = useState<(typeof ESTADOS)[number]>('all')
  const [motor, setMotor] = useState<(typeof MOTORES)[number]>('all')
  const [encerrar, setEncerrar] = useState<AdminRoom | null>(null)
  const [direito, setDireito] = useState<AdminRoom | null>(null)
  const [mais, setMais] = useState(false)
  const termo = useAdiado(busca)
  const consulta = useCallback(
    (cursor?: string) =>
      new URLSearchParams({
        state: estado,
        engine: motor,
        limit: '100',
        ...(termo ? { q: termo } : {}),
        ...(cursor ? { cursor } : {}),
      }),
    [estado, motor, termo],
  )

  const ler = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const page = await apiGet<RoomsView>(`${API}/rooms?${consulta()}`, { signal })
        setLeitura({ state: 'ok', value: page })
      } catch (error) {
        if (!signal?.aborted) setLeitura(falhaDe(error))
      }
    },
    [consulta],
  )

  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal)
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void ler(controller.signal)
    }, REFRESH_MS)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [ler])

  async function carregarMais() {
    if (leitura.state !== 'ok' || !leitura.value.nextCursor) return
    setMais(true)
    try {
      const page = await apiGet<RoomsView>(`${API}/rooms?${consulta(leitura.value.nextCursor)}`)
      setLeitura((atual) =>
        atual.state === 'ok'
          ? {
              state: 'ok',
              value: {
                ...page,
                rooms: [...atual.value.rooms, ...page.rooms],
                people: { ...atual.value.people, ...page.people },
              },
            }
          : atual,
      )
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Não carregou mais salas.')
    } finally {
      setMais(false)
    }
  }

  const salas = leitura.state === 'ok' ? leitura.value.rooms : []

  if (leitura.state === 'desligado') return <Desligado />
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2.5">
        <label className="flex min-h-11 min-w-[280px] flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm text-muted-foreground">
          <Search className="size-[18px]" aria-hidden />
          <Input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar por sala, jogo ou família"
            aria-label="Buscar por sala, jogo ou família"
            className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
        </label>
        <Select
          aria-label="Estado"
          value={estado}
          onChange={(event) => {
            if (umDe(ESTADOS, event.target.value)) setEstado(event.target.value)
          }}
        >
          <option value="all">Estado: todas</option>
          <option value="waiting">Estado: esperando</option>
          <option value="playing">Estado: jogando</option>
          <option value="recovering">Estado: voltando</option>
        </Select>
        <Select
          aria-label="Motor"
          value={motor}
          onChange={(event) => {
            if (umDe(MOTORES, event.target.value)) setMotor(event.target.value)
          }}
        >
          <option value="all">Motor: todos</option>
          {Object.entries(ENGINE_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              Motor: {label}
            </option>
          ))}
        </Select>
      </div>
      {leitura.state === 'falhou' ? (
        <LoadError what="as salas" onRetry={() => void ler()} />
      ) : (
        <div className="overflow-hidden rounded-[18px] border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sala</TableHead>
                <TableHead>Jogo</TableHead>
                <TableHead>Quem abriu</TableHead>
                <TableHead>Pessoas</TableHead>
                <TableHead>Aberta</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leitura.state === 'lendo' ? (
                <TableSkeletonRows columns={7} rows={4} />
              ) : salas.length ? (
                salas.map((room) => (
                  <TableRow key={room.roomId}>
                    <TableCell className="font-mono">{room.code}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <strong className="font-semibold">
                          {jogoDaSala(room, leitura.value.people)}
                        </strong>
                        <span className="text-[13px] text-muted-foreground">
                          {ENGINE_LABELS[room.engineId]}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{quemAbriu(room, leitura.value.people)}</TableCell>
                    <TableCell>
                      {room.players} de {room.capacity}
                    </TableCell>
                    <TableCell>{haQuanto(room.openedAt)}</TableCell>
                    <TableCell>
                      <Badge variant={room.state === 'playing' ? 'success' : 'warning'}>
                        {STATE_LABELS[room.state]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Ver o direito de quem abriu a sala ${room.code}`}
                          onClick={() => setDireito(room)}
                        >
                          Direito
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={!canModerate}
                          aria-label={`Encerrar a sala ${room.code}`}
                          onClick={() => setEncerrar(room)}
                        >
                          Encerrar
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : null}
            </TableBody>
          </Table>
          {leitura.state === 'ok' && !salas.length ? (
            <EmptyState
              zappy="happy"
              title={termo ? 'Nenhuma sala com essa busca.' : 'Nenhuma sala aberta agora.'}
            />
          ) : null}
        </div>
      )}
      {leitura.state === 'ok' ? <BuscaAmpla show={leitura.value.searchTruncated} /> : null}
      {leitura.state === 'ok' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-muted-foreground">
            {termo
              ? leitura.value.total === 1
                ? '1 sala aberta com essa busca.'
                : `${leitura.value.total} salas abertas com essa busca.`
              : leitura.value.total === 1
                ? '1 sala aberta agora.'
                : `${leitura.value.total} salas abertas agora.`}{' '}
            A lista se atualiza a cada 30 segundos.
          </p>
          {leitura.value.nextCursor ? (
            <Button variant="outline" disabled={mais} onClick={() => void carregarMais()}>
              {mais ? 'Carregando…' : 'Carregar mais salas'}
            </Button>
          ) : null}
        </div>
      ) : null}
      <DireitoDialog room={direito} onClose={() => setDireito(null)} />
      <MotivoDialog
        open={encerrar !== null}
        title={encerrar ? `Encerrar a sala ${encerrar.code}?` : ''}
        description="Todo mundo sai da partida agora. O jogo de quem abriu continua guardado."
        confirmText="Encerrar a sala"
        onClose={() => setEncerrar(null)}
        onConfirm={async (reason) => {
          if (!encerrar) return false
          try {
            await apiSend(`${API}/rooms/${encerrar.roomId}/close`, 'POST', { reason })
            toast.success(`A sala ${encerrar.code} foi encerrada.`)
            await ler()
            return true
          } catch (error) {
            toast.error((error as ApiError).message ?? 'Não deu para encerrar agora.')
            return false
          }
        }}
      />
    </div>
  )
}

/**
 * A lista paginada de salas de uma aba (encerradas ou a fila das publicações), com o "carregar
 * mais" pelo cursor do serviço. `juntar` soma o que a aba traz além das salas.
 */
function useSalasPaginadas<V extends RoomsView>(
  caminho: string,
  consulta: (cursor?: string) => URLSearchParams,
  juntar: (atual: V, pagina: V) => V = (atual, pagina) => ({
    ...pagina,
    rooms: [...atual.rooms, ...pagina.rooms],
    people: { ...atual.people, ...pagina.people },
  }),
) {
  const [leitura, setLeitura] = useState<Leitura<V>>({ state: 'lendo' })
  const [mais, setMais] = useState(false)
  const ler = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const page = await apiGet<V>(`${API}/${caminho}?${consulta()}`, { signal })
        setLeitura({ state: 'ok', value: page })
      } catch (error) {
        if (!signal?.aborted) setLeitura(falhaDe(error))
      }
    },
    [caminho, consulta],
  )
  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal)
    return () => controller.abort()
  }, [ler])
  async function carregarMais() {
    if (leitura.state !== 'ok' || !leitura.value.nextCursor) return
    setMais(true)
    try {
      const page = await apiGet<V>(`${API}/${caminho}?${consulta(leitura.value.nextCursor)}`)
      setLeitura((atual) =>
        atual.state === 'ok' ? { state: 'ok', value: juntar(atual.value, page) } : atual,
      )
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Não carregou mais salas.')
    } finally {
      setMais(false)
    }
  }
  return { leitura, ler, carregarMais, mais }
}

function Linhas({ titulo, linhas }: { titulo: string; linhas: readonly [string, string][] }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1.5">
      <h3 id={id} className="font-bold">
        {titulo}
      </h3>
      <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[210px_minmax(0,1fr)]">
        {linhas.map(([rotulo, valor]) => (
          <Fragment key={rotulo}>
            <dt className="text-muted-foreground">{rotulo}</dt>
            <dd>{valor}</dd>
          </Fragment>
        ))}
      </dl>
    </section>
  )
}

/**
 * MP-48 (28/12/2026): o direito de quem abriu a sala, só leitura: o que a sala gravou ao abrir e
 * o que o Members resolve agora (fonte, prazo e carências). Nada aqui muda direito nenhum.
 */
function DireitoDialog({ room, onClose }: { room: AdminRoom | null; onClose: () => void }) {
  const [leitura, setLeitura] = useState<Leitura<RightsView>>({ state: 'lendo' })
  const roomId = room?.roomId ?? null
  const ler = useCallback(
    async (signal?: AbortSignal) => {
      if (!roomId) return
      setLeitura({ state: 'lendo' })
      try {
        const rights = await apiGet<RightsView>(`${API}/rooms/${roomId}/rights`, { signal })
        setLeitura({ state: 'ok', value: rights })
      } catch (error) {
        if (!signal?.aborted) setLeitura(falhaDe(error))
      }
    },
    [roomId],
  )
  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal)
    return () => controller.abort()
  }, [ler])
  return (
    <Dialog
      open={room !== null}
      onClose={onClose}
      title={room ? `Direito de quem abriu a sala ${room.code}` : ''}
      description="Só leitura: o que a sala gravou e o que vale agora para quem abriu."
      footer={
        <Button variant="outline" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      {leitura.state === 'lendo' ? (
        <p className="text-sm text-muted-foreground">Abrindo o direito…</p>
      ) : leitura.state === 'ok' ? (
        <div className="flex flex-col gap-4 text-sm">
          <p>
            Quem abriu: <strong>{quemAbriu(leitura.value, leitura.value.people)}</strong>
          </p>
          <Linhas titulo="O que a sala gravou" linhas={direitoGravado(leitura.value)} />
          <Linhas titulo="O que vale agora" linhas={direitoAgora(leitura.value)} />
        </div>
      ) : (
        <LoadError what="o direito de quem abriu" onRetry={() => void ler()} />
      )}
    </Dialog>
  )
}

/** A busca e o filtro de motor das abas de salas. */
function BuscaDeSalas({
  busca,
  onBusca,
  children,
}: {
  busca: string
  onBusca: (value: string) => void
  children?: ReactNode
}) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <label className="flex min-h-11 min-w-[280px] flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm text-muted-foreground">
        <Search className="size-[18px]" aria-hidden />
        <Input
          value={busca}
          onChange={(event) => onBusca(event.target.value)}
          placeholder="Buscar por sala, jogo ou família"
          aria-label="Buscar por sala, jogo ou família"
          className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
        />
      </label>
      {children}
    </div>
  )
}

/**
 * MP-48 (28/12/2026): as salas encerradas nos últimos 30 dias, com a causa do fim escrita a partir
 * do código que o serviço gravou, e o direito de quem abriu.
 */
function Encerradas() {
  const [busca, setBusca] = useState('')
  const [motor, setMotor] = useState<(typeof MOTORES)[number]>('all')
  const [direito, setDireito] = useState<AdminRoom | null>(null)
  const termo = useAdiado(busca)
  const consulta = useCallback(
    (cursor?: string) =>
      new URLSearchParams({
        status: 'closed',
        engine: motor,
        limit: '100',
        ...(termo ? { q: termo } : {}),
        ...(cursor ? { cursor } : {}),
      }),
    [motor, termo],
  )
  const { leitura, ler, carregarMais, mais } = useSalasPaginadas<RoomsView>('rooms', consulta)
  const salas = leitura.state === 'ok' ? leitura.value.rooms : []
  if (leitura.state === 'desligado') return <Desligado />
  return (
    <div className="flex flex-col gap-4">
      <BuscaDeSalas busca={busca} onBusca={setBusca}>
        <Select
          aria-label="Motor"
          value={motor}
          onChange={(event) => {
            if (umDe(MOTORES, event.target.value)) setMotor(event.target.value)
          }}
        >
          <option value="all">Motor: todos</option>
          {Object.entries(ENGINE_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              Motor: {label}
            </option>
          ))}
        </Select>
      </BuscaDeSalas>
      {leitura.state === 'falhou' ? (
        <LoadError what="as salas encerradas" onRetry={() => void ler()} />
      ) : (
        <div className="overflow-hidden rounded-[18px] border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sala</TableHead>
                <TableHead>Jogo</TableHead>
                <TableHead>Quem abriu</TableHead>
                <TableHead>Encerrada</TableHead>
                <TableHead>Causa do fim</TableHead>
                <TableHead>
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leitura.state === 'lendo' ? (
                <TableSkeletonRows columns={6} rows={4} />
              ) : (
                salas.map((room) => (
                  <TableRow key={room.roomId}>
                    <TableCell className="font-mono">{room.code}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <strong className="font-semibold">
                          {jogoDaSala(room, leitura.value.people)}
                        </strong>
                        <span className="text-[13px] text-muted-foreground">
                          {ENGINE_LABELS[room.engineId]}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{quemAbriu(room, leitura.value.people)}</TableCell>
                    <TableCell>{room.closedAt ? haQuanto(room.closedAt) : '–'}</TableCell>
                    <TableCell>{causaDoFim(room.closeReason)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Ver o direito de quem abriu a sala ${room.code}`}
                        onClick={() => setDireito(room)}
                      >
                        Direito
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {leitura.state === 'ok' && !salas.length ? (
            <EmptyState
              zappy="happy"
              title={
                termo
                  ? 'Nenhuma sala encerrada com essa busca.'
                  : 'Nenhuma sala encerrada nos últimos 30 dias.'
              }
            />
          ) : null}
        </div>
      )}
      {leitura.state === 'ok' ? <BuscaAmpla show={leitura.value.searchTruncated} /> : null}
      {leitura.state === 'ok' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-muted-foreground">
            {leitura.value.total === 1
              ? '1 sala encerrada nos últimos 30 dias.'
              : `${leitura.value.total} salas encerradas nos últimos 30 dias.`}
          </p>
          {leitura.value.nextCursor ? (
            <Button variant="outline" disabled={mais} onClick={() => void carregarMais()}>
              {mais ? 'Carregando…' : 'Carregar mais salas'}
            </Button>
          ) : null}
        </div>
      ) : null}
      <DireitoDialog room={direito} onClose={() => setDireito(null)} />
    </div>
  )
}

const juntarPublicacoes = (
  atual: PublicationsView,
  pagina: PublicationsView,
): PublicationsView => ({
  ...pagina,
  rooms: [...atual.rooms, ...pagina.rooms],
  people: { ...atual.people, ...pagina.people },
  plays: atual.plays && pagina.plays ? [...atual.plays, ...pagina.plays] : null,
})

type AcaoNaPublicacao = {
  kind: 'approve' | 'withdraw'
  post: AdminShowcasePlay
  room: AdminRoom
  /** O mesmo a cada nova tentativa da mesma decisão: o Hub responde a gravada. */
  operationId: string
}

/**
 * MP-48 (28/12/2026): a fila das salas de jogos publicados, com o estado da revisão do post no
 * Mural e as ações que o Hub já tinha: aprovar o post que espera revisão e retirar do Mural o que
 * está visível (as salas da publicação fecham). As duas pedem a moderação e vão para a Auditoria.
 */
function Publicacoes({ canModerate }: { canModerate: boolean }) {
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState<'open' | 'closed'>('open')
  const [direito, setDireito] = useState<AdminRoom | null>(null)
  const [acao, setAcao] = useState<AcaoNaPublicacao | null>(null)
  const termo = useAdiado(busca)
  const consulta = useCallback(
    (cursor?: string) =>
      new URLSearchParams({
        status: situacao,
        limit: '100',
        ...(termo ? { q: termo } : {}),
        ...(cursor ? { cursor } : {}),
      }),
    [situacao, termo],
  )
  const { leitura, ler, carregarMais, mais } = useSalasPaginadas<PublicationsView>(
    'publications',
    consulta,
    juntarPublicacoes,
  )
  const salas = leitura.state === 'ok' ? leitura.value.rooms : []
  const plays = leitura.state === 'ok' ? leitura.value.plays : null
  if (leitura.state === 'desligado') return <Desligado />
  return (
    <div className="flex flex-col gap-4">
      <BuscaDeSalas busca={busca} onBusca={setBusca}>
        <Select
          aria-label="Salas"
          value={situacao}
          onChange={(event) => {
            if (event.target.value === 'open' || event.target.value === 'closed')
              setSituacao(event.target.value)
          }}
        >
          <option value="open">Salas: abertas agora</option>
          <option value="closed">Salas: encerradas (30 dias)</option>
        </Select>
      </BuscaDeSalas>
      {leitura.state === 'ok' && plays === null ? (
        <p role="status" className="text-[13px] text-muted-foreground">
          O Mural não respondeu agora: o estado de revisão dos posts não veio.
        </p>
      ) : null}
      {leitura.state === 'falhou' ? (
        <LoadError what="as salas das publicações" onRetry={() => void ler()} />
      ) : (
        <div className="overflow-hidden rounded-[18px] border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sala</TableHead>
                <TableHead>Jogo publicado</TableHead>
                <TableHead>Quem publicou</TableHead>
                <TableHead>Sala agora</TableHead>
                <TableHead>No Mural</TableHead>
                <TableHead>
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leitura.state === 'lendo' ? (
                <TableSkeletonRows columns={6} rows={4} />
              ) : (
                salas.map((room) => {
                  const post = postDaPublicacao(plays ?? undefined, room.origin.publicationId)
                  return (
                    <TableRow key={room.roomId}>
                      <TableCell className="font-mono">{room.code}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <strong className="font-semibold">
                            {jogoDaSala(room, leitura.value.people)}
                          </strong>
                          <span className="text-[13px] text-muted-foreground">
                            {ENGINE_LABELS[room.engineId]} · revisão{' '}
                            <span className="font-mono">{room.origin.revision.slice(0, 8)}</span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{quemAbriu(room, leitura.value.people)}</TableCell>
                      <TableCell>
                        {room.state === 'closed'
                          ? `Encerrada: ${causaDoFim(room.closeReason)}`
                          : `${STATE_LABELS[room.state]}, ${room.players} de ${room.capacity}`}
                      </TableCell>
                      <TableCell>
                        {post ? (
                          <Badge
                            variant={
                              post.status === 'visible'
                                ? 'success'
                                : post.status === 'pending'
                                  ? 'warning'
                                  : 'muted'
                            }
                          >
                            {SHOWCASE_STATUS_LABELS[post.status]}
                          </Badge>
                        ) : plays === null ? (
                          'Sem resposta do Mural'
                        ) : (
                          'Post não encontrado'
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={`Ver o direito de quem abriu a sala ${room.code}`}
                            onClick={() => setDireito(room)}
                          >
                            Direito
                          </Button>
                          {post?.status === 'pending' ? (
                            <Button
                              size="sm"
                              disabled={!canModerate}
                              aria-label={`Aprovar no Mural o jogo da sala ${room.code}`}
                              onClick={() =>
                                setAcao({
                                  kind: 'approve',
                                  post,
                                  room,
                                  operationId: crypto.randomUUID(),
                                })
                              }
                            >
                              Aprovar
                            </Button>
                          ) : null}
                          {post?.status === 'visible' ? (
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={!canModerate}
                              aria-label={`Retirar do Mural o jogo da sala ${room.code}`}
                              onClick={() =>
                                setAcao({
                                  kind: 'withdraw',
                                  post,
                                  room,
                                  operationId: crypto.randomUUID(),
                                })
                              }
                            >
                              Retirar do Mural
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
          {leitura.state === 'ok' && !salas.length ? (
            <EmptyState
              zappy="happy"
              title={
                termo
                  ? 'Nenhuma sala de jogo publicado com essa busca.'
                  : situacao === 'open'
                    ? 'Nenhuma sala de jogo publicado aberta agora.'
                    : 'Nenhuma sala de jogo publicado encerrada nos últimos 30 dias.'
              }
            />
          ) : null}
        </div>
      )}
      {leitura.state === 'ok' ? <BuscaAmpla show={leitura.value.searchTruncated} /> : null}
      {leitura.state === 'ok' && leitura.value.nextCursor ? (
        <Button
          variant="outline"
          className="self-start"
          disabled={mais}
          onClick={() => void carregarMais()}
        >
          {mais ? 'Carregando…' : 'Carregar mais salas'}
        </Button>
      ) : null}
      <DireitoDialog room={direito} onClose={() => setDireito(null)} />
      <MotivoDialog
        open={acao !== null}
        title={
          !acao
            ? ''
            : acao.kind === 'approve'
              ? `Aprovar no Mural o jogo da sala ${acao.room.code}?`
              : `Retirar do Mural o jogo da sala ${acao.room.code}?`
        }
        description={
          acao?.kind === 'approve'
            ? 'O post aparece no Mural para quem pode ver.'
            : 'O post sai do Mural e as salas desta publicação fecham. O motivo vai para o recado da moderação.'
        }
        confirmText={acao?.kind === 'approve' ? 'Aprovar' : 'Retirar do Mural'}
        confirmVariant={acao?.kind === 'approve' ? 'default' : 'destructive'}
        onClose={() => setAcao(null)}
        onConfirm={async (reason) => {
          if (!acao) return false
          try {
            await apiSend(`${API}/publications/${acao.post.threadId}/${acao.kind}`, 'POST', {
              reason,
              operationId: acao.operationId,
            })
            toast.success(
              acao.kind === 'approve'
                ? 'O post foi aprovado no Mural.'
                : 'O post saiu do Mural. As salas da publicação fecham agora.',
            )
            await ler()
            return true
          } catch (error) {
            toast.error((error as ApiError).message ?? 'Não deu agora. Tente de novo.')
            return false
          }
        }}
      />
    </div>
  )
}

function Denuncias({
  canModerate,
  onOpenCount,
}: {
  canModerate: boolean
  onOpenCount: (count: number) => void
}) {
  const [leitura, setLeitura] = useState<Leitura<ReportsView>>({ state: 'lendo' })
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState<(typeof SITUACOES)[number]>('open')
  const [motivo, setMotivo] = useState<(typeof MOTIVOS)[number]>('all')
  const [ativa, setAtiva] = useState<string | null>(null)
  const [razao, setRazao] = useState('')
  const [enviando, setEnviando] = useState<'close-room' | 'resolve' | null>(null)
  const motivoId = useId()
  const [mais, setMais] = useState(false)
  const termo = useAdiado(busca)
  const consulta = useCallback(
    (cursor?: string) =>
      new URLSearchParams({
        status: situacao,
        reason: motivo,
        limit: '50',
        ...(termo ? { q: termo } : {}),
        ...(cursor ? { cursor } : {}),
      }),
    [situacao, motivo, termo],
  )

  const ler = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const page = await apiGet<ReportsView>(`${API}/reports?${consulta()}`, { signal })
        setLeitura({ state: 'ok', value: page })
        onOpenCount(page.openCount)
      } catch (error) {
        if (!signal?.aborted) setLeitura(falhaDe(error))
      }
    },
    [consulta, onOpenCount],
  )

  async function carregarMais() {
    if (leitura.state !== 'ok' || !leitura.value.nextCursor) return
    setMais(true)
    try {
      const page = await apiGet<ReportsView>(`${API}/reports?${consulta(leitura.value.nextCursor)}`)
      setLeitura((atual) =>
        atual.state === 'ok'
          ? {
              state: 'ok',
              value: {
                ...page,
                reports: [...atual.value.reports, ...page.reports],
                people: { ...atual.value.people, ...page.people },
              },
            }
          : atual,
      )
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Não carregou mais denúncias.')
    } finally {
      setMais(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal)
    return () => controller.abort()
  }, [ler])

  const lista = leitura.state === 'ok' ? leitura.value.reports : []
  const selecionada = lista.find((report) => report.id === ativa) ?? lista[0] ?? null
  const people = leitura.state === 'ok' ? leitura.value.people : {}

  async function decidir(report: AdminReport, decision: 'close-room' | 'resolve') {
    const reason = razao.trim()
    if (reason.length < 3) {
      toast.error('Escreva o motivo antes de decidir.')
      return
    }
    setEnviando(decision)
    try {
      const result = await apiSend<{ alreadyDecided: boolean }>(
        `${API}/reports/${report.id}/decision`,
        'POST',
        { decision, reason },
      )
      toast.success(
        result.alreadyDecided
          ? 'Outra pessoa já tinha decidido esta denúncia. Vale a decisão gravada.'
          : decision === 'close-room'
            ? 'A sala foi encerrada e a denúncia, decidida.'
            : 'A denúncia foi resolvida sem encerrar a sala.',
      )
      setRazao('')
      refreshMultiplayerReports()
      await ler()
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Não deu para decidir agora.')
    } finally {
      setEnviando(null)
    }
  }

  if (leitura.state === 'desligado') return <Desligado />
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2.5">
        <label className="flex min-h-11 min-w-[280px] flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm text-muted-foreground">
          <Search className="size-[18px]" aria-hidden />
          <Input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar por sala ou família"
            aria-label="Buscar por sala ou família"
            className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
        </label>
        <Select
          aria-label="Situação"
          value={situacao}
          onChange={(event) => {
            if (umDe(SITUACOES, event.target.value)) setSituacao(event.target.value)
          }}
        >
          <option value="open">Situação: abertas</option>
          <option value="closed">Situação: decididas</option>
          <option value="all">Situação: todas</option>
        </Select>
        <Select
          aria-label="Motivo"
          value={motivo}
          onChange={(event) => {
            if (umDe(MOTIVOS, event.target.value)) setMotivo(event.target.value)
          }}
        >
          <option value="all">Motivo: todos</option>
          {Object.entries(REPORT_REASON_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              Motivo: {label}
            </option>
          ))}
        </Select>
      </div>
      {leitura.state === 'falhou' ? (
        <LoadError what="as denúncias" onRetry={() => void ler()} />
      ) : leitura.state === 'lendo' ? (
        <p className="text-sm text-muted-foreground">Abrindo as denúncias…</p>
      ) : !lista.length ? (
        <EmptyState
          zappy="celebrating"
          title={
            situacao === 'open' && !termo
              ? 'Nenhuma denúncia esperando a equipe.'
              : 'Nenhuma denúncia com esses filtros.'
          }
        />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
          <ul className="flex list-none flex-col gap-2.5 p-0">
            {lista.map((report) => {
              const ativo = selecionada?.id === report.id
              return (
                <li key={report.id}>
                  <button
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => {
                      setAtiva(report.id)
                      setRazao('')
                    }}
                    className={cn(
                      'flex w-full flex-col gap-1.5 rounded-[14px] border px-4 py-3.5 text-left',
                      ativo ? 'border-primary bg-primary/5' : 'border-border bg-card',
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Badge variant={report.status === 'open' ? 'destructive' : 'muted'}>
                        {report.status === 'open' ? 'Aberta' : 'Decidida'}
                      </Badge>
                      <span className="text-[13px] text-muted-foreground">
                        {haQuanto(report.createdAt)}
                      </span>
                    </span>
                    <strong className="text-sm font-semibold">
                      {REPORT_REASON_LABELS[report.reason]}
                    </strong>
                    <span className="text-[13px] text-muted-foreground">
                      {report.room ? (
                        <>
                          Sala <span className="font-mono">{report.room.code}</span> ·{' '}
                          {jogoDaSala(report.room, people)}
                        </>
                      ) : (
                        'A sala saiu do registro'
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {selecionada ? (
            <section
              aria-labelledby="denuncia-titulo"
              className="flex flex-col gap-4 rounded-[18px] border border-border bg-card p-5"
            >
              <div className="flex flex-col gap-1">
                <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                  {quandoFoiDenunciada(selecionada.createdAt)}
                </span>
                <h2 id="denuncia-titulo" className="text-xl font-bold">
                  {REPORT_REASON_LABELS[selecionada.reason]}
                </h2>
              </div>
              <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[160px_minmax(0,1fr)]">
                <dt className="text-muted-foreground">Quem denunciou</dt>
                <dd>{quemDenunciou(selecionada, people)}</dd>
                <dt className="text-muted-foreground">Sala</dt>
                <dd>
                  {selecionada.room ? (
                    <>
                      <span className="font-mono">{selecionada.room.code}</span> ·{' '}
                      {jogoDaSala(selecionada.room, people)} ·{' '}
                      {ENGINE_LABELS[selecionada.room.engineId]} · aberta por{' '}
                      {quemAbriu(selecionada.room, people)}
                    </>
                  ) : (
                    'A sala saiu do registro.'
                  )}
                </dd>
                {selecionada.room ? (
                  <>
                    <dt className="text-muted-foreground">Na sala</dt>
                    <dd>
                      {selecionada.room.participants.length
                        ? selecionada.room.participants
                            .map((person) =>
                              pessoaNaSala(
                                person,
                                selecionada.room?.author.accountId ?? '',
                                people,
                              ),
                            )
                            .join(' · ')
                        : 'Ninguém mais.'}
                    </dd>
                    <dt className="text-muted-foreground">Estado da sala</dt>
                    <dd>{estadoDaSala(selecionada.room)}</dd>
                  </>
                ) : null}
              </dl>
              {selecionada.decision ? (
                <div className="flex flex-col gap-1 rounded-xl bg-muted px-4 py-3 text-sm">
                  <strong>
                    {selecionada.decision.kind === 'close-room'
                      ? 'Decidida encerrando a sala'
                      : 'Resolvida sem encerrar a sala'}{' '}
                    por{' '}
                    {people[selecionada.decision.decidedByAccountId]?.name ?? 'alguém da equipe'},{' '}
                    {haQuanto(selecionada.decision.decidedAt)} (
                    {horaCurta(selecionada.decision.decidedAt)})
                  </strong>
                  <span>{selecionada.decision.reason}</span>
                </div>
              ) : (
                <>
                  <label htmlFor={motivoId} className="flex flex-col gap-1.5 text-sm font-semibold">
                    Motivo (vai para a Auditoria)
                    <Textarea
                      id={motivoId}
                      value={razao}
                      maxLength={500}
                      rows={3}
                      disabled={!canModerate}
                      className="font-normal"
                      onChange={(event) => setRazao(event.target.value)}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      variant="destructive"
                      disabled={!canModerate || enviando !== null || !selecionada.room?.open}
                      onClick={() => void decidir(selecionada, 'close-room')}
                    >
                      {enviando === 'close-room' ? 'Encerrando…' : 'Encerrar a sala'}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={!canModerate || enviando !== null}
                      onClick={() => void decidir(selecionada, 'resolve')}
                    >
                      {enviando === 'resolve' ? 'Resolvendo…' : 'Resolver sem encerrar'}
                    </Button>
                  </div>
                </>
              )}
            </section>
          ) : null}
        </div>
      )}
      {leitura.state === 'ok' ? <BuscaAmpla show={leitura.value.searchTruncated} /> : null}
      {leitura.state === 'ok' && leitura.value.nextCursor ? (
        <Button
          variant="outline"
          className="self-start"
          disabled={mais}
          onClick={() => void carregarMais()}
        >
          {mais ? 'Carregando…' : 'Carregar mais denúncias'}
        </Button>
      ) : null}
    </div>
  )
}

function Uso() {
  const [leitura, setLeitura] = useState<Leitura<AdminUsage>>({ state: 'lendo' })
  const ler = useCallback(async (signal?: AbortSignal) => {
    try {
      setLeitura({ state: 'ok', value: await apiGet<AdminUsage>(`${API}/usage`, { signal }) })
    } catch (error) {
      if (!signal?.aborted) setLeitura(falhaDe(error))
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal)
    return () => controller.abort()
  }, [ler])
  if (leitura.state === 'desligado') return <Desligado />
  if (leitura.state === 'falhou')
    return <LoadError what="os números das salas" onRetry={() => void ler()} />
  if (leitura.state === 'lendo')
    return <p className="text-sm text-muted-foreground">Abrindo os números…</p>
  const uso = leitura.value
  const maior = Math.max(...uso.hoursByEngine.map((row) => row.hours), 0)
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          rotulo="Salas abertas agora"
          valor={String(uso.openRooms)}
          apoio={`de ${uso.maxRoomsPerProfile} por perfil no máximo`}
        />
        <Kpi
          rotulo="Pessoas jogando agora"
          valor={String(uso.playersNow)}
          apoio={uso.openRooms === 1 ? 'em 1 sala' : `em ${uso.openRooms} salas`}
        />
        <Kpi
          rotulo="Horas de sala hoje"
          valor={horas(uso.roomHoursToday)}
          apoio={`ontem: ${horas(uso.roomHoursYesterday)}`}
        />
        <Kpi
          rotulo="Pico de hoje"
          valor={
            uso.peakToday
              ? uso.peakToday.rooms === 1
                ? '1 sala'
                : `${uso.peakToday.rooms} salas`
              : 'Nenhuma sala'
          }
          apoio={uso.peakToday ? `às ${horaCurta(uso.peakToday.at)}` : 'ainda não houve sala hoje'}
        />
      </div>
      {uso.excludedAccounts ? (
        <p className="text-[13px] text-muted-foreground">
          {uso.excludedAccounts === 1
            ? 'Os números não contam a conta de teste marcada.'
            : `Os números não contam as ${uso.excludedAccounts} contas de teste marcadas.`}
        </p>
      ) : null}
      <Capacidade />
      <section
        aria-labelledby="uso-motor"
        className="flex flex-col gap-3.5 rounded-[18px] border border-border bg-card p-5"
      >
        <h2 id="uso-motor" className="text-[17px] font-bold">
          Horas de sala por motor, últimos 7 dias
        </h2>
        {uso.hoursByEngine.length ? (
          <ul className="flex list-none flex-col gap-3 p-0">
            {uso.hoursByEngine.map((row) => (
              <li
                key={row.engineId}
                className="grid grid-cols-[180px_minmax(0,1fr)_60px] items-center gap-3 text-sm"
              >
                <span>{ENGINE_LABELS[row.engineId]}</span>
                <span className="h-3.5 overflow-hidden rounded-[7px] bg-muted" aria-hidden>
                  <span
                    className="block h-full rounded-[7px] bg-primary"
                    style={{ width: `${maior ? (row.hours / maior) * 100 : 0}%` }}
                  />
                </span>
                <span className="text-right tabular-nums">{horas(row.hours)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhuma sala nos últimos 7 dias.</p>
        )}
      </section>
    </div>
  )
}

function Kpi({ rotulo, valor, apoio }: { rotulo: string; valor: string; apoio: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[18px] border border-border bg-card px-5 py-4">
      <span className="text-[13px] font-semibold text-muted-foreground">{rotulo}</span>
      <strong className="text-[30px] font-bold">{valor}</strong>
      <span className="text-[13px] text-muted-foreground">{apoio}</span>
    </div>
  )
}
