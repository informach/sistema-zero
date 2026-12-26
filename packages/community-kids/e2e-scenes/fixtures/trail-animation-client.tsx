import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CaminhoDasAulas } from '../../src/components/kids/curso/caminho'
import { modulosDoCurso } from '../../src/lib/curso'
import type { ModuleOutlineView } from '../../src/lib/types'

const router = {
  bfcacheId: 'trail-fixture',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const artwork = {
  ...BUILTIN_ART.happy,
  url: location.origin + BUILTIN_ART.happy.url,
  poster: { ...BUILTIN_ART.happy.poster, url: location.origin + BUILTIN_ART.happy.poster.url },
}
const params = new URLSearchParams(location.search)
const counts = (params.get('rows') ?? '1,2,5').split(',').map(Number)
const modules: ModuleOutlineView[] = counts.map((count, index) => ({
  id: `m${index}`,
  title: `Módulo ${index + 1}`,
  summary: null,
  sortOrder: index,
  animation: artwork,
  chest: null,
  lessons: Array.from({ length: count }, (_, i) => ({
    id: `m${index}-a${i}`,
    slug: `a${i}`,
    title: 'Uma aula com título longo para conferir a leitura',
    sortOrder: i,
    estimatedMinutes: null,
    completed: false,
    locked: index !== 0 || i !== 0,
  })),
}))

function Fixture() {
  const [broken, setBroken] = useState(params.has('broken'))
  const [removed, setRemoved] = useState(params.has('removed'))
  const [advanced, setAdvanced] = useState(false)
  return (
    <AppRouterContext.Provider value={router}>
      <main className="mx-auto max-w-[48rem] p-8">
        <button type="button" onClick={() => setBroken(!broken)}>
          Trocar arquivo
        </button>
        {params.has('controls') ? (
          <>
            <button type="button" onClick={() => setRemoved(!removed)}>
              Remover ou recolocar arte
            </button>
            <button type="button" onClick={() => setAdvanced(!advanced)}>
              Avançar aula
            </button>
          </>
        ) : null}
        {modulosDoCurso({
          continueLessonId: null,
          modules: modules.map((module) => ({
            ...module,
            animation: removed
              ? null
              : broken
                ? { ...artwork, url: `${location.origin}/missing.edi-animation.json` }
                : module.animation,
            lessons: module.lessons.map((lesson, index) => ({
              ...lesson,
              completed: advanced && index === 0,
              locked: advanced ? index > 1 : lesson.locked,
            })),
          })),
        }).map((modulo) => (
          <CaminhoDasAulas
            key={modulo.id}
            modulo={modulo}
            raiz="/cursos/ensaio"
            chamada="Continuar"
          />
        ))}
      </main>
    </AppRouterContext.Provider>
  )
}

createRoot(document.getElementById('root')!).render(
  <PecasDoKids>
    <Fixture />
  </PecasDoKids>,
)
