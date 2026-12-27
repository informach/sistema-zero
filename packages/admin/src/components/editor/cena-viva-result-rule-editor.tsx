'use client'
import {
  CENA_DEEDS,
  CENA_EVENTS,
  type CenaDeed,
  type CenaEvent,
  type CenaResultStep,
  type CenaVivaResultRule,
} from '@sistemazero/core/learning'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'

const DEED_LABELS: Record<CenaDeed, string> = {
  walk: 'anda',
  jump: 'pula',
  meet: 'encosta em',
  star: 'ganha estrela',
  sound: 'faz um som',
  note: 'toca uma nota',
  face: 'muda a carinha',
  'light-on': 'acende a luz',
  'light-off': 'apaga a luz',
  hide: 'some',
  'return-after-wait': 'espera escondido e reaparece',
  'return-elsewhere': 'reaparece em outra casa',
  finish: 'termina o jogo',
  stop: 'para perto de',
}
const EVENT_LABELS: Record<CenaEvent, string> = {
  comecar: 'no Começar',
  tocar: 'no Ao tocar',
  encostar: 'no Encostar',
  juntar: 'no Juntar',
  acender: 'no Ao acender',
  cena: 'no Ao mudar de cena',
  sinal: 'no Ao receber sinal',
}
const nome = (quem?: string) => quem?.replace('pronta:', '') || 'alguém'
const comAlguem = (does: CenaDeed) => does === 'meet' || does === 'stop'

function describeStep(step: CenaResultStep): string {
  const partes = [nome(step.who), DEED_LABELS[step.does]]
  if (step.near) partes.push(nome(step.near))
  if (step.does === 'stop') partes.push(`(${step.columns ?? 'x'}, ${step.rows ?? 'x'})`)
  if (step.when) partes.push(EVENT_LABELS[step.when])
  if ((step.times ?? 1) > 1) partes.push(`${step.times} vezes`)
  return partes.join(' ')
}

/** O que a regra confere, na língua de quem escreve o objetivo. */
export function describeCenaVivaResult(rule: CenaVivaResultRule): string {
  return [
    ...(rule.start ? [`Na bandeira verde: ${rule.start.map(describeStep).join(', depois ')}`] : []),
    ...(rule.tap
      ? [`Ao tocar em ${nome(rule.tap.who)}: ${rule.tap.steps.map(describeStep).join(', depois ')}`]
      : []),
  ].join('. ')
}

/** Trocar o feito limpa os campos que só valem para o anterior. */
function withDeed(step: CenaResultStep, does: CenaDeed): CenaResultStep {
  if (does === 'stop')
    return {
      does,
      who: step.who ?? 'pronta:gato',
      near: step.near ?? 'pronta:estrela',
      columns: 0,
      rows: 0,
    }
  const { who, times } = step
  return {
    does,
    ...(who ? { who } : {}),
    ...(times ? { times } : {}),
    ...(does === 'meet'
      ? { who: who ?? 'pronta:gato', near: step.near ?? 'pronta:estrela' }
      : step.when
        ? { when: step.when }
        : {}),
  }
}

