'use client'

import {
  ASSURANCE_PURPOSES,
  type AssurancePolicyDocument,
  AssurancePolicyPageSchema,
} from '@sistemazero/core/assurance'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { ClipboardCheck, Plus, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { communityPage, useCommunityRequests } from '@/components/admin/community-page'
import { EmptyState } from '@/components/admin/empty-state'
import { setPlatform } from '@/components/admin/platform-store'
import { PoliticasTabs } from '@/components/admin/section-tabs'
import {
  ASSURANCE_PURPOSE_LABELS,
  ASSURANCE_STATE_LABELS,
  ASSURANCE_SUBJECT_LABELS,
  assuranceValidity,
} from '@/lib/assurance-policies'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import type { Platform } from '@/lib/platform'
import { AssuranceEditorDialog } from './assurance-editor-dialog'
import { AssuranceInspectionDialog } from './assurance-inspection-dialog'

function AssurancePolicies({ audience, operatorId }: { audience: Platform; operatorId: string }) {
  const { get } = useCommunityRequests(audience),
    id = useId(),
    generation = useRef(0)
  const [documents, setDocuments] = useState<readonly AssurancePolicyDocument[]>([]),
    [cursor, setCursor] = useState<string | null>(null)
  const [purpose, setPurpose] = useState(''),
    [subject, setSubject] = useState(''),
    [state, setState] = useState('')
  const [loading, setLoading] = useState(true),
    [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState<{ message: string; policyId?: string } | null>(null)
  const [editorOpen, setEditorOpen] = useState(false),
    [editorEpoch, setEditorEpoch] = useState(0)
  const [seed, setSeed] = useState<AssurancePolicyDocument | null>(null),
    [draftPending, setDraftPending] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null),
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
      if (after) query.set('after', after)
      if (purpose) query.set('purpose', purpose)
      if (subject) query.set('subjectKind', subject)
      if (state) query.set('state', state)
      try {
        const page = AssurancePolicyPageSchema.parse(
          await get<unknown>(`/api/assurance-policies?${query}`),
        )
        if (after && page.nextCursor === after) throw new Error('A paginação não avançou.')
        if (revision === generation.current) {
          setDocuments((old) =>
            after
              ? [
                  ...old,
                  ...page.policies.filter(
                    (item) => !old.some((previous) => previous.id === item.id),
                  ),
                ]
              : page.policies,
          )
          setCursor(page.nextCursor)
        }
      } catch (cause) {
        if (revision === generation.current && !isCanceledCommunityRequest(cause)) setFailed(true)
      } finally {
        if (revision === generation.current) setLoading(false)
      }
    },
    [audience, get, purpose, subject, state],
  )
  useEffect(() => {
    void load()
  }, [load])

  function openEditor(document: AssurancePolicyDocument | null = null) {
    if (policyPending) return
    if (!draftPending) {
      setSeed(document)
      setEditorEpoch((value) => value + 1)
    }
    setEditorOpen(true)
  }
  function openInspection(policyId: string) {
    if (policyPending && selectedId !== policyId) return
    setSelectedId(policyId)
    setInspectionOpen(true)
  }
  if (audience !== 'kids')
    return (
      <div className="space-y-6">
        <AdminHeader
          title="Verificação de idade"
          description="Regras de avaliação por finalidade."
        />
        <PoliticasTabs />
        <EmptyState
          title="Verificação na Comunidade dos Criadores"
          description="Abra o espaço das crianças para revisar suas regras de verificação."
          action={
            <Button onClick={() => setPlatform('kids')}>Abrir Comunidade dos Criadores</Button>
          }
        />
      </div>
    )

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Verificação de idade"
        description="Prepare e revise as regras usadas nas avaliações, preservando cada versão."
        action={
          <Button disabled={policyPending} onClick={() => openEditor()}>
            <Plus className="size-4" />
            {draftPending ? 'Conferir rascunho pendente' : 'Nova regra'}
          </Button>
        }
      />
      <PoliticasTabs />
      <Card className="space-y-2 p-5 text-sm">
        <div className="flex items-center gap-2 font-semibold">
          <ClipboardCheck className="size-4 text-primary" />
          Uma regra clara para cada finalidade
        </div>
        <p className="max-w-3xl leading-relaxed text-muted-foreground">
          Escolha quem será avaliado, os métodos, as faixas e o prazo. A regra só entra em uso
          depois de uma revisão explícita. Verificar idade não concede responsabilidade sobre uma
          criança nem substitui consentimentos ou o acesso contratado.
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
              onClick={() => openInspection(notice.policyId!)}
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
            Uma alteração aguarda confirmação. Confira o mesmo pedido antes de mudar outra regra.
          </p>
          <Button variant="outline" onClick={() => setInspectionOpen(true)}>
            Conferir alteração pendente
          </Button>
        </div>
      ) : null}
      <Card>
        <div className="grid gap-4 border-b border-border p-4 md:grid-cols-[1.5fr_1fr_1fr_auto]">
          <div className="space-y-2 text-sm font-medium">
            <label className="block" htmlFor={`${id}-purpose`}>
              Finalidade
            </label>
            <Select
              id={`${id}-purpose`}
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
            >
              <option value="">Todas as finalidades</option>
              {ASSURANCE_PURPOSES.map((value) => (
                <option key={value} value={value}>
                  {ASSURANCE_PURPOSE_LABELS[value]}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2 text-sm font-medium">
            <label className="block" htmlFor={`${id}-subject`}>
              Quem é avaliado
            </label>
            <Select
              id={`${id}-subject`}
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            >
              <option value="">Todas as pessoas</option>
              <option value="profile">Perfil da criança</option>
              <option value="account">Pessoa com conta</option>
            </Select>
          </div>
          <div className="space-y-2 text-sm font-medium">
            <label className="block" htmlFor={`${id}-state`}>
              Situação
            </label>
            <Select
              id={`${id}-state`}
              value={state}
              onChange={(event) => setState(event.target.value)}
            >
              <option value="">Todas as situações</option>
              {(['draft', 'published', 'withdrawn'] as const).map((value) => (
                <option key={value} value={value}>
                  {ASSURANCE_STATE_LABELS[value]}
                </option>
              ))}
            </Select>
          </div>
          <Button
            variant="outline"
            className="self-end"
            disabled={loading}
            onClick={() => void load()}
          >
            <RefreshCw className="size-4" />
            Atualizar
          </Button>
        </div>
        {loading && documents.length === 0 ? (
          <p role="status" className="flex items-center justify-center gap-2 p-10 text-sm">
            <Spinner />
            Carregando as regras…
          </p>
        ) : null}
        {failed ? (
          <EmptyState
            zappy="thinking"
            title="As regras não carregaram"
            description="Não foi possível consultar as versões agora. Nenhuma regra foi alterada."
            action={
              <Button variant="outline" disabled={loading} onClick={() => void load()}>
                Tentar novamente
              </Button>
            }
          />
        ) : null}
        {!loading && !failed && !documents.length ? (
          <EmptyState
            title="Nenhuma regra encontrada"
            description="Ajuste os filtros ou prepare um rascunho para a finalidade desejada."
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
                    <p className="font-semibold">{ASSURANCE_PURPOSE_LABELS[document.purpose]}</p>
                    <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium">
                      {ASSURANCE_STATE_LABELS[document.state]}
                    </span>
                  </div>
                  <p className="break-words text-sm text-muted-foreground">
                    {ASSURANCE_SUBJECT_LABELS[document.subjectKind]} · Versão{' '}
                    {document.policyVersion} · Até{' '}
                    {assuranceValidity(document.rules.maxValiditySeconds)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  disabled={policyPending && selectedId !== document.id}
                  onClick={() => openInspection(document.id)}
                >
                  Revisar regras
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
                {loading ? <Spinner /> : null}Carregar mais
              </Button>
            ) : null}
          </div>
        ) : null}
      </Card>
      <AssuranceEditorDialog
        key={editorEpoch}
        open={editorOpen}
        seed={seed}
        audience={audience}
        operatorId={operatorId}
        onClose={() => setEditorOpen(false)}
        onPendingChange={setDraftPending}
        onCreated={(document) => {
          setEditorOpen(false)
          setNotice({
            message: 'Versão salva. Confira as regras antes de publicá-la.',
            policyId: document.id,
          })
          void load()
        }}
      />
      {selectedId ? (
        <AssuranceInspectionDialog
          key={selectedId}
          policyId={selectedId}
          open={inspectionOpen}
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
export const AssurancePoliciesClient = communityPage<{ operatorId: string }>(AssurancePolicies)
