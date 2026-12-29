'use client'

import {
  type GuardianshipPolicyDocument,
  GuardianshipPolicyPageSchema,
} from '@sistemazero/core/guardianship'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Plus, RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { communityPage, useCommunityRequests } from '@/components/admin/community-page'
import { EmptyState } from '@/components/admin/empty-state'
import { setPlatform } from '@/components/admin/platform-store'
import { PoliticasTabs } from '@/components/admin/section-tabs'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { GUARDIAN_POLICY_STATE_LABELS, guardianValidity } from '@/lib/guardianship-policies'
import type { Platform } from '@/lib/platform'
import { GuardianPolicyEditor } from './guardian-policy-editor'
import { GuardianPolicyInspector } from './guardian-policy-inspector'

function GuardianPolicies({ audience, operatorId }: { audience: Platform; operatorId: string }) {
  const { get } = useCommunityRequests(audience),
    id = useId(),
    generation = useRef(0)
  const [documents, setDocuments] = useState<readonly GuardianshipPolicyDocument[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [state, setState] = useState(''),
    [loading, setLoading] = useState(true),
    [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState<{ message: string; policyId?: string } | null>(null),
    [seed, setSeed] = useState<GuardianshipPolicyDocument | null>(null),
    [editorOpen, setEditorOpen] = useState(false),
    [editorEpoch, setEditorEpoch] = useState(0),
    [draftPending, setDraftPending] = useState(false),
    [selectedId, setSelectedId] = useState<string | null>(null),
    [inspectionOpen, setInspectionOpen] = useState(false),
    [policyPending, setPolicyPending] = useState(false)
  const load = useCallback(
    async (after: string | null = null) => {
      if (audience !== 'kids') return
      const revision = ++generation.current
      setLoading(true)
      setFailed(false)
      if (!after) {
        setDocuments([])
        setCursor(null)
      }
      const query = new URLSearchParams({ limit: '25' })
      if (state) query.set('state', state)
      if (after) query.set('after', after)
      try {
        const page = GuardianshipPolicyPageSchema.parse(
          await get<unknown>(`/api/guardianship-policies?${query}`),
        )
        if (after && page.nextCursor === after) throw new Error('Paginação sem avanço.')
        if (revision !== generation.current) return
        setDocuments((old) =>
          after
            ? [
                ...old,
                ...page.policies.filter((item) => !old.some((previous) => previous.id === item.id)),
              ]
            : page.policies,
        )
        setCursor(page.nextCursor)
      } catch (cause) {
        if (!isCanceledCommunityRequest(cause) && revision === generation.current) setFailed(true)
      } finally {
        if (revision === generation.current) setLoading(false)
      }
    },
    [audience, get, state],
  )
  useEffect(() => {
    void load()
  }, [load])
  function openEditor(document: GuardianshipPolicyDocument | null = null) {
    if (policyPending) return
    if (!draftPending) {
      setSeed(document)
      setEditorEpoch((value) => value + 1)
    }
    setEditorOpen(true)
  }
  function inspect(policyId: string) {
    if (policyPending && selectedId !== policyId) return
    setSelectedId(policyId)
    setInspectionOpen(true)
  }
  if (audience !== 'kids')
    return (
      <div className="space-y-6">
        <AdminHeader
          title="Responsabilidade inicial"
          description="Políticas para a criação do perfil infantil."
        />
        <PoliticasTabs />
        <EmptyState
          title="Responsabilidade na Comunidade dos Criadores"
          description="Abra o espaço das crianças para revisar os textos e as regras das famílias."
          action={
            <Button onClick={() => setPlatform('kids')}>Abrir Comunidade dos Criadores</Button>
          }
        />
      </div>
    )
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Responsabilidade inicial"
        description="Prepare o texto e as regras para novos aceites das famílias."
        action={
          <Button disabled={policyPending} onClick={() => openEditor()}>
            <Plus className="size-4" />
            {draftPending ? 'Conferir rascunho pendente' : 'Nova política'}
          </Button>
        }
      />
      <PoliticasTabs />
      <Card className="space-y-2 p-5 text-sm">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="size-4 text-primary" />
          Responsabilidade, idade e compra são fatos diferentes
        </div>
        <p className="max-w-3xl leading-relaxed text-muted-foreground">
          Defina o texto apresentado à família e as permissões previstas. Publicar uma substituta
          muda a regra para novos aceites. Declarações anteriores conservam a versão aceita até seu
          prazo ou retirada explícita. Idade e consentimentos continuam sendo conferidos
          separadamente.
        </p>
      </Card>
      {notice ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm"
        >
          <p>{notice.message}</p>
          {notice.policyId ? (
            <Button
              variant="outline"
              disabled={policyPending && selectedId !== notice.policyId}
              onClick={() => {
                if (notice.policyId) inspect(notice.policyId)
              }}
            >
              Revisar esta versão
            </Button>
          ) : null}
        </div>
      ) : null}
      {policyPending && selectedId ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4 text-sm"
        >
          <p>
            Uma operação aguarda confirmação. Confira o mesmo pedido antes de mudar outra versão.
          </p>
          <Button variant="outline" onClick={() => setInspectionOpen(true)}>
            Conferir alteração pendente
          </Button>
        </div>
      ) : null}
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border p-4">
          <div className="w-full space-y-2 text-sm font-medium sm:max-w-sm">
            <label className="block" htmlFor={`${id}-state`}>
              Situação
            </label>
            <Select
              id={`${id}-state`}
              value={state}
              onChange={(event) => setState(event.target.value)}
            >
              <option value="">Todas as situações</option>
              {(['draft', 'published', 'superseded', 'withdrawn'] as const).map((value) => (
                <option key={value} value={value}>
                  {GUARDIAN_POLICY_STATE_LABELS[value]}
                </option>
              ))}
            </Select>
          </div>
          <Button variant="outline" disabled={loading} onClick={() => void load()}>
            <RefreshCw className="size-4" />
            Atualizar versões
          </Button>
        </div>
        {loading && !documents.length ? (
          <p role="status" className="flex items-center justify-center gap-2 p-10 text-sm">
            <Spinner />
            Carregando as políticas…
          </p>
        ) : null}
        {failed ? (
          <EmptyState
            zappy="thinking"
            title="As políticas não carregaram"
            description="Não foi possível consultar as versões. Nenhuma regra foi alterada."
            action={
              <Button variant="outline" disabled={loading} onClick={() => void load()}>
                Tentar novamente
              </Button>
            }
          />
        ) : null}
        {!loading && !failed && !documents.length ? (
          <EmptyState
            title="Nenhuma política encontrada"
            description="Ajuste o filtro ou prepare um rascunho para revisão."
          />
        ) : null}
        {documents.length ? (
          <ul className="divide-y divide-border">
            {documents.map((document) => (
              <li
                key={document.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words font-semibold">Política {document.policyVersion}</p>
                    <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium">
                      {GUARDIAN_POLICY_STATE_LABELS[document.state]}
                    </span>
                  </div>
                  <p className="break-words text-sm text-muted-foreground">
                    Texto {document.textVersion} ·{' '}
                    {document.rules.declarationResult === 'regularization_required'
                      ? 'Regularização necessária'
                      : `${document.rules.permissions.length} permissões previstas`}{' '}
                    · {guardianValidity(document.rules.validitySeconds)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  disabled={policyPending && selectedId !== document.id}
                  onClick={() => inspect(document.id)}
                >
                  Revisar política
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {documents.length ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4 text-sm text-muted-foreground">
            <p>
              {documents.length} {documents.length === 1 ? 'versão exibida' : 'versões exibidas'}
            </p>
            {cursor ? (
              <Button variant="outline" disabled={loading} onClick={() => void load(cursor)}>
                Carregar mais
              </Button>
            ) : null}
          </div>
        ) : null}
      </Card>
      <GuardianPolicyEditor
        key={editorEpoch}
        open={editorOpen}
        audience={audience}
        operatorId={operatorId}
        seed={seed}
        onClose={() => setEditorOpen(false)}
        onPendingChange={setDraftPending}
        onCreated={(document) => {
          setEditorOpen(false)
          setNotice({
            policyId: document.id,
            message:
              document.state === 'draft'
                ? 'Rascunho salvo. Leia o texto e confira as permissões antes de publicar.'
                : 'Gravação confirmada. Esta versão já saiu do rascunho; confira a situação atual.',
          })
          void load()
        }}
      />
      {selectedId ? (
        <GuardianPolicyInspector
          key={selectedId}
          open={inspectionOpen}
          policyId={selectedId}
          audience={audience}
          operatorId={operatorId}
          canMutate={!draftPending}
          onClose={() => setInspectionOpen(false)}
          onPendingChange={setPolicyPending}
          onChanged={(message) => {
            setNotice({ message })
            void load()
          }}
          onClone={(document) => {
            if (draftPending || policyPending) return
            setInspectionOpen(false)
            openEditor(document)
          }}
        />
      ) : null}
    </div>
  )
}
export const GuardianPoliciesClient = communityPage<{ operatorId: string }>(GuardianPolicies)
