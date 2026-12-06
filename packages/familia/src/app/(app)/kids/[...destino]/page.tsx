import { redirect } from 'next/navigation'
import { bridgeTarget } from '@/lib/kids-bridge-redirect'

export const dynamic = 'force-dynamic'

export default async function KidsBridgeRedirect({
  params,
}: {
  params: Promise<{ destino: string[] }>
}) {
  const { destino } = await params
  redirect(bridgeTarget(destino.map((part) => decodeURIComponent(part))))
}
