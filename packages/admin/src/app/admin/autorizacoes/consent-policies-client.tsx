'use client'

import {
  CONSENT_CONTEXT_KINDS,
  CONSENT_PURPOSES,
  type ConsentPolicyDocument,
  ConsentPolicyPageSchema,
} from '@sistemazero/core/consents'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Plus, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { communityPage, useCommunityRequests } from '@/components/admin/community-page'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { setPlatform } from '@/components/admin/platform-store'
import { PoliticasTabs } from '@/components/admin/section-tabs'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import {
  CONSENT_CONTEXT_LABELS,
  CONSENT_PURPOSE_LABELS,
  POLICY_STATE_LABELS,
} from '@/lib/consent-policies'
import { formatDate } from '@/lib/format'
import type { Platform } from '@/lib/platform'
import { PolicyEditorDialog } from './policy-editor-dialog'
import { PolicyInspectionDialog } from './policy-inspection-dialog'

function ConsentPolicies({ audience, operatorId }: { audience: Platform; operatorId: string }) {
  const { get } = useCommunityRequests(audience)
  const id = useId()
  const [documents, setDocuments] = useState<readonly ConsentPolicyDocument[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [purpose, setPurpose] = useState('')
  const [contextKind, setContextKind] = useState('')
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState<{ message: string; policyId?: string } | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [draftBusy, setDraftBusy] = useState(false)
  const [seed, setSeed] = useState<ConsentPolicyDocument | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const generation = useRef(0)
  const load = useCallback(
    async (after: string | null = null) => {
      if (audience !== 'kids') return
      const version = ++generation.current
      setLoading(true)
      setFailed(false)
      if (!after) {
        setDocuments([])
        setCursor(null)
      }
      const params = new URLSearchParams({ limit: '25' })
      if (after) params.set('after', after)
      if (purpose) params.set('purpose', purpose)
      if (contextKind) params.set('contextKind', contextKind)
      try {
        const result = ConsentPolicyPageSchema.parse(
          await get<unknown>(`/api/consent-policies?${params}`),
        )
        if (version === generation.current) {
          setDocuments((previous) =>
            after
              ? [
                  ...previous,
                  ...result.policies.filter(
                    (item) => !previous.some((old) => old.policy.id === item.policy.id),
                  ),
                ]
              : result.policies,
          )
          setCursor(result.nextCursor)
        }
      } catch (cause) {
        if (version === generation.current && !isCanceledCommunityRequest(cause)) setFailed(true)
      } finally {
        if (version === generation.current) setLoading(false)
      }
    },
    [audience, get, purpose, contextKind],
  )
  useEffect(() => {
    void load()
  }, [load])
  if (audience !== 'kids')
    return (
      <div className="space-y-6">
        <AdminHeader
          title="Autorizações"
          description="Textos e versões apresentados às famílias."
        />
        <PoliticasTabs />
        <EmptyState
          title="Autorizações da Comunidade dos Criadores"
          description="Abra o espaço das crianças para revisar os textos apresentados aos responsáveis."
          action={
            <Button onClick={() => setPlatform('kids')}>Abrir Comunidade dos Criadores</Button>
          }
        />
      </div>
    )

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Autorizações"
        description="Prepare, revise e publique os textos apresentados aos responsáveis."
        action={
          <Button
            disabled={draftBusy}
            onClick={() => {
              setSeed(null)
              setEditorOpen(true)
            }}
          >
            <Plus className="size-4" />
            Nova versão
          </Button>
        }
      />
      <PoliticasTabs />
      <Card className="space-y-2 p-5 text-sm">
        <p className="font-semibold">Uma decisão clara para cada finalidade</p>
        <p className="max-w-3xl text-muted-foreground">
          Cada texto tem sua própria versão. Salve um rascunho, confira o conteúdo completo e
          confirme a publicação. Correções geram outra versão e preservam o histórico das famílias.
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
              size="sm"
              onClick={() => setSelectedId(notice.policyId ?? null)}
            >
              Revisar agora
            </Button>
          ) : null}
        </div>
      ) : null}
      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b p-4 sm:flex sm:flex-wrap sm:items-end">
          <div className="min-w-0 flex-1 space-y-2 text-sm font-medium">
            <label htmlFor={`${id}-purpose`}>Finalidade</label>
            <Select
              id={`${id}-purpose`}
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
            >
              <option value="">Todas as finalidades</option>
              {CONSENT_PURPOSES.map((value) => (
                <option key={value} value={value}>
                  {CONSENT_PURPOSE_LABELS[value]}
                </option>
              ))}
            </Select>
          </div>
          <div className="min-w-0 flex-1 space-y-2 text-sm font-medium">
            <label htmlFor={`${id}-context`}>Aplicação</label>
            <Select
              id={`${id}-context`}
              value={contextKind}
              onChange={(event) => setContextKind(event.target.value)}
            >
              <option value="">Todas as aplicações</option>
              {CONSENT_CONTEXT_KINDS.map((value) => (
                <option key={value} value={value}>
                  {CONSENT_CONTEXT_LABELS[value]}
                </option>
              ))}
            </Select>
          </div>
          <Button
            variant="outline"
            className="justify-self-end"
            disabled={loading}
            onClick={() => void load()}
            aria-label="Atualizar versões"
          >
            <RefreshCw className="size-4" />
          </Button>
        </div>
        {documents.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Autorização</TableHead>
                <TableHead className="hidden lg:table-cell">Criada em</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((document) => (
                <TableRow key={document.policy.id}>
                  <TableCell className="max-w-0 whitespace-normal">
                    <p className="break-words font-medium">
                      {CONSENT_PURPOSE_LABELS[document.policy.purpose]}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {CONSENT_CONTEXT_LABELS[document.policy.contextKind]}
                    </p>
                    <p className="mt-1 break-all text-xs text-muted-foreground">
                      Regras {document.policy.policyVersion} · Texto {document.policy.textVersion}
                    </p>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {formatDate(document.createdAt)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        document.policy.state === 'published'
                          ? 'success'
                          : document.policy.state === 'draft'
                            ? 'warning'
                            : 'muted'
                      }
                    >
                      {POLICY_STATE_LABELS[document.policy.state]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedId(document.policy.id)}
                      aria-label={`Revisar ${CONSENT_PURPOSE_LABELS[document.policy.purpose]}, versão ${document.policy.policyVersion}`}
                    >
                      Revisar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
        {loading ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground"
          >
            <Spinner />
            Carregando versões…
          </div>
        ) : null}
        {failed ? (
          <LoadError
            what="as versões das autorizações"
            onRetry={() => void load(documents.length ? cursor : null)}
          />
        ) : null}
        {!loading && !failed && !documents.length ? (
          <EmptyState
            title="Nenhuma versão encontrada"
            description={
              purpose || contextKind
                ? 'Altere os filtros para consultar outras autorizações.'
                : 'Crie a primeira versão de um texto para iniciar a revisão.'
            }
          />
        ) : null}
        {cursor && !loading && !failed ? (
          <div className="border-t p-4 text-center">
            <Button variant="outline" onClick={() => void load(cursor)}>
              Carregar mais versões
            </Button>
          </div>
        ) : null}
      </Card>
      <PolicyEditorDialog
        open={editorOpen}
        seed={seed}
        audience={audience}
        operatorId={operatorId}
        onSavingChange={setDraftBusy}
        onClose={() => setEditorOpen(false)}
        onInspect={(value) => {
          setEditorOpen(false)
          setSelectedId(value)
        }}
        onCreated={(document) => {
          setEditorOpen(false)
          setNotice({
            message:
              document.policy.state === 'draft'
                ? 'Rascunho salvo. Revise o texto antes de publicar.'
                : document.policy.state === 'published'
                  ? 'Gravação confirmada. Esta versão já está publicada. Confira o estado atual.'
                  : 'Gravação confirmada. Esta versão já foi retirada ou substituída. Confira o histórico.',
            policyId: document.policy.id,
          })
          void load()
        }}
      />
      {selectedId ? (
        <PolicyInspectionDialog
          key={selectedId}
          policyId={selectedId}
          audience={audience}
          operatorId={operatorId}
          canCreateVersion={!draftBusy}
          onClose={() => setSelectedId(null)}
          onChanged={(message) => {
            setNotice({ message })
            void load()
          }}
          onClone={(document) => {
            if (draftBusy) return
            setSelectedId(null)
            setSeed(document)
            setEditorOpen(true)
          }}
        />
      ) : null}
    </div>
  )
}
export const ConsentPoliciesClient = communityPage<{ operatorId: string }>(ConsentPolicies)
