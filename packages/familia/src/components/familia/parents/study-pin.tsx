'use client'

import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { useState } from 'react'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '@/app/(app)/minha-familia/_components/parent-ui'

export function StudyPin({
  name,
  enabled,
  busy,
  save,
}: {
  name: string
  enabled: boolean
  busy: boolean
  save: (pin: string | null) => Promise<boolean>
}) {
  const [mode, setMode] = useState<'edit' | 'remove' | null>(null)
  const [pin, setPin] = useState('')
  const [repeat, setRepeat] = useState('')
  const [notice, setNotice] = useState('')
  function reset() {
    setMode(null)
    setPin('')
    setRepeat('')
    setNotice('')
  }
  async function submit() {
    if (busy) return
    const removing = mode === 'remove'
    const value = removing ? null : pin
    reset()
    if (await save(value))
      setNotice(removing ? 'PIN removido.' : 'PIN salvo. Será pedido na próxima entrada.')
  }
  const valid = pin.length === 4 || pin.length === 6
  return (
    <section className="sz-card flex flex-col gap-3 p-5 text-sm">
      <h3 className="font-extrabold">PIN do perfil de {name}</h3>
      <p>
        {enabled
          ? 'Ativo. O Kids pede o PIN ao entrar neste perfil.'
          : 'Opcional. Use um PIN para evitar que outras crianças entrem neste perfil em aparelhos compartilhados.'}
      </p>
      <p className="text-muted-foreground">
        O PIN só funciona nos navegadores autorizados. Alterações valem na próxima entrada e não
        encerram sessões abertas.
      </p>
      {notice ? <p role="status">{notice}</p> : null}
      {mode ? (
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (mode === 'remove' || (valid && pin === repeat)) void submit()
          }}
        >
          {mode === 'remove' ? (
            <p>Remover o PIN de {name} em todos os aparelhos autorizados?</p>
          ) : (
            <>
              <Field htmlFor="new-study-pin" label="Novo PIN de 4 ou 6 números">
                <Input
                  type="password"
                  id="new-study-pin"
                  autoComplete="new-password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                />
              </Field>
              <Field htmlFor="repeat-study-pin" label="Repita o PIN">
                <Input
                  type="password"
                  id="repeat-study-pin"
                  autoComplete="new-password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value.replace(/[^0-9]/g, ''))}
                />
              </Field>
              {repeat && pin !== repeat ? (
                <p role="status">Os dois PINs precisam ser iguais.</p>
              ) : null}
            </>
          )}
          <button
            className={PRIMARY_ACTION}
            type="submit"
            disabled={busy || (mode === 'edit' && (!valid || pin !== repeat))}
          >
            {mode === 'remove' ? 'Confirmar remoção' : 'Salvar PIN'}
          </button>
          <button className={SECONDARY_ACTION} type="button" onClick={reset}>
            Cancelar
          </button>
        </form>
      ) : (
        <>
          <button
            className={SECONDARY_ACTION}
            type="button"
            disabled={busy}
            onClick={() => {
              reset()
              setMode('edit')
            }}
          >
            {enabled ? 'Trocar PIN' : 'Criar PIN'}
          </button>
          {enabled ? (
            <button
              className="min-h-11 font-bold text-destructive"
              type="button"
              disabled={busy}
              onClick={() => {
                reset()
                setMode('remove')
              }}
            >
              Remover PIN
            </button>
          ) : null}
        </>
      )}
    </section>
  )
}
