'use client'

import {
  DEFAULT_WORKLOAD_HOURS,
  isWorkloadHours,
  MAX_WORKLOAD_HOURS,
  MIN_WORKLOAD_HOURS,
} from '@sistemazero/core/course/certificate'
import { type CourseLearner, courseLearnerOf } from '@sistemazero/core/course/learner'
import { type CourseModality, courseModalityOf } from '@sistemazero/core/course/modality'
import { MAX_COURSE_PRESENTER_NAME_LENGTH } from '@sistemazero/core/course/presenter'
import { pythonCourseUnlockIssue } from '@sistemazero/studio/python-course-unlocks'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AdultCourseAccessContract } from '@/components/admin/adult-course-access-contract'
import { statusLabel } from '@/components/admin/status-badge'
import { useConfirm } from '@/components/admin/use-confirm'
import { ImageUploader } from '@/components/media/image-uploader'
import { TrailBadgeField } from '@/components/media/trail-badge-field'
import { StudioCourseBlocksPicker } from '@/components/studio/studio-course-blocks-picker'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  adjustedDistribution,
  COURSE_DISTRIBUTION_LABELS,
  type CourseDistributionChoice,
  courseDistributionOf,
  distributionRefusal,
} from '@/lib/course-distribution'
import { courseSaveError } from '@/lib/course-errors'
import { LIVE_MODALITY_HINT, modalityChangeWarning } from '@/lib/course-modality'
import { COMMUNITY_NAMES } from '@/lib/platform'
import { slugify } from '@/lib/slug'
import {
  COURSE_AUDIENCES,
  COURSE_LEARNER_LABELS,
  COURSE_MODALITY_LABELS,
  COURSE_STATUSES,
  COURSE_TIER_OPTIONS,
  type CourseView,
} from '@/lib/types'
import { CourseSaleOfferField } from './course-sale-offer-field'

/** Pré-preenchimento ao criar um curso a partir de um contexto (comunidade, Oficinas, pais). */
export interface CoursePrefill {
  audience?: string
  /** Oficinas ao vivo: "Criar curso ao vivo" abre o formulário já em Ao vivo. */
  modality?: CourseModality
  /** "Cursos para pais" abre o formulário já em Para pais. */
  learner?: CourseLearner
}

interface FormState {
  slug: string
  title: string
  subtitle: string
  description: string
  deliverable: string
  situations: string
  trailBadge: string | null
  coverImageUrl: string
  /** Quem apresenta o curso (Mesa da família, lote 4): nome até 80 e foto, como a capa. */
  presenterName: string
  presenterPhotoUrl: string
  salesPageUrl: string
  /** A oferta de venda do curso para pais (slug no catálogo); vazio = sem venda na plataforma. */
  salesOfferRef: string
  status: string
  audience: string
  /** Gravado ou ao vivo. */
  modality: CourseModality
  /** Para quem (só Kids). Curso para pais é gravado e não libera ferramentas do Estúdio. */
  learner: CourseLearner
  level: string
  track: string
  sequentialLock: boolean
  /** A atividade da seção abre depois do vídeo (cursos de quem está começando). */
  videoBeforeActivity: boolean
  /** Carga horária do certificado, em horas inteiras (texto do campo; 1 a 200). */
  workloadHours: string
  /** Blocos que este curso libera no Estúdio livre (currículo, 08/2026). */
  studioUnlockBlocks: string[]
  /** Curso gravado que pode ser usado em turma ao vivo (Oficinas). */
  liveCohortEligible: boolean
  /**
   * Jornada única (J6): curso da Jornada compartilhada ou específico de um app. A cópia antiga da
   * Jornada não é escolha (fica como está).
   */
  distribution: CourseDistributionChoice | 'journey_copy'
}

