import { PageBody } from '@/components/community/page'
import { firstName } from '@/lib/child-school'
import { type SchoolFamilyChild, SchoolFamilySection } from './school-family-home'

/**
 * O Início da família que só tem o acesso da escola, sem assinatura (lote F, F7 do canvas): a
 * saudação, a semana de cada filho na escola, o que ele tem pela escola e o cartão comum do Sistema
 * Zero Família. Sem "Seus cursos" vazio nem "assim que sua compra for confirmada": essa família não
 * comprou nada, a escola já pagou.
 */
export function SchoolOnlyHome({
  greeting,
  items,
}: {
  greeting: string
  items: readonly SchoolFamilyChild[]
}) {
  const only = items.length === 1 ? items[0] : null
  return (
    <>
      <section className="sz-band">
        <div className="sz-page flex flex-col gap-2.5 pt-10 pb-12 md:pt-12 md:pb-14">
          <h1 className="sz-h1">{greeting}</h1>
          <p className="sz-lead">
            {only
              ? `Que bom te ver. Olha como foi a semana de ${firstName(only.name)} na escola.`
              : 'Que bom te ver. Olha como foi a semana dos seus filhos na escola.'}
          </p>
        </div>
      </section>
      <PageBody>
        <SchoolFamilySection items={items} />
      </PageBody>
    </>
  )
}
