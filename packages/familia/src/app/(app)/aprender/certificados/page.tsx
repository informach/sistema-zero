import { OwnCertificates } from '@sistemazero/member-shell/components/own-certificates'
import { PageBand, PageBody } from '@/components/community/page'

export const dynamic = 'force-dynamic'
export default function CertificatesPage() {
  return (
    <>
      <PageBand
        back={{ href: '/aprender', label: 'Aprender' }}
        title="Meus certificados"
        lead="Os cursos que você concluiu. Cada certificado tem um link para quem quiser conferir."
      />
      <PageBody>
        <OwnCertificates copyLink />
      </PageBody>
    </>
  )
}
