import type { AiCreditsMeter } from '@sistemazero/core/ai-credits'
import {
  PENSA_BOARD_PLAN_LIMITS,
  type PensaBoardDocument,
  type PensaBoardMission,
  PensaBoardMissionsSuggestionSchema,
  type PensaBoardPlan,
} from '@sistemazero/core/pensa'
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'
import { PensaApiError, type PensaTransport } from '../../core/types'
import { AdDialog } from './AdultPanels'
import { AdIcon } from './icons'
import {
  ADULT_CARD_KINDS,
  addAnnotation,
  adultCardKind,
  manualMissions,
  planCandidates,
} from './model'

/**
 * Do quadro ao plano (canvas "Escolher os cartões", "Como montar", "Revisar as missões",
 * "Plano de jogo" e os estados). O quadro nunca muda aqui: o plano mora em `doc.plan`, e só o
 * "Confirmar plano" grava.
 */
export type PlanTime = NonNullable<PensaBoardPlan['time']>
export type PlanDevice = NonNullable<PensaBoardPlan['device']>

const TIMES: { value: PlanTime; label: string }[] = [
  { value: '20min', label: 'Uns 20 minutos' },
  { value: '1h', label: 'Uma hora' },
  { value: 'mais', label: 'Mais que isso' },
  { value: 'nao-sei', label: 'Ainda não sei' },
]
const DEVICES: { value: PlanDevice; label: string }[] = [
  { value: 'computador', label: 'No computador' },
  { value: 'celular', label: 'No celular' },
  { value: 'os-dois', label: 'Nos dois' },
]

const STEPS = ['Escolher os cartões', 'Como montar', 'Revisar as missões'] as const

function cards(count: number) {
  return count === 1 ? '1 cartão' : `${count} cartões`
}
function missionsText(count: number) {
  return count === 1 ? '1 missão' : `${count} missões`
}
function nowIso() {
  return new Date().toISOString()
}
function logEntry(text: string) {
  return { at: nowIso(), text: text.slice(0, PENSA_BOARD_PLAN_LIMITS.logChars) }
}
function withLog(plan: PensaBoardPlan, text: string): PensaBoardPlan {
  const log = [...plan.log, logEntry(text)]
  return { ...plan, log: log.slice(-PENSA_BOARD_PLAN_LIMITS.log) }
}

/** O nome de um cartão de onde a missão veio ("Desafio"). */
function sourceName(doc: PensaBoardDocument, id: string) {
  const node = doc.nodes.find((item) => item.id === id)
  return node ? ADULT_CARD_KINDS[adultCardKind(node)].name : null
}

/** Um plano tem progresso quando alguma missão de agora já foi feita. */
export function planHasProgress(plan: PensaBoardPlan | undefined) {
  return Boolean(plan?.missions.some((mission) => !mission.later && mission.doneAt))
}

export function planCounts(plan: PensaBoardPlan) {
  const now = plan.missions.filter((mission) => !mission.later)
  return { done: now.filter((mission) => mission.doneAt).length, total: now.length }
}

function PlanSteps({ step }: { step: 0 | 1 | 2 }) {
  return (
    <ol className="pz-ad-steps" aria-label="Passos do plano">
      {STEPS.map((label, index) => (
        <li
          key={label}
          className={index === step ? 'is-on' : index < step ? 'is-ok' : undefined}
          aria-current={index === step ? 'step' : undefined}
        >
          <span className="pz-ad-step-n" aria-hidden="true">
            {index < step ? <AdIcon name="check" size={14} /> : index + 1}
          </span>
          {label}
        </li>
      ))}
    </ol>
  )
}

function PlanBar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="pz-ad-planbar">
      <h1 className="pz-ad-planbar-title">
        <span className="pz-ad-tile" data-tool="pensa" aria-hidden="true">
          <AdIcon name="flag" size={20} />
        </span>
        {title}
      </h1>
      {children}
    </div>
  )
}

type Method = 'suggest' | 'manual'
type DraftMission = Pick<PensaBoardMission, 'id' | 'text' | 'from' | 'later'>

