import { OwnCertificates } from '@sistemazero/member-shell/components/own-certificates'
import { KidsBand } from '@/components/kids/kids-band'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'
export default async function CertificatesPage() {
  const { presentationBand: band } = await getKidsPlatformContext()
  const young = band === 'faisca' || band === 'explorador'
  return (
    <KidsBand tone="creme">
      <header className="py-6">
        <h1 className="sz-display text-3xl">Meus certificados</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          {young
            ? 'Veja os certificados do que você já fez. Você pode pedir ajuda para abrir ou guardar.'
            : 'Consulte os certificados disponíveis. Cada um registra a conclusão indicada; seus projetos e testes continuam no acervo.'}
        </p>
      </header>
      <OwnCertificates skin="kids" copyLink={band === 'arquiteto'} />
    </KidsBand>
  )
}