const EMPTY: FormState = {
  slug: '',
  title: '',
  subtitle: '',
  description: '',
  deliverable: '',
  situations: '',
  trailBadge: null,
  coverImageUrl: '',
  presenterName: '',
  presenterPhotoUrl: '',
  salesPageUrl: '',
  salesOfferRef: '',
  status: 'draft',
  // A operação hoje é Kids-first; Adult continua disponível no seletor.
  audience: 'kids',
  // Padrão GRAVADO: o curso ao vivo é escolhido de propósito (ou pelo atalho das Oficinas).
  modality: 'recorded',
  // Padrão: o curso é para a criança; o curso para pais é escolhido de propósito.
  learner: 'child',
  // Padrão: todo curso nasce Iniciante 2D (espelha os defaults das colunas no members).
  level: 'iniciante',
  track: '2d',
  // Padrão LIGADO (decisão da usuária): curso novo já trava as aulas em sequência.
  sequentialLock: true,
  // Padrão DESLIGADO: só os cursos de quem está começando ligam (decisão da usuária 03/10).
  videoBeforeActivity: false,
  // Padrão e mínimo de 1 hora (decisão da dona, 30/11/2026).
  workloadHours: String(DEFAULT_WORKLOAD_HOURS),
  studioUnlockBlocks: [],
  // Padrão DESLIGADO: a equipe marca de propósito o curso gravado que serve para turma.
  liveCohortEligible: false,
  // Curso Kids para a criança nasce específico do Kids; a Jornada é escolhida de propósito.
  distribution: 'kids',
}

function formFromCourse(c: CourseView): FormState {
  return {
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle ?? '',
    description: c.description ?? '',
    deliverable: c.deliverable ?? '',
    situations: (c.situations ?? []).join('\n'),
    trailBadge: c.trailBadge ?? null,
    coverImageUrl: c.coverImageUrl ?? '',
    presenterName: c.presenterName ?? '',
    presenterPhotoUrl: c.presenterPhotoUrl ?? '',
    salesPageUrl: c.salesPageUrl ?? '',
    salesOfferRef: c.salesOfferRef ?? '',
    status: c.status,
    audience: c.audience ?? 'adult',
    modality: courseModalityOf(c.modality),
    learner: courseLearnerOf(c.learner),
    level: c.level ?? 'iniciante',
    track: c.track ?? '2d',
    sequentialLock: c.sequentialLock ?? true,
    videoBeforeActivity: c.videoBeforeActivity ?? false,
    workloadHours: String(c.workloadHours ?? DEFAULT_WORKLOAD_HOURS),
    studioUnlockBlocks: c.studioUnlockBlocks ?? [],
    liveCohortEligible: c.liveCohortEligible ?? false,
    distribution:
      courseDistributionOf(c) ??
      adjustedDistribution(
        {
          audience: c.audience ?? 'adult',
          learner: courseLearnerOf(c.learner),
          modality: courseModalityOf(c.modality),
        },
        'kids',
      ),
  }
}

function formFromPrefill(prefill: CoursePrefill | undefined): FormState {
  if (!prefill) return EMPTY
  return {
    ...EMPTY,
    audience: prefill.audience ?? EMPTY.audience,
    modality: prefill.modality ?? EMPTY.modality,
    learner: prefill.learner ?? EMPTY.learner,
    distribution: adjustedDistribution(
      {
        audience: prefill.audience ?? EMPTY.audience,
        learner: prefill.learner ?? EMPTY.learner,
        modality: prefill.modality ?? EMPTY.modality,
      },
      EMPTY.distribution === 'journey_copy' ? 'kids' : EMPTY.distribution,
    ),
  }
}

/**
 * Dialog de criação/edição de curso — reusado pela listagem (`courses-client`) e
 * pelo editor do curso (`[courseId]`). Envia o payload COMPLETO sempre (o members
 * PRESERVA campos ausentes no PATCH, mas `salesPageUrl` ausente LIMPA a chave — por
 * isso mandar tudo é o contrato seguro).
 */
