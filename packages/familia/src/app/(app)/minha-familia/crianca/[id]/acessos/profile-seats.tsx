'use client'

import type { GrantSource, ResourceRef } from '@sistemazero/core/access-rights'
import {
  type FamilyProfileAllocationChoice,
  type FamilyProfileAllocationPageSchema,
  FamilyProfileAllocationReceiptSchema,
  type FamilyProfileAllocationRelease,
  type FamilyProfileSourceView,
} from '@sistemazero/core/profile-admission'
import type { FamilyProfileCreationFamily } from '@sistemazero/core/profile-admission/families'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { useTrialSeat } from '@/components/familia/home/trial-source'
import { apiGet, apiSend } from '@/lib/api'
import { readAllocations } from '@/lib/kids-seats'
import { assinaturaDaFamilia } from '@/lib/vagas-do-pacote'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '../../../_components/parent-actions'
import { ParentShell } from '../../../_components/parent-shell'
import { ParentPageTitle, ParentSection } from '../../../_components/parent-ui'
import { collectCreationFamilies } from '../../../criancas/nova/family-profile-recovery'
import { collectFamilyProfileSources } from '../../../criancas/nova/family-profile-sources'
import { childHref } from '../../../parent-routes'

type Allocation = ReturnType<typeof FamilyProfileAllocationPageSchema.parse>['allocations'][number]
type Command =
  | { kind: 'allocate'; value: FamilyProfileAllocationChoice }
  | { kind: 'release'; value: FamilyProfileAllocationRelease }
const keyOf = (source: GrantSource) => `${source.kind}:${source.id}`
const SOURCE_NAMES: Record<GrantSource['kind'], string> = {
  purchase: 'Compra da família',
  scholarship: 'Bolsa',
  manual: 'Liberação da equipe',
  legacy: 'Acesso anterior',
  work_continuity: 'Continuidade',
  institution_contract: 'Contrato escolar',
  institution_link: 'Vínculo escolar',
}
const TOOL_NAMES = { studio: 'Estúdio', pinta: 'Pinta', pensa: 'Pensa', molda: 'Molda' }
function resourceName(resource: ResourceRef, source: FamilyProfileSourceView) {
  if (resource.kind === 'free_tool') return TOOL_NAMES[resource.tool]
  if (resource.kind === 'journey')
    return resource.audience === 'kids' ? 'Trilhas da criança' : 'Trilhas do adulto'
  if (resource.kind === 'course')
    return (
      source.courseTitles?.find((course) => course.courseId === resource.courseId)?.title ??
      'Curso com título indisponível'
    )
  if (resource.kind === 'activity_library') return 'Biblioteca de atividades'
  if (resource.kind === 'community') return 'Comunidade'
  return 'Atividades e recursos incluídos'
}

