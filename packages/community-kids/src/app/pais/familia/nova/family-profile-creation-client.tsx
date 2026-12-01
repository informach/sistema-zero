'use client'

import type { GrantSource } from '@sistemazero/core/access-rights'
import type {
  FamilyAdmissionView,
  FamilyProfilePreparation,
  FamilyProfileSources,
  ProfileCreationTerms,
} from '@sistemazero/core/profile-admission'
import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '../../_components/parent-actions'
import { ParentShell } from '../../_components/parent-shell'
import { ParentPageTitle, ParentSection } from '../../_components/parent-ui'
import { childHref, PARENT_SUPPORT_HREF } from '../../parent-routes'
import { GuardianFeedback, guardianErrorCode } from '../../responsaveis/guardian-ui'
import { familyAdmissionGuidance } from './family-admission-guidance'
import { admissionNeedsFollowUp, pollFamilyAdmission } from './family-admission-poll'
import { collectFamilyProfileSources } from './family-profile-sources'

type Family = { id: string; version: number; state: string; principalUserId: string | null }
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
        `/api/parents/familias/${familyId}/fontes${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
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

export function FamilyProfileCreationClient({ parentName }: { parentName?: string }) {
  const [family, setFamily] = useState<Family | null>(null),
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
    [sending, setSending] = useState(false),
    [prepared, setPrepared] = useState<FamilyProfilePreparation | null>(null),
    [admission, setAdmission] = useState<FamilyAdmissionView | null>(null),
    [pollRetry, setPollRetry] = useState(0),
    [sourcesLoading, setSourcesLoading] = useState(false),
    [sourcesError, setSourcesError] = useState<string | null>(null),
    sourceRequest = useRef<AbortController | null>(null),
    requestId = useRef(newId()),
    ids = { name: useId(), nickname: useId(), birth: useId(), text: useId() },
    loginHref = `/login/responsavel?next=${encodeURIComponent('/pais/familia/nova')}`

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true)
    setError(null)
    setSources([])
    try {
      const [page, current] = await Promise.all([
        apiGet<{ families: Family[] }>('/api/parents/familias', undefined, { signal }),
        apiGet<ProfileCreationTerms>('/api/parents/familias/termos', undefined, { signal }),
      ])
      const active = page.families.find((item) => item.state === 'active') ?? null
      setFamily(active)
      setTerms(current)
      if (active) {
        const available = await readAvailableSources(active.id, signal)
        setSources(available)
      }
    } catch (cause) {
      if (!signal.aborted) setError(guardianErrorCode(cause))
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  // Acompanha a admissão até um estado em que a família decide ou já pode entrar.
  useEffect(() => {
    if (!prepared || !admissionNeedsFollowUp(admission?.state)) return
    const controller = new AbortController()
    if (pollRetry > 0) setError(null)
    void pollFamilyAdmission({
      profileId: prepared.profileId,
      signal: controller.signal,
      read: (signal) =>
        apiGet<unknown>(`/api/parents/children/${prepared.profileId}/admissao`, undefined, {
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
    setSourcesLoading(true)
    setSourcesError(null)
    setSources([])
    try {
      const available = await readAvailableSources(familyId, controller.signal)
      if (!controller.signal.aborted) setSources(available)
    } catch (cause) {
      if (!controller.signal.aborted) setSourcesError(guardianErrorCode(cause))
    } finally {
      if (!controller.signal.aborted) setSourcesLoading(false)
    }
  }, [])
  const guidance = familyAdmissionGuidance(admission?.failureCode ?? null)
  useEffect(() => {
    if (!prepared || admission?.state !== 'needs_action' || !guidance.canChooseSource) return
    void refreshSources(prepared.familyId)
    return () => sourceRequest.current?.abort()
  }, [prepared, admission?.state, guidance.canChooseSource, refreshSources])

  // Um pedido novo só quando o conteúdo muda: repetir após uma resposta perdida usa a mesma chave.
  const touch =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      requestId.current = newId()
      setter(value)
    }

  async function submit() {
    if (!family || !terms?.guardianship || !terms.ageDeclaration) return
    const chosen = sources.find((item) => sourceKey(item.source) === source)
    if (!chosen) return
    setSending(true)
    setError(null)
    try {
      const result = await apiSend<FamilyProfilePreparation>(
        `/api/parents/familias/${family.id}/criancas`,
        'POST',
        {
          requestId: requestId.current,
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
        },
      )
      setPrepared(result)
      setAdmission(null)
    } catch (cause) {
      setError(guardianErrorCode(cause))
    } finally {
      setSending(false)
    }
  }

  async function replaceSource(next: Source) {
    if (!prepared || !admission) return
    setSending(true)
    setError(null)
    try {
      setAdmission(
        await apiSend<FamilyAdmissionView>(
          `/api/parents/children/${prepared.profileId}/admissao/trocas`,
          'POST',
          {
            requestId: newId(),
            expectedAttemptId: admission.attemptId,
            expectedVersion: admission.version,
            action: 'replace_source',
            source: next.source,
          },
        ),
      )
    } catch (cause) {
      setError(guardianErrorCode(cause))
    } finally {
      setSending(false)
    }
  }

  const ready =
    Boolean(family && terms?.guardianship && terms.ageDeclaration) &&
    name.trim().length >= 3 &&
    nickname.trim().length >= 2 &&
    Boolean(birthDate) &&
    Boolean(source) &&
    acceptResponsibility &&
    declareAge

  return (
    <ParentShell active="familia" parentName={parentName}>
      <ParentPageTitle
        title="Adicionar uma criança"
        text="Escolha de onde vem o acesso, confirme a responsabilidade e acompanhe a liberação do perfil."
        action={
          <Link href="/pais/familia" className={SECONDARY_ACTION}>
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
        <ParentSection title={`Perfil de ${name.trim() || 'sua criança'}`}>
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
                disabled={sending || sourcesLoading}
                onClick={() => void refreshSources(prepared.familyId)}
              >
                {sourcesLoading ? 'Atualizando os acessos…' : 'Atualizar acessos disponíveis'}
              </button>
              <GuardianFeedback code={sourcesError} loginHref={loginHref} />
              <ul className="flex flex-col gap-2">
                {sources.map((item) => (
                  <li key={sourceKey(item.source)}>
                    <button
                      type="button"
                      className={SECONDARY_ACTION}
                      disabled={sending || sourcesLoading}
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
              {!sourcesLoading && sources.length === 0 ? (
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
            <Link href={childHref(prepared.profileId)} className={PRIMARY_ACTION}>
              Abrir a página da criança
            </Link>
          ) : null}
        </ParentSection>
      ) : !family ? (
        <ParentSection title="Sua conta ainda não tem uma família">
          <p className="text-muted-foreground">
            A criação por fonte usa a família da sua conta. Enquanto ela não existir, adicione a
            criança pelo caminho de sempre.
          </p>
          <Link href="/pais/nova-crianca" className={SECONDARY_ACTION}>
            Adicionar pelo caminho de sempre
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
          <ParentSection title="A criança">
            <label htmlFor={ids.name} className="flex flex-col gap-1 text-sm font-semibold">
              Nome completo (só a família e o certificado veem)
              <input
                id={ids.name}
                className="h-11 rounded-xl border bg-background px-3 text-base font-normal"
                value={name}
                maxLength={60}
                onChange={(event) => touch(setName)(event.target.value)}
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
                onChange={(event) => touch(setNickname)(event.target.value)}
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
                onChange={(event) => touch(setBirthDate)(event.target.value)}
                required
              />
            </label>
          </ParentSection>
          <ParentSection title="De onde vem o acesso">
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
                        onChange={() => touch(setSource)(key)}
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
            ) : (
              <p className="text-muted-foreground">
                Sua família ainda não tem uma fonte com vaga para perfis. Uma compra, bolsa ou
                ingresso aparece aqui assim que for confirmado.
              </p>
            )}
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
                onChange={(event) => touch(setAcceptResponsibility)(event.target.checked)}
              />
              Li o texto acima e assumo a responsabilidade por esta criança na plataforma.
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={declareAge}
                onChange={(event) => touch(setDeclareAge)(event.target.checked)}
              />
              Declaro que a data de nascimento informada é a desta criança.
            </label>
          </ParentSection>
          <div>
            <button type="submit" className={PRIMARY_ACTION} disabled={!ready || sending}>
              {sending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Criar o perfil
            </button>
          </div>
        </form>
      )}
    </ParentShell>
  )
}
