'use client'

import type { GrantSource } from '@sistemazero/core/access-rights'
import {
  type FamilyAdmissionChangeCommand,
  FamilyAdmissionChangeCommandSchema,
  type FamilyAdmissionView,
  type FamilyProfileSources,
  type PrepareFamilyProfileCommand,
  PrepareFamilyProfileCommandSchema,
  type ProfileCreationTerms,
  ProfileCreationTermsSchema,
} from '@sistemazero/core/profile-admission'
import type { FamilyProfileCreationFamily } from '@sistemazero/core/profile-admission/families'
import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { apiGet } from '@/lib/api'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '../../_components/parent-actions'
import { ParentShell } from '../../_components/parent-shell'
import { ParentPageTitle, ParentSection } from '../../_components/parent-ui'
import { childHref, PARENT_SUPPORT_HREF } from '../../parent-routes'
import { GuardianFeedback, guardianErrorCode } from '../../responsaveis/guardian-ui'
import { familyAdmissionGuidance } from './family-admission-guidance'
import { admissionNeedsFollowUp, pollFamilyAdmission } from './family-admission-poll'
import { collectCreationFamilies, type RecoveredProfile } from './family-profile-recovery'
import { collectFamilyProfileSources } from './family-profile-sources'

export type ProfileCommand =
  | { kind: 'create'; command: PrepareFamilyProfileCommand }
  | { kind: 'change'; command: FamilyAdmissionChangeCommand }
type Source = FamilyProfileSources['sources'][number]

const SOURCE_LABELS: Record<GrantSource['kind'], string> = {
  purchase: 'Compra da família',
  scholarship: 'Bolsa do Sistema Zero',
  manual: 'Liberação da equipe',
  legacy: 'Acesso anterior',
  work_continuity: 'Continuidade',
  institution_contract: 'Contrato da instituição',
  institution_link: 'Vínculo da instituição',
}
const STATE_TEXT: Record<FamilyAdmissionView['state'], string> = {
  pending: 'Estamos preparando o acesso. Isso costuma levar poucos segundos.',
  waiting_predecessor: 'Estamos trocando a fonte de acesso. Aguarde um instante.',
  cancelling: 'Estamos liberando a vaga escolhida antes de seguir.',
  needs_action: 'A preparação do acesso precisa da sua atenção.',
  cancelled: 'A criação foi cancelada. O perfil não foi admitido.',
  admitted: 'Pronto! O perfil está admitido e pode entrar.',
}
const sourceKey = (source: GrantSource) => `${source.kind}:${source.id}:${source.version}`
const newId = () => crypto.randomUUID()

