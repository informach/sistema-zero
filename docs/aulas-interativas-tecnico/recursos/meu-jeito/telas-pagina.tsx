// A página dos prints do Passo a passo de "O Jogo do Meu Jeito" (`capturar-telas.ts`): o bloco de
// Pinta REAL do member-shell (`PintaBlockView`, com o Pinta da aula, o Expandir e o Enviar meu
// desenho), com a cópia da aula do Kids e o bloco do manifesto da aula pedida na busca
// (`/?aula=02`). O servidor troca só o desenho inicial pelo desenho de exemplo daquela aula.
import { LessonCopyProvider } from '@sistemazero/member-shell/components/lesson-copy-context'
import { PintaBlockView } from '@sistemazero/member-shell/components/pinta/pinta-block'
import { KIDS_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy-kids'
import type { PintaBlock } from '@sistemazero/member-shell/lib/types'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

function Pagina() {
  const [bloco, setBloco] = useState<PintaBlock | null>(null)
  useEffect(() => {
    void fetch(`/bloco.json${window.location.search}`)
      .then((r) => r.json())
      .then((b) => setBloco(b as PintaBlock))
  }, [])
  if (!bloco) return <p>Abrindo o Pinta…</p>
  return (
    <LessonCopyProvider value={KIDS_LESSON_COPY}>
      <main style={{ padding: 16 }}>
        <PintaBlockView
          blockId={`meu-jeito-${window.location.search}`}
          content={bloco}
          pintaState={null}
        />
      </main>
    </LessonCopyProvider>
  )
}

const raiz = document.getElementById('root')
if (!raiz) throw new Error('#root ausente')
createRoot(raiz).render(<Pagina />)
