'use client'

import {
  FamilyAdmissionViewSchema,
  FamilyProfilePreparationSchema,
} from '@sistemazero/core/profile-admission'
import {
  FamilyProfileRequestAcknowledgementSchema,
  type FamilyProfileRequestReference,
  type FamilyProfileRequestResolution,
  FamilyProfileRequestResolutionSchema,
} from '@sistemazero/core/profile-admission/requests'
import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useConfirmarQueEVoce } from '@/components/familia/confirmar/confirmar-dialogo'
import { apiGet, apiSend } from '@/lib/api'
import { confirmarHref } from '@/lib/confirmar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { SECONDARY_ACTION } from '../../_components/parent-actions'
import { childHref, PARENT_SUPPORT_HREF } from '../../parent-routes'
import { GuardianFeedback, guardianErrorCode } from '../../responsaveis/guardian-ui'
import {
  CartaoDaNovaCrianca,
  FamilyProfileWorkspace,
  MolduraDaNovaCrianca,
  type ProfileCommand,
} from './family-profile-creation-client'
import {
  claimProfileRequest,
  groupRecoveredProfiles,
  profileRequestJournal,
  type RecoveredProfile,
  recoverProfileRequests,
  requestKey,
} from './family-profile-recovery'

const requestPath = (ref: FamilyProfileRequestReference) =>
  `/api/familia/profile-requests/${ref.kind}/${ref.requestId}`
const commandRef = (input: ProfileCommand): FamilyProfileRequestReference => ({
  kind: input.kind,
  requestId: input.command.requestId,
})
type View =
  | { kind: 'loading' }
  | { kind: 'error'; code: string }
  | { kind: 'workspace'; profile: RecoveredProfile | null }
  | { kind: 'choose'; profiles: RecoveredProfile[] }
  | { kind: 'resolve'; result: FamilyProfileRequestResolution }

