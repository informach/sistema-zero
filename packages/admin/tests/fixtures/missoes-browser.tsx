/** A página "Missões do computador" num navegador, com o curso de mentira. Ver `missoes-browser.mjs`. */
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MissoesClient } from '../../src/app/admin/membros/cursos/[courseId]/aulas/[lessonId]/missoes/missoes-client'
import { ConferirMissao } from '../../src/components/editor/missao-do-computador'
import { carregarMissoes } from '../../src/lib/missoes-do-computador'
import { conferirMissao } from '../../src/lib/missoes-do-computador/conferir'

const responder = (dado: unknown) => Promise.resolve(Response.json(dado))
globalThis.fetch = ((url: string) =>
  String(url).endsWith('/band-markings')
    ? responder({ ageBand: 'construtor', primaryArea: 'computacao' })
    : responder({
        title: 'Computação',
        modules: [{ lessons: [{ id: 'aula', title: 'Arquivos locais e na nuvem' }] }],
      })) as unknown as typeof fetch

/** O que o Next faz sozinho: `pushState` e o Voltar do navegador mudam o `useSearchParams`. */
const empurrar = history.pushState.bind(history)
history.pushState = (...args) => {
  empurrar(...args)
  dispatchEvent(new Event('endereco'))
}
function Endereco({ children }: { children: React.ReactNode }) {
  const [pedido, mudar] = useState(() => new URLSearchParams(location.search))
  useEffect(() => {
    const ler = () => mudar(new URLSearchParams(location.search))
    addEventListener('endereco', ler)
    addEventListener('popstate', ler)
    return () => {
      removeEventListener('endereco', ler)
      removeEventListener('popstate', ler)
    }
  }, [])
  return (
    <SearchParamsContext.Provider value={pedido as never}>{children}</SearchParamsContext.Provider>
  )
}

/** A missão com um dado errado, como aparece no editor da aula. */
async function comProblema() {
  const [missao] = await carregarMissoes('construtor')
  const { config, solution, hints } = missao!.interaction
  const { rules } = solution as unknown as { rules: object[] }
  const errada = {
    ...solution,
    rules: rules.map((r, i) =>
      i === rules.length - 1 ? { ...r, key: 'net', accept: ['desligada'] } : r,
    ),
  }
  return <ConferirMissao conferencia={conferirMissao(config, errada)} hints={hints} />
}

const tela = location.pathname.endsWith('/problema') ? (
  await comProblema()
) : (
  <Endereco>
    <MissoesClient courseId="curso" lessonId="aula" />
  </Endereco>
)
createRoot(document.getElementById('root')!).render(
  <main className="min-h-dvh bg-background p-4 text-foreground sm:p-10 lg:ml-64">{tela}</main>,
)
