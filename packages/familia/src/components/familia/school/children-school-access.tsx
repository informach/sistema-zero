import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { School } from 'lucide-react'
import { type ChildrenSchoolAccessView, schoolChanges } from '@/lib/child-school-seat'

/**
 * "De onde vem o acesso de cada filho" em Conta › Compras (lote D1, F6 do canvas, que era da Conta
 * dos pais do Kids no lote F). A vaga da escola é POR PERFIL: o selo "Escola" e a frase só no filho
 * com a vaga lida no Members. O filho sem vaga, ou com a vaga que não deu para ler, fica sem a linha
 * da escola (nunca "sem escola"). As vagas da família de cada filho continuam em "Acessos de <nome>",
 * com o link só para quem pode abrir essa página. "As duas fontes somam" não entra: a vaga da família
 * é de cada filho e a página não a lê. Só aparece quando algum filho tem a vaga
 * (`childrenSchoolAccess`).
 */
export function ChildrenSchoolAccess({ view }: { view: ChildrenSchoolAccessView }) {
  return (
    <section aria-labelledby="conta-acesso-filhos" className="flex flex-col gap-3">
      <h2 id="conta-acesso-filhos" className="sz-h3">
        De onde vem o acesso de cada filho
      </h2>
      <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
        {view.children.map((child) => (
          <li
            key={child.id}
            className="sz-card flex min-w-0 flex-col items-start gap-2 p-6 text-sm"
            data-child={child.id}
          >
            <strong className="break-words text-base">{child.name}</strong>
            {child.school === true ? (
              <p className="m-0 flex flex-wrap items-center gap-2">
                <span className="sz-chip sz-chip-acao">
                  <School aria-hidden="true" />
                  Escola
                </span>
                <span>A escola paga a vaga de {child.name} nas atividades da escola.</span>
              </p>
            ) : null}
            {child.seesFamilySeats ? (
              <Link
                href={`/minha-familia/crianca/${encodeURIComponent(child.id)}/acessos`}
                prefetch={false}
                className="sz-link"
              >
                Ver as vagas da família de {child.name}
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * "Se algo mudar" com a escola (lote D1, F6): só o que o sistema faz. As frases da assinatura só com
 * o plano pago pela própria família, com o nome de quem tem a vaga da escola (`schoolChanges`).
 */
export function SchoolIfSomethingChanges({ view }: { view: ChildrenSchoolAccessView }) {
  const items = schoolChanges(view)
  return (
    <section aria-labelledby="conta-se-algo-mudar" className="flex flex-col gap-3">
      <h2 id="conta-se-algo-mudar" className="sz-h3">
        Se algo mudar
      </h2>
      <ul className="sz-card m-0 flex list-none flex-col gap-3 p-6 text-sm">
        {items.map((item) => (
          <li key={item.lead}>
            <strong>{item.lead}</strong>
            {item.text ? ` ${item.text}` : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A leitura da fonte Escola que a página começa e não espera (`null` = nada da escola). */
type SchoolAccessRead = { read: Promise<ChildrenSchoolAccessView | null> }

/**
 * Lote D1, revisão: as duas seções esperam a leitura das vagas dentro do `<Suspense>` da página, e a
 * assinatura e as compras aparecem sem esperar. Server Components (sem estado nem efeito).
 */
export async function ChildrenSchoolAccessAfterRead({ read }: SchoolAccessRead) {
  const view = await read
  return view ? <ChildrenSchoolAccess view={view} /> : null
}

export async function SchoolIfSomethingChangesAfterRead({ read }: SchoolAccessRead) {
  const view = await read
  return view ? <SchoolIfSomethingChanges view={view} /> : null
}
