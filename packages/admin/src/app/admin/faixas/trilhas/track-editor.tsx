'use client'

import { AGE_BANDS, type AgeBand, isAgeBand, nextAgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView, LearningAreaView } from '@sistemazero/core/band-authoring'
import {
  BAND_TRACK_CHEST_MAX,
  type BandTrackChest,
  type BandTrackMatrixView,
  type BandTrackStartStats,
  type BandTrackStatus,
  type BandTrackSummary,
  type BandTrackView,
  bandTrackChestPrize,
} from '@sistemazero/core/band-tracks'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Switch } from '@sistemazero/ui/switch'
import { Textarea } from '@sistemazero/ui/textarea'
import { ArrowDown, ArrowUp, ChevronLeft, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { useConfirm } from '@/components/admin/use-confirm'
import { apiGet, apiSend } from '@/lib/api'
import {
  areaCoversBand,
  bandName,
  challengeBandOf,
  hasItem,
  itemMeta,
  itemsLabel,
  moveItem,
  newTrackForm,
  newTrackHref,
  sortAreas,
  type TrackForm,
  type TrackFormItem,
  trackCreateBody,
  trackForm,
  trackFormDirty,
  trackFormIssue,
  trackHref,
  trackPatchBody,
  trackStatsLine,
} from '@/lib/band-tracks-admin'
import { formatDate } from '@/lib/format'
import { canWriteRole } from '@/lib/types'
import { errorMessage, type Load, Loading, Panel, useRead } from '../faixas-shared'
import {
  ActivityPickerDialog,
  AddStepMenu,
  CoursePickerDialog,
  LibraryPickerDialog,
} from './track-pickers'

type Catalog = { bands: AgeBandSettingsView[]; areas: LearningAreaView[] }

const APP_LABELS = { kids: 'Kids', adult: 'Família' } as const
const FREE = 'livre'

/** O que se sabe da trilha da faixa anterior: se ela aponta para esta como seguinte. */
type PreviousTrack = { track: BandTrackSummary; next: Load<string | null> }

/**
 * Editar uma trilha da faixa (prancha Adm-Trilha): área, faixa, trilha seguinte, frase, metas e
 * itens em ordem, cada um podendo valer como desafio para a faixa anterior. Ao lado, o que a
 * faixa anterior vê como desafio e a trilha da faixa anterior que aponta para esta. A versão lida
 * vai junto em cada mudança: o Members recusa quando outra pessoa mudou antes.
 */
export function TrackEditor({
  trackId,
  currentRole,
  append = null,
  initial,
}: {
  trackId: string | null
  currentRole: string
  /** `kind:id` de um item sem trilha a acrescentar ao abrir (o "Pôr numa trilha" da matriz). */
  append?: string | null
  /** A célula "criar" da matriz: a área e a faixa da trilha nova. */
  initial?: { area: string | null; faixa: string | null }
}) {
  const router = useRouter()
  const canWrite = canWriteRole(currentRole)
  const catalog = useRead<Catalog>('/api/members/faixas')
  const matrix = useRead<BandTrackMatrixView>('/api/members/faixas/trilhas')
  const track = useRead<BandTrackView>(trackId ? `/api/members/faixas/trilhas/${trackId}` : null)
  // Quem já começou (lote FE): só a trilha salva tem números; relidos depois de cada gravação.
  const stats = useRead<BandTrackStartStats>(
    trackId ? `/api/members/faixas/trilhas/${trackId}/quem-comecou` : null,
  )
  const [form, setForm] = useState<TrackForm | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ message: string; conflict: boolean } | null>(null)
  const [picking, setPicking] = useState<'course' | 'activity' | 'library' | null>(null)
  const appended = useRef(false)
  const { confirm, confirmDialog } = useConfirm()

  const saved = trackId && track.load.state === 'ready' ? track.load.data : null
  const bands = catalog.load.state === 'ready' ? catalog.load.data.bands : null
  const areas = catalog.load.state === 'ready' ? catalog.load.data.areas : []

  // O formulário nasce da trilha lida (e volta a ela depois de salvar).
  useEffect(() => {
    if (trackId && track.load.state === 'ready') setForm(trackForm(track.load.data))
  }, [trackId, track.load])

  useEffect(() => {
    if (trackId || catalog.load.state !== 'ready') return
    setForm(
      (current) =>
        current ??
        newTrackForm(
          initial ?? {},
          catalog.load.state === 'ready' ? catalog.load.data.areas : [],
          bands,
        ),
    )
  }, [trackId, catalog.load, initial, bands])

  // "Pôr numa trilha": o item entra no fim da lista, ainda sem salvar.
  useEffect(() => {
    if (!append || appended.current || !trackId || !form || matrix.load.state !== 'ready') return
    if (track.load.state !== 'ready') return
    appended.current = true
    const [kind, id] = append.split(':')
    // Da matriz ("Itens ainda sem trilha") ou da lista "Atividades fora de trilha" (Marco B, que
    // traz também a biblioteca inteira).
    const loose =
      matrix.load.data.itemsWithoutTrack.find((item) => item.kind === kind && item.id === id) ??
      matrix.load.data.activitiesWithoutTrack?.find((item) => item.kind === kind && item.id === id)
    // Tira o pedido do endereço sem recarregar (um F5 não acrescenta de novo).
    window.history.replaceState(null, '', trackHref(trackId))
    if (!loose) {
      toast.error('Este item já entrou numa trilha ou saiu do ar.')
      return
    }
    if (hasItem(form.items, loose)) return
    setForm({
      ...form,
      items: [
        ...form.items,
        {
          kind: loose.kind,
          id: loose.id,
          title: loose.title,
          state: 'live',
          ageBand: loose.ageBand,
          allAges: false,
          challenge: false,
          ...('activities' in loose && loose.kind === 'library'
            ? { libraryActivities: loose.activities ?? 0 }
            : {}),
        },
      ],
    })
    toast.info(`${loose.title} entrou no fim da lista. Salve para valer.`)
  }, [append, trackId, form, matrix.load, track.load.state])

  const tracks = matrix.load.state === 'ready' ? matrix.load.data.tracks : []
  // A trilha para pais não tem desafio: a área dela só existe no Realizador.
  const prevBand =
    form && !isParentsArea(areas, form.areaSlug) ? challengeBandOf(form.ageBand) : null
  const previous = usePreviousTracks(form, tracks, prevBand)

  const loading =
    catalog.load.state === 'loading' || (trackId !== null && track.load.state === 'loading')
  if (loading || (!form && catalog.load.state === 'ready' && track.load.state !== 'error'))
    return <Loading what="a trilha" />
  if (catalog.load.state === 'error' || track.load.state === 'error' || !form)
    return (
      <LoadError
        what="a trilha"
        onRetry={() => {
          catalog.reload()
          track.reload()
        }}
      />
    )

  const issue = trackFormIssue(form, areas)
  const dirty = saved ? trackFormDirty(saved, form) : true
  const area = areas.find((item) => item.slug === form.areaSlug) ?? null
  const next = form.ageBand ? nextAgeBand(form.ageBand) : null
  const nextOptions = tracks.filter(
    (item) =>
      !item.archived &&
      item.id !== trackId &&
      next !== null &&
      item.ageBand === next &&
      item.audience === form.audience &&
      item.areaSlug === form.areaSlug,
  )
  const challengeItems = form.items.filter((item) => item.challenge)
  const editable = canWrite && !(saved?.archived ?? false)

  const set = (patch: Partial<TrackForm>) => setForm({ ...form, ...patch })
  const setBand = (value: string) => {
    const band = isAgeBand(value) ? value : null
    const keepNext = band !== null && band === form.ageBand
    set({
      ageBand: band,
      nextTrackId: keepNext ? form.nextTrackId : null,
      audience: form.audience,
      // Sem faixa anterior, nenhum item vale como desafio.
      items:
        challengeBandOf(band) === null
          ? form.items.map((item) => ({ ...item, challenge: false }))
          : form.items,
    })
  }
  const setItems = (items: TrackFormItem[]) => set({ items })

  const fail = (err: unknown) => {
    const conflict =
      typeof err === 'object' && err !== null && 'status' in err && err.status === 409
    setError({ message: errorMessage(err), conflict })
    toast.error(errorMessage(err))
  }

  const save = async (status?: BandTrackStatus, archived?: boolean) => {
    setBusy(true)
    setError(null)
    try {
      if (!saved) {
        const created = await apiSend<BandTrackView>(
          '/api/members/faixas/trilhas',
          'POST',
          trackCreateBody(form),
        )
        if (status !== 'published') toast.success('Trilha criada como rascunho.')
        else
          try {
            await apiSend<BandTrackView>(`/api/members/faixas/trilhas/${created.id}`, 'PATCH', {
              version: created.version,
              status: 'published',
            })
            toast.success('Trilha criada e no ar.')
          } catch (err) {
            toast.error(`A trilha foi criada como rascunho, mas não publicou: ${errorMessage(err)}`)
          }
        router.replace(trackHref(created.id))
        return
      }
      const body = trackPatchBody(saved, form, { status, archived })
      if (Object.keys(body).length === 1) return
      const updated = await apiSend<BandTrackView>(
        `/api/members/faixas/trilhas/${saved.id}`,
        'PATCH',
        body,
      )
      track.replace(updated)
      stats.reload()
      toast.success(
        archived === true
          ? 'Trilha arquivada.'
          : archived === false
            ? 'Trilha de volta.'
            : updated.status === 'published'
              ? 'Alterações no ar.'
              : status === 'draft'
                ? 'A trilha saiu do ar e voltou a ser rascunho.'
                : 'Rascunho salvo.',
      )
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  // Os adultos ficam no Realizador; as crianças, nas outras faixas (as duas também têm a livre).
  const bandOptions: readonly AgeBand[] = form.audience === 'adult' ? ['realizador'] : AGE_BANDS
  const areaOptions = sortAreas(
    areas.filter(
      (item) =>
        (!item.archived || item.slug === form.areaSlug) &&
        (item.audience === 'learners' || form.audience === 'adult'),
    ),
  )
  const prevName = prevBand ? bandName(bands, prevBand) : ''
  const title = form.name.trim() || 'Nova trilha'
  const subtitle = saved
    ? [
        saved.archived ? 'Arquivada' : saved.status === 'published' ? 'No ar' : 'Rascunho',
        itemsLabel(saved.items.length),
        `atualizada em ${formatDate(saved.updatedAt)}`,
      ].join(' · ')
    : 'Nova trilha: nasce como rascunho até você publicar.'

  const actions = !canWrite ? null : saved?.archived ? (
    <Button onClick={() => void save(undefined, false)} disabled={busy}>
      Trazer de volta
    </Button>
  ) : (
    <div className="flex flex-wrap gap-2">
      {saved?.status === 'published' ? (
        <>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() =>
              confirm({
                title: 'Tirar a trilha do ar?',
                message:
                  'Ela volta a ser rascunho e some para as crianças e os adultos. Ninguém perde o que já fez.',
                confirmText: 'Tirar do ar',
                onConfirm: () => save('draft'),
              })
            }
          >
            Tirar do ar
          </Button>
          <Button
            onClick={() => void save('published')}
            disabled={busy || !dirty || issue !== null}
          >
            Publicar alterações
          </Button>
        </>
      ) : (
        <>
          <Button
            variant="outline"
            onClick={() => void save()}
            disabled={busy || !dirty || issue !== null}
          >
            Salvar rascunho
          </Button>
          <Button
            onClick={() => void save('published')}
            disabled={busy || issue !== null || form.items.length === 0}
          >
            Publicar
          </Button>
        </>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      <Link
        href="/admin/faixas/matriz"
        className="inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden /> Matriz de trilhas
      </Link>
      <AdminHeader
        title={title}
        description={subtitle}
        community={APP_LABELS[form.audience]}
        action={actions}
      />
      {canWrite ? null : <ReadOnlyNotice />}
      {saved?.archived ? (
        <p role="note" className="rounded-2xl bg-muted px-4 py-3 text-[15px]">
          Esta trilha está arquivada: não aparece para ninguém e fica fora da matriz.
        </p>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-2xl bg-destructive/10 px-4 py-3 text-[15px] text-destructive"
        >
          <span className="flex-1">{error.message}</span>
          {error.conflict ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setError(null)
                track.reload()
              }}
            >
              Abrir de novo
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Panel>
            <Field label="Nome da trilha" htmlFor="trilha-nome">
              <Input
                id="trilha-nome"
                value={form.name}
                maxLength={120}
                disabled={!editable}
                onChange={(event) => set({ name: event.target.value })}
              />
            </Field>
            {saved ? null : (
              <Field
                label="Aplicativo"
                htmlFor="trilha-app"
                hint="Realizador pode ter trilhas no Kids ou no Família. O público é escolhido aqui e não muda depois de criar."
              >
                <Select
                  id="trilha-app"
                  value={form.audience}
                  disabled={!editable || (form.ageBand !== null && form.ageBand !== 'realizador')}
                  onChange={(event) =>
                    set({
                      audience: event.target.value === 'adult' ? 'adult' : 'kids',
                      areaSlug: null,
                      nextTrackId: null,
                    })
                  }
                >
                  <option value="kids">Kids</option>
                  <option value="adult">Família</option>
                </Select>
              </Field>
            )}
            <Field label="Área" htmlFor="trilha-area">
              <Select
                id="trilha-area"
                value={form.areaSlug ?? ''}
                disabled={!editable}
                onChange={(event) => {
                  const slug = event.target.value || null
                  const parents = isParentsArea(areas, slug)
                  set({
                    areaSlug: slug,
                    nextTrackId: null,
                    audience: !saved && parents ? 'adult' : form.audience,
                    items: parents
                      ? form.items.map((item) => ({ ...item, challenge: false }))
                      : form.items,
                  })
                }}
              >
                <option value="">{form.ageBand ? 'Escolha' : 'Sem área'}</option>
                {areaOptions.map((item) => (
                  <option
                    key={item.slug}
                    value={item.slug}
                    disabled={form.ageBand !== null && !areaCoversBand(item, form.ageBand)}
                  >
                    {item.name}
                    {item.archived ? ' (arquivada)' : ''}
                    {form.ageBand !== null && !areaCoversBand(item, form.ageBand)
                      ? ' (não tem esta faixa)'
                      : ''}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Faixa" htmlFor="trilha-faixa">
              <Select
                id="trilha-faixa"
                value={form.ageBand ?? FREE}
                disabled={!editable}
                onChange={(event) => setBand(event.target.value)}
              >
                {bandOptions.map((band) => (
                  <option key={band} value={band}>
                    {bandName(bands, band)} ·{' '}
                    {bands?.find((item) => item.band === band)?.ageLabel ?? ''}
                  </option>
                ))}
                <option value={FREE}>Livre (para todas as idades)</option>
              </Select>
            </Field>
            <Field
              label="Trilha seguinte"
              htmlFor="trilha-seguinte"
              hint={
                next
                  ? `Os desafios desta faixa saem dela: os itens que ela marcar como desafio para ${bandName(bands, form.ageBand ?? next)}.`
                  : 'Só a trilha de uma faixa com faixa seguinte tem trilha seguinte.'
              }
            >
              <Select
                id="trilha-seguinte"
                value={form.nextTrackId ?? ''}
                disabled={!editable || next === null || form.areaSlug === null}
                onChange={(event) => set({ nextTrackId: event.target.value || null })}
              >
                <option value="">Nenhuma</option>
                {form.nextTrackId && !nextOptions.some((item) => item.id === form.nextTrackId) ? (
                  <option value={form.nextTrackId}>A trilha seguinte marcada hoje</option>
                ) : null}
                {nextOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                    {item.status === 'published' ? '' : ' (rascunho)'}
                  </option>
                ))}
              </Select>
            </Field>
            {next && area && nextOptions.length === 0 && matrix.load.state === 'ready' ? (
              <p className="text-sm text-muted-foreground">
                Ainda não há trilha de {area.name} na faixa {bandName(bands, next)}.{' '}
                {canWrite && areaCoversBand(area, next) ? (
                  <Link className="font-bold underline" href={newTrackHref(area.slug, next)}>
                    Criar
                  </Link>
                ) : null}
              </p>
            ) : null}
            <Field label="Frase da trilha" htmlFor="trilha-frase">
              <Input
                id="trilha-frase"
                value={form.objective}
                maxLength={500}
                disabled={!editable}
                onChange={(event) => set({ objective: event.target.value })}
              />
            </Field>
            <Field
              label="Nesta trilha você vai"
              htmlFor="trilha-metas"
              hint="Uma linha por item. A criança vê esta lista na trilha."
            >
              <Textarea
                id="trilha-metas"
                value={form.goalsText}
                rows={4}
                disabled={!editable}
                onChange={(event) => set({ goalsText: event.target.value })}
              />
            </Field>
          </Panel>
          <Panel
            title="Itens em ordem"
            titleId="trilha-itens"
            action={
              <AddStepMenu
                disabled={!editable}
                withActivities={form.audience === 'kids'}
                onChoose={setPicking}
              />
            }
          >
            {form.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum item ainda. Uma trilha precisa de pelo menos um item para ir ao ar.
              </p>
            ) : (
              <ol className="divide-y divide-border">
                {form.items.map((item, index) => (
                  <li
                    key={`${item.kind}:${item.id}`}
                    className="flex flex-wrap items-center gap-3 py-3"
                  >
                    <span
                      aria-hidden
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold"
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{item.title}</p>
                      <p className="text-sm text-muted-foreground">{itemMeta(item, bands)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Subir ${item.title}`}
                        disabled={!editable || index === 0}
                        onClick={() => setItems(moveItem(form.items, index, -1))}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Descer ${item.title}`}
                        disabled={!editable || index === form.items.length - 1}
                        onClick={() => setItems(moveItem(form.items, index, 1))}
                      >
                        <ArrowDown />
                      </Button>
                    </div>
                    {prevBand ? (
                      <span className="inline-flex items-center gap-2 text-sm font-bold">
                        <Switch
                          id={`desafio-${item.kind}-${item.id}`}
                          checked={item.challenge}
                          disabled={!editable}
                          onCheckedChange={(on) =>
                            setItems(
                              form.items.map((other, position) =>
                                position === index ? { ...other, challenge: on } : other,
                              ),
                            )
                          }
                        />
                        <label htmlFor={`desafio-${item.kind}-${item.id}`}>
                          Desafio para {prevName}
                        </label>
                      </span>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Tirar ${item.title}`}
                      disabled={!editable}
                      onClick={() =>
                        setItems(form.items.filter((_, position) => position !== index))
                      }
                    >
                      <X />
                    </Button>
                  </li>
                ))}
              </ol>
            )}
            <p className="text-xs text-muted-foreground">
              Tirar um item não apaga o progresso de ninguém. Quem já fez continua com o item
              concluído.
            </p>
            {saved ? (
              <section
                aria-labelledby="trilha-comecaram"
                className="space-y-1 rounded-2xl bg-muted px-4 py-3"
              >
                <h3 id="trilha-comecaram" className="text-sm font-bold">
                  Quem já começou
                </h3>
                <p className="text-sm">
                  {stats.load.state === 'ready'
                    ? trackStatsLine(stats.load.data, saved.audience)
                    : stats.load.state === 'error'
                      ? 'Os números da trilha não carregaram.'
                      : 'Carregando os números…'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Conta cada aluno uma vez e só os cursos da trilha: as atividades não entram.
                  Número de grupo pequeno não aparece, para ninguém ser identificado.
                </p>
              </section>
            ) : null}
          </Panel>
          {form.audience === 'kids' ? (
            <ChestPanel
              chest={form.chest ?? null}
              band={form.ageBand}
              editable={editable}
              onChange={(chest) => set({ chest })}
            />
          ) : null}
          {issue && editable ? (
            <p role="status" className="text-sm text-destructive">
              {issue}
            </p>
          ) : null}
          {saved && canWrite && !saved.archived ? (
            <div>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  confirm({
                    title: 'Arquivar esta trilha?',
                    message:
                      'Ela sai da matriz e some para todos. Os cursos e as atividades continuam, e ninguém perde o que já fez.',
                    confirmText: 'Arquivar',
                    confirmVariant: 'destructive',
                    onConfirm: () => save(undefined, true),
                  })
                }
              >
                Arquivar trilha
              </Button>
            </div>
          ) : null}
        </div>
        {prevBand && form.areaSlug ? (
          <div className="space-y-6">
            <section
              aria-labelledby="trilha-desafio"
              className="space-y-3 rounded-2xl border-2 border-dashed border-[#e0a400] bg-[#fffaeb] p-5"
            >
              <h2 id="trilha-desafio" className="font-display text-lg font-bold">
                A trilha desafio do {prevName}
              </h2>
              <p className="text-sm">
                Com as marcações de agora, as crianças da faixa {prevName} veem como desafio:
              </p>
              {challengeItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum item marcado como desafio.</p>
              ) : (
                <ul className="divide-y divide-[#f1dfa6]">
                  {challengeItems.map((item) => (
                    <li
                      key={`${item.kind}:${item.id}`}
                      className="flex items-center gap-3 py-2 text-sm"
                    >
                      <span className="flex-1">{item.title}</span>
                      <span className="rounded-full bg-[#f5b400] px-3 py-1 text-[13px] font-bold text-[#3d2a00]">
                        Desafio
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {saved?.status !== 'published' ? (
                <p className="text-sm text-muted-foreground">
                  Os desafios aparecem para as crianças depois que esta trilha for publicada.
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                Marque itens que puxam a criança sem exigir o que ela ainda não aprendeu: leitura
                longa, cálculo ou precisão de mouse.
              </p>
            </section>
            <Panel title="Esta trilha na faixa anterior" titleId="trilha-anterior">
              <PreviousCard
                previous={previous}
                trackId={trackId}
                areaName={area?.name ?? ''}
                areaSlug={form.areaSlug}
                prevBand={prevBand}
                prevName={prevName}
                canCreate={canWrite && (area ? areaCoversBand(area, prevBand) : false)}
                matrixState={matrix.load.state}
              />
            </Panel>
          </div>
        ) : null}
      </div>
      {picking === 'course' ? (
        <CoursePickerDialog
          audience={form.audience}
          trackBand={form.ageBand}
          bands={bands}
          exclude={
            new Set(form.items.filter((item) => item.kind === 'course').map((item) => item.id))
          }
          onClose={() => setPicking(null)}
          onPick={(item) => {
            setItems([...form.items, item])
            setPicking(null)
          }}
        />
      ) : null}
      {picking === 'library' ? (
        <LibraryPickerDialog
          trackBand={form.ageBand}
          exclude={
            new Set(form.items.filter((item) => item.kind === 'library').map((item) => item.id))
          }
          onClose={() => setPicking(null)}
          onPick={(item) => {
            setItems([...form.items, item])
            setPicking(null)
          }}
        />
      ) : null}
      {picking === 'activity' ? (
        <ActivityPickerDialog
          exclude={
            new Set(form.items.filter((item) => item.kind === 'activity').map((item) => item.id))
          }
          onClose={() => setPicking(null)}
          onPick={(item) => {
            setItems([...form.items, item])
            setPicking(null)
          }}
        />
      ) : null}
      {confirmDialog}
    </div>
  )
}

function isParentsArea(areas: readonly LearningAreaView[], slug: string | null): boolean {
  return slug !== null && areas.find((item) => item.slug === slug)?.audience === 'parents'
}

/**
 * As trilhas da mesma área na faixa anterior e, de cada uma, a trilha seguinte (a matriz não traz
 * esse vínculo: lê cada trilha, normalmente uma só).
 */
function usePreviousTracks(
  form: TrackForm | null,
  tracks: readonly BandTrackSummary[],
  prevBand: AgeBand | null,
): PreviousTrack[] {
  const areaSlug = form?.areaSlug ?? null
  const ids = prevBand
    ? tracks
        .filter(
          (item) =>
            !item.archived &&
            item.areaSlug === areaSlug &&
            item.ageBand === prevBand &&
            item.audience === form?.audience,
        )
        .map((item) => item.id)
    : []
  const key = ids.join(',')
  const [next, setNext] = useState<ReadonlyMap<string, Load<string | null>>>(new Map())

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` resume os ids lidos
  useEffect(() => {
    if (ids.length === 0) return
    const controller = new AbortController()
    setNext(new Map(ids.map((id): [string, Load<string | null>] => [id, { state: 'loading' }])))
    for (const id of ids)
      apiGet<BandTrackView>(`/api/members/faixas/trilhas/${id}`, { signal: controller.signal })
        .then((view) =>
          setNext((current) =>
            new Map(current).set(id, { state: 'ready', data: view.nextTrackId }),
          ),
        )
        .catch(() => {
          if (!controller.signal.aborted)
            setNext((current) => new Map(current).set(id, { state: 'error' }))
        })
    return () => controller.abort()
  }, [key])

  return ids.flatMap((id) => {
    const summary = tracks.find((item) => item.id === id)
    return summary ? [{ track: summary, next: next.get(id) ?? { state: 'loading' } }] : []
  })
}

function PreviousCard({
  previous,
  trackId,
  areaName,
  areaSlug,
  prevBand,
  prevName,
  canCreate,
  matrixState,
}: {
  previous: readonly PreviousTrack[]
  trackId: string | null
  areaName: string
  areaSlug: string
  prevBand: AgeBand
  prevName: string
  canCreate: boolean
  matrixState: Load<unknown>['state']
}) {
  if (matrixState === 'loading') return <p className="text-sm text-muted-foreground">Carregando…</p>
  if (matrixState === 'error')
    return (
      <p className="text-sm text-muted-foreground">As trilhas da faixa anterior não carregaram.</p>
    )
  if (previous.length === 0)
    return (
      <div className="space-y-2 text-sm">
        <p className="text-muted-foreground">
          Ainda não há trilha de {areaName} na faixa {prevName}.
        </p>
        {canCreate ? (
          <Link
            className={buttonVariants({ variant: 'outline' })}
            href={newTrackHref(areaSlug, prevBand)}
          >
            Criar a trilha de {prevName}
          </Link>
        ) : null}
      </div>
    )
  return (
    <ul className="space-y-4 text-sm">
      {previous.map(({ track, next }) => (
        <li key={track.id} className="space-y-1">
          <p className="text-muted-foreground">
            {next.state === 'loading'
              ? `${track.name}: conferindo a trilha seguinte…`
              : next.state === 'error'
                ? `${track.name}: não conseguimos ler a trilha seguinte dela.`
                : trackId === null
                  ? `${track.name}: depois de criar esta trilha, escolha-a como trilha seguinte nela.`
                  : next.data === trackId
                    ? `${track.name} aponta para esta como trilha seguinte.`
                    : `${track.name} ainda não aponta para esta como trilha seguinte: os desafios marcados aqui não aparecem para a faixa ${prevName} até ela apontar.`}
          </p>
          <Link className="font-bold text-primary hover:underline" href={trackHref(track.id)}>
            Abrir {track.name}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/**
 * O baú do fim da trilha (Marco B, B4): a criança abre quando faz todas as etapas. O padrão vem da
 * faixa (`BAND_TRACK_CHEST_DEFAULTS` do core); a equipe pode pôr outro prêmio nesta trilha.
 */
function ChestPanel({
  chest,
  band,
  editable,
  onChange,
}: {
  chest: BandTrackChest | null
  band: AgeBand | null
  editable: boolean
  onChange: (chest: BandTrackChest | null) => void
}) {
  const standard = bandTrackChestPrize(band, null)
  const value = chest ?? standard
  const number = (raw: string, max: number) =>
    Math.max(0, Math.min(max, Math.trunc(Number(raw) || 0)))
  return (
    <Panel title="Baú do fim da trilha" titleId="trilha-bau">
      <label className="flex items-center gap-3 text-sm font-bold">
        <Switch
          id="trilha-bau-padrao"
          checked={chest === null}
          disabled={!editable}
          onCheckedChange={(on) => onChange(on ? null : { ...standard })}
        />
        Usar o padrão da faixa ({standard.xp} XP e {standard.coins} moedas)
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="XP" htmlFor="trilha-bau-xp" hint={`De 0 a ${BAND_TRACK_CHEST_MAX.xp}.`}>
          <Input
            id="trilha-bau-xp"
            type="number"
            min={0}
            max={BAND_TRACK_CHEST_MAX.xp}
            value={value.xp}
            disabled={!editable || chest === null}
            onChange={(event) =>
              onChange({ ...value, xp: number(event.target.value, BAND_TRACK_CHEST_MAX.xp) })
            }
          />
        </Field>
        <Field
          label="Moedas"
          htmlFor="trilha-bau-moedas"
          hint={`De 0 a ${BAND_TRACK_CHEST_MAX.coins}.`}
        >
          <Input
            id="trilha-bau-moedas"
            type="number"
            min={0}
            max={BAND_TRACK_CHEST_MAX.coins}
            value={value.coins}
            disabled={!editable || chest === null}
            onChange={(event) =>
              onChange({ ...value, coins: number(event.target.value, BAND_TRACK_CHEST_MAX.coins) })
            }
          />
        </Field>
      </div>
      <p className="text-xs text-muted-foreground">
        A criança abre o baú quando faz todas as etapas da trilha, uma vez só. As moedas entram no
        teto do dia, como as da trilha completa.
      </p>
    </Panel>
  )
}
