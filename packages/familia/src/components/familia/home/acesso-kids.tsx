'use client'
import {
  accessTopics,
  type FamilyAccessMessage,
} from '@sistemazero/core/family-identity/access-help'
import { FamilyProfileAllocationReceiptSchema } from '@sistemazero/core/profile-admission'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useContext, useEffect, useRef, useState } from 'react'
import { collectCreationFamilies } from '@/app/(app)/minha-familia/criancas/nova/family-profile-recovery'
import { collectFamilyProfileSources } from '@/app/(app)/minha-familia/criancas/nova/family-profile-sources'
import { apiGet, apiSend } from '@/lib/api'
import { readAllocations } from '@/lib/kids-seats'
import { fimDaSemana } from '@/lib/semana-em-familia'
import { Viewer } from './conta-com-kids'
import { useTrialSeat } from './trial-source'

const base = '/api/familia/ajuda-kids'
type Child = { id: string; name: string }
type Inbox = { viewer: string; items: FamilyAccessMessage[] }
type Origin = { familyId: string; profileId: string }
const detail = (id: string) => '/minha-familia/crianca/' + id + '/acessos'
async function available(signal: AbortSignal, only?: Origin, trial?: string) {
  // A lista de perfis e as famílias dependem só da conta. Um pedido já delimita os dois.
  const [families, children] = only
    ? ([[only], [{ id: only.profileId, name: '' }]] as const)
    : await Promise.all([
        collectCreationFamilies(
          (cursor) =>
            apiGet<unknown>(
              '/api/familia/familias/criacao' +
                (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''),
              undefined,
              { signal },
            ),
          signal,
        ),
        apiGet<{ profiles: Child[] }>(base + '?perfis=1', undefined, { signal }).then(
          (r) => r.profiles,
        ),
      ])
  const candidates = []
  for (const { familyId } of families) {
    const sources = await collectFamilyProfileSources(
      familyId,
      (cursor) =>
        apiGet<unknown>(
          '/api/familia/familias/' +
            familyId +
            '/fontes' +
            (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''),
          undefined,
          { signal },
        ),
      signal,
    )
    const plans = sources.filter(
      (s) =>
        s.source.kind === 'purchase' &&
        (!s.endsAt || Date.parse(s.endsAt) > Date.now()) &&
        s.resources.some((r) => r.kind === 'digital_catalog' && r.audience === 'family'),
    )
    if (!plans.length || (trial && !sources.some((s) => s.source.id === trial))) continue
    const free = plans.filter((s) => s.profileCapacity > s.allocated)
    const plan = free.length === 1 ? free[0] : undefined
    const rows = await Promise.all(
      children.map(async (child) => {
        const allocations = await readAllocations(familyId, child.id, signal)
        return {
          ...child,
          temporary: allocations.some((a) => a.source.id === trial),
          included: allocations.some((a) =>
            plans.some((s) => s.source.id === a.source.id && s.source.kind === a.source.kind),
          ),
        }
      }),
    )
    const profiles = rows.filter((c) => !c.included && (!trial || c.temporary))
    candidates.push({
      familyId,
      profiles,
      covered: rows.filter((c) => c.included),
      plan,
      free: free.reduce((n, s) => n + s.profileCapacity - s.allocated, 0),
    })
  }
  return candidates.length === 1 ? candidates[0] : undefined
}
export function ContinuarNoKids({ home = false }: { home?: boolean }) {
  const trial = useTrialSeat()
  if (trial?.state !== 'converted' || !trial.needsSeat || !trial.sourceId) return null
  return <EscolhaKids trial={trial.sourceId} ends={trial.endsAt} home={home} />
}
export function EscolhaKids({
  trial,
  ends,
  home,
  request,
  done,
}: {
  trial?: string
  ends?: string
  home?: boolean
  request?: FamilyAccessMessage
  done?: () => Promise<void>
}) {
  const [data, setData] = useState<Awaited<ReturnType<typeof available>> | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [later, setLater] = useState(false)
  const [rev, setRev] = useState(0)
  const lock = useRef(false)
  const router = useRouter()
  const profileId = request?.profileId,
    familyId = request?.familyId
  useEffect(() => {
    const ac = new AbortController()
    setLoading(true)
    available(ac.signal, profileId && familyId ? { profileId, familyId } : undefined, trial)
      .then((d) => {
        if (!ac.signal.aborted) setData(d)
      })
      .catch(() => {
        if (!ac.signal.aborted) setData(null)
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false)
      })
    return () => ac.abort()
  }, [profileId, familyId, trial, rev])
  async function add(child: Child) {
    if (lock.current || !data?.plan) return
    lock.current = true
    setBusy(true)
    setError(false)
    setMessage('')
    const operationId = crypto.randomUUID()
    try {
      const result = FamilyProfileAllocationReceiptSchema.parse(
        await apiSend<unknown>('/api/familia/familias/' + data.familyId + '/vagas', 'POST', {
          operationId,
          profileId: child.id,
          source: data.plan.source,
        }),
      )
      if (
        result.operationId !== operationId ||
        result.allocationId !== operationId ||
        result.state !== 'active'
      )
        throw Error()
      setMessage(
        child.name +
          ' já está na assinatura. O perfil, as atividades e as criações continuam os mesmos.',
      )
      if (done) await done()
      router.refresh()
    } catch {
      setError(true)
    } finally {
      lock.current = false
      setBusy(false)
      setRev((v) => v + 1)
    }
  }
  const profiles = data?.profiles ?? []
  const link = profileId ? detail(profileId) : '/minha-familia'
  if (later)
    return (
      <p className="sz-soft p-4">
        Você pode escolher depois em{' '}
        <Link className="sz-link" href="/minha-familia">
          Minha família
        </Link>
        .
      </p>
    )
  if (loading && !message && !error) return <p role="status">Conferindo os acessos do Kids…</p>
  if (data && !profiles.length && !message && !error && !request) return null
  const name = request?.name ?? profiles[0]?.name
  return (
    <section
      className={
        request
          ? 'flex flex-col items-start gap-3'
          : 'sz-card flex flex-col items-start gap-3 p-5 [overflow-wrap:anywhere]'
      }
      data-escolha-kids={request || message ? undefined : true}
      aria-busy={busy}
    >
      {!request && !message ? (
        <h2 className="sz-h3">
          {profiles.length === 1
            ? 'Quer que ' + name + ' continue no Kids?'
            : 'Quem vai continuar no Kids?'}
        </h2>
      ) : null}
      {message ? (
        <p role="status" className="font-bold">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert">
          Não consegui confirmar a mudança. Confira quem já tem acesso antes de tentar outra vez.
        </p>
      ) : null}
      {loading ? (
        <p role="status">Atualizando os acessos…</p>
      ) : data ? (
        <>
          {ends && profiles.length > 0 ? (
            <p>
              Os sete dias terminam em {fimDaSemana(ends)} (horário de Brasília). O perfil e tudo o
              que foi feito continuam guardados.
            </p>
          ) : null}
          {data.covered.length && !request ? (
            <p>Na assinatura agora: {data.covered.map((c) => c.name).join(', ')}.</p>
          ) : null}
          {request && !profiles.length ? (
            <p>
              Este perfil já está na assinatura. Confira se há outra permissão ou etapa para
              concluir.
            </p>
          ) : (
            <p>
              {data.free === 0
                ? 'Todos os lugares da assinatura estão em uso. Confira quem já tem acesso.'
                : data.free === 1
                  ? 'Sua assinatura tem espaço para mais uma criança.'
                  : 'Sua assinatura tem espaço para mais ' + data.free + ' crianças.'}
            </p>
          )}
          {data.plan && profiles.length > 0 ? (
            <>
              <p>Você pode usar o mesmo perfil sem pagar nada a mais.</p>
              <div className="flex flex-wrap gap-3">
                {profiles.map((child) => (
                  <button
                    key={child.id}
                    type="button"
                    disabled={busy}
                    className="sz-btn max-w-full whitespace-normal [overflow-wrap:anywhere]"
                    onClick={() => void add({ ...child, name: request?.name ?? child.name })}
                  >
                    {request ? 'Incluir ' + name + ' no Kids' : 'Manter ' + child.name + ' no Kids'}
                  </button>
                ))}
                {home ? (
                  <button
                    type="button"
                    disabled={busy}
                    className="sz-btn-outline"
                    onClick={() => setLater(true)}
                  >
                    Decidir depois
                  </button>
                ) : null}
              </div>
            </>
          ) : null}
          {(!data.plan || request) && profiles.length ? (
            <Link className="sz-link" href={detail(profiles[0]!.id)}>
              Conferir os acessos de {name}
            </Link>
          ) : null}
        </>
      ) : (
        <>
          <p>
            {data === null
              ? 'Não consegui conferir os acessos agora.'
              : request
                ? 'Confira o que está disponível para este perfil e até quando.'
                : 'Confira os acessos de cada criança para escolher como continuar.'}
          </p>
          {data === null ? (
            <button type="button" className="sz-link" onClick={() => setRev((n) => n + 1)}>
              Tentar de novo
            </button>
          ) : null}
          <Link className="sz-link" href={request || home ? link : '/conta/compras#compras-vagas'}>
            {request
              ? 'Ver acessos de ' + name
              : home
                ? 'Abrir Minha família'
                : 'Ver acessos em Compras'}
          </Link>
        </>
      )}
    </section>
  )
}

