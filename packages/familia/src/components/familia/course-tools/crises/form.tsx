import {
  type Agreement,
  CAMPO_DO_PEDIDO,
  methods,
  signs,
  toggle,
} from '@sistemazero/core/course-tools/crises'
import { useState } from 'react'
import { Option } from './parts'
import type { Context } from './workspace'
export function AgreementForm({ state, close, act, say }: Context & { close: () => void }) {
  const [step, move] = useState(0)
  const [data, update] = useState<Agreement>(() => state.agreement ?? {})
  const help = data.help ?? [],
    alerts = data.signs ?? [],
    phones = data.contacts ?? []
  const patch = (v: Agreement) => update({ ...data, ...v })
  const method = data.method
  const questions = [
    'Como você percebe que tá subindo?',
    'O que costuma ajudar?',
    'E abraço?',
    'Como {ele/ela} pede ajuda ou pausa?',
    'O que você vai falar?',
    'Quem você chama, se precisar?',
  ]
  const submit = async () => {
    if (
      await act({ op: 'agreement', agreement: { ...data, signs: alerts, help, contacts: phones } })
    )
      close()
  }
  return (
    <section>
      <div className="cr-form">
        {questions.map((title, i) => (
          <div className={'cr-stack ' + (i === step ? 'active' : '')} key={title}>
            <h2>{say(title)}</h2>
            {i === 0 && (
              <>
                <p>Pense na última vez. Pode marcar mais de um.</p>
                {signs.map((s) => (
                  <Option
                    key={s}
                    label={s}
                    on={alerts.includes(s)}
                    click={() => patch({ signs: toggle(alerts, s) })}
                  />
                ))}
              </>
            )}
            {i === 1 && (
              <>
                <p>Pode marcar mais de um.</p>
                {['quarto', 'fone', 'perto', 'apertar', 'agua'].map((k, j) => (
                  <Option
                    key={k}
                    on={help.includes(k)}
                    label={
                      ['Ir pro quarto', 'Fone', 'Ficar perto', 'Apertar a almofada', 'Água'][j]!
                    }
                    click={() => patch({ help: toggle(help, k) })}
                  />
                ))}
              </>
            )}
            {i === 2 &&
              (['gosta', 'vier', 'nao'] as const).map((k, j) => (
                <Option
                  key={k}
                  label={say(['{Ele/Ela} gosta', 'Só se {ele/ela} vier', 'Melhor não'][j]!)}
                  on={data.hug === k}
                  click={() => patch({ hug: data.hug === k ? undefined : k })}
                />
              ))}
            {i === 3 && (
              <>
                {([...(Object.keys(methods) as (keyof typeof methods)[]), 'nao'] as const).map(
                  (k, j) => (
                    <Option
                      key={k}
                      label={
                        [
                          'Fala uma palavra',
                          'Entrega uma figura',
                          'Faz um gesto',
                          'Usa o aparelho',
                          'Ainda não tem',
                        ][j]!
                      }
                      on={method === k}
                      click={() => patch({ method: k === method ? undefined : k, detail: '' })}
                    />
                  ),
                )}
                {method && method !== 'nao' && method !== 'aparelho' && (
                  <label>
                    {CAMPO_DO_PEDIDO[method]}
                    <input
                      maxLength={120}
                      value={data.detail ?? data.request ?? ''}
                      onChange={(e) => patch({ detail: e.target.value })}
                    />
                  </label>
                )}
              </>
            )}
            {i === 4 && (
              <>
                {['“Tô aqui.”', '“Você tá {seguro/segura}.”', '“Vou esperar com você.”'].map(
                  (line) => (
                    <Option
                      key={line}
                      label={say(line)}
                      on={data.phrase === say(line)}
                      click={() => patch({ phrase: data.phrase === say(line) ? '' : say(line) })}
                    />
                  ),
                )}
                <label>
                  Outra
                  <input
                    value={data.phrase ?? ''}
                    maxLength={120}
                    onChange={(e) => patch({ phrase: e.target.value })}
                  />
                </label>
              </>
            )}
            {i === 5 && (
              <>
                {phones.map((p, j) => (
                  <fieldset key={['principal', 'second', 'third', 'fourth'][j]}>
                    <label>
                      Nome
                      <input
                        maxLength={120}
                        value={p.name}
                        onChange={(e) =>
                          patch({
                            contacts: phones.map((x, k) =>
                              k === j ? { ...x, name: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Telefone
                      <input
                        type="tel"
                        maxLength={30}
                        value={p.phone}
                        onChange={(e) =>
                          patch({
                            contacts: phones.map((x, k) =>
                              k === j ? { ...x, phone: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </label>
                    <Option
                      label="Principal"
                      on={p.primary}
                      click={() =>
                        patch({ contacts: phones.map((x, k) => ({ ...x, primary: j === k })) })
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          contacts: phones
                            .filter((_, k) => k !== j)
                            .map((x, k) => ({ ...x, primary: p.primary ? k === 0 : x.primary })),
                        })
                      }
                    >
                      Remover
                    </button>
                  </fieldset>
                ))}
                {phones.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        contacts: [...phones, { name: '', phone: '', primary: !phones.length }],
                      })
                    }
                  >
                    Acrescentar
                  </button>
                )}
              </>
            )}
          </div>
        ))}
      </div>
      <div className="cr-row cr-mobile">
        <button type="button" onClick={() => (step ? move(step - 1) : close())}>
          Voltar
        </button>
        <button
          type="button"
          className="cr-primary"
          onClick={() => (step === 5 ? submit() : move(step + 1))}
        >
          {step === 5 ? 'Guardar' : 'Continuar'}
        </button>
      </div>
      <div className="cr-row cr-wide">
        <button type="button" onClick={close}>
          Voltar
        </button>
        <button type="button" className="cr-primary" onClick={submit}>
          Guardar
        </button>
      </div>
    </section>
  )
}