/** The reference outlives the form; only a server receipt or fenced negative resolution unlocks it. */
export function FamilyProfileCreationClient({ parentId }: { parentId: string }) {
  const [view, setView] = useState<View>({ kind: 'loading' }),
    [error, setError] = useState<string | null>(null),
    frozen = useRef<ProfileCommand | null>(null),
    active = useRef<AbortController | null>(null),
    busy = useRef(false)
  // Mesa da família, lote 7: o "Confirme que é você" abre por cima; o link é a reserva sem JS.
  const loginHref = confirmarHref(FAMILIA_ROUTES.novaCrianca, 'cadastrar-crianca')
  const confirmar = useConfirmarQueEVoce()
  const journal = useCallback(
    () => profileRequestJournal(window.localStorage, parentId),
    [parentId],
  )

  const recover = useCallback(
    async (signal: AbortSignal) => {
      const local = journal(),
        results = await recoverProfileRequests({
          local: local.read(),
          signal,
          list: (kind, cursor) =>
            apiGet<unknown>(
              `/api/familia/profile-requests?kind=${kind}${cursor ? `&cursor=${cursor}` : ''}`,
              undefined,
              { signal },
            ),
          read: (ref) => apiGet<unknown>(requestPath(ref), undefined, { signal }),
        })
      signal.throwIfAborted()
      for (const result of results) {
        if (result.state === 'closed_without_effect') local.forget(result)
        else local.remember({ kind: result.kind, requestId: result.requestId })
      }
      const unresolved = results.find(
        (item) => item.state === 'not_observed' || item.state === 'recorded_unavailable',
      )
      if (unresolved) {
        setView({ kind: 'resolve', result: unresolved })
        return
      }
      const profiles = groupRecoveredProfiles(results)
      setView(
        profiles.length > 1
          ? { kind: 'choose', profiles }
          : { kind: 'workspace', profile: profiles[0] ?? null },
      )
    },
    [journal],
  )

  const run = useCallback(async (action: (signal: AbortSignal) => Promise<void>) => {
    if (busy.current) return
    busy.current = true
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setError(null)
    setView({ kind: 'loading' })
    try {
      await action(controller.signal)
    } catch (cause) {
      if (!controller.signal.aborted) setView({ kind: 'error', code: guardianErrorCode(cause) })
    } finally {
      if (active.current === controller) busy.current = false
    }
  }, [])

  useEffect(() => {
    void run(recover)
    return () => {
      active.current?.abort()
      busy.current = false
    }
  }, [recover, run])

  async function execute(input: ProfileCommand) {
    await run(async (signal) => {
      const local = journal()
      const ref = commandRef(input)
      if (!navigator.locks) throw { code: 'PROFILE_REQUEST_COORDINATION_UNAVAILABLE' }
      // O localStorage de outra aba pode demorar a observar o registro. Mantenha
      // a exclusão até a resposta do POST, inclusive se o recibo se perder.
      await claimProfileRequest({
        journal: local,
        ref,
        allowed: view.kind === 'workspace' ? (view.profile?.requests ?? []) : [],
        exclusive: async (work) =>
          navigator.locks.request(`sz:profile-requests:${parentId}`, { signal }, async () => {
            signal.throwIfAborted()
            if (!work()) return false
            await sendCommand(input, ref, signal)
            return true
          }),
      })
      signal.throwIfAborted()
      await recover(signal)
    })
  }

  async function sendCommand(
    input: ProfileCommand,
    ref: FamilyProfileRequestReference,
    signal: AbortSignal,
  ) {
    frozen.current = input // Exact body, in memory only; never regenerated for retry.
    try {
      if (input.kind === 'create') {
        const { familyId, ...body } = input.command
        const receipt = FamilyProfilePreparationSchema.parse(
          await apiSend<unknown>(
            `/api/familia/familias/${familyId}/criancas`,
            'POST',
            body,
            undefined,
            { signal },
          ),
        )
        if (receipt.requestId !== ref.requestId || receipt.familyId !== familyId)
          throw new Error('Recibo de outro pedido.')
      } else {
        const { profileId, ...body } = input.command
        const receipt = FamilyAdmissionViewSchema.parse(
          await apiSend<unknown>(
            `/api/familia/children/${profileId}/admissao/trocas`,
            'POST',
            body,
            undefined,
            { signal },
          ),
        )
        if (receipt.profileId !== profileId) throw new Error('Admissão de outro perfil.')
      }
    } catch (cause) {
      if (signal.aborted) return
      // A rejected/lost HTTP response does not prove that the transaction had no effect.
      setError(guardianErrorCode(cause))
    }
  }

  async function acknowledge(ref: FamilyProfileRequestReference, signal: AbortSignal) {
    journal().remember(ref) // Includes server-only recovery and a lost acknowledgement response.
    const receipt = FamilyProfileRequestAcknowledgementSchema.parse(
      await apiSend<unknown>(`${requestPath(ref)}/acknowledgement`, 'POST', {}, undefined, {
        signal,
      }),
    )
    signal.throwIfAborted()
    if (requestKey(receipt) !== requestKey(ref)) throw new Error('Reconhecimento de outro pedido.')
    journal().forget(ref)
    if (frozen.current && requestKey(commandRef(frozen.current)) === requestKey(ref))
      frozen.current = null
  }

  async function close(ref: FamilyProfileRequestReference) {
    await run(async (signal) => {
      const result = FamilyProfileRequestResolutionSchema.parse(
        await apiSend<unknown>(`${requestPath(ref)}/close-if-uncommitted`, 'POST', {}, undefined, {
          signal,
        }),
      )
      signal.throwIfAborted()
      if (requestKey(result) !== requestKey(ref) || result.state === 'not_observed')
        throw new Error('Fechamento não confirmado.')
      if (result.state === 'closed_without_effect') {
        journal().forget(ref)
        if (frozen.current && requestKey(commandRef(frozen.current)) === requestKey(ref))
          frozen.current = null
      }
      await recover(signal)
    })
  }

  async function open(profile: RecoveredProfile, destination = childHref(profile.profileId)) {
    await run(async (signal) => {
      for (const ref of profile.requests) await acknowledge(ref, signal)
      signal.throwIfAborted()
      window.location.assign(destination)
    })
  }

  if (view.kind === 'workspace')
    return (
      <FamilyProfileWorkspace
        parentId={parentId}
        key={view.profile?.profileId ?? 'new'}
        recovered={view.profile}
        onCommand={(input) => void execute(input)}
        onOpen={(profile, destino) => void open(profile, destino)}
        onFinish={(profile) => void open(profile, '/minha-familia/criancas')}
      />
    )

  const unresolved = view.kind === 'resolve' ? view.result : null
  const exact =
    frozen.current &&
    unresolved &&
    requestKey(commandRef(frozen.current)) === requestKey(unresolved)
      ? frozen.current
      : null
  return (
    <MolduraDaNovaCrianca lead="Vamos conferir se há um pedido anterior antes de começar.">
      <GuardianFeedback
        code={view.kind === 'error' ? view.code : error}
        loginHref={loginHref}
        // Confirmado, confere de novo os pedidos (só lê; o pedido guardado continua o mesmo).
        onConfirmar={() => confirmar.pedir({ tipo: 'cadastrar-crianca' }, () => void run(recover))}
      />
      {view.kind === 'loading' ? (
        <p role="status" className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Conferindo seu pedido…
        </p>
      ) : null}
      {view.kind === 'error' ? (
        <CartaoDaNovaCrianca titulo="Precisamos conferir o pedido antes de continuar">
          <p>
            Não foi possível recuperar todas as informações. Não vamos iniciar outro cadastro
            enquanto a situação anterior estiver incerta. Se o navegador bloquear o armazenamento,
            permita seu uso e consulte novamente.
          </p>
          <button
            type="button"
            className={`${SECONDARY_ACTION} self-start`}
            onClick={() => void run(recover)}
          >
            Consultar pedidos novamente
          </button>
        </CartaoDaNovaCrianca>
      ) : null}
      {unresolved ? (
        <CartaoDaNovaCrianca
          titulo={
            unresolved.state === 'not_observed'
              ? 'A resposta do pedido ainda não foi confirmada'
              : 'O pedido foi registrado'
          }
        >
          <p>
            {unresolved.state === 'not_observed'
              ? 'A consulta ainda não encontrou um resultado. Isso pode acontecer se o envio ainda estiver em andamento. Você pode consultar novamente ou encerrar essa tentativa antes de começar outra.'
              : 'Sua conta não tem mais autorização para consultar os detalhes desse perfil. O registro anterior continua preservado; peça ajuda para verificar o vínculo.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={SECONDARY_ACTION} onClick={() => void run(recover)}>
              Consultar pedidos novamente
            </button>
            {exact && unresolved.state === 'not_observed' ? (
              <button
                type="button"
                className={SECONDARY_ACTION}
                onClick={() => void execute(exact)}
              >
                Reenviar o mesmo pedido
              </button>
            ) : null}
            {unresolved.state === 'not_observed' ? (
              <button
                type="button"
                className={SECONDARY_ACTION}
                onClick={() => void close(unresolved)}
              >
                Encerrar esta tentativa com segurança
              </button>
            ) : (
              <button
                type="button"
                className={SECONDARY_ACTION}
                onClick={() =>
                  void run(async (signal) => {
                    await acknowledge(unresolved, signal)
                    await recover(signal)
                  })
                }
              >
                Entendi e conferi este aviso
              </button>
            )}
          </div>
        </CartaoDaNovaCrianca>
      ) : null}
      {view.kind === 'choose' ? (
        <CartaoDaNovaCrianca titulo="Qual pedido você quer acompanhar?">
          <p>
            Encontramos pedidos de mais de uma criança. Escolha o perfil que deseja acompanhar
            agora.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {view.profiles.map((profile) => (
              <li key={profile.profileId}>
                <button
                  type="button"
                  className={`${SECONDARY_ACTION} w-full justify-start`}
                  onClick={() => setView({ kind: 'workspace', profile })}
                >
                  Acompanhar {profile.label}
                </button>
              </li>
            ))}
          </ul>
        </CartaoDaNovaCrianca>
      ) : null}
      {view.kind !== 'loading' ? (
        <Link
          href={PARENT_SUPPORT_HREF}
          prefetch={false}
          className={`${SECONDARY_ACTION} self-start`}
        >
          Pedir ajuda à equipe
        </Link>
      ) : null}
      {confirmar.dialogo}
    </MolduraDaNovaCrianca>
  )
}