export function PedidosKids({
  profile,
  compact = false,
  inbox = false,
}: {
  profile?: string
  compact?: boolean
  inbox?: boolean
}) {
  const viewer = useContext(Viewer)
  return viewer ? (
    <PedidosDaConta
      key={viewer}
      viewer={viewer}
      profile={profile}
      compact={compact}
      inbox={inbox}
    />
  ) : null
}

function PedidosDaConta({
  viewer,
  profile,
  compact,
  inbox,
}: {
  viewer: string
  profile?: string
  compact: boolean
  inbox: boolean
}) {
  const writing = useRef(false)
  const [result, setResult] = useState<Inbox>()
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false),
    [notice, setNotice] = useState('')
  const [retry, setRetry] = useState(0)
  const [deferred, setDeferred] = useState<string[]>([])
  const serial = useRef(0)
  useEffect(() => {
    let reading = false
    const control = new AbortController()
    async function refresh() {
      // Uma troca rápida de aba pode coincidir com o relógio. Não duplicar a consulta.
      if (document.hidden || reading || writing.current) return
      reading = true
      const n = ++serial.current
      try {
        const r = await sessionFetch(base, { cache: 'no-store', signal: control.signal })
        if (!r.ok) throw Error()
        const value = await r.json()
        if (value?.viewer !== viewer || !Array.isArray(value.items)) throw Error()
        if (!control.signal.aborted && n === serial.current) {
          setResult(value)
          setError(false)
        }
      } catch {
        if (!control.signal.aborted && n === serial.current) {
          setResult(undefined)
          setError(true)
        }
      } finally {
        reading = false
      }
    }
    void refresh()
    const timer = setInterval(refresh, 45000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      control.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [retry, viewer])
  async function decide(id: string, decision: 'checked' | 'later') {
    if (!result || writing.current || result.viewer !== viewer) return
    writing.current = true
    ++serial.current
    setBusy(true)
    setNotice('')
    try {
      const r = await sessionFetch(base, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-sz-viewer': result.viewer },
        body: JSON.stringify({ id, decision }),
      })
      if (!r.ok) throw Error()
      // O POST já devolve a caixa atualizada. Só uma falha exige reconciliação imediata.
      const next = await r.json()
      if (next?.viewer !== viewer || !Array.isArray(next.items)) throw Error()
      setResult(next)
      setError(false)
      setNotice(
        decision === 'later'
          ? 'Pedido encerrado. Você pode rever os acessos em Minha família.'
          : 'Pedido conferido. A criança já pode tentar abrir de novo.',
      )
    } catch {
      setRetry((n) => n + 1)
      setNotice('Não consegui confirmar. Confira o pedido em Recados.')
    } finally {
      writing.current = false
      setBusy(false)
    }
  }
  const list =
    (result?.viewer === viewer ? result?.items : undefined)?.filter(
      (i) => (!profile || i.profileId === profile) && !deferred.includes(i.id),
    ) ?? []
  if (!list.length && !notice && (!error || !inbox)) return null
  return (
    <div className="flex flex-col gap-3 [overflow-wrap:anywhere]" id="pedidos-kids">
      {notice ? (
        <p className="sz-soft p-4" role="status">
          {notice}
        </p>
      ) : null}
      {error && inbox ? (
        <p role="alert">
          Não consegui consultar os pedidos do Kids.{' '}
          <button type="button" className="sz-link" onClick={() => setRetry((v) => v + 1)}>
            Tentar de novo
          </button>
        </p>
      ) : null}
      {list.map((item) => (
        <section key={item.id} className="sz-card flex flex-col items-start gap-3 p-5">
          <p className="sz-kicker">Pedido do Kids</p>
          <h2 className="sz-h3">
            {item.name} quer {accessTopics[item.topic]}
          </h2>
          {compact ? (
            <Link className="sz-btn" href="/recados#pedidos-kids">
              Ver pedido em Recados
            </Link>
          ) : (
            <>
              <EscolhaKids request={item} done={() => decide(item.id, 'checked')} />
              <p className="text-sm text-muted-foreground">
                “Já conferi” encerra o pedido sem mudar o acesso. Se escolher “Agora não”, o Kids
                aguarda sete dias para aceitar outro pedido de acesso deste perfil.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  className="sz-btn-outline"
                  type="button"
                  disabled={busy}
                  onClick={() => void decide(item.id, 'checked')}
                >
                  Já conferi
                </button>
                <button
                  className="sz-link"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setDeferred((v) => [...v, item.id])
                    setNotice('O pedido continua em Recados para você decidir depois.')
                  }}
                >
                  Decidir depois
                </button>
                <button
                  className="sz-link"
                  type="button"
                  disabled={busy}
                  onClick={() => void decide(item.id, 'later')}
                >
                  Agora não
                </button>
              </div>
            </>
          )}
        </section>
      ))}
    </div>
  )
}
