import { useEffect, useRef, useState } from 'react'
import type { usePensaBoard } from '../usePensaBoard'
import { AdIcon } from './icons'

type Item = ReturnType<typeof usePensaBoard>['items'][number]
type Filter = 'todos' | 'plano' | 'ideia'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'plano', label: 'Com plano' },
  { value: 'ideia', label: 'Só ideia' },
]

/** "mudou hoje", "mudou ontem", "mudou em 3 de dez." */
export function changedWhen(iso: string, now = new Date()) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const day = (value: Date) => value.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  if (day(date) === day(now)) return 'mudou hoje'
  const yesterday = new Date(now.getTime() - 86_400_000)
  if (day(date) === day(yesterday)) return 'mudou ontem'
  return `mudou em ${date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', timeZone: 'America/Sao_Paulo' })}`
}

function cardsText(count: number | undefined) {
  if (count === undefined) return null
  return count === 1 ? '1 cartão' : `${count} cartões`
}

/** O plano ainda por terminar, o mais recente; senão o quadro mais recente. */
function resumeItem(items: Item[]) {
  const sorted = [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return sorted.find((item) => item.plan && item.plan.done < item.plan.total) ?? sorted[0] ?? null
}

/**
 * "Meus planos" (canvas): continuar de onde parou, os quadros com e sem plano e a "Nova ideia".
 * Quadro sem nenhum cartão não aparece (é a "Minha ideia" ainda vazia).
 */
export function AdultGallery({
  items,
  loading,
  readOnly,
  onBack,
  onNew,
  onOpenCopy,
  onDownload,
  onOpenBoard,
  onOpenPlan,
  onMakePlan,
}: {
  items: Item[]
  loading: boolean
  readOnly: boolean
  onBack(): void
  onNew(): void
  /** "Abrir cópia de um quadro": o arquivo `.pensa.json` vira um quadro novo. */
  onOpenCopy(file: File): void
  /** "Baixar uma cópia" de um quadro da lista. */
  onDownload(id: string, title: string): void
  onOpenBoard(id: string): void
  onOpenPlan(id: string): void
  onMakePlan(id: string): void
}) {
  const [filter, setFilter] = useState<Filter>('todos')
  const heading = useRef<HTMLHeadingElement>(null)
  const copyInput = useRef<HTMLInputElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const listed = items.filter((item) => item.cards !== 0)
  const shown = listed.filter((item) =>
    filter === 'todos' ? true : filter === 'plano' ? Boolean(item.plan) : !item.plan,
  )
  const resume = resumeItem(listed)
  return (
    <div className="pz-ad-flow pz-ad-gallery">
      <header className="pz-ad-top">
        <button type="button" className="pz-ad-back" aria-label="Voltar ao quadro" onClick={onBack}>
          <AdIcon name="back" size={22} />
        </button>
        <span className="pz-ad-tile" data-tool="pensa" aria-hidden="true">
          <AdIcon name="checks" size={20} />
        </span>
        <h1 ref={heading} tabIndex={-1} className="pz-ad-title">
          Meus planos
        </h1>
        <div className="pz-ad-top-end">
          {readOnly ? null : (
            <button type="button" className="pz-ad-util" onClick={() => copyInput.current?.click()}>
              <AdIcon name="upload" size={18} />
              <span>Abrir cópia de um quadro</span>
            </button>
          )}
          <input
            ref={copyInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) onOpenCopy(file)
            }}
          />
          {readOnly ? null : (
            <button type="button" className="pz-ad-util is-primary" onClick={onNew}>
              <AdIcon name="plus" size={18} />
              Nova ideia
            </button>
          )}
        </div>
      </header>
      <div className="pz-ad-flow-body">
        {loading && !listed.length ? (
          <p className="pz-ad-muted" role="status">
            Abrindo seus planos…
          </p>
        ) : null}
        {resume ? (
          <section className="pz-ad-pnl pz-ad-resume" aria-labelledby="pz-ad-resume">
            <span className="pz-ad-kicker" id="pz-ad-resume">
              Continuar de onde parei
            </span>
            <h2>{resume.title}</h2>
            {resume.plan?.next ? (
              <p>
                <b>Próximo passo:</b> {resume.plan.next}
              </p>
            ) : null}
            <div className="pz-ad-row">
              <button type="button" className="pz-ad-btn" onClick={() => onOpenBoard(resume.id)}>
                Abrir o quadro
              </button>
              {resume.plan ? (
                <button
                  type="button"
                  className="pz-ad-btn is-primary"
                  onClick={() => onOpenPlan(resume.id)}
                >
                  Abrir o plano
                </button>
              ) : null}
            </div>
          </section>
        ) : null}
        <section aria-labelledby="pz-ad-ideas">
          <div className="pz-ad-row is-between">
            <h2 id="pz-ad-ideas">Ideias e planos</h2>
            {/* biome-ignore lint/a11y/useSemanticElements: grupo de botões de filtro, sem formulário. */}
            <div className="pz-ad-chips" role="group" aria-label="Mostrar">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className="pz-ad-chip"
                  aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <ul className="pz-ad-tiles">
            {shown.map((item) => {
              const meta = [cardsText(item.cards), changedWhen(item.updatedAt)].filter(Boolean)
              const plan = item.plan
              return (
                <li key={item.id} className="pz-ad-tile-card">
                  <h3>{item.title}</h3>
                  <p className="pz-ad-muted">{meta.join(' · ')}</p>
                  {plan ? (
                    plan.total > 0 && plan.done >= plan.total ? (
                      <p className="pz-ad-plan-line is-done">
                        <AdIcon name="check" size={16} />
                        Plano concluído
                      </p>
                    ) : (
                      <div className="pz-ad-plan-line">
                        <span>
                          Plano: {plan.done} de {plan.total} missões
                        </span>
                        <span className="pz-ad-progress is-thin" aria-hidden="true">
                          <span
                            style={{
                              width: `${plan.total ? (plan.done / plan.total) * 100 : 0}%`,
                            }}
                          />
                        </span>
                      </div>
                    )
                  ) : (
                    <p className="pz-ad-plan-line is-none">Sem plano</p>
                  )}
                  <div className="pz-ad-row">
                    <button
                      type="button"
                      className="pz-ad-btn"
                      aria-label={`Quadro: ${item.title}`}
                      onClick={() => onOpenBoard(item.id)}
                    >
                      Quadro
                    </button>
                    {plan ? (
                      <button
                        type="button"
                        className="pz-ad-btn"
                        aria-label={`Plano: ${item.title}`}
                        onClick={() => onOpenPlan(item.id)}
                      >
                        Plano
                      </button>
                    ) : readOnly ? null : (
                      <button
                        type="button"
                        className="pz-ad-btn"
                        aria-label={`Montar plano: ${item.title}`}
                        onClick={() => onMakePlan(item.id)}
                      >
                        Montar plano
                      </button>
                    )}
                    <button
                      type="button"
                      className="pz-ad-ib"
                      aria-label={`Baixar uma cópia de ${item.title}`}
                      onClick={() => onDownload(item.id, item.title)}
                    >
                      <AdIcon name="download" size={18} />
                    </button>
                  </div>
                </li>
              )
            })}
            {readOnly ? null : (
              <li className="pz-ad-tile-card is-new">
                <button type="button" onClick={onNew}>
                  <AdIcon name="plus" size={22} />
                  <b>Nova ideia</b>
                  <span>Comece por uma frase. O plano vem quando você quiser.</span>
                </button>
              </li>
            )}
          </ul>
        </section>
      </div>
    </div>
  )
}