function Steps({
  title,
  steps,
  onChange,
}: {
  title: string
  steps: CenaResultStep[]
  onChange(steps: CenaResultStep[]): void
}) {
  const patch = (index: number, step: CenaResultStep) =>
    onChange(steps.map((current, i) => (i === index ? step : current)))
  const integer = (value: string) => (value === '' ? undefined : Math.trunc(Number(value)))
  return (
    <fieldset className="grid gap-2 rounded-md border p-3">
      <legend className="px-1 text-sm">{title}</legend>
      {steps.map((step, index) => (
        // A ordem é a identidade: o passo não tem outra.
        // biome-ignore lint/suspicious/noArrayIndexKey: passos sem id, na ordem da partida
        <div key={index} className="flex flex-wrap items-end gap-2">
          <label className="text-xs">
            Quem
            <Input
              value={step.who ?? ''}
              placeholder="pronta:gato"
              onChange={(e) => {
                const { who: _, ...rest } = step
                patch(index, e.target.value ? { ...rest, who: e.target.value } : rest)
              }}
            />
          </label>
          <label className="text-xs">
            O que faz
            <Select
              value={step.does}
              onChange={(e) => patch(index, withDeed(step, e.target.value as CenaDeed))}
            >
              {CENA_DEEDS.map((does) => (
                <option key={does} value={does}>
                  {DEED_LABELS[does]}
                </option>
              ))}
            </Select>
          </label>
          {comAlguem(step.does) && (
            <label className="text-xs">
              Outro personagem
              <Input
                value={step.near ?? ''}
                onChange={(e) => patch(index, { ...step, near: e.target.value })}
              />
            </label>
          )}
          {step.does === 'stop' &&
            (['columns', 'rows'] as const).map((axis) => (
              <label key={axis} className="text-xs">
                {axis === 'columns' ? 'Casas à direita dele' : 'Casas abaixo dele'}
                <Input
                  type="number"
                  value={step[axis] ?? ''}
                  onChange={(e) => {
                    const { [axis]: _, ...rest } = step
                    const value = integer(e.target.value)
                    patch(index, value === undefined ? rest : { ...rest, [axis]: value })
                  }}
                />
              </label>
            ))}
          {!comAlguem(step.does) && (
            <label className="text-xs">
              Em qual programa
              <Select
                value={step.when ?? ''}
                onChange={(e) => {
                  const { when: _, ...rest } = step
                  patch(
                    index,
                    e.target.value ? { ...rest, when: e.target.value as CenaEvent } : rest,
                  )
                }}
              >
                <option value="">qualquer um</option>
                {CENA_EVENTS.map((event) => (
                  <option key={event} value={event}>
                    {EVENT_LABELS[event]}
                  </option>
                ))}
              </Select>
            </label>
          )}
          {step.does !== 'stop' && (
            <label className="text-xs">
              Pelo menos quantas vezes
              <Input
                type="number"
                min={1}
                max={20}
                value={step.times ?? 1}
                onChange={(e) => {
                  const { times: _, ...rest } = step
                  const times = integer(e.target.value) ?? 1
                  patch(index, times > 1 ? { ...rest, times } : rest)
                }}
              />
            </label>
          )}
          <Button
            variant="ghost"
            size="sm"
            disabled={steps.length === 1}
            onClick={() => onChange(steps.filter((_, i) => i !== index))}
          >
            Tirar
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        disabled={steps.length >= 10}
        onClick={() => onChange([...steps, { does: 'jump' }])}
      >
        Juntar um passo
      </Button>
    </fieldset>
  )
}

const FIRST: CenaResultStep = { does: 'jump', who: 'pronta:gato' }

export function CenaVivaResultRuleEditor({
  rule,
  onChange,
}: {
  rule: CenaVivaResultRule
  onChange(rule: CenaVivaResultRule): void
}) {
  const { start, tap } = rule
  return (
    <div className="grid gap-2">
      {start ? (
        <Steps
          title="Depois da bandeira verde, nesta ordem"
          steps={start}
          onChange={(steps) => onChange({ ...rule, start: steps })}
        />
      ) : (
        <Button variant="outline" size="sm" onClick={() => onChange({ ...rule, start: [FIRST] })}>
          Conferir o que acontece na bandeira verde
        </Button>
      )}
      {tap ? (
        <>
          <label className="text-sm">
            Tocar em
            <Input
              value={tap.who}
              onChange={(e) => onChange({ ...rule, tap: { ...tap, who: e.target.value } })}
            />
          </label>
          <Steps
            title="Depois do toque, nesta ordem"
            steps={tap.steps}
            onChange={(steps) => onChange({ ...rule, tap: { ...tap, steps } })}
          />
        </>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onChange({ ...rule, tap: { who: 'pronta:gato', steps: [FIRST] } })}
        >
          Conferir o que acontece no toque
        </Button>
      )}
      {start && tap && (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ type: 'cenaVivaResult', tap })}
          >
            Não conferir a bandeira
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ type: 'cenaVivaResult', start })}
          >
            Não conferir o toque
          </Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        A partida é simulada com os blocos da criança. Outras coisas podem acontecer no meio: só a
        ordem destes passos conta. Personagem pronto se escreve pronta:gato.
      </p>
    </div>
  )
}
