import { KidsSpaceSkeleton } from '@/components/kids/kids-space-skeleton'

// O mesmo esqueleto que o client mostra no fetch (o do Mural dos Criadores): a página do mural da
// instituição é uma parede, e não pisca o esqueleto genérico antes.
export default function InstitutionWallLoading() {
  return <KidsSpaceSkeleton isWall={true} />
}
