import { PageBody } from '@/components/community/page'
import { CabecalhoAprender } from '@/components/familia/aprender/cabecalho-aprender'
import { Certificados } from '@/components/familia/aprender/certificados'
import { readFrameChildren } from '@/server/family-children'
import { readCertificados } from '@/server/percurso'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Meus certificados em Aprender (Mesa da família, lote 4, prancha Certificados): a lista, os cursos
 * em andamento e a prévia, lidos no servidor (`server/percurso.ts`). O Kids segue com o
 * `OwnCertificates` do member-shell, sem mudança.
 */
export default async function CertificatesPage() {
  const session = await getSession().catch(() => null)
  const [dados, frame] = await Promise.all([
    readCertificados(),
    readFrameChildren(session, { includeBands: false }).catch(() => null),
  ])
  return (
    <>
      <CabecalhoAprender
        atual="certificados"
        titulo="Meus certificados"
        lead="Baixe seus certificados ou compartilhe o link de validação. Confira seu nome completo antes de enviar."
        temCrianca={frame?.temCrianca ?? true}
      />
      <PageBody>
        <Certificados dados={dados} />
      </PageBody>
    </>
  )
}
