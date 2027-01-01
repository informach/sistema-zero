import { Bell } from 'lucide-react'
import { useState } from 'react'
import type { Content } from './screen-plan'
export const formatClock = (minute: number) =>
  String(Math.trunc(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
const hours = Array.from({ length: 24 }, (_, h) => h)
const minutes = Array.from({ length: 60 }, (_, m) => m)
export function Reminder({ act, view }: Content) {
  const enabled = view.settings.reminder !== undefined
  const value = view.settings.reminder ?? 17 * 60
  const [opened, open] = useState(false)
  const [draft, pick] = useState(value)
  const [other, show] = useState(value % 60 !== 0 || ![7, 12, 17, 19].includes(value / 60))
  function set(minute: number | null) {
    if (view.settings.saved) void act({ operation: 'reminder', minute })
    else void act({ operation: 'saveWeek', minute })
  }
  return (
    <section className="pl-stack">
      <div className="pl-row pl-reminder">
        <Bell />
        <div>
          <h3>Me lembrar nesses dias</h3>
          <p>
            Um e-mail com a frase do dia, às {formatClock(value).replace(':00', 'h')}. Horário de
            Brasília.
          </p>
        </div>
        <button
          type="button"
          className="sz-btn-outline"
          aria-expanded={opened}
          onClick={() => {
            pick(value)
            open(!opened)
          }}
        >
          Mudar a hora
        </button>
        <button
          type="button"
          aria-label="Lembrete por e-mail"
          role="switch"
          aria-checked={enabled}
          onClick={() => set(enabled ? null : value)}
        >
          <span />
        </button>
      </div>
      {opened && (
        <div data-screen="lembrete" className="pl-box pl-stack pl-form">
          <h3>Que hora é boa pra você?</h3>
          <p>A mensagem chega só nos dias que você marcou.</p>
          <div className="pl-actions">
            {[7, 12, 17, 19].map((h) => (
              <button
                type="button"
                key={h}
                aria-pressed={!other && draft === 60 * h}
                onClick={() => {
                  pick(h * 60)
                  show(false)
                }}
              >
                {h}h
              </button>
            ))}
            <button type="button" aria-pressed={other} onClick={() => show(true)}>
              Outra hora
            </button>
          </div>
          {other && (
            <div className="pl-pair">
              <label>
                Hora
                <select
                  aria-label="Hora"
                  value={Math.floor(draft / 60)}
                  onChange={(e) => pick(Number(e.currentTarget.value) * 60 + (draft % 60))}
                >
                  {hours.map((hour) => (
                    <option value={hour} key={hour}>
                      {String(hour).padStart(2, '0')}h
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Minutos
                <select
                  aria-label="Minutos"
                  value={draft % 60}
                  onChange={(e) =>
                    pick(Math.trunc(draft / 60) * 60 + Number(e.currentTarget.value))
                  }
                >
                  {minutes.map((minute) => (
                    <option value={minute} key={minute}>
                      {String(minute).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="pl-actions">
            <button type="button" className="sz-btn-outline" onClick={() => open(false)}>
              Voltar
            </button>
            <button
              type="button"
              className="sz-btn"
              onClick={() => {
                set(draft)
                open(false)
              }}
            >
              {enabled ? 'Guardar a hora' : 'Ligar o lembrete'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
