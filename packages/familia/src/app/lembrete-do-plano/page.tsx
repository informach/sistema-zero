'use client'

import { useState } from 'react'

export default function StopPlan() {
  const [phase, mark] = useState<'start' | 'working' | 'done' | 'expired' | 'error'>('start')
  async function stop() {
    const token = window.location.hash.slice(1)
    if (!/^[\w-]{1,360}\.[\w-]{43}$/.test(token)) {
      mark('expired')
      return
    }
    mark('working')
    try {
      const res = await fetch('/lembrete-do-plano/parar', {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      if (res.status === 404) {
        mark('expired')
        return
      }
      if (!res.ok || (await res.json()).ok !== true) {
        mark('error')
        return
      }
      window.history.replaceState(null, '', location.pathname)
      mark('done')
    } catch {
      mark('error')
    }
  }
  return (
    <main
      lang="pt-BR"
      className="flex min-h-dvh items-center justify-center bg-[#eef3fb] p-4 text-[#10254f]"
    >
      <section className="w-full max-w-lg space-y-5 rounded-3xl bg-white p-6 shadow-sm md:p-10">
        <b className="text-base text-[#0059c1]">Plano Telas Aliadas</b>
        <h1 className="text-2xl font-black">
          {phase === 'done' ? 'Lembrete desligado' : 'Parar de receber o lembrete?'}
        </h1>
        {phase === 'done' ? (
          <p role="status">
            Pronto. Se quiser voltar a receber, é só ligar o lembrete em “A semana”.
          </p>
        ) : phase === 'expired' ? (
          <p role="alert">
            Esse link venceu ou está incompleto. Abra o último e-mail do plano ou desligue o
            lembrete em “A semana”.
          </p>
        ) : (
          <>
            <p>
              Você desliga só o lembrete desse plano. Os outros e-mails continuam como você
              escolheu.
            </p>
            <button
              type="button"
              className="min-h-12 w-full rounded-xl bg-[#0061cf] px-5 py-3 text-base font-black text-white"
              onClick={stop}
              disabled={phase === 'working'}
            >
              {phase === 'working' ? 'Desligando…' : 'Parar de receber'}
            </button>
            {phase === 'error' && <p role="alert">Não deu pra desligar agora. Tente de novo.</p>}
          </>
        )}
      </section>
    </main>
  )
}
