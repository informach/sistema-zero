import type * as Blockly from 'blockly/core'
import type { JSX } from 'react'
import { useCallback, useEffect, useId, useState } from 'react'
import { type AssemblerEntry, assemblerEntries, setAssemblerValue } from '../../blockly/assembler'
import { onBlockMetadataChange } from '../../blockly/authoring'

/**
 * MONTADOR POR CARTÕES (atividade guiada): para cada campo que a professora marcou ("Mostrar no
 * montador"), cartões grandes para escolher sem arrastar bloco. Tocar no cartão muda o campo do
 * bloco ali do lado (mesmo travado), e o bloco muda na hora. Cada cartão tem "Ouvir" (voz do
 * navegador, em português) para quem ainda está aprendendo a ler.
 *
 * Fica ao lado da paleta (340 px) ou, na tela estreita, numa faixa acima dos blocos. Some quando
 * não há nada marcado.
 */

function speechAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.speechSynthesis &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

function speak(text: string): void {
  if (!speechAvailable() || !text.trim()) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.lang = 'pt-BR'
    utterance.rate = 0.95
    window.speechSynthesis.speak(utterance)
  } catch {
    // Voz indisponível no aparelho: o cartão continua funcionando sem ela.
  }
}

function ListenButton({ text, label }: { text: string; label: string }): JSX.Element | null {
  if (!speechAvailable()) return null
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => speak(text)}
      className="shrink-0 rounded-full border-2 border-sz-border bg-sz-bg px-2.5 py-1 font-semibold text-sz-fg text-xs hover:border-sz-accent focus-visible:outline-2 focus-visible:outline-sz-focus"
    >
      🔊 Ouvir
    </button>
  )
}

interface CardProps {
  entry: AssemblerEntry
  strip: boolean
  readOnly: boolean
  onChoose: (entry: AssemblerEntry, value: string | number) => void
}

function ChoiceCards({ entry, strip, readOnly, onChoose }: CardProps): JSX.Element {
  return (
    <div className={strip ? 'flex gap-2 overflow-x-auto pb-1' : 'grid grid-cols-2 gap-2'}>
      {(entry.options ?? []).map((option) => {
        const selected = option.value === entry.value
        return (
          <div
            key={option.value}
            className={[
              'flex shrink-0 flex-col items-stretch gap-1 rounded-2xl border-2 p-1.5',
              strip ? 'w-32' : '',
              selected ? 'border-sz-accent bg-sz-accent-soft' : 'border-sz-border bg-sz-bg',
            ].join(' ')}
          >
            <button
              type="button"
              aria-pressed={selected}
              aria-label={`${entry.title}: ${option.label}`}
              disabled={readOnly}
              onClick={() => onChoose(entry, option.value)}
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center font-bold text-sm text-sz-fg focus-visible:outline-2 focus-visible:outline-sz-focus"
            >
              {option.thumb ? (
                <img src={option.thumb} alt="" className="h-14 w-14 object-contain" />
              ) : null}
              <span>{option.label}</span>
            </button>
            <ListenButton text={option.label} label={`Ouvir: ${option.label}`} />
          </div>
        )
      })}
    </div>
  )
}

function NumberCard({ entry, readOnly, onChoose }: CardProps): JSX.Element {
  const value = Number(entry.value)
  const step = entry.step ?? 1
  const clamp = (n: number) =>
    Math.min(
      entry.max ?? Number.POSITIVE_INFINITY,
      Math.max(entry.min ?? Number.NEGATIVE_INFINITY, n),
    )
  // Sem resto de ponto flutuante (0,1 + 0,2): arredonda na casa do passo.
  const tidy = (n: number) => Number(n.toFixed(Math.max(0, -Math.floor(Math.log10(step)))))
  const go = (delta: number) =>
    onChoose(entry, tidy(clamp((Number.isFinite(value) ? value : 0) + delta)))
  const buttonClass =
    'flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-sz-border bg-sz-bg font-bold text-3xl text-sz-fg hover:border-sz-accent focus-visible:outline-2 focus-visible:outline-sz-focus disabled:opacity-40'
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-sz-border bg-sz-bg p-2">
      <button
        type="button"
        aria-label={`Diminuir ${entry.title}`}
        disabled={readOnly || (entry.min !== undefined && value <= entry.min)}
        onClick={() => go(-step)}
        className={buttonClass}
      >
        −
      </button>
      <output aria-live="polite" className="min-w-12 text-center font-bold text-3xl text-sz-fg">
        {entry.value}
      </output>
      <button
        type="button"
        aria-label={`Aumentar ${entry.title}`}
        disabled={readOnly || (entry.max !== undefined && value >= entry.max)}
        onClick={() => go(step)}
        className={buttonClass}
      >
        +
      </button>
      <ListenButton text={`${entry.title}: ${entry.value}`} label={`Ouvir: ${entry.title}`} />
    </div>
  )
}

