import { OwnCertificates } from '@sistemazero/member-shell/components/own-certificates'
import { KidsBand } from '@/components/kids/kids-band'

export const dynamic = 'force-dynamic'
export default function CertificatesPage() {
  return (
    <KidsBand tone="creme">
      <header className="py-6">
        <h1 className="sz-display text-3xl">Meus certificados</h1>
      </header>
      <OwnCertificates skin="kids" />
    </KidsBand>
  )
}