export interface PlanFlowProps {
  doc: PensaBoardDocument
  boardId: string | null
  /** A revisão guardada (a sugestão só sai com o quadro guardado). */
  revision: number | null
  saved: boolean
  transport: PensaTransport
  /** A conta tem a sugestão automática. */
  aiAllowed: boolean
  credits: AiCreditsMeter
  readOnly: boolean
  /** "Voltar ao quadro sem criar". */
  onCancel(): void
  /** "Confirmar plano": grava o plano no quadro e abre o "Plano de jogo". */
  onConfirm(plan: PensaBoardPlan, previousWithProgress: boolean): Promise<void> | void
}

/** Os três passos do plano. Cancelar em qualquer passo não muda o quadro. */
export function PlanFlow(props: PlanFlowProps) {
  const { doc, credits } = props
  const candidates = useMemo(() => planCandidates(doc), [doc])
  const [step, setStep] = useState<0 | 1 | 2>(0)
  const [chosen, setChosen] = useState<Set<string>>(
    () => new Set(candidates.map((item) => item.node.id)),
  )
  const noCredits = credits.state === 'exhausted'
  const canSuggest = props.aiAllowed && !noCredits
  const [method, setMethod] = useState<Method>(canSuggest ? 'suggest' : 'manual')
  const [time, setTime] = useState<PlanTime | null>(null)
  const [device, setDevice] = useState<PlanDevice | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [source, setSource] = useState<PensaBoardPlan['source']>('manual')
  const [missions, setMissions] = useState<DraftMission[]>([])
  const [confirmReplace, setConfirmReplace] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const alive = useRef(true)
  useEffect(
    () => () => {
      alive.current = false
    },
    [],
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: o título de cada passo recebe o foco.
  useEffect(() => heading.current?.focus(), [step])

  const picked = candidates.filter((item) => chosen.has(item.node.id))
  const pickedIds = picked.map((item) => item.node.id)
  const previousWithProgress = planHasProgress(doc.plan)

  function toggle(id: string) {
    setChosen((old) => {
      const next = new Set(old)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function startManual() {
    setSource('manual')
    setMissions(
      manualMissions(doc, pickedIds).map(({ id, text, from, later }) => ({
        id,
        text,
        from,
        later,
      })),
    )
    setFailed(null)
    setStep(2)
  }

  async function suggest() {
    if (!props.boardId || props.revision === null || !props.saved) return
    setBusy(true)
    setFailed(null)
    try {
      const answer = PensaBoardMissionsSuggestionSchema.parse(
        await props.transport.request(`/boards/${props.boardId}/missions`, {
          method: 'POST',
          body: {
            requestId: crypto.randomUUID(),
            revision: props.revision,
            nodeIds: pickedIds.slice(0, PENSA_BOARD_PLAN_LIMITS.suggestCards),
            time,
            device,
          },
        }),
      )
      if (!alive.current) return
      setSource('suggestion')
      setMissions(
        answer.missions.map((mission) => ({
          id: crypto.randomUUID(),
          text: mission.text,
          from: mission.from,
          later: mission.later,
        })),
      )
      setStep(2)
    } catch (error) {
      if (!alive.current) return
      if (error instanceof PensaApiError && error.code === 'REVISION_CONFLICT') {
        setFailed(error.message)
        setStep(0)
      } else if (error instanceof PensaApiError && error.code === 'CREDITS_UNAVAILABLE')
        setFailed('Você não tem créditos agora. Escrever as missões você mesmo continua igual.')
      else setFailed('Não deu para montar a sugestão agora.')
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  function buildPlan(): PensaBoardPlan | null {
    const clean = missions
      .map((mission) => ({ ...mission, text: mission.text.trim().replace(/\s+/g, ' ') }))
      .filter((mission) => mission.text)
      .slice(0, PENSA_BOARD_PLAN_LIMITS.missions)
    if (!clean.length) return null
    const plan: PensaBoardPlan = {
      createdAt: nowIso(),
      source,
      sourceNodeIds: pickedIds.slice(0, 100),
      time,
      device,
      missions: clean.map((mission) => ({
        id: mission.id,
        text: mission.text.slice(0, PENSA_BOARD_PLAN_LIMITS.missionChars),
        from: mission.from.slice(0, PENSA_BOARD_PLAN_LIMITS.missionSources),
        later: mission.later,
        doneAt: null,
      })),
      log: [],
    }
    return withLog(
      plan,
      source === 'suggestion'
        ? 'Você montou o plano com a sugestão.'
        : 'Você montou o plano escrevendo as missões.',
    )
  }

  async function confirm() {
    const plan = buildPlan()
    if (!plan) return
    if (previousWithProgress && !confirmReplace) {
      setConfirmReplace(true)
      return
    }
    setBusy(true)
    try {
      await props.onConfirm(plan, previousWithProgress)
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  const now = missions.filter((mission) => !mission.later)
  const later = missions.filter((mission) => mission.later)

  function patch(id: string, change: Partial<DraftMission>) {
    setMissions((old) =>
      old.map((mission) => (mission.id === id ? { ...mission, ...change } : mission)),
    )
  }
  function move(id: string, direction: -1 | 1) {
    setMissions((old) => {
      const list = old.filter((mission) => mission.later === old.find((m) => m.id === id)?.later)
      const index = list.findIndex((mission) => mission.id === id)
      const other = list[index + direction]
      if (!other) return old
      const a = old.findIndex((mission) => mission.id === id)
      const b = old.findIndex((mission) => mission.id === other.id)
      const next = [...old]
      ;[next[a], next[b]] = [next[b] as DraftMission, next[a] as DraftMission]
      return next
    })
  }

  const missionRow = (mission: DraftMission, index: number, list: DraftMission[]) => {
    const n = missions.indexOf(mission) + 1
    const names = [...new Set(mission.from.map((id) => sourceName(doc, id)).filter(Boolean))]
    return (
      <li key={mission.id} className="pz-ad-mission">
        <span className="pz-ad-mission-n" aria-hidden="true">
          {n}
        </span>
        <div className="pz-ad-mission-body">
          <label className="pz-sr-only" htmlFor={`pz-ad-m-${mission.id}`}>
            Missão {n}
          </label>
          <textarea
            id={`pz-ad-m-${mission.id}`}
            rows={2}
            value={mission.text}
            maxLength={PENSA_BOARD_PLAN_LIMITS.missionChars}
            onChange={(event) => patch(mission.id, { text: event.target.value })}
          />
          {names.length ? (
            <span className="pz-ad-mission-from">
              {names.map((name) => (
                <span key={name} className="pz-ad-tag">
                  De: {name}
                </span>
              ))}
            </span>
          ) : null}
        </div>
        <div className="pz-ad-mission-actions">
          <button
            type="button"
            className="pz-ad-ib"
            aria-label={`Subir a missão ${n}`}
            disabled={index === 0}
            onClick={() => move(mission.id, -1)}
          >
            <AdIcon name="up" size={18} />
          </button>
          <button
            type="button"
            className="pz-ad-ib"
            aria-label={`Descer a missão ${n}`}
            disabled={index === list.length - 1}
            onClick={() => move(mission.id, 1)}
          >
            <AdIcon name="down" size={18} />
          </button>
          <button
            type="button"
            className="pz-ad-btn is-small"
            onClick={() => patch(mission.id, { later: !mission.later })}
          >
            {mission.later ? 'Trazer para agora' : 'Deixar para depois'}
          </button>
          <button
            type="button"
            className="pz-ad-ib is-danger"
            aria-label={`Apagar a missão ${n}`}
            onClick={() => setMissions((old) => old.filter((item) => item.id !== mission.id))}
          >
            <AdIcon name="trash" size={18} />
          </button>
        </div>
      </li>
    )
  }

  return (
    <div className="pz-ad-flow">
      <PlanBar title="Montar plano de jogo">
        <PlanSteps step={step} />
        <button type="button" className="pz-ad-btn pz-ad-planbar-end" onClick={props.onCancel}>
          Voltar ao quadro sem criar
        </button>
      </PlanBar>

      <div className="pz-ad-flow-body">
        {step === 0 ? (
          <div className="pz-ad-cols">
            <section className="pz-ad-pnl">
              <h2 ref={heading} tabIndex={-1}>
                O que entra no plano?
              </h2>
              <p className="pz-ad-muted">
                Só os cartões com texto aparecem aqui. Desmarque o que não deve virar missão.
              </p>
              {failed ? (
                <p className="pz-ad-alert" role="alert">
                  <AdIcon name="alert" size={18} />
                  {failed}
                </p>
              ) : null}
              <ul className="pz-ad-pick">
                {candidates.map(({ node, kind }) => (
                  <li key={node.id}>
                    <label data-kind={kind}>
                      <input
                        type="checkbox"
                        checked={chosen.has(node.id)}
                        onChange={() => toggle(node.id)}
                      />
                      <span className="pz-ad-ki">
                        <AdIcon name={ADULT_CARD_KINDS[kind].icon} size={16} />
                      </span>
                      <span>
                        <b>{ADULT_CARD_KINDS[kind].name}</b>
                        <span className="pz-ad-pick-text">{node.text.trim()}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
            <aside className="pz-ad-pnl">
              <h3>Vai ser usado para montar as missões</h3>
              {picked.length ? (
                <ol className="pz-ad-used">
                  {picked.map(({ node }) => (
                    <li key={node.id}>{node.text.trim()}</li>
                  ))}
                </ol>
              ) : (
                <p className="pz-ad-muted">Nenhum cartão escolhido.</p>
              )}
              <div className="pz-ad-note">
                <b>Fica no quadro</b>
                <p>
                  Imagens, etiquetas, referências e ligações não entram no plano. O quadro não muda.
                </p>
              </div>
            </aside>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="pz-ad-how">
            <h2 ref={heading} tabIndex={-1}>
              Como você quer montar as missões?
            </h2>
            <div className="pz-ad-options" role="radiogroup" aria-label="Como montar">
              {props.aiAllowed ? (
                <label className={`pz-ad-option${!canSuggest ? ' is-off' : ''}`}>
                  <input
                    type="radio"
                    name="pz-ad-method"
                    checked={method === 'suggest'}
                    disabled={!canSuggest}
                    onChange={() => setMethod('suggest')}
                  />
                  <span className="pz-ad-option-body">
                    <b>Sugerir as missões a partir dos cartões</b>
                    <span>
                      Os {picked.length} textos escolhidos viram uma lista de missões em ordem. Você
                      revisa tudo antes de aceitar.
                    </span>
                    {noCredits ? (
                      <span className="pz-ad-option-tags">
                        <span className="pz-ad-tag is-warn">Você não tem créditos agora</span>
                        <a className="pz-ad-link" href="/conta">
                          Ver créditos em Conta
                        </a>
                      </span>
                    ) : (
                      <span className="pz-ad-option-tags">
                        <span className="pz-ad-tag">Usa 1 crédito</span>
                        {credits.state === 'plenty' || credits.state === 'low' ? (
                          <span className="pz-ad-tag">
                            Você tem {credits.remaining}{' '}
                            {credits.remaining === 1 ? 'crédito' : 'créditos'}
                          </span>
                        ) : null}
                      </span>
                    )}
                  </span>
                </label>
              ) : null}
              <label className="pz-ad-option">
                <input
                  type="radio"
                  name="pz-ad-method"
                  checked={method === 'manual'}
                  onChange={() => setMethod('manual')}
                />
                <span className="pz-ad-option-body">
                  <b>Escrever as missões eu mesmo</b>
                  <span>
                    Começa com uma missão por cartão escolhido, para você mudar, juntar ou apagar.
                    Não usa créditos.
                  </span>
                </span>
              </label>
            </div>
            {!props.aiAllowed ? (
              <p className="pz-ad-muted">
                A sugestão automática não faz parte desta conta. Montar à mão e consultar os planos
                que você já tem continuam iguais.
              </p>
            ) : null}
            <fieldset className="pz-ad-pnl pz-ad-routine">
              <legend>Para o plano caber na sua rotina (opcional)</legend>
              <p className="pz-ad-muted">
                Muda o tamanho de cada missão, não o que entra nelas. Dá para pular.
              </p>
              <ChoiceRow<PlanTime>
                label="Quanto tempo você costuma ter por vez?"
                options={TIMES}
                value={time}
                onChange={setTime}
              />
              <ChoiceRow<PlanDevice>
                label="Onde você vai criar?"
                options={DEVICES}
                value={device}
                onChange={setDevice}
              />
            </fieldset>
            {method === 'suggest' && canSuggest ? (
              <p className="pz-ad-note">
                Antes de começar: só os textos dos {cards(picked.length)} escolhidos são enviados
                para montar a sugestão. Imagens, links e etiquetas ficam no quadro. A sugestão usa 1
                crédito do seu saldo.
              </p>
            ) : null}
            {method === 'suggest' && canSuggest && !props.saved ? (
              <p className="pz-ad-muted" role="status">
                O quadro ainda está sendo guardado. A sugestão fica pronta para usar em seguida.
              </p>
            ) : null}
            {failed ? (
              <div className="pz-ad-alert is-block" role="alert">
                <AdIcon name="alert" size={18} />
                <div>
                  <b>{failed}</b>
                  <p>Seus cartões e a escolha que você fez continuam aqui.</p>
                  <div className="pz-ad-row">
                    <button type="button" className="pz-ad-btn" onClick={() => void suggest()}>
                      Tentar de novo
                    </button>
                    <button type="button" className="pz-ad-btn" onClick={startManual}>
                      Escrever eu mesmo
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="pz-ad-review">
            <h2 ref={heading} tabIndex={-1}>
              Revise as missões
            </h2>
            <p className="pz-ad-muted">Mude o texto, a ordem ou o que fica para depois.</p>
            <section aria-labelledby="pz-ad-now">
              <h3 id="pz-ad-now">
                Agora <span className="pz-ad-count">{missionsText(now.length)}</span>
              </h3>
              <ol className="pz-ad-missions">
                {now.map((mission, index) => missionRow(mission, index, now))}
              </ol>
              <button
                type="button"
                className="pz-ad-btn"
                disabled={missions.length >= PENSA_BOARD_PLAN_LIMITS.missions}
                onClick={() =>
                  setMissions((old) => [
                    ...old,
                    { id: crypto.randomUUID(), text: '', from: [], later: false },
                  ])
                }
              >
                <AdIcon name="plus" size={18} />
                Missão
              </button>
            </section>
            <section aria-labelledby="pz-ad-later" className="pz-ad-later">
              <h3 id="pz-ad-later">Fica para depois</h3>
              <p className="pz-ad-muted">
                Não entra na contagem do plano. Bom lugar para o que é legal, mas não cabe agora.
              </p>
              {later.length ? (
                <ol className="pz-ad-missions">
                  {later.map((mission, index) => missionRow(mission, index, later))}
                </ol>
              ) : null}
            </section>
          </div>
        ) : null}
      </div>

      <div className="pz-ad-flow-foot">
        {step === 0 ? (
          <>
            <button type="button" className="pz-ad-btn" onClick={props.onCancel}>
              Voltar ao quadro sem criar
            </button>
            <span className="pz-ad-muted" aria-live="polite">
              {picked.length === 1 ? '1 cartão escolhido' : `${picked.length} cartões escolhidos`}
            </span>
            <button
              type="button"
              className="pz-ad-go"
              disabled={!picked.length}
              onClick={() => {
                setFailed(null)
                setStep(1)
              }}
            >
              Continuar
            </button>
          </>
        ) : null}
        {step === 1 ? (
          <>
            <button type="button" className="pz-ad-btn" disabled={busy} onClick={() => setStep(0)}>
              Voltar
            </button>
            {method === 'suggest' && canSuggest ? (
              <button
                type="button"
                className="pz-ad-go"
                disabled={busy || !props.saved || !props.boardId || props.readOnly}
                onClick={() => void suggest()}
              >
                {busy ? 'Montando a sugestão…' : 'Sugerir as missões · usar 1 crédito'}
              </button>
            ) : (
              <button
                type="button"
                className="pz-ad-go"
                disabled={props.readOnly}
                onClick={startManual}
              >
                Escrever as missões
              </button>
            )}
          </>
        ) : null}
        {step === 2 ? (
          <>
            <button type="button" className="pz-ad-btn" disabled={busy} onClick={props.onCancel}>
              Voltar sem criar
            </button>
            <span className="pz-ad-muted">O quadro continua como estava.</span>
            <button
              type="button"
              className="pz-ad-go"
              disabled={busy || props.readOnly || !missions.some((mission) => mission.text.trim())}
              onClick={() => void confirm()}
            >
              Confirmar plano
            </button>
          </>
        ) : null}
      </div>

      {confirmReplace && doc.plan ? (
        <ReplaceDialog
          plan={doc.plan}
          title={doc.title}
          busy={busy}
          onKeep={() => setConfirmReplace(false)}
          onReplace={() => void confirm()}
        />
      ) : null}
    </div>
  )
}

function ChoiceRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T | null
  onChange(value: T | null): void
}) {
  const id = useId()
  return (
    // biome-ignore lint/a11y/useSemanticElements: grupo de botões de escolha, sem formulário.
    <div className="pz-ad-choice" role="group" aria-labelledby={id}>
      <span id={id} className="pz-ad-choice-label">
        {label}
      </span>
      <div className="pz-ad-chips">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="pz-ad-chip"
            aria-pressed={value === option.value}
            onClick={() => onChange(value === option.value ? null : option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** "Montar um plano novo a partir da ideia?" (o plano atual tem progresso). */
export function ReplaceDialog({
  plan,
  title,
  busy,
  onKeep,
  onReplace,
}: {
  plan: PensaBoardPlan
  title: string
  busy: boolean
  onKeep(): void
  onReplace(): void
}) {
  const { done, total } = planCounts(plan)
  const keep = useRef<HTMLButtonElement>(null)
  useEffect(() => keep.current?.focus(), [])
  return (
    <AdDialog title="Montar um plano novo a partir da ideia?" onClose={onKeep} busy={busy}>
      <p>
        Este plano tem {done} de {total} missões feitas. O plano novo entra no lugar dele. O atual,
        com o que já foi feito, fica em Meus planos como “{title} (anterior)”.
      </p>
      <p className="pz-ad-muted">O quadro não muda.</p>
      <div className="pz-ad-row is-end">
        <button ref={keep} type="button" className="pz-ad-btn" disabled={busy} onClick={onKeep}>
          Manter este plano
        </button>
        <button type="button" className="pz-ad-btn is-primary" disabled={busy} onClick={onReplace}>
          Montar um novo
        </button>
      </div>
    </AdDialog>
  )
}

/** "Plano de jogo": as missões, o progresso, de onde veio e o registro. */
export function PlanView({
  doc,
  readOnly,
  edit,
  onBoard,
  onRebuild,
}: {
  doc: PensaBoardDocument
  readOnly: boolean
  edit(fn: (doc: PensaBoardDocument) => PensaBoardDocument): void
  onBoard(): void
  onRebuild(): void
}) {
  const plan = doc.plan
  const heading = useRef<HTMLHeadingElement>(null)
  const [note, setNote] = useState('')
  const [noted, setNoted] = useState(false)
  useEffect(() => heading.current?.focus(), [])
  if (!plan) return null
  const { done, total } = planCounts(plan)
  const now = plan.missions.filter((mission) => !mission.later)
  const later = plan.missions.filter((mission) => mission.later)
  const next = now.find((mission) => !mission.doneAt)
  const sourceCards = plan.sourceNodeIds.length

  function toggle(mission: PensaBoardMission) {
    edit((current) => {
      if (!current.plan) return current
      const n = current.plan.missions.indexOf(
        current.plan.missions.find((item) => item.id === mission.id) as PensaBoardMission,
      )
      const doneAt = mission.doneAt ? null : nowIso()
      const missions = current.plan.missions.map((item) =>
        item.id === mission.id ? { ...item, doneAt } : item,
      )
      const text = doneAt ? `Você concluiu a missão ${n + 1}.` : `Você desmarcou a missão ${n + 1}.`
      return { ...current, plan: withLog({ ...current.plan, missions }, text) }
    })
  }

  return (
    <div className="pz-ad-flow">
      <PlanBar title="Plano de jogo">
        <div className="pz-ad-planbar-end pz-ad-row">
          <button type="button" className="pz-ad-btn" onClick={onBoard}>
            <AdIcon name="back" size={18} />
            Voltar ao quadro
          </button>
          {readOnly ? null : (
            <button type="button" className="pz-ad-btn" onClick={onRebuild}>
              <AdIcon name="refresh" size={18} />
              Montar de novo a partir da ideia
            </button>
          )}
        </div>
      </PlanBar>
      <div className="pz-ad-flow-body pz-ad-cols">
        <section className="pz-ad-pnl">
          <h2 ref={heading} tabIndex={-1}>
            {doc.title}
          </h2>
          <p className="pz-ad-progress-text">
            {done} de {total} missões feitas
          </p>
          <div
            className="pz-ad-progress"
            role="progressbar"
            aria-label="Missões feitas"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
          >
            <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </div>
          {next ? (
            <p className="pz-ad-next">
              <b>Próximo passo</b> {next.text}
            </p>
          ) : (
            <p className="pz-ad-next is-done">
              Todas as missões feitas. Que tal testar em outro lugar, com outra pessoa?
            </p>
          )}
          <ol className="pz-ad-checklist">
            {now.map((mission) => (
              <li key={mission.id} className={mission.doneAt ? 'is-done' : undefined}>
                <label>
                  <input
                    type="checkbox"
                    checked={Boolean(mission.doneAt)}
                    disabled={readOnly}
                    onChange={() => toggle(mission)}
                  />
                  <span>
                    {mission.text}
                    {mission.doneAt ? <span className="pz-ad-done-by">Feita por você</span> : null}
                  </span>
                </label>
              </li>
            ))}
          </ol>
        </section>
        <aside className="pz-ad-plan-side">
          <section className="pz-ad-pnl">
            <h3>De onde veio</h3>
            <p>
              Do quadro {doc.title}, com {cards(sourceCards)}. O quadro continua como era.
            </p>
            <button type="button" className="pz-ad-btn" onClick={onBoard}>
              Ver o quadro
            </button>
          </section>
          {readOnly ? null : (
            <section className="pz-ad-pnl">
              <h3>Como foi?</h3>
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  if (!note.trim()) return
                  edit((current) => addAnnotation(current, note))
                  setNote('')
                  setNoted(true)
                }}
              >
                <label className="pz-ad-field">
                  <span>Anote o que funcionou ou o que mudaria (opcional)</span>
                  <textarea
                    value={note}
                    maxLength={4000}
                    rows={3}
                    onChange={(event) => {
                      setNote(event.target.value)
                      setNoted(false)
                    }}
                  />
                </label>
                <p className="pz-ad-muted">A anotação vai para o quadro como um cartão Anotação.</p>
                <div className="pz-ad-row">
                  <button type="submit" className="pz-ad-btn" disabled={!note.trim()}>
                    Guardar a anotação
                  </button>
                  {noted ? (
                    <span className="pz-ad-muted" role="status">
                      A anotação está no quadro.
                    </span>
                  ) : null}
                </div>
              </form>
            </section>
          )}
          {later.length ? (
            <section className="pz-ad-pnl">
              <h3>Fica para depois</h3>
              <ul className="pz-ad-later-list">
                {later.map((mission) => (
                  <li key={mission.id}>{mission.text}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {plan.log.length ? (
            <section className="pz-ad-pnl">
              <h3>Registro</h3>
              <ol className="pz-ad-log">
                {[...plan.log].reverse().map((entry, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: o registro só cresce; dois itens podem ter a mesma hora.
                  <li key={`${entry.at}-${index}`}>
                    <time dateTime={entry.at}>
                      {new Date(entry.at).toLocaleDateString('pt-BR', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </time>{' '}
                    {entry.text}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