function TextCard({ entry, readOnly, onChoose }: CardProps): JSX.Element {
  const [draft, setDraft] = useState(entry.value)
  useEffect(() => setDraft(entry.value), [entry.value])
  const commit = () => {
    if (draft !== entry.value) onChoose(entry, draft)
  }
  return (
    <div className="flex items-center gap-2 rounded-2xl border-2 border-sz-border bg-sz-bg p-2">
      <input
        type="text"
        readOnly={readOnly}
        aria-label={entry.title}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
        }}
        className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-sz-border bg-sz-panel px-3 font-semibold text-base text-sz-fg focus-visible:outline-2 focus-visible:outline-sz-focus"
      />
      <ListenButton text={draft} label={`Ouvir: ${entry.title}`} />
    </div>
  )
}

function AssemblerGroup(props: CardProps): JSX.Element {
  const titleId = useId()
  const { entry } = props
  return (
    <section
      aria-labelledby={titleId}
      data-sz-assembler-field={entry.fieldName}
      className="flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id={titleId} className="font-bold text-base text-sz-fg">
          {entry.title}
        </h3>
        <ListenButton text={entry.title} label={`Ouvir: ${entry.title}`} />
      </div>
      {entry.kind === 'choice' ? (
        <ChoiceCards {...props} />
      ) : entry.kind === 'number' ? (
        <NumberCard {...props} />
      ) : (
        <TextCard {...props} />
      )}
    </section>
  )
}

export function AssemblerPanel({
  workspace,
  strip,
}: {
  workspace: Blockly.Workspace
  /** Tela estreita: faixa acima dos blocos em vez da coluna ao lado da paleta. */
  strip: boolean
}): JSX.Element | null {
  const [entries, setEntries] = useState<AssemblerEntry[]>(() => assemblerEntries(workspace))
  const refresh = useCallback(() => setEntries(assemblerEntries(workspace)), [workspace])

  useEffect(() => {
    refresh()
    const listener = (event: Blockly.Events.Abstract) => {
      if (!event.isUiEvent) refresh()
    }
    workspace.addChangeListener(listener)
    const stopMetadata = onBlockMetadataChange(workspace, refresh)
    return () => {
      workspace.removeChangeListener(listener)
      stopMetadata()
    }
  }, [workspace, refresh])

  const onChoose = useCallback(
    (entry: AssemblerEntry, value: string | number) => {
      if (setAssemblerValue(workspace, entry.blockId, entry.fieldName, value)) refresh()
    },
    [workspace, refresh],
  )

  if (entries.length === 0) return null
  return (
    <aside
      aria-label="Montador"
      data-sz-assembler=""
      className={[
        'flex shrink-0 flex-col gap-4 overflow-y-auto bg-sz-panel p-3 text-sz-fg',
        strip
          ? 'max-h-[40%] w-full border-sz-border border-b-2'
          : 'h-full w-[340px] border-sz-border border-r-2',
      ].join(' ')}
    >
      <h2 className="font-bold text-lg text-sz-fg">Escolha nos cartões</h2>
      {entries.map((entry) => (
        <AssemblerGroup
          key={entry.key}
          entry={entry}
          strip={strip}
          readOnly={workspace.isReadOnly()}
          onChoose={onChoose}
        />
      ))}
    </aside>
  )
}
