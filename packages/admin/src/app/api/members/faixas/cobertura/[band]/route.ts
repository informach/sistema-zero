import { getBandCoverage } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

type Ctx = { params: Promise<{ band: string }> }

/** Trilhas por faixa (U4): a cobertura da BNCC pelas trilhas publicadas da faixa. */
export async function GET(_request: Request, { params }: Ctx) {
  const { band } = await params
  return forwardUpstream(await getBandCoverage(band))
}
