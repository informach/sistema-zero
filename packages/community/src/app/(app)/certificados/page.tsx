import { OwnCertificates } from '@sistemazero/member-shell/components/own-certificates'
import { PageBand, PageBody } from '@/components/community/page'

export const dynamic = 'force-dynamic'
export default function CertificatesPage() {
  return (
    <>
      <PageBand title="Meus certificados" lead="Suas conquistas emitidas." />
      <PageBody>
        <OwnCertificates />
      </PageBody>
    </>
  )
}