function readAvailableSources(familyId: string, signal: AbortSignal) {
  return collectFamilyProfileSources(
    familyId,
    (cursor) =>
      apiGet<FamilyProfileSources>(
        `/api/familia/familias/${familyId}/fontes${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
        undefined,
        { signal },
      ),
    signal,
  )
}

/** Vagas livres e prazo, sem prometer o que a reserva ainda vai conferir. */
function sourceSummary(item: Source) {
  const free = Math.max(0, item.profileCapacity - item.allocated)
  const ends = item.endsAt
    ? ` · até ${new Date(item.endsAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
    : ''
  return `${free} de ${item.profileCapacity} vagas livres${ends}`
}

export function FamilyProfileWorkspace({
  parentName,
  recovered,
  onCommand,
  onOpen,
  onFinish,
}: {
  parentName?: string
  recovered: RecoveredProfile | null
  onCommand: (command: ProfileCommand) => void
  onOpen: (profile: RecoveredProfile) => void
  onFinish: (profile: RecoveredProfile) => void
}) {
  const [families, setFamilies] = useState<FamilyProfileCreationFamily[]>([]),
    [family, setFamily] = useState<FamilyProfileCreationFamily | null>(null),
    [terms, setTerms] = useState<ProfileCreationTerms | null>(null),
    [sources, setSources] = useState<Source[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<string | null>(null),
    [name, setName] = useState(''),
    [nickname, setNickname] = useState(''),
    [birthDate, setBirthDate] = useState(''),
    [source, setSource] = useState<string>(''),
    [acceptResponsibility, setAcceptResponsibility] = useState(false),
    [declareAge, setDeclareAge] = useState(false),
    [admission, setAdmission] = useState<FamilyAdmissionView | null>(null),
    [pollRetry, setPollRetry] = useState(0),
    [loadedFamilyId, setLoadedFamilyId] = useState<string | null>(null),
    [sourcesLoading, setSourcesLoading] = useState(false),
    [sourcesError, setSourcesError] = useState<string | null>(null),
    sourceRequest = useRef<AbortController | null>(null),
    ids = { name: useId(), nickname: useId(), birth: useId(), text: useId() },
    loginHref = `/minha-familia/confirmar?next=${encodeURIComponent('/minha-familia/criancas/nova')}`

  const prepared = recovered
  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true)
    setError(null)
    setSources([])
    try {
      const [available, rawTerms] = await Promise.all([
        collectCreationFamilies(
          (cursor) =>
            apiGet<unknown>(
              `/api/familia/familias/criacao${cursor ? `?cursor=${cursor}` : ''}`,
              undefined,
              { signal },
            ),
          signal,
        ),
        apiGet<unknown>('/api/familia/familias/termos', undefined, { signal }),
      ])
      if (signal.aborted) return
      setFamilies(available)
      setFamily(available.length === 1 ? (available[0] ?? null) : null)
      setTerms(ProfileCreationTermsSchema.parse(rawTerms))
    } catch (cause) {
      if (!signal.aborted) setError(guardianErrorCode(cause))
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [])
  useEffect(() => {
    if (prepared) {
      setLoading(false)
      return
    }
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load, prepared])

  // Acompanha a admissão até um estado em que a família decide ou já pode entrar.
  useEffect(() => {
    if (!prepared || !admissionNeedsFollowUp(admission?.state)) return
    const controller = new AbortController()
    if (pollRetry > 0) setError(null)
    void pollFamilyAdmission({
      profileId: prepared.profileId,
      signal: controller.signal,
      read: (signal) =>
        apiGet<unknown>(`/api/familia/children/${prepared.profileId}/admissao`, undefined, {
          signal,
        }),
      onAdmission: (view) => {
        setAdmission(view)
        setError(null)
      },
      onUnavailable: (cause) => setError(guardianErrorCode(cause)),
    })
    return () => controller.abort()
  }, [prepared, admission?.state, pollRetry])

  const refreshSources = useCallback(async (familyId: string) => {
    sourceRequest.current?.abort()
    const controller = new AbortController()
    sourceRequest.current = controller
    setLoadedFamilyId(null)
    setSourcesLoading(true)
    setSourcesError(null)
    setSources([])
    setSource('')
    try {
      const available = await readAvailableSources(familyId, controller.signal)
      if (!controller.signal.aborted) {
        setSources(available)
        setLoadedFamilyId(familyId)
      }
    } catch (cause) {
      if (!controller.signal.aborted) setSourcesError(guardianErrorCode(cause))
    } finally {
      if (!controller.signal.aborted) setSourcesLoading(false)
    }
  }, [])
  const guidance = familyAdmissionGuidance(admission?.failureCode ?? null)
  useEffect(() => {
    setSource('')
    if (!family || prepared) return
    void refreshSources(family.familyId)
    return () => sourceRequest.current?.abort()
  }, [family, prepared, refreshSources])
  useEffect(() => {
    if (!prepared || admission?.state !== 'needs_action' || !guidance.canChooseSource) return
    void refreshSources(prepared.familyId)
    return () => sourceRequest.current?.abort()
  }, [prepared, admission?.state, guidance.canChooseSource, refreshSources])

  async function submit() {
    if (!family || !terms?.guardianship || !terms.ageDeclaration) return
    const chosen = sources.find((item) => sourceKey(item.source) === source)
    if (!chosen) return
    setError(null)
    try {
      onCommand({
        kind: 'create',
        command: PrepareFamilyProfileCommandSchema.parse({
          requestId: newId(),
          familyId: family.familyId,
          expectedFamilyVersion: family.version,
          source: chosen.source,
          child: { name: name.trim(), publicNickname: nickname.trim(), birthDate },
          declaration: {
            policyId: terms.guardianship.id,
            policyVersion: terms.guardianship.policyVersion,
            textVersion: terms.guardianship.textVersion,
            reviewedBodySha256: terms.guardianship.bodySha256,
            confirmation: 'i_accept_responsibility_for_this_child',
          },
          ageDeclaration: {
            policyId: terms.ageDeclaration.policyId,
            policyVersion: terms.ageDeclaration.policyVersion,
            methodRef: terms.ageDeclaration.methodRef,
            reviewedBodySha256: terms.ageDeclaration.bodySha256,
            confirmation: 'i_declare_birth_date_for_this_child',
          },
        }),
      })
    } catch (cause) {
      setError(guardianErrorCode(cause))
    }
  }

  async function replaceSource(next: Source) {
    if (!prepared || !admission) return
    setError(null)
    try {
      onCommand({
        kind: 'change',
        command: FamilyAdmissionChangeCommandSchema.parse({
          requestId: newId(),
          profileId: prepared.profileId,
          expectedAttemptId: admission.attemptId,
          expectedVersion: admission.version,
          action: 'replace_source',
          source: next.source,
        }),
      })
    } catch (cause) {
      setError(guardianErrorCode(cause))
    }
  }

  const ready =
    Boolean(family && terms?.guardianship && terms.ageDeclaration) &&
    name.trim().length >= 3 &&
    nickname.trim().length >= 2 &&
    Boolean(birthDate) &&
    sources.some(
      (item) => sourceKey(item.source) === source && item.allocated < item.profileCapacity,
    ) &&
    !sourcesLoading &&
    !sourcesError &&
    acceptResponsibility &&
    declareAge

  return (
    <ParentShell active="familia" parentName={parentName}>
      <ParentPageTitle
        title="Adicionar uma criança"
        text="Escolha de onde vem o acesso, confirme a responsabilidade e acompanhe a liberação do perfil."
        action={
          <Link href="/minha-familia/criancas" className={SECONDARY_ACTION}>
            Voltar para a Família
          </Link>
        }
      />
      <GuardianFeedback code={error} loginHref={loginHref} />
      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Abrindo…
        </p>
      ) : prepared ? (
        <ParentSection title={`Perfil de ${prepared.label}`}>
          <p role="status" aria-live="polite" className="text-[1.0625rem]">
            {admission?.state === 'needs_action'
              ? guidance.message
              : admission
                ? STATE_TEXT[admission.state]
                : STATE_TEXT.pending}
          </p>
          {error && admissionNeedsFollowUp(admission?.state) ? (
            <button
              type="button"
              className={SECONDARY_ACTION}
              onClick={() => setPollRetry((value) => value + 1)}
            >
              Consultar o acesso novamente
            </button>
          ) : null}
          {admission?.state === 'needs_action' && guidance.canChooseSource ? (
            <>
              <button
                type="button"
                className={SECONDARY_ACTION}
                disabled={sourcesLoading}
                onClick={() => void refreshSources(prepared.familyId)}
              >
                {sourcesLoading ? 'Atualizando os acessos…' : 'Atualizar acessos disponíveis'}
              </button>
              <GuardianFeedback code={sourcesError} loginHref={loginHref} />
              <ul className="flex flex-col gap-2">
                {sources.map((item) => (
                  <li key={sourceKey(item.source)}>
                    {/* O rótulo da fonte é longo: quebra a linha no celular (390 px). */}
                    <button
                      type="button"
                      className={`${SECONDARY_ACTION} whitespace-normal py-2`}
                      disabled={sourcesLoading}
                      onClick={() => void replaceSource(item)}
                    >
                      {item.source.kind === admission.source.kind &&
                      item.source.id === admission.source.id
                        ? 'Tentar novamente com '
                        : 'Usar '}
                      {SOURCE_LABELS[item.source.kind]} ({sourceSummary(item)})
                    </button>
                  </li>
                ))}
              </ul>
              {!sourcesLoading && !sourcesError && sources.length === 0 ? (
                <p>
                  Nenhum acesso disponível foi encontrado. Você pode atualizar novamente ou pedir
                  ajuda.
                </p>
              ) : null}
            </>
          ) : null}
          {admission?.state === 'needs_action' ? (
            <Link href={PARENT_SUPPORT_HREF} className={SECONDARY_ACTION}>
              Pedir ajuda à equipe
            </Link>
          ) : null}
          {admission?.state === 'admitted' ? (
            <Link
              href={childHref(prepared.profileId)}
              className={`${PRIMARY_ACTION} self-start`}
              onClick={(event) => {
                event.preventDefault()
                onOpen(prepared)
              }}
            >
              Abrir a página da criança
            </Link>
          ) : null}
          {admission?.state === 'cancelled' ? (
            <>
              <p>
                O perfil já foi registrado. Confira a Família antes de decidir como regularizar seu
                acesso; não é necessário cadastrar a mesma criança novamente.
              </p>
              <button
                type="button"
                className={`${SECONDARY_ACTION} self-start`}
                onClick={() => onFinish(prepared)}
              >
                Conferi o cancelamento; voltar para a Família
              </button>
            </>
          ) : null}
        </ParentSection>
      ) : error && !terms ? (
        <ParentSection title="Não foi possível consultar as famílias">
          <button
            type="button"
            className={`${SECONDARY_ACTION} self-start`}
            onClick={() => window.location.reload()}
          >
            Consultar novamente
          </button>
        </ParentSection>
      ) : families.length === 0 ? (
        <ParentSection title="Nenhuma família disponível para este cadastro">
          <p className="text-muted-foreground">
            Sua conta precisa ter permissão de administrar a família. Um vínculo apenas financeiro
            não permite criar perfis. Peça ajuda para conferir seus vínculos.
          </p>
          <Link href={PARENT_SUPPORT_HREF} className={SECONDARY_ACTION}>
            Pedir ajuda à equipe
          </Link>
        </ParentSection>
      ) : !terms?.guardianship || !terms.ageDeclaration ? (
        <ParentSection title="Ainda não disponível">
          <p className="text-muted-foreground">
            A criação de perfil por fonte ainda não foi aberta pela equipe. Tente mais tarde.
          </p>
        </ParentSection>
      ) : (
        <form
          className="flex max-w-2xl flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          {families.length > 1 ? (
            <ParentSection title="Qual família vai administrar o perfil?">
              <fieldset className="flex flex-col gap-3">
                <legend className="sr-only">Família responsável pelo novo perfil</legend>
                {families.map((item) => (
                  <label
                    key={item.familyId}
                    className="flex items-start gap-3 rounded-2xl border bg-card p-4 text-sm"
                  >
                    <input
                      type="radio"
                      name="familia"
                      className="mt-1 size-4"
                      checked={family?.familyId === item.familyId}
                      onChange={() => setFamily(item)}
                    />
                    <span>
                      <span className="block font-semibold">{item.label}</span>
                      <span className="text-muted-foreground">
                        Criada em{' '}
                        {new Date(item.createdAt).toLocaleString('pt-BR', {
                          timeZone: 'America/Sao_Paulo',
                        })}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
            </ParentSection>
          ) : null}
          <ParentSection title="A criança">
            <label htmlFor={ids.name} className="flex flex-col gap-1 text-sm font-semibold">
              Nome completo (só a família e o certificado veem)
              <input
                id={ids.name}
                className="h-11 rounded-xl border bg-background px-3 text-base font-normal"
                value={name}
                maxLength={60}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
            <label htmlFor={ids.nickname} className="flex flex-col gap-1 text-sm font-semibold">
              Apelido (o que aparece para os colegas)
              <input
                id={ids.nickname}
                className="h-11 rounded-xl border bg-background px-3 text-base font-normal"
                value={nickname}
                maxLength={40}
                onChange={(event) => setNickname(event.target.value)}
                required
              />
            </label>
            <label htmlFor={ids.birth} className="flex flex-col gap-1 text-sm font-semibold">
              Data de nascimento
              <input
                id={ids.birth}
                type="date"
                className="h-11 rounded-xl border bg-background px-3 text-base font-normal"
                value={birthDate}
                onChange={(event) => setBirthDate(event.target.value)}
                required
              />
            </label>
          </ParentSection>
          <ParentSection title="De onde vem o acesso">
            <GuardianFeedback code={sourcesError} loginHref={loginHref} />
            {family ? (
              <button
                type="button"
                className={SECONDARY_ACTION}
                disabled={sourcesLoading}
                onClick={() => void refreshSources(family.familyId)}
              >
                {sourcesLoading ? 'Atualizando os acessos…' : 'Atualizar acessos disponíveis'}
              </button>
            ) : (
              <p>Escolha a família acima para consultar seus acessos.</p>
            )}
            {sources.length ? (
              <fieldset className="flex flex-col gap-2">
                <legend className="sr-only">Fonte de acesso</legend>
                {sources.map((item) => {
                  const key = sourceKey(item.source),
                    full = item.allocated >= item.profileCapacity
                  return (
                    <label
                      key={key}
                      className="flex items-start gap-3 rounded-2xl border bg-card p-4 text-sm"
                    >
                      <input
                        type="radio"
                        name="fonte"
                        value={key}
                        checked={source === key}
                        disabled={full}
                        onChange={() => setSource(key)}
                        className="mt-1 size-4"
                      />
                      <span>
                        <span className="block font-semibold">
                          {SOURCE_LABELS[item.source.kind]}
                        </span>
                        <span className="text-muted-foreground">
                          {full ? 'Sem vagas livres agora' : sourceSummary(item)}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </fieldset>
            ) : family && loadedFamilyId === family.familyId && !sourcesLoading && !sourcesError ? (
              <p className="text-muted-foreground">
                Sua família ainda não tem uma fonte com vaga para perfis. Uma compra, bolsa ou
                ingresso aparece aqui assim que for confirmado.
              </p>
            ) : null}
          </ParentSection>
          <ParentSection title="Responsabilidade e idade">
            <div
              id={ids.text}
              className="max-h-48 overflow-y-auto whitespace-pre-line rounded-2xl border bg-muted/40 p-4 text-sm"
            >
              {terms.guardianship.textBody}
            </div>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={acceptResponsibility}
                aria-describedby={ids.text}
                onChange={(event) => setAcceptResponsibility(event.target.checked)}
              />
              Li o texto acima e assumo a responsabilidade por esta criança na plataforma.
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={declareAge}
                onChange={(event) => setDeclareAge(event.target.checked)}
              />
              Declaro que a data de nascimento informada é a desta criança.
            </label>
          </ParentSection>
          <div>
            <button type="submit" className={PRIMARY_ACTION} disabled={!ready}>
              Criar o perfil
            </button>
          </div>
        </form>
      )}
    </ParentShell>
  )
}