/** The directory is informational; every write rechecks management, guardianship and capacity. */
export function ProfileSeats({
  profileId,
  parentName,
  label,
}: {
  profileId: string
  parentName?: string
  label: string
}) {
  const trial = useTrialSeat()
  const trialId = trial?.sourceId
  const [families, setFamilies] = useState<FamilyProfileCreationFamily[] | null>(null)
  const [familyId, setFamilyId] = useState('')
  const [sources, setSources] = useState<FamilyProfileSourceView[]>([])
  const [allocations, setAllocations] = useState<Allocation[]>([])
  const [selected, setSelected] = useState('')
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [busy, setBusy] = useState(false),
    [pending, setPending] = useState<Command | null>(null)
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const [message, setMessage] = useState(''),
    [revision, setRevision] = useState(0)
  const sending = useRef(false),
    selectId = useId()
  useEffect(() => {
    const controller = new AbortController()
    collectCreationFamilies(
      (cursor) =>
        apiGet<unknown>(
          `/api/familia/familias/criacao${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
          undefined,
          { signal: controller.signal },
        ),
      controller.signal,
    )
      .then((items) => {
        if (controller.signal.aborted) return
        setFamilies(items)
        setFamilyId(items.length === 1 ? (items[0]?.familyId ?? '') : '')
        setState('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setState('error')
      })
    return () => controller.abort()
  }, [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: A confirmed command or explicit retry must reload the inventory even when its identifiers are unchanged.
  useEffect(() => {
    if (!familyId) return
    const controller = new AbortController(),
      signal = controller.signal
    setState('loading')
    setSources([])
    setAllocations([])
    setSelected('')
    setConfirmation(null)
    Promise.all([
      collectFamilyProfileSources(
        familyId,
        (cursor) =>
          apiGet<unknown>(
            `/api/familia/familias/${familyId}/fontes${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
            undefined,
            { signal },
          ),
        signal,
      ),
      readAllocations(familyId, profileId, signal),
    ])
      .then(([available, assigned]) => {
        if (signal.aborted) return
        setSources(available)
        setAllocations(assigned)
        setState('ready')
      })
      .catch(() => {
        if (!signal.aborted) setState('error')
      })
    return () => controller.abort()
  }, [familyId, profileId, revision])

  async function send(command: Command) {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setPending(command)
    setMessage('')
    try {
      const result = FamilyProfileAllocationReceiptSchema.parse(
        await apiSend<unknown>(
          `/api/familia/familias/${familyId}/vagas${command.kind === 'release' ? '/liberar' : ''}`,
          'POST',
          command.value,
        ),
      )
      const expectedId =
        command.kind === 'allocate' ? command.value.operationId : command.value.allocationId
      if (
        result.operationId !== command.value.operationId ||
        result.allocationId !== expectedId ||
        result.state !== (command.kind === 'allocate' ? 'active' : 'ended')
      )
        throw new Error('Resposta inconsistente.')
      setPending(null)
      setConfirmation(null)
      setState('loading')
      setMessage(
        command.kind === 'allocate'
          ? 'Acesso confirmado. Atualizando a lista.'
          : 'Acesso retirado. O perfil e as criações continuam guardados.',
      )
      setRevision((value) => value + 1)
    } catch (error) {
      const status =
        typeof error === 'object' && error !== null && 'status' in error ? error.status : undefined
      if (typeof status === 'number' && status >= 400 && status < 500 && status !== 408) {
        setPending(null)
        setConfirmation(null)
        setState('loading')
        setRevision((value) => value + 1)
        setMessage(
          status === 409
            ? 'A vaga ou a fonte mudou. Confira a lista atual antes de tentar novamente.'
            : 'A alteração não foi autorizada. Confira seu acesso à família e à criança.',
        )
      } else
        setMessage(
          'Não foi possível confirmar a alteração. Use “Conferir o mesmo pedido” para tentar novamente sem duplicá-lo.',
        )
    } finally {
      sending.current = false
      setBusy(false)
    }
  }
  const disabled = state !== 'ready' || busy || pending !== null
  return (
    <ParentShell active="familia" activeChildId={profileId} parentName={parentName}>
      <Link href={childHref(profileId)} className={SECONDARY_ACTION}>
        Voltar para {label}
      </Link>
      <ParentPageTitle
        title={`Acessos de ${label}`}
        text="Veja o que a criança pode usar no Kids e até quando."
      />
      <p className="sz-card p-5 text-sm">
        O perfil guarda as atividades e criações. Para usar o Kids, a criança precisa de um acesso
        ativo. Autorizar o aparelho é uma etapa separada.
      </p>
      {message && (
        <p role="status" className="sz-card p-5">
          {message}
        </p>
      )}
      {families && families.length === 0 && (
        <p>Você não tem uma família disponível para gerenciar vagas.</p>
      )}
      {families && families.length > 0 && (
        <div className="flex max-w-xl flex-col gap-2">
          <label htmlFor={selectId} className="font-bold">
            Quem oferece o acesso
          </label>
          <select
            id={selectId}
            value={familyId}
            disabled={busy || pending !== null}
            className="min-h-11 rounded-xl border bg-card px-3"
            onChange={(event) => {
              setFamilyId(event.target.value)
              setMessage('')
            }}
          >
            <option value="">Escolher família</option>
            {families.map((family) => (
              <option key={family.familyId} value={family.familyId}>
                {family.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {state === 'loading' && <p role="status">Conferindo os acessos…</p>}
      {state === 'error' && (
        <div role="alert" className="sz-card flex flex-col items-start gap-3 p-5">
          <p>
            Não foi possível consultar as vagas. Nenhuma lista parcial será usada para alterar o
            acesso.
          </p>
          <button
            type="button"
            className={SECONDARY_ACTION}
            onClick={() => {
              if (!families) window.location.reload()
              else setRevision((value) => value + 1)
            }}
          >
            Tentar de novo
          </button>
        </div>
      )}
      {pending && !busy && (
        <button type="button" className={PRIMARY_ACTION} onClick={() => void send(pending)}>
          Conferir o mesmo pedido
        </button>
      )}
      {familyId && state === 'ready' && (
        <>
          <ParentSection title="Como este perfil entra no Kids">
            {trialId &&
            allocations.some((a) => a.source.id === trialId) &&
            allocations.some(
              (a) =>
                a.source.kind === 'purchase' &&
                sources.some(
                  (s) =>
                    s.source.id === a.source.id &&
                    s.resources.some(
                      (r) => r.kind === 'digital_catalog' && r.audience === 'family',
                    ),
                ),
            ) ? (
              <p className="sz-soft p-3">
                {label} já está na assinatura. Enquanto os sete dias estiverem ativos, os dois
                acessos aparecem aqui. Apenas um lugar da assinatura está em uso por este perfil.
              </p>
            ) : null}
            {trialId && allocations.some((a) => a.source.id === trialId) ? (
              <p>
                O acesso dos sete dias termina sozinho. Você pode manter o mesmo perfil, com suas
                atividades e criações.
              </p>
            ) : null}
            {trial?.state === 'converted' &&
            allocations.some((a) => a.source.id === trialId) &&
            !allocations.some((a) => a.source.kind === 'purchase') ? (
              <p className="sz-soft p-3">
                Para continuar depois dos sete dias, escolha o acesso da assinatura e confirme
                abaixo. Você não paga nada a mais.
              </p>
            ) : null}
            {allocations.length === 0 && (
              <p>Este perfil ainda não usa nenhum acesso desta família.</p>
            )}
            {allocations.map((item) => (
              <div key={item.id} className="sz-card flex flex-col items-start gap-3 p-5">
                <h3 className="font-bold">
                  {item.source.kind === 'manual' && item.source.id === trialId
                    ? '7 dias gratuitos'
                    : assinaturaDaFamilia(
                          sources.find((s) => keyOf(s.source) === keyOf(item.source)),
                        )
                      ? 'Assinatura da família'
                      : SOURCE_NAMES[item.source.kind]}{' '}
                </h3>
                {confirmation === item.id ? (
                  <>
                    <p>
                      Ao retirar este acesso, a vaga fica livre para outra criança. As criações e o
                      progresso ficam guardados. Se a criança tiver outra vaga, ela ainda poderá
                      usá-la.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        className={PRIMARY_ACTION}
                        disabled={disabled}
                        onClick={() =>
                          void send({
                            kind: 'release',
                            value: {
                              operationId: crypto.randomUUID(),
                              allocationId: item.id,
                              expectedVersion: item.version,
                            },
                          })
                        }
                      >
                        Confirmar retirada
                      </button>
                      <button
                        type="button"
                        className={SECONDARY_ACTION}
                        disabled={disabled}
                        onClick={() => setConfirmation(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    className={SECONDARY_ACTION}
                    disabled={disabled}
                    onClick={() => setConfirmation(item.id)}
                  >
                    Retirar este acesso
                  </button>
                )}
              </div>
            ))}
          </ParentSection>
          <ParentSection title="Usar um acesso da família">
            <fieldset disabled={disabled} className="flex flex-col gap-3">
              <legend className="mb-3 text-sm">
                Escolha o acesso que quer usar e confirme abaixo.
              </legend>
              {sources.length === 0 && <p>Sua família ainda não tem vagas disponíveis.</p>}
              {sources.map((item, index) => {
                const free = Math.max(0, item.profileCapacity - item.allocated)
                const assigned = allocations.some((row) => keyOf(row.source) === keyOf(item.source))
                const titlesUnavailable = item.resources.some(
                  (ref) =>
                    ref.kind === 'course' &&
                    !item.courseTitles?.some((course) => course.courseId === ref.courseId),
                )
                return (
                  <label key={keyOf(item.source)} className="sz-card flex items-start gap-3 p-5">
                    <input
                      type="radio"
                      name="source"
                      value={keyOf(item.source)}
                      checked={selected === keyOf(item.source)}
                      disabled={free === 0 || assigned || titlesUnavailable}
                      onChange={(event) => setSelected(event.target.value)}
                      className="mt-1"
                    />
                    <span className="flex flex-col gap-2">
                      <span className="font-bold">
                        {item.source.kind === 'manual' && item.source.id === trialId
                          ? '7 dias gratuitos'
                          : assinaturaDaFamilia(item)
                            ? 'Assinatura da família'
                            : SOURCE_NAMES[item.source.kind]}{' '}
                        {sources.length > 1 ? '· opção ' + (index + 1) : null}
                      </span>
                      <span>
                        {[...new Set(item.resources.map((ref) => resourceName(ref, item)))].join(
                          ' · ',
                        )}
                      </span>
                      {titlesUnavailable && (
                        <span className="text-sm">
                          Não foi possível identificar o curso. Atualize a lista antes de escolher
                          esta opção.
                        </span>
                      )}
                      <span className="text-muted-foreground text-sm">
                        {assigned
                          ? 'Este perfil já usa este acesso'
                          : free === 0
                            ? 'Todos os lugares estão em uso'
                            : free === 1
                              ? 'Há espaço para mais uma criança'
                              : `Há espaço para mais ${free} crianças`}
                        {item.endsAt
                          ? ` · até ${new Date(item.endsAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
                          : ''}
                      </span>
                    </span>
                  </label>
                )
              })}
            </fieldset>
            <button
              type="button"
              className={`${PRIMARY_ACTION} self-start`}
              disabled={disabled || !selected}
              onClick={() => {
                const source = sources.find((item) => keyOf(item.source) === selected)?.source
                if (source)
                  void send({
                    kind: 'allocate',
                    value: { operationId: crypto.randomUUID(), profileId, source },
                  })
              }}
            >
              Confirmar acesso de {label}
            </button>
            <p className="text-muted-foreground text-sm">
              Você só usa um acesso que já tem. Seu plano continua igual e não há cobrança extra.
            </p>
          </ParentSection>
        </>
      )}
    </ParentShell>
  )
}