export function CourseFormDialog({
  open,
  onClose,
  editing,
  prefill,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  /** Curso em edição; `null` = criação. */
  editing: CourseView | null
  /** Só na criação: o contexto de onde o curso nasce (comunidade, Oficinas, pais). */
  prefill?: CoursePrefill
  /** Recebe o curso salvo quando o servidor o devolve (as Oficinas levam ao editor dele). */
  onSaved: (saved?: CourseView) => void | Promise<void>
}) {
  const [form, setForm] = useState<FormState>(EMPTY)
  const [saving, setSaving] = useState(false)
  // Slug auto do título só na CRIAÇÃO; para quando o autor edita o slug à mão.
  const [slugDirty, setSlugDirty] = useState(false)
  const { confirm, confirmDialog } = useConfirm()

  // Reinicializa o formulário toda vez que o dialog abre (ou troca de alvo aberto).
  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm(formFromCourse(editing))
      setSlugDirty(true)
    } else {
      setForm(formFromPrefill(prefill))
      setSlugDirty(false)
    }
  }, [open, editing, prefill])

  const isKids = form.audience === 'kids'
  // Curso ao vivo: a aula abre pela turma e pela data do encontro, sem trava sequencial.
  const isLive = form.modality === 'live'
  // Curso para pais (14/11/2026): feito pelo responsável, fora do Estúdio da criança.
  const isParents = isKids && form.learner === 'parents'
  // Quem apresenta aparece para o adulto (Família): o curso adulto e o curso para pais.
  const showsPresenter = form.audience === 'adult' || isParents
  // A origem muda só em rascunho (o Members recusa a troca num curso publicado).
  const distributionLocked = Boolean(editing && editing.status !== 'draft')
  // A escolha da pessoa fica guardada; a origem efetiva volta ao padrão do público só enquanto a
  // escolha não vale (e volta a ela quando valer de novo). Travado, o curso fica como está: o
  // destino do curso específico acompanha o público pela regra do banco.
  const effectiveDistribution: CourseDistributionChoice | 'journey_copy' =
    form.distribution === 'journey_copy' || distributionLocked
      ? form.distribution
      : adjustedDistribution(form, form.distribution)
  const studioUnlockRule = isLive
    ? 'A conclusão da oficina concede estes blocos, sem exigir publicação no Mural. O uso no Estúdio Completo depende do acesso ao produto.'
    : isKids
      ? // O members concede os blocos com o fato de conclusão do curso, sem pedir o Mural.
        'A criança recebe as ferramentas quando conclui todas as aulas.'
      : 'O aluno adulto recebe estes blocos ao concluir o curso. A criação livre também verifica a licença da ferramenta.'

  /**
   * Avisos PRÉ-SALVAR (informar, nunca bloquear além do que o server já bloqueia):
   * checklist da TRANSIÇÃO p/ publicado + mudança de audiência com matrícula ativa.
   * Zero avisos → salva direto, sem fricção.
   */
  async function collectSaveWarnings(): Promise<string[]> {
    const warnings: string[] = []
    const modalityWarning = editing
      ? modalityChangeWarning(courseModalityOf(editing.modality), form.modality)
      : null
    if (modalityWarning) warnings.push(modalityWarning)
    const publishing = form.status === 'published' && editing?.status !== 'published'
    if (publishing) {
      if (!form.coverImageUrl.trim())
        warnings.push('O curso está sem imagem de capa: o cartão dele no catálogo fica sem arte.')
      if (!form.description.trim()) warnings.push('O curso está sem descrição.')
    }
    // Mudança de AUDIÊNCIA de curso publicado: avisa quando há matrícula ativa
    // (fetch falhou → avisa sempre; limitação aceita: matrícula só por chave-mestra
    // não casa o filtro por courseRef).
    if (
      editing &&
      form.audience !== (editing.audience ?? 'adult') &&
      editing.status === 'published'
    ) {
      let suffix = ''
      try {
        const res = await apiGet<{ total: number }>(
          `/api/members?courseRef=${encodeURIComponent(editing.slug)}&status=active&limit=1`,
        )
        if (res.total === 0) return warnings // sem matrícula → troca sem fricção
        suffix =
          res.total === 1
            ? ' A conta que tem matrícula continua com acesso, mas'
            : ` As ${res.total} contas que têm matrícula continuam com acesso, mas`
      } catch {
        suffix = ' Quem tem matrícula continua com acesso, mas'
      }
      warnings.push(
        `Trocar a comunidade leva o curso para a outra.${suffix} ele sai do catálogo de agora. Curso da Comunidade dos Criadores fica fora do acesso a "todos os cursos".`,
      )
    }
    return warnings
  }

  async function save() {
    const rewardIssue = pythonCourseUnlockIssue(form.studioUnlockBlocks)
    if (rewardIssue) {
      toast.error(rewardIssue)
      return
    }
    if (!form.title.trim() || !form.slug.trim()) {
      toast.error('Preencha o título e o endereço do curso.')
      return
    }
    if (!isWorkloadHours(Number(form.workloadHours.trim()))) {
      toast.error(`A carga horária é um número inteiro de horas, de 1 a ${MAX_WORKLOAD_HOURS}.`)
      return
    }
    if (showsPresenter && form.presenterName.trim().length > MAX_COURSE_PRESENTER_NAME_LENGTH) {
      toast.error(
        `O nome de quem apresenta cabe em ${MAX_COURSE_PRESENTER_NAME_LENGTH} caracteres.`,
      )
      return
    }
    if (
      showsPresenter &&
      form.presenterPhotoUrl.trim() &&
      !/^https?:\/\//i.test(form.presenterPhotoUrl.trim())
    ) {
      toast.error(
        'A foto de quem apresenta precisa ser um endereço completo, começando com https://.',
      )
      return
    }
    if (form.salesPageUrl.trim() && !/^https?:\/\//i.test(form.salesPageUrl.trim())) {
      toast.error('A página de vendas precisa ser um endereço completo, começando com https://.')
      return
    }
    setSaving(true)
    const warnings = await collectSaveWarnings()
    if (warnings.length > 0) {
      setSaving(false)
      confirm({
        title: form.status === 'published' ? 'Publicar mesmo assim?' : 'Salvar mesmo assim?',
        message: (
          <ul className="list-disc space-y-1 pl-5">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        ),
        confirmText: 'Salvar mesmo assim',
        onConfirm: () => doSave(),
      })
      return
    }
    await doSave()
  }

  async function doSave() {
    setSaving(true)
    try {
      const payload = {
        slug: form.slug.trim(),
        title: form.title.trim(),
        subtitle: form.subtitle.trim() ? form.subtitle.trim() : null,
        description: form.description.trim() ? form.description.trim() : null,
        // "Você vai entregar" (o curso do Arquiteto mostra ao lado das aulas). Vazio limpa.
        deliverable: form.deliverable.trim() ? form.deliverable.trim() : null,
        // "Situações e mudanças" (curso usado como desafio): uma por linha; vazio limpa.
        situations: form.situations
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        trailBadge: form.trailBadge,
        coverImageUrl: form.coverImageUrl.trim() ? form.coverImageUrl.trim() : null,
        // Quem apresenta: só nos cursos que o adulto lê (o adulto e o curso para pais), sempre
        // enviado ali (vazio apaga). No curso da criança não vai: o PATCH preserva o guardado.
        ...(showsPresenter
          ? {
              presenterName: form.presenterName.trim() || null,
              presenterPhotoUrl: form.presenterPhotoUrl.trim() || null,
            }
          : {}),
        salesPageUrl: form.salesPageUrl.trim() ? form.salesPageUrl.trim() : null,
        // SEMPRE enviado: a venda do curso para pais pelo mini checkout. Fora do curso para pais
        // vai `null` (o curso da criança não é vendido pela área dos pais).
        salesOfferRef: isParents && form.salesOfferRef ? form.salesOfferRef : null,
        status: form.status,
        // SEMPRE enviado (explícito > depender do preserve do members no PATCH).
        audience: form.audience,
        // SEMPRE enviado: o members antigo descarta o campo; o novo só recusa a TROCA de
        // modalidade de um curso que já tem turma (409 com o recado, mostrado no toast).
        modality: form.modality,
        // SEMPRE enviado: curso para pais só existe no Kids (no adulto vai sempre `child`).
        learner: isKids ? form.learner : 'child',
        level: form.level,
        track: form.track,
        sequentialLock: form.sequentialLock,
        videoBeforeActivity: form.videoBeforeActivity,
        workloadHours: Number(form.workloadHours.trim()),
        // SEMPRE enviado (como os demais): o members PRESERVA quando ausente, então
        // omitir aqui esconderia uma limpeza intencional do professor.
        studioUnlockBlocks: form.studioUnlockBlocks,
        // SEMPRE enviado: só vale no curso gravado (o ao vivo já é de turma). Desmarcar num
        // curso com turma volta 409 com o recado, mostrado no toast.
        liveCohortEligible: form.modality === 'recorded' && !isParents && form.liveCohortEligible,
        // A cópia antiga da Jornada não muda de origem: o campo não vai.
        ...(effectiveDistribution === 'journey_copy'
          ? {}
          : { distribution: effectiveDistribution }),
      }
      let saved: CourseView | undefined
      if (editing) {
        // O PATCH do members EXIGE `version` (concorrência otimista → 409 se
        // defasada); o POST NÃO aceita o campo. Sem ele, o body reprovava na
        // validação do members ("on":"body") em toda edição de curso.
        saved = await apiSend<CourseView>(`/api/members/courses/${editing.id}`, 'PATCH', {
          ...payload,
          version: editing.version,
        })
        toast.success('Curso atualizado.')
      } else {
        saved = await apiSend<CourseView>('/api/members/courses', 'POST', payload)
        toast.success('Curso criado.')
      }
      onClose()
      await onSaved(saved && typeof saved === 'object' && 'id' in saved ? saved : undefined)
    } catch (err) {
      const apiErr = err as ApiError
      const mapped = courseSaveError(
        apiErr.code,
        apiErr.message ?? 'Não foi possível salvar o curso. Tente de novo.',
      )
      toast.error(mapped.message)
      if (mapped.hint === 'reload') await onSaved() // a listagem re-busca por trás
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? 'Editar dados do curso' : 'Novo curso'}
      description={
        editing ? editing.title : 'O curso nasce como rascunho. Os módulos e as aulas vêm depois.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Spinner /> : null}
            Salvar
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {confirmDialog}
        <Field label="Título" htmlFor="title" hint="O endereço sai do título sozinho.">
          <Input
            id="title"
            value={form.title}
            onChange={(e) => {
              const title = e.target.value
              setForm((f) => ({
                ...f,
                title,
                ...(!editing && !slugDirty ? { slug: slugify(title) } : {}),
              }))
            }}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Endereço"
            htmlFor="slug"
            hint="Aparece no link do curso (/cursos/endereço) e nas matrículas. Só letras minúsculas, números e hífens."
          >
            <Input
              id="slug"
              value={form.slug}
              onChange={(e) => {
                setSlugDirty(true)
                setForm((f) => ({ ...f, slug: e.target.value }))
              }}
            />
          </Field>
          <Field label="Situação" htmlFor="cstatus">
            <Select
              id="cstatus"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              {COURSE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s, 'catalog')}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field
          label="Comunidade"
          htmlFor="caudience"
          hint="Onde o curso aparece. Curso da Comunidade dos Criadores fica fora do acesso a todos os cursos: cada criança entra pela matrícula dele."
        >
          <Select
            id="caudience"
            value={form.audience}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                audience: e.target.value,
                // Curso para pais só existe no Kids.
                learner: e.target.value === 'kids' ? f.learner : 'child',
              }))
            }
          >
            {COURSE_AUDIENCES.map((a) => (
              <option key={a} value={a}>
                {COMMUNITY_NAMES[a]}
              </option>
            ))}
          </Select>
        </Field>
        {isKids ? (
          <Field
            label="Para quem"
            htmlFor="clearner"
            hint="Curso para pais aparece só em Cursos para pais, na área dos pais. É gravado e não dá XP."
          >
            <Select
              id="clearner"
              value={form.learner}
              onChange={(e) => {
                const learner: CourseLearner = e.target.value === 'parents' ? 'parents' : 'child'
                setForm((f) => ({
                  ...f,
                  learner,
                  // Curso para pais é gravado e sem ferramentas do Estúdio.
                  modality: learner === 'parents' ? 'recorded' : f.modality,
                  studioUnlockBlocks: learner === 'parents' ? [] : f.studioUnlockBlocks,
                }))
              }}
            >
              <option value="child">{COURSE_LEARNER_LABELS.child}</option>
              <option value="parents">{COURSE_LEARNER_LABELS.parents}</option>
            </Select>
          </Field>
        ) : null}
        <Field
          label="Modalidade"
          htmlFor="cmodality"
          hint={
            editing
              ? `${LIVE_MODALITY_HINT} Trocar depois só vale enquanto o curso não tem turma.`
              : LIVE_MODALITY_HINT
          }
        >
          <Select
            id="cmodality"
            value={form.modality}
            onChange={(e) => {
              const modality: CourseModality = e.target.value === 'live' ? 'live' : 'recorded'
              setForm((f) => ({ ...f, modality }))
            }}
          >
            <option value="recorded">{COURSE_MODALITY_LABELS.recorded}</option>
            <option value="live" disabled={isParents}>
              {COURSE_MODALITY_LABELS.live}
            </option>
          </Select>
        </Field>
        {form.modality === 'recorded' && !isParents ? (
          <Field
            label="Turma ao vivo"
            htmlFor="clivecohort"
            hint="Marque quando as aulas deste curso servem para um encontro com educador. A família da turma recebe só as aulas dos encontros, não o curso inteiro. Com turma montada, a opção não sai mais."
          >
            <label
              htmlFor="clivecohort"
              className="flex items-center gap-2 text-muted-foreground text-sm"
            >
              <input
                id="clivecohort"
                type="checkbox"
                checked={form.liveCohortEligible}
                onChange={(e) => setForm((f) => ({ ...f, liveCohortEligible: e.target.checked }))}
                className="size-4"
              />
              Pode ser usado em turma ao vivo
            </label>
          </Field>
        ) : null}
        {form.distribution === 'journey_copy' ? (
          <Field label="Origem do curso">
            <p className="text-sm text-muted-foreground">
              Cópia antiga de um curso canônico, feita para os adultos. Ela sai do catálogo quando
              os apps passam a ler o curso canônico, e a origem não muda.
            </p>
          </Field>
        ) : (
          <Field
            label="Origem do curso"
            htmlFor="cdistribution"
            hint={
              distributionLocked
                ? 'Para mudar a origem, deixe o curso em rascunho primeiro: quem já começou em um app perderia o acesso.'
                : effectiveDistribution !== form.distribution
                  ? `${COURSE_DISTRIBUTION_LABELS[form.distribution]} não vale com este público, "Para quem" ou modalidade. Enquanto for assim, o curso fica como ${COURSE_DISTRIBUTION_LABELS[effectiveDistribution as CourseDistributionChoice].toLowerCase()}.`
                  : 'O curso canônico é um só para o Kids, o Família e o Escola: a criança estuda no Kids e o adulto no Família ou no Escola, cada um com o seu progresso. O curso específico aparece só no app dele.'
            }
          >
            <Select
              id="cdistribution"
              value={effectiveDistribution}
              disabled={distributionLocked}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  distribution: e.target.value as CourseDistributionChoice,
                }))
              }
            >
              {(Object.keys(COURSE_DISTRIBUTION_LABELS) as CourseDistributionChoice[]).map(
                (choice) => (
                  <option
                    key={choice}
                    value={choice}
                    disabled={Boolean(distributionRefusal(form, choice))}
                  >
                    {COURSE_DISTRIBUTION_LABELS[choice]}
                  </option>
                ),
              )}
            </Select>
          </Field>
        )}
        <Field
          label="Configuração das ferramentas e tipo de jogo"
          htmlFor="clevel"
          tooltip="Configuração histórica do Estúdio e tipo de jogo (2D ou 3D). Os nomes das opções são preservados para manter a compatibilidade dos cursos e das ferramentas."
          hint="A dificuldade pedagógica por tema e faixa fica na aba Faixa e marcações do curso."
        >
          {/* UM select que escreve os DOIS campos (level + track). */}
          <Select
            id="clevel"
            value={`${form.level}:${form.track}`}
            onChange={(e) => {
              const [level, track] = e.target.value.split(':')
              setForm((f) => ({ ...f, level: level ?? f.level, track: track ?? f.track }))
            }}
          >
            {COURSE_TIER_OPTIONS.map((o) => (
              <option key={`${o.level}:${o.track}`} value={`${o.level}:${o.track}`}>
                {o.label}
              </option>
            ))}
            {/* `lenda` continua no enum do members (cursos antigos), fora de COURSE_TIER_OPTIONS:
                a opção existe para o curso antigo abrir e salvar sem perder a configuração. */}
            <option value="lenda:2d">Lenda (classificação histórica)</option>
          </Select>
        </Field>
        {!isKids ? (
          <AdultCourseAccessContract
            slug={form.slug}
            live={isLive}
            blocks={form.studioUnlockBlocks.length}
          />
        ) : null}
        {/* Cursos e oficinas concedem os IDs configurados. A conclusão ao vivo não
            exige Mural nem altera a elegibilidade dos cursos gravados. */}
        {/* Curso para pais não mexe no Estúdio da criança: sem ferramentas a liberar. */}
        {isParents ? null : (
          <Field
            label="Ferramentas que este curso libera no Estúdio"
            tooltip={`Liste os blocos que este curso usa, inclusive os fundamentos que já apareceram em cursos anteriores. ${studioUnlockRule} A caixa de ferramentas soma tudo que ${isKids ? 'ela' : 'o aluno'} já conquistou, sem repetir.`}
          >
            <StudioCourseBlocksPicker
              key={editing ? `${editing.id}:${editing.version}` : 'new-course'}
              value={form.studioUnlockBlocks}
              onChange={(next) => setForm((f) => ({ ...f, studioUnlockBlocks: next }))}
            />
            <p className="mt-1.5 text-muted-foreground text-xs">{studioUnlockRule}</p>
            <p className="mt-1 text-muted-foreground text-xs">
              {form.studioUnlockBlocks.length === 0
                ? isKids
                  ? 'Nenhum bloco: este curso não muda a caixa de ferramentas da criança.'
                  : 'Nenhum bloco: este curso não acrescenta ferramentas à paleta do aluno.'
                : `${form.studioUnlockBlocks.length} ${form.studioUnlockBlocks.length === 1 ? 'bloco' : 'blocos'}. As extensões saem sozinhas dos blocos escolhidos.`}
            </p>
            {/* O fluxo real da autora é subir a lista de blocos USADOS no curso, então a
                repetição dos fundamentos é o normal, não um erro. A paleta deduplica e a
                comemoração compara com o que a CRIANÇA tem: ela só festeja o que é novo
                para ela. */}
            <p className="mt-1 text-muted-foreground text-xs">
              {isKids
                ? 'Pode repetir blocos de outros cursos sem problema: a criança recebe só os que ainda não tem.'
                : 'Pode repetir blocos de outros cursos: o aluno recebe apenas os que ainda não tem.'}
            </p>
            {/* A garantia pedida pela usuária, dita ao operador: tirar um bloco daqui muda o
                que recebe quem ainda não ganhou a ferramenta, nunca revoga um grant existente. */}
            <p className="mt-1 text-muted-foreground text-xs">
              Tirar um bloco daqui vale para quem ainda não recebeu a ferramenta. Quem já recebeu
              não perde.
            </p>
          </Field>
        )}
        {/* No curso ao vivo a aula abre pela vaga na turma e pela data do encontro: a trava
            sequencial e o "vídeo antes da atividade" (não há bloco de vídeo) não se aplicam. */}
        {isLive ? null : (
          <>
            <Field
              label="Aulas em ordem"
              htmlFor="csequentiallock"
              hint="Cada aula abre quando a anterior termina. Desligado, dá para pular entre as aulas."
            >
              <label
                htmlFor="csequentiallock"
                className="flex items-center gap-2 text-muted-foreground text-sm"
              >
                <input
                  id="csequentiallock"
                  type="checkbox"
                  checked={form.sequentialLock}
                  onChange={(e) => setForm((f) => ({ ...f, sequentialLock: e.target.checked }))}
                  className="size-4"
                />
                Abrir uma aula de cada vez
              </label>
            </Field>
            <Field
              label="Ver o vídeo antes de fazer a parte"
              htmlFor="cvideobeforeactivity"
              hint="Em qualquer faixa, o jogo, a experiência ou o editor (Estúdio, Pinta, Molda e Pensa) abre depois que o aluno assiste a 95% do vídeo da parte. Depois, ele pode rever o vídeo enquanto pratica. Desmarque para permitir que pratique desde o início. A prévia do Admin fica livre."
            >
              <label
                htmlFor="cvideobeforeactivity"
                className="flex items-center gap-2 text-muted-foreground text-sm"
              >
                <input
                  id="cvideobeforeactivity"
                  type="checkbox"
                  checked={form.videoBeforeActivity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, videoBeforeActivity: e.target.checked }))
                  }
                  className="size-4"
                />
                Trancar a atividade até o vídeo ser visto
              </label>
            </Field>
          </>
        )}
        <Field
          label="Carga horária (horas)"
          htmlFor="workload-hours"
          hint="Sai no certificado e na validação. Conte o tempo dos vídeos e o de fazer as atividades. Mínimo de 1 hora."
        >
          <Input
            id="workload-hours"
            type="number"
            inputMode="numeric"
            min={MIN_WORKLOAD_HOURS}
            max={MAX_WORKLOAD_HOURS}
            step={1}
            className="w-32"
            value={form.workloadHours}
            onChange={(e) => setForm((f) => ({ ...f, workloadHours: e.target.value }))}
          />
        </Field>
        <Field label="Subtítulo" htmlFor="subtitle" hint="Opcional.">
          <Input
            id="subtitle"
            value={form.subtitle}
            onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
          />
        </Field>
        <Field label="Descrição" htmlFor="desc" hint="Opcional.">
          <Textarea
            id="desc"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </Field>
        <Field
          label="Você vai entregar"
          htmlFor="deliverable"
          hint="Opcional. O que a criança entrega no fim do curso, em uma ou duas frases. Aparece ao lado das aulas."
        >
          <Textarea
            id="deliverable"
            maxLength={400}
            value={form.deliverable}
            onChange={(e) => setForm((f) => ({ ...f, deliverable: e.target.value }))}
          />
        </Field>
        <Field
          label="Situações e mudanças"
          htmlFor="situations"
          hint='Opcional. Para curso usado como desafio: uma situação por linha (até 6), como "Patrulha → vê o jogador → Perseguição".'
        >
          <Textarea
            id="situations"
            value={form.situations}
            onChange={(e) => setForm((f) => ({ ...f, situations: e.target.value }))}
          />
        </Field>
        <Field
          label="Imagem de capa"
          htmlFor="cover"
          hint="Opcional. Envie um arquivo ou cole o link de uma imagem."
        >
          <ImageUploader
            inputId="cover"
            scope="course"
            value={form.coverImageUrl}
            onChange={(url) => setForm((f) => ({ ...f, coverImageUrl: url }))}
          />
        </Field>
        <TrailBadgeField
          kind="course"
          title={form.title}
          value={form.trailBadge}
          onChange={(trailBadge) => setForm((f) => ({ ...f, trailBadge }))}
        />
        {showsPresenter ? (
          <>
            <Field
              label="Quem apresenta"
              htmlFor="presenterName"
              hint={`Opcional. O nome que aparece no curso, como "com Helena". Até ${MAX_COURSE_PRESENTER_NAME_LENGTH} caracteres.`}
            >
              <Input
                id="presenterName"
                maxLength={MAX_COURSE_PRESENTER_NAME_LENGTH}
                value={form.presenterName}
                onChange={(e) => setForm((f) => ({ ...f, presenterName: e.target.value }))}
              />
            </Field>
            <Field
              label="Foto de quem apresenta"
              htmlFor="presenterPhoto"
              hint="Opcional. Envie um arquivo ou cole o link de uma imagem."
            >
              <ImageUploader
                inputId="presenterPhoto"
                scope="course"
                value={form.presenterPhotoUrl}
                onChange={(url) => setForm((f) => ({ ...f, presenterPhotoUrl: url }))}
              />
            </Field>
          </>
        ) : null}
        <Field
          label="Página de vendas"
          htmlFor="salesPageUrl"
          hint='Para onde vai quem ainda não tem acesso e clica no curso trancado em "Todos os cursos". Em branco, vai para a página de vendas de sempre.'
        >
          <Input
            id="salesPageUrl"
            type="url"
            placeholder="https://sistemazero.com.br/oferta/..."
            value={form.salesPageUrl}
            onChange={(e) => setForm((f) => ({ ...f, salesPageUrl: e.target.value }))}
          />
        </Field>
        {isParents ? (
          <CourseSaleOfferField
            audience={form.audience}
            courseSlug={form.slug}
            value={form.salesOfferRef}
            onChange={(salesOfferRef) => setForm((f) => ({ ...f, salesOfferRef }))}
          />
        ) : null}
      </div>
    </Dialog>
  )
}
