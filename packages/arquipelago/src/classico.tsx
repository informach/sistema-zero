import { EfeitoDosFantasmas } from './interface/fantasmas'
import { Hud } from './interface/hud'
import { EfeitoDasVisitasAdultas } from './interface/visitas-adultas'
import { Cena } from './mundo/cena'

export default function Classico({ aoFalhar }: { aoFalhar: (erro: unknown) => void }) {
  return (
    <>
      <Cena aoFalhar={aoFalhar} />
      <EfeitoDosFantasmas />
      <EfeitoDasVisitasAdultas />
      <Hud />
    </>
  )
}

export { comecarPassosSozinho } from './interface/primeiros-passos'
