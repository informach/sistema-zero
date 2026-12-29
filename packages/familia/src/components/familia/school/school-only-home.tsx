import { saudacaoDoInicio } from '@sistemazero/member-shell/lib/zappy-greeting'
import { PageBand, PageBody } from '@/components/community/page'
import { firstName } from '@/lib/child-school'
import type { SchoolHomeChild } from '@/lib/home-data'
import { dataDoDia, queBomTeVer } from '@/lib/home-summary'
import { SchoolFamilySection } from './school-family-home'

/**
 * O Início da família que só tem o acesso da escola, sem assinatura (lote F, F7; Mesa da família,
 * prancha InicioEscola): a data, "Que bom te ver, <nome>", a semana de cada criança na escola, o
 * que a escola vê e o pacote da família. Sem "Seus cursos" vazio nem "assim que sua compra for
 * confirmada": essa família não comprou nada, a escola já pagou.
 */
export function SchoolOnlyHome({
  apelido,
  items,
  now,
}: {
  apelido: string | null | undefined
  items: readonly SchoolHomeChild[]
  now: Date
}) {
  const only = items.length === 1 ? items[0] : null
  const title = queBomTeVer(apelido)
  const voz = saudacaoDoInicio('Que bom te ver', apelido ?? null)
  const lead = only
    ? `Olha como foi a semana de ${firstName(only.name)} na escola.`
    : 'Olha como foi a semana das crianças na escola.'
  return (
    <>
      <PageBand
        kicker={dataDoDia(now)}
        title={title}
        lead={lead}
        ouvir={[voz.texto, only ? 'Olha como foi a semana da criança na escola.' : lead]}
        saudacao={voz.catalogo}
        actions={<span className="sz-tag sz-tag-ok">Acesso pela escola</span>}
      />
      <PageBody className="gap-6 max-md:gap-4 max-md:pt-5">
        <SchoolFamilySection items={items} now={now} />
      </PageBody>
    </>
  )
}
