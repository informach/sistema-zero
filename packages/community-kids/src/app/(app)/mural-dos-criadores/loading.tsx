import { EsqueletoDaFaixa } from '@/components/kids/faisca/faisca-esqueleto'
import { KidsSpaceSkeleton } from '@/components/kids/kids-space-skeleton'

// Fallback de Suspense da rota: o MESMO esqueleto que o client mostra no fetch — assim
// não pisca o esqueleto genérico (grade de cards) antes do esqueleto da parede. Mural = parede.
function MuralLoadingPadrao() {
  return <KidsSpaceSkeleton isWall={true} />
}

/** Na Faísca, o esqueleto com o desenho da página (canvas "Estados da Faísca, parte 2"). */
export default function MuralLoading() {
  return <EsqueletoDaFaixa pagina="mural" padrao={<MuralLoadingPadrao />} />
}
