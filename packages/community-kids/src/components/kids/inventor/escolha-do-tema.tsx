'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { TEMAS_DO_INVENTOR, type TemaDoInventor, temaDoInventor } from '@/lib/temas-do-inventor'

/**
 * "Qual tema você quer?" da primeira vez do Inventor (proposta visual de 11/12/2026, prancha P2):
 * o tema vai para as preferências da conta (`projectTheme`) e dá nome e peças ao primeiro projeto
 * de três partes. Qualquer tema leva à mesma trilha.
 */
export function EscolhaDoTema({
  viewerId,
  tema,
}: {
  viewerId: string
  tema: TemaDoInventor | undefined
}) {
  const router = useRouter()
  const [escolha, setEscolha] = useState<TemaDoInventor | undefined>(tema)
  const [erro, setErro] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const escolhido = temaDoInventor(escolha)

  async function escolher(valor: TemaDoInventor) {
    setEscolha(valor)
    setErro(false)
    setSalvando(true)
    try {
      await savePlatformPreference(viewerId, { projectTheme: valor })
      router.refresh()
    } catch {
      setErro(true)
      setEscolha(tema)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section aria-labelledby="inventor-tema" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id="inventor-tema" className="sz-display text-2xl">
          Qual tema você quer?
        </h2>
        <p className="font-bold text-(--sz-ink-muted) text-sm">
          {erro
            ? 'Não conseguimos guardar agora. Tente de novo.'
            : 'O tema dá nome e peças ao primeiro projeto. A trilha é a mesma.'}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4" role="group" aria-label="Tema">
        {TEMAS_DO_INVENTOR.map((opcao) => {
          const marcada = escolha === opcao.valor
          return (
            <button
              key={opcao.valor}
              type="button"
              disabled={salvando}
              aria-pressed={marcada}
              onClick={() => escolher(opcao.valor)}
              className={
                marcada
                  ? 'rounded-3xl bg-[#eee8fd] p-4 text-left font-black text-[#4b2a9a] shadow-[0_0_0_3px_#6b3fd1,0_5px_0_3px_#4a2a9c]'
                  : 'rounded-3xl bg-white p-4 text-left font-black shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)]'
              }
            >
              {opcao.titulo}
            </button>
          )
        })}
      </div>
      {escolhido ? (
        <div
          className="fx-carta-plana flex flex-col gap-2 p-5"
          data-inventor-tema={escolhido.valor}
        >
          <p className="font-black text-lg">Seu primeiro projeto: {escolhido.projeto}</p>
          <p className="font-bold text-(--sz-ink-muted) text-sm">
            Em três partes, uma de cada vez:
          </p>
          <ol className="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
            {escolhido.partes.map((parte, i) => (
              <li key={parte} className="rounded-2xl bg-white px-4 py-3 font-bold">
                {i + 1}. {parte}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  )
}
